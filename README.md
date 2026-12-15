# Ragebait Arena

A 2.5D platform fighter that runs in the browser (HTML5 canvas, no install). There are **14 fighters** and **7 maps**. You can play solo against the CPU, with friends on one keyboard (1 vs 1, 2 vs 2 or Battle Royale), or **online** with a room code. Each fighter has three stocks: knock your opponents off the stage to win.

**Play it:** https://buoyas4-sudo.itch.io/ragebait-arena

## Run it locally
**Easiest:** double-click **`Play.bat`**. It starts a small local server and opens the game in your browser.

Manual way: run `python -m http.server 8765` in this folder, then open http://localhost:8765. The game needs to be served over `http://`, because it cuts the sprite sheets into frames at load time.

## Game modes
| Title screen | Mode |
|---|---|
| **SOLO** `[1]` | You against a CPU |
| **LOCAL** `[Enter]` | 2 players on one keyboard |
| **2 VS 2** `[2]` | P1 + partner (P2 or a CPU) against two CPUs |
| **ROYALE** `[3]` | Everyone for themselves, 2 to 8 fighters (↑/↓ on the select screen) |
| **ONLINE** `[O]` | Play with friends over the internet |

On character select, **P1** uses A/D to choose, F to confirm and G to go back. **P2** uses ←/→ to choose, K to confirm and L to go back. **Enter** readies both players. **Q / E** change the map.

## Online play
- **Host** a room (`H` 1 vs 1, `T` 2 vs 2, `R` Royale for up to 6), give your friends the 5-letter room code, and they **join** with `J`. A room can have a name and a password, and CPUs can fill the empty slots.
- The browsers connect directly to each other (WebRTC, through PeerJS). When a direct link is blocked by a router, a backup relay carries the moves.
- The netcode is delay-based **lockstep**. The simulation is fully deterministic, so every computer runs the exact same fight from the players' buttons. The input delay is picked from the measured ping when the match starts.
- In online matches, hits freeze the game only briefly (3 frames, 5 for heavy hits, 8 for POWER/MAX), so a hit never looks like lag.
- All players need the **same version**. After an update, press **Ctrl+F5** on the game page. An older copy refuses to connect.

## Controls (default keys, change them with KEYS `[K]`)
| | P1 | P2 (numpad alternative) |
|---|---|---|
| Move / jump (2 air jumps) / drop & fast-fall | A D / W / S | ← → / ↑ / ↓ |
| Light / heavy | F / G | K / L (Num 4 / 5) |
| Alternate light / heavy keys | V / B | , / . (Num 1 / 2) |
| **Ability 1** (specials, no meter) | H (neutral) · A/D+H (side) · W+H (up = recovery) | ; (Num 6) · ←/→+; · ↑+; |
| **Ability 2** (POWER, 1 bar) | N | / (Num 3) |
| ↓ + Ability 2 (**MAX**, 2 bars) | S+N | ↓+/ |
| Dodge (directional in the air) | Left Shift or Q | Right Shift (Num 0) |

A **keyboard + mouse** layout is also available in the KEYS menu.

