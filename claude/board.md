# Big Healthy board

## Doing
## Needs testing
- **Connie color fixes** [Accessibility]: built in 0.18.1. Flat blue buttons, Soft blue text in dark mode, shared two-tone focus ring. Check: Tab through Today, Move and Meds in both themes and the ring shows everywhere; body parts on Move show a mark (not measured by the tool); the Meds time field shows the browser's white square on the clock button.
- **Coffee and card switches** [Today]: built in 0.17.0. Coffee card (mugs, limit 3 cups, spacing and stop-by-2-PM note) between Water and Life Savers; Settings > Cards on Today switches Water, Coffee and Life Savers with icon previews, limits shown under cards that are on.
  - [ ] Owner's check on the phone: the mugs read as coffee in light and dark; the note reads right; switching a card off in Settings hides it on Today and back on brings it back with its count kept.
- **Life Savers** [Today]: built in 0.16.0. Card under Water: tap a candy per one eaten (five flavor colors), "X of 4 today" with a left / At your limit / over tag, a toast on reaching the limit, orange bar and tag past it; limit under Settings (0-24, default 4).
  - [ ] Owner's check on the phone: the candies look like Life Savers; tapping and taking one back feel easy; reaching 4 gives the heads-up; going over looks clearly orange without feeling like a scolding.
- **Healthy habits** [High, Habits]: built in 0.13.0. Habits card on Today between Medications and Water: each habit with its "After ..." line, a tick for today, 7 dots and "X of the last 7 days" (a new habit counts only the days since it was added), welcome back on the first tick after a missed day; since 0.14.0 a Habits tab (4th) holds editing (change, drag to reorder, delete with Undo, add), each habit's last 4 weeks, and a How habits work card; the pencil on Today opens it. Starts with Read (after my morning coffee) and Screen break (after I eat dinner).
  - [ ] Owner's check on the phone: the Habits tab is easy to find and edit on; the two starting habits read right; ticking and unticking feel easy; after a week the dots and count match what you did; skip a day once and the next tick says welcome back.
- **Rotation round 2** [High, Stretch tracker]: built in 0.12.0. Selected part filled deep purple; due parts folded into one summary row with Show/Hide; a baseline stretch per part (name, seconds, how-to, editable under "Edit this stretch"); Start plays it in the player and finishing marks the part done and logs it under Recently.
  - [ ] Owner's check on the phone: the purple selection is easy to see in light and dark; the folded due row reads well; Start, let the timer run out, and the part turns green and shows under Recently; the starting stretches and how-tos are ones you would actually do.
- **Rotation and Mark done** [Stretch tracker]: built in 0.11.0 (pushed 4c27900). Map on top of Move, due chips (folded since 0.12.0), panel with Mark done / Not done today and How often, Male/Female under Settings > Body map.
  - [ ] Owner's exit test: on the phone, every part is easy to tap (map or chips); for a week, mark parts done and the right ones come due again on time.
- **Own stretches per part** [High, Stretch tracker]: built in 0.15.0. Each part has a list of stretches (3 approved starters each; an edited 0.12-0.14 stretch stays first); the panel shows Up next (done longest ago or never) with Start and Mark done, and the full list with play, edit (name, hold, reps, each side, short holds, how-to), add and remove (one always stays). Hands & fingers and Feet on the map; player runs L, R, L, R with a 5 s switch, short holds all on one side then one switch, tendon-glide shapes called out. TOS setting in Settings with the red-flag screen.
  - [ ] Owner's check on the phone: hands and feet are easy to tap; Up next moves on after you do a stretch; the timer's sides, switches and reps feel right (try a static stretch, chin tuck and the tendon glide); adding and editing your own stretch is easy; turn TOS on and off once and the shoulder list changes.
## Up next
- **Selected and Due look the same** [Accessibility]: dark mode under deuteranopia, #a45cf0 vs #4a9bff (difference 51 drops to 7). Purple kept (2026-12-18); add a dark outline on the selected part.
- **Warning and tag text** [Accessibility]: DUE and overdue tags #f08c00 on cream 2.07:1, dose panel over tag 2.00:1, blue tag 4.16:1 light, 3.01:1 dark, empty glasses 2.25 and 2.70:1.
- **Focus lost after every action** [Accessibility]: ticking a dose redraws and drops focus to the page.
- **Habit Delete 30x48** [Accessibility]: under 48 px wide.
- **Routines mark parts** [Stretch tracker]: tag routine steps with parts (starter routines come tagged); finishing a routine marks them; the panel lists matching routine steps under the part's baseline stretch.
- **Daily cap and Today card** [Stretch tracker]: a cap on parts due per day, longest-waiting first; Today card listing what's due, opening the map.
## Ideas
- **Stretch what's due**: one button that builds a one-off routine from stretches covering every due part and plays it (offered in the Q&A, not picked).
