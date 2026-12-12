Chaos Chick | Big Healthy Habits 0.8.0 | water, medications, routine player, settings, saved data | about 15 minutes

How it was run: headless Edge as a phone, real touch events, error log and guard.js log read after every step. Not tried: clock changes, two copies open at once, rotating, locking, the phone back button, leaving the player running in the background.

## Breaks, worst first
1. Stuck: a save that says it is the current version but is missing parts makes the whole app blank (only the header shows) until the data is cleared. `Cannot read properties of undefined (reading '2026-12-12')`; guard.js logged it, which is good. A save that is just a number or a string does the same (`reading 'theme'`).
   Repeat: with the app closed, set `habits-v1` to `{"v":1}` (or `{"v":1,"meds":"x"}`, `5`, `"text"`), open it. 5 of 5 shapes.
   Likelihood: low. Backup import and sync both check the shape (`VALID`), but opening the app doesn't, so a bad write from a bug or a hand edit stays stuck. Fix: run `VALID` in `load()` and keep anything that fails aside, the way unreadable text already is.
2. Wrong: tapping Next through every step logs the routine as finished. "Box breathing · 2 min" appears under Recently even though no time passed.
   Repeat: Move > play Box breathing > tap Next until "Nice work". 1 of 1.

## What held up
- Water: 20 taps gives 20 of 8 and "Goal reached"; 40 Remove taps stops at 0.
- Water goal: -5 becomes 1, 1000 becomes 24, 2.5 becomes 3, and letters fall back to 8.
- A blank or spaces-only medicine name is refused with "Enter a name first".
- A double tap on a dose ticks then unticks it, cleanly. A tick survives a reload 30 ms later: the page-hide save works.
- Player: 40 Next taps and 15 Pause taps, no errors. A reload mid-routine just ends it.
- Unreadable text in the save is kept aside (`habits-v1-unreadable`) and the app starts fresh.
- No other script errors in the run.

CHAOS FAIL
