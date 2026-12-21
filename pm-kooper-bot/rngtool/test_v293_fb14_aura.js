/* v293 (charge_live/README.md v293): Final Bowser phase 2 T1-T4, console 12-13 15:27 (log 9b38104f on v290; fixtures/console_1213_1527_fb14.json.gz:
 * the T1 / T2 / T4 Charge captures, the replay's events, and the seed watch's reads, video 490-600 s, video = log - 52.6 s).
 * Live: T1-T3 planned and Bowser's three Fire Breaths missed, T4's lock 0fe2d5ed was right (on the watch), yet the T4 states that fit the
 * coin had other attacks than the Fire Breaths, the fire ones fit badly (doubt 0.92-1), fb14AllOut at h 2602: no T4 plan.
 *  1. The model against the watch (node, fb14_live.js fbStep): from T1's lock seed on the true aura split 20001110202100201030 (f mod 20), the
 *     lightning phases 86 / 196, the first coin on 14 and the turns as the console played them (Cloud Nine 123, its skip -> AI 420, T2's Charge
 *     639, T2's AI 1058, the Jelly 1283, T3's AI 1579, T4's Charge 1803; page frames, T1's Charge = 0) every seed the watch read to video 585 s
 *     is on the model's stream in order, frame by frame, and T1-T3 come out Fire Breath, missed: the turns' draws (count and frame) hold.
 *  2. The page replay (the log's Charges, confirms, shines, bar hides, spin starts, attacks; the clock the page's own): v293 keeps the true
 *     state from T1's lock through T4 (fb14IsTrueS on the model's seeds), the T3 and T4 plans' windows work on it (T4 at h 2604: a plan).
 *  3. v292 (window.__fb14NoAvs, window.__fb14Early92): no T1 state has the true split, no true state at T4, no T4 plan (as live).
 * usage: PAGE=.../timeout_timer_standalone.html node test_v293_fb14_aura.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_1527_fb14.json.gz'))).toString('utf8'));
const TC = '20001110202100201030', PH = [86, 196];
// 1. the model (fb14_live.js up to fbRun, as the page has it)
const src = fs.readFileSync(path.join(__dirname, 'charge_live', 'fb14_live.js'), 'utf8').split('\n'), end = src.findIndex(l => l.startsWith('function fbRun'));
const X = { window: {}, performance: { now: () => 0 } }; vm.createContext(X);
vm.runInContext(src.slice(0, end + 1).join('\n').replace(/^const /gm, 'var ').replace(/^let /gm, 'var ') + '\nthis.M = { fbStep, fbNew, fbEv, fbClone, fbRun };', X);
const { fbStep, fbNew, fbEv, fbClone } = X.M;
const truth = extra => { const S = fbNew({ s: 0x315809d9, nc: 14, f: 13, c: Uint8Array.from(TC.split('').map(Number)), ph: PH.slice(), l: 0, w: 1 });
  const ev = [{ k: 'chg', f: 13 }, { k: 'chg', f: 16 }, { k: 'ai', f: 420, turn: 1 }, { k: 'chg', f: 652 }, { k: 'chg', f: 655 }, { k: 'ai', f: 1058, turn: 2 }, { k: 'jelly', f: 1401 }, { k: 'ai', f: 1579, turn: 3 }, { k: 'chg', f: 1816 }, { k: 'chg', f: 1819 }];
  for (let i = 200; i < 210; i++) ev.push({ k: 'puff', f: 123 + i }); for (const e of ev.concat(extra || [])) fbEv(S, e); S.mk = 0; return S; };
const seeds = new Array(2800).fill(0); { const S = truth(); while (S.f < 2800) { seeds[S.f] = S.s >>> 0; fbStep(S); } }
{ const pos = new Map(); seeds.forEach((s, f) => { if (f >= 13 && !pos.has(s)) pos.set(s, f); });
  const R = FX.watch.reads.filter(([vf]) => FX.watch.t0 + vf / FX.watch.fps < 585); let i0 = R.findIndex(([, s]) => s === '315809d9'), last = -1, bad = 0, n = 0;
  for (const [, s] of R.slice(i0)) { const f = pos.get(parseInt(s, 16) >>> 0); n++; if (f == null || f < last) bad++; else last = f; }
  ok(i0 >= 0 && bad === 0 && n > 5000, '1. every watch read from T1\'s lock seed to video 585 s (' + n + ') is on the model\'s stream in order (' + bad + ' off)');
  const S = truth(); while (S.f < 1800) fbStep(S);
  ok([1, 2, 3].every(k => S.out[k] && S.out[k].atk === 'fire' && S.out[k].miss), '1. T1-T3 on the model: Fire Breath, missed (' + [1, 2, 3].map(k => S.out[k] && S.out[k].atk + ':' + S.out[k].v).join(' ') + ')'); }
// the frames where T3's / T4's Do Nothing works on the true state (T3: Bowser misses; T4: the wave comes and misses)
const works = (turn, F) => { const S = truth(); if (turn === 3) S.ev = S.ev.filter(e => !(e.k === 'ai' && e.turn === 3) && !(e.k === 'chg' && e.f > 1800)); while (S.f < F - 60) fbStep(S); const T = fbClone(S); T.ev = S.ev.slice(); fbEv(T, { k: 'ai', f: F + 13, turn }); while (T.f < F + 120) fbStep(T); return !!(T.out[turn] && T.out[turn].ok); };
async function replay(b, v292) {
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { const o = performance.now.bind(performance); window.__vt = { on: false, log: 0, real: 0 }; performance.now = () => (window.__vt.on ? window.__vt.log + (o() - window.__vt.real) : o()); window.__setT = t => { window.__vt.on = true; window.__vt.log = t; window.__vt.real = o(); }; });
  await p.goto('file://' + PAGE); const E = s => p.evaluate(x => window.__tot.v111.ev(x), s), T = t => p.evaluate(t => window.__setT(t), t);
  const ev = FX.events, [c1, c2, c4] = FX.captures;
  const feed = { shines: ev.filter(e => e.ev === 'shine' && e.fb).map(e => e.at), hides: ev.filter(e => e.ev === 'barHide').map(e => [e.at - e.upMs, e.at]),
    cph: (() => { const S = []; for (const e of ev.filter(e => e.ev === 'coinPhaseDraws')) for (const s of e.starts) if (s[0] > 551000 && !S.some(x => x[0] === s[0])) S.push([s[0], s[1], s[2], e.t]); return S.sort((a, b) => a[0] - b[0]); })(),
    atk: ev.filter(e => e.ev === 'fb14Attack').map(e => [e.t, e.turn, e.fire, e.cls]), missed: ev.filter(e => e.ev === 'fb14Missed').map(e => [e.t, e.turn]) };
  await E(`(() => { window.__fb14NoAvs = ${v292}; window.__fb14Early92 = ${v292}; window.__fb14seeds = { s: ${JSON.stringify(seeds)}, off: 0 }; window.__fb14.reset(); window.__tot.setStep(16);
    window.__feed = ${JSON.stringify(feed)}; window.__fed = { shine: 0, hide: 0, cph: 0, atk: 0, missed: 0 }; CPH.ev = [];
    window.__feedTo = t => { const F = window.__feed, D = window.__fed;
      while (D.shine < F.shines.length && F.shines[D.shine] <= t) fb14Tap(F.shines[D.shine++]);
      while (D.hide < F.hides.length && F.hides[D.hide][1] <= t) FB14.vis.push(F.hides[D.hide++]);
      FB14.visFrom = D.hide < F.hides.length && F.hides[D.hide][0] <= t ? F.hides[D.hide][0] : null;
      while (D.cph < F.cph.length && F.cph[D.cph][3] <= t) { const [tt, d, s] = F.cph[D.cph++]; CPH.ev.push({ t: tt, b: tt - CPH_FLASH * FRAME, draw: d < 0 ? null : !!d, shine: s < 0 ? null : !!s, c: 0.95 }); }
      while (D.atk < F.atk.length && F.atk[D.atk][0] <= t) { const [, k, fire, cls] = F.atk[D.atk++]; FB14.atk[k] = { fire, cls }; }
      while (D.missed < F.missed.length && F.missed[D.missed][0] <= t) { FB14.missed = FB14.missed || {}; FB14.missed[F.missed[D.missed++][1]] = true; }
      return 1; }; return 1; })()`);
  const at = async (t, src) => { await T(t); await E(`window.__feedTo(${t})`); return src ? E(src) : null; };
  const trueN = `(() => { const h = fb14Horizon(performance.now()); fb14Advance(h); return FB14.states.filter(fb14IsTrueS).length; })()`;
  const plan = `(() => { const h = fb14Horizon(performance.now()); const e = fb14Plan(h + 1) || {}; return JSON.stringify({ h, target: e.target, w: e.w && [e.w.start, e.w.end], p: e.p, doubt: e.doubt }); })()`;
  const chg = (t, turn) => `(() => { CHG.trig = { t: ${t} }; const M = Math.round(fbPic(${t}) - 16); FB14.M[${turn}] = M; FB14.pendChg = { M, turn: ${turn} }; fb14ChgCands(); return M; })()`;
  const out = {};
  await at(551678); await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { fb14: true, t0: 551678, maxAlts: 0 }); }, c1);
  out.t1tc = +(await E(`FB14.states.filter(S => Array.from(S.c).join('') === '${TC}').length`));
  await at(560170, `(() => { FB14.P[1] = 126; fb14Input('cn', 126, 1, FB14_C9SHIFTS); return 1; })()`);
  await at(563701, `(() => { FB14.box = { P: 124, P1: 126 }; return 1; })()`);
  await at(564799, `(() => { fb14Input('skip', 404, 1, null); return 1; })()`);
  out.t1true = +(await at(568000, trueN));
  await at(571000, 'window.__tot.setStep(17)'); await at(573040, chg(573040, 2)); await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { fb14: true, t0: 573040, maxAlts: 0 }); }, c2);
  out.t2true = +(await at(578000, trueN));
  await at(586308, `(() => { fb14Input('nothing', 1042, 2, FB14_SHIFTS_S); window.__tot.setStep(18); return 1; })()`);
  await at(594482, `(() => { fb14Input('jelly', 1282, 3, FB14_JSHIFTS); return 1; })()`);
  out.t3plan = JSON.parse(await at(602000, plan));
  await at(603784, `(() => { fb14Input('nothing', 1565, 3, FB14_SHIFTS_S); window.__tot.setStep(19); return 1; })()`);
  await at(611960, chg(611960, 4)); await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { fb14: true, t0: 611960, maxAlts: 0 }); }, c4);
  out.t4true = +(await at(616000, trueN)); out.t4plan = JSON.parse(await at(638600, plan)); out.t4trueEnd = +(await E(trueN));
  out.split = JSON.parse(await E(`JSON.stringify(SLOG.filter(e => e.ev === 'fb14ScoreSplits').slice(-1)[0] || null)`));
  out.errs = errs; await p.close(); return out;
}
(async () => {
  const L = FX.events; ok(L.some(e => e.ev === 'fb14AllOut' && e.h === 2602) && !L.some(e => e.ev === 'fb14Plan' && e.turn === 4), 'live (v290): fb14AllOut at h 2602, no T4 plan');
  const b = await chromium.launch();
  ok(await (async () => { const p = await b.newPage(); await p.goto('file://' + PAGE); const v = await p.evaluate(() => window.__tot.v111.ev('VERSION')); await p.close(); return v >= 'v293'; })(), 'page v293+');
  const A = await replay(b, false); console.log('     v293: ' + JSON.stringify(A));
  ok(A.split && A.split.added > 0 && A.t1tc > 0, '2. T1\'s lock takes the score-ranked splits (' + (A.split && A.split.added) + '), the true split among its states (' + A.t1tc + ')');
  ok(A.t1true > 0 && A.t2true > 0 && A.t4true > 0 && A.t4trueEnd > 0, '2. the true state is kept: T1 menu ' + A.t1true + ', T2 menu ' + A.t2true + ', T4 menu ' + A.t4true + ' / ' + A.t4trueEnd);
  const w3 = A.t3plan.w ? Array.from({ length: A.t3plan.w[1] - A.t3plan.w[0] + 1 }, (x, i) => A.t3plan.w[0] + i) : [], w4 = A.t4plan.w ? Array.from({ length: A.t4plan.w[1] - A.t4plan.w[0] + 1 }, (x, i) => A.t4plan.w[0] + i) : [];
  ok(w3.length && w3.every(F => works(3, F)), '2. T3 plan ' + A.t3plan.target + ' (' + w3.join(',') + '): every frame makes Bowser miss on the true state');
  ok(w4.length && w4.every(F => works(4, F)) && A.t4plan.doubt < 0.1, '2. T4 plan at h ' + A.t4plan.h + ': ' + A.t4plan.target + ' (' + w4.join(',') + ', p ' + (A.t4plan.p || 0).toFixed(2) + ', doubt ' + A.t4plan.doubt + '): the wave comes and misses on every frame');
  const B = await replay(b, true); console.log('     v292: ' + JSON.stringify(B));
  ok(!B.split && B.t1tc === 0 && B.t4true === 0 && B.t4plan.target == null, '3. v292 (__fb14NoAvs, __fb14Early92): no T1 state on the true split, no true state at T4, no T4 plan');
  ok(!A.errs.length && !B.errs.length, 'no page errors ' + A.errs.concat(B.errs).slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
