/* High Caps: Boots and the fights' strats.
 * Boots set the Power Bounce rhythm (12-08 emulator, Lakilester battle 0x1905, same seed and target-A frame, boots written before the
 * battle): a hit every 26 frames with Normal Boots, 39 with Super Boots, 27 with Ultra Boots; the first hit stays on the same frame and
 * each cap roll one frame before the next hit. The RNG odds of a cap do not change, only which frames give it. Damage: Normal 1,
 * Super 2, Ultra 3 base, +2 after a Charge (badge), +3 after a Super Charge, then -1 a hit (at least 1).
 * window.hcBootsPer() is read by blmodel.js, laki_model.js, fb2model.js and the scanners (hc_max.js, hc_fb2.js). */
(function (G) {
  const PER = { normal: 26, super: 39, ultra: 27 }, BASE = { normal: 1, super: 2, ultra: 3 }, KEY = 'hc-boots-v1';
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  G.hcBoots = () => { const e = el('hc-boots'); const v = e ? e.value : (G.__hcBoots || 'normal'); return PER[v] ? v : 'normal'; };
  G.hcBootsPer = () => PER[G.hcBoots()];
  /* the strats (the runner's, 12-08): only the Power Bounce turn gets a plan and beeps */
  const STRATS = {
    blooper: [['T1', '(a Charge, if used)'], ['T2', 'Bounce']],
    laki: [['T1', '(a Super Charge, if used)'], ['T2', 'Bounce']],
    fb2: [['T1', 'Peach Beam; Do Nothing'], ['T2', 'Super Charge; Do Nothing'], ['T3', 'Bounce']] };
  G.HC_STRATS = STRATS;
  const stratKey = b => (b === 'fb2c' || b === 'fb2' ? 'fb2' : b);
  /* the strat's first-hit damage: boots + Super Charge (+3; Blooper's 'Charge used' may say the Charge badge, +2) */
  /* Final Bowser phase 2 has defence 2 (emulator, high_caps/fb2sc/sc_t3_log.py: Normal Boots + Super Charge hits 2, 1, 1, ...) */
  /* v23 (12-12 17:45-17:52 Lakilester: plans on first hit 4, the hits did 1): the default assumed a Super Charge in every fight, so a
   * fight without one (the runner's Spike route, the run's Blooper) planned 3 too high - wrong spark draws on every hit. Now the first
   * hit is the Boots + the charges actually read in this fight (Blooper: each Charge / Super Charge the reader saw; Lakilester: the
   * Super Charge read; phase 2: its strat's Super Charge, as before) + the attack badges (hc_badges.js), less the defence */
  G.hcStratDmg0 = b => { const k = stratKey(b);
    let ch = 0;
    if (k === 'blooper') ch = ((G.BLX && G.BLX.plus) || []).reduce((a, x) => a + x, 0);
    else if (b === 'laki') ch = G.LKX && G.LKX.ch ? 3 : 0;
    else if (k === 'fb2') ch = 3;     // phase 2's strat (both reads): T2 Super Charge, T3 Bounce - unchanged
    const bonus = typeof G.hcAtkBonus === 'function' ? G.hcAtkBonus().total : 0;
    return Math.max(1, BASE[G.hcBoots()] + ch + bonus - (k === 'fb2' ? 2 : 0)); };
  /* which strat turn the page is on: the bounce turn once the boss's state is locked (the Charge read, the turn-2 re-find, flowers or
   * coin + lightning), else the Charge turn (phase 2: T1 until a Charge is seen, then T2) */
  G.hcStratTurn = b => {
    const k = stratKey(b), X = G.HCX || {}, locked = !!(X[b] && (X[b].cands || X[b].seeds || X[b].s != null)) || !!(b === 'fb2' && typeof FB2 !== 'undefined' && FB2.t7);
    const n = STRATS[k].length; if (locked) return n - 1;
    if (k === 'fb2') return G.__hcChargeSeen ? 1 : 0;
    return 0;
  };
  function render() {
    const box = el('hc-strat'), bs = el('hc-boss'); if (!box || !bs) return;
    const k = stratKey(bs.value), t = G.hcStratTurn(bs.value), S = STRATS[k];
    const html = '<b>Strat</b> (' + (k === 'fb2' ? 'Final Bowser phase 2' : k === 'laki' ? 'Lakilester' : 'Blooper') + ', ' + G.hcBoots() + ' Boots): ' + S.map((x, i) =>
      '<span style="padding:1px 6px;border-radius:6px;' + (i === t ? 'background:color-mix(in srgb, var(--gold) 30%, transparent);font-weight:bold' : 'opacity:.75') + '">' + x[0] + ': ' + x[1] + '</span>').join(' ') + ' <small>(beeps only on the Bounce)</small>';
    if (box.__h !== html) { box.innerHTML = html; box.__h = html; }
  }
  G.hcStratRender = render;
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const sel = el('hc-boots'), bs = el('hc-boss'); if (!sel || !bs) return setTimeout(wire, 200);
    const saved = ls(KEY); if (saved && PER[saved]) sel.value = saved;
    const setDmg = () => { const dg = el('hc-dmg0'); if (!dg) return; const v = G.hcStratDmg0(bs.value); if (+dg.value !== v) { dg.value = v; dg.dispatchEvent(new Event('change')); } };
    sel.addEventListener('change', () => { ls(KEY, sel.value); setDmg(); render(); });
    bs.addEventListener('change', () => { setDmg(); render(); });
    G.__hcStratSetDmg = setDmg;
    setTimeout(setDmg, 50);     // v23: the boss's first hit from the start too (the panel's default said 4: a Super Charge)
    render(); setInterval(render, 500);
  }, 0);
})(typeof window !== 'undefined' ? window : globalThis);
