// Iteratively nudges BALANCE until every fighter's CPU win rate sits near 50%.
const { execFileSync } = require('child_process');
const fs = require('fs');
let bal = {"ramo":{"power":0.896,"tough":0.939},"abdo":{"power":0.941,"tough":0.965},"zoubir":{"power":0.934,"tough":0.962},"rikky":{"power":0.935,"tough":0.961},"kalimiro":{"power":1.066,"tough":1.041},"rouge":{"power":1.065,"tough":1.04},"masteri":{"power":1.022,"tough":1.013},"bishop":{"power":1.109,"tough":1.067}};
for (let it = 0; it < +process.argv[2]; it++) {
  fs.writeFileSync(__dirname + '/bal.json', JSON.stringify(bal));
  const out = execFileSync('node', [__dirname + '/balance.js', '6', __dirname + '/bal.json']).toString();
  const rates = {}; out.trim().split('\n').forEach(l => { const [c, r] = l.trim().split(/\s+/); rates[c] = parseFloat(r) / 100; });
  const spread = Math.max(...Object.values(rates)) - Math.min(...Object.values(rates));
  console.log('iter', it, 'spread', (spread * 100).toFixed(1), JSON.stringify(rates));
  for (const c in bal) { const e = rates[c] - 0.5, k = 0.2;
    bal[c].power = +Math.max(0.75, Math.min(1.3, bal[c].power * (1 - e * k))).toFixed(3);
    bal[c].tough = +Math.max(0.8, Math.min(1.25, bal[c].tough * (1 - e * k * 0.6))).toFixed(3); }
}
console.log(JSON.stringify(bal));
