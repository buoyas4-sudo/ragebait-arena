// Puppet lab test (ours): node puppetlab/test.js
// Runs grey Hsina on the real fight simulation (read only) and checks what the eye would catch: no joint jumps unless
// a key snaps on purpose, feet on the floor neither slide nor sink, the fist and the foot sit in the move's own attack
// box on its hit ticks, the loops close, each clip lasts as long as its move, calm mode is calm.
'use strict';
const assert = require('node:assert/strict');
global.window = global;
global.location = { search: '' };
global.RB = require('../js/core');
require('../js/roster');
require('../js/rig');
require('./puppet');
require('./puppet-hsina');
require('./demo');
const P = global.PUPPET, DEMO = global.PUPPET_DEMO, R = P.RIGS.hsina, I = P.I, M = RB.MOVES.hsina;
let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

// 1. every attack clip: keys in time order, from tick 0 to the move's own end
for (const id in R.clips) {
  const move = Object.values(M.normals).concat([M.light, M.heavy, M.recover, M.super, M.max]).find(m => m.id === id);
  if (!move) continue;
  const T = P.moveTimes(move), ts = R.clips[id].keys.map(k => P.timeOf(k.when, T));
  ok(ts[0] === 0, id + ' starts at 0');
  ok(ts.every((t, i) => !i || t > ts[i - 1]), id + ' keys in order ' + ts);
  ok(ts[ts.length - 1] === move.total, id + ' lasts ' + move.total + ' ticks, not ' + ts[ts.length - 1]);
}

// 2. the loops close: the cycles at phase 0 and 1 are the same pose
for (const n in R.cycles) {
  const a = P.sampleCycle(R.cycles[n], 0, new Float64Array(P.NAMES.length)), b = P.sampleCycle(R.cycles[n], 0.999999, new Float64Array(P.NAMES.length));
  ok(a.every((v, i) => Math.abs(v - b[i]) < 1e-3), n + ' cycle closes');
}

// 3. the demo on the real simulation, every tick
const local = (f, p) => ({ x: f.x + p.x * f.facing, y: f.y + p.y });
const D = DEMO.make(RB), sec = RIG.makeSecondary(), f = D.P1;
let prev = null, maxJump = 0, maxSlide = 0, maxSink = 0, hitTicks = { hs_p1: 0, hs_k1: 0 }, clips = {};
const boxHit = (c, r, b) => { const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h)); return Math.hypot(c.x - nx, c.y - ny) <= r; };
for (let i = 0; i < DEMO.LOOP * 2; i++) {
  const x0 = f.x;
  D.step(); RIG.updateSecondary(sec, f);
  const J = P.pose(f, D.g, sec, {});
  const again = P.pose(f, D.g, sec, {});
  ok(J === again, 'the same tick gives the same pose');
  if (!J) { prev = null; continue; }
  for (const k of P.JOINTS) ok(Number.isFinite(J[k].x) && Number.isFinite(J[k].y), 'finite ' + k + ' at tick ' + i);
  const inf = J.info; clips[inf.clip] = (clips[inf.clip] || 0) + 1;
  const teleport = Math.abs(f.x - x0) > 40;
  if (prev && prev.info.clip === inf.clip && !inf.fast && !teleport && !(inf.clip === 'hit' && D.g.hitstop)) {
    // a joint moves at most 16 px a tick in local space (24 in the run), except on a snap key (fast) or the first tick of a clip
    let jump = 0, who = '';
    for (const k of P.JOINTS) { const d = Math.hypot(J[k].x - prev.J[k].x, J[k].y - prev.J[k].y); if (d > jump) { jump = d; who = k; } }
    const lim = inf.clip === 'run' || inf.clip === 'air' ? 24 : inf.clip === 'atk' ? 28 : inf.clip === 'hit' ? 24 : 16; // sprint, push-off, strike, being thrown: faster on purpose
    if (inf.t > 0) { ok(jump <= lim, 'joint jump ' + jump.toFixed(1) + ' px (' + who + ') at tick ' + i + ' ' + JSON.stringify(inf)); maxJump = Math.max(maxJump, jump); }
    // feet on the floor stay put in the world while the cycle says so
    if ((inf.clip === 'walk' || inf.clip === 'run') && !inf.blend && !prev.info.blend) for (const s of ['L', 'R']) if (inf['stance' + s] && prev.info['stance' + s]) {
      const d = Math.abs(local(f, J['ank' + s]).x - local(prev.f, prev.J['ank' + s]).x);
      ok(d <= 0.6, s + ' foot slides ' + d.toFixed(2) + ' px at tick ' + i); maxSlide = Math.max(maxSlide, d);
    }
  }
  // a planted, unlifted foot has the lowest point of its sole on the floor (no sinking, no floating)
  if (f.grounded && !J.P[I.rot]) for (const s of ['L', 'R']) if (J.P[I['pl' + s]] > 0.999 && J.P[I['fy' + s]] < 0.01 && !inf.blend) {
    const low = Math.max(J['toe' + s].y, J['hee' + s].y) * J.P[I.sq];
    ok(Math.abs(low) <= 0.6, s + ' foot off the floor by ' + low.toFixed(2) + ' at tick ' + i + ' ' + inf.clip);
    maxSink = Math.max(maxSink, Math.abs(low));
  }
  // the fist (jab) and the foot (kick) are in the move's own attack box on every hit tick
  if (f.state === 'attack' && f.atk && D.log.length) {
    const id = f.atk.move.id, mine = D.log.filter(h => h.f === f);
    for (const h of mine) {
      const b = { x: (f.facing > 0 ? h.box.x - f.x : f.x - h.box.x - h.box.w), y: h.box.y - f.y, w: h.box.w, h: h.box.h };
      if (id === 'hs_p1') { ok(boxHit(J.hndL, 9, b), 'jab fist outside its box at t ' + f.atk.t + ' fist ' + JSON.stringify(J.hndL) + ' box ' + JSON.stringify(b)); hitTicks.hs_p1++; }
      if (id === 'hs_k1') {
        const inBox = [J.ankL, J.toeL, J.heeL, { x: (J.toeL.x + J.heeL.x) / 2, y: (J.toeL.y + J.heeL.y) / 2 }].some(p => boxHit(p, 4, b));
        ok(inBox, 'kick foot outside its box at t ' + f.atk.t); hitTicks.hs_k1++;
      }
    }
  }
  prev = { J, info: inf, f: { x: f.x, y: f.y, facing: f.facing } };
}
ok(hitTicks.hs_p1 >= 3 && hitTicks.hs_k1 >= 4, 'the jab and the kick were checked on their hit ticks ' + JSON.stringify(hitTicks));
for (const c of ['idle', 'walk', 'run', 'air', 'land', 'atk', 'hit']) ok(clips[c] > 0, 'the demo shows ' + c);

