/* High Caps v22: Blooper's intro message - the shake read, the message -> battle model, the hold planner, the carry to the battle read.
 *  1. the model (bl_msg.js msgRun / holdRow) against 5 emulator traces (fixtures/hc22_msg_traces.json, debug core: every rand_int, row
 *     by row from the first full shake row through the hold, the release, the battle load and intro text, to 150-200 menu rows)
 *  2. the world tracker (coin + 4 drips) on the traces: known, and right, before the release on the long holds
 *  3. the planner's battle state = the emulator's (text mashed, no coin in the text): bounces counted on the true stream
 *  4. the 16:54 console clip (held 2.75 s, seed overlay): the page's shifts -> bits; 3 and 4 frames -> one seed over all 2^32 (the
 *     WebAssembly kernel); tracked over all 82 frames (a skipped picture included) with every overlay read by eye matched
 *  5. the 16:38 clip (A pressed at once): its 4 clean frames track from the overlay's seed; the 10-character frame fits chars 2-6
 *  6. the image path: pictures rendered from the template with known shakes -> msgDetect / msgMeasure give the bits back
 *  7. the page (HC=high_caps_standalone.html): a synthetic held message (rendered pictures through __hcPage.sample) -> lock ->
 *     the coin and drips -> a hold plan -> the release rows -> the carry -> the battle's coin shines lock the true state; the
 *     countdown says HOLD; header v22
 * usage: node test_high_caps_hc22.js [FULL=1: the 2^32 searches; default runs them too, ~20 s each] */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
