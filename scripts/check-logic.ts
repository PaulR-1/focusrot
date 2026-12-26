import { focusRate, goalFromStored, isCleanRun, levelFor, rankFor, streakDays, summarize, weekNumber, weekStart, withOnline, xpFor } from "../src/game/progress.ts";
import { finishDrift, START_LOG, stepDrift } from "../src/game/timeline.ts";
import { elapsedMs, endClock, formatDuration, pauseClock, resumeClock, sessionLengthMs, startClock } from "../src/sessionClock.ts";
import { memeIsTooLong } from "../src/memes.ts";
import { nextPresence } from "../src/screens/usePresence.ts";
import { BUCKET_MINUTES, bucketFor, curvePosition, stackDots, topPercent } from "../src/online/curve.ts";
import { addPending, cleanNickname, onlineMemeId, subtractSent } from "../src/online/scoreMath.ts";
import type { PastSession } from "../src/storage/focusDb.ts";
import { setTimerHost, startFrameLoop } from "../src/tracking/frameTimer.ts";
import { tabTitle } from "../src/tracking/tabTitle.ts";
import { clampTrim } from "../src/trimMedia.ts";
import { handInFaceBox, NO_LOCK, shouldersNearLock, stepLock, type FaceBox, type FaceLock, type FaceSpot } from "../src/tracking/faceLock.ts";
import { DEMO_GONE, demoReading } from "../src/tracking/demoGaze.ts";
import { angleFromStored, anglesFromStored, focusState, gazeYaw, restartFocus, SAFE_COLORS, showMeme, START_FOCUS, stepFocus, type Angle, type Focus, type FocusReading } from "../src/tracking/focusState.ts";

const safe = { yaw: 0, pitch: -10 };
const onWork = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: 3, pitch: -8 };
const lookingAway = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: 40, pitch: -8 };
const leftChair = { faceVisible: false, bodyVisible: false, handOverFace: false, yaw: 0, pitch: 0 };
const handOverFace = { faceVisible: false, bodyVisible: true, handOverFace: true, yaw: 0, pitch: 0 };
const lookingDown = { faceVisible: false, bodyVisible: true, handOverFace: false, yaw: 0, pitch: 0 };
const FRAME = 1 / 30;

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failures++;
}

function run(start: Focus, reading: FocusReading, seconds: number, spots: Angle[] = [safe]) {
  let f = start;
  for (let t = 0; t < seconds; t += FRAME) f = stepFocus(f, reading, spots, FRAME);
  return f;
}

function secondsUntilRed(reading: FocusReading, spots: Angle[] = [safe]) {
  let f = START_FOCUS;
  let t = 0;
  while (f.redness < 1 && t < 60) {
    f = stepFocus(f, reading, spots, FRAME);
    t += FRAME;
  }
  return t;
}

check("on the work stays green", run(START_FOCUS, onWork, 10).redness === 0);
check("on the work state", focusState(START_FOCUS) === "on-work");

const away = run(START_FOCUS, lookingAway, 2);
check("looking away turns red slowly, not instantly", away.redness > 0 && away.redness < 1, away.redness.toFixed(2));
check("looking away is drifting before full red", focusState(away) === "drifting");

const back = run(away, onWork, 0.3);
check("looking back turns green again", back.redness < away.redness, `${away.redness.toFixed(2)} -> ${back.redness.toFixed(2)}`);
check("coming back in time reaches full green", run(away, onWork, 5).redness === 0);
let fromRed = { ...START_FOCUS, redness: 1, bonked: true };
let greenTime = 0;
while (fromRed.redness > 0 && greenTime < 10) {
  fromRed = stepFocus(fromRed, onWork, [safe], FRAME);
  greenTime += FRAME;
}
check("looking back is 25% faster than 3 seconds", greenTime < 2.5 && greenTime > 2.2, `${greenTime.toFixed(2)}s`);

const awayTime = secondsUntilRed(lookingAway);
const chairTime = secondsUntilRed(leftChair);
check("sustained looking away reaches full red", run(START_FOCUS, lookingAway, 10).redness === 1, `${awayTime.toFixed(1)}s`);
check("full red is left-work", focusState({ ...START_FOCUS, redness: 1 }) === "left-work");
check("leaving the chair turns red faster", chairTime < awayTime, `${chairTime.toFixed(1)}s vs ${awayTime.toFixed(1)}s`);

