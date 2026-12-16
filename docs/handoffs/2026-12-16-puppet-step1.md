# Handoff 2026-12-16: puppet step 1, grey Hsina (lab only, no game file changed)

## What changed
- New folder puppetlab/ (ours, never shipped: tools/build.sh copies only index.html, js/, assets/):
  puppet.js (skeleton maths + grey painter), puppet-hsina.js (Hsina's sizes, poses, clips), demo.js (scripted fight),
  lab.js + index.html (side by side, trace view, strips, clip recorder, speed probe), plug.js + play.html (his real game
  in a frame with grey Hsina plugged in from outside; U = puppet on/off), serve.py (port 8766), test.js.
- docs/PUPPET_PLAN.md (the accepted plan + the owner's two new rules), CLAUDE.md (puppetlab/ is ours),
  FIGHTING_STYLES.md (how Hsina moves), WORK_STATUS, BACKLOG.
- Owner's rules (16 Dec): motion designed fresh, not copied from the drawings (only size, proportions, guard traced);
  hair, hem and swinging pieces are never a hitbox. Moves keep their length, hit ticks and attack box.

## How it was checked
- Five tests green (196, 15, 15, 49, 1032 frames). `node puppetlab/test.js`: 47 429 checks (no joint pops, feet on the
  floor never slide (0.00 px) or sink (max 0.28 px), fist and foot inside the game's box on every hit tick, loops close,
  clip = move length, calm mode holds still, specials and dodges fall back to the drawings).
- Strips looked at tick by tick (jab, kick). Speed: 0.06 ms per puppet per frame, 8 Hsinas (budget 0.4; sprite 0.025).
- Real game via play.html: grey Hsina fights the CPU, no console errors. Normal link: unchanged, no puppet loaded.

## Outside git (~/IPTVORE/backups/ragebait-arena/)
- clips/puppet-step1-hsina-before-after.webm (47 s: full speed, then quarter speed: jab, kick, jump, getting hit).
- puppet-hsina/strips/hsina-jab.png, hsina-kick.png.

## Run it
- `python3 puppetlab/serve.py`, then http://localhost:8766/puppetlab/ (keys: Space, . , Q, B, 1-0, S, R) or
  /puppetlab/play.html. Started from Bash: the friend's launch.json calls `python`, missing on this Mac (BACKLOG).

## Not done / known
- Not in the puppet yet (drawings show): specials, POWER, MAX, dodge, wall, grabbed, victory, KO, other normals.
- The demo's walk is forced under speed 4.6 (the game only walks while speeding up). code-review plugin not run.

## How to roll back
- `git revert <this commit>`; delete the clip and strips folders above if not wanted.

## Exact next step
- The owner watches the clip and says yes or no to the motion (plan: up to 2 more rounds). Yes: step 2, the art
  (Opus 5.5 High; ChatGPT signed in in Chrome). No: say what feels wrong, in his words.

## Owner's last words
"Do not copy his drawings 1 to 1 ... Design the motion fresh and get creative." / "Hair is never a hitbox."
