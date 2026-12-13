/* ChargeTime v276: Jr. Troopa's shaking line (MSG_CH8_005A page 2, "マリオっ 見つけたゼーーーーーっっっ", kpa_83) read off a synthetic capture
 * (B held) and carried to the first menu on both load packings; the menu's shines pick the state; the T1 Charge's window.
 * Fixtures fixtures/shake_jr_4a.json.gz (cjr / rjr2: seed0 4a4a4a4a) and shake_jr_13.json.gz (cjr4 / rjr4: 13572468), frames 4-10
 * (shake_map/shk_fixture.py); the menu on frame 311, the next coin from the renders' COINLOG.
 *  1. pure (node): one seed; the seed after frame 8's block = the emulator's before frame 8; carryNc on jr_spec / jr_spec_v holds the
 *     emulator's seed before the menu with its next coin;
 *  2. the page (4a4a4a4a): shakeSeen .. shakeCands, the true state among them; the menu's shines (the true state's, fed as the coin
 *     detector would) -> shakeCoinConfirm on the true seed; the T1 Charge window holds the true Charge seed and a stubbed scorer locks it
 *     there (shakeConfirm); an A-press read (the line up too long) is not carried (shakeFallback).
 * usage: node test_v276_shake_jr.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const L = SHK.lineOf(D.lines.jr), load = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', n))));
// ---- 1. pure
for (const name of ['shake_jr_4a.json.gz', 'shake_jr_13.json.gz']) {
  const FX = load(name), TR = FX.truth, N = FX.W * FX.H, fr = [];
  for (const f of FX.frames) { const g = un4(f.g4, N), off = SHK.detect(L, g); if (off.score < 0.4) continue; const pres = SHK.presence(L, g, off); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ f: f.f, g, off, pres }); }
  const P = SHK.plan(L, fr, { clip: 'skip' }), t0 = Date.now(), hits = kscan(P.cons), sols = [];
  for (const h of hits) sols.push(...SHK.verify(h, P.chain, P.A, P.ref, P.eq, 1, 40, 4, L.n));
  const j = P.chain.length - 1, F1 = P.chain[j].f, sF1 = sols[0] ? SHK.bitsN(sols[0].s[j], 2 * P.chain[j].list.length)[1] : null;
  ok(sols.length === 1 && hex(sF1) === TR.seeds[F1 - 1], '1. ' + TR.seed0 + ': frames ' + P.chain.map(c => c.f + ':' + c.list.length + '/' + c.nvis).join(' ') + ', ' + P.nAbs + ' anchor bits, ' + hits.length + ' hits, ' + sols.length + ' seed(s); after frame ' + F1 + '\'s block ' + (sF1 != null ? hex(sF1) : '-') + ' (emulator before frame ' + F1 + ': ' + TR.seeds[F1 - 1] + ') in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const out = new Map(); for (const k of ['jr', 'jr_v']) { const sp = D.specs[k]; for (let M = sp.G + 66; M <= sp.G + 72; M++) for (let nc = F1; nc < F1 + 48; nc++) { const r = C.carryNc(sp, sF1, nc, M, F1); out.set(hex(r[0]) + '+' + r[1] + '@' + M, k); } }
  const key = TR.before_menu + '+' + TR.nc + '@' + TR.menu;
  ok(out.has(key), '1. ' + TR.seed0 + ': carried on both packings, menus G + 66 .. 72: ' + out.size + ' states; the emulator\'s ' + key + ' among them (' + out.get(key) + ')');
}
// ---- 1w. a console clip with the gRandSeed watch: one seed, and every watch value read lies on its stream where the blocks put it
{
  const FX = load('shake_jr_console0928.json.gz'), N = FX.W * FX.H, fr = []; let f = 0;
  for (const x of FX.frames) { const g = un4(x.g4, N), off = SHK.detect(L, g); if (off.score < 0.4) continue; const pres = SHK.presence(L, g, off); if (pres.sc.filter(v => v >= 0.6).length >= 3) fr.push({ f: f++, g, off, pres }); }
  const P = SHK.plan(L, fr, { clip: 'skip' }), hits = kscan(P.cons), sols = [];
  for (const h of hits) sols.push(...SHK.verify(h, P.chain, P.A, P.ref, P.eq, 1, 40, 4, L.n));
  const pos = {}; if (sols[0]) { let a = sols[0].s[0], b = a; for (let i = 0; i <= 400; i++) { pos[hex(a)] = i; pos[hex(b)] = -i; a = SHK.adv(a); b = SHK.back(b); } }
  const W = FX.truth.watch, okW = Object.keys(W).every(k => pos[k] === W[k]);
  ok(sols.length === 1 && hex(sols[0].s[0]) === FX.truth.seed && okW, '1w. console 12-13 09:28 (watch): frames ' + P.chain.map(c => c.f + ':' + c.nvis).join(' ') + ', ' + sols.length + ' seed ' + (sols[0] ? hex(sols[0].s[0]) + ' gaps ' + sols[0].gaps.join(',') : '-') + '; the watch ' + Object.keys(W).map(k => k + '@' + W[k] + (pos[k] === W[k] ? '' : '(!' + pos[k] + ')')).join(' '));
}
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const FX = load('shake_jr_4a.json.gz'), TR = FX.truth;
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async () => { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500); return pg; };
  const feed = (pg, opt) => pg.evaluate(async ([FX, D, opt]) => {
    const T = window.__tot, S = window.__shk; T.setStep(T.RT().findIndex(x => x.chg === 'jr' && x.jr === 1)); S.reset(null);
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.fillStyle = '#101018'; x.fillRect(0, 0, 1280, 720);
    const paint = (id, X, Y) => { const tc = document.createElement('canvas'); tc.width = id.width; tc.height = id.height; tc.getContext('2d').putImageData(id, 0, 0); const b = S.box(X, Y, id.width, id.height); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };     // (the renders' placement through the page's raster map: console geometry)
    const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry, rw, rh] = D.region, P = 16, W = rw + 2 * P, H = rh + 2 * P, FR = 1000 / (60000 / 1001 / 2), T0 = performance.now() + 50;
    const frames = opt.repeat ? FX.frames.slice(0, 5).concat(FX.frames.slice(2, 5), FX.frames.slice(5)) : FX.frames;     // (2c: the line up 3 frames longer, as with the page held: not the B-held timing)
    let k = 0; for (const f of frames) { const r = b64(f.g4), li = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = r[i >> 1], g = (i & 1 ? v & 15 : v >> 4) * 16 + 8, o = 4 * i; li.data[o] = li.data[o + 1] = li.data[o + 2] = g; li.data[o + 3] = 255; } paint(li, rx - P, ry - P);
      T.V.src = c; S.frame(T0 + (4 + k++) * FR, false); T.V.src = null; await new Promise(z => setTimeout(z, 5)); }
    for (let j = 0; j < 4; j++) { x.fillStyle = j % 2 ? '#202028' : '#101018'; x.fillRect(0, 0, 1280, 720); T.V.src = c; S.frame(T0 + (4 + k++) * FR, false); T.V.src = null; }
    for (let j = 0; j < 240 && !['carried', 'failed'].includes(S.S.st); j++) await new Promise(z => setTimeout(z, 250));
    const out = { st: S.S.st, msg: S.S.msg, n: S.S.cands ? S.S.cands.length : 0, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 200)), T0, FR };
    if (S.S.cands) { out.tR = S.S.tR - T0; out.has = S.S.cands.some(cd => (cd.s >>> 0).toString(16).padStart(8, '0') === opt.truth && cd.nc === opt.nc && cd.M === opt.menu); }
    return out; }, [FX, D.lines.jr, opt]);
  const o = { truth: TR.before_menu, nc: TR.nc, menu: TR.menu };
  { const pg = await open(), r = await feed(pg, o);
    ok(r.st === 'carried' && r.has && Math.abs(r.tR) < 1, '2a. page: ' + r.msg + ' (R at ' + (r.tR != null ? r.tR.toFixed(1) : '-') + ' ms from the capture\'s frame 0; the emulator\'s ' + TR.before_menu + ' +' + TR.nc + ' on frame ' + TR.menu + ' among them: ' + r.has + ')');
    if (!(r.st === 'carried' && r.has)) console.log('   ' + r.log.join('\n   '));
    // 2b. the menu: the status bar up from 20 frames before the menu, the true state's shines seen; the T1 Charge 300 frames after the menu
    const r2 = await pg.evaluate(async ([o, nf]) => {
      const S = window.__shk, T = window.__tot, ev = T.v111.ev, tR = S.S.tR, FR = S.S.rate, M = o.menu;     // (the console's frames at the page's own rate, consoleRate)
      const adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0, ri = (s, mx) => { const d = Math.floor(0xFFFFFFFF / (mx + 1)); for (;;) { s = adv(s); const v = Math.floor(s / d); if (v <= mx) return [s, v]; } };
      let s = parseInt(o.truth, 16) >>> 0, nc = o.nc; const sh = [];
      for (let f = 0; f < nf; f++) { if (f === nc) { const r = ri(s, 1009); s = r[0]; const v = Math.floor(r[1] / 10); if (v >= 70) sh.push(f); nc = f + (v >= 70 ? 48 : 24); } s = ri(s, 1000)[0]; }
      for (let f = M - 20; f < M + nf; f++) S.frame(tR + f * FR, true);
      for (const f of sh) S.shine(tR + (M + f + 6) * FR + 4);
      const W = S.win('jr', tR + (M + nf) * FR); if (!W) return { none: true, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 220)) };
      window.__stubX = s; const inW = W.cands.includes(s);
      ev('window.__realCS = chgSearch; chgSearch = async (maps, op) => ({ top: [{ seed: window.__stubX, sc: op.cands.includes(window.__stubX) ? 6000 : 1500 }, { seed: 0x12345678, sc: 1600 }] }); CHG.info = {};');
      const res = await S.tryWin({}, W); S.afterSolve(res || { top: [] }); ev('chgSearch = window.__realCS;');
      const lg = T.v106.SLOG.filter(e => /^shake(Coin|Charge|Confirm|Fallback)/.test(e.ev));
      // the confirmed state walked to the true menu frame (a state labelled a frame or two earlier is the same game state)
      const walk = (s, nc, n) => { for (let f = 0; f < n; f++) { if (f === nc) { const r = ri(s, 1009); s = r[0]; nc = f + (Math.floor(r[1] / 10) >= 70 ? 48 : 24); } s = ri(s, 1000)[0]; } return [s, nc - n]; };
      const conf = lg.filter(e => e.ev === 'shakeCoinConfirm').map(e => { if (e.M > M) return null; const [s1, n1] = walk(parseInt(e.seed, 16) >>> 0, e.nc, M - e.M); return (s1 >>> 0).toString(16).padStart(8, '0') + '+' + n1 + ' (as ' + e.seed + '@' + e.M + ')'; });
      return { shines: sh.length, n: W.cands.length, states: W.states, inW, locked: !!res, st: S.S.st, msg: S.S.msg, coin: lg.filter(e => e.ev === 'shakeCoin').map(e => JSON.stringify(e)), conf };
    }, [Object.assign({ FR: r.FR }, o), 300]);
    ok(r2.conf && r2.conf[0] && r2.conf[0].startsWith(TR.before_menu + '+' + TR.nc + ' '), '2b. the menu\'s ' + r2.shines + ' shines: ' + (r2.coin || []).join(' ') + ' -> shakeCoinConfirm ' + (r2.conf || []).join(','));
    ok(r2.inW && r2.locked && r2.st === 'confirmed', '2b. the T1 Charge window (' + r2.n + ' seeds from ' + r2.states + ' states) holds the true Charge seed: ' + r2.inW + '; locked there: ' + r2.locked + '; ' + r2.msg);
    await pg.close(); }
  { const pg = await open(), r = await feed(pg, Object.assign({ repeat: true }, o));
    ok(r.st === 'failed' && r.log.some(l => l.startsWith('shakeFallback')), '2c. the line up 3 frames longer (not B held): not carried: ' + r.msg); await pg.close(); }
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
