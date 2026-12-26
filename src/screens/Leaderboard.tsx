import { useEffect, useState, type TransitionEvent } from "react";
import { focusRate, weekStart } from "../game/progress";
import { SAMPLE_MEMES } from "../memes";
import type { Account } from "../online/account";
import type { Board, BoardRow } from "../online/board";
import { BUCKET_MINUTES, curvePosition, stackDots, topPercent } from "../online/curve";
import { formatDuration } from "../sessionClock";
import { playDrop } from "../uiSound";
import { useDialog } from "./useDialog";
import type { PresencePhase } from "./usePresence";

const resetFormat = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const WIDTH = 400;
const BASE = 112;
const TOP = 22;
const DOT = 10;
/** Edges that get a label. All twelve would run into each other. */
const LABELLED = [0, 30, 60, 120, 300, 600, 1800];

const minutesText = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${minutes / 60} h`);

function rangeText(bucket: number): string {
  const next = BUCKET_MINUTES[bucket + 1];
  return next === undefined ? `${minutesText(BUCKET_MINUTES[bucket])} or more` : `${minutesText(BUCKET_MINUTES[bucket])} to ${minutesText(next)}`;
}

/** Passes between neighbouring ranges, so the line never dips below zero or invents a higher peak. */
function curvePath(counts: number[]): string {
  const step = WIDTH / counts.length;
  const most = Math.max(1, ...counts);
  const points = [[0, BASE], ...counts.map((n, i) => [(i + 0.5) * step, BASE - (n / most) * (BASE - TOP)]), [WIDTH, BASE]];
  let path = `M0 ${BASE}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nextX, nextY] = points[i + 1];
    path += ` Q${x} ${y} ${(x + nextX) / 2} ${(y + nextY) / 2}`;
  }
  return `${path} L${WIDTH} ${BASE}`;
}

function Graph({ board, summary }: { board: Board; summary: string }) {
  const step = WIDTH / BUCKET_MINUTES.length;
  const mine = board.me ? curvePosition(board.mySec) * WIDTH : null;
  const xs = (board.dots ?? []).map((seconds) => Math.min(WIDTH - DOT / 2, Math.max(DOT / 2, curvePosition(seconds) * WIDTH)));
  const levels = stackDots(xs, DOT);
  const rise = Math.min(DOT, (BASE - TOP) / Math.max(1, ...levels));
  const myDot = board.dots?.indexOf(board.mySec) ?? -1;
  // Above every dot it could cover, or above your line on the curve.
  const nearby = levels.filter((_, i) => mine !== null && Math.abs(xs[i] - mine) < 18);
  const labelY = board.dots ? BASE - DOT - 6 - Math.max(0, ...nearby) * rise : 11;
  const labelX = mine === null ? 0 : Math.min(WIDTH - 14, Math.max(14, mine));
  return (
    <svg className="board-graph" viewBox={`0 0 ${WIDTH} 134`} role="img" aria-label={`Focused time this week, all players. ${summary}`}>
      {board.buckets && <path className="board-curve" d={curvePath(board.buckets)} />}
      <line className="board-axis" x1="0" x2={WIDTH} y1={BASE} y2={BASE} />
      {BUCKET_MINUTES.map((minutes, i) =>
        LABELLED.includes(minutes) ? (
          <text key={minutes} x={i * step} y={BASE + 16} textAnchor={i === 0 ? "start" : "middle"}>
            {minutes === 0 ? "0" : minutesText(minutes)}
          </text>
        ) : null,
      )}
      {xs.map((x, i) => (
        <circle key={i} className={board.me && i === myDot ? "board-dot board-dot--me" : "board-dot"} cx={x} cy={BASE - DOT / 2 - 1 - levels[i] * rise} r={DOT / 2 - 1}>
          <title>{formatDuration(board.dots![i] * 1000)}</title>
        </circle>
      ))}
      {mine !== null && (
        <>
          {board.buckets && <line className="board-me" x1={mine} x2={mine} y1={TOP - 6} y2={BASE} />}
          <text className="board-me-label" x={labelX} y={labelY} textAnchor="middle">
            You
          </text>
        </>
      )}
      {board.buckets?.map((players, i) => (
        <rect key={i} x={i * step} y="0" width={step} height={BASE} fill="transparent">
          <title>{`${rangeText(i)}: ${players} ${players === 1 ? "player" : "players"}`}</title>
        </rect>
      ))}
    </svg>
  );
}

