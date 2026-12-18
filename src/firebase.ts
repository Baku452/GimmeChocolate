import { getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, type Auth } from "firebase/auth";
import {
  collection, connectFirestoreEmulator, doc, getFirestore, runTransaction,
  serverTimestamp, Timestamp, updateDoc, type DocumentData, type Firestore,
} from "firebase/firestore";
import {
  changeGuestAvatar, emailKey, spriteFor, validateInvitation, type Consumption, type Event,
  type EventDetails, type Guest, type Plan, type RoomMember,
} from "./domain";
import { initializeAppAuth } from "./firebase-auth";

const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST?.trim();
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim(),
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim(),
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim(),
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim(),
};

const count = Object.values(config).filter(Boolean).length;
export const firebaseMode = emulatorHost || count === 4 ? "cloud" : count === 0 ? "demo" : "incomplete";
export const eventId = process.env.EXPO_PUBLIC_EVENT_ID?.trim() || "navidad";

type FirebaseClient = { auth: Auth; db: Firestore };
let client: FirebaseClient | null = null;

export function getFirebaseClient(): FirebaseClient {
  if (client) return client;
  const app = getApps().length ? getApp() : initializeApp(emulatorHost ? {
    projectId: "demo-gimmechocolate",
    apiKey: "demo-key",
    appId: "demo-app",
  } : config);
  const auth = initializeAppAuth(app);
  const db = getFirestore(app);
  if (emulatorHost) {
    connectAuthEmulator(auth, "http://" + emulatorHost + ":9099", { disableWarnings: true });
    connectFirestoreEmulator(db, emulatorHost, 8080);
  }
  client = { auth, db };
  return client;
}

type GuestDocument = Omit<Guest, "id" | "joinedAt"> & { joinedAt: Timestamp | null };

export function eventDocument(db: Firestore) {
  return doc(db, "eventos", eventId);
}

export function guestsCollection(db: Firestore) {
  return collection(eventDocument(db), "guests");
}

export function roomCollection(db: Firestore) {
  return collection(eventDocument(db), "roomMembers");
}

export function guestDocument(db: Firestore, email: string) {
  return doc(guestsCollection(db), emailKey(email));
}

export function readEvent(data: DocumentData): Event {
  const event = data as Event;
  return { ...event, plan: event.plan ?? null };
}

export function readGuest(id: string, data: DocumentData): Guest {
  const guest = data as GuestDocument;
  return {
    ...guest,
    id,
    joinedAt: guest.joinedAt?.toMillis() ?? null,
    consumption: guest.consumption ?? null,
  };
}

export function readRoomMember(id: string, data: DocumentData): RoomMember {
  return {
    id,
    name: data.name,
    sprite: data.sprite,
    joinedAt: (data.joinedAt as Timestamp | null)?.toMillis() ?? 0,
    contribution: data.contribution,
  };
}

function roomData(guest: GuestDocument, joinedAt: Timestamp | ReturnType<typeof serverTimestamp>, contribution: string) {
  return { name: guest.name, sprite: guest.sprite, contribution, joinedAt };
}

type RoomEdit = { sprite: number } | { contribution: string } | { newSprite: number };

export function saveRoomEntry(db: Firestore, email: string, edit: RoomEdit) {
  return runTransaction(db, async (tx) => {
    const ref = guestDocument(db, email);
    const snapshot = await tx.get(ref);
    const guest = snapshot.data() as GuestDocument | undefined;
    if (!guest?.active) throw new Error("Esta invitación ya no está activa.");
    const avatar = doc(roomCollection(db), guest.avatarId);
    if ("newSprite" in edit) {
      const { sprite } = changeGuestAvatar(readGuest(snapshot.id, guest), edit.newSprite);
      tx.update(ref, { sprite });
      tx.update(avatar, { sprite });
      return;
    }
    if (guest.joinedAt && "sprite" in edit) return;
    const joinedAt = guest.joinedAt ?? serverTimestamp();
    const nextContribution = "contribution" in edit ? edit.contribution : guest.contribution;
    const nextSprite = "sprite" in edit ? edit.sprite : guest.sprite;
    tx.update(ref, { joinedAt, sprite: nextSprite, contribution: nextContribution });
    tx.set(avatar, roomData({ ...guest, sprite: nextSprite }, joinedAt, nextContribution));
  });
}

export function saveGuestConsumption(db: Firestore, email: string, consumption: Consumption) {
  return runTransaction(db, async (tx) => {
    const ref = guestDocument(db, email);
    const snapshot = await tx.get(ref);
    if (snapshot.data()?.active !== true) throw new Error("Esta invitación ya no está activa.");
    tx.update(ref, { consumption });
  });
}

export function saveEventDetails(db: Firestore, details: EventDetails) {
  return updateDoc(eventDocument(db), details);
}

export function saveEventPlan(db: Firestore, plan: Plan) {
  return updateDoc(eventDocument(db), { plan });
}

export function inviteGuest(db: Firestore, name: string, email: string) {
  const invited = validateInvitation(name, email);
  const avatarId = doc(roomCollection(db)).id;
  return runTransaction(db, async (tx) => {
    const ref = doc(guestsCollection(db), invited.id);
    if ((await tx.get(ref)).exists()) throw new Error("Ya hay una invitación para ese correo.");
    const guest: GuestDocument = {
      name: invited.name,
      email: invited.email,
      active: true,
      avatarId,
      sprite: spriteFor(invited.email),
      joinedAt: null,
      contribution: "",
      consumption: null,
    };
    tx.set(ref, guest);
  });
}

export function setGuestAccess(db: Firestore, id: string, active: boolean) {
  return runTransaction(db, async (tx) => {
    const ref = doc(guestsCollection(db), id);
    const snapshot = await tx.get(ref);
    const guest = snapshot.data() as GuestDocument | undefined;
    if (!guest) throw new Error("La invitación ya no existe.");
    if (guest.active === active) return;
    tx.update(ref, { active });
    const avatar = doc(roomCollection(db), guest.avatarId);
    if (active && guest.joinedAt) {
      tx.set(avatar, roomData(guest, guest.joinedAt, guest.contribution));
    } else if (!active && guest.joinedAt) {
      tx.delete(avatar);
    }
  });
}
