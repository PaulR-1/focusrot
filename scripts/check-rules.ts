// Runs against the local test database: npm run check:rules. It never touches the real project.
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch, type Firestore } from "firebase/firestore";
import { weekNumber } from "../src/game/progress.ts";
import { SAMPLE_MEMES } from "../src/memes.ts";

const HOUR = 3600;
const week = weekNumber(Date.now());
const env = await initializeTestEnvironment({ projectId: "demo-focusrot" });
const as = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore;
const ana = as("ana");
const ben = as("ben");
const guest = env.unauthenticatedContext().firestore() as unknown as Firestore;

const player = (db: Firestore, uid = "ana") => doc(db, "players", uid);
const score = (db: Firestore, uid = "ana", inWeek = week) => doc(db, "weeks", String(inWeek), "scores", uid);
const profile = { nickname: "Ana", favouriteMemeId: "tralalero" };
const newPlayer = () => ({ ...profile, totalFocusedSec: 0, totalTrackedSec: 0, lastScoreAt: serverTimestamp(), joinedWeek: week });

let failures = 0;
async function check(name: string, result: Promise<unknown>) {
  try {
    await result;
    console.log(`PASS  ${name}`);
  } catch (error) {
    failures++;
    console.log(`FAIL  ${name}  (${String(error).split("\n")[0]})`);
  }
}

/** Ana starts each check with 1000 of 2000 seconds in total, 100 of 200 this week, and a last score `secondsAgo`. */
async function seed(secondsAgo = 2 * HOUR, withWeek = true) {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore() as unknown as Firestore;
    const lastScoreAt = Timestamp.fromMillis(Date.now() - secondsAgo * 1000);
    await setDoc(player(db), { ...profile, totalFocusedSec: 1000, totalTrackedSec: 2000, lastScoreAt, joinedWeek: week - 1 });
    await setDoc(score(db, "ana", week - 1), { ...profile, focusedSec: 900, trackedSec: 1800 });
    if (withWeek) await setDoc(score(db), { ...profile, focusedSec: 100, trackedSec: 200 });
  });
}

type Change = { focused: number; tracked: number; weekFocused?: number; weekTracked?: number; inWeek?: number; oldWeek?: [number, number]; extra?: object; weekExtra?: object };

/** What the app sends after a session: both records in one write. */
function send(db: Firestore, { focused, tracked, weekFocused = focused, weekTracked = tracked, inWeek = week, oldWeek = [100, 200], extra = {}, weekExtra = {} }: Change) {
  const batch = writeBatch(db);
  batch.update(player(db), { totalFocusedSec: 1000 + focused, totalTrackedSec: 2000 + tracked, lastScoreAt: serverTimestamp(), ...extra });
  batch.set(score(db, "ana", inWeek), { ...profile, focusedSec: oldWeek[0] + weekFocused, trackedSec: oldWeek[1] + weekTracked, ...weekExtra });
  return batch.commit();
}

// Joining
await env.clearFirestore();
await check("a new player can join with zero totals", assertSucceeds(setDoc(player(ana), newPlayer())));
await env.clearFirestore();
await check("a new player cannot start with a score", assertFails(setDoc(player(ana), { ...newPlayer(), totalFocusedSec: 60, totalTrackedSec: 60 })));
await check("a new player cannot backdate the last score", assertFails(setDoc(player(ana), { ...newPlayer(), lastScoreAt: Timestamp.fromMillis(Date.now() - HOUR * 1000) })));
await check("a new player cannot fake the week they joined", assertFails(setDoc(player(ana), { ...newPlayer(), joinedWeek: week - 5 })));
await check("nobody can create a player for someone else", assertFails(setDoc(player(ben), newPlayer())));
await check("a signed-out visitor cannot create a player", assertFails(setDoc(player(guest), newPlayer())));
await check("a nickname needs 3 characters", assertFails(setDoc(player(ana), { ...newPlayer(), nickname: "Al" })));
await check("a nickname stops at 20 characters", assertFails(setDoc(player(ana), { ...newPlayer(), nickname: "a".repeat(21) })));
await check("a nickname cannot be blank spaces", assertFails(setDoc(player(ana), { ...newPlayer(), nickname: "     " })));
await check("a player's own meme id cannot go online", assertFails(setDoc(player(ana), { ...newPlayer(), favouriteMemeId: "custom-1" })));
await check("an extra field such as an email is refused", assertFails(setDoc(player(ana), { ...newPlayer(), email: "ana@example.com" })));
for (const id of [...SAMPLE_MEMES.map((meme) => meme.id), null]) {
  await env.clearFirestore();
  await check(`the favourite meme can be ${id ?? "none"}`, assertSucceeds(setDoc(player(ana), { ...newPlayer(), favouriteMemeId: id })));
}

