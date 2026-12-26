---
doc: spec
status: approved
---

# FocusRot — Technical Spec

> References to `scope.md` point to the original scope document, kept in the [hackathon repo](https://github.com/PaulR-1/DevPostBuildWithAi/blob/main/devpost/scope.md).

## How This Works, In Plain Language

FocusRot is a React page that opens in Chrome on your laptop. The code is written in TypeScript. Vite starts the page.

Chrome uses the laptop camera. MediaPipe looks at that camera picture on the laptop and finds your face and eyes. FocusRot compares where your eyes are now with the safe angle it saved when you looked at your laptop, phone, or notebook. If your face leaves the camera, FocusRot treats that as leaving your chair.

Your profile photo, favourite meme, chosen bonk meme, safe angle, and past sessions are saved in IndexedDB. That drawer stays in Chrome on this laptop after you close the page. The camera video is not uploaded. If you sign in, your nickname and focus times are also kept online in Firebase.

A separate installable app can wait until this Chrome version works.

## The Core Journey Through the System

PRD ref: `prd.md > The Core Journey`.

1. You run `npm install`, then `npm run dev`, and open the local address in Chrome.
2. The home screen reads IndexedDB. It shows your profile, settings, meme storage, past sessions, and start. If there is no past session, it shows "Nothing here yet" and a hint to press start.
3. You choose a meme in meme storage. That choice is saved in IndexedDB.
4. You press start. If the camera is blocked or your face cannot be seen, the page tells you to unblock the camera and show your face. "Session Start!" waits.
5. Calibration asks what you are studying with. "One place" is one look. "More than one" lets you add spots until done, up to three. MediaPipe reads each eye angle. IndexedDB saves the list. An older single angle loads as a one-item list.
6. The page shows "Session Start!" on a black fade, then your camera and the app-icon bubble. The border starts green.
7. On each camera frame, MediaPipe reports your eyes and whether your face is visible. You are on the work inside the 20 degree by 12 degree box of any saved spot. The border and the face square use that spot's color, green then blue then violet, and mix it toward red when you leave every spot. Looking back moves it toward the spot color. Your face leaving the camera moves it toward red faster. The meme cannot appear again until 3 seconds after it pops.
8. When the border finishes turning red, the chosen meme appears and the distraction count increases by one.
9. Pause shows "Session Pause" and stops the session clock. Play resumes it. Paused time stays out of session length and stays inside elapsed time.
10. Stop writes the session to IndexedDB, shows "Session End", fades through black, and shows focused time, focus rate, longest focus, session length, elapsed time, the distraction count, and the drift bar. Finish only returns to the home page.

## Stack

- **Chrome** — where FocusRot opens for this proof. You chose the laptop browser now, and a separate app later.
- **React** — draws the screens and updates the border, pause text, meme, and results. You chose it. The tradeoff is more setup and files. Documentation: https://react.dev/
- **TypeScript** — checks the code before it runs. You chose it with React. The tradeoff is more errors to read while learning. Documentation: https://www.typescriptlang.org/
- **Vite** — starts the React page in Chrome. This follows from React. Documentation: https://vite.dev/
- **MediaPipe Face Landmarker** — finds the face and eyes in the browser. You chose it. The tradeoff is a larger first download. Documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js
- **MediaPipe Pose Landmarker (lite)** — finds your shoulders when your face can't be seen, so a hand over your face is not mistaken for leaving the chair. You chose it at the slice 2 checkpoint for clarity. The tradeoff is a second download and a little more code. It only runs while the face is missing. Documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js
- **IndexedDB** — stores photos, memes, calibration, and session history in Chrome on this laptop. You chose it. The tradeoff is more code than a small text note. Documentation: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API

## Where It Runs and How Someone Tries It

- Runtime: Chrome on your laptop, with a camera.
- Internet is needed for `npm install` and the first MediaPipe download. Whether a later refresh works fully offline will be checked during the build.
- No API key is required.
- From the project folder, run `npm install`, then `npm run dev`. Open the local address Vite prints in Chrome.
- To record the Devpost demo, use the same local page and record the screen. The video must be under three minutes and public on YouTube or Vimeo.
- The submission also needs the public GitHub repository. Deployment is not required.

## Look and Feel

From `prd.md > Look and Feel` and `scope.md > Inspiration & Identity`:

- "Session Start!", "Session Pause", and "Session End" use the same large text.
- Start and end use a black faded background, then a fade.
- The session border is a flat, solid green frame. It moves gradually to red, and back to green if you return in time.
- The chosen meme appears only after the border finishes turning red.
- The mood is playful and a little unhinged. React can do this with ordinary CSS. The colors and fonts are variables in `styles/tokens.css`.

## Components

### Home Screen

Shows an account menu, the eye with Start, "Try without camera", meme storage, and past sessions. The ring in the eye fills with today's minutes against the daily goal. The first screen also shows the day streak, rank, level, and XP. Past sessions starts with totals read from IndexedDB: Bonks, focused time, and session count. The streak counts days in a row that have a saved session, and it still counts if the latest session was yesterday. The last eight sessions also draw as bars. Tapping a bar or a past-session line opens that session's stats.

PRD ref: `prd.md > The Core Journey`, `prd.md > Session history`.

### Profile

Opens from the account menu. Edits the name, profile photo, and favourite meme display. Saves them in IndexedDB. The favourite meme does not choose the bonk meme. The name is at most 24 characters.

PRD ref: `prd.md > The Core Journey`.

### Settings

Opens from the account menu and from the session bubble. The safe angle, including recalibrate and forget, is only in Settings opened from the session bubble. Forget during a running session sends you to calibrate again; the live angle stays until that finishes, so the border does not freeze. Camera shows whether Chrome has allowed the camera, can ask Chrome to allow it, and shows the unblock message when it has not. Sound saves a meme volume for the bonk and your meme sounds, and an ambient volume for clicks, the 3-2-1 countdown, and the sounds when a session starts and ends. History deletes every saved session after a confirm.

PRD ref: `prd.md > Session controls`.

### Meme Storage

Shows the sample memes and up to 20 images you add. Saves the one chosen for the next session. An added image is shrunk to fit inside a 480 pixel square and stored in IndexedDB. It only appears in the grid after that save works. If the browser's storage is full, a note says so and the image is not added. Removing one of your images also clears it if it was the profile favourite.

PRD ref: `prd.md > Leaving the work`.

### Camera and Face Tracking

Starts the webcam and asks MediaPipe for face and eye points on the laptop. When no face is found, it asks the pose model whether your shoulders are still in view.

It looks for at most two faces, to keep the app fast. `faceLock.ts` decides which one is you. Calibration picks the largest face and remembers its size. After that, a face counts when it is close to your last position and between 0.6 and 1.67 times its last size. After 1 second without you, a face anywhere in view counts if it is about the size saved at calibration.

PRD ref: `prd.md > Calibration`, `prd.md > Following you`, `prd.md > Leaving the chair`.

### Calibration

Saves the eye angle while you look at your laptop, phone, or notebook.

PRD ref: `prd.md > Calibration`.

### Demo Mode

`demoGaze.ts` turns the mouse position into the same reading the camera gives. With a safe angle of 0, 0, the unchanged 20 by 12 degree limits land on the middle half of the window each way, which is the box `DemoStage` draws. The mouse leaving the window reads as no face and no body. Everything after that is the real session code.

`App.tsx` holds the safe angle in memory only and puts the saved ones back on Finish. In `stop()`, one `if (!demo)` covers both saving the session and sending the score. Settings hides recalibrate and forget during a demo.

PRD ref: `prd.md > Trying it without a camera`.

### Drift Timeline

`game/timeline.ts` runs after `stepFocus` on each frame and records when the eyes left the work, for how long, and why. Its times are on the `trackedMs` clock, so pause, Settings, and recalibrating leave no gap. `DriftBar` draws the result. A dip under 1 second lowers focused time but does not show on the bar.

PRD ref: `prd.md > Session history`.

### Mini Window and Tab Title

`useMiniWindow.ts` opens a Document Picture-in-Picture window, which Chrome and Edge have from version 116. The browser only allows it straight from a click. The page's style tags are copied into it, and `MiniWindow` is drawn there with a React portal.

A hidden tab slows its own timers. `frameTimer.ts` runs the frame loop of both the camera tracking and the demo, and moves it onto the mini window's timers while that is open. When the window closes, the loop goes back to the page.

`tabTitle.ts` picks the tab's title.

PRD ref: `prd.md > Mini window and tab title`.

### Focus State

Compares the live eye angle with the safe angle. A visible face inside the safe angle is on the work. Eyes off that angle turn the border red in about 6.4 seconds, then count one Bonk. The meme stays hidden for 3 seconds after it appears, so a wobble cannot pop it again. No visible face and no visible body, for longer than 1 second, means left the chair: the border then reaches red in about 3.3 seconds total, without you pressing pause. A hidden face with your body still in view holds the border where it is. Looking back turns the border green again in about 2.4 seconds, the same 25% speedup as a look-away.

`stepFocus` also adds each frame's length to `trackedMs`, and to `focusedMs` when the eyes are inside a saved spot. One frame counts for at most 1 second. Nothing is added while paused, in Settings, or recalibrating. `restartFocus` resets the border after recalibrating mid-session and keeps the Bonk count and both times.

PRD ref: `prd.md > On-work border`, `prd.md > Leaving the work`, `prd.md > Leaving the chair`.

### Game Progress

`game/progress.ts` holds every game rule as plain functions over saved sessions, with no browser calls. `summarize` adds up total, week, and today, then works out XP, level, rank, and streak. Nothing is stored except the daily goal, so clearing past sessions clears the progress too. XP comes from the total focused time, so the home page can rise by 1 more than the stats screen shows for one session. Weeks are numbered from Monday 00:00 UTC. A session counts on the day and week it finished.

PRD ref: `prd.md > XP, ranks and the daily goal`.

### Online Scores

Everything online is in `src/online/`, loaded with a dynamic `import()` after the first paint, so it does not slow the start or the tracking.

- `config.ts` connects to the Firebase project. The config is public by design.
- `account.ts` signs in with a Google popup, watches the player's two records, saves the nickname, and deletes online data.
- `scores.ts` keeps finished sessions in the `pendingScore` setting and sends them in one transaction. It clears them only after that succeeds. Browser locks keep two tabs from sending the same score, and a slow upload never delays saving the next session.
- `scoreMath.ts` holds the plain rules, tested by `scripts/check-logic.ts`.
- `scoreRecords.ts` holds the paths of a player's two records.
- `board.ts` loads the weekly leaderboard. It reads the top 30 scores. With fewer than 30 players that is everyone, and nothing else is read. From 30 up it also counts all players, the players ahead of you, and the players in each time range, about 45 reads. A loaded board is kept for 5 minutes, or until your own score or nickname changes.
- `curve.ts` holds the time ranges and the "Top %" rule. Every range is equally wide on the graph.

There is no server code. `firestore.rules` does the checking: you can write only your own records, totals never go down, tracked time cannot grow by more than the time since your last score, and a week's score must grow by exactly as much as your totals in the same write. Someone can still fake a score slowly, by claiming time they did not track.

`npm run check:rules` tests the rules against a local test database. To try the app without touching the real project, run `npm run firebase:local` and `npm run dev:local`. Both need Java 21.

PRD ref: `prd.md > Playing online`.

### Session Controls and Timer

Runs start, pause, play, and stop. Session length excludes paused time. Elapsed time includes it. Stop saves the session once: a clock that has already ended is not saved again.

PRD ref: `prd.md > Session controls`.

### Meme Bonk

Shows the chosen meme when the border finishes turning red, and adds one Bonk. A new pop waits 3 seconds from the moment the meme appeared. The count is labeled Bonks on the results screen and on the home page. The count still waits until you are fully back on a safe color before it can go up again. Built-in memes play their own sound: Tralalero Tralala ends in bubbles instead of a bonk, Dust Baby flashes white with the flashbang, and Tung Tung Tung Sahur ends in a bonk. Added memes are a picture, a picture plus a sound, or a video of at most 15 seconds, and they end in the bonk. Looking back stops the sound.

PRD ref: `prd.md > Leaving the work`.

### Session History

Saves and lists session length, elapsed time, focused time, tracked time, and the Bonk count. Focus rate is worked out from focused and tracked time when shown. The empty home state says "Nothing here yet" and hints to press start. Settings can delete the whole list.

PRD ref: `prd.md > Session history`.

## Data Model

This lives in IndexedDB in Chrome on this laptop.

- **Profile:** name, photo, and favourite meme.
- **Meme library:** three built-in memes with pictures and sounds, plus up to 20 you add. An added meme can include a sound or a video of at most 15 seconds. Your chosen bonk meme is saved separately.
- **Calibration:** up to three safe eye angles. One angle saved before lists existed loads as a one-item list. Settings can delete it.
- **Current session:** running, paused, or ended; start time; paused time; Bonk count; chosen meme.
- **Past sessions:** session length, elapsed time, Bonk count, and optional `focusedMs`, `trackedMs`, `drifts`, and `longestFocusMs`. Each drift has `startMs`, `lengthMs`, and `kind`. Older sessions lack these and show "—", with no drift bar. The database version did not change. Demos are not saved. The home page lists each line and sums them into Bonks, focused time, session count, the day streak, and the game progress.
- **Daily goal:** focused minutes, saved as `dailyGoalMinutes`. Anything other than 15, 30, 60, or 120 reads as 60.
- **Waiting score:** `pendingScore`, the player id with focused and tracked seconds that are not online yet.

Closing Chrome keeps this data. Clearing the site's browser data removes it. Settings can delete past sessions without touching the profile, memes, or safe angle.

Signed-in players also have two kinds of records in Firestore:

| Path | Fields |
| --- | --- |
| `players/{uid}` | `nickname`, `favouriteMemeId` or null, `totalFocusedSec`, `totalTrackedSec`, `lastScoreAt`, `joinedWeek` |
| `weeks/{weekNumber}/scores/{uid}` | `nickname`, `favouriteMemeId` or null, `focusedSec`, `trackedSec` |

## File Structure

```
project/
├── index.html
├── package.json
├── vite.config.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── memes.ts
│   ├── memeSound.ts
│   ├── sessionClock.ts
│   ├── trimMedia.ts
│   ├── uiSound.ts
│   ├── game/
│   │   ├── progress.ts
│   │   └── timeline.ts
│   ├── online/
│   │   ├── account.ts
│   │   ├── board.ts
│   │   ├── config.ts
│   │   ├── curve.ts
│   │   ├── scoreMath.ts
│   │   ├── scoreRecords.ts
│   │   └── scores.ts
│   ├── screens/
│   │   ├── Home.tsx
│   │   ├── AccountMenu.tsx
│   │   ├── Leaderboard.tsx
│   │   ├── Profile.tsx
│   │   ├── Settings.tsx
│   │   ├── MemeStorage.tsx
│   │   ├── MemePreview.tsx
│   │   ├── MemeTrim.tsx
│   │   ├── MemeBonk.tsx
│   │   ├── Calibration.tsx
│   │   ├── FaceSquare.tsx
│   │   ├── DemoStage.tsx
│   │   ├── DriftBar.tsx
│   │   ├── MiniWindow.tsx
│   │   ├── Session.tsx
│   │   ├── Pause.tsx
│   │   ├── Results.tsx
│   │   ├── TitleCard.tsx
│   │   ├── useDialog.ts
│   │   ├── useMiniWindow.ts
│   │   └── usePresence.ts
│   ├── tracking/
│   │   ├── demoGaze.ts
│   │   ├── faceLock.ts
│   │   ├── faceTracking.ts
│   │   ├── focusState.ts
│   │   ├── frameTimer.ts
│   │   ├── tabTitle.ts
│   │   └── useTracking.ts
│   ├── storage/
│   │   └── focusDb.ts
│   └── styles/
│       ├── index.css        loads the others
│       ├── tokens.css       colors, fonts and corner size
│       ├── base.css
│       ├── home.css
│       ├── session.css      border, bubble and face square
│       ├── cards.css        title cards, Pause and the Bonk
│       ├── calibration.css
│       ├── results.css
│       ├── dialogs.css      account menu, Settings and Profile
│       ├── memes.css
│       ├── board.css
│       └── tools.css        drift bar, demo and mini window
├── public/
│   └── default-memes/
└── docs/
```

## External Services and Dependencies

- **MediaPipe Face Landmarker for Web** — face and eye points in Chrome. No key, account, or fee. Documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js
- **React, TypeScript, and Vite** — local app tools. No account or fee. Documentation: https://react.dev/, https://www.typescriptlang.org/docs/, https://vite.dev/guide/
- **IndexedDB** — built into Chrome. No account or fee. Documentation: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
- **Firebase Authentication and Firestore** — Google sign-in and online scores, on the free plan with billing off. Documentation: https://firebase.google.com/docs

## Important Failure Modes

- **Camera blocked or face missing before start** → show the note to unblock the camera and show your face. Wait to show "Session Start!" Implements `prd.md > States and Boundaries`.
- **Face disappears during a session** → if your body is also gone for more than 1 second, treat it as leaving the chair and turn the border fully red in about 3.3 seconds. If your shoulders stay and a wrist or index finger is inside the last face square, the face is covered and the border holds. If your shoulders stay and no hand is in that square, treat it as a look-away: full red in about 6.4 seconds. Implements `prd.md > Leaving the chair`.
- **The mini window is missing or refused** → the session runs without it, with no error. Implements `prd.md > Mini window and tab title`.
- **MediaPipe cannot load** → say face tracking is unavailable. Do not run a session that pretends to see you.

## What Was Simplified and Why

- **A Chrome page** instead of an installed app. You asked to open it in Chrome now and think about an app after the basics work.
- **MediaPipe on the laptop** instead of a paid camera service. The video stays on the computer.
- **IndexedDB first, with optional sign-in** instead of required accounts and friend rooms. Friends are later in `scope.md > Later`.
- **Your own meme images, up to 20, shrunk before they are saved** instead of random choice, sound, and text-to-speech. Those extras stay deferred in `prd.md > Deferred From the POC`. The demo video still needs permission for any copyrighted meme or music.

## Decisions and Open Issues

- **Chosen by you:** Chrome on the laptop now. A separate app can wait.
- **Chosen by you:** MediaPipe. The tradeoff is a larger first download.
- **Chosen by you:** React and TypeScript. The tradeoff is more setup and more errors to read.
- **Chosen by you:** IndexedDB. The tradeoff is more code than a small text note.
- **Derived from those choices:** Vite starts the page. A missing face during a session means you left the chair only when your body is gone too, because `prd.md > Leaving the chair` treats a hidden face with your body still in view as still seated.
- **Clarified earlier:** Devpost allows a laptop demo. It needs a public repository and a public video under three minutes. A live website is optional.
- **Check during the build:** use the laptop camera early and confirm that the saved eye angle can tell "on the work" from "looking away" well enough for the green and red border. If it is too jumpy, adjust the sensitivity before adding more screens.
- **Open questions from the PRD:** none.
