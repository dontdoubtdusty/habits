# Checkup results

Procedure: root `claude/checkup.md`. Bench: `node suite/claude/bench.js habits` (headless Edge; shared by all Big apps). Save check: `node suite/claude/check-unreadable.js`. App checks: `check-habits.js`, `check-rotation.js`, `check-stretches.js` and `check-candy.js` take `<habits folder> <empty output folder>`.

## Baseline (2026-12-19, v0.14.0; previous run 2026-12-07 at v0.7.6 in brackets)
| Number | Value |
|---|---|
| Total size (no .git) | 322 KB (172): index.html +29 KB, claude/ 84 KB (checks, playtests, body-map prototype) |
| index.html | 95 KB, 859 lines (66 KB, 588) |
| Inline script syntax | OK |
| Named functions with no callers | 0 of 128 (0) |
| Empty catch blocks (index.html and its .js files) | 27 (23): all best-effort (history, pointer capture, audio, wake lock, vibrate) |
| fetch calls without a timeout | 1 (1): service worker |
| Shared files vs masters (sync, push, guard, feedback) | all identical |
| Unreferenced files | none (none) |
| TODO/FIXME, console.log, debugger | 0 / 0 / 0 |
| Start-up errors and warnings | 0 (5 runs) |
| Cold first paint / load (ms) | 948 / 910 (724 / 530) |
| Warm first paint / load, avg (ms) | 182 (worst 568) / 227 (worst 596) (116 w208 / 139 w233) |
| R() redraw avg / p99 / worst (ms, 300 calls) | 1.04 / 2.00 / 2.40 (0.83 / 1.70 / 2.20) |
| JS heap | 1.3 MB (1.3) |
| DOM nodes after 60 redraws (counts discarded nodes too) | 25,226 (17,719): body map SVG and Habits tab |
| app-check gate (CPU 4x slower) | PASS, 1 finding: 5 controls under 48 px |
| check-habits / check-rotation / bad-shape / unreadable | PASS / PASS / 7 of 7 / 7 of 7 |

Speed measured on the PC in headless Edge with the app's seed data, not a phone and not real data. One bench run; the warm worst of 568 ms is one slow load out of four.

## Open list
1. Touch size: habit Delete on the Habits tab is 30x48 px. (Fixed 2026-12-19: the neck got a 49x52 px tap zone in 0.14.2; the habit ticks were a false alarm, since their rows are 354x82 px and tick on a tap, so app-check now measures a checkbox by its label.)
2. Growth: DOM nodes +42% and cold first paint +31% since 0.7.6, from the body map and habits. Redraw still about 1 ms; watch it, nothing to fix yet.
3. Board: the "Needs testing" cards still say 0.13.0 and 0.14.0 are not pushed (both were, f0bd1db and 8e5c052).
4. Kit copies missing: `claude/versioning.md`, `claude/readme-format.md` (already an open reminder).

## Log
| Date | Version | Parts | Fixed | Worst finding |
|---|---|---|---|---|
| 2026-11-29 | v0.7.4 | bloat, health, speed | 0.7.5: unreadable save kept | silent reset on a corrupt save (low) |
| 2026-12-07 | v0.7.6 | bloat, health, speed | nothing needed | none new |
| 2026-12-19 | v0.14.0 | bloat, health, speed | nothing zero-risk to fix | habit ticks 24 px on Today |
