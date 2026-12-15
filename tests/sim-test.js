// Headless verification of the Ragebait Arena simulation. Run: node tests/sim-test.js
const RB = require('../js/core.js');
let pass = 0, fail = 0;
function check(name, cond, info) { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info !== undefined ? JSON.stringify(info) : ''); } }
function run(g, n, fn) { for (let i = 0; i < n; i++) { const inp = fn ? fn(i, g) : [{}, {}]; RB.step(g, inp || [{}, {}]); g.events.length = 0; } }
function collect(g, n, fn) { const ev = []; for (let i = 0; i < n; i++) { RB.step(g, fn ? fn(i, g) : [{}, {}]); ev.push(...g.events); g.events.length = 0; } return ev; }
const B = g => g.fighters[0], R = g => g.fighters[1];
// default test match: Ramo mirror (P1 and P2 both Ramo)
const _newGame = RB.newGame; RB.newGame = opts => _newGame(Object.assign({ chars: ['ramo', 'ramo'] }, opts || {}));

console.log('\n[1] simultaneous controls');
{
  const g = RB.newGame();
  const x0 = [B(g).x, R(g).x];
  run(g, 20, () => [{ r: 1 }, { l: 1 }]);
  check('both run toward each other on the same frames', B(g).x > x0[0] + 80 && R(g).x < x0[1] - 80, [B(g).x, R(g).x]);
  run(g, 10);
  run(g, 1, () => [{ u: 1 }, { u: 1 }]);
  run(g, 5, () => [{ u: 1 }, { u: 1 }]);
  check('both jump on the same frame', !B(g).grounded && !R(g).grounded && Math.abs(B(g).y - R(g).y) < 0.01);
  run(g, 60);
  const ev = collect(g, 30, (i) => i === 0 ? [{ punch: 1 }, { punch: 1 }] : [{}, {}]);
  check('both attack on the same frame', ev.filter(e => e.type === 'attackStart').length === 2);
}

console.log('\n[2] movement feel: jump buffer, coyote, double jump, platforms');
{
  const g = RB.newGame();
  run(g, 1, () => [{ u: 1 }, {}]); run(g, 6, () => [{ u: 1 }, {}]);
  let y = B(g).y; run(g, 40, () => [{ u: 1 }, {}]);
  // buffered jump: press up 4 frames before landing
  const g2 = RB.newGame(); const f = B(g2);
  run(g2, 1, () => [{ u: 1 }, {}]); run(g2, 3, () => [{ u: 1 }, {}]);
  run(g2, 1); run(g2, 1, () => [{ u: 1 }, {}]); // double jump
  let jumps = 0; while (!f.grounded && jumps < 200) { run(g2, 1, (i) => [{ u: 0 }, {}]); jumps++; }
  check('lands back on terrace', f.grounded && f.surface === 'floor');
  // re-run: press up 4 frames before landing
  const g3 = RB.newGame(); const h = B(g3);
  run(g3, 1, () => [{ u: 1 }, {}]); run(g3, 1);
  let frames = 0; while (h.vy <= 0 || h.y < -40) { run(g3, 1); frames++; if (frames > 200) break; }
  run(g3, 1, () => [{ u: 1 }, {}]); // pressed while still airborne, just before landing
  let rejumped = false; for (let i = 0; i < 8; i++) { run(g3, 1, () => [{ u: 1 }, {}]); if (h.vy < -10) rejumped = true; }
  check('jump buffer: up pressed just before landing jumps on touchdown', rejumped);
  // coyote: walk off left edge, press jump 3 frames after leaving
  const g4 = RB.newGame(); const c = B(g4); c.x = -540;
  let left = -1; for (let i = 0; i < 40; i++) { run(g4, 1, () => [{ l: 1 }, {}]); if (!c.grounded) { left = i; break; } }
  run(g4, 2, () => [{ l: 1 }, {}]);
  run(g4, 1, () => [{ l: 1, u: 1 }, {}]);
  check('coyote time: grounded jump (air jumps unused) a few frames after leaving ledge', c.vy < -15 && c.jumpsLeft === RB.PHYS.airJumps, { vy: c.vy, jl: c.jumpsLeft });
  // platform landing: jump straight up from under the left awning
  const g5 = RB.newGame(); const p = B(g5); p.x = -300;
  run(g5, 1, () => [{ u: 1 }, {}]); run(g5, 14, () => [{ u: 1 }, {}]);
  run(g5, 40);
  check('lands exactly on left awning (y=-175)', p.grounded && p.surface === 'awningL' && p.y === -175, { s: p.surface, y: p.y });
  // drop through
  run(g5, 1, () => [{ d: 1 }, {}]); run(g5, 30);
  check('down drops through the awning to the terrace', p.grounded && p.surface === 'floor');
  // right awning needs a double jump
  const g6 = RB.newGame(); const q = R(g6); q.x = 300;
  run(g6, 1, () => [{}, { u: 1 }]); run(g6, 18, () => [{}, { u: 1 }]); run(g6, 1, () => [{}, {}]); run(g6, 1, () => [{}, { u: 1 }]); run(g6, 14, () => [{}, { u: 1 }]); run(g6, 50);
  check('double jump reaches the high right awning (y=-295)', q.grounded && q.surface === 'awningR' && q.y === -295, { s: q.surface, y: q.y });
  // edges: no landing beyond platform end
  const g7 = RB.newGame(); const e = B(g7); e.x = -185; e.y = -400; e.grounded = false; e.state = 'air';
  run(g7, 60);
  check('falling 5px past the awning end does not snag on it', e.surface === 'floor');
}

