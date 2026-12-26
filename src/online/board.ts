import { collection, disableNetwork, enableNetwork, getCountFromServer, getDocFromServer, getDocsFromServer, limit, orderBy, query, where, type DocumentData, type QueryConstraint } from "firebase/firestore";
import { weekNumber } from "../game/progress";
import { db } from "./config";
import { BUCKET_MINUTES } from "./curve";
import { scoreDoc } from "./scoreRecords";

export type BoardRow = { uid: string; nickname: string; favouriteMemeId: string | null; focusedSec: number; trackedSec: number };

export type Board = {
  week: number;
  players: number;
  top: BoardRow[];
  /** Null without a score this week. */
  me: BoardRow | null;
  /** Players with the same time share a rank. */
  myRank: number | null;
  mySec: number;
  /** Players in each range, from 30 players up. */
  buckets: number[] | null;
  /** Everyone's focused seconds, below 30 players. */
  dots: number[] | null;
};

const SHOWN = 20;
/** Below this many players a curve would be mostly made up, so everyone gets a dot. */
const CURVE_FROM = 30;
/** A full load costs about 45 of the 50,000 free reads a day. */
const KEEP_MS = 5 * 60_000;

let lastFailed = false;
let kept: { uid: string; at: number; board: Board } | null = null;

/** The next load asks the database again. Called when your own score or nickname changes. */
export function forgetBoard() {
  kept = null;
}

const toRow = (uid: string, data: DocumentData): BoardRow => ({
  uid,
  nickname: data.nickname,
  favouriteMemeId: data.favouriteMemeId,
  focusedSec: data.focusedSec,
  trackedSec: data.trackedSec,
});

export async function loadBoard(uid: string): Promise<Board> {
  const week = weekNumber(Date.now());
  if (kept && kept.uid === uid && kept.board.week === week && Date.now() - kept.at < KEEP_MS) return kept.board;
  if (lastFailed) {
    // After an outage Firebase waits longer and longer before it reconnects. This makes "Try again" really try.
    await disableNetwork(db);
    await enableNetwork(db);
  }
  lastFailed = true;
  const board = await readBoard(uid, week);
  lastFailed = false;
  kept = { uid, at: Date.now(), board };
  return board;
}

async function readBoard(uid: string, week: number): Promise<Board> {
  const scores = collection(db, "weeks", String(week), "scores");
  const count = async (...only: QueryConstraint[]) => (await getCountFromServer(query(scores, ...only))).data().count;
  const best = await getDocsFromServer(query(scores, orderBy("focusedSec", "desc"), limit(CURVE_FROM)));
  const rows = best.docs.map((score) => toRow(score.id, score.data()));
  const shown = { week, top: rows.slice(0, SHOWN) };

  if (rows.length < CURVE_FROM) {
    // Everyone is already here, so nothing has to be counted.
    const me = rows.find((row) => row.uid === uid) ?? null;
    return {
      ...shown,
      players: rows.length,
      me,
      myRank: me && rows.filter((row) => row.focusedSec > me.focusedSec).length + 1,
      mySec: me?.focusedSec ?? 0,
      buckets: null,
      dots: rows.map((row) => row.focusedSec),
    };
  }

  let me = rows.find((row) => row.uid === uid) ?? null;
  if (!me) {
    const mine = await getDocFromServer(scoreDoc(uid, week));
    if (mine.exists()) me = toRow(uid, mine.data());
  }
  const [players, ahead, buckets] = await Promise.all([
    count(),
    me ? count(where("focusedSec", ">", me.focusedSec)) : null,
    Promise.all(
      BUCKET_MINUTES.map((minutes, i) => {
        const from = where("focusedSec", ">=", minutes * 60);
        const next = BUCKET_MINUTES[i + 1];
        return next === undefined ? count(from) : count(from, where("focusedSec", "<", next * 60));
      }),
    ),
  ]);
  return { ...shown, players, me, myRank: ahead === null ? null : ahead + 1, mySec: me?.focusedSec ?? 0, buckets, dots: null };
}
