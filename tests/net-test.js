/* Online lockstep test: two copies of js/net.js talk through a fake laggy network; each runs its own copy of the
 * game with random button mashing. Both games must stay identical frame for frame. Run: node tests/net-test.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const RB = require('../js/core.js');
globalThis.RB = RB; require('../js/roster.js');

let pass = 0, fail = 0;
const check = (name, ok, info) => { if (ok) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, info !== undefined ? JSON.stringify(info) : ''); } };

const NET_SRC = fs.readFileSync(path.join(__dirname, '../js/net.js'), 'utf8');
function makeNet(clock) {
  const ctx = { performance: { now: () => clock.t }, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {}, Math, console };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(NET_SRC, ctx);
  return ctx.NET;
}
// seeded RNG so failures are reproducible
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

function runOnline({ chars, seed, minLag, maxLag, frames, delay }) {
  const clock = { t: 0 }, rand = rng(seed);
  const A = makeNet(clock), B = makeNet(clock);
  const wire = [];  // in-flight messages, delivered in order per direction (reliable ordered channel)
  const lastArrive = { A: 0, B: 0 };
  const link = (from, to, key) => ({ open: true, send: m => { const at = Math.max(lastArrive[key], clock.t + minLag + rand() * (maxLag - minLag)); lastArrive[key] = at; wire.push({ at, to, m: JSON.parse(JSON.stringify(m)) }); } });
  A.conn = link(A, B, 'B'); B.conn = link(B, A, 'A');
  A.me = 0; A.role = 'host'; B.me = 1; B.role = 'guest'; A.status = B.status = 'connected';
  const gA = RB.newGame({ chars }), gB = RB.newGame({ chars });
  A.startLockstep(delay, 1); B.startLockstep(delay, 1);
  const handlers = { A: m => A._recv(m), B: m => B._recv(m) };
  let stepsA = 0, stepsB = 0, maxStall = 0;
  const randInput = () => { const o = { pressed: {} }; for (const k of ['l', 'r', 'u', 'd', 'light', 'heavy', 'a1', 'a2', 'dodge']) { if (rand() < 0.18) o[k] = true; if (rand() < 0.05) { o[k] = true; o.pressed[k] = true; } } return o; };
  for (let tick = 0; stepsA < frames || stepsB < frames; tick++) {
    clock.t = tick * (1000 / 60);
    wire.sort((p, q) => p.at - q.at);
    while (wire.length && wire[0].at <= clock.t) { const w = wire.shift(); handlers[w.to === A ? 'A' : 'B'](w.m); }
    if (stepsA < frames) A.pump(randInput()).forEach(p => { RB.step(gA, p); gA.events.length = 0; stepsA++; });
    if (stepsB < frames) B.pump(randInput()).forEach(p => { RB.step(gB, p); gB.events.length = 0; stepsB++; });
    maxStall = Math.max(maxStall, A.lockstep().stall, B.lockstep().stall);
    if (tick > frames * 4) break;
  }
  const strip = g => JSON.stringify(g, (k, v) => typeof v === 'function' ? undefined : v);
  return { same: strip(gA) === strip(gB), stepsA, stepsB, maxStall, gA, gB };
}

console.log('\n[net] lockstep keeps both players in sync');
for (const [i, t] of [
  { chars: ['ramo', 'zoubir'], seed: 1, minLag: 15, maxLag: 40, delay: 3 },
  { chars: ['abdo', 'zoubir'], seed: 7, minLag: 40, maxLag: 120, delay: 6 },
  { chars: ['rikky', 'abdo'], seed: 42, minLag: 80, maxLag: 220, delay: 9 },
  { chars: ['zoubir', 'rikky'], seed: 99, minLag: 5, maxLag: 300, delay: 4 },
].entries()) {
  const r = runOnline({ ...t, frames: 3600 });
  check(`${t.chars.join(' vs ')} · lag ${t.minLag}-${t.maxLag} ms · delay ${t.delay}: both games identical after ${r.stepsA} frames`, r.same && r.stepsA === 3600 && r.stepsB === 3600, { stepsA: r.stepsA, stepsB: r.stepsB });
  check(`  ...and the fight actually happened (damage dealt)`, r.gA.fighters.some(f => f.damage > 0 || f.stocks < 3));
}
{ // input packing round-trip
  const N = makeNet({ t: 0 });
  const inp = { l: true, heavy: true, a2: true, pressed: { heavy: true, u: true } };
  const back = N.decode(N.encode(inp));
  check('input packing round-trips held + pressed buttons', back.l && back.heavy && back.a2 && !back.r && back.pressed.heavy && back.pressed.u && !back.pressed.l);
}
// ---- rooms: host + guests in a star; host relays every guest's input to the others; CPU slots computed locally
function runRoom({ chars, teams, mode, humans, seed, minLag, maxLag, frames, delay }) {
  const clock = { t: 0 }, rand = rng(seed), wire = [], last = {};
  const nets = []; for (let i = 0; i < humans; i++) nets.push(makeNet(clock));
  const H = nets[0]; H.role = 'host'; H.me = 0; H.mode = mode; H.status = 'waiting';
  const deliver = (key, fn, m) => { const at = Math.max(last[key] || 0, clock.t + minLag + rand() * (maxLag - minLag)); last[key] = at; wire.push({ at, fn, m: JSON.parse(JSON.stringify(m)) }); };
  for (let i = 1; i < humans; i++) {
    const G = nets[i]; G.role = 'guest'; G.status = 'connecting';
    const hostSide = { open: true, h: {}, on(ev, fn) { this.h[ev] = fn; return this; }, send: m => deliver('h>' + i, x => G._recv(x), m), close() {} };
    G.conn = { open: true, send: m => deliver(i + '>h', x => hostSide.h.data(x), m), close() {} };
    H._addGuest(hostSide);
  }
  for (let k = 0; k < 200 && wire.length; k++) { wire.sort((a, b) => a.at - b.at); const w = wire.shift(); clock.t = Math.max(clock.t, w.at); w.fn(w.m); }
  const games = nets.map(() => { const g = RB.newGame({ chars }); g.teams = teams.slice(); g.mode = mode; RB.rematch(g); return g; });
  nets.forEach(N => N.startLockstep(delay, 1, humans));
  const steps = nets.map(() => 0), t0 = clock.t;
  const randInput = () => { const o = { pressed: {} }; for (const k of ['l', 'r', 'u', 'd', 'light', 'heavy', 'a1', 'a2', 'dodge']) { if (rand() < 0.18) o[k] = true; if (rand() < 0.05) { o[k] = true; o.pressed[k] = true; } } return o; };
  for (let tick = 0; steps.some(x => x < frames) && tick < frames * 5; tick++) {
    clock.t = t0 + tick * (1000 / 60);
    wire.sort((a, b) => a.at - b.at);
    while (wire.length && wire[0].at <= clock.t) { const w = wire.shift(); w.fn(w.m); }
    nets.forEach((N, i) => { if (steps[i] >= frames) return; N.pump(randInput()).forEach(row => { const g = games[i]; for (let c = humans; c < g.fighters.length; c++) row[c] = RB.cpuInput(g, c); RB.step(g, row); g.events.length = 0; steps[i]++; }); });
  }
  const strip = g => JSON.stringify(g, (k, v) => typeof v === 'function' ? undefined : v);
  return { same: games.every(g => strip(g) === strip(games[0])), steps, slots: nets.map(N => N.me) };
}
console.log('\n[net] online rooms (2v2 / battle royale) stay in sync');
for (const t of [
  { chars: ['ramo', 'abdo', 'zoubir', 'rikky'], teams: [0, 0, 1, 1], mode: '2v2', humans: 4, seed: 3, minLag: 20, maxLag: 90, delay: 8 },
  { chars: ['bishop', 'razzor', 'jokafi', 'hsina'], teams: [0, 0, 1, 1], mode: '2v2', humans: 3, seed: 11, minLag: 30, maxLag: 140, delay: 10 },
  { chars: ['buoya', 'mayyoue', 'rouge', 'masteri', 'kalimiro', 'abdo'], teams: [0, 1, 2, 3, 4, 5], mode: 'br', humans: 3, seed: 5, minLag: 10, maxLag: 120, delay: 9 },
]) {
  const r = runRoom({ ...t, frames: 2400 });
  check(`${t.mode} · ${t.humans} humans + ${t.chars.length - t.humans} CPU · lag ${t.minLag}-${t.maxLag} ms: every game identical after ${r.steps[0]} frames`, r.same && r.steps.every(x => x === 2400), { steps: r.steps });
  check(`  ...guests got slots 1..${t.humans - 1}`, JSON.stringify(r.slots) === JSON.stringify([...Array(t.humans).keys()]), r.slots);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
