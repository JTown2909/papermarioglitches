/* v247 (Goombario's Charge read on the Normal Boots Jr. Troopa / Hallway routes; charge_live/README.md v247 'Goombario read follow-up').
 * 1. Merged states keep their tags (jrGchMerge): two states with his confirm a frame apart and the same seed at his rays become one RNG
 *    state after his effects and zwUpdate merges them; the read weighs the merged state by both tags (the logs' 'bestShare 0' reads: 16 of 46).
 * 2. The background is lowered only when the read's answer held JR_GCH_BGSHARE of the states' weight (an answer the tracker had ruled out:
 *    the doubt stays up).
 * 3. The kept pictures (gchArm): a confirm seen before the lock (the Hallway's T1) is read when the lock comes, on the pictures already
 *    kept; a lock that moves the clock reads again on the new clock (12-01 18:10 T4 'the clock moved').
 * 4. A short read that is not sure (no seed over GCH_MINSC) reads again on all 48 frames; one with a single candidate seed stands.
 * usage: node test_v247_gch.js */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const D = __dirname, FX = path.join(D, 'fixtures', 'gch');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const J = fs.readFileSync(path.join(D, 'charge_live', 'jr_live.js'), 'utf8');
// 1
const sec = J.slice(J.indexOf('const JR_GCH = new WeakMap();'), J.indexOf('function jrGchSeed('));
const M = new Function(sec + '\nreturn { JR_GCH, jrGchMerge, jrGchLike, JR_GCH_BGSHARE };')();
const X0 = 0x51a9545c, res = { like: (P, s) => (s !== X0 ? 0.001 : P === 1090 ? 1 : P === 1089 ? 0.19 : 0.02) }, b = { P: 1090, seed: X0 };
const q = { w: 0.5 }, p = { w: 0.5 }; M.JR_GCH.set(q, { k: 3, P: 1089, seed: X0 }); M.JR_GCH.set(p, { k: 3, P: 1090, seed: X0 });
const old = M.jrGchLike(M.JR_GCH.get(q), res, b);
M.jrGchMerge(q, p, q.w); q.w += p.w;
const g = M.jrGchLike(M.JR_GCH.get(q), res, b);
ok(Math.abs(g.like - 0.595) < 1e-9 && g.onBest === 0.5 && old.like === 0.19 && old.onBest === 0, '1. merged state: likelihood ' + g.like.toFixed(3) + ' and ' + g.onBest + ' of it on the answer (one tag kept: ' + old.like + ', ' + old.onBest + ')');
const r = { w: 1 }; M.JR_GCH.set(r, { k: 3, P: 1088, seed: X0 }); M.jrGchMerge(q, r, q.w);
const L = M.JR_GCH.get(q).list; ok(L.length === 3 && Math.abs(L.reduce((s, x) => s + x.w, 0) - 2) < 1e-9 && M.JR_GCH.get(p).list == null, '1. a third merge: 3 tags, weights ' + L.map(x => x.P + ':' + x.w).join(' ') + '; the absorbed state\'s own tag untouched');
const T = fs.readFileSync(path.join(D, 'page_template.html'), 'utf8');
ok(/if \(q\) \{ if \(zw\.fight === 'jr' && typeof jrGchMerge === 'function'\) jrGchMerge\(q, p, q\.w\); q\.w \+= p\.w;/.test(T), '1. zwUpdate calls jrGchMerge before it adds the weight');
// 2
ok(/held = w0 > 0 && wb0 \/ w0 >= JR_GCH_BGSHARE/.test(J) && /if \(held && bg0 > 0 && rOther > 1\)/.test(J) && M.JR_GCH_BGSHARE === 0.01, '2. the background lowered only when the answer held 1% of the weight before the read');
// 3, 4
const cams = fs.readFileSync(path.join(D, 'readouts', 'data', 'charge_cams_goombario.json'), 'utf8');
const src = fs.readFileSync(path.join(D, 'charge_live', 'charge_live.js'), 'utf8').replace('/*CHG_CAMS*/null', 'null').replace('/*CHG_MARIO*/null', 'null');
const gsrc = fs.readFileSync(path.join(D, 'charge_live', 'gch_live.js'), 'utf8').replace('/*CHG_CAMS_GCH*/null', cams).replace(/if \(typeof module[^\n]*\n/, '');
const X = JSON.parse(fs.readFileSync(path.join(FX, 'pics.json'), 'utf8'));
const raw = execFileSync('python3', ['-c', 'import sys, numpy as np\nfrom PIL import Image\nsys.stdout.buffer.write(b"".join(np.asarray(Image.open(p).convert("L"), dtype=np.uint8).tobytes() for p in sys.argv[1:]))',
  ...X.pics.map(p => path.join(FX, p[0]))], { maxBuffer: 1 << 28 });
const wasm = Buffer.from(fs.readFileSync(path.join(D, 'charge_live', 'kernel.wasm.b64'), 'utf8').trim(), 'base64');
const fwd = (s, n) => { for (let i = 0; i < n; i++) s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; return s; };
const back = (s, n) => { for (let i = 0; i < n; i++) s = Math.imul((s - 1) >>> 0, 0x6A76AE6D) >>> 0; return s; };
const step = (s, k) => (k < 0 ? back(s, -k) : fwd(s, k));
(async () => {
  const W = (await WebAssembly.instantiate(wasm, {})).instance.exports;
  const scorer = async (maps, seeds, n) => { new Float32Array(W.memory.buffer, W.ptrS(), maps.S.length).set(maps.S); new Float32Array(W.memory.buffer, W.ptrC(), maps.C.length).set(maps.C); W.prepare(n || 48, 0 | API.CHG_ND); W.setK(16);
    return seeds.map(s => Math.max(...new Float32Array(W.memory.buffer, W.qscores(s >>> 0), n || 48))); };
  const SL = [];
  const stub = 'const $ = () => null, num = () => 0, FRAME = 1000 / 29.97, isRoute = () => false, RT = () => [], routeStep = 0, zw = {}, V = {}, R = {}, st = {};\nconst slog = (e, o) => ENV.SL.push(Object.assign({ ev: e }, o));\n';
  const ENV = { SL, cur: null, scorer };
  var API = new Function('ENV', stub + src + '\n' + gsrc + '\nchgGrab = () => ENV.cur; gchScoreWorker = (m, s, n) => ENV.scorer(m, s, n);\nreturn { CHG_ND, gchArm, gchKept, gchFrame, gchStart, GCH_NR, GCH_N, st: () => GCH };')(ENV);
  const rate = 1000 / 29.97, P = X.P, truth = parseInt(X.truth, 16) >>> 0;
  const pics = X.pics.map((pp, i) => ({ t: pp[1] * rate, Y: new Uint8Array(raw.buffer, raw.byteOffset + i * 307200, 307200) }));
  const feed = (from, to) => { for (const pp of pics) if (pp.t >= from && pp.t < to) { ENV.cur = pp.Y; API.gchFrame(pp.t); } };
  const settle = async () => { for (let i = 0; i < 400; i++) { await new Promise(r => setTimeout(r, 5)); if (!API.st().on && SL.some(e => e.ev === 'gchRead' && !e.seen)) break; } };
  const cands = Pq => [-3, -2, -1, 0, 1, 2, 3].map(k => step(truth, k));
  const Ps = d => [-2, -1, 0, 1].map(x => [P + x + d, 0.25]);
  // 3a: the confirm before the lock: armed, every picture kept with no read under way; the lock's read starts on them and reads at once
  API.gchArm(1, P * rate, rate); feed(-1e9, 1e9);
  const kept = API.gchKept(1);
  let got = null; SL.length = 0;
  API.gchStart(P, { k: 1, tag: 't1', clock: t => t / rate, Ps: Ps(0), cands, done: x => { got = x; }, pre: kept });
  await settle();
  const st0 = SL.find(e => e.ev === 'gchStart');
  ok(kept && kept.length === pics.length && st0 && st0.now === true && st0.pre >= 48 && got && got.best.P === P && got.best.seed === truth, '3. confirm before the lock: ' + (kept ? kept.length : 0) + ' pictures kept, the read at once on ' + (st0 && st0.pre) + ' of them: ' + (got ? 'P ' + (got.best.P - P) + ', ' + (got.best.seed === truth ? 'the true seed' : 'a wrong seed') : 'no answer'));
  // 3b: a read under way when a lock moves the clock by 100 frames: the read again on the new clock, from the kept pictures
  API.gchArm(5, P * rate, rate); SL.length = 0; let gotA = null, gotB = null;
  API.gchStart(P, { k: 5, tag: 'old', clock: t => t / rate, Ps: Ps(0), cands, done: x => { gotA = x; }, pre: API.gchKept(5) });
  feed(-1e9, (P + 40) * rate);      // part of the rays
  API.gchStart(P + 100, { k: 5, tag: 'new', clock: t => t / rate + 100, Ps: Ps(100), cands, done: x => { gotB = x; }, pre: API.gchKept(5) });
  feed((P + 40) * rate, 1e9); await settle();
  ok(!gotA && gotB && gotB.best.P === P + 100 && gotB.best.seed === truth, '3. the clock moved under a read: read again on the new clock: ' + (gotB ? 'P +' + (gotB.best.P - P) : 'no answer') + (gotA ? ' (the old read answered too)' : ''));
  // 4: a short read with no true seed among the candidates is not sure: the full read follows (and is not sure either: no answer)
  API.gchArm(7, P * rate, rate); SL.length = 0; let got4 = null;
  API.gchStart(P, { k: 7, tag: 'short', n: API.GCH_NR, clock: t => t / rate, Ps: Ps(0), cands: () => [50, 51, 52, 53].map(k => fwd(truth, k)), done: x => { got4 = x; }, pre: API.gchKept(7) });
  feed(-1e9, 1e9); await settle(); await settle();
  const reads = SL.filter(e => e.ev === 'gchRead');
  ok(SL.some(e => e.ev === 'gchShortWeak') && reads.length === 2 && reads[0].n === API.GCH_NR && reads[1].n === API.GCH_N && !got4, '4. a short read that is not sure: the full read follows (' + reads.map(e => e.n + ' frames, best ' + (e.best && e.best.sc)).join('; ') + ')');
  API.gchArm(8, P * rate, rate); SL.length = 0; let got5 = null;
  API.gchStart(P, { k: 8, tag: 'one', n: API.GCH_NR, clock: t => t / rate, Ps: Ps(0), cands: () => [truth], done: x => { got5 = x; }, pre: API.gchKept(8) });
  feed(-1e9, 1e9); await settle();
  ok(got5 && got5.best.seed === truth && !SL.some(e => e.ev === 'gchShortWeak'), '4. a short read with one candidate seed stands (ratio ' + (got5 && got5.ratio) + ')');
  const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when not given
  if (PAGE && fs.existsSync(PAGE)) { const h = fs.readFileSync(PAGE, 'utf8'); ok(h.includes('function gchArm(') && h.includes('jrGchMerge(q, p, q.w)'), 'the built page carries it (' + path.basename(PAGE) + ')'); }
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