check("a look-away Bonk is about 25% faster than 8 seconds", awayTime <= 8 / 1.25 + 0.05 && awayTime > 6, `${awayTime.toFixed(2)}s`);
check("leaving the screen without pausing is at least 50% faster than 5 seconds", chairTime <= 5 / 1.5 + 0.05, `${chairTime.toFixed(2)}s`);

const blip = run(START_FOCUS, leftChair, 0.8);
check("a short face blip does not count as leaving the chair", blip.redness === 0 && focusState(blip) === "on-work");
check("face missing past the grace is left-chair", focusState(run(START_FOCUS, leftChair, 2)) === "left-chair");
check("face coming back resets the grace", run(blip, onWork, FRAME).missingSeconds === 0);

const covered = run(START_FOCUS, handOverFace, 10);
check("hand over face with body in chair does not turn red", covered.redness === 0 && focusState(covered) === "face-hidden");
const coveredWhileDrifting = run(away, handOverFace, 5);
check("hand over face holds the border where it was", coveredWhileDrifting.redness === away.redness);
const down = run(START_FOCUS, lookingDown, 2);
const awaySame = run(START_FOCUS, lookingAway, 2);
check("face gone with no hand turns red like a look-away", down.redness === awaySame.redness && down.redness > 0 && down.redness < 1);
check("face gone with no hand is not the faster chair timer", secondsUntilRed(lookingDown) === awayTime);
check("face gone with no hand can bonk once", run(START_FOCUS, lookingDown, 10).distractions === 1);

check("drifting does not count a distraction", away.distractions === 0);
const bonk = run(START_FOCUS, lookingAway, 20);
check("one sustained look-away counts exactly one distraction", bonk.distractions === 1 && showMeme(bonk), `${bonk.distractions}`);
const halfBack = run(run(bonk, onWork, 1), lookingAway, 10);
check("looking back only part way then away again does not count twice", halfBack.distractions === 1);
const second = run(run(bonk, onWork, 5), lookingAway, 10);
check("coming back fully then looking away again counts a second", second.distractions === 2, `${second.distractions}`);
check("meme hides once you look back", !showMeme(run(bonk, onWork, 0.1)));
check("leaving the chair counts as a distraction too", run(START_FOCUS, leftChair, 10).distractions === 1);

const near = (ms: number, wanted: number) => Math.abs(ms - wanted) <= 50;
const times = (f: Focus) => `${Math.round(f.focusedMs)} of ${Math.round(f.trackedMs)} ms`;
const worked = run(START_FOCUS, onWork, 10);
check("time on the work counts as focused and tracked", near(worked.focusedMs, 10_000) && near(worked.trackedMs, 10_000), times(worked));
const unfocused: [string, FocusReading][] = [
  ["looking away", lookingAway],
  ["leaving the chair", leftChair],
  ["a covered face", handOverFace],
  ["looking down", lookingDown],
];
for (const [name, reading] of unfocused) {
  const f = run(START_FOCUS, reading, 10);
  check(`${name} is tracked but not focused`, f.focusedMs === 0 && near(f.trackedMs, 10_000), times(f));
}
const beforeRestart = run(worked, lookingAway, 10);
const restarted = restartFocus(beforeRestart);
check(
  "recalibrating keeps the Bonks and both times",
  beforeRestart.distractions === 1 &&
    beforeRestart.focusedMs > 0 &&
    restarted.distractions === 1 &&
    restarted.focusedMs === beforeRestart.focusedMs &&
    restarted.trackedMs === beforeRestart.trackedMs,
  times(restarted),
);
check("recalibrating returns the border to green", beforeRestart.redness === 1 && restarted.redness === 0 && !restarted.bonked);

const yawEdge = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: safe.yaw + 20, pitch: safe.pitch };
const yawPast = { ...yawEdge, yaw: safe.yaw + 21 };
check("20 degrees left or right still counts as on the work", run(START_FOCUS, yawEdge, 2).redness === 0);
check("past 20 degrees starts turning red", run(START_FOCUS, yawPast, 1).redness > 0);
const pitchEdge = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: safe.yaw, pitch: safe.pitch + 12 };
const pitchPast = { ...pitchEdge, pitch: safe.pitch + 13 };
check("12 degrees up or down still counts as on the work", run(START_FOCUS, pitchEdge, 2).redness === 0);
check("past 12 degrees starts turning red", run(START_FOCUS, pitchPast, 1).redness > 0);

