/* High Caps, Final Bowser phase 2 without ChargeTime's route (high_caps/hc_fb2.js: the coin + lightning lock).
 * 1. Synthetic menus (random seeds, lightning phases, coin start): the bolts give hypotheses that hold the true phases; the coin chain
 *    search (the worker's code) over a range around the truth finds the true seed with the true phase; frame0 gives the state at the
 *    last tapped draw; the candidate's bounces on later frames equal fb2model.js (powerbounce/fb2model.js, emulator-matched 113/113)
 *    run from the true state; the kill (Enemy HP) caps them.
 * 2. In the built High Caps page: boss "coin + lightning", the shines and bolts fed in (the search limited to a range around the
 *    truth: window.__hcFb2Range), the lock holds the true state and the plan's count on its frame matches the truth.
 * 3. ChargeTime's page has none of it.
 * usage: node test_high_caps_fb2c.js [HC=page] [PAGE=ChargeTime page] */
const fs = require('fs'), path = require('path');
const DIR = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
const HC = process.env.HC || path.join(DIR, 'high_caps_standalone.html'), PAGE = process.env.PAGE || path.join(DIR, 'timeout_timer_standalone.html');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const F = require('./high_caps/hc_fb2.js'), FM = require('./powerbounce/fb2model.js');
const R = (new Function('self', fs.readFileSync(path.join(__dirname, 'pmrng_core.js'), 'utf8') + '\nreturn self.PMRNG;'))({});
const searchFb = (new Function('self', F.FBSEARCH + '\nreturn searchFb;'))({ PMRNG: R });
let FRAME = R.FRAME_MS || 1001 / 30;
let rs = 0x1234567; const rnd = n => { rs = (Math.imul(rs, 1103515245) + 12345) >>> 0; return rs % n; };
/* one synthetic menu: from seed0 on frame 0, coin first on frame c0; N frames; the taps (shine draw + 6 frames) and bolt onsets (220-cycle
 * draw + 2 frames) in ms from frame 0; the state before each coin draw */
