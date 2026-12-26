type TimerHost = Pick<Window, "setTimeout" | "clearTimeout">;
type Loop = { tick: () => void; ms: number; id: number; host: TimerHost };

const page = globalThis as unknown as TimerHost;
const loops = new Set<Loop>();
let host = page;

function arm(loop: Loop) {
  loop.host = host;
  loop.id = host.setTimeout(() => {
    arm(loop);
    loop.tick();
  }, loop.ms);
}

/** Calls `tick` every `ms` until the returned function is called. A timer, not animation frames: Chrome nearly stops those when the tab is hidden. */
export function startFrameLoop(tick: () => void, ms: number): () => void {
  const loop: Loop = { tick, ms, id: 0, host };
  loops.add(loop);
  arm(loop);
  return () => {
    loops.delete(loop);
    loop.host.clearTimeout(loop.id);
  };
}

/** Moves every running loop onto another window's timers, or back to this page's with null. */
export function setTimerHost(next: TimerHost | null) {
  host = next ?? page;
  for (const loop of loops) {
    loop.host.clearTimeout(loop.id);
    arm(loop);
  }
}
