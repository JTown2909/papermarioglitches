/* ChargeTime v312: Glitchless - the Power Bounce fights (charge_live/gl_bounce.js, glpb_live.js, glpb_lines.js; README "v312").
 *  1. pure (node):
 *     a. the bounce model against 151 emulator chains (fixtures/glpb_chains.json: JP ROM, the route's own turns of Big Lantern Ghost,
 *        General Guy's tank, Lava Piranha phase 1 / 2 and Crystal King, the seed written at frame 0 of the target screen, the target A on a
 *        random frame): GLB.bounces gives the emulator's hits on every one;
 *     b. the damage and the Crystal King plans: the runner's 5 + 4 + 4 does 71 (>= 70), the fewest-bounces splits, the turn's need;
 *     c. the four fights' lines read off held pictures (fixtures/glpb_line_*.json.gz: synthetic 1280x720 captures of emulator renders,
 *        charge_live/tools/glpb) by the v275 generic reader (General Guy's 7 glyphs on a two-frame anchor): one seed each, on the emulator's stream;
 *     d. the relock and the plan on the emulator's own coin (fixtures/glpb_e2e.json: per fight, 20 s of the bounce menu's coin draws as spin
 *        starts +-0.3 frame, the anchor a random 0..20000 draws back): the plan's frame again, and the emulator pressed on it (and +-1)
 *        dealt the needed count;
 *  2. the page: the route in story order (Big Lantern Ghost, General Guy, Putrid Piranhas, Lava Piranha, Crystal King), the panel, a row
 *     click, the line read through the page's pictures, the coin's starts -> the relock, the plan line and the beeps; the settings kept.
 * usage: node test_v312_glitchless_pb.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const GLB = require(path.join(H, 'charge_live', 'gl_bounce.js')), SHK = require(path.join(H, 'shared', 'shake_core.js')), LINES = require(path.join(H, 'charge_live', 'glpb_lines.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');
// ---- 1a. the model against the emulator's chains
{ const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_chains.json'))), bad = [], by = {};
  for (const c of F.cases) { const k = F.cfg[c.cfg], o = { s: parseInt(c.seed, 16), nc: c.nc }; if (k.lantern) o.lantern = true; if (k.bits) o.bits = k.bits;
    const h = GLB.bounces(o, c.d, k); by[c.cfg] = (by[c.cfg] || 0) + 1; if (h !== c.hits) bad.push([c.cfg, c.seed, c.d, h, c.hits]); }
  ok(F.cases.length >= 150 && !bad.length, '1a. the bounce model = the emulator on ' + (F.cases.length - bad.length) + ' / ' + F.cases.length + ' chains (' + Object.entries(by).map(([k, n]) => k + ' ' + n).join(', ') + ')' + (bad.length ? ' bad ' + JSON.stringify(bad.slice(0, 3)) : '')); }
// ---- 1b. damage, Crystal King's plans
{ const d = GLB.dmgOf, th = GLB.thresholds;
  const ck = d(5, 9) + d(4, 6) + d(4, 6), sp = GLB.ckSplits(70, [9, 6, 6]), need2 = GLB.ckNeed(70, 9, 2, 6, 4), need3 = GLB.ckNeed(70 - 35, 6, 1, 6, 4), need4 = GLB.ckNeed(70 - 35 - 18, 6, 0, 6, 4);
  ok(ck === 71 && sp[0][0].join('+') === '5+4+4' && need2 === 5 && need3 === 4 && need4 === 4 && d(5, 6) * 2 === 40 && d(4, 6) + d(4, 7) === 40 && th(75).slice(0, 5).join() === '150,112,84,63,47' && th(70).slice(0, 5).join() === '140,98,68,47,32',
    '1b. Crystal King 5 + 4 + 4 = ' + ck + ' (>= 70), fewest bounces ' + sp.slice(0, 4).map(r => r[0].join('+') + ' ' + r[1]).join(', ') + '; the needs ' + [need2, need3, need4].join(' / ') + '; Big Lantern Ghost 5 + 5 = 40, Lava Piranha 4 + 4 = 40; the caps v75 ' + th(75).slice(0, 5).join() + ', v70 ' + th(70).slice(0, 5).join()); }
// ---- 1c. the four lines read (synthetic captures of held emulator renders)
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const RATE = 1000 / (60000 / 1001 / 2), LXS = {}; for (const id of ['blg', 'gg', 'lp', 'ck']) LXS[id] = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'glpb_line_' + id + '.json.gz'))));
const LX = LXS.blg; let lineSeed = null;
// the page's read (glpb_live.js gbAnalyse): the pictures showing 90 %+ of the glyphs, the last 2 dropped, every glyph drawn every frame; a short line's
// anchor on two frames in a row (GLB.linePairs); the 2^32 search, then SHK.solve with 1-2 draws between frames (the step, the coin)
for (const [id, n] of [['blg', 34], ['gg', 7], ['lp', 19], ['ck', 42]]) {
  const X = LXS[id], L = SHK.lineOf(LINES[id]), fr = [];
  for (const f of X.frames) { const g = un4(f.g4, X.W * X.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= Math.ceil(0.9 * L.n)) fr.push({ f: f.f, t: f.f * RATE, g, off: det, pres }); }
  const P = SHK.plan(L, fr.slice(0, -2), { clip: 'draw', rate: RATE }), t0 = Date.now();
  P.chain.forEach(c => { c.list = Array.from({ length: L.n }, (_, k) => k); }); let cons = SHK.anchorCons(P.chain); P.A = cons.A;
  const pairs = cons.nAbs < 24 ? GLB.linePairs(SHK, P.chain) : null; let R = { sols: [] }, hits = [];
  for (let k = 0; k < (pairs ? pairs.length : 1) && !R.sols.length; k++) { if (pairs) { cons = pairs[k]; P.A = cons.A; } P.cons = cons; hits = kscan(cons); R = SHK.solve(hits, P, 1, 2, 4, L.n); }
  const s = R.sols[0] && R.sols[0].s[0]; let at = null; { let x = parseInt(X.truth.s0[0], 16); for (let i = 0; i < 8000; i++) { if (x === s) { at = i; break; } x = GLB.adv(x); } }
  if (id === 'blg') lineSeed = R.sols.length ? R.sols.map(z => z.s[z.s.length - 1] >>> 0) : null;
  ok(L.n === n && R.sols.length === 1 && at != null, '1c. ' + LINES[id].what.split(':')[0] + '\'s line (' + n + ' glyphs) off ' + fr.length + ' held pictures: chain ' + P.chain.length + ', ' + cons.nAbs + ' anchor bits' + (pairs ? ' (two frames)' : '') + ', ' + hits.length + ' kernel hits -> ' + R.sols.map(z => hex(z.s[0])).join(', ') + ' (' + R.pass + '), on the emulator\'s stream ' + at + ' draws after its frame ' + X.truth.k0 + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
}
// ---- 1d. relock + plan on the emulator's own coin, and the emulator's hits on the planned frame
const E2E = fs.existsSync(path.join(H, 'fixtures', 'glpb_e2e.json')) ? JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_e2e.json'))) : [];
{ const per = {}; let same = 0, hit = 0, spread = 0, n = 0, ms = 0;
  for (const r of E2E) { const q = r.q, t0 = Date.now(), R = GLB.relock(q.anchor >>> 0, 0, q.W, q.events, q.kind, { keep: 400 }), S = GLB.merge(R.states).slice(0, 48);
    const T = GLB.table(S, R.g0, q.from, q.N, q.c), C = GLB.chances(S, T, q.need, [[-1, 0.25], [0, 0.5], [1, 0.25]]), P = GLB.plan(C, q.from, q.from, q.aim || 0.9); ms += Date.now() - t0;
    n++; if (P.A === r.out.A) same++; if (r.hits['0'] >= q.need) hit++; if (['-1', '0', '1'].every(k => r.hits[k] >= q.need)) spread++;
    const k = r.state.replace('.st', ''); per[k] = per[k] || [0, 0, 0]; per[k][0]++; if (r.hits['0'] >= q.need) per[k][1]++; per[k][2] += P.p; }
  ok(n >= 40 && same === n && hit >= n - 2, '1d. relock + plan on the emulator\'s coin (20 s of starts, the anchor 0-20000 draws back): ' + same + ' / ' + n + ' plans again on the same frame (' + Math.round(ms / Math.max(1, n)) + ' ms each); the emulator pressed on it: the needed count ' + hit + ' / ' + n + ', on -1 / 0 / +1 all ' + spread + ' / ' + n + ' (' + Object.entries(per).map(([k, v]) => k + ' ' + v[1] + '/' + v[0] + ' p~' + Math.round(100 * v[2] / v[0]) + '%').join(', ') + ')'); }
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r0 = await pg.evaluate(() => ({ rows: [...document.querySelectorAll('#gl-route li')].map(e => e.textContent), heads: [...document.querySelectorAll('#gl-route .glhead')].map(e => e.textContent), cur: window.__glpb.R().cur, panel: !document.getElementById('glpb-panel').hidden, h: document.getElementById('glpb-panel').offsetHeight }));
  const order = ['Big Lantern Ghost', 'General Guy', 'Putrid Piranha laugh', 'Putrid Piranhas', 'Lava Piranha', 'Crystal King'].map(s => r0.heads.findIndex(h => h.startsWith(s)));
  ok(order.every((v, i) => v >= 0 && (!i || v > order[i - 1])) && r0.cur === 'blg' && r0.panel && r0.h > 0, '2a. the route in story order: ' + r0.heads.map(h => h.split(' (')[0].split(' "')[0]).join(' → ') + '; on Big Lantern Ghost, its panel shown (' + r0.h + ' px)');
  // the line through the page's pictures
  const r1 = await pg.evaluate(async ([LX, D]) => {
    const T = window.__tot, S = window.__shk, G = window.__glpb, FR = T.v111.ev('consoleRate()'), T0 = performance.now() + 50;
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
    const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, W, Hh); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry] = D.region, P = 16, W = LX.W, Hh = LX.H;
    const feed = g => { T.V.src = c; G.frame(T0 + g * FR, true); T.V.src = null; };
    for (const f of LX.frames) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const r = b64(f.g4), v = new Uint8Array(W * Hh); for (let i = 0; i < W * Hh; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } paint(v, W, Hh, rx - P, ry - P, W, Hh); feed(f.f); await new Promise(z => setTimeout(z, 2)); }
    for (let g = LX.frames.length; g < LX.frames.length + 4; g++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); feed(g); }
    for (let j = 0; j < 160 && G.G('blg').st === 'search'; j++) await new Promise(z => setTimeout(z, 250));
    const g = G.G('blg'), log = T.v106.SLOG.filter(e => /^gb/.test(e.ev));
    return { st: g.st, anchors: g.anchors, row: g.row.text, evs: log.map(e => e.ev), cats: [...new Set(log.map(e => e.cat))], rows: [...document.querySelectorAll('#gl-route li')].map(e => e.textContent) };
  }, [LX, LINES.blg]);
  ok(r1.st === 'battle' && r1.anchors && lineSeed && r1.anchors.length === lineSeed.length && r1.anchors.every((a, i) => { let z = lineSeed[i]; for (let d = 0; d <= 3 * 69; d++) { if (z === (a >>> 0)) return true; z = GLB.adv(z); } return false; }) && /read ✓/.test(r1.row), '2b. the page reads the line: ' + r1.row + ' (anchor ' + (r1.anchors || []).map(hex).join() + ' on the node read\'s last-frame seed, 0-3 frames on (v323: the page keeps the last whole pictures) ' + (lineSeed || []).map(hex).join() + '); log ' + [...new Set(r1.evs)].join(' '));
  // the coin: the e2e fixture's first Big Lantern Ghost T1 trial (its anchor set on the page), its starts fed as the coin read gives them
  const tr = E2E.find(t => t.state === 'blg_t1.st');
  if (tr) {
    const r2 = await pg.evaluate(async ([tr]) => {
      const T = window.__tot, G = window.__glpb, FR = T.v111.ev('consoleRate()'), g = G.G('blg'), now = performance.now(), T0 = now - 650 * FR;     // the starts of the last ~21 s
      g.anchors = [tr.q.anchor >>> 0]; g.anchorT = T0 - 1; g.turn = 0; g.stretch = 1; g.ev0 = null; g.lastEvT = null; g.evN = 0; g.st = 'battle';     // the partner's stretch counted: this is T1's bounce menu
      const E = tr.q.events.map(e => ({ t: T0 + (e.f + 1 + 5.2) * FR, b: T0 + (e.f + 1) * FR, draw: e.d, shine: null, c: e.c }));
      T.v111.ev('CPH.ev.push(...' + JSON.stringify(E) + '); CPH.nEv += ' + E.length);
      G.frame(performance.now(), true); await new Promise(z => setTimeout(z, 300));
      for (let j = 0; j < 50 && !g.plan; j++) await new Promise(z => setTimeout(z, 100));     // v326: a wide relock runs in a worker (glpb_relockw.js)
      const P = g.plan, log = T.v106.SLOG.filter(e => /^gb(Relock|Plan|Beep|Stretch)/.test(e.ev));
      return { plan: P && { A: P.A, p: P.p, need: P.need, beeped: P.beeped, g0: P.g0 }, text: document.getElementById('gb-plan').textContent, badge: document.getElementById('gb-badge').textContent, evs: log.map(e => e.ev), relock: (log.find(e => e.ev === 'gbRelock') || {}), g0: g.L && g.L.g0, beeps: T.v106.st().series ? 1 : 0 };
    }, [tr]);
    // the page's frames run from its first stretch start (g0 = its first drawing start - 2); the fixture's from the state's frame 0
    const shift = r2.g0 != null ? r2.g0 - (Math.floor(tr.q.events.find(e => e.d).f) - 2) : 0;
    ok(r2.plan && r2.plan.need === 5 && r2.plan.p >= 0.85 && /^T1 Bounce ×5 needed: A at \+[\d.]+ s, \d+%/.test(r2.text) && r2.evs.includes('gbRelock') && r2.evs.includes('gbPlan'),
      '2c. the coin\'s starts on the page: relock ' + JSON.stringify({ starts: r2.relock.starts, top: r2.relock.top, ms: r2.relock.ms }) + ' -> ' + r2.text + ' (planned frame ' + (r2.plan && r2.plan.A) + ' on the page\'s clock, the node plan ' + (tr.out.A + shift) + ' with the earliest frame the fixture\'s; beeped ' + (r2.plan && r2.plan.beeped) + ', badge ' + r2.badge + ')');
  }
  // a row click, the settings
  const r3 = await pg.evaluate(() => { document.querySelector('#gl-route [data-gb="ck:line"]').click(); const a = window.__glpb.R().cur, t = document.getElementById('gb-title').textContent, st = document.getElementById('gb-status').textContent;
    document.querySelector('#gb-route [data-route="risky"]').click(); const lp = window.__glpb.turns('lp').map(t => t.need).join(',');
    document.querySelector('#gl-route [data-gl="1"]').click(); return { a, t, st, lp, kept: localStorage.getItem('tot-gb-route') === 'risky' ? 'bow' : localStorage.getItem('tot-gb-route'), b: window.__glpb.R().cur, hidden: document.getElementById('glpb-panel').hidden && getComputedStyle(document.getElementById('glpb-panel')).display === 'none' && getComputedStyle(document.getElementById('gl-panel')).display !== 'none' }; });
  ok(r3.a === 'ck' && /Crystal King/.test(r3.t) && /fewest bounces: 5\+4\+4 \(71\)/.test(r3.st) && r3.lp === '5,5,7' && r3.kept === 'bow' && r3.b === 'put' && r3.hidden, '2d. a Crystal King row click: ' + r3.t + ' · ' + r3.st.split('\n').find(l => /fewest/.test(l)) + '; Lava Piranha with Bow: the needs ' + r3.lp + ' (the Risky route tab, kept ' + r3.kept + '); a Putrid row puts the route there (the panel hidden)');
  ok(!errs.length && r1.cats.length === 1 && r1.cats[0] === 'glitchless', '2e. no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : '') + '; every gb event in category glitchless');
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
