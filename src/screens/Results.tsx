import { focusRate, isCleanRun, xpFor } from "../game/progress";
import type { Drift } from "../game/timeline";
import { formatDuration } from "../sessionClock";
import DriftBar from "./DriftBar";

export type SessionStats = {
  sessionLengthMs: number;
  elapsedMs: number;
  distractions: number;
  /** Missing on sessions saved before focused time was counted. */
  focusedMs?: number;
  trackedMs?: number;
  /** Missing on sessions saved before drifts were recorded. */
  drifts?: Drift[];
  longestFocusMs?: number;
};

export default function Results({ stats, demo, onFinish }: { stats: SessionStats; demo: boolean; onFinish: () => void }) {
  const rate = focusRate(stats.focusedMs, stats.trackedMs);
  return (
    // "safe" keeps the title reachable when the stats are taller than the window.
    <main className="results" style={{ justifyContent: "safe center" }}>
      <h1>Session stats</h1>
      {demo && <p>Demo run. Nothing was saved.</p>}
      <dl className="stats">
        <div className="stats-hero">
          <dt>Bonks</dt>
          <dd>{stats.distractions}</dd>
          <p>{isCleanRun(stats.distractions, stats.focusedMs) ? "Clean run. Nothing bonked you." : "Times the meme bonked you."}</p>
        </div>
        {!demo && (
          <div style={{ gridColumn: "1 / -1" }}>
            <dt>XP earned</dt>
            <dd>{xpFor(stats.focusedMs ?? 0)}</dd>
            <p>1 XP for each focused minute.</p>
          </div>
        )}
        <div>
          <dt>Focused time</dt>
          <dd>{stats.focusedMs === undefined ? "—" : formatDuration(stats.focusedMs)}</dd>
          <p>Time your eyes were on the work.</p>
        </div>
        <div>
          <dt>Focus rate</dt>
          <dd>{rate === null ? "—" : `${rate}%`}</dd>
          <p>Focused time out of the time FocusRot was watching.</p>
        </div>
        <div>
          <dt>Session length</dt>
          <dd>{formatDuration(stats.sessionLengthMs)}</dd>
          <p>How long it ran. Pause is left out.</p>
        </div>
        <div>
          <dt>Elapsed time</dt>
          <dd>{formatDuration(stats.elapsedMs)}</dd>
          <p>The whole sitting, pause included.</p>
        </div>
      </dl>
      <DriftBar drifts={stats.drifts} trackedMs={stats.trackedMs} />
      <button className="start-button" onClick={onFinish}>
        Finish
      </button>
    </main>
  );
}
