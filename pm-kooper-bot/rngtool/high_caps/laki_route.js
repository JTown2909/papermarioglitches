/* High Caps: Lakilester route mode (Flower Fields, battle 0x1905; Lakilester 50 HP, defence 0, attacks only with Spiny Toss).
 * The runner's route, one entry per turn: Mario's action + Sushie's action after it, e.g. the default
 *   "B+BF, B+BF, B+BF, W+SQ, B+SQ"  (B = Power Bounce, W = Whacka's Bump / any no-damage action; BF = Belly Flop 3 with the
 *   action command (1 without: BF1), SQ = Squirt 5 with a full mash (SQ4 / SQ3 for less), - = nothing, or a number = damage).
 * Normal Boots: every Power Bounce hit does 1 (power_bounce.c: the jump power, never below 1), so a turn's bounce count is its
 * damage. Before each Power Bounce the page knows Lakilester's HP left (hc-hp) and the turn: with bounce turns still to come it
 * plans for the most bounces on average under the learned press spread ('mean'); on the last bounce turn it plans for exactly
 * what the kill needs (HP left minus the Sushie damage still to come), and the kill ends the chain.
 * P(kill by the route's end) uses LAKI_ROUTE_TABLE: the bounce-count distribution of a 'mean' plan with the press spread
 * (sd 0.96: 7/23/38/27/5% on -2..+2), per look-ahead (0 = no plan, 1, 2, 5, 10 s), from 800 random states of laki_model. */
