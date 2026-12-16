# Puppet plan: a proper Hsina puppet, skeleton first

Accepted by the owner on 16 Dec 2026 (planned on Fable 5.2, built on Opus 5.5). Step 1 (grey Hsina) built 16 Dec 2026.
The owner's rules added since are marked **Owner's rule**; later steps follow them.

**What is happening:** a plan to rebuild Hsina as a real puppet: the skeleton first, shown as grey blocks you can judge, then art made to fit it. Nothing is changed yet.
**What it means for players:** nothing until your friend says yes to a release. Then Hsina moves smoothly at any speed, bends the way he is hit, and his hair and jacket move. The other 13 fighters and the online game stay as they are.
**What you must do now:** read this, switch to Opus 5.5 High, reply Accepted. That starts step 1 only: grey Hsina.

**Skills:** built-in-browser — runs my lab pages, frame strips, clips and play-tests. chrome-browser — the ChatGPT picture step in your Chrome (step 2 only). new-character (your friend's) — its ChatGPT routine (reference sheets attached, prompt shape, download catcher) reused for the parts pictures. perf-profiler — load time and memory before and after. vectorlab reduced-motion — the rule for SHAKE: REDUCED. code-review — our diff before each push.
**Considered, not used:** Spine and DragonBones — a person must pose bones in their editor; you will not, and I cannot see inside it, so I write our own small skeleton code. SpriteCook plugin (not installed) — its own look, and a new outside service. image-generation plugin (not installed, a prompt guide) — your friend's prompt shape already works. Krita and Photoshop — they need hands; my own clean-up tool does that job. Helpers and Ultracode — not needed: one agent, small steps.
**Drawing tool:** ChatGPT images, the tool that set the look and already drew Ramo's parts sheet.
**Model and effort:** steps 1 to 13 on Opus 5.5 High (drawing only, in our own folder). Step 14 and the boxes on Max (his files, a release, core.js).

## Context
- The skeleton test (16 Dec) gave a rough puppet: smooth, lively hair, boxes on the limbs, but flat. Its parts were cut from one drawing. You picked (b): a proper puppet, skeleton first, art made to fit.
- The feeling to improve: Hsina moves like a flipbook (6 drawings per move, held for several ticks) and is hit the same way from every side. After: wind-up, snap, settle on every move; the body goes where the hit sends it; nothing stands frozen.
- "Tick" below = one step of the fight, 1/60 of a second.
- What I found in the code, and what it decides:
  - One place draws every fighter: `RIG.drawFighter` (js/rig.js:445), called from js/main.js:831. So a puppet can be plugged in from outside, with none of his files edited.
  - His tests/frames-test.js wants exactly one picture drawn per fighter per tick. The sun edge light, the hit flash and the dodge fade also treat a fighter as one picture. So the puppet is put together off screen and drawn as one picture, the same trick as the breathing idle (`drawBreathing`, js/rig.js:841).
  - Hsina has 72 drawings (12 sheets of 6). Head, faces, hair, hands and feet are whole in them. Chest, arms and legs never are: something always overlaps them.
  - His frame numbers (js/roster.js:912) are not changed here. Jab: hits on ticks 5 to 7 of 15. Slipper Kick: 6 to 9 of 18.
  - This Mac has node and python3 and no picture program. Picture work happens in the browser. Nothing to install.

## How it stays apart from his game
- Everything of ours goes in one new folder, **`puppetlab/`**: the skeleton code, the pose tables, my tools, a test. His build copies only index.html, js/ and assets/, so the folder never ships.
- The normal game link shows drawn Hsina, as today. The lab link (`/puppetlab/play.html`) opens his real game inside a frame and plugs the puppet in from outside. His own tests/animation-browser.html drives the game the same way. **None of his files is edited in steps 1 to 13.**
- A move the puppet does not have yet shows the drawing, so Hsina is always whole in the lab.
- The switch for players (drawn or puppet) is built at step 14, in its own small plan with your friend's yes, because it touches his files (about 30 lines).

## 1. The skeleton
```
feet
└ hips ─ chest ─ neck ─ head ─ hair: back mass, top tuft, nape curls (on springs)
         chest ─ shoulder ─ upper arm ─ forearm ─ hand     (near and far)
  hips ─ thigh ─ shin ─ foot                               (near and far)
  clothes: jacket hem front and back (on springs, they hide the waist); collar on the chest; cuffs on the shins
```
- 23 bones. Sizes measured from idle drawing 0 (the head is about a third of his height, as drawn).
- Each bone holds an angle, a stretch (for squash, stretch and "pointing at the camera") and which picture it shows (fist or open hand, chest angle, face).
- Feet can be pinned to the floor, so they never slide or sink. Hands can be pinned to a prop or the floor.

Pose tables (plain text that I edit; no editor to learn):
- **Poses:** a name and one line of numbers per bone, stored as angles and shares of body size, so they still fit after the art is made.
- **Clips:** per state or move, a list of "when, which pose, how". "When" is tied to the move's own numbers (start, first hit tick, last hit tick, end). If the combat plan changes frame data later, the animation follows by itself.
- **How:** slow in, slow out, snap (arrives exactly on the first hit tick), overshoot, settle.
- Worked out fresh on every tick, 60 a second: no pose is held for several ticks.
- On a change of state it blends from what is on screen to the new clip in 2 to 6 ticks (0 when hit): no pops.
- Always running on top: breathing, lean with speed, landing squash, hair and hem springs, a blink. They count fight ticks, so they hold still in a pause and in a hit freeze, like the breathing idle.
- Key poses are traced from his 72 drawings, so his strong poses carry over. I add the wind-up, the in-betweens and the settle.

## 2. Motion before art (step 1)
- **Owner's rule (16 Dec 2026): his drawings are not copied 1 to 1** (they were 6 still pictures per move). The tracing
  only gives Hsina's size, proportions and guard pose, and the side-by-side comparison. Every motion is designed fresh:
  a real wind-up, the body twisting into the hit, a follow-through and a settle, hair and jacket whipping after; smooth
  and alive, in his style. Fixed: each move's length, hit ticks and attack box (the fight's numbers are not touched).
  Clips show drawn Hsina on the left as the before, the new motion on the right.
