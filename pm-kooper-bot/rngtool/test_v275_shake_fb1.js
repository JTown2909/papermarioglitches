/* ChargeTime v275: Final Bowser phase 1's shaking line (MSG_CH8_0082 "おおお...っ!") read off a synthetic capture and carried to the first menu.
 * Fixture fixtures/shake_fb1_B.json.gz (shake_map/shk_fixture.py from the cfbB capture of the rfbB render: seed0 5eed0b0b, B held from tick 0,
 * glide64, the menu on frame 233): the line's region on frames 0-9, the bubble's ink box (2 bits a pixel) on frames 0-132.
 *  1. pure (node): the reader finds the line, the kernel + verify give the emulator's seeds (frame 3's block: acf49b59), the JS carry
 *     (printer from the ink, lightning phases, coin) holds the emulator's seed before the menu frame (b3a6f9fe on frame 233);
 *  2. the page: the same pictures through its capture path (V.src, shkFrame) -> shakeSeen / shakeFrames / shakeSearch / shakeCands, the
 *     carried states hold the true one; the T1 Charge's window (shkChargeWin) holds the true menu seed's stream 150 frames on, and a
 *     Charge search that finds it there (stubbed scorer) locks on the carried stream -> shakeCharge locked, shakeConfirm; a search that
 *     finds nothing there -> shakeFallback (the full search runs as before: chgSolve).
 *  3. the setting / window.__shakeOff turn it off; the build carries the kernel; header v275+.
 * usage: node test_v275_shake_fb1.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_fb1_B.json.gz'))));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const un2 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = (r[i >> 2] >> (6 - 2 * (i & 3))) & 3; return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const TR = FX.truth, L = SHK.lineOf(D.lines.fb1), N = FX.W * FX.H;
// ---- 1. pure
{
  const fr = []; for (const f of FX.frames) { const g = un4(f.g4, N), off = SHK.detect(L, g); if (off.score < 0.4) continue; const pres = SHK.presence(L, g, off); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ f: f.f, g, off, pres }); }
  const P = SHK.plan(L, fr, { clip: 'draw' }), t0 = Date.now(), hits = kscan(P.cons), sols = [];
  for (const h of hits) sols.push(...SHK.verify(h, P.chain, P.A, P.ref, P.eq, 1, 20, 4, L.n));
  const j3 = P.chain.findIndex(c => c.f === 3);
  ok(sols.length === 1 && j3 >= 0 && hex(sols[0].s[j3]) === TR.seeds[2], '1. the read: frames ' + P.chain.map(c => c.f + ':' + c.nvis).join(' ') + ', ' + P.nAbs + ' anchor bits, ' + hits.length + ' kernel hit(s), ' + sols.length + ' seed(s); frame 3\'s block starts at ' + (sols[0] ? hex(sols[0].s[j3]) : '-') + ' (emulator ' + TR.seeds[2] + ') in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const ink = {}; for (const f of FX.ink) { const q = un2(f.q, 375 * 79); let a = 0, b = 0; for (const v of q) { if (v === 0) a++; if (v === 2) b++; } ink[f.f] = [a, b / q.length > 0.6]; }
  const ev = C.events(ink, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); let Pi = C.toInputs(ev); Pi = C.refine(Pi, ev, C.hexb(D.msg['130082']), -1);
  const pr = C.printingFb1(D, t => Pi[t] || [false, false, false], adv[0], adv[1]), ticks = P.chain.map(c => c.f), ph = C.phasesFb1(ticks, sols[0].s, pr.shake, pr.speech), seen = new Map();
  for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of ph) { const r = C.carryFb1(D.specs.fb1, sols[0].s[0], nc, p5, p30, adv[0], adv[1], adv[2], adv[2] + TMo, pr.shake, pr.speech, ticks[0]); seen.set(hex(r[0]) + '@' + (adv[2] + TMo - 2), r); }
  ok(adv.join() === '5,12,124' && [...seen.keys()].includes(TR.before_menu + '@' + TR.menu), '1. the carry: advances ' + adv.join(', ') + ' (B held), ' + ph.length + ' phase / coin fits, ' + seen.size + ' menu states; the emulator\'s ' + TR.before_menu + ' on frame ' + TR.menu + ' among them');
}
// ---- 1c. the first console clip (12-13 09:21, B held): the read, the carry, and the page's own T1 Charge lock (0be4aaed) in the window
{
  const CF = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_fb1_console0921.json.gz')))), N2 = CF.W * CF.H, fr = []; let f = 0;
  for (const x of CF.frames) { const g = un4(x.g4, N2), off = SHK.detect(L, g); if (off.score < 0.4) continue; const pres = SHK.presence(L, g, off); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ f: f++, g, off, pres }); }
  const P = SHK.plan(L, fr, { clip: 'draw' }), hits = kscan(P.cons), sols = [];
  for (const h of hits) sols.push(...SHK.verify(h, P.chain, P.A, P.ref, P.eq, 1, 20, 4, L.n));
  let x = sols[0] ? sols[0].s[0] : 0, st = -1; for (let i = 0; i < 5000 && sols[0]; i++) { if (x === parseInt(CF.truth.charge, 16) >>> 0) { st = i; break; } x = SHK.adv(x); }
  ok(sols.length === 1 && hex(sols[0].s[0]) === CF.truth.seed && st === CF.truth.chargeSteps, '1c. console 12-13 09:21: frames ' + P.chain.map(c => c.f + ':' + c.nvis).join(' ') + ', ' + sols.length + ' seed: ' + (sols[0] ? hex(sols[0].s[0]) + ' gaps ' + sols[0].gaps.join(',') : '-') + '; the page\'s T1 Charge lock ' + CF.truth.charge + ' is ' + st + ' steps on');
  const ev = C.events(CF.inkNum, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); let Pi = C.toInputs(ev); Pi = C.refine(Pi, ev, C.hexb(D.msg['130082']), -1);
  const pr = C.printingFb1(D, t => Pi[t] || [false, false, false], adv[0], adv[1]), ph = sols[0] ? C.phasesFb1(P.chain.map(c => c.f), sols[0].s, pr.shake, pr.speech) : [], S = [];
  for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of ph) S.push(C.carryFb1(D.specs.fb1, sols[0].s[0], nc, p5, p30, adv[0], adv[1], adv[2], adv[2] + TMo, pr.shake, pr.speech, P.chain[0].f)[2]);
  const inWin = n => S.some(s => CF.truth.chargeSteps >= s + 0.5 * n - 100 && CF.truth.chargeSteps <= s + 2.6 * n + 200);
  ok(S.length && [20, 53, 150, 250].every(inWin), '1c. carried: advances ' + adv.slice(0, 3).join(', ') + ', ' + ph.length + ' fits, ' + S.length + ' states ' + Math.min(...S) + '-' + Math.max(...S) + ' steps on; the Charge lock (' + CF.truth.chargeSteps + ') in the window for a Charge 20 / 53 / 150 / 250 frames after the menu');
}
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const html = fs.readFileSync(page, 'utf8'); ok(!html.includes('/*SHK_WASM*/') && /const SHK_WASM = '[A-Za-z0-9+/=]{1000,}'/.test(html), '3. the build carries the shake kernel');
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async () => { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
    await pg.goto('file://' + page); await pg.waitForTimeout(1500); return pg; };
  const feed = async (pg, opt) => pg.evaluate(async ([FX, D, opt]) => {
    const T = window.__tot, S = window.__shk;
    if (opt.nb) { const sb = document.getElementById('s-boots'); sb.value = 'normal'; sb.dispatchEvent(new Event('change')); const fr = document.getElementById('s-fbnbroute'); fr.value = 'goomba'; fr.dispatchEvent(new Event('change')); await new Promise(z => setTimeout(z, 200)); }
    T.setStep(opt.nb ? T.RT().findIndex(x => x.fbnbP1) : T.RT().findIndex(x => x.fbp1)); S.reset(null);     // (v286: a line is watched on its fight's T1 step only)
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#101018'; x.fillRect(0, 0, 1280, 720);
    const paint = (id, X, Y) => { const tc = document.createElement('canvas'); tc.width = id.width; tc.height = id.height; tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, id.width, id.height); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };     // (the renders' placement through the page's raster map: console geometry)
    const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry, rw, rh] = D.region, P = 16, W = rw + 2 * P, H = rh + 2 * P;
    const lineBy = {}; for (const f of FX.frames) lineBy[f.f] = f.g4; const FR = 1000 / (60000 / 1001 / 2), T0 = performance.now() + 50;
    for (const f of FX.ink) {
      const q = b64(f.q), id = x.createImageData(750, 158);
      for (let yy = 0; yy < 79; yy++) for (let xx = 0; xx < 375; xx++) { const i = yy * 375 + xx, v = [60, 150, 220][(q[i >> 2] >> (6 - 2 * (i & 3))) & 3]; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const o = 4 * ((2 * yy + dy) * 750 + 2 * xx + dx); id.data[o] = id.data[o + 1] = id.data[o + 2] = v; id.data[o + 3] = 255; } }
      paint(id, 415, 52);
      if (lineBy[f.f]) { const r = b64(lineBy[f.f]), li = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = r[i >> 1], g = (i & 1 ? v & 15 : v >> 4) * 16 + 8, o = 4 * i; li.data[o] = li.data[o + 1] = li.data[o + 2] = g; li.data[o + 3] = 255; } paint(li, rx - P, ry - P); }
      T.V.src = c; if (opt.off) document.getElementById('s-shk').checked = false; S.frame(T0 + f.f * FR, false); T.V.src = null;
      await new Promise(z => setTimeout(z, 5));
    }
    for (let k = 0; k < 240 && !['carried', 'failed'].includes(S.S.st); k++) await new Promise(z => setTimeout(z, 250));
    const out = { st: S.S.st, msg: S.S.msg, n: S.S.cands ? S.S.cands.length : 0, log: window.__tot.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 180)), T0, FR };
    if (S.S.cands) { out.has = S.S.cands.some(cd => (cd.s >>> 0).toString(16).padStart(8, '0') === opt.truth && cd.M === opt.menu); out.tR = S.S.tR - T0; const tr = S.S.cands.find(cd => (cd.s >>> 0).toString(16).padStart(8, '0') === opt.truth && cd.M === opt.menu); out.trSt = tr ? tr.st : null; out.base = tr ? tr.base : null; }
    return out; }, [FX, D.lines.fb1, opt]);
  // 2a. read and carried
  { const pg = await open(), r = await feed(pg, { truth: TR.before_menu, menu: TR.menu });
    ok(r.st === 'carried' && r.has, '2a. page: ' + r.msg + ' (' + r.n + ' states; the emulator\'s ' + TR.before_menu + ' on frame ' + TR.menu + ' among them: ' + r.has + ')');
    if (!(r.st === 'carried' && r.has)) console.log('   ' + r.log.join('\n   '));
    ok(['shakeSeen', 'shakeFrames', 'shakePrint', 'shakeSearch', 'shakeCands'].every(e => r.log.some(l => l.startsWith(e + ' '))), '2a. log: ' + r.log.map(l => l.split(' ')[0]).join(' '));
    // 2b. the T1 Charge 150 frames after the menu: its window; a search that finds the true stream's seed there locks it (scorer stubbed)
    const r2 = await pg.evaluate(async ([o]) => {
      const S = window.__shk, tTrig = o.T0 + (o.menu + 150) * o.FR, W = S.win('fbp1', tTrig); if (!W) return { none: true };
      let x = o.truthSeed >>> 0; for (let i = 0; i < 278; i++) x = (Math.imul(x, 0x5D588B65) + 1) >>> 0;     // the true menu seed + ~1.85 a frame (aura, lightning, coin, step) for 150 frames
      const inW = W.cands.includes(x), ev = window.__tot.v111.ev; window.__stubX = x;
      ev('window.__realCS = chgSearch; chgSearch = async (maps, op) => ({ top: [{ seed: window.__stubX, sc: op.cands.includes(window.__stubX) ? 6000 : 1500 }, { seed: 0x12345678, sc: 1600 }], fb1: true }); CHG.info = {};');
      const res = await S.tryWin({}, W); S.afterSolve(res || { top: [] }); ev('chgSearch = window.__realCS;');
      return { n: W.cands.length, inW, locked: !!res, st: S.S.st, msg: S.S.msg, log: window.__tot.v106.SLOG.filter(e => /^shake(Charge|Confirm|Fallback)/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 200)) };
    }, [{ T0: r.T0, FR: r.FR, menu: TR.menu, truthSeed: parseInt(TR.before_menu, 16) }]);
    ok(r2.inW && r2.locked && r2.st === 'confirmed', '2b. the T1 Charge window: ' + r2.n + ' seeds, the true stream 278 steps past the menu in it: ' + r2.inW + '; locked there: ' + r2.locked + '; ' + r2.msg);
    if (!(r2.inW && r2.locked)) console.log('   ' + (r2.log || []).join('\n   '));
    await pg.close(); }
  // 2c. a carry the Charge does not fit -> fallback (the full search, as before)
  { const pg = await open(), r = await feed(pg, { truth: TR.before_menu, menu: TR.menu });
    const r3 = await pg.evaluate(async ([o]) => { const S = window.__shk, W = S.win('fbp1', o.T0 + (o.menu + 150) * o.FR); const ev = window.__tot.v111.ev;
      ev('window.__realCS = chgSearch; chgSearch = async () => ({ top: [{ seed: 0xdeadbeef, sc: 1500 }, { seed: 0x12345678, sc: 1450 }], fb1: true }); CHG.info = {};'); const res = await S.tryWin({}, W); S.afterSolve({ top: [{ seed: 0x0badf00d, sc: 9000 }, { seed: 1, sc: 1000 }] }); ev('chgSearch = window.__realCS;');
      return { locked: !!res, st: S.S.st, ev: window.__tot.v106.SLOG.filter(e => /^shake(Charge|Fallback|Confirm)/.test(e.ev)).map(e => e.ev) }; }, [{ T0: r.T0, FR: r.FR, menu: TR.menu }]);
    ok(r.st === 'carried' && !r3.locked && r3.st === 'fallback' && r3.ev.includes('shakeFallback'), '2c. no lock on the carried stream -> ' + r3.ev.join(' ') + ' (the full search runs as before)');
    await pg.close(); }
  // 2d. off
  { const pg = await open(), r = await feed(pg, { truth: TR.before_menu, menu: TR.menu, off: true });
    ok(r.st === 'off' && !r.log.some(l => /^shake(Seen|Search)/.test(l)), '2d. "Read the shaking line" off: nothing read (' + r.st + ')'); await pg.close(); }
  // 2e. Normal Boots (Goombario Final Bowser): the line is read on that route too; its phase 1 Super Charge is not read (fbnbHold), so the
  // carried states are logged only. The Jr. Troopa / Duplighost lines arm on the Normal Boots route's own T1 steps.
  { const pg = await open(), r = await feed(pg, { truth: TR.before_menu, menu: TR.menu, nb: true });
    const a = await pg.evaluate(() => { const T = window.__tot, S = window.__shk, out = { boots: T.bootsNow() }; T.setStep(T.RT().findIndex(x => x.chg === 'jr' && x.jr === 1)); out.jr = S.armed(); T.setStep(T.RT().findIndex(x => x.chg === 'dup')); out.dup = S.armed(); T.setStep(T.RT().findIndex(x => x.fbnbP1)); out.fb = S.armed(); return out; });
    ok(a.boots === 'normal' && r.st === 'carried' && r.has && r.log.some(l => l.startsWith('shakeNoConsumer')) && a.jr === 'jr' && a.dup === 'dup' && a.fb === 'fb1', '2e. Normal Boots: ' + r.msg + ' (true state among them: ' + r.has + '); armed on the NB route\'s Jr. T1 ' + a.jr + ', Duplighost ' + a.dup + ', phase 1 hold ' + a.fb);
    await pg.close(); }
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
