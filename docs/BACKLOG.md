# Backlog (branch hsinix-dev)

Fixed limits (owner, 15 Dec 2026): no move to Unity or Unreal; the fight stays at 60 steps a second.

## Open, top (owner, 16 Dec 2026)
1. [ ] A proper Hsina puppet: skeleton first, then art made to fit it. Plan: docs/PUPPET_PLAN.md (14 steps).
       - [x] Step 1, grey Hsina (16 Dec 2026): approved ("the motion feels right"). Handoff 2026-12-16-puppet-step1.
       - [x] Step 2a, head proportions (16 Dec): the owner picked B (head x0.9, forehead -30 %, hair 75 %).
       - [x] Step 2, cut-out art (16 Dec): built, owner said no ("cheap flash game"). Kept as column 2 for comparison.
       - [x] Step 2b, the bent drawing, first test (16 Dec): built; owner said no to the puppet as the look (cut-out
             and bent, "a 2011 browser game") and to hair physics. Handoff 2026-12-16-puppet-bent-drawing.
       - [x] Pose-guide pilot (16 Dec): grey Hsina exports guide sheets (idle 12, jab 6), prompts written, the lab plays
             painted sheets (next to today and in a real match). Handoff 2026-12-16-pose-guide-pilot.
       - [x] The owner's new frames (16 Dec, from one Gemini picture: idle 12, walk, run, dash, turn, warmup) play in the
             lab and in a real match. Handoff 2026-12-16-new-frames-lab.
       - [x] Verdict (16 Dec): keep dash and turn; idle loop rejected. Idle = ONE standing drawing + js/rig.js breathing,
             warm-up fidget switch, grid pictures readable (handoff 2026-12-16-stand-and-grids, docs/FRAMES_MAP.md).
       - [x] All 51 sheets wired in the lab (16 Dec): every state and move, lab page with a button per move, a full
             match played and recorded. Handoff 2026-12-16-hsina-all-sheets. **Waits for the owner's verdict.**
       - [ ] From the guide's match (16 Dec): Rage Dash glides (4 frames over 46 ticks while he slides 14 px a tick);
             the jab has 2 poses; Air Spam is painted standing; a launch whose hitstun ends in the air pops from tumble
             to an upright fall; getup plays while he can already act; the game shrinks its own sprites in advance
             (frameMip) and the lab plug does not: check sharpness and speed on a big screen and a slow computer.
       - [ ] Warm-up fidget: a 6-tick fade in and out, as the game's own fidgets (once the new warm-up sheets are in).
       - [ ] Guard and grab rows need the combat design plan first (no game state yet).
       - [ ] If kept: how the game loads these frames (his js/assets.js and js/rig.js), in a plan he accepts.
       - [-] (dropped) Step 2 as first briefed: body parts drawn in code by Claude, head/hair/hands/feet lifted from his art; no outside
             picture generators. Fallback: ChatGPT or the friend with the stencil. Handoff 2026-12-16-puppet-step2-brief.
       - Owner's rules: motion designed fresh (not copied from the drawings); hair is never a hitbox; big hits and jumps
         move for real (tumbling, trailing, whipping), never a static picture.

## Open, first (owner, 15 Dec 2026 23:44 UTC)
1. [ ] Combat design plan: guard by holding down on the ground; a grab that beats guard; the dodge becomes a dash
       to safety instead of invisibility; a timed escape when caught in a combo; attacks carry you slightly forward
       or back with the arrow held. Aim: Brawlhalla's smoothness with a fighting game's guard / grab / attack game.
       (Touches js/core.js: Max effort; online copies change, new `?v=`.)
2. [ ] Idle warm-up moves: random, smooth, many drawings (stretch, bounce, shadow-box), plus a blink for all 14.
       Needs new drawings; choose the drawing tool first. Also wanted from the breathing idle (handoff
       2026-12-15-breathing-idle): Zoubir 1-2 guard drawings with the same feet (his only fidget shifts his stance);
       2 hair-sway drawings for Hsina, Masteri, Zoubir, Jokafi, Rouge; 2 clothes drawings for Mayyoue's open shirt,
       Masteri's open jacket, Bishop's hammer and belt.


