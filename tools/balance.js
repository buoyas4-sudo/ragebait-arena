// CPU round-robin: every pair, both sides, several noisy games. Prints win rate per fighter.
const RB = require('../js/core.js'); globalThis.RB = RB; require('../js/roster.js');
if (process.argv[3]) Object.assign(RB.BALANCE, JSON.parse(require('fs').readFileSync(process.argv[3])));
const R = RB.ROSTER, GAMES = +process.argv[2] || 6;
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const win = {}, play = {}, pair = {};
R.forEach(c => { win[c] = 0; play[c] = 0; });
for (const a of R) for (const b of R) { if (a === b) continue;
  for (let k = 0; k < GAMES; k++) {
    const g = RB.newGame({ chars: [a, b], stocks: 3 }); let f = 0;
    while (g.phase === 'play' || g.phase === 'finalKO') { if (g.phase !== 'play') break;
      const inp = [0, 1].map(i => { const x = RB.cpuInput(g, i); if (rnd() < 0.15) return {}; return x; });
      RB.step(g, inp); g.events.length = 0; if (++f > 60 * 300) break; }
    let w;
    if (g.winner >= 0) w = g.winner; else { const [p, q] = g.fighters; w = p.stocks !== q.stocks ? (p.stocks > q.stocks ? 0 : 1) : (p.damage < q.damage ? 0 : 1); }
    const wc = g.fighters[w].char; win[wc]++; play[a]++; play[b]++;
    pair[a + '>' + b] = (pair[a + '>' + b] || 0) + (wc === a ? 1 : 0);
  } }
R.map(c => [c, win[c] / play[c]]).sort((x, y) => y[1] - x[1]).forEach(([c, r]) => console.log(c.padEnd(9), (r * 100).toFixed(1) + '%'));