// Head turn and iris offset from one real webcam run on 2026-12-26: the reading furthest from the centre dot at each
// place, except the phone, which is the closest reading while looking at it.
const measured = (head: number, iris: number) => ({ ...onWork, yaw: gazeYaw(head, iris), pitch: safe.pitch });
const screenCentre = [{ yaw: gazeYaw(2.8, 0), pitch: safe.pitch }];
const staysGreen = (head: number, iris: number) => run(START_FOCUS, measured(head, iris), 2, screenCentre).redness === 0;
check("the left edge of the screen stays green", staysGreen(13.4, 0.074));
check("the right edge of the screen stays green", staysGreen(-9.8, -0.055));
check("the top left corner of the screen stays green", staysGreen(7.1, 0.127));
check("the top right corner of the screen stays green", staysGreen(-3.5, -0.111));
check("a phone beside the laptop turns red", run(START_FOCUS, measured(50.4, 0.043), 10, screenCentre).redness === 1);

const spots = [
  { yaw: 0, pitch: -10 },
  { yaw: 50, pitch: -10 },
  { yaw: -50, pitch: -10 },
];
const onSecond = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: 50, pitch: -10 };
const outsideSpots = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: 25, pitch: -10 };
const secondEdge = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: 70, pitch: -10 };
const secondPast = { faceVisible: true, bodyVisible: true, handOverFace: false, yaw: 71, pitch: -10 };
check("inside any of three spots stays green", run(START_FOCUS, onSecond, 2, spots).redness === 0);
check("outside every spot reddens on the look-away timer", secondsUntilRed(outsideSpots, spots) === awayTime);
check("20 degrees from a later spot still counts", run(START_FOCUS, secondEdge, 2, spots).redness === 0);
check("past 20 degrees from every spot starts turning red", run(START_FOCUS, secondPast, 1, spots).redness > 0);
const switched = stepFocus(START_FOCUS, onSecond, spots, 0.05);
const colorDist = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) =>
  Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
check(
  "a spot switch eases toward that color instead of jumping",
  switched.activeIndex === 1 && colorDist(switched.border, SAFE_COLORS[0]) < colorDist(switched.border, SAFE_COLORS[1]),
);
const settled = run(switched, onSecond, 2, spots);
check("the eased color arrives on the new spot", colorDist(settled.border, SAFE_COLORS[1]) < colorDist(settled.border, SAFE_COLORS[0]));

let shown = START_FOCUS;
let shownFor = 0;
while (!showMeme(shown) && shownFor < 20) {
  shown = stepFocus(shown, lookingAway, [safe], FRAME);
  shownFor += FRAME;
}
const hid = run(shown, onWork, 0.1);
const flashed = run(hid, lookingAway, 1);
check("the meme stays hidden for 3 seconds after it appears", showMeme(shown) && !showMeme(hid) && flashed.redness >= 1 && !showMeme(flashed));
const afterGap = run(flashed, lookingAway, 3);
check("the meme can pop again after the 3 second gap", showMeme(afterGap) && afterGap.distractions === 1);

