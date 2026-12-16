# Handoff 2026-12-16: one standing drawing with the game's breathing; the lab reads grid pictures

## Owner's verdict before this step
Keep dash and turn. The 12-frame idle loop is rejected (it stomps, the face shimmers). New idle: ONE standing drawing
(frame 1 of hsina-idle-1.png) with the code breathing of js/rig.js, and a warm-up fidget every 4-8 s.

## What changed (puppetlab/ and docs/ only; no file of his changed)
- sheets.js: the idle hands the game's own drawing code (RIG.drawFighter) a copy of Hsina's frame table whose idle
  entries are all the new standing drawing (190 world px, as the game sizes idles): his breathing in bands, settle and
  fades run on it unchanged. Measured: the head moves ~2 px over each 1.3 s breath, smoothly; the face never changes.
- Warm-up fidget (lab switch "Warm-up fidget", off by default): the warm-up set, 8 ticks a frame (0.8 s), one every
  4.3-7.8 s, never in step between two Hsinas. It cuts in and out (the game fades its fidgets over 6 ticks: add later).
  Plays today's hsina-warmup.png until the new warm-up sheets arrive.
- Grid pictures: slice() cuts any 6 x N picture (white JPEG or see-through), 12-frame cycles over two rows, own step
  counter for 12-frame walks and sprints. frames-map.js: one table, which file or grid row feeds which set.
  Checked on hsina-grid-01.jpg: 42 figures cut, rows 1-2 read as one 12-frame cycle in order (gallery set gridcheck).
- Lab: buttons Load painted frames, Warm-up fidget, Show every frame (gallery, with each set's game state), Stand 10 s.
  demo.js: STAND 10 s part. play.html?frames: the standing drawing and breathing in a real match (checked, with Kalimiro).
- docs/FRAMES_MAP.md: which game state each coming row feeds (sprint, walk, jumps, attacks, hurt, specials, guard, grab).
  Guard and grab have no game state yet (combat design plan).

## How it was checked
- Five game tests green (196, 15, 15, 49, 1032 frames); puppet test 47 497 checks. No console errors.
- Stills outside git: puppet-hsina/trace/stand-zoom.png, fidget.png, gallery.png, match-stand.png.

## Roll back: `git revert <this commit>`.

## Exact next step
When the grid pictures arrive: drop them in frames-hsina/ as hsina-grid-02.jpg ..., point frames-map.js at their rows,
check "Show every frame", play, then a real match. Model: Opus 5.5 High.

## Owner's last words
"Prepare the lab to map a 12-frame cycle over two rows, and list which game states each new row will feed."
