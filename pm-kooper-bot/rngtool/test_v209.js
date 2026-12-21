/* v209: Goombario's Charge rays as a second seed read (charge_live/gch_live.js).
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
const api = new Function(stub + src + '\n' + gsrc + '\nreturn { gchRead, CHG_ND, GCH_OFF };')();
const X = JSON.parse(fs.readFileSync(path.join(FX, 'pics.json'), 'utf8'));
const raw = execFileSync('python3', ['-c', 'import sys, numpy as np\nfrom PIL import Image\nsys.stdout.buffer.write(b"".join(np.asarray(Image.open(p).convert("L"), dtype=np.uint8).tobytes() for p in sys.argv[1:]))',
  ...X.pics.map(p => path.join(FX, p[0]))], { maxBuffer: 1 << 28 });
const pics = X.pics.map((p, i) => ({ t: i, f: p[1], Y: new Uint8Array(raw.buffer, raw.byteOffset + i * 307200, 307200) }));
const wasm = Buffer.from(fs.readFileSync(path.join(D, 'charge_live', 'kernel.wasm.b64'), 'utf8').trim(), 'base64');
const fwd = (s, n) => { for (let i = 0; i < n; i++) s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; return s; };
const back = (s, n) => { for (let i = 0; i < n; i++) s = Math.imul((s - 1) >>> 0, 0x6A76AE6D) >>> 0; return s; };
const step = (s, k) => (k < 0 ? back(s, -k) : fwd(s, k));
(async () => {
  const W = (await WebAssembly.instantiate(wasm, {})).instance.exports;
  const scorer = async (maps, seeds) => { new Float32Array(W.memory.buffer, W.ptrS(), maps.S.length).set(maps.S); new Float32Array(W.memory.buffer, W.ptrC(), maps.C.length).set(maps.C); W.prepare(48, api.CHG_ND); W.setK(16);
    return seeds.map(s => Math.max(...new Float32Array(W.memory.buffer, W.qscores(s >>> 0), 48))); };
  const P = X.P, truth = parseInt(X.truth, 16) >>> 0, Ps = [-2, -1, 0, 1, 2].map(d => P + d), near = [-3, -2, -1, 0, 1, 2, 3];
  // 1
  const r1 = await api.gchRead(pics, Ps, () => near.map(k => step(truth, k)), scorer);
  const kOf = s => near.find(k => step(truth, k) === s);
  ok(r1.best.P === P && r1.best.seed === truth && r1.ratio > 1.05 && r1.ratioP > 1.05, '1. the true confirm frame and seed: best P ' + (r1.best.P - P >= 0 ? '+' : '') + (r1.best.P - P) + ', seed ' + kOf(r1.best.seed) + ' steps off (score ' + Math.round(r1.best.sc) + '; next seed x' + r1.ratio + ', next P x' + r1.ratioP + ')');
  const lk = Ps.map(Q => +r1.like(Q, truth).toFixed(3)); ok(lk[2] === 1 && lk.every((v, i) => i === 2 || v < 0.6), '1. likelihood of the true seed by P - 2 .. P + 2: ' + lk.join(' '));
  // 2
  const r2 = await api.gchRead(pics, Ps, () => [50, 51, 52, 53, 54, 55].map(k => fwd(truth, k)), scorer);
  ok(r2.best.sc < 0.7 * r1.best.sc, '2. no true seed among them: best ' + Math.round(r2.best.sc) + ' (' + (r2.best.sc / r1.best.sc).toFixed(2) + ' of the true one)');
  // 3
  const shifted = pics.map(p => Object.assign({}, p, { f: p.f + 1 }));
  const r3 = await api.gchRead(shifted, Ps.map(Q => Q + 1), () => near.map(k => step(truth, k)), scorer);
  ok(r3.best.P === P + 1 && r3.best.seed === truth, '3. the clock one frame on: the read says P + ' + (r3.best.P - P));
  // 4
  const T = fs.readFileSync(path.join(D, 'page_template.html'), 'utf8'), F2 = fs.readFileSync(path.join(D, 'charge_live', 'fb2_live.js'), 'utf8'), CL = fs.readFileSync(path.join(D, 'charge_live', 'charge_live.js'), 'utf8');
  ok(/@include charge_live\/gch_live\.js/.test(T) && /CHG_CAMS_GCH\*\/null/.test(fs.readFileSync(path.join(D, 'build_page.py'), 'utf8')), '4. gch_live.js inlined, its camera table filled by the build');
  ok(/zN\.nbgMove === 'charge' && !\(FB2\.box && FB2\.box\.gch\)\) fb2GchStart\(c, zN, out\)/.test(F2) && /fb2GchStart\(c, z, pseudo\)/.test(F2) && /gchFrame\(t\)/.test(CL), '4. a Goombario Charge confirm starts the read (fb2SetP); every picture goes to it (chgFrame)');
  const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when not given
  if (PAGE && fs.existsSync(PAGE)) { const h = fs.readFileSync(PAGE, 'utf8'); ok(h.includes('const CHG_CAMS_GCH = {"centre":[-95'), '4. the built page carries the table (' + path.basename(PAGE) + ')'); }
  console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
