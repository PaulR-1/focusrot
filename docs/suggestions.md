# Suggestions

Ideas that came up while building, and what happened to them.

## On-screen look

Done, with different values. The border turned red while you were still looking at your laptop. A webcam measurement on 2026-12-26 showed the problem was only left/right, so up/down did not change.

| What | Before | First suggestion | Now |
| --- | --- | --- | --- |
| Left/right safe box (`yawTolerance`) | 15° | 30° | 20° |
| Iris left/right weight (`EYE_YAW_GAIN`) | 170 | 80 | 100 |
| Up/down safe box (`pitchTolerance`) | 12° | 20° | 12° |
| Eye up/down range (`EYE_PITCH_RANGE`) | 35 | 16 | 35 |

With these values the edges of the screen read as about 15° and a phone beside the laptop starts near 33°. The first suggestion would also have let a look down at a notebook stay green.

## Several saved angles

Built, except **Use saved angles**: starting a session always calibrates again. This is the original description.

- **No.** One countdown and one sample, same as today. The border stays green.
- **Yes.** Calibrate a spot, then **Add another** or **Done**. Stop at 3. Done needs at least one spot.
- In the session, you are on the work if your eyes are inside the safe box of **any** saved spot.
- **Use saved angles** skips a new capture when a list is already stored.
- Recalibrate replaces the whole list. Forget deletes the whole list. A running session keeps the previous list until the new calibration finishes.
- Store the list in IndexedDB. An older save that is one angle loads as a one-item list.

Border by the order the spots were saved:

| Spot | Color |
| --- | --- |
| 1st | Green |
| 2nd | Blue |
| 3rd | Violet |

Switching spots fades over about 0.6 seconds. Each color still fades toward red when you leave every spot. One saved spot stays green. Do not slide the hue the long way through the other colors on the way to red.
