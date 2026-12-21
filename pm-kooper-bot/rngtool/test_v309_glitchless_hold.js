/* ChargeTime v309 (Glitchless): "Hold the laugh" - the Putrid Piranha laugh printed without B and kept open, A on the page's beep
 * (charge_live/README.md v309). Fixture fixtures/gl_hold_13572468.json.gz (charge_live/tools/gl_fixture.py on a gl_hold_render.py render: A on the
 * clean frame + 52, a 7-frame pause before the walk): the laugh's pictures 0 .. A + 4 (synthetic 1280x720 captures of the line's region), Mario's
 * entry, the truth (the last open frame R, every frame's shake glyph count, the field's chomp and coin frames, the menu, the coin draws) and a
 * second run pressing the Spook's final A on the frame the page planned (mash period 3: a meter of 52-53 %).
 *  1. pure (node): the held chain (R from the last frame read), the one true seed, the coin's tick pinned from the gaps of 2; the model's held
 *     frames (9 glyphs to R + 2, 8 / 7 / 6, closed on R + 6, the chomps from R + 9) against the render's own draws; the carry holds the true
 *     state; the coin's starts with the timing weight (sd 0.5) put it on top; the mash floor (GLP.qFloor 50) and the second run's rolls.
 *  2. the page: the hold on by default, the read through glFrame (R, the pin, the release beep on the clean frame + 52), the plan line, the
 *     true state on top after the coin; the hold and mash settings stored; the panel keeps its height.
 * usage: node test_v309_glitchless_hold.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), GLP = require(path.join(H, 'charge_live', 'gl_putrid.js')), D = require(path.join(H, 'charge_live', 'shake_data.js')), EA = require(path.join(H, 'shared', 'entry_anim.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const L = SHK.lineOf(D.lines.put), TB = D.lines.put.tb, RATE = 1000 / (60000 / 1001 / 2);
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'gl_hold_13572468.json.gz')))), T = FX.truth, N = FX.W * FX.H;
const PD = (() => { const sd = 0.96, o = []; let z = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); o.push([d, w]); z += w; } return o.map(([d, w]) => [d, w / z]); })();
// ---- 1. pure
const fr = [];
for (const f of FX.frames) { const g = un4(f.g4, N), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ t: f.f * RATE, det, pres, last: pres.sc[8] }); }
// the page starts on the first picture with the last glyph (printing without B: the frames before it hold fewer glyphs)
const i0 = fr.findIndex(x => x.last >= 0.6 && x.det.score >= 0.75), frH = fr.slice(i0);
const C = GLP.chainOf(frH, RATE, TB, 0.75, 'held'), cons = SHK.anchorCons(C), t0 = Date.now(), hits = kscan(cons), eq = Array.from({ length: 9 }, () => [false, false]), sols = [];
for (const h of hits) { sols.push(...SHK.verify(h, C, cons.A, 0, eq, 1, 2, 4, 10, false, 1)); if (sols.length > 4) break; }
ok(C.R === T.R && C.length >= T.R && sols.length === 1 && hex(sols[0].s[0]) === T.s0, '1a. held chain: ' + C.length + ' frames (' + C[0].f + '..' + C[C.length - 1].f + '), R ' + C.R + ' (the render\'s ' + T.R + '), ' + cons.nAbs + ' anchor bits, ' + hits.length + ' hits -> ' + sols.map(s => hex(s.s[0])).join(', ') + ' (the emulator\'s ' + T.s0 + ') ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
const F = T.R + 2, ncTrue = T.field_coins.find(f => f > F), seeds = sols.length ? GLP.seedsOf(sols, C, { alt: [[1, 0.3]] }) : [];
const coinsSeen = sols.length ? sols[0].gaps.filter(g => g === 2).length : 0;
ok(seeds.length === 2 && seeds[0].pin && seeds[0].ncs.length === 1 && seeds[0].ncs[0] === ncTrue && seeds[1].R === T.R + 1, '1b. the coin pinned before the battle: ' + coinsSeen + ' coin gaps in the held frames (field coins ' + T.field_coins.filter(f => f <= F + 50).join(', ') + '), next tick ' + (seeds[0] && seeds[0].ncs.join()) + ' (the render\'s ' + ncTrue + '); carried with R ' + seeds.map(s => s.R + ' x' + s.w).join(', '));
{ const bad = []; for (let f = 0; f <= T.closed; f++) if (GLP.nShk(f, T.R) !== T.shk[f]) bad.push(f);
  const ch0 = T.chomps[0], step = T.chomps.slice(1).every((f, i) => f - T.chomps[i] === 15), r0 = [0, 1, 2, 3, 4, 5].map(f => GLP.nShk(f, 0)).join();
  ok(!bad.length && ch0 === T.R + 9 && step && T.closed === T.R + 6 && r0 === GLP.PUT.SHK.join(), '1c. the model\'s held frames = the render\'s draws: 9 glyphs on 0..' + (T.R + 2) + ', ' + T.shk.slice(T.R + 3, T.R + 7).join(' / ') + ' then closed on ' + T.closed + ' (R + 6), chomps from ' + ch0 + ' (R + 9) every 15 (' + T.chomps.length + ' frames); R 0 = v302\'s ' + r0); }
const ea = EA.make(EA.FIGHTS.jan15); let ent = null; FX.entry.g.forEach((b, i) => { ea.frame((FX.entry.first + i) * RATE, Buffer.from(b, 'base64')); if (!ent) ent = ea.result(RATE); });
const Mest = ent ? (ent.tE - RATE) / RATE + GLP.PUT.EM : null;
const CA = seeds.length && ent ? GLP.carryAll(seeds, Mest, ent, EA.rollOk, { mSd: 1.0, mFloor: 0.03, dM: 4, alt: true, Mr: Mest }) : { states: [] }, S = CA.states;
const ts = S.find(x => hex(x.s) === T.s_menu && x.nc === T.nc_menu && x.M === T.M);
ok(!!ent && ent.cls === EA.classOf(T.entry) && !!ts, '1d. the entry ' + (ent && ent.cls) + ' (roll ' + T.entry + '), the menu ' + (Mest && Mest.toFixed(2)) + ' (' + T.M + '); ' + CA.n + ' carries -> ' + S.length + ' states (every k and b of a menu tick land on one state), the true one among them');
if (ts) {
  const Mr0 = CA.Mr0, ev = []; for (const [f, v] of T.coins) { if (f >= T.M - 10 && f <= T.M + 150) ev.push({ f: f + (Mr0 - T.M), d: true, c: 0.9 }); if (v >= 70 && f + 24 >= T.M - 10 && f + 24 <= T.M + 150) ev.push({ f: f + 24 + (Mr0 - T.M), d: false, c: 0.9 }); }
  ev.sort((a, b) => a.f - b.f); const share = sd => { GLP.weigh(S, ev, sd); const tr = GLP.trajectories(S); return [tr.find(x => x.key === ts.key).p, tr[0].key === ts.key]; };
  const hard = share(), soft = share(0.5); GLP.weigh(S, []); const p0 = GLP.trajectories(S).find(x => x.key === ts.key).p;
  ok(soft[1] && soft[0] >= 0.9 && soft[0] > hard[0], '1e. the menu coin (' + ev.length + ' starts in 5 s): the true state ' + Math.round(100 * p0) + '% at the menu (the menu tick +-1), ' + Math.round(100 * hard[0]) + '% on the 1.5-frame window alone, ' + Math.round(100 * soft[0]) + '% with the timing weight (sd 0.5)' + (soft[1] ? ', on top' : ''));
}
{ const w = GLP.qFloor(50), t = GLP.qTail(w), D0 = [100, 200], f0 = GLP.coinFactor(D0, [{ f: 100, d: true, c: 0.9 }], 1.5, 0.5), f1 = GLP.coinFactor(D0, [{ f: 101, d: true, c: 0.9 }], 1.5, 0.5);
  ok(t[49] === 1 && t[50] === 0 && Math.abs(f0 - 1) < 1e-9 && f1 < 0.15 && f1 >= 0.1, '1f. the mash floor: a roll of 49 flees at 50 %, 50 does not (' + t[49] + ' / ' + t[50] + '); a start 1 frame off a draw x' + f1.toFixed(3) + ', on it x' + f0.toFixed(2)); }
if (T.spookA != null) {
  const [sb, nb] = GLP.advFrames(parseInt(T.s_menu, 16), T.nc_menu, T.spookA - T.M), rb = GLP.rolls(sb, nb), left = [0, 1, 2, 3].filter(i => !(rb[i] < 52.5)), plants = rb.slice(0, 3).every(v => v < 50);
  ok(rb.join() === T.rolls.join() && left.join() === T.acts.join() && plants, '1g. the second run on the page\'s frame (tick ' + T.spookA + ', +' + ((T.spookA - T.M) * RATE / 1000).toFixed(1) + ' s): the model\'s rolls ' + rb.join(',') + ' = the emulator\'s ' + T.rolls.join(',') + '; the 3 plants under the 50 % floor; left ' + JSON.stringify(T.acts));
}
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  // v338: since v326.1 Glitchless shows only the current fight's panel from the moment it loads (the route starts on Blooper): on Putrid's fight
  await pg.evaluate(() => window.__tot.v111.ev("GBR.cur = 'put'; gbShow(); 1"));
  const h0 = await pg.evaluate(() => document.getElementById('gl-panel').offsetHeight);
  const r = await pg.evaluate(async ([FX, D, EAc]) => {
    const T = window.__tot, S = window.__shk, G = window.__gl, FR = T.v111.ev('consoleRate()'), T0 = performance.now() + 50, LS = T.v111.ev('GL_FR.LOAD - GL_FR.FADE'), LC = T.v111.ev('GL_FR.LOAD');
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); T.V.src = c; G.frame(T0 - 10 * FR, true); T.V.src = null;
    const defaults = { hold: G.hold(), qmin: G.qmin(), aim: document.getElementById('gl-aim').value, msg: G.G().msg, rel: 52 - 1.5 + T.v111.ev("num('off')") - T.v111.ev("num('vlag')") / FR };
    const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, W, Hh); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry, rw, rh] = D.region, P = 16, W = rw + 2 * P, H = rh + 2 * P;
    const feed = g => { T.V.src = c; G.frame(T0 + g * FR, true); T.V.src = null; };
    let mid = null;
    for (const f of FX.frames) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const r = b64(f.g4), v = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } paint(v, W, H, rx - P, ry - P, W, H); feed(f.f);
      if (f.f === 30) mid = { st: G.G().st, row1: G.G().row1.text, msg: G.G().msg, rel: G.G().relBeep && { ok: G.G().relBeep.ok, f: (G.G().relBeep.t - G.G().t0) / FR } }; await new Promise(z => setTimeout(z, 2)); }
    const nf = FX.frames.length; for (let g = nf; g < nf + 4; g++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); feed(g); }
    for (let j = 0; j < 120 && G.G().st === 'search'; j++) await new Promise(z => setTimeout(z, 250));
    const [ex, ey, ew, eh] = EAc.region;
    for (let i = 0; i < FX.entry.g.length; i++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); paint(b64(FX.entry.g[i]), EAc.sw, EAc.sh, 310 + 3 * ex, 3 * ey, 3 * ew, 3 * eh); feed(FX.entry.first + i + LS); }
    for (let j = 0; j < 240 && !['planned', 'failed'].includes(G.G().st); j++) await new Promise(z => setTimeout(z, 250));
    const g0 = G.G(), st0 = { st: g0.st, R: g0.R, pin: g0.pin, row1: g0.row1.text, planText: document.getElementById('gl-plan').textContent, n: g0.states && g0.states.length };
    const ev = []; for (const [f, v] of FX.truth.coins) { if (f >= FX.truth.M - 10 && f <= FX.truth.M + 150) ev.push({ f, d: true }); if (v >= 70 && f + 24 >= FX.truth.M - 10 && f + 24 <= FX.truth.M + 150) ev.push({ f: f + 24, d: false }); }
    const E = ev.map(e => ({ t: T0 + (e.f + 1 + 5.2 + LC) * FR, b: T0 + (e.f + 1 + LC) * FR, draw: e.d, shine: null, c: 0.9 }));
    T.v111.ev('CPH.ev.push(...' + JSON.stringify(E) + '); CPH.nEv += ' + E.length); feed(FX.truth.M + 151 + LS);
    await new Promise(z => setTimeout(z, 300));
    const g1 = G.G(), hx = s => (s >>> 0).toString(16).padStart(8, '0'), by = new Map(); g1.states.forEach(s => by.set(s.key, (by.get(s.key) || 0) + s.w));
    const ts = g1.states.find(s => hx(s.s) === FX.truth.s_menu && s.nc === FX.truth.nc_menu && s.M === FX.truth.M), tot = [...by.values()].reduce((a, w) => a + w, 0), top = [...by.entries()].sort((a, b) => b[1] - a[1])[0];
    const log = T.v106.SLOG.filter(e => /^gl/.test(e.ev)), lp = log.filter(e => e.ev === 'glPlan').pop() || {};
    return { defaults, mid, st0, truthP: ts ? (by.get(ts.key) || 0) / tot : 0, truthTop: !!ts && top[0] === ts.key, planText: document.getElementById('gl-plan').textContent, plan: g1.plan && { p3: g1.plan.p3, beeped: g1.plan.beeped },
      holdBeep: log.find(e => e.ev === 'glHoldBeep'), holdRead: log.find(e => e.ev === 'glHoldRead'), frames: log.find(e => e.ev === 'glFrames'), lp: { qmin: lp.qmin, hold: lp.hold, R: lp.R, pin: lp.pin, kb: lp.kb }, cats: [...new Set(log.map(e => e.cat))] };
  }, [FX, D.lines.put, EA.FIGHTS.jan15]);
  ok(r.defaults.hold === true && r.defaults.qmin === 50 && r.defaults.aim === '0.8' && /Hold the laugh/.test(r.defaults.msg), '2a. defaults: the hold on, the mash floor 50 %, Consistent 80%; the status line: "' + r.defaults.msg + '"');
  ok(r.mid && r.mid.st === 'reading' && r.mid.rel && r.mid.rel.ok && Math.abs(r.mid.rel.f - r.defaults.rel) < 0.01 && /box open/.test(r.mid.row1) && /press A on the last beep/.test(r.mid.msg), '2b. frame 30 of the held box: ' + (r.mid && r.mid.st + ', "' + r.mid.row1 + '", "' + r.mid.msg + '"') + '; the release beep scheduled (' + (r.mid && r.mid.rel && r.mid.rel.f.toFixed(1)) + ' frames after the first picture: the clean frame + 52 less the video lag)');
  ok(r.st0.R === T.R && r.st0.pin && r.st0.pin.nc === T.field_coins.find(f => f > T.R + 2) && /coin ✓/.test(r.st0.row1) && r.holdRead && r.frames && r.frames.n >= T.R, '2c. the page\'s read: ' + (r.frames && r.frames.n) + ' frames, R ' + r.st0.R + ' (' + T.R + '), the coin pinned (next tick ' + (r.st0.pin && r.st0.pin.nc) + '); "' + r.st0.row1 + '"; ' + r.st0.n + ' states at the menu');
  ok(r.st0.st === 'planned' && /^Consistent 80%: A at \+[\d.]+ s: 3 plants ~\d+%, all 4 ~\d+%/.test(r.st0.planText) && r.lp.qmin === 50 && r.lp.hold === true && r.lp.R === T.R && r.lp.pin === true && r.lp.kb && r.lp.kb.bs.length >= 1, '2d. the plan: "' + r.st0.planText + '"; glPlan qmin ' + r.lp.qmin + ', hold ' + r.lp.hold + ', R ' + r.lp.R + ', kb ' + JSON.stringify(r.lp.kb));
  ok(r.truthTop && r.truthP >= 0.9 && r.plan && r.plan.beeped, '2e. after 5 s of the menu coin: the true state on top at ' + Math.round(100 * r.truthP) + '%; ' + r.planText);
  const st = await pg.evaluate(() => { const h = document.getElementById('gl-hold'), q = document.getElementById('gl-q'); h.checked = false; h.dispatchEvent(new Event('change')); q.value = '55'; q.dispatchEvent(new Event('change')); return [localStorage.getItem('tot-gl-hold'), localStorage.getItem('tot-gl-q'), window.__gl.hold(), window.__gl.qmin(), window.__gl.G().st, window.__gl.G().hold]; });
  ok(st[0] === '0' && st[1] === '55' && st[2] === false && st[3] === 55, '2f. the settings are kept: hold ' + st[0] + ', mash floor ' + st[1] + ' (' + st.slice(2).join(', ') + ')');
  const h1 = await pg.evaluate(() => document.getElementById('gl-panel').offsetHeight);
  ok(h0 === h1 && h0 > 0 && r.cats.length === 1 && r.cats[0] === 'glitchless', '2g. the panel keeps its height (' + h0 + ' -> ' + h1 + ' px); every gl event in category glitchless');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
