# Ragebait Arena — Last Table Rooftop

A platform fighter for solo play against the CPU, two players on one keyboard, or two players online. Eight fighters (Ramo, Abdo, Zoubir, Rikky, Kalimiro, Rouge, Masteri and Bishop), three stocks each.

## Launch
**Easiest:** double-click **`Play.bat`**. It starts a small local server and opens the game in your browser.

You can also double-click `index.html` directly. It uses saved frame positions in `assets/frames-meta.js`. Transparent spacing keeps neighboring poses outside each frame.

Manual way: run `python -m http.server 8765` in this folder, then open http://localhost:8765.

## Controls
| | P1 | P2 (numpad alternative) |
|---|---|---|
| Move / jump (2 air jumps) / drop & fast-fall | A D / W / S | ← → / ↑ / ↓ |
| Light / heavy | F / G | K / L (Num 4 / 5) |
| Alternate light / heavy keys | V / B | , / . (Num 1 / 2) |
| **Ability 1** (specials, no meter) | H (neutral) · A/D+H (side) · W+H (up = recovery) | ; (Num 6) · ←/→+; · ↑+; |
| **Ability 2** (POWER, 1 bar) | N | / (Num 3) |
| ↓ + Ability 2 (**MAX**, 2 bars) | S+N | ↓+/ |
| Dodge (directional in the air) | Left Shift or Q | Right Shift (Num 0) |

