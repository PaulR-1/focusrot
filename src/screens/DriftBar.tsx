import type { Drift } from "../game/timeline";

/** The session as one bar, with a coloured part for each drift. */
export default function DriftBar({ drifts, trackedMs }: { drifts?: Drift[]; trackedMs?: number }) {
  if (!drifts || !trackedMs) return null;
  return null;
}
