# Frame table: all 14 fighters (measured 2026-12-15)

Made by `node docs/feel/frame-table.js` from the live code (js/core.js, js/roster.js); nothing in the game changes.
Frames at 60 per second. Target: ramo standing still 70 px in front (air moves: both in the air).

- **start** = first active frame (a move with start 5 hits on its 5th frame). **active** = frames the box can hit, measured.
- **total** = frames until the fighter can act again on a whiff. **adv** = frames the attacker is free before the target on hit (+ = attacker first).
- **freeze** = hit freeze on hit, offline / online (online caps it at 3 normal, 5 heavy, 8 POWER and MAX).
- **reach** = feet-to-feet distances (px, tested from 30 to 1050 every 20) at which the move hits a standing target; two ranges = a dead zone between them.
- **next** = chain routes in the code (lp/hp/lk/hk). No key sends lp, hp, lk or hk (js/main.js sends light, heavy, a1, a2, dodge), so these routes are dead in play. **F-string** = the route F actually takes.
- **cancel** = on hit, H (special) may cancel it; POWER / MAX may cancel any normal that hits, if the meter is full.

## RAMO (`ramo`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Jab | F | 4 | 4-6 | 13 | +5 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Hook | F F (string) | 5 | 5-7 | 17 | +3 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Croc Uppercut | F F F (string), down F then F | 6 | 6-10 | 26 | +4 | 6 / 3 | 30-90 |  |  | yes |
| k1 Knee | side F | 4 | 4-7 | 16 | +3 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Tail Whip Roundhouse | side F F (string) | 8 | 8-12 | 28 | +7 | 6 / 3 | 30-110 |  |  | yes |
| up Croc Uppercut | none (hp + up only) | 6 | 6-10 | 26 | +4 | 6 / 3 | 30-90 |  |  | yes |
| sweep Gator Sweep | down F | 7 | 7-11 | 26 | +1 | 6 / 3 | 30-110 |  | p3 | yes |
| ap Hammer Fist | air F | 6 | 6-10 | 22 | +3 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Knee | air side F, air F F | 4 | 4-12 | 22 | +2 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Croc Stomp | none (hk + down in the air only) | 7 | 9-16 | 26 | +5 | 6 / 3 | 30-90 |  |  | no |
| dair Claw Rake | air down F | 5 | 5-9 | 19 | +3 | 3 / 3 | 30-70 |  |  | no |
| pound Croc Stomp | air down G | 7 | 9-16 | 26 | +5 | 6 / 5 | 30-90 |  |  | no |
| nsig Croc Launcher | G | 12 | 12-17 | 38 | +2 | 6 / 5 | 30-90 |  |  | yes |
| ssig Gator Roundhouse | side G | 14 | 14-19 | 41 | +4 | 6 / 5 | 30-190 |  |  | yes |
| dsig Crocodile Sweep | down G | 13 | 13-18 | 40 | +2 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Tooth Tap | 6-9 | 20 | +6 | 4 / 3 | 30-110 |
| heavy | H | Croc Chomp | 23-27 | 88 | +9 | 11 / 5 | 30-150 |
| recover | up H | Death Roll | 6, 13 | 40 | 0 | 2 / 2 | 30-110 |
| super | POWER (N) | FEEDING FRENZY | 20 | 62 | +22 | 5 / 3 | 30-490 |
| max | MAX (down N) | MAX: APEX PREDATOR | 34 | 76 | +2 | 14 / 8 | 30-930 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## ABDO (`abdo`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Belly Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Paw Swipe | F F (string) | 6 | 6-8 | 18 | +3 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Tiger Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +6 | 6 / 3 | 30-90 |  |  | yes |
| k1 Stubby Kick | side F | 6 | 6-9 | 18 | +3 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Belly Bump Roundhouse | side F F (string) | 9 | 9-13 | 30 | +6 | 6 / 3 | 30-110 |  |  | yes |
| up Roaring Uppercut | none (hp + up only) | 7 | 7-11 | 27 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Tail Sweep | down F | 8 | 8-12 | 28 | +1 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Claw | air F | 6 | 6-10 | 21 | +4 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Cannonball Kick | air side F, air F F | 6 | 6-14 | 23 | +5 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Belly Flop | none (hk + down in the air only) | 8 | 10-17 | 26 | +8 | 6 / 3 | 30-90 |  |  | no |
| dair Belly Drop | air down F | 5 | 5-9 | 19 | +4 | 3 / 3 | 30-70 |  |  | no |
| pound Belly Flop Pound | air down G | 8 | 10-17 | 26 | +8 | 6 / 5 | 30-90 |  |  | no |
| nsig Tiger Roar Launcher | G | 13 | 13-18 | 39 | +5 | 6 / 5 | 30-90 |  |  | yes |
| ssig Rolling Belly Bump | side G | 15 | 15-20 | 42 | +7 | 6 / 5 | 30-190 |  |  | yes |
| dsig Big Cat Sweep | down G | 14 | 14-19 | 41 | +4 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Tiger Dash | 10-16 | 44 | 0 | 8 / 3 | 30-310 |
| heavy | H | Tiger Pounce | 17-22 | 44 | +4 | 9 / 5 | 30-450 |
| recover | up H | Tiger Leap | 5-6 | 40 | 0 | 5 / 3 | 30-90 |
| super | POWER (N) | TIGER RUSH | 17, 24 | 60 | +25 | 4 / 3 | 30-470 |
| max | MAX (down N) | MAX: EYE OF THE TIGER | 20, 25, 30, 35, 40, 45, 50, 55, 61 | 80 | +25 | 2 / 2 | 30-1050 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## ZOUBIR (`zoubir`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Quick Jab | F | 3 | 3-5 | 13 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Triceps Hook | F F (string) | 4 | 4-6 | 16 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Flex Uppercut | F F F (string), down F then F | 6 | 6-9 | 26 | +6 | 6 / 3 | 30-90 |  |  | yes |
| k1 Snap Kick | side F | 4 | 4-7 | 16 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Roundhouse | side F F (string) | 7 | 7-11 | 28 | +7 | 6 / 3 | 30-110 |  |  | yes |
| up Pump Uppercut | none (hp + up only) | 5 | 5-9 | 25 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Leg Sweep | down F | 6 | 6-10 | 26 | +1 | 3 / 3 | 30-130 |  | p3 | yes |
| ap Elbow Drop | air F | 4 | 4-8 | 21 | +2 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Knee | air side F, air F F | 4 | 4-12 | 23 | +4 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Stomp | none (hk + down in the air only) | 6 | 8-15 | 26 | +7 | 6 / 3 | 30-90 |  |  | no |
| dair Spike Elbow | air down F | 5 | 5-9 | 19 | +5 | 3 / 3 | 30-70 |  |  | no |
| pound Gym Slam | air down G | 6 | 8-15 | 26 | +7 | 6 / 5 | 30-90 |  |  | no |
| nsig Bicep Curl Launcher | G | 11 | 11-16 | 37 | +5 | 6 / 5 | 30-90 |  |  | yes |
| ssig Triceps Lariat | side G | 13 | 13-18 | 40 | +8 | 6 / 5 | 30-190 |  |  | yes |
| dsig Deadlift Sweep | down G | 12 | 12-17 | 39 | +5 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | All-In Elbow | 11-18 | 45 | 0 | 8 / 5 | 30-270 |
| heavy | H | Poker Card | 12-15 | 30 | +4 | 5 / 3 | 30-590 |
| recover | up H | Ace Up My Sleeve | 5, 11 | 40 | 0 | 2 / 2 | 30-70 |
| super | POWER (N) | ROYAL ACE | 16-20 | 50 | +1 | 12 / 8 | 30-1050 |
| max | MAX (down N) | MAX: FULL HOUSE | 31-66 | 88 | 0 | 4 / 4 | 30-710 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## RIKKY (`rikky`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Spoon Jab | F | 4 | 4-6 | 14 | +4 | 3 / 3 | 30-110 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Ladle Hook | F F (string) | 5 | 5-7 | 17 | +3 | 3 / 3 | 30-110 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Rolling Pin Uppercut | F F F (string), down F then F | 7 | 7-10 | 27 | +4 | 6 / 3 | 30-110 |  |  | yes |
| k1 Kitchen Kick | side F | 5 | 5-8 | 17 | +3 | 3 / 3 | 30-110 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Spin Kick | side F F (string) | 8 | 8-12 | 29 | +5 | 6 / 3 | 30-130 |  |  | yes |
| up Nose Uppercut | none (hp + up only) | 6 | 6-10 | 26 | +3 | 6 / 3 | 30-90 |  |  | yes |
| sweep Slippery Sweep | down F | 7 | 7-11 | 27 | 0 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Spatula | air F | 5 | 5-9 | 21 | +2 | 3 / 3 | 30-110 | lk>ak hk>ak | ak | yes |
| ak Flying Kick | air side F, air F F | 5 | 5-13 | 23 | +3 | 6 / 3 | 30-110 |  | ap | yes |
| stomp Stomp | none (hk + down in the air only) | 7 | 9-16 | 26 | +6 | 6 / 3 | 30-90 |  |  | no |
| dair Spoon Spike | air down F | 5 | 5-9 | 19 | +4 | 3 / 3 | 30-70 |  |  | no |
| pound Pancake Pound | air down G | 7 | 9-16 | 26 | +6 | 6 / 5 | 30-90 |  |  | no |
| nsig Nose Launcher | G | 12 | 12-17 | 38 | +3 | 6 / 5 | 30-90 |  |  | yes |
| ssig Big Nose Charge | side G | 14 | 14-19 | 41 | +5 | 6 / 5 | 30-190 |  |  | yes |
| dsig Grease Slide | down G | 13 | 13-18 | 40 | +2 | 6 / 5 | 30-150 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Hot Pan | 7-13 | 27 | +8 | 8 / 3 | 30-150 |
| heavy | H | Nose Ram | 12-20 | 36 | +8 | 10 / 5 | 30-210 |
| recover | up H | Sneeze Rocket | 5-6 | 40 | 0 | 5 / 3 | 30-90 |
| super | POWER (N) | CHEF'S SPECIAL | 12-78 | 66 | +45 | 5 / 5 | 30-1050 |
| max | MAX (down N) | MAX: THE BIG SNIFF | 26 | 56 | +22 | 17 / 8 | 30-750 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## KALIMIRO (`kalimiro`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Quick Jab | F | 3 | 3-5 | 13 | +5 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Elbow Screen | F F (string) | 4 | 4-6 | 16 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Rising Uppercut | F F F (string), down F then F | 6 | 6-9 | 26 | +8 | 6 / 3 | 30-90 |  |  | yes |
| k1 Low Kick | side F | 4 | 4-7 | 16 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Spin Move Kick | side F F (string) | 7 | 7-11 | 28 | +9 | 6 / 3 | 30-110 |  |  | yes |
| up Block Shot | none (hp + up only) | 5 | 5-9 | 25 | +7 | 3 / 3 | 30-90 |  |  | yes |
| sweep Ankle Breaker | down F | 6 | 6-10 | 26 | +2 | 3 / 3 | 30-110 |  | p3 | yes |
| ap Air Chop | air F | 4 | 4-8 | 21 | +3 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Fast-Break Knee | air side F, air F F | 4 | 4-12 | 23 | +5 | 3 / 3 | 30-90 |  | ap | yes |
| stomp Rebound Stomp | none (hk + down in the air only) | 6 | 8-15 | 26 | +8 | 6 / 3 | 30-90 |  |  | no |
| dair Spike | air down F | 5 | 5-9 | 19 | +6 | 3 / 3 | 30-70 |  |  | no |
| pound Slam Down | air down G | 6 | 8-15 | 26 | +8 | 6 / 5 | 30-90 |  |  | no |
| nsig Skyhook Launcher | G | 11 | 11-16 | 37 | +7 | 6 / 5 | 30-90 |  |  | yes |
| ssig Driving Layup | side G | 13 | 13-18 | 40 | +11 | 6 / 5 | 30-170 |  |  | yes |
| dsig Low Post Sweep | down G | 12 | 12-17 | 39 | +7 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Crossover | 7-13 | 32 | 0 | 7 / 3 | 30-210 |
| heavy | H | Chest Pass | 12-15 | 30 | +8 | 6 / 3 | 30-870 |
| recover | up H | Rim Rocket | 5-6 | 40 | 0 | 5 / 3 | 30-70 |
| super | POWER (N) | ALLEY-OOP | 47 | 65 | +25 | 12 / 8 | 30-90 |
| max | MAX (down N) | MAX: BUZZER BEATER | 25 | 72 | +4 | 17 / 8 | 30-1050 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## ROUGE (`rouge`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Short Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Swole Hook | F F (string) | 6 | 6-8 | 18 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Rocket Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +7 | 6 / 3 | 30-90 |  |  | yes |
| k1 Shin Kick | side F | 6 | 6-9 | 18 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Heavy Roundhouse | side F F (string) | 9 | 9-13 | 30 | +8 | 6 / 3 | 30-110 |  |  | yes |
| up Bicep Launcher | none (hp + up only) | 7 | 7-11 | 27 | +6 | 6 / 3 | 30-90 |  |  | yes |
| sweep Low Sweep | down F | 8 | 8-12 | 28 | +2 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Hammer | air F | 6 | 6-10 | 21 | +5 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Knee | air side F, air F F | 6 | 6-14 | 23 | +6 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Keg Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +9 | 6 / 3 | 30-90 |  |  | no |
| dair Elbow Drop | air down F | 5 | 5-9 | 19 | +5 | 3 / 3 | 30-70 |  |  | no |
| pound Body Slam | air down G | 8 | 10-17 | 26 | +9 | 6 / 5 | 30-90 |  |  | no |
| nsig Flex Launcher | G | 13 | 13-18 | 39 | +6 | 6 / 5 | 30-90 |  |  | yes |
| ssig Shoulder Charge | side G | 15 | 15-20 | 42 | +9 | 6 / 5 | 30-190 |  |  | yes |
| dsig Bar-Room Sweep | down G | 14 | 14-19 | 41 | +6 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Vape Blast | 12, 16, 20, 24 | 36 | +14 | 2 / 2 | 30-190 |
| heavy | H | Cloud Ball | 11-17 | 32 | +8 | 8 / 3 | 30-750 |
| recover | up H | Vape Rocket | 5-6 | 40 | 0 | 5 / 3 | 30-70 |
| super | POWER (N) | SMOKE SCREEN | 16, 26, 36, 40-46, 56 | 72 | 0 | 2 / 2 | 30-1050 |
| max | MAX (down N) | MAX: CLOUD NINE | 20-27 | 60 | +8 | 17 / 8 | 30-1050 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## MASTERI (`masteri`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Poke | F | 4 | 4-6 | 14 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Slap | F F (string) | 5 | 5-7 | 17 | +3 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Uppercut | F F F (string), down F then F | 7 | 7-10 | 27 | +5 | 6 / 3 | 30-90 |  |  | yes |
| k1 Toe Kick | side F | 5 | 5-8 | 17 | +3 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Lazy Roundhouse | side F F (string) | 8 | 8-12 | 29 | +6 | 6 / 3 | 30-110 |  |  | yes |
| up Keys Uppercut | none (hp + up only) | 6 | 6-10 | 26 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Trip | down F | 7 | 7-11 | 27 | +1 | 3 / 3 | 30-130 |  | p3 | yes |
| ap Air Slap | air F | 5 | 5-9 | 21 | +3 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Drop Kick | air side F, air F F | 5 | 5-13 | 23 | +4 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Stomp | none (hk + down in the air only) | 7 | 9-16 | 26 | +7 | 6 / 3 | 30-90 |  |  | no |
| dair Elbow | air down F | 5 | 5-9 | 19 | +4 | 3 / 3 | 30-70 |  |  | no |
| pound Ground Slam | air down G | 7 | 9-16 | 26 | +7 | 6 / 5 | 30-90 |  |  | no |
| nsig Troll Launcher | G | 12 | 12-17 | 38 | +4 | 6 / 5 | 30-90 |  |  | yes |
| ssig Shoulder Shove | side G | 14 | 14-19 | 41 | +7 | 6 / 5 | 30-190 |  |  | yes |
| dsig Tripwire | down G | 13 | 13-18 | 40 | +4 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Yap Yap | 8-26 | 34 | +3 | 3 / 3 | 30-470 |
| heavy | H | Whisky Smash | 11-16 | 34 | +7 | 9 / 5 | 30-170 |
| recover | up H | Handbrake Hop | 5-6 | 40 | 0 | 5 / 3 | 30-70 |
| super | POWER (N) | ROAD TRIP! | 28-39 | 64 | +3 | 12 / 8 | 30-1050 |
| max | MAX (down N) | MAX: NIGHTCLUB | 31, 41, 51, 61, 71, 81, 89 | 104 | +31 | 3 / 3 | 30-430 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## BISHOP (`bishop`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Work Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Trowel Hook | F F (string) | 6 | 6-8 | 18 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Rising Hammer | F F F (string), down F then F | 8 | 8-11 | 28 | +6 | 6 / 3 | 30-90 |  |  | yes |
| k1 Boot Kick | side F | 6 | 6-9 | 18 | +3 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Steel-Toe Roundhouse | side F F (string) | 9 | 9-13 | 30 | +6 | 6 / 3 | 30-110 |  |  | yes |
| up Scaffold Uppercut | none (hp + up only) | 7 | 7-11 | 27 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Plank Sweep | down F | 8 | 8-12 | 28 | +1 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Chop | air F | 6 | 6-10 | 21 | +4 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Boot | air side F, air F F | 6 | 6-14 | 23 | +5 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Foundation Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +8 | 6 / 3 | 30-90 |  |  | no |
| dair Nail Drop | air down F | 5 | 5-9 | 19 | +4 | 3 / 3 | 30-70 |  |  | no |
| pound Pile Driver | air down G | 8 | 10-17 | 26 | +8 | 6 / 5 | 30-90 |  |  | no |
| nsig Crane Launcher | G | 13 | 13-18 | 39 | +5 | 6 / 5 | 30-90 |  |  | yes |
| ssig Wrecking Shoulder | side G | 15 | 15-20 | 42 | +7 | 6 / 5 | 30-190 |  |  | yes |
| dsig Trench Sweep | down G | 14 | 14-19 | 41 | +4 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Sledgehammer Bonk | - | 46 | - | - | 130-310 |
| heavy | H | Brick Toss | 12-14, 18-23 | 34 | +9 | 6 / 3 | 30-150, 230-590 |
| recover | up H | Pitchfork Vault | 5-6 | 40 | 0 | 5 / 3 | 30-110 |
| super | POWER (N) | WRECKING BALL | 38-41 | 62 | +11 | 12 / 8 | 30-990 |
| max | MAX (down N) | MAX: HAY DROP | 70-102 | 70 | +70 | 5 / 5 | 30-1050 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## RAZZOR (`razzor`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Warm-up Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Curl Hook | F F (string) | 6 | 6-8 | 18 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Bicep Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +7 | 6 / 3 | 30-90 |  |  | yes |
| k1 Leg-Day Kick | side F | 6 | 6-9 | 18 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Squat Roundhouse | side F F (string) | 9 | 9-13 | 30 | +7 | 6 / 3 | 30-110 |  |  | yes |
| up Shrug Uppercut | none (hp + up only) | 7 | 7-11 | 27 | +6 | 6 / 3 | 30-90 |  |  | yes |
| sweep Lunge Sweep | down F | 8 | 8-12 | 28 | +1 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Curl | air F | 6 | 6-10 | 21 | +5 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Calf Raise | air side F, air F F | 6 | 6-14 | 23 | +6 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Box Jump Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +9 | 6 / 3 | 30-90 |  |  | no |
| dair Drop Set | air down F | 5 | 5-9 | 19 | +5 | 3 / 3 | 30-70 |  |  | no |
| pound Plate Drop | air down G | 8 | 10-17 | 26 | +9 | 6 / 5 | 30-90 |  |  | no |
| nsig Clean & Press | G | 13 | 13-18 | 39 | +6 | 6 / 5 | 30-90 |  |  | yes |
| ssig Sled Push | side G | 15 | 15-20 | 42 | +9 | 6 / 5 | 30-190 |  |  | yes |
| dsig Burpee Sweep | down G | 14 | 14-19 | 41 | +5 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Pre-Workout Rush | 13-22 | 42 | +5 | 9 / 5 | 30-210 |
| heavy | H | Dumbbell Toss | 13-19 | 36 | +5 | 8 / 5 | 30-170, 210-550 |
| recover | up H | Pull-Up Pop | 5-6 | 40 | 0 | 5 / 3 | 30-90 |
| super | POWER (N) | DEADLIFT SLAM | 22-24 | 68 | 0 | 12 / 8 | 30-650 |
| max | MAX (down N) | MAX: PLATE STORM | 14-19, 22-27, 30-35, 38-43, 46-57 | 76 | +19 | 5 / 5 | 30-1050 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## JOKAFI (`jokafi`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Cold Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Chill Hook | F F (string) | 6 | 6-8 | 18 | +3 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Spook Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +6 | 6 / 3 | 30-90 |  |  | yes |
| k1 Shade Kick | side F | 6 | 6-9 | 18 | +3 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Specter Roundhouse | side F F (string) | 9 | 9-13 | 30 | +6 | 6 / 3 | 30-110 |  |  | yes |
| up Rising Wail | none (hp + up only) | 7 | 7-11 | 27 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Ghost Trip | down F | 8 | 8-12 | 28 | +1 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Ecto Chop | air F | 6 | 6-10 | 21 | +4 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Phantom Kick | air side F, air F F | 6 | 6-14 | 23 | +5 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Haunted Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +8 | 6 / 3 | 30-90 |  |  | no |
| dair Grave Drop | air down F | 5 | 5-9 | 19 | +4 | 3 / 3 | 30-70 |  |  | no |
| pound Tombstone | air down G | 8 | 10-17 | 26 | +8 | 6 / 5 | 30-90 |  |  | no |
| nsig Boo Launcher | G | 13 | 13-18 | 39 | +5 | 6 / 5 | 30-90 |  |  | yes |
| ssig Poltergeist Push | side G | 15 | 15-20 | 42 | +7 | 6 / 5 | 30-190 |  |  | yes |
| dsig Cold Spot Sweep | down G | 14 | 14-19 | 41 | +4 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Phase Dash | - | 40 | - | - | 130-350 |
| heavy | H | Ecto Orb | 14-21 | 36 | +4 | 8 / 3 | 30-810 |
| recover | up H | Haunt Rise | 5-6 | 40 | 0 | 5 / 3 | 30-90 |
| super | POWER (N) | SPIRIT SWARM | 29-91 | 60 | +17 | 4 / 4 | 30-1010 |
| max | MAX (down N) | MAX: SPIRIT INFERNO | 43 | 78 | +10 | 15 / 8 | 30-670 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## HSINA (`hsina`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Ping Jab | F | 5 | 5-7 | 15 | +5 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Lag Hook | F F (string) | 6 | 6-8 | 18 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Rage Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +7 | 6 / 3 | 30-90 |  |  | yes |
| k1 Slipper Kick | side F | 6 | 6-9 | 18 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Pajama Roundhouse | side F F (string) | 9 | 9-13 | 30 | +8 | 6 / 3 | 30-110 |  |  | yes |
| up Tilt Uppercut | none (hp + up only) | 7 | 7-11 | 27 | +6 | 6 / 3 | 30-90 |  |  | yes |
| sweep Couch Sweep | down F | 8 | 8-12 | 28 | +2 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Spam | air F | 6 | 6-10 | 21 | +5 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Slipper | air side F, air F F | 6 | 6-14 | 23 | +7 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Tantrum Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +10 | 6 / 3 | 30-90 |  |  | no |
| dair Spike | air down F | 5 | 5-9 | 19 | +5 | 3 / 3 | 30-70 |  |  | no |
| pound Ground Pound Tilt | air down G | 8 | 10-17 | 26 | +10 | 6 / 5 | 30-90 |  |  | no |
| nsig Uninstall Launcher | G | 13 | 13-18 | 39 | +7 | 6 / 5 | 30-90 |  |  | yes |
| ssig Rage Shove | side G | 15 | 15-20 | 42 | +10 | 6 / 5 | 30-190 |  |  | yes |
| dsig Trip Sweep | down G | 14 | 14-19 | 41 | +6 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Rage Dash | 11-18 | 46 | 0 | 8 / 5 | 30-410 |
| heavy | H | Controller Toss | 12-16 | 34 | +5 | 7 / 3 | 30-890 |
| recover | up H | Pillow Pop | 5-6 | 40 | 0 | 5 / 3 | 30-110 |
| super | POWER (N) | KEYBOARD SMASH | 20-27 | 64 | 0 | 12 / 8 | 30-790 |
| max | MAX (down N) | MAX: RAGE QUIT SCREAM | 16, 21, 26, 31, 36, 41, 46, 51, 56, 59 | 70 | +37 | 2 / 2 | 30-770 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## BUOYA (`buoya`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Probe Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Antenna Hook | F F (string) | 6 | 6-8 | 18 | +3 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Orbit Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +6 | 6 / 3 | 30-90 |  |  | yes |
| k1 Moon Kick | side F | 6 | 6-9 | 18 | +3 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Crater Roundhouse | side F F (string) | 9 | 9-13 | 30 | +6 | 6 / 3 | 30-110 |  |  | yes |
| up Liftoff Uppercut | none (hp + up only) | 7 | 7-11 | 27 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Crop Circle Sweep | down F | 8 | 8-12 | 28 | +1 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Zero-G Chop | air F | 6 | 6-10 | 21 | +4 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Comet Kick | air side F, air F F | 6 | 6-14 | 23 | +5 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Meteor Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +8 | 6 / 3 | 30-90 |  |  | no |
| dair Re-entry | air down F | 5 | 5-9 | 19 | +4 | 3 / 3 | 30-70 |  |  | no |
| pound Crash Landing | air down G | 8 | 10-17 | 26 | +8 | 6 / 5 | 30-90 |  |  | no |
| nsig Beam Me Up | G | 13 | 13-18 | 39 | +5 | 6 / 5 | 30-90 |  |  | yes |
| ssig Warp Shove | side G | 15 | 15-20 | 42 | +7 | 6 / 5 | 30-190 |  |  | yes |
| dsig Gravity Sweep | down G | 14 | 14-19 | 41 | +4 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Probe Grab | 29 | 36 | +19 | 10 / 5 | 30-250 |
| heavy | H | Ray Gun | 12-14 | 34 | +3 | 7 / 3 | 50-1050 |
| recover | up H | Tractor Beam Lift | 5-6 | 40 | 0 | 5 / 3 | 30-90 |
| super | POWER (N) | UFO ABDUCTION | 33, 42, 51, 60, 69, 81 | 56 | +65 | 3 / 3 | 30-1050 |
| max | MAX (down N) | MAX: COSMIC TELEKINESIS | 16, 21, 26, 31, 36, 41, 46, 51, 56, 59 | 70 | +33 | 2 / 2 | 30-770 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## MAYYOUE (`mayyoue`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Legend Jab | F | 5 | 5-7 | 15 | +4 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Moose Hook | F F (string) | 6 | 6-8 | 18 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Timber Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +6 | 6 / 3 | 30-90 |  |  | yes |
| k1 Snowboot Kick | side F | 6 | 6-9 | 18 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Rockies Roundhouse | side F F (string) | 9 | 9-13 | 30 | +7 | 6 / 3 | 30-110 |  |  | yes |
| up Northern Uppercut | none (hp + up only) | 7 | 7-11 | 27 | +5 | 6 / 3 | 30-90 |  |  | yes |
| sweep Ice Rink Sweep | down F | 8 | 8-12 | 28 | +1 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Blizzard Chop | air F | 6 | 6-10 | 21 | +4 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Avalanche Kick | air side F, air F F | 6 | 6-14 | 23 | +6 | 6 / 3 | 30-110 |  | ap | yes |
| stomp Glacier Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +8 | 6 / 3 | 30-90 |  |  | no |
| dair Icefall | air down F | 5 | 5-9 | 19 | +5 | 3 / 3 | 30-70 |  |  | no |
| pound Permafrost Pound | air down G | 8 | 10-17 | 26 | +8 | 6 / 5 | 30-90 |  |  | no |
| nsig Maple Launcher | G | 13 | 13-18 | 39 | +5 | 6 / 5 | 30-90 |  |  | yes |
| ssig Hockey Check | side G | 15 | 15-20 | 42 | +8 | 6 / 5 | 30-190 |  |  | yes |
| dsig Slapshot Sweep | down G | 14 | 14-19 | 41 | +4 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Rising Curse | 5, 9, 13, 17 | 44 | +7 | 3 / 3 | 30-170 |
| heavy | H | Buster Hyena | 14, 17 | 46 | +6 | 6 / 3 | 30-410 |
| recover | up H | Maple Uppercut | 5-6 | 40 | 0 | 5 / 3 | 30-90 |
| super | POWER (N) | CURSE QUAKE | 20 | 66 | 0 | 10 / 8 | 30-510 |
| max | MAX (down N) | MAX: DOMAIN EXPANSION | 43, 49, 55, 61, 67, 73, 79, 85, 93 | 108 | +32 | 3 / 3 | 30-530 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

