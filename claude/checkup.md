# Checkup results

Procedure: root `claude/checkup.md`. Bench: `node suite/claude/bench.js habits` (headless Edge; shared by all Big apps). Save check: `node suite/claude/check-unreadable.js`.

## Baseline (2026-12-07, v0.7.6; previous run 2026-11-29 in brackets)
| Number | Value |
|---|---|
| Total size (no .git) | 172 KB (165) |
| index.html | 66 KB, 588 lines (65 KB, 585) |
| Inline script syntax | OK (node --check) |
| Named functions with no callers | 0 (0) |
| Empty catch blocks (index.html and its .js files) | 23 (22): push.js gained one |
| fetch calls without a timeout | 1 (1): service worker |
| Unreferenced files | none (none) |
| TODO/FIXME, console.log, debugger | 0 / 0 / 0 |
| Start-up errors and warnings | 0 (5 runs) |
| Cold first paint / load (ms) | 724 / 530 (1176 / 303) |
| Warm first paint / load, avg (ms) | 116 (worst 208) / 139 (worst 233) (116 w200 / 115 w174) |
| R() redraw avg / p99 / worst (ms, 300 calls) | 0.83 / 1.70 / 2.20 (0.75 / 1.70 / 2.00) |
| JS heap | 1.3 MB (1.3) |
| DOM nodes after 60 redraws (counts discarded nodes too) | 17,719 (17,719) |

Speed measured on the PC in headless Edge with the app's seed data, not a phone and not real data.

## Open list
Nothing new. app-check findings (storage persist, error log, 320 px overflow, 28 small touch targets) are already waiting on the owner (session-log reminder, Nov 29).

## Log
| Date | Version | Parts | Fixed | Worst finding |
|---|---|---|---|---|
| 2026-11-29 | v0.7.4 | bloat, health, speed | 0.7.5: unreadable save kept | silent reset on a corrupt save (low) |
| 2026-12-07 | v0.7.6 | bloat, health, speed | nothing needed | none new |
