/* v225: the page's Normal Boots Power Bounce (fb2_live.js fb2PBnb: the first hit on d + 45, the cap rolls on d + 70 + 26 k, each
 * passing roll's hit a frame after it, a hit's 359s by its damage from 15) against nbg_pb_log.py logs from T9 menu states (STATE=, the
 * runner's route: Goombario KO'd, Mario on 1 / 3 / 10, charge 15). From the target A (D) every frame's seed to the last roll, and the hits.
 * usage: node nbg_pb_check.js pb9_*.json */
'use strict';
const fs = require('fs'), path = require('path'), R = require('../pmrng_core.js');
const P130 = [78, 83, 113, 118], P220 = [18, 78, 88, 178], nb = (f, a, b) => (P130.includes(((f + a) % 130 + 130) % 130) ? 1 : 0) + (P220.includes(((f + b) % 220 + 220) % 220) ? 1 : 0);
const TH = (() => { const t = []; let c = 200; for (let i = 0; i < 30; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
function pb(s0, nc, d, ph, trace) {      // fb2PBnb from the state before frame d (d = 0 here): -> { n, trace }
  const S = { s: s0 >>> 0, nc }; let k = 0, hit = 0, nextHit = 45, n = null;
  for (let f = 0; f < 70 + 26 * 20; f++) {
    trace.push(S.s);
    for (let i = nb(f + d, ph[0], ph[1]); i; i--) S.s = R.randInt(S.s, 359)[0];
    if (f === 70 + 26 * k && k === hit - 1) { const r = R.randInt(S.s, 100); S.s = r[0]; if (r[1] > TH[k]) { n = k + 2; } else { k++; nextHit = f + 1; } }
    if (f === nextHit) { const dm = Math.max(1, 15 - hit); for (let i = dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6; i; i--) S.s = R.randInt(S.s, 359)[0]; hit++; nextHit = -1; }
    if (f === S.nc) { const r = R.randInt(S.s, 100); S.s = r[0]; S.nc += r[1] >= 70 ? 48 : 24; }
    S.s = R.adv(S.s);
    if (n != null) return { n, f };
  }
  return { n: k + 2, f: null };
}
const args = process.argv.slice(2), fxi = args.indexOf('--fixture'), FX = fxi >= 0 ? args.splice(fxi, 2)[1] : null, runs = [];
let fails = 0;
for (const file of args) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), L = d.log, D = d.D, name = path.basename(file);
  const s = L.slice(D).map(x => parseInt(x.s0, 16) >>> 0);
  let nc = null; for (let i = D; i < L.length; i++) if (L[i].c.some(c => c[0] === '80146d54')) { nc = i - D; break; }
  let best = null;
  for (let p2 = 0; p2 < 220 && !(best && best.full); p2++) for (let p1 = 0; p1 < 130; p1++) {
    const tr = [], o = pb(s[0], nc, D, [p1, p2], tr); let k = 0; while (k < tr.length && tr[k] === s[k]) k++;
    const full = k === tr.length; if (!best || k > best.k) best = { k, o, n: tr.length, ph: [p1, p2], full }; if (full) break;
  }
  const ok = best.full && best.o.n === d.hits;
  if (!ok) fails++; else runs.push({ file: name, s0: s[0].toString(16), nc, D, ph: best.ph, n: best.n, last: s[best.n - 1].toString(16), hits: d.hits, hp: d.hp });
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ': Mario ' + d.hp + ' HP, ' + best.o.n + ' bounces (game ' + d.hits + ' hits), seeds ' + best.k + ' / ' + best.n + ' from the target A (ph ' + best.ph + ')');
}
if (FX) fs.writeFileSync(FX, JSON.stringify({ about: 'v225: nbg_pb_log.py Power Bounces from T9 menu states (s from the target A)', runs }));
module.exports = { pb };
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
