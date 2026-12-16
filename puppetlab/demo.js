/* Puppet lab demo (ours): the real fight simulation (js/core.js and js/roster.js, read only) driven by a script, for the
 * side by side view, the clip and the test. P1 is Hsina; P2 (a second Hsina) is parked out of the way unless he hits.
 */
(function (root) {
  'use strict';
  const SEGMENTS = [
    { name: 'IDLE: breathing, blinking', len: 240, at: 0 },
    { name: 'WALK (speed held under 4.6, the game\'s walk)', len: 150, at: -300, hold: { r: 1 }, walk: 2.8 },
    { name: 'RUN', len: 85, at: -380, hold: { r: 1 } },
    { name: 'RUN, let go: stop', len: 45 },
    { name: 'JAB (Ping Jab)', len: 46, at: 0, press: { 6: { lp: 1 } } },
    { name: 'KICK (Slipper Kick)', len: 50, press: { 6: { lk: 1 } } },
    { name: 'JUMP', len: 105, at: 0, holdUntil: { u: 9 } },
    { name: 'GETTING HIT: a jab', len: 66, at: 0, damage: 0, foe: { dx: 70, press: { 10: { lp: 1 } } } },
    { name: 'GETTING HIT: launched (heavy at 40 %)', len: 120, at: 0, damage: 40, foe: { dx: 55, press: { 10: { heavy: 1 } } } },
    { name: 'IDLE', len: 60 },
    // double-tap right: a dash; held a little (it turns into a run), then let go (a slide stop)
    { name: 'DASH (double tap, hold, let go)', len: 100, at: -250, press: Object.assign({ 4: { r: 1, rP: 1 }, 10: { r: 1, rP: 1 } },
      Object.fromEntries(Array.from({ length: 22 }, (_, i) => [11 + i, { r: 1 }]))) },
    // a tap the other way turns him round where he stands; then back again
    { name: 'TURN (tap left, then tap right)', len: 110, at: 0, press: { 10: { l: 1, lP: 1 }, 60: { r: 1, rP: 1 } } },
    // long enough for the warm-up fidget (one every 4 to 8 s)
    { name: 'STAND 10 s (breathing; the warm-up fidget when switched on)', len: 600, at: 0 },
  ];
  const LOOP = SEGMENTS.reduce((s, x) => s + x.len, 0);
  const startOf = i => SEGMENTS.slice(0, i).reduce((s, x) => s + x.len, 0);
  function segAt(t) {
    let s = 0;
    for (let i = 0; i < SEGMENTS.length; i++) { if (t < s + SEGMENTS[i].len) return { seg: SEGMENTS[i], i, t: t - s }; s += SEGMENTS[i].len; }
    return { seg: SEGMENTS[0], i: 0, t: 0 };
  }
  function make(RB) {
    const g = RB.newGame({ chars: ['hsina', 'hsina'], mode: 'duel', big: false });
    const P1 = g.fighters[0], P2 = g.fighters[1], ground = P1.y, log = [];
    const push = g.hitQueue.push;
    g.hitQueue.push = function (h) { log.push({ f: h.f, box: Object.assign({}, h.box) }); return push.call(this, h); };
    const place = (f, x, facing) => {
      Object.assign(f, { x, y: ground, vx: 0, vy: 0, facing, grounded: true, state: 'idle', stateT: 0, atk: null, hitstun: 0, turnT: 0 });
    };
    const park = () => { P2.x = P1.x < 0 ? 520 : -520; P2.y = ground; P2.vx = 0; P2.vy = 0; P2.grounded = true; P2.facing = P1.x < 0 ? -1 : 1; };
    const D = {
      g, P1, P2, tick: 0, log: [],
      seg: () => segAt(D.tick % LOOP),
      step() {
        const { seg, t } = segAt(D.tick % LOOP);
        if (t === 0) {
          if (seg.at != null && /^(idle|run|land)$/.test(P1.state)) place(P1, seg.at, 1);
          if (seg.damage != null) P1.damage = seg.damage;
          if (seg.foe) place(P2, P1.x + seg.foe.dx, -1);
        }
        if (!seg.foe) park();
        const i1 = Object.assign({}, seg.hold || {});
        if (seg.press && seg.press[t]) Object.assign(i1, seg.press[t]);
        if (seg.holdUntil) for (const k in seg.holdUntil) if (t < seg.holdUntil[k]) i1[k] = 1;
        const i2 = seg.foe && seg.foe.press && seg.foe.press[t] ? Object.assign({}, seg.foe.press[t]) : {};
        // the game's walk is the speed under 4.6: start the tick so its own acceleration lands on the walk speed
        if (seg.walk && i1.r && P1.grounded) P1.vx = Math.max(0, seg.walk - P1.stats.groundAccel);
        log.length = 0;
        RB.step(g, [i1, i2]);
        g.events.length = 0;
        D.log = log.slice();
        D.tick++;
      },
    };
    return D;
  }
  root.PUPPET_DEMO = { SEGMENTS, LOOP, startOf, segAt, make };
})(typeof window !== 'undefined' ? window : globalThis);