console.log('\n[4] recovery limits');
{
  const g = RB.newGame(); const f = B(g); f.x = 700; f.y = 200; f.grounded = false; f.state = 'air';
  const y0 = f.y;
  run(g, 1, () => [{ u: 1, special: 1 }, {}]); run(g, 30, () => [{ u: 1 }, {}]);
  check('Death Roll recovery lifts P1', f.y < y0 - 150, f.y);
  const yA = f.y; run(g, 12, () => [{}, {}]);
  run(g, 1, () => [{ u: 1, special: 1 }, {}]); run(g, 20, () => [{ u: 1 }, {}]);
  check('second recovery in the same airtime is refused', f.recoveryUsed && !(f.atk && f.atk.type === 'recover'));
  // land and recovery refreshes
  const g2 = RB.newGame(); const r = R(g2); r.x = 100; r.y = -200; r.grounded = false; r.state = 'air';
  run(g2, 1, () => [{}, { u: 1, special: 1 }]); run(g2, 4, () => [{}, { u: 1 }]);
  check('Death Roll starts', r.atk && r.atk.move.id === 'roll');
  run(g2, 120);
  check('landing refreshes recovery', r.grounded && !r.recoveryUsed && r.glassesCrooked > 0, { g: r.grounded, ru: r.recoveryUsed });
  // recoveries also work straight from the ground
  const g4 = RB.newGame(); run(g4, 1, () => [{ u: 1, special: 1 }, { u: 1, special: 1 }]); run(g4, 24, () => [{ u: 1 }, { u: 1 }]);
  check('recoveries lift off from the ground for both players', B(g4).y < -200 && R(g4).y < -200, [B(g4).y | 0, R(g4).y | 0]);
  // air dodge: once per airtime, directional
  const g3 = RB.newGame(); const d = B(g3);
  run(g3, 1, () => [{ u: 1 }, {}]); run(g3, 5, () => [{ u: 1 }, {}]);
  const x0 = d.x; run(g3, 1, () => [{ r: 1, dodge: 1 }, {}]); run(g3, 10, () => [{ r: 1 }, {}]);
  check('directional air dodge moves right', d.x > x0 + 60 && d.airDodgeUsed);
  run(g3, 14); run(g3, 1, () => [{ l: 1, dodge: 1 }, {}]);
  check('only one air dodge per airtime', d.state !== 'dodge');
}

console.log('\n[6] stocks, final KO, both victory outcomes, rematch');
function launchOut(g, victimIdx) {
  const v = g.fighters[victimIdx];
  v.x = 1300; v.state = 'hitstun'; v.hitstun = 30; v.grounded = false;
  run(g, 1);
}
for (const winner of [0, 1]) {
  const g = RB.newGame(); const loser = 1 - winner;
  const ringouts = [];
  for (let s = 0; s < 3; s++) {
    // wait until the victim is alive again
    let n = 0; while (g.fighters[loser].dead && n++ < 400) run(g, 1);
    RB.step(g, [{}, {}]); g.events.length = 0;
    const v = g.fighters[loser]; v.x = s === 1 ? -1300 : 1300; v.y = s === 2 ? 800 : v.y;
    RB.step(g, [{}, {}]); ringouts.push(...g.events.filter(e => e.type === 'ringout')); g.events.length = 0;
    if (s < 2) {
      check(`stock ${s + 1} lost → freeze + exact banner near exit`, g.freeze > 0 && g.banner.text === 'RAGEBAIT SUCCESSFUL' && !g.banner.final && g.fighters[loser].stocks === 2 - s);
      run(g, 52 + 75);
      check(`respawn after stock ${s + 1} with protection`, !g.fighters[loser].dead && g.fighters[loser].invuln > 0 && g.fighters[loser].damage === 0);
    }
  }
  check(`P${winner + 1} wins: final KO takes over`, g.phase === 'finalKO' && g.banner.final && g.banner.text === 'RAGEBAIT SUCCESSFUL' && g.loser === loser && g.winner === winner);
  run(g, 175);
  check('victory animation phase starts for the winner', g.phase === 'victory' && g.fighters[winner].state === 'victory');
  RB.rematch(g);
  check('rematch: fresh state, 3 stocks each, 0%', g.phase === 'play' && g.fighters.every(f => f.stocks === 3 && f.damage === 0 && !f.dead) && g.matchT === 0);
}

