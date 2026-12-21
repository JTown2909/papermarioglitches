/* v195: Phase 2 T1 on Phase 1's stream. (a) console 11-29 14:39 (a real run, 227 s after Phase 1's lock): the gap-history window now pads
 * 0.6 step a second (40 missed the true seed by 52 steps), so it locks 7835293f there; (b) console 11-29 17:08 (a teleport to Phase 2, 116 s):
 * no history gap fits, so the full search goes next (v188 searched the whole 17308-step window first: 7.8 s, T1 locked 10 s after its Charge)
 * and locks 327097a0. fixtures/console_v195_a.json / _b.json. usage: PAGE=... node test_v195.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const run = async (b, fx, o) => { const p = await b.newPage(); await p.goto('file://' + PAGE); const cap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', fx), 'utf8')).cap;
  const t0 = Date.now(); const r = await p.evaluate(async ([cap, o]) => { const r = await window.__tot.chgReplay(cap, Object.assign({ maxAlts: 0, fb14: true }, o)); return { state: r.state, seed: r.best && r.best.seed, hist: !!(r.info && r.info.stream && r.info.stream.histWin && r.info.stream.histWin.locked), histOnly: !!(r.info && r.info.stream && r.info.stream.histOnly) }; }, [cap, o]);
  r.ms = Date.now() - t0; await p.close(); return r; };
(async () => {
  const b = await chromium.launch();
  const a = await run(b, 'console_v195_a.json', { stream: '854dba64', streamHi: 34000, streamHow: 'p1', hist: [[22381, 230.4]], histSec: 227.05, lateStream: true });
  console.log('     ' + JSON.stringify(a)); ok(a.state === 'locked' && a.seed === '7835293f' && a.hist, '(a) the real run: the history window locks 7835293f');
  const c = await run(b, 'console_v195_b.json', { stream: 'd34a853a', streamHi: 17308, streamHow: 'p1', hist: [[22381, 230.4], [23480, 246.02]], histSec: 116.4, lateStream: true });
  console.log('     ' + JSON.stringify(c)); ok(c.state === 'locked' && c.seed === '327097a0' && !c.hist, '(b) the teleport: no history gap fits, the full search locks 327097a0 (v251: the full search first; the whole window not first)');
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
