import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestContext, type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection, doc, getDoc, getDocs, onSnapshot, serverTimestamp, setDoc, updateDoc, type Firestore,
} from "firebase/firestore";
import { formatContribution } from "../src/contributions";
import { DEFAULT_PLAN } from "../src/domain";
import { inviteGuest, saveGuestConsumption, saveRoomEntry, setGuestAccess } from "../src/firebase";

const root = "eventos/navidad";
const ownerEmail = "host@example.test";
const anaEmail = "ana@example.test";
const luisEmail = "luis@example.test";
const sharedContribution = formatContribution({ milkCan: 1 }, "Luis");
let env: RulesTestEnvironment;
let owner: Firestore;
let ana: Firestore;
let luis: Firestore;

function firestore(context: RulesTestContext) {
  // The rules test library returns the compat wrapper accepted by modular Firestore.
  return context.firestore() as unknown as Firestore;
}

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-gimmechocolate",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), root), {
      ownerUid: "host", title: "Sala de Navidad", dateLabel: "24 de diciembre",
      timeLabel: "8:00 p. m.", location: "Casa", notes: "", plan: DEFAULT_PLAN,
    });
  });
  owner = firestore(env.authenticatedContext("host", { email: ownerEmail, email_verified: true }));
  ana = firestore(env.authenticatedContext("ana", { email: anaEmail, email_verified: true }));
  luis = firestore(env.authenticatedContext("luis", { email: luisEmail, email_verified: true }));
  await inviteGuest(owner, "Ana", anaEmail);
  await inviteGuest(owner, "Luis", luisEmail);
});

after(async () => {
  await env?.cleanup();
});

test("una cuenta verificada con invitación puede leer la sala sin acceder a fichas ajenas", async () => {
  const outsider = env.authenticatedContext("out", { email: "otro@example.test", email_verified: true }).firestore();
  const unverified = env.authenticatedContext("ana", { email: anaEmail, email_verified: false }).firestore();
  await assertSucceeds(getDoc(doc(ana, root)));
  await assertSucceeds(getDocs(collection(ana, root, "roomMembers")));
  await assertFails(getDocs(collection(ana, root, "guests")));
  await assertFails(getDoc(doc(ana, root, "guests", luisEmail)));
  await assertFails(getDoc(doc(outsider, root)));
  await assertFails(getDoc(doc(unverified, root)));
});

test("la incorporación y los aportes aparecen en la suscripción de otro invitado", async () => {
  const privateRecord = doc(ana, root, "guests", anaEmail);
  const avatarId = (await getDoc(privateRecord)).data()?.avatarId;
  const avatar = doc(luis, root, "roomMembers", avatarId);
  await assertFails(updateDoc(privateRecord, { joinedAt: serverTimestamp() }));
  await assertSucceeds(saveRoomEntry(ana, anaEmail));
  assert.equal((await getDoc(avatar)).data()?.contribution, "");
  await assertFails(updateDoc(privateRecord, { contribution: "Inventado" }));

  const liveContribution = new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => { stop(); reject(new Error("No llegó el aporte en tiempo real.")); }, 8000);
    const stop = onSnapshot(avatar, (snapshot) => {
      const contribution = snapshot.data()?.contribution;
      if (contribution) { clearTimeout(timeout); stop(); resolve(contribution); }
    }, (error) => { clearTimeout(timeout); reject(error); });
  });
  await assertSucceeds(saveRoomEntry(ana, anaEmail, sharedContribution));
  assert.equal(await liveContribution, sharedContribution);
  await assertFails(updateDoc(avatar, { contribution: "Otra persona" }));
  await assertFails(updateDoc(doc(ana, root, "roomMembers", avatarId), { consumption: { slices: 4, cups: 1 } }));
});

test("la estimación privada se actualiza y retirar acceso retira el avatar", async () => {
  const record = doc(ana, root, "guests", anaEmail);
  const avatarId = (await getDoc(record)).data()?.avatarId;
  await assertSucceeds(saveGuestConsumption(ana, anaEmail, { slices: 0, cups: 3 }));
  await assertFails(updateDoc(record, { consumption: { slices: -1, cups: 3 } }));
  await assertFails(updateDoc(record, { consumption: { slices: 1.5, cups: 3 } }));
  await assertFails(updateDoc(record, { active: false }));
  assert.deepEqual((await getDoc(doc(owner, root, "guests", anaEmail))).data()?.consumption, { slices: 0, cups: 3 });
  await assertSucceeds(setGuestAccess(owner, anaEmail, false));
  await assertFails(getDoc(doc(ana, root)));
  assert.equal((await getDoc(doc(luis, root, "roomMembers", avatarId))).exists(), false);
  await assertSucceeds(setGuestAccess(owner, anaEmail, true));
  assert.equal((await getDoc(doc(luis, root, "roomMembers", avatarId))).data()?.contribution, sharedContribution);
});
