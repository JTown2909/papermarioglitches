/* High Caps, Lakilester "Super Charge read" (high_caps/hc_lkcharge.js, laki_charge.js, charge_live/kernel.c lkfull / lkend):
 *  1. the kernel's flower model: kernel.wasm's lkend (the page's build) from each logged Super Charge's state after A's base draw, its
 *     first spawn frame and first coin frame gives the emulator's seed, next coin and next flower at rays frame 48 (fixtures/
 *     lk_charge_turns.json 'rays': 80 Super Charges, spawns on frames 0..47 among them);
 *  2. the turn-2 re-find (lkResync) on 16 logged turns (Super Charge -> partner Do Nothing -> Lakilester's turn -> T2 menu): from the
 *     rays' end state and turn 2's first 3 flowers (frames +-2, x +-5 of reading noise) it finds the logged seed, and no other seed;
 *  3. with CAP=DIR (the capture simulation of an emulator render, jr_charge/jc_capsim.py, under CAPROOT): the High Caps page fed the
 *     frames in real time on Lakilester + "Super Charge read" must lock the Charge's seed with the lk profile (TRUTH=.../truth.json:
 *     the seed at the rays' frame 0; a flower on frame 0 draws first, so the lock's seed may be 4 steps on). TURN=1 (a render of the
 *     whole flow to turn 2's menu, laki_charge/lc_render_turn.py): turn 2's flowers must then find the stream again, and every locked
 *     state's seed must be one the game had (truth.json's seed before each frame).
 * usage: node test_high_caps_lkcharge.js  |  [SLOW=2] CAP=cap1 CAPROOT=/dev/shm/lc/page TRUTH=.../truth.json node test_high_caps_lkcharge.js URLBASE */
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0;
if (!process.env.CAP) {
  const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'lk_charge_turns.json'), 'utf8'));
  (async () => {
    // 1. kernel lkend (WebAssembly, as the page runs it)
    const b64 = fs.readFileSync(path.join(__dirname, 'charge_live', 'kernel.wasm.b64'), 'utf8').trim();
    const X = (await WebAssembly.instantiate(Buffer.from(b64, 'base64'), {})).instance.exports;
    X.prepare(48, 96); let good = 0; const f1s = new Set();
    for (const [a, f1, q, s48, nc, nf] of FX.rays) { X.lkend(a >>> 0, f1, q, 48); const E = new Uint32Array(X.memory.buffer, X.lendPtr(), 3);
      if (E[0] === s48 >>> 0 && E[1] === nc && E[2] === nf) good++; if (f1 < 4) f1s.add(f1); }
    ok(good === FX.rays.length, 'kernel lkend: ' + good + ' / ' + FX.rays.length + ' Super Charges give the emulator\'s seed, coin and flower at frame 48 (spawns on frames ' + [...f1s].sort().join(', ') + ' among them)');
    // 2. turn 2's re-find
    global.lakiCheck = require('./high_caps/laki_search.js').lakiCheck; require('./high_caps/laki_charge.js');
    const R = globalThis.__lkCharge; let rng = 11; const rnd = () => (rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    let uniq = 0; const cnt = [];
    for (const t of FX.turns) {
      const off = 5000, fl = t.flowers.slice(0, 3), obs = fl.map(o => ({ f: o[0] + off + Math.round((rnd() - 0.5) * 4), x: o[1] + Math.round((rnd() - 0.5) * 10) }));
      const coins = t.coins.filter(c => c[1] >= 70 && c[0] <= fl[2][0]).map(c => c[0] + off);
      const F = obs[0].f - off + (rnd() - 0.5), r = R.lkResync([{ s: t.s48 >>> 0, nc48: t.nc48 }], F, obs, coins);
      const seeds = new Set(r.cands.map(c => c.s)); cnt.push(r.cands.length);
      if (seeds.size === 1 && seeds.has(fl[0][2] >>> 0)) uniq++; else console.log('  ' + t.name + ': ' + r.cands.length + ' states, seeds ' + [...seeds].map(s => s.toString(16)).join(' ') + ' (true ' + (fl[0][2] >>> 0).toString(16) + ')');
    }
    ok(uniq === FX.turns.length, 'turn 2 re-find from 3 flowers: the true seed alone on ' + uniq + ' / ' + FX.turns.length + ' turns (states left by coin phase: ' + cnt.join(',') + ')');
    console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
  })();
} else {
  // 3. the page, frame-fed
  const { chromium } = require('playwright');
  (async () => {
    const base = process.argv[2], dir = process.env.CAP, truth = JSON.parse(fs.readFileSync(process.env.TRUTH, 'utf8'));
    const nf = fs.readdirSync(path.join(process.env.CAPROOT || '/dev/shm/lc/page', dir)).filter(f => f.endsWith('.jpg')).length;
    const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    // SLOW=k (a loaded machine dropped up to half the frames in real time): the page's clock runs k times slower than the wall clock
    // (performance.now wrapped before the page loads), and the frames are fed on that clock - the page sees a real-time capture
    await p.addInitScript(k => { if (k > 1) { const n0 = performance.now.bind(performance), r0 = n0(); performance.now = () => r0 + (n0() - r0) / k; window.__slow = k; } }, +(process.env.SLOW || 1));
    if (process.env.DIAG) await p.addInitScript(t => { window.__chgTrue = t; }, parseInt(truth.truth, 16));     // (diagnostic: where the true seed stands at each stage)
    await p.addInitScript(() => { localStorage.setItem('tot-boxes', JSON.stringify({ coin: { x: 1080 / 1280, y: 40 / 720, w: 40 / 1280, h: 52 / 720 }, target: { x: 0.55, y: 0.12, w: 0.2, h: 0.08 } })); });
    await p.goto(base + '/' + (process.env.PAGE && !require('path').isAbsolute(process.env.PAGE) ? process.env.PAGE : 'high_caps_standalone.html')     /* v338: PAGE is a file name in URLBASE here; run_suite.sh's absolute PAGE (the ChargeTime page) is not this test's */);
    const out = await p.evaluate(async ({ base, dir, nf }) => {
      const T = window.__tot, bs = document.getElementById('hc-boss'); bs.value = 'laki'; bs.dispatchEvent(new Event('change'));
      document.getElementById('s-crate').value = '33.367';
      const url = i => base + '/' + dir + '/f' + String(i).padStart(5, '0') + '.jpg';
      const bmp = new Map(); let next = 0;
      const want = i => { while (next < Math.min(nf, i + 90)) { const k = next++; bmp.set(k, fetch(url(k)).then(r => r.blob()).then(x => createImageBitmap(x))); } };
      want(0); for (let i = 0; i < 60; i++) await bmp.get(i);
      const t0 = performance.now() + 300, late = [];
      for (let i = 0; i < nf; i++) {
        want(i); const im = await bmp.get(i); bmp.delete(i);
        const tf = t0 + i * 1000 / 60, w = tf - performance.now(); if (w > 1) await new Promise(r => setTimeout(r, w * (window.__slow || 1))); else if (w < -25) { late.push(i); im.close(); continue; }
        const vf = new VideoFrame(im, { timestamp: Math.round(i * 1e6 / 60) }); im.close();
        T.V.src = vf; try { T.onFrame(tf); } finally { T.V.src = null; vf.close(); }
      }
      const C = T.v106.CHG();
      for (let k = 0; k < 400 * (window.__slow || 1) && (['maps', 'search', 'capture', 'armed'].includes(C.state) || /re-reading/.test(C.why || '')) && !window.LKX.ch; k++) await new Promise(r => setTimeout(r, 100));
      for (let k = 0; k < 50 && window.HCXL && window.HCXL.searching; k++) await new Promise(r => setTimeout(r, 100));
      const S = T.v106.SLOG, ev = n => S.filter(x => x.ev === n);
      return { state: C.state, why: C.why, prof: C.prof && C.prof.id, late: late.length, ch: window.LKX.ch && window.LKX.ch.seed.toString(16).padStart(8, '0'), ends: window.LKX.ch && window.LKX.ch.E.length,
        laki: window.HCX.laki ? window.HCX.laki.cands.map(c => [(c.s >>> 0).toString(16).padStart(8, '0'), c.f0, c.nc]) : null, resync: ev('lkResync'), flowers: window.HCXL && window.HCXL.tracker ? window.HCXL.tracker.done.length : 0,
        trigger: ev('chargeTrigger').length, falses: ev('chargeFalseTrigger').length, lock: ev('chargeLock').map(x => x.best), nolock: ev('chargeNoLock').map(x => x.best), dmg0: (document.getElementById('hc-dmg0') || {}).value, diag: window.__chgTrue != null ? S.filter(x => x.ev === 'chargeNoLock' || x.ev === 'chargeLock' || x.ev === 'chargeTrigger').map(x => JSON.stringify(x).slice(0, 900)) : undefined };
    }, { base, dir, nf });
    console.log(JSON.stringify(Object.assign(out, { pageErrors: errs.slice(0, 3) })));
    const t = parseInt(truth.truth, 16) >>> 0, t4 = adv(adv(adv(adv(t)))), got = out.ch ? parseInt(out.ch, 16) >>> 0 : null;
    ok(got === t || got === t4, 'page lock with the lk profile: ' + out.ch + ' (truth ' + truth.truth + ' or ' + t4.toString(16) + '), ' + out.late + ' late frames, first hit ' + out.dmg0);
    if (process.env.TURN) { const S = new Set(truth.seeds.map(x => x >>> 0)), L = out.laki || [];
      ok(L.length > 0 && L.every(c => S.has(parseInt(c[0], 16) >>> 0)), 'turn 2: the flowers found the stream again: ' + L.length + ' state(s) ' + L.map(c => c[0]).join(' ') + ', all the game\'s seeds: ' + L.every(c => S.has(parseInt(c[0], 16) >>> 0))); }
    ok(!errs.length, 'no page errors');
    await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
  })();
}
