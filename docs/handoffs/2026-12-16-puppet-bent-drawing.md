# Handoff 2026-12-16: the bent-drawing test (idle, jab, launch), lab only

## What changed (all in puppetlab/ and docs/; no file of his changed)
- bind-hsina.js: joints placed by hand on the real body of 7 drawings (idle 0, combo 0-1, hurt 0-1, jump 3, jump 5).
  The first try used the fit tool and missed the body (owner: "fix the fit first"); now no fit, real points, looked at.
  Never bent: jump 5 (folded crouch, thigh behind the arm and at the camera) and jump 3 (tucked fall): plain key poses.
- bend.js: a mesh (4.5 px cells) over each drawing, each point tied to its bone (front layer first), blended at joints.
  Each drawing stands for one puppet pose (idle0 guard, combo0 jabLoad, combo1 jabSnap, hurt0 hitImpact, hurt1 hitUp):
  there it shows as painted; elsewhere the bones turn it, the spine and forearm stretch, planted feet stay put. Nearest
  drawing per clip; crossfade 1 tick in a move, 2 in a hit, 3 elsewhere; a new kind of clip (hit, fall, land) cuts.
  Head B: headfix on idle 0, mesh shrink on the rest (no forehead cut). Hair springs at half strength, hem spring.
- lab.js: three columns (drawn / cut-out / bent), keys M (mesh) and W (WebGL / 2D), LAB.bendStills(), LAB.bendClips(),
  LAB.fps(which, K). test.js: part 6, every bone of a bent drawing must lie on painted pixels (fails on a bad joint).

## Where bending breaks (honest)
- Smear: a limb drawn pointing at the camera cannot swing out (combo 0's forearm stretched into a dark paddle at atk 4).
- Ghosts: every crossfade shows two drawings at once (jab atk 1, 5, 8; hurt0 to hurt1; landing to idle).
- Tear: bending a drawing far from its own pose tears the jacket open (seen when the strike drawing was bent into the
  fall; fixed by never bending into the fall). Hair at full spring strength stretched the curls (now half).
- Wobble: none seen in the idle; feet stay put. The outline test cannot see a bone on the wrong body part (jump 5 passes).

## Speed (8 Hsinas, this Mac)
- Processor: 0.13 ms per bent puppet (budget 0.4). Real frame time: about 1.5 ms each (60 fps at 8, 52 at 12, 26 at
  24): the WebGL-to-2D copy. Cut-out puppet: 80 at 50 fps. Canvas 2D triangles: 5 ms each, out.

## How it was checked
- Five game tests green (196, 15, 15, 49, 1032 frames); node puppetlab/test.js 47 498 checks. No console errors.
- Outside git (~/IPTVORE/backups/ragebait-arena/): puppet-hsina/strips/hsina-bind-overlay.png, hsina-bend-idle/jab/
  launch.png; clips/bend-idle.webm, bend-jab.webm, bend-launch.webm (full speed, then quarter speed).
- Lab: python3 puppetlab/serve.py, http://localhost:8766/puppetlab/ (keys 1, 5, 9 jump to idle, jab, launch).

## How to roll back
- `git revert <this commit>`.

## Exact next step
- The owner watches the three clips and stills and says yes / no / which parts. Yes: see BACKLOG (speed, a jab
  in-between drawing, forehead on every drawing). Model: Opus 5.5 High (lab only).

## Owner's last words
"Fix the fit first ... If bones cannot be fitted cleanly, leave that drawing unbent and use it as a plain key pose."
