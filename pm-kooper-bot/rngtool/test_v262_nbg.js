/* v262 (README v262): Normal Boots Goombario Final Bowser, every turn counted off the status bar and the Super Charge reads, the route
 * re-synchronised when they say the game is on another turn.
 * The runner (console 12-09 16:00, page v260): "it is completely broken. TRACK EVERY TURN". The log (erased at 713187) and the video
 * 2026-12-09 15-57-59 (page t = video s x 1000 + ~712000, the bar's hides lined up within ~0.2 s) show, turn by turn:
 *   phase 1: T1 Super Charge menu 715202 (the page took it for phase 2 T2: a stale hide count, no break), Bowser's Fire Breath 10 -> 1;
 *            T2 Multibounce menu 725752 (taken for Goombario's T2 confirm; the "box A" 15 frames late at 729698 was the bar back after
 *            Mario's 3 bounces), Goombario's Do Nothing 731669 (taken for Mario's T3 menu), Bowser's Star Rod; T3 Star Beam 741619
 *            (taken for Goombario's T3 confirm: the route on T4); the phase change cutscene; a save loaded (phase 2 start);
 *   phase 2 (try B): break 763402 (the runner clicked 17 -> 15 at 764938), Peach Beam menu 767435, its flash read as a Super Charge at
 *            777999 (10.5 s after the menu), a save loaded again at 779118 (the bar hides as the screen goes black);
 *   phase 2 (try C): break 807935, Peach Beam 810102, Goombario's Charge 826102, T2 Super Charge menu 835768 (never read: the reader
 *            stuck on the try-B no-lock), Goombario's Charge 840785, Bowser's Fire Breath KO, the Life Shroom; T3 Super Charge 862468
 *            (the runner clicked 15 -> 16 at 860697), Goombario's Charge 866785; T4 Super Charge 876618, Goombario's Headbonk 882118.
 * The replay (the userStep events stripped) feeds the log's hides, bursts and reads through the page's hooks in their order and checks
 * the route and the page's turn after each hide against that list, from a fresh count and from a stale one (a phase 2 count left over).
 * usage: node test_v262_nbg.js [16:00 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/ac785bd1-pm-rng-log-2026-12-09_16-00-57.json';
const OLD = ['728c49f0-pm-rng-log-2026-12-04_17-18-59.json', '82374895-pm-rng-log-2026-12-05_17-56-32.json', '7d87c676-pm-rng-log-2026-12-06_14-20-46.json',
  'e044c643-pm-rng-log-2026-12-07_16-01-58.json', '263154fd-pm-rng-log-2026-12-09_14-57-09.json'];
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
/* the replay: from the holding step; hides through fbnbBar / fbp1BarHide / fb2NbgHide, each burst through the gate (fbnbTrigOk), a read
 * (a burst followed by its early maps / maps / lock, no false trigger) through fbnbSC (as chgSolve's fbnbHold); reads: 'none' leaves the
 * reader empty on the phase 2 steps (the no-read count), 'emu' puts the read there (CHG.trig, its state after the read) */
