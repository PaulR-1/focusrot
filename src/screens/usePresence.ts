import { useEffect, useRef, useState, type TransitionEvent } from "react";

export type PresencePhase = "starting" | "open" | "ending";

export type Presence = { mounted: boolean; phase: PresencePhase };

/** Longer than any close animation. Removes the card even if its transition never reports an end. */
const CLOSE_FALLBACK_MS = 400;

/** What to show once `open` changes. Returns the same object when nothing has to move. */
export function nextPresence(open: boolean, presence: Presence): Presence {
  if (open && !presence.mounted) return { mounted: true, phase: "starting" };
  // Reopened while still closing: without this the card stays invisible and blocks clicks.
  if (open && presence.phase === "ending") return { mounted: true, phase: "open" };
  if (!open && presence.mounted && presence.phase === "open") return { mounted: true, phase: "ending" };
  if (!open && presence.mounted && presence.phase === "starting") return { mounted: false, phase: "ending" };
  return presence;
}

export function usePresence(open: boolean): {
  mounted: boolean;
  phase: PresencePhase;
  onTransitionEnd: (event: TransitionEvent<HTMLElement>) => void;
} {
  const [presence, setPresence] = useState<Presence>(
    open ? { mounted: true, phase: "starting" } : { mounted: false, phase: "ending" },
  );
  const openRef = useRef(open);
  openRef.current = open;
  const frame = useRef(0);

  const next = nextPresence(open, presence);
  if (next !== presence) setPresence(next);

  useEffect(() => {
    if (!presence.mounted || presence.phase !== "starting") return;
    const outer = requestAnimationFrame(() => {
      frame.current = requestAnimationFrame(() => {
        setPresence((current) =>
          current.phase === "starting" ? { mounted: true, phase: "open" } : current,
        );
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(frame.current);
    };
  }, [presence.mounted, presence.phase]);

  useEffect(() => {
    if (!presence.mounted || presence.phase !== "ending") return;
    const timer = setTimeout(() => {
      setPresence((current) =>
        current.mounted && current.phase === "ending" ? { mounted: false, phase: "ending" } : current,
      );
    }, CLOSE_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [presence.mounted, presence.phase]);

  const onTransitionEnd = (event: TransitionEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.propertyName !== "opacity") return;
    if (openRef.current) return;
    setPresence({ mounted: false, phase: "ending" });
  };

  return {
    mounted: presence.mounted,
    phase: presence.phase,
    onTransitionEnd,
  };
}
