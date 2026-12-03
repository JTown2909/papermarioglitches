/* Normal Boots Goombario Final Bowser, phase 2 turn model (fb2_route/nbg_log.py logs; charge_live/README.md v208). Inlined into
 * page_template.html before fb2_live.js.
 * Frame 0 = Mario's Super Charge confirm (M). From the seed before frame f0 (the page's lock gives it at the rays' end,
 * f0 = 61), each frame: the arena's bolts (fb2's lightning, phases p130 / p220), the turn's script draws, sparkle creations
 * (energy_in_out: Mario's Super Charge on +13 / +16, Goombario's Charge on G + 14 / G + 17), Bowser's AI, the Close Call
 * roll, the coin, the sparkle redraws, the frame step.
 * Goombario's move (frame G = its confirm, the lever): 'donothing' (Bowser's AI on G + 13), 'charge' (his box A on P, or
 * no A: P = G + 133; the AI on P + 16). Bowser's AI = pmrng_core.js fbnbAi (vars before his turn); an attack's Close Call
 * roll (rand_int(100) < 30: he misses) on AI + 52 / 55 / 62 (Body Slam / Fire Breath / Claw Swipe).
 * Works in node (module.exports) and in the page (window.NBG). */
(function (root) {
  'use strict';
  const NODE = typeof module !== 'undefined' && module.exports, CORE = NODE ? require('../pmrng_core.js') : null;
  const Rc = new Proxy({}, { get: (o, k) => (CORE || root.PMRNG || R)[k] });      // node: the core module; the page: its global R (made after this file is inlined)
  const P130 = [78, 83, 113, 118], P220 = [18, 78, 88, 178];
  const bolts = (f, p1, p2) => (P130.includes(((f + p1) % 130 + 130) % 130) ? 1 : 0) + (P220.includes(((f + p2) % 220 + 220) % 220) ? 1 : 0);
  const DELTA = { slam: 52, fire: 55, claw: 62, wave: 72 };
  /* v208 (nbg_t5_log.py WAVE=1): the Draining Shockwave's draws before its Close Call roll (AI + 72): 1 on AI + 29, then its particles,
   * 5 draws each, one more particle every 2 frames from AI + 66 (5, 10, 15); the roll comes before that frame's particles */
  const WAVE_PRE = { 29: 1, 66: 5, 68: 10, 70: 15 };
  const MENU = { slam: 101, fire: 134, claw: 83, wave: null };
  const K = { dnAI: 13, boxLo: 73, boxHi: 132, boxNone: 133, boxAI: 16, popLo: 77, popNone: 137, popAI: 40, jAI: 177 };     // v224: popLo / popNone / popAI: Mario's "+3" popup A (Goombario KO'd), as fb2's KMIN / KMAX
  /* the events of a turn: list of { f, what } with Mario's charge at 0 */
  function events(o) {
    const ev = new Map(), get = f => { let e = ev.get(f); if (!e) { e = { eio: [], ai: false, hits: 0 }; ev.set(f, e); } return e; };
    if (o.mario !== false && o.J == null) { get(13).eio.push(58); get(16).eio.push(61); }
    if (o.J != null) get(o.J + 118).jelly = true;      // v208, T5: Mario's Jammin' Jelly (its target A on J): 10 sparkles of (359, 10, 10) on J + 118
    let ai;
    if (o.move === 'headbonk') { get(o.G + 47).hits = 10; get(o.G + 73).hits = 10; ai = o.G + 125; }     // v208: Headbonk x2 (Goombario charged 6: 10 sparks a hit; the action command in each window)
    else if (o.move === 'charge') { get(o.G + 14).eio.push(o.G + 59); get(o.G + 17).eio.push(o.G + 62); ai = (o.P != null ? o.P : o.G + K.boxNone) + K.boxAI; }
    else if (o.move === 'popup') ai = (o.P != null && o.P >= K.popLo && o.P < K.popNone ? o.P : K.popNone) + K.popAI;     // v224: no Goombario turn (KO'd by the wave); P = the popup A
    else if (o.move === 'none') ai = o.J + K.jAI;     // v225, T6 with Goombario KO'd (the wave on T5): the Jelly's A is the turn's last input
    else ai = o.G + K.dnAI;
    get(ai).ai = true;
    return { ev, ai };
  }
  /* S = { s, nc, inst } before frame f0 (inst: live sparkles [{ rm, p }]); o = { move, G, P, vars, ph: [p130, p220] };
   * runs to the Close Call roll (or the end of Bowser's choice when he does not attack). Returns { atk, cc, lucky, ccAt,
   * aiAt, menu, S, trace } (trace: the seed before each frame, when o.trace) */
  function turn(S0, f0, o) {
    const S = { s: S0.s >>> 0, nc: S0.nc, inst: (S0.inst || []).map(I => ({ rm: I.rm, p: I.p.slice() })) };
    const { ev, ai } = events(o), ph = o.ph, trace = o.trace ? [] : null;
    let res = { atk: null, cc: null, lucky: null, ccAt: null, aiAt: ai, coins: [] }, ccAt = null, aiF = null;
    const end = ai + 80;
    for (let f = f0; f <= end; f++) {
      if (o.stopAt === f) return { S, f, coins: res.coins };      // (turnMulti: the state before Bowser's AI frame)
      if (trace) trace.push(S.s);
      for (let i = bolts(f, ph[0], ph[1]); i; i--) S.s = Rc.randInt(S.s, 359)[0];
      const e = ev.get(f);
      if (e && e.hits) for (let i = e.hits; i; i--) S.s = Rc.randInt(S.s, 359)[0];
      if (e && e.jelly) for (let i = 0; i < 10; i++) { S.s = Rc.randInt(S.s, 359)[0]; S.s = Rc.randInt(S.s, 10)[0]; S.s = Rc.randInt(S.s, 10)[0]; }
      if (aiF != null && res.atk === 'wave' && WAVE_PRE[f - aiF]) for (let i = WAVE_PRE[f - aiF]; i; i--) S.s = Rc.randInt(S.s, 359)[0];
      if (e && e.ai) {
        const A = Rc.fbnbAi(S.s, o.vars); S.s = A.s; res.atk = A.atk; res.v = A.v; res.draws = A.draws; aiF = f;
        if (DELTA[A.atk] != null && o.danger !== false && !o.transparent) ccAt = f + DELTA[A.atk];     // v225: no Close Call roll out of Danger (Mario 6+ HP) or through Repel Gel (a plain miss)
      }
      if (e) for (const rm of e.eio) {
        S.s = Rc.randInt(S.s, 360)[0]; const p = [];
        for (let i = 0; i < 10; i++) { S.s = Rc.randInt(S.s, 10)[0]; const q = Rc.randInt(S.s, 10); S.s = q[0]; p.push(-q[1]); }
        S.inst.push({ rm, p });
      }
      if (ccAt === f) { const q = Rc.randInt(S.s, 100); S.s = q[0]; res.cc = q[1]; res.lucky = q[1] < 30; res.ccAt = f; res.menu = f + MENU[res.atk]; }
      if (f === S.nc) { const q = Rc.randInt(S.s, 100); S.s = q[0]; const sh = q[1] >= 70; S.nc = f + (sh ? 48 : 24); res.coins.push([f, sh]); }
      if (S.inst.length) {
        for (const I of S.inst) if (f < I.rm) for (let i = 0; i < 10; i++) { if (++I.p[i] >= 10) { I.p[i] = 0; S.s = Rc.randInt(S.s, 359)[0]; } }
        S.inst = S.inst.filter(I => f + 1 < I.rm);
      }
      S.s = Rc.adv(S.s);
      if (res.cc != null && f === res.ccAt) { res.S = S; res.f = f + 1; break; }
      if (res.atk && ccAt == null && f > ai) { res.S = S; res.f = f + 1; break; }
    }
    if (trace) res.trace = trace;
    return res;
  }
  /* v208: the same turn for several Bowser vars (the Body Slam / Claw flags): the frames up to his AI run once (Goombario's Charge is
   * 149 of them), then each vars from there. Returns one turn() result per vars, in order. */
  const clone = S => ({ s: S.s, nc: S.nc, inst: S.inst.map(I => ({ rm: I.rm, p: I.p.slice() })) });
  function turnMulti(S0, f0, o, varsList) {
    const { ai } = events(o), pre = turn(S0, f0, Object.assign({}, o, { stopAt: ai }));
    if (!pre || pre.f !== ai) return varsList.map(v => turn(S0, f0, Object.assign({}, o, { vars: v })));
    return varsList.map(v => { const r = turn(clone(pre.S), ai, Object.assign({}, o, { vars: v })); r.coins = pre.coins.concat(r.coins); return r; });
  }
  /* Bowser's vars before his turn on phase-2 turn t (the route: T1 Peach Beam, no Star Rod, no wave before T5; wave on T5).
   * v224, wave: the turn of Bowser's Draining Shockwave on the runner's v223 route (5 / 6, 0: none yet; undefined: the old route's T5) */
  function vars(t, last, wave) {
    const v = Rc.fbnbVars(t);
    if ((wave === 5 || wave === 6) && t > wave) v.sinceShock = t - 1 - wave;
    else if (wave === 0 || wave === 5 || wave === 6) v.sinceShock = t - 1;     // v225: before (or on) the wave's own turn, none yet
    else if (t >= 6) v.sinceShock = t - 6;           // the T5 wave
    if (last) { v.sinceSlam = last.slam != null ? last.slam : v.sinceSlam; v.sinceClaw = last.claw != null ? last.claw : v.sinceClaw; }
    return v;
  }
  /* v225, Bowser's attack carried on to the next Mario menu (fb2_route/nbg_route_log.py GUARD=1 HP=1 / 10: the runner guards each hit).
   * From turn()'s end (res.S before frame res.f): a Close Call dodge draws nothing more (the menu on the roll + MENU); a hit draws its
   * sparks (frames after the AI A; guarded / not), takes Mario's HP (DMG) and, at 0, the Life Shroom: its energy effect on r0 + 205
   * (1 x 360, 10 x (10, 20), each part again on + 19 + p and every 20 frames while under + 40), 32 x (359, 10, 10) on r0 + 265 and
   * r0 + 305, the menu on r0 + 406 (r0 = A + R0). o = { atk, aiAt, cc (null: no roll), hp, gd, ph, shroom }. Returns { S, f (the menu
   * frame: S is the state before it), hp, ko, dodge } or null (not carried: no attack, the wave, the Lightning Blast). */
  const HIT = { g: { claw: { 64: 10 }, slam: { 69: 10 }, fire: {} }, u: { claw: { 64: [100, 10], 223: 6 }, slam: { 69: 10, 74: [[2, 2]], 127: 6, 133: 6, 139: 6 }, fire: {} } };
  const HITKO = { g: {}, u: { claw: { 64: 10 } } };     // an unguarded Claw that KOs Mario: its sparks only (the swipe's rand_int(100) and the second swipe come when he stands)
  const DMG = { g: { claw: 7, slam: 7, fire: 9 }, u: { claw: 9, slam: 8, fire: 10 } };
  const HMENU = { g: { claw: 126, slam: 144, fire: 160 }, u: { claw: 279, slam: 211, fire: null } };     // (the unguarded Body Slam's menu a frame before the Ultra Boots fight's 212)
  const R0 = { g: { claw: 58, slam: 63, fire: 51 }, u: { claw: 58, slam: 63, fire: 55 } }, RV = { e: 205, b1: 265, b2: 305, menu: 406 };
  // the revive's last sparkles, sets of 6 draws (20, 20, 20, 20, 15, 15) on r0 + 360 .. 395 (as fb14_live.js FB14_REVIVE_SP, the Ultra Boots fight's)
  const RVSP = (() => { const t = {}; [[360, 1], [362, 1], [363, 1], [364, 1], [365, 1], [390, 1], [391, 1], [392, 1], [393, 1], [395, 1]].forEach(([d, n]) => { t[d] = n; }); for (let d = 366; d < 390; d++) t[d] = (d - 366) % 3 === 1 ? 1 : 2; return t; })();
  /* v225, Repel Gel (T5: Mario transparent through Bowser's T5 / T6 turns; nbg_route_log.py ITEM=97, 18 turns): his Claw / Body Slam / Fire
   * Breath miss with no draws of their own (no Close Call roll either), the menu on AI + RMISS; his wave KOs Goombario alone: 1 draw on
   * AI + 29, its particles (one more every 2 frames from AI + 66, 9 in all, each 5 draws on every even frame for 30 frames: RWAVE), 8 sparks
   * on AI + 76, the menu on AI + 202. The Star Rod (not a goal) is not carried. */
  const RMISS = { claw: 146, slam: 154, fire: 190, wave: 202 };
  const RWAVE = d => { if (d < 66 || d > 140 || d % 2) return 0; let n = 0; for (let k = 0; k < 9; k++) if (d >= 66 + 2 * k && d <= 124 + 2 * k) n++; return 5 * n; };
  function afterRepel(S0, f0, o) {
    const A = o.aiAt, atk = o.atk; if (RMISS[atk] == null) return null;
    const S = { s: S0.s >>> 0, nc: S0.nc }, ph = o.ph, ri = m => { const q = Rc.randInt(S.s, m); S.s = q[0]; return q[1]; }, coins = [], trace = o.trace ? [] : null, menu = A + RMISS[atk];
    for (let f = f0; f < menu; f++) {
      if (trace) trace.push(S.s);
      for (let i = bolts(f, ph[0], ph[1]); i; i--) S.s = Rc.randInt(S.s, 359)[0];
      if (atk === 'wave') { const d = f - A; if (d === 29) ri(7); if (d === 76) for (let i = 0; i < 8; i++) ri(359); for (let i = RWAVE(d); i; i--) ri(359); }
      if (f === S.nc) { const q = ri(100); S.nc = f + (q >= 70 ? 48 : 24); coins.push([f, q >= 70]); }
      S.s = Rc.adv(S.s);
    }
    return { S, f: menu, hp: o.hp, ko: false, dodge: true, wave: atk === 'wave', trace, coins };
  }
  function after(S0, f0, o) {
    if (o.repel) return afterRepel(S0, f0, o);
    const A = o.aiAt, atk = o.atk; if (!HIT.g[atk]) return null;
    const S = { s: S0.s >>> 0, nc: S0.nc }, ph = o.ph, ri = m => { const q = Rc.randInt(S.s, m); S.s = q[0]; return q[1]; }, coins = [];
    const dodge = o.cc != null && o.cc < 30, k = o.gd ? 'g' : 'u';
    let hp = o.hp, ko = false, menu, r0 = null, H = {};
    if (dodge) menu = A + DELTA[atk] + MENU[atk];
    else { H = HIT[k][atk]; hp -= DMG[k][atk]; if (hp <= 0) { ko = true; if (HITKO[k][atk]) H = HITKO[k][atk]; r0 = A + R0[k][atk]; menu = r0 + RV.menu; hp = o.shroom === false ? 0 : 10; } else menu = A + HMENU[k][atk]; }
    if (ko && o.shroom === false) return null;
    if (menu == null) return null;
    const resp = new Map(), trace = o.trace ? [] : null;
    for (let f = f0; f < menu; f++) {
      if (trace) trace.push(S.s);
      for (let i = bolts(f, ph[0], ph[1]); i; i--) S.s = Rc.randInt(S.s, 359)[0];
      const h = H[f - A];
      if (h != null) for (const x of [].concat(h)) { if (Array.isArray(x)) x.forEach(ri); else if (x === 100) ri(100); else for (let i = x; i; i--) ri(359); }
      if (r0 != null) {
        if (f === r0 + RV.e) { ri(360); for (let i = 0; i < 10; i++) { ri(10); const p = ri(20); for (let n = f + 19 + p; n < f + 40; n += 20) resp.set(n, (resp.get(n) || 0) + 1); } }
        if (f === r0 + RV.b1 || f === r0 + RV.b2) for (let i = 0; i < 32; i++) { ri(359); ri(10); ri(10); }
      }
      if (f === S.nc) { const q = ri(100); S.nc = f + (q >= 70 ? 48 : 24); coins.push([f, q >= 70]); }
      if (r0 != null) for (let i = RVSP[f - r0] || 0; i; i--) { ri(20); ri(20); ri(20); ri(20); ri(15); ri(15); }
      for (let i = resp.get(f) || 0; i; i--) ri(359);
      S.s = Rc.adv(S.s);
    }
    return { S, f: menu, hp, ko, dodge, trace, coins };
  }
  /* Mario's HP after Bowser's turn (no draws): a dodge or no attack keeps it, a hit takes DMG, a KO is the Life Shroom's 10; null: not
   * known here (the wave, the Lightning Blast) */
  function hpAfter(atk, cc, hp, gd) {
    if (atk === 'starrod' || atk === 'recover') return hp;
    if (!HIT.g[atk]) return null;
    if (cc != null && cc < 30) return hp;
    const h = hp - DMG[gd ? 'g' : 'u'][atk]; return h <= 0 ? 10 : h;
  }
  const api = { bolts, events, turn, turnMulti, vars, after, hpAfter, RMISS, DELTA, MENU, K, HIT, DMG, HMENU, R0, RV };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NBG = api;
})(typeof self !== 'undefined' ? self : this);
