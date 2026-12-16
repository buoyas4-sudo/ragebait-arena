// Hsina frame table test (ours): node puppetlab/frames-test.js
// Checks puppetlab/frames-map.js against the game (js/core.js and js/roster.js, read only) and the owner's sheet list:
// every move id it names is one of Hsina's moves, every sheet in hsina-sheets.md (not rejected) is wired, every sheet
// file exists, and on each move the first hit frame shows exactly on the move's first hit tick (never before, never after).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
global.window = global;
global.RB = require('../js/core');
require('../js/roster');
require('./frames-map');
require('./sheets');
const MAP = global.FRAMES_MAP, SH = global.SHEETS, M = RB.MOVES.hsina;
const moves = {};
for (const k in M.normals) moves[M.normals[k].id] = M.normals[k];
for (const k of ['heavy', 'light', 'recover', 'super', 'max']) moves[M[k].id] = M[k];
let n = 0;
for (const [kind, m] of Object.entries(MAP)) {
  for (const id of m.moves || []) {
    const mv = moves[id];
    assert.ok(mv, kind + ': ' + id + ' is not one of Hsina\'s moves');
    const hits = m.hits || mv.a, beats = m.beats || [2, 2, 2], N = m.src.length * 6;
    assert.ok(hits, kind + ': ' + id + ' needs hits (no `a` in roster.js)');
    assert.equal(beats[0] + beats[1] + beats[2], N, kind + ': beats must add up to ' + N + ' frames');
    const at = t => SH.beat(t, hits[0], hits[1], mv.total, beats);
    assert.equal(at(hits[0] - 1), beats[0] - 1, kind + ': the last wind-up frame just before the first hit tick');
    assert.equal(at(hits[0]), beats[0], kind + ': the first hit frame on the first hit tick (' + hits[0] + ')');
    for (let t = 1; t <= mv.total; t++) { const i = at(t); assert.ok(i >= 0 && i < N && i >= at(t - 1), kind + ' tick ' + t + ': frame ' + i); n++; }
  }
}
const DIR = path.join(os.homedir(), 'IPTVORE/backups/ragebait-arena/frames-hsina');
if (fs.existsSync(path.join(DIR, 'hsina-sheets.md'))) { // the owner's list: every sheet he made is wired (or shown in the lab)
  const md = fs.readFileSync(path.join(DIR, 'hsina-sheets.md'), 'utf8'), table = md.split('\n').filter(l => /^\| hsina-/.test(l)).map(l => l.split('|')[1]).join(' ');
  const listed = new Set([...table.matchAll(/hsina-[a-z0-9-]+/g)].map(x => x[0]));
  const wired = new Set(Object.values(MAP).flatMap(m => m.src));
  for (const s of listed) { assert.ok(wired.has(s), s + ' is in hsina-sheets.md but not in frames-map.js'); assert.ok(fs.existsSync(path.join(DIR, s + '.png')), s + '.png missing'); }
  console.log('sheets listed by the owner: ' + listed.size + ', all wired');
} else console.log('(frames folder not here: sheet list not checked)');
console.log('frames test: ' + Object.keys(MAP).length + ' sets, ' + n + ' move ticks checked, all green');