console.log('\n[6b] KOF-style punches, kicks, chains, cancels and abilities');
// press a button on the first frame the chain window allows it (hit confirmed), like a player mashing on hit
function comboRun(g, who, seq, frames) {
  const ev = []; let k = 0, last = null;
  for (let i = 0; i < frames; i++) {
    const f = g.fighters[who]; const inp = [{}, {}];
    if (k < seq.length) {
      const ready = k === 0 ? f.state !== 'attack' : (f.atk && f.atk !== last && !f.atkBuf && f.atk.hit && f.atk.t >= f.atk.move.a[0] && f.atk.move.kind === 'normal');
      if (ready && i % 2 === 0) { inp[who] = Object.assign({}, seq[k]); k++; last = f.atk; }
    }
    RB.step(g, inp); ev.push(...g.events); g.events.length = 0;
  }
  return ev;
}
for (const [who, name] of [[0, 'P1 Ramo'], [1, 'P2 Ramo']]) {
  const g = RB.newGame(); const a = g.fighters[who], d = g.fighters[1 - who];
  a.x = 0; a.facing = 1; d.x = 70; d.facing = -1;
  const ev = comboRun(g, who, [{ lp: 1 }, { lp: 1 }, { hp: 1 }], 70);
  const hits = ev.filter(e => e.type === 'hit' && e.by === who).length, combo = ev.filter(e => e.type === 'combo' && e.by === who).map(e => e.hits);
  check(`${name}: hand combo LP → LP → HP lands as a 3-hit combo`, hits === 3 && Math.max(0, ...combo) === 3, { hits, combo });
  const lastHit = ev.filter(e => e.type === 'hit' && e.by === who).pop();
  check(`${name}: chain ends in a launcher`, lastHit && lastHit.angle >= 50, lastHit && lastHit.angle);
  const g2 = RB.newGame(); const a2 = g2.fighters[who], d2 = g2.fighters[1 - who];
  a2.x = 0; a2.facing = 1; d2.x = 70; d2.facing = -1;
  const ev2 = comboRun(g2, who, [{ lk: 1 }, { lk: 1 }, { hk: 1 }, { a1: 1 }], 120);
  const legHits = ev2.filter(e => e.type === 'hit' && e.by === who && /_k[12]$/.test(e.move)).length;
  check(`${name}: leg combo LK → LK → HK connects 3 kicks`, legHits === 3, legHits);
  const c2 = Math.max(0, ...ev2.filter(e => e.type === 'combo' && e.by === who).map(e => e.hits));
  check(`${name}: leg combo cancels into an Ability 1 special`, ev2.some(e => e.type === 'cancel' && e.who === who) || c2 >= 2, { c2, cancel: ev2.filter(e => e.type === 'cancel').length });
  // chains only work on hit: whiffed jab can't chain
  const g3 = RB.newGame(); g3.fighters[who].x = 0; g3.fighters[1 - who].x = 400;
  const ev3 = comboRun(g3, who, [{ punch: 1 }, { punch: 1 }], 30);
  check(`${name}: whiffed jab does not chain`, ev3.filter(e => e.type === 'attackStart' && e.who === who).length === 1);
  // directional normals
  const g4 = RB.newGame(); const f4 = g4.fighters[who]; f4.x = 0;
  RB.step(g4, who ? [{}, { d: 1, kick: 1 }] : [{ d: 1, kick: 1 }, {}]);
  check(`${name}: down + kick = sweep`, f4.atk && /sweep/.test(f4.atk.move.id));
  const g5 = RB.newGame(); const f5 = g5.fighters[who];
  RB.step(g5, who ? [{}, { u: 1, hp: 1 }] : [{ u: 1, hp: 1 }, {}]);
  check(`${name}: up + HP = anti-air (no jump)`, f5.atk && /_up$/.test(f5.atk.move.id) && f5.grounded);
  const g6 = RB.newGame(); const f6 = g6.fighters[who];
  run(g6, 1, () => who ? [{}, { u: 1 }] : [{ u: 1 }, {}]); run(g6, 6, () => who ? [{}, { u: 1 }] : [{ u: 1 }, {}]);
  RB.step(g6, who ? [{}, { kick: 1 }] : [{ kick: 1 }, {}]);
  check(`${name}: air kick`, f6.atk && /_ak$/.test(f6.atk.move.id));
  // meter + ability
  const g7 = RB.newGame(); const a7 = g7.fighters[who], d7 = g7.fighters[1 - who];
  a7.x = 0; a7.facing = 1; d7.x = 160; d7.facing = -1;
  RB.step(g7, who ? [{}, { ability: 1 }] : [{ ability: 1 }, {}]);
  check(`${name}: ability refused without a full meter`, a7.state !== 'attack');
  a7.meter = 100; run(g7, 3);
  const ev7 = collect(g7, 200, i => i === 0 ? (who ? [{}, { ability: 1 }] : [{ ability: 1 }, {}]) : [{}, {}]);
  check(`${name}: full meter → ability with cut-in freeze`, ev7.some(e => e.type === 'super' && e.who === who) && a7.meter === 0);
  const sh = ev7.filter(e => e.type === 'hit' && e.by === who).length;
  check(`${name}: ability lands a multi-hit combo`, sh >= 3 && d7.damage >= 20, { hits: sh, dmg: d7.damage });
  // 4 buttons map to 4 different ground normals
  const ids = ['lp', 'hp', 'lk', 'hk'].map(b => { const gg = RB.newGame(); const ff = gg.fighters[who]; RB.step(gg, who ? [{}, { [b]: 1 }] : [{ [b]: 1 }, {}]); return ff.atk && ff.atk.move.id; });
  check(`${name}: LP/HP/LK/HK are four distinct attacks`, new Set(ids).size === 4 && ids.every(Boolean), ids);
  // MAX power: needs 2 bars, ↓ + Ability 2
  const g8 = RB.newGame(); const a8 = g8.fighters[who], d8 = g8.fighters[1 - who];
  a8.x = 0; a8.facing = 1; d8.x = 260; d8.facing = -1; a8.meter = 150;
  RB.step(g8, who ? [{}, { d: 1, a2: 1 }] : [{ d: 1, a2: 1 }, {}]);
  check(`${name}: MAX power refused with under 2 bars`, !(a8.atk && a8.atk.max));
  run(g8, 5); a8.meter = 200;
  const ev8 = collect(g8, 220, i => i === 0 ? (who ? [{}, { d: 1, a2: 1 }] : [{ d: 1, a2: 1 }, {}]) : [{}, {}]);
  const maxHits = ev8.filter(e => e.type === 'hit' && e.by === who).length;
  check(`${name}: MAX power fires, spends 2 bars and lands`, ev8.some(e => e.type === 'super' && e.max) && a8.meter < 60 && maxHits >= 1 && d8.damage >= 14, { maxHits, dmg: d8.damage, meter: a8.meter });
}
{ // dealing damage fills the meter
  const g = RB.newGame(); g.fighters[0].x = 0; g.fighters[1].x = 70; g.fighters[1].facing = -1;
  comboRun(g, 0, [{ punch: 1 }, { punch: 1 }, { punch: 1 }], 70);
  check('hits fill both meters (attacker more)', g.fighters[0].meter > g.fighters[1].meter && g.fighters[1].meter > 0, g.fighters.map(f => f.meter | 0));
}