- Grey Hsina: rounded blocks for limbs, a wedge chest in 3 shapes (one per angle), a head ball with a nose so you see where he looks, a dark hair shape with 3 moving clumps, mitten hands (fist, open, point), wedge feet. The far arm and leg are darker.
- Seven motions on the real fight code: idle with breathing, walk, run, jump (take-off, rise, tuck, fall, landing), jab, kick, getting hit (a light flinch and a launch).
- The answers of section 3 are already in the grey version, so you judge flatness before any art exists.
- You get: a clip, drawn left and grey right, at full speed and at quarter speed, the lab link to play grey Hsina in a real match; frame strips of the jab and the kick.
- **Your yes or no (1): the motion.** No: up to 2 more rounds. Still no: we stop before any art is made and fall back to the helper route (hair and jacket layers on the drawings), which reuses this code.

## 3. Answers to docs/SKELETON_TEST.md
| Flat parts could not | Answer |
|---|---|
| Twist the body | 3 chest pictures (3/4 front, side, 3/4 back), swapped on the fastest tick. Shoulders slide across the chest. The near and far arm trade places. The chest narrows 10 to 20 % between swaps. |
| Point at the camera | The limb shortens (down to half) while the fist or foot grows (up to 130 %). Spare pictures: fist from the front, sole of the foot. |
| Curl into a ball | The body is 2 pieces (chest and hips) under the jacket hem, so the back bends. Limbs fold fully over round joint caps. Whole-body squash. For the tightest ball, one drawn frame. |
| Hit hard | Wind-up, snap on the exact hit tick, overshoot, settle. The limb stretches up to 130 % for 1 or 2 ticks, with a swoosh behind the fist or foot. The face changes (angry, then shout). The one who is hit bends along the real direction and strength of the hit. Hair and hem whip after. Today's hit freeze and shake stay. |
| Look drawn at the big moments | A few drawn impact frames: his own drawings, shown for a few ticks at the extremes (ball: hurt 2 or jump 3; launched: hurt 1; KO: hurt 4), entered with a 2-tick squash. At most 6 new ones, only where no drawing exists. You pick puppet only or with the frame, from a clip. |
| Rough cut (holes, seams, white edge) | Gone by design: parts are whole, joints overlap, my tool cleans the edges. |
| Every move posed by hand | Traced from his drawings (tool in section 8). |

