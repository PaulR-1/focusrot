import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { Meme } from "../memes";
import { formatDuration } from "../sessionClock";
import { focusState, rgba, showMeme, type Focus, type FocusState } from "../tracking/focusState";

export type MiniView = "ready" | "running" | "paused" | "not-watching";

const VIEW_WORDS: Record<Exclude<MiniView, "running">, string> = {
  ready: "Getting ready",
  paused: "Paused",
  "not-watching": "Not watching",
};

const STATE_WORDS: Record<FocusState, string> = {
  "on-work": "On the work",
  drifting: "Drifting",
  "left-work": "BONK !",
  "face-hidden": "Can't see your face",
  "left-chair": "Left the chair",
};

/** The session in a small always-on-top window. Silent: the session screen already plays every sound. */
export default function MiniWindow({
  win,
  focus,
  meme,
  lengthMs,
  view,
  demo,
}: {
  win: Window;
  focus: Focus;
  meme: Meme;
  lengthMs: number;
  view: MiniView;
  demo: boolean;
}) {
  const bonking = view === "running" && showMeme(focus);
  return createPortal(
    <main className={`mini${bonking ? " mini--bonk" : ""}`} style={{ "--focus": rgba(focus.border, 1) } as CSSProperties}>
      {bonking &&
        (meme.kind === "video" ? (
          <video className="mini-meme" src={meme.src} autoPlay muted loop playsInline />
        ) : (
          <img className="mini-meme" src={meme.src} alt={meme.name} />
        ))}
      <div className="mini-text">
        {demo && <p className="mini-demo">Demo</p>}
        <p className="mini-time">{formatDuration(lengthMs)}</p>
        <p className="mini-state">{view === "running" ? STATE_WORDS[focusState(focus)] : VIEW_WORDS[view]}</p>
        <p className="mini-bonks">
          {focus.distractions} {focus.distractions === 1 ? "Bonk" : "Bonks"}
        </p>
      </div>
    </main>,
    win.document.body,
  );
}
