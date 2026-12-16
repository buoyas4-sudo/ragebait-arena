# Fighting styles (draft, 15 Dec 2026)

One paragraph per fighter: the style we want to keep, what the fighter is good at today, and one signature combo.
Each combo is written as keys (F light, G heavy, H special, N POWER, "side" = toward the opponent) and was checked in
the simulation with `node docs/feel/combos.js <fighter>`: it connects on a target 70 px away and it ends (the target
is free right after). "Window" is how many frames you have for the last press after the previous hit: more is easier.
Numbers are from the live code (`?v=145quickhit`). A draft for the owner to correct; nothing in the game changed.

A shared fact first: all 14 fighters use the same 15 normals from one template (`buildNormals` in js/roster.js), only
a frame or a few pixels apart. Today their styles live almost only in their specials, POWER and MAX.

**Ramo, the Crocodile: close-range brawler.** Fast jab (hits on frame 4), quick runner (8.9). Tooth Tap (side H) is a
quick poke; Croc Chomp (H) is a slow, huge bite that leaves him stuck on a whiff (88 frames). His POWER grabs from
490 px. Signature: **F F > side H**, 3 hits, 15 %, window 12 frames (a jab still links after; repeating stops at 5).

**Abdo, the Tiger: pouncing bruiser.** Slowest runner (7.7), but Tiger Pounce (H) and Tiger Dash
(side H) cover 300 to 450 px. Strong POWER and MAX (6 and 9 hits). Signature: **F F F > H**, 4 hits, 31 %, window 19.

**Zoubir, Triceps: card shark all-rounder.** Fastest jab with Kalimiro (frame 3), quick runner (9.1). Poker Card (H)
flies 590 px; All-In Elbow (side H) dashes in. Signature: **F F F > side H**, 4 hits, 26 %, window 9.

**Rikky, the Big Nose: heavy cook.** Hot Pan (side H) and Nose Ram (H) are close, fast and +8 on hit. His POWER and
MAX hit hardest (ability 1.25); the MAX rings out a fresh opponent on the rooftop. Lowest win rate (46.3 %).
Signature: **F F F > H**, 4 hits, 30 %, window 8.

**Kalimiro, the Pocket Baller: small and fast.** Shortest body (143 px, harder to hit), fastest runner (9.7), highest
jump (20.5), lightest hits (jab 2 damage) and flies further when hit. Chest Pass (H) reaches 870 px. Signature:
**down F F > H**, 3 hits, 22 %, window 16.

**Rouge, Small But Swole: smoke tank.** Tough (takes less knockback), Vape Blast (side H) hits 4 times, Cloud Ball (H)
reaches 750 px. Signature: **F F F > side H**, 5 hits, 23 %, window 7.

**Masteri, the Troll: annoying pressure.** Yap Yap (side H) is a long multi-hit (frames 8 to 26, 470 px); Whisky Smash
(H) is a close bottle hit. Signature: **F F F > side H**, 6 hits, 24 %, window 18.

**Bishop, the Builder: the model for the others.** Steady, tough. Brick Toss (H) hits close and far; the
Sledgehammer Bonk (side H) only hits from 130 to 310 px, so it is a punish at range, not a combo ender up close.
Signature: **F F F > side H**, 4 hits, 31 %, window 15 (the uppercut pushes the target into Bonk range).

**Razzor, the Gym Rat: slow power.** Slow runner (7.8), tough, highest win rate (53.7 %). Pre-Workout Rush (side H)
charges in; Dumbbell Toss (H) has a gap at about 190 px. His MAX rings out a fresh opponent on the rooftop.
Signature: **F F F > H**, 4 hits, 29 %, window 12.

**Jokafi, the Ghost: space and surprise.** Phase Dash (side H) only hits from 130 to 350 px; Ecto Orb (H) flies
810 px; Spirit Swarm (POWER) keeps hitting for 60 frames. Signature: **F F F > side H**, 4 hits, 28 %, window 25, one of the
easiest cancels in the cast.

**Hsina, the Toxic Kid: rage rushdown.** Rage Dash (side H) reaches 410 px; Controller Toss (H) 890 px. POWER and MAX
hit 9 and 10 times. Signature: **F F F > side H**, 4 hits, 31 %, window 16.
How he moves (for the puppet, docs/PUPPET_PLAN.md): leans in and is never still (a light bounce in the knees, fists
rolling); every strike winds up by turning away, then whips in with the hips and snaps; hits make his head whip first and
him snarl back; tantrum energy in the hair and jacket, which always lag and flick after him.

**Buoya, the Alien: grabs and beams.** Probe Grab (side H) catches at frame 29 and is +19 after; Ray Gun (H) reaches
the whole stage but misses point blank. Signature: **F F F > side H**, 4 hits, 30 %, a 20-frame window (not all in a row).

**Mayyoue, the Legend: big and heavy.** Biggest body (size 1.1, an easier target) but takes the least knockback.
Rising Curse (side H) hits 4 times on frames 5 to 17. Signature: **F F F > side H**, 8 hits, 31 %, window 9.

**Eshiro, the Otaku: hard hitter.** Second-highest power (1.135, after Kalimiro). Afterimage Elbow (side H) is +8 on hit; Ki Blast (H) flies
1010 px. His POWER does only 6 % up close (the beam misses under 50 px). Signature: **F F F > H**, 4 hits, 30 %,
window 15.

Open questions for the owner: is each style above the one you want? Which fighters should get their own normals
first, so the 14 feel different from the first punch?