Honest limit: the head will not turn freely. It stays in 3/4 view, as in almost all his drawings, plus one back-of-head picture.

## 4. The art (step 2)
- **Owner's verdict (16 Dec 2026, after the bent drawing):** no to the puppet as the fighter's look (cut-out and bent
  drawing both, "a 2011 browser game"), no hair physics. **New route:** grey Hsina is the POSE GUIDE; the final frames
  are painted drawings played as sprites like today, many more of them. Pilot: guide sheets for idle (12) and jab (6),
  an image-tool prompt, a sheet player in the lab (handoff 2026-12-16-pose-guide-pilot). The text below is history.
- **Owner's verdict (16 Dec 2026, after the cut-out art):** "it looks like a cheap flash game, the old drawings are ten
  times better." Keep the skeleton, pose tables and motion; change the skin. **New direction:** his painted drawings ON
  the puppet, not cut into parts: a mesh over each drawing, bound to the bones, the skeleton bends the whole painting
  (lean, stretch, twist, snap, settle), switching to his next drawing with a blend at big pose changes; hair, jacket and
  launches move with the bones. First an honest test on idle, jab and launch. Head size B (picked 16 Dec) still applies.
  **First test built (16 Dec, handoff 2026-12-16-puppet-bent-drawing):** puppetlab/bind-hsina.js (joints placed by hand
  on the real body; node test fails if a bone leaves the painted outline) and puppetlab/bend.js (grid mesh, bones turn
  the drawing from the puppet pose it stands for, nearest drawing per clip, short crossfades, cuts at a new kind of clip).
  Owner's rule (16 Dec): a drawing whose bones cannot sit cleanly (a limb at the camera, a folded body) is never bent,
  only shown as a key pose. The text below is the older route, now replaced.
- **Owner's change (16 Dec 2026, after the yes on step 1):** the parts no drawing shows whole (chest from 3 angles,
  hips, jacket hem, shoulder, upper arm, forearm, thigh, shin) are drawn by me in code, with colours, shading, folds,
  outline weight and the trouser plaid sampled from his drawings. Head, faces, hair, hands and feet are still lifted
  from his art. No outside picture generator (SpriteCook, CellCog, Asset Generator): they would receive art made from
  the friends' photos. Puppet in art next to drawn Hsina, with an honest verdict on whether the styles match; if not,
  fall back to ChatGPT or the friend, using my stencil. The text below is the original route, kept as that fallback.
About 30 pieces, all at one scale, each whole, straight and apart, with round ends that overlap the next piece by about 15 %:
- **Head:** 1 head in 3/4 view with the inner hair; 5 faces (calm, angry, hurt, shout, laugh); back of the head. A blink is drawn by code.
- **Hair:** back mass, top tuft, nape curls.
- **Body:** chest from 3 angles (no arms, armholes filled in), hips, jacket hem front and back, shoulder cap.
- **Arm:** upper arm, forearm (one drawing serves both arms; the far one is darkened, as the game does for Ramo). **Hands:** fist from the side, fist from the front, open, pointing, gripping.
- **Leg:** thigh, shin with cuff. **Feet:** from the side, sole.
- **Props** (with step 7): pillow, keyboard. The controller exists already (assets/fx/controller.png).

