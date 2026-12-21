/* v330 (charge_live/README.md v330): Any% (No ACE), Normal Boots Goombario Final Bowser phase 2 (the runner: "work through the no ace normal
 * boots phase2"). Console 12-17 17:16 (log 0a41db02, ChargeTime v303) phase 2 replayed on the log's own clock (performance.now = the log's
 * times): the log's status-bar hides, Super Charge triggers (T2 / T3 / T4's kept captures through chgReplay), Goombario's box A returns, the
 * Do Nothing closes and Mario's HP as the log read them; the runner's clicks (v303's double step, fixed in v304) left out.
 *  1. v329 (the v330 switches on): the Headbonk's hide 23 s after T4's Super Charge (778 frames) ends the turn with no confirm; T5 shows the
 *     Ultra Boots T6's wait (Lakilester's Strategies screen).
 *  2. both: every hide's turn as the game had it (T2 .. T7, T7's Super Charge read on T7); v330: T2's / T3's box-A plans as v329's; T4 planned
 *     on a frame with an edge (made in slices: the longest task from T4's lock to its plan under 100 ms; its first beep 1 s or more after it
 *     shows); the late Headbonk read as Goombario's confirm (fbnbLateOwn, fb2Confirm on ~778); T5 / T6 say why no states carried.
 *  3. the job's plan = the one-task plan on a held clock (the same frame and odds).
 *  6. T4 over lock times 1.6-5.2 s after the trigger: planned at every one, none worse than v329; 6b. T7 / T8 (Goombario up): every plan
 *     v329 makes is the same.
 *  7. the confirm's states with Bowser's turn once per lever frame (fb2AInbgF) = v329's runs (hash), on time, late and out of Danger;
 *     v338: made in slices (fb2SetPJob) = one task (__fb2SetPOneTask), the same route step after, every slice under 100 ms.
 *  4. the lever's words when no frame has an edge (T4: Headbonk, not Do Nothing); T9 with nothing carried says why (no log needed).
 *  5. a late hide with none of his before it is his confirm; past FB2_NBG_CLATE, or with __fbnbLateOld, it ends the turn (no log needed).
 * usage: node test_v330_nbp2.js   (TOT_OUT=... the build; parts 1-4 and 6-7 need the 17:16 session log in the uploads, skipped without it) */
