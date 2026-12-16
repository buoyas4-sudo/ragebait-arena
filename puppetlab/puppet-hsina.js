/* Hsina as a puppet (ours; puppet lab step 1: grey blocks). Body sizes, poses and clips.
 * Poses are table numbers: degrees, and px of a 190 px tall body (the channels are listed in puppet.js, CH). A pose
 * can start from another one (base) and change a few numbers. Clips say when (a tick, or the move's own numbers:
 * start, hit, hitEnd, end, with +/- ticks), which pose, and how (EASE in puppet.js). Key poses are traced from his
 * drawings with the lab's trace view, then given the wind-up, the snap and the settle the drawings cannot show.
 * How Hsina moves (docs/FIGHTING_STYLES.md): rage rushdown; leans in, never still, fast snaps, tantrum energy.
 */
(function (root) {
  'use strict';
  root.PUPPET.define('hsina', {
    // ---------------------------------------------------------------- body (measured on idle drawing 0)
    dims: {
      hip: 14, chest: 44, neck: 6, headC: 13.7, headR: 18.5, // pelvis -> waist -> neck base -> head pivot -> head centre
      hairK: 0.75,                                          // head B (owner's pick, 16 Dec): head x0.9, forehead -30 %, hair 75 %
      shoW: 29, shoDrop: 7, shoFwd: -3, hipW: 15, mid: 30,  // shoulder and hip spread at the 3/4 view; mid = turning point
      upper: 30, fore: 27, thigh: 27, shin: 27, ankle: 13, heel: 7, toe: 17,
      upperR0: 10.5, upperR1: 9, foreR0: 9, foreR1: 7.5,    // puffer sleeves
      thighR0: 13, thighR1: 11.5, shinR0: 11.5, shinR1: 10, // baggy pyjama trousers
      jacket: 9,                                            // the jacket hangs this far below the waist
    },
    look: {
      hair: [ // springs: top tuft, back mass, nape curls
        { k: 0.11, damp: 0.83, gain: 4.2, drag: 0.45, lim: 12 },
        { k: 0.08, damp: 0.86, gain: 2.4, drag: 0.3, lim: 8 },
        { k: 0.14, damp: 0.8, gain: 4.5, drag: 0.5, lim: 10 },
      ],
      hem: { k: 0.13, damp: 0.8, gain: 2.0, drag: 0.6, lim: 7 },
      lean: 2.2, leanMax: 7, // degrees of lean per px/tick of speed change
    },

    // ---------------------------------------------------------------- poses
    poses: {
      guard: { // traced on idle drawing 0: fists up, lead fist toward the camera, rear foot turned out
        px: 4.7, py: -62, hip: 2.9, chest: 0.2, head: 5.5,
        uaL: 155.5, faL: -178, sL: 0.45, hL: 1, zL: 1,
        uaR: 200, faR: -126, sR: 1.06, hR: 0,
        fxL: 22.6, dirL: 1, fxR: -24.3, dirR: -1,
      },
      // Motion is designed fresh, not copied from the 6 drawings per move (owner, 16 Dec): a real wind-up, the body
      // twisting into the hit, a follow-through and a settle. Only each move's length, hit ticks and box are fixed.
      // ---- Ping Jab (15 ticks, hits 5-7): chin tucks and the lead shoulder cocks back, then the hips and shoulders
      // whip forward and the fist snaps out stretched; it recoils past the guard and settles.
      jabLoad: { // turned away (side view), dipped, chin tucked, lead fist drawn back to the cheek
        base: 'guard', px: 6, py: -59, hip: -4, chest: -6, head: 12, tw: 34, htw: 14,
        uaL: 176, faL: -172, sL: 0.5, uaR: 210, faR: -135, face: 1,
      },
      jabSnap: {
        base: 'guard', px: 0, py: -60, hip: 4, chest: 0, head: 0, tw: 4, htw: -12,
        uaL: 90, faL: 0, sL: 0.92, hL: 0, zL: 1, uaR: 196, faR: -140, sR: 0.9,
        fxL: 32, fxR: -24, face: 1,
      },
      jabOut: { base: 'jabSnap', sL: 0.84, hip: 5 },
      jabRecoil: { base: 'guard', px: 3, py: -61, hip: -1, chest: -2, head: 9, tw: 14, uaL: 168, faL: -172, sL: 0.5, face: 1 }, // the fist back at the cheek, a touch past the guard
      // ---- Slipper Kick (18 ticks, hits 6-9): weight rocks back, knee chambers high, the rear arm swings back as a
      // counterweight; the shin snaps out with the hips thrusting; it re-chambers and steps down.
      kickLoad: {
        base: 'guard', px: 0, py: -63, hip: -6, chest: -6, head: 14, htw: 10,
        plL: 0, thL: 70, shL: 115, ftL: 30, zK: 1, fxR: -6, dirR: 1,
        uaL: 165, faL: -175, sL: 0.5, uaR: 210, faR: -120, face: 1,
      },
      kickChamber: { base: 'kickLoad', py: -65, hip: -12, chest: -4, thL: 98, shL: 135, ftL: 25, uaR: 230, faR: -60 },
      kickSnap: {
        base: 'guard', px: -8, py: -66, hip: -16, chest: 2, head: 16, tw: 6, htw: -14,
        plL: 0, thL: 122, shL: -4, ftL: 8, zK: 1, fxR: -12, dirR: 1,
        uaL: 140, faL: -170, sL: 0.6, hL: 0, zL: 1, uaR: 240, faR: -30, sR: 1, hR: 0, face: 3,
      },
      kickOut: { base: 'kickSnap', thL: 119, shL: 2, hip: -14, face: 1 },
      kickRecoil: { base: 'kickChamber', thL: 92, shL: 120, uaR: 215, faR: -100 },
      kickStep: { base: 'guard', plL: 1, fxL: 27, fyL: 5, hip: 6, chest: 2, fxR: -18, dirR: 1, face: 1 },
      // ---- jump: an explosive push-off, the knee drives, a tuck that rolls forward, then he opens up to land
      airTakeoff: {
        base: 'guard', px: 4, py: -72, hip: 8, chest: 2, head: 4, sq: 1.08,
        plL: 0, thL: 168, shL: 8, ftL: 55, plR: 0, thR: 200, shR: 14, ftR: 55, dirR: 1,
        uaL: 120, faL: -110, sL: 0.9, uaR: 150, faR: -110, face: 1,
      },
      airRise: {
        base: 'guard', px: 6, py: -68, hip: 10, chest: 2, head: 2,
        plL: 0, thL: 112, shL: 95, ftL: 25, plR: 0, thR: 195, shR: 40, ftR: 40, dirR: 1,
        uaL: 135, faL: -150, sL: 0.7, hL: 0, uaR: 180, faR: -130, face: 1,
      },
      airApex: {
        base: 'guard', px: 2, py: -44, rot: 8, hip: 16, chest: 8, head: -6,
        plL: 0, thL: 92, shL: 135, ftL: 25, plR: 0, thR: 100, shR: 135, ftR: 25, dirR: 1,
        uaL: 105, faL: -60, sL: 0.9, hL: 0, zL: 1, uaR: 205, faR: -110, face: 1,
      },
      airFall: {
        base: 'guard', py: -60, hip: 2, chest: -2, head: 6,
        plL: 0, thL: 145, shL: 60, ftL: 20, plR: 0, thR: 160, shR: 55, ftR: 20, dirR: 1,
        uaL: 70, faL: -20, sL: 1, hL: 2, zL: 0, uaR: 290, faR: 20, hR: 2, face: 0,
      },
      airFast: { base: 'airFall', py: -66, hip: -6, thL: 172, shL: 18, ftL: 50, thR: 186, shR: 14, ftR: 50, uaL: 30, faL: -10, uaR: 320, faR: 10 },
      airTuck: { base: 'airApex', py: -40, rot: 18, hip: 20, thL: 85, shL: 145, thR: 92, shR: 145, sq: 0.94 },
      // ---- landing: a deep squash that springs back up past the guard
      landHit: {
        base: 'guard', px: 6, py: -46, hip: 22, chest: 10, head: -14, sq: 0.9,
        fxL: 26, fxR: -26, uaL: 120, faL: -100, sL: 0.8, uaR: 175, faR: -90, face: 1,
      },
      landDeep: { base: 'landHit', py: -48, sq: 0.94 },
      // ---- turning round: a squashed side view
      turnA: {
        base: 'guard', py: -60, tw: 45, sq: 0.95,
        uaL: 170, faL: -150, sL: 0.7, uaR: 185, faR: -140, fxL: 10, fxR: -10, dirR: 1,
      },
      // ---- walk and run (the cycles move the feet): the run leans hard into the rush, fists pumping
      walkBase: { base: 'guard', hip: 5, dirR: 1 },
      runBase: {
        base: 'guard', px: 4, py: -55, hip: 22, chest: 10, head: -22, tw: 10,
        uaL: 150, faL: -100, sL: 1, hL: 0, zL: 0, uaR: 150, faR: -100, hR: 0, face: 1, dirR: 1,
      },
      // ---- getting hit: the head whips first, the arms fling loose, a snarling rebound, then he settles
      hitLightA: {
        base: 'guard', px: -4, py: -61, hip: -10, chest: -20, head: -28, tw: 14, htw: -8,
        uaL: 112, faL: -20, sL: 1.05, hL: 2, zL: 0, uaR: 140, faR: -35, hR: 2, fxL: 24, fxR: -28, face: 2,
      },
      hitLightB: { base: 'guard', px: 2, py: -59, hip: 7, chest: 3, head: 6, uaL: 150, faL: -120, sL: 0.7, uaR: 190, faR: -100, face: 1 },
      hitLightBehindA: { base: 'hitLightA', hip: 16, chest: 8, head: -26 },
      hitLightBehindB: { base: 'hitLightB', hip: -4, chest: -2 },
      hitImpact: { base: 'hitLightA', dirR: 1, fxR: -20, py: -58, hip: -16, chest: -26, head: -32, sq: 0.94, face: 3 },
      hitUp: {
        base: 'guard', px: 0, py: -62, rot: -35, hip: -14, chest: -14, head: -24,
        plL: 0, thL: 130, shL: 50, plR: 0, thR: 145, shR: 60, dirR: 1,
        uaL: 30, faL: -30, sL: 1, hL: 2, zL: 0, uaR: 70, faR: -40, hR: 2, face: 3,
      },
      hitDown: { base: 'hitUp', rot: -20, hip: 2, chest: -4, head: -12, thL: 140, shL: 50, thR: 160, shR: 35, uaL: 50, faL: -20, uaR: 20, faR: -10, face: 2 },
    },

    // ---------------------------------------------------------------- clips
    clips: {
      hs_p1: { keys: [ // Ping Jab: 15 ticks, hits on 5 to 7
        [0, 'guard'], ['hit-3', 'jabLoad', 'out'], ['hit', 'jabSnap', 'snap'], ['hit+1', 'jabOut', 'out'],
        ['hitEnd', 'jabOut', 'linear'], ['hitEnd+3', 'jabRecoil', 'out'], ['end', 'guard', 'settle']] },
      hs_k1: { keys: [ // Slipper Kick: 18 ticks, hits on 6 to 9
        [0, 'guard'], ['hit-3', 'kickLoad', 'inOut'], ['hit-1', 'kickChamber', 'out'], ['hit', 'kickSnap', 'snap'],
        ['hit+1', 'kickOut', 'out'], ['hitEnd', 'kickOut', 'linear'], ['hitEnd+2', 'kickRecoil', 'over'],
        ['hitEnd+5', 'kickStep', 'inOut'], ['end', 'guard', 'settle']] },
      land: { keys: [[0, 'landHit'], [2, 'landDeep', 'out'], ['end', 'guard', 'over']] },
      hitLight: { keys: [[0, 'hitLightA'], [2, 'hitLightA', 'linear'], [9, 'hitLightB', 'inOut'], ['end', 'guard', 'settle']] },
      hitLightBehind: { keys: [[0, 'hitLightBehindA'], [2, 'hitLightBehindA', 'linear'], [9, 'hitLightBehindB', 'inOut'], ['end', 'guard', 'settle']] },
    },
    cycles: {
      walk: { pose: 'walkBase', stride: 64, stance: 0.6, lift: 8, liftBias: 0.85, bob: 1.6, low: 0.08, rock: 1.5,
        twist: 6, hipTwist: 5, arm: 5, elbow: 0, toeOff: 14, heel: 8, center: { L: 10, R: -6 }, enter: 0 },
      run: { pose: 'runBase', stride: 160, stance: 0.32, lift: 24, liftBias: 0.7, bob: 3.4, low: 0.16, rock: 3,
        twist: 12, hipTwist: 9, arm: 45, elbow: 20, toeOff: 30, heel: 10, center: { L: 2, R: -4 }, enter: 0 },
    },
    // breath: s per breath (as the drawn idle). bounce: a light rushdown bounce in the knees (px, s per bounce),
    // with the fists rolling (degrees): never still. Calm mode (SHAKE: REDUCED) keeps only the pose.
    idle: { pose: 'guard', breath: 1.3, rise: 1.0, open: 0.8, sway: 0.6, bounce: 1.8, bounceT: 0.72, roll: 4 },
    turn: { pose: 'turnA', to: 'guard' },
    air: {
      byVy: [[-10, 'airRise'], [-2, 'airApex'], [8, 'airFall'], [13, 'airFall'], [18, 'airFast']],
      takeoff: 'airTakeoff', takeoffT: 6, tuck: 'airTuck', djumpOpen: 14,
    },
    hit: { launchKb: 7, tumbleKb: 20, impactT: 8, up: 'hitUp', down: 'hitDown', impact: 'hitImpact' },
  });
})(typeof window !== 'undefined' ? window : globalThis);
