# Handoff

Everything a new contributor and their AI agents need to continue FocusRot. Written on 2026-12-27.

FocusRot is a browser app that watches your gaze through the webcam and bonks you with a meme when you stop looking at your work. It is also a game, with XP, ranks and a weekly leaderboard. **The game works. What is left is a check on a real webcam, a short start animation, testing and the launch.**

- Test link, old look: https://focusrot-fe3a7--test-jyc8yofp.web.app (ends 2027-01-26)
- Public address: not live yet
- What the app does: [docs/prd.md](docs/prd.md). How it works: [docs/spec.md](docs/spec.md). Commands and folders: [README.md](README.md).

## Status

Update this table in the pull request for each task.

| Task | What | Status |
|---|---|---|
| PR 1 to 3 | New logo, fixed cards, better gaze limits, follows the calibrated person | Done |
| T3, PR 4 | Focused time, saved as soon as a session stops | Done |
| T4, PR 5 | XP, levels, weekly ranks, daily goal, streak, Clean run | Done |
| T5, PR 6 | Google sign-in, nickname, simple profile, online scores | Done |
| T6, PR 7 | Weekly leaderboard and curve | Done |
| T12, PR 8 | Firebase Hosting and the test link | Done |
| Focus tools | Drift bar, demo without a camera, mini window, tab title | Built, waiting for review and a webcam test |
| T8 | The big makeover: the Stare Down look on every screen | Built, waiting for review |
| T9 | Short start animation | Skipped for now |
| **T10** | **Test everything and fix what is broken** | **Next, after the two above are merged** |
| T11 | Public launch | Last, with Paul |

**Parked, do not start:** hand gestures, a better end screen with sharing, phone and tablet layouts.

**Decided against for now:** Pomodoro timers, a shop, snapshots, guiding lines, co-op.

## Who decides

| Decision | Who |
|---|---|
| An agent's plan, edits, installs, commits, pushing a branch, opening a pull request | You, the contributor |
| Which design direction gets built | Paul |
| Merging | Paul |
| Bringing back a parked feature, or changing how the game works | Paul |
| Anything in the real Firebase project: deploying, rules, scores, settings | Paul |
| The public launch | Paul |

## Rules for agents

- Before changing anything, tell the contributor in a few lines what you will do, which files, and how you will test it. Wait for a yes.
- Ask again before each commit, push, pull request, install and deletion.
- One task, one branch, one pull request, cut from an up-to-date `main`. Never push to `main`. Start the next task after Paul merges.
- Run `npm run check` and `npm run build` before you call something done. When you change logic, add a check to `scripts/check-logic.ts`.
- When behavior or looks change, update `docs/prd.md` and `docs/spec.md`.
- In the pull request, say what changed, what you tested and what you did not. Add pictures for design work.
- Only claim that webcam tracking works if a person tried it on a real webcam.
- This repo is public. Keep secrets, personal details and AI tool folders out of it.
- Use plain words and short answers.

## Set up

You need Git, Node.js 24 or newer, Chrome and a webcam. `check:rules` and `firebase:local` also need Java 21.

```sh
npm install
npm run check
npm run build
npm run dev
```

Then open http://localhost:5173. No passwords or keys are needed. The Firebase settings in `src/online/config.ts` are public by design.

**Signing in with `npm run dev` or on the test link uses the real leaderboard.** To try sign-in and scores safely, run these in two terminals. They use a test database on your own computer:

```sh
npm run firebase:local
npm run dev:local
```

If an agent's browser cannot finish the Google window there, it can sign a test player in with `signInWithCredential`.

## Easy to get wrong

- Camera video never leaves the device. Do not add anything that uploads it. The profile photo and added memes also stay in the browser.
- Tracking must stay fast: at most two faces, and no face recognition.
- The gaze limits in `src/tracking/focusState.ts` were measured on a real webcam. Do not change them without new measurements.
- Cards that open and close use `usePresence`. Do not write another open and close mechanism.
- Saved sessions, memes and profiles must still load after your change.
- Load Firebase code with `import()` only, so it stays out of the main bundle.
- Run `npm run check:rules` after any change to `firestore.rules` or to what the app writes online.
- Animations pause in a hidden tab, which can look like a stuck card. Test with the app visible.

---

## T8: The big makeover

**Branch:** `feat/makeover`

**Files:** `src/styles.css`, `index.html`, markup and class names in `src/screens/`, `docs/prd.md`, `docs/spec.md`