function record(steps: [FocusReading, number][]) {
  let f = START_FOCUS;
  let log = START_LOG;
  for (const [reading, seconds] of steps) {
    for (let i = 0; i < Math.round(seconds * 30); i++) {
      const next = stepFocus(f, reading, [safe], FRAME);
      log = stepDrift(log, reading, next.focusedMs > f.focusedMs, next.trackedMs - f.trackedMs);
      f = next;
    }
  }
  return finishDrift(log);
}
const oneAway = record([[onWork, 10], [lookingAway, 5], [onWork, 20]]);
check(
  "a look-away is recorded with its start, length and type",
  JSON.stringify(oneAway) === JSON.stringify({ drifts: [{ startMs: 10_000, lengthMs: 5000, kind: "looked-away" }], longestFocusMs: 20_000 }),
  JSON.stringify(oneAway),
);
const blips = record(Array.from({ length: 10 }, (): [FocusReading, number][] => [[onWork, 3], [lookingAway, 0.5]]).flat());
check("gaps under 1 second are not drifts", blips.drifts.length === 0 && blips.longestFocusMs === 30_000, JSON.stringify(blips));
const flicker = record([[onWork, 10], [lookingAway, 2], [onWork, 0.3], [lookingAway, 2], [onWork, 5]]);
check("a return under 1 second does not end a drift", flicker.drifts.length === 1 && flicker.drifts[0].lengthMs === 4300, JSON.stringify(flicker));
const cutOff = record([[onWork, 5], [lookingAway, 3]]);
check("stopping closes an open drift", cutOff.drifts.length === 1 && cutOff.drifts[0].lengthMs === 3000, JSON.stringify(cutOff));
const mostlyGone = record([[onWork, 5], [lookingAway, 1], [leftChair, 6], [onWork, 5]]);
check(
  "a mixed drift takes the type with the most time",
  mostlyGone.drifts.length === 1 && mostlyGone.drifts[0].kind === "left-chair" && mostlyGone.drifts[0].lengthMs === 7000,
  JSON.stringify(mostlyGone),
);
check("looking down is its own type of drift", record([[onWork, 5], [lookingDown, 3], [onWork, 5]]).drifts[0]?.kind === "looked-down");
check("a hand over the face is not a drift", record([[onWork, 5], [handOverFace, 5], [onWork, 2]]).drifts.length === 0);

const demoSafe = [{ yaw: 0, pitch: 0 }];
const demoAt = (x: number, y: number) => demoReading(x, y, 1200, 800);
check("the middle of the demo window is on the work", run(START_FOCUS, demoAt(600, 400), 5, demoSafe).redness === 0);
check(
  "the demo box is the middle half of the window",
  [[301, 400], [899, 400], [600, 201], [600, 599]].every(([x, y]) => run(START_FOCUS, demoAt(x, y), 1, demoSafe).redness === 0) &&
    [[299, 400], [901, 400], [600, 199], [600, 601]].every(([x, y]) => run(START_FOCUS, demoAt(x, y), 1, demoSafe).redness > 0),
);
const corners = [[0, 0], [1200, 0], [0, 800], [1200, 800]].map(([x, y]) => run(START_FOCUS, demoAt(x, y), 7, demoSafe).distractions);
check("7 seconds in any corner of the demo is exactly 1 Bonk", corners.join() === "1,1,1,1", corners.join());
check("the mouse leaving the demo window is leaving the chair", focusState(run(START_FOCUS, DEMO_GONE, 2, demoSafe)) === "left-chair");

check("the tab title follows a long look-away", tabTitle(true, away) === "Look back · FocusRot" && tabTitle(true, bonk) === "BONK! · FocusRot");
check("the tab title calls you back to the chair", tabTitle(true, run(START_FOCUS, leftChair, 2)) === "Come back · FocusRot");
check(
  "the tab title is plain on the work, after a blink, and when not watching",
  tabTitle(true, START_FOCUS) === "FocusRot" && tabTitle(true, run(START_FOCUS, lookingAway, 1)) === "FocusRot" && tabTitle(false, bonk) === "FocusRot",
);

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
let ticks = 0;
let hosted = 0;
const miniTimers = {
  setTimeout: (callback: () => void, ms: number) => {
    hosted++;
    return setTimeout(callback, ms);
  },
  clearTimeout,
} as unknown as Window;
const stopLoop = startFrameLoop(() => ticks++, 5);
setTimerHost(miniTimers);
await wait(100);
const onMini = ticks;
check("the frame loop runs on the mini window's timers", onMini > 0 && hosted >= onMini, `${onMini} ticks`);
setTimerHost(null);
hosted = 0;
await wait(100);
check("the frame loop keeps ticking after the mini window closes", ticks > onMini && hosted === 0, `${ticks - onMini} ticks`);
stopLoop();
const atStop = ticks;
await wait(50);
check("the frame loop stops when tracking stops", ticks === atStop);

