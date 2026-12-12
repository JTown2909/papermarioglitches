/* High Caps Lakilester lock vs single bad flowers (12-08 console 16:57-17:00, "it never locked and kept resetting"): the lock's one
 * state matched 12 coin shines in a row and was then thrown out by one flower, six times. A flower is now evidence: short tracks
 * (seen < 30 frames) are ignored and a state goes only after 3 misses in a row (4 once coin shines confirm it); a hit clears it. */
'use strict';
const path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LM = require(path.join(H, 'high_caps/laki_model.js')); globalThis.LAKI_MODEL = LM;
let reset = 0; globalThis.hcxSetLock = (id, l) => { if (l === null) reset++; };
const API = require(path.join(H, 'high_caps/hc_live.js'));
// a true state and its flowers
const c0 = { s: 0x1234abcd, nf: 0, nc: 7, f0: 0, w: 1 }, S = { s: c0.s, nf: c0.nf, nc: c0.nc }, fl = [];
for (let f = 0; f < 900; f++) { const x = LM.idle(S, f); if (x) fl.push({ f: x.f, x: x.x }); }
const rate = 33.43, T0 = 1000, mk = () => ({ t0: T0, rate, cands: [Object.assign({}, c0)], anch: [], canch: [] });
// true flowers keep it; misses accumulate only in a row
let L = mk(); for (const o of fl.slice(3, 10)) API.hcxLakiPrune1(L, { f: o.f, x: o.x, lifeSeen: 60 }, T0, rate);
ok(L.cands.length === 1 && (L.cands[0].miss || 0) === 0, 'the true state survives its own ' + 7 + ' flowers');
const bad = o => ({ f: o.f, x: (o.x + 120) % 250, lifeSeen: 60 });
L = mk(); API.hcxLakiPrune1(L, bad(fl[10]), T0, rate); API.hcxLakiPrune1(L, bad(fl[11]), T0, rate);
ok(L.cands.length === 1 && L.cands[0].miss === 2, 'two misread flowers in a row do not drop the lock (misses 2)');
API.hcxLakiPrune1(L, { f: fl[12].f, x: fl[12].x, lifeSeen: 60 }, T0, rate);
ok(L.cands.length === 1 && L.cands[0].miss === 0, 'a matching flower clears the misses');
L = mk(); L.canch = [{}, {}, {}]; for (let i = 13; i < 16; i++) API.hcxLakiPrune1(L, bad(fl[i]), T0, rate);
ok(L.cands.length === 1, 'with 3 coin anchors, 3 misses in a row still keep it (limit 4)');
L = mk(); for (let i = 13; i < 16; i++) API.hcxLakiPrune1(L, bad(fl[i]), T0, rate);
// v17 (12-12 console: the held state was the true one each time it was dropped on 3 misses): the last state is kept, doubtful, and the
// flowers are searched again; it goes after 7 misses in a row
ok(reset === 0 && L.cands.length === 1 && L.doubt > 0, 'without coin anchors, 3 misses in a row keep the last state (doubtful), not a reset');
for (let i = 16; i < 20; i++) API.hcxLakiPrune1(L, bad(fl[i]), T0, rate);
ok(reset === 1, '7 misses in a row drop it (the read starts over)');
// the two console logs: every reset there came from one flower after a coin-confirmed lock - most were short tracks (now ignored),
// the rest one miss each (now 1 of the 3-4 a state may take in a row)
const fs = require('fs'), U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
for (const fn of ['497c7a22-pm-rng-log-2026-12-08_17-00-27.json', '2d473f31-pm-rng-log-2026-12-08_17-13-48.json']) {
  if (!fs.existsSync(U + fn)) { console.log('skip ' + fn + ' (not here)'); continue; }
  const ev = JSON.parse(fs.readFileSync(U + fn, 'utf8')).events; let n = 0, single = 0, short = 0;
  ev.forEach((e, i) => { if (e.ev !== 'hcxLakiPrune' || e.to !== 0) return; n++; const f = ev.slice(0, i + 1).reverse().find(x => x.ev === 'hcxFlower'); if (!f) return; if (f.seen < 30) short++; else single++; });
  const coinRun = ev.filter(e => e.ev === 'hcxLakiCoin' && Math.abs(e.fm - e.p) <= 1.5).length;
  ok(n > 0 && short + single === n, fn.slice(9, 33) + ': ' + n + ' resets, each on one flower (' + short + ' short tracks now ignored, ' + single + ' one-miss); ' + coinRun + ' coin shines had matched the locks');
}
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
