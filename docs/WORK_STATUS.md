# Work status (branch hsinix-dev)

## Current status (16 Dec 2026)
- Live on itch.io: the friend's version, `?v=145quickhit` (main, commit 32b4e44). We have shipped nothing yet.
- hsinix-dev = main + our docs + the breathing idle (js/rig.js, one line of js/main.js; drawing only, online unaffected).
  Not uploaded; a release needs a new `?v=` tag, the play-test and the friend's yes. Five Node tests green.
- Done: feel check (docs/FEEL_CHECK.md, FRAME_TABLE.md, FIGHTING_STYLES.md draft); breathing idle (handoff 2026-12-15-breathing-idle).
- Skeleton test done (16 Dec, look-only, docs/SKELETON_TEST.md, handoff 2026-12-16-skeleton-test): full puppet no,
  helper layers on the drawings yes. Clip in ~/IPTVORE/backups/ragebait-arena/clips/.
- **Test fighter: Hsina** (the owner's pick, 16 Dec 2026): every look-test and trial uses Hsina first.
- Puppet step 1 done and approved by the owner (16 Dec): grey Hsina in puppetlab/ (lab only), handoff 2026-12-16-puppet-step1.
- Head size picked: **B** (16 Dec). Cut-out art puppet built (puppetlab/art-hsina.js): **owner said no** ("looks like a
  cheap flash game, the old drawings are ten times better"). Handoff 2026-12-16-puppet-art-cutout.
- Bent-drawing test done (16 Dec): **owner said no** to the puppet as the look (cut-out and bent: "a 2011 browser
  game") and to hair physics. Grey Hsina is now the **pose guide**; final frames are painted sprites.
- Pose-guide pilot built (16 Dec); the guide was then dropped: the owner made Hsina's new frames from one Gemini
  picture (idle 12, walk, run, dash, turn, warmup) in ~/IPTVORE/backups/ragebait-arena/frames-hsina/.
- New frames in the lab (16 Dec): owner kept **dash and turn**, rejected the 12-frame idle (stomp, face shimmer).
- **Now** (handoff 2026-12-16-stand-and-grids): the idle is ONE standing drawing breathed by js/rig.js (lab and real
  match); a warm-up fidget switch; the lab reads grid pictures (7 x 6, 12-frame cycles over two rows); docs/FRAMES_MAP.md
  lists which game state each coming row feeds. **Waits for the grid pictures** (sprint, walk, jumps, attacks, hurt,
  specials, guard, grab). Still open: the combat design plan (BACKLOG "Open, first" 1; guard and grab need it).
