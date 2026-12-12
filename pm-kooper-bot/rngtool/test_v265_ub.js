/* v265 (README v265): console 2026-12-12 12:34 and 12:39, Ultra Boots Final Bowser phase 2 on v264, checked against their videos.
 * The runner: "it seems like the beginning got worse but the end got better?" (12:34), then "t2 and t4 were not acceptable. way to slow.
 * turns 6 and 7 seems to be working amazing now though. the 95% life shroom was odd too." (12:39).
 * 12:34 T1: the page had not followed phase 1; the Star Beam's flash (0.25-1 s after its menu closed) had been read as T1's Super Charge
 *     and the route sat on Cloud Nine's step with a T1 burst kept. The phase change hid the bar 45.4 s, but the coin box flickered inside
 *     it, so fb14GapCheck saw no new attempt; the real T1 Charge's menu hide was taken for Cloud Nine's confirm and its burst for T2's
 *     Charge (T1's lock read as T2's, no skip beep, "T2" beeps during Bowser's T1 turn). 1. The status bar's own break (v263 fbBarBreak)
 *     of FB14_GAPNEW or more is a new attempt too.
 * T4 (both): after T2's / T3's KO (Life Shroom) the stream window was skipped and the full search ran (5.1 s) plus the placement / fit /
 *     joint (2.4 s): the lock 9.2 / 9.4 s after the Charge. 2. The window's gap-history pass goes first (both T4 reads lock on it).
 * 12:39 T2: the narrowed carried lock came 3.2 s after the Charge, but the coin doubted it (0.88-0.98) for 10 s and its background fresh
 *     read (a 20000-fit list on one worker) took ~12 s, held 1.4 s before the press. 3. The refine's fit is split over workers; 4. the
 *     joint's scores run in parallel (the same numbers).
 * 5. T6 / T7 (FB2_UB_PB, the fb2 plans) unchanged.
 * usage: node test_v265_ub.js [12:34 log] [12:39 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const L1 = process.argv[2] || U + '43668a23-pm-rng-log-2026-12-12_12-37-17.json', L2 = process.argv[3] || U + 'c522a49f-pm-rng-log-2026-12-12_12-41-46.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const load = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null);
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const A = load(L1), B = load(L2);
  if (!A) console.log('(no 12:34 log at ' + L1 + ')'); if (!B) console.log('(no 12:39 log at ' + L2 + ')');
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const S0 = (A || B || {}).settings || { prof: 'endgame', boots: 'ultra', fbc9: 'skip' };
  const newPage = async (s) => { const p = await b.newPage({ viewport: { width: 1000, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, s || S0); await p.goto('file://' + PAGE); return p; };
  const p = await newPage(), ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v265', 'page v265+');

  // ---- 0. the logs
  const E1 = A && A.events, E2 = B && B.events, f = (E, k, pr) => E.find(e => e.ev === k && (!pr || pr(e))), fa = (E, k, pr) => E.filter(e => e.ev === k && (!pr || pr(e)));
  if (A) {
    const br = f(E1, 'barBreak'), c9 = f(E1, 'fb14CloudNineByBar'), tr = fa(E1, 'chargeTrigger'), sb = f(E1, 'fb14StepByBurst'), lk = f(E1, 'fb14Lock'), st = f(E1, 'fb14BurstSameTurn');
    ok(br && br.gapMs === 45367 && c9 && c9.at === 262398 && !f(E1, 'fb14NewAttempt') && sb && sb.from === 16 && sb.turn === 2 && sb.t === tr[0].t && lk.turn === 2 && lk.t - tr[0].t === 11862 && st && st.t === tr[1].t,
      '0. 12:34: the bar gone ' + br.gapMs + ' ms (no fb14NewAttempt), T1\'s Charge menu hide (' + c9.at + ') read as Cloud Nine, its burst moved 16 -> 17 (turn 2), T1\'s lock taken as T2\'s ' + (lk.t - tr[0].t) + ' ms after the Charge; T2\'s own Charge "the same turn"');
    const t4 = tr[2], l4 = f(E1, 'fb14Lock', e => e.turn === 4), sk = f(E1, 'fbStreamSkipped', e => e.t > t4.t), c4 = f(E1, 'chargeLock', e => e.t > t4.t);
    ok(l4.t - t4.t === 9236 && /after a hit/.test(sk.why) && c4.searchMs === 5066 && l4.t - c4.t === 2376, '0. 12:34 T4: the window skipped (' + sk.why.slice(0, 11) + '), the full search ' + c4.searchMs + ' ms, then ' + (l4.t - c4.t) + ' ms of placement / joint: the lock ' + (l4.t - t4.t) + ' ms after the Charge');
    const c6 = f(E1, 'fb2Confirm'), pr = f(E1, 'press', e => e.prof === 'fb2');
    ok(c6.err === -0.21 && pr.err === 1.45 && pr.pbD === 1, '0. 12:34 T6 read ' + c6.err + ', T7 Power Bounce ' + pr.err + ' (pbD ' + pr.pbD + ')');
  }
  if (B) {
    const tr = fa(E2, 'chargeTrigger'), l2 = f(E2, 'fb14Lock', e => e.turn === 2), cw = f(E2, 'fb14CoinWarn'), fh = f(E2, 'fb14CarryFreshHeld'), pl = fa(E2, 'fb14Plan', e => e.turn === 2).pop(), hit = f(E2, 'fb14Hit', e => e.turn === 2), cf = f(E2, 'fb14Confirm', e => e.turn === 2);
    ok(l2.how === 'carried' && l2.t - tr[1].t === 3160 && cw.doubt === 0.886 && fh.t - l2.t === 13228 && fh.msToPress === 911 && Math.abs(pl.pp - 0.959) < 0.001 && cf.err === 0.5 && hit && hit.revive,
      '0. 12:39 T2: carried lock ' + (l2.t - tr[1].t) + ' ms after the Charge, coin doubt ' + cw.doubt + ', the fresh read ' + (fh.t - l2.t) + ' ms later, held ' + fh.msToPress + ' ms before the press; the plan ' + pl.pp.toFixed(3) + ' ("95%"), press +' + cf.err + ' in the window, then Fire Breath, KO, Life Shroom');
    const t4 = tr.find(e => e.t > 612000), l4 = f(E2, 'fb14Lock', e => e.turn === 4), sk = f(E2, 'fbStreamSkipped', e => e.t > t4.t);
    ok(l4.t - t4.t === 9385 && sk.hi === 10169 && /in-fight window/.test(sk.why), '0. 12:39 T4: the window past FBS_HI (' + sk.hi + ') skipped, the lock ' + (l4.t - t4.t) + ' ms after the Charge');
    const c6 = f(E2, 'fb2Confirm'), pr = f(E2, 'press', e => e.prof === 'fb2');
    ok(c6.err === -0.02 && pr.err === 0.19 && pr.works, '0. 12:39 T6 read ' + c6.err + ', T7 Power Bounce +' + pr.err + ' works');
  }

  // ---- 1. a status-bar break is a new attempt (12:34's sequence: a T1 burst kept from before, the bar gone 45.4 s, T1's Charge menu hide, its burst)
  const seq = async (off, flicker) => { const q = await newPage(); const r = await q.evaluate(([off, flicker]) => { window.__fb14NoBrkNew = off || undefined; return window.__tot.v111.ev(`(() => {
      const c1 = RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'), now = performance.now(), T = x => now + (x - 262907);
      fb14Reset(); setStep(c1 + 1); FB14.lastBurst = { turn: 1, t: T(216300) }; FBBRK.last = T(215781); const out = { c1, from: routeStep };
      if (${flicker}) { fb14GapCheck(T(215781), false); fb14GapCheck(T(240000), true); fb14GapCheck(T(240017), false); fb14GapCheck(T(261148), true); out.coin = routeStep; }
      fbBarBreak(T(262398), 1250); out.afterBreak = routeStep; out.lb = !!FB14.lastBurst;
      CHG.trig = { t: T(262907) }; fb14Trigger(); out.afterBurst = routeStep; out.lbTurn = FB14.lastBurst && FB14.lastBurst.turn;
      out.na = SLOG.filter(e => e.ev === 'fb14NewAttempt' && e.why === 'status-bar break').length; return JSON.stringify(out); })()`); }, [off, !!flicker]); await q.close(); return JSON.parse(r); };
  { const n = await seq(false, true), o = await seq(true, true);
    ok(n.coin === n.from && o.coin === o.from, '1. the coin box flickering inside the 45 s: fb14GapCheck sees two gaps under ' + 35 + ' s, no new attempt (as live)');
    ok(n.afterBreak === n.c1 && !n.lb && n.na === 1 && n.afterBurst === n.c1 + 1 && n.lbTurn === 1, '1. v265: the bar\'s break (45.4 s) sends the route to T1\'s Charge (' + n.c1 + '), the burst is T1\'s: ' + JSON.stringify(n));
    ok(o.afterBreak === o.from && o.afterBurst === o.from + 1 && o.lbTurn === 2, '1. v264 (__fb14NoBrkNew): the burst taken for T2\'s Charge, as live: ' + JSON.stringify(o)); }
  { const q = await newPage(); const r = JSON.parse(await q.evaluate(() => window.__tot.v111.ev(`(() => { const c1 = RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'), now = performance.now(); fb14Reset(); setStep(c1 + 2);
      FB14.lastBurst = { turn: 2, t: now - 30000 }; FBBRK.last = now - 30000; fbBarBreak(now - 1000, 1250); const a = routeStep;     // a 28 s gap (Bowser's turn with a revive: under FB14_GAPNEW)
      return JSON.stringify({ c1, a }); })()`))); await q.close();
    ok(r.a === r.c1 + 2, '1. a 28 s break (under FB14_GAPNEW, 35 s) on T2 moves nothing'); }

  // ---- 2. T4 after a hit: the window's gap-history pass first
  const T4 = [[A, 'fbStreamHistFirst', '19a866ac', '046c5d45', 46.15, 9000, '12:34'], [B, 'fbStreamHistFirst', '22c0b73b', 'fc3ba56a', 60.35, 10169, '12:39']];
  for (const [Lg, , seed, from, histSec, hi, name] of T4) { if (!Lg) { console.log('(2 ' + name + ' skipped)'); continue; }
    const cap = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T4'), tsec = parseInt(cap.id.slice(0, 15), 10) / 1000, hist = Lg.more.fbGaps.filter(g => g[2] < tsec - 5).map(g => [g[0], g[1]]);
    const run = async (old) => { const q = await newPage(Lg.settings); const r = await q.evaluate(async ([cap, o, old]) => { const T = window.__tot, ev = T.v111.ev; if (old) window.__fbsNoHist265 = true;
        T.setStep(T.RT().findIndex(s => s.fb14 && s.chg === 'fb1')); ev("CHG.state = 'idle'"); const t0 = performance.now(), r = await T.chgReplay(cap, o), s = r.info && r.info.stream;
        return { why: window.__fb14.slogTail(60).filter(e => /^fbStream(HistFirst|Skipped)$/.test(e.ev)).map(e => e.ev), seed: r.best && r.best.seed, ms: Math.round(performance.now() - t0), hist: !!(s && s.histWin && s.histWin.locked), histOnly: !!(s && s.histOnly) }; }, [cap, { maxAlts: 2, fb1: true, stream: from, streamHi: hi, hist, histSec, lateStream: true, afterHit: true }, old]);
      await q.close(); return r; };
    const n = await run(false), o = await run(true);
    ok(n.seed === seed && n.hist && n.why[0] === 'fbStreamHistFirst' && o.why[0] === 'fbStreamSkipped' && o.seed === seed, '2. ' + name + ' T4 (after a hit' + (hi > 9000 ? ', past FBS_HI' : '') + '): the history pass locks ' + seed + ' in ' + n.ms + ' ms; v264 (skipped, the full search) ' + o.ms + ' ms');
  }

  // ---- 3. the refine's fit split over workers (12:39 T2: the carried lock's background fresh read)
  if (B) { const cap = B.chargeCaptures.find(c => c.stepT === 'Final Bowser T2');
    const run = async (one) => { const q = await newPage(B.settings); const r = await q.evaluate(async ([cap, one]) => { const T = window.__tot, X = window.__fb14, ev = T.v111.ev;
        ev('window.__fbR0 = fb14Refine; fb14Refine = (res, G, o) => { window.__G = G; return window.__fbR0(res, G, o); }'); X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
        await T.chgReplay(cap, { fb14: true, t0: performance.now() - 3000 }); for (let i = 0; i < 300 && !X.slogTail(400).some(e => e.ev === 'fb14Lock'); i++) await new Promise(r => setTimeout(r, 100));
        window.__fb14RefineOne = one || undefined;
        return JSON.parse(await ev(`(async () => { const r = Object.assign({}, CHG.res, { stream: { shift: 0 } }); r.fb1 = Object.assign({}, r.fb1, { hyps: Object.assign({}, r.fb1.hyps, { light: true }) });
          const t = performance.now(), out = await window.__fbR0(r, window.__G); const H = out.fb1.hyps; let h = 0; for (const x of H.hy) h = (h * 31 + x.p * 9973 + x.q * 97 + x.br + (x.alts ? x.alts.length : 0) + Math.round(x.sc * 10)) >>> 0;
          return JSON.stringify({ ms: Math.round(performance.now() - t), n: H.hy.length, hash: h, parts: H.parts || 1 }); })()`)); }, [cap, one]); await q.close(); return r; };
    const n = await run(false), o = await run(true);
    ok(n.n === o.n && n.hash === o.hash && n.n > 0 && n.parts > 1 && o.parts === 1, '3. 12:39 T2\'s background fresh read: the same ' + n.n + ' fits (hash ' + n.hash + ') on ' + n.parts + ' workers or one');
    ok(n.ms < 0.75 * o.ms, '3. ' + n.ms + ' ms split, ' + o.ms + ' ms on one worker (the console: ~12 s on one, under the plans\' load)'); }

  // ---- 4. the joint's scores in parallel (12:34: T1's read, then T4's as a fresh full read: the joint over both Charges)
  if (A) { const run = async (seq) => { const q = await newPage(A.settings); const r = await q.evaluate(async ([c1, c4, seq]) => { const T = window.__tot, X = window.__fb14, ev = T.v111.ev;
        if (seq) window.__fb14JointSeq = true; X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
        const tB = performance.now() - 60000; await T.chgReplay(c1, { fb14: true, t0: tB }); for (let i = 0; i < 300 && !X.slogTail(400).some(e => e.ev === 'fb14Lock'); i++) await new Promise(r => setTimeout(r, 100));
        ev("setStep(RT().findIndex(x => x.fb14 === 4 && x.fb14role === 'lever'))"); await T.chgReplay(c4, { fb14: true, t0: tB + 40000 });
        for (let i = 0; i < 400 && !X.slogTail(400).some(e => e.ev === 'fb14Joint'); i++) await new Promise(r => setTimeout(r, 50));
        for (let i = 0; i < 100 && X.slogTail(400).filter(e => e.ev === 'fb14Lock').length < 2; i++) await new Promise(r => setTimeout(r, 50));
        const j = X.slogTail(400).find(e => e.ev === 'fb14Joint'), F = X.FB14, S = F.states.map(s => [s.s >>> 0, s.nc, s.f, Array.from(s.c || []).join(''), +(s.w || 0).toPrecision(6)].join(':')).join('|'); let h = 0; for (let i = 0; i < S.length; i++) h = (h * 31 + S.charCodeAt(i)) >>> 0;
        return { j, n: F.states.length, h }; }, [A.chargeCaptures[0], A.chargeCaptures[2], seq]); await q.close(); return r; };
    const n = await run(false), o = await run(true);
    ok(n.j && o.j && n.j.par && !o.j.par && n.j.cands === o.j.cands && n.j.kept === o.j.kept && n.j.best === o.j.best && n.j.dM === o.j.dM && n.h === o.h,
      '4. the joint (' + n.j.charges + ' Charges, ' + n.j.cands + ' patterns, kept ' + n.j.kept + ', dM ' + n.j.dM + '): the same in parallel (' + n.j.ms + ' ms) and one by one (' + o.j.ms + ' ms); the lock\'s states identical (' + n.n + ')'); }

  // ---- 5. T6 / T7 unchanged
  { const r = JSON.parse(await ev(`(() => { const sv = CHG.trig; CHG.trig = { t: 100000, hideT: 99550 }; const o = { pb: fb2PbD(), d0: fb2D0(), pbN: typeof FB2_UB_PB !== 'undefined' ? FB2_UB_PB : null }; CHG.trig = sv; return JSON.stringify(o); })()`));
    ok(r.pb === (r.pbN === 0 ? 0 : 1) && r.d0 === 1, '5. FB2_UB_PB (v269: 0) / FB2_UB_D0 as v264: ' + JSON.stringify(r)); }
  // ---- 6. the log says the tool first (the runner, v265): "tool" the first key, "page" "ChargeTime v265", the file ChargeTime-v265-<date>_<time>.json
  { const lg = await p.evaluate(() => { const o = []; const B = window.Blob; window.Blob = function (parts, opt) { o.push(parts.join('')); return new B(parts, opt); };
      let name = null; const a0 = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { name = this.download; };
      try { window.__tot.v111.ev('downloadLog()'); } finally { window.Blob = B; HTMLAnchorElement.prototype.click = a0; }
      const j = o.length ? JSON.parse(o[o.length - 1]) : null, pv = window.__tot.v111.ev('logPageVersion');
      return { name, keys: j ? Object.keys(j).slice(0, 4) : null, tool: j && j.tool, page: j && j.page, olds: ['v264', 'ChargeTime v265', 'High Caps v16', 'HighCaps v17', ''].map(pv) }; });
    const V = await ev('VERSION');
    ok(lg.keys && lg.keys[0] === 'tool' && lg.tool === 'ChargeTime' && lg.page === 'ChargeTime ' + V && lg.keys.join() === 'tool,version,page,saved', '6. the log: ' + JSON.stringify(lg.keys) + ', tool "' + lg.tool + '", page "' + lg.page + '"');
    ok(new RegExp('^ChargeTime-' + V + '-\\d{4}-\\d\\d-\\d\\d_\\d\\d-\\d\\d-\\d\\d\\.json$').test(lg.name || ''), '6. file name ' + lg.name);
    ok(lg.olds.join() === 'v264,v265,v16,v17,', '6. logPageVersion reads every form: ' + JSON.stringify(lg.olds)); }
  ok(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 300));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
