/* v270 (README v270): Normal Boots Goombario Final Bowser, console 2026-12-12 16:01 on v268 (the runner: "why doesnt it know how to track
 * normal boots turns yet? why can i not select t2, t3 of phase 1, and t1 of phase 2?"). The log's events: fixtures/v270_nb.json (the
 * upload b3f39b8d-ChargeTime-v268-2026-12-12_16-04-02.json, erased at 50231); the video 2026-12-12 16-01-34 (page t = video s x 1000 + 51550,
 * the page clock on screen). The turns on video, each bar hide:
 *   phase 1: 53464 T1 Super Charge menu; 64064 T2 Multibounce menu (after Bowser's Fire Breath); 69814 Goombario's Do Nothing;
 *            79880 T3 Star Beam menu; the phase change (the practice ROM's warp), the bar back at 100681 after 20.8 s;
 *   phase 2: 101314 the practice menu opened 0.6 s after the bar came back (HP / FP set: not a turn); 118297 T1 Peach Beam menu;
 *            134297 Goombario's T1 Charge; 144230 T2 Super Charge menu (its burst 144743); 148464 Goombario's T2 Charge;
 *            169497 T3 Super Charge menu; 173813 Goombario's T3 Charge; 186563 T4 Super Charge menu; 190897 Goombario's T4 Headbonk.
 * v268 counted the practice menu's hide as phase 2 T1's 1st (the Peach Beam's) and moved to T2 on the Peach Beam's: every turn after it one
 * ahead (T2's Super Charge read as T3's, T3's as T4's, T4's menu as the Jelly's).
 * 1. the replay (the log's hides, bursts and reads through the page's hooks, from the log's stale count and from a fresh one, reads off / on):
 *    every hide's turn as the video has it.
 * 2. v268's behaviour with __fbnbV268 (the off-by-one) and each fix alone: the short hide after the break; the menu after Bowser's turn.
 * 3. the turn picker: phase 1 T1 / T2 / T3 and phase 2 T1 are clickable; a pick sets the page's turn and the next hides go on from it.
 * 4. Ultra Boots untouched: the tracker and the picker off (no fbnb chips; fbnbBar returns).
 * usage: node test_v270_nb.js   (PAGE=... for another build; exit 77 without the page) */
'use strict';
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v270_nb.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
/* the replay (as test_v262): from the holding step; hides through fbnbBar / fbp1BarHide / fb2NbgHide, each burst through the gate, a read through
 * fbnbSC; reads 'emu' puts the read on the phase 2 steps (CHG.trig and its state) */
