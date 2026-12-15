// Combo check for docs/FIGHTING_STYLES.md: each combo is written as key presses and run in the real simulation
// against a still target 70 px away. "connects" = every planned hit lands in one combo counter.
// "ends" = right after the combo the attacker throws the fastest follow-up (a jab) and the game's own combo counter
// starts again at 1, so the target was free in between and could have dodged.
// "ends, +1 jab links" = one more jab still joins the counter; repeating the combo still stops (longest counter 9).
// "window" = the frames after the previous hit in which the last press still connects (bigger = easier by hand).
// Run: node docs/feel/combos.js [fighter]   (changes no game file)
const RB = require('../../js/core.js'); globalThis.RB = RB; require('../../js/roster.js');
const K = { F: { light: 1 }, sF: { light: 1, r: 1 }, dF: { light: 1, d: 1 }, G: { heavy: 1 }, H: { a1: 1 }, sH: { a1: 1, r: 1 }, uH: { a1: 1, u: 1 }, P: { a2: 1 }, M: { a2: 1, d: 1 } };
// one combo = presses; each press waits `d` frames after the previous hit (default 2)
const COMBOS = {
  'F F F': ['F', 'F', 'F'], 'F F > side H': ['F', 'F', 'sH'], 'F F > H': ['F', 'F', 'H'], 'F F F > H': ['F', 'F', 'F', 'H'],
  'F F F > side H': ['F', 'F', 'F', 'sH'], 'side F F > H': ['sF', 'sF', 'H'], 'side F F > side H': ['sF', 'sF', 'sH'],
  'down F F > H': ['dF', 'F', 'H'], 'F F > POWER': ['F', 'F', 'P'],
};
function play(id, presses, lastDelay, meter) {
  const g = RB.newGame({ chars: [id, 'ramo'], stocks: 9 }), [a, b] = g.fighters;
  a.x = -35; b.x = 35; a.facing = 1; b.facing = -1; a.meter = meter || 0;
  let hits = 0, maxCombo = 0, i = 0, wait = 0, lastHitK = -99, k = 0, dmg0 = 0;
  const step = inp => { RB.step(g, [inp, {}]); k++; for (const e of g.events) { if (e.type === 'hit' && e.by === 0) { hits++; lastHitK = k; } if (e.type === 'combo' && e.by === 0) maxCombo = Math.max(maxCombo, e.hits); } g.events.length = 0; };
  // first press at once, each next press `delay` frames after the latest hit (or 24 frames after the press if no hit)
  let pressedAt = 0;
  step(K[presses[0]]); i = 1;
  while (i < presses.length && k < 400) {
    const d = i === presses.length - 1 && lastDelay != null ? lastDelay : 2;
    const ready = lastHitK > pressedAt ? k - lastHitK >= d : k - pressedAt >= 24;
    if (ready) { const held = (presses[i] === 'sF' || presses[i] === 'sH') ? { r: 1 } : {}; step(Object.assign({}, K[presses[i]], held)); pressedAt = k; i++; }
    else step(presses[i][0] === 's' ? { r: 1 } : {});
  }
  // let the combo play out: until both are free and no hit for 40 frames
  let quiet = 0; while (k < 900 && quiet < 40) { const h = hits; step({}); quiet = hits > h || a.state === 'attack' || b.state === 'hitstun' || b.state === 'held' ? 0 : quiet + 1; }
  const comboHits = maxCombo || (hits ? 1 : 0), damage = Math.round(b.damage);
  return { hits, comboHits, damage, g, a, b };
}
function endsCheck(id, presses, meter) { // after the combo: attacker jabs the moment it can act; did the counter restart?
  const g = RB.newGame({ chars: [id, 'ramo'], stocks: 9 }), [a, b] = g.fighters;
  a.x = -35; b.x = 35; a.facing = 1; b.facing = -1; a.meter = meter || 0;
  let lastHit = -1, k = 0, i = 0, pressedAt = 0, done = false, follow = null, freeFrames = 0;
  const step = inp => { RB.step(g, [inp, {}]); k++; const evs = g.events.slice(); g.events.length = 0; return evs; };
  const evs0 = step(K[presses[0]]); if (evs0.some(e => e.type === 'hit' && e.by === 0)) lastHit = k; i = 1;
  while (k < 1200) {
    let inp = {};
    if (i < presses.length) { const ready = lastHit > pressedAt ? k - lastHit >= 2 : k - pressedAt >= 24; if (ready) { inp = Object.assign({}, K[presses[i]], presses[i][0] === 's' ? { r: 1 } : {}); pressedAt = k; i++; } }
    else if (!done && a.state !== 'attack' && a.state !== 'land') { inp = { light: 1, r: b.x > a.x ? 1 : 0, l: b.x < a.x ? 1 : 0 }; done = true; }
    const evs = step(inp);
    if (i >= presses.length && b.state !== 'hitstun' && b.state !== 'held') freeFrames++;
    for (const e of evs) if (e.type === 'hit' && e.by === 0) { if (done) { follow = follow || { counted: b.comboHits }; } lastHit = k; }
    if (done && (follow || k > pressedAt + 120)) break;
  }
  return { ends: !follow || follow.counted === 1, followHit: !!follow, freeFrames };
}
function windowOf(id, presses, meter) {
  const ok = []; const want = play(id, presses, 2, meter).comboHits;
  for (let d = 0; d <= 40; d++) if (play(id, presses, d, meter).comboHits >= want && want > 1) ok.push(d);
  return ok.length ? ok[0] + '-' + ok[ok.length - 1] + ' (' + ok.length + ' frames)' : '-';
}
const ids = process.argv[2] ? [process.argv[2]] : RB.ROSTER;
for (const id of ids) {
  const rows = [];
  for (const [name, presses] of Object.entries(COMBOS)) {
    const meter = presses.includes('P') ? 100 : 0, r = play(id, presses, 2, meter), e = endsCheck(id, presses, meter);
    rows.push([name.padEnd(18), 'hits ' + r.hits, 'combo ' + r.comboHits, 'dmg ' + r.damage + '%', e.ends ? 'ends' : 'ends, +1 jab links', 'window ' + windowOf(id, presses, meter)].join('  '));
  }
  console.log('\n' + id + '\n  ' + rows.join('\n  '));
}
