/* v199: console 11-30 18:57 Phase 2 T1 (a real run, 228.8 s after Phase 1's lock, true seed 3256b962 22318 steps on). The gap-history
 * window (fbHistCands) is capped at FBH_MAXC seeds; over it, v198 kept the ranges with the most gaps behind them, so the many short
 * Phase 2 gaps pushed out the Phase 1 -> Phase 2 range and the lock came 9 s after the Charge. Now each gap weighs by how close its
 * length is to this one's, and the built-in list alone locks 3256b962 in the window. fixtures/console_v199.json. usage: PAGE=... node test_v199.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); await p.goto('file://' + PAGE);
  const cap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_v199.json'), 'utf8')).cap;
  const r = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fb14: true, stream: '463c77a8', streamHi: 31933, streamHow: 'p1', histSec: 228.78, lateStream: true, histFirst: true });     // v251: the window's own check (live, the full search goes first)
    const s = r.info && r.info.stream; return { state: r.state, seed: r.best && r.best.seed, hist: !!(s && s.histWin && s.histWin.locked), seeds: s && s.histWin && s.histWin.seeds }; }, cap);
  console.log('     ' + JSON.stringify(r));
  ok(r.state === 'locked' && r.seed === '3256b962' && r.hist, 'the built-in gap list: the history window locks 3256b962');
  ok(r.seeds <= 1200, 'the window stays within FBH_MAXC');
  const r2 = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fb14: true, stream: '463c77a8', streamHi: 31933, streamHow: 'p1', histSec: 228.78, lateStream: true }); return { state: r.state, seed: r.best && r.best.seed }; }, cap);
  ok(r2.state === 'locked' && r2.seed === '3256b962', 'v251 order (the full search first): locks 3256b962 ' + JSON.stringify(r2));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
