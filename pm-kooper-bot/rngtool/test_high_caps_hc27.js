/* High Caps v27: the first console run of the farm mode (12-13 09:10, fixtures/hc27_console_1213.json: the runner's v26 log and the
 * clip's tracked message rows, from a page replay of the video). The runner: "i was waiting for a coin check that never came. also it
 * crashed" (the crash is the game's: the clip ends on the N64 crash screen; the page logged no error).
 *  1. the world on the console rows: only 3 of the 4 drips run on that hold, so v26 waited for the 4th forever ("drips seen 3 of 4",
 *     no plan). Now a drip not seen in 322 rows counts as not running: the world is ready by row ~323 and it predicts every tracked
 *     row's seed to the release (860+ rows)
 *  2. the rolling scan skips rows already out of reach (rollSkip) = scanning from there
 *  3. the log's 44.7 s coin hide (the message through the battle start) is not a bounce (v26: "c 50", Blooper dead on T1); a real
 *     bounce after it still counts; a hide longer than any bounce is ignored
 *  4. farm mode: Max looks 1 min ahead (v26: 60 min, a 23 at frame 54718 half an hour away, beeping only after the whole hour was
 *     worked out); the status says why there is no plan yet ("working out the coin and drips")
 *  5. a release far from the plan does not teach the press offset (the replay: -7758 rows)
 *  6. the right column at 1280x720 and 1440x900 (light, dark): the Caps rows 18+ to 23+ on screen without scrolling, no sideways scroll
 * usage: node test_high_caps_hc27.js (TOT_OUT: the build folder) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const B = require(path.join(HC, 'bl_msg.js')), BL = require(path.join(H, 'powerbounce', 'blmodel.js'));
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc27_console_1213.json'), 'utf8'));
// ---- 2. rollSkip
{ const bounces = (s, nc) => BL.blBounces(s, 0, { coinNext: nc, dmg0: 1, kmax: 60 }), st = { s: 0x2468ace1, A: 0, cn: 7, drips: [30, 95, 160] };
  const R = B.rollNew(st, 200, 90, 120); B.rollSkip(R, 260); B.rollStep(R, 20, bounces);
  const one = B.holdScan(st, 260, 279, 90, 120, bounces).map(o => Math.min(...o.hi.map((h, i) => (o.safe[i] ? h : 0))));
  ok(R.skipped === 60 && R.rows.length === 20 && R.rows[0].A === 260 && R.rows.every((o, i) => o.K === one[i]), '2. rollSkip to row 260, then 20 rows = holdScan from 260 (' + one.join(' ') + ')'); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }), pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); localStorage.setItem('hc-blmsg-cfg', JSON.stringify({ on: true, hold: 600, win: 10, target: 23 })); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(2500); await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(400);
  // ---- 1. the world on the console rows
  const r1 = await pg.evaluate(fx => {
    const BM = window.BLMSG, M = window.__blMsg, X = window.BLMSGX, rows = fx.rows.map(r => ({ row: r[0], ext: r[1], skip: r[2], s: r[3] >>> 0, t: performance.now() }));
    Object.assign(X, { st: 'locked', lock: { s0: fx.s0, j0: 0, rows: [rows[0]], t0: performance.now(), refG: [] }, world: BM.worldNew(), wFrom: rows[0].row, wReadyLog: false, wHist: [], seenAt: performance.now() });
    let readyAt = null, waitLine = null, w0 = null;
    for (let k = 0; k + 1 < rows.length; k++) { X.lock.rows.push(rows[k + 1]); M.worldStep(rows[k], rows[k + 1]);
      if (k === 200) waitLine = M.holdLine(); if (readyAt == null && BM.worldReady(X.world)) { readyAt = rows[k + 1].row; w0 = BM.worldReady(X.world); } }
    const w = BM.worldReady(X.world);
    // the ready world walked from its row: every later tracked row's seed
    let c = null, bad = 0, n = 0; const r0 = rows.findIndex(r => r.row === readyAt);
    if (w0) { c = { s: rows[r0].s, cn: w0.cn, drips: w0.dr.slice() }; let r = readyAt;
      for (let k = r0 + 1; k < rows.length; k++) { while (r < rows[k].row) c = BM.holdRow(c, r++); n++; if ((c.s >>> 0) !== rows[k].s) bad++; } }
    const ev = window.__tot.v106.SLOG.filter(e => /^blMsg(World|DripsOff)/.test(e.ev)).map(e => e.ev + JSON.stringify({ row: e.row, off: e.off, drips: e.drips }));
    window.__blMsg.reset(''); return { readyAt, drips: w && w.dr.length, off: w && w.off, n, bad, last: rows[rows.length - 1].row, waitLine, ev };
  }, FX);
  ok(r1.readyAt != null && r1.readyAt <= 330 && r1.drips === 3 && r1.off === 1, '1. console rows: the world is ready on row ' + r1.readyAt + ' with 3 drips running, 1 counted as not running ' + JSON.stringify(r1.ev));
  ok(r1.n > 500 && r1.bad === 0, '1. that world predicts all ' + r1.n + ' later tracked rows\' seeds to row ' + r1.last + ' (' + r1.bad + ' wrong)');
  ok(r1.waitLine && /working out the coin and drips/.test(r1.waitLine.l1) && /drips seen \d of 4/.test(r1.waitLine.l2) && /counts as not running/.test(r1.waitLine.l2), '1. before that the line says why there is no plan: ' + JSON.stringify(r1.waitLine));
  // ---- 3. the log's hides
  const hides = FX.log.filter(e => e.ev === 'hcxCoinBack').map(e => e.ms), relT = FX.log.find(e => e.ev === 'blMsgRelease').t, backT = FX.log.find(e => e.ev === 'hcxCoinBack').t;
  const r3 = await pg.evaluate(([ms, dt]) => {
    const X = window.BLMSGX, BP = window.BLPLAN; document.getElementById('hc-blplan-new').click();
    X.release = { A: 1149, t: performance.now() - dt, planned: null }; X.st = 'released';
    window.hcxCoinBack(ms); const a = { hp: BP.hp, turn: BP.turn, stage: BP.stage };
    X.release.t = performance.now() - 60000; window.hcxCoinBack(10233); const b = { hp: BP.hp, stage: BP.stage };
    X.release = null; X.seenAt = null; document.getElementById('hc-blplan-new').click(); window.hcxCoinBack(60000); const c = { hp: BP.hp };
    const kinds = window.__tot.v106.SLOG.filter(e => e.ev === 'blPlanHide').map(e => e.kind + ':' + e.ms);
    return { a, b, c, kinds };
  }, [hides[0], backT - relT]);
  ok(r3.a.hp === 30 && r3.a.turn === 1 && r3.a.stage === 'mario', '3. the log\'s ' + hides[0] + ' ms hide (the message to the battle) is not a bounce: Blooper 30 HP, T1 ' + JSON.stringify(r3.kinds));
  ok(r3.b.hp === 20 && r3.b.stage === 'partner' && r3.c.hp === 30, '3. a real bounce after it (10.2 s) counts 10 -> 20 HP; a 60 s hide (more hits than Blooper\'s HP) is ignored');
  // ---- 4. Max in farm mode: 1 min ahead; 5. the press offset
  const r4 = await pg.evaluate(() => { window.__hc.hcShow(); const out = { mode: document.getElementById('hc-mode').value, mx: document.getElementById('hc-max-out').innerText };
    const X = window.BLMSGX, b0 = window.hcPressBias('blrel');
    Object.assign(X, { st: 'locked', lock: { s0: 1, j0: 0, rows: [{ row: 0, s: 1, t: performance.now() }, { row: 903, s: 2, t: performance.now() }], t0: performance.now(), refG: [] }, plan: { A: 8661, K: 23, beeped: false }, world: null });
    window.__blMsg.released({ A: 903, nd: 10 }, performance.now()); out.bias = [b0, window.hcPressBias('blrel')]; out.notLearned = !!X.release.notLearned; out.err = X.release.err; window.__blMsg.reset(''); return out; });
  ok(r4.mode === 'max' && /60 min ahead/.test(r4.mx), '4. farm mode: Max (v31: as far as "Look up to", 60 min - the runner wants every wait shown; v27-v30: 1 min) ("' + r4.mx.replace(/\n/g, ' / ').slice(0, 90) + '")');
  ok(r4.notLearned && r4.err === -7758 && r4.bias[0] === r4.bias[1], '5. a release 7758 rows before the plan does not move the press offset (' + r4.bias.join(' -> ') + ')');
  // ---- 6. the layout
  const lay = [];
  for (const [w, h] of [[1280, 720], [1440, 900]]) for (const scheme of ['light', 'dark']) {
    const c2 = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, colorScheme: scheme }), p2 = await c2.newPage(); p2.on('pageerror', e => errs.push(String(e)));
    await p2.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); } catch (e) {} });
    await p2.goto('file://' + page); await p2.waitForTimeout(2000); await p2.selectOption('#hc-boss', 'blooper'); await p2.waitForTimeout(600);
    const m = await p2.evaluate(() => { const rows = {}; for (const tr of document.querySelectorAll('#hc-caps tbody tr')) { const k = tr.cells[0].textContent.trim(); rows[k] = Math.round(tr.getBoundingClientRect().bottom); }
      const s = document.getElementById('hc-side').getBoundingClientRect(), bl = document.getElementById('hc-blplan-mode').getBoundingClientRect(), bo = document.getElementById('hc-boss').getBoundingClientRect();
      return { r18: rows['18'] || rows['18+'], r23: rows['23'] || rows['23+'], top: Math.round(s.top), vh: innerHeight, sx: document.documentElement.scrollWidth, vw: innerWidth, oneRow: Math.abs(bl.top - bo.top) < 4 }; });
    lay.push(w + 'x' + h + ' ' + scheme + ': 23+ ends at ' + m.r23 + ' of ' + m.vh + ', side top ' + m.top + (m.oneRow ? ', Boss/Mode/Blooper mode on one row' : ''));
    ok(m.r18 && m.r23 && m.r23 <= m.vh && m.top <= 40 && m.sx <= m.vw && m.oneRow, '6. ' + lay[lay.length - 1]);
    if (w === 1280 && scheme === 'dark') await p2.screenshot({ path: path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'hc27_1280_dark.png') });
    await c2.close(); }
  const ver = await pg.evaluate(() => document.getElementById('ver').textContent);
  ok(/^v(2[7-9]|[3-9][0-9])/.test(ver), 'header ' + ver); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
