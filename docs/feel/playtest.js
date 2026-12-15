// Play-test helper for the feel check. Load it in the running game page (served by `python3 -m http.server 8765`):
//   const s = document.createElement('script'); s.src = '/docs/feel/playtest.js'; document.head.appendChild(s);
// then PT.fighter('ramo') or PT.all(). It presses the real P1 keys (A/D/W/S, F, G, H, N) through the game's own
// keyboard handler in a local 2-player match; player 2 stands still. Before each action both fighters are put back
// 70 px apart at 0 %. Results land in PT.results. Changes no game file.
window.PT = (() => {
  const S = window.__rb, RB = window.RB;
  const raf = () => new Promise(r => requestAnimationFrame(r));
  async function frames(n) { const t0 = S.game.frame; while (S.game.frame - t0 < n) await raf(); }
  const key = (code, type) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  async function tap(codes, hold) { codes.forEach(c => key(c, 'keydown')); await frames(hold || 2); codes.forEach(c => key(c, 'keyup')); }
  let log = [];
  function hook() {
    const ev = S.game.events; if (ev.__pt) return;
    const push = ev.push; ev.push = function (...a) { log.push(...a); return push.apply(this, a); }; ev.__pt = 1;
  }
  function reset(meter) {
    const [a, b] = S.game.fighters;
    for (const f of [a, b]) Object.assign(f, { vx: 0, vy: 0, damage: 0, hitstun: 0, atk: null, dodge: null, invuln: 0, state: 'idle',
      grounded: true, y: 0, dead: false, cd: { light: 0, heavy: 0 }, recoveryUsed: false, stocks: 9, jumpsLeft: 2, comboHits: 0, atkBuf: null });
    a.x = -35; b.x = 35; a.facing = 1; b.facing = -1; a.meter = meter || 0; b.meter = 0;
  }
  // [label, steps]; a step is [keys to tap, frames to wait after] or ['hold', code] / ['free', code]
  const F = 'KeyF', G = 'KeyG', H = 'KeyH', N = 'KeyN', SIDE = 'KeyD', UP = 'KeyW', DOWN = 'KeyS';
  const ACTIONS = [
    ['F F F', [[[F], 6], [[F], 6], [[F], 45]]],
    ['side F F', [['hold', SIDE], [[F], 6], [[F], 35], ['free', SIDE]]],
    ['G', [[[G], 60]]],
    ['side G', [['hold', SIDE], [[G], 4], ['free', SIDE], [[], 56]]],
    ['down G', [['hold', DOWN], [[G], 4], ['free', DOWN], [[], 56]]],
    ['H', [[[H], 90]]],
    ['H + side', [['hold', SIDE], [[H], 4], ['free', SIDE], [[], 86]]],
    ['H + up', [['hold', UP], [[H], 4], ['free', UP], [[], 86]]],
    ['POWER', [[[N], 200]], 100],
    ['MAX', [['hold', DOWN], [[N], 4], ['free', DOWN], [[], 220]], 200],
    ['combo F F > side H', [[[F], 6], [[F], 6], ['hold', SIDE], [[H], 4], ['free', SIDE], [[], 86]]],
  ];
  async function act(label, steps, meter) {
    reset(meter); hook(); await frames(2); log = [];
    const t0 = performance.now(), f0 = S.game.frame;
    let rafs = 0; let on = true; (async () => { while (on) { await raf(); rafs++; } })();
    for (const s of steps) {
      if (s[0] === 'hold') key(s[1], 'keydown');
      else if (s[0] === 'free') key(s[1], 'keyup');
      else { await tap(s[0]); await frames(s[1]); }
    }
    on = false;
    const mine = log.filter(e => e.by === 0 || e.who === 0);
    const hits = mine.filter(e => e.type === 'hit' && e.by === 0);
    const combo = Math.max(0, ...mine.filter(e => e.type === 'combo' && e.by === 0).map(e => e.hits));
    const secs = (performance.now() - t0) / 1000;
    return { label, hits: hits.length, combo, moves: hits.map(e => e.move).join(' '),
      chains: mine.filter(e => e.type === 'chain').length, cancels: mine.filter(e => e.type === 'cancel').length,
      denied: mine.filter(e => e.type === 'sfx' && e.name === 'denied').length,
      p2dmg: Math.round(S.game.fighters[1].damage), fps: Math.round(rafs / secs), simFps: Math.round((S.game.frame - f0) / secs) };
  }
  async function start(id) {
    S.screen = 'title'; await raf();
    key('Space', 'keydown'); key('Space', 'keyup'); await raf();
    const R = RB.ROSTER; S.sel[0].i = R.indexOf(id); S.sel[1].i = R.indexOf('ramo');
    key('Enter', 'keydown'); key('Enter', 'keyup');
    while (!(S.screen === 'play' && S.debugReady() && S.game.phase === 'play' && !S.game.freeze)) await raf();
    await frames(30);
  }
  const results = {};
  async function fighter(id) {
    await start(id); const out = [];
    for (const [label, steps, meter] of ACTIONS) out.push(await act(label, steps, meter));
    results[id] = out; return out;
  }
  async function all(ids) { for (const id of ids || RB.ROSTER) await fighter(id); PT.done = true; return results; }
  return { fighter, all, results, done: false, frames, tap, key, reset };
})();
