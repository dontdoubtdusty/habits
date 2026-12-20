Contrast Connie | Big Healthy Habits 0.18.0 (color build, not committed) | Today, Move, Meds and Habits in light and dark, keyboard focus, deuteranopia and protanopia, after the move to the color bible | about 20 minutes

How it was run:
- `app-check.js habits`, plain and with `--vision deuteranopia` / `--vision protanopia`.
- `a11y-check.js habits --skip Add`, starting from the app's starter habits. It covers every bottom tab in light and dark, text against every gradient stop, and 25 Tab stops per tab with the focus mark measured.
- `contrast-check.js` on the CSS.
- The body map colors were checked by hand under simulated deuteranopia and protanopia.
- Every close-up was looked at before this was written.

## Blockers
None.

## Barriers
1. **White on the blue gradient's light end: 2.83:1.** This covers Add a glass, Add medication, Add a habit, the Today hero's date (34 px, needs 3), and its small "Today" label. The gradient runs Ink `#1d68d3` to Soft `#4a9bff`. The Soft end fails.
2. **Ink headings in dark mode: `#1d68d3` on the dark card, 3.02:1.** This covers Medications, Habits, Water, Stretch rotation and 7 more, all 20 px. They pass only if they count as large text, which needs bold (they are semi-bold). The "Sunday" chip is 3.37:1 at 13 px. The bible says small dark-mode text in a hue uses Soft.
3. **Focus.**
   - There is no `:focus-visible` rule for buttons. In dark mode the browser's near-black ring is 1.07 to 1.38:1 on 25 controls.
   - Text fields only glow at 18%.
   - The habit tick boxes reach 1.95:1 light and 2.17:1 dark.
   - On Move, the body parts (Core, Quads and 13 more) show no mark the tool could find. The CSS gives them a dark stroke on focus, but the close-up of Core shows nothing you can see on the blue figure. Check by hand.
4. **New with the palette: in dark mode under deuteranopia, Selected and Due look the same.** Selected is `#a45cf0` and Due is `#4a9bff`. Their color difference drops from 51 to 7, so the two are nearly identical. In light mode they stay apart (23). The purple Selected color is a kept exception (decision 2026-12-18). The clash with the new Due blue is new.
   - Smallest fix: a dark outline on the selected part as well as the fill.
5. **Orange warning text** (contrast-check): the DUE and overdue tags are `#f08c00` on cream, 2.07:1. The over tag in the dose panel is 2.00:1. The blue tag is 4.16:1 light and 3.01:1 dark. The glass counter's empty glasses are 2.25 and 2.70:1.

## Still there from 2026-12-12 (not re-run this time)
- Focus is lost after every action (a redraw).
- The Delete button is 30 x 48.

## What already works for her
- The old pink accent's white-text problem is gone in light mode at the Ink end. Body text passes in both themes.
- The body map's legend names every state, and Overdue vs Due stays clear in every view.

## Not checked
- a real phone
- Android's font size setting
- TalkBack
- holds and timing
- the routine player

CONNIE CAN PLAY