// 4. states the puppet does not have yet fall back to the drawings
{
  const g = RB.newGame({ chars: ['hsina', 'hsina'] }), h = g.fighters[0];
  RB.step(g, [{ a1: true }, {}]); RB.step(g, [{}, {}]);
  ok(h.state === 'attack' && P.pose(h, g, null, {}) === null, 'a special shows the drawing');
  const g2 = RB.newGame({ chars: ['hsina', 'hsina'] }), d = g2.fighters[0];
  RB.step(g2, [{ dodge: true }, {}]); RB.step(g2, [{}, {}]);
  ok(d.state === 'dodge' && P.pose(d, g2, null, {}) === null, 'a dodge shows the drawing');
}

// 5. calm mode (SHAKE: REDUCED): the idle holds its pose (no breath, no bounce), no stretch flashes
{
  const g = RB.newGame({ chars: ['hsina', 'hsina'] }), h = g.fighters[0];
  let first = null, moved = 0;
  for (let i = 0; i < 200; i++) {
    RB.step(g, [{}, {}]); g.events.length = 0;
    const J = P.pose(h, g, null, { calm: true });
    if (i > 20) { if (!first) first = J; moved = Math.max(moved, Math.hypot(J.neckB.x - first.neckB.x, J.neckB.y - first.neckB.y), Math.hypot(J.pel.x - first.pel.x, J.pel.y - first.pel.y)); }
  }
  ok(moved < 0.01, 'calm idle moves ' + moved);
  const g2 = RB.newGame({ chars: ['hsina', 'hsina'] }), j = g2.fighters[0];
  RB.step(g2, [{ lp: true }, {}]);
  for (let i = 0; i < 14; i++) { RB.step(g2, [{}, {}]); g2.events.length = 0; const J = P.pose(j, g2, null, { calm: true }); if (J) ok(J.P[I.sL] <= 1.02, 'calm: no stretch'); }
}
console.log('puppet test:', checks, 'checks passed · biggest joint move', maxJump.toFixed(1), 'px/tick · foot slide', maxSlide.toFixed(2),
  'px · foot off the floor', maxSink.toFixed(2), 'px · clips', JSON.stringify(clips));
