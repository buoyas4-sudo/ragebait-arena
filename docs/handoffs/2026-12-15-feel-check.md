# Handoff 2026-12-15: feel check of the 14 fighters

## What changed (docs only, no game file)
- docs/FRAME_TABLE.md: every move of all 14 fighters measured in the sim (start, active, total, advantage, hit freeze
  offline/online, reach with dead zones, chains, cancels). Made by `node docs/feel/frame-table.js` (about 3 s).
- docs/FEEL_CHECK.md: weak feelings ranked, the first fix measured (not applied), its "before" numbers, the owner's verdict.
- docs/FIGHTING_STYLES.md: draft, one paragraph per fighter, signature combos checked by `node docs/feel/combos.js`.
- docs/feel/: playtest.js (presses real keys in the page), hitbox-view.js (page-only attack-box overlay),
  combos.js, frame-table.js, PLAYTEST_NOTES.md. All load the game read-only.

## Outside git
- ~/IPTVORE/backups/ragebait-arena/hitboxes/: 20 pictures (Ramo, Bishop, Kalimiro, Rikky; stand, sweep, air, jab, G heavy).
- ~/IPTVORE/backups/ragebait-arena/clips/before-bishop-bonk-whiff-third-speed.webm. Chrome's GIF recorder caught 0 frames
  (3 tries), so the page recorded the canvas with MediaRecorder and posted it to a small local receiver (port 8766).

## How it was checked
- Five tests green before and after: sim 196, net 15, modes 15, maps 49, frames 1032 frames / 13808 attack ticks.
- Balance 40: all 14 between 46.3 % (Rikky) and 53.7 % (Razzor). Spam test: bishop 0/70, jokafi 0/70.
- Play-test of all 14 in local 2 players in the built-in browser, no console errors. One drop (Rikky) replayed in the
  sim: caused by the KO freeze after his MAX, not by the chain.
- The owner played Bishop and Ramo on itch.io: both feel okay; the side H problem is not a big one.

## How to roll back
- Only new files in docs/ and edits to docs/BACKLOG.md and docs/WORK_STATUS.md: `git revert <this commit>`.

## Facts for the next step
- Idle: js/rig.js line 700 picks one of three drawings every 11 ticks (`Math.floor(t / 11) % loop.length`).
- The ` view draws only body boxes; docs/feel/hitbox-view.js adds attack boxes in the page (a reload removes it).
- .claude/launch.json runs `python` (missing on this Mac): start `python3 -m http.server 8765` by hand.
- Limits: no Unity or Unreal; the fight stays at 60 steps a second.

## Exact next step
- New Claude Code session in ~/IPTVORE/ragebait-arena, Fable 5.2, Plan mode, effort High:
  plan an idle that looks alive (BACKLOG item 1), the plan only, change nothing until Accepted.

## Owner's last words
"I played Bishop and Ramo. Both feel okay to me; I did not notice the side H problem as a big one."
"Close the step now as planned ... Do not apply the fix; it is a later plan."
