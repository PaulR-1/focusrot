import { SAMPLE_MEMES } from "../memes.ts";

/** Focused time that has not reached the leaderboard yet. */
export type PendingScore = { uid: string; focusedSec: number; trackedSec: number };

export const NICKNAME_MIN = 3;
export const NICKNAME_MAX = 20;

/** Adds one session. A score left by a different player is dropped, so nobody gets someone else's time. */
export function addPending(old: PendingScore | null, uid: string, focusedMs: number, trackedMs: number): PendingScore {
  const base = old?.uid === uid ? old : { focusedSec: 0, trackedSec: 0 };
  return {
    uid,
    focusedSec: base.focusedSec + Math.floor(focusedMs / 1000),
    trackedSec: base.trackedSec + Math.floor(trackedMs / 1000),
  };
}

/** What still waits after an upload. A session may have finished while it was on its way. */
export function subtractSent(now: PendingScore | null, sent: PendingScore): PendingScore | null {
  if (!now || now.uid !== sent.uid) return now;
  const trackedSec = now.trackedSec - sent.trackedSec;
  return trackedSec > 0 ? { ...now, focusedSec: now.focusedSec - sent.focusedSec, trackedSec } : null;
}

/** The trimmed nickname, or null when it is not 3 to 20 characters. */
export function cleanNickname(value: string): string | null {
  const name = value.trim();
  return name.length >= NICKNAME_MIN && name.length <= NICKNAME_MAX ? name : null;
}

/** Only built-in memes go online. A player's own meme stays on the device. */
export function onlineMemeId(id?: string): string | null {
  return SAMPLE_MEMES.some((meme) => meme.id === id) ? id! : null;
}