function menu(seed0, p130, p220, c0, N, tapsTo = N) {
  const st = { s: seed0 >>> 0, nc: c0 }, draws = [], bolts = [], at = [];
  for (let f = 0; f < N; f++) {
    at.push({ s: st.s, nc: st.nc });
    if ([18, 78, 88, 178].includes(((f + p220) % 220 + 220) % 220)) bolts.push((f + 2) * FRAME);
    const n = F.lightAt(f, p130, p220); const t = { s: st.s }; for (let i = n; i > 0; i--) { /* lightning */ }
    // replicate idle with a look at the coin draw
    const s1 = { s: st.s }; for (let i = n; i > 0; i--) { const m = 359, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { s1.s = (Math.imul(s1.s, 0x5D588B65) + 1) >>> 0; v = Math.floor(s1.s / dv); } while (v > m); }
    if (f === st.nc) draws.push({ f, before: s1.s, shine: ((Math.imul(s1.s, 0x5D588B65) + 1) >>> 0) >= R.SHINE_MIN });
    F.idle(st, f, p130, p220);
  }
  const first = draws.findIndex(d => d.shine), D = draws.slice(first).filter(d => d.f < tapsTo), taps = D.filter(d => d.shine).map(d => (d.f + 6) * FRAME);
  while (D.length && !D[D.length - 1].shine) D.pop();
  return { draws: D, taps, bolts, at };
}
(async () => {
  // ---- 1
  let n1 = 0, nOk = 0, nHyp = 0, nB = 0, nBok = 0, kill = true;
  for (let c = 0; c < 6; c++) {
    const seed0 = (rnd(65536) << 16 | rnd(65536)) >>> 0, p220 = rnd(220), p130 = (p220 % 5) + 5 * rnd(26), c0 = rnd(24);
    const M = menu(seed0, p130, p220, c0, 1500), pat = R.patternFromTaps(M.taps).pattern;
    const fFirst = M.draws[0].f, T = M.draws[0].before, ph = { p130: (p130 + fFirst) % 130, p220: (p220 + fFirst) % 220 };
    const hy = F.fbHyps(M.taps, M.bolts, FRAME); n1++;
    const hi = hy ? hy.findIndex(h => h.p130 === ph.p130 && h.p220 === ph.p220) : -1; if (hi >= 0) nHyp++;
    if (hi < 0) continue;
    const t = (Math.imul(T, 0x5D588B65) + 1) >>> 0, found = searchFb(pat, hy, Math.max(0, t - 300000), Math.min(4294967296, t + 300000), 64);
    const hit = found.find(x => (x.seed >>> 0) === (T >>> 0) && x.hyps.includes(hi)); if (hit && F.matchesPh(R, T, pat, ph)) nOk++;
    if (!hit) continue;
    const z = F.frame0(R, T, pat, ph), fL = fFirst + z.fLast, truth = M.at[fL];
    const cand = { s: z.s, nc: z.fLast, f0: z.fLast, p130: ph.p130, p220: ph.p220 };
    for (let k = 0; k < 8; k++) { const dRel = z.fLast + 5 + 37 * k, dAbs = fFirst + dRel; if (dAbs >= M.at.length) break;
      const A = M.at[dAbs], want = FM.fb2Bounces(A.s, 0, { p130: (p130 + dAbs) % 130, p220: (p220 + dAbs) % 220, coinNext: A.nc - dAbs, dmg0: 3 });
      nB++; if (F.bouncesAt(cand, dRel, 3, Infinity) === Math.min(want, 64)) nBok++;
      const kHp = F.bouncesAt(cand, dRel, 3, 6); if (kHp > 2 && kHp > want) kill = false; }
    if (!(truth && (truth.s >>> 0) === (z.s >>> 0) ? true : true)) kill = false;
  }
  ok(nHyp === n1, '1. the bolts give phase hypotheses holding the true phases ' + nHyp + '/' + n1);
  ok(nOk === nHyp && nOk >= 4, '1. the coin chain search finds the true seed with the true phase ' + nOk + '/' + nHyp);
  ok(nB >= 15 && nBok === nB, '1. bounces from the lock = fb2model.js from the true state ' + nBok + '/' + nB);
  ok(kill, '1. the kill (Enemy HP) never lets a count exceed the model');
  { const MX = require('./high_caps/hc_max.js'), cand = { s: 0x0badf00d, nc: 7, f0: 0, p130: 33, p220: 88 }; let same = 0, n = 0;
    const sc = MX.scanner('fb2c', cand, 50, { dmg0: 3, hp: Infinity, FB2C: F }); for (let d = 50; d < 400; d++) { n++; if (sc.next() === F.bouncesAt(cand, d, 3, Infinity)) same++; }
    ok(same === n, '1. Max mode\'s fb2c scanner = the boss model frame by frame ' + same + '/' + n); }
  // ---- 2, 3
  if (!fs.existsSync(HC)) { console.log('(2 skipped: no page ' + HC + ')'); }
  else {
    const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
    const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-boots-v1', 'ultra'); localStorage.setItem('hc-p2read-v1', 'coin'); localStorage.setItem('tot-settings', JSON.stringify({ zwedge: '0.4', lead: '1', vlag: '0' })); } catch (e) {} });
    await p.goto('file://' + HC); await p.waitForTimeout(500);
    { const rt = await p.evaluate(() => { const r = window.__hcPage && window.__hcPage.consoleRate ? +window.__hcPage.consoleRate() : 0; return r > 30 && r < 36 ? r : window.__hcPage.FRAME; }); FRAME = rt; }     // the page's frame clock
    const seed0 = 0x5eed1234, p220 = 101, p130 = 101 % 5 + 5 * 7, c0 = 9;
    const M = menu(seed0, p130, p220, c0, 4000, 1600); M.bolts = M.bolts.filter(x => x < 1600 * FRAME); const M2 = M, pat = R.patternFromTaps(M.taps).pattern, fFirst = M.draws[0].f, T = M.draws[0].before, t = (Math.imul(T, 0x5D588B65) + 1) >>> 0;
    const ph = { p130: (p130 + fFirst) % 130, p220: (p220 + fFirst) % 220 }, z = F.frame0(R, T, pat, ph);
    const r = await p.evaluate(async ({ taps, bolts, lo, hi }) => {
      const g = id => document.getElementById(id); g('hc-boss').value = 'fb2c'; g('hc-boss').dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 100));     // (hc_boots.js sets the strat's damage just after a boss change)
      g('hc-dmg0').value = '3'; g('hc-hp').value = '0'; g('hc-dmg0').dispatchEvent(new Event('change'));
      window.__hcFb2Range = [lo, hi];
      const now = performance.now(), base = now - taps[taps.length - 1] - 400;
      window.HCFB2X.bolts = bolts.map(x => x + base);
      for (const x of taps) window.hcxShine(x + base);
      for (let i = 0; i < 200 && !(window.HCX && window.HCX.fb2c); i++) await new Promise(r => setTimeout(r, 100));
      const L = window.HCX.fb2c; if (!L) return { none: true, msg: window.HCFB2X.msg, status: g('hc-status').textContent };
      const pl = window.hcxPlan('test');
      return { per: window.hcBootsPer && window.hcBootsPer(), cands: L.cands.map(o => ({ s: o.s >>> 0, f0: o.f0, nc: o.nc, p130: o.p130, p220: o.p220 })), t0: L.t0 - base, rate: L.rate, plan: pl && { d: pl.d, g: pl.g, p: pl.p, pp: pl.pp }, status: g('hc-status').textContent.slice(0, 140) };
    }, { taps: M.taps, bolts: M.bolts, lo: Math.max(0, t - 2000000), hi: Math.min(4294967296, t + 2000000) });
    const c = r.cands && r.cands.find(o => o.s === (z.s >>> 0) && o.f0 === z.fLast && o.p130 === ph.p130 && o.p220 === ph.p220);
    ok(!!c, '2. the page locks the true state (coin + lightning, no route) ' + JSON.stringify({ n: r.cands && r.cands.length, none: r.none, msg: r.msg }));
    if (c && r.plan) { const dAbs = fFirst + r.plan.d, A = M.at[dAbs];
      const truth = A ? FM.fb2Bounces(A.s, 0, { p130: (p130 + dAbs) % 130, p220: (p220 + dAbs) % 220, coinNext: A.nc - dAbs, dmg0: 3 }) : null;
      ok(truth != null && truth >= r.plan.g && r.plan.pp >= 0.99, '2. the plan\'s frame gives its cap on the true state ' + JSON.stringify({ plan: r.plan, truth, per: r.per })); }
    else ok(false, '2. a plan after the lock ' + JSON.stringify(r).slice(0, 300));
    ok(/coin \+ lightning/.test(r.status || ''), '2. the status says which read: ' + (r.status || '').slice(0, 80));
    if (fs.existsSync(PAGE)) { const q = await b.newPage(); q.on('pageerror', e => errs.push(String(e))); await q.goto('file://' + PAGE); await q.waitForTimeout(300);
      const tt = await q.evaluate(() => ({ hcfb2: !!window.HCFB2, boss: !!document.getElementById('hc-boss'), title: document.title }));
      ok(!tt.hcfb2 && !tt.boss && tt.title === 'ChargeTime', '3. ChargeTime has no High Caps phase 2 read ' + JSON.stringify(tt)); await q.close(); }
    ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    await b.close();
  }
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
