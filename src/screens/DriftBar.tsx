import type { CSSProperties } from "react";
import type { Drift, DriftKind } from "../game/timeline";
import { formatDuration } from "../sessionClock";

const KINDS: { kind: DriftKind; label: string }[] = [
  { kind: "looked-away", label: "Looked away" },
  { kind: "looked-down", label: "Looked down" },
  { kind: "left-chair", label: "Left the chair" },
];

/** The session as one bar, with a coloured part for each drift. Nothing for a session saved before drifts were recorded. */
export default function DriftBar({ drifts, trackedMs }: { drifts?: Drift[]; trackedMs?: number }) {
  if (!drifts || !trackedMs) return null;
  const totals = KINDS.flatMap(({ kind, label }) => {
    const same = drifts.filter((drift) => drift.kind === kind);
    if (same.length === 0) return [];
    const ms = same.reduce((sum, drift) => sum + drift.lengthMs, 0);
    return [{ kind, text: `${label}: ${same.length}, ${formatDuration(ms)}` }];
  });
  const percent = (ms: number) => `${(ms / trackedMs) * 100}%`;

  return (
    <div className="drifts">
      <div className="drift-bar" aria-hidden="true">
        {drifts.map((drift) => (
          <span
            key={drift.startMs}
            className={`drift-part drift--${drift.kind}`}
            style={{ "--at": percent(drift.startMs), width: percent(drift.lengthMs) } as CSSProperties}
          />
        ))}
      </div>
      {totals.length === 0 ? (
        <p className="drift-none">No drifts</p>
      ) : (
        <ul className="drift-legend">
          {totals.map(({ kind, text }) => (
            <li key={kind}>
              <span className={`drift-key drift--${kind}`} aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
