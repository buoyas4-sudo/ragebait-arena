# Handoff 2026-12-16: head B picked, cut-out art puppet built and refused; next the bent-drawing test

## What changed (all in puppetlab/ and docs/; no file of his changed)
- Head size: the owner picked **B** (head x0.9, forehead -30 %, hair keeps 75 %). headfix.js `PICK = 1`;
  puppet-hsina.js dims headR 18.5, headC 13.7, hairK 0.75 (the grey hair follows).
- New art-hsina.js: the cut-out puppet. Lifted from his sheets when the lab loads (no picture saved): head B, fists,
  pointing hand, open hand (hurt sheet, skin toned), slide; jacket, tee, plaid trousers drawn in code.
  puppet.js paint() takes a style's own painters (`st.fn`) and a collar layer; lab.js: key A (art/grey), LAB.still(),
  record(name, { still, end }). index.html and play.html load headfix.js and art-hsina.js.
- **Owner's verdict:** "looks like a cheap flash game, the old drawings are ten times better". Kept only as column 2.

## How it was checked
- Five game tests green (196, 15, 15, 49, 1032 frames); `node puppetlab/test.js` 47 429 checks. No console errors.
- Speed: cut-out puppet 0.22 ms per puppet per frame with 8 Hsinas (budget 0.4; drawing 0.027).
- Outside git (~/IPTVORE/backups/ragebait-arena/): clips/puppet-step2-hsina-art.webm (still pose, then motions),
  puppet-hsina/strips/hsina-art-still.png, hsina-head-sizes.png.

## The owner's new direction (his words, 16 Dec)
"The old painted drawings ON the puppet. Do not cut them into parts. Lay a mesh over each drawing, bind it to the
bones, and let the skeleton bend the whole painting (lean, stretch, twist, snap, settle), switching to his next
drawing with a blend at big pose changes. Hair, jacket and launches get their motion from the bones."
Test first on idle, jab, launched by a heavy hit; three columns: drawn today, cut-out puppet, bent drawing; say where
bending breaks (tears, smears, wobble) and what it costs in speed. Stays in puppetlab/.

## Notes for the builder
- Each drawing needs its own bind pose: trace its joints with LAB.trace / LAB.fit (packed sheet, world px).
- Mesh: a grid (about 12 x 24) over the drawing, each vertex weighted to its nearest 1-2 bones (distance to segment),
  linear blend skinning from the drawing's bind pose to the puppet's pose. Canvas 2D draws each triangle with a clip and
  an affine transform (slow, can show hairline seams); WebGL on the scratch canvas is the fast route. Measure both.
- Pick the drawing nearest the pose (by joint distance); crossfade 3-4 ticks when it changes.
- Head B: apply headfix to the drawing before meshing (landmarks exist only for idle 0 so far).

## How to roll back
- `git revert <this commit>`.

## Exact next step
- New session, Opus 5.5 High: the bent-drawing test (opening prompt given in chat).

## Owner's last words
"Stop the cut-out parts look ... Keep the skeleton, the pose tables and the motion; change the skin."
