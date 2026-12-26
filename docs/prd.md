---
doc: prd
status: approved
---

# FocusRot — Product Requirements

> References to `scope.md` point to the original scope document, kept in the [hackathon repo](https://github.com/PaulR-1/DevPostBuildWithAi/blob/main/devpost/scope.md).

A review session for you. The camera watches the angle of your eyes and whether you have left your chair, and a border on the screen shows if you are on the work.

Source: `scope.md > The Core Loop`, `scope.md > What "Working" Looks Like`, `scope.md > The POC Boundary`.

## The Core Journey

1. You open FocusRot on the opening page. That page has your profile, settings, past Focus sessions, meme and brainrot storage, and the start icon.
2. Before the session starts, you choose the meme that will bonk you. There are many memes. Your profile favourite meme is separate. It shows other people which meme you like. It does not pick today's meme.
3. You press start. FocusRot asks what you are studying with, then asks you to look at each place. It saves those eye angles as the safe angles. A mini window opens too, if the browser has one.
4. The screen shows "Session Start!" on a black faded background. The words fade out.
5. You see yourself on the camera. A small bubble, shaped like an eye, sits on the screen. A solid, flat green border sits around the edges. That green border means you are on the work.
6. If your eyes leave the safe angle, the green border slowly turns red. If you look back at your laptop, phone, or notebook before it becomes fully red, the border slowly becomes green again.
7. If you keep looking away, the border finishes turning red. The meme you chose pops up and bonks you. That moment counts as one distraction. The meme cannot pop again until 3 seconds have passed.
8. If you leave your chair, the border turns red faster than it does when your eyes look away.
9. You can click the bubble to stop the session, pause the session, or open settings.
10. When you stop, the session ends. The screen shows "Session End," like "Session Start!" Then the screen fades through black.
11. You see the session analytics: focused time, focus rate, longest focus, session length, elapsed time, how many times you got distracted, and a bar that shows when. The session is already saved by now. Session length leaves out paused time. Elapsed time includes paused time. A button says Finish.
12. You press Finish. You return to the home page. The finished session is a line of text there. You can tap it to open those same stats.

## Screens and Layout

- **Opening page.** A big eye with Start as its pupil. The ring around it fills up as you reach today's goal. Beside it are the streak, this week's rank, level, XP, and a second button, "Try without camera". An account menu opens Profile and Settings. Meme storage and past sessions sit below that. Totals for Bonks, focused time, and sessions, and the bars for the last eight sessions, are at the top of past sessions. These stay off the session screen.
- **Calibration.** You see the ask to look at each place you study with. This happens before "Session Start!"
- **Session.** Your camera fills the screen. The only extra control is the small app-icon bubble. The border around the edges of the screen is the sign of whether you are on the work.
- **Mini window.** A small window that stays on top of other apps, with the border color, the timer, the Bonk count, and a short state in words.
- **Session end.** "Session End" shows in the same style as "Session Start!" The screen then fades through black.
- **Session analytics.** You see focused time, focus rate, longest focus, session length, elapsed time, the Bonk count, and the drift bar. A Finish button takes you back to the home page.
- **Past session.** On the home page, each past session is a line of text you tap to open those same stats. Cards wait for later. The first time, when there is no past session, that spot shows "Nothing here yet" and a hint to press start.

## Look and Feel

- The look is called Stare Down: dark blue, a bright green iris, and a pink eyelid. Titles use Bagel Fat One and the rest uses Onest.
- Session start uses the words "Session Start!" on a black faded background, then the words fade out.
- Pause uses the words "Session Pause" in that same font, and the screen stays until you unpause.
- Session end uses the words "Session End" in that same style, then a black fade.
- On the work, the screen has a solid green border. It is flat, so nothing blurs over the camera.
- Leaving the work turns that border from green toward red, slowly.
- Coming back before the border is fully red turns it slowly back to green.
- The chosen meme bonks you after the border finishes turning red. The profile favourite meme is a display for other people later.

## Features and Behavior

### Calibration

FocusRot asks "What are you studying with? Save each place you will look, up to three, like your laptop and your notebook." "One place" means one look. "More than one" means you can save up to three spots, then press done. Each spot keeps the same safe box: 20 degrees left or right, and 12 degrees up or down. You are on the work when your eyes are inside any saved spot.

### Following you

When the first countdown starts, FocusRot follows the largest face it can see and remembers its size. Anyone much smaller, like a person behind you, is ignored, even if they cross your spot. If you leave and sit back down somewhere else in view, it finds you again after you have been gone for 1 second. A new seat can change your eye angle, so the border may turn red until you recalibrate.

FocusRot does not recognize who you are. Someone about your size in your seat counts as you. You chose this over face recognition, to keep the app fast.

### On-work border

While your eyes stay inside a saved spot and you are in your chair, the border stays one solid color. The first spot is green, the second blue, and the third violet. Switching spots fades over about 0.6 seconds. The face square uses that same color. One saved spot stays green.

### Leaving the work

Your eyes leave every saved spot. The border slowly mixes that spot's color toward red. It does not disappear at once, and it does not snap to red.

You look back before the border is fully red. The border becomes green again in about 2.4 seconds from full red. That is 25% faster than the earlier 3 seconds, the same speedup as a look-away.

You do not look back. The border finishes turning red in about 6.4 seconds. That is 25% faster than the earlier 8 seconds, so the Bonk count goes up sooner. The meme you chose before the session pops up and bonks you. That counts as one Bonk. The meme does not appear the instant you look away, and it cannot pop again until 3 seconds have passed. The built-in memes are Tralalero Tralala (his sound, then bubbles, no bonk hit), Dust Baby (a white flash as the flashbang sound starts), and Tung Tung Tung Sahur (his sound, then a bonk hit). A meme you add is a picture, a picture with a sound, or a video, at most 15 seconds, and it always ends with the bonk hit. `scope.md > Explicitly Cut` gives you a chance to come back first.

### Leaving the chair

You leave your chair and you do not pause. The border reaches full red in about 3.3 seconds. That is 50% faster than the earlier 5 seconds, and still faster than a look away. A gap shorter than 1 second does not count. The session clock does not speed up. Only the border does.

You cover your face with your hand, but you are still in your chair. That is not leaving the chair. The border stays where it is until FocusRot can see your eyes again. A hand counts when a wrist or index finger is inside the last face square. You chose this at the first build checkpoint, for clarity.

You look down until your face leaves the camera, your shoulders stay, and your hand is not in that square. That is a look-away, not leaving the chair. The border reaches full red in about 6.4 seconds.

Noted before removal, as you asked: slumping is out. No slouch detection, no "bad sitting" check, and no other function about how you sit while still in the chair. `scope.md > The Unique Kernel` watches posture. For this proof, posture means whether you have left the chair.

### Trying it without a camera

"Try without camera" on the home page starts a demo. It skips calibration and never asks for the camera. Your mouse is your eyes: inside the box on the screen is on the work, outside it is looking away, and leaving the window is leaving the chair. The border, the Bonk, the sounds, pause, and stop work as in a real session, with the same timing. Looking down and a hand over the face cannot happen in a demo.

A demo always says it is one: in the session, in the mini window, and on the stats screen, which says "Demo run. Nothing was saved." It is not added to past sessions, XP, or the leaderboard.

### Mini window and tab title

Start and "Try without camera" also open the mini window, in browsers that have one. It shows the border color, the timer, the Bonk count, the state in words, and your meme when it bonks you. It makes no sound, because the session screen already does. You can close it at any time and the session carries on. The bubble then shows "Mini window" to open it again. It closes on Stop and when you go back out of calibration. In other browsers the session runs without it.

The browser tab says "Look back" when you have drifted for a moment, "Come back" when you left the chair, and "BONK!" when the border is fully red. It goes back to "FocusRot" on the work, on pause, and after the session.

### Session controls

The bubble is a small eye in the border's color. Clicking it can stop the session, pause the session, or open settings.

Settings opens from the account menu and from the session bubble. The safe angle, including recalibrate and forget, is only in Settings opened from the session bubble. Forget during a running session closes Settings and asks you to calibrate again. The border keeps using the last angle until that new calibrate finishes, so it does not freeze. Camera shows whether the camera is allowed, and can ask Chrome to allow it. Sound has a meme volume for the bonk and your meme sounds, and an ambient volume for clicks, the 3-2-1 countdown, and the sounds when a session starts and ends. History can delete every saved session from this browser, after you confirm.

Pause shows the words "Session Pause" in the same font as "Session Start!" That screen stays until you unpause. The pause button’s place shows a play button. You press play to unpause.

Stop ends the session. The screen shows "Session End," like the start, then fades through black. The session is saved the moment you press Stop, so closing the tab after that loses nothing. The next screen shows the session analytics: focused time, focus rate, session length, elapsed time, and distraction count. You press Finish and return to the home page.

### Session history

A finished session keeps five stats. Focused time is how long your eyes were inside a saved spot. Looking away, a covered face, an empty chair, pause, open Settings, and recalibrating do not add to it. Focus rate is focused time out of the time FocusRot was watching, as a whole percent. Sessions saved before these two existed show "—" for both. Recalibrating mid-session keeps the focused time so far. Session length is how long it ran, and paused time is not included. Elapsed time is all of the time combined, including paused time. The Bonk count includes zero. On the home page those sessions also add up: total Bonks, total focused time, how many sessions, a streak of days in a row, and a bar for each of the last eight sessions.

The stats screen also shows a bar as long as the time FocusRot was watching, with a colored part for each drift. Under it, in words, are the count and total time for each type: looked away, looked down, or left the chair. With no drifts, the bar is full and says "No drifts". A gap shorter than 1 second is not a drift, and coming back for less than 1 second does not end one. A drift with more than one type takes the type that lasted longest. A hand over your face neither starts nor ends one. Longest focus is the most focused time between two drifts. Sessions saved before drifts were recorded have no bar and show "—" for longest focus. Drifts stay on this device.

You count one Bonk when the meme comes out. The meme comes out when the border finishes turning red and you have not come back. Looking away reaches that in about 6.4 seconds. Leaving the chair without pausing reaches it in about 3.3 seconds.

### XP, ranks and the daily goal

Everything here comes from the sessions saved in this browser, with no sign-in.

- **XP.** 1 XP for each whole focused minute, counted from your total focused time, so leftover seconds carry over. Bonks cost nothing.
- **Level.** Level 2 starts at 60 XP, level 3 at 180, and level 4 at 360. Each level takes 60 XP more than the one before.
- **Rank.** Your focused time this week: Bronze from 0, Silver from 2 hours, Gold from 5, Platinum from 10, and Diamond from 20. It starts again every Monday at 00:00 UTC, which is 8:00am in Manila.
- **Daily goal.** 15, 30, 60, or 120 focused minutes. It starts at 60. Today is your own local day.
- **Clean run.** The stats screen says "Clean run" for a session with zero Bonks and at least 5 focused minutes.

Sessions saved before focused time was counted earn 0 XP and still count for the streak. Deleting past sessions in Settings also clears XP, level, rank, and streak on this device, and the confirm message says so.

### Playing online

Signing in is optional. Signed out or offline, everything else works the same.

- **Sign in.** While you are signed out, the account menu shows "Sign in" above Profile. Profile also has "Sign in with Google", at the top until you have joined. The first time, you pick a nickname of 3 to 20 characters and press Save.
- **Your score.** A session finished while signed in adds its focused and tracked seconds to your online total and to this week. Sessions finished while signed out never go online.
- **No internet.** The score waits on the device and goes up when the internet is back or the app opens again. A score that waits past Monday counts for the new week.
- **XP and rank.** The home page uses the larger of the device and online numbers, so signing in never lowers them. The streak and the daily goal stay on the device.
- **What other players see.** Your nickname, a built-in favourite meme, and your focus times. Your photo, your own memes, and your camera video never leave the device. Google sign-in keeps your name and email, and other players do not see them.
- **Leaderboard.** Home has a Leaderboard button. It shows this week's top 20 with place, favourite meme, nickname, focused time, and focus rate. Your own row is marked, and it shows below the list when you are not in the top 20. Players with the same time share a place.
- **The graph.** Below 30 players, each player's real score is a dot. From 30 players, it is a curve of how many players are in each time range, so it may lean to one side. Your place is marked, with a line such as "Top 12% this week".
- **When there is nothing to show.** Signed out, it says "Sign in to compete". It also says so when you have no score this week, when nobody has played yet, and when it could not load, with a way to try again.
- **New week.** The board starts empty every Monday at 00:00 UTC, which is 8:00am in Manila. The screen shows that time on your own clock.
- **Delete my online data.** After a confirm, this deletes your nickname, every weekly score, and your sign-in record, then signs you out. Google may ask for a fresh sign-in before it deletes the sign-in record, and the screen says so.

## States and Boundaries

- **On the work** — solid green border around the screen.
- **Drifting** — the border is between green and red. You can still come back, and the border slowly returns to green.
- **Left the work** — the border has finished turning red. The chosen meme bonks you. This counts as one distraction.
- **Left the chair** — the border turns red faster.
- **Came back in time** — the border slowly becomes green again.
- **No past session yet** — the past-session spot shows "Nothing here yet" and a hint to press start.
- **Camera blocked or face not visible** — you press start, and a notification tells you to unblock the camera and show your face. FocusRot waits until it can see your face before it shows "Session Start!"
- **Paused** — the screen shows "Session Pause" in the same font as "Session Start!" and stays there until you unpause. A play button sits where the pause button was.
- **Session ended** — the screen shows "Session End," then fades through black, then shows the session analytics and a Finish button. Finish returns to the home page.

## Product Decisions

- The safe angle is the eye angle saved while you look at your laptop, phone, or notebook. Off that angle is not safe. This follows `scope.md > The Core Loop`.
- The border shows whether you are on the work. Source: `scope.md > What "Working" Looks Like`. The chosen meme bonks you only after the border finishes turning red.
- Green turns to red slowly. Looking back in time turns it slowly green again. You corrected an instant on/off change.
- Leaving the chair speeds the turn to red. You chose this instead of a general posture check.
- Slumping is removed. You said it is a little out of scope, and to take out functions related to it. This note was saved before treating slumping as gone.
- Session length, elapsed time, and distraction count are in this proof. Session length leaves out paused time. Elapsed time includes paused time. You added elapsed time so pause time is still visible. Extra stats wait.
- Each past session is a line of text you tap to open its stats. You chose text for now. Cards wait.
- With no past session yet, the spot shows "Nothing here yet" and a hint to press start. You chose both.
- If the camera is off or your face cannot be seen when you press start, a notification tells you to unblock the camera and show your face. FocusRot waits until it can see your face before "Session Start!" You confirmed that wait.
- Pause shows "Session Pause" in the same font as "Session Start!" and stays on that screen until you unpause. You press the play button in the pause button’s place to unpause.
- Settings shows the camera, sound, and history. From the session bubble it also shows the safe angle. Recalibrate saves a new safe eye angle. Forget drops the saved angle. Camera shows whether the camera is allowed, and can ask Chrome to allow it. Meme volume covers the bonk and your meme sounds. Ambient volume covers clicks, the 3-2-1 countdown, and the sounds when a session starts and ends. History can delete every saved session after you confirm.
- Profile shows a name, a profile photo, a favourite meme, rank, streak, total focused time, and the leaderboard sign-in. The favourite meme is a display. It does not pick the meme for today's session. The name and photo open from the account menu.
- There are sample memes, and you can add up to 20 of your own images. Before a session starts, you choose which one will bonk you. Adding your own image was brought in with the home-screen polish. Random choice, custom audio, and text-to-speech stay out.
- The chosen meme bonks you when the border finishes turning red. It does not bonk the instant you look away. You already answered this. One distraction is counted then.
- Stop shows "Session End," then a black fade, then the session analytics and a Finish button. Finish returns to the home page. The analytics are focused time, focus rate, session length, elapsed time, and distraction count. The session is saved on Stop, not on Finish.

## What We're Building

- The opening page and the start icon.
- A camera view of you.
- A demo that uses the mouse instead of the camera and saves nothing.
- A mini window and a tab title that show the session while you work elsewhere.
- Calibration that saves the safe eye angle from your laptop, phone, or notebook.
- A session that starts with "Session Start!" and then shows you on camera.
- Gaze checked against the saved angle.
- A check for whether you have left the chair.
- A green-to-red border, a slow return to green if you come back in time, and a faster turn to red if you leave the chair.
- A way to stop the session, pause it, and resume it with the play button.
- "Session End," a black fade, the session analytics, and a Finish button back to the home page.
- Settings with the safe angle, camera status, and a way to clear saved sessions.
- A past session that shows focused time, focus rate, session length, elapsed time, and the Bonk count, including zero.
- Home totals for Bonks, focused time, sessions, and a day streak.
- XP, levels, weekly ranks, a daily goal, and a clean run note, all from saved sessions.
- Meme storage, including up to 20 of your own images, so you can choose the bonk meme before a session starts.
- That chosen meme bonking you when the border finishes turning red.

## Deferred From the POC

- Extra meme-vault tools from the original writeup: random meme, custom audio uploads, text-to-speech roasts, and a friend triggering the meme. This build lets you choose a sample meme or add your own image, then that meme bonks you.
- Unlockable collectibles. XP and ranks were brought in on 2026-12-26.
- Past sessions as cards. For now, each past session is a line of text.
- Slumping and any sitting-posture score. Removed, not saved as a later feature.

## Possible Later Enhancements

- Meme intensity, sound, and the larger set of vault tools. From `scope.md > Later` and the original FocusRot writeup.
- A friend taking a snapshot of your surprised face. From `scope.md > Later`.
- Shared rooms, phone overlays, tab tracking, and collectibles. From `scope.md > Later`. The day streak is already on the home page.

## Non-Goals

- Treating every look away as an instant failure. From `scope.md > Explicitly Cut`.
- Showing the meme the instant you look away. The meme waits until the border finishes turning red.
- Slumping, slouching, or grading how you sit in the chair.
- An iPhone border over other apps. From `scope.md > Explicitly Cut`.

## How You Know It Works

- [ ] The home page shows profile, settings, past sessions, meme storage, and start. With no past session, it says "Nothing here yet" and hints to press start.
- [ ] Before the session, you can choose the meme that will bonk you.
- [ ] If the camera is blocked or your face cannot be seen, a notification tells you to unblock the camera and show your face. "Session Start!" waits until your face can be seen.
- [ ] You look at your laptop, phone, or notebook. FocusRot saves that eye angle. "Session Start!" appears on a black faded background and then fades out.
- [ ] On the work, a solid green border sits around the screen.
- [ ] If you look away, the border turns red slowly. If you look back before it is fully red, it turns green slowly. No meme appears during that change.
- [ ] If you do not come back, the border finishes turning red, the chosen meme bonks you, and the distraction count goes up by one. The meme waits 3 seconds before it can pop again.
- [ ] If you leave your chair, the border turns red faster than a look away.
- [ ] Pause shows "Session Pause" until you press play. Paused time is left out of session length and included in elapsed time.
- [ ] Stop shows "Session End," fades through black, then shows focused time, focus rate, longest focus, session length, elapsed time, the distraction count, and the drift bar. The session is saved even if you close the tab there. Finish returns to the home page, and the session appears as a line of text.
- [ ] "Try without camera" runs a whole session with the mouse. The camera is never asked for, and nothing new is in past sessions after Finish.
- [ ] The mini window opens on Start and stays on top of other windows. Closing it does not stop the session.

## Open Questions

None.