**First, ask Paul:**
1. What did the lost design changes look like?
2. Does anything of the current dark green glass look stay?

**Then:**
- [ ] Make two or three clearly different directions as pictures. Paul picks one. Build only that one.
- [ ] Keep it as simple as Pomofocus: one main screen and one big Start button. Playful and a little unhinged, like the logo.
- [ ] Order of importance on Home: Start, today's goal and streak, rank and XP, leaderboard, then memes and past sessions.
- [ ] Cover every screen: Home, Calibration, Session, title cards, meme bonk, face square, Pause, Results, Leaderboard, Profile, Settings, meme storage and trimming.
- [ ] Write the styles fresh, each selector defined once, and remove the old ones screen by screen. `src/styles.css` is about 2,400 lines, and many selectors are defined twice, with the later one winning.
- [ ] Move the fixed inline styles into the stylesheet: the Leaderboard button in `Home.tsx`, two in `Results.tsx`, one in `Profile.tsx`. The others change while the app runs, so leave them.
- [ ] Style the daily goal picker on Home, which is a plain `select`.
- [ ] On the session screen, green, blue and violet mean saved spots and red means you looked away. Keep that meaning, and add no new blur or large shadows over the camera.
- [ ] Respect the reduced motion setting.

**Test:** 1366x540, 1366x650 and 1920x1080, with nothing cut off and no sideways scrolling. Every control works by keyboard. Show before and after pictures.

**Not in this task:** phone and tablet layouts, new behavior, and a new end screen. Results only gets matching styles.

## T9: Start animation

**Branch:** `feat/start-animation`

**Files:** new `src/screens/Intro.tsx`, `src/App.tsx`, `src/styles.css`, `docs/prd.md`

- [ ] Show the logo for at most 1.5 seconds when the app opens, once per browser tab. A click or key skips it.
- [ ] Skip it when reduced motion is on.
- [ ] The app must open even if the animation never finishes.

## T10: Test everything and fix it

List the bugs in one GitHub issue: steps to see each one, what should happen, what does happen, and how bad it is. Agree on which to fix, then fix them, one branch per fix or small group. Find the cause first, and add a check that fails before the fix.

- [ ] A full session: calibrate one spot and several, look away, get bonked, pause, stop, finish, open the past session.
- [ ] Memes: the built-in ones, and adding a picture, a sound and a video, including one over 15 seconds.
- [ ] Settings: volumes, recalibrate, forget, clear history. Reload, and check that everything saved is still there.
- [ ] Camera blocked, no face, someone behind you, leaving and coming back.
- [ ] Sign-in on the local test database: in and out, two accounts in one browser, the internet dropping when a session ends, deleting online data.
- [ ] The built version with `npm run preview`.
- [ ] The network requests: no video, photo or added meme is sent, and other players never get a Google name or email.

**Nobody has tested these yet:**
- The mini window with real tracking, for 6 minutes with FocusRot in a hidden tab. It was only tested with the demo
- Looking down and a hand over the face on the drift bar, on a real webcam
- Recalibrating in the middle of a session, on a real webcam
- A long session, signed in, and with another tab covering FocusRot
- A second person or device
- The weekly reset, Monday 00:00 UTC
- The frame rate, which has never been measured

**Known problems:**
- A dip under 1 second lowers focused time but does not show on the drift bar.
- Without the mini window, a hidden tab still slows tracking, to about one frame a second in a 60 second test. Not every browser has a mini window.
- Focused time came out 14% short in one webcam test, and 18% short with another tab on top. Either the person looked away or the gaze check misses some time.
- If the app stays open over the weekly reset, the online rank can show last week's until a reload.
- If a score uploads but the reply is lost, it could be added twice later. Rare.

## T11: Public launch

Paul does this after T10 passes. It uses Firebase Hosting in Paul's project.

---

## Prompt to start

Open your AI agent in this folder and paste:

```text
You are taking over FocusRot with me. I am helping Paul, who owns it. Read HANDOFF.md first, then README.md, docs/prd.md and docs/spec.md. Follow the rules and the "Who decides" table in HANDOFF.md.

Your task is the one marked "Next" in the Status table. Do only that task.

Before changing anything, brief me in a few lines: where the project stands, what you will do, which files, which skills or tools you will use, and what Paul has to decide. Then wait for my yes.
```

Start a new chat for each task.