Where each piece comes from:
- **Lifted clean from his drawings:** head, faces, hair, hands, feet, back of the head, props. They are whole there. **No new face is invented:** the 5 faces are cut from his drawings and laid on the one head, so his hair never changes between faces.
- **Generated on the skeleton:** chest (3 angles), hips, hem, shoulder cap, upper arm, forearm, thigh, shin. No drawing shows them whole. The grey blocks you approved become the stencil: my tool prints them as a template (2 or 3 pictures of at most 8 big shapes, like Ramo's sheet). ChatGPT gets the template plus sheet_idle.png and one related sheet as reference, your friend's method. Prompt shape:
  > Use the attached character sheet as the exact character and style (same outfit, colours, line weight, shading). Repaint the attached grey template: each grey shape becomes that body part, in the same place, size and direction. Every part separate and whole, with rounded ends where it joins the next part. No rim light, no shadows, no text, flat pure green background.
- My clean-up tool (in the browser) removes the background, cuts each piece, cleans the edges, pins it to its bone, and packs **one picture: assets/fighters/hsina/puppet.png** (about 1024 px, under 1 MB), with its table of rectangles and pivots as text. The game reads no pixels, so it also works opened straight from a file. Raw pictures and tries stay in ~/IPTVORE/backups/ragebait-arena/puppet-hsina/, outside git.

How we check it:
- Same Hsina: the puppet in guard pose next to idle drawing 0, same size, flipping every half second. Jacket, pants and skin colours and the head's share of the height are measured against the drawing.
- Seams: each joint swept through its whole range on one sheet. No gap, no hole.
- In the game: on a real map, with the sun edge light, at game size; then the same 7 motions, drawn against puppet, in a clip.
- **Your yes or no (2): the look.** Yes: the picture is committed once (`git diff --cached --stat` lists that one picture). No: up to 2 rounds, then the fallback.
- Needed at step 2, not now: you signed in to ChatGPT in Chrome (a paid plan is safer; a free one makes few pictures a day). Without it, your friend runs my template and prompt, as he did for every sheet.

## 5. Boxes (designed here, built with the combat plan)
- **Owner's rule (16 Dec 2026): hair is never a hitbox.** Hair, the jacket hem and other swinging pieces are for looks
  only, driven by motion. Body boxes cover the head (the skull, not the hair), the chest and the legs.
- Not built in this plan. core.js is not touched.
- A bake tool, run by me, plays each clip through the skeleton and writes whole-number rectangles for every move and tick: 2 to 4 body boxes (head, chest, legs) and the attack box around forearm and fist, or shin and foot.
- The fight reads only that table. `overlap()` (js/core.js:119) already compares rectangles. No angle maths in the fight, so every computer gets the same answer.
- The table is frozen. Changing an animation later never moves a box by itself. A new bake is a core plan (Max, new `?v=`), with a test that the committed table equals a fresh bake, and net-test green.
- The same table works for the 13 drawn fighters, with boxes measured from the outline of their drawings.
- In this plan: only a preview in my lab (key B), for looking.

## 6. Order and time
One sitting = one build by me, then about 10 minutes of your eyes. Guesses, not measured.

| # | Step | Sittings |
|---|---|---|
| 1 | Skeleton code, my tools, grey Hsina in 7 motions. Your yes or no (1) | 2 to 3 |
| 2 | Art: template, pieces, fitting, the 7 motions in art. Your yes or no (2) | 3 to 5 (least sure) |
| 3 | Idle: breathing, 4 warm-ups (toe bounce, shadow jabs, shoulder roll, neck crack), blink | 1 |
| 4 | Movement: turn, walk, run, skid, jump, double jump, fast fall, landings | 2 |
| 5 | Normals: jab, hook, uppercut, 2 kicks, up, sweep, air punch, air kick, stomp, and the chains | 3 |
| 6 | Heavies: the 3 signatures with their charge, spike, ground pound | 1 to 2 |
| 7 | Specials: Controller Toss, Rage Dash, Pillow Pop, with props | 2 |
| 8 | POWER: Keyboard Smash | 1 |
| 9 | MAX: Rage Quit Scream | 1 |
| 10 | Hurt: light, heavy, launched by direction, bounces, grabbed, KO | 2 |
| 11 | Dodge: on the spot, roll, in the air | 1 |
| 12 | Wall: grab, cling, slide, climb hop, kick-off | 1 |
| 13 | Victory and taunt | 1 |
| 14 | Finish: every move checked, speed, calm mode, the players' switch, play-test, friend's yes | 2 |

About 23 to 28 sittings: 4 to 5 weeks at one a day. First grey Hsina after 2. Every step ends with a clip and your yes or no.
- **Owner's rule for step 10 (16 Dec 2026):** a heavy hit at high damage sends the fighter flying in real motion
  (tumbling, limbs trailing, hair and jacket whipping), never a static picture. Jumps and big hits get dramatic motion
  and effects.

## 7. Safety
- His five tests run before every push, plus ours (`node puppetlab/test.js`). One red test, no push.
- Steps 1 to 13 add files only in puppetlab/ and docs/, plus the one picture at step 2. index.html, js/, tests/ and tools/ stay as they are; core.js, roster.js and net.js are never touched in this plan.
- 60 frames a second: at most 0.4 ms per puppet per frame (the breathing idle costs about 0.15 today), measured with 8 Hsinas in Royale. EFFECTS: LOW drops the swooshes and blends.
- SHAKE: REDUCED, or the computer's reduced-motion setting: no idle sway, breath or warm-ups, calm springs, no stretch flashes, no shake. The moves themselves stay.
- Online: drawing only. Springs live on each screen, never in the fight.
- Pictures: one, once. Raw art, strips and clips stay outside git.
- Branch hsinix-dev only. Nothing goes to itch.io without your friend's yes. To go back: use the normal link, or `git revert`.

## 8. My tools (all in puppetlab/)
- The pose format of section 1.
- **Trace view:** the skeleton over any of his drawings. I give the joint points, it returns the pose numbers.
- **Frame strip:** every tick of a clip in one picture, with tick numbers, a start / hit / recovery bar and a ghost of the tick before. This is how I see every frame.
- **Side by side:** drawn and puppet on the real fight code, scripted inputs, quarter speed, single step, box preview.
- **Clip recorder:** canvas to .webm in ~/IPTVORE/backups/ragebait-arena/clips/ (the method from the feel check; Chrome's GIF recorder caught nothing).
- **Test without a browser:** every state and every move of Hsina, every tick: no joint jumps unless the key says snap; pinned feet neither slide nor sink; the fist or foot is inside the move's own attack box on the hit ticks; thrown things leave from the hand; loops close; a clip lasts as long as its move.
- **Speed probe:** ms per puppet.
- **Art tools:** template maker, cutter and cleaner, pivot fitter, packer, joint sweep sheet.
- A small local server (python3, port 8766) that can save only into the backups folder.

Your message was cut off in the middle of point 8 ("a way to see every frame, a…"). I planned the tools from what was there. If the lost part asked for something else, paste it and I add it.

## Step 1 for the builder (what Accepted starts)
All new, all in puppetlab/:
- `puppet.js` — maths with no browser needed: the skeleton solve (the two-bone idea of `ik()`, js/rig.js:79), key sampling with the easings, a clip chooser that mirrors the state cases of `frameFor` (js/rig.js:677) and reads only the fighter (`state, stateT, atk.t, atk.move, vx, vy, grounded, wall, dodge, djumpT, turnT, hurtT`), a blend from the last shown pose, springs (pattern of `spring()`, js/rig.js:296) that step when `g.matchT` or `g.phaseT` moves. Drawing: the parts go into one scratch canvas per fighter index (pattern of `bandCvs` and `drawBreathing`, js/rig.js:816), then one `drawImage` with the rim filter. Grey painter now, picture parts at step 2. `PUPPET.draw()` returns false when it has no clip, and the caller draws the sheet.
- `puppet-hsina.js` — sizes, poses and clips for the 7 motions.
- `plug.js` — wraps `RIG.drawFighter` and `RIG.setRim` inside the game frame (flip rule as in js/rig.js:451).
- `play.html` — the real game in a frame, plus the plug. `index.html` — side by side, with keys for quarter speed, step, B boxes, S strip, R record.
- `serve.py`, `test.js`.
- docs: this plan saved as docs/PUPPET_PLAN.md; 3 lines on how Hsina moves in docs/FIGHTING_STYLES.md (rage rushdown: leans in, never still, fast snaps, tantrum energy); handoff, WORK_STATUS, BACKLOG.

How step 1 is checked:
- `for t in sim net modes maps frames; do node tests/$t-test.js || break; done` and `node puppetlab/test.js`: all green.
- `git status` lists only puppetlab/ and docs/.
- The normal link plays as before; no console errors on the normal link or the lab link; a screenshot of each.
- I look at every strip tick by tick before you see the clip. The ms per puppet goes in the handoff.
- The local server is started by hand with python3 (your friend's launch.json calls `python`, which this Mac lacks: see BACKLOG).
- Commit named paths, push to hsinix-dev, handoff of at most 40 lines.

