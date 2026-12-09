/* Replays a page run of test_high_caps_fb2sc_page.js offline (its lock hypotheses, taps, bolts, hidden coin) through the tracker, frame
 * by frame as the page does, and follows the true turn-3 state (the render's truth.json): its share of the T3 states every second.
 * usage: node sc_replay.js PAGE.json HYPS.json TRUTH.json   (env HMAX) */
const SC = require('../hc_fb2sc.js'), fs = require('fs');
const P = JSON.parse(fs.readFileSync(process.argv[2])), H = JSON.parse(fs.readFileSync(process.argv[3])), t = JSON.parse(fs.readFileSync(process.argv[4])), hx = s => parseInt(s, 16) >>> 0;
const M = t.M, G = t.G - M, s61 = hx(t.s61);
let tph = null, tnc = null;
for (let p1 = 0; p1 < 130 && !tph; p1++) for (let p2 = 0; p2 < 220 && !tph; p2++) for (let n0 = 61; n0 < 110; n0++) { const S = { s: s61, nc: n0 }; let ok = true; for (let f = 61; f < G + 13; f++) { if (S.s !== hx(t.s0[M + f])) { ok = false; break; } SC.idle(S, f, [p1, p2]); } if (ok) { tph = [p1, p2]; tnc = n0; break; } }
const tk = SC.carry({ s: s61, nc: tnc, ph: tph, f0: 61 }, G, { hp: t.hp0 }).find(c => { const S = { s: c.S.s, nc: c.S.nc }; for (let f = c.f; f < t.RB - M; f++) SC.idle(S, f, tph); return S.s === hx(t.s0[t.RB]); });
console.log('truth', tph, tnc, 'G', G, tk.atk, tk.ko, 'menu', tk.f, 'in hyps', H.some(h => h[0] === s61 && h[1] === tnc && h[2][0] === tph[0] && h[2][1] === tph[1]));
const hyps = H.map(h => ({ s: h[0], nc: h[1], ph: h[2], w: h[3], f0: 61 }));
const T = SC.Tracker(hyps, { hmax: +process.env.HMAX || undefined, ncAll: !process.env.NONC });
const taps = P.taps, bolts = P.bolts.filter(b => b != null), hid = P.hid;
const t1 = Date.now();
for (let F = 61; F <= P.fEnd; F += 5) {
  const vis = f => { for (const [a, b] of hid) if (f + 10 >= a && f + 2 <= b && a <= F) return false; return true; };
  const near = f => taps.some(d => d <= F - 6 && d - f >= SC.TOL[0] && d - f <= SC.TOL[1]);
  SC.advance(T, F, F - 14, { vis, near, bolts: bolts.filter(b => b <= F), taps: taps.filter(d => d <= F - 6) });
  if ((F - 61) % 60 === 0 || F + 5 > P.fEnd) {
    const st = SC.states(T, F); let wt = 0; for (const o of st.S) { const S = { s: tk.S.s, nc: tk.S.nc }; for (let f = tk.f; f < o.f0; f++) SC.idle(S, f, tph); if (S.s === o.s && S.nc === o.nc && o.ph[0] === tph[0]) wt += o.w; }
    const ti = T.idle.find(p => p.S && p.ph[0] === tph[0] && p.ph[1] === tph[1] && p.f0 === 61 && hyps.length), rank = T.idle.slice().sort((a, b) => b.lw - a.lw).findIndex(p => p.ph[0] === tph[0] && p.ph[1] === tph[1]);
    console.log(F, 'idle', T.idle.length, 'kids', T.kids.length, 'T3 states', st.S.length, 'pDone', st.pDone.toFixed(2), 'true share', wt.toFixed(3), 'true-ph idle rank', rank, 'spawned', T.spawned, 'backfills', T.bf, T.bfG, (Date.now() - t1) + ' ms');
  }
}
