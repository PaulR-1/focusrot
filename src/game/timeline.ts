/** What pulled the eyes off the work. The same cases `stepFocus` tells apart. */
export type DriftKind = "looked-away" | "looked-down" | "left-chair";
/** Times are on the tracked clock, so Pause and Settings leave no gap. */
export type Drift = { startMs: number; lengthMs: number; kind: DriftKind };

type Seen = { faceVisible: boolean; bodyVisible: boolean; handOverFace: boolean };
type OpenDrift = {
  startMs: number;
  endMs: number;
  /** Time back on the work since the drift last grew. */
  backMs: number;
  byKind: Record<DriftKind, number>;
};

/** The running state of a session. Never saved. */
export type DriftLog = {
  nowMs: number;
  streakMs: number;
  longestFocusMs: number;
  drifts: Drift[];
  open: OpenDrift | null;
};

/** A shorter gap is a tracking blip, not a drift. A shorter return does not end one. */
export const DRIFT_MIN_MS = 1000;

export const START_LOG: DriftLog = { nowMs: 0, streakMs: 0, longestFocusMs: 0, drifts: [], open: null };

/** Null when a hand covers the face: that neither starts a drift nor ends one. */
function kindOf(reading: Seen): DriftKind | null {
  if (reading.faceVisible) return "looked-away";
  if (!reading.bodyVisible) return "left-chair";
  return reading.handOverFace ? null : "looked-down";
}

function isReal(open: OpenDrift): boolean {
  return open.endMs - open.startMs >= DRIFT_MIN_MS;
}

/** A mixed drift takes the kind with the most time. */
function toDrift(open: OpenDrift): Drift {
  const kinds = Object.keys(open.byKind) as DriftKind[];
  const kind = kinds.reduce((a, b) => (open.byKind[b] > open.byKind[a] ? b : a));
  return { startMs: Math.round(open.startMs), lengthMs: Math.round(open.endMs - open.startMs), kind };
}

/** Moves the log forward by `ms` of tracked time. */
export function stepDrift(log: DriftLog, reading: Seen, onWork: boolean, ms: number): DriftLog {
  if (ms <= 0) return log;
  const nowMs = log.nowMs + ms;
  if (onWork) {
    const open = log.open && { ...log.open, backMs: log.open.backMs + ms };
    if (open && open.backMs < DRIFT_MIN_MS) return { ...log, nowMs, open };
    const real = open !== null && isReal(open);
    // A blip gives its return time back to the running streak.
    const streakMs = real ? open.backMs : log.streakMs + (open ? open.backMs : ms);
    return {
      nowMs,
      streakMs,
      longestFocusMs: Math.max(log.longestFocusMs, streakMs),
      drifts: real ? [...log.drifts, toDrift(open)] : log.drifts,
      open: null,
    };
  }
  const kind = kindOf(reading);
  if (kind === null) return { ...log, nowMs, open: log.open && { ...log.open, backMs: 0 } };
  const open = log.open ?? {
    startMs: log.nowMs,
    endMs: log.nowMs,
    backMs: 0,
    byKind: { "looked-away": 0, "looked-down": 0, "left-chair": 0 },
  };
  return {
    ...log,
    nowMs,
    open: { ...open, endMs: nowMs, backMs: 0, byKind: { ...open.byKind, [kind]: open.byKind[kind] + ms } },
  };
}

/** Closes an open drift and gives the two values a session saves. */
export function finishDrift(log: DriftLog): { drifts: Drift[]; longestFocusMs: number } {
  const { open } = log;
  const real = open !== null && isReal(open);
  const last = real ? open.backMs : log.streakMs + (open?.backMs ?? 0);
  return {
    drifts: real ? [...log.drifts, toDrift(open)] : log.drifts,
    longestFocusMs: Math.round(Math.max(log.longestFocusMs, last)),
  };
}
