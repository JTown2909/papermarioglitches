/* High Caps boss models for Blooper and Lakilester, in charge_live/high_caps.js's interface (HC_BOSSES[id]:
 * states(now), bounces(o, d), frameNow(now), pressT(d)). Load after high_caps.js, laki_model.js, laki_flowers.js and
 * powerbounce/blmodel.js. The lock pipelines hand their result to hcxSetLock(id, lock):
 *   lock = { t0: page ms of game frame 0, rate: ms per game frame, cands: [{ w, s, nf?, nc, f0 }] }  (s = seed at the start of frame f0)
 * Lakilester: the flower tracker + lakiFlowerSearch (laki_flowers.js) give cands with f0 = the first seen spawn, nf = f0, nc.
 * Blooper: the High Power Bounce Manipulator's coin lock (powerbounce/hpbm_template.html: st.lock / st.base) gives one seed at
 * frame 0 with its next coin frame; blBounces counts from frame 0 (blmodel.js, emulator-matched; threshold 90, 97 with Dodge Master). */
(function (G) {
  const HCX = G.HCX = G.HCX || { laki: null, blooper: null };
  G.hcxSetLock = (id, lock) => { HCX[id] = lock; };
  const H = () => (typeof hcDmg0 === 'function' ? { hcDmg0, hcHp } : (G.__hc || {}));
  const dmg0 = () => (H().hcDmg0 ? H().hcDmg0() : 1), hp = () => (H().hcHp ? H().hcHp() : Infinity);
  const clock = id => ({ frameNow: now => (HCX[id] ? (now - HCX[id].t0) / HCX[id].rate : -1e9), pressT: d => (HCX[id] ? HCX[id].t0 + d * HCX[id].rate : 0) });
  const laki = Object.assign({ name: 'Lakilester', supported: true, live: true,
    states: () => (HCX.laki ? HCX.laki.cands : []),
    bounces: (o, d) => G.LAKI_MODEL.bounces({ s: o.s, nf: o.nf, nc: o.nc }, o.f0, d, dmg0(), hp()) }, clock('laki'));
  const blooper = Object.assign({ name: 'Blooper', supported: true, live: true,
    states: () => (HCX.blooper ? HCX.blooper.cands : []),
    bounces: (o, d) => { const kill = (() => { let n = 0, s = 0; const h = hp(), d0 = dmg0(); while (s < h && n < 200) { s += Math.max(1, d0 - n); n++; } return n; })();
      return G.blBounces(o.s, d, { coinNext: o.nc, dm: !!(o.dm || G.hcxDM), dmg0: dmg0(), kmax: Math.max(1, kill - 2) }); } }, clock('blooper'));
  const HB = typeof HC_BOSSES !== 'undefined' ? HC_BOSSES : (G.__hc && G.__hc.HC_BOSSES);
  if (HB) { HB.laki = Object.assign(HB.laki || {}, laki); HB.blooper = Object.assign(HB.blooper || {}, blooper); }
  G.HCX_BOSSES = { laki, blooper };
})(typeof window !== 'undefined' ? window : globalThis);
