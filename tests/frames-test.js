// Run with node tests/frames-test.js. Use real PNG dimensions and the file:// loader.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
global.RB = require('../js/core');
global.window = global;
global.location = { protocol: process.argv.includes('--http') ? 'http:' : 'file:', search: '' };
global.Image = class {
  set src(url) {
    const name = url.split('?')[0];
    if (name.includes('/fighters/') && /\/(clean|packed|sheet|ssj)_/.test(name)) {
      const png = fs.readFileSync(path.join(__dirname, '..', name));
      this.width = png.readUInt32BE(16);
      this.height = png.readUInt32BE(20);
    }
    if (name.endsWith('/parts.png')) return this.onerror();
    this.onload();
  }
};
require('../assets/config');
require('../assets/frames-meta');
require('../js/assets');
require('../js/rig');
require('../js/roster');
ASSETS.load();
let count = 0, ticks = 0, draws = 0, depth = 0;
const ctx = new Proxy({
  save() { depth++; }, restore() { depth--; },
  drawImage(img, ...args) {
    assert.ok(img && args.every(Number.isFinite));
    draws++;
  },
  createLinearGradient() { return { addColorStop() {} }; },
}, { get: (obj, key) => obj[key] || ((...args) => {
  for (const v of args) if (typeof v === 'number') assert.ok(Number.isFinite(v), key);
}) });
for (const id of [...RB.ROSTER, 'eshiro_ssj']) {
  const sheets = ASSETS.frames(id);
  assert.ok(sheets?.idle, id);
  for (const [name, set] of Object.entries(sheets)) {
    assert.equal(set.length, 6, id + '.' + name);
    set.forEach((f, i) => {
      const { x, y, w, h } = f.src, scale = f.scale || set.scale;
      const label = [id, name, i].join('.');
      if (i) assert.ok(set[i - 1].src.x + set[i - 1].src.w + 4 <= x, label + ' overlapping poses');
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= f.img.width && y + h <= f.img.height, label);
      assert.ok(f.ax >= 0 && f.ax <= w && f.ay > 0 && f.ay <= h, label);
      assert.ok(scale > 0 && Number.isFinite(scale) && f.h > 0, label);
      if (name === 'walk' || (name === 'idle' && i < 5)) assert.ok(Math.abs(f.h * scale - 190) < 0.01, label);
      count++;
    });
  }
  const char = id.split('_')[0], moves = RB.MOVES[char], sec = RIG.makeSecondary();
  for (const move of [...Object.values(moves.normals), moves.light, moves.heavy, moves.recover, moves.super, moves.max]) {
    const type = move.kind === 'normal' ? 'normal' : move === moves.max ? 'super' :
      Object.keys(moves).find(key => moves[key] === move);
    const f = { char, x: 0, y: 0, vx: 0, vy: 0, facing: 1, idx: 0, state: 'attack', grounded: true,
      powerUp: id === 'eshiro_ssj' ? 1 : 0, atk: { move, type } };
    for (let t = 0; t <= move.total; t++) {
      f.atk.t = t;
      const [sheet, i] = RIG.frameFor(f, {}, sec);
      assert.ok(sheets[sheet]?.[i], [id, move.id, t, sheet, i].join('.'));
      if (move.id === 'risingcurse') assert.notDeepEqual([sheet, i], ['special', 2]);
      if (move.a && t >= move.a[0] && t <= move.a[1]) assert.notEqual(sheet, 'idle', move.id);
      if (move.id === 'chefspecial' && [12,18,24,30,40].includes(t)) assert.deepEqual([sheet, i], ['special', 4]);
      const before = draws;
      RIG.drawFighter(ctx, f, { frame: t, phase: 'play' }, sec, ASSETS, {});
      assert.equal(draws - before, 1, move.id);
      assert.equal(depth, 0);
      ticks++;
    }
  }
  const f = { char, state: 'air', wall: 1, facing: -1, vx: 0, vy: 1 };
  for (const state of ['idle', 'run', 'air']) {
    const cycle = new Set();
    for (let t = 0; t < 44; t++) {
      const actor = { char, state, stateT: t, vx: 8, vy: t - 14, djumpT: Math.max(0, 22 - t) };
      const [sheet, index] = RIG.frameFor(actor, {}, { stride: t % 6 });
      assert.ok(sheets[sheet]?.[index], id + ' ' + state);
      if (state === 'idle' && ['rouge', 'masteri', 'bishop'].includes(char)) assert.notEqual(index, 3);
      if (state === 'run' && char === 'masteri') assert.notEqual(index, 0);
      if (state === 'air') {
        assert.equal(sheet, 'jump');
        if (actor.djumpT > 17) assert.equal(index, 2);
        if (char === 'jokafi') assert.notEqual(index, 4);
      }
      cycle.add(sheet + index);
    }
    assert.ok(cycle.size >= 2, id + ' frozen ' + state);
  }
  for (let i = 0; i < 8; i++) RIG.updateSecondary(sec, f);
  assert.deepEqual(RIG.frameFor(f, {}, sec).slice(0, 2), ['wall', 1]);
  f.wall = 0; f.wallLock = 4;
  RIG.updateSecondary(sec, f);
  for (let j = 0; j < 50; j++) assert.equal(RIG.frameFor(f, {}, sec)[1], 4);
  f.state = 'idle';
  RIG.updateSecondary(sec, f);
  assert.equal(sec.wjT, 0);
}
for (const facing of [-1, 1]) {
  const g = RB.newGame({ chars: ['rikky', 'ramo'] });
  const [chef, foe] = g.fighters;
  chef.facing = facing; chef.x = 0; foe.x = facing * 360;
  const move = RB.MOVES.rikky.super;
  for (let t = 0; t < move.total; t++) move.tick(g, chef, { t });
  assert.deepEqual(g.entities.map(e => e.kind), ['dish', 'dish', 'dish', 'dish', 'pot']);
  for (const e of g.entities) {
    const n = e.kind === 'pot' ? 34 : 28;
    assert.equal(Math.sign(e.x), facing);
    assert.ok(Math.abs(e.x + n * e.vx - foe.x) < 0.001);
    assert.ok(Math.abs(e.y + n * e.vy + e.grav * n * (n - 1) / 2 - (foe.y - 60)) < 0.001);
  }
}
for (const direction of ['l', 'r']) {
  const g = RB.newGame({ chars: ['mayyoue', 'ramo'] });
  const f = g.fighters[0], sec = RIG.makeSecondary();
  const sequence = [];
  for (let t = 0; t < 44; t++) {
    RB.step(g, [t ? {} : { [direction]: true, a1: true }, {}]);
    assert.equal(f.atk.move.id, 'risingcurse');
    RIG.updateSecondary(sec, f);
    const pose = RIG.frameFor(f, g, sec).slice(0, 2).join('.');
    if (sequence.at(-1) !== pose) sequence.push(pose);
  }
  // Moving left lands on the starting stage's elevated platform.
  const recovery = direction === 'l' ? ['jump.5', 'idle.0'] : ['jump.3'];
  assert.deepEqual(sequence, ['combo.4', 'punch.5', 'special.3', 'jump.2', ...recovery]);
}
for (const [char, key, t, expected] of [
  ['masteri', 'heavy', 11, 'whisky.3'],
  ['bishop', 'heavy', 12, 'special.1'], ['bishop', 'heavy', 18, 'special.1'],
  ['hsina', 'super', 19, 'special.4'], ['hsina', 'super', 20, 'hurt.3'],
  ['jokafi', 'light', 21, 'combo.3'], ['jokafi', 'heavy', 14, 'punch.1'],
  ['buoya', 'heavy', 12, 'special.1'], ['buoya', 'heavy', 16, 'special.0'],
  ['zoubir', 'recover', 6, 'punch.3'], ['zoubir', 'recover', 14, 'jump.1'],
]) {
  const move = RB.MOVES[char][key];
  const f = { char, state: 'attack', atk: { move, t } };
  assert.equal(RIG.frameFor(f, {}, {}).slice(0, 2).join('.'), expected, move.id);
}
assert.equal(count, 1032);
console.log(count, 'frames and', ticks, 'attack ticks passed');