function Row({ row, rank, mine }: { row: BoardRow; rank: number; mine: boolean }) {
  const meme = SAMPLE_MEMES.find((sample) => sample.id === row.favouriteMemeId);
  const rate = focusRate(row.focusedSec, row.trackedSec);
  return (
    <tr className={mine ? "board-row--me" : undefined}>
      <td>{rank}</td>
      <td>{meme && <img src={meme.src} alt={meme.name} title={meme.name} />}</td>
      <th scope="row">
        {row.nickname}
        {mine && " (you)"}
      </th>
      <td>{formatDuration(row.focusedSec * 1000)}</td>
      <td>{rate === null ? "—" : `${rate}%`}</td>
    </tr>
  );
}

function BoardView({ board, uid }: { board: Board; uid: string }) {
  if (board.players === 0) return <p>Nobody has played this week yet. Finish a session to be first.</p>;
  const place =
    board.myRank === null
      ? "No score this week yet. Finish a session to join."
      : `Top ${topPercent(board.myRank, board.players)}% this week. Place ${board.myRank} of ${board.players}.`;
  const rankOf = (row: BoardRow) => board.top.findIndex((other) => other.focusedSec === row.focusedSec) + 1;
  const listed = board.top.some((row) => row.uid === uid);
  return (
    <>
      <p>
        <strong>{place}</strong>
      </p>
      <Graph board={board} summary={place} />
      <table className="board">
        <thead>
          <tr>
            <th scope="col">#</th>
            <th scope="col" aria-label="Favourite meme" />
            <th scope="col">Player</th>
            <th scope="col">Focused</th>
            <th scope="col">Rate</th>
          </tr>
        </thead>
        <tbody>
          {board.top.map((row) => (
            <Row key={row.uid} row={row} rank={rankOf(row)} mine={row.uid === uid} />
          ))}
          {board.me && board.myRank !== null && !listed && <Row row={board.me} rank={board.myRank} mine />}
        </tbody>
      </table>
    </>
  );
}

export default function Leaderboard({
  account,
  onClose,
  phase,
  onTransitionEnd,
}: {
  account: Account | null | undefined;
  onClose: () => void;
  phase: PresencePhase;
  onTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
}) {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [signInFailed, setSignInFailed] = useState(false);
  const dialogRef = useDialog(onClose);
  const uid = account?.uid;
  const mySec = account?.weekFocusedSec;

  // Loads again when your own score changes. The old board stays up meanwhile.
  useEffect(() => {
    if (!uid) {
      setBoard(null);
      return;
    }
    let cancelled = false;
    setFailed(false);
    import("../online/board")
      .then(({ loadBoard }) => loadBoard(uid))
      .then(
        (next) => !cancelled && setBoard(next),
        (error) => {
          console.warn("Leaderboard did not load", error);
          if (!cancelled) setFailed(true);
        },
      );
    return () => {
      cancelled = true;
    };
  }, [uid, mySec, attempt]);

  const signIn = async () => {
    setSignInFailed(false);
    try {
      await (await import("../online/account")).signIn();
    } catch (error) {
      console.warn("Sign-in failed", error);
      setSignInFailed(true);
    }
  };

  return (
    <div
      className="settings-backdrop"
      data-phase={phase}
      onTransitionEnd={onTransitionEnd}
      onClick={() => {
        playDrop();
        onClose();
      }}
    >
      <div className="settings" data-phase={phase} ref={dialogRef} onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="board-title">
        <h2 id="board-title">Leaderboard</h2>
        {account === null && (
          <>
            <p>Sign in to compete.</p>
            <button className="pill-button pill-button--primary" onClick={signIn}>
              Sign in with Google
            </button>
            {signInFailed && <p role="status">Could not sign in. Check your internet, allow pop-ups, and try again.</p>}
          </>
        )}
        {account?.known && !account.nickname && <p>Pick a nickname in Profile to join.</p>}
        {failed ? (
          <>
            <p role="status">Could not load the leaderboard. Check your internet.</p>
            <button className="pill-button" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </button>
          </>
        ) : (
          account !== null && (board && uid ? <BoardView board={board} uid={uid} /> : <p className="muted">Loading…</p>)
        )}
        {board && <p className="muted">Starts again {resetFormat.format(weekStart(board.week + 1))}.</p>}
        <button className="pill-button" data-sound="drop" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
