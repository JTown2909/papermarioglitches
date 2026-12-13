/* v284 (README v284): the coin's spin phase (shared/coin_phase.js).
 * A. The classifier and the phase on console clips (the runner's coin box, decoded here with ffmpeg, area-scaled to the detector's
 *    32x32): the 15:13 Blooper clip's hand-labelled pictures (a normal spin then a shine spin, capture frames 131-227) all read
 *    right; on 8 clips (the 09:27 / 09:28 seed watch included) every flash the shine detector reads while the phase is locked
 *    lands on a spin start the phase read as a shine, within half a frame on average; again with 15% of the pictures dropped and
 *    6 ms jitter, and with a 20% bigger, shifted box (the templates scale with the box).
 * B. The models (the built page): (1) the turn-1 menu's q weights (chgQBack) over synthetic seeds: with the phase every true q
 *    keeps its weight and the q's left shrink; (2) the zero-wait tracker after a lock (q x console lag particles): the frames of
 *    menu coin until one state is left, flash only against with the phase, and the true state never loses weight.
 * C. The 10:08 Final Bowser phase 1 (fixtures/console_1213_1008_fbp1.json.gz, test_v282_fbp1_phase.js): the menu coin before the Charge drew
 *    on 19 mod 24 (the seed watch, q 30); with those spin starts the lock's states on 19 are kept fits (none was within FB14_TOL), the
 *    heaviest state is on 19, and the Spiny Flip splits them at once (no wait for a shine); a phase no state has changes nothing.
 * usage: node test_v284_coin_phase.js   (PAGE=... for another build; SKIP_A=1 / SKIP_B=1 / SKIP_C=1) */
