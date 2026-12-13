/* ChargeTime v283: the shaking lines on console (12-13 09:48 on v278, 10:08 on v279, the US clips of 10:20-10:22).
 * Fixture fixtures/shake_console_1213.json.gz (the runner's clips sampled as the page samples them, shkBox / shkInk; truth = each fight's own T1 Charge lock in the
 * run's log, and the seed watch where on screen):
 *  1. pure (node):
 *     a. every console line reads to its seed: phase 1 09:48 (d6c3b94c) and 10:08 (f561ad4a: the printing frame's glyph 9 misread, read with the
 *        partial-frame tolerance), Jr. 09:48 / 10:08, Duplighosts 09:48 / 10:08; the fight's T1 Charge lock lies on the read's stream;
 *     b. capture faults: a picture of the same game frame twice (10:08 live: chain 0, 1, 1, 2 ...), a game frame never seen, labels a frame off
 *        (09:48 live: 0, 1, 2, 3, 5) -> the same seed;
 *     c. phase 1's carry with B held through the text puts the T1 Charge lock (669 steps on in both runs) in the window; the ink-input model of
 *        v275-v280 puts 10:08's states past it (775+);
 *     d. the line is told by its own glyphs (SHK.gate): the Bowser door's "うおおお…ぉっ!" (the false phase 1 start of both runs), the Jr. and
 *        Duplighost lines under the phase 1 template, and the US English clips never start a read; the real lines do.
 *  2. the page (playwright, the build):
 *     a. (v286) the route left on Jr. T2 (09:48): the Duplighost line is not watched there; a click on its route line arms it and it is read; the lock
 *        badge says READING LINE (orange) while it is read, the route's Duplighost line says so;
 *     b. the Bowser door's line, then (1 s later) the real phase 1 line with a picture shown twice: shakeReject for the statue, no false read, one seed;
 *        carried with the clip's ink, the T1 Charge's window holds the run's lock eff17da7;
 *     c. Jr.'s line right after a Duplighost read was confirmed (10:08: never watched) is read;
 *     d. the route has the three status lines with the English text.
 * usage: node test_v283_shake_console.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_console_1213.json.gz'))));
const hex = s => (s >>> 0).toString(16).padStart(8, '0'), RATE = 1000 / (60000 / 1001 / 2);
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const GM = { fb1: 20, jr: 40, dup: 40 }, CLIP = { fb1: 'draw', jr: 'skip', dup: 'draw' };
function frames(X) { const L = SHK.lineOf(D.lines[X.line]), N = X.W * X.H; return X.frames.map(x => { const g = un4(x.g4, N), off = SHK.detect(L, g); return { f: Math.round(x.t / RATE), t: x.t, g, off, pres: SHK.presence(L, g, off) }; }); }
function read(X, fr, hits) { const L = SHK.lineOf(D.lines[X.line]), P = SHK.plan(L, fr.map(x => Object.assign({}, x)), { clip: CLIP[X.line], rate: RATE }); if (!hits) hits = kscan(P.cons); const r = SHK.solve(hits, P, 1, GM[X.line], 4, L.n); return { P, hits, r }; }
const steps = (a, b, max) => { let x = a >>> 0; const t = parseInt(b, 16) >>> 0; for (let i = 0; i <= (max || 20000); i++) { if (x === t) return i; x = SHK.adv(x); } return -1; };
const cache = {};
// ---- 1a. every console line
for (const k of ['fb1_0948', 'fb1_1008', 'jr_0948', 'jr_1008', 'dup_0948', 'dup_1008']) {
  const X = FX.lines[k], fr = frames(X), { P, hits, r } = read(X, fr); cache[k] = { fr, hits, r, P };
  const s0 = r.sols.map(s => hex(s.s[0])), st = r.sols.length ? Math.min(...r.sols.map(s => steps(s.s[0], X.truth.charge, 5000)).filter(x => x >= 0)) : -1;
  ok(r.sols.length >= 1 && r.sols.length <= 2 && (!X.truth.seed || s0.includes(X.truth.seed)) && st === X.truth.chargeSteps, '1a. ' + k + ': chain ' + P.chain.map(c => c.f + ':' + c.nvis).join(' ') + ', ' + P.nAbs + ' bits, ' + hits.length + ' hit(s), pass ' + r.pass + ', seed(s) ' + s0.join(' ') + (r.sols[0] ? ' gaps ' + r.sols[0].gaps.join(',') : '') + '; the T1 Charge lock ' + X.truth.charge + ' ' + st + ' steps on (' + X.truth.chargeSteps + ')');
}
// the seed watch on the 10:08 clip: each read frame's watch is the seed right after its shake block
{ const s = cache.fb1_1008.r.sols[0], P = cache.fb1_1008.P, W = FX.lines.fb1_1008.truth.watch, got = P.chain.map((c, j) => hex(SHK.bitsN(s.s[j], 2 * c.list.length)[1]));
  ok(W.every((w, j) => got[j] === w), '1a. fb1_1008 against the seed watch: ' + got.join(' ') + ' (watch ' + W.join(' ') + ')'); }
// ---- 1b. capture faults (the 10:08 live chain 0, 1, 1, 2, 3, 4; the 09:48 live chain 0, 1, 2, 3, 5)
{ const X = FX.lines.fb1_0948, fr = cache.fb1_0948.fr, hits = cache.fb1_0948.hits, cp = (x, o) => Object.assign({}, x, o || {});
  const cases = { 'a picture twice': [fr[0], fr[1], cp(fr[1], { t: fr[1].t + 16.7 }), fr[2], fr[3], fr[4], fr[5]], 'a lagging copy labelled 2 on': [fr[0], fr[1], fr[2], fr[3], cp(fr[3], { t: fr[3].t + 50, f: 5 }), fr[5]],
    'a game frame never seen': [fr[0], fr[1], fr[2], fr[3], fr[5]], 'labels one off': [fr[0], fr[1], fr[2], fr[3], cp(fr[4], { f: 5, t: fr[4].t + 40 }), cp(fr[5], { f: 6, t: fr[5].t + 40 })] };
  for (const [n, F] of Object.entries(cases)) { const { P, r } = read(X, F, hits); ok(r.sols.length === 1 && hex(r.sols[0].s[0]) === X.truth.seed, '1b. ' + n + ': chain ' + P.chain.map(c => (c.f0 != null ? c.f0 + '>' : '') + c.f).join(' ') + (P.dups.length ? ' (dropped ' + P.dups.join(',') + ')' : '') + ' -> ' + r.sols.map(s => hex(s.s[0]) + ' g' + s.gaps.join(',')).join(' ') + ' (' + r.pass + ')'); }
  // the old reader on the duplicated picture: no seed
  const L = SHK.lineOf(D.lines.fb1), P = SHK.plan(L, [fr[0], fr[1], cp(fr[1], { f: 1 }), fr[2], fr[3], fr[4], fr[5]].map(x => Object.assign({}, x)), { clip: 'draw', dupAx: 1e9 }); P.chain.forEach(c => { c.f = c.f0; });     // (the v275-v280 labels: 0, 1, 1, 2, ...)
  let n = 0; for (const h of hits) n += SHK.verify(h, P.chain, P.A, P.ref, P.eq, 1, 20, 4, L.n).length;
  ok(n === 0, '1b. the same picture twice without the v283 merge: ' + n + ' seeds (the live failure)'); }
// ---- 1c. phase 1's carry: B held on every tick against the ink-input model
for (const k of ['fb1_0948', 'fb1_1008']) {
  const X = FX.lines[k], { r, P } = cache[k], sol = r.sols[0], ev = C.events(X.inkNum, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); let Pi = C.toInputs(ev); Pi = C.refine(Pi, ev, C.hexb(D.msg['130082']), -1);
  const run = inp => { const pr = C.printingFb1(D, inp, adv[0], adv[1]), ticks = P.chain.map(c => c.f), ph = C.phasesFb1(ticks, sol.s, pr.shake, pr.speech), S = []; for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of ph) S.push(C.carryFb1(D.specs.fb1, sol.s[0], nc, p5, p30, adv[0], adv[1], adv[2], adv[2] + TMo, pr.shake, pr.speech, ticks[0])[2]); return S; };
  const SB = run(() => [false, false, true]), SI = run(t => Pi[t] || [false, false, false]), cs = X.truth.chargeSteps;
  const inWin = (S, n) => S.some(s => cs >= s + 0.5 * n - 100 && cs <= s + 2.6 * n + 200);
  ok(SB.length && [20, 53, 150].every(n => inWin(SB, n)) && Math.max(...SB) < cs, '1c. ' + k + ': B held: ' + SB.length + ' states ' + Math.min(...SB) + '-' + Math.max(...SB) + ' steps on, the Charge (' + cs + ') in the window 20 / 53 / 150 frames after the menu; the ink inputs: ' + (SI.length ? Math.min(...SI) + '-' + Math.max(...SI) : '-') + ' (advances ' + adv.slice(0, 3).join(', ') + ')');
}
// ---- 1d. the line told by its own glyphs
{ const gateOf = (id, X) => { const L = SHK.lineOf(D.lines[id]), N = L.W * L.H; return X.map(x => { const g = un4(x.g4, N), off = SHK.detect(L, g); if (off.score < 0.3) return null; const pr = SHK.presence(L, g, off), np = pr.sc.filter(v => v >= 0.6).length; return np < 3 ? null : SHK.gate(pr, { start: true }); }); };
  const st = gateOf('fb1', FX.lines.door_0948.frames), old = st.filter(Boolean).length, starts = st.filter(g => g && g.ok).length;
  ok(old >= 3 && starts === 0, '1d. the Bowser door\'s line: ' + old + ' pictures the v275 watcher took for phase 1 (3+ glyphs at 0.6), ' + starts + ' starts now (' + [...new Set(st.filter(Boolean).map(g => g.why))].join('; ') + ')');
  const cross = [['fb1', 'jr_0948'], ['fb1', 'jr_1008'], ['jr', 'fb1_0948'], ['dup', 'fb1_1008'], ['jr', 'dup_0948'], ['dup', 'jr_0948']].map(([id, k]) => [id, k, gateOf(id, FX.lines[k].frames).filter(g => g && g.ok).length]);
  ok(cross.every(c => c[2] === 0), '1d. each line under the other templates: ' + cross.map(c => c[1] + ' as ' + c[0] + ' ' + c[2]).join(', ') + ' starts');
  const own = ['fb1_0948', 'fb1_1008', 'jr_0948', 'jr_1008', 'dup_0948', 'dup_1008'].map(k => [k, gateOf(FX.lines[k].line, FX.lines[k].frames.slice(0, 2)).some(g => g && g.ok)]);
  ok(own.every(o => o[1]), '1d. each line starts its own read: ' + own.map(o => o[0] + ' ' + o[1]).join(', '));
  const us = []; for (const [k, U] of Object.entries(FX.us)) for (const id of ['dup', 'jr', 'fb1']) us.push(k + '/' + id + ' ' + gateOf(id, U.frames[id]).filter(g => g && g.ok).length);
  ok(us.every(u => / 0$/.test(u)), '1d. the US English clips (10:20 / 10:21 / 10:22): ' + us.join(', ') + ' starts'); }
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async () => { const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
    await pg.evaluate(() => { window.__feedT = performance.now() + 50; window.__cv = document.createElement('canvas'); window.__cv.width = 1280; window.__cv.height = 720; }); return pg; };
  // paint a fixture's line pictures in console geometry (the renders' region through the page's raster map) and feed them at their times
  const feed = (pg, lines, opt) => pg.evaluate(async ([lines, D, opt]) => {
    const T = window.__tot, S = window.__shk, c = window.__cv, x = c.getContext('2d'), b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), FR = 1000 / (60000 / 1001 / 2);
    const blank = () => { x.fillStyle = '#101018'; x.fillRect(0, 0, 1280, 720); };
    const paint = (id, g4) => { const [rx, ry, rw, rh] = D[id].region, P = 16, W = rw + 2 * P, H = rh + 2 * P, r = b64(g4), li = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = r[i >> 1], g = (i & 1 ? v & 15 : v >> 4) * 16 + 8, o = 4 * i; li.data[o] = li.data[o + 1] = li.data[o + 2] = g; li.data[o + 3] = 255; }
      const tc = document.createElement('canvas'); tc.width = W; tc.height = H; tc.getContext('2d').putImageData(li, 0, 0); const b = S.box(rx - P, ry - P, W, H); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    const out = { badge: [] };
    for (const L of lines) {
      if (L.gap) { for (let j = 0; j < L.gap; j++) { blank(); x.fillStyle = j % 2 ? '#202028' : '#101018'; x.fillRect(0, 0, 1280, 720); T.V.src = c; window.__feedT += FR; S.frame(window.__feedT, false); T.V.src = null; } continue; }
      const t0 = window.__feedT + FR; let last = 0;
      for (const f of L.frames) { blank(); paint(L.id, f.g4); T.V.src = c; S.frame(t0 + f.t, false); T.V.src = null; last = f.t; await new Promise(z => setTimeout(z, 5)); }
      window.__feedT = t0 + last;
      for (let j = 0; j < 4; j++) { blank(); x.fillStyle = j % 2 ? '#202028' : '#101018'; x.fillRect(0, 0, 1280, 720); T.V.src = c; window.__feedT += FR; S.frame(window.__feedT, false); T.V.src = null; }
      out.badge.push(T.lockBadge()); out.row = (document.querySelector('#route-list .shkrow[data-shk="' + L.id + '"]') || {}).className;
    }
    if (opt.wait) for (let j = 0; j < 160 && !opt.wait.includes(S.S.st); j++) await new Promise(z => setTimeout(z, 250));
    out.st = S.S.st; out.fight = S.S.fight; out.msg = S.S.msg; out.step = T.v106.st ? null : null; out.log = T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 260));
    return out; }, [lines, { fb1: D.lines.fb1, jr: D.lines.jr, dup: D.lines.dup }, opt || {}]);
  const L = k => ({ id: FX.lines[k].line, frames: FX.lines[k].frames });
  // 2a. the route left on Jr. T2 (09:48): v286 watches only the route's current line step, so the Duplighost line is not read there; a click on
  // its route line puts the route on the Duplighosts' T1 and reads it (the badge READING LINE, the line orange)
  { const pg = await open();
    const s0 = await pg.evaluate(() => { const T = window.__tot; T.setStep(T.RT().findIndex(x => x.chg === 'jr' && x.jr === 1) + 1); T.v110.rerender(); return { dupT1: window.__shk.t1('dup'), armed: window.__shk.armed() }; });
    const r0 = await feed(pg, [L('dup_0948')]);
    ok(s0.armed === null && !r0.log.some(l => l.startsWith('shakeSeen ')), '2a. route on Jr. T2: no line armed (' + s0.armed + '), the Duplighost line not read: ' + (r0.log.filter(l => /^shake(Seen|Reject)/.test(l)).length) + ' shakeSeen / shakeReject');
    await pg.evaluate(() => { const el = document.querySelector('#route-list .shkrow[data-shk="dup"]'); el.click(); });
    const r = await feed(pg, [L('dup_0948')], { wait: ['carrying', 'carried', 'failed'] });
    const after = await pg.evaluate(() => { const T = window.__tot; return { step: JSON.parse(T.v111.ev('routeStep')), row: (document.querySelector('#route-list .shkrow[data-shk="dup"]') || {}).className, rowText: (document.querySelector('#route-list .shkrow[data-shk="dup"]') || {}).textContent }; });
    const seen = r.log.find(l => l.startsWith('shakeSeen ')), arm = r.log.find(l => l.startsWith('shakeArm ') && /clicked/.test(l)), srch = r.log.find(l => l.startsWith('shakeSearch'));
    ok(arm && seen && /"armed":true/.test(seen) && srch && /"seeds":[12]/.test(srch) && after.step === s0.dupT1, '2a. clicked the Duplighost line: ' + (arm || 'no shakeArm').slice(0, 110) + ' | ' + (srch || 'no search').slice(0, 140) + ' -> step ' + after.step + ' (the Duplighosts\' T1 ' + s0.dupT1 + ')');
    if (!(seen && srch)) console.log('   ' + r.log.join('\n   '));
    ok(r.badge[0] && r.badge[0].state === 'reading' && /LINE/.test(r.badge[0].text || '') && /shk-(read|ok)/.test(after.row || '') && /shk-cur/.test(after.row || ''), '2a. badge while read: ' + JSON.stringify(r.badge[0]) + '; the route\'s line: ' + after.row + ' "' + after.rowText + '"');
    await pg.close(); }
  // 2b. the Bowser door's line then the real phase 1 line (a picture shown twice), the route on phase 1's T1
  { const pg = await open();
    await pg.evaluate(() => { const T = window.__tot; T.setStep(window.__shk.t1('fb1')); });
    const real = L('fb1_1008'), F = real.frames; real.frames = [F[0], F[1], Object.assign({}, F[1], { t: F[1].t + 16.7 })].concat(F.slice(2));
    const r = await feed(pg, [L('door_0948'), { gap: 30 }, real], { wait: ['carrying', 'failed'] });
    const seen = r.log.filter(l => l.startsWith('shakeSeen ')), rej = r.log.filter(l => l.startsWith('shakeReject')), srch = r.log.find(l => l.startsWith('shakeSearch'));
    ok(seen.length === 1 && /"fight":"fb1"/.test(seen[0]) && rej.length >= 1 && srch && /"first":\["f561ad4a"/.test(srch), '2b. statue then the line: ' + rej.length + ' shakeReject (' + (rej[0] || '').slice(0, 150) + '), ' + seen.length + ' shakeSeen, ' + (srch || 'no search').slice(0, 200));
    if (!(seen.length === 1 && srch)) console.log('   ' + r.log.join('\n   '));
    const w = await pg.evaluate(async ([ink, chg]) => { const S = window.__shk; if (S.S.st !== 'carrying') return { st: S.S.st };
      S.S.ink = ink; S.S.inkDone = true; S.fb1Carry(); if (S.S.st !== 'carried') return { st: S.S.st, msg: S.S.msg };
      const M = Math.max(...S.S.cands.map(c => c.M)), W = S.win('fbp1', S.S.tR + (M + 53) * S.S.rate), x = parseInt(chg, 16) >>> 0;
      return { st: 'carried', n: S.S.cands.length, win: W ? W.cands.length : 0, inW: !!W && W.cands.includes(x), row: (document.querySelector('#route-list .shkrow[data-shk="fb1"]') || {}).className, badge: window.__tot.lockBadgeState ? null : null }; }, [FX.lines.fb1_1008.inkNum, FX.lines.fb1_1008.truth.charge]);
    ok(w.st === 'carried' && w.inW, '2b. carried: ' + w.n + ' states; the T1 Charge 53 frames after the menu: ' + w.win + ' seeds, the run\'s lock eff17da7 in them: ' + w.inW + ' (' + (w.msg || w.row) + ')');
    await pg.close(); }
  // 2c. Jr.'s line right after a confirmed Duplighost read (10:08: never watched), the route on Jr.'s T1
  { const pg = await open();
    await pg.evaluate(() => { const T = window.__tot, S = window.__shk; T.setStep(S.t1('jr')); S.reset('dup'); Object.assign(S.S, { st: 'confirmed', judged: true, used: true, cands: [{ s: 1, nc: 1, st: 1, M: 1, base: 1 }], readT: performance.now(), carriedT: performance.now() }); S.mark('dup', 'ok', 'confirmed ✓ at T1 (test)'); });
    const r = await feed(pg, [L('jr_1008')], { wait: ['carried', 'failed'] });
    const seen = r.log.find(l => l.startsWith('shakeSeen ')), srch = r.log.find(l => l.startsWith('shakeSearch')), cands = r.log.find(l => l.startsWith('shakeCands'));
    ok(seen && /"fight":"jr"/.test(seen) && srch && /"first":\["e4cb5332"/.test(srch) && cands, '2c. after the Duplighosts\' confirm: ' + (seen || 'no shakeSeen').slice(0, 100) + ' | ' + (srch || '').slice(0, 150) + ' | ' + (cands || '').slice(0, 120));
    const rows = await pg.evaluate(() => [...document.querySelectorAll('#route-list .shkrow')].map(e => e.dataset.shk + ':' + e.className.replace('shkrow shk-', '') + ':' + e.textContent));
    ok(rows.length === 3 && rows.some(x => /^dup:ok:"No!! Ow! Stop it!" — confirmed/.test(x)) && rows.some(x => /^jr:ok( shk-cur)?:"I found you, Mario!!!!!" — read ✓/.test(x)) && rows.some(x => /^fb1:watch:"Uuuuaaaaahhhhh!!!!!! Yes!!!" — next when the route gets here/.test(x)), '2d. the route\'s lines: ' + rows.join(' | '));
    await pg.close(); }
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
