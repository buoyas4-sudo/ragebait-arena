/* Puppet lab (ours): Hsina's 51 painted sheets (~/IPTVORE/backups/ragebait-arena/frames-hsina/, list: hsina-sheets.md)
 * and the game state or move each one feeds. sheets.js reads this table; docs/FRAMES_MAP.md explains it in words.
 * A source is a sheet of 6 ('hsina-jab' = hsina-jab.png); two sheets make one 12-frame set.
 * Every sheet: one row of 6, figure about 690 px standing = 190 world px in the game, ground line 13 px above the bottom.
 * Options:
 *   moves   move ids from js/roster.js this set draws (hs_p1 ... controllertoss ...). Timing from the move's own ticks:
 *   beats   [wind-up, hit, recovery] frame counts: wind-up frames spread over the ticks before the first hit tick,
 *           hit frames over the hit ticks, recovery frames over the ticks after. hits: [first, last] hit tick for moves
 *           that have no `a` in roster.js (specials), read from their tick() code.
 *   ground  'line' (feet on the sheet's ground line: a painted hop stays a hop) or 'own' (the figure's own lowest point:
 *           for poses in the air, where the fight already moves him up)
 *   anchor  x the fighter stands on: 'cell' (the middle of the frame's cell: the painted step forward stays),
 *           'feet' (the middle of the feet), 'body' (the middle of the figure)
 *   every   ticks per frame for timed sets; loop: plays round and round
 *   solo    frames (from 0) where only the figure itself is kept (stray painted bits dropped: the controller in frame 5)
 *   play    false: shown in the lab page only (no game move yet)
 *   only    keep one frame (its number, from 0)
 */
