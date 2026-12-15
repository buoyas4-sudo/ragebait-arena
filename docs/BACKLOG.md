# Backlog (branch hsinix-dev)

Fixed limits (owner, 15 Dec 2026): no move to Unity or Unreal; the fight stays at 60 steps a second.

## Open, game feel (owner's order, 15 Dec 2026)
1. [ ] Idle that looks alive (the owner's first pick). Today three drawings swap every 11 ticks with nothing
       between (js/rig.js line 700, `Math.floor(t / 11) % loop.length`).
2. [ ] Feel references: Brawlhalla (attacks send people flying, fast and smooth) and Dragon Ball FighterZ (the reward
       when a combo or a super lands). The feel only, never their characters, art or sounds.
3. [ ] Real combo routes: the lp / hp / lk / hk chains (`next` in every normal) and the `up` and `stomp` moves have no key
       (js/main.js sends only light, heavy, a1, a2, dodge). See docs/FRAME_TABLE.md.
4. [ ] Body boxes that follow the pose (`hurtbox()`, js/core.js line 126: one box for every pose). core.js = Max effort.
       Pictures in ~/IPTVORE/backups/ragebait-arena/hitboxes/.
5. [ ] Bishop's side special passes through a close opponent (the owner played it: not urgent). Fix measured in
       docs/FEEL_CHECK.md (dash stops at 110 px); Jokafi's Phase Dash is the same case.

## Open, other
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
- [x] 15 Dec 2026: feel check of the 14 fighters: FRAME_TABLE, FEEL_CHECK, FIGHTING_STYLES (draft), play-test notes.
- [x] 15 Dec 2026: clone, branch hsinix-dev, pre-push guard, CLAUDE.md, docs.
