import type { PastSession } from "../storage/focusDb";

export type Rank = "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond";

export type Progress = {
  totalFocusedMs: number;
  weekFocusedMs: number;
  todayFocusedMs: number;
  xp: number;
  level: number;
  rank: Rank;
  streak: number;
};

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const WEEK_MS = 7 * 24 * HOUR_MS;
/** 1970-01-05, the first Monday after time zero. */
const FIRST_MONDAY_MS = 4 * 24 * HOUR_MS;

/** Highest first. Focused hours in one week needed for each rank. */
const RANK_HOURS: readonly [Rank, number][] = [
  ["Diamond", 20],
  ["Platinum", 10],
  ["Gold", 5],
  ["Silver", 2],
];

const CLEAN_RUN_MS = 5 * MINUTE_MS;

/** Focused minutes a day the player can aim for. */
export const DAILY_GOALS: readonly number[] = [15, 30, 60, 120];
const DEFAULT_GOAL = 60;

/** Weeks run from Monday 00:00 UTC, which is Monday 8:00am in Manila. */
export function weekNumber(ms: number): number {
  return Math.floor((ms - FIRST_MONDAY_MS) / WEEK_MS);
}

/** The Monday a week number starts on. */
export function weekStart(week: number): number {
  return week * WEEK_MS + FIRST_MONDAY_MS;
}

/** 1 XP per whole focused minute. */
export function xpFor(focusedMs: number): number {
  return Math.floor(focusedMs / MINUTE_MS);
}

/** Each level takes 60 XP more than the one before: 60, then 120, then 180. */
export function levelFor(xp: number): number {
  return Math.floor((1 + Math.sqrt(1 + (8 * xp) / 60)) / 2);
}

export function rankFor(weekFocusedMs: number): Rank {
  return RANK_HOURS.find(([, hours]) => weekFocusedMs >= hours * HOUR_MS)?.[0] ?? "Bronze";
}

/** Whole percent, or null for sessions saved before focused time was counted. */
export function focusRate(focusedMs?: number, trackedMs?: number): number | null {
  if (focusedMs === undefined || !trackedMs) return null;
  return Math.round((focusedMs / trackedMs) * 100);
}

export function isCleanRun(bonks: number, focusedMs = 0): boolean {
  return bonks === 0 && focusedMs >= CLEAN_RUN_MS;
}

export function goalFromStored(value: unknown): number {
  return typeof value === "number" && DAILY_GOALS.includes(value) ? value : DEFAULT_GOAL;
}

/** The player's own calendar day, not the UTC one. */
function dayKey(time: number): string {
  const day = new Date(time);
  return `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}`;
}

/** Days in a row with a session, still alive if the latest one was yesterday. */
export function streakDays(sessions: PastSession[], now: number): number {
  const days = new Set(sessions.map((session) => dayKey(session.finishedAt)));
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  if (!days.has(dayKey(cursor.getTime()))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor.getTime()))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export type OnlineTotals = { totalFocusedSec: number; weekFocusedSec: number };

/** Uses the larger of the device and online numbers, so signing in never lowers XP or rank. */
export function withOnline(progress: Progress, online: OnlineTotals | null): Progress {
  if (!online) return progress;
  const totalFocusedMs = Math.max(progress.totalFocusedMs, online.totalFocusedSec * 1000);
  const weekFocusedMs = Math.max(progress.weekFocusedMs, online.weekFocusedSec * 1000);
  const xp = xpFor(totalFocusedMs);
  return { ...progress, totalFocusedMs, weekFocusedMs, xp, level: levelFor(xp), rank: rankFor(weekFocusedMs) };
}

export function summarize(sessions: PastSession[], now: number): Progress {
  const week = weekNumber(now);
  const today = dayKey(now);
  let totalFocusedMs = 0;
  let weekFocusedMs = 0;
  let todayFocusedMs = 0;
  for (const { finishedAt, focusedMs = 0 } of sessions) {
    totalFocusedMs += focusedMs;
    if (weekNumber(finishedAt) === week) weekFocusedMs += focusedMs;
    if (dayKey(finishedAt) === today) todayFocusedMs += focusedMs;
  }
  const xp = xpFor(totalFocusedMs);
  return {
    totalFocusedMs,
    weekFocusedMs,
    todayFocusedMs,
    xp,
    level: levelFor(xp),
    rank: rankFor(weekFocusedMs),
    streak: streakDays(sessions, now),
  };
}
