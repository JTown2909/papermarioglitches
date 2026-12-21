/* v298 (charge_live/README.md v298): Final Bowser phase 1's T2 Power Bounce rows made ahead. Console 12-14 (fixtures/console_1214_fbp1.json.gz: the
 * fbp1 Charge capture, the log's coin spin starts / shines / bar, the settings, the seed watch's seeds): the lock 796.8 s, the target screen 804.3 s,
 * the plan's first try 805.6 s. Live (v294): the tick never weighed the 80000 states, the first try advanced and weighed them on the page's thread
 * (1.1 s), the workers' rows 1.0 s, a second job 0.6 s with the compute allowance in the lead: the plan 605 (p 0.70) at 808.8 s, pressed 811.2 s.
 * Replayed in real time from the Spiny Flip (fbp1Frame every 16 ms, autoPlan from 805.6 s as the page calls it on the target screen):
 *  1. the plan comes within 0.6 s of the first try from the rows made ahead (fbP1PreUse, no v185 job), its frame before 520 with p5 >= 0.70
 *     (live: 605 at 0.70), pressed >= 3 s before live's press;
 *  2. no main-thread task over 150 ms in the replay (the v295 tick and plan, replayed the same way: over 300 ms);
 *  3. the rows made ahead are the page's own (fbp1Row on 40 states);
 *  4. most of the plan's states on the seed watch give 4+ on its frame;
 *  5. window.__fbp1NoPre (the v185 job only): a plan still comes;
 *  6. the first try at 804.3 / 805.0 / 805.6 s: ~493 (487-500) or p5 >= 0.80, never under live's 0.70 (fbp1Later: the rows reach 3 s on).
 * Timing depends on the machine: on a loaded one 1 can land a few frames later.
 * usage: PAGE=.../timeout_timer_standalone.html node test_v298_fbp1_precompute.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1214_fbp1.json.gz'))).toString('utf8'));
const LIVE_PRESS = 811225, FIRST_TRY = 805600;
async function run(b, o) {
  const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, FX.settings);
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  await E(`window.__psSd = 0.8; window.__fbp1NoPre = ${!!o.noPre}; window.__fbp1OldTick = ${!!o.old}; window.__tlLeadOff = true; 1`);     // v325: the frames here are v298's reach (a new plan's 1 s lead: test_v325_lp3cc_lead.js)
  await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); }, Object.assign({}, FX.cap, { prof: 'fbp1' }));
  // the page's clock set so that now is the log's 797089 (fbP1Spiny); the Spiny Flip's bar hide 795116 read as c 113.41 (live)
  await E(`(() => { const L = ${JSON.stringify(FX.events)}, HIDE = 795116, T0 = 797089;
    window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
    const now = performance.now(), tHide0 = FBP1.t0 + (113.41 + VAN.B()) * FBP1.rate; FBP1.t0 -= tHide0 + (T0 - HIDE) - now;
    const map = x => now + (x - T0); window.__map = map; window.__unmap = t => T0 + (t - now);
    CPH.ev = []; for (const e of L) if (e.ev === 'coinPhaseDraws') for (const [t, d, sh] of (e.starts || [])) CPH.ev.push({ t: map(t), b: map(t) - 5.2 * 33.37, draw: d < 0 ? null : !!d, shine: sh < 0 ? null : !!sh, c: 0.95 });
    CPH.ev.sort((a, b) => a.t - b.t); CPH.evAll = CPH.ev.slice(); CPH.ev = CPH.evAll.filter(x => x.t < map(797036) - 18.8 * 33.37);
    fbp1Build(CHG.res, FBP1.t0 + 16 * FBP1.rate); FBP1.lockT = map(797036);
    window.__taps = L.filter(e => e.ev === 'shine' && e.fb && e.at > 797036).map(e => map(e.at));
    FBP1V.taps = []; FBP1V.vis = [[map(794494), map(796592)]]; FBP1V.visFrom = null;
    setStep(RT().findIndex(s => s.fbp1pb)); fbp1SpinyInput(map(HIDE)); SLOG.length = 0; return 1; })()`);
  const R = await p.evaluate(FIRST => new Promise(res => { const T = window.__tot, E = T.v111.ev, map = window.__map, t0 = performance.now(); let planAt = null;
    const frame = () => { const t = performance.now();
      E(`for (const x of window.__taps) if (x <= ${t} && !FBP1V.taps.includes(x)) FBP1V.taps.push(x); CPH.ev = CPH.evAll.filter(x => x.t < ${t} - 18.8 * 33.37); fbp1Frame(${t}, ${t >= map(798792)}); 1`);
      if (t >= map(FIRST)) { const s = T.v106.st(); if (s.plan && s.plan.prof === 'fbp1') { if (planAt == null) planAt = t; } else T.autoPlan(); }
      if (planAt != null && t - planAt > 300 || t - t0 > 22000) { const s = T.v106.st();
        return res({ planAt: planAt && E('window.__unmap(' + planAt + ')'), tPress: s.plan && s.plan.prof === 'fbp1' ? E('window.__unmap(' + s.plan.tPress + ')') : null, plan: JSON.parse(E('JSON.stringify(FBP1.plan)') || 'null'),
          lt: JSON.parse(E('JSON.stringify(window.__lt.map(([t, d]) => [Math.round(window.__unmap(t)), Math.round(d)]))')), slog: JSON.parse(E(`JSON.stringify(SLOG.filter(e => /^fbP1|^keyLater/.test(e.ev)).map(e => Object.assign({}, e, { tl: Math.round(window.__unmap(e.t)) })))`)) }); }
      setTimeout(frame, 16); };
    frame(); }), o.first || FIRST_TRY);
  // (a row's value at d does not depend on where the row starts: the state has moved on, so the part from its frame on is checked)
  R.rows = JSON.parse(await E(`(() => { const L = FBP1.states.filter(S => S._pp).slice(0, 40); let bad = 0, n = 0, m = 0; for (const S of L) { const C = S._pp, d1 = C.lo + C.arr.length - 1, d0 = Math.max(C.lo, S.f - 45); if (d0 > d1 - 50) continue;
    const r = fbp1Row(S, d0, d1); n++; m += d1 - d0 + 1; if (!r || r.some((v, i) => v !== C.arr[d0 - C.lo + i])) bad++; } return JSON.stringify({ n, bad, m }); })()`));
  R.watch = JSON.parse(await E(`(() => { const W = new Set(${JSON.stringify(FX.watch.map(x => parseInt(x, 16) >>> 0))}), P = FBP1.plan; if (!P || P.none) return 'null'; let n = 0, g = 0;
    for (const S of FBP1.states) { if (!W.has(S.s >>> 0) || !fbp1HasRow(S, P.d - S.l, P.d - S.l)) continue; n++; if (fbp1RowC(S, P.d - S.l, P.d - S.l)[0] >= FBP1_GOAL) g++; } return JSON.stringify({ n, g }); })()`));
  R.errs = errs; await p.close(); return R;
}
const show = (tag, R) => { console.log('    ' + tag + ': plan ' + (R.plan && R.plan.d) + ' p5 ' + (R.plan && R.plan.p5 != null ? R.plan.p5.toFixed(3) : null) + ' made ' + (R.planAt && (R.planAt / 1000).toFixed(2)) + ' s, press ' + (R.tPress && (R.tPress / 1000).toFixed(2)) + ' s, longTasks ' + JSON.stringify(R.lt.filter(x => x[1] >= 50)) + ', watch ' + JSON.stringify(R.watch));
  for (const e of R.slog.filter(e => /PreSpan|PreUse|WorkerJob|WorkerRows|fbP1Plan|NoPlan/.test(e.ev))) console.log('      ' + JSON.stringify(e).slice(0, 220)); };
(async () => {
  const b = await chromium.launch();
  const A = await run(b, {}); show('v298', A);
  const used = A.slog.find(e => e.ev === 'fbP1PreUse'), early = A.slog.find(e => e.ev === 'fbP1Plan' && e.tl < FIRST_TRY);
  ok(A.plan && !A.plan.none && A.planAt != null && A.planAt - FIRST_TRY < 600, '1. the plan within 0.6 s of the first try (' + (A.planAt && Math.round(A.planAt - FIRST_TRY)) + ' ms)');
  ok(!!used && !A.slog.some(e => e.ev === 'fbP1WorkerJob') && !early, '1. from the rows made ahead (fbP1PreUse), no v185 job, no plan before the target screen');
  ok(A.plan && A.plan.d < 520 && A.plan.p5 >= 0.7, '1. its frame ' + (A.plan && A.plan.d) + ' before 520 with p5 >= 0.70 (live: 605 at 0.70)');
  ok(A.tPress != null && LIVE_PRESS - A.tPress >= 3000, '1. pressed ' + (A.tPress && ((LIVE_PRESS - A.tPress) / 1000).toFixed(2)) + ' s before live\'s press');
  const mxA = Math.max(0, ...A.lt.map(x => x[1]));
  const O = await run(b, { old: 1, noPre: 1 }); show('v295 tick and plan', O); const mxO = Math.max(0, ...O.lt.map(x => x[1]));
  ok(mxA < 150 && mxO > 300, '2. the longest main-thread task ' + mxA + ' ms (v295: ' + mxO + ' ms)');
  ok(A.rows.n >= 20 && A.rows.bad === 0, "3. the rows made ahead are the page's own (" + A.rows.n + ' states, ' + A.rows.m + ' frames, ' + A.rows.bad + ' differ)');
  ok(A.watch && A.watch.n >= 50 && A.watch.g >= 0.6 * A.watch.n, '4. ' + (A.watch && A.watch.g) + ' of ' + (A.watch && A.watch.n) + ' seed-watch states with a row give 4+ on the plan\'s frame');
  // 6. the first try at the target screen's 804.3 s, at 805.0 s and at 805.6 s: the frame the page would pick with more time (fbp1Later), never
  //    the next second's best below it (v298 before fbp1Later: 444 at p5 0.65 from 804.3 s)
  for (const first of [804300, 805000]) { const B = await run(b, { first }); show('first try ' + first, B); const kl = B.slog.find(e => e.ev === 'keyLater');
    ok(B.plan && !B.plan.none && B.planAt - first < 600 && B.plan.p5 >= 0.7 && ((B.plan.d >= 487 && B.plan.d <= 500) || B.plan.p5 >= 0.8), '6. first try ' + first + ': plan ' + (B.plan && B.plan.d) + ' p5 ' + (B.plan && B.plan.p5 && B.plan.p5.toFixed(3)) + ' within 0.6 s (487-500 or p5 >= 0.80; never under live\'s 0.70)' + (kl ? ' keyLater ' + kl.from + ' -> ' + kl.to : ''));
    ok(!B.errs.length, '6. no page errors ' + B.errs.slice(0, 1).join('')); }
  ok(A.plan.p5 >= 0.7, '6. first try 805600: p5 ' + A.plan.p5.toFixed(3) + ' (checked in 1)');
  const N = await run(b, { noPre: 1 }); show('__fbp1NoPre', N);
  ok(N.plan && !N.plan.none && N.slog.some(e => e.ev === 'fbP1WorkerJob') && !N.slog.some(e => e.ev === 'fbP1PreUse'), '5. without the rows made ahead the v185 job plans (' + (N.plan && N.plan.d) + ')');
  ok(!A.errs.length && !O.errs.length && !N.errs.length, 'no page errors ' + A.errs.concat(O.errs, N.errs).slice(0, 1).join(''));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
})();
