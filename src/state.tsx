import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNetInfo } from "@react-native-community/netinfo";
import { usePathname } from "expo-router";
import {
  createUserWithEmailAndPassword, onIdTokenChanged, reload, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User,
} from "firebase/auth";
import { onSnapshot, orderBy, query } from "firebase/firestore";
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
  type PropsWithChildren,
} from "react";
import { AppState as DeviceState } from "react-native";
import { createDemo, DEMO_KEY, DEMO_OWNER, type DemoData } from "./demo";
import {
  changeGuestAvatar, emailKey, errorMessage, normalizeEmail, spriteFor, toRoomMember, validateInvitation,
  type Consumption, type Event, type EventDetails, type Guest, type Plan, type RoomMember,
} from "./domain";
import {
  eventDocument, firebaseMode, getFirebaseClient, guestDocument, guestsCollection,
  inviteGuest, readEvent, readGuest, readRoomMember, roomCollection,
  saveEventDetails, saveEventPlan, saveGuestConsumption, saveRoomEntry, setGuestAccess,
} from "./firebase";

type Authentication = {
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<void>;
  reset(email: string): Promise<void>;
  resend(): Promise<void>;
  recheck(): Promise<void>;
  logOut(): Promise<void>;
};

type Actions = {
  join(sprite: number): Promise<void>;
  changeAvatar(sprite: number): Promise<void>;
  saveContribution(contribution: string): Promise<void>;
  saveConsumption(consumption: Consumption): Promise<void>;
  saveEvent(details: EventDetails): Promise<void>;
  savePlan(plan: Plan): Promise<void>;
  invite(name: string, email: string): Promise<void>;
  setAccess(id: string, active: boolean): Promise<void>;
};

type AppData = {
  mode: "demo" | "cloud";
  gate: "loading" | "login" | "verify" | "blocked" | "ready" | "config";
  event: Event | null;
  guest: Guest | null;
  isOrganizer: boolean;
  email: string;
  room: RoomMember[];
  roster: Guest[];
  roomReady: boolean;
  rosterReady: boolean;
  connectionIssue: boolean;
  syncError: string;
  authentication: Authentication | null;
  demoActors: Guest[];
  switchDemoActor?: (id: string) => Promise<void>;
  actions: Actions;
};

const AppContext = createContext<AppData | null>(null);

export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error("Falta el proveedor de la reunión.");
  return app;
}

export function AppProvider({ children }: PropsWithChildren) {
  return firebaseMode === "demo"
    ? <DemoProvider>{children}</DemoProvider>
    : <CloudProvider>{children}</CloudProvider>;
}

