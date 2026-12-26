import type { CSSProperties } from "react";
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
    <main className="results">
      <h1>Session stats</h1>
      <div className="results-eye">
        <div className="goal-ring" style={{ "--part": `${rate ?? 0}%` } as CSSProperties}>
          <div className="iris">
            <div className="results-pupil">
              <strong data-long={stats.distractions > 99 || undefined}>{stats.distractions}</strong>
              {stats.distractions === 1 ? "Bonk" : "Bonks"}
            </div>
          </div>
        </div>
      </div>
      <p className="results-note">
        {isCleanRun(stats.distractions, stats.focusedMs) ? "Clean run. Nothing bonked you." : "Times the meme bonked you."}
        {demo && <strong> Demo run. Nothing was saved.</strong>}
      </p>
      <dl className="stats">
        {!demo && (
          <div>
            <dt>XP earned</dt>
            <dd>{xpFor(stats.focusedMs ?? 0)}</dd>
            <dd className="stats-help">1 XP for each focused minute.</dd>
          </div>
        )}
        <div>
          <dt>Focused time</dt>
          <dd>{stats.focusedMs === undefined ? "—" : formatDuration(stats.focusedMs)}</dd>
          <dd className="stats-help">Time your eyes were on the work.</dd>
        </div>
        <div>
          <dt>Longest focus</dt>
          <dd>{stats.longestFocusMs === undefined || !stats.trackedMs ? "—" : formatDuration(stats.longestFocusMs)}</dd>
          <dd className="stats-help">The most focused time between two drifts.</dd>
        </div>
        <div>
          <dt>Focus rate</dt>
          <dd>{rate === null ? "—" : `${rate}%`}</dd>
          <dd className="stats-help">Focused time out of the time FocusRot was watching.</dd>
        </div>
        <div>
          <dt>Session length</dt>
          <dd>{formatDuration(stats.sessionLengthMs)}</dd>
          <dd className="stats-help">How long it ran. Pause is left out.</dd>
        </div>
        <div>
          <dt>Elapsed time</dt>
          <dd>{formatDuration(stats.elapsedMs)}</dd>
          <dd className="stats-help">The whole sitting, pause included.</dd>
        </div>
      </dl>
      <DriftBar drifts={stats.drifts} trackedMs={stats.trackedMs} />
      <button className="finish-button" onClick={onFinish}>
        Finish
      </button>
    </main>
  );
}
