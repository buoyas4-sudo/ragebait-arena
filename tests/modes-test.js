// 2v2 and battle-royale smoke tests: all-CPU matches must finish with a single team standing.
const RB = require('../js/core.js');
try { global.RB = RB; require('../js/roster.js'); } catch (e) {}
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ok  ', m); } else { fail++; console.log('  FAIL', m); } };
const R = RB.ROSTER || Object.keys(RB.CHARS);
function run(opts, label) {
  const g = RB.newGame(Object.assign({ stocks: 2 }, opts));
  let f = 0;
  while (g.phase !== 'victory' && f < 60 * 60 * 12) { const n = g.fighters.length; const inp = []; for (let i = 0; i < n; i++) inp.push(RB.cpuInput(g, i)); RB.step(g, inp); g.events.length = 0; f++; }
  ok(g.phase === 'victory', `${label}: match ends (${(f / 60).toFixed(0)}s)`);
  const w = g.fighters[g.winner];
  ok(w && !w.out, `${label}: winner is still in`);
  ok(g.fighters.filter(o => !o.out && o.team !== w.team).length === 0, `${label}: no other team left`);
  return g;
}
const g2 = run({ chars: R.slice(0, 4), teams: [0, 0, 1, 1], mode: '2v2' }, '2v2');
ok(g2.big && RB.STAGE.floor.x2 > 900, '2v2 uses the big arena');
for (const n of [3, 5, 8]) run({ chars: Array.from({ length: n }, (_, i) => R[i % R.length]), mode: 'br' }, `BR ${n}`);
const d = RB.newGame({ chars: ['ramo', 'abdo'] });
ok(!d.big && RB.STAGE.floor.x2 === 560, '1v1 keeps the classic terrace');
// no friendly fire
const t = RB.newGame({ chars: ['ramo', 'abdo', 'ramo', 'abdo'], teams: [0, 0, 1, 1], mode: '2v2' });
ok(RB.enemies(t, t.fighters[0]).every(e => e.team === 1), 'teammates are not enemies');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
