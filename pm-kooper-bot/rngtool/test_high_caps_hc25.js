/* High Caps v25: "Farm a high cap (hold the message)" - the Blooper mode switch, the rolling hold scan, the Target cap.
 *  1. the rolling scan (bl_msg.js rollNew / rollStep, steps of 1-7 rows) gives the same rows as one holdScan over the range
 *  2. rollPick: the earliest release whose cap reaches the target on all 3 load phases (= holdPick(scan, T, 3)), none before it;
 *     no target reached -> the best (= holdBest(scan, 3)); the odds table
 *  3. the cost: rows a second the scan evaluates (farm lead 9 s + 10 s look-ahead), the 600 s hold's total, the share of one core
 *  4. the page: the mode switch (farm: hold planner on, Max mode; remembered over a reload; fast: noHold, Route test)
 *  5. the page, farm: a held message, Target cap T, no hold limit: the plan is the earliest T+ release (checked against a full scan
 *     in the page), the release beeped; "Holding — best so far" while scanning; no capture stall (every hcxFrame and every
 *     event-loop gap while scanning stay short)
 *  6. the page, farm: an unreachable target (30) with a 25 s hold limit: the best found before the limit
 * usage: node test_high_caps_hc25.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const B = require(path.join(HC, 'bl_msg.js')), BL = require(path.join(H, 'powerbounce', 'blmodel.js'));
const bounces = (s, nc) => BL.blBounces(s, 0, { coinNext: nc, dmg0: 1, kmax: 60 });
const W0 = { s: 0x2468ace1, cn: 7, drips: [30, 95, 160, 222] };
const LEAD = 269, WIN = 299;     // the page at 29.92 fps: 9 s (farm) and 10 s
// ---- 1. rolling = one scan
{ const st = Object.assign({ A: 0 }, W0), a0 = 200, a1 = 420;
  const one = B.holdScan(st, a0, a1, LEAD, WIN, bounces).map(o => ({ A: o.A, K: Math.min(...o.hi.map((h, i) => (o.safe[i] ? h : 0))) }));
  const R = B.rollNew(st, a0, LEAD, WIN); let k = 0; while (R.at <= a1) B.rollStep(R, Math.min(a1 - R.at + 1, 1 + (k++ % 7)), bounces);
  const same = R.rows.length === one.length && R.rows.every((o, i) => o.A === one[i].A && o.K === one[i].K);
  ok(same, '1. rolling scan in steps of 1-7 rows = one holdScan over rows ' + a0 + '-' + a1 + ' (' + one.length + ' releases, K ' + Math.min(...one.map(o => o.K)) + '-' + Math.max(...one.map(o => o.K)) + ')');
  // ---- 2. the pick
  const sc = B.holdScan(st, a0, a1, LEAD, WIN, bounces), best = B.holdBest(sc, 3), Ks = [...new Set(one.map(o => o.K))].filter(k => k > 0).sort((a, b) => a - b);
  let good = true; const seen = [];
  for (const T of Ks) { const p = B.rollPick(R, a0, a1, T), hp = B.holdPick(sc, T, 3); seen.push(T + ':' + (p.hit && p.hit.A));
    if (!p.hit || !hp || p.hit.A !== hp.A || one.some(o => o.A < p.hit.A && o.K >= T)) good = false; }
  ok(good, '2. target T -> the earliest release reaching T on all 3 phases (= holdPick need 3), none earlier: ' + seen.join(' '));
  const T2 = Ks[Ks.length - 1], p2 = B.rollPick(R, a0 + 50, a1, T2), want = one.find(o => o.A >= a0 + 50 && o.K >= T2);
  ok((p2.hit && want && p2.hit.A === want.A) || (!p2.hit && !want), '2. releases before "now + 4.8 s" (lo) are not picked: T ' + T2 + ' from row ' + (a0 + 50) + ' -> ' + (p2.hit ? p2.hit.A : 'none'));
  const p3 = B.rollPick(R, a0, a1, 40);
  ok(!p3.hit && p3.best && p3.best.K === best.K && p3.best.A === best.A, '2. target 40 (not reached): no hit, the best ' + p3.best.K + ' at row ' + p3.best.A + ' (= holdBest)');
  const o22 = B.capOdds(22), o23 = B.capOdds(23);
  ok(o22.n === 58000 && Math.abs(o22.battleS / 60 - 22) < 1.5 && Math.abs(o23.battleS / 3600 - 2.0) < 0.1 && o23.holdS < 600, '2. odds (README table): 22+ 1 in 58k (battle median ' + (o22.battleS / 60).toFixed(0) + ' min, held ' + (o22.holdS / 60).toFixed(1) + ' min), 23+ 1 in 311k (battle ' + (o23.battleS / 3600).toFixed(1) + ' h, held ' + (o23.holdS / 60).toFixed(1) + ' min)'); }
// ---- 3. the cost
{ const R = B.rollNew(Object.assign({ A: 0 }, W0), 150, LEAD, WIN), t0 = process.hrtime.bigint(); while (R.at < 750) B.rollStep(R, 2, bounces);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6, perRow = ms / 600, rps = 1000 / perRow;
  ok(rps > 150, '3. ' + rps.toFixed(0) + ' release rows a second on one thread (' + perRow.toFixed(2) + ' ms a row, 3 load phases x ' + (LEAD + WIN) + ' battle frames); a held second is 30 rows: '
    + (3000 / rps).toFixed(1) + '% of one core to keep up, a full 600 s hold (18,000 rows) ' + (18000 / rps).toFixed(0) + ' s of CPU in total, spread over the hold (4 cores: ~' + (4 * rps).toFixed(0) + ' rows/s with workers - not needed)'); }
// ---- 4-6. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), ctx = await br.newContext(), pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + page); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await pg.reload(); await pg.waitForTimeout(2500);
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  // ---- 4. the mode switch
  const m1 = await pg.evaluate(() => ({ mode: window.BLPLAN.mode, noHold: window.BLPLAN.noHold(), farm: window.BLPLAN.farm(), sel: document.getElementById('hc-blplan-mode').value, hcMode: document.getElementById('hc-mode').value }));
  await pg.selectOption('#hc-blplan-mode', 'farm'); await pg.waitForTimeout(100);
  const m2 = await pg.evaluate(() => { window.__hc.hcShow(); return { mode: window.BLPLAN.mode, noHold: window.BLPLAN.noHold(), farm: window.BLPLAN.farm(), hcMode: document.getElementById('hc-mode').value, st: document.getElementById('hc-status').textContent }; });
  await pg.reload(); await pg.waitForTimeout(2500); await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  const m3 = await pg.evaluate(() => ({ mode: window.BLPLAN.mode, sel: document.getElementById('hc-blplan-mode').value, noHold: window.BLPLAN.noHold() }));
  ok(m1.mode === 'fast' && m1.noHold && m1.sel === 'fast', '4. default: Fastest kill (the v24 plan, the message not held)');
  ok(m2.mode === 'farm' && !m2.noHold && m2.farm && m2.hcMode === 'max' && /Farm a high cap: HOLD the message/.test(m2.st), '4. Farm a high cap: the hold planner on (noHold off), Max mode for the battle, the guidance says hold');
  ok(m3.mode === 'farm' && m3.sel === 'farm' && !m3.noHold, '4. the choice is remembered over a reload');
  await pg.evaluate(() => { window.__hcPage.onTarget = () => false; window.__hcPage.consoleRate = () => 1000 / 29.92; });
  const tmplB64 = fs.readFileSync(path.join(HC, 'bl_msg_tmpl.b64'), 'utf8').trim();
  const rows = []; let c = { s: W0.s >>> 0, cn: W0.cn, drips: W0.drips.slice() };
  for (let r = 0; r < 2400; r++) { const [b] = B.shakeBits(c.s, 12); rows.push(b); c = B.holdRow(c, r); }
  // the target for run 5: the smallest cap whose first release (from row 430 on) is at least 300 rows later (a real wait)
  const full = B.holdScan(Object.assign({ A: 0 }, W0), 150, 2300, LEAD, WIN, bounces).map(o => ({ A: o.A, K: Math.min(...o.hi.map((h, i) => (o.safe[i] ? h : 0))) }));
  let T5 = null; for (let T = 18; T <= 30; T++) { const f = full.find(o => o.A >= 430 && o.K >= T); if (f && f.A >= 730 && !full.some(o => o.A >= 150 && o.A < 430 && o.K >= T)) { T5 = T; break; } }
  if (T5 == null) T5 = Math.max(...full.map(o => o.K));
  const run = (cfg) => pg.evaluate(async ([rowsB, tmplB64, cfg]) => {
    const BM = window.BLMSG, S = 3, Wd = 208 * S, Hh = 54 * S, tm = Uint8Array.from(atob(tmplB64), ch => ch.charCodeAt(0)), rate = 1000 / 29.92;
    const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); };
    set('hc-blmsg-hold', cfg.hold); set('hc-blmsg-target', cfg.target); set('hc-blmsg-win', 10);
    window.__blMsg.reset(''); window.BLMSGX.last = null;
    const render = bits => { const px = new Uint8ClampedArray(Wd * Hh * 4);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < Wd; x++) { let v = tm[Math.floor(y / S) * 208 + Math.floor(x / S)];
        for (let k = 0; k < 6; k++) { const [x0, x1] = BM.CHARS[k]; if (x >= x0 * S && x < x1 * S && y >= BM.CY[0] * S && y < BM.CY[1] * S) { const sx = x - bits[2 * k] * S, sy = y - bits[2 * k + 1] * S; v = tm[Math.floor(sy / S) * 208 + Math.floor(sx / S)]; } }
        const i = 4 * (y * Wd + x); px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255; } return px; };
    let cur = null; window.__hcPage.sample = (box, w, h) => (w === Wd ? cur : new Uint8ClampedArray(w * h * 4));
    const X = window.BLMSGX, t0 = performance.now() + 50 + cfg.t0, out = { lines: [], maxFrame: 0, maxGap: 0, slices: 0 };
    let lastTick = performance.now(), ticking = true, meas = false; const tick = () => { const n = performance.now(); if (meas) { out.maxGap = Math.max(out.maxGap, n - lastTick); out.slices++; } lastTick = n; if (ticking) setTimeout(tick, 4); }; tick();
    const feed = r => { cur = render(rowsB[r]); const t = t0 + r * rate; for (const tt of [t, t + rate / 2]) { const a = performance.now(); window.hcxFrame(tt, true); out.maxFrame = Math.max(out.maxFrame, performance.now() - a); } };
    for (let r = 0; r < cfg.upto; r++) {
      feed(r);
      if (X.searching) while (X.searching) await new Promise(z => setTimeout(z, 50));
      if (X.scan && out.firstScan == null) { out.firstScan = r; out.lines.push(window.__blMsg.holdLine()); await new Promise(z => setTimeout(z, 80)); out.lines.push(window.__blMsg.holdLine()); window.__hc.hcShow(); out.status = document.getElementById('hc-status').innerText; }
      if (X.scan) { lastTick = performance.now(); meas = true; while (X.scan) await new Promise(z => setTimeout(z, 20)); meas = false; }
      if (X.plan && !X.plan.none && out.plan == null) { out.plan = { A: X.plan.A, K: X.plan.K, hit: X.plan.hit, target: X.plan.target }; out.planAt = r; out.a0 = X.roll.a0; out.lim = X.rollLim; out.scanned = X.roll.n; out.cpu = Math.round(X.roll.cpu);
        out.line = window.__blMsg.holdLine(); await new Promise(z => setTimeout(z, 150)); out.count = document.getElementById('hc-count-l1').textContent; }
      if (out.plan && r >= out.plan.A - 140 && !out.beep) { await new Promise(z => setTimeout(z, 20)); if (X.plan && X.plan.beeped) out.beep = { A: X.plan.A, inRows: out.plan.A - r }; }
      if (out.plan && r >= out.plan.A) break;
    }
    ticking = false;
    // the check: a full scan in the page (its blBounces, the roll's lead and look-ahead) from row 0's world
    const R = X.roll, sc = BM.holdScan({ s: cfg.W0.s, A: 0, cn: cfg.W0.cn, drips: cfg.W0.drips }, out.a0, Math.min(isFinite(out.lim) ? out.lim : 1e9, (out.plan ? out.plan.A : out.a0) + (cfg.target >= 30 ? 0 : 0)), R.lead, R.W,
      (s, nc) => window.blBounces(s, 0, { coinNext: nc, dm: false, dmg0: window.__hc.hcDmg0(), kmax: 60 }));
    out.ref = sc.map(o => ({ A: o.A, K: Math.min(...o.hi.map((h, i) => (o.safe[i] ? h : 0))) }));
    out.maxSlice = R.maxSlice; out.lead = R.lead; out.W = R.W; out.log = window.__tot.v106.SLOG.filter(e => /^blMsg(Roll|Plan|Beep)/.test(e.ev)).slice(-6).map(e => e.ev + JSON.stringify(Object.assign({}, e, { t: undefined, ev: undefined })));
    return out;
  }, [rows, tmplB64, cfg]);
  // ---- 5. target T5, no limit
  const r5 = await run({ hold: 0, target: T5, upto: 2300, t0: 0, W0 });
  console.log('   run 5: target ' + T5 + ' ' + JSON.stringify({ plan: r5.plan, planAt: r5.planAt, a0: r5.a0, scanned: r5.scanned, cpu: r5.cpu, beep: r5.beep, maxFrame: +r5.maxFrame.toFixed(1), maxGap: +r5.maxGap.toFixed(1), maxSlice: r5.maxSlice, slices: r5.slices, lines: r5.lines, count: r5.count }));
  const first = r5.ref.find(o => o.K >= T5);
  ok(r5.plan && r5.plan.hit && r5.plan.K >= T5 && first && r5.plan.A === first.A, '5. target ' + T5 + ', no limit: the plan is the earliest ' + T5 + '+ release (row ' + (r5.plan && r5.plan.A) + ', ' + (r5.plan && r5.plan.K) + '+; a full scan from row ' + r5.a0 + ': first ' + (first && first.A) + ')');
  ok(r5.lead === LEAD && r5.W === WIN, '5. farm: battle frames from 9 s after the intro text (after the 2-shine confirm), look-ahead 10 s (' + r5.lead + ' + ' + r5.W + ' rows)');
  ok(r5.lines.some(l => l && /^Holding — (best so far \d+ at release in [\d.]+ s|scanning)/.test(l.l1) && /target \d+/.test(l.l1)) && /1 in [\d,]+ frames/.test(r5.status || ''), '5. live: ' + JSON.stringify(r5.lines.map(l => l && l.l1)) + ' + the odds in the status');
  ok(r5.beep && r5.beep.A === r5.plan.A && /Hold… release \(B or A\) in .* for \d+ or more \(target \d+ reached\)/.test(r5.line.l1), '5. the release beeped (' + JSON.stringify(r5.beep) + '), "' + (r5.line && r5.line.l1) + '"');
  ok(r5.maxFrame < 30 && r5.maxGap < 60 && r5.maxSlice < 40, '5. no capture stall: the longest hcxFrame ' + r5.maxFrame.toFixed(1) + ' ms, the longest scan slice ' + (r5.maxSlice || 0).toFixed(1) + ' ms, the longest event-loop gap while scanning ' + r5.maxGap.toFixed(1) + ' ms (' + r5.slices + ' ticks)');
  // ---- 6. an unreachable target, a 25 s limit: the best before the limit
  const r6 = await run({ hold: 25, target: 30, upto: 1100, t0: 120000, W0 });
  console.log('   run 6: ' + JSON.stringify({ plan: r6.plan, planAt: r6.planAt, a0: r6.a0, lim: r6.lim, scanned: r6.scanned, lines: r6.lines.map(l => l && l.l1), count: r6.count }));
  const mx = r6.ref.length ? Math.max(...r6.ref.map(o => o.K)) : null, fb = r6.ref.find(o => o.K === mx);
  ok(r6.plan && !r6.plan.hit && r6.plan.K === mx && fb && r6.plan.A === fb.A && r6.plan.A <= r6.lim, '6. target 30 not reached in 25 s: the best found before the limit, ' + (r6.plan && r6.plan.K) + '+ at row ' + (r6.plan && r6.plan.A) + ' (limit row ' + r6.lim + ')');
  ok(/no 30 or more before the limit: the best found/.test(r6.line && r6.line.l1 || ''), '6. the live line says so: "' + (r6.line && r6.line.l1) + '"');
  // fastest kill again: noHold, Route test
  await pg.selectOption('#hc-blplan-mode', 'fast'); await pg.waitForTimeout(100);
  const m4 = await pg.evaluate(() => ({ noHold: window.BLPLAN.noHold(), hcMode: document.getElementById('hc-mode').value, ver: document.getElementById('ver').textContent }));
  ok(m4.noHold && m4.hcMode === 'route', '4. back to Fastest kill: noHold, Route test');
  ok(/^v(2[5-9]|[3-9][0-9])/.test(m4.ver), '4. header ' + m4.ver); ok(!errs.length, '5. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  if (fails) console.log(r5.log.join('\n') + '\n' + r6.log.join('\n'));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
