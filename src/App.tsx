import { useCallback, useEffect, useRef, useState } from "react";
import { finishDrift, START_LOG, stepDrift, type DriftLog } from "./game/timeline";
import { isCustomMeme, memeById, reviveMeme, SAMPLE_MEMES, storedMeme, type Meme } from "./memes";
import Calibration from "./screens/Calibration";
import DemoStage from "./screens/DemoStage";
import FaceSquare from "./screens/FaceSquare";
import Home from "./screens/Home";
import MiniWindow, { type MiniView } from "./screens/MiniWindow";
import Pause from "./screens/Pause";
import Results, { type SessionStats } from "./screens/Results";
import Session from "./screens/Session";
import Settings from "./screens/Settings";
import { useMiniWindow } from "./screens/useMiniWindow";
import { usePresence } from "./screens/usePresence";
import TitleCard from "./screens/TitleCard";
import { elapsedMs, endClock, pauseClock, resumeClock, sessionLengthMs, startClock, type Clock } from "./sessionClock";
import { addSession, deleteSetting, getSetting, setSetting, type PastSession } from "./storage/focusDb";
import type { Account } from "./online/account";
import type { ProfileData } from "./screens/Profile";
import type { Reading } from "./tracking/faceTracking";
import { anglesFromStored, restartFocus, SAFE_COLORS, START_FOCUS, stepFocus, type Angle, type Focus, type Rgb } from "./tracking/focusState";
import { useDemoGaze } from "./tracking/demoGaze";
import { tabTitle } from "./tracking/tabTitle";
import { useTracking } from "./tracking/useTracking";
import { playClick, playDrop, setAmbientVolume, setMemeVolume } from "./uiSound";

type Phase =
  | "home"
  | "calibrating"
  | "recalibrating-home"
  | "starting"
  | "running"
  | "recalibrating-session"
  | "paused"
  | "ending"
  | "results";

