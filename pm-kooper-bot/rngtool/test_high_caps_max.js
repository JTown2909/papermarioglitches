/* High Caps Max mode (high_caps/hc_max.js, README "Max mode").
 * 1. The Blooper incremental count (blFrom from the state at the start of d) equals blBounces from frame 0, random seeds / d / coin.
 * 2. One hour of Blooper target-A frames scanned for a locked state: every 997th frame checked against blBounces; the best frame's
 *    count is the true maximum over the hour; time taken.
 * 3. Lakilester: the scanner equals laki_model.bounces from the lock frame, sampled over 20 minutes.
 * 4. Final Bowser phase 2 scanner (fb2 page functions stubbed by powerbounce/fb2model.js's rules) equals fb2Bounces on samples.
 * 5. capsAt / soonest: one state = its own counts; the spread cap needs the neighbours; soonest keeps the soonest frame per cap.
 * 6. Clock fit over a long wait: shines on a 33.427 ms console seen with the page's 33.367 ms start rate: hcxFitClock and
 *    hcxBlooperLock recover the console rate, and the lock's frame 0 lands on the last shine's draw frame within a frame after 30 min.
 * 7. The page (HC=high_caps_standalone.html): Max mode with a synthetic Blooper lock lists candidates, aims at the highest, and the
 *    countdown and beeps follow (playBeeps called once the target is near).
 * usage: node test_high_caps_max.js [HC=page] */
