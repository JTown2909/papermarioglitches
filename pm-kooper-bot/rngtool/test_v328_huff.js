/* v328 (charge_live/README.md v328): Glitchless - Huff N. Puff (flo_21, battle 0x1900), the runner's Normal (Parakarry) / Risky (Sushie) plans.
 *  1. the model (fixtures/glpb_huff.json: tools/glpb/huff/huff_run.py on the emulator, JP, the route's turns from mk_huff.py's state,
 *     20 runs, both routes):
 *   1a. GLB.bounces with Huff's Tuff Puffs (c.tuff) against every frame's seed of the 20 bounce chains, from the target A to the last hit
 *       + 10, and the hits (the kill: ×5 Normal at B 15, a chain's own end otherwise; 2 Risky runs lost their 6th hit to the harness's
 *       press, the RNG on every frame the same);
 *   1b. GLB.chgAfter (the rays as the reader's kernel models them) -> the seed and the next coin on each Charge's frame 60: 51 Charges;
 *   1c. the turns' own draws (menu to menu) inside the page's windows (glpb_live.js GB_HUFF: the rays 108-117, Body Slam 8 / 26, Hurricane
 *       Breath 135-139, the partner's Do Nothing / switch none);
 *   1d. the odds: blind ×7 / ×6+ (Risky) and ×5 / ×4+ (Normal) from random states; Mega Rush's +4 in B (Super Boots 2 + 3 a S.Jump Charge).
 *  2. the page (the TOT_OUT build):
 *   2a. the reader's replay of the runner's console clip 12-19 16:15's T1 Charge (fixtures/glpb_huff_t1.json.gz: the page's own kept read
 *       of it - WebP, the min channel - made by tools/glpb/huff/huff_clip_feed.js): locks 404e32d2 (the T2 Charge's own lock 2916e6a0 is
 *       458 draws on: README v328);
 *   2b. the Huff glue on simulated menus: the last Charge's lock -> the bounce menu's coin starts (after Huff's turn's draws) -> the plan
 *       (Risky ×7, Normal ×5): the planned frame on the true state gets the count;
 *   2c. the route rows: Normal T4 ×5 / Risky T3 ×7, the reader's profile on the fight (huff), none after its last Charge.
 * usage: node test_v328_huff.js   (TOT_OUT=... or PAGE=... for the build) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
const GLB = require(path.join(H, 'charge_live', 'gl_bounce.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_huff.json'), 'utf8'));
const C = B => ({ v: 70, H0: 49, P: 39, B, hp: 60, tuff: 0 });
// ---- 1a
{ let same = 0, hitsOk = 0, harness = 0; const N = FX.chains.length;
  for (const c of FX.chains) { const tr = [], n = GLB.bounces({ s: parseInt(c.seeds[0], 16) >>> 0, nc: c.nc }, 0, C(c.B), tr);
    let bad = tr.length < Math.min(c.seeds.length, 49 + 39 * (c.hits - 1) + 1) ? 0 : -1;     // (the model stops on the kill's frame)
    for (let f = 0; f < Math.min(tr.length, c.seeds.length); f++) if ((tr[f] >>> 0) !== (parseInt(c.seeds[f], 16) >>> 0)) { bad = f; break; }
    if (bad < 0) same++; if (n === c.hits) hitsOk++; else if (n === c.hits + 1 && c.route === 'risky') harness++; }
  ok(N >= 20 && same === N && hitsOk + harness === N && harness <= 2, '1a. GLB.bounces + the Tuff Puffs on ' + N + ' emulator chains (H0 49, P 39, v 70): every frame\'s seed the same on all ' + same + '; the hits ' + hitsOk + ' the same' + (harness ? ', ' + harness + ' one more in the model (the harness\'s press missed the next hit: no roll drawn)' : '')); }
// ---- 1b
{ let n = 0; for (const [, s0, q, s60, nc] of FX.charges) { const r = GLB.chgAfter(parseInt(s0, 16), q, 60); if ((r.s >>> 0) === (parseInt(s60, 16) >>> 0) && r.nc === nc) n++; }
  ok(FX.charges.length >= 50 && n === FX.charges.length, '1b. GLB.chgAfter (the rays\' draws, the coin from q, the step) -> frame 60\'s seed and next coin: ' + n + ' / ' + FX.charges.length + ' Charges'); }
// ---- 1c
{ const rays = [], slam = [], breath = [], none = [];
  for (const [log, route, k, x] of FX.turns) { const N = route === 'normal';
    // Normal: Charge | Do Nothing (+slam) | Charge | Do Nothing (+breath) | Charge | switch (+slam) | bounce; Risky: Charge | Do Nothing (+slam) | Charge | switch (+breath) | bounce
    const kind = k % 2 === 0 ? (k === (N ? 6 : 4) ? null : 'rays') : (Math.floor(k / 2) % 2 === 0 ? 'slam' : 'breath');
    if (kind === 'rays') rays.push(x); else if (kind === 'slam') slam.push(x); else if (kind === 'breath') breath.push(x); }
  const inR = (a, r) => a.every(x => x >= r[0] && x <= r[1]), lo = a => Math.min(...a), hi = a => Math.max(...a);
  ok(rays.length >= 40 && inR(rays, [108, 117]) && slam.length >= 20 && slam.every(x => x === 8 || x === 26) && breath.length >= 20 && inR(breath, [135, 139]),
    '1c. the turns\' own draws on ' + FX.turns.length + ' menus: a Charge\'s rays ' + lo(rays) + '-' + hi(rays) + ' (window 108-117), Body Slam ' + [...new Set(slam)].join(' / ') + ' (guarded / not), Hurricane Breath ' + lo(breath) + '-' + hi(breath) + ' (the mash: 6 / 8 / 10 sparks)'); }
// ---- 1d
{ let q = 3280; const R = () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return q; }; const t = { r7: 0, r6: 0, n5: 0, n4: 0 }, N = 4000;
  for (let i = 0; i < N; i++) { const o = { s: (R() ^ (R() << 16)) >>> 0, nc: R() % 24 }, r = GLB.bounces(o, 0, C(12)), n = GLB.bounces(o, 0, C(15)); t.r7 += r >= 7; t.r6 += r >= 6; t.n5 += n >= 5; t.n4 += n >= 4; }
  const p = k => 100 * t[k] / N;
  ok(p('r7') > 8 && p('r7') < 13 && p('r6') > 28 && p('r6') < 36 && p('n5') > 62 && p('n5') < 72 && p('n4') > 96 && GLB.dmgOf(7, 12) >= 60 && GLB.dmgOf(6, 12) < 60 && GLB.dmgOf(5, 15) >= 60 && GLB.dmgOf(4, 15) < 60,
    '1d. blind (an A on any frame): Risky ×7 ' + p('r7').toFixed(1) + '%, ×6+ ' + p('r6').toFixed(1) + '% (the runner\'s 31.8 %); Normal ×5 ' + p('n5').toFixed(1) + '%, ×4+ ' + p('n4').toFixed(1) + '%; B 12 / 15 (2 + 3 a Charge + Mega Rush 4): ×7 / ×5 the kill at 60 HP'); }
(async () => {
  const page = process.env.PAGE || path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { ok(false, '2. no page build at ' + page); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  // ---- 2a
  const cap = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'glpb_huff_t1.json.gz'))));
  const a = await pg.evaluate(async c => { const r = await window.__tot.chgReplay(c); return { state: r.state, best: r.best, qs: r.qsRays }; }, cap);
  ok(cap.prof === 'huff' && cap.fmt.codec === 'webp' && a.state === 'locked' && a.best && a.best.seed === '404e32d2' && a.best.ratio >= 1.8 && a.qs && a.qs.includes(11),
    '2a. the clip\'s T1 Charge (the page\'s kept read, ' + cap.pics.length + ' pictures, ' + Math.round(fs.statSync(path.join(H, 'fixtures', 'glpb_huff_t1.json.gz')).size / 1024) + ' KB) replayed: ' + a.state + ' ' + (a.best && a.best.seed + ' (' + a.best.score + ', ' + a.best.ratio + 'x), q ' + (a.qs || []).join('/')) + ' (live: 404e32d2 q 11, 2286, 2.37x)');
  // ---- 2b
  const b = await pg.evaluate(() => {
    const ev = window.__tot.v111.ev, W = window.__glpb, G0 = window.GLB, out = [];
    let q = 9; const R = () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return q / 4294967296; };
    for (const route of ['risky', 'normal']) for (let k = 0; k < 4; k++) {
      W.route(route); W.click('huff:line'); const G = W.G('huff'), T = W.turns('huff')[0], rate = 1000 / 29.97, LAT = ev('GBX.LAT'), FR = ev('FRAME');
      const t0 = 100000 + k * 1e6; W.setNow(t0); G.rate = rate;
      const s0 = (R() * 4294967296) >>> 0, qq = Math.floor(R() * 40), D = 450 + Math.floor(R() * 250), xs = route === 'risky' ? [135, 137, 139] : [8, 26], x = xs[Math.floor(R() * xs.length)], fx = 30 + Math.floor(R() * (D - 60));
      for (let i = 0; i < T.chgN; i++) ev('gbHuffTrig(' + (t0 + i) + ')');
      const f0t = t0; ev('gbHuffLock(' + s0 + ', [' + qq + '], null, ' + f0t + ')');
      // the truth: the lock's frame 60, Huff's x draws on a frame among the D to the menu, the menu's frame 0 at tM
      const a60 = G0.chgAfter(s0, qq, 60); let o = G0.idle(a60, fx), s = o.s; for (let i = 0; i < x; i++) s = G0.adv(s); const m0 = G0.idle({ s, nc: o.nc }, D - fx);
      const tM = f0t + (60 + D) * FR; G.bounceT = tM; ev('CPH.ev.length = 0');
      // the menu's coin starts (a draw a tick; a start without one 24 frames after a value >= 70), shown LAT frames late, +-0.3 frame
      const E = []; { let ss = m0.s, nc = m0.nc; for (let f = 0; f < 1500; f++) { if (f === nc) { const r = G0.rint(ss, 100); ss = r[0]; E.push([f, true]); if (r[1] >= 70) E.push([f + 24, false]); nc = f + (r[1] >= 70 ? 48 : 24); } ss = G0.rint(ss, 1)[0]; } }
      E.sort((u, v) => u[0] - v[0]); let plan = null, fe0 = null;
      for (const [f, d] of E) { const t = tM + (f + LAT + (R() - 0.5) * 0.6) * rate; if (fe0 == null) fe0 = f; if (G.plan && t > G.plan.tPress) break;
        W.setNow(t); ev('CPH.ev.push(' + JSON.stringify({ t, draw: d, c: 0.9 }) + ')'); ev('gbHuffCoin(GB.huff, ' + t + ')'); if (G.plan) plan = Object.assign({}, G.plan); }
      if (!plan) { out.push({ route, k, plan: null }); continue; }
      // the page's frame f is the truth's f + fe0 + LAT (a start shows LAT frames after its draw; the page's frame 0 is the first start's time)
      const at = d => G0.bounces(G0.idle(m0, plan.A + fe0 + Math.round(LAT) + d), 0, T.c), hits = at(0), hs = [at(-1), hits, at(1)];
      out.push({ route, k, need: plan.need, hs, A: plan.A, p: +plan.p.toFixed(2), p2: plan.p2 != null ? +plan.p2.toFixed(2) : null, hits, win: G.L && G.L.win, x, D });
    }
    W.setNow(null); return out;
  });
  const got = r => b.filter(x => x.route === r && x.hits >= x.need).length, planned = b.filter(x => x.need != null).length;
  ok(planned === 8 && got('risky') >= 3 && got('normal') >= 3 && b.every(x => x.need == null || x.need === (x.route === 'risky' ? 7 : 5)),
    '2b. the Huff glue on simulated menus (the last Charge\'s lock, Huff\'s turn\'s draws, the bounce menu\'s coin): ' + planned + ' / 8 plans; the planned frame on the true state: Risky ×7 ' + got('risky') + ' / 4, Normal ×5 ' + got('normal') + ' / 4 (' + b.map(x => x.route[0] + ':' + (x.hits != null ? x.hits + '/' + x.need + '@' + Math.round(100 * x.p) + '% [' + x.hs.join(',') + ']' : '-')).join(' ') + ')');
  // ---- 2c
  const c = await pg.evaluate(() => { const W = window.__glpb, ev = window.__tot.v111.ev, o = {};
    for (const r of ['normal', 'risky']) { W.route(r); W.click('huff:line'); const T = W.turns('huff')[0]; o[r] = { what: T.what, need: T.need, chgN: T.chgN, B: T.c.B, prof: ev('gbChgProf() && gbChgProf().id'), html: ev("gbRouteHtml('pre')").includes(T.what) };
      W.G('huff').nChg = T.chgN; o[r].after = ev('gbChgProf()'); }
    return o; });
  ok(c.normal.need === 5 && c.normal.chgN === 3 && c.normal.B === 15 && c.risky.need === 7 && c.risky.chgN === 2 && c.risky.B === 12 && c.normal.prof === 'huff' && c.risky.prof === 'huff' && c.normal.after === null && c.normal.html && c.risky.html,
    '2c. the route rows: Normal "' + c.normal.what + '", Risky "' + c.risky.what + '"; the reader reads with profile ' + c.normal.prof + ' until the last Charge (then ' + c.normal.after + ')');
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
