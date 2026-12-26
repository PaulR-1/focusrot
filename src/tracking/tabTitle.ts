import { focusState, type Focus } from "./focusState.ts";

const NAME = "FocusRot";
/** Redder than a blink gets, so the title does not flash on every blip. */
const TITLE_REDNESS = 0.2;

/** The browser tab's title. `watching` is false on pause and outside a session. */
export function tabTitle(watching: boolean, focus: Focus): string {
  if (!watching) return NAME;
  const state = focusState(focus);
  if (state === "left-work") return `BONK! · ${NAME}`;
  if (state === "left-chair") return `Come back · ${NAME}`;
  if (state === "drifting" && focus.redness >= TITLE_REDNESS) return `Look back · ${NAME}`;
  return NAME;
}
