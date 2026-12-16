# Handoff 2026-12-16: all 51 Hsina sheets wired (lab only)

## What changed (puppetlab/ and docs/ only; no file of his changed; nothing live)
- frames-map.js: every sheet → its game state or move (table in words: docs/FRAMES_MAP.md). Moves time from their own
  ticks in js/roster.js: wind-up before the first hit tick, hit frames on the hit ticks, recovery after.
- sheets.js: picks a painted frame for every state (idle + rig.js breathing + warm-ups every 4-8 s, walk, run start, run,
  skid, dash, turn, jump/fall, flip, wall, dodges, landings, all attacks and specials, hits, knockout = launched → tumble
  → crash → getup, victory). Controller hidden in frame 5. Memory kept by player number (the game draws a copy of each
  fighter every frame: the first match showed him stuck on "launched 1" until this was fixed).
- New lab page puppetlab/index.html + hsina-lab.js: a button per move on the real fight code, quarter speed, pause, one
  tick, every frame, big "Play a match". Old puppet lab kept as puppetlab/puppet.html.
- play.html: "Record a clip" button; `?frames&bot` loads match-bot.js (the guide's test player, lab only).
- frames-test.js (new): map vs game moves, all 51 listed sheets wired, first hit frame on the first hit tick.

## How it was checked
- `node puppetlab/frames-test.js`: 46 sets, 671 move ticks, all green. Five game tests green (196, 15, 15, 49, 1032).
- Every button's frame sequence read tick by tick; strips of each move compared for size (standing frames within 2 %).
- A full match in the real game (Hsina vs CPU Kalimiro, lost 0-2): every state drew a painted frame, none fell back.
  Clip: ~/IPTVORE/backups/ragebait-arena/clips/match-hsina-painted-2026-12-16.webm (first 150 s).

## Guide's honest view (details in BACKLOG)
Right at game speed: standing, walk/run/run start/skid, dash, turn, jumps and flip, the jab string, kicks, sweep, heavies,
Controller Toss, Keyboard Smash, the scream, light and hard hits, the knockout sequence. Sizes match across sheets.
Wrong: Rage Dash glides (too few frames for 46 ticks); the jab has no pull-back; Air Spam is painted standing; a launch
ending in the air pops from tumble to upright; getup shows while he can already act. Sharpness fine in the pane; not yet
checked full screen or on a slow computer (the game pre-shrinks its own sprites, the plug does not).

## Roll back: `git revert <this commit>`.

## Exact next step
The owner plays Hsina: `python3 puppetlab/serve.py`, open http://localhost:8766/puppetlab/, buttons, then "Play a match".
Then his verdict per move; fix what he names, one feeling at a time. Model: Opus 5.5 High.

## Owner's last words
"Wire every sheet ... Play a full match yourself, then tell me honestly ... Then stop: I play him and give my verdict."
