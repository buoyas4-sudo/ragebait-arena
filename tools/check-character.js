#!/usr/bin/env node
// Checks that a fighter is fully wired into Ragebait Arena.
// usage: node tools/check-character.js <id>      (e.g. node tools/check-character.js bishop)
// Prints one line per item: OK / MISSING, then exits 1 if anything required is missing.
const fs = require('fs'), path = require('path');
const id = (process.argv[2] || '').toLowerCase();
if (!/^[a-z][a-z0-9]*$/.test(id)) { console.log('usage: node tools/check-character.js <id>  (lowercase letters/digits)'); process.exit(2); }
const root = path.join(__dirname, '..');
const read = f => { try { return fs.readFileSync(path.join(root, f), 'utf8'); } catch (e) { return ''; } };
let bad = 0;
const row = (ok, what, hint, optional) => {
  if (!ok && !optional) bad++;
  console.log((ok ? 'OK      ' : optional ? 'OPTIONAL' : 'MISSING ') + ' ' + what + (ok || !hint ? '' : '  -> ' + hint));
};

// ---- art
const dir = 'assets/fighters/' + id + '/';
['idle', 'walk', 'run', 'air', 'punch', 'kick', 'special'].forEach(n =>
  row(fs.existsSync(path.join(root, dir + 'sheet_' + n + '.png')), dir + 'sheet_' + n + '.png', 'core sheet: 6 frames in one row, white background, facing right'));
['hurt', 'combo', 'jump', 'wall'].forEach(n =>
  row(fs.existsSync(path.join(root, dir + 'sheet_' + n + '.png')), dir + 'sheet_' + n + '.png', 'extra AI sheet (game falls back to older frames without it)', true));
row(fs.existsSync(path.join(root, dir + 'head.png')), dir + 'head.png', 'square head icon for the HUD / select screen');
row(fs.existsSync(path.join(root, 'assets/victory/' + id + '.png')), 'assets/victory/' + id + '.png', 'victory card');

// ---- code registration
const roster = read('js/roster.js'), assets = read('js/assets.js'), core = read('js/core.js'), main = read('js/main.js'), test = read('tests/sim-test.js');
const has = (src, re) => re.test(src);
row(has(roster, new RegExp('const ' + id + ' = \\{')), 'js/roster.js: const ' + id + ' = { stats, normals, heavy, light, super, max, frames, victoryCaption }');
row(has(roster, new RegExp('const DEFS = \\{[^}]*\\b' + id + '\\b')), 'js/roster.js: listed in DEFS');
row(has(roster, new RegExp("RB\\.ROSTER = \\[[^\\]]*'" + id + "'")), 'js/roster.js: listed in RB.ROSTER');
row(has(roster, new RegExp('\\n    ' + id + '\\s*\\(')), 'js/roster.js: draw hook ' + id + '(ctx, f, g) {} in the per-fighter effects table', 'add `' + id + '() {},` if the sheets draw everything');
const lists = (assets.match(/\[[^\[\]]*'rouge'[^\]]*\]/g) || []); // the hard-coded fighter-id arrays
row(lists.length >= 2 && lists.every(l => l.indexOf("'" + id + "'") >= 0), "js/assets.js: in BOTH fighter lists (FILES list ~line 21 and buildFrames list ~line 338)");
row(has(core, new RegExp('\\n\\s*' + id + ': \\{ power:')), 'js/core.js: BALANCE entry { power, tough }', 'start at { power: 1, tough: 1 } then tune with tools/balance.js');
row(has(main, new RegExp('\\n\\s*' + id + ": \\{ shape: '")), 'js/main.js: HITTHEME entry (hit chunks + comic words)');
row(has(main, new RegExp('\\n\\s*' + id + ": \\['")), 'js/main.js: MOVELIST entry (specials / POWER / MAX names)');
row(has(test, new RegExp("'" + id + "'")), 'tests/sim-test.js: roster list + matchup map updated');

console.log(bad ? '\n' + bad + ' required item(s) missing for ' + id : '\nAll required items present for ' + id);
process.exit(bad ? 1 : 0);
