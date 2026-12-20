/* ChargeTime v321: Any% (English, Crooked Cartridge), the runner's two v320 runs 12-19 08:35 and 08:39 (charge_live/README.md v321).
 * Fixtures (charge_live/tools/encc_fixture_0835_0839.py): fixtures/encc_ban_e.json.gz (08:35 fight 1, no watch: the fail), encc_ban_f.json.gz
 * (08:39 fight 1: the make), encc_ban_g.json.gz (08:39 fight 2: the fail); each the banner's pictures, the truth (the watch, or 08:35's video and
 * coin), the log's coin spin starts and plans.
 *  1. the reads = the logs (and the watch); frame 39 not read draws 1 + two frames' world draws (the true states keep weight).
 *  2. 08:35 fight 1: the coin pins phase 44 (D 2); 226 and 290 flee on it; the video's press (9 s after the beeps, ticks 494 / 496) gives the
 *     outcome the clip shows (the Spike Top stayed).
 *  3. 08:39 fight 2: v320's coin weighing (D 3) plans ticks that fail on the true state (256: 68, 43); v321 (after a make D0 0, D fitted with
 *     the phase) keeps the true states weighted and every plan flees on them; 08:39 fight 1 still plans onto the truth.
 *  4. the page (performance.now pinned to the clip's clock): each run's banner, then its logged coin starts: no move closer than
 *     MOVE_LEAD_MS, the first beep FIRST_LEAD_MS ahead, the last plan flees on the true state; the strip draws, the panel keeps its height;
 *     clicking Kolorado's row starts the attempt over at row 1.
 * usage: node test_v321_encc_runs.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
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
const eq = () => Array.from({ length: 23 }, () => [false, false]);
function read(FX, fid) {
  const fr = []; for (const p of FX.pics) { const g = un4(p.g4, FX.W * FX.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 12) fr.push({ t: p.t, pres }); }
  const C = ECM.chainOf(fr, TB), cons = ECM.anchorCons(C, AC), sols = []; for (const h of kscan(cons)) sols.push(...SHK.verify(h, C, cons.A, 0, eq(), 1, 16, 4, 24, true, 2));
  const Cf = sols.length ? ECM.fixFrames(C, sols[0]) : null, seeds = sols.length ? ECM.seedsOf(sols, Cf) : [], S = ECM.statesOf(seeds), from = ECM.FIGHTS[fid].menu + ECM.FIGHTS[fid].menuMin;
  return { sols, seeds, S, from, TT: S.map(x => ECM.table(x, fid, from, 1800)) };
}
const evOf = T => T.coin.filter(e => e[1] >= 0).map(([t, d]) => ({ f: (t - T.tL) / T.rate - 5.2, d: !!d, c: 0.95 }));
const isTrue = (T, x) => (T.alts || [{ nc: T.nc, ex: T.ex }]).some(a => x.nc === a.nc && x.ex === a.ex);
const R = {};
// ---- 1. the reads
for (const [f, fid] of [['e', 'f1'], ['f', 'f1'], ['g', 'f2']]) {
  const FX = load('encc_ban_' + f + '.json.gz'), T = FX.truth, r = read(FX, fid), x = r.seeds[0] || {}, want = T.s39 || T.s38, tw = r.S.filter(s => isTrue(T, s)).reduce((a, s) => a + s.w0, 0) / r.S.reduce((a, s) => a + s.w0, 0);
  ok(r.sols.length === 1 && hex(x.s) === want && x.F === T.F && x.pre === T.pre && r.S.some(s => isTrue(T, s)), '1' + f + '. ' + FX.clip + ': one seed, after frame ' + x.F + ' ' + (x.s != null ? hex(x.s) : '-') + ' = the log' + (T.s38 ? ' and the watch' : '') + ' (' + want + '); ' + r.S.length + ' states, the true one(s) on the list with ' + (100 * tw).toFixed(1) + '% of the prior' + (x.wx ? ' (frame 39: ' + x.wx.filter(q => q[1] >= 0.5).map(q => q[0]) + ' world draws most likely)' : ''));
  R[f] = Object.assign(r, { FX, T, fid });
}
// ---- 2. 08:35 fight 1
{ const r = R.e, T = r.T, E = evOf(T), fits = [];
  for (let nc = 1; nc <= 48; nc++) { const tb = ECM.table({ s: r.seeds[0].s, nc, pre: 0, ex: 0 }, 'f1', 200, 1); for (let Dd = -1; Dd <= 6; Dd++) if (E.every(e => { const near = tb.coins.some(c => Math.abs(c + Dd - e.f) <= 1.5); return e.d ? near : !near; })) { fits.push(nc); break; } }
  const x = { s: r.seeds[0].s, nc: 44, pre: 0, ex: 0 }, W = ECM.weighD(r.S, r.TT, E, 'f1'), q = A => ECM.rollsAt(x, 'f1', A), o = T.pressA.map(q);
  ok(fits.join() === '44' && W.D === 2 && q(226)[2] === 1 && q(290)[2] === 1, '2a. 08:35 fight 1: the coin\'s 4 read starts fit phase 44 only (D fitted ' + W.D + ', ' + (W.Dhat != null ? W.Dhat.toFixed(2) : '-') + '); both of the page\'s plans flee on it: 290 ' + q(290).slice(0, 2) + ', 226 ' + q(226).slice(0, 2));
  ok(o.every(r2 => r2[0] >= 60 && r2[1] < 50), '2b. 08:35 fight 1: the press 9.1 s after the last beep (the video: beeps 50.74 / 51.25 / 51.74 s, the target box closing on picture 3654), ticks ' + T.pressA + ' -> ' + o.map(r2 => r2.slice(0, 2)).join(' / ') + ': the Spike Top stays, the Lava Bubble flees, as on the clip'); }
// ---- 3. 08:39: v320's weighing vs v321's
for (const f of ['g', 'f']) {
  const r = R[f], T = r.T, E = evOf(T), tr = r.S.filter(s => isTrue(T, s)), lines = [];
  let allNew = true, oldFail = 0, minW = 1;
  for (let k = 3; k <= E.length; k++) {
    const Ek = E.slice(0, k);
    ECM.weigh(r.S, r.TT, Ek, r.fid); const Po = ECM.plan(ECM.chances(r.S, r.TT), r.from, r.from, PD, { aim: 0.95 }); if (!tr.every(s => ECM.rollsAt(s, r.fid, Po.A)[2])) oldFail++;
    const make = r.fid === 'f2' && r.seeds[0].floor >= 2, W = ECM.weighD(r.S, r.TT, Ek, r.fid, { D0: ECM.envOf(make ? 'f2make' : r.fid).D }), sum = r.S.reduce((a, s) => a + s.w, 0), tw = tr.reduce((a, s) => a + s.w, 0) / sum;
    const Pn = ECM.plan(ECM.chances(r.S, r.TT), r.from, r.from, PD, { aim: 0.95, dsp: make ? ECM.DSP2 : ECM.DSP }), okN = tr.every(s => ECM.rollsAt(s, r.fid, Pn.A)[2] === 1);
    allNew = allNew && okN; minW = Math.min(minW, tw); lines.push(k + ': v320 ' + Po.A + ' / v321 ' + Pn.A + ' (D ' + W.D + ', true ' + (100 * tw).toFixed(0) + '%)' + (okN ? '' : ' FAILS'));
  }
  const bad = r.fid === 'f2' ? tr.map(s => ECM.rollsAt(s, 'f2', 256)) : null;
  if (f === 'g') ok(allNew && oldFail > 0 && minW >= 0.2 && bad.every(q => q[0] === 68 && q[1] === 43), '3a. 08:39 fight 2 (after fight 1\'s make): the logged 256 gives the true states ' + bad[0].slice(0, 2) + ' (a fail even on time; the press came 3-4 late: 61, 22); by coin starts ' + lines.join('; ') + '; v320 fails on ' + oldFail);
  else ok(allNew, '3b. 08:39 fight 1: every v321 plan flees on the true state (' + lines.join('; ') + ')');
}
// ---- 4. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  for (const f of ['e', 'g']) {
    const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'any-en-cc'); localStorage.setItem('tot-ec-aim', '0.9'); } catch (e) {}     /* the runner's Aim (90 %: the logs' first plans) */
      const real = performance.now.bind(performance); window.__VT = null; performance.now = () => (window.__VT != null ? window.__VT : real()); });
    await pg.goto('file://' + page); await pg.waitForTimeout(1500);
    const h0 = await pg.evaluate(() => document.getElementById('ec-panel').offsetHeight);
    const r = await pg.evaluate(async ([FX, ban, step]) => {
      const T = window.__tot, E = window.__ec, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), unp = (g4, n) => { const r = b64(g4), v = new Uint8Array(n); for (let i = 0; i < n; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } return v; };
      const paint = (vals, w, h, X, Y) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); x.drawImage(tc, X, Y); };
      const feed = t => { window.__VT = t; T.V.src = c; E.frame(t, true); T.V.src = null; }, black = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); }, wait = ms => new Promise(z => setTimeout(z, ms));
      if (step === 2) T.v111.ev('EC.step = 2'); E.reset('test');
      const [rx, ry] = ban.region, P = 16, T0 = 100000, v0 = FX.pics[0].v;
      for (const p of FX.pics) { black(); paint(unp(p.g4, FX.W * FX.H), FX.W, FX.H, rx - P, ry - P); feed(T0 + (p.v - v0) * 1000 / 60); }
      let t = T0 + (FX.pics[FX.pics.length - 1].v - v0) * 1000 / 60; for (let k = 0; k < 4; k++) { black(); t += 33.4; feed(t); }
      for (let j = 0; j < 240 && !['planned', 'failed'].includes(E.E().st); j++) await wait(250);
      const tLp = E.E().tL, TR = FX.truth, F = TR.rate, ev = TR.coin.map(([lt, d]) => ({ t: tLp + (lt - TR.tL), d })), first = E.E().plan && { A: E.E().plan.A, inMs: Math.round(E.E().plan.tPress - t) };
      // the clock runs on from the read's end as the log's did (the read took the log's search time), the coin starts pushed as CPH does
      // (once their frame 9 has shown), a battle picture every 33 ms
      const tRead = tLp + (TR.plans[0].at - TR.tL); let strip = null;
      for (t = tRead; t < tRead + 20000 && E.E().st === 'planned'; t += 33.4) {
        for (const e of ev) if (!e.pushed && t >= e.t - 5.2 * F + 10 * F) { e.pushed = 1; T.v111.ev('CPH.ev.push(' + JSON.stringify({ t: e.t, b: e.t - 5.2 * F, draw: e.d === 1 ? true : e.d === 0 ? false : null, shine: null, c: 0.95 }) + ')'); }
        feed(t); if (!strip && E.strip()) strip = E.strip();
      }
      const log = T.v106.SLOG.filter(q => /^ec(Plan|Beep|PlanKept|Retime|Dfit|Pressed)/.test(q.ev));
      return { first, plans: log.filter(q => q.ev === 'ecPlan').map(q => ({ A: q.A, at: q.t, tPress: q.tPress, why: q.why, D: q.D, make: q.make, moved: q.moved })), beeps: log.filter(q => q.ev === 'ecBeep').map(q => q.inMs), kept: log.filter(q => q.ev === 'ecPlanKept').length,
        dfit: log.filter(q => q.ev === 'ecDfit').map(q => q.D + '/' + q.Dhat), retime: log.filter(q => q.ev === 'ecRetime').length, last: E.E().plan && E.E().plan.A, strip, st: E.E().st };
    }, [load('encc_ban_' + f + '.json.gz'), D.ban, f === 'g' ? 2 : 1]);
    const Rf = R[f], tr = Rf.S.filter(s => isTrue(Rf.T, s)), lastOk = r.last != null && tr.every(s => ECM.rollsAt(s, Rf.fid, r.last)[2] === 1);
    const moves = r.plans.slice(1).map((q, i) => r.beeps[i + 1]), firstLead = r.beeps[0];
    ok(r.plans.length >= 1 && firstLead >= 1500 + 1000 - 40 && moves.every(m => m >= 2500 + 1000 - 40) && lastOk, '4' + f + '. page, ' + Rf.FX.clip + ': plans ' + r.plans.map(q => q.A + (q.why === 'coin' ? '(coin)' : '')).join(' -> ') + ', beeps ' + r.beeps.join(' / ') + ' ms ahead (first >= 2.5 s, a move >= 3.5 s), ' + r.kept + ' kept, D fits ' + (r.dfit.join(' ') || '-') + ', retimed ' + r.retime + '; the last plan ' + r.last + ' flees on the true state(s)' + (f === 'g' ? ' (after a make: D0 ' + (r.plans[0] && r.plans[0].D) + ')' : ''));
    const h1 = await pg.evaluate(() => document.getElementById('ec-panel').offsetHeight);
    ok(r.strip && r.strip.A != null && (r.strip.gh ? r.strip.n >= 30 : r.strip.n === 121) && h0 === h1,     /* v334: the scrolling time box (gh) shows the Zoom's span */ '4' + f + 's. the strip drew the plan (' + JSON.stringify(r.strip) + '); the panel ' + h0 + ' -> ' + h1 + ' px');
    if (f === 'e') {
      const k = await pg.evaluate(() => { const E = window.__ec; window.__tot.v111.ev('EC.step = 2'); document.querySelector('#ec-route .echead[data-ec="0"]').click();
        const li = [...document.querySelectorAll('#ec-route li')]; return { st: E.kol().st, step: E.E().step, est: E.E().st, row: li[1].textContent, on: li[0].classList.contains('on'), cur: getComputedStyle(li[1]).cursor }; });
      ok(k.st === 'watch' && k.step === 1 && k.est === 'watch' && /again \(clicked/.test(k.row) && k.on && k.cur === 'pointer', '4k. clicking 1. Kolorado (with the route on fight 2): his read cleared (' + k.st + '), the route on fight 1 (' + k.step + ', ' + k.est + '), the row "' + k.row + '", its head lit (' + k.on + '), the rows click (' + k.cur + ')');
    }
    await pg.close();
  }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
