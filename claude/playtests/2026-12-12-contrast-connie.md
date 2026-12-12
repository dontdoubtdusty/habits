Contrast Connie | Big Healthy Habits 0.8.0 | keyboard only, deuteranopia and protanopia views, dark and light themes, 320 px | about 10 minutes

How it was run: headless Edge as a phone, Tab / Space key events, Chrome's colour-blind emulation, contrast-check.js and app-check.js. Not checked: a real screen reader, the phone's own large-text setting (320 px width stands in for about 130%), what the player's sounds say.

## Blockers
None.

## Barriers
1. The focused dose checkbox is nearly invisible. Inputs swap the outline for a 3 px glow at 18% pink, which hardly shows on the dark card (screenshot `connie-healthy-focus-check`). Buttons keep the browser's default near-black outline, also hard to see on the dark theme. Affects keyboard users. Fix: one `:focus-visible` rule with a solid light or accent outline.
2. Focus is lost after every action. Ticking a dose with Space redraws the screen and focus drops to the page, so a keyboard user starts again from the top after each dose. Fix: put focus back on the same control after a redraw.
3. White text on the pink accent: "Add a glass", the "Doses taken today" card, and the play buttons are about 3:1. The small label "Doses taken today" needs 4.5:1. In the deuteranopia view the pink turns pale grey and the white text almost disappears. Fix: a darker pink for filled buttons, or dark text on them.

## Rough spots
- "DUE" tag on the light theme: orange on pale orange, 2.07:1. Pink tag text, 2.48:1 (contrast-check.js).
- Only one way to slow anything down: the player has pause, but there is no slower routine speed.

## What already works
- Colour: meaning survives both colour-blind views. Taken doses get a tick, strike-through and a time. Due doses say "DUE". Glasses are filled shapes.
- Keyboard: every control is reachable in order (Settings, Dismiss, each dose, each glass), and Space ticks a dose.
- Reduced motion is honoured. The player shows a visible countdown and the next step, so no information comes only by sound.
- Fits 320 px. Text is 12 px or more. Every control has a name.

CONNIE CAN PLAY
