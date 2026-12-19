/* ChargeTime v307: Any% (English, Crooked Cartridge), US - the two kzn_03 Spike Top fights (charge_live/README.md v307).
 * Fixtures: fixtures/encc_ban_{a,b}.json.gz (charge_live/tools/encc_build.py): the runner's US console clips of 12-17 22:55 (a: fight 1, jump)
 * and 22:57 (b: fight 2, hammer) with the fp seed watch (gRandSeed 0x80074410): the banner's region on every distinct picture from its first
 * slide-in frame to just after it, and the watch's truth (the seed after the banner's last frame L, the coin's next tick, the Fright Jar's
 * roll tick and rolls, the tick -> picture offset D). fixtures/encc_e2e.json (charge_live/tools/encc_us/encc_e2e.py): the US emulator
 * (debug core) end to end, 8 seeds a fight: the banner's frames read off the debug log, the plan, the second run pressing the final A on
 * the planned tick, its rolls and the enemies left.
 *  1. pure: the US banner (23 glyphs, 13 / 17 / 21 on the slide-in, 40 frames), the read on both clips (one seed; the carry lands on the
 *     watch's rolls at the runner's own A; the runner's presses fail as the clips show: fight 1 the Spike Top stays (80), fight 2 one Spike
 *     Top stays (89)); the coin phases; the plan on the true state.
 *  2. the emulator: the model (from the logged banner) plans the same tick, its states hold the emulator's rolls, and every enemy fled 16 / 16.
 *  3. the page: a clip's pictures through the category's capture path -> the seed, the states, the plan line and the beeps; the route column;
 *     the log's category; the panel's height; Any% (No ACE) and Glitchless never run it; the category switch.
 * usage: node test_v307_en_cc.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), ECM = require(path.join(H, 'charge_live', 'encc_model.js')), D = require(path.join(H, 'charge_live', 'encc_data.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const AC = n => { let a = 1, c = 0; for (let i = 0; i < n; i++) { a = Math.imul(a, 0x5D588B65) >>> 0; c = (Math.imul(c, 0x5D588B65) + 1) >>> 0; } return [a, c]; };
const L = SHK.lineOf(D.ban), TB = D.ban.tb, load = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', n))));
const PD = (() => { const sd = 0.96, o = []; let z = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); o.push([d, w]); z += w; } return o.map(([d, w]) => [d, w / z]); })();
// ---- 1. pure
ok(ECM.BAN.NG === 23 && ECM.BAN.SLIDE.join() === '13,17,21' && ECM.BAN.N === 40 && ECM.LAG === 122 && ECM.envOf('f1').D === 2 && ECM.envOf('f2').D === 3 && ECM.envOf('f1').star === 28 && ECM.envOf('f1', 'emu').star === 30,
  '1a. US constants: 23 shaking glyphs (13 / 17 / 21 sliding in), 40 frames, the rolls A + 122, console D 2 / 3, the jump\'s stars on tick 28 (emulator 30)');
ok(ECM.FIGHTS.f1.thr.join() === '60,50' && ECM.FIGHTS.f2.thr.join() === '60,60' && /jump/.test(ECM.FIGHTS.f1.what) && /hammer/.test(ECM.FIGHTS.f2.what), '1b. fight 1: Spike Top < 60 and Lava Bubble < 50 (jump); fight 2: both Spike Tops < 60 (hammer)');
const CLIP = {};
for (const c of ['a', 'b']) {
  const FX = load('encc_ban_' + c + '.json.gz'), T = FX.truth, fr = [];
  for (const p of FX.pics) { const g = un4(p.g4, FX.W * FX.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 12) fr.push({ t: p.t, pres }); }
  const C = ECM.chainOf(fr, TB), cons = ECM.anchorCons(C, AC), hits = kscan(cons), eq = Array.from({ length: 23 }, () => [false, false]), sols = [];
  for (const h of hits) sols.push(...SHK.verify(h, C, cons.A, 0, eq, 1, 3, 4, 24, true, 2));
  ok(sols.length === 1, '1c. clip ' + c + ' (fight ' + T.fight + ', ' + T.mode + '): ' + fr.length + ' pictures at rest -> ' + C.length + ' frames, anchor ' + cons.A + ' (' + cons.nAbs + ' sure bits), ' + hits.length + ' hits -> ' + sols.map(s => hex(s.s[0]) + ' gaps ' + s.gaps.join('')).join(', '));
  if (!sols.length) continue;
  const Cf = ECM.fixFrames(C, sols[0]), seeds = ECM.seedsOf(sols, Cf), S = ECM.statesOf(seeds), x = seeds[0], fid = 'f' + T.fight, A = T.TR - ECM.LAG;
  const tr = S.find(st => { const q = ECM.table(st, fid, A, 1); return q.coins.slice(0, 3).join() === T.coins.slice(0, 3).join() && q.r1[0] === T.rolls[0] && q.r2[0] === T.rolls[1]; }), r = tr ? ECM.rollsAt(tr, fid, A) : null;
  ok(Cf[Cf.length - 1].f + x.pre === 39 && !!tr && r[0] === T.rolls[0] && r[1] === T.rolls[1], '1d. clip ' + c + ': the last frame read ' + x.F + ' (+' + x.pre + ' under the load\'s black) = frame 39; ' + S.length + ' states (coin phases x world draws in the frames not read), the watch\'s (coins ' + T.coins.slice(0, 3) + ' after L' + (tr ? ', ' + tr.ex + ' world draw' : '') + ') among them; at the runner\'s A (tick ' + A + ') its rolls ' + (r ? r.slice(0, 2) : '-') + ' = the watch\'s ' + T.rolls);
  ok(r && r[2] === 0 && (T.fight === 1 ? r[0] >= 60 && r[1] < 50 : (r[0] >= 60) !== (r[1] >= 60)), '1e. clip ' + c + ': the press failed as on the clip (' + (T.fight === 1 ? 'the Spike Top stayed, the Lava Bubble fled' : 'one Spike Top stayed') + ')');
  // the coin phases the gaps leave, and the plan on the true state
  const sum = S.reduce((a, s) => a + s.w, 0), trW = tr ? tr.w / sum : 0, from = ECM.FIGHTS[fid].menu + ECM.FIGHTS[fid].menuMin, Tt = ECM.table(tr, fid, from, 1800), P = ECM.plan(Array.from(Tt.ok), from, from, PD, {});
  ok(P && P.raw === 1 && ECM.rollsAt(tr, fid, P.A)[2] === 1, '1f. clip ' + c + ': the true state\'s weight ' + trW.toFixed(3) + ' of ' + S.length + '; its plan: A tick ' + P.A + ' (' + ((P.A - A) / 30).toFixed(1) + ' s after the runner\'s), window ' + P.win.join('-') + ', p ' + P.p.toFixed(2) + ', rolls ' + ECM.rollsAt(tr, fid, P.A).slice(0, 2));
  // every phase: the plan over all of them (no coin read)
  const TT = S.map(st => ECM.table(st, fid, from, 1800)), Pa = ECM.plan(ECM.chances(S, TT), from, from, PD, {});
  ok(Pa && ECM.rollsAt(tr, fid, Pa.A)[2] === 1, '1g. clip ' + c + ': planned over every coin phase (no coin read): A tick ' + Pa.A + ' (wait ' + (Pa.wait / 30).toFixed(1) + ' s), p ' + Pa.p.toFixed(2) + ', raw ' + Pa.raw.toFixed(2) + '; the true state flees there');
  // the coin read weighs: the true coin ticks as spin starts (the picture = tick + D)
  const E = []; for (const t of T.coins) E.push({ f: t + T.D, d: true, c: 0.9 }); ECM.weigh(S, TT, E, fid);
  const Pc = ECM.plan(ECM.chances(S, TT), from, from, PD, {}), W2 = S.reduce((a, s) => a + s.w, 0), qc = ECM.rollsAt(tr, fid, Pc.A);
  ok(Pc.p >= 0.9 && qc[2] === 1 && Pc.wait <= Pa.wait + 2, '1h. clip ' + c + ': with the battle coin\'s ' + E.length + ' spin starts (at tick + D) the plan moves to tick ' + Pc.A + ' (wait ' + (Pc.wait / 30).toFixed(1) + ' s, p ' + Pc.p.toFixed(2) + '); the true state (' + (tr.w / W2).toFixed(2) + ' of the weight) flees there (' + qc.slice(0, 2) + ')');
  CLIP[c] = { FX, sols };
}
{ const p = new Float64Array(200); for (let i = 50; i < 53; i++) p[i] = 1; for (let i = 160; i < 170; i++) p[i] = 1; const P = ECM.plan(p, 0, 0, PD, {}), P2 = ECM.plan(p, 0, 0, PD, { aim: 0.5 });
  ok(P.A >= 160 && P.A < 170 && P.aimed && P2.A >= 50 && P2.A < 53, '1i. the plan prefers the wide window at aim 0.9 (' + P.A + ', p ' + P.p.toFixed(2) + ') and takes the 3-frame one at 0.5 (a better frame within 3 s waits: 160 is 3.7 s on) (' + P2.A + ', p ' + P2.p.toFixed(2) + ')'); }
// ---- 2. the emulator end to end
{ const E2 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'encc_e2e.json'), 'utf8')); let same = 0, held = 0, fled = 0;
  for (const r of E2) {
    const C = r.chain.map((c, j) => ({ f: c.f, j, list: [] })), sol = { s: r.chain.map(c => parseInt(c.s, 16) >>> 0), gaps: r.gaps }, S = ECM.statesOf(ECM.seedsOf([sol], C)), from = r.earliest;
    const TT = S.map(x => ECM.table(x, r.fight, from, 1800, { env: 'emu' })), P = ECM.plan(ECM.chances(S, TT), from, from, PD, { aim: 0.9 });
    if (P.A === r.A) same++; if (S.some(x => { const q = ECM.rollsAt(x, r.fight, r.A, { env: 'emu' }); return q[0] === r.rolls[0] && q[1] === r.rolls[1]; })) held++; if (r.allFled && r.rollT === r.A + ECM.LAG) fled++;
  }
  ok(E2.length >= 16 && same === E2.length && held === E2.length && fled === E2.length, '2. the US emulator, ' + E2.length + ' runs (8 seeds a fight): the plan again on ' + same + ', the emulator\'s rolls among the states on ' + held + ', the rolls on A + 122 and every enemy fled on ' + fled + ' (' + E2.map(r => r.fight + ':' + r.seed.slice(0, 4) + ' ' + r.rolls).join(', ') + ')');
}
// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async cat => { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(c => { try { localStorage.clear(); localStorage.setItem('chargetime-category', c); } catch (e) {} }, cat); await pg.goto('file://' + page); await pg.waitForTimeout(1500); return pg; };
  const FX = load('encc_ban_b.json.gz'), T = FX.truth;
  { const pg = await open('any-en-cc');
    const h0 = await pg.evaluate(() => document.getElementById('ec-panel').offsetHeight);
    const r = await pg.evaluate(async ([FX, D]) => {
      const T = window.__tot, S = window.__shk, E = window.__ec; T.v111.ev('EC.step = 2'); E.reset('test');
      const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); const b = { x: X / 1280, y: Y / 720, w: W / 1280, h: Hh / 720 }; /* v320: at the console capture px the clip had them (v307 painted through shkBox, the render map the page read back: it hid that the page looked 26 px left of the banner) */ x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
      const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), [rx, ry, rw, rh] = D.region, P = 16, W = rw + 2 * P, Hh = rh + 2 * P, T0 = performance.now() + 50, v0 = FX.pics[0].v;
      const feed = v => { T.V.src = c; E.frame(T0 + (v - v0) * 1000 / 60, true); T.V.src = null; };
      for (const f of FX.pics) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); const r = b64(f.g4), v = new Uint8Array(W * Hh); for (let i = 0; i < W * Hh; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } paint(v, W, Hh, rx - P, ry - P, W, Hh); feed(f.v); await new Promise(z => setTimeout(z, 5)); }
      for (let k = 0; k < 4; k++) { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); feed(FX.pics[FX.pics.length - 1].v + 2 * (k + 1)); }
      for (let j = 0; j < 240 && !['planned', 'failed'].includes(E.E().st); j++) await new Promise(z => setTimeout(z, 250));
      const e = E.E(), log = T.v106.SLOG.filter(q => /^ec/.test(q.ev)), cands = log.find(q => q.ev === 'ecCands') || {};
      return { st: e.st, step: e.step, plan: e.plan && { A: e.plan.A, p: e.plan.p, beeped: e.plan.beeped, fight: e.plan.fight }, planText: document.getElementById('ec-plan').textContent, badge: E.badge(), seeds: cands.seeds, pre: cands.pre, n: e.states ? e.states.length : 0,
        rows: [...document.querySelectorAll('#ec-route li')].map(q => q.textContent), cats: [...new Set(log.map(q => q.cat))], evs: log.map(q => q.ev), beeps: T.v106.st().series ? 1 : 0, ver: T.VERSION };
    }, [FX, D.ban]);
    ok(+String(r.ver).slice(1) >= 307 && r.st === 'planned' && r.plan && r.plan.fight === 'f2' && r.n >= 1 && r.pre === 1, '3a. page (any-en-cc, fight 2 on clip b): read -> ' + r.seeds + ', ' + r.n + ' coin phases, the last frame +' + r.pre + '; ' + r.planText + ' (badge ' + r.badge.text + ')');
    // the read's seed after its last frame, carried one frame (pre 1) with the true coin phase, is the watch's seed after L
    { const s = r.seeds && parseInt(r.seeds[0], 16); let ok1 = false; if (s != null) { const st = { s, nc: T.nc + 1, pre: 1, ex: 1 }, q = ECM.rollsAt(st, 'f2', T.TR - ECM.LAG); ok1 = q[0] === T.rolls[0] && q[1] === T.rolls[1]; }
      ok(ok1, '3b. page: the seed it read carries to the watch\'s rolls ' + T.rolls + ' at the runner\'s A'); }
    ok(r.plan && r.plan.beeped && /^A at \+[\d.]+ s after the banner: all flee ~\d+% \(\d+-frame window\)/.test(r.planText), '3c. page: the plan line and the beeps (' + (r.plan && r.plan.beeped) + ')');
    ok(r.rows.length === 6 && /1\. Kolorado: Yeowch \(kzn_02\)/.test(r.rows[0]) && /2\. Fight 1: top-left Spike Top: jump First Strike → T1 Fright Jar/.test(r.rows[2]) && /3\. Fight 2: top-right Spike Top: hammer First Strike → T1 Fright Jar/.test(r.rows[4]) && /read ✓|A at/.test(r.rows[5]), '3d. the route column: ' + r.rows.join(' | '));
    ok(r.cats.length === 1 && r.cats[0] === 'any-en-cc' && ['ecSeen', 'ecFrames', 'ecSearch', 'ecCands', 'ecTable', 'ecPlan', 'ecBeep'].every(k => r.evs.includes(k)), '3e. the log: every ec event carries category any-en-cc (' + [...new Set(r.evs)].join(' ') + ')');
    const h1 = await pg.evaluate(() => document.getElementById('ec-panel').offsetHeight);
    ok(h0 === h1 && h0 > 0, '3f. the panel keeps its height (' + h0 + ' -> ' + h1 + ' px): nothing moves the page');
    const rc = await pg.evaluate(() => { document.querySelector('#ec-route .echead[data-ec="1"]').click(); return [window.__ec.E().st, window.__ec.E().step]; });
    ok(rc[0] === 'watch' && rc[1] === 1, '3g. clicking fight 1 watches for its banner (' + rc + ')');
    await pg.close(); }
  for (const cat of ['any-noace', 'glitchless']) { const pg = await open(cat);
    const r = await pg.evaluate(() => { const T = window.__tot; return { ec: T.v111.ev('EC_ON'), gl: T.v111.ev('GL_ON'), st: window.__ec.E().st, cls: document.body.className, panel: getComputedStyle(document.getElementById('ec-panel')).display, side: getComputedStyle(document.getElementById('ec-side')).display }; });
    ok(!r.ec && r.st === 'off' && !/cat-ec/.test(r.cls) && r.panel === 'none' && r.side === 'none' && r.gl === (cat === 'glitchless'), '3h. ' + cat + ': Any% English CC off (EC_ON ' + r.ec + ', ' + r.st + ', GL_ON ' + r.gl + '), its panel and column hidden');
    const r2 = await pg.evaluate(() => { const c = document.getElementById('s-cat'), was = c.value; c.value = 'any-en-cc'; c.dispatchEvent(new Event('change')); const a = [window.__tot.v111.ev('EC_ON'), document.body.classList.contains('cat-ec'), getComputedStyle(document.getElementById('ec-panel')).display];
      c.value = was; c.dispatchEvent(new Event('change')); return a.concat([window.__tot.v111.ev('EC_ON'), document.body.classList.contains('cat-ec')]); });
    ok(r2[0] === true && r2[1] && r2[2] === 'block' && r2[3] === false && !r2[4], '3i. ' + cat + ': switching to Any% English CC and back (' + r2.join(' ') + ')');
    await pg.close(); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
