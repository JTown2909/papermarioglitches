/* High Caps "Caps" panel (high_caps/README.md, "Caps panel"): one button per cap K for the boss picked, shown before any lock, with
 *   per frame   P(>= K) on one exact target-A frame: the pure roll odds. Roll k (k = 0, 1, ...) is rand_int(100), uniform on 0..100
 *               (101 values), and passes while it is <= c_k, c_0 = 200 * v / 100, c_{k+1} = floor(c_k * v / 100) (v = the enemy's Power
 *               Bounce chance: Blooper 90, 97 with Dodge Master; Lakilester 75; Final Bowser 60); bounces = rolls passed + 2. So
 *               P(>= K) = prod_{k=0}^{K-3} min(1, (c_k + 1) / 101). It matches the bosses' own models (blmodel.js, laki_model.js,
 *               fb2model.js) frame by frame (test_high_caps_caps.js) and does not depend on the damage: damage only changes how many
 *               star draws each hit takes, i.e. WHICH frames give K, not how many.
 *   wait        median / 90th percentile time from a lock to the first frame with >= K: measured (caps_tables.json: ladder.c for Blooper and
 *               phase 2, caps_laki_sim.js for Lakilester; a little longer than a coin-flip-per-frame wait because good frames come in small
 *               clusters), beyond the measured K the geometric wait times the last measured ratio
 *   your spread P(>= K) aiming at that soonest frame with the learned press spread: on time it is a sure K; one or two frames off counts
 *               the measured chance that the neighbours also give K (caps_tables.json n1 / n2)
 *   kill        with Enemy HP left set, K past the kill (first-hit damage, -1 a hit, at least 1) is impossible: the chain ends at the kill
 * Clicking a button: Route test sets Bounces needed to K; Max aims at the soonest frame with >= K (click again, or "Highest", to go back
 * to the highest cap). Loaded by the High Caps page after hc_max.js (build_page.py, with window.HC_CAPS_TABLES); node tests load it. */