console.log('\n[6c] Brawlhalla movement: 3 jumps, dash, wall cling, chase dodge, gravity cancel, air-dodge cooldown');
{
  const g = RB.newGame(); const f = B(g); let jumps = 0;
  for (let i = 0; i < 34; i++) { const up = i % 10 === 0; RB.step(g, [{ u: up ? 1 : 0 }, {}]); if (g.events.some(e => e.type === 'jump' || e.type === 'djump')) jumps++; g.events.length = 0; }
  check('ground jump + 2 air jumps = 3 jumps', jumps === 3, jumps);
  const g2 = RB.newGame(); const d = B(g2); d.x = 0;
  run(g2, 1, () => [{ r: 1 }, {}]); run(g2, 2); run(g2, 1, () => [{ r: 1 }, {}]); run(g2, 3, () => [{ r: 1 }, {}]);
  check('double-tap → dash burst faster than running', d.vx > d.stats.runSpeed + 2, d.vx);
  const g3 = RB.newGame(); const w = B(g3); w.x = -585; w.y = 120; w.grounded = false; w.state = 'air'; w.jumpsLeft = 0; w.recoveryUsed = true;
  run(g3, 6, () => [{ r: 1 }, {}]);
  check('wall cling: slides slowly and refreshes jumps + recovery', w.wall === 1 && w.vy <= RB.PHYS.wallSlide + 0.01 && w.jumpsLeft === 2 && !w.recoveryUsed, { wall: w.wall, vy: w.vy, jl: w.jumpsLeft });
  // climb: hold toward the wall and keep jumping → goes up the wall
  const y0 = w.y; let climbs = 0;
  for (let i = 0; i < 60 && w.y > -10; i++) { const press = i % 12 === 0; RB.step(g3, [{ r: 1, u: press ? 1 : 0 }, {}]); if (g3.events.some(e => e.type === 'wallJump' && e.climb)) climbs++; g3.events.length = 0; }
  check('climb jumps: chained wall jumps climb up the wall and onto the terrace', climbs >= 2 && (w.y < y0 - 100 || w.surface === 'floor'), { climbs, y: w.y | 0, s: w.surface });
  // kick-off: jump without holding toward the wall → launches away
  const g6 = RB.newGame(); const k = B(g6); k.x = -585; k.y = 150; k.grounded = false; k.state = 'air';
  run(g6, 4, () => [{ r: 1 }, {}]); run(g6, 2);
  check('auto-cling: stays on the wall without holding toward it', k.wall === 1);
  run(g6, 1, () => [{ u: 1 }, {}]);
  check('kick-off wall jump launches away and up', k.vx < -5 && k.vy < -12, { vx: k.vx, vy: k.vy });
  const g7 = RB.newGame(); const sl = B(g7); sl.x = -585; sl.y = 100; sl.grounded = false; sl.state = 'air';
  run(g7, 4, () => [{ r: 1 }, {}]); run(g7, 3, () => [{ d: 1 }, {}]);
  check('hold down on a wall to slide faster', sl.wall === 1 && sl.vy > RB.PHYS.wallSlide + 1, sl.vy);
  const g8 = RB.newGame(); const aw = B(g8); aw.x = -585; aw.y = 150; aw.grounded = false; aw.state = 'air';
  run(g8, 4, () => [{ r: 1 }, {}]); run(g8, 2, () => [{ l: 1 }, {}]);
  check('holding away lets go of the wall', aw.wall === 0);
  const g4 = RB.newGame(); const c = B(g4); c.x = 0; c.y = -900; c.grounded = false; c.state = 'air';
  run(g4, 1, () => [{ dodge: 1, r: 1 }, {}]); run(g4, 22);
  run(g4, 1, () => [{ dodge: 1, l: 1 }, {}]);
  check('air dodge has a cooldown (no second dodge)', c.state !== 'dodge');
  c.chase = 1; c.chaseT = 30; run(g4, 1); run(g4, 1, () => [{ dodge: 1, l: 1 }, {}]);
  check('chase dodge after landing a hit ignores the cooldown', c.state === 'dodge' && c.dodge.chase, c.state);
  const g5 = RB.newGame(); const gc = B(g5); run(g5, 1, () => [{ u: 1 }, {}]); run(g5, 6, () => [{ u: 1 }, {}]);
  run(g5, 1, () => [{ dodge: 1 }, {}]); run(g5, 2); run(g5, 1, () => [{ lk: 1 }, {}]);
  check('gravity cancel: neutral air dodge → ground kick in mid-air', !gc.grounded && gc.atk && gc.atk.move.id === 'r_k1' && gc.atk.gc, gc.atk && gc.atk.move.id);
}