Esc or P = pause · M = mute · V = effects HIGH / LOW (title or pause) · R = reduced screen shake (title or pause) · I = how to play · ` = hitbox debug view

On a slow computer the game switches the effects to LOW by itself, then lowers the resolution if it is still slow. Choosing HIGH in the pause menu undoes both.

### Movement
- **3 jumps:** a ground jump plus 2 air jumps. Hold ↓ in the air to fast-fall.
- **Dash:** double-tap ← or → on the ground for a burst, then keep holding to run faster.
- **Walls:**
  - **Auto-cling:** touch a wall in the air and you grab it (hold away to let go). Every wall touch refreshes your jumps, recovery and air dodge.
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

### Attacks
Choose neutral (no horizontal direction), side, or down as you press attack. Down takes priority over side.

| Input | Grounded | Airborne |
|---|---|---|
| Neutral light | Quick jab | Chop / hammer fist |
| Side light | Kick or knee | Flying side kick or flying knee |
| Down light | Low sweep | Downward heel or rake |
| Neutral heavy | Rising signature (launches upward) | Recovery |
| Side heavy | Travelling signature | Recovery, facing the chosen side |
| Down heavy | Low signature | Diving ground pound |

- Ground signatures can charge for up to 40 extra ticks before they release automatically. Charging increases damage and launch force.
- A connected normal can cancel into Ability 1 or a meter attack.
- Directional lights can be buffered during recovery to link attacks into combos.
- **POWER meter:** 2 bars. Dealing hits fills it faster than taking them. POWER costs 1 bar and MAX costs both.

## Roster (14 fighters)
| Fighter | Ability 1 (neutral · side · up) | POWER (1 bar) | MAX (2 bars) |
|---|---|---|---|
| **Ramo** The Crocodile | Croc Chomp · Tooth Tap · Death Roll | Feeding Frenzy | Apex Predator |
| **Abdo** The Tiger | Tiger Pounce · Tiger Dash · Tiger Leap | Tiger Rush | Eye of the Tiger |
| **Zoubir** Triceps | Poker Card · All-In Elbow · Ace Up My Sleeve | Royal Ace | Full House |
| **Rikky** The Big Nose | Nose Ram · Hot Pan · Sneeze Rocket | Chef's Special | The Big Sniff |
| **Kalimiro** The Pocket Baller | Chest Pass · Crossover · Rim Rocket | Alley-Oop | Buzzer Beater |
| **Rouge** Small But Swole | Cloud Ball · Vape Blast · Vape Rocket | Smoke Screen | Cloud Nine |
| **Masteri** The Troll | Whisky Smash · Yap Yap · Handbrake Hop | Road Trip | Nightclub |
| **Bishop** The Builder | Brick Toss · Sledgehammer · Pitchfork Vault | Wrecking Ball | Hay Drop |
| **Eshiro** The Otaku | Ki Blast · Afterimage Elbow · Flying Knee | Kame-HAHA Wave | Super Saiyan (5 s of +50% speed and damage) |
| **Razzor** The Gym Rat | Dumbbell Toss · Pre-Workout Rush · Pull-Up Pop | Deadlift Slam | Plate Storm |
| **Jokafi** Fantôme Fantomatique | Ecto Orb · Phase Dash · Haunt Rise | Spirit Swarm | Spirit Inferno |
| **Hsina** The Toxic Kid | Controller Toss · Rage Dash · Pillow Pop | Keyboard Smash | Rage Quit Scream |
| **Buoya** The Alien | Ray Gun · Probe Grab · Tractor Beam Lift | UFO Abduction | Cosmic Telekinesis |
| **Mayyoue** The Legend | Buster Hyena · Rising Curse · Maple Uppercut | Curse Quake | Domain Expansion |

## Maps
| Small maps (1 vs 1, 2 vs 2) | Big maps (Royale) |
|---|---|
| Marrakech Rooftop · Tanger · Meknes · Ifrane | Marrakech Rooftop · Chefchaouen · Fes · Merzouga |

Each map is drawn in layers (sky, town, props and floor) that move at different depths for a 2.5D look. The pictures are in `assets/stage/maps/`.

## Art
The fighters are frame-by-frame sprite animation, drawn with ChatGPT image generation from photos of the real people. Each fighter has 11 sheets of 6 frames in `assets/fighters/<id>/`:

idle · walk · run · air · punch · kick · special · hurt · combo · jump · wall

At load time the game cuts each sheet into frames, anchors every frame at the feet and scales all sheets to match. `head.png` is the HUD and select-screen portrait, and the victory cards are in `assets/victory/`. The original photos and raw sheets are in `assets/reference/`.

To add a fighter, follow `.claude/skills/new-character/SKILL.md`. Run `node tools/check-character.js <id>` to list anything still missing.

## Build for itch.io
1. Change the `?v=` tag on the script tags in `index.html` so browsers load the new files.
2. Run `bash tools/build.sh`. It writes `dist/ragebait-arena-web.zip`, which holds only the files the game uses.
3. Upload that zip to itch.io as an HTML game.

The `dist/` folder is not in this repository, because the zip is over GitHub's 100 MB file limit.

## Tests
```
node tests/sim-test.js     # movement, moves, stocks, victories and a full bot match for every fighter
node tests/net-test.js     # two online copies over a fake laggy network stay identical frame for frame
node tests/modes-test.js   # 2 vs 2 and Battle Royale matches finish with one team standing
node tests/maps-test.js    # every map plays to a winner and fighters spawn on solid ground
```

## Files
| File | What it does |
|---|---|
| `js/core.js` | Fight simulation: fixed 60 Hz, deterministic, no DOM |
| `js/roster.js` | The fighters' moves and effects |
| `js/main.js` | Game loop, camera, HUD, menus |
| `js/net.js` | Online play |
| `js/rig.js` | Fighter drawing |
| `js/stage.js` | Maps |
| `js/fx.js` | Effects |
| `js/audio.js` | Sound |
| `js/assets.js` | Art loader |
