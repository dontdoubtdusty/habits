# Checkup results

Procedure: root `claude/checkup.md`. Bench: `node suite/claude/bench.js habits` (headless Edge; shared by all Big apps). Save check: `node suite/claude/check-unreadable.js`.

## Baseline (2026-11-29, v0.7.4)
| Number | Value |
|---|---|
| Total size (no .git) | 165 KB |
| index.html | 65 KB, 585 lines |
| Inline script syntax | OK (node --check) |
| Named functions with no callers | 0 |
| Empty catch blocks | 22 |
| fetch calls without a timeout | 1 (sync) |
| Unreferenced files | none |
| TODO/FIXME, console.log, debugger | 0 / 0 / 0 |
| Start-up errors and warnings | 0 (5 runs) |
| Cold first paint / load (ms) | 1176 / 303 |
| Warm first paint / load, avg (ms) | 116 (worst 200) / 115 (worst 174) |
| R() redraw avg / p99 / worst (ms, 300 calls) | 0.75 / 1.70 / 2.00 |
| JS heap | 1.3 MB |
| DOM nodes after 60 redraws (counts discarded nodes too) | 17,719 |

Speed measured on the PC in headless Edge with the app's seed data, not a phone and not real data.

## Open list
Nothing open.

## Log
| Date | Version | Parts | Fixed | Worst finding |
|---|---|---|---|---|
| 2026-11-29 | v0.7.4 | bloat, health, speed | 0.7.5: unreadable save kept | silent reset on a corrupt save (low) |
