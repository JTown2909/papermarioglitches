/* High Caps, Final Bowser phase 2 strat "T2 Super Charge + Do Nothing, T3 Power Bounce" (high_caps/hc_fb2sc.js):
 *  1. the carry, exact: from each emulator turn's seed at the rays' end (fixtures/hc_fb2sc_turns.json, high_caps/fb2sc/sc_t3_log.py),
 *     the Do Nothing on its frame, Bowser's turn 2 to the T3 menu (dodges, unguarded hits, KOs and the Life Shroom), the menu idle to
 *     the target A: the seed on the target-A frame and the bounce count equal the emulator's; first-hit damage 2 (Normal Boots +
 *     Super Charge on defence 2);
 *  2. the tracker with the Do Nothing frame unknown: the coin's shines (draw + 0..3 frames, the bar hidden through the Super Charge)
 *     on the true lock state plus 30 decoys (other seeds, the wrong lightning phase) find the true turn-3 state: its share of the
 *     states on the target A's frame, and the planned frame's count on the truth;
 *  3. the built page (high_caps_standalone.html): the Phase 2 read select (Super Charge default), the lock hook's clock and states.
 * usage: [QUICK=1 | ONLY=i,j] node test_high_caps_fb2sc.js   (v338: all 13 turns by default, ~2.5 min) */
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SC = require('./high_caps/hc_fb2sc.js'), NBG = require('./charge_live/nbg_model.js'), R = require('./pmrng_core.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hc_fb2sc_turns.json'), 'utf8')).runs;
// 1. exact carry
for (const r of FX) {
  const st = { s: r.s61, nc: r.nc, ph: r.ph, f0: 61 };
  const out = SC.carry(st, r.G, { hp: r.hp0, vars: Object.assign(R.fbnbVars(2), { sinceSlam: 0 }) });
  const hit = out.find(c => { const S = { s: c.S.s, nc: c.S.nc }; for (let F = c.f; F < r.D; F++) SC.idle(S, F, r.ph); return S.s === r.sD && c.f === r.menu; });
  const b = hit ? (() => { const S = { s: hit.S.s, nc: hit.S.nc }; for (let F = hit.f; F < r.D; F++) SC.idle(S, F, r.ph); return SC.bounces(S, r.D, r.ph, hit.dmg0, Infinity); })() : null;
  ok(hit && b === r.hits && hit.dmg0 === r.dmg[0], r.name + ': carried to the target A (' + (hit ? hit.atk + (hit.ko ? ' KO' : hit.cc != null && hit.cc < 30 ? ' dodged' : ' hit') : 'none') + '), ' + b + ' bounces (emulator ' + r.hits + ', damage ' + r.dmg.join(',') + ')');
}
// 2. the tracker
let rnd = 12345; const rand = () => { rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0; return rnd / 4294967296; };
let shareSum = 0, nOk = 0, nRun = 0;
// v338: all 13 turns by default (the check below is the README's "12 / 13 reach 80%"; v39's default 4 held the one known miss, h_2468ace0,
// so 3 / 4 failed it every run), and each turn's draws seeded from its own index (they ran on from the previous turn's: ONLY= gave other results)
const PICK = process.env.ONLY ? process.env.ONLY.split(',') : process.env.QUICK ? ['0', '2', '9', '10'] : null;     // (~11 s a turn; QUICK=1: v39's 4)
for (const [ri, r] of FX.map((x, i) => [i, x]).filter(([i]) => !PICK || PICK.includes(String(i)))) {
  rnd = (12345 + 7919 * ri) >>> 0;
  const hyps = [{ s: r.s61, nc: r.nc, ph: r.ph, w: 1 }];
  for (let i = 0; i < 20; i++) hyps.push({ s: (rand() * 4294967296) >>> 0, nc: r.nc + (i % 2) * 24, ph: r.ph, w: 1 });
  // the lightning phases the lock leaves open (as the page's: the 130 phase on the 220's 5-frame grid, the 220 phase from its bolts)
  for (let i = 0; i < 10; i++) hyps.push({ s: r.s61, nc: r.nc, ph: [(r.ph[0] + 5 * (i + 1)) % 130, r.ph[1]], w: 0.5 });
  for (let i = 0; i < 30; i++) hyps.push({ s: r.s61, nc: r.nc, ph: [(r.ph[0] + 10 * i) % 130, (r.ph[1] + 70 + 10 * i) % 220], w: 1 });
  // the true turn-3 state on frame D (the carry above), idled on: the runner held on the target screen, the coin seen
  const tk = SC.carry({ s: r.s61, nc: r.nc, ph: r.ph, f0: 61 }, r.G, { hp: r.hp0, vars: Object.assign(R.fbnbVars(2), { sinceSlam: 0 }) }).find(c => c.f === r.menu);
  const TS = { s: tk.S.s, nc: tk.S.nc }; for (let F = tk.f; F < r.D; F++) SC.idle(TS, F, r.ph);
  const coins = r.coins.filter(([F]) => F < r.D); { const S = { s: TS.s, nc: TS.nc }; for (let F = r.D; F < r.D + 900; F++) { const c = SC.idle(S, F, r.ph); if (c !== null) coins.push([F, c ? 1 : 0]); } }
  const taps = coins.filter(([F, sh]) => sh).map(([F]) => F + Math.floor(rand() * 4));
  const T = SC.Tracker(hyps, { ncAll: true, keep: +process.env.KEEP || undefined, hmax: +process.env.HMAX || undefined, bfMax: +process.env.BFMAX || undefined }), hidTo = r.pmenu + 6;
  const vis = f => !(f + 10 >= 0 && f + 2 <= hidTo), near = f => taps.some(d => d - f >= SC.TOL[0] && d - f <= SC.TOL[1]);
  const boltsAll = []; for (let F = -150; F < r.D + 900; F++) if ([18, 78, 88, 178].includes(((F + r.ph[1]) % 220 + 220) % 220)) boltsAll.push(F + 3 + Math.floor(rand() * 4));     // seen 3-6 frames after their draw
  const share = Fq => { const st = SC.states(T, Fq), Z = { s: TS.s, nc: TS.nc }; let wt = 0; for (let k = r.D; k < Fq; k++) SC.idle(Z, k, r.ph);
    for (const o of st.S) { const S = { s: o.s, nc: o.nc }; for (let k = o.f0; k < Fq; k++) SC.idle(S, k, o.ph); if (S.s === Z.s && S.nc === Z.nc) wt += o.w; } return { wt, n: st.S.length, st, Fq }; };
  const t1 = Date.now(); let F = 61, atD = null, sure = null;
  for (; F <= r.D + 900 - 20; F += 5) { SC.advance(T, F, F - 14, { vis, near, bolts: boltsAll.filter(b => b <= F), taps: taps.filter(d => d <= F - 6) }); if (F >= r.D && atD == null) atD = share(F); if (F >= r.D && (F - 61) % 30 === 0) { const s = share(F); if (s.wt >= 0.8) { sure = { F, s }; break; } } }
  const ms = Date.now() - t1; if (sure) nOk++; shareSum += atD ? atD.wt : 0;
  // the plan on the states then: the frame in the next 10 s with the most weight on 5+ bounces, its count on the truth
  let plan = null; if (sure) { const st = sure.s.st, from = sure.F + 30; const rows = st.S.map(o => { const S = { s: o.s, nc: o.nc }; for (let k = o.f0; k < from; k++) SC.idle(S, k, o.ph); return { S, w: o.w }; });
    for (let d = from; d < from + 300; d++) { let p = 0; for (const x of rows) { if (SC.bounces(x.S, d, r.ph, 2, Infinity) >= 5) p += x.w; SC.idle(x.S, d, r.ph); } if (!plan || p > plan.p) plan = { d, p }; }
    const S = { s: TS.s, nc: TS.nc }; for (let k = r.D; k < plan.d; k++) SC.idle(S, k, r.ph); plan.truth = SC.bounces(S, plan.d, r.ph, 2, Infinity); }
  nRun++; (sure ? ok : (c, m) => console.log('note ' + m))(!sure || plan.truth >= 5 === plan.p >= 0.5, r.name + ': on the target A frame the true state had ' + (100 * (atD ? atD.wt : 0)).toFixed(0) + '% of ' + (atD ? atD.n : 0) + ' states; 80%+ after ' + (sure ? ((sure.F - r.D) / 30).toFixed(1) + ' s more on the target screen' : 'never') + (plan ? '; plan d ' + plan.d + ' 5+ at ' + (100 * plan.p).toFixed(0) + '%, the truth there ' + plan.truth : '') + ' (' + ms + ' ms, ' + T.spawned + ' spawned, ' + T.merged + ' merged)');
}
ok(nOk >= 0.8 * nRun, 'mean true share on the target A frame ' + (shareSum / Math.max(1, nRun)).toFixed(2) + ', ' + nOk + ' of ' + nRun + ' runs reached 80% (at least 80% of the runs must)');
// 3. the built page
const built = process.env.HC || path.join(     // v338: HC= (PAGE is the ChargeTime page in run_suite.sh)
  process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
if (fs.existsSync(built)) {
  const h = fs.readFileSync(built, 'utf8');
  ok(h.includes('hc_fb2sc') || h.includes('__hcSc'), 'built page has the Super Charge strat read');
  ok(h.includes('fb2Lock = function (res)'), 'built page hooks the fb2 lock');
  const tt = path.join(__dirname, 'timeout_timer.html'); if (fs.existsSync(tt)) ok(!fs.readFileSync(tt, 'utf8').includes('__hcSc'), 'the Charge Timer page has none of it');
} else console.log('skip page checks (no build at ' + built + ')');
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
