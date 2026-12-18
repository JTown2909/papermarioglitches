/* Glitchless end to end on the built page: the emulator's full pictures (640x480 grabs) painted through the page's raster map, the laugh, the
 * battle's entry, then the menu coin's spin starts (from the render's own coin draws, as the console coin read gives them), the plan.
 * ChargeTime v302 (charge_live/README.md v302 "End to end"); the renders from charge_live/tools/gl_render.py (EXTRA 150).
 * v309: a held laugh's render (gl_hold_render.py: log.pressed) is fed to its A + 10; the result carries the page's R, the coin pin, the top trajectory's (k, b, R).
 * usage: PAGE=.../timeout_timer_standalone.html node gl_e2e_page.js DIR [DIR...]  env: NOCOIN=1 (no coin events), OUT=results.json, V=1 (the gl log) */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || path.join(process.env.TOT_OUT || '.', 'timeout_timer_standalone.html');
(async () => {
  const { chromium } = require('playwright'), br = await chromium.launch(), out = [];
  for (const dir of process.argv.slice(2)) {
    const log = JSON.parse(fs.readFileSync(dir + '/log.json')), R = {}; log.rows.forEach(r => { R[r.f] = r; });
    const M = log.menu, Gf = Object.keys(R).map(Number).sort((a, b) => a - b).find(f => f >= 0 && R[f].gm !== 4);
    const E = log.rows.find(r => r.d.some(c => c[0] === 'evt_RandInt' && c[1] === 100)).f;
    const coins = []; for (const r of log.rows) if (r.f >= Gf && r.d.some(c => c[0] === 'coin')) { let s = r.s0; const ri = (s, mx) => { const d = Math.floor(0xFFFFFFFF / (mx + 1)); for (;;) { s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; const v = Math.floor(s / d); if (v <= mx) return [s, v]; } };
      for (const [nm, mx] of r.d) { if (nm === 'coin') { coins.push([r.f, Math.floor(ri(s, 1009)[1] / 10)]); break; } s = nm === 'step' ? ri(s, 1000)[0] : ri(s, Math.abs(mx) === 100 ? 1009 : mx)[0]; } }
    const L1 = log.pressed != null ? log.pressed + 10 : 10, gs = [];     // v309: a held laugh (gl_hold_render.py) to its A + 10
    for (let g = 0; g <= L1; g++) gs.push(g); for (let g = 160; g <= E + 46; g++) gs.push(g);
    const pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} });
    await pg.goto('file://' + PAGE); await pg.waitForTimeout(1500);
    const init = await pg.evaluate(() => { const T = window.__tot; return { map: T.v111.ev('chgMap()'), rate: T.v111.ev('consoleRate()'), on: T.v111.ev('GL_ON'), T0: performance.now() + 100, ls: T.v111.ev('GL_FR.LOAD - GL_FR.FADE'), load: T.v111.ev('GL_FR.LOAD') }; });
    const T0 = init.T0, rate = init.rate, LS = process.env.NOLOAD ? 0 : init.ls, LC = process.env.NOLOAD ? 0 : init.load;     // v309: the coin's starts LOAD frames later (the real clock; the fade's own FADE is the pictures' only)     // v305: the battle's pictures LS frames later (the console's load; NOLOAD=1: as rendered)
    await pg.evaluate(([T0]) => { window.__c = document.createElement('canvas'); window.__c.width = 1280; window.__c.height = 720; }, [T0]);
    for (const g of gs) {
      const b64 = fs.readFileSync(path.join(dir, 'g' + String(g).padStart(4, '0') + '.png')).toString('base64');
      await pg.evaluate(async ([b64, t, map]) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
        const x = window.__c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const [SX, OX, SY, OY] = map; x.imageSmoothingEnabled = true; x.drawImage(im, OX, OY, 320 * SX, 240 * SY);
        const T = window.__tot; T.V.src = window.__c; window.__gl.frame(t, true); T.V.src = null;
      }, [b64, T0 + (g + (g >= 160 ? LS : 0)) * rate, init.map]);
    }
    // wait for the table and the plan
    for (let i = 0; i < 120; i++) { const st = await pg.evaluate(() => window.__gl.G().st); if (st === 'planned' || st === 'failed') break; await pg.waitForTimeout(250); }
    const before = await pg.evaluate(() => { const G = window.__gl.G(); return { st: G.st, plan: G.plan ? { A: G.plan.A, p3: G.plan.p3, p4: G.plan.p4, top: G.plan.top, n50: G.plan.n50 } : null, ent: G.ent && { cls: G.ent.cls, conf: G.ent.conf }, Mest: G.Mest, n: G.states && G.states.length, truthIn: null }; });
    // the menu coin: spin starts from G on (the console's coin read: a start that drew / did not), fed up to 4 s after the menu
    let after = null;
    if (!process.env.NOCOIN) {
      const ev = []; for (let i = 0; i < coins.length; i++) { const [f, v] = coins[i]; ev.push({ f, d: true }); if (v >= 70) ev.push({ f: f + 24, d: false }); }
      after = {};
      for (const ms of [4000, 12000]) {
        const upto = M + Math.round(ms / rate);
        await pg.evaluate(([ev, T0, rate, upto, Mlo, LS]) => { window.__Mlo = Mlo; const T = window.__tot; const E = ev.filter(e => e.f >= window.__Mlo && e.f <= upto && !(window.__fed || []).includes(e.f + ':' + e.d)).map(e => ({ t: T0 + (e.f + 1 + 5.2 + LS) * rate, b: T0 + (e.f + 1 + LS) * rate, draw: e.d, shine: null, c: 0.9 }));
          window.__fed = (window.__fed || []).concat(ev.filter(e => e.f <= upto).map(e => e.f + ':' + e.d));
          T.v111.ev('CPH.ev.push(...' + JSON.stringify(E) + '); CPH.nEv += ' + E.length); window.__gl.frame(T0 + (upto + 1 + LS) * rate, true); }, [ev, T0, rate, upto, M - 10, LC]);
        await pg.waitForTimeout(300);
        after['s' + ms] = await pg.evaluate(() => { const G = window.__gl.G(); return G.plan ? { A: G.plan.A, p3: G.plan.p3, p4: G.plan.p4, top: G.plan.top, n50: G.plan.n50, cph: G.plan.cph, aimed: G.plan.aimed } : null; });
      }
      after.plan = after.s12000;
    }
    const S = await pg.evaluate(() => (window.__gl.G().states || []).map(x => [x.s, x.nc, x.M, x.w]));
    const truthKey = R[M].s0 + ':' + M; const tot = S.reduce((a, x) => a + x[3], 0), tw = S.filter(x => x[0] + ':' + x[2] === truthKey).reduce((a, x) => a + x[3], 0);
    const logs = await pg.evaluate(() => window.__tot.v106.SLOG.filter(e => /^gl/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 260)));
    const hold = await pg.evaluate(() => { const G = window.__gl.G(); return { on: G.hold, R: G.R, pin: G.pin, relBeep: G.relBeep && G.relBeep.ok, kb: window.__gl.kb() }; });
    const o = { dir, M, E, hold, holdTrue: log.pressed != null ? { R: log.pressed - 1 } : null, before, after, truthShare: +(tw / tot).toFixed(3), truthIn: tw > 0, errs: errs.slice(0, 3) };
    o.top = S.slice().sort((a, b) => b[3] - a[3]).slice(0, 6).map(x => [(x[0] >>> 0).toString(16), x[1], x[2], +(x[3] / tot).toFixed(3), x[0] + ':' + x[2] === truthKey ? 'T' : '']); o.truthNc = (() => { for (let f = M; f < M + 60; f++) if (R[f] && R[f].d.some(c => c[0] === 'coin')) return f - M; return null; })();
    console.log(JSON.stringify(o)); if (process.env.V) console.log(logs.join('\n'));
    out.push(o); await pg.close();
  }
  await br.close();
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out));
})();
