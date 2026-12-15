// Frame table of every fighter's moves, measured in the real simulation against a still target.
// Run from the repo root: node docs/feel/frame-table.js  (writes docs/FRAME_TABLE.md; changes no game file)
const RB = require('../../js/core.js'); globalThis.RB = RB; require('../../js/roster.js');
const fs = require('fs'), path = require('path');
const R = RB.ROSTER, DUMMY = 'ramo', DIST = 70;
const NORMAL_KEYS = ['p1', 'p2', 'p3', 'k1', 'k2', 'up', 'sweep', 'ap', 'ak', 'stomp', 'dair', 'pound', 'nsig', 'ssig', 'dsig'];
// how a player reaches each normal with the real keys (F = light, G = heavy); lp/hp/lk/hk are never sent by any key
const REACH = {
  p1: 'F', p2: 'F F (string)', p3: 'F F F (string), down F then F', k1: 'side F', k2: 'side F F (string)', up: 'none (hp + up only)',
  sweep: 'down F', ap: 'air F', ak: 'air side F, air F F', stomp: 'none (hk + down in the air only)', dair: 'air down F',
  pound: 'air down G', nsig: 'G', ssig: 'side G', dsig: 'down G',
};
const AIR = { ap: 1, ak: 1, stomp: 1, dair: 1, pound: 1 };
const SPECIALS = [['light', 'side H', { a1: 1, r: 1 }], ['heavy', 'H', { a1: 1 }], ['recover', 'up H', { a1: 1, u: 1 }],
  ['super', 'POWER (N)', { a2: 1 }], ['max', 'MAX (down N)', { a2: 1, d: 1 }]];

function setup(id, dist, air, online) {
  const g = RB.newGame({ chars: [id, DUMMY], stocks: 9, shortHit: !!online });
  const [a, d] = g.fighters;
  a.x = -500; d.x = -500 + dist; a.facing = 1; d.facing = -1;
  if (air) for (const f of [a, d]) { f.y = -600; f.grounded = false; f.surface = null; f.state = 'air'; f.vy = 0; }
  g.events.length = 0;
  return g;
}
function begin(g, kind, key) { // returns the input for the first frame; normals start directly (no key needed)
  const a = g.fighters[0];
  if (kind === 'normal') {
    a.atk = { move: RB.MOVES[a.char].normals[key], type: 'normal', t: 0, hit: false, hitSet: {}, air: !a.grounded, chain: 1 };
    a.state = 'attack'; a.stateT = 0; return null;
  }
  a.meter = 200; return SPECIALS.find(s => s[0] === key)[2];
}
// one run: the dummy is untouchable until frame `until`; returns the first hit after it and what followed
function run(id, kind, key, o) {
  o = o || {};
  const g = setup(id, o.dist || DIST, kind === 'normal' && AIR[key], o.online), [a, d] = g.fighters;
  const first = begin(g, kind, key), off = first ? 1 : 0; // a key press starts the move one frame later
  let k = 0, hit = null, end = null, free = null, guard = 0;
  while (guard++ < 900) {
    const counted = !(g.hitstop || g.superFlash || g.freeze);
    const fr = counted ? k + 1 - off : null;
    d.invuln = fr !== null && fr <= (o.until || 0) ? 2 : (hit ? d.invuln : 0);
    if (o.never) d.invuln = 2;
    RB.step(g, [k === 0 && counted && first ? first : {}, {}]);
    if (counted) k++;
    const ev = g.events.find(e => e.type === 'hit' && e.by === 0);
    if (ev && !hit) hit = { f: k - off, freeze: g.hitstop };
    g.events.length = 0;
    if (end === null && k > 1 && a.state !== 'attack') end = k - off;
    if (hit && end !== null && free === null && d.state !== 'hitstun' && d.state !== 'held') free = k - off;
    if (o.never) { if (end !== null) break; continue; }
    if (hit && !o.after) break;
    if (hit && o.after && end !== null && free !== null) break;
    if (!hit && end !== null && k > end + off + 150) break; // a thrown object or eruption may still hit after the move
  }
  if (hit && o.after) hit.adv = free !== null && end !== null ? free - end : null;
  return { hit, end };
}
function windowOf(id, kind, key) {
  const frames = []; let u = 0;
  for (let i = 0; i < 80; i++) { const r = run(id, kind, key, { until: u }); if (!r.hit || r.hit.f <= u) break; frames.push(r.hit.f); u = r.hit.f; }
  return frames;
}
function ranges(fr) {
  if (!fr.length) return '-';
  const out = []; let s = fr[0], p = fr[0];
  for (const x of fr.slice(1).concat([null])) { if (x === p + 1) { p = x; continue; } out.push(s === p ? '' + s : s + '-' + p); s = p = x; }
  return out.join(', ');
}
function reach(id, kind, key) {
  const ok = []; // distances (px) at which it hits, shown as ranges: a gap means a dead zone
  for (let dd = 30; dd <= 1050; dd += 20) if (run(id, kind, key, { dist: dd }).hit) ok.push(dd);
  if (!ok.length) return 'none';
  const out = []; let s = ok[0], p = ok[0];
  for (const x of ok.slice(1).concat([null])) { if (x === p + 20) { p = x; continue; } out.push(s === p ? '' + s : s + '-' + p); s = p = x; }
  return out.join(', ');
}
// F-string replay: press F every `gap` frames from frame 0, count the hits of one string on a still target
function mash(id, dir, down, gap, air) {
  const g = setup(id, DIST, air), [a, d] = g.fighters;
  let hits = 0, chains = 0;
  for (let k = 0; k < 90; k++) {
    const press = k % gap === 0 && k < gap * 5;
    const inp = press ? { light: 1, r: dir > 0 ? 1 : 0, d: down ? 1 : 0 } : { r: dir > 0 && k < gap * 5 ? 1 : 0, d: down ? 1 : 0 };
    RB.step(g, [inp, {}]);
    hits += g.events.filter(e => e.type === 'hit' && e.by === 0).length;
    chains += g.events.filter(e => e.type === 'chain' && e.who === 0).length;
    g.events.length = 0;
  }
  return hits + '/' + (chains + 1);
}

