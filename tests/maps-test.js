// Every map: CPU vs CPU (and 2v2 / royale on the big ones) plays to a winner, fighters spawn on solid ground.
const RB = require('../js/core.js');
try { global.RB = RB; require('../js/roster.js'); } catch (e) {}
let pass = 0, fail = 0;
const check = (name, ok, info) => { if (ok) pass++; else fail++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok ? '' : ' ' + JSON.stringify(info || {}))); };
const R = RB.ROSTER || ['ramo', 'abdo'];
for (const map of Object.keys(RB.MAPS)) {
  const big = RB.MAPS[map].size === 'big';
  const setups = big ? [{ n: 4, mode: 'br' }, { n: 8, mode: 'br' }] : [{ n: 2, mode: 'duel' }, { n: 4, mode: '2v2' }];
  for (const su of setups) {
    for (let k = 0; k < 3; k++) {
      const chars = Array.from({ length: su.n }, (_, i) => R[(i * 3 + k * 5) % R.length]);
      const teams = su.mode === '2v2' ? [0, 0, 1, 1] : chars.map((c, i) => i);
      const g = RB.newGame({ chars, teams, mode: su.mode, map });
      const onGround = g.fighters.every(f => RB.STAGE.grounds.some(gr => f.x >= gr.x1 && f.x <= gr.x2 && f.y === gr.y));
      let t = 0, err = null;
      try { while (g.phase !== 'victory' && t < 60 * 60 * 8) { RB.step(g, g.fighters.map((f, i) => RB.cpuInput(g, i))); g.events.length = 0; t++; } } catch (e) { err = e.message; }
      check(`${map} ${su.mode} x${su.n} #${k}: spawn on ground, plays to a winner`, onGround && !err && g.phase === 'victory' && g.map === map, { onGround, err, t, phase: g.phase, stocks: g.fighters.map(f => f.stocks) });
      if (k === 0) { RB.rematch(g); check(`${map}: rematch keeps the map`, g.map === map && RB.STAGE.map === map); }
    }
  }
}
const g0 = RB.newGame({ chars: ['ramo', 'abdo'] });
check('no map = classic rooftop', RB.STAGE.map === 'rooftop' && RB.STAGE.grounds.length === 1 && g0.map === null);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
