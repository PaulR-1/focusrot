import { FirebaseError } from "firebase/app";
import { browserPopupRedirectResolver, deleteUser, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type PopupRedirectResolver } from "firebase/auth";
import { getDoc, onSnapshot, runTransaction, serverTimestamp, writeBatch } from "firebase/firestore";
import { weekNumber } from "../game/progress";
import { auth, db } from "./config";
import { forgetBoard } from "./board";
import { playerDoc, scoreDoc } from "./scoreRecords";
import { forgetPending, withSendLock } from "./scores";

export type Account = {
  uid: string;
  /** Null until the player picks one. Only trust that once `known` is true. */
  nickname: string | null;
  totalFocusedSec: number;
  weekFocusedSec: number;
  /** False until the database has answered, for example while offline. */
  known: boolean;
};

/** A write batch holds 500 changes. */
const DELETE_CHUNK = 400;

let popupResolver: PopupRedirectResolver = browserPopupRedirectResolver;

/**
 * Firebase asks its server once whether this site may sign in, and remembers a failed request too. After one dropped
 * request every later window would close at once until a reload. Firebase keeps that memory per class, so a new class forgets it.
 */
function freshResolver(): PopupRedirectResolver {
  return class extends (browserPopupRedirectResolver as unknown as new () => object) {} as unknown as PopupRedirectResolver;
}

/** Opens Google's sign-in window. Closing that window is not an error. */
export async function signIn(): Promise<void> {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider(), popupResolver);
  } catch (error) {
    const code = error instanceof FirebaseError ? error.code : "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
    if (code === "auth/network-request-failed") popupResolver = freshResolver();
    throw error;
  }
}

export function signOutUser(): Promise<void> {
  return signOut(auth);
}

/** Calls back with null when signed out, and again whenever the online score changes. */
export function watchAccount(cb: (account: Account | null) => void): () => void {
  let stopRecords = () => {};
  const stopAuth = onAuthStateChanged(auth, (user) => {
    stopRecords();
    stopRecords = () => {};
    if (!user) {
      cb(null);
      return;
    }
    let account: Account = { uid: user.uid, nickname: null, totalFocusedSec: 0, weekFocusedSec: 0, known: false };
    const change = (next: Partial<Account>) => {
      account = { ...account, ...next };
      forgetBoard();
      cb(account);
    };
    cb(account);
    const stopPlayer = onSnapshot(
      playerDoc(user.uid),
      (player) => {
        // Offline, a missing record only means "not loaded", so do not ask for a new nickname.
        if (!player.exists() && player.metadata.fromCache) return;
        const data = player.data();
        change({ nickname: data?.nickname ?? null, totalFocusedSec: data?.totalFocusedSec ?? 0, known: true });
      },
      () => {},
    );
    const stopScore = onSnapshot(
      scoreDoc(user.uid, weekNumber(Date.now())),
      (score) => change({ weekFocusedSec: score.data()?.focusedSec ?? 0 }),
      () => {},
    );
    stopRecords = () => {
      stopPlayer();
      stopScore();
    };
  });
  return () => {
    stopRecords();
    stopAuth();
  };
}

/** Creates the player the first time. After that it also renames this week's score, so the board matches. */
export async function saveProfile(nickname: string, favouriteMemeId: string | null): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("not signed in");
  const week = weekNumber(Date.now());
  await runTransaction(db, async (tx) => {
    const [player, score] = await Promise.all([tx.get(playerDoc(uid)), tx.get(scoreDoc(uid, week))]);
    if (player.exists()) tx.update(player.ref, { nickname, favouriteMemeId });
    else {
      tx.set(player.ref, { nickname, favouriteMemeId, totalFocusedSec: 0, totalTrackedSec: 0, lastScoreAt: serverTimestamp(), joinedWeek: week });
    }
    if (score.exists()) tx.update(score.ref, { nickname, favouriteMemeId });
  });
}

/**
 * Deletes every online score and the player, then the sign-in record, and signs out.
 * Returns false when Google wants a fresh sign-in before it deletes the sign-in record.
 */
export async function deleteOnlineData(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error("not signed in");
  await withSendLock(async () => {
    const player = await getDoc(playerDoc(user.uid));
    if (player.metadata.fromCache) throw new Error("offline");
    const week = weekNumber(Date.now());
    // The player goes last, so a failed delete can be tried again.
    const records = [playerDoc(user.uid)];
    for (let w = player.data()?.joinedWeek ?? week; w <= week; w++) records.unshift(scoreDoc(user.uid, w));
    for (let i = 0; i < records.length; i += DELETE_CHUNK) {
      const batch = writeBatch(db);
      for (const record of records.slice(i, i + DELETE_CHUNK)) batch.delete(record);
      await batch.commit();
    }
    await forgetPending();
  });
  try {
    await deleteUser(user);
    return true;
  } catch {
    await signOut(auth);
    return false;
  }
}
