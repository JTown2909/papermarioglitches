/* High Caps, Final Bowser phase 2 strat "T1 Peach Beam + Do Nothing / T2 Super Charge + Do Nothing / T3 Power Bounce" (boss "fb2sc").
 * Pure parts (node: module.exports; the page: window.HCFB2SC). The page part (the lock off the Super Charge's rays with the engine's
 * fb2 profile, the carry through Bowser's turn 2, the coin re-check, the plan) is in hc_fb2sc_page.js.
 * Frame 0 = Mario's Super Charge confirm (as charge_live/nbg_model.js). The page's fb2 lock gives states at the rays' end (f0 = 61:
 * the seed before frame 61, the coin's next draw nc, the lightning phases ph = [p130, p220]). From there:
 *  - the partner's Do Nothing on frame G (the Strategies list's A): nbg_model.js turn() (Bowser's AI on G + 13 with turn 2's vars,
 *    his Close Call roll when Mario is in Danger) and after() (the attack to the turn 3 menu: a dodge, a guarded or unguarded hit, a
 *    KO and the Life Shroom's revive), then the menu's idle frames (lightning, coin, step);
 *  - the Power Bounce with the target A on frame d: the first hit on d + 45, one every P frames (the boots: Normal 26), the cap roll
 *    one frame before each next hit (rand_int(100) <= 120, 72, 43, 25, 15, 9, 5, 3, 1, 0 ...), each hit's stars by its damage.
 * Damage on Final Bowser phase 2 (emulator, sc_t3_log.py: 7 runs, Normal Boots, Super Charge +3, Bowser 89 HP): the first hit does 2,
 * then 1, 1, ... - after a Close Call dodge and after a KO with the Life Shroom alike (the charge is kept through the revive): the jump's
 * base (Normal Boots 1) + the charge (3) - Bowser's defence (2), at least 1, one less a bounce. */
(function (G) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports;
  const NBG = () => (NODE ? require('../charge_live/nbg_model.js') : G.NBG);
  const Rc = () => (NODE ? require('../pmrng_core.js') : (G.PMRNG || G.R));
  const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function randInt(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
  const A130 = [78, 83, 113, 118], A220 = [18, 78, 88, 178];
  const lightAt = (f, ph) => { const a = ((f + ph[0]) % 130 + 130) % 130, b = ((f + ph[1]) % 220 + 220) % 220; let n = 0; for (const x of A130) if (x === a) n++; for (const x of A220) if (x === b) n++; return n; };
  /* one menu frame F of S = { s, nc }: lightning, the coin if due, the step. Returns true / false for a coin draw (shine or not), else null */
  function idle(S, F, ph) { for (let i = lightAt(F, ph); i > 0; i--) randInt(S, 359); let c = null; if (F === S.nc) { c = randInt(S, 100) >= 70; S.nc += c ? 48 : 24; } S.s = adv(S.s); return c; }
  const TH = (() => { const t = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
  const nstars = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  const per = () => (typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 26);
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return 200; let n = 0, s = 0; while (s < hp && n < 200) { s += Math.max(1, dmg0 - n); n++; } return n; };
  /* the bounces with the target A on frame d, S = the state at the start of d */
  function bounces(S0, d, ph, dmg0, hp) {
    const st = { s: S0.s >>> 0 }, kill = killHits(hp, dmg0), P = per(); let nc = S0.nc, k = 0, hit = 0;
    for (let f = d; f < d + 45 + P * 63; f++) {
      for (let i = lightAt(f, ph); i > 0; i--) randInt(st, 359);
      if (f === d + 44 + P * (k + 1) && k === hit - 1) { if (randInt(st, 100) > TH[k]) return k + 2; k++; }
      if (f === d + 45 + P * hit) { if (hit >= kill) return hit; for (let i = nstars(Math.max(1, dmg0 - hit)); i > 0; i--) randInt(st, 359); hit++; if (hit >= kill) return hit; }
      if (f === nc) nc += randInt(st, 100) >= 70 ? 48 : 24;
      st.s = adv(st.s);
    }
    return k + 2;
  }
  /* Bowser's vars before turn 2 (T1's Peach Beam: no Star Rod; T1's own attack unknown -> the Body Slam / Claw flags) */
  const FLAGS = [[true, true, 1 / 3], [false, true, 1 / 3], [true, false, 1 / 3]];
  function vars2(so, co) { const v = Rc().fbnbVars(2); if (!so) v.sinceSlam = 0; if (!co) v.sinceClaw = 0; return v; }
  /* the base damage: Normal Boots 1 (Super 2, Ultra 3) + the charge - Bowser's defence 2 (phase 2 after the Peach Beam; measured above) */
  const DEF = 2;
  function dmg0Of(boots, charge) { const b = boots === 'ultra' ? 3 : boots === 'super' ? 2 : 1; return Math.max(1, b + charge - DEF); }
  /* the carry from the lock state st = { s, nc, ph, f0 = 61 } with the Do Nothing on frame G, to the turn 3 menu. o = { hp (Mario's HP
   * before Bowser's turn), vars (else each of FLAGS), gd (guard share of a hit, default 0.7), shroom (a Life Shroom left, default true),
   * boots, charge (default 3) }. Returns [{ S (the state before frame f), f (the menu frame), atk, cc, ko, hp, dmg0, w }] */
  function carry(st, G0, o) {
    o = o || {}; const N = NBG(), out = [], hp = o.hp != null ? o.hp : 2, gdW = o.gd != null ? o.gd : 0.7, ch = o.charge != null ? o.charge : 3;
    const flags = o.vars ? [[null, null, 1]] : FLAGS;
    for (const [so, co, wf] of flags) {
      const v = o.vars || vars2(so, co), f0 = st.f0 || 61;
      if (G0 + N.K.dnAI < f0) continue;
      const r = N.turn({ s: st.s >>> 0, nc: st.nc, inst: [] }, f0, { move: 'donothing', G: G0, vars: v, ph: st.ph, danger: hp <= 5 });
      if (!r.S) continue;
      const hit = !!N.HIT.g[r.atk] && !(r.cc != null && r.cc < 30);
      for (const [gd, wg] of hit ? [[true, gdW], [false, 1 - gdW]] : [[true, 1]]) {
        const c = N.after(r.S, r.f, { atk: r.atk, aiAt: r.aiAt, cc: r.cc, hp, gd, ph: st.ph, shroom: o.shroom !== false });
        if (!c) continue;
        out.push({ S: { s: c.S.s >>> 0, nc: c.S.nc }, f: c.f, atk: r.atk, cc: r.cc, ko: c.ko, hp: c.hp, gd: hit ? gd : null, dmg0: dmg0Of(o.boots, ch), w: wf * wg });
      }
    }
    return out;
  }
  const API = { lightAt, idle, bounces, carry, vars2, dmg0Of, killHits, FLAGS, randInt, adv };
  if (NODE) module.exports = API; else G.HCFB2SC = API;
})(typeof window !== 'undefined' ? window : globalThis);
