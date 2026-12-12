/* High Caps v18: the Spike (Lakilester) No-ACE plan in Lakilester's route mode (pm-kooper-bot/README.md "Spike (Lakilester) No-ACE
 * plan feasibility", pm-kooper-bot/spike_plan_orders.js). Load after laki_route.js and hc_route.js; node tests load the pure parts.
 * - Route text: Mario's action + Sushie's per turn. Mario: B / PB (Power Bounce, 3 FP), SS (Shooting Star 6, 0 FP, once), J (Jump 1 + 1
 *   = 2; J1 = 1), W (Whacka's Bump +25 HP / FP, once), a number (damage), - ; Sushie: SQ (Squirt 5 with a full mash, 3 FP; SQ4 / SQ3),
 *   BF (Belly Flop 3 with the action command, 0 FP; BF1), a number, -. (laki_route.js reads Mario's damage too since v18.)
 * - Mario's HP / FP over the route (10 / 10, toss 3 guarded or 4, Whacka +25 to the max): a turn that cannot be paid, a 6th turn that
 *   would be fatal, or a turn-5 Jump that could be a Power Bounce are flagged.
 * - "Kill by the last turn": each bounce turn's frame is picked for P(kill by the route's last turn) - the last bounce turn the exact
 *   remaining need (with a turn-6 fallback: else leave what a 6th turn can finish), an earlier one the frame that maximises
 *   sum_b P(b) V(R - b), V = SPIKE_TABLES (spike_plan_orders.js TABLES=1: page fit spread, 1000 laki_model states, windows 5 / 10 / 30 s).
 * - Analysis (spike_plan_orders.js, 10 s window, guarded): the best order is SS+SQ, PB+SQ, W+SQ, PB+BF, PB+BF - three bounce turns
 *   for 23 (Belly Flops keep the FP for a third Power Bounce): P(kill by T5) 76%, by T6 99%; the runner's SS+SQ, PB+SQ, W+SQ, PB+SQ,
 *   J+BF (19 over two) 14.5% / 90%. Where the Shooting Star goes does not change either (the need is the same); it only has to leave
 *   the FP for the bounces (on T3 / T4 the plan cannot be paid). */
