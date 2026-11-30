/* v201: the fight-to-fight gaps (charge_live.js gapf*). console 11-30 18:57 (fixtures/console_v201_hw.json / _p1.json): (a) Hallway T1 from Jr.
 * Troopa's last lock 1777da2f, 143.1 s before: the full search does not lock its first read; the wide window (~7000 seeds, 0.2 s) locks 5f16b23b
 * (5988 steps); (b) from a wrong seed: no lock; (c) Phase 1 from Hallway T1's 5f16b23b, 170.12 s: the gaps' window (~360 seeds) locks 463c77a8
 * (7329 steps); (d) from a wrong seed the window does not lock and the full search still does; (e) gapfFrom / gapfNote: the waypoints.
 * usage: PAGE=... node test_v201.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2], fx = n => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', n), 'utf8')).cap;
(async () => {
  const b = await chromium.launch(); const errs = [];
  const run = async (cap, o) => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    const r = await p.evaluate(async ([cap, o]) => { const r = await window.__tot.chgReplay(cap, Object.assign({ maxAlts: 0 }, o)); return { state: r.state, seed: r.best && r.best.seed, steps: r.best && r.best.stream && r.best.stream.steps, gapf: r.info && r.info.gapf }; }, [cap, o]); await p.close(); return r; };
  const hw = fx('console_v201_hw.json'), p1 = fx('console_v201_p1.json');
  const a0 = await run(hw, {}), a = await run(hw, { gap: { kind: 'jh', seed: '1777da2f', sec: 143.1 } }), a2 = await run(hw, { gap: { kind: 'jh', seed: '4d2d4d1b', sec: 143.1 } });
  console.log('     ' + JSON.stringify([a0.state, a, a2.state]));
  ok(a0.state === 'nolock', '(a) without the gap the first read does not lock');
  ok(a.state === 'locked' && a.seed === '5f16b23b' && a.steps === 5988 && a.gapf[0].wide, '(a) the wide window after Jr. Troopa locks 5f16b23b, 5988 steps on');
  ok(a2.state === 'nolock', '(b) from a wrong seed: no lock');
  const c = await run(p1, { fbp1: true, gap: { kind: 'hp', seed: '5f16b23b', sec: 170.12 } }), d = await run(p1, { fbp1: true, gap: { kind: 'hp', seed: '05437f0f', sec: 170.12 } });
  console.log('     ' + JSON.stringify([c, d.state, d.seed, d.gapf]));
  ok(c.state === 'locked' && c.seed === '463c77a8' && c.steps === 7329 && !c.gapf[0].wide && c.gapf[0].seeds < 600, '(c) Phase 1: the gaps\' window after Hallway T1 locks 463c77a8, 7329 steps on');
  ok(d.state === 'locked' && d.seed === '463c77a8' && d.gapf[0].locked === false, '(d) from a wrong seed the window does not lock, the full search does');
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
  const e = await p.evaluate(() => window.__tot.v111.ev(`(() => { const o = {}; const rp = CHG.replay; CHG.replay = null; try { localStorage.removeItem(GAPF_KEY); } catch (x) {}
    GAPF.jr = GAPF.hw = GAPF.p1 = null; gapfNote('jr', 0x1777da2f, 1000); o.hw0 = gapfFrom('hw', 144100); o.p10 = gapfFrom('fbp1', 144100);
    gapfNote('hw', 0x5f16b23b, 144100); o.learned = gapfLoad().jh; o.hw1 = gapfFrom('hw', 150000); o.p1 = gapfFrom('fbp1', 314220);
    gapfNote('hw', 0x12345678, 170000); o.kept = GAPF.hw.seed.toString(16); o.r = gapfRanges('hp', 170.12).map(r => r.slice(0, 2)); CHG.replay = rp; return o; })()`));
  console.log('     ' + JSON.stringify(e));
  ok(e.hw0 && e.hw0.kind === 'jh' && Math.abs(e.hw0.sec - 143.1) < 0.01 && !e.p10, '(e) after a Jr. Troopa lock: Hallway T1 searches from it, Phase 1 does not');
  ok(e.learned && e.learned.length === 1 && e.learned[0][0] === 5988, '(e) the Hallway lock learns its gap (5988 steps)');
  ok(!e.hw1 && e.p1 && e.p1.kind === 'hp' && Math.abs(e.p1.sec - 170.12) < 0.01, '(e) after it: no second Hallway search; Phase 1 searches from Hallway T1');
  ok(e.kept === '5f16b23b', '(e) a later Hallway Charge does not replace T1\'s waypoint');
  ok(e.r.some(([lo, hi]) => lo <= 7329 && hi >= 7329), '(e) the Phase 1 window holds 7329');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