## ESHIRO (`eshiro`)

| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |
|---|---|---|---|---|---|---|---|---|---|---|
| p1 Anime Jab | F | 5 | 5-7 | 15 | +5 | 3 / 3 | 30-90 | lp>p2 hp>p3 lk>k1 hk>k2 | p2 | yes |
| p2 Filler-Arc Hook | F F (string) | 6 | 6-8 | 18 | +4 | 3 / 3 | 30-90 | hp>p3 lk>k1 hk>k2 | p3 | yes |
| p3 Power-Level Uppercut | F F F (string), down F then F | 8 | 8-11 | 28 | +8 | 6 / 3 | 30-90 |  |  | yes |
| k1 Front Kick | side F | 6 | 6-9 | 18 | +4 | 3 / 3 | 30-90 | lk>k1 hk>k2 lp>p2 hp>p3 | k2 | yes |
| k2 Tournament Roundhouse | side F F (string) | 9 | 9-13 | 30 | +9 | 6 / 3 | 30-110 |  |  | yes |
| up Rising Dragon | none (hp + up only) | 7 | 7-11 | 27 | +7 | 6 / 3 | 30-90 |  |  | yes |
| sweep Low Sweep | down F | 8 | 8-12 | 28 | +3 | 6 / 3 | 30-130 |  | p3 | yes |
| ap Air Palm | air F | 6 | 6-10 | 21 | +6 | 3 / 3 | 30-90 | lk>ak hk>ak | ak | yes |
| ak Flying Kick | air side F, air F F | 6 | 6-14 | 23 | +7 | 6 / 3 | 30-90 |  | ap | yes |
| stomp Meteor Stomp | none (hk + down in the air only) | 8 | 10-17 | 26 | +10 | 6 / 3 | 30-90 |  |  | no |
| dair Spike Drop | air down F | 5 | 5-9 | 19 | +6 | 3 / 3 | 30-70 |  |  | no |
| pound Crater Slam | air down G | 8 | 10-17 | 26 | +10 | 6 / 5 | 30-90 |  |  | no |
| nsig Ki Launcher | G | 13 | 13-18 | 39 | +8 | 6 / 5 | 30-90 |  |  | yes |
| ssig Afterimage Dash | side G | 15 | 15-20 | 42 | +11 | 6 / 5 | 30-190 |  |  | yes |
| dsig Sweep Combo | down G | 14 | 14-19 | 41 | +7 | 6 / 5 | 30-130 |  |  | yes |

| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |
|---|---|---|---|---|---|---|---|
| light | side H | Afterimage Elbow | 11-18 | 36 | +8 | 8 / 3 | 30-210 |
| heavy | H | Ki Blast | 14-17 | 36 | +4 | 7 / 3 | 30-1010 |
| recover | up H | Flying Knee | 5-6 | 40 | 0 | 5 / 3 | 30-110 |
| super | POWER (N) | KAME-HAHA WAVE | 31, 35 | 70 | 0 | 3 / 3 | 50-950 |
| max | MAX (down N) | MAX: SUPER SAIYAN | 30-34 | 43 | +23 | 8 / 8 | 30-150 |

F-string replay (press F every N frames, still target; hits / moves): F F F 3f 3/3, 5f 3/3, 7f 3/3, 9f 3/3, 11f 3/3. side F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2. down F F 3f 2/2, 5f 2/2, 7f 2/2, 9f 2/2, 11f 2/2.