'use strict';
const fs = require('fs'), vm = require('vm'), cp = require('child_process'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const CLIPS = ['4e22ea12-2026-12-12_15-13-01', '584dc066-2026-12-12_12-53-05', 'be9b435b-2026-12-12_12-44-55', '59472704-2026-12-12_14-22-13',
  'fd68c6c7-2026-12-13_09-16-02', '7d891ab6-2026-12-13_09-27-45', '4c3dafa8-2026-12-13_09-28-18', '511b20d8-2026-12-13_10-22-34'];
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
function samples(clip, big) {      // the coin box (the runner's: x .8399 y .0657 w .0412 h .0732 of 1280x720) as 32x32 RGB pictures
  const crop = big ? 'crop=63:63:1074:39' : 'crop=53:53:1075:47';
  const b = cp.execFileSync('ffmpeg', ['-v', 'error', '-i', U + clip + '.mkv', '-vf', crop + ',scale=32:32:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
  return { b, n: b.length / 3072 };
}
function mod() {
  const logs = [], ctx = { atob: s => Buffer.from(s, 'base64').toString('binary'), FRAME: 33.427, Math, Float32Array, Float64Array, slog: (k, o) => logs.push([k, o]) };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, 'shared/coin_phase.js'), 'utf8') + ';this.X={CPH,cphFrame,cphClassify,cphCovered,cphFlushLog};', ctx); return Object.assign(ctx.X, { logs });
}
/* the clip through the module, with the coin detector's gold / white / flash read as shared/coin_detect.frag.js reads them */
function play(S, o = {}) {
  const M = mod(), d = new Uint8ClampedArray(4096), flashes = [], peaks = [], pics = []; let rs = 7, winMax = 0, winStart = 0, inShine = false, lastOn = -1e9, below = 0, since = 0;
  const rnd = () => (rs = (Math.imul(rs, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let i = 0; i < S.n; i++) {
    const t = i * 1000 / 60 + (o.jit ? (rnd() - 0.5) * o.jit : 0); if (o.drop && rnd() < o.drop) continue;
    let gold = 0, white = 0;
    for (let k = 0; k < 1024; k++) { const r = d[k * 4] = S.b[i * 3072 + k * 3], g = d[k * 4 + 1] = S.b[i * 3072 + k * 3 + 1], bb = d[k * 4 + 2] = S.b[i * 3072 + k * 3 + 2]; d[k * 4 + 3] = 255;
      if (r > 200 && g > 200 && bb > 190) white++; else if (r > 140 && g > 95 && bb < 120 && r > bb + 60 && g > 0.6 * r) gold++; }
    gold /= 1024; white /= 1024; const present = gold > 0.3; if (present && !since) since = t; if (!present) since = 0;
    if (t - winStart > 24 * 33.4) { if (present && !inShine) peaks.push(winMax); if (peaks.length > 60) peaks.shift(); winMax = 0; winStart = t; }
    if (present) winMax = Math.max(winMax, white);
    const med = peaks.length ? peaks.slice().sort((a, b) => a - b)[peaks.length >> 1] : 0, thr = Math.max(0.02, med * 2.5 + 0.005); let on = false;
    if (present && since && t - since > 1000 && !inShine && white > thr && t - lastOn > 40 * 33.4) { inShine = true; lastOn = t; below = 0; on = true; flashes.push(t); }
    else if (inShine) { if (white < thr * 0.6) { if (++below >= 3) inShine = false; } else below = 0; }
    M.cphFrame(t, d, present, on, white, gold);
    if (o.pics) { const c = present ? M.cphClassify(d) : null; pics[i] = c ? c.pic : -1; }
  }
  M.cphFlushLog();
  const ev = M.CPH.ev, F = 33.427, off = []; let hit = 0, miss = 0;
  for (const f of flashes) { if (!M.cphCovered(f)) continue; const e = ev.find(e => Math.abs(e.t - f) < 3 * F); if (e && e.shine) { hit++; off.push((f - e.t) / F); } else miss++; }
  const m = off.length ? off.reduce((a, b) => a + b, 0) / off.length : 0;
  return { M, pics, flashes: flashes.length, hit, miss, off: m, sd: off.length ? Math.sqrt(off.reduce((a, b) => a + (b - m) ** 2, 0) / off.length) : 0,
    draws: ev.filter(e => e.draw === true).length, noDraw: ev.filter(e => e.draw === false).length, shines: ev.filter(e => e.shine).length, unread: ev.filter(e => e.draw == null).length, locks: M.logs.filter(l => l[0] === 'coinPhaseLock').length };
}
function partA() {
  if (CLIPS.some(c => !fs.existsSync(U + c + '.mkv'))) { console.log('(A skipped: clips not on this machine)'); return; }
  const LAB = [[131, 136, 0], [137, 142, 1], [143, 148, 4], [149, 154, 5], [155, 160, 6], [161, 166, 7], [167, 172, 8], [173, 179, 9], [180, 185, 0], [186, 189, 1], [190, 191, 2], [192, 193, 3], [194, 197, 4], [198, 203, 5], [204, 209, 6], [210, 215, 7], [216, 221, 8], [222, 227, 9]];
  { const r = play(samples(CLIPS[0]), { pics: true }); let n = 0, good = 0; const bad = [];
    for (const [a, b, p] of LAB) for (let i = a; i <= b; i++) { n++; if (r.pics[i] === p) good++; else bad.push(i + ':' + r.pics[i] + '/' + p); }
    ok(good === n, 'A1. 15:13 hand-labelled pictures: ' + good + ' / ' + n + ' read right ' + bad.slice(0, 6).join(' ')); }
  for (const [tag, o, big] of [['as captured', {}, false], ['15% dropped, 6 ms jitter', { drop: 0.15, jit: 6 }, false], ['20% bigger shifted box', {}, true]]) {
    let F = 0, H = 0, Mi = 0, Dr = 0, Nd = 0, Sh = 0, Un = 0, offs = [], sds = [];
    for (const c of CLIPS) { const r = play(samples(c, big), o); F += r.hit + r.miss; H += r.hit; Mi += r.miss; Dr += r.draws; Nd += r.noDraw; Sh += r.shines; Un += r.unread; if (r.hit) { offs.push(r.off); sds.push(r.sd); }
      if (tag === 'as captured') console.log('     ' + c.slice(9) + ': flashes ' + r.flashes + ' (on a locked phase ' + (r.hit + r.miss) + ', on its shines ' + r.hit + ', ' + r.off.toFixed(2) + ' +- ' + r.sd.toFixed(2) + ' frames), draws ' + r.draws + ', no-draw starts ' + r.noDraw + ', unread ' + r.unread + ', shines ' + r.shines + ', locks ' + r.locks); }
    const mo = offs.reduce((a, b) => a + b, 0) / offs.length, worst = Math.max(...offs.map(Math.abs));
    ok(Mi === 0 && H >= 40 && Math.abs(mo) <= 0.5 && worst <= 1.2 && Dr >= 100, 'A2. ' + tag + ': ' + H + ' / ' + F + ' flashes on a phase shine (mean offset ' + mo.toFixed(2) + ', worst clip ' + worst.toFixed(2) + ' frames); ' + Dr + ' draws read (' + (Dr - Sh) + '+ no-shine draws the flashes alone could not place), ' + Nd + ' spin starts without a draw, ' + Un + ' unread');
  }
}
async function partB() {
  if (!fs.existsSync(PAGE)) { console.log('(B skipped: no page ' + PAGE + ')'); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [], p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const r = await p.evaluate(() => window.__tot.v111.ev(`(() => {
    let rs = 12345; const rnd = () => (rs = (Math.imul(rs, 1103515245) + 12345) >>> 0) / 4294967296;
    const rt = 33.427, out = { qb: [], zw: [] };
    // (1) chgQBack: 30 seeds, q true in 0..47, the menu's last 3 s before the Charge; every q 0..47 offered
    for (let n = 0; n < 30; n++) {
      const seed = (rnd() * 4294967296) >>> 0, qs = []; for (let q = 0; q < 48; q++) qs.push(q);
      CHG.trig = { t: 100000 }; const f0t = CHG.trig.t - 3 * FRAME, tOf = x => (x + 4.8) * rt + f0t;
      // the truth: a q whose backward chain is consistent (each gap 24 after a roll < 70, 48 after >= 70), and its draws
      const chain = q => { let f = q, coins = 0; const drs = []; while (f > -140 - 48) { let nx = null, k = 0; for (const gap of [24, 48]) { const f1 = f - gap; if (f1 > -1) continue; const X = chgBack(seed, -f1 + 1 + coins), v = R.randInt(X, 100)[1]; if ((v >= 70) === (gap === 48)) { nx = [f1, v]; k++; } } if (k !== 1) return k ? drs : null; f = nx[0]; coins++; drs.push([f, nx[1] >= 70]); } return drs; };
      let qT = null, drs = null; for (let k = 0, q0 = Math.floor(rnd() * 48); k < 48 && !drs; k++) { qT = (q0 + k) % 48; drs = chain(qT); }
      const lo = -100, hi = -2, taps = drs.filter(([x, s]) => s && x >= lo && x <= hi).map(([x]) => tOf(x));
      CHG.menu = { from: tOf(lo), to: tOf(hi + 1), taps };
      CPH.ev = []; CPH.cov = []; CPH.covFrom = null; const w0 = chgQBack(seed, qs).w;
      const ev = []; for (const [x, s] of drs) { if (x < lo || x > hi) continue; ev.push({ t: tOf(x), b: 0, draw: true, shine: s, c: 0.95 }); if (s && x + 24 <= hi) ev.push({ t: tOf(x + 24), b: 0, draw: false, shine: false, c: 0.95 }); }
      ev.sort((a, b) => a.t - b.t); CPH.ev = ev; CPH.cov = [[tOf(lo), tOf(hi)]]; CPH.F = rt; const w1 = chgQBack(seed, qs).w;
      const left = w => w ? qs.filter(q => w[q] > 1e-3).length : 48, top = w => { let b = null; for (const q of qs) if (w && (b == null || w[q] > w[b])) b = q; return b; };
      const mx = w => Math.max(...qs.map(q => w[q])); out.qb.push({ qT, l0: left(w0), l1: left(w1), t0: w0 && w0[qT], t1: w1 && w1[qT], top0: w0[qT] >= 0.99 * mx(w0), top1: w1[qT] >= 0.99 * mx(w1), shines: taps.length });
    }
    CPH.ev = []; CPH.cov = [];
    // (2) the tracker after a Charge lock: 10 q hypotheses (the true one among them) x 2 console lags, the menu coin from frame 60
    for (let n = 0; n < 20; n++) {
      const seed = (rnd() * 4294967296) >>> 0, qT = 2 + Math.floor(rnd() * 40), qs = [];
      for (const d of [0, -3, 3, -6, 6, -9, 9, -12, 12, -15, 15, -18, 18]) if (qs.length < 10 && qT + d >= 0 && qT + d < 48) qs.push(qT + d); qs.sort((x, y) => x - y);
      const mk = () => { const parts = []; for (const q of qs) for (const [l, wl] of CHG_LAGS) parts.push({ q0: q, S: { s: seed, nc: q, inst: [] }, g: 0, ev: R.buildEv([{ f: -13, id: 'hw_charge' }]), evMax: 46, pauseAt: CHG_N + 2, pause: l, w: wl / qs.length, m: new Set(), fx: new Set(), err: 0 }); return parts; };
      const truth = mk().find(p => p.S.nc === qT && p.pause === 0), T = []; for (let g = 0; g < 1200; g++) { const S = truth.S; if (truth.g === truth.pauseAt && truth.pause) {} const f = truth.g, r = R.frameEv(S, f, truth.ev); truth.g++; if (r !== null) T.push([f, r]); }
      const run = phase => {
        Object.assign(zw, { on: true, dead: false, t0: 0, rate: rt, taps: [], vis: [[60, 1e9]], visFrom: null, visTo: null, parts: mk(), nBase: 1, f0: 0, tapLate: 3.5, imps: null, shifts: null, src: 'charge', fight: 'hw', bg: ZW_BG0 / (1 - ZW_BG0), bgTo: null, phK: null });
        const vl = num('vlag'), tOf = x => (x + 6) * rt + vl;
        zw.taps = T.filter(([f, r]) => r && f >= 60).map(([f]) => f + 0.4);
        CPH.ev = []; CPH.cov = []; CPH.covFrom = null; CPH.F = rt; CPH.nEv = (CPH.nEv || 0) + 1;
        if (phase) { for (let i = 0; i < T.length; i++) { const [f, r] = T[i]; if (f < 60) continue; CPH.ev.push({ t: tOf(f + 0.4), b: 0, draw: true, shine: r, c: 0.95 }); if (r) CPH.ev.push({ t: tOf(f + 24.4), b: 0, draw: false, shine: false, c: 0.95 }); } CPH.ev.sort((a, b) => a.t - b.t); CPH.cov = [[tOf(60), tOf(1200)]]; }
        let one = null, tw = null;     // one: the first horizon from which the true q holds 99% of the states' weight
        for (let h = 70; h <= 1150; h += 4) { zwStatesAt(h); let a = 0, t = 0; for (const p of zw.parts) { t += p.w; if (p.q0 === qT) a += p.w; } const sh = t ? a / t : 0;
          if (sh >= 0.99) { if (one == null) one = h; } else one = null; if (h === 250) tw = { n: new Set(zw.parts.map(p => p.q0)).size, share: sh }; }
        let a = 0, t = 0; for (const p of zw.parts) { t += p.w; if (p.q0 === qT) a += p.w; }
        return { one, at250: tw, top: t > 0 && a / t >= 0.5, doubt: +zwDoubt().toFixed(3) };
      };
      out.zw.push({ qT, flash: run(false), phase: run(true) });
    }
    CPH.ev = []; CPH.cov = []; zw.on = false;
    return out; })()`));
  const Q = r.qb, m = a => a.reduce((x, y) => x + y, 0) / a.length;
  ok(Q.every(x => x.t1 > 0 && x.top1) && Q.every(x => x.l1 <= x.l0), 'B1. menu q weights, 30 seeds, 3.3 s of menu coin: the true q kept and on top (or tied) with the phase every time; q\'s left (weight > 0.1%) ' + m(Q.map(x => x.l0)).toFixed(1) + ' -> ' + m(Q.map(x => x.l1)).toFixed(1) + ' of 48 (on top flash-only ' + Q.filter(x => x.top0).length + ' / 30)');
  const Z = r.zw, fo = Z.map(x => x.flash.one), po = Z.map(x => x.phase.one), med = a => { const b = a.map(x => x == null ? 1e9 : x).sort((x, y) => x - y); return b[b.length >> 1]; }, sec = h => h >= 1e9 ? 'never' : ((h - 60) * 33.427 / 1000).toFixed(1) + ' s';
  ok(Z.every(x => x.phase.top && x.phase.one != null && (x.flash.one == null || x.phase.one <= x.flash.one)), 'B2. tracker after a lock, 20 seeds x 10 q x 2 lags: the true q holds 99% after median ' + sec(med(po)) + ' of menu coin with the phase against ' + sec(med(fo)) + ' flash-only (flash-only not by the end in ' + fo.filter(x => x == null).length + ' / 20); never later, the true q on top at the end every time; doubt at the end ' + m(Z.map(x => x.flash.doubt)).toFixed(3) + ' -> ' + m(Z.map(x => x.phase.doubt)).toFixed(3));
  console.log('     after 6.3 s of menu coin: q hypotheses left ' + m(Z.map(x => x.flash.at250.n)).toFixed(1) + ' flash-only, ' + m(Z.map(x => x.phase.at250.n)).toFixed(1) + ' with the phase; the true q\'s share ' + m(Z.map(x => x.flash.at250.share)).toFixed(3) + ' -> ' + m(Z.map(x => x.phase.at250.share)).toFixed(3));
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
}
async function partC() {
  if (!fs.existsSync(PAGE)) return; const zlib = require('zlib');
  const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_1008_fbp1.json.gz'))).toString('utf8'));
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [], p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  const rr = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); return { state: r.state, best: r.best }; }, Object.assign({}, FX.chargeCaptures[0], { prof: 'fbp1' }));
  ok(rr.state === 'locked' && rr.best && rr.best.seed === 'eff17da7', 'C. the 10:08 Phase 1 Charge locks eff17da7');
  const run = (g, on1 = true) => E(`(() => { window.__fbp1Cph = ${on1}; const res = CHG.res, rate = FBP1.rate, trigT = FBP1.t0 + 16 * rate, t0 = FBP1.t0, on = S => { const r = (((${g === 'none' || g === 'one' ? 19 : g} - S.nc - S.l) % 24) + 24) % 24; return r <= 2 || r >= 23; };     /* the read's window (cphPhaseKeep) */
    CPH.ev = []; ${g === 'none' ? '' : `for (let k = ${g === 'one' ? 1 : 8}; k >= 1; k--) { const f = ${g === 'one' ? 19 : g} - 24 * k; CPH.ev.push({ t: t0 + (f + 4.8) * rate, b: 0, draw: true, shine: false, c: 0.95 }); }`}
    fbp1Build(res, trigT); const L = FBP1.states, srt = L.slice().sort((x, y) => y.w - x.w), top = srt[0], o = { tops: srt.slice(0, 4).map(S => [+((((S.nc + S.l) % 24) + 24) % 24).toFixed(2), S.w.toExponential(2), !!S.wide]), n: L.length, core: L.filter(S => !S.wide && on(S)).length, wide: L.filter(S => S.wide && on(S)).length, top: !!top && on(top) };
    fbp1SpinyInput(t0 + 440 * rate); o.spun = FBP1.states.filter(on).length; CPH.ev = []; return JSON.stringify(o); })()`).then(JSON.parse);
  const a = await run('none'), c = await run(19), w = await run('one'), d = await run(19, false);     // v287: phase 1 uses the read by default again (v285: only with window.__fbp1Cph)
  console.log('     no phase ' + JSON.stringify(a) + ' / phase 19 ' + JSON.stringify(c) + ' / one start ' + JSON.stringify(w));
  ok(c.core > 10 * Math.max(1, a.core) && c.top && !a.top && c.spun > 0 && a.spun === 0, 'C. phase 19: ' + c.core + ' kept states on the coin\'s grid (' + a.core + ' without the phase), the heaviest on it (off it without), ' + c.spun + ' split at the Spiny Flip at once (' + a.spun + ' without: they waited for a shine)');
  ok(w.n === a.n && w.core === a.core && w.spun === a.spun, 'C. a single spin start read changes nothing');
  ok(d.n === a.n && d.core === a.core && d.spun === a.spun, 'C. v285 / v287: with window.__fbp1Cph = false phase 1 ignores the read: ' + d.core + ' kept on the grid, ' + d.spun + ' split at once');
  ok(!errs.length, 'C. no page errors ' + errs.slice(0, 2).join(' | ')); await b.close();
}
(async () => {
  if (!process.env.SKIP_A) partA();
  if (!process.env.SKIP_B) await partB();
  if (!process.env.SKIP_C) await partC();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
