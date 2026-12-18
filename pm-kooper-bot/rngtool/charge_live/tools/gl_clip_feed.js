/* ChargeTime v305 (Glitchless on console): a console clip's pictures through the built page's Glitchless path, as the capture would give them.
 * DIR holds the clip's pictures as fNNNN.png (1280x720, the OBS layout the page's raster map chgMap was fitted on; NNNN = the clip's picture
 * index at 60 fps), e.g. ffmpeg -i CLIP.mkv -vf "select='between(n,236,300)+between(n,560,1000)'" -vsync 0 ... then renamed to the indices.
 * Each picture is drawn on a 1280x720 canvas, handed to the page as V.src and to __gl.frame(T0 + n * 1000 / 60).
 * usage: PAGE=.../timeout_timer_standalone.html OUT=run.json node gl_clip_feed.js DIR [RANGES, default 236-300,560-1000]
 *   env: DUMP=1 (also the page's own samples: the laugh's shkGray 250-275, the jan15 entry region from 640, base64), CPH=events.json
 *   (coin spin starts [{ t, b (ms from the clip's start), draw, shine, c }], fed after the pictures up to CPHTO (picture, default 930)),
 *   CON=1 (the page's console). OUT: the state, the plan, the states, the gl log, the dump. README v305. */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE, DIR = process.argv[2], RANGES = (process.argv[3] || '236-300,560-1000').split(',').map(r => r.split('-').map(Number));
(async () => {
  const { chromium } = require(process.env.PW || 'playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (process.env.CON) console.log('con', m.text()); });
  await pg.route('http://clip.local/**', r => { const f = path.join(DIR, path.basename(new URL(r.request().url()).pathname)); r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'image/png' }, body: fs.readFileSync(f) }); });
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} });
  await pg.goto('file://' + PAGE); await pg.waitForTimeout(1500);
  if (process.env.DUMP) await pg.evaluate(() => { window.__dumpOn = 1; });
  const T0 = await pg.evaluate(() => { window.__c = document.createElement('canvas'); window.__c.width = 1280; window.__c.height = 720; return performance.now() + 100; });
  const frames = []; for (const [a, b] of RANGES) for (let n = a; n <= b; n++) frames.push(n);
  for (const n of frames) {
    await pg.evaluate(async ([n, t]) => {
      const r = await fetch('http://clip.local/f' + String(n).padStart(4, '0') + '.png'), bm = await createImageBitmap(await r.blob());
      const x = window.__c.getContext('2d'); x.drawImage(bm, 0, 0); const T = window.__tot; T.V.src = window.__c;
      if (window.__dumpOn) { const cfg = EntryAnim.FIGHTS.jan15, [ex, ey, ew, eh] = cfg.region; const b64 = a => btoa(String.fromCharCode.apply(null, Array.from(a))); (window.__dump = window.__dump || []).push({ n, t, lg: n >= 250 && n <= 275 ? b64(T.v111.ev('shkGray(glLine())')) : null, eg: n < 640 ? null : b64(T.v111.ev('shkSample(shkBox(' + (310 + 3 * ex) + ',' + 3 * ey + ',' + 3 * ew + ',' + 3 * eh + '),' + cfg.sw + ',' + cfg.sh + ')')) }); }
      window.__gl.frame(t, true); T.V.src = null;
    }, [n, T0 + n * 1000 / 60]);
    if (process.env.SLOW) await pg.waitForTimeout(+process.env.SLOW);
  }
  for (let i = 0; i < 160; i++) { const st = await pg.evaluate(() => window.__gl.G().st); if (['planned', 'failed', 'menu'].includes(st) && i > 4) break; await pg.waitForTimeout(250); }
  const before = await pg.evaluate(() => { const G = window.__gl.G(); return G.plan ? { A: G.plan.A, p3: G.plan.p3, p4: G.plan.p4, top: G.plan.top } : null; });
  if (process.env.CPH) { const ev = JSON.parse(fs.readFileSync(process.env.CPH)).filter(e => e.t <= (+process.env.CPHTO || 930) * 1000 / 60);
    await pg.evaluate(([ev, T0, upto]) => { const T = window.__tot, E = ev.map(e => ({ t: T0 + e.t, b: T0 + e.b, draw: e.draw, shine: e.shine, c: e.c }));
      T.v111.ev('CPH.ev.push(...' + JSON.stringify(E) + '); CPH.nEv += ' + E.length); window.__gl.frame(T0 + upto * 1000 / 60, true); }, [ev, T0, +process.env.CPHTO || 930]);
    await pg.waitForTimeout(500); }
  const out = await pg.evaluate(() => { const G = window.__gl.G(); return { st: G.st, row1: G.row1, row2: G.row2, msg: G.msg, Mest: G.Mest, ent: G.ent, n: G.states && G.states.length,
    log: window.__tot.v106.SLOG.filter(e => /^gl/.test(e.ev)), states: (G.states || []).map(x => [x.s >>> 0, x.nc, x.M, x.w0, x.e, x.k, x.b, x.w, x.sh, x.e2]) }; });
  out.T0 = T0; out.before = before; out.plan = await pg.evaluate(() => { const G = window.__gl.G(); return G.plan ? { A: G.plan.A, p3: G.plan.p3, p4: G.plan.p4, top: G.plan.top, n50: G.plan.n50, cph: G.plan.cph, aimed: G.plan.aimed, tPress: G.plan.tPress, M: G.plan.M } : null; }); out.Mr = await pg.evaluate(() => [window.__gl.G().Mreal, window.__gl.G().Mr0, window.__gl.G().frac]); if (process.env.DUMP) out.dump = await pg.evaluate(() => window.__dump); out.errs = errs; fs.writeFileSync(process.env.OUT || '/dev/stdout', JSON.stringify(out));
  await br.close();
})();
