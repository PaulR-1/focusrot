# FocusRot

A study-session web app that notices when you stop looking at your work, then bonks you with a meme.

You calibrate where your work is, start a session, and a colored border shows whether you are on it. Look away and the border turns red. Stay away until it is fully red and your chosen meme pops up and counts a Bonk.

## Features

- Eye and head tracking in the browser, with up to three saved spots (laptop, notebook, phone)
- Leaving your chair turns the border red faster than looking away
- Built-in memes with sound, plus your own pictures, sounds and videos trimmed to 15 seconds
- A drift timeline that shows when you looked away, looked down or left the chair
- A mini window that stays on top while you study in another tab, in browsers that support it
- A demo without a camera, where your mouse stands in for your eyes
- Pause and stop, session length, elapsed time and Bonk count
- Session history, totals and a day streak
- XP, levels, weekly ranks and a daily goal
- Optional Google sign-in with a weekly leaderboard

## Run it

You need [Node.js](https://nodejs.org/), Chrome and a webcam.

```sh
npm install
npm run dev
```

Open the address Vite prints and allow the camera. No API keys are needed.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app locally |
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the built app |
| `npm run check` | Checks the focus, timer, trim and score logic |
| `npm run check:rules` | Checks the database rules on a local test database. Needs Java 21 |

## Privacy

Camera video is processed on your device and is not uploaded. Your profile, memes, calibration and sessions are stored in your browser with IndexedDB. Signing in with Google is optional. If you do, your nickname, a built-in favourite meme and your focus times are stored online in Firebase, where other signed-in players can see them. Google sign-in also keeps your name and email, which other players do not see. You can delete your online data from Profile. The app does need the internet to download the MediaPipe models and a Google font.

## Project layout

- `src/screens/`: the screens and overlays
- `src/tracking/`: camera, face tracking and focus logic
- `src/storage/`: IndexedDB
- `src/game/`: XP, ranks, streak and the daily goal
- `src/online/`: sign-in and online scores
- `public/default-memes/`: built-in memes and sounds
- `docs/`: [product requirements](docs/prd.md), [technical spec](docs/spec.md) and [suggested changes](docs/suggestions.md)

Built with React, TypeScript, Vite and [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/guide).

## Credits

Made by [PaulR-1](https://github.com/PaulR-1), with home screen and glassmorphism UI work by Andrea Virador.

FocusRot started as a hackathon project. The original history is in [DevPostBuildWithAi](https://github.com/PaulR-1/DevPostBuildWithAi).

The built-in meme images and sounds belong to their respective owners.