const storedSingle = angleFromStored({ yaw: 4, pitch: 5 });
const storedList = angleFromStored([{ yaw: 1, pitch: 2 }, { yaw: 8, pitch: 9 }]);
check("a meme at 15 seconds is allowed", !memeIsTooLong(15));
check("a meme past 15 seconds is too long to store whole", memeIsTooLong(15.01));
const pulled = clampTrim(0, 20, 40, "end");
check("a trim cannot be longer than 15 seconds", pulled.end - pulled.start <= 15);
const shortened = clampTrim(2, 6, 40, "end");
check("a trim can be shorter than 15 seconds", shortened.end - shortened.start === 4);
check("an unreadable meme length is refused", memeIsTooLong(Number.NaN));
check("a saved angle loads as one angle", storedSingle?.yaw === 4);
check("a stored list keeps its first angle", storedList?.yaw === 1);
const storedAngles = anglesFromStored([{ yaw: 1, pitch: 2 }, { yaw: 8, pitch: 9 }]);
check("a stored list loads every angle", storedAngles.length === 2 && storedAngles[1].yaw === 8);
check("one stored angle loads as a one-item list", anglesFromStored({ yaw: 4, pitch: 5 }).length === 1);

const seated: FaceSpot = { x: 0.5, y: 0.4, size: 0.2 };
const visitor: FaceSpot = { x: 0.85, y: 0.4, size: 0.18 };
const larger: FaceSpot = { x: 0.2, y: 0.3, size: 0.3 };
const smaller: FaceSpot = { x: 0.7, y: 0.3, size: 0.1 };
const following = stepLock(NO_LOCK, [seated], FRAME, true).lock;
function follow(start: FaceLock, faces: FaceSpot[], seconds: number) {
  let step = { lock: start, chosen: null as FaceSpot | null };
  for (let t = 0; t < seconds; t += FRAME) step = stepLock(step.lock, faces, FRAME);
  return step;
}
check("the larger face is used before calibration", stepLock(NO_LOCK, [smaller, larger], FRAME).chosen === larger);
check("calibration follows the largest face then, not an earlier one", stepLock(follow(NO_LOCK, [seated, larger], 1).lock, [seated], FRAME, true).chosen === seated);
check("calibration keeps waiting when no face is in view", stepLock(NO_LOCK, [], FRAME, true).chosen === null);
const nearby: FaceSpot = { x: 0.55, y: 0.42, size: 0.2 };
check("a nearby face keeps the lock", stepLock(following, [visitor, nearby], FRAME).chosen === nearby);
check("someone in the background is ignored while you are there", follow(following, [seated, smaller], 5).chosen === seated);
const strangerOnly = stepLock(following, [visitor], FRAME);
check("a far face is not followed right away", strangerOnly.chosen === null && strangerOnly.lock.spot === seated);
check("a return near the old spot is accepted at once", stepLock(strangerOnly.lock, [nearby], FRAME).chosen === nearby);
const gone = follow(following, [], 3).lock;
const movedOver: FaceSpot = { x: 0.86, y: 0.4, size: 0.21 };
check("coming back in a different spot is found again", stepLock(gone, [movedOver], FRAME).chosen === movedOver);
const passerBy: FaceSpot = { x: 0.5, y: 0.35, size: 0.08 };
check("a small background face in your spot is never followed", follow(following, [passerBy], 5).chosen === null);
const muchCloser: FaceSpot = { x: 0.5, y: 0.4, size: 0.5 };
check("recalibrating finds you again at a very different distance", follow(following, [muchCloser], 3).chosen === null && stepLock(NO_LOCK, [muchCloser], FRAME).chosen === muchCloser);
let leaning = following;
for (let k = 0; k <= 30; k++) leaning = stepLock(leaning, [{ x: 0.5, y: 0.4, size: 0.2 + k * 0.008 }], FRAME).lock;
check("leaning in close keeps following you", leaning.lostSeconds === 0 && leaning.spot!.size > 0.4);
check("shoulders under the lock still count as the seated person", shouldersNearLock({ x: 0.5, y: 0.7 }, seated));
check("shoulders across the frame do not count", !shouldersNearLock({ x: 0.95, y: 0.9 }, seated));
const faceBox: FaceBox = { x: 0.5, y: 0.4, size: 0.2 };
check("a hand inside the grown face square counts", handInFaceBox({ x: 0.62, y: 0.4 }, faceBox, 1));
check("a hand outside the grown face square does not count", !handInFaceBox({ x: 0.66, y: 0.4 }, faceBox, 1));