1 = solo · Enter = local versus / rematch · Esc or P = pause · M = mute · R = reduced shake (title or pause) · ` = hitbox debug view

### Brawlhalla-style movement
- **3 jumps:** a ground jump plus 2 air jumps. Hold ↓ in the air to fast-fall.
- **Dash:** double-tap ← or → on the ground for a burst, then keep holding to run faster.
- **Walls (both sides of the terrace):**
  - **Auto-cling:** touch the wall in the air and you grab it (hold away to let go). Every wall touch refreshes your jumps, recovery and air dodge.
  - **Slide:** slow by default; hold ↓ to slide faster.
  - **Climb jump:** press jump while holding *toward* the wall to hop straight up. Chain them to climb back onto the stage.
  - **Kick-off:** press jump without holding toward the wall to launch away from it.
  - You can attack or dodge straight off the wall.
- **Dodges:**
  - Ground dodge has a 1-second cooldown.
  - Air dodge works once per airtime, with a long cooldown that shortens when you land.
  - **Chase dodge:** landing a hit grants 1–2 dodges that ignore the cooldown.
  - **Gravity cancel:** a dodge in the air with no direction makes you float, and a light or heavy during it uses the ground moveset.
- **DI:** while launched, hold a direction to steer slightly and survive longer.
- **Ground pound:** hold down and press heavy in the air. Keep holding heavy to extend the dive.

### Directional attacks

Choose neutral (no horizontal direction), side, or down as you press attack. Down takes priority over side. Ground signatures can charge for up to 40 extra ticks before they release automatically. Charging increases damage and launch force. Air recovery refreshes on landing or a wall touch.

| Input | Grounded | Airborne |
|---|---|---|
| Neutral light | Quick jab | Chop / hammer fist |
| Side light | Shin tap / knee | Flying side kick / flying knee |
| Down light | Low sweep | Downward heel tap / claw rake |
| Neutral heavy | Rising Flourish / Croc Launcher | Hat Trick / Death Roll recovery |
| Side heavy | Traveling Coat Swirl / Gator Roundhouse | Recovery, facing the chosen side |
| Down heavy | Low Curtain Call / Crocodile Sweep | Diving ground pound |

A connected normal can cancel into Ability 1 or a meter attack. Directional lights can be buffered during recovery to link attacks. A neutral air dodge followed by an attack performs its grounded version.

- **POWER meter:** 2 bars. Dealing hits fills it faster than taking them. Power costs 1 bar, MAX costs both.
- **Feeding Frenzy (Power):** a croc dash. If it connects: grab, three chomps, then a death-roll throw. If it misses, Ramo is wide open.
- **Apex Predator (MAX):** a ripple warns where a giant croc will burst out of the floor under the opponent, then it bites upward. Dodge or move off the ripple to escape.

## Roster (8 fighters, pick on the character select screen)
| Fighter | Style | Ability 1 (neutral / side / up) | Power (1 bar) | MAX (2 bars) |
|---|---|---|---|---|
| **Ramo** the Crocodile | close-range pressure | Croc Chomp / Tooth Tap / Death Roll | Feeding Frenzy | Apex Predator |
| **Abdo** the Tiger | chubby bruiser, slower but hits harder | Tiger Pounce / Laser Eyes / Tiger Leap | Tiger Rush (dash grab, 5 claws, roar) | Eye of the Tiger (screen-long laser) |
| **Zoubir** Triceps | fastest fighter, playing cards | Poker Fan (3 cards) / All-In Elbow / Ace Up My Sleeve | TRICEPS!! (flex slam + shockwaves) | Full House (giant card rain + slam) |
| **Rikky** the Big Nose | nose and cooking | Nose Ram / Hot Pan / Sneeze Rocket | Chef's Special (dishes + soup pot) | The Big Sniff (vacuums you in, then sneezes) |
| **Kalimiro** the Pocket Baller | short and fast, jumps high, smaller target, a bit lighter | Chest Pass / Crossover / Rim Rocket | Alley-Oop (leap + slam dunk) | Buzzer Beater (homing fireball shot) |
| **Rouge** Small But Swole | short bodybuilder, slow but hits hard, hard to launch | Bottle Toss / Foam Spray / Foam Rocket | Smoke Screen (cloud, then lariat) | Last Round (rolling keg) |
| **Masteri** the Troll | talker and troll, mid-range | Beep Beep / Yap Yap / Handbrake Hop | Road Trip (his car speeds across) | Trolled (giant LOL wave) |
| **Bishop** the Builder | sturdy builder, long reach | Brick Toss / Sledgehammer / Pitchfork Vault | Build a Wall | Hay Drop (vintage biplane) |

Character select: **P1** A/D to choose, F to confirm, G to go back. **P2** ←/→ to choose, K to confirm, L to go back. **Enter** readies both. In Solo, the CPU picks at random.
All fighters use ChatGPT sprite sheets in `assets/fighters/<name>/`. The new fighters' fighting moves and effects live in `js/roster.js`.

## Art
The fighters are **frame-by-frame sprite animation drawn by ChatGPT**: 7 sheets per fighter, 6 frames each (84 frames total), in `assets/fighters/<name>/sheet_<set>.png`:

| sheet | frames |
|---|---|
| idle | 1–4 idle loop, 5 turn, 6 landing |
| walk / run | 6-frame cycles |
| air | rise, double jump, fall, dodge, hit, KO |
| punch | Ramo: guard, jab, hook, uppercut, hammer fist, tooth tap |
| kick | chamber, low kick/knee, roundhouse, sweep, flying kick/knee, heel drop/stomp |
| special | Ramo: chomp wind-up, bite, tooth stuck, death roll, frenzy dash, selfie victory |

At load the game cuts each sheet into its frames and anchors every frame at its feet. Each sheet is scaled to match the idle sheet by head size. Every state and move plays its frames: cycles for idle, walk and run, and wind-up then strike for attacks. The croc jaw and tail, projectiles and hit effects are drawn on top.

`head.png` in each fighter folder is the HUD and versus-screen portrait, and the victory cards are in `assets/victory/`. Replace any sheet with a new one (same layout) and reload; no code changes needed. Slicing requires the local server (`http://`). The older cut-out `parts.png` puppet and the built-in drawn fighters remain only as fallbacks.

## Tests
`node tests/sim-test.js` runs the headless simulation checks: movement, platforms, frame timing, recovery limits, all stock losses, both victories, rematch, and a full bot match.

## Files
`js/core.js` simulation (fixed 60 Hz, no DOM) · `js/rig.js` characters · `js/stage.js` rooftop · `js/fx.js` effects · `js/audio.js` synthesized sound · `js/main.js` loop, camera, HUD, screens · `js/assets.js` + `assets/config.js` drop-in art loader.