// Reading
await seed();
await check("a signed-in player can read the board", assertSucceeds(getDocs(collection(ben, "weeks", String(week), "scores"))));
await check("a signed-in player can count players", assertSucceeds(getCountFromServer(collection(ben, "weeks", String(week), "scores"))));
const board = (db: Firestore) => collection(db, "weeks", String(week), "scores");
await check("the board can be read best first", assertSucceeds(getDocs(query(board(ben), orderBy("focusedSec", "desc"), limit(30)))));
await check("players in one range can be counted", assertSucceeds(getCountFromServer(query(board(ben), where("focusedSec", ">=", 0), where("focusedSec", "<", 900)))));
await check("a signed-out visitor cannot count players", assertFails(getCountFromServer(board(guest))));
await check("a signed-out visitor cannot read the board", assertFails(getDocs(collection(guest, "weeks", String(week), "scores"))));
await check("a signed-out visitor cannot read a player", assertFails(getDoc(player(guest))));

// Scores
await check("a normal session is saved", assertSucceeds(send(ana, { focused: 1500, tracked: 1800 })));
await seed(2 * HOUR, false);
await check("the first session of a week is saved", assertSucceeds(send(ana, { focused: 1500, tracked: 1800, oldWeek: [0, 0] })));
await seed();
await check("a session with no focused time is saved", assertSucceeds(send(ana, { focused: 0, tracked: 600 })));
await seed(60);
await check("2 hours gained in 1 minute is refused", assertFails(send(ana, { focused: 2 * HOUR, tracked: 2 * HOUR })));
await seed(5);
await check("a minute gained every few seconds is refused", assertFails(send(ana, { focused: 60, tracked: 60 })));
await seed();
await check("a total going down is refused", assertFails(send(ana, { focused: -10, tracked: -10 })));
await check("focused time above tracked time is refused", assertFails(send(ana, { focused: 700, tracked: 600 })));
await check("part seconds are refused", assertFails(send(ana, { focused: 10.5, tracked: 20 })));
await check("an old time on a score is refused", assertFails(send(ana, { focused: 60, tracked: 60, extra: { lastScoreAt: Timestamp.fromMillis(Date.now() - 60_000) } })));
await check("an extra field on a player is refused", assertFails(send(ana, { focused: 60, tracked: 60, extra: { admin: true } })));
await check("an extra field on a score is refused", assertFails(send(ana, { focused: 60, tracked: 60, weekExtra: { photo: "x" } })));
await check("the joined week cannot change", assertFails(updateDoc(player(ana), { joinedWeek: week })));
await check("last week's score is refused", assertFails(send(ana, { focused: 60, tracked: 60, inWeek: week - 1, oldWeek: [900, 1800] })));
await check("next week's score is refused", assertFails(send(ana, { focused: 60, tracked: 60, inWeek: week + 1, oldWeek: [0, 0] })));
await check("a week's score without matching totals is refused", assertFails(setDoc(score(ana), { ...profile, focusedSec: 160, trackedSec: 260 })));
await check("a week growing more than the totals is refused", assertFails(send(ana, { focused: 60, tracked: 60, weekFocused: 600, weekTracked: 600 })));
await check("a week score under another nickname is refused", assertFails(send(ana, { focused: 60, tracked: 60, weekExtra: { nickname: "Somebody" } })));
await check("writing someone else's player is refused", assertFails(updateDoc(player(ben), { nickname: "Hacked" })));
await check("writing someone else's score is refused", assertFails(setDoc(score(ben), { ...profile, focusedSec: 100, trackedSec: 200 })));
await seed(2 * HOUR, false);
await check("an empty score cannot join the board", assertFails(send(ana, { focused: 0, tracked: 0, oldWeek: [0, 0] })));

// Profile and deleting
await seed();
await check("a nickname change is saved on both records", assertSucceeds((() => {
  const batch = writeBatch(ana);
  batch.update(player(ana), { nickname: "Ana Banana" });
  batch.update(score(ana), { nickname: "Ana Banana" });
  return batch.commit();
})()));
await check("a nickname change cannot reset the last score time", assertFails(updateDoc(player(ana), { nickname: "Ana", lastScoreAt: serverTimestamp() })));
await check("deleting someone else's score is refused", assertFails(deleteDoc(score(ben))));
await check("deleting someone else's player is refused", assertFails(deleteDoc(player(ben))));
await check("a player can delete their own records, old weeks too", assertSucceeds((() => {
  const batch = writeBatch(ana);
  batch.delete(score(ana));
  batch.delete(score(ana, "ana", week - 1));
  batch.delete(player(ana));
  return batch.commit();
})()));
await check("other collections stay closed", assertFails(setDoc(doc(ana, "secrets", "ana"), { a: 1 })));

await env.cleanup();
if (failures) throw new Error(`${failures} rule check(s) failed`);
console.log("\nAll rule checks passed");