let clock = startClock(0);
clock = pauseClock(clock, 60_000);
check("paused clock stops session length", sessionLengthMs(clock, 90_000) === 60_000);
clock = resumeClock(clock, 100_000);
clock = endClock(clock, 160_000);
const length = sessionLengthMs(clock, 999_999);
const elapsed = elapsedMs(clock, 999_999);
check("session length leaves out paused time", length === 120_000, formatDuration(length));
check("elapsed time includes paused time", elapsed === 160_000, formatDuration(elapsed));
check("difference is exactly the paused time", elapsed - length === 40_000);
check("stopping while paused still leaves out the pause", sessionLengthMs(endClock(pauseClock(startClock(0), 10_000), 25_000), 0) === 10_000);

const closing = { mounted: true, phase: "ending" } as const;
const showing = { mounted: true, phase: "open" } as const;
check("reopening a card while it closes shows it again", nextPresence(true, closing).phase === "open");
check("closing an open card starts its close animation", nextPresence(false, showing).phase === "ending");
check("closing a card before it finishes opening removes it", !nextPresence(false, { mounted: true, phase: "starting" }).mounted);
check("an open card stays as it is", nextPresence(true, showing) === showing);

const HOUR = 3_600_000;
check("XP counts whole focused minutes", xpFor(59_999) === 0 && xpFor(60_000) === 1);
const levels = [0, 59, 60, 180, 360].map(levelFor);
check("levels start at 0, 60, 180 and 360 XP", levels.join() === "1,1,2,3,4", levels.join());
const rankStarts = [
  [2, "Bronze", "Silver"],
  [5, "Silver", "Gold"],
  [10, "Gold", "Platinum"],
  [20, "Platinum", "Diamond"],
] as const;
for (const [hours, below, rank] of rankStarts) {
  check(`${rank} starts at exactly ${hours} hours`, rankFor(hours * HOUR) === rank && rankFor(hours * HOUR - 1) === below);
}
check("a week with no focused time is Bronze", rankFor(0) === "Bronze");
const monday = Date.UTC(2026, 11, 28);
check("the week changes on Monday 00:00 UTC", weekNumber(monday) === weekNumber(monday - 1) + 1);
check("the week holds until the next Monday", weekNumber(monday + 7 * 24 * HOUR - 1) === weekNumber(monday));
check("focus rate is a whole percent", focusRate(443_000, 534_000) === 83);
check("focus rate is empty without both times", focusRate(undefined, 1000) === null && focusRate(1000) === null && focusRate(0, 0) === null);
check("a clean run needs zero Bonks and 5 focused minutes", isCleanRun(0, 300_000) && !isCleanRun(0, 299_999) && !isCleanRun(1, 300_000) && !isCleanRun(0));
check("the daily goal falls back to 60 minutes", goalFromStored(undefined) === 60 && goalFromStored(7) === 60 && goalFromStored("30") === 60 && goalFromStored(120) === 120);

// Local days, because "today" and the streak follow the player's own clock. Wednesday noon keeps the week clear of its edges.
const noon = new Date(2026, 11, 30, 12).getTime();
const daysAgo = (days: number) => new Date(2026, 11, 30 - days, 12).getTime();
const played = (finishedAt: number, focusedMs?: number): PastSession => ({
  finishedAt,
  sessionLengthMs: 600_000,
  elapsedMs: 600_000,
  distractions: 0,
  ...(focusedMs === undefined ? {} : { focusedMs, trackedMs: 600_000 }),
});
const oldOnly = summarize([played(noon)], noon);
check(
  "an old session adds 0 XP but still counts for the streak",
  oldOnly.xp === 0 && oldOnly.level === 1 && oldOnly.streak === 1 && Object.values(oldOnly).every((value) => !Number.isNaN(value)),
);
check("the streak holds when the last session was yesterday", streakDays([played(daysAgo(1)), played(daysAgo(2))], noon) === 2);
check("the streak is 0 after a full missed day", streakDays([played(daysAgo(2)), played(daysAgo(3))], noon) === 0);
const mixed = summarize([played(noon, 90_000), played(daysAgo(1), 90_000), played(daysAgo(7), 2 * HOUR), played(daysAgo(1))], noon);
check("today, this week and all time add up separately", mixed.todayFocusedMs === 90_000 && mixed.weekFocusedMs === 180_000 && mixed.totalFocusedMs === 2 * HOUR + 180_000);
check("XP comes from the total, so leftover seconds are kept", mixed.xp === 123, `${mixed.xp}`);
check("last week's time does not lift this week's rank", mixed.rank === "Bronze" && summarize([played(noon, 2 * HOUR)], noon).rank === "Silver");
check("a player with no sessions starts at level 1", summarize([], noon).level === 1 && summarize([], noon).streak === 0);

