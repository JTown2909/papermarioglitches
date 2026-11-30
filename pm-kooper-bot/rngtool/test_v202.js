/* v202: (a) Duplighosts -> Jr. Troopa T1 (console 11-30 18:57, fixtures/console_v202_jr.json): from the Duplighosts' bca00c3c 69.32 s before, the
 * gaps' window (~330 seeds, 36.6 a second + 1076) locks 6db10c65 (3625 steps) in a fraction of the full search's time; (b) from a wrong seed it
 * does not lock and the full search does; (c) the waypoints survive a reload (localStorage tot-gapf-last, on the wall clock), stale ones
 * (10 min) do not. usage: PAGE=... node test_v202.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2], cap = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_v202_jr.json'), 'utf8')).cap;
(async () => {
  const b = await chromium.launch(); const errs = [];
  const run = async o => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    const r = await p.evaluate(async ([cap, o]) => { const r = await window.__tot.chgReplay(cap, Object.assign({ maxAlts: 0 }, o)); return { state: r.state, seed: r.best && r.best.seed, steps: r.best && r.best.stream && r.best.stream.steps, gapf: r.info && r.info.gapf, ms: r.ms }; }, [cap, o]); await p.close(); return r; };
  const a = await run({ gap: { kind: 'dj', seed: 'bca00c3c', sec: 69.32 } }), b2 = await run({ gap: { kind: 'dj', seed: 'e6fa2e08', sec: 69.32 } });
  console.log('     ' + JSON.stringify([a, b2.state, b2.seed, b2.gapf]));
  ok(a.state === 'locked' && a.seed === '6db10c65' && a.steps === 3625 && !a.gapf[0].wide && a.gapf[0].seeds < 500, '(a) Jr. Troopa T1: the gaps\' window after the Duplighosts locks 6db10c65, 3625 steps on');
  ok(b2.state === 'locked' && b2.seed === '6db10c65' && b2.gapf[0].locked === false, '(b) from a wrong seed the window does not lock, the full search does');
  const ctx = await b.newContext(), p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
  await p.evaluate(() => window.__tot.v111.ev(`(() => { const rp = CHG.replay; CHG.replay = null; GAPF.dup = GAPF.jr = GAPF.hw = GAPF.p1 = null; gapfNote('dup', 0xbca00c3c, performance.now() - 30000); CHG.replay = rp; })()`));
  await p.reload();
  const c = await p.evaluate(() => window.__tot.v111.ev(`(() => { const rp = CHG.replay; CHG.replay = null; const W = gapfFrom('jr', performance.now()); CHG.replay = rp; return W; })()`));
  await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('tot-gapf-last')); o.dup.wall -= 700000; localStorage.setItem('tot-gapf-last', JSON.stringify(o)); }); await p.reload();
  const d = await p.evaluate(() => window.__tot.v111.ev(`(() => { const rp = CHG.replay; CHG.replay = null; const W = gapfFrom('jr', performance.now()); CHG.replay = rp; return W; })()`));
  console.log('     ' + JSON.stringify([c, d]));
  ok(c && c.kind === 'dj' && c.seed === 0xbca00c3c && Math.abs(c.sec - 30) < 2, '(c) after a reload Jr. Troopa T1 still searches from the Duplighosts\' lock (~30 s)');
  ok(d === null, '(c) a waypoint over 10 minutes old is not used');
  await p.evaluate(() => localStorage.setItem('tot-p1-stream', JSON.stringify({ seed: 0x463c77a8, wall: Date.now() - 200000 }))); await p.reload();
  const f = await p.evaluate(() => window.__tot.v111.ev(`(() => { const W = fbStreamWin(); return W && { seed: (W.seed >>> 0).toString(16), how: W.how, ageS: Math.round((performance.now() - W.tt) / 1000) }; })()`));
  console.log('     ' + JSON.stringify(f));
  ok(f && f.seed === '463c77a8' && f.how === 'p1' && Math.abs(f.ageS - 200) <= 2, '(d) after a reload Phase 2 T1 still searches from Phase 1\'s seed (200 s)');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
