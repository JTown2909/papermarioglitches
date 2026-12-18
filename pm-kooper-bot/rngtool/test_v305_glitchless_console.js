/* ChargeTime v305 (Glitchless on console): the Putrid Piranha laugh, Mario's entry, the menu coin and the Spook on the runner's console clip
 * 2026-12-17 22:49:28 (JP, B held, the fp seed watch on screen; fixture fixtures/gl_console_1217_2249.json.gz, charge_live/tools/gl_console_fixture.js;
 * README v305). Picture n of the clip is at n * 1000 / 60 ms; the clean frame is picture 260.
 *  1. pure (node):
 *     a. the laugh (the page's own samples): 3 frames (9, 9, 8 glyphs), 18 anchor bits -> one seed, 0b48a7c7; each frame's block ends on the watch;
 *     b. the entry: v302's shifts (-1..+1) read run at 49 %; jan15's v305 shifts (-3..+1) read run 85 %; the menu's real time from the fade
 *        within 0.5 frame of the watch's (the watch: the menu tick 254 shows 10.0 frames late: the battle's load);
 *     c. the carry: v302's (M about the fade's real time, +-3) never holds the true menu state (tick 254, 10 frames before); v305's (M about
 *        real - LOAD, +-4, the fade's clock) holds it; its roll e is 38 (hop) and e2 64 (run): Mario ran in (the clip, the read), so the
 *        console rolls one draw before the model's slot, and the class passes it on e2 (opt.alt);
 *     d. the watch fits the tick-254 carry with no miss (its trajectory from frame 3 to the menu + 150), the tick-253 one (e = 64) misses
 *        picture 704: the roll is not in the model's slot of another tick count;
 *     e. the menu coin (the clip's coin box through shared/coin_phase.js): 3 spin starts read (drew, drew, did not) before the Spook; on
 *        the fade's clock the true state's draws are within 0.5 frame of them and its trajectory is on top;
 *     f. the Spook the runner pressed (tick 293, 39 frames after the menu): the model's rolls 5, 60, 34, 64 (all 4 fled: q 65+, the clip),
 *        the effects' 44 draws on A + 144 = the watch's jump at picture 1157;
 *     g. the beep's clock: the true state's g-frame of tick A plus frac is the watch's real time of tick A within 0.75 frame (ticks 255-292);
 *     h. spookPlan (aim 0.9) on the coin-weighted states: the true state's rolls at the planned A pass the 3 plants at q 55; v306: Consistent's
 *        plan is still v305's (+17.7 s: 3 plants ~87%, all 4 ~28%);
 *     i. v306 Fast (the laugh + the entry, no coin yet): the best frame from the menu + 39 (the runner's pace) through 3 s on: within the window,
 *        the 3 plants ~47% (README v305's table: 47 / 17), all 4 ~17%; none when the window is gone.
 *  2. the page (the build): the clip's samples painted through the page's raster map, the coin starts fed -> the seed, run, the true
 *     state on top, a plan line; GL_FR.LOAD is the test's. v306: the line names the mode (Consistent by default); choosing Fast is stored;
 *     a page opened with Fast stored says it waits for the plan, then plans and beeps inside the window, logs mode fast, the line's box fixed.
 * usage: node test_v305_glitchless_console.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), GLP = require(path.join(H, 'charge_live', 'gl_putrid.js')), D = require(path.join(H, 'charge_live', 'shake_data.js')), EA = require(path.join(H, 'shared', 'entry_anim.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0'), PIC = 1000 / 60, RATE = 33.427;     // the page's consoleRate() with nothing learned (CONSOLE_FRAME)
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'gl_console_1217_2249.json.gz')))), T = FX.truth, L = SHK.lineOf(D.lines.put), TB = D.lines.put.tb;
const GLSRC = fs.readFileSync(path.join(H, 'charge_live', 'gl_live.js'), 'utf8'), LOAD = +GLSRC.match(/LOAD: ([\d.]+) \}/)[1], FADE = +GLSRC.match(/FADE: (-?[\d.]+),/)[1], tClean = T.clean * PIC;
const W = new Map(FX.watch.map(([n, s]) => [s, n])), watchAt = n => { let v = null; for (const [m, s] of FX.watch) { if (m > n) break; v = s; } return v; };
const idx = new Map(); { let z = parseInt(T.s0, 16); for (let k = 0; k < 4000; k++) { if (!idx.has(z >>> 0)) idx.set(z >>> 0, k); z = GLP.adv(z); } }
// ---- 1a. the laugh
const fr = []; for (const f of FX.laugh.frames) { const g = un4(f.g4, FX.laugh.W * FX.laugh.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ n: f.n, t: f.n * PIC, det, pres }); }
const C = GLP.chainOf(fr, RATE, TB), cons = SHK.anchorCons(C), hits = kscan(cons), eq = Array.from({ length: 9 }, () => [false, false]), sols = [];
for (const h of hits) sols.push(...SHK.verify(h, C, cons.A, 0, eq, 1, 2, 4, 10, false, 1));
const sol = sols[0], ends = sol ? C.map((c, j) => hex(GLP.bitsEnd(sol.s[j], 2 * c.list.length))) : [];
ok(fr[0] && fr[0].n === T.clean && C.map(c => c.f + ':' + c.nvis).join(' ') === '0:9 1:9 2:8' && cons.nAbs === 18 && sols.length === 1 && hex(sol.s[0]) === T.s0 && ends.every((e, j) => e === watchAt(T.clean + 2 * C[j].f)),
  '1a. the laugh: first picture ' + (fr[0] && fr[0].n) + ' (scores ' + fr.slice(0, 6).map(x => x.det.score.toFixed(2)).join(' ') + '), chain ' + C.map(c => c.f + ':' + c.nvis).join(' ') + ', ' + cons.nAbs + ' bits, ' + hits.length + ' hits -> ' + sols.map(s => hex(s.s[0]) + ' gaps ' + s.gaps).join(', ') + '; the blocks end ' + ends.join(' ') + ' (the watch ' + C.map(c => watchAt(T.clean + 2 * c.f)).join(' ') + ')');
// ---- 1b. the entry
const readEntry = cfg => { const ea = EA.make(cfg); let r = null; for (const f of FX.entry.frames) { ea.frame(f.n * PIC, Buffer.from(f.g, 'base64')); if (!r) r = ea.result(RATE); } return r; };
const r302 = readEntry(Object.assign({}, EA.FIGHTS.jan15, { shifts: [-1, 0, 1] })), ent = readEntry(EA.FIGHTS.jan15), M302 = ent ? (ent.tE - tClean) / RATE + GLP.PUT.EM : null, Mreal = M302 + FADE;
const menuErr = M => (tClean + M * RATE - T.menuPic * PIC) / RATE;     // frames the estimate is late on the picture the watch shows the menu tick on
ok(r302 && r302.conf < 0.6 && ent && ent.cls === T.entry && ent.conf >= 0.8 && Math.abs(menuErr(Mreal)) < 0.4,
  '1b. the entry: v302 shifts ' + (r302 && r302.cls + ' ' + r302.conf) + '; v305 shifts ' + (ent && ent.cls + ' ' + ent.conf + ' ' + JSON.stringify(ent.score) + ' shift ' + ent.shift) + '; the menu\'s real time ' + M302.toFixed(2) + ' (' + menuErr(M302).toFixed(2) + ' frames late on the watch\'s picture ' + T.menuPic + ' of tick ' + T.M + '), + FADE ' + FADE + ': ' + Mreal.toFixed(2) + ' (' + menuErr(Mreal).toFixed(2) + ')');
// ---- 1c. the carry
const seeds = sol ? GLP.seedsOf([sol], C) : [], isTrue = x => hex(x.s) === T.s_menu && x.nc === T.nc_menu;
const C302 = GLP.carryAll(seeds, M302, ent, EA.rollOk), C305 = GLP.carryAll(seeds, Mreal - LOAD, ent, EA.rollOk, { mSd: 1.0, mFloor: 0.03, dM: 4, alt: true, Mr: Mreal });
const tr = C305.states.filter(isTrue), trM = tr.find(x => x.M === T.M), wMax = Math.max(...C305.states.map(x => x.w0));
ok(!C302.states.some(isTrue) && trM && trM.e === T.roll && trM.e2 === T.roll2 && EA.classOf(trM.e2) === T.entry && EA.classOf(trM.e) !== T.entry && trM.w0 >= 0.02 * wMax && trM.sh === C305.Mr0 - T.M,
  '1c. the carry: v302 ' + C302.states.length + ' states (M ' + (C302.M0 - 3) + '-' + (C302.M0 + 3) + '), the true one ' + (C302.states.some(isTrue) ? 'in' : 'out') + '; v305 (LOAD ' + LOAD + ') ' + C305.states.length + ' states (M ' + (C305.M0 - 4) + '-' + (C305.M0 + 4) + ', ' + C305.inE + ' with the class), the true ' + T.s_menu + ' +' + T.nc_menu + ' on tick ' + T.M + ' in (e ' + (trM && trM.e) + ', e2 ' + (trM && trM.e2) + ', ' + (trM && (trM.w0 / wMax).toFixed(2)) + ' of the heaviest, sh ' + (trM && trM.sh) + ')');
// ---- 1d. the watch against the carry's every frame (the tick-254 / tick-253 hypotheses)
function frameEnds(s, F, nc, k, M, b, extra) {     // a copy of GLP.carry recording each frame's last position on the stream
  const { rint, PUT } = GLP, step = s => rint(s, 1)[0], E = M - PUT.EM, Gf = E - PUT.GE - k, A = Gf - PUT.AG; let Tk = F + 1; const o = [];
  const coin = () => { if (Tk === nc) { const r = rint(s, 100); s = r[0]; nc = Tk + (r[1] >= 70 ? 48 : 24); } };
  for (let f = F + 1; f < M + extra; f++) {
    if (f < Gf) { if (f >= PUT.CH0 && (f - PUT.CH0) % PUT.CHT === 0 && f <= A + 2) { const n = f === A + 2 ? b : 3; for (let i = 0; i < n; i++) s = rint(s, 5)[0]; } coin(); s = step(s); Tk++; for (let i = 2 * (PUT.SHK[f] || 0); i > 0; i--) s = rint(s, 10000)[0]; }
    else if (f < M) { const oo = f - Gf, n = (oo === k || oo === k + 1 || f === E) ? 2 : 1; for (let j = 0; j < n; j++) { if (j === 1 && f === E) s = rint(s, 100)[0]; coin(); s = step(s); Tk++; } }
    else { coin(); s = step(s); Tk++; }
    o.push(idx.get(s >>> 0)); }
  return o;
}
{ const ws = FX.watch.map(([, s]) => idx.get(parseInt(s, 16) >>> 0)).filter(v => v != null), miss = M => { const e = frameEnds(seeds[0].s, seeds[0].F, 5, 2, M, 0, 150), set = new Set(e); return FX.watch.filter(([, s]) => { const p = idx.get(parseInt(s, 16) >>> 0); return p != null && p >= e[0] && p <= e[e.length - 1] && !set.has(p); }).map(([n]) => n); };
  const m254 = miss(T.M), m253 = miss(T.M - 1);
  ok(ws.length > 300 && m254.length === 0 && m253.length === 1 && m253[0] === 704, '1d. the watch (' + ws.length + ' values on the stream): the tick-' + T.M + ' carry misses ' + m254.length + ', the tick-' + (T.M - 1) + ' one (e 64) misses picture(s) ' + m253.join(' ')); }
// ---- 1e. the menu coin
function coinRead() {
  const logs = [], ctx = { atob: s => Buffer.from(s, 'base64').toString('binary'), FRAME: 33.427, Math, Float32Array, Float64Array, slog: (k, o) => logs.push([k, o]) };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(H, 'shared/coin_phase.js'), 'utf8') + ';this.X={CPH,cphFrame,cphFlushLog};', ctx); const M = ctx.X;
  const B = Buffer.from(FX.coin.rgb32, 'base64'), d = new Uint8ClampedArray(4096), peaks = []; let winMax = 0, winStart = 0, inShine = false, lastOn = -1e9, below = 0, since = 0;
  for (let i = 0; i < FX.coin.n; i++) {     // test_v284's play(): the coin detector's gold / white / flash as shared/coin_detect.frag.js reads them
    const t = i * PIC; let gold = 0, white = 0;
    for (let k = 0; k < 1024; k++) { const r = d[k * 4] = B[i * 3072 + k * 3], g = d[k * 4 + 1] = B[i * 3072 + k * 3 + 1], bb = d[k * 4 + 2] = B[i * 3072 + k * 3 + 2]; d[k * 4 + 3] = 255;
      if (r > 200 && g > 200 && bb > 190) white++; else if (r > 140 && g > 95 && bb < 120 && r > bb + 60 && g > 0.6 * r) gold++; }
    gold /= 1024; white /= 1024; const present = gold > 0.3; if (present && !since) since = t; if (!present) since = 0;
    if (t - winStart > 24 * 33.4) { if (present && !inShine) peaks.push(winMax); if (peaks.length > 60) peaks.shift(); winMax = 0; winStart = t; }
    if (present) winMax = Math.max(winMax, white);
    const med = peaks.length ? peaks.slice().sort((a, b) => a - b)[peaks.length >> 1] : 0, thr = Math.max(0.02, med * 2.5 + 0.005); let on = false;
    if (present && since && t - since > 1000 && !inShine && white > thr && t - lastOn > 40 * 33.4) { inShine = true; lastOn = t; below = 0; on = true; }
    else if (inShine) { if (white < thr * 0.6) { if (++below >= 3) inShine = false; } else below = 0; }
    M.cphFrame(t, d, present, on, white, gold);
  }
  M.cphFlushLog(); const o = FX.coin.first * PIC; return M.CPH.ev.map(e => ({ t: e.t + o, b: e.b + o, draw: e.draw, shine: e.shine, c: e.c }));
}
const TWINS = [], CEV = coinRead(), LAT = +GLSRC.match(/GL_CPH_LAT = ([\d.]+)/)[1], Ev = CEV.filter(e => e.draw != null && e.t > tClean + (Mreal - 60) * RATE).map(e => ({ f: (e.t - tClean) / RATE - LAT - C305.frac, d: e.draw, c: e.c }));
{ const S = C305.states.filter(x => x.w0 >= 0.02 * wMax); GLP.weigh(S, Ev); const TR = GLP.trajectories(S), rank = trM ? TR.findIndex(x => x.key === trM.key) : -1;
  const D0 = trM ? trM.cd.concat(GLP.coinDraws(trM.s, trM.nc, 120).map(f => f + trM.M)).map(f => f + trM.sh) : [], off = Ev.map(e => Math.min(...D0.map(f => Math.abs(f - e.f))));
  // the true stream one frame on / back (the coin's tolerance is 1.5 frames: it cannot split them)
  const tw = d => { const [s, nc] = d > 0 ? GLP.advFrames(trM.s, trM.nc, d) : [null, null]; return d > 0 ? s + ':' + nc : null; }, twins = new Set([trM.key, tw(1)]);
  S.forEach(x => { const [s, nc] = GLP.advFrames(x.s, x.nc, 1); if (s + ':' + nc === trM.key) twins.add(x.key); });
  const pT = TR.filter(x => twins.has(x.key)).reduce((a, x) => a + x.p, 0); twins.forEach(k => { const [a, b] = k.split(':'); TWINS.push(hex(+a) + ':' + b); });
  console.log('     top: ' + TR.slice(0, 4).map(x => x.key.split(':').map((v, i) => i ? v : hex(+v)).join('+') + ' ' + Math.round(100 * x.p) + '%' + (x.key === trM.key ? ' (true)' : twins.has(x.key) ? ' (true +-1 frame)' : '')).join(', '));
  ok(Ev.map(e => e.d ? 'D' : 'n').join('') === 'DDn' && Ev.every((e, i) => e.d ? off[i] <= 0.5 : off[i] > 1.5) && rank >= 0 && rank <= 1 && pT >= 0.6,
    '1e. the menu coin: ' + Ev.length + ' spin starts (' + Ev.map(e => e.f.toFixed(2) + (e.d ? 'D' : 'n')).join(' ') + ' on g; the true draws ' + D0.filter(f => f > 260 && f < 330).join(' ') + '), ' + TR.length + ' trajectories, the true one #' + (rank + 1) + ' at ' + (rank >= 0 ? Math.round(100 * TR[rank].p) : '-') + '%, with its +-1-frame twins ' + Math.round(100 * pT) + '%');
  // ---- 1h. the plan (aim 0.9) on these weights
  const from = C305.Mr0 + 90, to = from + 1800, TT = { from, to, m3: [], m4: [] }; for (const x of S) { const [a, b] = GLP.outcomes(x, from, to - from + 1); TT.m3.push(a); TT.m4.push(b); }
  const PD = (() => { const sd = 0.96, o = []; let z = 0; for (let k = -4; k <= 4; k++) { const w = Math.exp(-k * k / (2 * sd * sd)); o.push([k, w]); z += w; } return o.map(([k, w]) => [k, w / z]); })();
  const P = GLP.spookPlan(GLP.chances(S, TT), from, PD, {}), [sa, na] = GLP.advFrames(trM.s, trM.nc, P.A - trM.sh - trM.M), rr = GLP.rolls(sa, na);
  ok(P.p3 >= 0.75 && Math.max(rr[0], rr[1], rr[2]) < 55 && ((P.A - C305.Mr0) * RATE / 1000).toFixed(1) === '17.7' && Math.round(100 * P.p3) === 87 && Math.round(100 * P.p4) === 28, '1h. spookPlan on the weighted states: A ' + P.A + ' (+' + ((P.A - C305.Mr0) * RATE / 1000).toFixed(1) + ' s): 3 plants ~' + Math.round(100 * P.p3) + '%, all 4 ~' + Math.round(100 * P.p4) + '%; the true rolls there ' + rr.join(',')); }
// ---- 1i. v306 Fast on the states before the coin (the laugh + the entry)
{ const S0 = C305.states.filter(x => x.w0 >= 0.02 * wMax).map(x => Object.assign({}, x, { w: x.w0 }));
  const PD = (() => { const sd = 0.96, o = []; let z = 0; for (let k = -4; k <= 4; k++) { const w = Math.exp(-k * k / (2 * sd * sd)); o.push([k, w]); z += w; } return o.map(([k, w]) => [k, w / z]); })();
  const A0 = +GLSRC.match(/GL_FAST = \{ A0: (\d+)/)[1], Wf = Math.round(+GLSRC.match(/GL_FAST = \{ A0: \d+, S: ([\d.]+)/)[1] * 1000 / RATE), from = C305.Mr0 + A0, to = from + Wf + 8, TT = { from, to, m3: [], m4: [] };
  for (const x of S0) { const [a, b] = GLP.outcomes(x, from, to - from + 1); TT.m3.push(a); TT.m4.push(b); }
  const ch = GLP.chances(S0, TT), P = GLP.spookPlan(ch, from, PD, { last: from + Wf }), P0 = GLP.spookPlan(ch, from, PD, { last: from }), gone = GLP.spookPlan(ch, from + Wf + 1, PD, { last: from + Wf });
  ok(A0 === 39 && P && P.fast && P.A >= from && P.A <= from + Wf && P.p3 >= 0.44 && P.p3 <= 0.5 && P.p4 >= 0.14 && P.p4 <= 0.2 && P0.p3 < P.p3 && gone === null,
    '1i. Fast (laugh + entry): window menu +' + A0 + '..+' + (A0 + Wf) + ' frames: A ' + (P && P.A) + ' (+' + (P && ((P.A - C305.Mr0) * RATE / 1000).toFixed(1)) + ' s): 3 plants ~' + (P && Math.round(100 * P.p3)) + '%, all 4 ~' + (P && Math.round(100 * P.p4)) + '% (at once ' + Math.round(100 * P0.p3) + ' / ' + Math.round(100 * P0.p4) + '); past the window: ' + gone); }
// ---- 1f. the Spook the runner pressed
{ const [s, nc] = GLP.advFrames(parseInt(T.s_menu, 16), T.nc_menu, T.spookA - T.M), r = GLP.rolls(s, nc), [s2] = GLP.advFrames(s, nc, 144);
  const before = watchAt(T.spawnPic - 1), after = watchAt(T.spawnPic), dAfter = idx.get(parseInt(after, 16) >>> 0) - idx.get(s2 >>> 0);
  ok(r.join() === T.rolls.join() && hex(s2) === before && dAfter === 44 && Math.min(...r) >= 0 && Math.max(...r) < 65, '1f. the Spook on tick ' + T.spookA + ' (' + (T.spookA - T.M) + ' frames after the menu): rolls ' + r.join(',') + ' (all 4 fled: q 65+); the seed before A + 144 ' + hex(s2) + ' = the watch ' + before + ', +' + dAfter + ' draws at picture ' + T.spawnPic); }
// ---- 1g. the beep's clock
{ let s = parseInt(T.s_menu, 16), nc = T.nc_menu, n = 0; const d = []; for (let f = T.M; f < T.spookA; f++) { [s, nc] = GLP.advFrames(s, nc, 1); const pic = W.get(hex(s)); if (pic == null) continue; n++; d.push(((T.clean * PIC + (f + trM.sh + C305.frac) * RATE) - pic * PIC) / RATE); }
  const mean = d.reduce((a, v) => a + v, 0) / d.length, worst = Math.max(...d.map(Math.abs));
  ok(n >= 25 && worst <= 1.0 && Math.abs(mean) <= 0.6, '1g. the fade\'s clock (the clean picture + (tick + sh + frac) x ' + RATE + ' ms) against the picture the watch shows each tick ' + T.M + '-' + (T.spookA - 1) + ' on: ' + n + ' seen, mean ' + mean.toFixed(2) + ', worst ' + worst.toFixed(2) + ' frames'); }
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async aim => { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(a => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); if (a) localStorage.setItem('tot-gl-aim', a); } catch (e) {} }, aim); await pg.goto('file://' + page); await pg.waitForTimeout(1500); return pg; };
  const run = (pg, ahead) => pg.evaluate(async ([FX, Dr, EAc, CEV, TW, TK, AH]) => {
    const T = window.__tot, S = window.__shk, G = window.__gl, T0 = performance.now() + 50 + AH, PIC = 1000 / 60, pl = document.getElementById('gl-plan'), box0 = [pl.offsetWidth, pl.offsetHeight], aim0 = document.getElementById('gl-aim').value;
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
    const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, W, Hh); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry] = Dr.region, P = 16, W = FX.laugh.W, H = FX.laugh.H;
    const feed = n => { T.V.src = c; G.frame(T0 + n * PIC, true); T.V.src = null; };
    for (const f of FX.laugh.frames) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const q = b64(f.g4), v = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const u = q[i >> 1]; v[i] = (i & 1 ? u & 15 : u >> 4) * 16 + 8; } paint(v, W, H, rx - P, ry - P, W, H); feed(f.n); await new Promise(z => setTimeout(z, 5)); }
    for (let n = 270; n < 276; n++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); feed(n); }
    const waitText = pl.textContent;
    const [ex, ey, ew, eh] = EAc.region;
    for (const f of FX.entry.frames) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); paint(b64(f.g), EAc.sw, EAc.sh, 310 + 3 * ex, 3 * ey, 3 * ew, 3 * eh); feed(f.n); }
    for (let j = 0; j < 240 && !['planned', 'failed'].includes(G.G().st); j++) await new Promise(z => setTimeout(z, 250));
    const g0 = G.G(), plan0 = g0.plan && { A: g0.plan.A, M: g0.plan.M, p3: g0.plan.p3, p4: g0.plan.p4, beeped: g0.plan.beeped, mode: g0.plan.mode }, text0 = pl.textContent, box1 = [pl.offsetWidth, pl.offsetHeight];
    const E = CEV.filter(e => e.t <= 930 * PIC).map(e => ({ t: T0 + e.t, b: T0 + e.b, draw: e.draw, shine: e.shine, c: e.c }));
    T.v111.ev('CPH.ev.push(...' + JSON.stringify(E) + '); CPH.nEv += ' + E.length); feed(931); await new Promise(z => setTimeout(z, 300));
    const g = G.G(), hx = s => (s >>> 0).toString(16).padStart(8, '0'), by = new Map(); (g.states || []).forEach(s => by.set(hx(s.s) + ':' + s.nc, (by.get(hx(s.s) + ':' + s.nc) || 0) + s.w));
    const tot = [...by.values()].reduce((a, w) => a + w, 0), top = [...by.entries()].sort((a, b) => b[1] - a[1])[0], log = T.v106.SLOG.filter(e => /^gl/.test(e.ev)), pT = TW.reduce((a, k) => a + (by.get(k) || 0), 0) / tot, pTrue = (by.get(TK) || 0) / tot;
    return { st: g.st, pT, pTrue, load: T.v111.ev('GL_FR.LOAD'), Mreal: g.Mreal, Mr0: g.Mr0, seed: (log.find(e => e.ev === 'glSearch') || {}).first, ent: g.ent && { cls: g.ent.cls, conf: g.ent.conf }, top: top && [top[0], top[1] / tot], n: g.states && g.states.length, plan: g.plan && { A: g.plan.A, p3: g.plan.p3, p4: g.plan.p4, M: g.plan.M, cph: g.plan.cph }, planText: pl.textContent,
      aim0, waitText, plan0, text0, box: [box0, box1, [pl.offsetWidth, pl.offsetHeight]], rate: G.G().rate, logPlans: log.filter(e => e.ev === 'glPlan').map(e => ({ mode: e.mode, A: e.A, late: e.late })), beeps: log.filter(e => e.ev === 'glBeep').map(e => e.ok) };
  }, [FX, D.lines.put, EA.FIGHTS.jan15, CEV, TWINS, T.s_menu + ':' + T.nc_menu, ahead]);
  const pg = await open(null), r = await run(pg, 0);
  ok(r.load === LOAD && r.seed && r.seed[0] === T.s0 && r.ent && r.ent.cls === T.entry && r.ent.conf >= 0.8 && Math.abs(menuErr(r.Mreal)) < 0.4 && r.Mr0 === Math.round(r.Mreal),
    '2a. page: the laugh -> ' + (r.seed && r.seed.join(',')) + '; the entry ' + (r.ent && r.ent.cls + ' ' + r.ent.conf) + '; the menu at ' + (r.Mreal && r.Mreal.toFixed(2)) + ' real (g ' + r.Mr0 + ', LOAD ' + r.load + ')');
  ok(r.st === 'planned' && r.top && TWINS.includes(r.top[0]) && r.pTrue >= 0.25 && r.pT >= 0.6 && r.plan && r.plan.cph === 3 && r.plan.M === r.Mr0 && /^Consistent( \d+%)?: A at \+[\d.]+ s: 3 plants ~\d+%, all 4 ~\d+%/.test(r.planText) && r.aim0 === '0.8' && r.logPlans.length && r.logPlans.every(e => e.mode === 'consistent'),
    '2b. page: after the 3 coin starts ' + r.n + ' states, top ' + (r.top && r.top[0] + ' ' + Math.round(100 * r.top[1]) + '%') + ' (the true ' + T.s_menu + ':' + T.nc_menu + ' ' + Math.round(100 * r.pTrue) + '%, with its +-1-frame twins ' + Math.round(100 * r.pT) + '%); ' + r.planText);
  // v306: choosing Fast is stored; a page opened with it stored plans Fast inside its window
  const st = await pg.evaluate(() => { const A = document.getElementById('gl-aim'); A.value = 'fast'; A.dispatchEvent(new Event('change')); return [localStorage.getItem('tot-gl-aim'), window.__tot.v106.SLOG.filter(e => e.ev === 'glAim').map(e => e.mode).join()]; });
  await pg.close();
  const pf = await open(st[0]), f = await run(pf, 20000), fm = /^Fast: A at \+([\d.]+) s: 3 plants ~(\d+)%, all 4 ~(\d+)%/.exec(f.text0 || ''), fA = f.plan0 && f.plan0.A - f.plan0.M, fW = Math.round(3000 / f.rate);
  // v309: the default is Consistent 80% and the mash a 50 % floor (no hold on this B-held clip): Fast's 3 plants ~35 % (v306's q prior: 47)
  ok(st[0] === 'fast' && st[1] === 'fast' && f.aim0 === 'fast' && /^Fast: no plan yet \(/.test(f.waitText),
    '2c. v306: choosing Fast stores it (' + st.join(' / ') + '); a page opened again starts on ' + f.aim0 + ', and says "' + f.waitText + '" while the seed is searched');
  ok(fm && f.plan0 && f.plan0.mode === 'fast' && fA >= 39 && fA <= 39 + fW && f.plan0.p3 >= 0.3 && f.plan0.p3 <= 0.55 && f.plan0.beeped && f.logPlans[0] && f.logPlans[0].mode === 'fast' && f.beeps[0] === true,
    '2d. v306 Fast (before the coin): ' + f.text0 + ' (A = menu + ' + fA + ' frames, the window 39..' + (39 + fW) + '); beeped ' + (f.plan0 && f.plan0.beeped) + '; glPlan modes ' + f.logPlans.map(e => e.mode).join());
  ok([r, f].every(x => x.box.every(b => b[0] === x.box[0][0] && b[1] === x.box[0][1])), '2e. the plan line\'s box never changes (' + r.box.map(b => b.join('x')).join(' ') + ' / ' + f.box.map(b => b.join('x')).join(' ') + ')');
  await pf.close();
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