(function (G) {
  'use strict';
  const LAKI_ROUTE_TABLE = { Hs: [0, 1, 2, 5, 10], MEAN: [
    [0, 0, 0, 0, 0.1623, 0.3174, 0.2591, 0.1725, 0.0677, 0.0168, 0.0036, 0.0004],
    [0, 0, 0, 0, 0.0311, 0.1112, 0.2023, 0.292, 0.2232, 0.1074, 0.0283, 0.004, 0.0005],
    [0, 0, 0, 0, 0.0234, 0.0954, 0.1837, 0.268, 0.2295, 0.1376, 0.0514, 0.0101, 0.0009],
    [0, 0, 0, 0, 0.0195, 0.0717, 0.1433, 0.227, 0.2629, 0.1759, 0.0769, 0.019, 0.0033, 0.0005],
    [0, 0, 0, 0, 0.019, 0.0626, 0.1242, 0.2051, 0.2495, 0.2004, 0.0993, 0.0323, 0.0066, 0.0009]] };
  const DEFAULT = 'B+BF, B+BF, B+BF, W+SQ, B+SQ';
  const PART = { BF: 3, BF1: 1, SQ: 5, SQ5: 5, SQ4: 4, SQ3: 3, '-': 0, '': 0 };
  function lakiParseRoute(text) {
    return String(text || DEFAULT).split(/[,;\n]/).map(s => s.trim().toUpperCase()).filter(Boolean).map(s => {
      const [m, p] = s.split('+').map(x => (x || '').trim());
      const pd = p === undefined ? 0 : (/^\d+$/.test(p) ? +p : (PART[p] != null ? PART[p] : 0));
      return { m: m === 'B' || m === 'PB' ? 'B' : 'W', p: pd };
    });
  }
  /* turn is 1-based; hp = Lakilester's HP at the start of Mario's action this turn */
  function lakiRouteGoal(route, turn, hp) {
    const rest = route.slice(Math.max(0, turn - 1));
    if (!rest.length || hp <= 0) return { mode: 'none', need: 0, bounceTurns: 0 };
    const part = rest.reduce((a, t) => a + t.p, 0), bt = rest.filter(t => t.m === 'B').length;
    const need = hp - part;
    if (rest[0].m !== 'B') return { mode: 'none', need, bounceTurns: bt };
    if (bt === 1) return { mode: 'cap', K: Math.max(2, need), need, bounceTurns: 1 };
    return { mode: 'mean', need, bounceTurns: bt };
  }
  /* P(Lakilester is down by the end of the route) from this turn, planning 'mean' with look-ahead winS (s) */
  function lakiRoutePKill(route, turn, hp, winS) {
    const T = LAKI_ROUTE_TABLE; let hi = 0; for (let i = 0; i < T.Hs.length; i++) if (T.Hs[i] <= winS) hi = i;
    const D = T.MEAN[hi], rest = route.slice(Math.max(0, turn - 1));
    let V = new Map([[hp, 1]]), dead = 0;
    for (const t of rest) {
      const W = new Map();
      for (const [h, p] of V) {
        if (t.m === 'B') { for (let o = 0; o < D.length; o++) if (D[o]) { const h2 = h - o; if (h2 <= 0) dead += p * D[o]; else W.set(h2 - t.p, (W.get(h2 - t.p) || 0) + p * D[o]); } }
        else W.set(h - t.p, (W.get(h - t.p) || 0) + p);
      }
      V = new Map(); for (const [h, p] of W) { if (h <= 0) dead += p; else V.set(h, p); }
    }
    return dead;
  }
  const API = { LAKI_ROUTE_TABLE, DEFAULT, lakiParseRoute, lakiRouteGoal, lakiRoutePKill };

  /* ---------- page wiring (High Caps page only) ---------- */
  if (typeof document !== 'undefined') {
    const LS = (k, v) => { try { if (v === undefined) return JSON.parse(G.localStorage.getItem('hc-laki-route-' + k) || 'null'); G.localStorage.setItem('hc-laki-route-' + k, JSON.stringify(v)); } catch (e) { return null; } };
    const R = G.LAKIR = { on: false, text: DEFAULT, turn: 1 };
    const $ = id => document.getElementById(id);
    const hpEl = () => $('hc-hp');
    const hp = () => { const e = hpEl(); const v = e ? parseInt(e.value, 10) : 50; return v > 0 ? v : 50; };
    G.lakiRouteGoalNow = function () {
      if (!R.on || !G.__hc || G.__hc.hcBoss() !== 'laki') return null;
      const g = lakiRouteGoal(lakiParseRoute(R.text), R.turn, hp());
      return g.mode === 'cap' ? g.K : g.mode === 'mean' ? 'mean' : null;
    };
    G.lakiRouteStatus = function () {
      if (!R.on) return '';
      const route = lakiParseRoute(R.text), g = lakiRouteGoal(route, R.turn, hp()), win = G.__hc ? G.__hc.hcWin() : 5;
      const t = route[R.turn - 1], pk = lakiRoutePKill(route, R.turn, hp(), Math.min(win, 10));
      if (!t) return '<br><b>Route:</b> past the last turn (' + route.length + '). Lakilester HP ' + hp() + '.';
      // Route test mode (hc_route.js): this turn's need from the time-optimal plan, P(down by the last turn) and the expected time
      if (G.HCROUTE && G.__hc && G.__hc.hcMode && G.__hc.hcMode() === 'route' && G.__hc.hcTarget() === 'route') {
        const ts = parseFloat((document.getElementById('hc-turn-s') || {}).value) || 15, edge = (G.__hcPage ? G.__hcPage.num('zwedge') : 0.4) || 0.4;
        const dp = G.HCROUTE.lakiRouteDP(route, R.turn, hp(), edge, ts);
        return '<br><b>Route turn ' + R.turn + ' of ' + route.length + '</b> · Lakilester HP ' + hp() + ' · ' + (t.m === 'B' ? 'needs ' + dp.K + ' bounces this turn (fastest plan: ' + dp.plan.map(k => (k == null ? '-' : k)).join(' / ') + ')' : 'no Power Bounce this turn (' + (t.p ? 'Sushie ' + t.p : 'nothing') + ')')
          + ' · P(down by turn ' + route.length + ') about ' + Math.round(100 * dp.pWin) + '% · expected time to the kill about ' + Math.round(dp.exp) + ' s (extra turn ' + ts + ' s).';
      }
      let s = '<br><b>Route turn ' + R.turn + ' of ' + route.length + '</b> · Lakilester HP ' + hp() + ' · ';
      s += t.m === 'B' ? (g.mode === 'cap' ? 'last bounce turn: plan exactly ' + g.K + '+ (the kill needs ' + g.need + ' after Sushie\'s ' + route.slice(R.turn - 1).reduce((a, x) => a + x.p, 0) + ')' : 'plan the most bounces on average (' + g.bounceTurns + ' bounce turns left, ' + g.need + ' bounce damage needed)')
        : 'no Power Bounce this turn (' + (t.p ? 'Sushie ' + t.p : 'nothing') + ')';
      s += ' · P(down by turn ' + route.length + ') about ' + Math.round(100 * pk) + '%.';
      return s;
    };
    function done() {
      const route = lakiParseRoute(R.text), t = route[R.turn - 1]; if (!t) return;
      const b = t.m === 'B' ? Math.max(0, parseInt(($('hc-lr-got') || {}).value, 10) || 0) : 0;
      const e = hpEl(); if (e) { e.value = Math.max(0, hp() - b - t.p); e.dispatchEvent(new Event('change')); }
      R.turn++; LS('turn', R.turn); const tn = $('hc-lr-turn'); if (tn) tn.value = R.turn;
      if (G.__hc) G.__hc.hcShow();
    }
    setTimeout(function wire() {
      const row = $('hc-live-row'); if (!row || !G.__hc) return setTimeout(wire, 200);
      const box = document.createElement('div'); box.id = 'hc-lr'; box.style.cssText = 'display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;width:100%';
      box.innerHTML = '<label class="f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="hc-lr-on"> Lakilester route mode</label>'
        + '<label class="f">Route (Mario+Sushie per turn)<input id="hc-lr-text" type="text" size="30"></label>'
        + '<label class="f">Turn<input id="hc-lr-turn" type="number" min="1" max="12" step="1" style="width:4em"></label>'
        + '<label class="f">Bounces this turn<input id="hc-lr-got" type="number" min="0" max="40" step="1" style="width:4em"></label>'
        + '<button type="button" id="hc-lr-done">Turn done</button><button type="button" id="hc-lr-new">New fight</button>';
      row.appendChild(box);
      const on = $('hc-lr-on'), tx = $('hc-lr-text'), tn = $('hc-lr-turn');
      R.on = !!LS('on'); R.text = LS('text') || DEFAULT; R.turn = LS('turn') || 1;
      on.checked = R.on; tx.value = R.text; tn.value = R.turn;
      const vis = () => { box.hidden = G.__hc.hcBoss() !== 'laki'; };
      vis(); const bs = $('hc-boss'); if (bs) bs.addEventListener('change', vis);
      on.addEventListener('change', () => { R.on = on.checked; LS('on', R.on); G.__hc.hcShow(); });
      tx.addEventListener('change', () => { R.text = tx.value || DEFAULT; LS('text', R.text); G.__hc.hcShow(); });
      tn.addEventListener('change', () => { R.turn = Math.max(1, parseInt(tn.value, 10) || 1); LS('turn', R.turn); G.__hc.hcShow(); });
      $('hc-lr-done').addEventListener('click', done);
      $('hc-lr-new').addEventListener('click', () => { R.turn = 1; LS('turn', 1); tn.value = 1; const e = hpEl(); if (e) { e.value = 50; e.dispatchEvent(new Event('change')); } G.__hc.hcShow(); });
    }, 0);
  }
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, API);
})(typeof window !== 'undefined' ? window : globalThis);
