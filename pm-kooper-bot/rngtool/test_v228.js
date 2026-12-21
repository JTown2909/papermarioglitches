/* v228 (console 2026-12-03 16:22, Normal Boots Goombario Phase 2 T2: no lock; the read's own replay locks 2be9a1f3 at 5518, 3.7x): stage 1
 * of the Final Bowser search starts 0.7 s into the rays (chgEarly) on the pictures in by then; placed before the rest came, its hypotheses
 * missed the seed (best 1317, 1.0x). An early search that does not lock is searched again on the full maps. __chgEarlyCut replays the
 * live timing. usage: PAGE=... node test_v228.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1622_nbp2t2.json'), 'utf8'));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, FX.settings);
  await p.goto('file://' + PAGE);
  ok(await p.evaluate(() => window.__tot.VERSION) >= 'v228', 'page version v228+');
  const run = cut => p.evaluate(async ([cap, cut]) => { const T = window.__tot; T.setStep(cap.step); window.__chgEarlyCut = cut;
    const r = await T.chgReplay(cap, { maxAlts: 0, fb2: true }); window.__chgEarlyCut = null; return { state: r.state, seed: r.best && r.best.seed, sc: r.best && r.best.score, redo: r.info && r.info.earlyRedo }; }, [FX.cap, cut]);
  const a = await run(717); console.log('     ' + JSON.stringify(a));
  ok(a.state === 'locked' && a.seed === '2be9a1f3', 'stage 1 on the first 0.7 s of pictures (as live): the full re-search locks 2be9a1f3');
  ok(!a.redo || (a.redo.locked && a.redo.early < 2000), 'v235: the larger stage 1 can lock the early search alone; else the re-search locks (' + JSON.stringify(a.redo) + ')');
  const c = await run(null); ok(c.state === 'locked' && c.seed === '2be9a1f3' && !c.redo, 'stage 1 on all the pictures locks at once, no re-search (' + JSON.stringify(c) + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
