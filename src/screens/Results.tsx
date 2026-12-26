import { formatDuration } from "../sessionClock";

export type SessionStats = {
  sessionLengthMs: number;
  elapsedMs: number;
  distractions: number;
  /** Missing on sessions saved before focused time was counted. */
  focusedMs?: number;
  trackedMs?: number;
};

function focusRateText(focusedMs?: number, trackedMs?: number): string {
  if (focusedMs === undefined || !trackedMs) return "—";
  return `${Math.round((focusedMs / trackedMs) * 100)}%`;
}

export default function Results({ stats, onFinish }: { stats: SessionStats; onFinish: () => void }) {
  return (
    <main className="results">
      <h1>Session stats</h1>
      <dl className="stats">
        <div className="stats-hero">
          <dt>Bonks</dt>
          <dd>{stats.distractions}</dd>
          <p>Times the meme bonked you.</p>
        </div>
        <div>
          <dt>Focused time</dt>
          <dd>{stats.focusedMs === undefined ? "—" : formatDuration(stats.focusedMs)}</dd>
          <p>Time your eyes were on the work.</p>
        </div>
        <div>
          <dt>Focus rate</dt>
          <dd>{focusRateText(stats.focusedMs, stats.trackedMs)}</dd>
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
      <button className="start-button" onClick={onFinish}>
        Finish
      </button>
    </main>
  );
}
