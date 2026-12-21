/* v329 (charge_live/README.md v329): "work on the T3 plan when T2 goes wrong". Console 12-19 08:55 (log e1253440, ChargeTime v320) phase 2
 * replayed on the log's own clock (performance.now = the log's times): T1's capture (the stream lock), Cloud Nine and the skip, T2's capture
 * taken as live (chgReplay asLive: the narrowed carried lock, its background read with T2's own fits, v205's quiet rule holding it before the
 * press: forced here, the hold's checkpoint 'joint' as live or 'in'), T2's Do Nothing on 807 (807.39), the Body Slam's hit and the Life
 * Shroom, the Jelly on 1334, T3's plan from 1235.0 s (the log's T3 re-lock began at 1235.1), the press the runner made on 1654 (the claw
 * missed), T4's capture on the states carried from T3. The shines and the HUD's up stretches are the log's (shine / barHide events).
 *  1. __fb14NoT3Rescue (v328): T3's re-lock fits nothing (doubt over 0.99, "No edge"), T4's Charge matches none of the carried states - the log.
 *  2. v329, the read held at 'joint' (as live): it is queued, run again after T2's press (fb14RescueIn before the Jelly, T2's own fits in T2's
 *     snapshot); T3 re-locks (doubt under 0.4) and plans with beeps, its first beep 1 s or more after the plan shows; T4's Charge matches most
 *     of the states carried from T3; of the T3 states whose RNG reaches T4's lock seed on its Charge after the press the runner made (the
 *     lineages that fit what happened), Bowser misses on the planned frame for 80%+; the longest main-thread task under 100 ms.
 *  3. v329, the read held when it came in ('in'): the same, from the finished read (no second read).
 *  4. what a T2 that went as planned sees is the same with and without v329: T2's states after its lock (hash), T2's plans, T3's carried
 *     states before the re-lock (hash) and the plan they give when nothing calls for a re-lock (__fb14WeighTest: their prior weights, doubt 0).
 *  5. a T3 the re-lock cannot fit says so: "No T3 plan: ..." with the blind odds (not "No edge yet: the coin does not confirm").
 * usage: node test_v329_t3_rescue.js   (TOT_OUT=... the build; needs the session log in the uploads) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/e1253440-ChargeTime-v320-2026-12-19_08-55-53.json';
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_1219_0855_fb.json.gz'))).toString('utf8'));
const VIS = [], TAPS = [];     // the HUD's up stretches (barHide) and the shines of the log, T1 -> T4
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
const HST = `(() => { let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; }; for (const S of FB14.states) { mix(S.s); mix(S.f); mix(S.l); mix(S.nc); mix(Math.round(S.w * 1e12)); mix(Math.round((S.lw || 1) * 1e9)); mix(fb14Key(S) % 1e9); } return h; })()`;
// T3's states against what happened: the press on 1654 (claw missed) and T4's lock seed 102fc6e6 on its Charge (1838 .. 1858 + 13); each
// state's outcome on the planned frame and on 1654
const EVAL = `(() => { const P = st.plan, SEED4 = 0x102fc6e6, h = fb14Horizon(performance.now()); fb14Advance(h); const W = fb14Weigh(h), L = W.list;
  const branch = (S0, F) => { const T = fbClone(S0); T.ev = S0.ev.map(e => Object.assign({}, e)); T.out = JSON.parse(JSON.stringify(S0.out)); fbEv(T, { k: 'ai', f: F - T.l + 13, turn: 3 }); const out = [T];
    const run = (S, to) => { while (S.f < to) { fbStep(S); if (S.kids) { for (const G of S.kids) { fbRun(G, S.f); out.push(G); run(G, to); } S.kids = null; } } }; run(T, F - T.l + 13 + 70); return out; };
  const t4 = S0 => { for (const D of branch(S0, 1654)) { if (!(D.out[3] && D.out[3].miss)) continue; while (D.f < 1858 - D.l + 13) { if (D.f >= 1838 - D.l + 13) { let x = D.s; for (let k = fbBolts(D.f, D.ph); k; k--) x = fbRi(x, 359); if ((x >>> 0) === SEED4) return true; } fbStep(D); } } return false; };
  const okAt = (S0, F) => { const o = branch(S0, F)[0].out[3]; return o && o.ok ? 1 : 0; };
  let wA = 0, w4 = 0, a1654 = 0, aT = 0, b1654 = 0, bT = 0, n4 = 0; const tgt = P && P.fb14 === 3 ? P.target : null;
  for (const S of L) { const w = S.w * S.lw, x = okAt(S, 1654), y = tgt != null ? okAt(S, tgt) : 0; wA += w; a1654 += w * x; aT += w * y; if (t4(S)) { n4++; w4 += w; b1654 += w * x; bT += w * y; } }
  return JSON.stringify({ states: L.length, target: tgt, p1654: P && P.frameP && P.first != null ? +(P.frameP[1654 - P.first] || 0).toFixed(3) : null, miss1654: wA ? +(a1654 / wA).toFixed(3) : null, missTarget: wA ? +(aT / wA).toFixed(3) : null,
    fit: { n: n4, share: wA ? +(w4 / wA).toFixed(3) : 0, missTarget: w4 ? +(bT / w4).toFixed(3) : null } }); })()`;
async function run(br, flags, quietAt) {
  const errs = [], p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([s, fl]) => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {});
    const rn = performance.now.bind(performance); let off = 0; performance.now = () => rn() + off; window.__jump = t => { const d = t - rn(); if (d > off) off = d; return performance.now(); };
    window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime + off, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} }, [FX.settings, flags]);
  await p.goto('file://' + page); await p.waitForTimeout(1500);
  const E = s => p.evaluate(x => window.__tot.v111.ev(x), s), J = s => E(s).then(x => JSON.parse(x)), at = t => E(`window.__jump(${t})`);
  const feed = t => E(`(() => { const V = ${JSON.stringify(VIS)}, T = ${JSON.stringify(TAPS)}, t = ${t}; FB14.vis = V.filter(v => v[1] <= t); const o = V.find(v => v[0] <= t && v[1] > t); FB14.visFrom = o ? o[0] : null; FB14.taps = T.filter(x => x <= t); FB14.lastT = t; return 1; })()`);
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), cap = t => Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser ' + t && c.prof === 'fb1');
  const R = { errs };
  // T1
  await at(1184917); await E(`(() => { window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1 && s.fb14role === 'charge')); FBFADE.t = 1181669; CHG.trig = { t: 1184967 }; FB14.lastT = 1184967;
    FB14.pend = [{ tObs: 1188590, turn: 1, cat: 'M', shifts: FB14_C9SHIFTS, src: 'bar' }]; return 1; })()`); await feed(1184967);
  await p.evaluate(async c => window.__tot.chgReplay(c, { fb14: true, t0: 1184967, maxAlts: 0, stream: 'bf6c195d', streamHi: 31594 }), cap('T1')); await p.waitForTimeout(800);
  await at(1197702); await feed(1197702);
  await E(`(() => { FB14.box = { P: 124 }; FB14.P[1] = 125; FB14.pT[1] = 1192000; window.__tot.setStep(RT().findIndex(s => s.fb14 === 1 && s.fb14role === 'lever')); fb14Advance(390); fb14Input('skip', 396, 1, FB14_SKSHIFTS); return 1; })()`);
  // T2: the narrowed carried lock as live, its background read held by the quiet rule at quietAt
  await at(1204464); await feed(1204484);
  await E(`(() => { FB14.atk[1] = { fire: false, cls: 'claw' }; FB14.missed = { 1: true }; window.__tot.setStep(RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever')); FB14.pendChg = { M: 584, turn: 2 }; FB14.M[2] = 584; fb14Advance(594); fb14PreCands(); return 1; })()`);
  for (let i = 0; i < 200 && !(await E('!!(FB14.pre && FB14.pre.done)')); i++) await p.waitForTimeout(10);
  await at(1204484); await E(`(() => { CHG.trig = { t: 1204484 }; fb14ChgCands(); window.__fb14NoFreshWait = true; let nq = 0; const skip = ${quietAt === 'in' ? 2 : quietAt === 'joint' ? 1 : 0};
    fb14FreshQuiet = () => (FB14.pT && FB14.pT[2] != null) || !(fb14Step() && fb14Step().fb14 === 2) ? null : nq++ < skip ? null : 2000; return 1; })()`);     /* (v320's T2 plan at once, as on 08:55; the hold forced) */
  await p.evaluate(async c => window.__tot.chgReplay(c, { fb14: true, asLive: true, t0: 1204484, maxAlts: 0 }), cap('T2'));
  for (let i = 0; i < 300 && !(await E(`SLOG.some(e => e.ev === 'fb14Lock' && e.turn === 2)`)); i++) await p.waitForTimeout(20);
  for (let i = 0; i < 300 && !(await E(`SLOG.some(e => /^fb14Carry(FreshHeld|FreshIn)$/.test(e.ev))`)); i++) await p.waitForTimeout(20);
  await p.waitForTimeout(1500);
  R.h2 = await E(HST); R.n2 = await E('FB14.states.length');
  await at(1208701); await feed(1208701);     /* T2's plan on the log's time (1208.70 s), on a held clock, in one task */
  await E('(() => { const pn = performance.now; performance.now = () => 1208701; window.__fbsSync = true; window.__skipLt = [[pn()]]; try { fb14Advance(fb14Horizon(performance.now())); fb14Plan(); } finally { performance.now = pn; window.__fbsSync = false; window.__skipLt[0].push(pn()); } return 1; })()');
  R.plans2 = await J('JSON.stringify((FB14.plans || []).filter(x => x.turn === 2).map(x => x.target))'); R.msg2 = await J('JSON.stringify([FB14.plan, st.msg])');
  // T2's press, the hit (the Life Shroom), the attack read; the Jelly
  await at(1211584); await feed(1211584);
  /* v338: the states advanced to the confirm in their own task first, as the page's tick / catch-up loop keeps them between pictures (the clock jumped
     4 s here with no ticks: one task advancing 4 s of states and taking the confirm was 109-151 ms; live the confirm takes fb14Input alone) */
  await E('(() => { fb14Advance(800); return 1; })()');
  await E(`(() => { FB14.pT[2] = 1211435; fb14Advance(800); fb14Input('nothing', 807, 2, FB14_SHIFTS, 1211435, fbPic(1211435) - 807.39); window.__tot.setStep(RT().findIndex(s => s.fb14 === 3 && s.fb14role === 'lever')); return 1; })()`);
  for (let i = 0; i < 400 && (await E(`SLOG.some(e => e.ev === 'fb14RescueQueued')`)) && !(await E(`SLOG.some(e => /^fb14Rescue(In|None|Dropped|Error)$/.test(e.ev))`)) && (await E('performance.now()')) < 1214300; i++) { await p.waitForTimeout(20); await feed(await E('performance.now()')); }
  await at(1214470); await feed(1214470);
  await E(`(() => { FB14.hits = { 2: true }; FB14.hitT = 1214470 - 10 * FRAME; FB14.hitTs = { 2: FB14.hitT }; cancelBeeps(); if (st.plan && st.plan.fb14) st.plan = null; return 1; })()`);     /* (fb14HpWatch's revive branch) */
  await at(1229085); await feed(1229085); await E(`(() => { FB14.atk[2] = { fire: false, cls: null }; return 1; })()`);
  await at(1229507); await feed(1229507);
  await E(`(() => { FB14.M[3] = 1334; fb14Advance(Math.min(fb14Horizon(performance.now()), 1334)); fb14Input('jelly', 1334, 3, FB14_JSHIFTS, 1229507, fbPic(1229507) - 1334); return 1; })()`);
  R.rescue = await J(`JSON.stringify(SLOG.filter(e => /^fb14(Rescue.*|CarryFreshHeld)$/.test(e.ev)).map(e => Object.assign({}, e, { t: Math.round(e.t) })))`);
  // T3: the carry (hash), the plan it gives when the coin agrees (the probe), then T3's plan as live
  await at(1235000); await feed(1235000);
  await E('(() => { cancelBeeps({ force: true }); st.plan = null; FB14.plan = null; return 1; })()');     /* (T2's plan off: the runner pressed) */
  R.probe = await J(`(() => { window.__skipLt.push([performance.now()]); const pn = performance.now; performance.now = () => 1235000; try { const h = fb14Horizon(performance.now()); fb14Advance(h); const h3 = ${HST}; window.__fb14WeighTest = x => { fb14Weigh(x); for (const S of FB14.states) { S.lw = 1; S.err = 0; } return { list: FB14.states, doubt: 0, sum: FB14.states.reduce((a, S) => a + S.w, 0) }; }; const sv = [FB14.anchor, FB14.plans, FB14.noEdge, FB14.prevPlan];
    window.__fbsSync = true; try { fb14Plan(); } finally { delete window.__fb14WeighTest; window.__fbsSync = false; } const P = st.plan && st.plan.fb14 === 3 ? [st.plan.target, +st.plan.mix.p.toFixed(6), st.plan.w && st.plan.w.length] : null;
    const why = P ? null : [FB14.plan, st.msg]; cancelBeeps({ force: true }); st.plan = null; FB14.plan = null; [FB14.anchor, FB14.plans, FB14.noEdge, FB14.prevPlan] = sv; return JSON.stringify({ h3, n3: FB14.states.length, P, why }); } finally { performance.now = pn; window.__skipLt[1].push(pn()); } })()`);     /* (on a held clock: 1235.0 s) */
  await E('(() => { fb14Plan(); return 1; })()');
  for (let i = 0; i < 300; i++) { await p.waitForTimeout(20); await feed(await E('performance.now()')); const pl = await J('JSON.stringify(FB14.plan)'); if (pl && pl.none !== 'relock' && pl.none !== 'rescue') break; }
  await p.waitForTimeout(300);
  R.t3 = await J(`JSON.stringify({ plan: FB14.plan, msg: st.msg, sp: st.plan && st.plan.fb14 === 3 ? { target: st.plan.target, tPress: st.plan.tPress, tMade: st.plan.tMade, beeps: st.plan.beeps, p: st.plan.mix.p, w: st.plan.w } : null, gap: Math.min(num('gapms') || 500, 500),
    relock: SLOG.filter(e => e.ev === 'fb14Relock').map(e => ({ t: Math.round(e.t), states: e.states, doubt: e.doubt })), shown: SLOG.filter(e => e.ev === 'fb14Plan' && e.turn === 3).map(e => Math.round(e.t)) })`);
  R.ev = await J(EVAL);
  // a T3 the re-lock cannot fit (the probe: no state left after it)
  R.noLock = await J(`(() => { window.__skipLt.push([performance.now()]); const sv = [FB14.relockTried, FB14.gone, FB14.noEdge, FB14.plan]; FB14.relockTried = true; FB14.gone = false; window.__fb14WeighTest = x => ({ list: [], doubt: 1, sum: 0 }); cancelBeeps({ force: true }); const sp = st.plan; st.plan = null;
    try { fb14Plan(); } finally { delete window.__fb14WeighTest; } const m = st.msg; [FB14.relockTried, FB14.gone, FB14.noEdge, FB14.plan] = sv; st.plan = sp; window.__skipLt[2].push(performance.now()); return JSON.stringify({ msg: m }); })()`);
  // T3's press on 1654 (the claw missed), T4's Charge on the states carried from T3
  await at(1239857); await feed(1239857);
  await E(`(() => { cancelBeeps({ force: true }); st.plan = null; FB14.pT[3] = 1239718; fb14Advance(1648); fb14Input('nothing', 1654, 3, FB14_SHIFTS, 1239718, fbPic(1239718) - 1654.46); return 1; })()`);
  await at(1246664); await feed(1246684);
  await E(`(() => { FB14.atk[3] = { fire: false, cls: 'claw' }; FB14.missed[3] = true; window.__tot.setStep(RT().findIndex(s => s.fb14 === 4 && s.fb14role === 'lever')); FB14.pendChg = { M: 1846, turn: 4 }; FB14.M[4] = 1846; fb14Advance(1856); fb14PreCands(); return 1; })()`);
  for (let i = 0; i < 200 && !(await E('!!(FB14.pre && FB14.pre.done)')); i++) await p.waitForTimeout(10);
  await at(1246684); await E(`(() => { CHG.trig = { t: 1246684 }; return fb14ChgCands() ? 1 : 0; })()`);
  await p.evaluate(async c => window.__tot.chgReplay(c, { fb14: true, t0: 1246684, maxAlts: 0 }), cap('T4')); await p.waitForTimeout(1500);
  R.t4 = await J(`JSON.stringify({ check: SLOG.filter(e => e.ev === 'fb14Check' && e.turn === 4).map(e => [e.matched, e.carried]).pop() || [0, 0], how: FB14.how })`);
  R.lt = await J(`JSON.stringify(window.__lt.filter(([s]) => s >= 1184000 && !(window.__skipLt || []).some(([a, b]) => s >= a - 5 && s <= b + 5)).map(([s, d]) => [Math.round(s), Math.round(d)]).sort((a, b) => b[1] - a[1]).slice(0, 3))`);
  await p.close(); return R;
}
(async () => {
  if (!fs.existsSync(page)) { ok(false, 'no page build at ' + page); process.exit(1); }
  if (!fs.existsSync(LOG)) { console.log('     (skipped: no session log)'); process.exit(77); }
  for (const e of JSON.parse(fs.readFileSync(LOG, 'utf8')).events) { if (e.ev === 'shine' && e.at > 1180000 && e.at < 1262000) TAPS.push(e.at); if (e.ev === 'barHide' && e.at > 1180000 && e.at < 1250000) VIS.push([e.at - e.upMs, e.at]); }
  const { chromium } = require('playwright'), br = await chromium.launch();
  if (process.env.DBG) { const R = await run(br, {}, process.env.DBG); console.log(JSON.stringify({ msg2: R.msg2, plans2: R.plans2, probe: R.probe, t3: R.t3, ev: R.ev, t4: R.t4 }).slice(0, 3000)); await br.close(); return; }
  const A = await run(br, { __fb14NoT3Rescue: true }, 'joint'), B = await run(br, {}, 'joint'), C = await run(br, {}, 'in');
  const sum = R => JSON.stringify({ rescue: R.rescue.map(e => e.ev + (e.at ? ':' + e.at : '') + (e.fromRead != null ? ':' + e.fromRead : '')), relock: R.t3.relock, plan: R.t3.sp && [R.t3.sp.target, +R.t3.sp.p.toFixed(3)], ev: R.ev, t4: R.t4.check, lt: R.lt });
  for (const [n, R] of [['v328', A], ['joint', B], ['in', C]]) console.log('     ' + n + ': ' + sum(R));
  // 1
  { const rl = A.t3.relock[0]; ok(rl && rl.doubt > 0.99 && !A.t3.sp && A.t4.check[0] === 0 && !A.rescue.some(e => e.ev === 'fb14RescueQueued'),
    '1. __fb14NoT3Rescue (v328): T3\'s re-lock ' + (rl ? rl.states + ' states at doubt ' + rl.doubt : 'none') + ', no plan; T4\'s Charge matched ' + A.t4.check[0] + ' of ' + A.t4.check[1] + ' carried (the log: 0.997, no plan, 0 of 526)'); }
  // 2, 3
  for (const [n, R, at] of [['2', B, 'joint'], ['3', C, 'in']]) {
    const q = R.rescue.find(e => e.ev === 'fb14RescueQueued'), rin = R.rescue.find(e => e.ev === 'fb14RescueIn'), rl = R.t3.relock[0], sp = R.t3.sp;
    ok(q && q.at === at && rin && rin.t < 1229507 && rin.fromRead > 0 && (at !== 'in' || !R.rescue.some(e => e.ev === 'fb14RescuePlacement')),
      n + '. the read held at \'' + at + '\' is queued and ' + (at === 'in' ? 'its finished fits taken' : 'run again') + ' after T2\'s press: in at ' + (rin ? ((rin.t - 1211435) / 1000).toFixed(1) + ' s after it (' + rin.fromRead + ' of T2\'s ' + rin.snap + ' snapshot states from it, ' + rin.wall + ' ms)' : 'never') + ', the Jelly ' + ((1229507 - 1211435) / 1000).toFixed(1) + ' s after it');
    const lead = sp ? sp.tPress - (sp.beeps - 1) * R.t3.gap - sp.tMade : null;
    ok(rl && rl.doubt < 0.4 && sp && sp.beeps >= 1 && lead >= 1000, n + '. T3 re-locks (' + (rl ? rl.states + ' states, doubt ' + rl.doubt : 'none') + ') and plans ' + (sp ? sp.target + ' (' + sp.w.start + '-' + sp.w.end + ', ' + Math.round(100 * sp.p) + '%, ' + sp.beeps + ' beeps), the first beep ' + (lead / 1000).toFixed(2) + ' s after the plan shows' : 'nothing: ' + R.t3.msg));
    ok(R.t4.check[0] >= 0.5 * R.t4.check[1] && R.t4.check[0] > 0 && R.ev.fit.n > 0 && R.ev.fit.missTarget >= 0.8,
      n + '. what happened: T4\'s Charge matched ' + R.t4.check[0] + ' of ' + R.t4.check[1] + ' states carried from T3; of T3\'s ' + R.ev.states + ' states, ' + R.ev.fit.n + ' (' + Math.round(100 * R.ev.fit.share) + '% of the weight) reach T4\'s seed after the press on 1654 and Bowser misses on ' + R.ev.target + ' for ' + Math.round(100 * R.ev.fit.missTarget) + '% of them (1654 itself: ' + Math.round(100 * R.ev.miss1654) + '% of all T3 states, the strip ' + Math.round(100 * (R.ev.p1654 || 0)) + '%)');
    const mx = L => L.length ? L[0][1] : 0, rs = R.lt.filter(([t]) => t >= 1211435 && t <= 1239857), all = mx(R.lt), all0 = mx(A.lt);     // (T1's and T4's locks: as v328's, this machine's load moves them 70-110 ms)
    ok(mx(rs) < 100 && (all < 100 || all <= all0 + 15), n + '. the longest main-thread task from T2\'s press to T3\'s (the read again, the wait, the re-lock, the plan): ' + mx(rs) + ' ms; from T1 to T4\'s lock ' + all + ' ms (v328 ' + all0 + ' ms)');
    ok(!R.errs.length, n + '. no page errors ' + R.errs.slice(0, 2).join(' | ')); }
  // 4
  ok(A.h2 === B.h2 && A.n2 === B.n2 && JSON.stringify(A.plans2) === JSON.stringify(B.plans2) && A.probe.h3 === B.probe.h3 && A.probe.n3 === B.probe.n3 && JSON.stringify(A.probe.P) === JSON.stringify(B.probe.P) && A.probe.P,
    '4. as v328 up to T3\'s re-lock: T2\'s ' + B.n2 + ' states (hash ' + B.h2 + '), its plans ' + JSON.stringify(B.plans2) + ', T3\'s ' + B.probe.n3 + ' carried states (hash ' + B.probe.h3 + ') and the plan they give when nothing calls for a re-lock ' + JSON.stringify(B.probe.P));
  if (!(A.h2 === B.h2 && A.probe.h3 === B.probe.h3)) console.log('     v328 ' + JSON.stringify([A.h2, A.n2, A.plans2, A.probe]) + '\n     v329 ' + JSON.stringify([B.h2, B.n2, B.plans2, B.probe]));
  else if (JSON.stringify(A.plans2) !== JSON.stringify(B.plans2) || JSON.stringify(A.probe.P) !== JSON.stringify(B.probe.P)) console.log('     v328 ' + JSON.stringify([A.plans2, A.probe.P]) + ' v329 ' + JSON.stringify([B.plans2, B.probe.P]));
  // 5
  ok(/^No T3 plan: the states from T2 do not fit what was seen since \(Bowser hit on T2\), and re-locking T3 from T2's lock and T2's own Charge read did not fit either \(100% off\)\. Play it blind: Do Nothing whenever you like \(Bowser misses about \d+%/.test(B.noLock.msg) && /^No edge yet/.test(A.noLock.msg),
    '5. no T3 lock said plainly: "' + B.noLock.msg + '" (v328: "' + A.noLock.msg.slice(0, 60) + '...")');
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
