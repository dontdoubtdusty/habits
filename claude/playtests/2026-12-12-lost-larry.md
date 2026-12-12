Lost Larry | Big Healthy Habits 0.8.0 | fresh install, phone size (412 px), dark theme | about 10 minutes

How it was run: headless Edge as a phone, real touch events through the DevTools protocol, screenshots read by Claude. Not a fresh session: Claude had worked on the Big apps earlier the same day.

## Timeline
- 0:00 Today: welcome card, date, Medications, Water. Taps "Add a glass" twice: 2 of 8, cups fill. Right.
- 0:30 Taps "Add medication" on Today. Lands on the Meds tab with a form, and thinks nothing was added. Taps "Add medication" again with the form empty: "Enter a name first". Then sees the form. (About 10 seconds.)
- 1:00 Adds Vitamin D, 1 pill. The new medicine shows above a second, empty form that looks the same; he isn't sure which one is his. (A few seconds.)
- 1:30 Back on Today: Vitamin D, 8:00 AM, DUE. Taps the row and it's ticked ("Taken 10:02 AM"). Right.
- 2:00 Move tab. Taps the name "Desk break": nothing. Notices the round play button and taps that. (About 5 seconds.)
- 2:20 Player: "Get ready", countdown, "Next: Neck tilt, left · 20s". Clear. Wonders how to do a neck tilt; there's no description. Stops it with the X.
- 3:00 "Intervals 30/15 · 2 steps × 8 · 6 min": doesn't know what "× 8" means (rounds).

## Confusions, worst first
1. "Add a medication" on Today only switches tabs (Today, Medications card). The tap seems to do nothing until he spots the form. Smallest fix: focus the name box when arriving from that button.
2. On Meds, a new medicine and the empty add form look alike. Smallest fix: a small "Add another" heading above the form.
3. Routine names can't be tapped; only the round button starts one (Move tab). Smallest fix: make the whole row start the routine, or open it.
4. "2 steps × 8" and "4 steps × 6" (Move tab). Smallest fix: "8 rounds".
5. Step names with no how-to ("Neck tilt, left"). Smallest fix: one short line under each step.
6. Settings > Storage and problems: "Not kept yet: the browser may clear it" worries him and gives no action. Shared by every Big app (guard.js).

## Guesses that were right
- Add a glass, tap a dose row to tick it, the play button, the player's pause / next / X, the bottom tabs.

LARRY FOUND IT