const replay = (E, init, reads, flags) => `(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2);
  Object.assign(window, ${JSON.stringify(flags || {})}); setStep(jh);
  fbnbReset(); Object.assign(FBNB, ${JSON.stringify(init)}); CHG.trig = null; CHG.state = 'idle';
  fb2Reset(); Object.assign(FB2, { nbgStepT: null, box: null, boxPend: null, nbgMenuSeen: false });
  const E = ${JSON.stringify(E)}, n0 = SLOG.length, out = [], gate = []; let trig = null;
  const key = () => { const o = fbnbNow(); return o ? o.ph + '.' + o.n + (o.tent ? '?' : '') : null; };
  for (let i = 0; i < E.length; i++) { const e = E[i];
    if (e.ev === 'barHide') { fbnbBar(e.at, e.upMs); fbp1BarHide(e.at, e.upMs); fb2NbgHide(e.at, e.upMs); out.push([e.at, routeStep, key()]); }
    else if (e.ev === 'chargeTrigger') { const g = fbnbTrigOk(e.t); gate.push([e.t, g]); trig = g ? { t: e.t, h: FBNB.last } : null; }
    else if (e.ev === 'chargeFalseTrigger') trig = null;
    else if (/^(chargeEarly|chargeMaps|fbnbPhase2|fbnbPhase1Charge)$/.test(e.ev) && trig) { const st0 = routeStep; fbnbSC(trig.t, 0.89);
      if ('${reads}' === 'emu' && RT()[routeStep].nbg) { CHG.trig = { t: trig.t, hideT: trig.h }; CHG.state = 'nolock'; }
      out.push(['read', trig.t, st0, routeStep, key()]); trig = null; } }
  for (const k of Object.keys(${JSON.stringify(flags || {})})) delete window[k];
  return JSON.stringify({ jh, j2, out, gate, log: SLOG.slice(n0).filter(x => /^fbnb/.test(x.ev)) }); })()`;
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, Object.assign({}, FX.settings, { prof: 'endgame' }));
  await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v270', 'page v270+');
  ok(FX.page === 'ChargeTime v268' && FX.settings.boots === 'normal' && FX.settings.fbnbroute === 'goomba', 'the log: Normal Boots Goombario on v268 ' + JSON.stringify(FX.settings));
  const E = FX.events.filter(e => typeof e.t === 'number' && e.t > 50231 && /^(barHide|chargeTrigger|chargeFalseTrigger|chargeEarly|chargeMaps|chargeLock|chargeNoLock|fbnbPhase2|fbnbPhase1Charge)$/.test(e.ev));
  // the truth (video): after each hide, the route step ('H' the holding step, Tn phase 2 Tn) and the page's turn
  const TRUTH = [[64064, 'H', '1.2'], [69814, 'H', '1.2'], [79880, 'H', '1.3'], [101314, 'H', '2.1'], [118297, 'H', '2.1'], [134297, 'T2', '2.2'],
    [144230, 'T2', '2.2'], [148464, 'T3', '2.3'], [169497, 'T3', '2.3'], [173813, 'T4', '2.4'], [186563, 'T4', '2.4'], [190897, 'T5', '2.5']];
  // the log's count at its start: 3 hides since the page's last break-free stretch, no break seen (fbnbPhase2 hides 4, gap false)
  const INITS = { log: { hides: 3, last: 43000 }, fresh: {} };
  const check = (r, lab) => { const idx = c => c === 'H' ? r.jh : r.j2 + (+c.slice(1) - 2), H = r.out.filter(x => typeof x[0] === 'number'), bad = [];
    for (const [at, c, k] of TRUTH) { const h = H.find(x => x[0] === at); if (!h || h[1] !== idx(c) || h[2] !== k) bad.push([at, c, k, h && (h[1] === r.jh ? 'H' : 'T' + (h[1] - r.j2 + 2)), h && h[2]]); }
    return bad; };
  for (const reads of ['none', 'emu']) for (const [nm, init] of Object.entries(INITS)) {
    const r = JSON.parse(await ev(replay(E, init, reads))), lab = '[' + nm + ' count, reads ' + reads + '] ', bad = check(r, lab);
    if (bad.length && process.env.DBG) console.log(JSON.stringify(r.out), JSON.stringify(r.log));
    ok(!bad.length, '1. ' + lab + 'every turn after each hide as the video has it (' + TRUTH.length + ' hides)' + (bad.length ? ': wrong ' + JSON.stringify(bad) : ''));
    const sh = r.log.find(x => x.ev === 'fbnbShortHide');
    ok(sh && sh.at === 101314, '1. ' + lab + 'the practice menu\'s hide (0.6 s after the bar came back) is no turn ' + JSON.stringify(sh));
    const mv = r.log.find(x => x.ev === 'fbnbPhase2Move');
    ok(mv && mv.at === 134297 && mv.partner, '1. ' + lab + 'the move to phase 2 T2 on Goombario\'s T1 Charge (134297) ' + JSON.stringify(mv));
    const rd = r.out.filter(x => x[0] === 'read' && x[1] > 100000).map(x => [x[1], x[3] === r.jh ? 'H' : 'T' + (x[3] - r.j2 + 2)]);
    ok(JSON.stringify(rd) === '[[144743,"T2"],[170059,"T3"]]', '1. ' + lab + 'T2\'s and T3\'s Super Charges read on their own steps (v268: T3, T4) ' + JSON.stringify(rd));
    if (nm === 'log') { const p1 = r.log.filter(x => x.ev === 'fbnbTurn' && x.phase === 1).map(x => x.turn + '@' + x.at).join(' ');
      ok(p1 === '1@53464 2@64064 3@79880', '1. ' + lab + 'phase 1 T1 (retro, the tentative T2 refuted), T2, T3 ' + p1); }
  }
  // 2. v268 (both fixes off) is one turn ahead from the Peach Beam on; each fix alone puts it right
  { const r = JSON.parse(await ev(replay(E, INITS.log, 'none', { __fbnbV268: 1 }))), bad = check(r);
    ok(bad.length >= 6 && bad[0][0] === 118297 && bad[0][3] === 'T2', '2. v268 (__fbnbV268): the Peach Beam taken for Goombario\'s T1 Charge, every turn after it one ahead ' + JSON.stringify(bad.slice(0, 3)));
    const r1 = JSON.parse(await ev(replay(E, INITS.log, 'none', { __fbnbNoShortHide: 1 }))), b1 = check(r1);
    ok(b1.length === 1 && b1[0][0] === 118297, '2. the short-hide rule off: the menu after Bowser\'s turn (144230) puts the route right by T2\'s menu (only the Peach Beam\'s hide wrong) ' + JSON.stringify(b1));
    const ma = r1.log.find(x => x.ev === 'fbnbMenuAgain'); ok(ma && ma.at === 144230, '2. ... logged fbnbMenuAgain at T2\'s menu ' + JSON.stringify(ma)); }
  // 3. the turn picker
  { const r = JSON.parse(await ev(`(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(j2 + 2); fbnbReset(); applyProfile();
      const chips = [...document.querySelectorAll('#route-list [data-fbnbt]')].map(x => x.dataset.fbnbt), out = {};
      const k = () => { const o = fbnbNow(); return o ? o.ph + '.' + o.n + '@' + (routeStep === jh ? 'H' : 'T' + (routeStep - j2 + 2)) : null; };
      const pick = (key, up) => { V.hudUp = up ? performance.now() - 2000 : 0; document.querySelector('#route-list [data-fbnbt="' + key + '"]').click(); return k(); };
      out.p12 = pick('1.2', true); fbnbBar(100000, 7000); out.p12a = k(); fbnbBar(103000, 2000); out.p12b = k(); fbnbBar(113000, 9000); out.p12c = k();
      out.p13 = pick('1.3', false); fbnbBar(130000, 9000); out.p13a = k();
      out.p21 = pick('2.1', true); fbnbBar(140000, 3000); out.p21a = k(); fbnbBar(150000, 2500); out.p21b = k();
      out.p21h = pick('2.1', false); fbnbBar(160000, 2500); out.p21ha = k();
      out.p11 = pick('1.1', true); fbnbBar(170000, 3000); out.p11a = k(); fbnbSC(170400, 0.89); out.p11b = k(); fbnbBar(180000, 8000); out.p11c = k();
      out.cur = [...document.querySelectorAll('#route-list [aria-current="step"]')].map(x => x.textContent);
      const lg = SLOG.filter(x => x.ev === 'fbnbPick').map(x => x.key);
      return JSON.stringify({ chips, out, lg }); })()`));
    ok(JSON.stringify(r.chips) === '["1.1","1.2","1.3","2.1"]', '3. phase 1 T1 / T2 / T3 and phase 2 T1 are clickable ' + JSON.stringify(r.chips));
    const o = r.out;
    ok(o.p12 === '1.2@H' && o.p12a === '1.2@H' && o.p12b === '1.2@H' && o.p12c === '1.3@H', '3. phase 1 T2 picked before its menu: its menu stays T2, Goombario\'s hide, then T3 ' + JSON.stringify([o.p12, o.p12a, o.p12b, o.p12c]));
    ok(o.p13 === '1.3@H' && o.p13a === '1.4@H', '3. phase 1 T3 picked during the Star Beam (bar hidden): the next menu after Bowser\'s turn is an extra T4 ' + JSON.stringify([o.p13, o.p13a]));
    ok(o.p21 === '2.1@H' && o.p21a === '2.1@H' && o.p21b === '2.2@T2', '3. phase 2 T1 picked before the Peach Beam menu: its 2nd hide (Goombario\'s) moves to T2 ' + JSON.stringify([o.p21, o.p21a, o.p21b]));
    ok(o.p21h === '2.1@H' && o.p21ha === '2.2@T2', '3. phase 2 T1 picked after the Peach Beam menu closed (bar hidden): Goombario\'s hide moves to T2 ' + JSON.stringify([o.p21h, o.p21ha]));
    ok(o.p11 === '1.1@H' && o.p11a === '1.1@H' && o.p11b === '1.1@H' && o.p11c === '1.2@H', '3. phase 1 T1 picked: its Super Charge stays phase 1 T1, the next menu is T2 ' + JSON.stringify([o.p11, o.p11a, o.p11b, o.p11c]));
    ok(r.lg.join(',') === '1.2,1.3,2.1,2.1,1.1', '3. each pick logged (fbnbPick) ' + JSON.stringify(r.lg)); }
  // 3b. a pick while on the holding step's own chip (T1) and from a phase 2 step: the route goes to the holding step, the reader dropped
  { const r = JSON.parse(await ev(`(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(j2 + 1); fbnbReset(); applyProfile();
      V.hudUp = performance.now(); document.querySelector('#route-list [data-fbnbt="1.2"]').click(); const a = routeStep === jh;
      const on = [...document.querySelectorAll('#route-list [aria-current="step"]')].map(x => x.textContent);
      const us = SLOG.filter(x => x.ev === 'userStep').slice(-1)[0]; return JSON.stringify({ a, on, us }); })()`));
    ok(r.a && r.on.length === 1 && /T2: Bounce x3/.test(r.on[0]) && r.us && r.us.to != null, '3. a pick from phase 2 T3 goes back to the holding step (a userStep) and highlights the picked turn ' + JSON.stringify(r)); }
  // 5. phase 2 T2's read with phase 1's lock 90.8 s back across the phase change (a status-bar break): the full search first
  { const r = JSON.parse(await ev(`(() => { const j2 = RT().findIndex(s => s.nbg === 2); setStep(j2); const keep = [FB2_T6, FBBRK.at.slice(), CHG.trig];
      FB2_T6 = { seed: 0x6aec66b4, t: 58084 }; CHG.trig = { t: 144743 }; FBBRK.at.length = 0; const a = fb2NbgCands(), a1 = fb2NbgCarryOn();
      FBBRK.at.push(100681); const n0 = SLOG.length, b = fb2NbgCands(), b1 = fb2NbgCarryOn(), lg = SLOG.slice(n0).filter(x => x.ev === 'fb2NbgCandsBreak');
      window.__nbgCarryBrk = 1; const c = fb2NbgCands(); delete window.__nbgCarryBrk;
      FB2_T6 = keep[0]; FBBRK.at.length = 0; FBBRK.at.push(...keep[1]); CHG.trig = keep[2];
      return JSON.stringify({ a: a && a.length, a1, b, b1, lg, c: c && c.length }); })()`));
    ok(r.a > 1000 && r.a1 && r.b === null && !r.b1 && r.lg.length === 1 && r.lg[0].brks === 1 && r.c === r.a, '5. the carried window after phase 1\'s lock: kept with no break, dropped across the phase change\'s break (fb2NbgCandsBreak), kept with __nbgCarryBrk ' + JSON.stringify(Object.assign({}, r, { lg: r.lg[0] }))); }
  // 6. the 12-09 14:52 shape (README v261's table; that log is no longer on this machine): the arena's break, phase 1 T1 (its read) / T2 /
  //    Goombario's Do Nothing / T3, the phase change, the Peach Beam (bar up 9.7 s after the practice menu), Goombario's Charge, T2-T4
  { const H = (at, upMs) => ({ ev: 'barHide', t: at, at, upMs }), S = t => [{ ev: 'chargeTrigger', t }, { ev: 'chargeMaps', t: t + 1800 }];
    const E6 = [H(554524, 5000), ...S(554900), H(564524, 7300), H(570407, 2000), H(580340, 9400), H(630923, 9683), H(646990, 2500), H(657557, 8000), ...S(658000),
      H(661500, 1800), H(680000, 8000), ...S(680450), H(683800, 1700), H(700000, 8500), ...S(700400), H(704000, 1900)];
    const W6 = [[554524, 'H', null], [564524, 'H', '1.2'], [570407, 'H', '1.2'], [580340, 'H', '1.3'], [630923, 'H', '2.1'], [646990, 'T2', '2.2'], [657557, 'T2', '2.2'],
      [661500, 'T3', '2.3'], [680000, 'T3', '2.3'], [683800, 'T4', '2.4'], [700000, 'T4', '2.4'], [704000, 'T5', '2.5']];
    for (const reads of ['none', 'emu']) { const r = JSON.parse(await ev(replay(E6, { last: 520000 }, reads))), Hs = r.out.filter(x => typeof x[0] === 'number'), idx = c => c === 'H' ? r.jh : r.j2 + (+c.slice(1) - 2);
      const bad = W6.filter(([at, c, k]) => { const h = Hs.find(x => x[0] === at); return !h || h[1] !== idx(c) || (k != null && h[2] !== k); });
      ok(!bad.length && !r.log.some(x => x.ev === 'fbnbShortHide' || x.ev === 'fbnbMenuAgain'), '6. [reads ' + reads + '] the 14:52 shape: every turn at its hide, no short hide / menu-again on it ' + (bad.length ? JSON.stringify(bad) + JSON.stringify(Hs) : '')); } }
  // 4. Ultra Boots untouched
  { const r = JSON.parse(await ev(`(() => { $('s-boots').value = 'ultra'; fbnbReset(); applyProfile(); const n0 = SLOG.length; fbnbBar(10000, 1000); fbnbBar(60000, 1200);
      return JSON.stringify({ chips: document.querySelectorAll('#route-list [data-fbnbt]').length, logs: SLOG.slice(n0).filter(x => /^fbnb/.test(x.ev)).length, on: fbnbRouteOn() }); })()`));
    ok(r.chips === 0 && r.logs === 0 && !r.on, '4. Ultra Boots: no turn-picker chips, the tracker off ' + JSON.stringify(r)); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
