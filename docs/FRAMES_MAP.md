# Hsina's painted frames: which game state each sheet feeds (16 Dec 2026)

51 sheets in `~/IPTVORE/backups/ragebait-arena/frames-hsina/` (list: `hsina-sheets.md` there), wired in the lab only
(puppetlab/, never shipped). One table holds it all: `puppetlab/frames-map.js`; `puppetlab/sheets.js` picks the frame.
Check: `node puppetlab/frames-test.js`. One tick = 1/60 s. Game files only read.

## Timing rule for moves
Each move's frames follow its own ticks in js/roster.js: wind-up frames spread over the ticks before the first hit tick,
hit frames over the hit ticks, recovery frames after (`beats: [wind-up, hit, recovery]`). The test proves the first hit
frame shows on the first hit tick for every move.

## The table
| Game state or move (keys) | Sheet(s) | Timing |
|---|---|---|
| idle | idle-1 frame 1 | one drawing + js/rig.js breathing; a warm-up (shoulderroll, neckcrack, shadowbox in turn) every 4-8 s, 8 ticks a frame |
| run, speed under 4.6 | walk-1 + walk-2 (12) | own step counter, 14 px a frame |
| run, first 12 ticks, direction held | dashstart | 2 ticks a frame |
| run, 4.6 and up | sprint | the game's stride counter |
| run against his facing | walkback | rare: the game turns him first |
| let go after a run (15+ ticks) | skid | 3 ticks a frame |
| dash (double tap) | dash | burst 1-3, let go 4-6 (unchanged, kept by the owner) |
| turn | turn | 7 ticks (unchanged) |
| air | jump + fall (12) | by vertical speed: take-off, rise, top, fall; land: landing squat |
| double jump | flip | over its 22 ticks |
| fast fall landing, Ground Pound | dive | dive 1-2 in the air, hard landing 3-6 |
| wall | wall | grab, cling, slide; climb hop or kick-off, fly away |
| dodge / air dodge | dodge / airdodge | over the dodge's ticks |
| F: Ping Jab, Lag Hook, Rage Uppercut (string) | jab, hook, uppercut | by move ticks (uppercut also Tilt Uppercut) |
| side F: Slipper Kick, Pajama Roundhouse | knee, roundhouse | by move ticks |
| down F: Couch Sweep | sweep | by move ticks |
| F in the air: Air Spam, Flying Slipper, Spike | airpunch, flyingkick, stomp | by move ticks |
| G: Uninstall Launcher | risinguppercut | by move ticks |
| side G: Rage Shove | shoulder (tapped) / charge-1 + charge-2 (held) | held: frames 5-6 alternate while charging, release 7-12 |
| down G: Trip Sweep | hammer | by move ticks |
| H: Controller Toss | controller | thrown on tick 12; painted controller hidden in frame 5 |
| side H: Rage Dash | ragecharge | hits 11-40 |
| up H: Pillow Pop | pillow | hits 5-17 |
| N: KEYBOARD SMASH | keyboard-1 + keyboard-2 | smash on tick 20 |
| down N: RAGE QUIT SCREAM | scream-1 + scream-2 | build to tick 16, scream while the beam lasts |
| hit, knockback under 6.5 / 6.5-9 | hitface / hitbody | over the hitstun, drawn facing the hitter |
| hit, knockback 9+ (knockout) | launched, tumble, crash, getup | launched 12 ticks (backward 1-3, forward 4-5), tumble 4 ticks a frame; touches the floor still in hitstun: crash; then getup (any move cuts it) |
| victory / final knockout | victory / tumble | 9 / 4 ticks a frame |
| none yet (lab page only) | guard, grab, grabbed, taunt | wait for the combat design plan |
