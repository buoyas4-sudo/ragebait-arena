# Feel check of the 14 fighters (15 Dec 2026)

What was done: a frame table of every move ([FRAME_TABLE.md](FRAME_TABLE.md), `node docs/feel/frame-table.js`), a play-test
of all 14 in local 2 players ([feel/PLAYTEST_NOTES.md](feel/PLAYTEST_NOTES.md)), a hitbox look at Ramo, Bishop, Kalimiro
and Rikky, and a combo check for [FIGHTING_STYLES.md](FIGHTING_STYLES.md) (`node docs/feel/combos.js`).
Nothing in the game changed. Version checked: `?v=145quickhit` (main 32b4e44).

## The weak feelings, ranked by how much a player notices them

1. **"My special went straight through him."** Bishop's Sledgehammer Bonk and Jokafi's Phase Dash (side H) dash
   about 150 px before they hit, so up close they run past the opponent and hit empty floor. They only hit from
   130 px out. F F then side H, the cancel 12 other fighters land, drops for these two every time:
   Bishop 2 hits, 9 % against 3 to 7 hits, 13 to 22 % for the others. Seen in the play-test, the sim and the clip.
2. **"That hit me? / That should have hit."** The body box does not follow the pose (`hurtbox()`, js/core.js line 126):
   one box, 58 px wide and 168 px tall (143 for Kalimiro), whatever the fighter does. A sweeping or crouching
   fighter still has a full-height box, so a hit over his head connects on empty air; the drawings are about 90 px
   wide, so a hit on an arm, a nose or hair passes through. The uppercut and G heavy boxes reach about 60 px
   above Kalimiro's head. Pictures: ~/IPTVORE/backups/ragebait-arena/hitboxes/ (sweep, G heavy).
3. **"Every fighter's first punch feels the same."** All 14 use the same 15 normals from one template
   (`buildNormals`, js/roster.js line 34), one frame or a few pixels apart. Styles live only in H, POWER and MAX.
4. **"Mashing F does the whole combo for me."** The F string continues even on a whiff (the next F starts once the
   active frames are over), and connects at any mash speed from 3 to 11 frames. No timing to learn. The whole
   string does 13 to 21 %, not much more than one H (8 to 16 %).
5. **"Heavy hits feel lighter online."** Hit freeze is 6 frames offline for any normal of 7+ damage but 3 online
   (5 for heavies, 8 for POWER and MAX). This is the README's chosen trade against lag; noted, not a bug.
6. **"My POWER did nothing."** Eshiro's Kame-haha Wave does 6 % point blank (the beam misses under 50 px);
   Mayyoue's Curse Quake 12 %. Other POWERs do 17 to 27 %, and a POWER costs a full bar.
7. **"Ring-out at 0 %."** Rikky's and Razzor's MAX take a stock from a fresh opponent on the rooftop. A big moment;
   it may be wanted. It also swallowed the next presses in the play-test (52-frame KO freeze).
8. Not felt, but in the way of tuning: the chain routes `next: { lp, hp, lk, hk }` are dead (no key sends lp, hp, lk
   or hk; js/main.js sends light, heavy, a1, a2, dodge), and two normals, `up` and `stomp`, can never be pressed.
9. Frame rate: 56 to 60 fps everywhere in the pane, except Kalimiro's G and side G (51, 43) and Bishop's POWER (54).
   Worth one perf-profiler pass on a slow computer before any feel fix touches those moves.

## The first fix: Bishop's Sledgehammer Bonk hits up close

Feeling: "my special went straight through him". One fighter, one move; Jokafi's Phase Dash gets the same fix after,
if the owner likes this one.

| knob (js/roster.js, Bishop `light`, line 615) | old | new |
|---|---|---|
| dash, frames 6 to 18 | 15 px a frame, always (about 150 px) | 15 px a frame, **stops when the opponent is less than 110 px in front** |
| everything else (hit frames 22 to 26, box, 13 damage, hit freeze 12) | unchanged | unchanged |

Measured in a scratch copy of the move (not in the game): it hits from 30 to 310 px instead of 130 to 310, and
F F then side H goes from 2 hits, 9 % to 3 hits, 22 %. The far reach stays. A numbers-only fallback, dash speed
15 → 9, also fixes up close but cuts the far reach to 250 px. Online: any change to js/roster.js makes old and new
copies refuse to play together, so it ships with a new `?v=` tag.

### Before
- Clip: ~/IPTVORE/backups/ragebait-arena/clips/before-bishop-bonk-whiff-third-speed.webm (third speed, attack box in
  red, body boxes in cyan): F F lands, the Bonk dashes past Ramo and hits the floor behind him. The Chrome GIF
  recorder caught 0 frames three times, so the browser recorded the canvas to a video instead.
- Frame table, Bishop side H: no hit at 70 px, total 46 frames, hits from 130 to 310 px.
- The five tests, all green: sim 196 passed, net 15, modes 15, maps 49, frames 1032 frames and 13808 attack ticks.
- `node tools/balance.js 40`: Razzor 53.7, Abdo 52.5, Eshiro 51.7, Buoya 51.2, Bishop 50.6, Mayyoue 50.6,
  Zoubir 50.2, Masteri 49.5, Hsina 49.4, Jokafi 49.0, Ramo 48.8, Rouge 48.4, Kalimiro 48.3, Rikky 46.3 (all 45 to 55).
- `node tools/spam-test.js bishop`: won 0/70, 1167 casts. `node tools/spam-test.js jokafi`: won 0/70, 1299 casts.

The fix itself is a later plan on Fable 5.2.

## The owner's hands (15 Dec 2026)
He played Bishop and Ramo on itch.io: "Both feel okay to me; I did not notice the side H problem as a big one."
So the Bonk fix is not urgent; it stays in the BACKLOG, not applied. His first pick is an idle that looks alive.