function DemoProvider({ children }: PropsWithChildren) {
  const initial = useRef<DemoData>(createDemo());
  const writes = useRef<Promise<unknown>>(Promise.resolve());
  const [data, setData] = useState(initial.current);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(DEMO_KEY).then((saved) => {
      if (!saved || !alive) return;
      const parsed = JSON.parse(saved) as DemoData;
      if (!parsed.event || !Array.isArray(parsed.guests) || !parsed.actorId) return;
      initial.current = parsed;
      setData(parsed);
    }).catch(() => undefined).finally(() => {
      if (alive) setLoaded(true);
    });
    return () => { alive = false; };
  }, []);

  const change = useCallback((update: (current: DemoData) => DemoData) => {
    const work = writes.current.then(async () => {
      const next = update(initial.current);
      await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(next));
      initial.current = next;
      setData(next);
    });
    writes.current = work.catch(() => undefined);
    return work;
  }, []);

  const { actorId, event, guests } = data;
  const guest = guests.find((candidate) => candidate.id === actorId && candidate.active) ?? null;
  const isOrganizer = actorId === emailKey(DEMO_OWNER);
  const actions = useMemo<Actions>(() => {
    function changeGuest(update: (candidate: Guest) => Guest) {
      return change((current) => ({
        ...current,
        guests: current.guests.map((candidate) => candidate.id === actorId && candidate.active
          ? update(candidate) : candidate),
      }));
    }
    return {
      join: (sprite) => changeGuest((candidate) => candidate.joinedAt === null
        ? { ...candidate, sprite, joinedAt: Date.now() } : candidate),
      changeAvatar: (sprite) => changeGuest((candidate) => changeGuestAvatar(candidate, sprite)),
      saveContribution: (contribution) => changeGuest((candidate) => ({
        ...candidate, joinedAt: candidate.joinedAt ?? Date.now(), contribution,
      })),
      saveConsumption: (consumption) => changeGuest((candidate) => ({ ...candidate, consumption })),
      saveEvent: (details) => change((current) => ({ ...current, event: { ...current.event, ...details } })),
      savePlan: (plan) => change((current) => ({ ...current, event: { ...current.event, plan } })),
      invite: (name, email) => change((current) => {
        const invited = validateInvitation(name, email);
        if (current.guests.some((candidate) => candidate.id === invited.id)) {
          throw new Error("Ya hay una invitación para ese correo.");
        }
        return {
          ...current,
          guests: [...current.guests, {
            ...invited, active: true, avatarId: "demo-" + invited.id, sprite: spriteFor(invited.email),
            joinedAt: null, contribution: "", consumption: null,
          }],
        };
      }),
      setAccess: (id, active) => change((current) => ({
        ...current, guests: current.guests.map((candidate) => candidate.id === id
          ? { ...candidate, active } : candidate),
      })),
    };
  }, [change, actorId]);

  const room = guests.map(toRoomMember).filter((entry) => entry !== null)
    .sort((first, second) => first.joinedAt - second.joinedAt || first.id.localeCompare(second.id));
  const value: AppData = {
    mode: "demo",
    gate: loaded ? "ready" : "loading",
    event,
    guest,
    isOrganizer,
    email: guest?.email ?? "",
    room,
    roster: isOrganizer ? guests : [],
    roomReady: true,
    rosterReady: true,
    connectionIssue: false,
    syncError: "",
    authentication: null,
    demoActors: guests.filter((candidate) => candidate.active),
    switchDemoActor: (id) => change((current) => ({ ...current, actorId: id })),
    actions,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

type Identity = { uid: string; email: string; verified: boolean };
type AccessState = { identity: string; event: Event | null; guest: Guest | null; eventChecked: boolean; guestChecked: boolean };
const emptyAccess: AccessState = { identity: "", event: null, guest: null, eventChecked: false, guestChecked: false };

function userIdentity(user: User | null): Identity | null {
  return user ? { uid: user.uid, email: normalizeEmail(user.email ?? ""), verified: user.emailVerified } : null;
}

function CloudProvider({ children }: PropsWithChildren) {
  const path = usePathname();
  const { isConnected, isInternetReachable } = useNetInfo();
  const [foreground, setForeground] = useState(DeviceState.currentState !== "background");
  const [client, setClient] = useState<ReturnType<typeof getFirebaseClient> | null>(null);
  const [initError, setInitError] = useState(firebaseMode === "incomplete");
  const [authLoading, setAuthLoading] = useState(true);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [access, setAccess] = useState(emptyAccess);
  const [refresh, setRefresh] = useState(0);
  const [room, setRoom] = useState<RoomMember[]>([]);
  const [roster, setRoster] = useState<Guest[]>([]);
  const [roomReady, setRoomReady] = useState(false);
  const [rosterReady, setRosterReady] = useState(false);
  const [roomFromCache, setRoomFromCache] = useState(false);
  const [rosterFromCache, setRosterFromCache] = useState(false);
  const [syncError, setSyncError] = useState("");

  useEffect(() => {
    const subscription = DeviceState.addEventListener("change", (next) => setForeground(next === "active"));
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (firebaseMode === "incomplete") return;
    try {
      const configured = getFirebaseClient();
      setClient(configured);
      return onIdTokenChanged(configured.auth, (user) => {
        setIdentity(userIdentity(user));
        setAuthLoading(false);
      }, () => setInitError(true));
    } catch {
      setInitError(true);
    }
  }, []);

  const email = identity?.email ?? "";
  const uid = identity?.uid ?? "";
  const verified = identity?.verified === true;
  const identityKey = uid + "/" + email;
  useEffect(() => {
    if (!client || !verified || !email) return;
    setAccess({ ...emptyAccess, identity: identityKey });
    setSyncError("");
    const eventListener = onSnapshot(eventDocument(client.db), { includeMetadataChanges: true }, (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      setAccess((previous) => ({ ...previous, event: snapshot.exists() ? readEvent(snapshot.data()) : null, eventChecked: true }));
    }, (error) => {
      setAccess((previous) => ({ ...previous, event: null, eventChecked: true }));
      if (error.code !== "permission-denied") setSyncError(errorMessage(error));
    });
    const guestListener = onSnapshot(guestDocument(client.db, email), { includeMetadataChanges: true }, (snapshot) => {
      if (!snapshot.exists() && snapshot.metadata.fromCache) return;
      setAccess((previous) => ({ ...previous, guestChecked: true, guest: snapshot.exists() ? readGuest(snapshot.id, snapshot.data()) : null }));
    }, () => setAccess((previous) => ({ ...previous, guestChecked: true, guest: null })));
    return () => {
      eventListener();
      guestListener();
    };
  }, [client, verified, email, identityKey, refresh]);

  const currentAccess = access.identity === identityKey ? access : emptyAccess;
  const event = verified ? currentAccess.event : null;
  const guest = verified && currentAccess.guest?.active ? currentAccess.guest : null;
  const isOrganizer = Boolean(event && uid && event.ownerUid === uid);
  const gate: AppData["gate"] = initError ? "config" : authLoading ? "loading" :
    !identity ? "login" : !verified ? "verify" :
    !currentAccess.eventChecked || (!isOrganizer && !currentAccess.guestChecked) ? "loading" :
    event && (isOrganizer || guest) ? "ready" : "blocked";
  const listenRoom = gate === "ready" && foreground && path === "/";
  const listenRoster = gate === "ready" && foreground && isOrganizer && (path === "/" || path === "/organizacion");

  useEffect(() => {
    if (!client || !listenRoom) return;
    setRoomReady(false);
    setSyncError("");
    return onSnapshot(query(roomCollection(client.db), orderBy("joinedAt")), { includeMetadataChanges: true }, (snapshot) => {
      setRoom(snapshot.docs.map((item) => readRoomMember(item.id, item.data())));
      setRoomReady(true);
      setRoomFromCache(snapshot.metadata.fromCache);
    }, (error) => setSyncError(errorMessage(error)));
  }, [client, listenRoom, identityKey, refresh]);

  useEffect(() => {
    if (!client || !listenRoster) return;
    setRosterReady(false);
    setSyncError("");
    return onSnapshot(guestsCollection(client.db), { includeMetadataChanges: true }, (snapshot) => {
      setRoster(snapshot.docs.map((item) => readGuest(item.id, item.data())));
      setRosterReady(true);
      setRosterFromCache(snapshot.metadata.fromCache);
    }, (error) => setSyncError(errorMessage(error)));
  }, [client, listenRoster, identityKey, refresh]);

  const authentication = useMemo<Authentication | null>(() => {
    if (!client) return null;
    const auth = client.auth;
    return {
      signIn: async (address, password) => {
        await signInWithEmailAndPassword(auth, normalizeEmail(address), password);
      },
      signUp: async (address, password) => {
        const created = await createUserWithEmailAndPassword(auth, normalizeEmail(address), password);
        await sendEmailVerification(created.user);
      },
      reset: (address) => sendPasswordResetEmail(auth, normalizeEmail(address)),
      resend: async () => {
        if (auth.currentUser) await sendEmailVerification(auth.currentUser);
      },
      recheck: async () => {
        if (!auth.currentUser) return;
        await reload(auth.currentUser);
        await auth.currentUser.getIdToken(true);
        setIdentity(userIdentity(auth.currentUser));
        setRefresh((value) => value + 1);
      },
      logOut: async () => {
        await signOut(auth);
        setRoom([]);
        setRoster([]);
        setRoomReady(false);
        setRosterReady(false);
      },
    };
  }, [client]);

  const actions = useMemo<Actions>(() => {
    function db() {
      if (!client) throw new Error("Firebase todavía no está listo.");
      return client.db;
    }
    return {
      join: async (sprite) => { await saveRoomEntry(db(), email, { sprite }); },
      changeAvatar: (sprite) => saveRoomEntry(db(), email, { newSprite: sprite }),
      saveContribution: async (text) => { await saveRoomEntry(db(), email, { contribution: text }); },
      saveConsumption: async (consumption) => { await saveGuestConsumption(db(), email, consumption); },
      saveEvent: async (details) => { await saveEventDetails(db(), details); },
      savePlan: async (plan) => { await saveEventPlan(db(), plan); },
      invite: async (name, address) => { await inviteGuest(db(), name, address); },
      setAccess: async (id, active) => { await setGuestAccess(db(), id, active); },
    };
  }, [client, email]);

  const value: AppData = {
    mode: "cloud", gate, event, guest, isOrganizer, email,
    room: gate === "ready" ? room : [],
    roster: isOrganizer ? roster : [],
    roomReady, rosterReady,
    connectionIssue: (listenRoom && roomFromCache) || (listenRoster && rosterFromCache)
      || isConnected === false || isInternetReachable === false,
    syncError, authentication, actions, demoActors: [],
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
