// Scans assets/voices/<id>/<line>_<n>.(wav|ogg|mp3|webm) and writes assets/voices/voices.js for the game.
// usage: node tools/voicelist.js [assetsDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const dir = path.join(process.argv[2] || 'assets', 'voices'), out = {}, h = crypto.createHash('md5');
if (fs.existsSync(dir)) for (const id of fs.readdirSync(dir)) {
  const d = path.join(dir, id); if (!fs.statSync(d).isDirectory()) continue;
  for (const f of fs.readdirSync(d).sort()) {
    const m = /^([a-z0-9_]+?)(?:_\d+)?\.(wav|ogg|mp3|webm)$/i.exec(f); if (!m) continue;
    ((out[id] = out[id] || {})[m[1].toLowerCase()] = out[id][m[1].toLowerCase()] || []).push(f);
    h.update(id + f + fs.statSync(path.join(d, f)).size);
  }
}
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'voices.js'), 'window.RAGEBAIT_VOICES = ' + JSON.stringify(out) + ';\nwindow.RAGEBAIT_VOICES_TAG = ' + JSON.stringify(h.digest('hex').slice(0, 8)) + ';\n');
let n = 0; for (const id in out) for (const l in out[id]) n += out[id][l].length;
console.log('voices.js:', n, 'clips for', Object.keys(out).length, 'speakers');