const replay = (E, init, reads) => `(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(jh);
  fbnbReset(); Object.assign(FBNB, ${JSON.stringify(init)}); CHG.trig = null; CHG.state = 'idle';
  fb2Reset(); Object.assign(FB2, { nbgStepT: null, box: null, boxPend: null, nbgMenuSeen: false });     // (each replay from a clean reader)
  const E = ${JSON.stringify(E)}, n0 = SLOG.length, out = [], gate = []; let trig = null, rd = null;
  const key = () => { const o = fbnbNow(); return o ? o.ph + '.' + o.n + (o.tent ? '?' : '') : null; };
  for (let i = 0; i < E.length; i++) { const e = E[i];
    if (e.ev === 'barHide') { fbnbBar(e.at, e.upMs); fbp1BarHide(e.at, e.upMs); fb2NbgHide(e.at, e.upMs); out.push([e.at, routeStep, key()]); }
    else if (e.ev === 'chargeTrigger') { const g = fbnbTrigOk(e.t); gate.push([e.t, g]); trig = g ? { t: e.t, h: FBNB.last } : null; }
    else if (e.ev === 'chargeFalseTrigger') trig = null;
    else if (/^(chargeEarly|chargeMaps|fbnbPhase2|fbnbPhase1Charge)$/.test(e.ev) && trig) { const st0 = routeStep; fbnbSC(trig.t, 0.89);
      const lock = E.slice(i, i + 40).find(x => x.ev === 'chargeLock' || x.ev === 'chargeNoLock'); rd = { t: trig.t, h: trig.h, st: lock && lock.ev === 'chargeLock' ? 'locked' : 'nolock' };
      if ('${reads}' === 'emu' && RT()[routeStep].nbg) { CHG.trig = { t: rd.t, hideT: rd.h }; CHG.state = rd.st; }
      out.push(['read', trig.t, st0, routeStep, key()]); trig = null; } }
  return JSON.stringify({ jh, j2, out, gate, log: SLOG.slice(n0).filter(x => /^fbnb/.test(x.ev)) }); })()`;
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); return; }
  if (!fs.existsSync(LOG)) { console.log('(skipped: no log at ' + LOG + ')'); process.exit(77); }     // v338: a skip (exit 77), not a pass: the input is not on this machine
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8'));
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, Object.assign({}, Lg.settings, { boots: 'normal', fbnbroute: 'goomba', prof: 'endgame' }));
  await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v262', 'page v262+');
  ok(Lg.page === 'v260' && Lg.settings.fbnbroute === 'goomba' && Lg.settings.boots === 'normal', 'the log: a Normal Boots Goombario run on page v260');
  const clicks = Lg.events.filter(e => e.ev === 'userStep').map(e => [e.t, e.from, e.to]);
  ok(JSON.stringify(clicks) === '[[764938,17,15],[860697,15,16]]', 'the log: the runner\'s two clicks (stripped from the replay) ' + JSON.stringify(clicks));
  const E = Lg.events.filter(e => typeof e.t === 'number' && e.t > 713187 && /^(barHide|chargeTrigger|chargeFalseTrigger|chargeEarly|chargeMaps|chargeLock|chargeNoLock|fbnbPhase2|fbnbPhase1Charge)$/.test(e.ev));
  // the truth (video): after each hide, the route step ('H' the holding step, Tn phase 2 Tn) and the page's turn (phase.turn)
  const TRUTH = [[715202, 'H', null],     // (the count before the erase is not known: its turn is not checked)
    [725752, 'H', '1.2'], [731669, 'H', '1.2'], [741619, 'H', '1.3'], [767435, 'H', '2.1'],
    [779118, 'T2', '2.2'],      // (the save loaded at 779118 looks like Goombario's T1 Charge hide: the next break puts it right)
    [810102, 'H', '0.1'], [826102, 'T2', '2.2'], [835768, 'T2', '2.2'], [840785, 'T3', '2.3'], [862468, 'T3', '2.3'], [866785, 'T4', '2.4'],
    [876618, 'T4', '2.4'], [882118, 'T5', '2.5']];
  const INITS = { fresh: {}, stale: { ph: 2, turn: 4, hides: 5, gapAt: 600000, last: 705219, p2At: 600000, moved: true } };
  for (const reads of ['none', 'emu']) for (const [nm, init] of Object.entries(INITS)) {
    const r = JSON.parse(await ev(replay(E, init, reads))), lab = '[' + nm + ', reads ' + reads + '] ';
    const idx = c => c === 'H' ? r.jh : r.j2 + (+c.slice(1) - 2);
    const H = r.out.filter(x => typeof x[0] === 'number');
    let bad = []; for (const [at, c, k] of TRUTH) { const h = H.find(x => x[0] === at); if (!h || h[1] !== idx(c) || (k != null && h[2] !== k)) bad.push([at, c, k, h && h[1], h && h[2]]); }
    if (bad.length && process.env.DBG) console.log(JSON.stringify(r.out.filter(x => (x[0] > 855000) || (x[1] > 855000))), JSON.stringify(r.log.filter(x => x.at > 855000 || x.t > 0).slice(-12)));
    ok(!bad.length, lab + 'every turn after each hide as the video has it (' + TRUTH.length + ' hides)' + (bad.length ? ': wrong ' + JSON.stringify(bad) : ''));
    const rd1 = r.out.find(x => x[0] === 'read' && x[1] === 715748);
    ok(rd1 && rd1[3] === r.j2 && rd1[4] === '2.2?', lab + 'phase 1 T1\'s Super Charge (715748) with no phase 2 seen first: phase 2 T2 only tentatively ' + JSON.stringify(rd1));
    const rs = r.log.find(x => x.ev === 'fbnbResync' && x.at === 725752);
    ok(rs && rs.to === r.jh && /phase 1/.test(rs.why), lab + 'Mario\'s phase 1 T2 menu (725752, after Bowser\'s turn, no Goombario hide) puts the route back: phase 1 T2 ' + JSON.stringify(rs && { to: rs.to, why: rs.why }));
    ok(!r.log.some(x => x.ev === 'fbnbResync' && x.to !== r.jh), lab + 'no re-sync away from the holding step except by the counted moves');
    const br = r.log.filter(x => x.ev === 'fbnbResync' && /save loaded/.test(x.why)).map(x => x.at);
    ok(JSON.stringify(br) === '[810102]', lab + 'the break of try C (a save loaded) puts the route back to T1: ' + JSON.stringify(br));
    const pc = r.log.find(x => x.ev === 'fbnbTurn' && x.phase === 2 && x.turn === 1);
    ok(pc && pc.at === 763402, lab + 'the phase change at the break after the Star Beam (bar back 763402) ' + JSON.stringify(pc));
    const p1 = r.log.filter(x => x.ev === 'fbnbTurn' && x.phase === 1).map(x => x.turn + '@' + x.at);
    ok(JSON.stringify(p1) === '["1@715202","2@725752","3@741619"]', lab + 'phase 1 T1 (retro, at its menu), T2, T3 ' + JSON.stringify(p1));
    if (nm === 'fresh' && reads === 'none') {
      const g = Object.fromEntries(r.gate.map(([t, v]) => [t, v]));
      ok([715748, 862926, 877122].every(t => g[t] === true), 'the gate: the three real Super Charge bursts (0.46-0.55 s after their menu) pass ' + JSON.stringify([715748, 862926, 877122].map(t => g[t])));
      const no = [753134, 753542, 754233, 762885, 763885, 777999];
      ok(no.every(t => g[t] === false), 'the gate: the Star Beam bursts (11-22 s after its menu) and the Peach Beam flash (777999, 10.6 s after its menu) are no Super Charge ' + JSON.stringify(no.map(t => g[t])));
    }
  }
  // the older Normal Boots Goombario logs with a full phase 1 (12-04 17:18, 12-05 17:56, 12-06 14:20, 12-07 16:01, 12-09 14:52): every turn
  // from the arena's break to phase 2 T5, their clicks stripped. Phase 1: T1 at the 1st hide after the break (its Super Charge read), T2 at
  // the 2nd (Mario's Jump menu), Goombario's Do Nothing the 3rd, T3 at the 4th (the Star Beam); phase 2 from the next break: the Peach Beam,
  // Goombario's Charge (the route on T2), then each turn's Mario menu and Goombario hide (the route on T3 / T4 / T5 at Goombario's T2 / T3 / T4)
  const UP = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/', h1Of = hb => hb[hb.length - 1];
  for (const f of OLD.map(x => UP + x)) {
    if (!fs.existsSync(f)) { console.log('(skipped: ' + f + ')'); continue; }
    const L2 = JSON.parse(fs.readFileSync(f, 'utf8')), nm = f.split('/').pop().slice(9, 39);
    const t1 = L2.events.find(e => e.ev === 'fbnbPhase1Charge' && e.hides === 1); if (!t1) { console.log('(no phase 1 T1 read in ' + nm + ')'); continue; }
    const hid = L2.events.filter(e => e.ev === 'barHide' && typeof e.t === 'number'), hb = hid.filter(e => e.t < t1.t);
    // (the 14:52 log was erased just before phase 1: the arena's break is replayed from its fbnbBreak line, as test_v261)
    const brk0 = hb.length < 3 ? L2.events.find(e => e.ev === 'fbnbBreak' && e.t <= h1Of(hb).t + 5) : null;
    const h1 = h1Of(hb), from = hb.length >= 3 ? hb[hb.length - 3].t : h1.t;
    const P1 = hid.filter(e => e.t >= h1.t).slice(0, 4).map(e => e.at);
    const p2i = hid.findIndex((e, i) => i > 0 && e.t > P1[3] && e.at - e.upMs - hid[i - 1].at >= 20000), P2 = hid.slice(p2i, p2i + 8).map(e => e.at);
    const E2 = L2.events.filter(e => typeof e.t === 'number' && e.t >= from && e.t <= P2[P2.length - 1] + 500 && /^(barHide|chargeTrigger|chargeFalseTrigger|chargeEarly|chargeMaps|chargeLock|chargeNoLock|fb2Lock|fbnbPhase2|fbnbPhase1Charge)$/.test(e.ev));
    const init = { last: brk0 ? brk0.at - brk0.gapMs : hb[hb.length - 3].at - 30000 };
    for (const reads of ['none', 'emu']) {
      const r = JSON.parse(await ev(replay(E2, init, reads))), H = r.out.filter(x => typeof x[0] === 'number'), at = a => H.find(x => x[0] === a) || [];
      const p1 = r.log.filter(x => x.ev === 'fbnbTurn' && x.phase === 1).map(x => x.turn + '@' + x.at).join(' ');
      ok(p1 === '1@' + P1[0] + ' 2@' + P1[1] + ' 3@' + P1[3] && P1.every(a => at(a)[1] === r.jh), nm + ' [reads ' + reads + '] phase 1 T1 / T2 / T3 at its hides, the route held: ' + p1 + ' (hides ' + P1.join(',') + ')');
      const want = [[P2[0], r.jh, '2.1'], [P2[1], r.j2, '2.2'], [P2[2], r.j2, '2.2'], [P2[3], r.j2 + 1, '2.3'], [P2[4], r.j2 + 1, '2.3'], [P2[5], r.j2 + 2, '2.4'], [P2[6], r.j2 + 2, '2.4'], [P2[7], r.j2 + 3, '2.5']].filter(x => x[0] != null);
      const bad = want.filter(([a, j, k]) => at(a)[1] !== j || at(a)[2] !== k).map(([a, j, k]) => [a, j, k, at(a)[1], at(a)[2]]);
      ok(!bad.length && want.length >= 6, nm + ' [reads ' + reads + '] phase 2 T1 - T' + (want.length >= 8 ? 5 : 4) + ': each turn at its hides (' + want.length + ')' + (bad.length ? ' wrong ' + JSON.stringify(bad) : ''));
    }
  }
  // the display: the turn line above the route and its line in the route list
  const d = JSON.parse(await ev(`(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1); setStep(jh); fbnbReset(); Object.assign(FBNB, { ph: 1, turn: 2, gapAt: 1, last: 1 }); fbnbShow(); applyProfile();
    const el = document.getElementById('fbnb-turn'), now = [...document.querySelectorAll('#route-list [aria-current="step"]')].map(x => x.textContent);
    Object.assign(FBNB, { ph: 1, turn: 4 }); fbnbShow(); const t4 = el.textContent; Object.assign(FBNB, { ph: 2, turn: 1 }); fbnbShow(); applyProfile();
    const now2 = [...document.querySelectorAll('#route-list [aria-current="step"]')].map(x => x.textContent);
    return JSON.stringify({ hidden: el.hidden, text: el.textContent, now, t4, now2 }); })()`));
  ok(!d.hidden && /Phase 2 T1: Peach Beam/.test(d.text) && d.now.length === 1 && /T2: Bounce x3/.test(d.now[0]) && /T4 \(an extra turn\)/.test(d.t4) && d.now2.length === 1 && /Peach Beam/.test(d.now2[0]),
    'the page shows its turn: phase 1 T2 highlighted in the route, an extra phase 1 turn named, phase 2 T1 highlighted ' + JSON.stringify(d));
  // phase 1 with an extra turn (a miss: the runner bounces again before the Star Beam), then the phase change
  const x = JSON.parse(await ev(`(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(jh); fbnbReset(); CHG.trig = null; const out = [];
    const k = () => { const o = fbnbNow(); return o.ph + '.' + o.n + '@' + routeStep; };
    fbnbBar(10000, 1000); fbnbBar(60000, 9000); fbnbSC(60500, 0.89); out.push(k()); fbnbBar(70000, 7000); out.push(k()); fbnbBar(72000, 2000); out.push(k());
    fbnbBar(82000, 9000); out.push(k()); fbnbBar(84000, 2000); fbnbBar(94000, 9000); out.push(k()); fbnbBar(200000, 2000); out.push(k()); fbnbBar(215000, 2500); out.push(k());
    return JSON.stringify({ out, jh, j2 }); })()`));
  ok(JSON.stringify(x.out) === JSON.stringify(['1.1@' + x.jh, '1.2@' + x.jh, '1.2@' + x.jh, '1.3@' + x.jh, '1.4@' + x.jh, '2.1@' + x.jh, '2.2@' + x.j2]), 'phase 1 T1, T2, T3, an extra T4, then the phase change: phase 2 T1, T2 on its 2nd hide ' + JSON.stringify(x.out));
  // a click still overrides
  const c = JSON.parse(await ev(`(() => { const L = RT(), jh = L.findIndex(s => s.fbnbP1), j2 = L.findIndex(s => s.nbg === 2); setStep(jh); fbnbReset(); Object.assign(FBNB, { ph: 1, turn: 2, gapAt: 1, last: 1000 });
    userStep(j2 + 1); const a = routeStep === j2 + 1 && fbnbNow().ph === 2 && fbnbNow().n === 3; fbnbBar(3000, 1500); const b2 = routeStep === j2 + 1; return JSON.stringify({ a, b: b2 }); })()`));
  ok(c.a && c.b, 'a click moves the route and the count takes the clicked turn ' + JSON.stringify(c));
  // T4's 9% plan on no window (win 0): beeped (6x blind), worded as a long shot, not a coin flip
  const T4 = Lg.events.find(e => e.ev === 'fb2PlanP' && e.k === 162);
  const w = JSON.parse(await ev(`JSON.stringify([psWeakText({ prof: 'fb2', mix: { p: ${T4.p}, pp: ${T4.pp}, win: 0, blind: ${T4.blind}, zw: true } }), psWeakText({ prof: 'fb2', mix: { p: 0.5, pp: 0.7, win: 2, zw: true } })])`));
  ok(T4.win === 0 && T4.pp >= Math.max(T4.blind + 0.15, 2 * T4.blind) && /^LONG SHOT \(9% .*blind about 2%/.test(w[0]) && /^WEAK WINDOW/.test(w[1]), 'T4 (plan 162: ' + (100 * T4.p).toFixed(1) + '%, perfect press ' + (100 * T4.pp).toFixed(1) + '%, blind ' + (100 * T4.blind).toFixed(1) + '%): clears the edge, worded ' + JSON.stringify(w));
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
