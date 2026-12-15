# Handoff 2026-12-15: breathing idle (code only, not on itch.io)

## What changed (hsinix-dev only; nothing uploaded)
- js/rig.js, the idle only: no more 4-drawing loop every 11 ticks. Each fighter holds idle drawing 0 as his base pose.
  - Breathing in bands: feet and legs still, belly and chest rise and widen (2.5 %), everything above 52 % of the
    body (shoulders, fists, head) moves as one rigid piece, 2 to 3 px, capped at 3 screen px. Slow sway kept (0.15 to 0.35°).
  - Fidgets: the other idle drawings show once every 4 to 8 s (0.6 s, 100 ms fade in and out), own rhythm per fighter.
  - Per fighter (BREATH table): Hsina 1.3 s a breath ... Jokafi 2.8 s; in a mirror match P2 breathes 6 % slower.
  - The bands go into one scratch canvas per fighter, then one draw, so the sun edge light sees one picture (no seams).
- js/main.js, one line: `drawFighter(..., { calm: S.reducedShake })`.
- js/core.js, roster.js, net.js: 0 lines changed. Online play is unaffected (drawing only).

## Settings
- SHAKE: REDUCED, or the computer's "reduce motion": no breath, no sway (head top constant over a breath); fades stay.
- EFFECTS: LOW: no fades (fidgets switch at once).

## How it was checked
- Five tests green before and after: sim 196, net 15, modes 15, maps 49, frames 1032 / 13808; net-test output identical.
- Built-in browser, no console errors. Head travel 2 to 3 px for all 14; Jokafi's and Zoubir's faces keep their shape.
- Frame rate: round 2 (same structure, more bands) held 60 fps in a 4-fighter Royale on HIGH, with the pane visible.
  Round 3 was timed by direct drawing (the window was hidden): about 0.15 ms per standing fighter against 0.02 for a
  plain picture.
- Clips (outside git): ~/IPTVORE/backups/ragebait-arena/clips/before-idle-bishop-zoubir(-close).webm,
  after-r2-idle-bishop-zoubir-close.webm (round 2, before the rigid head). Round 1 after clips are there too (rejected).

## Known limits (in BACKLOG)
- The friend's frames test wants 2 idle drawings in the first 44 ticks, so entering idle has a 0.2 s settle.
- No blink, hair or clothes motion; Zoubir's fidget shifts his stance. All need new drawings (BACKLOG "Open, first" 2).

## How to roll back
- `git revert <this commit>` on hsinix-dev. Nothing is live, so nothing else to undo.

## Exact next step
- The owner plays the idle locally (`python3 -m http.server 8765`, Ctrl+F5). Then the next plan from BACKLOG
  "Open, first": the combat design plan (core.js: plan on Fable 5.2, build on Opus 5.5 Max).

## Owner's last words
"The breathing is better, keep it. The head movement spoils it: the head must not stretch or wobble ... No new clip;
I look in the game."
