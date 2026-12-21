/* v247 (console 12-05 10:38, Normal Boots Jr. T2 / T3 in Press-A mode, Hallway T4): Goombario's read and the box-A plan (charge_live/README.md v247).
 * 1. The short read (GCH_NR frames) on fixtures/gch: the true (P, seed), the next seed and the noise well behind; gchEta under way.
 * 2. The read's reweigh takes the background down by the best other seed's likelihood: on the 10:38 Jr. T2 numbers (doubt 0.077 before,
 *    the read's state 2.5% of the weight before, 61% after, next seed 2.17x) the doubt stays under 0.05 instead of 0.67.
 * 3. Wiring: a box-A read starts short; nbCancelPlan keeps the frames a plan made on the read's answer still could; the read plans again.
 * Fixture notes (v209):
 * fixtures/gch: one Normal Boots Goombario Final Bowser turn rendered in the emulator (fb2_route/gch_render.py) through the capture
 * simulation (t6_capsim.py), one capture picture per game frame from G + 12 to the rays' end, each with its clock frame (frame 0 =
 * Mario's Super Charge confirm), and the true seed before the rays' first draw.
 * 1. Among the confirm frames P - 2 .. P + 2 and the seeds 3 steps either side of the truth, the read picks the true (P, seed).
 * 2. Without the true seed among the candidates, the best scores at the noise (under 0.7 of the true one): a wrong carry reads as such.
 * 3. A clock off by a frame moves the read's P by that frame (it stays on the page's own clock).
 * 4. The page: the camera table built in, the read started on a Goombario Charge confirm and fed every picture.
 * usage: node test_v209.js */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const D = __dirname, FX = path.join(D, 'fixtures', 'gch');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const cams = fs.readFileSync(path.join(D, 'readouts', 'data', 'charge_cams_goombario.json'), 'utf8');