(function (G) {
  'use strict';
  const SPIKE_TABLES = {"5":{"V1":[1,1,1,1,1,1,0.9981,0.8937,0.6253,0.4132,0.1867,0.0428,0.0038,0.0004,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"V2":[1,1,1,1,1,1,1,1,1,1,1,1,0.9993,0.9768,0.895,0.7408,0.5538,0.3772,0.2374,0.1301,0.0547,0.0159,0.0031,0.0004,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"V3":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0.9998,0.9943,0.969,0.9057,0.7968,0.6548,0.5031,0.3615,0.2415,0.1496,0.0852,0.0426,0.0175,0.0056,0.0014,0.0003,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},"10":{"V1":[1,1,1,1,1,1,1,0.9375,0.7079,0.4598,0.2739,0.0786,0.0084,0.0011,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"V2":[1,1,1,1,1,1,1,1,1,1,1,1,1,0.9922,0.9436,0.8258,0.6529,0.4691,0.3137,0.1936,0.1037,0.0399,0.0098,0.0017,0.0002,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"V3":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0.999,0.9897,0.955,0.88,0.7628,0.6186,0.4716,0.3385,0.2272,0.1424,0.083,0.0432,0.0183,0.0059,0.0015,0.0003,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]},"30":{"V1":[1,1,1,1,1,1,1,0.9793,0.8025,0.5499,0.382,0.1758,0.022,0.0015,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"V2":[1,1,1,1,1,1,1,1,1,1,1,1,1,0.9994,0.9841,0.9154,0.7801,0.6059,0.4341,0.2961,0.1894,0.1075,0.0402,0.0079,0.0009,0.0001,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"V3":[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0.9992,0.9899,0.9553,0.8824,0.7691,0.6305,0.4889,0.3602,0.2503,0.1643,0.1026,0.0599,0.0293,0.0103,0.0024,0.0004,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]}};
  const SPIKE_BEST = 'SS+SQ, PB+SQ, W+SQ, PB+BF, PB+BF';
  const MARIO = { B: { pb: 1, fp: 3 }, PB: { pb: 1, fp: 3 }, SS: { d: 6, once: 'SS' }, J: { d: 2 }, J2: { d: 2 }, J1: { d: 1 }, W: { heal: 25, once: 'W' }, '-': {}, '': {} };
  const SUSHIE = { SQ: { d: 5, fp: 3 }, SQ5: { d: 5, fp: 3 }, SQ4: { d: 4, fp: 3 }, SQ3: { d: 3, fp: 3 }, BF: { d: 3 }, BF3: { d: 3 }, BF1: { d: 1 }, '-': {}, '': {} };
  /* one turn's tokens -> { mt, st, m ('B' bounce / 'W' none), md, ps, p (fixed damage this turn), mfp, sfp, heal } */
  function spikeTurn(s) {
    const [a, b] = String(s || '').trim().toUpperCase().split('+').map(x => (x || '').trim());
    const M = /^\d+$/.test(a) ? { d: +a } : (MARIO[a] || {}), S = b === undefined ? {} : /^\d+$/.test(b) ? { d: +b } : (SUSHIE[b] || {});
    return { mt: a || '-', st: b || '-', m: M.pb ? 'B' : 'W', md: M.d || 0, ps: S.d || 0, p: (M.d || 0) + (S.d || 0), mfp: M.fp || 0, sfp: S.fp || 0, heal: M.heal || 0, once: M.once || null };
  }
  const spikeParse = text => String(text || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).map(spikeTurn);
  /* Mario over the route from turn (1-based) with hp / fp at its start: each turn's start, what is wrong, turn 6 */
  function spikeSim(route, turn, hp, fp, o) {
    o = Object.assign({ hpMax: 10, fpMax: 10, toss: 3 }, o || {}); const rows = [], bad = []; let used = {};
    for (let i = turn - 1; i < route.length; i++) { const t = route[i]; rows.push({ turn: i + 1, hp, fp });
      if (hp <= 0) { bad.push('Mario is down before turn ' + (i + 1)); break; }
      if (t.once) { if (used[t.once]) bad.push('turn ' + (i + 1) + ': ' + t.mt + ' a second time'); used[t.once] = 1; }
      if (fp < t.mfp) bad.push('turn ' + (i + 1) + ': ' + t.mt + ' needs ' + t.mfp + ' FP, ' + fp + ' left'); fp -= Math.min(fp, t.mfp);
      if (t.heal) { hp = Math.min(o.hpMax, hp + t.heal); fp = Math.min(o.fpMax, fp + t.heal); }
      if (fp < t.sfp) bad.push('turn ' + (i + 1) + ': Sushie\'s ' + t.st + ' needs ' + t.sfp + ' FP, ' + fp + ' left'); fp -= Math.min(fp, t.sfp);
      hp -= o.toss; }
    return { rows, bad, hp6: hp, fp6: fp, alive6: hp > 0 };
  }
  const tab = winS => { const ws = Object.keys(SPIKE_TABLES).map(Number).sort((a, b) => a - b); let w = ws[0]; for (const x of ws) if (x <= winS + 1e-9) w = x; return SPIKE_TABLES[w]; };
  /* V_m(R): P(m bounce turns still to come reach R) at the window (m = 0: R <= 0) */
  function spikeV(m, R, winS) { if (R <= 0) return 1; if (m <= 0) return 0; const T = tab(winS), V = T['V' + Math.min(3, m)]; return R >= V.length ? 0 : V[R]; }
  /* the goal for this turn: R = Lakilester's HP - the fixed damage still to come (this turn's Sushie / Mario and the later turns'),
   * later = bounce turns after this one; cap6 = what a 6th turn finishes for sure (Jump 2 + Squirt 5 or Belly Flop 3; 0 if fatal) */
  function spikeGoal(route, turn, hp, sim) {
    const rest = route.slice(turn - 1); if (!rest.length) return null; const cur = rest[0];
    const fixed = rest.reduce((a, t) => a + t.p, 0), later = rest.slice(1).filter(t => t.m === 'B').length, R = hp - fixed;
    const cap6 = sim && sim.alive6 ? 2 + (sim.fp6 >= 3 ? 5 : 3) : 0;
    return { bounce: cur.m === 'B', R, later, cap6, bounceTurns: later + (cur.m === 'B' ? 1 : 0) };
  }
  /* the value of ending this bounce turn with r still needed (r = R - b) */
  function spikeU(g, winS) { return r => (r <= 0 ? 1 : g.later ? spikeV(g.later, r, winS) : (g.cap6 && r <= g.cap6 ? 0.5 : 0)); }
  /* pick the frame: rows (per state, index k + 2 = frame from + k), w (weights), PD the spread -> { k, v, p5 } */
  function spikePick(rows, w, n, PD, U) {
    let best = null; for (let k = 0; k <= n; k++) { let v = 0; rows.forEach((r, i) => { for (const [e, q] of PD) { const b = r[k + 2 + e]; if (b !== undefined) v += w[i] * q * U(b); } }); if (!best || v > best.v + 1e-9) best = { k, v }; }
    return best;
  }
  /* P(kill by the last turn) from this turn (bounce turns planned as above) */
  function spikePKill(route, turn, hp, winS) { const g = spikeGoal(route, turn, hp, null); if (!g) return hp <= 0 ? 1 : 0; return spikeV(g.bounceTurns, g.R, winS); }
  const API = { SPIKE_TABLES, SPIKE_BEST, spikeTurn, spikeParse, spikeSim, spikeV, spikeGoal, spikeU, spikePick, spikePKill };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  Object.assign(G, { SPIKE: API });
})(typeof window !== 'undefined' ? window : globalThis);
