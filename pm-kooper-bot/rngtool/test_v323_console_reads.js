// v323: the Glitchless line reads on the runner's console clips (Lantern Ghost x2, General Guy, Lava Piranha x3).
// Fixtures: fixtures/console_v323/*.json.gz - the line region of each clip cut through the page's own capture mapping
// (shkBox with the default CHG_MAP0), 4-bit grey, only the frames around the box. Truth = the seed overlay the runner's
// clips show under the game picture (read by OCR), where the clip has one. The page module's own gbReadPlans run in a vm,
// then the kernel scan and SHK.solve in the page's order (pairs under 24 abs bits; the next read when no seed or > 4).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), H = __dirname;
const SHK = require(path.join(H, 'shared', 'shake_core.js')), GLB = require(path.join(H, 'charge_live', 'gl_bounce.js')), LINES = require(path.join(H, 'charge_live', 'glpb_lines.js'));
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
const kscan = cons => { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; };
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const ctx = { GLB, SHK, console, Math, JSON, Object, Array, Map, Set, Uint8Array, Float64Array, performance: { now: () => 0 } }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(H, 'charge_live', 'glpb_live.js'), 'utf8'), ctx);
const rate = 1000 / (60000 / 1001 / 2);
function read(file) {
  const X = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_v323', file)))), L = SHK.lineOf(LINES[X.id]), all = [];
  for (const f of X.frames) { const g = un4(f.g4, X.W * X.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; all.push({ t: f.t, g, off: det, pres: SHK.presence(L, g, det, 6) }); }
  let tr = null; if (X.truth) { tr = new Map(); let s = parseInt(X.truth, 16) >>> 0; for (let i = 0; i < 6000; i++) { tr.set(s, i); s = GLB.adv(s); } }
  for (const R of ctx.gbReadPlans(L, all, rate)) { const P = R.P; if (!P.chain || P.chain.length < 2) continue;
    for (const c of (P.nAbs < 24 ? GLB.linePairs(SHK, P.chain) : [P.cons])) { P.cons = c; P.A = c.A; const S = SHK.solve(kscan(c), P, 1, 2, 4, L.n);
      if (S.sols.length >= 1 && S.sols.length <= 4) return { read: R.name, seeds: S.sols.map(z => (z.s[0] >>> 0).toString(16)), truth: tr ? S.sols.map(z => tr.get(z.s[0] >>> 0)) : null, id: X.id }; } }
  return { read: null, seeds: [], id: X.id };
}
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const C = [['ck.json.gz', 'Crystal King (mashed page 3, no overlay)', null], ['blg1.json.gz', 'Lantern Ghost clip 1 (B held, no overlay)', null], ['blg2.json.gz', 'Lantern Ghost clip 2 (B held)', true], ['lp1.json.gz', 'Lava Piranha 1 (no overlay)', null], ['lp2.json.gz', 'Lava Piranha 2', true], ['lp3.json.gz', 'Lava Piranha 3', true]];
for (const [f, name, hasTruth] of C) { const r = read(f);
  ok(r.seeds.length === 1 && (!hasTruth || (r.truth[0] != null && r.truth[0] >= 0 && r.truth[0] < 600)), `${name}: read '${r.read}', seed ${r.seeds.join(',') || 'none'}${hasTruth ? `, the overlay seed ${r.truth[0]} advances after it` : ''}`); }
// General Guy with B held: ~1.5 game frames of the box - no read can lock; the page must not hand out a wrong seed
{ const r = read('gg.json.gz'); ok(r.seeds.length === 0, `General Guy (B held, 1.5 game frames visible): no seed (${r.seeds.length}) - hold the box open for this read`); }
// 1b. Lava Piranha 3's first menu relock (the log's coin starts): the page's window from the line (GBF.lp.lineX, gbWin) holds the truth and
// its top state lands on it; the whole [0, 20000] (v320) does not
{ const GBX = vm.runInContext('GBX', ctx), GBF = vm.runInContext('GBF', ctx), Z = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_v323', 'lp3_starts.json'))), rate = 1000 / (60000 / 1001 / 2), A = parseInt(Z.anchor, 16) >>> 0;
  const st = []; let cur = null; for (const [t, d] of Z.starts) { if (!cur || t - cur[cur.length - 1].t > GBX.STRETCH_GAP) { cur = []; st.push(cur); } cur.push({ t, draw: d === 1 ? true : d === 0 ? false : null }); }
  const S1 = st[0], T0 = S1[0].t, E = S1.map(e => ({ f: (e.t - T0) / rate - GBX.LAT, d: e.draw, c: 0.9, t: e.t })).filter(e => e.d != null);
  const G = { k: 'lp', anchorF: Z.tA, ax: GBF.lp.lineX.slice(), T0, rate }, win = ctx.gbWin(G, E), pos = new Map(); { let z = A; for (let i = 0; i < 25000; i++) { pos.set(z, i); z = GLB.adv(z); } }
  const R1 = GLB.relock(A, win[0], win[1], E, null, { keep: 400, sd: 0.5 }), M1 = GLB.merge(R1.states), R0 = GLB.relock(A, 0, 20000, E, null, { keep: 400, sd: 0.5 }), M0 = GLB.merge(R0.states);
  const p1 = pos.get(M1[0].s >>> 0), p0 = pos.get(M0[0].s >>> 0);
  ok(win[0] <= Z.truth && Z.truth <= win[1] && Math.abs(p1 - Z.truth) <= 8 && M1[0].w >= 0.3 && M0[0].w < 0.05, `1b. Lava Piranha 3's first menu (${E.length} starts): the line window [${win}] (${R1.n} candidates) holds the overlay's ${Z.truth}; its top ${p1} at ${Math.round(100 * M1[0].w)} %; v320's [0, 20000] (${R0.n}): top ${Math.round(1000 * M0[0].w) / 10} % at ${p0}`); }
const nodeSeed = {}; for (const f of ['blg2.json.gz', 'ck.json.gz', 'lp2.json.gz']) nodeSeed[f] = read(f).seeds[0];
// ---- 2. the page: the same pictures painted on a 1280x720 capture through the line's box, fed to the page's watcher at the clip's times
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return fin(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  for (const [file, key] of [['blg2.json.gz', 'blg'], ['ck.json.gz', 'ck'], ['lp2.json.gz', 'lp']]) {
    const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
    const X = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_v323', file))));
    const r = await pg.evaluate(async ([LX, D, key]) => {
      const T = window.__tot, S = window.__shk, G = window.__glpb, T0 = performance.now() + 50, t00 = LX.frames[0].t;
      const row = document.querySelector('#gl-route [data-gb="' + key + ':line"]'); if (row) row.click();
      const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, W, Hh); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
      const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry] = D.region, P = 16, W = LX.W, Hh = LX.H;
      const feed = t => { T.V.src = c; G.frame(T0 + t, true); T.V.src = null; };
      for (const f of LX.frames) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const r = b64(f.g4), v = new Uint8Array(W * Hh); for (let i = 0; i < W * Hh; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } paint(v, W, Hh, rx - P, ry - P, W, Hh); feed(f.t - t00); await new Promise(z => setTimeout(z, 2)); }
      const tl = LX.frames[LX.frames.length - 1].t - t00; for (let k = 1; k <= 6; k++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); feed(tl + 17 * k); }
      for (let j = 0; j < 200 && /search|read/.test(G.G(key).st); j++) await new Promise(z => setTimeout(z, 250));
      const g = G.G(key), log = T.v106.SLOG.filter(e => /^gb/.test(e.ev));
      return { st: g.st, anchors: g.anchors, row: g.row && g.row.text, evs: log.map(e => e.ev + (e.read ? ':' + e.read : '')) };
    }, [X, LINES[X.id], key]);
    const near = new Set(); { let z = parseInt(nodeSeed[file], 16) >>> 0; for (let i = 0; i < 4000; i++) { near.add(z); z = GLB.adv(z); } }
    ok(r.st === 'battle' && r.anchors && r.anchors.length === 1 && near.has(r.anchors[0] >>> 0), `2. the page on ${file}: ${r.row} (anchor ${(r.anchors || []).map(a => (a >>> 0).toString(16)).join()} on the node read's seed ${nodeSeed[file]} chain); log ${[...new Set(r.evs)].join(' ')}`);
    await pg.close(); }
  // 3. the route tabs (Normal / Risky) and one panel at a time
  { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto('file://' + page); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); localStorage.setItem('tot-gb-lp', 'bow'); });
    await pg.reload(); await pg.waitForTimeout(1500);
    const st = () => pg.evaluate(() => { const G = window.__glpb, vis = id => getComputedStyle(document.getElementById(id)).display !== 'none';
      return { route: G.route(), sel: [...document.querySelectorAll('#gb-route [data-route]')].filter(b => b.getAttribute('aria-selected') === 'true').map(b => b.dataset.route).join(), lp: G.turns('lp').map(t => t.need).join(','), lpT1: G.turns('lp')[0].what,
        huff: (G.cfg.huff.info || []).join(' | '), heads: [...document.querySelectorAll('#gl-route .glhead')].map(e => (e.querySelector('b') || e).textContent.split(' (')[0]).join(' > '), jr: G.turns('jr').length, hw: G.turns('hw').length, fb1: G.turns('fb1').length, fbchg: !!G.cfg.fb2.chg, jrInfo: (G.cfg.jr.info || []).join(' | '), kept: localStorage.getItem('tot-gb-route'),
        gone: ['gb-lp', 'gb-lp2', 'gb-dd'].filter(id => document.getElementById(id)).length, pan: [vis('gl-panel'), vis('glpb-panel')], h: [document.getElementById('gl-panel').offsetHeight, document.getElementById('glpb-panel').offsetHeight] }; });
    const a = await st();
    ok(a.route === 'risky' && a.sel === 'risky' && a.lp === '5,5,7' && a.jr === 2 && a.hw === 3 && a.fb1 === 3 && a.fbchg && a.gone === 0 && /Sushie/.test(a.huff) && /General Guy > Huff N. Puff > Putrid/.test(a.heads), `3a. v312's Bow setting opens on the Risky route: Lava Piranha ${a.lp} (${a.lpT1}), Jr. Troopa ${a.jr} / Hallway ${a.hw} / Final Bowser phase 1 ${a.fb1} planned turns, phase 2 the Charge read; Huff N. Puff: ${a.huff.slice(0, 60)}…; the LP partner, LP phase 2 and Damage Dodge controls gone (${a.gone} left)`);
    await pg.click('#gb-route [data-route="normal"]'); const b = await st();
    ok(b.route === 'normal' && b.sel === 'normal' && b.kept === 'normal' && b.lp === '4,4,6' && b.jr === 0 && b.hw === 0 && b.fb1 === 0 && !b.fbchg && /Switch to Watt/.test(b.jrInfo) && /Parakarry/.test(b.huff), `3b. the Normal tab: Lava Piranha with Watt ${b.lp}; the endgame as the safe plan's notes (no planned turns; Jr. Troopa: ${b.jrInfo.slice(0, 70)}…), kept ${b.kept}`);
    await pg.click('#gl-route [data-gl="1"]'); const c = await st(); await pg.click('#gl-route [data-gb="ck:line"]'); const d = await st();
    ok(c.pan[0] && !c.pan[1] && !d.pan[0] && d.pan[1] && c.h[0] === d.h[1] && c.h[0] > 0, `3c. one panel at a time: on a Putrid row the Spook panel only, on Crystal King the bounce panel only; both ${c.h[0]} px`);
    const q = await pg.evaluate(() => { const A = document.getElementById('gl-aim'); A.value = 'quick6'; A.dispatchEvent(new Event('change')); const E = window.__tot.v111.ev; return { m: E('glMode()'), w: E('glFastW()'), rate: E('GL.rate || glRate()'), opt: A.selectedOptions[0].textContent, name: E("glModeName({ mode: 'quick' })"), kept: localStorage.getItem('tot-gl-aim') }; });
    ok(q.m.fast && q.m.quick && q.m.S === 6 && Math.abs(q.w * q.rate / 1000 - 6) < 0.05 && q.name === 'Quick' && q.kept === 'quick6', `3e. the Spook's Quick mode: ${q.opt} (a ${q.w}-frame window from the menu + 1.3 s, kept ${q.kept})`);
    await pg.reload(); await pg.waitForTimeout(1500); const e = await st();
    ok(e.route === 'normal' && e.lp === '4,4,6', '3d. after a reload the Normal route is kept (' + e.route + ')'); await pg.close(); }
  ok(!errs.length, '2. no page errors ' + JSON.stringify(errs.slice(0, 3))); await br.close(); fin();
})();
function fin() { console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0); }
