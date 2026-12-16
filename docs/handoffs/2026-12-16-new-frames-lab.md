# Handoff 2026-12-16: the owner's new Hsina frames in the lab (idle, walk, run, dash, turn), lab only

## What changed (puppetlab/ and docs/ only; no file of his changed)
- The owner's 7 sheets (frames-hsina/: idle-1, idle-2, warmup, walk, run, dash, turn; 3876x725, see-through, cut and
  enlarged from one Gemini picture, hsina-grid-01.jpg) load and play. The pose guide is dropped.
- sheets.js: every set sized by one scale (the idle as tall as today's idle, 190 world px, like every fighter); each
  figure stands on its own lowest point, the run on the sheet's ground line (feet in the air). Ticks (1/60 s):
  idle 1 frame per 6 ticks (1.2 s loop) · walk and run on the game's own stride counter (as today) · dash: burst 9
  ticks = frames 1-3, held = the run, let go = frames 4-6 (slide stop, 4 ticks each) · turn: 7 ticks = frames 1-6,
  drawn facing the old way. Warmup is loaded but not played (nothing in the game asks for it yet).
- demo.js: two demo parts for the sheets: DASH (double tap, hold, let go), TURN (tap left, tap right). test.js: grey
  Hsina's motion checks skip them (he has no dash clip).
- Lab page: columns today · new frames · new frames close-up x2; buttons Dash and Turn; guide buttons removed.
- play.html?frames: the real match with these frames (checked: Hsina idle at game size, clean).

## Honest findings (lab numbers, world px; every fighter's idle is 190)
- Size: right. New idle 186-194, walk 191-194, run 183-189 (leaning).
- Sharp: at game size yes (each figure had ~290 px of real detail in the JPEG; today's game sheets have ~248).
  On the x2 close-up: soft but clean, no visible JPEG blocks; the curls look smudged rather than drawn.
- Idle: stomps and flickers. Frames 3 and 9 lift the front foot and lean (a hop twice a loop); the head height jumps
  up to 8 px between frames (190, 190, 194, 190, 186, …); face angle, moustache and curl clumps are redrawn each frame.
- Walk: loops, but the body flips between a 3/4 front view and a side profile every other frame (narrow frames 3, 5).
- Run: loops, uneven: frames 1-2 and 5-6 are near-identical strides, frame 4 turns to a side/back view (a hitch).
- Dash and turn: read well (burst, skid with dust, back view in the turn).

## How it was checked
- Five game tests green (196, 15, 15, 49, 1032 frames); puppet test 47 497 checks. No console errors.
- Clip: ~/IPTVORE/backups/ragebait-arena/clips/frames-hsina-new.webm (idle, walk-run-stop, dash, turn at game speed;
  idle and run at quarter speed). Still: puppet-hsina/strips/hsina-new-frames-still.png.

## Roll back: `git revert <this commit>`.

## Exact next step
The owner watches the clip and plays a match (lab: Open a real match). His verdict on the idle flicker and the walk
view flip decides: redo those sheets, or keep. Model: Opus 5.5 High.

## Owner's last words
"Tell me honestly: sharp enough at game size and on a zoom? Does the idle stomp or flicker? ... Record one clip and stop."
