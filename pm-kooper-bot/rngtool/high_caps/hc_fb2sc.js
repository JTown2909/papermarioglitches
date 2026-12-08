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
  const Rc = () => (NODE ? require('../pmrng_core.js') : (G.PMRNG || (typeof R !== 'undefined' ? R : null)));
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
  /* ---------- the tracker: the lock's states through the partner's Do Nothing (frame G unknown) and Bowser's turn to the T3 menu ----------
   * The Do Nothing is not seen on the page (the Strategies list's close needs the target screen saved, which High Caps keeps for the Power
   * Bounce; the status bar stays up through Bowser's turn), so every frame G from GMIN on is a hypothesis: each lock state runs idle
   * (lightning, coin, step) and on each frame G spawns the turn (Bowser's AI on G + 13, the Close Call roll in Danger, the attack to the
   * T3 menu: carry()). The coin stays in view through the partner's menu, Bowser's turn and the T3 menu (emulator renders), so every coin
   * draw of a hypothesis is checked against the shines seen: a predicted shine with a tap near it (tap's draw frame - draw in TOL) x
   * (1 - PMISS), without one x PMISS; a predicted plain draw with a tap near it x PFALSE, else x (1 - PFALSE). Hypotheses that reach the
   * same seed and coin at the same frame are one from there (most G inside one coin interval do: the same extra draws), so they merge.
   * Mario's HP before Bowser's turn: Danger (Close Call roll; a hit is a KO and the Life Shroom) or 6+ (no roll; a guarded hit leaves 3),
   * half each unless set. */
  const TOL = [-2.5, 5.5], PMISS = 0.08, PFALSE = 0.04, GMIN = 100, KEEP = 1e-6, HMAX = 24, PMAX = 20000;
  function Tracker(hyps, o) {
    o = o || {}; const T = { idle: [], kids: [], gNext: GMIN, fObs: 61, hp: o.hp || [[2, 0.5], [10, 0.5]], gd: o.gd != null ? o.gd : 0.7, boots: o.boots, charge: o.charge != null ? o.charge : 3, spawned: 0, merged: 0 };
    const tot = hyps.reduce((a, h) => a + h.w, 0);
    let H = hyps.map(h => ({ S: { s: h.s >>> 0, nc: h.nc }, f: h.f0 || 61, ph: h.ph, lw: Math.log(h.w / tot), pend: [] }));
    if (H.length > HMAX) { H.sort((a, b) => b.lw - a.lw); H = H.slice(0, HMAX); }
    T.idle = H; return T;
  }
  const lse = a => { const m = Math.max(...a); return m + Math.log(a.reduce((s, x) => s + Math.exp(x - m), 0)); };
  /* evidence on a particle's pending coin draws up to frame fObs: obs = { near(f) -> a tap's draw frame within TOL of f, vis(f) -> the
   * coin in view for a draw on f } */
  function judge(p, fObs, obs) {
    let k = 0; for (; k < p.pend.length && p.pend[k][0] <= fObs; k++) { const [f, sh] = p.pend[k]; if (!obs.vis(f)) continue; const n = obs.near(f); p.lw += Math.log(sh ? (n ? 1 - PMISS : PMISS) : (n ? PFALSE : 1 - PFALSE)); }
    if (k) p.pend = p.pend.slice(k);
  }
  /* one idle frame of a particle, its coin draw queued */
  function step1(p) { const c = idle(p.S, p.f, p.ph); if (c !== null) p.pend.push([p.f, c]); p.f++; }
  /* spawn the turn for Do Nothing on frame G from idle particle p (at the start of G). The Body Slam / Claw flags (T1's attack unknown)
   * change Bowser's turn only when his AI draws take another branch: flags whose AI gives the same attack and seed run once */
  function spawn(T, p, G0) {
    const N = NBG(), C = Rc(), lp = Math.log(1 / 600), dnAI = N.K.dnAI;
    const Sa = { s: p.S.s, nc: p.S.nc }, pre = []; for (let f = G0; f < G0 + dnAI; f++) { const c = idle(Sa, f, p.ph); if (c !== null) pre.push([f, c]); }
    const grp = new Map(); for (const [so, co, wf] of FLAGS) { const v = vars2(so, co), A = C.fbnbAi(Sa.s, v), k = A.atk + ':' + A.s; const g = grp.get(k); if (g) g.w += wf; else grp.set(k, { v, w: wf }); }
    for (const { v, w: wf } of grp.values()) for (const [hp, wh] of T.hp) {
      const r = N.turn({ s: p.S.s, nc: p.S.nc, inst: [] }, G0, { move: 'donothing', G: G0, vars: v, ph: p.ph, danger: hp <= 5 });
      if (!r.S) continue;
      const hit = !!N.HIT.g[r.atk] && !(r.cc != null && r.cc < 30), koSame = hit && hp - N.DMG.u[r.atk] <= 0 && hp - N.DMG.g[r.atk] <= 0 && r.atk !== 'claw';
      for (const [gd, wg] of hit && !koSame ? [[true, T.gd], [false, 1 - T.gd]] : [[true, 1]]) {
        const c = N.after(r.S, r.f, { atk: r.atk, aiAt: r.aiAt, cc: r.cc, hp, gd, ph: p.ph }); if (!c) continue;
        const coins = p.pend.concat((r.coins || []).map(x => [x[0], x[1]]), (c.coins || []).map(x => [x[0], x[1]]));
        T.kids.push({ S: { s: c.S.s >>> 0, nc: c.S.nc }, f: c.f, ph: p.ph, lw: p.lw + lp + Math.log(wf * wh * wg), pend: coins, G: G0, atk: r.atk, cc: r.cc, ko: c.ko, hpAfter: c.hp });
        T.spawned++;
      }
    }
  }
  /* process to frame fNow (the page's frame now; G up to fNow) with the evidence up to fObs */
  function advance(T, fNow, fObs, obs) {
    for (const p of T.idle) {
      while (p.f <= fNow) { if (p.f >= T.gNext) spawn(T, p, p.f); step1(p); }
      judge(p, fObs, obs);
    }
    T.gNext = Math.max(T.gNext, Math.floor(fNow) + 1);
    const m = new Map(), keep = [];
    for (const k of T.kids) {
      if (k.f <= fNow) while (k.f < Math.floor(fNow)) step1(k);
      judge(k, fObs, obs);
      if (k.f <= fNow) { const key = k.S.s + ':' + k.S.nc + ':' + k.f + ':' + k.ph[0] + ':' + k.ph[1] + ':' + k.pend.join(';'), j = m.get(key);
        if (j) { j.lw = lse([j.lw, k.lw]); j.n = (j.n || 1) + 1; T.merged++; continue; } m.set(key, k); }
      keep.push(k);
    }
    const all = keep.map(k => k.lw).concat(T.idle.map(p => p.lw)), mx = all.length ? Math.max(...all) : 0;
    T.kids = keep.filter(k => k.lw > mx + Math.log(KEEP)); T.idle = T.idle.filter(p => p.lw > mx + Math.log(KEEP));
    if (T.kids.length > PMAX) { T.kids.sort((a, b) => b.lw - a.lw); T.kids = T.kids.slice(0, PMAX); }
    T.fObs = fObs; return T;
  }
  /* the turn-3 states: the turn hypotheses whose menu has come by fNow, weights normalised among them; pIdle = the share of the
   * hypotheses where the Do Nothing has not come (or Bowser's turn is still on) */
  function states(T, fNow) {
    const done = T.kids.filter(k => k.f <= fNow), rest = T.kids.filter(k => k.f > fNow).map(k => k.lw).concat(T.idle.map(p => p.lw));
    if (!done.length) return { S: [], pDone: 0 };
    const all = done.map(k => k.lw).concat(rest), Z = lse(all), zd = lse(done.map(k => k.lw));
    return { S: done.map(k => ({ w: Math.exp(k.lw - zd), s: k.S.s, nc: k.S.nc, f0: k.f, ph: k.ph, G: k.G, atk: k.atk, ko: k.ko })), pDone: Math.exp(zd - Z) };
  }
  const API = { lightAt, idle, bounces, carry, vars2, dmg0Of, killHits, FLAGS, randInt, adv, Tracker, advance, states, TOL, GMIN };
  if (NODE) module.exports = API; else G.HCFB2SC = API;
})(typeof window !== 'undefined' ? window : globalThis);
