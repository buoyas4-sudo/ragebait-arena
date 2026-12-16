# Skeleton test: puppet Hsina next to drawn Hsina (16 Dec 2026)

Question: should fighters be a skeleton with the art on top (parts that move, hair and clothes that swing,
boxes that follow the bones) instead of swapped full drawings?
Short answer: **not as a full replacement. Yes as a helper on top of the drawings** (hair, clothes, breathing,
boxes). Your eyes on the clip decide; this is what the test showed.

Clip (outside git): `~/IPTVORE/backups/ragebait-arena/clips/skeleton-test-hsina-side-by-side.webm`
(30 s, two loops: idle, walk, run, jab, kick, jump, getting hit; the second loop shows the boxes).
Test code and parts (outside git): `~/IPTVORE/backups/ragebait-arena/skeleton-test/` (parts/ holds the 15 pictures).
To watch it live: `python3 ~/IPTVORE/backups/ragebait-arena/skeleton-test/serve.py`, then open
http://localhost:8766/backups/ragebait-arena/skeleton-test/ (keys: B boxes, R record, P save parts, Space pause).
No game file was changed: the test page only reads js/core.js, roster.js, rig.js and assets.js.

## 1. The old puppet path (js/rig.js `drawPuppet`, `PDIMS`; js/assets.js `sliceParts`)
- Only Ramo has one: `assets/fighters/ramo/parts.png` holds 6 pieces (head, torso, upper arm, forearm, thigh, shin).
  The game cuts them apart at load and draws each piece along a bone. The same picture serves both arms and
  both legs; the back ones are just darkened. No separate hands, feet, hair or clothes.
- The bones are moved by the old code poses (`poseFor`: idle, walk, run, jump, hit, and Ramo's own moves).
- Why the drawn sheets win: `drawFighter` checks for sprite sheets first ("take priority over every other art path"),
  and every fighter has sheets now, so the puppet never shows. The sheets look like real drawings of each pose;
  the puppet looked like paper pieces.

## 2. What the test built
- Idle drawing 0 of Hsina cut by code into 15 parts: head, hair, body, upper arm, forearm and fist (×2),
  thigh, shin and foot (×2). Each pixel goes to its nearest bone; hair is split off by colour.
- The real game simulation runs a script; the same fighter state is drawn twice: left the game's own code,
  right the puppet (new poses written for Hsina, hair on a spring, breathing like the game's).

## 3. What looks better and worse
| | Drawn (now) | Puppet (test) |
|---|---|---|
| Idle | still drawing + breathing bands | same, plus hair that sways and settles: livelier |
| Walk / run | real stride drawings, strong lean | smooth at any speed, but stiff, flat, paper-like |
| Jab / kick | punchy, full-body poses | reads, but the arm and leg look pasted on |
| Jump | whole body curls into a ball | legs tuck, body stays upright: weaker |
| Getting hit | twisted, expressive | leans back, arms fly: clear but plain |
| Hair | never moves | **moves on every step, jump and hit** (best part) |
| Boxes | one box for every pose | **capsules follow the arm and leg exactly** |

## 4. Which flaws come from where
From the rough cut (fixable with proper parts):
- Holes behind the fists were smeared in; seams at knees and elbows; a thin white edge on some parts.
- The lead forearm points at the camera in the drawing, so there is no straight forearm: the jab borrows the back
  sleeve, stretched. Hands and feet only exist from one angle.
From the skeleton idea itself (stays even with good parts):
- Pieces only turn and stretch flat: no foreshortening, no body twist, no turning towards the camera,
  no squash into a ball. That is exactly what makes the drawn hits and jumps look strong.
- A fighter in 3/4 view (all 14 are) is the hardest case for cut-out puppets.
- Each move must be posed by hand in numbers; a drawing gives the pose for free.

## 5. What a good puppet needs from the art
- Every part drawn whole on its own, in a neutral pose: arms and legs straight, side view, hands and feet separate,
  a few hand shapes (fist, open, point).
- Round joint caps (shoulder, elbow, knee) that overlap, so bending shows no gap.
- Hair, jacket hem and loose clothes as separate layers, with the hidden parts drawn in behind them.
- The same style and light as the sheets, on a clean transparent background.

## 6. Work
- One fighter as a full puppet: parts art and clean-up 1 to 2 days, joint points half a day, about 25 moves to pose
  (normals, specials, POWER, MAX, movement) 2 to 3 days, bone boxes in core.js 1 day (online change, Max effort).
  About a week, and it would still look flatter than the sheets.
- All 14: shared code once (2 to 3 days), then about 1 week each: 2 to 3 months part-time.
- The helper route (keep the sheets, add a swinging hair layer, clothes layers and bone-like boxes per drawing):
  about 1 to 2 days per fighter once the first one is done. Rough guesses, not measured.

## 7. Drawing tools for parts in the same style
- ChatGPT images (the friend's tool, it set the style): it already made Ramo's parts sheet, so it can draw part sheets.
  Ask for "separate pieces, neutral straight pose, transparent background", then check each piece.
- Clean-up of holes and joint caps: Krita (free) or Photoshop.
- If we ever go full puppet: Spine (paid) or DragonBones (free) bend pictures with meshes, which hides seams far
  better than this test. Our own code (like this test) is enough for hair and clothes layers.
