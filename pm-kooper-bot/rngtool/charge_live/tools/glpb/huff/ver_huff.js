/* v328: GLB.bounces (with Huff's Tuff Puffs) against huff_run.py logs: from the seed at the bounce's target A (frame 0) and the next coin,
 * every frame's start seed until the chain's last hit + 10, and the hit count. usage: node ver_huff.js LOG.json [B] ... */
const GLB = require('../../../gl_bounce.js'), fs = require('fs');
for (const fn of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(fn)), L = d.log, a = L.findIndex((x, i) => x.tA && i > 0 && L.slice(i + 40, i + 60).some(y => y.c.some(c => c[0] === '0xe00861ec')));
  if (a < 0) { console.log(fn, 'no bounce'); continue; }
  const nc = L.findIndex((x, i) => i >= a && x.c.some(c => c[0] === '0x80146d54')) - a;
  const hits = L.slice(a).filter(x => x.c.some(c => c[0] === '0xe00861ec')).length;     // (a kill's later effects draw other callers)
  const sparkF = L.slice(a, a + 400).map((x, i) => x.c.filter(c => c[0] === '0xe00861ec').length ? i : -1).filter(i => i >= 0);
  const B = +(process.env.B || 12), tr = [], c = { v: 70, H0: 49, P: 39, B, hp: 60, tuff: 0 };
  const n = GLB.bounces({ s: L[a].s0 >>> 0, nc }, 0, c, tr);
  const lastHit = sparkF[sparkF.length - 1], upto = Math.min(tr.length, lastHit + 10); let bad = -1;
  for (let f = 0; f < upto; f++) if ((tr[f] >>> 0) !== (L[a + f].s0 >>> 0)) { bad = f; break; }
  console.log(fn.split('/').pop(), 'A', a, 'nc', nc, 'hits (sparks frames)', sparkF.join(','), 'model hits', n, 'frames checked', upto, bad < 0 ? 'ALL MATCH' : 'first mismatch at frame ' + bad);
}
