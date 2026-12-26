import { useEffect, useRef } from "react";
import type { Reading } from "./faceTracking";
import { startFrameLoop } from "./frameTimer.ts";

const FRAME_INTERVAL_MS = 33;

/** The mouse as a gaze. With a safe angle of 0, 0 the safe area is the middle half of the window each way. */
export function demoReading(x: number, y: number, width: number, height: number): Reading {
  return {
    faceVisible: true,
    bodyVisible: true,
    handOverFace: false,
    yaw: (x / width) * 80 - 40,
    pitch: 24 - (y / height) * 48,
    faceBox: null,
  };
}

/** The mouse left the window, so nobody is in the chair. */
export const DEMO_GONE: Reading = { faceVisible: false, bodyVisible: false, handOverFace: false, yaw: 0, pitch: 0, faceBox: null };

/** Stands in for the camera: calls `onReading` with where the mouse is, as often as the real tracking does. */
export function useDemoGaze(active: boolean, onReading: (reading: Reading, seconds: number) => void) {
  const callback = useRef(onReading);
  callback.current = onReading;

  useEffect(() => {
    if (!active) return;
    // Before the first mouse move, the eyes are on the work.
    let reading = demoReading(0.5, 0.5, 1, 1);
    let lastFrame = 0;
    const onMove = (event: MouseEvent) => {
      reading = demoReading(event.clientX, event.clientY, window.innerWidth, window.innerHeight);
    };
    const onLeave = () => {
      reading = DEMO_GONE;
    };
    const page = document.documentElement;
    page.addEventListener("mousemove", onMove);
    page.addEventListener("mouseleave", onLeave);
    const stop = startFrameLoop(() => {
      const now = performance.now();
      const seconds = lastFrame ? Math.min(1, (now - lastFrame) / 1000) : 0;
      lastFrame = now;
      callback.current(reading, seconds);
    }, FRAME_INTERVAL_MS);
    return () => {
      stop();
      page.removeEventListener("mousemove", onMove);
      page.removeEventListener("mouseleave", onLeave);
    };
  }, [active]);
}
