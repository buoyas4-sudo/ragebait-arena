# Play-test notes, 15 Dec 2026 (feel check, step 2)

How: local 2 players on the rooftop map, served by `python3 -m http.server 8765`, in the built-in browser.
docs/feel/playtest.js pressed the real P1 keys (A/D/W/S, F, G, H, N) through the game's own key handler;
player 2 (Ramo) stood still. Before each action both fighters were put back 70 px apart at 0 %.
Columns: hits landed, longest combo counter, chain / cancel events, damage on P2, frames per second.

## Fighters 1 to 7 (saved after 7)

| fighter | F F F | side F F | G / side G / down G | H | H + side | H + up | POWER | MAX | F F > side H |
|---|---|---|---|---|---|---|---|---|---|
| Ramo | 3 hits, 15 % | 2, 13 % | 1 / 1 / 1 | Chomp 1, 16 % | Tooth 1 | Roll 2 | 4 hits, 24 % | 1, 28 % | 3 hits, cancel |
| Abdo | 3, 18 % | 2, 14 % | 1 / 1 / 1 | Pounce 1 | Dash 1 | Leap 1 | 6, 25 % | 9, 30 % | 3, cancel |
| Zoubir | 3, 15 % | 2, 12 % | 1 / 1 / 1 | Card 1 | Elbow 1 | Tornado 3 | 1, 17 % | 6, 35 % | 3, cancel |
| Rikky | 3, 17 % | 2, 13 % | 1 / 1 / 1 | Nose Ram 1 | Hot Pan 1 | Sneeze 1 | 5, 27 % | 1, 26 %, **ring-out from 0 %** | 1 (see below) |
| Kalimiro | 3, 13 % | 2, 11 % | 1 / 1 / 1 (**51 and 43 fps**) | Chest Pass 1 | Crossover 1 | Rim Rocket 1 | 1, 18 % | 1, 25 % | 3, cancel |
| Rouge | 3, 19 % | 2, 15 % | 1 / 1 / 1 | Bottle 1 | Vape 4 | Rocket 1 | 6, 23 % | 1, 26 % | 6, cancel |
| Masteri | 3, 15 % | 2, 12 % | 1 / 1 / 1 | Whisky 1 | Yap 3 | Handbrake 1 | 1, 19 % | 7, 31 % | 5, cancel |

What stood out:
- Every F string connects on a still target, at any mash speed (sim replay in FRAME_TABLE.md: 3 to 11 frames between presses).
  The string also continues on a whiff (core.js: the next F starts once the active frames are over), so mashing F
  plays the whole string whether it hits or not.
- Rikky "F F > side H" landed only Hot Pan. Replayed in the Node sim at the same frames: on a fresh start all 3 hit
  (k_p1, k_p2, hotpan). The miss came from the action before: Rikky's MAX (The Big Sniff) rings P2 out from 0 %, and
  the 52-frame KO freeze swallowed the two F presses. Not a chain problem. Razzor's MAX also rings out from 0 %.
- Kalimiro's G and side G ran at 51 and 43 fps in this pane (every other action 56 to 60). To re-check on a slow computer
  before calling it a game problem (the pane may have been busy).
- Damage of the whole F F F string is small (13 to 19 %) next to one G (10 to 13 %) or one H (8 to 16 %).

## Fighters 8 to 14 (saved after 14)

| fighter | F F F | side F F | G / side G / down G | H | H + side | H + up | POWER | MAX | F F > side H |
|---|---|---|---|---|---|---|---|---|---|
| Bishop | 3, 18 % | 2, 14 % | 1 / 1 / 1 | Brick 2 | **Bonk 0 (miss)** | Vault 1 | 1, 17 % (54 fps) | 5, 32 % | **2: the Bonk whiffs** |
| Razzor | 3, 19 % | 2, 15 % | 1 / 1 / 1 | Dumbbell 1 | Rush 1 | Pull-up 1 | 2, 26 % | 5, 35 %, ring-out from 0 % (sim) | 3, cancel |
| Jokafi | 3, 18 % | 2, 14 % | 1 / 1 / 1 | Orb 1 | **Phase Dash 0 (miss)** | Rise 1 | 5, 26 % | 1, 22 % | **2: the dash whiffs** |
| Hsina | 3, 19 % | 2, 15 % | 1 / 1 / 1 | Controller 1 | Rage Dash 1 | Pillow 1 | 9, 27 % | 10, 31 % | 3, cancel |
| Buoya | 3, 18 % | 2, 14 % | 1 / 1 / 1 | Ray Gun 1 | Probe Grab 1 | Tractor 1 | 6, 26 % | 10, 30 % | 3, cancel |
| Mayyoue | 3, 18 % | 2, 14 % | 1 / 1 / 1 | Hyena 2 | Curse 5 | Maple 1 | 1, 12 % | 9, 29 % | 7, cancel |
| Eshiro | 3, 21 % | 2, 16 % | 1 / 1 / 1 | Ki 1 | Elbow 1 | Knee 1 | **2, only 6 %** | 5, 25 % | 3, cancel |

What stood out:
- Bishop's Sledgehammer Bonk and Jokafi's Phase Dash miss a target standing 70 px away. The sim agrees
  (FRAME_TABLE.md, reach column): both hit only from 130 px out. So "F F, then side H", the cancel every other
  fighter lands, drops for these two at the range where F F leaves you. A game problem, confirmed in the sim.
- Eshiro's POWER (Kame-haha Wave) does 6 % point blank: the beam misses under 50 px and the two hits are small.
  A POWER costs a full bar; Mayyoue's (12 %) is also low next to the others (17 to 27 %).
- Frame rate held 56 to 60 fps everywhere except Kalimiro's G and side G (51, 43) and Bishop's POWER (54),
  in the pane on this Mac. Under 60 is worth a look with the perf-profiler on a slow computer, not a feel fix.
- No console errors during the 14 runs (read from the pane after the last run).
