// relock simulation: windows W, kinds; coin events from the true state; how many starts until the true state holds >= 0.9
const G = require(require('path').join(__dirname, '..', '..', 'gl_bounce.js'));
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; }; }
function events(o, n, R, jit) {
  // the coin's spin starts: a draw every tick; a start with no draw 24 frames after a shine's draw
  const E = []; let s = o.s >>> 0, nc = o.nc;
  for (let f = 0; f < n; f++) { s = G.extra(s, o, f); if (f === nc) { const r = G.rint(s, 100); s = r[0]; E.push({ f: f + (R() - 0.5) * 2 * jit, d: true, c: 0.9 }); if (r[1] >= 70) E.push({ f: f + 24 + (R() - 0.5) * 2 * jit, d: false, c: 0.9 }); nc = f + (r[1] >= 70 ? 48 : 24); } s = G.rint(s, 1)[0]; }
  return E.sort((a, b) => a.f - b.f);
}
const W = +process.argv[2] || 1000, kind = process.argv[3] || 'none', T = +process.argv[4] || 12, jit = +(process.argv[5] || 0.3);
const R = rng(7); const res = [];
for (let t = 0; t < T; t++) {
  const anchor = (R() * 4294967296) >>> 0, ntrue = Math.floor(R() * W); let s = anchor; for (let i = 0; i < ntrue; i++) s = G.adv(s);
  const o = { s, nc: Math.floor(R() * 24) }; if (kind === 'lantern') o.lantern = true; if (kind === 'bits') o.bits = [0, 1, 2].map(() => Math.floor(R() * 6));
  // the page's g0 is 2 frames before the first drawing start; build the events on the true state's clock shifted by 100 frames
  const g = 100, E = events(o, 900, R, jit).map(e => ({ f: e.f + g, d: e.d, c: e.c }));
  let need = null, t0 = Date.now(), ms = 0;
  for (let k = 3; k <= E.length; k++) {
    const Ek = E.slice(0, k), t1 = Date.now(), L = G.relock(anchor, 0, W, Ek, kind === 'none' ? null : kind, { keep: 200 }); ms = Date.now() - t1;
    if (!L) continue; const S = G.merge(L.states); const top = S[0];
    // the truth at g0: the true state advanced (g0 - g) frames
    const tr = G.idle(o, L.g0 - g), q = top && G.idle(top, 8), qt = G.idle(tr, 8);
    if (top && q.s === qt.s && q.nc === qt.nc && top.w >= 0.9) { need = { k, secs: +((Ek[k - 1].f - E[0].f) / 30).toFixed(1), ms }; break; }
  }
  res.push(need); console.log(t, ntrue, JSON.stringify(need));
}
const ok = res.filter(x => x); ok.sort((a, b) => a.secs - b.secs);
console.log('W', W, kind, 'locked', ok.length, '/', T, 'median s', ok.length ? ok[ok.length >> 1].secs : null, 'starts', ok.length ? ok[ok.length >> 1].k : null);