const L = [];
L.push('# Frame table: all 14 fighters (measured ' + new Date().toISOString().slice(0, 10) + ')', '');
L.push('Made by `node docs/feel/frame-table.js` from the live code (js/core.js, js/roster.js); nothing in the game changes.');
L.push('Frames at 60 per second. Target: ' + DUMMY + ' standing still ' + DIST + ' px in front (air moves: both in the air).', '');
L.push('- **start** = first active frame (a move with start 5 hits on its 5th frame). **active** = frames the box can hit, measured.');
L.push('- **total** = frames until the fighter can act again on a whiff. **adv** = frames the attacker is free before the target on hit (+ = attacker first).');
L.push('- **freeze** = hit freeze on hit, offline / online (online caps it at 3 normal, 5 heavy, 8 POWER and MAX).');
L.push('- **reach** = feet-to-feet distances (px, tested from 30 to 1050 every 20) at which the move hits a standing target; two ranges = a dead zone between them.');
L.push('- **next** = chain routes in the code (lp/hp/lk/hk). No key sends lp, hp, lk or hk (js/main.js sends light, heavy, a1, a2, dodge), so these routes are dead in play. **F-string** = the route F actually takes.');
L.push('- **cancel** = on hit, H (special) may cancel it; POWER / MAX may cancel any normal that hits, if the meter is full.', '');

const STRING = { p1: 'p2', p2: 'p3', k1: 'k2', sweep: 'p3', ap: 'ak', ak: 'ap' };
const summary = [];
for (const id of R) {
  const N = RB.MOVES[id].normals, name = (RB.CHARS[id] && RB.CHARS[id].name) || id;
  L.push('## ' + name + ' (`' + id + '`)', '');
  L.push('| move | key | start | active | total | adv | freeze off/on | reach | next (dead) | F-string | cancel |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const key of NORMAL_KEYS) {
    const m = N[key]; if (!m) { L.push('| ' + key + ' | missing |'); continue; }
    const w = windowOf(id, 'normal', key), h = run(id, 'normal', key, { after: true }), on = run(id, 'normal', key, { online: true });
    const tot = run(id, 'normal', key, { never: true }).end;
    L.push('| ' + key + ' ' + m.name + ' | ' + REACH[key] + ' | ' + m.a[0] + ' | ' + ranges(w) + ' | ' + tot + ' | ' +
      (h.hit && h.hit.adv != null ? (h.hit.adv > 0 ? '+' : '') + h.hit.adv : '-') + ' | ' +
      (h.hit ? h.hit.freeze + ' / ' + (on.hit ? on.hit.freeze : '-') : '-') + ' | ' + reach(id, 'normal', key) + ' | ' +
      (m.next ? Object.entries(m.next).map(([b, t]) => b + '>' + t).join(' ') : '') + ' | ' + (STRING[key] || '') + ' | ' + (m.cancel ? 'yes' : 'no') + ' |');
  }
  L.push('', '| special | key | name | active (hit frames) | total | adv | freeze off/on | reach |', '|---|---|---|---|---|---|---|---|');
  for (const [key, label] of SPECIALS) {
    const mv = key === 'super' ? RB.MOVES[id].super : key === 'max' ? RB.MOVES[id].max : RB.MOVES[id][key];
    const w = windowOf(id, 'special', key), h = run(id, 'special', key, { after: true }), on = run(id, 'special', key, { online: true });
    const tot = run(id, 'special', key, { never: true }).end;
    L.push('| ' + key + ' | ' + label + ' | ' + (mv ? mv.name : '?') + ' | ' + ranges(w) + ' | ' + tot + ' | ' +
      (h.hit && h.hit.adv != null ? (h.hit.adv > 0 ? '+' : '') + h.hit.adv : '-') + ' | ' +
      (h.hit ? h.hit.freeze + ' / ' + (on.hit ? on.hit.freeze : '-') : '-') + ' | ' + reach(id, 'special', key) + ' |');
  }
  const m = [3, 5, 7, 9, 11].map(gp => gp + 'f ' + mash(id, 0, false, gp));
  const s = [3, 5, 7, 9, 11].map(gp => gp + 'f ' + mash(id, 1, false, gp));
  const dn = [3, 5, 7, 9, 11].map(gp => gp + 'f ' + mash(id, 0, true, gp));
  L.push('', 'F-string replay (press F every N frames, still target; hits / moves): F F F ' + m.join(', ') + '. side F F ' + s.join(', ') + '. down F F ' + dn.join(', ') + '.', '');
  summary.push(id);
  process.stderr.write(id + ' ');
}
fs.writeFileSync(path.join(__dirname, '..', 'FRAME_TABLE.md'), L.join('\n') + '\n');
process.stderr.write('\nwrote docs/FRAME_TABLE.md (' + summary.length + ' fighters)\n');
