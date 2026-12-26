import { useRef, useState } from "react";
import { setTimerHost } from "../tracking/frameTimer";

// TypeScript has no types for Document Picture-in-Picture yet. This is the part used here.
declare global {
  interface Window {
    documentPictureInPicture?: { requestWindow: (options: { width: number; height: number }) => Promise<Window> };
  }
}

const SIZE = { width: 340, height: 230 };

/** Clones the tags instead of reading their rules, which the browser blocks for the Google Fonts sheet. */
function copyStyles(to: Document) {
  for (const sheet of document.querySelectorAll<HTMLElement>('style, link[rel="stylesheet"]')) {
    const copy = to.importNode(sheet, true);
    if (sheet instanceof HTMLLinkElement) copy.setAttribute("href", sheet.href);
    to.head.append(copy);
  }
}

/** The always-on-top window. While it is open, tracking runs on its timers, because a hidden tab slows its own. */
export function useMiniWindow() {
  const [win, setWin] = useState<Window | null>(null);
  const current = useRef<Window | null>(null);
  const wanted = useRef(false);

  const forget = (closed: Window) => {
    if (current.current !== closed) return;
    current.current = null;
    setTimerHost(null);
    setWin(null);
  };

  /** Must be called straight from a click, or the browser refuses. A refusal leaves the session as it is. */
  const open = () => {
    if (!window.documentPictureInPicture || current.current) return;
    wanted.current = true;
    window.documentPictureInPicture.requestWindow(SIZE).then((next) => {
      if (!wanted.current) {
        next.close();
        return;
      }
      copyStyles(next.document);
      next.document.documentElement.lang = "en";
      next.document.title = "FocusRot";
      next.addEventListener("pagehide", () => forget(next));
      current.current = next;
      setTimerHost(next);
      setWin(next);
    }).catch(() => {});
  };

  const close = () => {
    wanted.current = false;
    const shown = current.current;
    if (!shown) return;
    forget(shown);
    shown.close();
  };

  return { supported: "documentPictureInPicture" in window, win, open, close };
}
