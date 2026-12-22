# Checkup results

Procedure: root `claude/checkup.md`. Bench: `node suite/claude/bench.js habits` (headless Edge; shared by all Big apps). Save check: `node suite/claude/check-unreadable.js`. App checks: `check-habits.js`, `check-rotation.js`, `check-stretches.js` and `check-candy.js` take `<habits folder> <empty output folder>`.

## Baseline (2026-12-21, v0.22.0; last run 2026-12-19, v0.14.0)
| Number | Value | Last run |
|---|---|---|
| Total size (no .git) | 447 KB: claude 202, index.html 134 | 322 KB |
| index.html | 134 KB, 1,153 lines | 95 KB, 859 lines |
| Inline script syntax | OK | OK |
| Named functions with no callers | 0 of 168 | 0 of 128 |
| Empty catch blocks (index.html and its .js files) | 30 (index 10, push 7, sw 1, shared 12) | 27 |
| fetch calls without a timeout | 1: the Snooze POST in `sw.js` (falls back to showing the alert again) | 1 (service worker) |
| Shared files vs masters (sync, push, guard, feedback, net) | all identical | identical |
| Unreferenced files | none | none |
| TODO/FIXME, console.log, debugger | 0 / 0 / 0 | 0 / 0 / 0 |
| Start-up errors and warnings | 0 (10 opens) | 0 |
| Cold first paint / load (ms) | 580 / 301 (a first run gave 2,360 / 2,304 with warm worst 752; the rerun is used) | 948 / 910 |
| Warm first paint / load, avg (ms) | 129 (worst 228) / 129 (worst 206) | 182 (worst 568) / 227 (worst 596) |
| R() redraw avg / p99 / worst (ms, 300 calls) | 1.01 / 1.80 / 2.10 | 1.04 / 2.00 / 2.40 |
| JS heap | 1.5 MB | 1.3 MB |
| DOM nodes after 60 redraws | 25,398 | 25,226 |
| app-check gate (CPU 4x slower) | PASS, no findings | PASS, 1 finding |
| check-candy / habits / pills / rotation / small / snooze / stretches | all PASS | habits, rotation PASS |
| check-unreadable / check-bad-shape | PASS 7 of 7 / PASS 48 of 48 (all apps) | PASS |

Speed measured on the PC in headless Edge with the app's seed data, not a phone and not real data. No phone was attached. Feature checks take `<app folder> <empty output folder>`; run without them they stop at once with a "path" error, which is not a failure of the app.

## Open list
1. Growth: index.html +34% lines in 8 releases (0.14.0 to 0.22.0: candy, pills, snooze, as-needed meds, planned days). Redraw and DOM flat, so nothing to fix; watch it.
(Done since last run: touch sizes, the stale board card, the missing kit copies.)
(Fixed 2026-12-22 in 0.22.1: a broken backup no longer replaces the data (check: suite/claude/check-bad-backup.js).)
(Fixed 2026-12-22 in 0.22.2: the Snooze POST gives up after 10 s and shows the alert again (check: suite/claude/check-snooze-timeout.js, fails on 0.22.1).)

## Log
| Date | Version | Parts | Fixed | Worst finding |
|---|---|---|---|---|
| 2026-11-29 | v0.7.4 | bloat, health, speed | 0.7.5: unreadable save kept | silent reset on a corrupt save (low) |
| 2026-12-07 | v0.7.6 | bloat, health, speed | nothing needed | none new |
| 2026-12-19 | v0.14.0 | bloat, health, speed | nothing zero-risk to fix | habit ticks 24 px on Today |
| 2026-12-21 | v0.22.0 | bloat, health, speed | nothing zero-risk found | none new (code growth only) |
