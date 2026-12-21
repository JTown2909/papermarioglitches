/* v264 (README v264): console 2026-12-10 16:15 Ultra Boots Final Bowser phase 2 on v263 (a save at phase 2's start), checked against its video.
 * The runner: "t1, t6, t7 bad". Page t = video s x 1000 + 77505 (the status bar's hides, 5 of 8 to the ms; the other 3 seen 50-117 ms late
 * across the page's own picture gaps).
 * T1: Super Charge, Cloud Nine, the message box skipped blind; the lock came 13.9 s after the Charge ("skip window over"). The full search
 *     (no stream: a fresh page) took 11.3 s, 4.3 s of it the fit: 29 fits within FB14_TOL, so the v192 wide fit (7033, cut to 4000, each with
 *     up to 600 aura alternatives - 2.28 M arrays of 20) on one worker. 1. The fit is split over the search's workers and its alternatives
 *     move as flat bytes: the same fits, the lock's states identical; the fit 4.4 s -> ~0.9 s here.
 * T6: on video as planned: Do Nothing on the beeps (read 501.12, the box gone on the page's frame), Fire Breath, "Lucky", Mario stays 3/10
 *     (the 7 damage was T5's Body Slam, fb2t5 "any"). No change to T6 itself.
 * T7: Power Bounce, 4 bounces (15 / 14 / 13 / 12). 2. The plan made at T6's confirm froze the page 7.0 s through Bowser's Fire Breath (rows
 *     before the end of Bowser's turn taken as cheap, then built frame by frame from it: quadratic over v245's 600 later frames): no T6 attack
 *     read, no bolts, its press 5.9 s past. Rows are now the kept, growing row past T + 1 (the same numbers) under the replan budget; the T6
 *     attack watch never says "no Fire Breath" across a gap of 1 s or more.
 *     3. The press: the target screen's close came across a 167 ms gap; it was judged (985.96, "fails") and learned into the T7 press record
 *     before the gap was noted. The gap is now noted first: the read at the gap's middle (983.46), "about", not learned. The video: 984.46.
 *     4. FB2_UB_PB: the Ultra Boots Power Bounce is planned and read 1 frame later on the page's clock (v258's seed watch +1.47; 17:26's
 *     4-bounce T7 fits 897 / 898; here the states that give 6+ on 983-984 give 4 on 985 / 986).
 * usage: node test_v264_ub.js [12-10 16:17 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/4440b2c4-pm-rng-log-2026-12-10_16-17-40.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); return; }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  if (!Lg) console.log('(no log at ' + LOG + ': the log checks and replays are skipped)');
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const S0 = Lg ? Lg.settings : { prof: 'endgame', boots: 'ultra', fbc9: 'skip' };
  const newPage = async (s) => { const p = await b.newPage({ viewport: { width: 1000, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, s); await p.goto('file://' + PAGE); return p; };
  const p = await newPage(S0), ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v264', 'page v264+');

  // ---- 0. the log
  if (Lg) {
    const E = Lg.events, tr = E.find(e => e.ev === 'chargeTrigger'), lk = E.find(e => e.ev === 'chargeLock'), l14 = E.find(e => e.ev === 'fb14Lock' && e.turn === 1), ne = E.find(e => e.ev === 'fb14NoEdge' && e.turn === 1);
    ok(lk && lk.searchMs === 11322 && lk.stage.hyps === 4311 && l14.t - tr.t === 13940 && ne && /skip window/.test(ne.why) && !E.some(e => e.ev === 'chargeStream' && e.t < lk.t), '0. T1: the full search ' + lk.searchMs + ' ms (stage 1 ' + lk.stage.stage1 + ', stage 2 ' + lk.stage.stage2 + ', the fit ' + lk.stage.hyps + '), no stream window; fb14Lock ' + (l14.t - tr.t) + ' ms after the Charge: ' + ne.why);
    const p7 = E.find(e => e.ev === 'fb2PlanT7'), lt = E.find(e => e.ev === 'longTask' && e.t > p7.t && e.t < p7.t + 100), cf = E.find(e => e.ev === 'fb2Confirm');
    ok(p7 && lt && lt.ms > 6000 && p7.tPress < p7.t && !E.some(e => e.ev === 'fb2T6Attack'), '0. T7: the first plan (d ' + p7.d + ') ' + lt.ms + ' ms long task from T6\'s confirm (' + cf.t + '), its press ' + Math.round(p7.t - p7.tPress) + ' ms past; no T6 attack read');
    const pr = E.find(e => e.ev === 'press' && e.prof === 'fb2'), un = E.find(e => e.ev === 'pressReadUncertain' && e.t >= pr.t - 50), lv = Lg.more.levers.fb2pb;
    ok(pr && pr.err === 1.96 && un && un.t > pr.t && un.gapMs === 167 && lv[lv.length - 1] === 0.92, '0. T7 press: judged +' + pr.err + ' (fails) at ' + pr.t + ', the gap (' + un.gapMs + ' ms) noted after it at ' + un.t + '; learned into fb2pb (' + lv[lv.length - 1] + ' = 1.96 - bias 1.04)');
  }

  // ---- 1. T1: the fit split over the workers
  if (Lg) {
    const cap = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T1');
    const run = async (one) => { const q = await newPage(S0);
      const r = await q.evaluate(async ({ cap, one }) => { window.__fb1hOne = one || undefined; const T = window.__tot, X = window.__fb14; X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
        const t0 = performance.now(), res = await T.chgReplay(cap, { fb14: true, t0: performance.now() - 3000 }); const ms = Math.round(performance.now() - t0);
        for (let i = 0; i < 200 && !X.slogTail(400).some(e => e.ev === 'fb14Lock'); i++) await new Promise(r => setTimeout(r, 100));
        const F = X.FB14, wd = X.slogTail(400).find(e => e.ev === 'fb14FitsWidened'), S = F.states.map(s => [s.s >>> 0, s.nc, s.f, Array.from(s.c || []).join(''), +(s.w || 0).toPrecision(6)].join(':')).join('|');
        let h = 0; for (let i = 0; i < S.length; i++) h = (h * 31 + S.charCodeAt(i)) >>> 0;
        return { seed: res.best && res.best.seed, ms, stage: res.info && res.info.stage, wide: wd ? { n: wd.n, to: wd.to, parts: wd.ms ? wd.ms.length : 1 } : null, states: F.states.length, hash: h }; }, { cap, one });
      await q.close(); return r; };
    const a = await run(false), o = await run(true);
    ok(a.seed === 'da4a6b3a' && o.seed === 'da4a6b3a' && a.wide && a.wide.to > 4000 && a.wide.parts >= 2, '1. T1 replay: locks da4a6b3a, the fit widened ' + (a.wide && a.wide.n) + ' -> ' + (a.wide && a.wide.to) + ' on ' + (a.wide && a.wide.parts) + ' workers');
    ok(a.states === o.states && a.hash === o.hash && a.states > 0, '1. the lock\'s states identical split or on one worker (' + a.states + ', hash ' + a.hash + ')');
    ok(a.stage.hyps < o.stage.hyps && a.stage.hyps < 2500, '1. the fit ' + a.stage.hyps + ' ms split (one worker, flat bytes: ' + o.stage.hyps + '; the console: 4311, as arrays); the search in all ' + a.ms + ' ms (stage 1 ' + a.stage.stage1 + ', stage 2 ' + a.stage.stage2 + ')');
  } else console.log('(1 skipped)');

  // ---- 2. T7: the plan at T6's confirm does not freeze the page
  const t6p = async (old) => { const q = await newPage(Object.assign({}, S0, { zwedge: '0.05' })), cap = Lg.chargeCaptures.find(c => c.prof === 'fb2');
    const r = await q.evaluate(async ({ cap, old }) => { const T = window.__tot, ev = T.v111.ev; window.__fb2RowOld = old || undefined;
      T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')")); const res = await ev('chgReplay')(cap, { t0: performance.now() - 9500, fb2: true });
      ev('fb2Confirm(performance.now(), 501.12)'); ev('cancelBeeps()'); const c0 = ev('fb2Pic(performance.now())'), Tm = ev('Math.min(...FB2.t7.states.map(o => o.a.T))');
      const t1 = performance.now(); ev('fb2PlanT7()'); const ms = Math.round(performance.now() - t1), pl = ev('FB2.t7.plan');
      // the rows themselves: the kept, growing row against each frame from T + 1 (v263), on states from before Bowser's turn ended
      const rows = ev(`(() => { const S = FB2.t7.states.slice(0, 8), cN = Math.floor(fb2Pic(performance.now())), out = { same: 0, n: 0 }; for (const o of S) { const d0 = cN - 12 - (o.l || 0), d1 = d0 + 700, sv = o.a._pbc;
        o.a._pbc = null; const A = []; for (let d = d0; d <= d1; d++) A.push(fb2PB(o.a.S, o.a.T + 1, d, o.h.ph)); window.__fb2RowOld = undefined; const B = fb2PBRow(o, d0, d1); o.a._pbc = sv; out.n++; if (A.length === B.length && A.every((x, i) => x === B[i])) out.same++; } return out; })()`);
      return { seed: res.best && res.best.seed, c0: +c0.toFixed(1), Tmin: Tm, ms, none: pl && pl.none, d: pl && pl.d, rows }; }, { cap, old });
    await q.close(); return r; };
  if (Lg) {
    const a = await t6p(false), o = await t6p(true);
    ok(a.seed === '568595e7' && a.c0 < a.Tmin + 2, '2. T6 replay (568595e7), confirmed on 501.12; the T7 plan asked at frame ' + a.c0 + ', before Bowser\'s turn ends (T ' + a.Tmin + '+)');
    ok(a.ms < 1000 && o.ms > 3 * a.ms && o.ms > 2000, '2. the plan call ' + a.ms + ' ms (' + (a.none || 'plan ' + a.d) + ', then in slices); v263 (window.__fb2RowOld) ' + o.ms + ' ms in one go (the console: 6977)');
    ok(a.rows.same === a.rows.n && a.rows.n > 0, '2. the rows: the same bounces as v263\'s frame-by-frame ones on ' + a.rows.same + ' of ' + a.rows.n + ' states (700 frames from before T + 2)');
  } else console.log('(2 skipped)');

  // ---- 2b. the T6 attack watch across a page gap: no "no Fire Breath"
  {
    const r = JSON.parse(await ev(`(() => { const sv = { t7: FB2.t7, pT: FB2.pT, on: FB2.on }, out = {}; const step = RT().findIndex(s => s.turn === 'fb2_pb' && !s.b8); setStep(step);
      window.__fbVisTest = () => new Uint8Array(32 * 24 * 4);
      for (const gap of [0, 7000]) { const mk = () => ({ s: { s: 1, nc: 0 }, T: 0, atk: 'fire' }); FB2.t7 = { leg: 'main', states: [{ w: 1, a: mk() }, { w: 1, a: Object.assign(mk(), { atk: 'claw' }) }] }; FB2.pT = 1000; FB2.atkGap = null; FB2.atkFrameT = null;
        let t = 1000; const n = SLOG.length; for (let i = 0; i < 400; i++) { t += i === 20 ? gap : 17; fb2AtkWatch(t, true); }
        out[gap] = { seen: FB2.t7.atkSeen === undefined ? null : FB2.t7.atkSeen, w: FB2.t7.states.map(o => +o.w.toFixed(3)), gapLog: !!SLOG.slice(n).find(e => e.ev === 'fb2T6AttackGap') }; }
      window.__fbVisTest = undefined; Object.assign(FB2, sv); FB2.t7 = sv.t7; return JSON.stringify(out); })()`));
    ok(r[0].seen === false && r[0].w[0] < 0.1 && r[7000].seen == null && r[7000].gapLog && r[7000].w[0] === 1, '2b. T6 attack watch: no fire on 400 pictures -> "no Fire Breath" (' + JSON.stringify(r[0]) + '); the same with a 7 s gap in them -> undecided (' + JSON.stringify(r[7000]) + ')');
  }

  // ---- 3. the T7 close across a gap: noted before the judge, read at the gap's middle, not learned
  {
    const r = JSON.parse(await ev(`(() => { const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const c = cv.getContext('2d');
      const paint = on => { c.fillStyle = '#202030'; c.fillRect(0, 0, 1280, 720); if (on) { c.fillStyle = '#e8dcc0'; c.fillRect(380, 180, 345, 185); c.fillStyle = '#6a9a8a'; c.fillRect(420, 190, 260, 30); } };
      const step = RT().findIndex(s => s.turn === 'fb2_pb' && !s.b8), out = {};
      for (const late of [false, true]) { setStep(step); window.__closeNoteLate = late || undefined; paint(true); V.src = cv; V.boxes.target = { x: 0.2946, y: 0.2584, w: 0.2741, h: 0.2474 };
        const g = sample(V.boxes.target, 24, 16), ref = []; for (let i = 0; i < g.length; i += 4) ref.push((g[i] + g[i + 1] + g[i + 2]) / 3); V.ref = ref; paint(false);
        try { localStorage.removeItem(LEVER_STORE.fb2pb); } catch (e) {} const L0 = leverList('fb2pb').length;
        const t0 = performance.now(), r = 33.43, tab = []; for (let f = 970; f <= 1000; f++) tab.push(f === 983 || f === 984);
        st.plan = { prof: 'fb2', tMade: t0 - 3000, target: 984, w: { start: 983, end: 984, length: 2 }, first: 970, tab, rate: r, bias: 0, tLast: t0 - (985.96 + VAN.B() + num('pfix')) * r - num('vlag'), tPress: t0 - 300 };
        V.wasOn = true; V.onFor = 5000; V.onAt = t0 - 167; V.lastT = t0 - 167; V.lostSince = 0; V.closeCand = null; V.closePend = null; V.closeUnc = null; V.hudGone = t0; V.present = false; st.lastStepClose = null;
        const n = SLOG.length; onFrame(t0); const Lg = SLOG.slice(n), pr = Lg.find(e => e.ev === 'press'), un = Lg.find(e => e.ev === 'pressReadUncertain');
        out[late ? 'old' : 'now'] = { err: pr ? pr.err : null, gap: pr ? pr.gapMs : null, uncBefore: !!(un && pr && Lg.indexOf(un) < Lg.indexOf(pr)), skipped: !!Lg.find(e => e.ev === 'pressBiasSkipped'), learned: leverList('fb2pb').length - L0, note: V.pressNote || '' };
        V.src = null; V.ref = null; V.wasOn = false; st.plan = null; cancelBeeps(); }
      window.__closeNoteLate = undefined; return JSON.stringify(out); })()`));
    const a = r.now, o = r.old;
    ok(a.uncBefore && a.gap === 167 && a.err != null && Math.abs(a.err - (1.96 - 167 / 2 / 33.43)) < 0.05 && a.skipped && a.learned === 0, '3. T7 close across 167 ms: the gap noted first, read at its middle (err ' + a.err + ', the video: +0.46), kept out of the press record; "' + a.note.slice(0, 60) + '"');
    ok(o.err != null && Math.abs(o.err - 1.96) < 0.05 && !o.uncBefore && !o.skipped && o.learned === 1, '3. (v263\'s order, window.__closeNoteLate: err ' + o.err + ', judged before the gap was noted, learned ' + o.learned + ')');
  }

  // ---- 4. FB2_UB_PB: the Ultra Boots Power Bounce one frame later on the page's clock
  {
    const r = JSON.parse(await ev(`(() => { const sv = CHG.trig, out = {}; const was = $('s-boots').value;
      CHG.trig = { t: 100000, hideT: 99550 }; out.ub = fb2PbD(); out.d0 = fb2D0(); window.__fb2UbPb = 0; out.off = fb2PbD(); window.__fb2UbPb = undefined;
      CHG.trig = { t: 100000 }; out.noHide = fb2PbD(); CHG.trig = sv; return JSON.stringify(out); })()`));
    ok(r.ub === 0 && r.d0 === 1 && r.off === 0 && r.noHide === 0, '4. FB2_UB_PB ' + r.ub + ' (v269: 0) on a live Ultra Boots trigger (FB2_UB_D0 ' + r.d0 + ' beside it); window.__fb2UbPb = 0: ' + r.off + '; replays (no bar hide): ' + r.noHide);
  }
  if (Lg) {
    const q = await newPage(Object.assign({}, S0)), cap = Lg.chargeCaptures.find(c => c.prof === 'fb2');
    const r = await q.evaluate(async ({ cap }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      await ev('chgReplay')(cap, { t0: performance.now() - 9500, fb2: true }); ev('fb2Confirm(performance.now(), 501.12)'); ev('cancelBeeps()');
      // the states that dodged a Fire Breath and give 6+ on both frames of the live plan's window (983-984): their bounces around it
      const dist = ev(`(() => { const rows = []; for (const o of FB2.t7.states) { if (!o.a.lucky || o.a.atk !== 'fire') continue; const b = []; for (let d = 981; d <= 987; d++) b.push(fb2PB(o.a.S, o.a.T + 1, d - (o.l || 0), o.h.ph)); if (b[2] >= 6 && b[3] >= 6) rows.push([o.w, b]); }
        const W = rows.reduce((a, x) => a + x[0], 0), out = { n: rows.length }; for (let i = 0; i < 7; i++) out[981 + i] = +(rows.reduce((a, x) => a + (x[1][i] === 4 ? x[0] : 0), 0) / (W || 1)).toFixed(2); return out; })()`);
      // the plan's press time and read with the bar-hide trigger (live): FB2_UB_PB moves the beeps a frame sooner and reads a press on them as the same frame
      ev('CHG.trig.hideT = CHG.trig.t - 450'); const pl = {};
      // v338: both plans on one held clock (the second call came a plan's time later: since v325's 1 s lead its earlier frames were out of reach, 581 -> 611)
      { const T0 = performance.now(), pn = performance.now; performance.now = () => T0; try { for (const pb of [1, 0]) { window.__fb2UbPb = pb; pl[pb] = ev('fb2PlanT7(fb2Pic(performance.now()) + 20)'); } } finally { performance.now = pn; } } window.__fb2UbPb = undefined;
      return { dist, rate: ev('fb2Rate()'), p1: pl[1] && { d: pl[1].d, tPress: pl[1].tPress, pbD: pl[1].pbD }, p0: pl[0] && { d: pl[0].d, tPress: pl[0].tPress } }; }, { cap });
    await q.close();
    ok(r.dist.n > 0 && r.dist[985] >= 0.95 && r.dist[986] >= 0.7 && r.dist[983] === 0 && r.dist[984] === 0, '4. T6 replay: of the ' + r.dist.n + ' states with 6+ on 983 and 984, 4 bounces on ' + JSON.stringify(r.dist) + ' (the video\'s press 984.46: 985 / 986 with the frame later)');
    ok(r.p1 && r.p0 && r.p1.d === r.p0.d && Math.abs((r.p0.tPress - r.p1.tPress) / r.rate - 1) < 1e-6 && r.p1.pbD === 1, '4. the T7 plan on the same frame ' + (r.p1 && r.p1.d) + ' / ' + (r.p0 && r.p0.d) + ': its press ' + (r.p1 && ((r.p0.tPress - r.p1.tPress) / r.rate).toFixed(3)) + ' frame sooner with FB2_UB_PB');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