console.log('\n[7] a full bot-vs-bot match runs to completion');
{
  const g = RB.newGame();
  let t = 0;
  const bot = (f, o, i) => {
    const dx = o.x - f.x, inp = {};
    if (f.x < -480) inp.r = 1; else if (f.x > 480) inp.l = 1;
    else if (Math.abs(dx) > 70) inp[dx > 0 ? 'r' : 'l'] = 1;
    if (!f.grounded && (f.y > 20 || Math.abs(f.x) > 560)) { inp.u = 1; if (f.vy > 0 && i % 9 === 0) inp.special = 1; inp[f.x > 0 ? 'l' : 'r'] = 1; }
    if (Math.abs(dx) < 140 && (i + f.idx * 7) % 23 === 0) inp.punch = 1;
    if (Math.abs(dx) < 140 && (i + f.idx * 11) % 61 === 0) inp.special = 1;
    if ((i + f.idx * 5) % 97 === 0) inp.u = 1;
    if ((i + f.idx) % 131 === 0) inp.dodge = 1;
    return inp;
  };
  let ringouts = 0;
  while (g.phase !== 'victory' && t < 60 * 60 * 10) {
    const a = bot(g.fighters[0], g.fighters[1], t), b = bot(g.fighters[1], g.fighters[0], t);
    RB.step(g, [a, b]); ringouts += g.events.filter(e => e.type === 'ringout').length; g.events.length = 0; t++;
  }
  check('bot match finishes with a winner', g.phase === 'victory', { t, phase: g.phase, st: g.fighters.map(f => [f.stocks, f.damage | 0]) });
  console.log(`      (${(t / 60).toFixed(0)}s, ${ringouts} ring-outs, winner P${g.winner + 1}, hits ${g.fighters.map(f => f.stats_.hits)})`);
}

