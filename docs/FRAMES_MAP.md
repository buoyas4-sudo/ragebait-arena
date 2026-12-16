# Hsina's new frames: which game state each row feeds (16 Dec 2026)

The owner's new frames arrive as grid pictures: 7 rows of 6 figures. A 12-frame cycle takes two rows.
The lab plays them (puppetlab/, never shipped); which file or row feeds which set is one table:
`puppetlab/frames-map.js` (e.g. `walk: { src: ['grid-02:1', 'grid-02:2'] }` = rows 1-2 of `hsina-grid-02.jpg`).
The game's fighter states (js/core.js, read only): idle, run, air, land, attack, hitstun, held, dodge, respawn;
plus turnT (turning), dash (double tap), wall (clinging), djumpT (double jump) and the victory and KO phases.
One tick = 1/60 s.

## Already in the lab
| Set | Rows | Feeds | Timing |
|---|---|---|---|
| stand | idle sheet frame 1 | `idle` | ONE drawing; breathing, settle and fades by js/rig.js (1.3 s a breath) |
| warm-up | 1 row of 6 | `idle` fidget | one every 4-8 s, 8 ticks a frame (0.8 s); lab switch, off by default |
| dash | 1 row | `dash` > 0 (9 ticks), then the slide stop when let go | burst 1-3 (3 ticks each), stop 4-6 (4 ticks each) |
| turn | 1 row | `turnT` 7..1 (idle or run) | 7 ticks for 6 frames, drawn facing the old way |

## Coming, and what each will feed
| Set | Rows | Feeds | Timing |
|---|---|---|---|
| sprint | 2 rows (12) | `run`, speed 4.6 and up; the run after a dash | own step counter: 14 px a frame (same 2 steps as today's 6), set `step` |
| walk | 2 rows (12) | `run`, speed under 4.6 | own step counter, 14 px a frame |
| jumps | 1-2 rows | `air`: takeoff (first ticks off the ground), rising (vy < -4), apex (-4 to 2.5), falling (2.5 and up), fast fall (down held); `land`: the landing squat; `djumpT` > 0: the double jump flip; `wall`: grab, cling, slide, hop, kick-off | by vertical speed, as the game picks its jump drawings today |
| attacks | 1 row per move | `attack`, by move id: 15 normals (hs_p1 Ping Jab ... hs_dsig Trip Sweep) | per move: wind-up before its first hit tick, strike on its hit ticks, recovery after (the jab: 0-2, 3, 4, 5-8, 9-11, 12-14) |
| hurt | 1 row | `hitstun` (flinch: first 12 ticks or slow; tumble: thrown fast), `dodge`, `land` after a launch, KO (finalKO, loser), victory (winner) | as today's hurt sheet |
| specials | 1 row each | `attack`: heavy Controller Toss, light Rage Dash, recover Pillow Pop, POWER Keyboard Smash, MAX Rage Quit Scream | per move, by its startup and active ticks |
| guard | 1 row | nothing yet: the game has no guard. It comes with the combat design plan (BACKLOG "Open, first" 1, js/core.js, a plan the friend accepts) | lab gallery only until then |
| grab | 1 row | nothing yet for Hsina's own grab (same plan). Being grabbed exists: `held` (Ramo's Feeding Frenzy) can use a "grabbed" pose | lab gallery only until then |

## Rules for the pictures (from the first batch)
- Every row on one ground line, figures apart (two touching figures cannot be cut).
- One standing drawing per fighter; motion comes from the game's code or from many clean frames, never from a
  repainted idle loop (the first one stomped and its face shimmered).
- A grid is sized by its own figures (their middle height = a standing body, 190 world px). A grid of mostly
  crouched or flying poses gets a hand correction: `size` in frames-map.js (1.1 = 10 % bigger).
