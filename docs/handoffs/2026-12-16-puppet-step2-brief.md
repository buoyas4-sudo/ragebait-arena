# Handoff 2026-12-16: puppet step 1 approved, step 2 (the art) briefed, not started

## What changed
- Docs only. docs/PUPPET_PLAN.md: the owner's change for step 2 (section 4) and his rule for step 10 (section 6).
  WORK_STATUS, BACKLOG. No game file and no puppetlab/ file changed since commit 3e5abc3 (step 1).

## The owner's decision
- Step 1 (grey Hsina, clip puppet-step1-hsina-before-after.webm): "Yes, the motion feels right. I like this direction."
- Step 2 with one change: I draw the missing body parts in code (chest from 3 angles, hips, jacket hem, shoulder,
  upper arm, forearm, thigh, shin), sampling colours, shading and the trouser plaid from his drawings, with real care
  (folds, shading, outline weight), next to the head, hair, hands and feet lifted from his art.
- No outside picture generators (SpriteCook, CellCog, Asset Generator): they would receive art made from the friends'
  photos. Fallback if the styles do not match: ChatGPT or the friend, using my stencil.
- Step 10 rule: a heavy hit at high damage sends him flying in real motion (tumbling, limbs trailing, hair and jacket
  whipping), never a static picture; jumps and big hits get dramatic motion and effects.

## Where things are
- Lab: `python3 puppetlab/serve.py`, http://localhost:8766/puppetlab/ (trace view: LAB.trace / LAB.fit in the console;
  strips: S; clip: R). Painter: puppet.js `paint()` and the paint* functions (grey style GREY); body sizes and poses:
  puppet-hsina.js. The lifted parts come from the packed sheets (assets/fighters/hsina/packed_sheet_*.png, read only).
- Test: `node puppetlab/test.js` (47 429 checks) and the five game tests, all green at 3e5abc3.

## How it was checked
- Tests not rerun: docs only.

## How to roll back
- `git revert <this commit>` (docs only).

## Exact next step
- New session, Opus 5.5 High: step 2, the art, as briefed above (opening prompt given to the owner in chat).
  Keep the art pictures in puppetlab/ for now (our folder); moving them into assets/ waits for step 14.

## Owner's last words
"Draw the missing body parts yourself, in code ... tell me honestly whether the two styles match."