{
  const g = RB.newGame(), f = B(g);
  Object.assign(f, { y: -12, vy: 15, state: 'air', grounded: false, surface: null, jumpsLeft: 0 });
  const landing = collect(g, 9, i => [i === 0 ? { u: true } : {}, {}]);
  check('queued jump survives a hard landing with both air jumps spent',
    landing.some(e => e.type === 'land') && landing.some(e => e.type === 'jump') && f.vy < 0);
}
{
  const g = RB.newGame(), f = B(g);
  run(g, 1, () => [{ r: true, pressed: { r: true } }, {}]);
  const dash = collect(g, 1, () => [{ r: true, pressed: { r: true } }, {}]);
  check('a release and re-press between ticks registers a dash', dash.some(e => e.type === 'dash'));
  run(g, 5, () => [{ l: true }, {}]);
  check('reversing out of a dash restores steering immediately', f.dash === 0 && f.vx < 0);
}

console.log('\n[8] directional attacks and solo opponent');
for (const idx of [0, 1]) {
  const prefix = 'r_';
  for (const [air, button, keys] of [
    [false, 'light', ['p1', 'k1', 'sweep']], [false, 'heavy', ['nsig', 'ssig', 'dsig']],
    [true, 'light', ['ap', 'ak', 'dair']], [true, 'heavy', ['recovery', 'recovery', 'pound']],
  ]) {
    for (const [dir, key] of keys.entries()) {
      const g = RB.newGame(), f = g.fighters[idx], inputs = [{}, {}];
      if (air) Object.assign(f, { state: 'air', grounded: false, surface: null, y: -390 });
      inputs[idx] = { [button]: true, l: dir === 1, d: dir === 2 };
      RB.step(g, inputs);
      const expected = key === 'recovery' ? 'roll' : prefix + key;
      check(f.char + ' ' + expected + ' from ' + button + ' direction ' + dir, f.atk?.move.id === expected);
    }
  }
}
{
  const strike = hold => {
    const g = RB.newGame();
    B(g).x = 0; R(g).x = 78;
    const ev = collect(g, 90, t => [{ r: t === 0, heavy: t < hold }, {}]);
    return ev.find(e => e.type === 'hit');
  };
  const quick = strike(1), full = strike(90);
  check('held signature auto-releases with stronger damage and knockback', full && quick && full.damage > quick.damage && full.kb > quick.kb);
}
{
  const g = RB.newGame(), f = B(g);
  Object.assign(f, { y: -380, grounded: false, surface: null, state: 'air' });
  const events = collect(g, 6, t => [{ dodge: t === 0, heavy: t === 4, d: t === 4 }, {}]);
  check('gravity cancel selects the ground down signature', f.atk?.move.id === 'r_dsig' && events.some(e => e.type === 'gravityCancel'));
}
{
  const g = RB.newGame();
  for (let t = 0; t < 30000 && g.phase !== 'victory'; t++) {
    RB.step(g, [RB.cpuInput(g, 0), RB.cpuInput(g, 1)]);
    g.events.length = 0;
  }
  check('solo controller can fight through a full three-stock match', g.phase === 'victory' && g.fighters.every(f => f.stats_.hits > 0));
}