const B = require(path.join(HC, 'bl_msg.js')), BL = require(path.join(H, 'powerbounce', 'blmodel.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const TR = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc22_msg_traces.json'))).traces;
const CODE = { X: 10000, Y: 10000, d: 200, C: 100, s: 15, e: 100, '.': 1 };
function parse(T) { return T.rows.map(r => { const [c, h] = r.split(':'); return { c, s1: parseInt(h, 16) >>> 0 }; }); }
// ---- 1. model vs traces
const trInfo = {};
for (const [name, T] of Object.entries(TR)) {
  const R = parse(T), a = T.a - T.first, r0 = T.m0 - T.first + 5;
  const L = R.findIndex((r, i) => i >= a && (r.c.match(/\./g) || []).length === 2);
  const cn = R.findIndex((r, i) => i >= r0 && r.c.includes('C'));
  const speech = {}; R.forEach((r, i) => { const n = (r.c.match(/s/g) || []).length; if (n) speech[i] = n; });
  const run = fs2 => { let st = { s: R[r0 - 1].s1, cn, drips: fs2.slice() }; const seeds = [];
    for (let r = r0; r < a; r++) { st = B.holdRow(st, r); seeds.push(st.s); }
    return seeds.concat(B.msgRun({ s: st.s, A: a, cn: st.cn, drips: st.drips }, { L, speech, upto: R.length - 1, rows: true }).seeds); };
  // the drops' first draws are found as the model fails to predict them; the rest is predicted (+122 rows after RandInt(200) = v)
  const firsts = []; let bad = -1;
  for (let it = 0; it < 8; it++) { const res = run(firsts); bad = -1;
    for (let i = 0; i < res.length; i++) { const row = r0 + i, burst = R[row].c.includes('e') && !(R[row + 1] && R[row + 1].c.includes('e'));
      if (res[i] !== R[row].s1 && !burst) { bad = row; break; } }
    if (bad < 0) break; if (R[bad].c.includes('d') && !firsts.includes(bad)) firsts.push(bad); else break; }
  trInfo[name] = { R, a, r0, L, cn, speech, firsts };
  ok(bad < 0 && firsts.length <= 4, '1. ' + name + ': ' + (R.length - r0) + ' rows (hold ' + (a - r0) + ', load at A+' + (L - a) + ') every row\'s seed as the model' + (bad >= 0 ? ' - first miss at row ' + bad + ' ' + R[bad].c : '') + ' (drops\' first draws ' + firsts.length + ')');
}
// ---- 2. the world tracker
for (const name of ['long_9abcdef0_480_3_17', 'lk_12345678_300_3_0']) {
  const { R, a, r0 } = trInfo[name]; let Hs = B.worldNew(), readyAt = null;
  for (let r = r0; r < a; r++) { const e = (R[r].c.match(/[dC]/g) || []).length; let s = R[r - 1].s1; for (let i = 0; i < 12; i++) s = B.rint(s, 10000)[0];
    Hs = B.worldRow(Hs, r, e, s); if (readyAt == null && B.worldReady(Hs)) readyAt = r - r0; }
  const w = B.worldReady(Hs), truthC = R.findIndex((x, i) => i >= a && x.c.includes('C'));
  ok(w && w.cn === truthC && readyAt != null, '2. ' + name + ': coin and 4 drips known ' + readyAt + ' rows into the hold; the coin\'s next row ' + (w && w.cn) + ' = the trace\'s ' + truthC);
}
// ---- 3. the planner's battle state on the traces with the text mashed (cad 2-3): the battle row B0's seed is the emulator's
for (const name of ['mt_12345678_60_3_0', 'mt_31415926_45_2_90', 'long_9abcdef0_480_3_17', 'lk_12345678_300_3_0']) {
  const { R, a, r0, L, cn, firsts } = trInfo[name];
  let st = { s: R[r0 - 1].s1, cn, drips: firsts.slice() }; for (let r = r0; r < a; r++) st = B.holdRow(st, r);
  const S = { s: st.s, A: a, cn: st.cn, drips: st.drips }, safe = B.textSafe(S, L), B0 = L + B.TEXT_AT + B.TEXT_SPAN, bs = B.battleState(S, L, B0);
  const truth = R[B0 - 1].s1;
  if (safe) ok(bs.s === truth, '3. ' + name + ': text-safe; the battle state at row B0 = A+' + (B0 - a) + ' is the emulator\'s (' + bs.s.toString(16) + ')');
  else ok(true, '3. ' + name + ': a coin falls in the text: the plan would not use it (textSafe false)');
}
// the hold planner on a trace's state: plans exist and a phase's battle state at its release gives the planned cap there
{ const { R, a, r0, cn, firsts } = trInfo['long_9abcdef0_480_3_17']; let st = { s: R[r0 - 1].s1, cn, drips: firsts.slice() }; for (let r = r0; r < r0 + 120; r++) st = B.holdRow(st, r);
  const bounces = (s, nc) => BL.blBounces(s, 0, { coinNext: nc, dmg0: 1, per: 26 });
  const S0 = { s: st.s, A: r0 + 120, cn: st.cn, drips: st.drips }, t0 = Date.now(), sc = B.holdScan(S0, r0 + 150, r0 + 150 + 300, 90, 300, bounces), best = B.holdBest(sc, 3), pick = B.holdPick(sc, best.K, 3);
  // re-derive: walk to the pick's release and count the bounce at its planned frame for phase 0
  let c = { s: S0.s, cn: S0.cn, drips: S0.drips }; for (let r = S0.A; r < pick.A; r++) c = B.holdRow(c, r);
  let Lr = pick.A + B.LOAD_MIN; while (Lr % 3) Lr++; const B0 = Lr + B.TEXT_AT + B.TEXT_SPAN, bs = B.battleState({ s: c.s, A: pick.A, cn: c.cn, drips: c.drips }, Lr, B0);
  let s = bs.s, nc = bs.nc; const d = pick.d[0] - B0; for (let k = 0; k < d; k++) { if (k === nc) { const q = B.rint(s, 100); s = q[0]; nc += q[1] >= 70 ? 48 : 24; } s = B.adv(s); }
  const got = bounces(s, nc - d);
  ok(best.K >= 18 && pick && got === pick.hi[0], '3. hold plan over 10 s of holds x 10 s of presses (' + (Date.now() - t0) + ' ms): ' + best.K + '+ on all 3 load phases, release row ' + pick.A + ' (' + ((pick.A - S0.A) / 30).toFixed(1) + ' s on), phase 0 re-counted ' + got); }
