/* High Caps, Blooper "Charge read" (high_caps/bl_charge.js):
 *  1. the turn-2 coin re-find (blChargeResync) on emulator logs of the Charge, the partner's and Blooper's turns, turn 2's menu
 *     (fixtures/bl_charge_turns.json: per run the seed at the rays' frame 0 and turn 2's coin draws as [frame, value, seed
 *     before the draw]): taps made from turn 2's shines (flash at draw + 4.8 frames, the tracker clock's + 6), the search finds
 *     the logged seed before the first tapped shine's draw, alone, within 2-4 shines;
 *  2. with CAP=DIR (the capture simulation of emulator renders, jr_charge/jc_capsim.py, served at URLBASE): the High Caps page
 *     fed the frames in real time (as test_dup_page.js) on Blooper + "Charge read" must lock the Charge's seed with the Blooper
 *     profile (DIR/truth.json, from the render: the seed at the rays' frame 0).
 * usage: node test_high_caps_blcharge.js [PAGE=high_caps_standalone.html]  |  CAP=cap1 TRUTH=.../truth.json node test_high_caps_blcharge.js URLBASE */
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const R = require('./pmrng_core.js');
if (!process.env.CAP) {
  // 1. the re-find, outside the page (the module's pure part)
  const G = { PMRNG: R }; G.window = G;
  const src = fs.readFileSync(path.join(__dirname, 'high_caps', 'bl_charge.js'), 'utf8');
  const stub = 'const HC_PAGE = true, CHG_PROF = { dup: {} }, CHG_CAMS = null, CHG_MARIO = null, CHG = {};\n';
  new Function('window', 'globalThis', stub + src.replace('typeof window !== \'undefined\' ? window : globalThis', 'window'))(G, G);
  const { blChargeResync } = G.__blCharge;
  const runs = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'bl_charge_turns.json'), 'utf8'));
  const FMS = 33.367, t0 = 1000;
  for (const r of runs) {
    const shines = r.coins.filter(c => c[1] >= 70);
    if (shines.length < 3) { console.log('skip ' + r.name + ': turn 2 logged with ' + shines.length + ' shine(s)'); continue; }
    let got = null, used = 0;
    for (let n = 1; n <= Math.min(8, shines.length); n++) {
      const taps = shines.slice(0, n).map(c => t0 + (c[0] + 4.8) * FMS + (n % 2 ? 6 : -6));     // +-6 ms of reading noise
      const vis = process.env.NOVIS ? null : t0 + (r.menu2 + 4) * FMS;      // the coin back in view a few frames after turn 2's menu opens
      const res = blChargeResync(R, { seed: r.seed0, t0: t0 - 1.2 * FMS, rate: FMS }, taps, vis);
      if (res.seeds && res.seeds.length > 1) {      // the coin's silence until the next shine (or the log's end) narrows the places
        const nextF = n < shines.length ? shines[n][0] : r.coins[r.coins.length - 1][0] + 20, el = nextF - shines[n - 1][0];
        const keep = res.seeds.map((s, i) => [s, res.ns[i]]).filter(([s]) => G.__blCharge.blQuietOk(R, s, res.pattern, el));
        res.seeds = keep.map(x => x[0]); res.ns = keep.map(x => x[1]);
      }
      if (res.seeds && res.seeds.length === 1) { got = res; used = n; break; }
    }
    ok(got && got.seeds[0] === (shines[0][2] >>> 0), r.name + ': turn 2 re-find ' + (got ? 'n ' + got.ns[0] + ' from ' + used + ' shines' : 'none') + ' (true seed ' + (shines[0][2] >>> 0).toString(16) + ')');
  }
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
}
// 2. the page, frame-fed
const { chromium } = require('playwright');
(async () => {
  const base = process.argv[2], dir = process.env.CAP, truth = JSON.parse(fs.readFileSync(process.env.TRUTH, 'utf8'));
  const nf = fs.readdirSync(path.join(process.env.CAPROOT || '/dev/shm/blch/page', dir)).filter(f => f.endsWith('.jpg')).length;
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => {
    localStorage.setItem('tot-boxes', JSON.stringify({ coin: { x: 1080 / 1280, y: 40 / 720, w: 40 / 1280, h: 52 / 720 }, target: { x: 0.55, y: 0.12, w: 0.2, h: 0.08 } }));
    localStorage.setItem('hc-bl-mode', 'charge');
  });
  await p.goto(base + '/' + (process.env.PAGE && !require('path').isAbsolute(process.env.PAGE) ? process.env.PAGE : 'high_caps_standalone.html')     /* v338: PAGE is a file name in URLBASE here; run_suite.sh's absolute PAGE (the ChargeTime page) is not this test's */);
  const out = await p.evaluate(async ({ base, dir, nf }) => {
    const T = window.__tot, bs = document.getElementById('hc-boss'); bs.value = 'blooper'; bs.dispatchEvent(new Event('change'));
    document.getElementById('s-crate').value = '33.367';
    const url = i => base + '/' + dir + '/f' + String(i).padStart(5, '0') + '.jpg';
    const bmp = new Map(); let next = 0;
    const want = i => { while (next < Math.min(nf, i + 90)) { const k = next++; bmp.set(k, fetch(url(k)).then(r => r.blob()).then(x => createImageBitmap(x))); } };
    want(0); for (let i = 0; i < 60; i++) await bmp.get(i);
    const t0 = performance.now() + 300, late = [];
    for (let i = 0; i < nf; i++) {
      want(i); const im = await bmp.get(i); bmp.delete(i);
      const tf = t0 + i * 1000 / 60, w = tf - performance.now(); if (w > 1) await new Promise(r => setTimeout(r, w)); else if (w < -25) { late.push(i); im.close(); continue; }
      const vf = new VideoFrame(im, { timestamp: Math.round(i * 1e6 / 60) }); im.close();
      T.V.src = vf; try { T.onFrame(tf); } finally { T.V.src = null; vf.close(); }
    }
    const C = T.v106.CHG();
    for (let k = 0; k < 200 && ['maps', 'search', 'capture', 'armed'].includes(C.state) && !window.BLX.ch; k++) await new Promise(r => setTimeout(r, 100));
    const S = T.v106.SLOG, ev = n => S.filter(x => x.ev === n);
    return { state: C.state, prof: C.prof && C.prof.id, late: late.length, ch: window.BLX.ch && window.BLX.ch.seed.toString(16).padStart(8, '0'),
      trigger: ev('chargeTrigger').length, falses: ev('chargeFalseTrigger').length, lock: ev('chargeLock').map(x => ({ qs: x.qs })), nolock: ev('chargeNoLock').length, bl: ev('blChargeLock'),
      status: (document.getElementById('hc-status') || {}).innerText };
  }, { base, dir, nf });
  console.log(JSON.stringify(Object.assign(out, { pageErrors: errs.slice(0, 3) })));
  ok(out.ch === truth.truth, 'page lock with the Blooper profile: ' + out.ch + ' (truth ' + truth.truth + '), prof ' + out.prof + ', ' + out.late + ' late frames');
  ok(!errs.length, 'no page errors');
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
