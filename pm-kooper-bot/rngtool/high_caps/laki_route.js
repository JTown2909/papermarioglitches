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
  const PART = { BF: 3, BF1: 1, SQ: 5, SQ5: 5, SQ4: 4, SQ3: 3, '-': 0, '': 0 }, MARIO_DMG = { SS: 6, J: 2, J2: 2, J1: 1 };
  function lakiParseRoute(text) {
    return String(text || DEFAULT).split(/[,;\n]/).map(s => s.trim().toUpperCase()).filter(Boolean).map(s => {
      const [m, p] = s.split('+').map(x => (x || '').trim());
      const pd = p === undefined ? 0 : (/^\d+$/.test(p) ? +p : (PART[p] != null ? PART[p] : 0));
      // v18 (the Spike plan): Mario's own damage counts too - SS (Shooting Star) 6, J (Jump 1 + 1) 2, J1 1, or a number
      const md = /^\d+$/.test(m) ? +m : (MARIO_DMG[m] || 0);
      return { m: m === 'B' || m === 'PB' ? 'B' : 'W', p: pd + md, mt: m, md };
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
    /* v18: Mario's HP / FP (the fields, else 10 / 10) and the toss (3 guarded, 4 not) */
    const numEl = (id, d) => { const e = $(id); const v = e ? parseInt(e.value, 10) : NaN; return Number.isFinite(v) ? v : d; };
    const tossNow = () => (($('hc-lr-guard') || {}).checked === false ? 4 : 3);
    G.lakiSpikeSim = () => (G.SPIKE ? G.SPIKE.spikeSim(G.SPIKE.spikeParse(R.text), R.turn, numEl('hc-lr-mhp', 10), numEl('hc-lr-mfp', 10), { toss: tossNow() }) : null);
    function spikeStatus(route) {
      const S = G.SPIKE; if (!S) return ''; const sp = S.spikeParse(R.text), sim = S.spikeSim(sp, R.turn, numEl('hc-lr-mhp', 10), numEl('hc-lr-mfp', 10), { toss: tossNow() });
      const g = S.spikeGoal(sp, R.turn, hp(), sim), win = G.__hc ? G.__hc.hcWin() : 10, cur = sp[R.turn - 1];
      let s = '<br><b>Kill by turn ' + route.length + '</b> · Mario ' + numEl('hc-lr-mhp', 10) + ' HP / ' + numEl('hc-lr-mfp', 10) + ' FP · tosses ' + tossNow() + (g ? ' · ' + (g.R <= 0 ? 'the fixed damage left kills' : g.R + ' bounces needed over ' + g.bounceTurns + ' bounce turn' + (g.bounceTurns === 1 ? '' : 's') + ' · P(kill by turn ' + route.length + ') about ' + Math.round(100 * S.spikePKill(sp, R.turn, hp(), win)) + '%') : '');
      if (sim.bad.length) s += '<br><b style="color:var(--warn)">Cannot be played as written: ' + sim.bad.join('; ') + '.</b>';
      s += sim.alive6 ? ' · a 6th turn is possible (Mario ' + sim.hp6 + ' HP, ' + sim.fp6 + ' FP: ' + (sim.fp6 >= 3 ? 'Power Bounce' : 'Jump + Belly Flop, 5') + ')' : ' · <b style="color:var(--warn)">a 6th turn would be fatal (Mario ' + sim.hp6 + ' HP after turn ' + route.length + '\'s toss)</b>';
      const last = sim.rows[sim.rows.length - 1], lt = sp[sp.length - 1]; if (last && lt && lt.m !== 'B' && last.fp - lt.sfp >= 3) s += ' · turn ' + route.length + ' can afford a Power Bounce (' + last.fp + ' FP).';
      if (cur && cur.m === 'B' && R.reread && !(G.HCX && G.HCX.laki)) s += '<br><b style="font-size:1.15em">RE-READ NOW: stay on Mario\'s menu with the flowers in view - nothing from the last bounce turn carries.</b>';
      s += '<br><small>Suggested order (analysis): ' + S.SPIKE_BEST + ' - three bounce turns for 23, about 76% by turn 5 and 99% by turn 6 at a 10 s look-ahead (guarded tosses).</small>';
      return s;
    }
    G.lakiRouteStatus = function () {
      if (!R.on) return '';
      if (R.deadline) { const route = lakiParseRoute(R.text), t = route[R.turn - 1]; if (!t) return '<br><b>Route:</b> past the last turn (' + route.length + '). Lakilester HP ' + hp() + '.'; return '<br><b>Route turn ' + R.turn + ' of ' + route.length + '</b> (' + (t.mt || t.m) + ') · Lakilester HP ' + hp() + spikeStatus(route); }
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
      // v18: what was actually done this turn (Mario did / Sushie did; 'route' = as written); a different Mario action than the route's
      // takes that action's later place in the route (e.g. the Shooting Star now instead of a Jump: the Jump moves to the Shooting Star's turn)
      const toks = R.text.split(/[,;\n]/).map(x => x.trim()).filter(Boolean), cur = (toks[R.turn - 1] || '').toUpperCase().split('+').map(x => x.trim());
      const md = ($('hc-lr-mdid') || {}).value || 'route', sd = ($('hc-lr-sdid') || {}).value || 'route';
      const mTok = md === 'route' ? cur[0] : md, sTok = sd === 'route' ? (cur[1] || '-') : sd;
      if (md !== 'route' && mTok !== cur[0]) { for (let j = R.turn; j < toks.length; j++) { const o = toks[j].toUpperCase().split('+'); if (o[0].trim() === mTok) { o[0] = cur[0]; toks[j] = o.join('+'); break; } }
        toks[R.turn - 1] = mTok + '+' + (cur[1] || '-'); R.text = toks.join(', '); LS('text', R.text); const tx = $('hc-lr-text'); if (tx) tx.value = R.text; }
      const act = G.SPIKE ? G.SPIKE.spikeTurn(mTok + '+' + sTok) : { m: t.m, p: t.p, mfp: 0, sfp: 0, heal: 0 };
      const b = act.m === 'B' ? Math.max(0, parseInt(($('hc-lr-got') || {}).value, 10) || 0) : 0, left = Math.max(0, hp() - b - act.p);
      const e = hpEl(); if (e) { e.value = left; e.dispatchEvent(new Event('change')); }
      { const mh = $('hc-lr-mhp'), mf = $('hc-lr-mfp'); if (mh && mf) { let h = numEl('hc-lr-mhp', 10), f = numEl('hc-lr-mfp', 10); f = Math.max(0, f - act.mfp); if (act.heal) { h = Math.min(10, h + act.heal); f = Math.min(10, f + act.heal); } f = Math.max(0, f - act.sfp); if (left > 0) h -= tossNow(); mh.value = h; mf.value = f; LS('mhp', h); LS('mfp', f); } }
      if (G.__hcPage) G.__hcPage.slog('lakiTurnDone', { turn: R.turn, mario: mTok, sushie: sTok, bounces: b, dmg: b + act.p, hpLeft: left, marioHp: numEl('hc-lr-mhp', 10), fp: numEl('hc-lr-mfp', 10) });
      if (R.deadline && G.hcxSetLock) { G.hcxSetLock('laki', null); R.reread = true; }     // nothing carries to the next Mario menu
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
        + '<label class="f">Mario did<select id="hc-lr-mdid"><option value="route">as the route</option><option>PB</option><option>SS</option><option>J</option><option>J1</option><option>W</option><option value="-">nothing</option></select></label>'
        + '<label class="f">Sushie did<select id="hc-lr-sdid"><option value="route">as the route</option><option>SQ</option><option>SQ4</option><option>SQ3</option><option>BF</option><option>BF1</option><option value="-">nothing</option></select></label>'
        + '<button type="button" id="hc-lr-done">Turn done</button><button type="button" id="hc-lr-new">New fight</button>'
        + '<label class="f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="hc-lr-dl"> Kill by the last turn (Spike plan)</label>'
        + '<label class="f">Mario HP<input id="hc-lr-mhp" type="number" min="0" max="99" step="1" value="10" style="width:4em"></label>'
        + '<label class="f">Mario FP<input id="hc-lr-mfp" type="number" min="0" max="99" step="1" value="10" style="width:4em"></label>'
        + '<label class="f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="hc-lr-guard" checked> Tosses guarded (3)</label>'
        + '<button type="button" id="hc-lr-spike">Use the suggested Spike order</button>';
      row.appendChild(box);
      const on = $('hc-lr-on'), tx = $('hc-lr-text'), tn = $('hc-lr-turn');
      R.on = !!LS('on'); R.text = LS('text') || DEFAULT; R.turn = LS('turn') || 1;
      on.checked = R.on; tx.value = R.text; tn.value = R.turn;
      const vis = () => { box.hidden = G.__hc.hcBoss() !== 'laki'; };
      vis(); const bs = $('hc-boss'); if (bs) bs.addEventListener('change', vis);
      on.addEventListener('change', () => { R.on = on.checked; LS('on', R.on); G.__hc.hcShow(); });
      tx.addEventListener('change', () => { R.text = tx.value || DEFAULT; LS('text', R.text); G.__hc.hcShow(); });
      tn.addEventListener('change', () => { R.turn = Math.max(1, parseInt(tn.value, 10) || 1); LS('turn', R.turn); G.__hc.hcShow(); });
      $('hc-lr-done').addEventListener('click', () => { done(); const a = $('hc-lr-mdid'), b2 = $('hc-lr-sdid'); if (a) a.value = 'route'; if (b2) b2.value = 'route'; });
      // the Spike plan has no Super Charge: Lakilester read = flowers only, first hit = the Boots' (Normal 1)
      const spikeSetup = () => { const lm = $('hc-lkmode'); if (lm && lm.value !== 'flowers') { lm.value = 'flowers'; lm.dispatchEvent(new Event('change')); }
        const d0 = $('hc-dmg0'), v = G.hcStratDmg0 ? Math.max(1, G.hcStratDmg0('laki') - 3) : 1; if (d0 && +d0.value !== v) { d0.value = v; d0.dispatchEvent(new Event('change')); } };
      const dl = $('hc-lr-dl'); R.deadline = !!LS('deadline'); dl.checked = R.deadline; dl.addEventListener('change', () => { R.deadline = dl.checked; LS('deadline', R.deadline); if (R.deadline) spikeSetup(); G.__hc.hcShow(); });
      { const v = LS('mhp'), f = LS('mfp'); if (v != null) $('hc-lr-mhp').value = v; if (f != null) $('hc-lr-mfp').value = f; }
      for (const id of ['hc-lr-mhp', 'hc-lr-mfp', 'hc-lr-guard']) $(id).addEventListener('change', () => { LS('mhp', $('hc-lr-mhp').value); LS('mfp', $('hc-lr-mfp').value); G.__hc.hcShow(); });
      $('hc-lr-spike').addEventListener('click', () => { R.text = G.SPIKE ? G.SPIKE.SPIKE_BEST : R.text; tx.value = R.text; LS('text', R.text); R.deadline = true; dl.checked = true; LS('deadline', true); spikeSetup(); G.__hc.hcShow(); });
      /* v23 (the runner: "the page is very buggy right now. perhaps it would be best if it tracks all the turns here"): in route mode
       * the turns are followed by themselves. A turn is Mario's action, Sushie's and Lakilester's Spiny Toss: three coin hides of 3 s or
       * more (an action; a menu hides it under 3 s). The bounce count of the turn comes from the press read after the beeps (hc_count.js
       * HCCNT.read: the count on the locked state at the frame pressed). After the third action Turn done runs by itself (HP, Mario's
       * HP / FP, the next turn, the re-read); the button stays as a manual override (it restarts the count). */
      R.acts = 0; R.got = null; R.readSeen = null; R.auto = LS('auto') !== false;
      { const ab = document.createElement('label'); ab.className = 'f'; ab.style.cssText = 'flex-direction:row;align-items:center;gap:6px';
        ab.innerHTML = '<input type="checkbox" id="hc-lr-auto"> Follow the turns by itself'; box.insertBefore(ab, box.children[1]);
        const a = $('hc-lr-auto'); a.checked = R.auto; a.addEventListener('change', () => { R.auto = a.checked; LS('auto', R.auto); }); }
      $('hc-lr-done').addEventListener('click', () => { R.acts = 0; R.got = null; });
      const oBack = G.hcxCoinBack;
      G.hcxCoinBack = function (ms) {
        const r = oBack ? oBack.apply(this, arguments) : undefined;
        try { if (R.on && R.auto && G.__hc && G.__hc.hcBoss() === 'laki' && ms != null && ms >= 3000) {
          R.acts++; const C = G.HCCNT && G.HCCNT.read; if (C && C !== R.readSeen && C.r && C.r.got != null && C.pr && C.pr.boss === 'laki') { R.readSeen = C; R.got = C.r.got; }
          if (G.__hcPage) G.__hcPage.slog('lakiAutoAct', { turn: R.turn, acts: R.acts, ms: Math.round(ms), got: R.got });
          const hpLeft = hp();
          if (R.acts >= 3 || hpLeft <= 0) { const g = $('hc-lr-got'); if (g && R.got != null) g.value = R.got; if (G.__hcPage) G.__hcPage.slog('lakiAutoTurn', { turn: R.turn, got: R.got });
            R.acts = 0; R.got = null; done(); }
        } } catch (e) { if (G.__hcPage) G.__hcPage.slog('lakiAutoError', { msg: String(e && e.message || e).slice(0, 120) }); }
        return r;
      };
      $('hc-lr-new').addEventListener('click', () => { R.acts = 0; R.got = null; R.turn = 1; LS('turn', 1); tn.value = 1; R.reread = false; $('hc-lr-mhp').value = 10; $('hc-lr-mfp').value = 10; LS('mhp', 10); LS('mfp', 10); const e = hpEl(); if (e) { e.value = 50; e.dispatchEvent(new Event('change')); } G.__hc.hcShow(); });
    }, 0);
  }
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, API);
})(typeof window !== 'undefined' ? window : globalThis);