const waiting = addPending(null, "ana", 90_999, 120_500);
check("a waiting score rounds down to whole seconds", waiting.uid === "ana" && waiting.focusedSec === 90 && waiting.trackedSec === 120);
const waitingMore = addPending(waiting, "ana", 10_000, 20_000);
check("a waiting score adds up for the same player", waitingMore.focusedSec === 100 && waitingMore.trackedSec === 140);
const otherPlayer = addPending(waiting, "ben", 10_000, 20_000);
check("a different player starts a fresh score", otherPlayer.uid === "ben" && otherPlayer.focusedSec === 10 && otherPlayer.trackedSec === 20);
const during = subtractSent(waitingMore, waiting);
check("a session finished during an upload keeps waiting", during?.focusedSec === 10 && during.trackedSec === 20);
check("nothing waits after everything is sent", subtractSent(waiting, waiting) === null && subtractSent(otherPlayer, waiting) === otherPlayer);
check("a nickname is trimmed and 3 to 20 characters", cleanNickname("  Ana  ") === "Ana" && cleanNickname("a".repeat(20)) !== null);
check("a nickname that is too short, long or blank is refused", cleanNickname("Al") === null && cleanNickname("a".repeat(21)) === null && cleanNickname("      ") === null);
check("only built-in memes go online", onlineMemeId("dust-baby") === "dust-baby" && onlineMemeId("custom-1") === null && onlineMemeId() === null);

const local = summarize([played(noon, 2 * HOUR)], noon);
const ahead = withOnline(local, { totalFocusedSec: 36_000, weekFocusedSec: 18_000 });
check("a higher online score lifts XP and rank", ahead.xp === 600 && ahead.level === levelFor(600) && ahead.rank === "Gold");
check("the streak and today stay on the device", ahead.streak === local.streak && ahead.todayFocusedMs === local.todayFocusedMs);
const behind = withOnline(local, { totalFocusedSec: 60, weekFocusedSec: 60 });
check("signing in never lowers XP or rank", behind.xp === local.xp && behind.rank === "Silver" && withOnline(local, null).xp === local.xp);

check("a week number leads back to its Monday", weekStart(weekNumber(monday)) === monday && weekStart(weekNumber(monday - 1)) === monday - 7 * 24 * HOUR);
check(
  "each range on the curve starts at its exact minute",
  BUCKET_MINUTES.every((minutes, i) => bucketFor(minutes * 60) === i && (i === 0 || bucketFor(minutes * 60 - 1) === i - 1)),
);
check("100 hours lands in the last range", bucketFor(360_000) === BUCKET_MINUTES.length - 1);
check("the only player is in the top 100%", topPercent(1, 1) === 100);
check("first of 500 is in the top 1%", topPercent(1, 500) === 1);
check("250th of 500 is in the top 50%", topPercent(250, 500) === 50);
const positions = [0, 6, 899, 900, 3600, 5400, 36_000, 108_000, 360_000, 604_800].map(curvePosition);
check("more focused time is never further left on the curve", positions.every((x, i) => x >= 0 && x <= 1 && (i === 0 || x >= positions[i - 1])));
check("a range starts at its own edge on the curve", Math.abs(curvePosition(3600) - 3 / 12) < 1e-9 && Math.abs(curvePosition(5400) - 3.5 / 12) < 1e-9);
const levels9 = stackDots([10, 12, 14, 40, 41, 10], 9);
check("dots that would overlap are stacked", new Set([levels9[0], levels9[1], levels9[2], levels9[5]]).size === 4 && levels9[3] !== levels9[4]);
check("dots with room sit on the line", stackDots([10, 30, 50], 9).join() === "0,0,0");

if (failures) throw new Error(`${failures} check(s) failed`);
console.log("\nAll checks passed");