## Open, game feel (owner's order, 15 Dec 2026)
1. [ ] Feel references: Brawlhalla (attacks send people flying, fast and smooth) and Dragon Ball FighterZ (the reward
       when a combo or a super lands). The feel only, never their characters, art or sounds.
2. [ ] Real combo routes: the lp / hp / lk / hk chains (`next` in every normal) and the `up` and `stomp` moves have no key
       (js/main.js sends only light, heavy, a1, a2, dodge). See docs/FRAME_TABLE.md.
3. [ ] Body boxes that follow the pose (`hurtbox()`, js/core.js line 126: one box for every pose). core.js = Max effort.
       Pictures in ~/IPTVORE/backups/ragebait-arena/hitboxes/.
4. [ ] Bishop's side special passes through a close opponent (the owner played it: not urgent). Fix measured in
       docs/FEEL_CHECK.md (dash stops at 110 px); Jokafi's Phase Dash is the same case.

## Open, other
- [ ] Breathing idle, before a release: play it on a slow computer (8 fighters standing in Royale, effects HIGH); it
      costs about 0.15 ms per standing fighter per frame. Watch Kalimiro (shortest body, most chest stretch).
- [ ] The friend's tests/frames-test.js wants 2 idle drawings in a fighter's first 44 ticks of standing, so the
      breathing idle starts with a 0.2 s settle from a neighbouring guard drawing. Ask the friend whether that check
      may change to "the idle is not frozen" (then the settle can go). His file: ask first.
- [ ] From the feel check, not ranked yet: the F string plays itself when mashed; Eshiro's POWER does 6 % point blank;
      Rikky's and Razzor's MAX ring out at 0 %; Kalimiro's G and side G at 43-51 fps in the pane (perf-profiler first).
- [ ] Chrome's GIF recorder captured 0 frames on the game (3 tries, 15 Dec). Clips are recorded from the canvas to .webm
      instead (MediaRecorder in the page, see handoff 2026-12-15-feel-check). Look again before the next before/after pair.
- [ ] Mac build: tools/build.sh calls `powershell` (the friend is on Windows), so it stops on the Mac.
      Decide with the owner: install PowerShell on the Mac, or ask the friend about a Mac-safe step. Do not edit build.sh without asking.
- [ ] itch.io: who uploads (the friend?) and whether butler is used. Get the zip that is live now from the friend
      as the first backup in ~/IPTVORE/backups/ragebait-arena/.
- [ ] Tell the friend we will add our own test file tests/feel-test.js (his test files stay as they are).
- [ ] .claude/launch.json runs `python`, which this Mac lacks (python3 only). Ask the friend before any change; until then
      start the server by hand: `python3 -m http.server 8765`.
- [ ] Optional: add the code-review plugin.
- [ ] Owner: see the guard refuse for real from Terminal: `git push --dry-run origin hsinix-dev:main` must print REFUSED.

## Done
- [x] 16 Dec 2026: puppet step 1, grey Hsina in puppetlab/ (lab only). Handoff 2026-12-16-puppet-step1.
- [x] 16 Dec 2026: skeleton test, look-only (puppet Hsina next to drawn Hsina). Handoff 2026-12-16-skeleton-test.
- [x] 15 Dec 2026: idle that looks alive, code only (the owner's first pick): one base pose, breathing in bands,
      rigid head, rare fidgets. Not on itch.io yet. Handoff 2026-12-15-breathing-idle.
- [x] 15 Dec 2026: feel check of the 14 fighters: FRAME_TABLE, FEEL_CHECK, FIGHTING_STYLES (draft), play-test notes.
- [x] 15 Dec 2026: clone, branch hsinix-dev, pre-push guard, CLAUDE.md, docs.
