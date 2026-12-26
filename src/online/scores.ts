import { doc, runTransaction, serverTimestamp } from "firebase/firestore";
import { weekNumber } from "../game/progress";
import { deleteSetting, getSetting, setSetting } from "../storage/focusDb";
import { auth, db } from "./config";
import { addPending, subtractSent, type PendingScore } from "./scoreMath";

export const playerDoc = (uid: string) => doc(db, "players", uid);
export const scoreDoc = (uid: string, week: number) => doc(db, "weeks", String(week), "scores", uid);

/** One upload at a time, across tabs too, so no session is sent twice. */
export function withSendLock<T>(work: () => Promise<T>): Promise<T> {
  return navigator.locks.request("focusrot-score-send", work) as Promise<T>;
}

/** Changes the waiting score. Held only for a moment, so a slow upload never delays saving a finished session. */
function changePending(change: (old: PendingScore | null) => PendingScore | null): Promise<void> {
  return navigator.locks.request("focusrot-score", async () => {
    const next = change((await getSetting<PendingScore>("pendingScore")) ?? null);
    if (next) await setSetting("pendingScore", next);
    else await deleteSetting("pendingScore");
  }) as Promise<void>;
}

export function forgetPending(): Promise<void> {
  return changePending(() => null);
}

/** Keeps a finished session until it is online, then tries to send it. */
export async function addScore(uid: string, focusedMs: number, trackedMs: number): Promise<void> {
  await changePending((old) => addPending(old, uid, focusedMs, trackedMs));
  await sendPending();
}

/** "kept" means the score is still waiting: offline, no nickname yet, or refused by the database for now. */
export function sendPending(): Promise<"sent" | "nothing" | "kept"> {
  return withSendLock(async () => {
    const pending = await getSetting<PendingScore>("pendingScore");
    if (!pending || pending.trackedSec <= 0) return "nothing";
    const { uid, focusedSec, trackedSec } = pending;
    if (!navigator.onLine || auth.currentUser?.uid !== uid) return "kept";
    try {
      const joined = await runTransaction(db, async (tx) => {
        const scoreRef = scoreDoc(uid, weekNumber(Date.now()));
        const [player, score] = await Promise.all([tx.get(playerDoc(uid)), tx.get(scoreRef)]);
        if (!player.exists()) return false;
        const { nickname, favouriteMemeId, totalFocusedSec, totalTrackedSec } = player.data();
        tx.update(player.ref, {
          totalFocusedSec: totalFocusedSec + focusedSec,
          totalTrackedSec: totalTrackedSec + trackedSec,
          lastScoreAt: serverTimestamp(),
        });
        tx.set(scoreRef, {
          nickname,
          favouriteMemeId,
          focusedSec: (score.data()?.focusedSec ?? 0) + focusedSec,
          trackedSec: (score.data()?.trackedSec ?? 0) + trackedSec,
        });
        return true;
      });
      if (!joined) return "kept";
    } catch {
      return "kept";
    }
    await changePending((now) => subtractSent(now, pending));
    return "sent";
  });
}
