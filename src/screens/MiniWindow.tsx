import type { Meme } from "../memes";
import type { Focus } from "../tracking/focusState";

export type MiniView = "ready" | "running" | "paused" | "not-watching";

/** The small always-on-top window that shows the session while you work elsewhere. */
export default function MiniWindow(_: { win: Window; focus: Focus; meme: Meme; lengthMs: number; view: MiniView }) {
  return null;
}