// ---- 4. the 16:54 clip
const C54 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc22_clip1654.json')));
const bits54 = B.shiftsToBits(C54.rel);
ok(bits54.reduce((a, b) => a + b.filter(x => x != null).length, 0) === 82 * 12, '4. 16:54: 82 game frames, every character axis read both ways: 984 of 984 bits');
let wasmX = null;
{ const buf = Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64'); wasmX = new WebAssembly.Instance(new WebAssembly.Module(buf), {}).exports; }
function wsearch(obs) { const X = wasmX, M = new Uint32Array(X.memory.buffer), c = B.shakeCons(obs, null), n = c.abs.length;
  c.abs.forEach((x, i) => { M[X.ptrA() / 4 + i] = x.a >>> 0; M[X.ptrC() / 4 + i] = x.c >>> 0; M[X.ptrB() / 4 + i] = x.b; });
  const hits = []; for (let k = 0; k < 256; k++) { const m = X.scan((k * 0x1000000) >>> 0, 0x1000000, n, 1024); for (let i = 0; i < m; i++) hits.push(M[X.ptrOut() / 4 + i] >>> 0); }
  return hits.filter(s => B.shakeCheck(s, obs, null).miss === 0); }
for (const J of [3, 4]) { const t0 = Date.now(), obs = []; for (let j = 0; j < J; j++) obs.push({ j, bits: bits54[j] }); const h = wsearch(obs);
  ok(h.length === 1 && h[0] === parseInt(C54.seed0, 16), '4. 16:54: ' + J + ' frames (' + J * 12 + ' bits), all 2^32 seeds (WebAssembly, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s one thread): ' + h.map(x => x.toString(16)).join(',') + ' (the overlay\'s)'); }
{ let s = parseInt(C54.seed0, 16) >>> 0, miss = 0, okOv = 0, nOv = 0, skips = 0; const ov = C54.overlay;
  for (let j = 0; j < bits54.length; j++) { const [b, se] = B.shakeBits(s, 12); bits54[j].forEach((x, i) => { if (x != null && x !== b[i]) miss++; });
    const f = C54.frames[j]; if (ov[f]) { nOv++; if ((se >>> 0).toString(16).padStart(8, '0') === ov[f]) okOv++; }
    if (j + 1 < bits54.length) { const t = B.trackNext(se, bits54[j + 1], 1); if (t.extra >= 12) skips++; s = t.s; } }
  ok(miss === 0 && okOv === nOv && skips === 1, '4. 16:54: tracked over all 82 frames, 0 bit misses, ' + okOv + ' of ' + nOv + ' overlays read by eye match, ' + skips + ' skipped picture (13 draws)'); }
// ---- 5. the 16:38 clip
{ const C38 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc22_clip1638.json'))), sA = parseInt(C38.seedA, 16) >>> 0;
  // relative shifts against frame 61 -> the bits of frames 63/65/67 relative: check each against the true stream (bit_j - bit_0)
  let s = sA, b0 = null, miss = 0, n = 0, ovOk = 0; const fr = C38.frames;
  for (let k = 0; k < 4; k++) { const [b, se] = B.shakeBits(s, 12); if (!b0) b0 = b; C38.rel[k].forEach((x, i) => { if (x != null) { n++; if (x !== b[i] - b0[i]) miss++; } });
    if ((se >>> 0).toString(16).padStart(8, '0') === C38.overlay[fr[k]]) ovOk++; s = B.adv(se); }
  // the 10-character frame (chars 2-6): its measured char-5 shift against the 10 draws after the next step
  const [b10] = B.shakeBits(s, 10), r69 = C38.rel[4]; let m10 = 0, n10 = 0; for (let c = 1; c < 6; c++) for (let ax = 0; ax < 2; ax++) { const x = r69[2 * c + ax]; if (x != null) { n10++; if (x !== b10[2 * (c - 1) + ax] - b0[2 * c + ax]) m10++; } }
  ok(miss <= 1 && ovOk === 4 && n10 > 0 && m10 === 0, '5. 16:38: 4 clean frames from 3069c396: ' + (n - miss) + ' of ' + n + ' shifts, 4 of 4 overlays; the 10-character frame\'s ' + n10 + ' readable shifts fit chars 2-6'); }
// ---- 6. the image path: rendered pictures
const TMPL = new Uint8Array(Buffer.from(fs.readFileSync(path.join(HC, 'bl_msg_tmpl.b64'), 'utf8').trim(), 'base64'));
function render(bits, drawn) {     // the region at 3 samples a game px: the template's characters, each moved by its x / y bit
  const S = 3, W = 208 * S, Hh = 54 * S, g = new Uint8Array(W * Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) g[y * W + x] = TMPL[Math.floor(y / S) * 208 + Math.floor(x / S)];
  const bg = TMPL[2 * 208 + 2];
  B.CHARS.forEach(([x0, x1], k) => { if (drawn && !drawn[k]) { for (let y = B.CY[0] * S; y < B.CY[1] * S; y++) for (let x = x0 * S; x < x1 * S; x++) g[y * W + x] = bg; return; }
    const dx = bits ? bits[2 * k] : 0, dy = bits ? bits[2 * k + 1] : 0; if (!dx && !dy) return;
    const src = new Uint8Array(g); for (let y = B.CY[0] * S; y < B.CY[1] * S; y++) for (let x = x0 * S; x < x1 * S; x++) { const sx = x - dx * S, sy = y - dy * S; g[y * W + x] = src[sy * W + sx]; } });
  for (let i = 0; i < g.length; i++) g[i] = Math.max(0, Math.min(255, g[i] + ((i * 2654435761 >>> 27) % 7) - 3));     // a little noise
  return g; }
{ let s = 0x13579bdf, ref = null, roff = null, good = 0, tot = 0; const b0 = B.shakeBits(s, 12)[0];
  for (let j = 0; j < 8; j++) { const [b, se] = B.shakeBits(s, 12); s = B.adv(se); const g = render(b), det = B.msgDetect(g, TMPL); if (!ref) { ref = g; roff = det; }
    const m = B.msgMeasure(g, ref, det, roff); m.rel.forEach((x, i) => { tot++; if (x === b[i] - b0[i]) good++; }); }
  ok(good === tot, '6. 8 rendered frames (noise +-3): msgMeasure reads ' + good + ' of ' + tot + ' shifts right'); }
// ---- 7. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  // the synthetic fight: a held message from row 0 (world: coin row 7, drops at 30 / 95 / 160 / 222), released on the plan's row
  // (or row 420 without one), phase 0, the text mashed; frames: rendered pictures through __hcPage.sample
  const W0 = { s: 0x2468ace1, cn: 7, drips: [30, 95, 160, 222] }, rate = 1000 / 29.92;
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: false })); localStorage.setItem('hc-blmsg-cfg', JSON.stringify({ on: true, hold: 20, win: 10, target: 0, m28: true }));     /* v28: v22's 20 s limit, no target */ } catch (e) {} }); /* v24: the Blooper plan (on by default) does not hold; this test is v22's hold planner */ await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { window.__hcPage.onTarget = () => false; window.__hcPage.consoleRate = () => 1000 / 29.92; });
  const tmplB64 = fs.readFileSync(path.join(HC, 'bl_msg_tmpl.b64'), 'utf8').trim();
  // rows as bits (12 a row; 10 / 8 for the closing rows), computed here with the model; the page renders them
  const rows = []; let c = { s: W0.s >>> 0, cn: W0.cn, drips: W0.drips.slice() };
  for (let r = 0; r < 1200; r++) { const [b] = B.shakeBits(c.s, 12); rows.push({ b, s: c.s, cn: c.cn, drips: c.drips.slice() }); c = B.holdRow(c, r); }
  const res = await pg.evaluate(async ([rowsB, tmplB64, rate]) => {
    const BM = window.BLMSG, S = 3, Wd = 208 * S, Hh = 54 * S, tm = Uint8Array.from(atob(tmplB64), ch => ch.charCodeAt(0));
    const render = (bits, drawn) => { const px = new Uint8ClampedArray(Wd * Hh * 4); const bg = tm[2 * 208 + 2];
      for (let y = 0; y < Hh; y++) for (let x = 0; x < Wd; x++) { let v = tm[Math.floor(y / S) * 208 + Math.floor(x / S)];
        for (let k = 0; k < 6; k++) { const [x0, x1] = BM.CHARS[k]; if (x >= x0 * S && x < x1 * S && y >= BM.CY[0] * S && y < BM.CY[1] * S) { if (drawn && !drawn[k]) v = bg; else { const sx = x - bits[2 * k] * S, sy = y - bits[2 * k + 1] * S; v = tm[Math.floor(sy / S) * 208 + Math.floor(sx / S)]; } } }
        const i = 4 * (y * Wd + x); px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255; } return px; };
    let cur = null; window.__hcPage.sample = (box, w, h) => (w === Wd ? cur : new Uint8ClampedArray(w * h * 4));
    const X = window.BLMSGX, t0 = performance.now() + 50, out = { lockRow: null, planAt: null, plan: null, count: null };
    const feed = async (r, bits, drawn) => { cur = render(bits, drawn); const t = t0 + r * rate; window.hcxFrame(t, true); window.hcxFrame(t + rate / 2, true); };
    let A = null;
    for (let r = 0; r < 1100; r++) {
      await feed(r, rowsB[r]);
      if (X.st === 'locked' && out.lockRow == null) out.lockRow = r;
      if (X.searching || X.scan) { while (X.searching || X.scan) await new Promise(z => setTimeout(z, 50)); }
      if (X.plan && !X.plan.none && out.plan == null) { out.plan = { A: X.plan.A, K: X.plan.K, hi: X.plan.hi, d: X.plan.d }; out.planAt = r;
        await new Promise(z => setTimeout(z, 150)); const e = document.getElementById('hc-count-big'), l1 = document.getElementById('hc-count-l1'); out.count = [e && e.textContent, l1 && l1.textContent]; }
      if (out.plan && r === out.plan.A) { A = r; break; }
      if (!out.plan && r === 1050) { A = r; break; }
    }
    out.A = A; return { out, st: X.st, msg: X.msg, world: X.worldMsg };
  }, [rows.map(x => x.b), tmplB64, rate]);
  ok(res.out.lockRow != null && res.out.lockRow <= 12, '7. page: locked on row ' + res.out.lockRow + ' (' + res.msg + ')');
  ok(res.out.plan && res.out.plan.K >= 18, '7. page: hold plan ' + JSON.stringify(res.out.plan) + ' made on row ' + res.out.planAt);
  ok(res.out.count && res.out.count[0] && /Hold|Release/.test(res.out.count[1] || ''), '7. countdown while holding: ' + JSON.stringify(res.out.count));
  // release on row A: rows A..A+3 shake 12, A+4 10 (chars 2-6), A+5 8 (3-6), then the box is gone
  const A = res.out.A; let sA = rows[A].s; const cl = [];
  { let s = sA, cn = rows[A].cn, dr = rows[A].drips.slice(), r = A;     // the closing rows with the world's draws (drips, coin) between
    for (const [nd, c0] of [[12, 0], [12, 0], [12, 0], [12, 0], [10, 1], [8, 2]]) { const [b, se] = B.shakeBits(s, nd); const full = new Array(12).fill(0); for (let i = 0; i < nd; i++) full[2 * c0 + i] = b[i];
      cl.push({ full, drawn: [0, 1, 2, 3, 4, 5].map(k => k >= c0 && k < c0 + nd / 2) }); s = se;
      for (let j = 0; j < dr.length; j++) if (dr[j] === r) { const q = B.rint(s, 200); s = q[0]; dr[j] = r + q[1] + B.DRIP_K; }
      if (r === cn) { const q = B.rint(s, 100); s = q[0]; cn += q[1] >= 70 ? 48 : 24; } s = B.rint(s, 1)[0]; r++; } }
  // the true battle (phase: the first row >= A + 99 with row % 3 == 0 in the page's rows) - its coin shines
  let Lr = A + B.LOAD_MIN; while (Lr % 3) Lr++; const B0 = Lr + B.TEXT_AT + B.TEXT_SPAN, wA = { s: sA, A, cn: rows[A].cn, drips: rows[A].drips };
  const bs = B.battleState(wA, Lr, B0); const shines = []; { let s = bs.s, nc = bs.nc; for (let k = 0; k < 900 && shines.length < 4; k++) { if (k === nc) { const before = s; const q = B.rint(s, 100); s = q[0]; nc += q[1] >= 70 ? 48 : 24; if (q[1] >= 70) shines.push({ row: B0 + k, before }); } s = B.adv(s); } }
  const r2 = await pg.evaluate(async ([cl, A, shines, rate, tmplB64]) => {
    const BM = window.BLMSG, S = 3, Wd = 208 * S, Hh = 54 * S, tm = Uint8Array.from(atob(tmplB64), ch => ch.charCodeAt(0)), X = window.BLMSGX;
    const render = (bits, drawn) => { const px = new Uint8ClampedArray(Wd * Hh * 4); const bg = tm[2 * 208 + 2];
      for (let y = 0; y < Hh; y++) for (let x = 0; x < Wd; x++) { let v = tm[Math.floor(y / S) * 208 + Math.floor(x / S)];
        for (let k = 0; k < 6; k++) { const [x0, x1] = BM.CHARS[k]; if (x >= x0 * S && x < x1 * S && y >= BM.CY[0] * S && y < BM.CY[1] * S) { if (drawn && !drawn[k]) v = bg; else { const sx = x - bits[2 * k] * S, sy = y - bits[2 * k + 1] * S; v = tm[Math.floor(sy / S) * 208 + Math.floor(sx / S)]; } } }
        const i = 4 * (y * Wd + x); px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255; } return px; };
    const t00 = X.lock.t0 - X.lock.rows[0].row * rate;     // the page's row 0 time (rows counted from the search's first frame)
    const rowOff = X.lock.j0;     // page rows start at the search window's first frame
    let cur = null; window.__hcPage.sample = (box, w, h) => (w === Wd ? cur : new Uint8ClampedArray(w * h * 4));
    for (let k = 1; k < cl.length; k++) { cur = render(cl[k].full, cl[k].drawn); const t = X.lock.t0 + (A + k - rowOff) * rate; window.hcxFrame(t, true); window.hcxFrame(t + rate / 2, true); }
    cur = new Uint8ClampedArray(Wd * Hh * 4).fill(30); for (let k = 0; k < 14; k++) window.hcxFrame(X.lock.t0 + (A + 6 + k - rowOff) * rate, true);
    const rel = X.release, carry = X.carry, ch = window.BLX && window.BLX.ch;
    // the battle's shines, seen 6 frames after their draws
    for (const sh of shines.slice(0, 3)) { window.hcxShine(X.lock.t0 + (sh.row - rowOff + 6) * rate + 3); await new Promise(z => setTimeout(z, 30)); }
    const L = window.HCX && window.HCX.blooper;
    return { rel, carry: carry && { F: carry.F, n: carry.n, span: carry.span }, ch: !!(ch && ch.msg), lock: L ? { seeds: (L.seeds || []).map(s => s >>> 0), cands: L.cands.length, s: L.cands[0].s >>> 0 } : null, msg: window.BLX && window.BLX.msg,
      log: window.__tot.v106.SLOG.filter(e => /^blMsg|^blCh/.test(e.ev)).slice(-12).map(e => e.ev + JSON.stringify(Object.assign({}, e, { t: undefined, ev: undefined }))), st: X.st, lastRow: X.lock && X.lock.rows[X.lock.rows.length - 1].row, nfr: X.fr.length, ver: document.getElementById('ver').textContent };
  }, [cl, A, shines, rate, tmplB64]);
  ok(r2.rel && r2.rel.A === A - 0 && !r2.rel.est, '7. page: release seen on row ' + (r2.rel && r2.rel.A) + ' (the closing box\'s 10-character frame), the planned ' + A);
  ok(r2.carry && r2.carry.span <= 16 && r2.ch, '7. page: the battle carried to the Blooper read: ' + JSON.stringify(r2.carry));
  const want = shines[1] ? shines[1].before >>> 0 : null;
  ok(r2.lock && r2.lock.cands === 1 && r2.lock.s === (shines[2].before >>> 0), '7. page: the battle\'s 3 shines lock one state, the true one (the seed before the 3rd shine\'s draw ' + (shines[2].before >>> 0).toString(16) + '; ' + JSON.stringify(r2.lock) + '; ' + r2.msg + ')');
  ok(/^v(2[2-9]|[3-9][0-9])(\.\d+)?$/.test(r2.ver), '7. header ' + r2.ver); ok(!errs.length, '7. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  if (fails) console.log('log tail', r2.st, r2.lastRow, r2.nfr, r2.log.join('\n'));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
