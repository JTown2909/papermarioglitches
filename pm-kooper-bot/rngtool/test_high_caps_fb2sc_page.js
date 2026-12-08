/* High Caps, phase 2 strat (T2 Super Charge + Do Nothing, T3 Power Bounce) through the built page, frame-fed: a render of
 * high_caps/fb2sc/sc_render.py (T2 menu -> Super Charge -> Do Nothing -> Bowser's turn -> T3 menu -> the Power Bounce target screen
 * held) through the capture simulation, each capture frame handed to the page's onFrame at its real time (as test_high_caps_blcharge.js).
 * Boss "Final Bowser phase 2", Phase 2 read "Super Charge on T2"; the target screen counts as matched from capture frame ONTARGET on.
 * Prints JSON: the lock (hcScLock / hcScStart), the tracker ticks, the plans (hcxPlan: d in frames from the Super Charge confirm), the
 * turn-3 states' share of the truth (TRUTH = the render's truth.json: the seed before every step) at the end.
 * usage: CAP=dir TRUTH=.../truth.json ONTARGET=i [SLOWK=k] node test_high_caps_fb2sc_page.js URLBASE   (URLBASE/high_caps_standalone.html) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const base = process.argv[2], dir = process.env.CAP, truth = JSON.parse(fs.readFileSync(process.env.TRUTH, 'utf8'));
  const nf = fs.readdirSync(path.join(process.env.CAPROOT || '/dev/shm/hcsc', dir)).filter(f => f.endsWith('.jpg')).length, onT = +process.env.ONTARGET;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => {
    localStorage.setItem('tot-boxes', JSON.stringify({ coin: { x: 1080 / 1280, y: 40 / 720, w: 40 / 1280, h: 52 / 720 }, target: { x: 0.36, y: 0.265, w: 0.08, h: 0.06 } }));
    localStorage.setItem('hc-p2read-v1', 'sc'); localStorage.setItem('hc-settings-v1', JSON.stringify({ boss: 'fb2c', target: process.env.HCTARGET || 'auto', hp: '0', win: '10', mode: 'route' }));
  });
  if (+process.env.SLOWK > 1) await p.addInitScript(K => { const rn = performance.now.bind(performance), b0 = rn(); window.__realNow = rn;
    performance.now = () => b0 + (rn() - b0) / K; const st = window.setTimeout.bind(window), si = window.setInterval.bind(window);
    window.setTimeout = (f, d, ...a) => st(f, (+d || 0) * K, ...a); window.setInterval = (f, d, ...a) => si(f, (+d || 0) * K, ...a); }, +process.env.SLOWK);
  await p.goto(base + '/' + (process.env.PAGE || 'high_caps_standalone.html'));
  await p.waitForTimeout(800);
  const out = await p.evaluate(async ({ base, dir, nf, onT, K }) => {
    const T = window.__tot, bs = document.getElementById('hc-boss'); if (bs.value !== 'fb2c') { bs.value = 'fb2c'; bs.dispatchEvent(new Event('change')); }
    document.getElementById('s-crate').value = '33.367';
    const rn = window.__realNow || performance.now.bind(performance), now = () => performance.now();
    let idx = 0; window.__hcPage.onTarget = () => idx >= onT;
    const url = i => base + '/' + dir + '/f' + String(i).padStart(5, '0') + '.jpg';
    const bmp = new Map(); let next = 0;
    const want = i => { while (next < Math.min(nf, i + 90)) { const k = next++; bmp.set(k, fetch(url(k)).then(r => r.blob()).then(x => createImageBitmap(x))); } };
    want(0); for (let i = 0; i < 60; i++) await bmp.get(i);
    const t0r = rn() + 300, late = []; let tPage0 = null;
    for (let i = 0; i < nf; i++) {
      idx = i; want(i); const im = await bmp.get(i); bmp.delete(i);
      const tf = t0r + i * K * 1000 / 60, w = tf - rn(); if (w > 1) await new Promise(r => setTimeout(r, w / K)); else if (w < -25 * K) { late.push(i); im.close(); continue; }
      const tp = now(); if (tPage0 == null) tPage0 = tp - i * 1000 / 60;
      const vf = new VideoFrame(im, { timestamp: Math.round(i * 1e6 / 60) }); im.close();
      T.V.src = vf; try { T.onFrame(tp); } finally { T.V.src = null; vf.close(); }
    }
    const S = T.v106.SLOG, ev = n => S.filter(x => x.ev === n);
    const X = window.HCSCX, L = window.HCX && window.HCX.fb2c, cap = t => +((t - tPage0) * 60 / 1000).toFixed(1);
    return { late: late.length, tPage0, lock: X.lock && { t0: X.lock.t0, t0Cap: cap(X.lock.t0), rate: X.lock.rate, d0: X.lock.d0, seed: X.lock.seed, hyps: X.lock.hyps.map(h => [h.s, h.nc, h.ph, +h.w.toFixed(3)]).slice(0, 40), nh: X.lock.hyps.length },
      cands: L ? L.cands.slice(0, 200) : null, triggers: ev('chargeTrigger').length, chg: ev('chargeLock').concat(ev('chargeNoLock')).map(x => ({ ev: x.ev, score: x.score, ratio: x.ratio })),
      sc: ev('hcScLock').concat(ev('hcScStart')), ticks: ev('hcScTick').slice(-6), errs: ev('hcScError').slice(0, 3),
      plans: ev('hcxPlan').map(x => Object.assign({}, x, { tCap: cap(x.t), pressCap: x.firstIn != null ? cap(x.t + x.firstIn) : null })), taps: X.taps.map(d => +d.toFixed(1)),
      status: (document.getElementById('hc-status') || {}).innerText };
  }, { base, dir, nf, onT, K: +process.env.SLOWK > 1 ? +process.env.SLOWK : 1 });
  // the truth: each candidate's state idled to the truth's frame
  const SC = require('./high_caps/hc_fb2sc.js'), M = truth.M, hx = s => parseInt(s, 16) >>> 0;
  if (out.cands) { let wt = 0, tot = 0; for (const c of out.cands) { tot += c.w; const F = Math.max(c.f0, truth.RB - M); const S = { s: c.s, nc: c.nc }; for (let f = c.f0; f < F; f++) SC.idle(S, f, [c.p130, c.p220]); if (S.s === hx(truth.s0[M + F])) wt += c.w; } out.trueShare = +(wt / tot).toFixed(3); }
  if (out.lock) out.lockTrue = out.lock.hyps.some(h => h[0] === hx(truth.s61));
  out.pageErrors = errs.slice(0, 5);
  console.log(JSON.stringify(out));
  await b.close();
})();
