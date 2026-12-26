import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { DAILY_GOALS, goalFromStored, summarize, withOnline } from "../game/progress";
import type { Meme } from "../memes";
import type { Account } from "../online/account";
import MemePreview from "./MemePreview";
import { formatDuration } from "../sessionClock";
import { getSetting, listSessions, setSetting, type PastSession } from "../storage/focusDb";
import AccountMenu from "./AccountMenu";
import Eye from "./Eye";
import Leaderboard from "./Leaderboard";
import MemeStorage from "./MemeStorage";
import { usePresence } from "./usePresence";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const bonksText = (bonks: number) => `${bonks} ${bonks === 1 ? "Bonk" : "Bonks"}`;

const sessionLabel = (session: PastSession) =>
  `${dateFormat.format(session.finishedAt)}, ${formatDuration(session.sessionLengthMs)} session, ${bonksText(session.distractions)}`;

/** Scrolls to a section below the first screen, and moves the keyboard there too. */
function goTo(id: "memes" | "sessions") {
  const heading = document.getElementById(id);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
}

export default function Home({
  onStart,
  onStartDemo,
  memes,
  chosenMemeId,
  onChooseMeme,
  onAddMeme,
  onRemoveMeme,
  onOpenSession,
  onOpenSettings,
  sessionsEpoch,
  account,
}: {
  onStart: () => void;
  onStartDemo: () => void;
  memes: Meme[];
  chosenMemeId: string;
  onChooseMeme: (id: string) => void;
  onAddMeme: (meme: Meme) => Promise<void>;
  onRemoveMeme: (id: string) => void;
  onOpenSession: (session: PastSession) => void;
  onOpenSettings: () => void;
  sessionsEpoch: number;
  account: Account | null | undefined;
}) {
  const [sessions, setSessions] = useState<PastSession[] | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const boardPresence = usePresence(boardOpen);
  const [goal, setGoal] = useState(() => goalFromStored(undefined));

  useEffect(() => {
    listSessions().then(setSessions, () => setSessions([]));
  }, [sessionsEpoch]);

  useEffect(() => {
    getSetting<unknown>("dailyGoalMinutes").then((saved) => setGoal(goalFromStored(saved)), () => {});
  }, []);

  const changeGoal = (minutes: number) => {
    setGoal(minutes);
    setSetting("dailyGoalMinutes", minutes).catch(() => {});
  };

  const chosen = memes.find((meme) => meme.id === chosenMemeId) ?? memes[0];
  const progress = sessions && withOnline(summarize(sessions, Date.now()), account ?? null);
  const todayMinutes = Math.floor((progress?.todayFocusedMs ?? 0) / 60_000);
  const distractions = sessions?.reduce((total, session) => total + session.distractions, 0) ?? 0;
  const last = sessions?.[0];
  const recent = sessions ? [...sessions].slice(0, 8).reverse() : [];
  const longest = recent.reduce((max, session) => Math.max(max, session.sessionLengthMs), 0);

  return (
    <main className="home">
      <div className="home-stage">
        <header className="home-header">
          <h1>FocusRot</h1>
          <button className="home-link" onClick={() => setBoardOpen(true)}>
            Leaderboard
          </button>
          <AccountMenu memes={memes} onOpenSettings={onOpenSettings} account={account} progress={progress} />
        </header>

        <section className="home-main" aria-label="Start session">
          <div className="home-eye">
            <Eye>
              <div className="goal-ring" style={{ "--part": `${Math.min(100, (todayMinutes / goal) * 100)}%` } as CSSProperties}>
                <div className="iris">
                  <button className="home-start" onClick={onStart}>
                    Start
                  </button>
                </div>
              </div>
            </Eye>
            <button className="pill-button home-try" onClick={onStartDemo}>
              Try without camera
            </button>
          </div>
        </section>

        <div className="home-footer">
          <div className="home-meme">
            {chosen && <MemePreview meme={chosen} />}
            <div>
              <strong>{chosen?.name ?? "Meme"}</strong>
              <button className="text-button" onClick={() => goTo("memes")}>
                Change meme
              </button>
            </div>
          </div>
          <div className="home-today" role="group" aria-label="Your progress">
            <p className="home-goal">
              {progress ? todayMinutes : "—"} of{" "}
              <select aria-label="Daily goal" value={goal} onChange={(event) => changeGoal(Number(event.target.value))}>
                {DAILY_GOALS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min
                  </option>
                ))}
              </select>{" "}
              today
            </p>
            {progress && (
              <p className="home-progress">
                {todayMinutes >= goal && "Daily goal reached, "}
                <strong>{progress.streak}-day streak</strong>, {progress.rank}, level {progress.level}, {progress.xp} XP
              </p>
            )}
          </div>
          <div className="home-last">
            {last && (
              <p>
                <strong>{dateFormat.format(last.finishedAt)}</strong>
                <br />
                {formatDuration(last.sessionLengthMs)}, {bonksText(last.distractions)}
              </p>
            )}
            <button className="text-button" onClick={() => goTo("sessions")}>
              Past sessions
            </button>
          </div>
        </div>
      </div>

      <div className="home-more">
        <MemeStorage memes={memes} chosenId={chosenMemeId} onChoose={onChooseMeme} onAdd={onAddMeme} onRemove={onRemoveMeme} />

        <section className="home-section">
          <h2 id="sessions" tabIndex={-1}>
            Past sessions
          </h2>
          {sessions === null && <p className="muted">Loading sessions…</p>}
          {sessions && sessions.length === 0 && (
            <p className="muted">Nothing here yet. Press start to begin your first session.</p>
          )}
          {sessions && sessions.length > 0 && (
            <>
              <dl className="totals">
                <div>
                  <dt>Bonks</dt>
                  <dd>{distractions}</dd>
                </div>
                <div>
                  <dt>Focus</dt>
                  <dd>{progress ? formatDuration(progress.totalFocusedMs) : "—"}</dd>
                </div>
                <div>
                  <dt>Sessions</dt>
                  <dd>{sessions.length}</dd>
                </div>
              </dl>
              <div className="focus-bars" role="group" aria-label="Recent sessions">
                {recent.map((session) => (
                  <button
                    key={session.id}
                    className="focus-bar"
                    style={{ "--h": longest === 0 ? "100%" : `${Math.max(18, Math.round((session.sessionLengthMs / longest) * 100))}%` } as CSSProperties}
                    onClick={() => onOpenSession(session)}
                    aria-label={sessionLabel(session)}
                  />
                ))}
              </div>
              <ul className="session-list">
                {sessions.map((session) => (
                  <li key={session.id}>
                    <button onClick={() => onOpenSession(session)} aria-label={sessionLabel(session)}>
                      <span>{dateFormat.format(session.finishedAt)}</span>
                      <span>
                        <strong>{formatDuration(session.sessionLengthMs)}</strong>, {bonksText(session.distractions)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
      {boardPresence.mounted &&
        createPortal(
          <Leaderboard
            account={account}
            onClose={() => setBoardOpen(false)}
            phase={boardPresence.phase}
            onTransitionEnd={boardPresence.onTransitionEnd}
          />,
          document.body,
        )}
    </main>
  );
}