'use strict';
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/0a41db02-ChargeTime-v303-2026-12-17_17-27-55.json';
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
const V329 = { __fb2NbgPlanSync: true, __fb2NbgNoLongShot: true, __fbnbLateOld: true, __fb2NbgNoCarryWhy: true, __fb2NbgOldWords: true };
// the game's turn after each hide (the log against v304's reading of the 17:16 video: T4's Headbonk late, T5's Repel Gel, T6's Jelly)
// (the route's turn after the hide: Goombario's box keeps T2 / T3 until its A; the Headbonk moves T4 -> T5; the Repel Gel's A keeps T5; T6's Jelly A
// moves to T7 - Settings "Bowser's wave" on T5 here, so the Jelly's A is T6's lever -; T7's Super Charge menu)
const TRUTH = [[748072, 2], [752189, 2], [772589, 3], [776789, 3], [786939, 4], [812972, 5], [827439, 5], [844205, 7], [859689, 7]];
const CAPS = { 748587: 'dg43jj', 773168: '822k47', 787471: 'cikzh4' }, LOCKT = { 748587: 750791, 773168: 775342, 787471: 789641 };
const BOXA = { 755681: 221.06, 780331: 225.54 };     // the box A read off the bar (the A; the bar back NB_BACK_H frames after it)
const HP = [[745788, { v: 3, d: 3, run: 15 }], [758929, { v: 0, d: 0, run: 15, koT: 758929, t5ko: true }], [771483, { v: 10, d: 10, run: 15, vT: 771483 }], [785545, { v: 1, d: 1, run: 15, vT: 785545 }]];
async function run(br, Lg, flags) {
  const errs = [], p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([s, fl]) => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {});
    const rn = performance.now.bind(performance); let off = 0; performance.now = () => rn() + off; window.__jump = t => { const d = t - rn(); if (d > off) off = d; return performance.now(); };
    window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime + off, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} }, [Lg.settings, flags]);
  await p.goto('file://' + page); await p.waitForTimeout(1200);
  const E = s => p.evaluate(x => window.__tot.v111.ev(x), s), J = s => E(s).then(x => JSON.parse(x)), at = t => E(`window.__jump(${t})`);
  // v338: settled = no plan job, no replay, no box prep and no confirm's states in slices (fb2SetPJob: the route moves on after its last slice)
  const idle = async () => { for (let i = 0; i < 400 && await E('!!(FB2PJ.job) || !!CHG.replay || !!(FB2.box && FB2.box.prep) || (typeof FB2SJ !== "undefined" && !!FB2SJ.job)'); i++) await p.waitForTimeout(15); };
  await E(`(() => { window.gchStart = function () {}; fb2GchStart = function () {}; const L = RT(), jh = L.findIndex(s => s.fbnbP1); setStep(jh); fbnbReset(); setStep(L.findIndex(s => s.nbg === 2)); Object.assign(FBNB, { ph: 2, turn: 2, last: 739622 }); CHG.trig = null; CHG.state = 'idle'; return 1; })()`);
  const R = { route: [], reads: [], plans: {}, box: {}, msgs: {}, errs };
  const ev0 = Lg.events.filter(e => typeof e.t === 'number' && e.t > 740000 && e.t < 861000 && /^(barHide|chargeTrigger|chargeFalseTrigger|fb2BoxA|fb2ConfirmNoTrig|fb2T5Hp|fb2T5Ko)$/.test(e.ev));
  // (a trigger the burst's shape dropped, chargeFalseTrigger before the next trigger, started no read live)
  const evs = ev0.filter((e, i) => { if (e.ev !== 'chargeTrigger') return e.ev !== 'chargeFalseTrigger'; const n = ev0.slice(i + 1).find(x => x.ev === 'chargeTrigger' || x.ev === 'chargeFalseTrigger'); return !(n && n.ev === 'chargeFalseTrigger'); });
  const stepNbg = () => E('(() => { const s = RT()[routeStep]; return s && s.nbg ? s.nbg : s && s.fbnbP1 ? 0 : -1; })()');
  const n0 = await E('SLOG.length');
  for (const e of evs) {
    const T = e.at != null ? e.at : e.t; await idle(); await at(T);
    if (e.ev === 'fb2T5Hp' || e.ev === 'fb2T5Ko') { const h = HP.find(x => x[0] === e.t); if (h) await E(`(() => { Object.assign(FB2HP5, ${JSON.stringify(h[1])}, { vT: ${h[1].vT != null ? h[1].vT : 'FB2HP5.vT'} }); return 1; })()`); continue; }
    if (e.ev === 'barHide') { await E(`(() => { const t = ${e.at}, u = ${e.upMs}; V.hudUp = 0; fbnbBar(t, u); fbp1BarHide(t, u); fb2NbgHide(t, u); return 1; })()`);
      if (TRUTH.some(x => x[0] === e.at)) { await p.waitForTimeout(30); await idle(); R.route.push([e.at, await stepNbg()]); } R.msgs[e.at] = await E('st.msg'); continue; }
    if (e.ev === 'chargeTrigger') { const g = await E(`fbnbTrigOk(${e.t})`); if (!g) continue;
      const id = CAPS[e.t]; R.reads.push([e.t, await stepNbg(), id || null]);
      await E(`fbnbSC(${e.t}, 0.89)`); if (!id) continue;
      const cap = Lg.chargeCaptures.find(c => c.id.endsWith(id));
      await E(`(() => { const L = ${LOCKT[e.t]}, o = fb2Lock; fb2Lock = function (r) { window.__jump(L); window.__lockT = performance.now(); CHG.trig.hideT = CHG.trig.t + ${cap.hideMs}; return o(r); }; window.__fb2LockO = o; return 1; })()`);
      const rr = await p.evaluate(async ([c, t0]) => { const r = await window.__tot.chgReplay(c, { fb2: true, t0 }); window.__tot.v111.ev('CHG.trig.hideT = CHG.trig.t + ' + c.hideMs); return { state: r.state, seed: r.best && r.best.seed }; }, [cap, e.t]);
      await E('(() => { fb2Lock = window.__fb2LockO; return 1; })()'); await idle(); await p.waitForTimeout(100); await idle();
      R.plans[e.t] = Object.assign(rr, await J(`JSON.stringify({ lockT: window.__lockT, plan: FB2.plan, msg: st.msg, sp: st.plan && st.plan.prof === 'fb2' ? { target: st.plan.target, tPress: st.plan.tPress, tMade: st.plan.tMade, beeps: st.plan.beeps, p: st.plan.mix.p, pp: st.plan.mix.pp, win: st.plan.mix.win, w: st.plan.w, shownAt: performance.now(), nb: nBeeps(), gap: num('gapms') } : null })`));
      continue; }
    if (e.ev === 'fb2BoxA') { const A = BOXA[e.t]; R.box[e.t] = await J(`(() => { const q = FB2.plan, x = fb2PlanP(${e.t === 755681 ? 205 : 194}); if (x) delete x.ms; FB2.plan = q; return JSON.stringify(Object.assign({}, q, { at: x })); })()`); await E(`(() => { const t = CHG.trig.t + (${A} + (typeof NB_BACK_H !== 'undefined' ? NB_BACK_H : 6) - 16 - fb2D0()) * fb2Rate(); fb2BoxBack(t, 'bar'); return 1; })()`); continue; }
    if (e.ev === 'fb2ConfirmNoTrig') { await E(`fb2Confirm(${e.at})`); await p.waitForTimeout(30); R.msgs[e.at] = await E('st.msg'); continue; }
  }
  await idle(); await p.waitForTimeout(200);
  R.log = await J(`JSON.stringify(SLOG.slice(${n0}).filter(e => /^(fbnb(TurnLate|LateOwn|MenuAgain|TurnNoRead)|fb2(Confirm|NbgJelly|NbgNoCarry|NbgLongShot|NbgPlanJob|PlanP|NbgHideLate|StepByConfirm|NbgTurn|BoxA|P|NbgOutOfDanger|NbgJA|StepByJelly)|chargeAbandoned)$/.test(e.ev)).map(e => Object.assign({}, e, { t: Math.round(e.t) })))`);
  if (process.env.DBG) { R.ltAll = await J('JSON.stringify(window.__lt.filter(([s]) => s >= 786000 && s <= 800000).map(([s, d]) => [Math.round(s), Math.round(d)]))'); R.slogT4 = await J('JSON.stringify(SLOG.filter(e => e.t >= 789000 && e.t <= 793000).map(e => [Math.round(e.t), e.ev]))'); }
  R.lt = await J(`JSON.stringify(window.__lt.filter(([s]) => s >= 789000 && s <= 800000).map(([s, d]) => [Math.round(s), Math.round(d)]).sort((a, b) => b[1] - a[1]).slice(0, 3))`);
  await p.close(); return R;
}
// one T4 read (the 17:16 capture), on the log's lock time; then probes (fn) on the page
async function t4(br, Lg, flags, fn, nbg, set) {
  const p = await br.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([s, fl]) => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {}); }, [Object.assign({}, Lg.settings, set || {}), flags]);
  await p.goto('file://' + page); await p.waitForTimeout(800);
  const r = await p.evaluate(async ({ c, fn, nbg }) => { const T = window.__tot, ev = T.v111.ev, L = T.RT();
    T.setStep(L.findIndex(s => s.nbg === nbg - 1)); T.setStep(L.findIndex(s => s.nbg === nbg)); ev("CHG.state = 'idle'"); ev('window.gchStart = function () {}');
    const rr = await T.chgReplay(c, { fb2: true }); ev('CHG.trig.hideT = CHG.trig.t + ' + c.hideMs);
    for (let i = 0; i < 300 && ev('!!FB2PJ.job'); i++) await new Promise(r => setTimeout(r, 20));
    return Object.assign({ state: rr.state }, await (new Function('T', 'ev', 'return (async () => {' + fn + '})()'))(T, ev)); }, { c: Lg.chargeCaptures.find(x => x.id.endsWith('cikzh4')), fn, nbg: nbg || 4 });
  await p.close(); r.errs = errs; return r;
}
(async () => {
  if (!fs.existsSync(page)) { ok(false, 'no page build at ' + page); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch();
  { const p = await br.newPage(); await p.goto('file://' + page); ok(await p.evaluate(() => window.__tot.v111.ev('VERSION')) >= 'v330', 'page v330+'); await p.close(); }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  if (Lg) {
    ok(Lg.settings.boots === 'normal' && Lg.settings.fbnbroute === 'goomba' && Lg.settings.nbcc === 'cancel', 'the log: Normal Boots Goombario, Press A (' + JSON.stringify({ boots: Lg.settings.boots, fbnbroute: Lg.settings.fbnbroute, nbcc: Lg.settings.nbcc, nbgwave: Lg.settings.nbgwave }) + ')');
    const A = await run(br, Lg, V329), B = await run(br, Lg, {});
    const sum = R => JSON.stringify({ route: R.route, reads: R.reads, plans: Object.fromEntries(Object.entries(R.plans).map(([k, v]) => [k, [v.state, v.seed, v.sp ? [v.sp.target, +v.sp.p.toFixed(3), v.sp.win] : v.plan && v.plan.none ? v.plan.none.slice(0, 50) : null]])), lt: R.lt });
    console.log('     v329: ' + sum(A)); console.log('     v330: ' + sum(B));
    if (process.env.DBG) console.log(JSON.stringify({ lt: B.ltAll, slog: B.slogT4 }));
    // 1
    { const late = A.log.find(e => e.ev === 'fbnbTurnLate'), m5 = A.msgs[827439] || '';
      ok(late && late.at === 812972 && !A.log.some(e => e.ev === 'fb2Confirm' && e.t < 820000 && e.c > 700), '1. v329: the Headbonk\'s hide (778 frames on) ends the turn with no confirm ' + JSON.stringify(late));
      ok(/^WAIT on Lakilester's Strategies screen/.test(m5), '1. v329: T5 shows the Ultra Boots T6\'s wait: "' + m5.slice(0, 90) + '"'); }
    // 2
    for (const [nm, R] of [['v329', A], ['v330', B]]) ok(JSON.stringify(R.route) === JSON.stringify(TRUTH), '2. ' + nm + ': each hide\'s turn as the game had it ' + JSON.stringify(R.route));
    ok(JSON.stringify(B.reads.map(x => [x[0], x[1]])) === JSON.stringify([[748587, 2], [773168, 3], [787471, 4], [860217, 7]]), '2. the Super Charges read on their own turns, T7\'s on T7 ' + JSON.stringify(B.reads));
    for (const t of [755681, 780331]) { const a = A.box[t], b = B.box[t];
      const kp = x => x && JSON.stringify([x.k, x.win, Math.round(20 * x.p), x.at && [x.at.k, x.at.p, x.at.pp, x.at.win, x.at.blind, x.at.kFirst, x.at.W, x.at.states]]);     // (the plan as made moves with when the box opens on the replay's clock; .at is on the live plan's first frame)
      console.log('     box ' + t + ': ' + JSON.stringify([a && [a.k, a.p, a.win, a.kFirst], b && [b.k, b.p, b.win, b.kFirst], kp(a) === kp(b) ? 'at: same' : [a && a.at, b && b.at]]));
      ok(a && b && a.k != null && kp(a) === kp(b), '2. T' + (t === 755681 ? 2 : 3) + '\'s box-A plan as v329\'s (' + (b ? b.k + ' ' + Math.round(100 * b.p) + '% win ' + b.win : 'none') + ')'); }
    { const b = B.plans[787471], jb = B.log.find(e => e.ev === 'fb2NbgPlanJob' && e.t < 800000), sp = b && b.sp;
      const lead = sp ? sp.tPress - (sp.nb - 1) * sp.gap - sp.tMade : null, mx = B.lt.length ? B.lt[0][1] : 0, mx0 = A.lt.length ? A.lt[0][1] : 0;
      ok(sp && b.plan && b.plan.pp >= 0.166 && sp.p > 2 * b.plan.blind, '2. v330 T4: planned on ' + (sp ? sp.target + ' (' + Math.round(100 * sp.p) + '% with the spread, ' + Math.round(100 * b.plan.pp) + '% perfect, blind ' + (100 * b.plan.blind).toFixed(1) + '%, window ' + sp.win + ')' : 'nothing: ' + (b && b.msg)));
      ok(jb && jb.why === 'plan' && mx < 100, '2. its rows in slices (' + JSON.stringify(jb) + '); the longest task from T4\'s lock to its plan ' + mx + ' ms (v329, one task: ' + mx0 + ' ms)');
      ok(lead != null && lead >= 1000, '2. its first beep ' + (lead != null ? (lead / 1000).toFixed(2) : '-') + ' s after the plan shows'); }
    { const lo = B.log.find(e => e.ev === 'fbnbLateOwn'), cf = B.log.find(e => e.ev === 'fb2Confirm' && e.c > 700), p = B.log.find(e => e.ev === 'fb2P' && e.c > 700), nc = B.log.find(e => e.ev === 'fb2NbgNoCarry');
      ok(lo && lo.at === 812972 && cf && Math.abs(cf.c - 778.5) < 1.5 && p && !B.log.some(e => e.ev === 'fbnbTurnLate'), '2. v330: the late Headbonk read as Goombario\'s confirm ' + JSON.stringify([lo, cf && cf.c, p && p.atk]));
      const m5 = B.msgs[827439] || '', m6 = B.msgs[836172] || '';
      ok(nc && /^No T5 plan: none of T4's states carried to T5 \(they gave his Star Rod power-up \d+%/.test(m5) && /T7's Super Charge locks the seed again\.$/.test(m5), '2. T5 says why: "' + m5 + '"');
      ok(/^No edge: no states carried from T5 to plan the Jammin/.test(m6) || /^No T6 plan: none of T4's states carried/.test(m6), '2. T6 (entered on T5\'s Do Nothing): "' + m6.slice(0, 140) + '"'); }
    ok(!A.errs.length && !B.errs.length, '2. no page errors ' + A.errs.concat(B.errs).slice(0, 2).join(' | '));
    // 3: the job's plan = the one-task plan, the clock held at the log's T4 lock
    const HELD = `const pn = performance.now, T0 = ev('CHG.trig.t') + 2170; performance.now = () => T0; let r;`;
    const one = await t4(br, Lg, { __fb2NbgPlanSync: true, __fb2NbgFarSync: true }, `${HELD} try { ev('FB2.plan = null; FB2.nbgC = null; fb2PlanJob()'); r = ev('JSON.stringify([FB2.plan && FB2.plan.k, FB2.plan && +FB2.plan.p.toFixed(6), FB2.plan && FB2.plan.win])'); } finally { performance.now = pn; } return { r };`);
    const job = await t4(br, Lg, {}, `${HELD} try { ev('FB2.plan = null; FB2.nbgC = null; fb2PlanJob()'); for (let i = 0; i < 400 && ev('!!FB2PJ.job'); i++) await new Promise(r => setTimeout(r, 10)); r = ev('JSON.stringify([FB2.plan && FB2.plan.k, FB2.plan && +FB2.plan.p.toFixed(6), FB2.plan && FB2.plan.win])'); } finally { performance.now = pn; } return { r, jb: ev('JSON.stringify(SLOG.filter(e => e.ev === "fb2NbgPlanJob").pop())') };`);
    ok(one.r && one.r === job.r && JSON.parse(job.r)[0] != null, '3. on a held clock the job\'s plan is the one task\'s: ' + one.r + ' / ' + job.r + ' ' + job.jb);
    // 6: T4's plan over the lock times a Super Charge read gives (1.6-5.2 s after the trigger; the plan's window moves with it): v329 / v330
    const SWEEP = `const o = []; const pn = performance.now, tg = ev('CHG.trig.t'); for (let d = 1600; d <= 5200; d += 400) { const T0 = tg + d; performance.now = () => T0;
      try { ev('cancelBeeps({ force: true }); st.plan = null; FB2.plan = null; fb2PlanJob()'); for (let i = 0; i < 600 && ev('!!FB2PJ.job'); i++) await new Promise(r => setTimeout(r, 5));
        o.push(JSON.parse(ev('JSON.stringify([' + d + ', FB2.plan && FB2.plan.k != null ? FB2.plan.k : null, FB2.plan && FB2.plan.p != null ? +FB2.plan.p.toFixed(3) : null])'))); } finally { performance.now = pn; } } return { o };`;
    const s0 = await t4(br, Lg, V329, SWEEP), s1 = await t4(br, Lg, {}, SWEEP), n0 = s0.o.filter(x => x[1] != null).length, n1 = s1.o.filter(x => x[1] != null).length;
    const m = L => { const v = L.map(x => x[1] != null ? x[2] : 0); return (v.reduce((a, x) => a + x, 0) / v.length).toFixed(3); };
    console.log('     v329 ' + JSON.stringify(s0.o) + '\n     v330 ' + JSON.stringify(s1.o));
    ok(n1 === s1.o.length && n1 > n0 && s1.o.every((x, i) => s0.o[i][1] == null || (x[1] === s0.o[i][1] && x[2] === s0.o[i][2]) || x[2] >= s0.o[i][2]), '6. T4 planned at every lock time (' + n1 + ' of ' + s1.o.length + '; v329 ' + n0 + '), none worse than v329\'s; mean realistic odds ' + m(s1.o) + ' (v329 ' + m(s0.o) + ', blind 0.016)');
    // 6b: a turn whose plan passes the edge plans as v329 (T7 / T8 with Goombario up - Settings "Bowser's wave" not yet - its Do Nothing the lever; the
    // T4 capture as their lock), at the same lock times
    for (const nb of [7, 8]) { const a = await t4(br, Lg, V329, SWEEP, nb, { nbgwave: '0' }), b = await t4(br, Lg, {}, SWEEP, nb, { nbgwave: '0' });
      const same = a.o.every((x, i) => x[1] == null || (b.o[i][1] === x[1] && b.o[i][2] === x[2])), more = b.o.filter((x, i) => a.o[i][1] == null && x[1] != null).length;
      ok(same && a.o.some(x => x[1] != null), '6b. T' + nb + ' (Do Nothing, Goombario up): every plan v329 makes is the same (' + a.o.filter(x => x[1] != null).length + ' of ' + a.o.length + '); ' + more + ' more where it had none ' + JSON.stringify(b.o.map((x, i) => [x[0], a.o[i][1], x[1]]))); }
    // 7: the Headbonk confirm's states (fb2SetP) with the turn run once per lever frame and for every flag (fb2AInbgF) = one run per combo and flag
    //    (__fb2SetPOld), on time (175) and late (778), out of Danger too (Mario on 10: the hit carried to T5); and its time
    const HASH7 = "(() => { let x = 0; const mix = v => { x = Math.imul(x ^ (v | 0), 16777619) >>> 0; }; const T = FB2.t7; mix(T.states.length); mix(Math.round(T.pLucky * 1e9)); for (const k of Object.keys(T.atk).sort()) { mix(k.length); mix(Math.round(T.atk[k] * 1e9)); } for (const o of T.states) { mix(window.__H.indexOf(o.h)); mix(o.l); mix(o.P); mix(o.a.T); mix(o.a.S.s); mix(o.a.S.nc); mix((o.a.S.coins || []).length); mix(o.a.cc == null ? -1 : o.a.cc); mix(Math.round(o.w * 1e12)); mix(o.a.hp == null ? -1 : o.a.hp); mix(o.a.atk ? o.a.atk.length : 0); } return x + ':' + T.states.length + ':' + JSON.stringify(FB2.nbgLast); })()";
    // v338: the confirm runs in slices (fb2SetPJob): its states are hashed once the job is done; ms = the confirm's own task, mx = its longest
    // slice, step = the route step after it (the route moves on after the last slice, as one task moves it right after)
    const CONF = c => `ev("FB2.nbgStepT = null; FB2.pObs = null; window.__H = FB2.hyps"); const t0 = performance.now(); ev('fb2Confirm(performance.now(), ${c})'); const ms = Math.round(performance.now() - t0);
      for (let i = 0; i < 500 && ev('typeof FB2SJ !== "undefined" && !!FB2SJ.job'); i++) await new Promise(r => setTimeout(r, 5));
      const J = JSON.parse(ev('JSON.stringify(SLOG.filter(e => e.ev === "fb2SetPJob").pop() || null)')); return { ms, mx: J ? J.maxMs : ms, J, step: ev('routeStep'), h: ev(${JSON.stringify(HASH7)}) };`;
    for (const [c, hp] of [[175, null], [778, null], [175, 10]]) { const set = hp ? `ev('FB2HP5 = { v: 10, d: 10, run: 15, t5ko: true, koT: performance.now(), vT: performance.now() + 1 }; FB2NBG_IN[routeStep] = performance.now() - 5000');` : '';
      const o = await t4(br, Lg, { __fb2SetPOld: true, __fb2SetPOneTask: true }, set + CONF(c)), q = await t4(br, Lg, { __fb2SetPOneTask: true }, set + CONF(c)), n = await t4(br, Lg, {}, set + CONF(c));
      ok(o.h === n.h && q.h === n.h && q.step === n.step && !n.errs.length, '7. the confirm on ' + c + (hp ? ' (out of Danger)' : '') + ': the same carried states (' + n.h.split(':').slice(0, 2).join(' / ') + ') and step (' + n.step + '), in slices (v338) as in one task (' + q.ms + ' ms) and v329\'s runs (' + o.ms + ' ms)');
      ok(n.J && n.J.slices > 1 && n.mx < 100 && n.ms < 100, '7. v338: in ' + (n.J ? n.J.slices : '-') + ' slices, the longest ' + n.mx + ' ms, the confirm\'s own task ' + n.ms + ' ms (' + JSON.stringify(n.J) + ')'); }
    // 4: the lever's words with no frame (the long shot off) on T4
    const w = await t4(br, Lg, { __fb2NbgNoLongShot: true }, `const pn = performance.now, T0 = ev('CHG.trig.t') + 3200; performance.now = () => T0; try { ev('cancelBeeps({ force: true }); st.plan = null; FB2.plan = null'); const nl = JSON.parse(ev('JSON.stringify(fb2PlanP())')); return { none: nl && nl.none, msg: ev('st.msg') }; } finally { performance.now = pn; }`);
    ok(/no Headbonk frame gives/.test(w.none || '') && /Goombario: Headbonk whenever you like/.test(w.msg || '') && !/Do Nothing/.test(w.msg || ''), '4. T4 with no frame: "' + w.msg + '"');
  } else console.log('     (parts 1-4 skipped: the 17:16 session log is not on this machine)');
  // 4b: T9 with nothing carried from T8 says why; 5: the late hide's limits (no log needed)
  { const p = await br.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'normal', fbnbroute: 'goomba', nbcc: 'cancel', nbgwave: '6' })); } catch (e) {} });
    await p.goto('file://' + page); await p.waitForTimeout(800);
    const E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    const r9 = JSON.parse(await E(`(() => { const L = RT(), i8 = L.findIndex(s => s.nbg === 8), i9 = L.findIndex(s => s.nbg === 9); setStep(i8);
      FB2.on = true; FB2.hyps = [{ s: 1, nc: 100, ph: [0, 0], w: 1 }]; FB2.t7 = { states: [], pLucky: 0, atk: { starrod: 0.7, wave: 0.3 } }; fb2NbgNoCarrySet(L[i8]); setStep(i9); CHG.trig = { t: performance.now() - 20000 }; fb2PlanT7();
      return JSON.stringify({ nc: FB2.nbgNoCarry, msg: st.msg }); })()`));
    ok(/^No T9 plan: none of T8's states carried to T9 \(they gave his Star Rod power-up 70%, the wave 30%/.test(r9.msg || '') && /Super Charge again first/.test(r9.msg), '4. T9 with nothing carried: "' + r9.msg + '"');
    const late = async (flags, c, nb) => JSON.parse(await E(`(() => { Object.assign(window, ${JSON.stringify(flags)}); try { const L = RT(), nb = ${nb || 4}, i3 = nb === 2 ? L.findIndex(s => s.fbnbP1) : L.findIndex(s => s.nbg === nb - 1), i4 = L.findIndex(s => s.nbg === nb); setStep(i3); setStep(i4); fbnbReset(); Object.assign(FBNB, { ph: 2, turn: nb });
      const t0 = performance.now(), n0 = SLOG.length; FBNB.last = t0 - 7000; FB2.nbgMenuSeen = true; CHG.trig = { t: t0 - 6500, hideT: t0 - 7000 }; CHG.state = 'locked'; FBNB.sc = CHG.trig.t; FBNB.scHide = t0 - 7000; FBNB.scStep = routeStep;
      Object.assign(FB2, { on: true, hyps: [{ s: 0x1234567, nc: 120, ph: [0, 0], w: 1, f0: 61 }], plan: null, pObs: null, box: null, boxPend: null, t7: null, nbgStepT: null }); st.plan = null;
      const t = CHG.trig.t + (${c} + FB2_NBG_HIDE - 16 - fb2D0()) * fb2Rate();
      return JSON.stringify({ t }); } finally { for (const k of Object.keys(${JSON.stringify(flags)})) delete window[k]; } })()`));
    const fire = async (flags, c, nb) => { const s = await late(flags, c, nb); return JSON.parse(await E(`(() => { Object.assign(window, ${JSON.stringify(flags)}); try { const n0 = SLOG.length, t = ${s.t}, u = t - FBNB.last - 500; V.hudUp = 0; fbnbBar(t, u); fbp1BarHide(t, u); fb2NbgHide(t, u);
      return JSON.stringify({ step: RT()[routeStep].nbg != null ? RT()[routeStep].nbg : RT()[routeStep].fbnbP1 ? 'H' : routeStep, ev: SLOG.slice(n0).map(e => e.ev).filter(x => /^(fbnbLateOwn|fbnbTurnLate|fb2Confirm|fb2NbgHideLate|fb2P|fb2StepByConfirm)$/.test(x)) }); } finally { for (const k of Object.keys(${JSON.stringify(flags)})) delete window[k]; } })()`)); };
    const a = await fire({}, 778), c = await fire({}, 2000), d = await fire({ __fbnbLateOld: true }, 778), e = await fire({}, 778, 2);
    ok(a.step === 5 && a.ev.includes('fbnbLateOwn') && a.ev.includes('fb2Confirm') && a.ev.includes('fb2P'), '5. a late hide (778) with none of his before it: his confirm, the states carried, T5 ' + JSON.stringify(a));
    ok(c.step === 5 && c.ev.includes('fbnbTurnLate') && !c.ev.includes('fb2Confirm'), '5. past FB2_NBG_CLATE (2000): the turn ends as before ' + JSON.stringify(c));
    ok(d.step === 5 && d.ev.includes('fbnbTurnLate') && !d.ev.includes('fb2Confirm'), '5. __fbnbLateOld: v329 (the turn ends, no confirm) ' + JSON.stringify(d));
    ok(e.step === 3 && e.ev.includes('fbnbTurnLate') && !e.ev.includes('fbnbLateOwn'), '5. Press A\'s T2 (nothing planned before his confirm): a late hide ends the turn as before ' + JSON.stringify(e));
    ok(!errs.length, '4-5. no page errors ' + errs.slice(0, 2).join(' | ')); await p.close(); }
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