const path = require('path');
const M = require(path.join(__dirname, 'high_caps', 'hc_max.js'));
const BL = require(path.join(__dirname, 'powerbounce', 'blmodel.js'));
const L = require(path.join(__dirname, 'high_caps', 'laki_model.js'));
const FBM = require(path.join(__dirname, 'powerbounce', 'fb2model.js'));
global.window = undefined; globalThis.LAKI_MODEL = L;
const HX = require(path.join(__dirname, 'high_caps', 'hc_live.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
let rs = 12345; const rnd = () => (rs = (Math.imul(rs, 1103515245) + 12345) >>> 0);
// ---- 1
{ let bad = 0; for (let i = 0; i < 300; i++) { const seed = rnd(), nc = rnd() % 48, d = rnd() % 400, o = { coinNext: nc, dmg0: 1 + (i % 3), dm: i % 5 === 0, kmax: 40 };
    const st = { s: seed, nc }; for (let f = 0; f < d; f++) M.blIdle(st, f); if (M.blFrom(st, d, o) !== BL.blBounces(seed, d, o)) bad++; }
  ok(bad === 0, '1. Blooper blFrom = blBounces on 300 random cases (' + bad + ' differ)'); }
// ---- 2
{ const seed = 0x1c08132d, o = { s: seed, nc: 5, f0: 0 }, ctx = { dmg0: 1, hp: 30 }, H = 30 * 3600, sc = M.scanner('blooper', o, 0, ctx), t0 = Date.now();
  const row = new Int8Array(H); for (let k = 0; k < H; k++) row[k] = sc.next();
  const ms = Date.now() - t0; let bad = 0, mx = 0, at = -1; for (let k = 0; k < H; k++) if (row[k] > mx) { mx = row[k]; at = k; }
  for (let k = 0; k < H; k += 997) if (row[k] !== BL.blBounces(seed, k, { coinNext: 5, dmg0: 1, kmax: M.killHits(30, 1) - 2 })) bad++;
  ok(bad === 0 && BL.blBounces(seed, at, { coinNext: 5, dmg0: 1, kmax: 28 }) === mx, '2. Blooper 1 h scan: ' + H + ' frames in ' + ms + ' ms, 109 samples match (' + bad + ' differ); best ' + mx + ' at frame ' + at + ' (' + (at / 30 / 60).toFixed(1) + ' min)'); }
// ---- 3
{ const S0 = { s: 0xdeadbeef, nf: 7, nc: 11 }, f0 = 3, ctx = { dmg0: 1, hp: 50 }, d0 = 200, H = 30 * 1200, sc = M.scanner('laki', Object.assign({ f0 }, S0), d0, ctx);
  const row = new Int8Array(H); const t0 = Date.now(); for (let k = 0; k < H; k++) row[k] = sc.next(); const ms = Date.now() - t0; let bad = 0, mx = 0;
  for (let k = 0; k < H; k++) mx = Math.max(mx, row[k]);
  for (let k = 0; k < H; k += 1499) if (row[k] !== L.bounces(S0, f0, d0 + k, 1, 50)) bad++;
  ok(bad === 0, '3. Lakilester 20 min scan in ' + ms + ' ms, samples match laki_model (' + bad + ' differ), best ' + mx); }
// ---- 4
{ const ph = [17, 101], A130 = [78, 83, 113, 118], A220 = [18, 78, 88, 178], nb = f => A130.filter(x => x === (f + ph[0]) % 130).length + A220.filter(x => x === (f + ph[1]) % 220).length;
  const randInt = (s, mx) => { const st = { s }; const v = (function () { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = (Math.imul(st.s, 0x5D588B65) + 1) >>> 0; v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; })(); return [st.s, v]; };
  const adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0, TH = FBM.TH;
  const frame1 = (S, f) => { for (let i = nb(f); i; i--) S.s = randInt(S.s, 359)[0]; if (f === S.nc) { const r = randInt(S.s, 100); S.s = r[0]; S.nc += r[1] >= 70 ? 48 : 24; } S.s = adv(S.s); };
  const pb = (S0, f0, d) => { const S = { s: S0.s, nc: S0.nc }; for (let f = f0; f < d; f++) frame1(S, f); let k = 0, hit = 0;
    for (let f = d; f < d + 71 + 27 * 30; f++) { for (let i = nb(f); i; i--) S.s = randInt(S.s, 359)[0];
      if (f === d + 71 + 27 * k && k === hit - 1) { const r = randInt(S.s, 100); S.s = r[0]; if (r[1] > TH[k]) return k + 2; k++; }
      if (f === d + 45 + 27 * hit) { const dm = Math.max(1, 13 - hit); for (let i = dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6; i; i--) S.s = randInt(S.s, 359)[0]; hit++; }
      if (f === S.nc) { const r = randInt(S.s, 100); S.s = r[0]; S.nc += r[1] >= 70 ? 48 : 24; } S.s = adv(S.s); } return k + 2; };
  const FB2F = { idle: (S, a, b) => { for (let f = a; f < b; f++) frame1(S, f); }, pb, frame1 };
  const o = { a: { S: { s: 0x192a7c5a, nc: 9 }, T: -1 }, h: { ph }, l: 0 }, sc = M.scanner('fb2', o, 0, { FB2F }); let bad = 0;
  const row = []; for (let k = 0; k < 6000; k++) row.push(sc.next());
  for (let k = 0; k < 6000; k += 211) if (row[k] !== FBM.fb2Bounces(0x192a7c5a, k, { p130: ph[0], p220: ph[1], coinNext: 9, dmg0: 13 })) bad++;
  ok(bad === 0, '4. phase 2 scanner = fb2Bounces on 29 samples over 200 s (' + bad + ' differ)'); }
// ---- 5
{ const PD = [[-1, 0.25], [0, 0.5], [1, 0.25]], r1 = Int8Array.from([5, 9, 5, 12, 12, 12, 4]);
  const a = M.capsAt([r1], [1], 1, PD, 0.6), b = M.capsAt([r1], [1], 4, PD, 0.6);
  ok(a.capP === 9 && a.capS === 5 && b.capP === 12 && b.capS === 12, '5a. caps: frame 1 perfect ' + a.capP + ' / spread ' + a.capS + ' (lone 9 between 5s, Best chance 0.6), frame 4 ' + b.capP + ' / ' + b.capS + ' (12 with 12 either side)');
  const so = M.soonest(Int8Array.from([0, 0, 6, 8, 7, 8, 11, 9, 11, 13]), 2, 10);
  ok(JSON.stringify(so) === JSON.stringify([{ K: 13, k: 9 }, { K: 11, k: 6 }, { K: 8, k: 3 }, { K: 6, k: 2 }]), '5b. soonest per cap ' + JSON.stringify(so)); }
// ---- 6
{ const C = 33.427, P0 = 1000 / (60000 / 1001 / 2), R = require(path.join(__dirname, 'pmrng_core.js'));
  // a seed's coin pattern for 30 minutes, shines seen at the console's rate with 4 ms jitter
  const seed = 0x31415926; const st = { s: seed, nc: 0 }, fr = []; for (let f = 0; f < 30 * 1800; f++) { if (f === st.nc) { const st2 = { s: st.s }; const v = (function () { const m = 1009, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st2.s = (Math.imul(st2.s, 0x5D588B65) + 1) >>> 0; v = Math.floor(st2.s / dv); } while (v > m); return Math.floor(v / 10); })(); if (v >= 70) fr.push(f); } M.blIdle(st, f); }
  const taps = fr.map((f, i) => 5000 + (f + 6) * C + ((i * 7919) % 9) - 4);
  const k = HX.hcxFitClock(taps.map((t, i) => ({ fm: fr[i], t })), P0);
  ok(Math.abs(k.rate - C) < 0.002, '6a. clock fit over ' + fr.length + ' shines / 30 min: rate ' + k.rate.toFixed(4) + ' ms (console ' + C + ', start ' + P0.toFixed(3) + ')');
  const pt = R.patternFromTaps(taps.slice(-200));
  ok(!pt.error, '6b. the pattern reads from the last 200 shines' + (pt.error ? ' (' + pt.error + ')' : ''));
  const lk = HX.hcxBlooperLock(R, taps, [], P0, 0), fLast = fr[fr.length - 1], want = 5000 + fLast * C;
  ok(lk && Math.abs(lk.t0 - want) < C && Math.abs(lk.rate - C) < 0.002, '6c. Blooper lock after 30 min: frame 0 at ' + (lk ? ((lk.t0 - want) / C).toFixed(2) : '?') + ' frames from the last shine draw, rate ' + (lk ? lk.rate.toFixed(4) : '?')); }
// ---- 7: the page
(async () => {
  const hcArg = process.argv.find(a => a.startsWith('HC='));
  const page = hcArg ? hcArg.slice(3) : path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('skip 7 (no playwright)'); return done(); }
  const br = await chromium.launch(); const pg = await br.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id); window.__hcPdOld = true;     // (v38: the soonest-frame machinery on v37's spread; hc38 tests the real one)
    $('hc-boss').value = 'blooper'; $('hc-boss').dispatchEvent(new Event('change')); $('hc-hp').value = 30; $('hc-hp').dispatchEvent(new Event('change')); $('hc-dmg0').value = 1; $('hc-dmg0').dispatchEvent(new Event('change'));
    $('hc-max-min').value = 2; $('hc-max-min').dispatchEvent(new Event('change')); $('hc-mode').value = 'max'; $('hc-mode').dispatchEvent(new Event('change'));
    const calls = []; const pb = window.__hcPage.playBeeps; window.__hcPage.playBeeps = (t, n, g) => { calls.push(t - performance.now()); return true; };
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x1c08132d, nc: 5, f0: 0 }] });
    await new Promise(r => setTimeout(r, 6000));
    const M = window.HCMAX, T = M.target, B0 = M.beeped, C0 = M.cand.map(x => [x.K, Math.round(x.eta)]);     // (as they were before the click below)
    // aim at the soonest candidate and wait for its beeps
    const soon = M.cand.slice().sort((a, b) => a.eta - b.eta)[0];
    if (soon) { const tr = document.querySelector('#hc-caps tr[data-cap="' + soon.K + '"]'); if (tr) tr.click(); }     // hc16: the cap's row in the one table aims at its soonest frame
    await new Promise(r => setTimeout(r, Math.min(9000, Math.max(0, (soon ? soon.eta : 0) * 1000 - 3000))));
    const out = { filled: M.filled, H: M.H, cand: M.cand.map(x => [x.K, Math.round(x.eta)]), target: T && [T.K, T.d], beeped: B0, cand0: C0, soon: soon && [soon.K, soon.d, +soon.eta.toFixed(1)], calls: calls.slice(), html: $('hc-max-out').innerText.slice(0, 300) };
    window.__hcPage.playBeeps = pb; return out;
  });
  // the true counts on the listed frames (frame d in the lock's numbering: the scan's base is frame 0 + now)
  ok(r.filled > 0 && r.cand.length >= 2 && r.target && (r.target[0] === r.cand0[0][0] || r.beeped === r.target[1]),     // v16: a beeped target stays until it passes (it may already be inside the lead time, out of the list)
   '7a. page: worked out ' + r.filled + ' of ' + r.H + ' frames, ' + r.cand.length + ' candidates ' + JSON.stringify(r.cand.slice(0, 6)) + ', target ' + JSON.stringify(r.target) + (r.beeped === (r.target && r.target[1]) ? ' (beeping: kept)' : ''));
  if (r.target) ok(BL.blBounces(0x1c08132d, r.target[1], { coinNext: 5, dmg0: 1, kmax: 28 }) >= r.target[0], '7b. target frame ' + r.target[1] + ': blBounces gives ' + BL.blBounces(0x1c08132d, r.target[1], { coinNext: 5, dmg0: 1, kmax: 28 }) + ' (aimed ' + r.target[0] + '+ with the spread)');
  ok(r.soon && r.calls.length >= 1, '7c. clicked the soonest (' + JSON.stringify(r.soon) + '): playBeeps called ' + r.calls.length + 'x, first ' + (r.calls[0] != null ? Math.round(r.calls[0]) + ' ms ahead' : '-'));
  ok(errs.length === 0, '7d. no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0; }
