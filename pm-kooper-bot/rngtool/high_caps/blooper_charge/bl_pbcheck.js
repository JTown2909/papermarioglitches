const fs = require('fs'); const { blBounces } = require('../../powerbounce/blmodel.js');
for (const i of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(process.env.DIR + '/pb' + i + '.json')); const L = d.log, m = d.marks, D = m.pbA, f0 = D - 30;
  let nc = null; for (let f = f0; f < L.length; f++) if (L[f].c.some(x => x[0] === '0x80146d54')) { nc = f; break; }
  const hp = d.bhp, drops = []; let prev = null; hp.forEach((h, j) => { if (prev != null && h < prev) drops.push(prev - h); prev = h; });
  const hp0 = L[D].bs != null ? null : null;
  let kill = 0, s = 0, hpStart = hp[0] + 0; while (s < hpStart && kill < 200) { s += Math.max(1, 3 - kill); kill++; }
  const pred = blBounces(L[f0].s0, D - f0, { coinNext: nc - f0, dmg0: 3, kmax: Math.max(1, kill - 2) });
  console.log('run', i, 'seed', d.seed.toString(16), 'd', D, 'emu hits', drops.length, 'dmg', JSON.stringify(drops.slice(0, 6)), 'HP start', hpStart, '| model', pred);
}
