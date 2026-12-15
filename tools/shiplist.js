// Prints every file the game needs (one per line, relative to the game folder) by reading the FILES list in js/assets.js.
const fs = require('fs'), vm = require('vm');
const win = { location: { search: '' } };
const ctx = { window: win, document: { currentScript: null, scripts: [], createElement: () => ({}) }, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('assets/frames-meta.js', 'utf8'), ctx);
vm.runInContext(fs.readFileSync('js/assets.js', 'utf8'), ctx);
const voiceDir = 'assets/voices', voices = [];
if (fs.existsSync(voiceDir)) for (const id of fs.readdirSync(voiceDir)) { const d = voiceDir + '/' + id; if (fs.statSync(d).isDirectory()) fs.readdirSync(d).filter(f => /\.(wav|ogg|mp3|webm)$/i.test(f)).forEach(f => voices.push(d + '/' + f)); }
const mapArt = fs.existsSync('assets/stage/maps') ? fs.readdirSync('assets/stage/maps').filter(f => /\.(png|jpg)$/.test(f)).map(f => 'assets/stage/maps/' + f) : [];
const files = win.ASSETS.FILES.map(n => 'assets/' + n + (/\.(jpg|png)$/.test(n) ? '' : '.png'));
['index.html', 'assets/config.js', 'assets/frames-meta.js', 'assets/art-hash.js', 'assets/voices/voices.js', ...voices, ...mapArt, ...fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...files]
  .forEach(f => console.log(f));
