/* v245 (console 12-05 10:21): (1) Bowser's T4 Fire Breath KO'd Mario (the Life Shroom revived him) and the page read no hit: the HP watch
 * stopped when the route moved to T5's step at T4's confirm. Now it reads T4's hit on that step. (2) T4 planned 100% on states that all
 * chose the wave; Bowser breathed fire: fire on T4 sets the route off and drops the carry (the T6 bases were those wrong states).
 * usage: node test_v245.js [page] */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v245', 'page version v245');
  const r1 = JSON.parse(await E(`(() => { const T = window.__tot, X = window.__fb14; X.reset();
    const i5 = T.RT().findIndex(s => s.fb5); T.setStep(i5);
    FB14.on = true; FB14.t0 = 0; FB14.states = [fbNew({ s: 1, nc: 9999, f: 100, c: new Uint8Array(20), ph: [0, 0], l: 0, w: 1 })];
    FB14.pT = { 1: 1000, 2: 2000, 3: 3000, 4: 10000 }; FB14.hpw = { seen10: true, tenRun: 0, blankRun: 0, ok: {}, done: { 1: 'miss', 2: 'miss', 3: 'miss' } };
    JRT.bar.since = 1; let v = 1; window.__jrTensTest = () => v;
    for (let t = 12100; t < 12400; t += 16.7) X.hpWatch(t, true); const before = FB14.hit;
    v = 0; for (let t = 12400; t < 12800; t += 16.7) X.hpWatch(t, true);
    delete window.__jrTensTest; return JSON.stringify({ before, hit: FB14.hit, off: FB14.routeOff || null, log: X.slogTail(20).filter(e => e.ev === 'fb14Hit') }); })()`));
  ok(r1.before == null && r1.hit === 4 && /T4 attack hit/.test(r1.off) && r1.log.length === 1, '1. on T5\'s step the watch reads T4\'s hit: ' + r1.off);
  const r2 = JSON.parse(await E(`(() => { const X = window.__fb14; X.reset();
    FB14.on = true; FB14.t0 = 0; const mk = a => { const S = fbNew({ s: 1, nc: 9999, f: 100, c: new Uint8Array(20), ph: [0, 0], l: 0, w: 0.5 }); S.out = { 4: { atk: a } }; return S; };
    FB14.states = [mk('wave'), mk('wave')]; FB14.pT = { 4: 1000 }; FB14.atk = {}; FB14.atkW = { 4: { seen: 600, run: 0, best: 100, mx: 0.6, cs: [], minC: null } };
    X.v100.atkDecide(4); const L = X.slogTail(10).filter(e => e.ev === 'fb14T4NotWave');
    const a = { off: FB14.routeOff || null, on: FB14.on, n: FB14.states.length, L };
    X.reset(); FB14.on = true; FB14.t0 = 0; FB14.states = [mk('wave')]; FB14.pT = { 4: 1000 }; FB14.atk = {}; FB14.atkW = { 4: { seen: 600, run: 0, best: 0, mx: 0.01, cs: [], minC: null } };
    X.v100.atkDecide(4); a.waveOff = FB14.routeOff || null; a.waveOn = FB14.on; return JSON.stringify(a); })()`));
  ok(/not the wave/.test(r2.off) && !r2.on && r2.n === 0 && r2.L.length === 1 && r2.L[0].waveShare === 1, '2. fire on T4 with every state on the wave: route off, carry dropped (' + r2.off + ')');
  ok(r2.waveOff == null && r2.waveOn, '2. no fire on T4 (the wave): nothing changes');
  const r3 = JSON.parse(await E(`JSON.stringify({ src: String(fb2PlanT7).includes('FB2_T7_LATER') && (String(fb2PlanT7).includes("'safe3', L)") || String(fb2PlanT7).includes("'safe3', Lc)"))     /* v266: Lc, the look-ahead up to the later pick's horizon */, good: FB2_T7_GOOD, later: FB2_T7_LATER, fix: String(fb14Lock).includes('fb14FreshOnFix') })`));
  ok(r3.src && r3.good === 0.8 && r3.later === 600, '3. T7: under ' + r3.good + ' with the press spread in the next seconds, ' + r3.later + ' frames more are looked at (ppPick later)');
  ok(r3.fix, '4. fresh fits added to a carry whose clock fix moved the Charge are built on the fixed frame');
  // (5) the 10:26 T1 read (no lock live; the centre +0.5 locks 71c9bd58, T2's seed 1318 numbers on): now the 2nd re-read
  const LG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/9715bd93-pm-rng-log-2026-12-05_10-26-16.json';
  if (require('fs').existsSync(LG)) { const Lg = JSON.parse(require('fs').readFileSync(LG, 'utf8')), cap = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T1');
    const r5 = await p.evaluate(async ({ cap }) => { const T = window.__tot, X = window.__fb14; X.reset(); T.setStep(T.RT().findIndex(x => x.fb14 === 1 && x.fb14role === 'charge'));
      const rr = await T.chgReplay(cap, { fb14: true, maxAlts: 2 }); return { state: rr.state, seed: rr.seed || (rr.best && rr.best.seed) || null, alts: (rr.attempts || []).map(a => a.shift != null && a.shift !== 0 ? 'shift ' + a.shift : a.cen ? 'cen ' + a.cen : 'base') }; }, { cap });
    ok(r5.state === 'locked', '5. 10:26 T1 read, 2 re-reads: ' + r5.state + ' ' + (r5.seed || '') + ' ' + JSON.stringify(r5.alts));
  } else console.log('(5 skipped: the 10:26 log is not here)');
  const r6 = await E(`String(chgRetryTime).includes('CHG_FB1_LATE') && CHG_FB1_LATE === 16000`);
  ok(r6 === true, '6. T1 re-reads go on to 16 s after the rays once Cloud Nine is confirmed (a late T1 lock carries into T2)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : ''));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
