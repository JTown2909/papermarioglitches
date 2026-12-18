// v317: the Glitchless page reading phase 2's T2 Charge off a capture (t6_capsim.py of an emulator render): the category Glitchless, the
// route on Final Bowser phase 2, the frames fed to onFrame at 60 fps (as test_fb2_page.js) -> the read's states vs the truth (t6_truth.py)
// usage: node gl_fb2_read.js URLBASE DIR NFRAMES S61HEX NC61ABS P130 P220
const { chromium } = require('playwright');
(async () => {
  const [base, dir, nf, s61, nc61, p1, p2] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5], +process.argv[6], +process.argv[7], +process.argv[8]];
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('chargetime-category', 'glitchless'); localStorage.setItem('tot-boxes', JSON.stringify({ coin: { x: 1080 / 1280, y: 40 / 720, w: 40 / 1280, h: 52 / 720 }, target: { x: 0.55, y: 0.12, w: 0.2, h: 0.08 } })); });
  await p.goto(base + '/tot.html'); await p.waitForTimeout(1500);
  const out = await p.evaluate(async ({ base, dir, nf }) => {
    const T = window.__tot, W = window.__glpb; document.getElementById('s-crate').value = '33.367'; W.click('fb2:line');
    const url = i => base + '/' + dir + '/f' + String(i).padStart(5, '0') + '.jpg', bmp = new Map(); let next = 0;
    const want = i => { while (next < Math.min(nf, i + 90)) { const k = next++; bmp.set(k, fetch(url(k)).then(r => r.blob()).then(x => createImageBitmap(x))); } };
    want(0); await bmp.get(0); const t0 = performance.now() + 300; let late = 0;
    for (let i = 0; i < nf; i++) { want(i); const im = await bmp.get(i); bmp.delete(i); const tf = t0 + i * 1000 / 60, w = tf - performance.now(); if (w > 1) await new Promise(r => setTimeout(r, w)); else if (w < -25) { late++; im.close(); continue; }
      const vf = new VideoFrame(im, { timestamp: Math.round(i * 1e6 / 60) }); im.close(); T.V.src = vf; try { T.onFrame(tf); } finally { T.V.src = null; vf.close(); } }
    for (let i = 0; i < 200 && !(W.G('fb2') && W.G('fb2').H) && T.CHG.state !== 'nolock'; i++) await new Promise(r => setTimeout(r, 100));
    const G = W.G('fb2'), S = T.SLOG;
    return { chg: T.CHG.state, why: T.CHG.why, late, pairs: T.CHG.res && T.CHG.res.fb2 && T.CHG.res.fb2.hyps ? T.CHG.res.fb2.hyps.pairs : null, H: G && G.Hall ? G.Hall.map(h => [h.s >>> 0, h.nc, h.ph]) : null, nH: G && G.nH, plan: G && G.plan && { A: G.plan.A, p: G.plan.p }, ev: S.filter(x => /^charge(Trigger|Lock|NoLock)|^gb/.test(x.ev)).map(x => JSON.stringify(x).slice(0, 220)) };
  }, { base, dir, nf });
  const want = parseInt(s61, 16) >>> 0, hit = out.H ? out.H.filter(h => h[0] === want) : [];
  out.truth = { stateKept: hit.length > 0, ncOk: hit.some(h => h[1] === nc61 - 61), phOk: hit.some(h => h[2][0] === (p1 + 61) % 130 && h[2][1] === (p2 + 61) % 220) };
  out.H = out.H ? out.H.length : null; if (process.env.PAIRS) require('fs').writeFileSync(process.env.PAIRS, JSON.stringify(out.pairs)); out.pairs = out.pairs ? out.pairs.length : null; out.errs = errs.slice(0, 5); console.log(JSON.stringify(out, null, 0)); await b.close();
})();
