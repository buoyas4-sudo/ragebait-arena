# Handoff 2026-12-16: skeleton test (look-only, docs only)

## What changed
- docs/SKELETON_TEST.md: the findings (old puppet path, what looks better and worse, cut flaws vs idea flaws,
  what the art needs, work for 1 and 14 fighters, drawing tools).
- docs/WORK_STATUS.md: Hsina is the owner's test fighter for this and later tests. docs/BACKLOG.md: follow-up.
- No game file changed. There was no switch inside the game: the test page lives outside the repo and only
  reads js/core.js, roster.js, rig.js, assets.js. `git status` was clean before the docs.

## Outside git (~/IPTVORE/backups/ragebait-arena/)
- skeleton-test/: serve.py (port 8766, saves only into parts/ and ../clips/), index.html, puppet.js, grid.html,
  parts/ (15 part pictures + _all-parts.png).
- clips/skeleton-test-hsina-side-by-side.webm: 30 s, drawn left, puppet right, second loop with boxes.

## How it was checked
- Built-in browser, no console errors. Idle puppet sits on the drawing (K = 0.276 world px per sheet px).
- Each move looked at frame by frame: jab and kick capsules land on fist and foot; the kick was lowered to the
  game's low attack box. Five Node tests not run: no game file changed.

## Answer in one line
- Full puppet: no (flatter than the sheets in hits and jumps). As a helper on top of the sheets: yes
  (swinging hair, clothes layers, boxes per pose).

## How to roll back
- `git revert <this commit>` (docs only). Delete the folders above if not wanted.

## Exact next step
- The owner watches the clip and says which way: (a) helper layers on the drawings (hair sway for Hsina first),
  (b) a proper puppet with clean parts for Hsina, or (c) drop it. Then a plan on Fable 5.2.
  Combat design plan (BACKLOG "Open, first" 1) is still waiting.

## Owner's last words
"My eyes judge the clip."
