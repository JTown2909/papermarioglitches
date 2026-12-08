/* High Caps live glue (high_caps/hc_live.js, README High Caps: Lakilester and Blooper).
 * 1. Lakilester, synthetic capture: flowers drawn from laki_model at known seeds into 160x120 game pictures (pink 2x2 dots on the
 *    fitted projection), fed to the flower tracker frame by frame; the fast search on the tracked flowers holds the true state;
 *    the plan (target 7+, press spread 25/50/25, 10 s) picks a frame where the true state really gives 7+ (laki_model).
 * 2. Blooper: shine taps made from a known seed's coin draws (+-4 ms jitter) -> the core's shine search over a window around the
 *    truth -> hcxBlooperLock: its frame-0 state replays the next coin draws exactly; the plan's frame gives the target (blmodel).
 * 3. The page (HC=high_caps_standalone.html): Lakilester / Blooper show their instructions and the live row; the whole pipeline
 *    runs in the page on synthetic frames (window.__hcPage.sample swapped): flowers -> worker search -> lock -> Plan.
 * usage: node test_high_caps_live.js [HC=page] */
const fs = require('fs'), path = require('path');
const H = path.join(__dirname, 'high_caps');
const L = require(path.join(H, 'laki_model.js')), F = require(path.join(H, 'laki_flowers.js')), S = require(path.join(H, 'laki_search.js'));
const R = require(path.join(__dirname, 'pmrng_core.js')), BL = require(path.join(__dirname, 'powerbounce', 'blmodel.js'));
global.window = undefined; globalThis.LAKI_MODEL = L; globalThis.blBounces = BL.blBounces;
const HX = require(path.join(H, 'hc_live.js'));
require(path.join(H, 'hc_ext.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
function render(seed, nc0, NF) {     // frames of the battle menu with the flowers of `seed` (state at frame 0: next flower 5, next coin nc0)
  const St = { s: seed, nf: 5, nc: nc0 }, fl = [], frames = [];
  for (let f = 0; f < NF; f++) { const x = L.idle(St, f); if (x) fl.push(x); }
  for (let f = 0; f < NF; f++) { const px = new Uint8ClampedArray(160 * 120 * 4); for (let i = 0; i < 160 * 120; i++) { px[4 * i] = 60; px[4 * i + 1] = 140; px[4 * i + 2] = 60; px[4 * i + 3] = 255; }
    for (const o of fl) { const t = f - o.f; if (t < 0 || t > 30 + o.life) continue; const [sx, sy] = F.lakiFlowerXY(o.x, o.z, t), X0 = Math.round(sx * 160), Y0 = Math.round(sy * 120);
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const X = X0 + dx, Y = Y0 + dy; if (X < 0 || X >= 160 || Y < 0 || Y >= 120) continue; const i = 4 * (Y * 160 + X); px[i] = 250; px[i + 1] = 110; px[i + 2] = 210; } }
    frames.push(px); }
  return { fl, frames };
}
// ---- 1
{ let found = 0, plans = 0; const N = 3;
  for (let k = 0; k < N; k++) {
    const seed = (0x9e3779b9 * (k + 3)) >>> 0, nc0 = 7 + 11 * k, { fl, frames } = render(seed, nc0, 330), T = F.lakiFlowerTracker();
    frames.forEach((px, f) => T.feed(px, 160, 120, f));
    const got = T.flowers(), obs = HX.hcxLakiObs(got, 4);
    if (!obs) { ok(false, '1. seed ' + seed.toString(16) + ': only ' + got.length + ' flowers tracked'); continue; }
    const St = { s: seed, nf: 5, nc: nc0 }; for (let f = 0; f < obs[0].f; f++) L.idle(St, f);
    const r = S.lakiFastSearch(obs, {}), hit = r.cands.find(c => c.s === St.s && c.nc === St.nc);
    const errs = obs.map(o => { const t = fl.find(q => Math.abs(q.f - o.f) <= 1); return t ? [o.f - t.f, o.x - t.x, o.z - t.z] : null; });
    ok(!!hit, '1. seed ' + seed.toString(16) + ': ' + got.length + ' flowers tracked (err f/x/z ' + JSON.stringify(errs) + '), search ' + r.cands.length + ' cands in ' + r.ms + ' ms, true state ' + (hit ? 'in' : 'MISSING'));
    if (!hit) continue; found++;
    const B = { bounces: (o, d) => L.bounces({ s: o.s, nf: o.nf, nc: o.nc }, o.f0, d, 1, Infinity) }, from = obs[obs.length - 1].f + 40, W = 300;
    const C = r.cands.map(c => Object.assign({ w: 1 }, c)), rows = HX.hcxPlanRows(B, C, from, W), pk = HX.hcxPlanPick(C, rows, from, W, PD, 7, 0.4);
    const truth = L.bounces({ s: St.s, nf: St.nf, nc: St.nc }, obs[0].f, pk.d, 1, Infinity);
    ok(truth >= 7, '1. plan 7+: frame ' + pk.d + ' p ' + pk.p.toFixed(2) + ' (perfect ' + pk.pp.toFixed(2) + '), the true state gives ' + truth);
    if (truth >= 7) plans++;
  }
  ok(found === N && plans === N, '1. Lakilester: ' + found + '/' + N + ' locks, ' + plans + '/' + N + ' plans right'); }
// ---- 2
{ const seed = 0x2468ace1, fms = R.FRAME_MS; let s = seed, f = 0, nc = 0; const taps = [], coinF = [];
  for (; taps.length < 30; f++) { if (f === nc) { s = R.adv(s); const sh = s >= R.SHINE_MIN; if (sh) { taps.push(1000 + f * fms + 6 * fms + (Math.sin(f) * 4)); coinF.push(f); } nc += sh ? 48 : 24; } s = R.adv(s); }
  // the seed before the first tapped shine's draw (the pattern starts there): search the shine range around its first draw
  const sFirst = (() => { let st = seed, fr = 0, n2 = 0; for (; fr < coinF[0]; fr++) { if (fr === n2) { st = R.adv(st); n2 += st >= R.SHINE_MIN ? 48 : 24; } st = R.adv(st); } return st; })();
  const pat = R.patternFromTaps(taps).pattern, first = R.adv(sFirst);
  const t0 = Math.max(R.SHINE_MIN, first - 2e6), seeds = R.searchShineStart(pat, t0, first + 2e6, 64);
  const lk = HX.hcxBlooperLock(R, taps, seeds, fms, 0);
  // the lock's frame-0 state = the true state at the last shine's frame, before its coin draw
  const S0 = (() => { let st = seed, fr = 0, n2 = 0; for (; fr < coinF[coinF.length - 1]; fr++) { if (fr === n2) { st = R.adv(st); n2 += st >= R.SHINE_MIN ? 48 : 24; } st = R.adv(st); } return st; })();
  ok(seeds.includes(sFirst) && lk && lk.cands.some(c => c.s === S0), '2. Blooper: ' + taps.length + ' shines, ' + pat.length + ' coin draws, ' + seeds.length + ' seeds in the window, the lock\'s frame-0 state is the truth: ' + (lk && lk.cands.some(c => c.s === S0)));
  const tLast = taps[taps.length - 1] - 6 * fms; ok(lk && Math.abs(lk.t0 - tLast) < 6, '2. Blooper clock: frame 0 at the last shine\'s draw (' + (lk ? (lk.t0 - tLast).toFixed(1) : '?') + ' ms off)');
  const B = { bounces: (o, d) => BL.blBounces(o.s, d, { coinNext: o.nc, dmg0: 1, kmax: 60 }) }, C = lk.cands.filter(c => c.s === S0), rows = HX.hcxPlanRows(B, C, 30, 900), pk = HX.hcxPlanPick(C, rows, 30, 900, PD, 'auto', 0.4);
  const truth = BL.blBounces(S0, pk.d, { coinNext: 0, dmg0: 1, kmax: 60 });
  ok(pk.g >= 8 && BL.blBounces(S0, pk.d, { coinNext: 0, dmg0: 1, kmax: 60 }) >= pk.g, '2. Blooper Auto plan over 30 s: ' + pk.g + '+ on frame ' + pk.d + ' (p ' + pk.p.toFixed(2) + ', perfect ' + pk.pp.toFixed(2) + '), true ' + truth); }
// ---- 3
(async () => {
  const DIR = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', HC = process.env.HC || path.join(DIR, 'high_caps_standalone.html');
  if (!fs.existsSync(HC)) { console.log('(3 skipped: no page at ' + HC + ')'); done(); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [], p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await p.goto('file://' + HC); await p.waitForTimeout(500);
  const st = await p.evaluate(() => { const g = id => document.getElementById(id), pick = v => { g('hc-boss').value = v; g('hc-boss').dispatchEvent(new Event('change')); window.__hc.hcShow(); return { s: g('hc-status').textContent, row: !g('hc-live-row').hidden, hp: g('hc-hp').value, d: g('hc-dmg0').value }; };
    return { laki: pick('laki'), bl: pick('blooper'), fb2: pick('fb2'), lakiBack: pick('laki') }; });
  ok(/flowers/.test(st.laki.s) && st.laki.row && st.laki.hp === '0' && /coin/.test(st.bl.s) && st.bl.row && !st.fb2.row, '3. the page: Lakilester / Blooper instructions and live row, HP stays 0 (no limit) ' + JSON.stringify({ l: st.laki.s.slice(0, 70), b: st.bl.s.slice(0, 60), hp: st.laki.hp, d: st.laki.d }));
  // the pipeline on synthetic frames
  const seed = 0x51ed270b, nc0 = 13, R0 = render(seed, nc0, 330);
  await p.evaluate(fr => { window.__frames = fr.map(a => Uint8ClampedArray.from(a)); window.__fi = 0; window.__hcPage.sample = () => window.__frames[Math.min(window.__fi, window.__frames.length - 1)]; window.__hcPage.onTarget = () => false; }, R0.frames.map(a => Array.from(a)));
  const t0 = 100000, fms = await p.evaluate(() => window.__hcPage.FRAME);
  for (let f = 0; f < 330; f += 30) await p.evaluate(([f0, t0, fms]) => { for (let f = f0; f < f0 + 30 && f < 330; f++) { window.__fi = f; window.hcxFrame(t0 + f * fms + 0.3); } }, [f, t0, fms]);
  let lock = null; for (let i = 0; i < 60 && !lock; i++) { await p.waitForTimeout(500); lock = await p.evaluate(() => window.HCX.laki && { n: window.HCX.laki.cands.length, c: window.HCX.laki.cands.map(o => [o.s, o.nc, o.f0]) }); }
  if (!lock) console.log('   page state: ' + JSON.stringify(await p.evaluate(() => ({ boss: window.__hc.hcBoss(), T0: window.HCXL.T0, fLast: window.HCXL.fLast, done: window.HCXL.tracker && window.HCXL.tracker.done.length, blobs: window.HCXL.tracker && window.HCXL.tracker.blobs, searching: window.HCXL.searching, msg: window.HCXL.lakiMsg, src: !!window.HCX_WORKER_SRC, fms: window.__hcPage.FRAME }))));
  const St = { s: seed, nf: 5, nc: nc0 }; let trueIn = false;
  if (lock) for (const [s, nc, f0] of lock.c) { const T = { s: seed, nf: 5, nc: nc0 }; for (let f = 0; f < f0; f++) L.idle(T, f); if (T.s === s && T.nc === nc) trueIn = true; }
  ok(!!lock && trueIn, '3. in the page: flowers -> worker search -> lock (' + (lock ? lock.n + ' states, true ' + (trueIn ? 'in' : 'MISSING') : 'no lock in 30 s') + ')');
  const pl = await p.evaluate(() => { const r = window.hcxPlan('test'); return r && { d: r.d, g: r.g, p: r.p, beeped: r.beeped, s: document.getElementById('hc-status').textContent.slice(0, 400) }; });
  ok(!!pl && pl.g >= 2 && /Plan: target A on frame|Needs \d+ bounces this turn/.test(pl.s), '3. Plan & beep in the page: ' + JSON.stringify(pl));
  // Lakilester route in Route test mode: turn 1 at 50 HP plans the time-optimal plan's K (hc_route.js); the last bounce turn plans exactly what the kill needs
  { const rm = await p.evaluate(() => { const on = document.getElementById('hc-lr-on'), tx = document.getElementById('hc-lr-text'), tn = document.getElementById('hc-lr-turn');
      if (!on) return null; on.checked = true; on.dispatchEvent(new Event('change')); tx.value = 'B+BF, B+BF, B+BF, W+SQ, B+SQ'; tx.dispatchEvent(new Event('change'));
      tn.value = 1; tn.dispatchEvent(new Event('change')); const hp = document.getElementById('hc-hp'); hp.value = 50; hp.dispatchEvent(new Event('change'));
      const a = window.hcxPlan('route1'); const s1 = document.getElementById('hc-status').textContent;
      tn.value = 5; tn.dispatchEvent(new Event('change')); hp.value = 12; hp.dispatchEvent(new Event('change'));
      const b = window.hcxPlan('route5'); const s5 = document.getElementById('hc-status').textContent;
      on.checked = false; on.dispatchEvent(new Event('change')); hp.value = 50; hp.dispatchEvent(new Event('change'));
      return { a: a && { goal: a.goal, g: a.g, why: a.need && a.need.why }, b: b && { goal: b.goal, g: b.g }, got: document.getElementById('hc-lr-got').value, s1: s1.slice(s1.indexOf('Route turn'), s1.indexOf('Route turn') + 160), s5: /needs 7 bounces this turn/.test(s5) }; });
    ok(!!rm && rm.a && rm.a.goal === 'route' && rm.a.why === 'route' && rm.a.g >= 5 && rm.a.g <= 10 && rm.b && rm.b.goal === 'route' && rm.b.g === 7 && rm.s5 && rm.got !== '', '3. Lakilester route (Route test mode) in the page: ' + JSON.stringify(rm)); }
  // Blooper in the page: shine taps of a known seed -> hcxShine -> the workers' shine search over all seeds -> lock
  { const seed = 0x13579bdf, fms2 = fms; let s = seed, nc = 0; const taps = [], coinF = [];
    for (let f = 0; taps.length < 34; f++) { if (f === nc) { s = R.adv(s); const sh = s >= R.SHINE_MIN; if (sh) { taps.push(200000 + f * fms2 + 6 * fms2); coinF.push(f); } nc += sh ? 48 : 24; } s = R.adv(s); }
    const S0 = (() => { let st = seed, fr = 0, n2 = 0; for (; fr < coinF[coinF.length - 1]; fr++) { if (fr === n2) { st = R.adv(st); n2 += st >= R.SHINE_MIN ? 48 : 24; } st = R.adv(st); } return st; })();
    await p.evaluate(() => { const g = document.getElementById('hc-boss'); g.value = 'blooper'; g.dispatchEvent(new Event('change')); document.getElementById('s-vlag').value = '0'; });
    const tb = Date.now(); await p.evaluate(ts => { for (const t of ts) window.hcxShine(t); }, taps);
    let bl = null; for (let i = 0; i < 240 && !bl; i++) { await p.waitForTimeout(500); bl = await p.evaluate(() => window.HCX.blooper && window.HCX.blooper.cands.map(o => o.s)); }
    ok(!!bl && bl.includes(S0), '3. Blooper in the page: ' + taps.length + ' shines -> lock in ' + ((Date.now() - tb) / 1000).toFixed(1) + ' s, frame-0 state ' + (bl && bl.includes(S0) ? 'true' : 'MISSING') + ' ' + JSON.stringify(await p.evaluate(() => window.HCXL.blMsg))); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); done();
})();
function done() { if (fails) { console.log(fails + ' FAILED'); process.exit(1); } console.log('all ok'); }