(function (G) {
  'use strict';
  const FPS = 1000 / 33.427;      // the console's frame rate (the page's consoleRate measures it; 33.43 ms on the runner's setup)
  const V = { blooper: 90, blooperDM: 97, laki: 75, fb2: 60 };
  /* the exact per-frame odds */
  function capP(v, K) { let c = 200, p = 1; for (let k = 0; k <= K - 3; k++) { c = Math.floor(c * v / 100); p *= Math.min(1, (c + 1) / 101); } return p; }
  function guaranteed(v) { let K = 2; while (capP(v, K + 1) >= 1) K++; return K; }
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return Infinity; let n = 0, s = 0; while (s < hp && n < 500) { s += Math.max(1, dmg0 - n); n++; } return n; };
  const geomF = p => (p >= 1 ? 0 : p <= 0 ? Infinity : Math.log(0.5) / Math.log(1 - p)), geomF90 = p => (p >= 1 ? 0 : p <= 0 ? Infinity : Math.log(0.1) / Math.log(1 - p));
  const RANGE = { blooper: [8, 30], blooperDM: [22, 40], laki: [4, 16], fb2: [3, 13] };
  /* the table for a boss: [{ K, p, med, p90, n1, n2, src }] (med / p90 in seconds) */
  function table(key, T) {
    const v = V[key], rows = (T && T[key]) || {}, [k0, k1] = RANGE[key];
    let ratio = 1.1, ratio90 = 1.1;   // measured / geometric at the last K with a measured wait of a second or more
    for (const K of Object.keys(rows).map(Number).sort((a, b) => a - b)) { const r = rows[K], p = capP(v, K);
      if (r.med >= 1) ratio = r.med / (geomF(p) / FPS); if (r.p90 >= 1) ratio90 = r.p90 / (geomF90(p) / FPS); }
    const out = [];
    for (let K = Math.max(3, Math.min(k0, guaranteed(v))); K <= k1; K++) {
      const p = capP(v, K), r = rows[K];
      const med = r && r.med != null ? r.med : geomF(p) / FPS * ratio, p90 = r && r.p90 != null ? r.p90 : geomF90(p) / FPS * ratio90;
      const n1 = r ? r.n1 : Math.min(2, 2 * p), n2 = r ? r.n2 : Math.min(2, 1.6 * p);
      out.push({ K, p, med, p90, n1, n2, src: r && r.med != null ? (r.p90 != null ? 'measured' : 'measured median') : 'from the odds' });
    }
    return out;
  }
  /* P(>= K) aiming at the soonest >= K frame, the spread PD [[e, q]] (e in -2..2) */
  function spreadP(row, PD) { let s = 0; for (const [e, q] of PD) s += q * (e === 0 ? 1 : Math.min(1, (Math.abs(e) === 1 ? row.n1 : row.n2) / 2)); return Math.min(1, s); }
  const sig = x => (x >= 100 ? Math.round(x).toLocaleString('en-US') : String(+x.toPrecision(2)));
  function fmtT(s) {
    if (!isFinite(s)) return 'never'; if (s < 1) return 'at once'; if (s < 90) return Math.round(s) + ' s'; if (s < 5400) return Math.round(s / 60) + ' min';
    if (s < 48 * 3600) return (s / 3600).toFixed(s < 36000 ? 1 : 0) + ' h'; if (s < 60 * 86400) return Math.round(s / 86400) + ' days';
    if (s < 2 * 365.25 * 86400) return Math.round(s / (30.44 * 86400)) + ' months'; return sig(s / (365.25 * 86400)) + ' years';
  }
  function fmtOdds(p) { if (p >= 0.995) return 'every frame'; if (p >= 0.01) return Math.round(100 * p) + '%'; const n = 1 / p;
    return '1 in ' + (n < 1e4 ? Math.round(n).toLocaleString('en-US') : n < 1e6 ? Math.round(n / 1e3) + 'k' : n < 1e9 ? sig(n / 1e6) + ' million' : sig(n / 1e9) + ' billion'); }
  /* the facts box per boss (settings: hp, dmg0, dm) */
  function facts(boss, o) {
    if (boss === 'fb2c') boss = 'fb2';     // the coin + lightning lock: the same Power Bounce odds
    const T = o.T, dm = !!o.dm, key = boss === 'blooper' && dm ? 'blooperDM' : boss, v = V[key], g = guaranteed(v), P = K => capP(v, K), W = K => { const r = table(key, T).find(x => x.K === K); return r ? fmtT(r.med) : fmtT(geomF(P(K)) / FPS); };
    const L = [];
    L.push('<b>' + g + ' bounces are guaranteed</b> (the first ' + (g - 2 === 1 ? 'roll cannot' : (g - 2) + ' rolls cannot') + ' fail: chance value ' + v + (dm ? ', Dodge Master' : '') + ').');
    L.push('Per frame the odds fall fast; the numbers below are per frame (one exact target-A frame), and the waits are from a lock. Damage does not change them (it only moves which frames are good).');
    if (boss === 'blooper') {
      L.push(dm ? 'With Dodge Master (value 97) 22 is guaranteed; 30 comes on ' + fmtOdds(P(30)) + ' frames, 35 ' + fmtOdds(P(35)) + ' (median wait ' + W(35) + '), 40 ' + fmtOdds(P(40)) + ' (' + W(40) + ').'
        : '20+ is ' + fmtOdds(P(20)) + ' frames (median wait ' + W(20) + '), 22+ ' + fmtOdds(P(22)) + ' (' + W(22) + '), 24+ ' + fmtOdds(P(24)) + ' (' + W(24) + '), 26+ ' + fmtOdds(P(26)) + ' (' + W(26) + ').');
      L.push('Searches over all 4.3 billion seeds at fixed confirm delays (powerbounce/README.md): the best is <b>29</b> (seed 1c08132d, delay 2, emulator-verified), 26–28 at the other delays 0–8. Those are per seed: a seed you would have to be on, not something waiting reaches.');
      L.push('In a real fight Blooper has 30 HP, so the chain stops at the kill: 30 at 1 damage a hit, 27 after a Charge (3, 2, 1, ...).');
    } else if (boss === 'laki') {
      L.push('10+ is ' + fmtOdds(P(10)) + ' frames (median wait ' + W(10) + '), 12+ ' + fmtOdds(P(12)) + ' (' + W(12) + '), 14+ ' + fmtOdds(P(14)) + ' (' + W(14) + '), 16+ ' + fmtOdds(P(16)) + ' (' + W(16) + ').');
      L.push('No all-seed search has been run for Lakilester. In a real fight he has 50 HP, so the chain stops at 50 at 1 damage a hit (Normal Boots).');
    } else {
      L.push('10+ is ' + fmtOdds(P(10)) + ' frames (median wait ' + W(10) + '), 11+ ' + fmtOdds(P(11)) + ' (' + W(11) + '), <b>12+ ' + fmtOdds(P(12)) + ' (' + W(12) + ')</b>, 13+ ' + fmtOdds(P(13)) + ' (' + W(13) + '): beyond 10, waiting does not get there.');
      L.push('Searches over all 4.3 billion seeds × confirm delays 0–127 (powerbounce/pb12.c) found <b>12</b> (seed 192a7c5a, delay 3) and <b>13</b> (seed 038c7d04, delay 119), both emulator-verified. Per delay about ' + (4294967296 * P(12)).toFixed(1) + ' of the 4.3 billion seeds reach 12, and a 13 turns up about once in ' + Math.round(1 / (4294967296 * P(13))) + ' delays: per seed, not per wait.');
      const hp = 99, k = d => killHits(hp, d);
      L.push('In a real fight Bowser starts phase 2 with 99 HP and the chain stops at the kill: first hit 3 (Ultra Boots, no Charge) kills on bounce ' + k(3) + ', 6 on ' + k(6) + ', 9 on ' + k(9) + ', 15 (four Super Charges) on ' + k(15) + '. Each Charge (+2) or Super Charge (+3) lowers that ceiling.');
    }
    if (o.hp < Infinity) L.push('<b>Enemy HP left is set (' + o.hp + ', first hit ' + o.dmg0 + '): the kill comes on bounce ' + killHits(o.hp, o.dmg0) + ', so caps above it are impossible.</b> Set it to 0 to see the pure odds.');
    return L;
  }
  const API = { capP, guaranteed, killHits, table, spreadP, fmtT, fmtOdds, facts, V, RANGE, FPS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  G.HCCAPS = API;

  /* ---------- the page ---------- */
  const $ = id => document.getElementById(id), H = () => G.__hc, P = () => G.__hcPage;
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('hc-' + k) || 'null'); localStorage.setItem('hc-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  G.hcCapPick = LS('cappick') || null;
  function PD() { const p = P(); return p ? p.hcPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]]; }
  let lastHtml = '';
  function render() {
    const el = $('hc-caps'), h = H(); if (!el || !h) return;
    const boss = h.hcBoss() === 'fb2c' ? 'fb2' : h.hcBoss(), dm = boss === 'blooper' && !!G.hcxDM, key = dm ? 'blooperDM' : boss, mode = h.hcMode(), hp = h.hcHp(), dmg0 = h.hcDmg0();
    if (P() && P().consoleRate) { const r = +P().consoleRate(); if (r > 30 && r < 37) API.FPS = 1000 / r; }
    const rows = table(key, G.HC_CAPS_TABLES), pd = PD(), kill = killHits(hp, dmg0), tgt = h.hcTarget(), pick = G.hcCapPick;
    const sel = K => (mode === 'route' ? tgt === K : pick === K), pc = x => (x >= 0.995 ? '100%' : Math.round(100 * x) + '%');
    let s = '<b>Caps</b> · ' + ({ fb2: 'Final Bowser phase 2', blooper: 'Blooper' + (dm ? ' (Dodge Master)' : ''), laki: 'Lakilester' })[boss] + ' · ' +
      (mode === 'route' ? 'click a cap to set Bounces needed' : 'click a cap to aim Max at the soonest frame with that cap' + (pick ? ' (now ' + pick + '+; <button type="button" data-cap="0">Highest</button>)' : ' (now: the highest)')) + '.';
    s += '<div class="hc-caps-row" style="display:flex;flex-wrap:wrap;gap:4px;margin:4px 0">';
    for (const r of rows) {
      const no = r.K > kill, sp = spreadP(r, pd);
      s += '<button type="button" data-cap="' + r.K + '"' + (no ? ' disabled' : '') + ' title="' + r.K + '+ bounces: ' + fmtOdds(r.p) + ' per frame; wait ' + fmtT(r.med) + ' median, ' + fmtT(r.p90) + ' for 9 in 10 (' + r.src + '); ' + pc(sp) + ' with your press spread on that frame' + (no ? '; past the kill (' + kill + ')' : '') + '" style="text-align:left;line-height:1.2;padding:3px 6px' + (sel(r.K) ? ';outline:2px solid currentColor;font-weight:bold' : '') + (no ? ';opacity:.45' : '') + '">' +
        '<b>' + r.K + '+</b><br><small>' + fmtOdds(r.p) + (r.p < 0.995 && r.p >= 0.01 ? ' a frame' : '') + '<br>wait ' + fmtT(r.med) + (r.p90 > r.med + 0.5 ? ' (90%: ' + fmtT(r.p90) + ')' : '') + '<br>' + (no ? 'past the kill' : pc(sp) + ' with spread') + '</small></button>';
    }
    s += '</div><details><summary>Facts</summary><ul style="margin:4px 0 0 18px;padding:0">' + facts(boss, { T: G.HC_CAPS_TABLES, dm, hp, dmg0 }).map(x => '<li>' + x + '</li>').join('') + '</ul></details>';
    s += '<small>Per frame = one exact target-A frame. Wait = from a lock to the first frame with that cap (median, and 9 times in 10). With spread = aiming at that frame with your learned press spread. A press a frame off lands on a fresh, usually lower count, so high caps stay near your on-time chance.</small>';
    if (s !== lastHtml) { el.innerHTML = s; lastHtml = s; }
  }
  function click(K) {
    const h = H(); if (!h) return;
    if (h.hcMode() === 'route') { const ts = $('hc-target'); if (!ts) return; const v = String(K);
      if (![...ts.options].some(o => o.value === v)) { const o = document.createElement('option'); o.value = v; o.textContent = v + '+'; ts.appendChild(o); }
      ts.value = v; ts.dispatchEvent(new Event('change')); }
    else { G.hcCapPick = K && G.hcCapPick !== K ? K : null; LS('cappick', G.hcCapPick); if (G.HCMAX) { G.HCMAX.target = null; G.HCMAX.beeped = null; G.HCMAX.skipFrom = null; } }
    if (P()) P().slog('hcCapPick', { K, mode: h.hcMode(), boss: h.hcBoss() });
    lastHtml = ''; render(); if (h.hcShow) h.hcShow();
  }
  if (typeof document !== 'undefined') setTimeout(function wire() {
    if (!G.__hc || !G.__hcPage || !$('hc-caps')) return setTimeout(wire, 200);
    $('hc-caps').addEventListener('click', e => { const b = e.target.closest && e.target.closest('button[data-cap]'); if (b && !b.disabled) click(+b.dataset.cap); });
    // per-boss first-hit damage defaults: Blooper / Lakilester 1 (Normal Boots), phase 2 3 (Ultra Boots), if it still holds another boss's default
    const bs = $('hc-boss'); if (bs) bs.addEventListener('change', () => { const dg = $('hc-dmg0'); if (!dg) return; const d = bs.value === 'fb2' || bs.value === 'fb2c' ? 3 : 1;
      if ([1, 3, 15].includes(+dg.value) && +dg.value !== d) { dg.value = d; dg.dispatchEvent(new Event('change')); } lastHtml = ''; });
    render(); setInterval(render, 1000);
  }, 0);
})(typeof window !== 'undefined' ? window : globalThis);