const CAMERA_PHASES: Phase[] = [
  "calibrating",
  "recalibrating-home",
  "starting",
  "running",
  "recalibrating-session",
  "paused",
  "ending",
];

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<Phase>("home");
  /** A run without the camera, where the mouse is the gaze. Never saved. */
  const [demo, setDemo] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsPresence = usePresence(settingsOpen);
  const [sessionsEpoch, setSessionsEpoch] = useState(0);
  const [focus, setFocus] = useState<Focus>(START_FOCUS);
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [chosenMemeId, setChosenMemeId] = useState(SAMPLE_MEMES[0].id);
  const [customMemes, setCustomMemes] = useState<Meme[]>([]);
  const memes = [...SAMPLE_MEMES, ...customMemes];
  const [savedAngles, setSavedAngles] = useState<Angle[]>([]);
  const [captureIndex, setCaptureIndex] = useState(0);
  const [memeVolume, setMemeVolumeState] = useState(1);
  const [ambientVolume, setAmbientVolumeState] = useState(1);

  const trackingFocus = phase === "running" && !settingsOpen;
  const trackingFocusRef = useRef(trackingFocus);
  trackingFocusRef.current = trackingFocus;
  const safeRef = useRef<Angle[]>([]);
  const focusRef = useRef<Focus>(START_FOCUS);
  const driftRef = useRef<DriftLog>(START_LOG);
  const clockRef = useRef<Clock | null>(null);
  const [lengthMs, setLengthMs] = useState(0);
  /** Null when signed out, undefined until Firebase has said which. */
  const [account, setAccount] = useState<Account | null>();
  const accountRef = useRef<Account | null>(undefined);
  accountRef.current = account;

  useEffect(() => {
    getSetting<string>("chosenMemeId").then((id) => id && setChosenMemeId(id));
    getSetting<unknown[]>("customMemes").then((saved) => {
      if (!Array.isArray(saved)) return;
      setCustomMemes(saved.flatMap((meme) => {
        const revived = reviveMeme(meme);
        return revived ? [revived] : [];
      }));
    });
    getSetting<unknown>("calibration").then((saved) => {
      const angles = anglesFromStored(saved);
      if (angles.length === 0) return;
      setSavedAngles(angles);
      safeRef.current = angles;
    });
    getSetting<number>("memeVolume").then((saved) => {
      if (typeof saved !== "number") return;
      setMemeVolume(saved);
      setMemeVolumeState(saved);
    });
    getSetting<number>("ambientVolume").then((saved) => {
      if (typeof saved !== "number") return;
      setAmbientVolume(saved);
      setAmbientVolumeState(saved);
    });
  }, []);

  // Firebase loads in its own file after the first paint, so it does not slow the start or the tracking.
  useEffect(() => {
    let gone = false;
    let stopWatching = () => {};
    import("./online/account").then(({ watchAccount }) => {
      if (!gone) stopWatching = watchAccount(setAccount);
    }).catch(() => setAccount(null));
    return () => {
      gone = true;
      stopWatching();
    };
  }, []);

  const uid = account?.uid;
  const hasNickname = Boolean(account?.nickname);
  // A score that could not be sent goes up when the app opens, or when the internet comes back.
  useEffect(() => {
    if (!uid || !hasNickname) return;
    const send = () => {
      import("./online/scores").then(({ sendPending }) => sendPending()).catch(() => {});
    };
    send();
    window.addEventListener("online", send);
    return () => window.removeEventListener("online", send);
  }, [uid, hasNickname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.sound === "drop") playDrop();
      else playClick();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  /** Rejects when the browser refuses to store it, so the meme never shows without being saved. */
  const addMeme = async (meme: Meme) => {
    const next = [...customMemes, meme];
    await setSetting("customMemes", next.map(storedMeme));
    setCustomMemes(next);
    chooseMeme(meme.id);
  };

  const removeMeme = (id: string) => {
    setCustomMemes((prev) => {
      const next = prev.filter((meme) => meme.id !== id);
      setSetting("customMemes", next.map(storedMeme));
      return next;
    });
    if (chosenMemeId === id) chooseMeme(SAMPLE_MEMES[0].id);
    if (!isCustomMeme(id)) return;
    getSetting<ProfileData>("profile").then((profile) => {
      if (!profile?.favouriteMemeId || profile.favouriteMemeId !== id) return;
      const next = { ...profile };
      delete next.favouriteMemeId;
      setSetting("profile", next);
    });
  };

  const chooseMeme = (id: string) => {
    setChosenMemeId(id);
    setSetting("chosenMemeId", id);
  };

  const onReading = useCallback((reading: Reading, seconds: number) => {
    if (clockRef.current) setLengthMs(sessionLengthMs(clockRef.current, Date.now()));
    if (!trackingFocusRef.current || safeRef.current.length === 0) return;
    const before = focusRef.current;
    const next = stepFocus(before, reading, safeRef.current, seconds);
    driftRef.current = stepDrift(driftRef.current, reading, next.focusedMs > before.focusedMs, next.trackedMs - before.trackedMs);
    focusRef.current = next;
    setFocus(next);
  }, []);

  const watching = CAMERA_PHASES.includes(phase);
  const cameraOn = watching && !demo;
  const { status, reading, pickFace, releaseFace } = useTracking(videoRef, cameraOn, onReading);

  useDemoGaze(watching && demo, onReading);

  const mini = useMiniWindow();
  const title = tabTitle(trackingFocus, focus);
  useEffect(() => {
    document.title = title;
  }, [title]);

  const onCapturing = (index: number) => {
    setCaptureIndex(index);
    // The first spot decides who to follow. Later spots keep following the same person.
    if (index === 0) pickFace();
  };

  const saveAngles = (safes: Angle[]) => {
    const next = safes.slice(0, 3);
    safeRef.current = next;
    setSavedAngles(next);
    setSetting("calibration", next);
  };

  const resetSession = () => {
    focusRef.current = START_FOCUS;
    driftRef.current = START_LOG;
    clockRef.current = null;
    setLengthMs(0);
    setFocus(START_FOCUS);
  };

  /** The safe angle is only held in memory, so the saved ones stay as they are. */
  const startDemo = () => {
    mini.open();
    safeRef.current = [{ yaw: 0, pitch: 0 }];
    resetSession();
    setDemo(true);
    setPhase("starting");
  };

  const onCalibrated = (safes: Angle[]) => {
    saveAngles(safes);
    resetSession();
    setCaptureIndex(0);
    setPhase("starting");
  };

  const onRecalibratedHome = (safes: Angle[]) => {
    saveAngles(safes);
    setCaptureIndex(0);
    setPhase("home");
  };

  const onRecalibratedSession = (safes: Angle[]) => {
    saveAngles(safes);
    focusRef.current = restartFocus(focusRef.current);
    setFocus(focusRef.current);
    setCaptureIndex(0);
    setPhase("running");
  };

  const recalibrate = () => {
    setCaptureIndex(0);
    setSettingsOpen(false);
    releaseFace();
    setPhase(phase === "home" ? "recalibrating-home" : "recalibrating-session");
  };

  const forgetCalibration = () => {
    // Keep the live angles so the border does not freeze if they cancel the new calibrate.
    setSavedAngles([]);
    deleteSetting("calibration").catch(() => {});
    if (phase === "running") {
      setSettingsOpen(false);
      releaseFace();
      setPhase("recalibrating-session");
    } else {
      safeRef.current = [];
    }
  };

  const onStarted = useCallback(() => {
    clockRef.current = startClock(Date.now());
    setPhase("running");
  }, []);

  const pause = () => {
    clockRef.current = pauseClock(clockRef.current!, Date.now());
    setPhase("paused");
  };

  const play = () => {
    clockRef.current = resumeClock(clockRef.current!, Date.now());
    setPhase("running");
  };

  /** Saves right away, so closing the tab on the stats screen loses nothing. */
  const stop = () => {
    // An ended clock means this session is already saved.
    if (clockRef.current!.endedAt !== null) return;
    const now = Date.now();
    const clock = endClock(clockRef.current!, now);
    clockRef.current = clock;
    const { distractions, focusedMs, trackedMs } = focusRef.current;
    const finished: SessionStats = {
      sessionLengthMs: sessionLengthMs(clock, now),
      elapsedMs: elapsedMs(clock, now),
      distractions,
      focusedMs,
      trackedMs,
      ...finishDrift(driftRef.current),
    };
    setStats(finished);
    if (!demo) {
      // Storage can fail (e.g. private mode). The stats still show, and Finish still returns home.
      addSession({ ...finished, finishedAt: now }).catch(() => {});
      const player = accountRef.current?.uid;
      if (player) import("./online/scores").then(({ addScore }) => addScore(player, focusedMs, trackedMs)).catch(() => {});
    }
    mini.close();
    setPhase("ending");
  };

  const onEnded = useCallback(() => setPhase("results"), []);

  const finish = () => {
    if (demo) {
      safeRef.current = savedAngles;
      setDemo(false);
    }
    setPhase("home");
  };

  const openPastSession = (session: PastSession) => {
    setStats(session);
    setPhase("results");
  };

  const faceColor = (): Rgb => {
    if (phase === "running" || phase === "paused") return focus.border;
    const capturing = phase === "calibrating" || phase === "recalibrating-home" || phase === "recalibrating-session";
    if (capturing) return SAFE_COLORS[Math.min(SAFE_COLORS.length - 1, captureIndex)];
    return SAFE_COLORS[0];
  };

  const miniView = (): MiniView => {
    if (trackingFocus) return "running";
    if (phase === "paused") return "paused";
    return phase === "running" || phase === "recalibrating-session" ? "not-watching" : "ready";
  };

  return (
    <div className="app">
      {watching && demo && <DemoStage />}
      {cameraOn && <video ref={videoRef} className="camera" playsInline muted />}
      {cameraOn && reading?.faceBox && (
        <FaceSquare videoRef={videoRef} box={reading.faceBox} color={faceColor()} />
      )}

      {phase === "home" && (
        <Home
          onStart={() => {
            mini.open();
            resetSession();
            setCaptureIndex(0);
            setPhase("calibrating");
          }}
          onStartDemo={startDemo}
          memes={memes}
          chosenMemeId={chosenMemeId}
          onChooseMeme={chooseMeme}
          onAddMeme={addMeme}
          onRemoveMeme={removeMeme}
          onOpenSession={openPastSession}
          onOpenSettings={() => setSettingsOpen(true)}
          sessionsEpoch={sessionsEpoch}
          account={account}
        />
      )}
      {phase === "calibrating" && (
        <Calibration
          status={status}
          reading={reading}
          onCalibrated={onCalibrated}
          onCapturing={onCapturing}
          onCancel={() => {
            mini.close();
            setPhase("home");
          }}
        />
      )}
      {phase === "recalibrating-home" && (
        <Calibration
          status={status}
          reading={reading}
          onCalibrated={onRecalibratedHome}
          onCapturing={onCapturing}
          onCancel={() => setPhase("home")}
        />
      )}
      {phase === "recalibrating-session" && (
        <Calibration
          status={status}
          reading={reading}
          onCalibrated={onRecalibratedSession}
          onCapturing={onCapturing}
          onCancel={() => {
            pickFace();
            setPhase("running");
          }}
        />
      )}
      {phase === "starting" && <TitleCard text="Session Start!" onDone={onStarted} />}
      {(phase === "running" || phase === "paused") && (
        <Session
          focus={focus}
          meme={memeById(chosenMemeId, memes)}
          paused={phase === "paused"}
          demo={demo}
          lengthMs={lengthMs}
          onPause={pause}
          onPlay={play}
          onStop={stop}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMini={mini.supported && !mini.win ? mini.open : undefined}
        />
      )}
      {phase === "paused" && <Pause />}
      {phase === "ending" && <TitleCard text="Session End" ending onDone={onEnded} />}
      {phase === "results" && stats && <Results stats={stats} demo={demo} onFinish={finish} />}

      {mini.win && (
        <MiniWindow win={mini.win} focus={focus} meme={memeById(chosenMemeId, memes)} lengthMs={lengthMs} view={miniView()} demo={demo} />
      )}

      {settingsPresence.mounted && (
        <Settings
          hasCalibration={savedAngles.length > 0}
          angleCount={savedAngles.length}
          showRecalibrate={(phase === "running" || phase === "paused") && !demo}
          memeVolume={memeVolume}
          ambientVolume={ambientVolume}
          onMemeVolume={(value) => {
            setMemeVolume(value);
            setMemeVolumeState(value);
            setSetting("memeVolume", value);
          }}
          onAmbientVolume={(value) => {
            setAmbientVolume(value);
            setAmbientVolumeState(value);
            setSetting("ambientVolume", value);
          }}
          onRecalibrate={recalibrate}
          onForgetCalibration={forgetCalibration}
          onSessionsCleared={() => setSessionsEpoch((n) => n + 1)}
          onClose={() => setSettingsOpen(false)}
          phase={settingsPresence.phase}
          onTransitionEnd={settingsPresence.onTransitionEnd}
        />
      )}
    </div>
  );
}
