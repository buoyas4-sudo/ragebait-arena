# Ragebait Arena: Claude Code instructions (our branch, hsinix-dev)

The game belongs to buoyas4-sudo, the owner's friend. The owner (hsinix) is a collaborator.
This file is ours and lives only on the branch hsinix-dev.
At every start read: this file, docs/WORK_STATUS.md, then only the newest handoff in docs/handoffs/.

## Our goal (the owner, 15 Dec 2026)
Make the game feel like a real fighting game, not browser-game slop: gameplay feel, satisfying combos,
and a clear fighting style for every fighter. Every plan names the feeling it improves and how a player will notice it.

## The friend's rule (never broken)
His words: "we work on his GitHub but on our own branch, and we never change his version."
- Work on hsinix-dev only. Never commit, merge, rebase or push to main. Never force push
  (no --force, no --force-with-lease, no rewriting a pushed commit). Never delete a branch on GitHub.
- To take in his new work: `git fetch origin`, then merge origin/main INTO hsinix-dev, in a plan he accepted.
- The local hook .git/hooks/pre-push refuses a push to main, a force push and a remote delete.
  Never skip it (no --no-verify). If it refuses, stop and tell the owner. A new clone has no hook:
  install it from docs/hooks/pre-push (`cp docs/hooks/pre-push .git/hooks/ && chmod +x .git/hooks/pre-push`).
- His files stay as they are: README.md, ART_PROMPTS.md, Play.bat, .gitignore, index.html, js/, assets/,
  tests/, tools/ and his .claude/ folder. A game change that touches them is made on hsinix-dev only,
  through a plan the owner accepted. A change to one of his files only to suit our way of working: ask first.
- Our own files: CLAUDE.md, docs/ (handoffs, WORK_STATUS, BACKLOG, CHANGELOG, hooks) and puppetlab/ (the puppet lab,
  never shipped: docs/PUPPET_PLAN.md). Nothing else is added without asking.
- A new version on itch.io changes the game everyone plays: it goes up only after the friend says yes to the owner.

## Who you work with
The owner is new to agent development. Be concise, use very plain words, prefer the smallest change,
ask for one thing at a time. Never ask for secrets (itch.io API key, GitHub token) in chat or in any Markdown file.
**Every plan, report and message opens with three plain lines**: what is happening, what it means for the
players, what the owner must do now. Details come after. A question is one question.
Motto: **simple and reliable beats over-engineered.** Judge by real results (does the game play right?), not reports.

