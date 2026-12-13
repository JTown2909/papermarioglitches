/* High Caps v28: the second farm-mode console run (12-13 09:40, log HighCaps-v27-blooper-2026-12-13_09-42-36, fixtures/hc28_console_1213b.json).
 * The third hold: seed 990da62d, the world ready on row 323 (3 drips: v27's fix), the roll started with target 0 and "Hold up to" 20 s
 * (the old defaults), the page in a background tab (pageVisibility hidden 98.0 s - 121.1 s: timers about once a second), held to row
 * 1897 (~52 s) and released with no plan: the scan, run only from timers, fell behind the 20 s limit, and once the limit passed nothing
 * was offered.
 *  1. the log: the roll's settings (target 0, 20 s) and no blMsgPlan; the 90.4 s coin hide (the message to the battle) not a bounce
 *  2. the page, the same hold with the timers starved (the frames fed in one go, no event-loop turn between them): the scan runs from
 *     the capture frames too, the 20 s limit's best is planned before the limit, and after the limit passes the best ahead keeps
 *     coming (30 s windows: "Hold limit (20 s) passed — ..."), never nothing
 *  3. the new defaults (Hold up to 120 s, Target cap 21), and a saved config on the old defaults moves to them once; one saved after
 *     v28 stays
 * usage: node test_high_caps_hc28.js (TOT_OUT: the build folder) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const B = require(path.join(HC, 'bl_msg.js'));
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc28_console_1213b.json'), 'utf8')), EV = FX.events;
// ---- 1. the log
{ const roll = EV.filter(e => e.ev === 'blMsgRoll').pop(), rel = EV.filter(e => e.ev === 'blMsgRelease').pop(), vis = EV.filter(e => e.ev === 'pageVisibility');
  ok(roll && roll.target === 0 && roll.holdS === 20 && rel.A === 1897 && rel.planned == null && !EV.some(e => e.ev === 'blMsgPlan'), '1. the log: roll on row ' + roll.row + ' with target 0 and a 20 s limit, held to row ' + rel.A + ', no plan');
  ok(vis.length === 2 && vis[0].hidden && vis[0].t < roll.t && vis[1].t > roll.t, '1. the tab was in the background from ' + (vis[0].t / 1000).toFixed(1) + ' s to ' + (vis[1].t / 1000).toFixed(1) + ' s (the roll started at ' + (roll.t / 1000).toFixed(1) + ' s)');
  const hide = EV.find(e => e.ev === 'blPlanHide' && e.ms > 60000); ok(hide && hide.kind === 'start', '1. the ' + hide.ms + ' ms hide is the battle start, not a bounce'); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  // ---- 3. defaults and the move
  const cfgAfter = async saved => { const c = await br.newContext(), p = await c.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(sv => { try { localStorage.clear(); if (sv) localStorage.setItem('hc-blmsg-cfg', JSON.stringify(sv)); } catch (e) {} }, saved);
    await p.goto('file://' + page); await p.waitForTimeout(2200); const r = await p.evaluate(() => ({ hold: window.BLMSGX.holdS, target: window.BLMSGX.target, ui: [document.getElementById('hc-blmsg-hold').value, document.getElementById('hc-blmsg-target').value] })); await c.close(); return r; };
  const d0 = await cfgAfter(null), d1 = await cfgAfter({ on: true, hold: 20, win: 10, target: 0 }), d2 = await cfgAfter({ on: true, hold: 20, win: 10, target: 0, m28: true }), d3 = await cfgAfter({ on: true, hold: 45, win: 10, target: 0 });
  ok(d0.hold === 120 && d0.target === 21 && d0.ui.join() === '120,21', '3. defaults: Hold up to 120 s, Target cap 21');
  ok(d1.hold === 120 && d1.target === 21, '3. a saved config on the old defaults (20 s, no target) moves to 120 s / 21 once');
  ok(d2.hold === 20 && d2.target === 0 && d3.hold === 45 && d3.target === 0, '3. a config saved after v28 (20 s, no target) and one with its own limit (45 s) stay');
  // ---- 2. the hold with starved timers
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); localStorage.setItem('hc-blmsg-cfg', JSON.stringify({ on: true, hold: 20, win: 10, target: 0, m28: true })); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(2500); await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { window.__hcPage.onTarget = () => false; window.__hcPage.consoleRate = () => 1000 / 29.92; });
  const W0 = { s: 0x990da62d, cn: 7, drips: [30, 95, 160] };     // 3 drips, as on this console hold
  const rows = []; let c = { s: W0.s >>> 0, cn: W0.cn, drips: W0.drips.slice() };
  for (let r = 0; r < 1900; r++) { const [b] = B.shakeBits(c.s, 12); rows.push(b); c = B.holdRow(c, r); }
  const tmplB64 = fs.readFileSync(path.join(HC, 'bl_msg_tmpl.b64'), 'utf8').trim();
  const res = await pg.evaluate(async ([rowsB, tmplB64]) => {
    const BM = window.BLMSG, S = 3, Wd = 208 * S, Hh = 54 * S, tm = Uint8Array.from(atob(tmplB64), ch => ch.charCodeAt(0)), rate = 1000 / 29.92;
    const render = bits => { const px = new Uint8ClampedArray(Wd * Hh * 4);
      for (let y = 0; y < Hh; y++) for (let x = 0; x < Wd; x++) { let v = tm[Math.floor(y / S) * 208 + Math.floor(x / S)];
        for (let k = 0; k < 6; k++) { const [x0, x1] = BM.CHARS[k]; if (x >= x0 * S && x < x1 * S && y >= BM.CY[0] * S && y < BM.CY[1] * S) { const sx = x - bits[2 * k] * S, sy = y - bits[2 * k + 1] * S; v = tm[Math.floor(sy / S) * 208 + Math.floor(sx / S)]; } }
        const i = 4 * (y * Wd + x); px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255; } return px; };
    let cur = null; window.__hcPage.sample = (box, w, h) => (w === Wd ? cur : new Uint8ClampedArray(w * h * 4));
    const X = window.BLMSGX, t0 = performance.now() + 50, out = { plans: [], lines: {} };
    const feed = r => { cur = render(rowsB[r]); const t = t0 + r * rate; window.hcxFrame(t, true); window.hcxFrame(t + rate / 2, true); };
    let r = 0;
    for (; r < 1900 && X.st !== 'locked'; r++) { feed(r); while (X.searching) await new Promise(z => setTimeout(z, 50)); }     // the seed search (its workers) as before
    // from the lock on: no event-loop turn at all (setTimeout slices cannot run: the background tab, worse)
    for (; r < 1880; r++) { feed(r); const P = X.plan; if (P && !P.none && !out.plans.some(q => q.A === P.A)) out.plans.push({ A: P.A, K: P.K, at: r, over: !!X.over, lim: X.rollLim });
      if (r % 50 === 0 && r > 400) out.lines[r] = window.__blMsg.holdLine(); }
    out.limRow = Math.floor((X.seenAt + 20000 - (X.lock.t0)) / rate) ; out.scanned = X.roll && X.roll.n; out.st = X.st;
    out.log = window.__tot.v106.SLOG.filter(e => /^blMsg(Roll|Plan|Over|World|DripsOff|RollSkip|Error)/.test(e.ev)).map(e => e.ev + JSON.stringify(Object.assign({}, e, { t: undefined, ev: undefined }))).slice(0, 30);
    return out;
  }, [rows, tmplB64]);
  console.log('   ' + JSON.stringify({ plans: res.plans.slice(0, 8), n: res.plans.length, limRow: res.limRow, scanned: res.scanned, lines: res.lines }));
  const before = res.plans.filter(p => !p.over), after = res.plans.filter(p => p.over);
  ok(before.length >= 1 && before[0].A <= res.limRow && before[0].at < before[0].A, '2. with no timers at all, the 20 s limit\'s best is planned (' + JSON.stringify(before[0]) + ', limit row ' + res.limRow + ')');
  ok(after.length >= 2 && after.every(p => p.at < p.A), '2. after the limit, the best ahead keeps coming: ' + after.length + ' more plans to row 1880 (' + after.map(p => p.K + '+ @' + p.A).join(', ') + ')');
  const ln = Object.keys(res.lines).map(Number).filter(r => r > 600).map(r => [r, (res.lines[r] || {}).l1 || '']), badL = ln.filter(([, l]) => !/^Hold limit \(20 s\) passed — (Hold… release|best ahead \d+)/.test(l));
  ok(ln.length >= 20 && !badL.length, '2. every 50 rows after the limit the line offers a release: "' + ln[0][1] + '"' + (badL.length ? ' BAD ' + JSON.stringify(badL.slice(0, 3)) : ''));
  if (fails) console.log(res.log.join('\n'));
  const ver = await pg.evaluate(() => document.getElementById('ver').textContent);
  ok(/^v(2[89]|[3-9][0-9])/.test(ver), 'header ' + ver); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
