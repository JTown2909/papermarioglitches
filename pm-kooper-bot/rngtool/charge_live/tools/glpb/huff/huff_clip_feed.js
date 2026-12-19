/* v328: a console clip's pictures through the built page's Glitchless Huff N. Puff path, as the capture gives them: the category Glitchless,
 * the route on Huff N. Puff (Normal or Risky), the coin box on the status bar's coin, every picture handed to onFrame at 60 fps (a
 * VideoFrame, as tools/glpb/gl_fb2_read.js), in real time.
 * DIR holds the clip's pictures as fNNNNN.jpg (1280x720, the runner's OBS layout; NNNNN = the clip's picture index at 60 fps), e.g.
 *   ffmpeg -i CLIP.mkv -vf "select='between(n\,300\,1500)'" -vsync 0 -q:v 3 -start_number 300 DIR/f%05d.jpg
 * usage: PAGE=.../timeout_timer_standalone.html [ROUTE=normal|risky] [OUT=run.json] [TRUE=hex: a known seed, where it stands] [CAPS=caps.json: the page's kept reads] [PAUSE=1: the feed waits while a Charge is
 *   searched (a fast PC; the pictures keep their own 60 fps times)] node huff_clip_feed.js DIR FROM TO
 * Prints the reader's events (triggers, locks), the Huff fight's (gbHuff*, gbRelock, gbPlan) and the Charges' read seeds. */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE, DIR = process.argv[2], A = +process.argv[3], Z = +process.argv[4];
(async () => {
  const { chromium } = require(process.env.PW || 'playwright'), br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), pg = await br.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (process.env.CON) console.log('con', m.text()); });
  await pg.route('http://clip.local/**', r => { const f = path.join(DIR, path.basename(new URL(r.request().url()).pathname)); r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'image/jpeg' }, body: fs.readFileSync(f) }); });
  await pg.addInitScript(route => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); localStorage.setItem('tot-gb-route', route);
    localStorage.setItem('tot-boxes', JSON.stringify({ coin: { x: 1080 / 1280, y: 40 / 720, w: 40 / 1280, h: 52 / 720 }, target: { x: 0.55, y: 0.12, w: 0.2, h: 0.08 } })); } catch (e) {} }, process.env.ROUTE || 'normal');
  await pg.goto('file://' + PAGE); await pg.waitForTimeout(1500);
  const out = await pg.evaluate(async ({ A, Z, TRUE, PAUSE }) => {
    if (TRUE) window.__chgTrue = parseInt(TRUE, 16); window.__chgDebug = !!TRUE;
    const T = window.__tot, W = window.__glpb; const cr = document.getElementById('s-crate'); if (cr) cr.value = '33.367'; W.click('huff:line');
    const url = i => 'http://clip.local/f' + String(i).padStart(5, '0') + '.jpg', bmp = new Map(); let next = A;
    const want = i => { while (next <= Math.min(Z, i + 90)) { const k = next++; bmp.set(k, fetch(url(k)).then(r => r.blob()).then(x => createImageBitmap(x))); } };
    want(A); await bmp.get(A); const t0 = performance.now() + 300; let late = 0, t1 = 0;     // t1: the real time PAUSE held the feed (the pictures keep their own times)
    for (let i = A; i <= Z; i++) { want(i); const im = await bmp.get(i); bmp.delete(i); const tf = t0 + (i - A) * 1000 / 60, w = tf + t1 - performance.now(); if (w > 1) await new Promise(r => setTimeout(r, w)); else if (w < -25) late++;     // (a late picture is still fed, with its own time: headless decoding cannot keep 60 fps)
      const vf = new VideoFrame(im, { timestamp: Math.round(i * 1e6 / 60) }); im.close(); T.V.src = vf; if (W.setNow) W.setNow(tf); try { T.onFrame(tf); } finally { T.V.src = null; vf.close(); }
      if (PAUSE) { const p0 = performance.now(); while (['maps', 'search'].includes(T.CHG.state)) await new Promise(r => setTimeout(r, 50)); t1 += performance.now() - p0; } }
    for (let i = 0; i < 150 && ['maps', 'search'].includes(T.CHG.state); i++) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 3000));     // (the kept reads are encoded after the decision)
    const G = W.G('huff'), S = T.SLOG, rel = x => Math.round(x - t0);
    return { chg: T.CHG.state, why: T.CHG.why, late, t0, nChg: G && G.nChg, anchors: G && G.anchors ? G.anchors.map(a => (a >>> 0).toString(16)) : null, plan: G && G.plan ? { A: G.plan.A, p: G.plan.p, p2: G.plan.p2, need: G.plan.need } : null,
      caps: T.CHG_CAPS.slice(), top: G && G.S && G.S[0] ? G.S[0].w : null, starts: (T.v111.ev('CPH.ev') || []).map(e => [+(A + (e.t - t0) * 0.06).toFixed(1), e.draw, e.c == null ? null : +e.c.toFixed(2)]), info: TRUE ? { truth: T.CHG.info && T.CHG.info.truth, best: T.CHG.info && T.CHG.info.best, G0: T.CHG.G0, idx: x => x, trig: T.CHG.trig && Object.fromEntries(['t', 'tRaw', 'hideT', 't3'].map(k => [k, T.CHG.trig[k] == null ? null : +(A + (T.CHG.trig[k] - t0) * 0.06).toFixed(2)])) } : undefined,
      ev: S.filter(x => /^charge(Trigger|Lock|NoLock|FalseTrigger|Maps|NotSeen)|^gb(Huff|Relock|Plan|Stretch|Beep|Carry)/.test(x.ev)).map(x => Object.assign({}, x, { t: x.t != null ? rel(x.t) : undefined })) };
  }, { A, Z, TRUE: process.env.TRUE || '', PAUSE: !!process.env.PAUSE });
  out.errs = errs.slice(0, 5);
  for (const e of out.ev) { const c = Object.assign({}, e); delete c.cat; if (c.ev === 'chargeMaps') c.gaps = undefined; console.log(JSON.stringify(c).slice(0, 400)); }
  if (out.info) console.log('truth', JSON.stringify(out.info));
  console.log(JSON.stringify({ chg: out.chg, why: out.why, late: out.late, nChg: out.nChg, anchors: out.anchors, plan: out.plan, top: out.top, errs: out.errs }));
  if (process.env.CAPS) fs.writeFileSync(process.env.CAPS, JSON.stringify(out.caps));     // the page's kept Charge reads (charge_reads.js: compact, WebP)
  delete out.caps; if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out));
  await br.close();
})();
