/* High Caps: Lakilester (Flower Fields boss, battle 0x1905, stage flo_01), JP. Emulator-verified model (high_caps/laki_pb_log.py).
 * Battle-menu / target-screen RNG per frame, in this order:
 *   F  background flower spawn (stage RandomFlowers.inc.c EVS_RandomFlowers_Background): rand_int(250) x, rand_int(40) z,
 *      rand_int(30) life, rand_int(20) wait; the next spawn 20 + wait frames later (the flower effect itself draws nothing: type 0)
 *   R  Power Bounce cap roll rand_int(100) on d + 69 + 26k (k = 0, 1, ...), passes while value <= c_k, c_0 = 150,
 *      c_{k+1} = floor(c_k * 75 / 100) (Lakilester's powerBounceChance 75; c starts from 200 * 75 / 100)
 *   H  each hit on d + 44 + 26k: rand_int(359) per damage-number shard, 6 / 8 / 10 / 11 for damage < 3 / < 5 / < 9 / >= 9
 *   C  the HUD coin shine rand_int(100): next coin +48 if >= 70 else +24
 *   S  the frame's step rand_int(1)
 * Presses: target-screen A on frame d, then A on d + 43 + 26k (any of d + 40 .. d + 43 works) before each landing.
 * A failed roll still counts the hit after it (as the phase 2 model: bounces = k + 2 on the failing roll k). Lakilester: 50 HP, defence 0. */
(function (G) {
  const M = 0xFFFFFFFF;
  const adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0;
  function internal(s, mx) { const d = Math.floor(M / (mx + 1)) || 1; for (;;) { s = adv(s); const v = Math.floor(s / d); if (v <= mx) return [s, v]; } }
  function rint(s, mx) { if (mx === 0) return [s, 0]; if (mx === 1) { const r = internal(s, 1000); return [r[0], r[1] >= 501 ? 1 : 0]; } if (mx === 100) { const r = internal(s, 1009); return [r[0], Math.floor(r[1] / 10)]; } return internal(s, mx); }
  const TH = (() => { const t = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * 75 / 100); t.push(c); } return t; })();
  const shards = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  /* one idle frame f of state S = { s, nf, nc } (next flower frame, next coin frame); returns the flower drawn if any */
  function idle(S, f) {
    let fl = null;
    if (f === S.nf) { let r = rint(S.s, 250); const x = r[1]; r = rint(r[0], 40); const z = r[1]; r = rint(r[0], 30); const l = r[1]; r = rint(r[0], 20); S.s = r[0]; S.nf = f + 20 + r[1]; fl = { f, x, z, life: l, wait: r[1] }; }
    if (f === S.nc) { const r = rint(S.s, 100); S.s = r[0]; S.nc += r[1] >= 70 ? 48 : 24; }
    S.s = rint(S.s, 1)[0];
    return fl;
  }
  /* bounces for state S0 (at the start of frame f0 <= d), target-screen A on frame d; dmg0 = the first hit's damage, hp = HP left */
  /* per: frames between hits by boots (12-08 emulator, this fight, same seed and confirm frame: Normal 26, Super 39, Ultra 27; the
   * first hit stays on d + 44 and roll k stays one frame before hit k + 1); default the page's Boots setting (window.hcBootsPer), else 26 */
  function bounces(S0, f0, d, dmg0, hp, per) {
    const S = { s: S0.s, nf: S0.nf, nc: S0.nc }; for (let f = f0; f < d; f++) idle(S, f);
    dmg0 = dmg0 || 1; hp = hp || Infinity;
    const P = per || (typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 26);
    let k = 0, hit = 0, dmg = 0;
    for (let f = d; f < d + 44 + P * 65; f++) {
      if (f === S.nf) { let r = rint(S.s, 250); r = rint(r[0], 40); r = rint(r[0], 30); r = rint(r[0], 20); S.s = r[0]; S.nf = f + 20 + r[1]; }
      if (f === d + 43 + P * (k + 1) && k === hit - 1) { const r = rint(S.s, 100); S.s = r[0]; if (r[1] > TH[k]) return k + 2; k++; }
      if (f === d + 44 + P * hit) { const dm = Math.max(1, dmg0 - hit); for (let i = shards(dm); i; i--) S.s = rint(S.s, 359)[0]; hit++; dmg += dm; if (dmg >= hp) return hit; }
      if (f === S.nc) { const r = rint(S.s, 100); S.s = r[0]; S.nc += r[1] >= 70 ? 48 : 24; }
      S.s = rint(S.s, 1)[0];
    }
    return k + 2;
  }
  const API = { adv, rint, TH, idle, bounces, FIRST_HIT: 44, PERIOD: 26, PERIODS: { normal: 26, super: 39, ultra: 27 }, ROLL: 69, PRESS_OFF: 43 };
  if (typeof module !== 'undefined') module.exports = API; else G.LAKI_MODEL = API;
})(typeof window !== 'undefined' ? window : globalThis);
