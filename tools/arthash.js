// Writes <assetsDir>/art-hash.js: a short content hash per image, used as its cache key.
// Players then re-download only the pictures that really changed in a new build.
// usage: node tools/arthash.js <assetsDir>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const dir = process.argv[2] || 'assets', out = {};
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(png|jpg)$/i.test(f)) {
      const rel = path.relative(dir, p).split(path.sep).join('/');
      const key = /\.jpg$/i.test(rel) ? rel : rel.replace(/\.png$/i, '');
      out[key] = crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex').slice(0, 10);
    }
  }
})(dir);
fs.writeFileSync(path.join(dir, 'art-hash.js'), 'window.RAGEBAIT_ART_HASH = ' + JSON.stringify(out) + ';\n');
console.log('art-hash.js:', Object.keys(out).length, 'files');
