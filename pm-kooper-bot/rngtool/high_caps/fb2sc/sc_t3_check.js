/* Checks sc_t3_log.py logs against the High Caps phase 2 Super Charge carry (high_caps/hc_fb2sc.js: charge_live/nbg_model.js
 * turn + after, then the menu idle and the Power Bounce count of hc_fb2.js). Frame 0 = the Super Charge confirm (M).
 * From the true seed before frame 61 (the rays' end, where the page's lock puts its states), the coin's next draw and the lightning
 * phases fitted to the log: every frame's seed to the T3 menu and on to the target A, the bounces against the hits.
 * usage: node sc_t3_check.js LOG.json ... */
const NBG = require('../../charge_live/nbg_model.js'), SC = require('../hc_fb2sc.js'), R = require('../../pmrng_core.js');
const hx = s => parseInt(s, 16) >>> 0;
let bad = 0;
for (const f of process.argv.slice(2)) {
  const d = JSON.parse(require('fs').readFileSync(f)), L = d.log, m = d.marks, M = m.M;
  if (!m.D) { console.log(f, 'no target A', m); continue; }
  const coinF = [], boltF = [];
  L.forEach((x, i) => { for (const c of x.c) { if (c[0] === '80146d54') coinF.push(i - M); if (c[0] === 'e00bc194') boltF.push(i - M); } });
  // the lightning phases: every bolt frame of the log
  let ph = null; for (let p1 = 0; p1 < 130 && !ph; p1++) for (let p2 = 0; p2 < 220; p2++) { if (boltF.every((F, k) => true) && L.every((x, i) => x.c.filter(c => c[0] === 'e00bc194').length === NBG.bolts(i - M, p1, p2))) { ph = [p1, p2]; break; } }
  const nc = coinF.find(F => F >= 61), S0 = { s: hx(L[M + 61].s0), nc };
  const st = { s: S0.s, nc: S0.nc, ph, f0: 61 };
  const G = m.G - M, D = m.D - M, hp0 = L[m.G].hp;
  const res = SC.carry(st, G, { hp: hp0, vars: Object.assign(R.fbnbVars(2), { sinceSlam: 0 }) });
  // seeds from the turn's end to D
  const out = res.map(c => { const S = { s: c.S.s, nc: c.S.nc }; let ok = true, first = null;
    for (let F = c.f; F < D; F++) { if (S.s !== hx(L[M + F].s0)) { ok = false; first = F; break; } SC.idle(S, F, ph); }
    if (ok && S.s !== hx(L[m.D].s0)) { ok = false; first = D; }
    return { atk: c.atk, cc: c.cc, ko: c.ko, menu: c.f, okToD: ok, first, bounces: ok ? SC.bounces(S, D, ph, c.dmg0, Infinity) : null, dmg0: c.dmg0 }; });
  const good = out.find(o => o.okToD && o.menu === m.menu3 - M) || out.find(o => o.okToD);
  const dmg = []; for (let i = m.D; i < L.length - 1; i++) if (L[i + 1].bhp < L[i].bhp) dmg.push(L[i].bhp - L[i + 1].bhp);
  const menuTrue = m.menu3 - M;
  console.log(JSON.stringify({ f: require('path').basename(f), seed: d.seed, G, D, hp0, menuTrue, hits: d.hits, dmg, ph, nc, carry: out }));
  if (!good || good.bounces !== d.hits || good.menu !== menuTrue || (dmg.length && dmg[0] !== good.dmg0)) bad++;
}
console.log(bad ? 'MISMATCH ' + bad : 'all exact');
process.exit(bad ? 1 : 0);