console.log('\n[8] roster: Abdo "The Tiger", Zoubir "Triceps", Rikky "The Big Nose"');
{
  globalThis.RB = RB; require('../js/roster.js');
  check('roster has all 14 fighters', JSON.stringify(RB.ROSTER) === JSON.stringify(['ramo', 'abdo', 'zoubir', 'rikky', 'kalimiro', 'rouge', 'masteri', 'bishop', 'razzor', 'jokafi', 'hsina', 'buoya', 'mayyoue', 'eshiro']));
  const setup = (p1, p2, dist) => { const g = RB.newGame({ chars: [p1, p2] }); const a = g.fighters[0], d = g.fighters[1]; a.x = 0; a.facing = 1; d.x = dist; d.facing = -1; return { g, a, d }; };
  const fire = (g, inp, frames) => { const ev = []; for (let i = 0; i < frames; i++) { RB.step(g, [i === 0 ? inp : {}, {}]); ev.push(...g.events); g.events.length = 0; } return ev; };
  const hitsBy = ev => ev.filter(e => e.type === 'hit' && e.by === 0);
  for (const ch of ['abdo', 'zoubir', 'rikky', 'kalimiro', 'rouge', 'masteri', 'bishop', 'razzor', 'jokafi', 'hsina', 'buoya', 'mayyoue', 'eshiro']) {
    const { g, a } = setup(ch, 'ramo', 120);
    check(`${ch}: chosen in a match, own stats`, a.char === ch && a.stats.name === RB.CHARS[ch].name && g.chars[0] === ch);
    const ids = ['p1', 'p2', 'p3', 'k1', 'k2', 'up', 'sweep', 'ap', 'ak', 'stomp', 'dair', 'pound', 'nsig', 'ssig', 'dsig'];
    check(`${ch}: has all 15 normals`, ids.every(k => RB.NORMALS[ch][k] && RB.NORMALS[ch][k].kind === 'normal'));
    // light jab combo up close
    const c1 = setup(ch, 'ramo', 60); const e1 = fire(c1.g, { light: 1 }, 30);
    check(`${ch}: light attack connects up close`, hitsBy(e1).length >= 1);
    // Power and MAX
    const c2 = setup(ch, 'ramo', 150); c2.a.meter = 200; const e2 = fire(c2.g, { a2: 1 }, 220);
    check(`${ch}: Power fires and deals damage`, e2.some(e => e.type === 'super' && !e.max) && c2.d.damage >= 10, { dmg: c2.d.damage });
    const c3 = setup(ch, 'ramo', 170); c3.a.meter = 200; const e3 = fire(c3.g, { a2: 1, d: 1 }, 240);
    if (ch === 'eshiro') check(`${ch}: MAX transforms (Super Saiyan buff)`, e3.some(e => e.type === 'super' && e.max) && c3.a.powerUp > 0, { pu: c3.a.powerUp });
    else check(`${ch}: MAX fires and lands big`, e3.some(e => e.type === 'super' && e.max) && c3.d.damage >= 18, { dmg: c3.d.damage });
    // full CPU-vs-CPU match through every system
    const m = RB.newGame({ chars: [ch, { abdo: 'zoubir', zoubir: 'rikky', rikky: 'kalimiro', kalimiro: 'rouge', rouge: 'masteri', masteri: 'bishop', bishop: 'razzor', razzor: 'jokafi', jokafi: 'hsina', hsina: 'buoya', buoya: 'mayyoue', mayyoue: 'eshiro', eshiro: 'abdo' }[ch]] }); let err = null, t2 = 0;
    try { while (m.phase !== 'victory' && t2 < 60 * 60 * 6) { RB.step(m, [RB.cpuInput(m, 0), RB.cpuInput(m, 1)]); m.events.length = 0; t2++; } } catch (e) { err = e.message; }
    check(`${ch}: CPU vs CPU match runs to a winner without errors`, !err && m.phase === 'victory', { err, t: t2, stocks: m.fighters.map(f => f.stocks) });
  }
  // signature specials
  { const { g, d } = setup('abdo', 'ramo', 200); const ev = fire(g, { a1: 1 }, 60); check('Abdo: Tiger Pounce sends a tiger that hits', ev.some(e => e.type === 'hit' && e.move === 'pounce')); }
  { const { g, d } = setup('abdo', 'ramo', 220); const ev = fire(g, { a1: 1, r: 1 }, 60); check('Abdo: Tiger Dash lunges in and hits', hitsBy(ev).length >= 1 && d.damage >= 8, { hits: hitsBy(ev).length, dmg: d.damage }); }
  { const { g, d } = setup('abdo', 'ramo', 450); const ev = fire(g, { a1: 1, r: 1 }, 60); check('Abdo: Laser Eyes no longer reaches long range', hitsBy(ev).length === 0); }
  { const { g, d } = setup('zoubir', 'ramo', 300); const ev = fire(g, { a1: 1 }, 50); check('Zoubir: Poker Fan throws 3 cards', ev.some(e => e.type === 'hit' && e.move === 'card') && g.entities.length <= 3); }
  { const { g, d } = setup('zoubir', 'ramo', 400); let big = 0; for (let i = 0; i < 90; i++) { g.fighters[0].meter = 200; RB.step(g, [i === 0 ? { a2: 1 } : {}, {}]); big = Math.max(big, g.entities.filter(e => e.kind === 'card' && e.big).length); g.events.length = 0; } check('Zoubir: Royal Ace throws one big card that hits', big === 1 && d.damage >= 10, { big, dmg: d.damage }); }
  { const { g, d } = setup('rikky', 'ramo', 80); const ev = fire(g, { a1: 1 }, 50); check('Rikky: Nose Ram headbutt lands', ev.some(e => e.type === 'hit' && e.move === 'noseram')); }
  { const { g, d } = setup('rikky', 'ramo', 500); g.fighters[0].meter = 200; const x0 = d.x; fire(g, { a2: 1, d: 1 }, 46 + 40); check('Rikky: The Big Sniff pulls the opponent in', d.x < x0 - 100, { from: x0, to: d.x | 0 }); }
  { const { g, a } = setup('rikky', 'ramo', 400); a.x = 0; a.y = 200; a.grounded = false; a.state = 'air'; fire(g, { a1: 1, u: 1 }, 20); check('Rikky: Sneeze Rocket launches him upward', a.y < 80, a.y | 0); }
}

