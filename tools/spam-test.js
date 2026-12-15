// A player who ONLY spams one special (side+special = Abdo's laser) vs the CPU of every fighter.
const RB = require('../js/core.js'); globalThis.RB = RB; require('../js/roster.js');
const who = process.argv[2] || 'abdo'; let w = 0, n = 0, laserCasts = 0;
for (const foe of RB.ROSTER) for (let k = 0; k < 5; k++) {
  const g = RB.newGame({ chars: [who, foe] }); let t = 0;
  while (g.phase === 'play' && t < 60 * 240) {
    const me = g.fighters[0], o = g.fighters[1], dir = o.x > me.x ? 'r' : 'l';
    const press = (t + k * 3) % 8 === 0;
    const i0 = press ? { [dir]: true, a1: true, pressed: { a1: true } } : { [dir]: t % 8 < 2 };
    RB.step(g, [i0, RB.cpuInput(g, 1)]); g.events.forEach(e => { if (e.type === 'attackStart' && e.who === 0) laserCasts++; }); g.events.length = 0; t++;
  }
  n++; const [a, b] = g.fighters; if (g.winner === 0 || (g.winner < 0 && (a.stocks > b.stocks || (a.stocks === b.stocks && a.damage < b.damage)))) w++;
}
console.log(`${who} laser-spammer won ${w}/${n} (${(100 * w / n).toFixed(0)}%), casts ${laserCasts}`);
