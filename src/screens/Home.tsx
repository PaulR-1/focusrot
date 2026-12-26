import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { DAILY_GOALS, goalFromStored, summarize, withOnline } from "../game/progress";
import type { Meme } from "../memes";
import type { Account } from "../online/account";
import MemePreview from "./MemePreview";
import { formatDuration } from "../sessionClock";
import { getSetting, listSessions, setSetting, type PastSession } from "../storage/focusDb";
import AccountMenu from "./AccountMenu";
import Leaderboard from "./Leaderboard";
import MemeStorage from "./MemeStorage";
import { usePresence } from "./usePresence";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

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
  const recent = sessions ? [...sessions].slice(0, 8).reverse() : [];
  const longest = recent.reduce((max, session) => Math.max(max, session.sessionLengthMs), 0);

  return (
    <main className="home">
      <div className="home-body">
        <header className="home-header">
          <img className="app-icon" src="/focusrot-logo.png" alt="" />
          <h1>FocusRot</h1>
          <button className="pill-button" style={{ marginLeft: "auto" }} onClick={() => setBoardOpen(true)}>
            Leaderboard
          </button>
          <AccountMenu memes={memes} onOpenSettings={onOpenSettings} account={account} progress={progress} />
        </header>

        <section className="home-card home-launch" aria-label="Start session">
          <div className="home-launch-main">
            {chosen && <MemePreview className="home-launch-meme" meme={chosen} />}
            <div className="home-launch-copy">
              <p className="muted">Chosen meme</p>
              <strong>{chosen?.name ?? "Meme"}</strong>
            </div>
            <button className="start-button" onClick={onStart}>
              Start
            </button>
            <button className="pill-button" onClick={onStartDemo}>
              Try without camera
            </button>
          </div>
          <div className="home-focus">
            <dl>
              <div className="home-focus-bonks">
                <dt>Bonks</dt>
                <dd>{sessions ? distractions : "—"}</dd>
              </div>
              <div>
                <dt>Focus</dt>
                <dd>{progress ? formatDuration(progress.totalFocusedMs) : "—"}</dd>
              </div>
              <div>
                <dt>Sessions</dt>
                <dd>{sessions ? sessions.length : "—"}</dd>
              </div>
              <div>
                <dt>Streak</dt>
                <dd>{progress ? progress.streak : "—"}</dd>
              </div>
            </dl>
            {sessions && recent.length > 0 && (
              <div className="focus-bars" role="group" aria-label="Recent sessions">
                {recent.map((session) => (
                  <button
                    key={session.id}
                    className="focus-bar"
                    style={{ "--h": longest === 0 ? "100%" : `${Math.max(18, Math.round((session.sessionLengthMs / longest) * 100))}%` } as CSSProperties}
                    onClick={() => onOpenSession(session)}
                    aria-label={`${dateFormat.format(session.finishedAt)}, ${formatDuration(session.sessionLengthMs)} session, ${session.distractions} ${session.distractions === 1 ? "Bonk" : "Bonks"}`}
                  />
                ))}
              </div>
            )}
            {sessions && recent.length === 0 && <p className="muted focus-empty">Your focus shows up here after the first session.</p>}
          </div>
          <div className="home-focus" role="group" aria-label="Your progress">
            <dl>
              <div>
                <dt>Rank this week</dt>
                <dd>{progress ? progress.rank : "—"}</dd>
              </div>
              <div>
                <dt>Level</dt>
                <dd>{progress ? progress.level : "—"}</dd>
              </div>
              <div>
                <dt>XP</dt>
                <dd>{progress ? progress.xp : "—"}</dd>
              </div>
              <div>
                <dt>Today</dt>
                <dd>{progress ? `${todayMinutes}/${goal}` : "—"}</dd>
              </div>
            </dl>
            <label className="muted">
              {todayMinutes >= goal ? "Daily goal reached" : "Daily goal"}{" "}
              <select value={goal} onChange={(event) => changeGoal(Number(event.target.value))}>
                {DAILY_GOALS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {minutes} min
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <MemeStorage memes={memes} chosenId={chosenMemeId} onChoose={onChooseMeme} onAdd={onAddMeme} onRemove={onRemoveMeme} />

        <section className="home-card home-card--sessions">
          <h2>Past sessions</h2>
          {sessions === null && <p className="muted">Loading sessions…</p>}
          {sessions && sessions.length === 0 && (
            <p className="muted">Nothing here yet. Press start to begin your first session.</p>
          )}
          {sessions && sessions.length > 0 && (
            <ul className="session-list">
              {sessions.map((s) => (
                <li key={s.id}>
                  <button
                    onClick={() => onOpenSession(s)}
                    aria-label={`${dateFormat.format(s.finishedAt)}, ${formatDuration(s.sessionLengthMs)} session, ${s.distractions} ${s.distractions === 1 ? "Bonk" : "Bonks"}`}
                  >
                    <span className="session-when">{dateFormat.format(s.finishedAt)}</span>
                    <span className="session-meta">
                      <span className="session-length">{formatDuration(s.sessionLengthMs)}</span>
                      <span className="session-count">
                        {s.distractions} {s.distractions === 1 ? "Bonk" : "Bonks"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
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