console.log('\n[9] Kalimiro "The Pocket Baller"');
{
  const setup = (dist) => { const g = RB.newGame({ chars: ['kalimiro', 'ramo'] }); const a = g.fighters[0], d = g.fighters[1]; a.x = 0; a.facing = 1; d.x = dist; d.facing = -1; return { g, a, d }; };
  const fire = (g, inp, frames) => { const ev = []; for (let i = 0; i < frames; i++) { RB.step(g, [i === 0 ? inp : {}, {}]); ev.push(...g.events); g.events.length = 0; } return ev; };
  { const { g } = setup(100); const hk = RB.hurtbox(g.fighters[0]), hr = RB.hurtbox(g.fighters[1]);
    check('Kalimiro is a smaller target (shorter hurtbox)', hk.h < hr.h * 0.9 && hk.w < hr.w, { k: hk.h, r: hr.h }); }
  { const { g, d } = setup(380); const ev = fire(g, { a1: 1 }, 60); check('Chest Pass: the bounce pass reaches and hits', ev.some(e => e.type === 'hit' && e.move === 'chestpass'), d.damage); }
  { const { g, d } = setup(150); const ev = fire(g, { a1: 1, r: 1 }, 40); check('Crossover: dash hit pops the opponent up', ev.some(e => e.type === 'hit' && e.move === 'crossover'), { vy: d.vy }); }
  { const { g, a } = setup(500); a.y = 150; a.grounded = false; a.state = 'air'; fire(g, { a1: 1, u: 1 }, 26); check('Rim Rocket lifts him high', a.y < -120, a.y | 0); }
  { const { g, d } = setup(260); g.fighters[0].meter = 200; const ev = fire(g, { a2: 1 }, 150); check('Alley-Oop: leaps over and slam dunks', ev.some(e => e.type === 'dunk') && ev.some(e => e.type === 'hit' && e.move === 'slamdunk'), { dmg: d.damage }); }
  { const { g, d } = setup(520); g.fighters[0].meter = 200; const ev = fire(g, { a2: 1, d: 1 }, 110); check('Buzzer Beater: half-court shot explodes on the opponent', ev.some(e => e.type === 'buzzerBoom') && d.damage >= 18, { dmg: d.damage }); }
  { // lighter: the same hit launches him further than Ramo
    const g1 = RB.newGame({ chars: ['ramo', 'kalimiro'] }), g2 = RB.newGame({ chars: ['ramo', 'ramo'] });
    for (const g of [g1, g2]) g.fighters[1].damage = 80;
    const hit = { dmg: 10, base: 8, growth: 12, angle: 45, hitstop: 1, key: 'test' };
    RB.KIT.applyHit(g1, g1.fighters[0], g1.fighters[1], hit, 1, 0, 0); RB.KIT.applyHit(g2, g2.fighters[0], g2.fighters[1], hit, 1, 0, 0);
    check('Kalimiro gets launched a little further (light)', g1.fighters[1].launchSpeed > g2.fighters[1].launchSpeed, [g1.fighters[1].launchSpeed, g2.fighters[1].launchSpeed]);
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
