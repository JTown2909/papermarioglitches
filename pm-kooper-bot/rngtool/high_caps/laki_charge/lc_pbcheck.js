/* lc_pb.py runs (T1 Super Charge -> T2 Power Bounce, damage 4, 3, 2, 1, ...) against laki_model.bounces with first-hit damage 4 and
 * Normal Boots (26): the bounce count and every hit frame. usage: node lc_pbcheck.js RUNS.json */
const L = require('../laki_model.js'), runs = require(require('path').resolve(process.argv[2]));
let ok = 0;
for (const r of runs) {
  const n = L.bounces({ s: parseInt(r.seed, 16) >>> 0, nf: r.nf, nc: r.nc }, 0, 0, 4, 127, 26);
  const fr = r.hits.every((h, k) => h[0] === 44 + 26 * k + 1 || h[0] === 44 + 26 * k), good = n === r.hits.length;
  ok += good; console.log(r.seed, 'model', n, 'emulator', r.hits.length, 'dmg', r.hits.map(h => h[1]).join(','), 'hit frames', r.hits.map(h => h[0]).join(','), good ? '' : 'MISMATCH', fr ? '' : '(frames?)');
}
console.log(ok + ' / ' + runs.length + ' bounce counts match');
