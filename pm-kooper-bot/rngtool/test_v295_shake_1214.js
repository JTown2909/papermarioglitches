/* ChargeTime v295: the shaking lines on the console run of 12-14 14:42 on v293 (fixtures/shake_console_1214.json.gz: the clip's line pictures
 * sampled as the page samples them, phase 1's bubble ink, the seed watch 0x800743F0 read off the video, the run's shake events).
 *  1. pure (node):
 *     a. phase 1 (live: chain 0:12, 1-5:19, 37 bits, 0 kernel hits, "no seed fits the frames read"): the printing frame read glyph 9 at -1 x, a
 *        glyph whose x the watch shows never moved; bits() made that axis absolute, so every complete frame's bit for it was wrong. The v293
 *        reader still gives 0 hits; v295's (SHK.plan drops a partial frame's shift outside the complete frames' range) gives one seed,
 *        46fd26b1, gaps 8, 12, 13, 4, 4, and each read frame's block ends exactly on the seed watch. The phase 1 T1 Charge lock e5c9af05 is
 *        668 steps on (669 / 669 / 668 / 671 in the earlier runs);
 *     b. its carry (B held, the clip's ink: advances 3, 12, 124) puts that lock in the window 20 / 48 / 150 frames after the menu;
 *     c. the Duplighosts' line of this attempt (never looked at live) reads to 95e11cda, on the watch, their T1 lock d71a305d 743 steps on;
 *     d. the log: shakeNoRead "the read gave no states" at the Duplighosts' T1 with st "confirmed" (the attempt before's read).
 *  2. the page (playwright, the build):
 *     a. the route on the Duplighosts' T1 with the attempt before's read confirmed a minute ago: the line again is read (shakeRearm, one seed);
 *        within 5 s of that Charge it is not (the same fight);
 *     b. phase 1's pictures through the page: one seed 46fd26b1;
 *     c. a lock confirmed by the line: the badge's small text says "shaking line ✓" (30 s).
 * usage: node test_v295_shake_1214.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_console_1214.json.gz'))));
const hex = s => (s >>> 0).toString(16).padStart(8, '0'), RATE = 1000 / (60000 / 1001 / 2);
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const GM = { fb1: 20, jr: 40, dup: 40 }, CLIP = { fb1: 'draw', jr: 'skip', dup: 'draw' };
function frames(X) { const L = SHK.lineOf(D.lines[X.line]), N = X.W * X.H; return X.frames.map(x => { const g = un4(x.g4, N), off = SHK.detect(L, g); return { f: Math.round(x.t / RATE), t: x.t, g, off, pres: SHK.presence(L, g, off) }; }); }
function read(X, fr, opt) { const L = SHK.lineOf(D.lines[X.line]), P = SHK.plan(L, fr.map(x => Object.assign({}, x)), Object.assign({ clip: CLIP[X.line], rate: RATE }, opt || {})), hits = kscan(P.cons), r = SHK.solve(hits, P, 1, GM[X.line], 4, L.n); return { P, hits, r, L }; }
const steps = (a, b, max) => { let x = a >>> 0; const t = parseInt(b, 16) >>> 0; for (let i = 0; i <= (max || 20000); i++) { if (x === t) return i; x = SHK.adv(x); } return -1; };
const watchOk = (P, s, W) => P.chain.map((c, j) => hex(SHK.bitsN(s.s[j], 2 * c.list.length)[1])).every((w, j) => w === W[j]);
// ---- 1a. phase 1
const F1 = FX.lines.fb1_1214, T1 = F1.truth, fr1 = frames(F1);
{ const old = read(F1, fr1, { noPart: true });
  ok(old.hits.length === 0 && !old.r.sols.length && old.P.nAbs === 37 && old.P.chain.map(c => c.f + ':' + c.list.length).join(' ') === '0:12 1:19 2:19 3:19 4:19 5:19', '1a. phase 1, the v293 reader: chain ' + old.P.chain.map(c => c.f + ':' + c.list.length).join(' ') + ', ' + old.P.nAbs + ' bits, ' + old.hits.length + ' kernel hits (the live failure)');
  const g9 = old.P.chain.map(c => c.meas[9] ? c.meas[9][0] : null);
  ok(g9.join() === '-1,0,0,0,0,0', '1a. glyph 9 x as measured: ' + g9.join(', ') + ' (the printing frame -1, every complete frame 0)'); }
const R1 = read(F1, fr1), s1 = R1.r.sols[0];
ok(R1.P.part.length === 1 && R1.P.part[0].join() === T1.misread.join(), '1a. v295 drops the printing frame\'s glyph 9 x only: ' + JSON.stringify(R1.P.part));
ok(R1.r.sols.length === 1 && hex(s1.s[0]) === T1.seed && s1.gaps.join() === T1.gaps.join(), '1a. phase 1, v295: ' + R1.hits.length + ' hit(s), pass ' + R1.r.pass + ', seed(s) ' + R1.r.sols.map(s => hex(s.s[0]) + ' g' + s.gaps.join(',')).join(' '));
ok(s1 && watchOk(R1.P, s1, T1.watch), '1a. every read frame ends on the seed watch (' + T1.watch.join(' ') + ')');
ok(s1 && steps(s1.s[0], T1.charge) === T1.chargeSteps, '1a. the phase 1 T1 Charge lock ' + T1.charge + ' is ' + (s1 ? steps(s1.s[0], T1.charge) : '-') + ' steps after the read');
// ---- 1b. phase 1's carry, as shkFb1Carry (B held and the ink's inputs, R -3 .. +1)
{ const mb = C.hexb(D.msg['130082']), sp = D.specs.fb1, out = [];
  for (let R = -3; R <= 1; R++) { const ink = {}; for (const k in F1.inkNum) ink[+k - R] = F1.inkNum[k];
    const ev = C.events(ink, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); if (adv.length < 3) continue; let Pi = C.toInputs(ev); Pi = C.refine(Pi, ev, mb, -1);
    for (const [mode, inp] of [['ink', t => Pi[t] || [false, false, false]], ['B', () => [false, false, true]]]) { const pr = C.printingFb1(D, inp, adv[0], adv[1]), ticks = R1.P.chain.map(c => c.f - R); if (ticks[0] < 0) continue;
      for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of C.phasesFb1(ticks, s1.s, pr.shake, pr.speech)) out.push({ mode, R, adv, st: C.carryFb1(sp, s1.s[0], nc, p5, p30, adv[0], adv[1], adv[2], adv[2] + TMo, pr.shake, pr.speech, ticks[0])[2] }); } }
  const B = out.filter(o => o.mode === 'B').map(o => o.st), cs = T1.chargeSteps, inWin = n => out.some(o => cs >= o.st + 0.5 * n - 100 && cs <= o.st + 2.6 * n + 200);
  ok(B.length && Math.max(...B) < cs && [20, 48, 150].every(inWin), '1b. phase 1\'s carry: ' + out.length + ' states (B held ' + Math.min(...B) + '-' + Math.max(...B) + ' steps on; advances ' + (out[0] ? out[0].adv.slice(0, 3).join(', ') : '-') + '), the lock (' + cs + ') in the window 20 / 48 / 150 frames after the menu'); }
// ---- 1c. the Duplighosts' line of this attempt
{ const X = FX.lines.dup_1214, T = X.truth, { P, r } = read(X, frames(X)), s = r.sols[0];
  ok(r.sols.length === 1 && hex(s.s[0]) === T.seed && watchOk(P, s, T.watch) && T.watch.every((w, j) => steps(s.s[0], w, 400) === T.watchSteps[j]) && steps(s.s[0], T.charge) === T.chargeSteps,
    '1c. the Duplighosts\' line: chain ' + P.chain.map(c => c.f + ':' + c.nvis).join(' ') + ' -> ' + r.sols.map(x => hex(x.s[0]) + ' g' + x.gaps.join(',')).join(' ') + ', on the watch, T1 lock ' + T.charge + ' ' + (s ? steps(s.s[0], T.charge) : '-') + ' steps on'); }
// ---- 1d. the log
{ const E = FX.log1214.events, nr = E.find(e => e.ev === 'shakeNoRead'), er = E.find(e => e.ev === 'logErased'), fb = E.find(e => e.ev === 'shakeFallback' && e.fight === 'fb1');
  ok(nr && nr.fight === 'dup' && nr.st === 'confirmed' && nr.why === 'the read gave no states' && !E.some(e => e.ev === 'shakeSeen' && e.fight === 'dup') && er && er.t < nr.t, '1d. the log: the Duplighosts\' T1 Charge at ' + (nr && nr.t) + ' with the read before\'s state (' + (nr && nr.st) + '), no shakeSeen for their line after the erase at ' + (er && er.t));
  ok(fb && fb.why === 'no seed fits the frames read', '1d. the log: phase 1 ' + (fb && fb.why)); }
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const feed = (lines, opt) => pg.evaluate(async ([lines, D, opt]) => {
    const T = window.__tot, S = window.__shk, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'), b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), FR = 1000 / (60000 / 1001 / 2);
    const blank = j => { x.fillStyle = j % 2 ? '#202028' : '#101018'; x.fillRect(0, 0, 1280, 720); };
    const paint = (id, g4) => { const [rx, ry, rw, rh] = D[id].region, P = 16, W = rw + 2 * P, H = rh + 2 * P, r = b64(g4), li = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = r[i >> 1], g = (i & 1 ? v & 15 : v >> 4) * 16 + 8, o = 4 * i; li.data[o] = li.data[o + 1] = li.data[o + 2] = g; li.data[o + 3] = 255; }
      const tc = document.createElement('canvas'); tc.width = W; tc.height = H; tc.getContext('2d').putImageData(li, 0, 0); const b = S.box(rx - P, ry - P, W, H); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    window.__t = Math.max(window.__t || 0, performance.now()) + 2000; const t0 = window.__t + FR; let last = 0;
    for (const L of lines) { for (const f of L.frames) { blank(0); paint(L.id, f.g4); T.V.src = c; S.frame(t0 + f.t, false); T.V.src = null; last = f.t; await new Promise(z => setTimeout(z, 5)); } }
    window.__t = t0 + last; for (let j = 0; j < 4; j++) { blank(j); T.V.src = c; window.__t += FR; S.frame(window.__t, false); T.V.src = null; }
    if (opt.wait) for (let j = 0; j < 160 && !opt.wait.includes(S.S.st); j++) await new Promise(z => setTimeout(z, 250));
    return { st: S.S.st, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 240)) };
  }, [lines, { fb1: D.lines.fb1, jr: D.lines.jr, dup: D.lines.dup }, opt || {}]);
  const judged = ago => pg.evaluate(ago => { const S = window.__shk; S.reset(null); Object.assign(S.S, { st: 'confirmed', fight: 'dup', used: true, judged: true, cands: [], judgedT: performance.now() - ago, lastSeen: -1e9 }); window.__tot.v106.SLOG.length = 0; }, ago);
  const DX = FX.lines.dup_1214;
  await pg.evaluate(() => { const T = window.__tot; T.setStep(window.__shk.t1('dup')); T.v110.rerender(); window.__shk.frame(performance.now(), false); });     // (the visit of the step: made before the judged state is set)
  // 2a. within 5 s of the read before's Charge: the same fight, not read
  await judged(1000); const n0 = await feed([{ id: 'dup', frames: DX.frames }]);
  ok(n0.st === 'confirmed' && !n0.log.some(l => l.startsWith('shakeSeen')), '2a. the line again 1 s after the confirmed Charge: not read (' + n0.st + ')');
  // the attempt before's read confirmed a minute ago (v293: never looked at again)
  await judged(60000); const r = await feed([{ id: 'dup', frames: DX.frames }], { wait: ['carrying', 'failed'] }), se = r.log.find(l => l.startsWith('shakeSearch')) || '';
  ok(r.log.some(l => /^shakeRearm .*"was":"confirmed"/.test(l)) && r.log.some(l => /^shakeSeen .*"fight":"dup"/.test(l)) && /"seeds":1,/.test(se) && se.includes(DX.truth.seed), '2a. the line again a minute after the confirmed Charge: read (' + (r.log.find(l => l.startsWith('shakeRearm')) || 'no shakeRearm').slice(0, 120) + '; ' + se.slice(0, 140) + ')');
  // a new visit of the step clears a judged read
  const v = await pg.evaluate(async () => { const T = window.__tot, S = window.__shk; Object.assign(S.S, { st: 'fallback', fight: 'dup', used: true, judgedT: performance.now() }); T.v106.SLOG.length = 0; T.setStep(S.t1('dup') + 1); S.frame(performance.now(), false); T.setStep(S.t1('dup')); S.frame(performance.now(), false); return { st: S.S.st, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev) }; });
  ok(v.st === 'watch' && v.log.includes('shakeRearm'), '2a. a new visit of the Duplighosts\' T1 clears the judged read: ' + v.st + ' (' + v.log.join(', ') + ')');
  // 2b. phase 1 through the page
  await pg.evaluate(() => { const T = window.__tot, S = window.__shk; S.reset(null); T.setStep(S.t1('fb1')); T.v110.rerender(); T.v106.SLOG.length = 0; });
  const f = await feed([{ id: 'fb1', frames: F1.frames }], { wait: ['carrying', 'failed'] }), sf = f.log.find(l => l.startsWith('shakeSearch')) || '';
  ok(/"seeds":1,/.test(sf) && sf.includes(T1.seed), '2b. phase 1 through the page: ' + sf.slice(0, 170));
  // 2c. the lock badge credits the line for 30 s after a confirm
  const b = await pg.evaluate(() => { const T = window.__tot, S = window.__shk; T.v111.ev("lockBadgeState = () => ({ state: 'ok', why: 'seed confidence 98%' })");
    S.reset(null); Object.assign(S.S, { st: 'confirmed', fight: 'jr', judgedT: performance.now() }); const a = T.lockBadge().why; S.S.judgedT = performance.now() - 31000; const z = T.lockBadge().why; return [a, z]; });
  ok(b[0] === 'shaking line ✓ · seed confidence 98%' && b[1] === 'seed confidence 98%', '2c. the LOCKED badge after a confirm: "' + b[0] + '"; 31 s on: "' + b[1] + '"');
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