(function (root) {
  'use strict';
  root.FRAMES_MAP = {
    // ---------------------------------------------------------------- standing and moving
    stand: { src: ['hsina-idle-1'], only: 0, ground: 'own', state: 'idle: ONE drawing, breathing by js/rig.js' },
    shoulderroll: { src: ['hsina-shoulderroll'], every: 8, state: 'idle warm-up fidget (one of three, one every 4-8 s)' },
    neckcrack: { src: ['hsina-neckcrack'], every: 8, state: 'idle warm-up fidget' },
    shadowbox: { src: ['hsina-shadowbox'], every: 8, state: 'idle warm-up fidget' },
    walk: { src: ['hsina-walk-1', 'hsina-walk-2'], step: 14, state: 'run, speed under 4.6 (walk): 12 frames, own step counter' },
    walkback: { src: ['hsina-walkback'], step: 28, state: 'run, moving against his facing (rare: the game turns him first)' },
    runstart: { src: ['hsina-dashstart'], every: 2, state: 'run, first 10 ticks from standing (crouch, push off, burst)' },
    run: { src: ['hsina-sprint'], step: 28, state: 'run, speed 4.6 and up; the run after a dash' },
    skid: { src: ['hsina-skid'], every: 3, state: 'idle right after a run at speed (the slide stop, 18 ticks)' },
    dash: { src: ['hsina-dash'], state: 'dash (double tap): burst 1-3 (3 ticks each); let go: 4-6 (slide stop, 4 ticks each)' },
    turn: { src: ['hsina-turn'], state: 'turn round (turnT, 7 ticks), drawn facing the old way' },
    // ---------------------------------------------------------------- air
    jump: { src: ['hsina-jump', 'hsina-fall'], ground: 'own', anchor: 'body',
      state: 'air by vertical speed: crouch, take-off, rise, top (jump 1-6), fall (fall 1-4); land: the landing squat (fall 5-6)' },
    flip: { src: ['hsina-flip'], ground: 'own', anchor: 'body', state: 'double jump (djumpT 22..1)' },
    dive: { src: ['hsina-dive'], ground: 'own', anchor: 'body', state: 'Ground Pound Tilt (hs_pound): dive 1-2; the hard landing 3-6' },
    wall: { src: ['hsina-wall'], ground: 'own', anchor: 'body', state: 'wall: grab, cling, slide, climb hop, kick-off, fly away' },
    dodge: { src: ['hsina-dodge'], state: 'dodge on the ground (roll and spot), over the dodge ticks' },
    airdodge: { src: ['hsina-airdodge'], ground: 'own', anchor: 'body', state: 'dodge in the air, over the dodge ticks' },
    // ---------------------------------------------------------------- light attack (F): jab string, side, down; air
    jab: { src: ['hsina-jab'], moves: ['hs_p1'], beats: [2, 2, 2], state: 'Ping Jab (light)' },
    hook: { src: ['hsina-hook'], moves: ['hs_p2'], beats: [3, 1, 2], state: 'Lag Hook (light, 2nd hit)' },
    uppercut: { src: ['hsina-uppercut'], moves: ['hs_p3', 'hs_up'], beats: [3, 1, 2], state: 'Rage Uppercut (light, 3rd hit) and Tilt Uppercut' },
    knee: { src: ['hsina-knee'], moves: ['hs_k1'], beats: [2, 2, 2], state: 'Slipper Kick (side light)' },
    roundhouse: { src: ['hsina-roundhouse'], moves: ['hs_k2'], beats: [3, 1, 2], state: 'Pajama Roundhouse (side light, 2nd hit)' },
    sweep: { src: ['hsina-sweep'], moves: ['hs_sweep'], beats: [2, 2, 2], state: 'Couch Sweep (down light)' },
    airpunch: { src: ['hsina-airpunch'], moves: ['hs_ap'], beats: [2, 2, 2], ground: 'own', state: 'Air Spam (light in the air)' },
    flyingkick: { src: ['hsina-flyingkick'], moves: ['hs_ak'], beats: [2, 2, 2], ground: 'own', state: 'Flying Slipper (side light in the air)' },
    stomp: { src: ['hsina-stomp'], moves: ['hs_dair', 'hs_stomp'], beats: [2, 2, 2], ground: 'own', state: 'Spike (down light in the air) and Tantrum Stomp' },
    // ---------------------------------------------------------------- heavy attack (G): neutral, side, down
    risinguppercut: { src: ['hsina-risinguppercut'], moves: ['hs_nsig'], beats: [3, 1, 2], state: 'Uninstall Launcher (heavy)' },
    shoulder: { src: ['hsina-shoulder'], moves: ['hs_ssig'], beats: [3, 2, 1], state: 'Rage Shove (side heavy), tapped' },
    charge: { src: ['hsina-charge-1', 'hsina-charge-2'], moves: ['hs_ssig'], beats: [6, 3, 3],
      state: 'Rage Shove held (charged): wind-up 1-6 (held on 5-6 while charging), release 7-12' },
    hammer: { src: ['hsina-hammer'], moves: ['hs_dsig'], beats: [2, 2, 2], state: 'Trip Sweep (down heavy)' },
    // ---------------------------------------------------------------- specials (H) and power (N)
    controller: { src: ['hsina-controller'], moves: ['controllertoss'], hits: [12, 16], beats: [3, 2, 1], solo: [4],
      state: 'Controller Toss (special): thrown on tick 12; the painted controller in frame 5 hidden' },
    ragecharge: { src: ['hsina-ragecharge'], moves: ['ragedash'], hits: [11, 40], beats: [2, 3, 1], state: 'Rage Dash (side special)' },
    pillow: { src: ['hsina-pillow'], moves: ['pillowpop'], hits: [5, 17], beats: [1, 3, 2], ground: 'own', state: 'Pillow Pop (up special, recovery)' },
    keyboard: { src: ['hsina-keyboard-1', 'hsina-keyboard-2'], moves: ['keyboardsmash'], hits: [20, 26], beats: [7, 2, 3],
      state: 'KEYBOARD SMASH (power): lift 1-7, smash on tick 20' },
    scream: { src: ['hsina-scream-1', 'hsina-scream-2'], moves: ['ragescream'], hits: [16, 62], beats: [6, 4, 2],
      state: 'MAX: RAGE QUIT SCREAM: build 1-6, the scream 7-10 while the beam lasts' },
    // ---------------------------------------------------------------- getting hit, knockout, the end
    hitface: { src: ['hsina-hitface'], state: 'hitstun, light hit (knockback under 6.5): over the hitstun, facing the hitter' },
    hitbody: { src: ['hsina-hitbody'], state: 'hitstun, hard hit (knockback 6.5 to 9): over the hitstun; also held' },
    launched: { src: ['hsina-launched'], ground: 'own', anchor: 'body', state: 'hitstun, launched (knockback 9 and up): 1-3 flung backward, 4-5 flung forward' },
    tumble: { src: ['hsina-tumble'], ground: 'own', anchor: 'body', every: 4, loop: true, state: 'still flying after the launch; the final knockout' },
    crash: { src: ['hsina-crash'], ground: 'own', anchor: 'body', every: 4, state: 'hits the floor while launched: crash, bounce, lying flat' },
    getup: { src: ['hsina-getup'], every: 4, state: 'after the crash, until he moves (any input cuts it)' },
    victory: { src: ['hsina-victory'], every: 9, state: 'victory (winner)' },
    // ---------------------------------------------------------------- no game move yet: lab page only
    guard: { src: ['hsina-guard'], play: false, every: 8, state: 'none yet: guard (combat design plan)' },
    grab: { src: ['hsina-grab'], play: false, every: 7, state: 'none yet: grab and throw (combat design plan)' },
    grabbed: { src: ['hsina-grabbed'], play: false, every: 7, ground: 'own', state: 'none yet: grabbed and thrown (combat design plan)' },
    taunt: { src: ['hsina-taunt'], play: false, every: 9, state: 'none yet: taunt (no taunt key in the game)' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
