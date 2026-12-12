/* v268 (README v268): console 2026-12-12 14:31 on v267 ("insane to lose it to a 3 cap lol"), then the runner: "i think the page still lags too
 * much and also is incorrect when evaluating my input, at times".
 * 0. 14:31's T7: the plan 988 (pbD 1, 2 frames, 69% with the spread, 99.99% perfect press) chosen by the v266 look-ahead (horizon set, never
 *    in play); the press read across a 200 ms picture gap at its middle, -0.57 "works" (the video: the screen closed 83 ms before the page saw
 *    it, about -0.06); 3 bounces. The T6 lock: the carried narrow pick 0a027d37 (3864, its runner-up test passed only on the +1 placement at
 *    2252, then moved back to 0).
 * 1. A press read across a picture gap is "uncertain" when the window's table turns within half the gap of the read.
 * 2. A bolt read finished within FBB_QUIET_PRE / POST of a plan's press is held and read after it (same step), dropped if the route moved.
 * 3. Synthetic load: a 300 ms bolt read (the logs' "longTask after boltOnset": 105-571 ms) landing 0.5 s before a press: the page's frame gaps
 *    in the press window, v267 against v268.
 * usage: node test_v268_ub.js [14:34 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/00342ec8-ChargeTime-v267-2026-12-12_14-34-09.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const newPage = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, (Lg && Lg.settings) || { prof: 'endgame', boots: 'ultra' }); await p.goto('file://' + PAGE); return p; };
  const p = await newPage(), ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v268', 'page v268+');

  // ---- 0. the log
  if (Lg) { const E = Lg.events, f = (k, pr) => E.find(e => e.ev === k && (!pr || pr(e))), fa = (k, pr) => E.filter(e => e.ev === k && (!pr || pr(e)));
    const pl = fa('fb2PlanT7').pop(), pr = f('press', e => e.prof === 'fb2'), un = f('pressReadUncertain', e => e.t > 192000), hz = f('fb2T7Horizon');
    ok(pl.d === 988 && pl.win === 2 && pl.pbD === 1 && Math.abs(pl.p7 - 0.69) < 0.001 && pl.pp7 > 0.9999 && hz && hz.at === 988 && !f('fb2T7HorizonKept') && !f('fb2T7HorizonOff'),
      '0. T7: 988 (pbD 1, 2 frames, ' + Math.round(100 * pl.p7) + '% with the spread, ' + (100 * pl.pp7).toFixed(2) + '% perfect), the v266 horizon set at it, never in play');
    ok(pr.err === -0.57 && pr.works && un && un.gapMs === 200 && un.at === 192596, '0. the press read across a ' + un.gapMs + ' ms gap at its middle: ' + pr.err + ' "works" (the video: the close at 192513, about -0.06); 3 bounces');
    const ns = f('chargeNarrowShift', e => e.t > 160000), bs = f('chargeNarrowBestShift'), lk = d0 => Lg.chargeCaptures.find(c => c.prof === 'fb2').result;
    ok(ns.d === 1 && ns.best === 2252 && bs.to === 0 && lk().seed === '0a027d37' && lk().score === 3864 && lk().ratio === 1.8, '0. T6\'s lock 0a027d37 (3864; the runner-up test passed on +1 at ' + ns.best + ', then back to 0)');
    const lt = fa('longTask'), bo = lt.filter(e => e.after === 'boltOnset');
    ok(lt.length === 14 && bo.length >= 4, '0. ' + lt.length + ' long tasks, ' + bo.length + ' right after a bolt onset (' + bo.map(e => e.ms).join(', ') + ' ms)'); }

  // ---- 1. the press judge across a gap
  const judge = async (gap, firm, c, wide) => JSON.parse(await ev(`(() => { window.__pressGapFirm = ${firm ? 'true' : 'undefined'}; const tab = new Array(40).fill(0); tab[17] = 1; tab[18] = 1; if (${wide ? 'true' : 'false'}) { tab[16] = 1; tab[19] = 1; }     // the window 987-988 (986-989 wide; first 970)
      const P = { tab, first: 970, target: 988, rate: 33.43, w: { start: 987, end: 988, length: 2 } };
      V.closeUnc = ${gap ? `{ at: performance.now(), t: performance.now(), gap: ${gap}, src: 'bg', srcOn: 'vfc' }` : 'null'};
      const w = pressShow(P, ${c}, 'test'); const r = { works: w, edge: st.pressShow.edge, unc: st.pressShow.unc || null }; V.closeUnc = null; window.__pressGapFirm = undefined; st.pressShow = null; return JSON.stringify(r); })()`));
  const a = await judge(200, false, 987.43), a0 = await judge(200, true, 987.43), n = await judge(0, false, 987.43), s = await judge(60, false, 987.9, true);
  ok(a.unc && a.edge && a.unc.lo < 986 && a.unc.hi > 989, '1. 14:31 T7 (-0.57 across 200 ms): uncertain ' + JSON.stringify(a.unc));
  ok(a0.works && !a0.unc && !a0.edge, '1. v267 (__pressGapFirm): "works" as live');
  ok(n.works && !n.unc && !n.edge, '1. no gap: works');
  ok(s.works && !s.unc, '1. a 60 ms gap with the whole range inside a 4-frame window: works (' + JSON.stringify(s) + ')');

  // ---- 2. a bolt read near a press is held, read after it on the same step, dropped if the route moved
  const hold = async (moveStep) => JSON.parse(await ev(`(() => { const now = performance.now(), got = []; const r0 = fbbRead, ck0 = fbbClock, cm0 = fbbCamMoving, on0 = fbbOnset; fbbOnset = () => false;
      fbbRead = C => got.push(C.kind); fbbClock = () => ({ k: 'fb14', F: 100 }); fbbCamMoving = () => false; const s0 = routeStep;
      st.plan = { prof: 'fb14', fb14: 2, target: 900, tPress: now + 800, tMade: now - 2000, tab: [1], first: 900, rate: 33.43, tLast: now, w: { start: 900, end: 900, length: 1 } };
      FBB.col = { kind: 'sky', k: 'fb14', Fon: 95, ton: now, base: null, pics: [{ F: 96 }, { F: 97 }, { F: 98 }, { F: 99 }], bt: false }; const g0 = fbbGrab; fbbGrab = () => new Uint8Array(4);
      try { fbbFrame(now, true); const held = !!FBB.defer && !got.length; st.plan = null; if (${moveStep ? 'true' : 'false'}) routeStep = s0 + 1; fbbFrame(now + 2000, true); routeStep = s0;
        return JSON.stringify({ held, got: got.slice(), left: !!FBB.defer, log: SLOG.slice(-3).map(e => e.ev) }); }
      finally { fbbRead = r0; fbbClock = ck0; fbbCamMoving = cm0; fbbGrab = g0; fbbOnset = on0; FBB.defer = null; FBB.col = null; } })()`));
  const h1 = await hold(false), h2 = await hold(true);
  ok(h1.held && h1.got.join() === 'sky' && !h1.left, '2. held at the press, read after it on the same step: ' + JSON.stringify(h1));
  ok(h2.held && !h2.got.length && h2.log.includes('boltReadDrop'), '2. the press moved the route: dropped (' + h2.log.join(', ') + ')');

  // ---- 3. synthetic load: a 300 ms bolt read 0.5 s before a press; the longest gap between animation frames in the press window
  const load = async (quiet) => { const q = await newPage(); const r = await q.evaluate(async (quiet) => { const ev = window.__tot.v111.ev; if (!quiet) window.__boltNoQuiet = true;
      ev(`(() => { window.__busyRead = C => { const t = performance.now(); while (performance.now() - t < 300) {} }; fbbRead = window.__busyRead; fbbClock = () => ({ k: 'fb14', F: 100 }); fbbCamMoving = () => false; fbbGrab = () => new Uint8Array(4); fbbOnset = () => false; })()`);
      const now = performance.now(); ev(`st.plan = { prof: 'fb14', fb14: 2, target: 900, tPress: ${now} + 1000, tMade: ${now}, tab: [1], first: 900, rate: 33.43, tLast: ${now}, w: { start: 900, end: 900, length: 1 } }`);
      const T = []; let stop = false; const loop = () => { T.push(performance.now()); if (!stop) requestAnimationFrame(loop); }; requestAnimationFrame(loop);
      await new Promise(r => setTimeout(r, 500)); ev(`(() => { FBB.col = { kind: 'sky', k: 'fb14', Fon: 95, ton: performance.now(), base: null, pics: [{ F: 96 }, { F: 97 }, { F: 98 }, { F: 99 }], bt: false }; fbbFrame(performance.now(), true); })()`);
      await new Promise(r => setTimeout(r, 1200)); ev('st.plan = null'); await new Promise(r => setTimeout(r, 2000)); ev('fbbFrame(performance.now(), true)'); await new Promise(r => setTimeout(r, 400)); stop = true;
      let gp = 0, gAll = 0; for (let i = 1; i < T.length; i++) { const g = T[i] - T[i - 1]; gAll = Math.max(gAll, g); if (T[i] > now + 400 && T[i - 1] < now + 1900) gp = Math.max(gp, g); } return { pressWin: Math.round(gp), all: Math.round(gAll) }; }, quiet); await q.close(); return r; };
  const o = await load(false), w = await load(true);
  ok(o.pressWin >= 280 && w.pressWin < 120 && w.all >= 280, '3. the longest frame gap in the press window: v267 ' + o.pressWin + ' ms, v268 ' + w.pressWin + ' ms (the read ran after the press: longest gap ' + w.all + ' ms then)');
  ok(!errs.length, 'no page errors ' + errs.join(' | ').slice(0, 300));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