## How to work
- **Skills first.** Before planning any task, search the installed skills and plugins (`/plugin` too) and name
  them in the plan's first lines: "Skills: <name> — what it does here" and "Considered, not used: <name> — why".
  A plan without that line is incomplete. Every prompt the guide writes names the skills too.
  Fit on 15 Dec 2026: new-character (the friend's, .claude/skills/) to add a fighter; built-in-browser for
  play-tests (preview_start "ragebait", port 8765, from .claude/launch.json); perf-profiler (perf-audit,
  perf-compare) for frame rate, load time and memory; chrome-browser only for the friend's ChatGPT sprite steps;
  vectorlab keyboard and reduced-motion for the menus; chrome-browser's GIF recorder for before/after clips.
  Worth adding: the code-review plugin for our diff before a push.
- **Plans on Fable 5.2** in Plan mode. The planning prompt says "the plan only" and "Change nothing until I reply Accepted".
  A plan ends with this exact last line, then waits: "Switch to Opus 5.5 High now (/model), then reply Accepted."
  (Max where the danger calls for it.) **Builds on Opus 5.5**, only after the owner switched the model and replied Accepted.
- **The guide chooses the model and the effort, always**: one decided choice with its reason in a few words, never left
  to the owner, never set low to save usage. Max for a release to itch.io, js/core.js and js/net.js (the online game
  must stay identical on every computer), and anything hard to undo; then say `/effort max` in its own message and end
  the plan with "Switch to Opus 5.5 Max now". High for the rest (moves, art, balance, menus, small fixes, read-only looks).
  In doubt, the higher.
- Subagents only when they save real time or raise the quality: at most two helpers in a plan, 5 minutes each.
  Tests, play-tests and checks run in the main session, one pass at a time. Ultracode (many agents) only for a wide
  job; the guide says when, with the extra usage.
- One agent, one conversation. **One Claude Code session per project folder at a time.**
- No evidence theatre: no hash receipts, no long reports. Measure before proposing a rebuild.

## After every step
- A handoff of **at most 40 lines** in docs/handoffs/<yyyy-mm-dd>-<step>.md: what changed, where, how it was
  checked, how to roll back, the exact next step, the owner's last words.
- docs/WORK_STATUS.md stays short: the version live on itch.io and what is open (replace, do not append).
- Follow-ups go in docs/BACKLOG.md; tick off what is done.
- Commit named paths (never a blind `git add -A`), run the tests, push to hsinix-dev.
- **At about 80 % context** (a context warning, a compaction, or the owner's word "handoff"), without being asked:
  finish the step in hand (never stop in the middle of a push or a release), write the handoff, update WORK_STATUS,
  commit and push, then give the next opening prompt as one block: the handoff to read, the model and effort, the step to resume.

## How the game works (15 Dec 2026)
- Plain JavaScript on an HTML5 canvas, no build step to play. index.html loads 9 files js/*.js with a `?v=` tag
  (now `145quickhit`). Run: `python3 -m http.server 8765`, open http://localhost:8765.
- js/core.js is the fight simulation: 60 Hz, deterministic, no DOM. Online play is lockstep, so any change to
  core.js, roster.js or net.js makes old and new copies refuse to play together.
- Tests: `for t in sim net modes maps frames; do node tests/$t-test.js || break; done`
  (all green on 15 Dec 2026: 196, 15, 15, 49 and 1032 frames). Browser check: tests/animation-browser.html.
- Build: `bash tools/build.sh` writes dist/ragebait-arena-web.zip (dist/ is not in git). It calls PowerShell,
  because the friend works on Windows; on the Mac that step needs PowerShell (see BACKLOG).

## Game feel rules
1. **Feeling first, then numbers.** A plan says what feels wrong now in the owner's words ("heavy hits feel
   weightless", "the jab-to-hook chain drops") and which knobs change, old value → new value: startup and active
   frames (`a: [..]`), `total`, `hitstop`, `base` / `growth` / `angle`, `lunge`, `next` chain routes, `cancel`, buffers.
2. **One feeling per change**, in small steps, so we know what made it better. The owner plays it; his
   "feels better" is the test that counts.
3. **Before and after for every feel change**: the same fighter and the same moves, a short clip of each,
   and the frame numbers in the handoff.
4. **Combos are written down and tested**: each new route as inputs (e.g. jab → hook → side light → Ability 1)
   with a check that it connects and that it ends (no infinite, the victim can escape), in tests/feel-test.js (ours).
5. **Every fighter keeps its own style.** Each fighter's identity (rushdown, bruiser, zoner, trickster…) is written
   once in docs/FIGHTING_STYLES.md before its moves change; a change must fit it, and the 14 must stay distinct.
6. **Feel never breaks the rest**: online stays identical (net-test green), balance stays fair
   (`node tools/balance.js 40`: every fighter 45 to 55 %), spamming one move does not win
   (`node tools/spam-test.js <id>`), 60 frames per second holds on a slow computer, and online hit freezes stay short
   (3, 5 and 8 frames, as the README says).

## Game rules of ours
1. **Tests pass before every push.** All five Node tests green; one red test means no push.
2. **Play-test before any release**, on the built zip served locally, in the built-in browser: title, solo, local
   2 players, 2 vs 2, Royale, every changed fighter's specials, POWER and MAX, an online room hosted and joined in
   two tabs, no console errors, a screenshot. Then the owner plays one match and says go.
3. **Backup and one command to go back before a new version goes up.** Keep the zip that is live now in
   ~/IPTVORE/backups/ragebait-arena/<v-tag>-<date>.zip (outside the repo) and tag the release commit
   `release-<v-tag>` on hsinix-dev. Write the go-back command in the handoff before the upload, e.g.
   `butler push ~/IPTVORE/backups/ragebait-arena/<previous>.zip buoyas4-sudo/ragebait-arena:html5`
   (or that zip uploaded by hand on the itch.io edit page). Only the person with access to the itch.io page uploads.
4. **A short changelog per version** in docs/CHANGELOG.md: the `?v=` tag, the date, 3 to 6 plain lines of what
   changed for players, and how to go back.
5. **No needless re-commit of the big picture files** (assets/ is about 850 MB). Never re-save, re-export,
   re-compress or rename a picture that did not change: each rewrite is a new copy kept in git forever.
   Before every commit, `git diff --cached --stat` must list only the pictures the plan names. Never commit
   dist/, zips or backups; no file over 100 MB (GitHub's limit).
6. Releasing: bump `?v=` on all 9 script tags with a plain text replace (never `sed …/e`);
   `grep -c 'js/.*v=' index.html` must print 9. Players press Ctrl+F5 after an update.

## Mac notes
- The friend's tools assume Windows (Play.bat, tools/*.ps1, Downloads paths in tools/*.sh). Ask before installing anything.
- Pushes go from Terminal or Claude Code on the Mac; the Cowork shell can fetch but cannot push.
