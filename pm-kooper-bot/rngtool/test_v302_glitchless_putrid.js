/* ChargeTime v302 (Glitchless): the Putrid Piranha miniboss (JP jan_15) end to end on emulator runs (charge_live/README.md v302).
 * Fixtures fixtures/gl_putrid_<seed>.json.gz (charge_live/tools/gl_fixture.py): the laugh MSG_CH5_00BB with B held from before the box (pictures
 * 0-5 of a synthetic 1280x720 capture, the line's region), Mario's entry (the jan15 region, pictures E-40 .. E+45), the truth (the menu frame,
 * the entry roll, the seeds, every coin draw from the battle load on) and a second run of the same seed pressing the final Spook A on the frame
 * the page planned (its four rolls and the actors left; mash period 3 = a final meter of 52-53 %).
 *  1. pure (node): the read (absolute bits off the template, the 2^32 kernel scan, gaps 1..2) -> the one true seed; the entry class and the menu
 *     frame from the fade; the carry holds the true menu state; the menu coin's spin starts put the true trajectory on top; spookPlan's frame
 *     gives the 3 plants at q 55 on the true state; the model's rolls at the second run's frame are the emulator's, and its outcome fits q 52-53.
 *  2. the page (one fixture): the same through the Glitchless capture path (glFrame) -> the seed, the entry, the true state, the plan line and
 *     the beeps; the route column's two rows; the panel keeps its height; Any% (No ACE) never runs it. v305: the battle's pictures and the coin
 *     starts come GL_FR.LOAD - GL_FR.FADE frames later, as on console (the load's pictures with no tick; the renders have a picture a tick).
 * usage: node test_v302_glitchless_putrid.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), GLP = require(path.join(H, 'charge_live', 'gl_putrid.js')), D = require(path.join(H, 'charge_live', 'shake_data.js')), EA = require(path.join(H, 'shared', 'entry_anim.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const L = SHK.lineOf(D.lines.put), TB = D.lines.put.tb, RATE = 1000 / (60000 / 1001 / 2), load = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', n))));
const PD = (() => { const sd = 0.96, o = []; let z = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); o.push([d, w]); z += w; } return o.map(([d, w]) => [d, w / z]); })();
const FIX = ['11223344', '13572468', 'a5a5a5a5', '0badf00d'];
function coinEvents(T, upto) { const E = []; for (const [f, v] of T.coins) { if (f >= T.M - 10 && f <= upto) E.push({ f, d: true, c: 0.9 }); if (v >= 70 && f + 24 >= T.M - 10 && f + 24 <= upto) E.push({ f: f + 24, d: false, c: 0.9 }); } return E.sort((a, b) => a.f - b.f); }
const truthState = (S, T) => S.find(x => hex(x.s) === T.s_menu && x.nc === T.nc_menu && x.M === T.M);
// ---- 1. pure
const pure = {};
for (const name of FIX) {
  const FX = load('gl_putrid_' + name + '.json.gz'), T = FX.truth, N = FX.W * FX.H, fr = [];
  for (const f of FX.frames) { const g = un4(f.g4, N), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ t: f.f * RATE, det, pres }); }
  const C = GLP.chainOf(fr, RATE, TB), cons = SHK.anchorCons(C), t0 = Date.now(), hits = kscan(cons), eq = Array.from({ length: 9 }, () => [false, false]), sols = [];
  for (const h of hits) sols.push(...SHK.verify(h, C, cons.A, 0, eq, 1, 2, 4, 10, false, 1));
  ok(sols.length === 1 && hex(sols[0].s[0]) === T.s0, '1a. ' + name + ': frames ' + C.map(c => c.f + ':' + c.nvis).join(' ') + ', ' + cons.nAbs + ' anchor bits, ' + hits.length + ' hits -> ' + sols.map(s => hex(s.s[0]) + ' gaps ' + s.gaps).join(', ') + ' (the emulator\'s ' + T.s0 + ') ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  // the entry: pictures at their capture times (picture g shows frame g-1: the clean frame's picture g = 1)
  const ea = EA.make(EA.FIGHTS.jan15); let r = null; FX.entry.g.forEach((b, i) => { ea.frame((FX.entry.first + i) * RATE, Buffer.from(b, 'base64')); if (!r) r = ea.result(RATE); });
  const Mest = r ? (r.tE - RATE) / RATE + GLP.PUT.EM : null;
  ok(!!r && r.cls === EA.classOf(T.entry) && r.conf >= 0.9 && Math.abs(Mest - T.M) < 0.35, '1b. ' + name + ': entry roll ' + T.entry + ' -> ' + (r ? r.cls + ' (' + r.conf + ', ' + JSON.stringify(r.score) + ')' : '-') + ', the menu frame ' + (Mest != null ? Mest.toFixed(2) : '-') + ' (the emulator\'s ' + T.M + ')');
  if (!sols.length || !r) continue;
  const seeds = GLP.seedsOf(sols, C), CA = GLP.carryAll(seeds, Mest, r, EA.rollOk), S = CA.states, ts = truthState(S, T);
  ok(!!ts, '1c. ' + name + ': ' + CA.n + ' carries, ' + S.length + ' states (' + CA.inE + ' with the entry class); the emulator\'s ' + T.s_menu + ' +' + T.nc_menu + ' on frame ' + T.M + ' among them');
  const E = coinEvents(T, T.M + 120); GLP.weigh(S, E); const tr = GLP.trajectories(S), rank = ts ? tr.findIndex(x => x.key === ts.key) : -1;
  ok(rank === 0, '1d. ' + name + ': the menu coin (' + E.length + ' spin starts, 4 s) -> ' + tr.length + ' trajectories, the true one #' + (rank + 1) + ' at ' + (rank >= 0 ? Math.round(100 * tr[rank].p) : '-') + '% (top ' + Math.round(100 * tr[0].p) + '%)');
  // the plan from 90 frames after the menu (the page: from the lead / menu allowance on)
  const wMax = Math.max(...S.map(x => x.w0)), keep = S.filter(x => x.w0 >= 0.02 * wMax), from = Math.min(...keep.map(x => x.M)) + 90, to = from + 1800, TT = { from, to, m3: [], m4: [] };
  const t1 = Date.now(); for (const x of keep) { const [a, b] = GLP.outcomes(x, from, to - from + 1); TT.m3.push(a); TT.m4.push(b); }
  const ch = GLP.chances(keep, TT), P = GLP.spookPlan(ch, from, PD, {});
  const [sa, na] = GLP.advFrames(parseInt(T.s_menu, 16), T.nc_menu, P.A - T.M), rr = GLP.rolls(sa, na), at = q => Math.max(rr[0], rr[1], rr[2]) < q ? (rr[3] < q ? 'all 4' : '3 plants') : 'fail';
  ok(P.p3 >= 0.8 && at(55) !== 'fail', '1e. ' + name + ': spookPlan A ' + P.A + ' (+' + ((P.A - T.M) * RATE / 1000).toFixed(1) + ' s): 3 plants ~' + Math.round(100 * P.p3) + '%, all 4 ~' + Math.round(100 * P.p4) + '% (' + keep.length + ' states, ' + (Date.now() - t1) + ' ms); the true rolls there ' + rr.join(',') + ': q 50 ' + at(50) + ', q 55 ' + at(55) + ', q 60 ' + at(60));
  if (T.spookA != null) {
    const [sb, nb] = GLP.advFrames(parseInt(T.s_menu, 16), T.nc_menu, T.spookA - T.M), rb = GLP.rolls(sb, nb), left = [0, 1, 2, 3].filter(i => !(rb[i] < 52.5));
    ok(rb.join() === T.rolls.join() && left.join() === T.acts.join() && !left.some(i => i < 3), '1f. ' + name + ': the second run\'s A ' + T.spookA + ' (the page\'s plan): the model\'s rolls ' + rb.join(',') + ' = the emulator\'s ' + T.rolls.join(',') + '; left ' + JSON.stringify(T.acts) + ' (' + (T.acts.length ? '3 plants' : 'all 4') + ' fled, q 52-53)');
  }
  pure[name] = { T, sol: hex(sols[0].s[0]), cls: r.cls, M: Mest };
}
// 1g. the model's pieces against the research's emulator logs (carry15 / spookmodel 11/11 and 9/9 there): spookPlan never plans before `earliest`
{ const ch = { from: 100, to: 200, p3: new Float64Array(101).fill(0.95), p4: new Float64Array(101).fill(0.5), r3: new Float64Array(101).fill(0.5) }, P = GLP.spookPlan(ch, 150, PD, {});
  ok(P.A === 150 && P.aimed, '1g. spookPlan: the earliest frame reaching the aim (' + P.A + ')'); }
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async cat => { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(c => { try { localStorage.clear(); localStorage.setItem('chargetime-category', c); } catch (e) {} }, cat); await pg.goto('file://' + page); await pg.waitForTimeout(1500); return pg; };
  const name = '11223344', FX = load('gl_putrid_' + name + '.json.gz'), T = FX.truth;
  { const pg = await open('glitchless');
    const h0 = await pg.evaluate(() => Math.max(document.getElementById('gl-panel').offsetHeight, document.getElementById('glpb-panel').offsetHeight) /* v326.2: one panel shows at a time (v323 / v326.1) */);
    const r = await pg.evaluate(async ([FX, D, EAc]) => {
      const T = window.__tot, S = window.__shk, G = window.__gl, FR = T.v111.ev('consoleRate()'), T0 = performance.now() + 50, LS = T.v111.ev('GL_FR.LOAD - GL_FR.FADE');     // v305: the console's load (pictures with no tick) before the battle's pictures
      const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, W, Hh); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
      const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry, rw, rh] = D.region, P = 16, W = rw + 2 * P, H = rh + 2 * P;
      const feed = g => { T.V.src = c; G.frame(T0 + g * FR, true); T.V.src = null; };
      for (const f of FX.frames) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const r = b64(f.g4), v = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } paint(v, W, H, rx - P, ry - P, W, H); feed(f.f); await new Promise(z => setTimeout(z, 5)); }
      for (let g = 6; g < 9; g++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); feed(g); }
      const [ex, ey, ew, eh] = EAc.region;
      for (let i = 0; i < FX.entry.g.length; i++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); paint(b64(FX.entry.g[i]), EAc.sw, EAc.sh, 310 + 3 * ex, 3 * ey, 3 * ew, 3 * eh); feed(FX.entry.first + i + LS); }
      for (let j = 0; j < 240 && !['planned', 'failed'].includes(G.G().st); j++) await new Promise(z => setTimeout(z, 250));
      const g0 = G.G(), st0 = { st: g0.st, plan: g0.plan && { A: g0.plan.A, p3: g0.plan.p3 }, badge: G.badge().text, rows: [...document.querySelectorAll('#gl-route li')].map(e => e.textContent), planText: document.getElementById('gl-plan').textContent };
      // the menu coin's spin starts, 4 s of the menu (as the coin read gives them: the start's picture + 5.2 frames)
      const ev = []; for (const [f, v] of FX.truth.coins) { if (f >= FX.truth.M - 10 && f <= FX.truth.M + 120) ev.push({ f, d: true }); if (v >= 70 && f + 24 >= FX.truth.M - 10 && f + 24 <= FX.truth.M + 120) ev.push({ f: f + 24, d: false }); }
      const LC = T.v111.ev('GL_FR.LOAD'), E = ev.map(e => ({ t: T0 + (e.f + 1 + 5.2 + LC) * FR, b: T0 + (e.f + 1 + LC) * FR,     /* v309: the coin's starts on the real clock (LOAD; FADE is the fade's own) */ draw: e.d, shine: null, c: 0.9 }));
      T.v111.ev('CPH.ev.push(...' + JSON.stringify(E) + '); CPH.nEv += ' + E.length); feed(FX.truth.M + 121 + LS);
      await new Promise(z => setTimeout(z, 300));
      const g1 = G.G(), hx = s => (s >>> 0).toString(16).padStart(8, '0'), ts = g1.states.find(s => hx(s.s) === FX.truth.s_menu && s.nc === FX.truth.nc_menu && s.M === FX.truth.M);
      const log = T.v106.SLOG.filter(e => /^gl/.test(e.ev));
      return { st0, st: g1.st, plan: g1.plan && { A: g1.plan.A, p3: g1.plan.p3, p4: g1.plan.p4, top: g1.plan.top, beeped: g1.plan.beeped }, planText: document.getElementById('gl-plan').textContent, badge: G.badge(), truthIn: !!ts, n: g1.states.length,
        seed: (log.find(e => e.ev === 'glSearch') || {}).first, entry: (log.find(e => e.ev === 'glEntry') || {}).cls, Mlog: (log.find(e => e.ev === 'glEntry') || {}).M, cats: [...new Set(log.map(e => e.cat))], evs: log.map(e => e.ev), beeps: T.v106.st().series ? 1 : 0, glOn: T.v111.ev('GL_ON') };
    }, [FX, D.lines.put, EA.FIGHTS.jan15]);
    ok(r.glOn && r.seed && r.seed[0] === T.s0 && r.entry === EA.classOf(T.entry) && Math.abs(r.Mlog - T.M) < 0.5, '2a. page (Glitchless): the laugh read -> ' + r.seed + ' (the emulator\'s ' + T.s0 + '); the entry ' + r.entry + ', the menu ' + r.Mlog + ' (' + T.M + ')');
    ok(r.st0.st === 'planned' && r.st0.plan && /^Consistent( \d+%)?: A at \+[\d.]+ s: 3 plants ~\d+%, all 4 ~\d+%/.test(r.st0.planText), '2b. page: planned before the menu coin: ' + r.st0.planText + ' (badge ' + r.st0.badge + ')');
    // v309: Consistent 80% by default and the mash a 50 % floor; a B-held laugh (the coin not pinned) gives ~70 % here (v306's q prior: 80+)
    ok(r.truthIn && r.plan && r.plan.p3 >= 0.6 && r.plan.beeped && r.beeps === 1, '2c. page: after 4 s of the menu coin: ' + r.n + ' states, the true one kept, top trajectory ' + (r.plan ? Math.round(100 * r.plan.top) : '-') + '%; ' + r.planText + '; beeped ' + (r.plan && r.plan.beeped) + ' (badge ' + r.badge.text + ' · ' + r.badge.why + ')');
    // v312: the route in story order holds the Power Bounce fights around the Putrid Piranhas' 4 rows (Big Lantern Ghost and General Guy before)
    const pi = r.st0.rows.findIndex(x => /Putrid Piranha laugh/.test(x)), pr = r.st0.rows.slice(pi, pi + 4);
    ok(pi > 0 && /Gyahohohoho!/.test(pr[0]) && /read ✓/.test(pr[1]) && /Putrid Piranhas: T1: Spook/.test(pr[2]) && /General Guy/.test(r.st0.rows.slice(0, pi).join('|')) && /Lava Piranha/.test(r.st0.rows.slice(pi + 4).join('|')), '2d. the route column (the Putrid Piranhas\' rows ' + pi + '-' + (pi + 3) + ' of ' + r.st0.rows.length + '): ' + pr.join(' | '));
    ok(r.cats.length === 1 && r.cats[0] === 'glitchless' && ['glSeen', 'glFrames', 'glSearch', 'glEntry', 'glCands', 'glTable', 'glPlan', 'glBeep', 'glCoin'].every(k => r.evs.includes(k)), '2e. the log: every gl event carries category glitchless (' + [...new Set(r.evs)].join(' ') + ')');
    const h1 = await pg.evaluate(() => Math.max(document.getElementById('gl-panel').offsetHeight, document.getElementById('glpb-panel').offsetHeight) /* v326.2: one panel shows at a time (v323 / v326.1) */);
    ok(h0 === h1 && h0 > 0, '2f. the Glitchless panel keeps its height (' + h0 + ' -> ' + h1 + ' px): nothing moves the page');
    // a row click: the laugh watched again
    const rc = await pg.evaluate(() => { document.querySelector('#gl-route [data-gl="1"]').click(); return window.__gl.G().st; });
    ok(rc === 'watch', '2g. clicking the laugh row watches for it again (' + rc + ')');
    await pg.close(); }
  { const pg = await open('any-noace');
    const r = await pg.evaluate(() => { const T = window.__tot; return { on: T.v111.ev('GL_ON'), st: window.__gl.G().st, cls: document.body.className, panel: getComputedStyle(document.getElementById('gl-panel')).display, side: getComputedStyle(document.getElementById('gl-side')).display, route: getComputedStyle(document.getElementById('route-list')).display }; });
    ok(!r.on && r.st === 'off' && !/cat-gl/.test(r.cls) && r.panel === 'none' && r.side === 'none', '2h. Any% (No ACE): Glitchless off (GL_ON ' + r.on + ', ' + r.st + '), its panel and column hidden, the Any% route shown (' + r.route + ')');
    const r2 = await pg.evaluate(() => { const c = document.getElementById('s-cat'); c.value = 'glitchless'; c.dispatchEvent(new Event('change')); const a = window.__tot.v111.ev('GL_ON'); c.value = 'any-noace'; c.dispatchEvent(new Event('change')); return [a, window.__tot.v111.ev('GL_ON')]; });
    ok(r2[0] === true && r2[1] === false, '2i. switching the category turns Glitchless on and off again (' + r2.join(' -> ') + ')');
    await pg.close(); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