const src = fs.readFileSync(path.join(D, 'charge_live', 'charge_live.js'), 'utf8').replace('/*CHG_CAMS*/null', 'null').replace('/*CHG_MARIO*/null', 'null');
const gsrc = fs.readFileSync(path.join(D, 'charge_live', 'gch_live.js'), 'utf8').replace('/*CHG_CAMS_GCH*/null', cams).replace(/if \(typeof module[^\n]*\n/, '');
const stub = 'const $ = () => null, num = () => 0, slog = () => {}, FRAME = 1000 / 29.97, isRoute = () => false, RT = () => [], routeStep = 0, zw = {}, V = {}, R = {}, st = {};\n';
const X = JSON.parse(fs.readFileSync(path.join(FX, 'pics.json'), 'utf8')); globalThis.X = X;
const api = new Function(stub + src + '\n' + gsrc + `\nreturn { gchRead, CHG_ND, GCH_OFF, GCH_NR, GCH_KAPPA, CPU: GCH_CPU_F, eta: gchEta, hi: () => GCH.hi, gchStartT: () => gchStart(X.P, { Ps: [[X.P - 1, 0.5], [X.P + 1, 0.5]], n: GCH_NR, tag: 't' }) };`)();
const raw = execFileSync('python3', ['-c', 'import sys, numpy as np\nfrom PIL import Image\nsys.stdout.buffer.write(b"".join(np.asarray(Image.open(p).convert("L"), dtype=np.uint8).tobytes() for p in sys.argv[1:]))',
  ...X.pics.map(p => path.join(FX, p[0]))], { maxBuffer: 1 << 28 });
const pics = X.pics.map((p, i) => ({ t: i, f: p[1], Y: new Uint8Array(raw.buffer, raw.byteOffset + i * 307200, 307200) }));
const wasm = Buffer.from(fs.readFileSync(path.join(D, 'charge_live', 'kernel.wasm.b64'), 'utf8').trim(), 'base64');
const fwd = (s, n) => { for (let i = 0; i < n; i++) s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; return s; };
const back = (s, n) => { for (let i = 0; i < n; i++) s = Math.imul((s - 1) >>> 0, 0x6A76AE6D) >>> 0; return s; };
const step = (s, k) => (k < 0 ? back(s, -k) : fwd(s, k));
(async () => {
  const W = (await WebAssembly.instantiate(wasm, {})).instance.exports;
  const mk = NN => async (maps, seeds, n) => { new Float32Array(W.memory.buffer, W.ptrS(), maps.S.length).set(maps.S); new Float32Array(W.memory.buffer, W.ptrC(), maps.C.length).set(maps.C); W.prepare(n || NN, api.CHG_ND); W.setK(16);
    return seeds.map(s => Math.max(...new Float32Array(W.memory.buffer, W.qscores(s >>> 0), 48))); };
  const P = X.P, truth = parseInt(X.truth, 16) >>> 0, Ps = [-2, -1, 0, 1, 2].map(d => P + d), near = [-3, -2, -1, 0, 1, 2, 3];
  // 1
  const NR = api.GCH_NR, r = await api.gchRead(pics, Ps, () => near.map(k => step(truth, k)), mk(48), null, NR);
  const rn = await api.gchRead(pics, Ps, () => [50, 51, 52, 53, 54, 55].map(k => fwd(truth, k)), mk(48), null, NR);
  const full = await api.gchRead(pics, Ps, () => near.map(k => step(truth, k)), mk(48));
  ok(NR <= 32 && r.best.P === P && r.best.seed === truth && r.confident && r.ratio > 1.5 && r.ratioP > 1.05, '1. short read (' + NR + ' frames): the true P and seed (score ' + Math.round(r.best.sc) + ', ' + (r.best.sc / full.best.sc).toFixed(2) + ' of the 48-frame read; next seed x' + r.ratio + ', next P x' + r.ratioP + ')');
  ok(rn.best.sc < 0.2 * r.best.sc, '1. short read, no true seed among them: best ' + (rn.best.sc / r.best.sc).toFixed(2) + ' of the true one');
  ok(full.best.P === P && full.best.seed === truth, '1. the full read unchanged by default (48 frames)');
  api.gchStartT(); ok(api.eta() === api.hi() + 1 + api.CPU && api.hi() === P + 1 + 14 + api.GCH_OFF + NR, '1. gchEta under way: the last picture ' + api.hi() + ' + 1 + ' + api.CPU);
  // 2
  const d0 = 0.077, s0 = 1, bg0 = s0 * d0 / (1 - d0), s1 = s0 * 0.025 / 0.612, ratio = 2.17;
  const old = bg0 / (bg0 + s1), bg1 = bg0 * Math.exp(api.GCH_KAPPA * (1 / ratio - 1)), now = bg1 / (bg1 + s1);
  ok(old > 0.6 && now < 0.05, '2. 10:38 Jr. T2: doubt after the read ' + now.toFixed(3) + ' (before v247 ' + old.toFixed(3) + ')');
  // 3
  const J = fs.readFileSync(path.join(D, 'charge_live', 'jr_live.js'), 'utf8');
  ok(/n: box && typeof GCH_NR !== 'undefined' \? GCH_NR : undefined/.test(J) && /zw\.bg = bg0 \* Math\.exp\(GCH_KAPPA \* \(1 \/ rOther - 1\)\)/.test(J), '3. jrGchStart: the short read for a box A; the background reweighed');
  ok(/gchEta\(\)/.test(J) && /earliestPress\(now\) - now\) \/ zw\.rate/.test(J) && /nbCancelPlan\('goombario read'\)/.test(J), '3. nbCancelPlan waits on the read; the read plans the box A again');
  const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when not given
  if (PAGE && fs.existsSync(PAGE)) { const h = fs.readFileSync(PAGE, 'utf8'); ok(h.includes('const GCH_NR = 28') && h.includes("nbCancelPlan('goombario read')"), '3. the built page carries it (' + path.basename(PAGE) + ')'); }
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
