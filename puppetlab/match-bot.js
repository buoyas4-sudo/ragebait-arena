/* Lab only (ours): a simple player for Hsina in the real game, used by the guide to play a full match and record the
 * clip (play.html?frames&bot). It presses the same keys a person does (P1: A D W S, F light, G heavy, H special,
 * N power, Shift dodge) as keyboard events into the game window, and mixes every move he has: jab string, side and down
 * lights, the three heavies (one held to charge), air attacks, the specials, POWER and MAX, dodges, jumps, dashes.
 * Nothing of the game is changed; the opponent is the game's own CPU. Start: BOT.start(); stop: BOT.stop().
 */
(function (root) {
  'use strict';
  const S = root.__rb, RB = root.RB;
  const KEY = { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', light: 'KeyF', heavy: 'KeyG', a1: 'KeyH', a2: 'KeyN', dodge: 'ShiftLeft' };
  const down = new Set();
  const send = (type, code) => root.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
  function hold(keys) { // keys held this tick; everything else let go
    for (const k of Object.keys(KEY)) {
      const want = !!keys[k], has = down.has(k);
      if (want && !has) { send('keydown', KEY[k]); down.add(k); } else if (!want && has) { send('keyup', KEY[k]); down.delete(k); }
    }
  }
  let plan = [], timer = null, n = 0, used = {};
  const A = (name, ...steps) => ({ name, steps }); // a step: [ticks, keys] (keys use 'toward' / 'away')
  const MOVES = [
    A('jab string', [2, { light: 1 }], [8, {}], [2, { light: 1 }], [10, {}], [2, { light: 1 }], [20, {}]),
    A('slipper kick, roundhouse', [2, { toward: 1, light: 1 }], [10, {}], [2, { light: 1 }], [24, {}]),
    A('couch sweep', [2, { d: 1, light: 1 }], [24, {}]),
    A('uninstall launcher', [2, { heavy: 1 }], [36, {}]),
    A('rage shove', [2, { toward: 1, heavy: 1 }], [40, {}]),
    A('rage shove charged', [2, { toward: 1, heavy: 1 }], [34, { heavy: 1 }], [40, {}]),
    A('trip sweep', [2, { d: 1, heavy: 1 }], [40, {}]),
    A('air spam', [6, { u: 1 }], [8, {}], [2, { light: 1 }], [26, {}]),
    A('flying slipper', [6, { u: 1 }], [8, {}], [2, { toward: 1, light: 1 }], [26, {}]),
    A('spike', [6, { u: 1 }], [10, {}], [2, { d: 1, light: 1 }], [26, {}]),
    A('ground pound', [6, { u: 1 }], [12, {}], [2, { d: 1, heavy: 1 }], [30, {}]),
    A('controller toss', [2, { a1: 1 }], [34, {}]),
    A('rage dash', [2, { toward: 1, a1: 1 }], [46, {}]),
    A('pillow pop', [2, { u: 1, a1: 1 }], [44, {}]),
    A('keyboard smash', [2, { a2: 1 }], [70, {}]),
    A('rage quit scream', [2, { d: 1, a2: 1 }], [76, {}]),
    A('roll', [2, { toward: 1, dodge: 1 }], [20, {}]),
    A('double jump', [5, { u: 1 }], [10, {}], [5, { u: 1 }], [30, {}]),
    A('dash in', [2, { toward: 1 }], [3, {}], [2, { toward: 1 }], [14, { toward: 1 }], [8, {}]),
    A('back off, turn', [20, { away: 1 }], [6, {}], [2, { toward: 1 }], [10, {}]),
  ];
  function choose(me, foe) {
    const gap = Math.abs(foe.x - me.x), pool = [];
    for (const m of MOVES) {
      if (m.name === 'keyboard smash' && me.meter < 100) continue;
      if (m.name === 'rage quit scream' && me.meter < 200) continue;
      if (/rage dash|controller|dash in/.test(m.name) ? gap < 160 : /back off/.test(m.name) ? gap > 200 : gap > 150) continue;
      pool.push(m);
    }
    pool.sort((a, b) => (used[a.name] || 0) - (used[b.name] || 0)); // the least used first: every move gets its turn
    const m = pool[Math.floor(Math.random() * Math.min(3, pool.length))];
    used[m.name] = (used[m.name] || 0) + 1;
    return m;
  }
  function tick() {
    if (!S || S.screen !== 'play' || S.paused) { hold({}); return; }
    const g = S.game, me = g.fighters[0], foe = g.fighters[1];
    if (!me || g.phase !== 'play' || me.dead) { hold({}); plan = []; return; }
    const dir = Math.sign(foe.x - me.x) || 1, F = RB.STAGE.floor;
    const keys = {};
    if (!me.grounded && (me.x < F.x1 + 10 || me.x > F.x2 - 10)) { // off the stage: back toward the middle, jump, pillow up
      plan = []; keys[me.x < 0 ? 'r' : 'l'] = 1;
      if (me.vy > 0 && n % 8 === 0) { if (me.jumpsLeft > 0) keys.u = 1; else if (!me.recoveryUsed) { keys.u = 1; keys.a1 = 1; } }
      n++; hold(keys); return;
    }
    if (!plan.length) {
      if (Math.abs(foe.x - me.x) > 220 && Math.random() < 0.6) plan = [[12, { toward: 1 }]];
      else plan = choose(me, foe).steps.map(s => [s[0], s[1]]);
    }
    const step = plan[0];
    const k = Object.assign({}, step[1]);
    if (k.toward) { delete k.toward; k[dir > 0 ? 'r' : 'l'] = 1; }
    if (k.away) { delete k.away; k[dir > 0 ? 'l' : 'r'] = 1; }
    if (--step[0] <= 0) plan.shift();
    n++; hold(k);
  }
  root.BOT = {
    start() { if (timer) return; timer = true; const loop = () => { if (!timer) return; tick(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); },
    stop() { timer = null; hold({}); },
    get used() { return used; },
  };
})(window);
