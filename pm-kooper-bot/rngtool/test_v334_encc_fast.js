/* ChargeTime v334: Any% (English, Crooked Cartridge), the runner's v330 run 12-20 09:18 ("it comes a bit too slow ... needs this nearly
 * instantly"; "do a guitar hero style time box instead"). Fixtures (charge_live/tools/encc_fixture_0918.py, off the run's video): Kolorado's
 * line (encc_kol_h), fight 1's banner (encc_ban_h), fight 2's (encc_ban_i), with the log's reads, coin spin starts and plans.
 *  1. the model: ECM.kbit is the search kernel's bit (every boundary, 2M random); ECM.tableFast = v307's table on every state of this run and
 *     of 08:39 (byte for byte); the windows (Kolorado -> fight 1, fight 1 -> fight 2, here and on 18:29 / 08:39) give the full sweep's hits
 *     (the 2^32 kernel sweep in node workers).
 *  2. the page (performance.now pinned to the log's clock): Kolorado, fight 1, fight 2 fed as the capture showed them:
 *     a. the reads = the log's (Kolorado 13a60050; fight 1 d92b6ef8 -> 835edaa9, 192 states; fight 2 1c788b31 -> c4216694, 528 states);
 *     b. frames -> plan (the wall clock): fight 1 via Kolorado's window, fight 2 via fight 1's, under PLAN_MS; the longest task under 100 ms;
 *     c. "log clock": the page's clock held at the log's first plan while the read runs (the log's 5.5 s), then the log's coin starts: the
 *        plan series is the same on BEFORE_OUT's build (origin) as on this one;
 *     d. the time box: drawn (gh) on every battle picture, on the current plan's tick (a replan's marker there within SLIDE_MS), now
 *        moving with the clock (no jump over 0.25 tick past the ease), the beeps on it;
 *     e. every plan's first beep 1 s or more after the plan shows (v325);
 *     f. the panel and route column keep their size and place through watch / read / plan / replans / pressed / fight 2.
 *  3. no Kolorado: fight 1's sweep starts on the banner's early frames (ecEarly) and the read is the same.
 * usage: TOT_OUT=<build> [BEFORE_OUT=<origin build>] [PAGE_ONLY=1] node test_v334_encc_fast.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), ECM = require(path.join(H, 'charge_live', 'encc_model.js')), D = require(path.join(H, 'charge_live', 'encc_data.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0'), crypto = require('crypto');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const AC = n => { let a = 1, c = 0; for (let i = 0; i < n; i++) { a = Math.imul(a, 0x5D588B65) >>> 0; c = (Math.imul(c, 0x5D588B65) + 1) >>> 0; } return [a, c]; };
const L = SHK.lineOf(D.ban), TB = D.ban.tb, load = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', n))));
const eq = () => Array.from({ length: 23 }, () => [false, false]);
const WASM = fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim();
const PLAN_MS = 400, PAGE_ONLY = !!process.env.PAGE_ONLY;     // PAGE_ONLY=1: the page checks alone (the node sweeps take a minute)
// the full 2^32 kernel sweep, in 4 node workers (as the page's)
function sweep(cons) {
  const { Worker } = require('worker_threads'), n = 4, span = 2 ** 32 / n;
  const src = `const { parentPort, workerData: d } = require('worker_threads'); const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(d.wasm, 'base64')), {}).exports;
    const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), d.A); put(K.ptrC(), d.C); put(K.ptrB(), d.B);
    const hits = []; for (let lo = d.lo; lo < d.lo + d.n; lo += 0x1000000) { const m = K.scan(lo >>> 0, 0x1000000, d.A.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } parentPort.postMessage(hits);`;
  return Promise.all(Array.from({ length: n }, (_, i) => new Promise((res, rej) => { const w = new Worker(src, { eval: true, workerData: { wasm: WASM, A: cons.abs.map(x => x.a >>> 0), C: cons.abs.map(x => x.c >>> 0), B: cons.abs.map(x => x.b), lo: i * span, n: span } });
    w.on('message', h => { res(h); w.terminate(); }); w.on('error', rej); }))).then(p => [].concat(...p).sort((a, b) => a - b));
}
function readBan(FX) {
  const fr = []; for (const p of FX.pics) { const g = un4(p.g4, FX.W * FX.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 12) fr.push({ t: p.t, pres }); }
  const C = ECM.chainOf(fr, TB); return { C, cons: ECM.anchorCons(C, AC) };
}
const solve = (hits, r) => { const out = []; for (const h of hits) out.push(...SHK.verify(h, r.C, r.cons.A, 0, eq(), 1, 16, 4, 24, true, 2)); return out; };
const tabHash = (S, fid, from, f) => { const h = crypto.createHash('sha1'); for (const x of S) { const t = f(x, fid, from, 1800); h.update(t.ok); h.update(t.r1); h.update(t.r2); h.update(t.coins.join(',')); } return h.digest('hex').slice(0, 12); };
(async () => {
  // ---- 1. the model
  if (!PAGE_ONLY) { const MG = 2621706932n, kb = u => Number((BigInt(u) * MG) >> 50n) & 1; let n = 0, bad = 0, x = 1;
    for (let k = 0; k <= 10002; k++) for (const d of [-2, -1, 0, 1]) { const u = k * 429453 + d; if (u < 0 || u > 0xffffffff) continue; n++; if (ECM.kbit(u) !== kb(u)) bad++; }
    for (let i = 0; i < 2e6; i++) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; n++; if (ECM.kbit(x) !== kb(x)) bad++; }
    ok(!bad, '1a. ECM.kbit = the kernel\'s bit (floor(u * ceil(2^50 / 429453) / 2^50) & 1) on ' + n + ' values (every k * 429453 - 2 .. + 1), ' + bad + ' differ'); }
  const R = {};
  if (!PAGE_ONLY) {
  for (const [f, fid] of [['h', 'f1'], ['i', 'f2'], ['f', 'f1'], ['g', 'f2'], ['c', 'f1'], ['d', 'f2']]) R[f] = Object.assign(readBan(load('encc_ban_' + f + '.json.gz')), { fid });
  // the windows against the sweep: Kolorado -> fight 1 (09:18), fight 1 -> fight 2 (09:18, 08:39, 18:29)
  const KOL = 0x13a60050;
  const pairs = [['h', 'kolorado 13a60050', [KOL], ECM.KOL.WIN], ['i', 'carry from fight 1 (09:18)', null, 40000, 'h'], ['g', 'carry (08:39)', null, 40000, 'f'], ['d', 'carry (18:29)', null, 40000, 'c']];
  for (const [f, what, s0, win, from] of pairs) {
    const r = R[f]; let starts = s0;
    if (!starts) { const p = R[from], ph = await sweep(p.cons), ps = solve(ph, p); starts = ECM.seedsOf(ps, ECM.fixFrames(p.C, ps[0])).map(x => x.s); R[from].sweepHits = ph; }
    const t0 = Date.now(), wh = [].concat(...starts.map(s => ECM.scanWin(r.cons, s, win + 80 * (r.cons.A + 1), 64))), tw = Date.now() - t0;
    const t1 = Date.now(), sh = r.sweepHits || await sweep(r.cons), ts = Date.now() - t1; r.sweepHits = sh;
    const ws = solve(wh, r), ss = solve(sh, r), key = a => a.map(x => hex(x.s[0]) + '/' + x.gaps.join(',')).join(' ');
    ok(wh.length && wh.join() === sh.join() && key(ws) === key(ss) && ss.length === 1, '1b. ' + f + ' (' + what + '): the window\'s hits ' + wh.map(hex) + ' (' + tw + ' ms) = the 2^32 sweep\'s ' + sh.map(hex) + ' (' + ts + ' ms, 4 workers); the solution ' + key(ss).slice(0, 60) + '…');
    r.sols = ss;
  }
  { const want = { h: ['d92b6ef8', '835edaa9', 192], i: ['1c788b31', 'c4216694', 528] }, lines = []; let good = true;
    for (const f of ['h', 'i', 'f', 'g']) { const r = R[f]; if (!r.sols) r.sols = solve(r.sweepHits || await sweep(r.cons), r); const seeds = ECM.seedsOf(r.sols, ECM.fixFrames(r.C, r.sols[0])), S = ECM.statesOf(seeds), from = ECM.FIGHTS[r.fid].menu + ECM.FIGHTS[r.fid].menuMin;
      const ta = Date.now(), h1 = tabHash(S, r.fid, from, ECM.tableRef), tr = Date.now() - ta, tb = Date.now(), h2 = tabHash(S, r.fid, from, ECM.tableFast), tf = Date.now() - tb;
      if (want[f]) good = good && hex(r.sols[0].s[0]) === want[f][0] && hex(seeds[0].s) === want[f][1] && S.length === want[f][2];
      good = good && h1 === h2; lines.push(f + ': ' + hex(seeds[0].s) + ' ' + S.length + ' states, tables ' + h1 + ' / ' + h2 + ' (' + tr + ' -> ' + tf + ' ms)'); R[f].S = S; R[f].from = from; }
    ok(good, '1c. the reads = the 09:18 log (fight 1 d92b6ef8 -> 835edaa9, 192 states; fight 2 1c788b31 -> c4216694, 528); ECM.tableFast = v307\'s table byte for byte: ' + lines.join('; ')); }
  }
  // ---- 2. the page
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const before = process.env.BEFORE_OUT ? path.join(process.env.BEFORE_OUT, 'timeout_timer_standalone.html') : null;
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const FXK = load('encc_kol_h.json.gz'), FXH = load('encc_ban_h.json.gz'), FXI = load('encc_ban_i.json.gz'), ENV = FXH.env;     // the log's settings and press record
  async function run(file, mode, opt) {
    opt = opt || {}; const pg = await br.newPage({ viewport: { width: 1400, height: 1000 } }), my = []; pg.on('pageerror', e => { my.push(String(e)); errs.push(String(e)); });
    await pg.addInitScript(([S, P]) => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'any-en-cc'); localStorage.setItem('tot-ec-aim', '0.9'); localStorage.setItem('tot-settings', JSON.stringify(S)); localStorage.setItem('tot-presses', JSON.stringify(P)); } catch (e) {}
      const real = performance.now.bind(performance); window.__RT = real; window.__VT = null; performance.now = () => (window.__VT != null ? window.__VT : real());
      window.__LT = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__LT.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} }, [ENV.settings, ENV.presses || []]);
    await pg.goto('file://' + file); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async ([KF, HF, IF, ban, mode, opt]) => {
      const T = window.__tot, E = window.__ec, RT = window.__RT, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), unp = (g4, n) => { const r = b64(g4), v = new Uint8Array(n); for (let i = 0; i < n; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } return v; };
      const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(tc, X, Y, W, Hh); };
      const wait = ms => new Promise(z => setTimeout(z, ms)), black = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); };
      let task = 0, slow = []; const feed = t => { window.__VT = t; T.V.src = c; const a = RT(), st0 = E.E().st; E.frame(t, true); const d = RT() - a; task = Math.max(task, d); if (d > 30) slow.push(Math.round(d) + ':' + st0 + '>' + E.E().st); T.V.src = null; };
      T.v111.ev('{ const o = ecSolved; ecSolved = function () { const a = window.__RT(); const r = o.apply(this, arguments); window.__solvedMs = Math.round(window.__RT() - a); return r; }; }');
      const until = async (f, ms) => { const a = RT(); while (!f() && RT() - a < ms) await wait(5); return Math.round(RT() - a); };
      const box = () => { const q = id => { const e = document.getElementById(id); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => Math.round(v * 10) / 10).join(','); };
        return ['ec-panel', 'ec-plan', 'ec-strip', 'ec-status', 'ec-result', 'ec-side', 'ec-route'].map(q).join(' | ') + ' | after ' + (document.getElementById('ec-panel').nextElementSibling.getBoundingClientRect().y); };
      const out = { boxes: [], fights: {}, kol: null }, snap = w => out.boxes.push([w, box()]);
      E.reset('test'); snap('watch');
      if (!opt.noKol) {     // Kolorado's line
        const [kx, ky, kw, kh] = KF.region, v0 = 1510;
        for (const p of KF.pics) { black(); paint(unp(p.g4, KF.W * KF.H), KF.W, KF.H, kx, ky, kw, kh); feed(KF.truth.seen + (p.v - v0) * 1000 / 60); await wait(3); }
        let t = KF.truth.seen + (KF.pics[KF.pics.length - 1].v - v0) * 1000 / 60; for (let k = 0; k < 8; k++) { black(); t += 33.4; feed(t); }
        const ms = await until(() => ['read', 'failed'].includes(E.kol().st), 90000);
        out.kol = { st: E.kol().st, seed: E.kol().seed, ms, ev: T.v106.SLOG.filter(q => /^ecKol/.test(q.ev)).map(q => q.ev) };
      }
      const [rx, ry, rw, rh] = ban.region, P = 16, W = rw + 2 * P, Hh = rh + 2 * P;
      for (const [name, FX, v0] of [['f1', HF, 2285], ['f2', IF, 4083]]) {
        const TR = FX.truth, n0 = T.v106.SLOG.length; task = 0; slow = []; window.__LT.length = 0; window.__solvedMs = null;
        if (name === 'f2' && !['pressed', 'watch'].includes(E.E().st)) break;
        for (const p of FX.pics) { black(); paint(unp(p.g4, W * Hh), W, Hh, rx - P, ry - P, W, Hh); feed(TR.seen + (p.v - v0) * 1000 / 60); if (p.v === v0 + 10) snap(name + ' reading'); await wait(2); }
        let t = TR.seen + (FX.pics[FX.pics.length - 1].v - v0) * 1000 / 60, a = 0;
        for (let k = 0; k < 4; k++) { black(); t += 33.4; feed(t); if (E.E().st === 'search' && !a) a = RT(); }
        if (mode === 'log') window.__VT = TR.plans[0].at;     // the log's clock: the plan as the log made it, 5.5 s on
        snap(name + ' search');
        const ms = await until(() => ['planned', 'failed'].includes(E.E().st), 120000), frToPlan = Math.round(RT() - a);
        await wait(30);
        const f = out.fights[name] = { st: E.E().st, frToPlan, ms, task: Math.round(task), slowRead: slow.slice(), solved: window.__solvedMs, lt: window.__LT.slice() };
        if (f.st !== 'planned') break;
        snap(name + ' planned');
        // the battle: a picture every 33.4 ms of the page's clock, the log's coin starts pushed as CPH did (about 655 ms after the spin start)
        const ev = TR.coin.map(([et, d]) => ({ t: et, d })); let tt = window.__VT; const samp = [];
        for (let k = 0; k < 2400 && E.E().st === 'planned'; k++) {
          tt += 33.4375; for (const e of ev) if (!e.pushed && tt >= e.t + 655) { e.pushed = 1; T.v111.ev('CPH.ev.push(' + JSON.stringify({ t: e.t, b: e.t - 5.2 * 33.4375, draw: e.d === 1 ? true : e.d === 0 ? false : null, shine: null, c: 0.95 }) + ')'); }
          black(); feed(tt); const s = E.strip(), Pn = E.E().plan;
          if (s) samp.push({ t: tt, gh: !!s.gh, A: s.A, Ash: s.Ashown, tick: s.tick, raw: s.raw, corr: s.corr, xA: s.xA, nowX: s.nowX, beeps: s.beeps ? s.beeps.length : 0, ahead: s.ahead, plan: Pn && Pn.A, tPress: Pn && Pn.tPress, rate: Pn && Pn.rate });
          if (k % 60 === 0) { await wait(0); if (k === 120) snap(name + ' battle'); }
        }
        snap(name + ' ' + E.E().st); f.slowBattle = slow.slice(f.slowRead.length);
        f.samp = samp; f.log = T.v106.SLOG.slice(n0).filter(q => /^ec/.test(q.ev));
      }
      // the off switch (v321's strip) and back
      window.__ecGH = false; E.show(); const off = { h: document.getElementById('ec-strip').getBoundingClientRect().height, gh: !!(E.strip() && E.strip().gh) }; window.__ecGH = true; E.show();
      out.off = off; out.ver = T.VERSION; return out;
    }, [FXK, FXH, FXI, D.ban, mode, opt]);
    await pg.close(); r.errs = my; return r;
  }
  const after = await run(page, 'fast'), K = after.kol || {}, F1 = after.fights.f1 || {}, F2 = after.fights.f2 || {};
  const ev = (f, k) => (f.log || []).filter(q => q.ev === k), lastOf = (f, k) => ev(f, k).pop() || {};
  // 2a. the reads
  { const s1 = lastOf(F1, 'ecSearch'), c1 = lastOf(F1, 'ecCands'), s2 = lastOf(F2, 'ecSearch'), c2 = lastOf(F2, 'ecCands');
    ok(K.st === 'read' && hex(K.seed) === '13a60050' && (s1.first || [])[0] === 'd92b6ef8' && (c1.seeds || [])[0] === '835edaa9' && c1.states === 192 && c1.F === 38 && c1.pre === 1 && (s2.first || [])[0] === '1c788b31' && (c2.seeds || [])[0] === 'c4216694' && c2.states === 528,
      '2a. ' + after.ver + ' page: Kolorado ' + (K.seed != null ? hex(K.seed) : '-') + ' (' + (K.ev || []).join(' ') + '), fight 1 ' + (s1.first || []) + ' -> ' + c1.seeds + ' ' + c1.states + ' states (via ' + s1.via + '), fight 2 ' + (s2.first || []) + ' -> ' + c2.seeds + ' ' + c2.states + ' states (via ' + s2.via + ') = the log'); }
  // 2b. frames -> plan
  { const f1 = lastOf(F1, 'ecFast'), f2 = lastOf(F2, 'ecFast');
    ok(lastOf(F1, 'ecSearch').via === 'kolorado' && lastOf(F2, 'ecSearch').via === 'carry' && F1.frToPlan < PLAN_MS && F2.frToPlan < PLAN_MS && Math.max(F1.task || 0, F2.task || 0) < 100 && Math.max(F1.solved || 0, F2.solved || 0) < 100,
      '2b. frames -> plan (wall clock): Kolorado ' + K.ms + ' ms (his sweep; the log 5146), fight 1 ' + F1.frToPlan + ' ms (window from Kolorado: ' + f1.seeds + ' seeds, ' + f1.hits + ' hit, ' + f1.ms + ' ms; the log 5530 + 40), fight 2 ' + F2.frToPlan + ' ms (window from fight 1: ' + f2.seeds + ' seeds, ' + f2.hits + ' hit, ' + f2.ms + ' ms; the log 5205 + 63); the longest picture task ' + Math.max(F1.task || 0, F2.task || 0) + ' ms (' + [].concat(F1.slowRead || [], F2.slowRead || [], F1.slowBattle || [], F2.slowBattle || []).join(' ') + '), the seeds -> plan task ' + F1.solved + ' / ' + F2.solved + ' ms'); }
  // 2d. the time box
  for (const [name, f] of [['fight 1', F1], ['fight 2', F2]]) {
    const S = f.samp || []; let jump = 0, notGh = 0, lag = 0, slide = 0, prev = null, lastA = null, at = null;
    for (const s of S) { if (!s.gh) notGh++;
      if (prev && prev.rate === s.rate) { const d = (s.tick - prev.tick) - (s.t - prev.t) / s.rate; if (Math.abs(d) > 6 * Math.min(0.1, (s.t - prev.t) / 1000) + 0.02) jump++; }     // the shown now: the clock, a change eased in at 6 ticks a second
      if (s.A !== s.plan) lag++;
      if (s.plan !== lastA) { lastA = s.plan; at = s.t; } else if (s.t - at > 260 && Math.abs(s.Ash - s.A) > 1e-6) slide++;
      prev = s; }
    const plans = ev(f, 'ecPlan').map(q => q.A), shown = [...new Set(S.map(s => s.A))];
    ok(S.length > 50 && !notGh && !jump && !lag && !slide && shown.join() === plans.join() && S.some(s => s.beeps >= 3),
      '2d. ' + name + ': the time box on ' + S.length + ' battle pictures (gh ' + (S.length - notGh) + '), on the plan\'s tick ' + (S.length - lag) + '/' + S.length + ', marker settled within 250 ms (' + slide + ' late), now never jumped (' + jump + '); plans ' + plans.join(' -> ') + ', shown ' + shown.join(' -> ') + ', the beeps marked: ' + Math.max(0, ...S.map(s => s.beeps)));
  }
  // 2e. the 1 s lead (v325): every plan's first beep 1 s or more after it shows
  { const rows = []; let good = true; for (const f of [F1, F2]) for (const p of ev(f, 'ecPlan')) { const b = (f.log || []).find(q => q.ev === 'ecBeep' && q.A === p.A && q.t >= p.t); const lead = b ? b.inMs - 1000 : null; rows.push(p.A + ':' + lead); if (b && b.ok && lead < 1000) good = false; }
    ok(good && rows.length >= 2, '2e. the first beep after each plan shows (ms; >= 1000): ' + rows.join(' ')); }
  // 2f. no layout shift
  { const B = after.boxes, sizes = new Set(B.map(b => b[1]));
    ok(sizes.size === 1 && B.length >= 8, '2f. the panel, its plan line, time box, status, result row and the route column: one place and size through ' + B.map(b => b[0]).join(', ') + (sizes.size === 1 ? ' (' + B[0][1].split(' | ').slice(0, 3).join(' | ') + ' …)' : ': ' + [...sizes].join(' // '))); }
  ok(after.off && after.off.h === 56 && !after.off.gh, '2g. window.__ecGH = false: v321\'s 56 px strip (' + JSON.stringify(after.off) + ')');
  // 2c. the log's clock: the same plans as origin
  { const L1 = await run(page, 'log'); let line = 'no BEFORE_OUT', same = true;
    const series = r => ['f1', 'f2'].map(k => ((r.fights[k] || {}).log || []).filter(q => q.ev === 'ecPlan').map(q => q.A + '@' + Math.round(q.tPress) + '/' + q.p).join(' -> ')).join(' | ');
    if (before) { const L0 = await run(before, 'log'); same = series(L0) === series(L1); line = 'origin (' + L0.ver + '): ' + series(L0) + (same ? ' = ' : ' != ') + L1.ver + ': ' + series(L1) + '; origin frames -> plan ' + ['f1', 'f2'].map(k => (L0.fights[k] || {}).frToPlan + ' ms').join(' / ') + ', Kolorado ' + (L0.kol || {}).ms + ' ms'; }
    else line = series(L1);
    const want = ['718', '716', '435'], got = ((L1.fights.f1 || {}).log || []).filter(q => q.ev === 'ecPlan').map(q => String(q.A));
    ok(same && L1.fights.f2 && L1.fights.f2.st === 'planned', '2c. the log\'s clock (the plan 5.5 s after the frames, as the log): ' + line + ' (the log: 718 -> 716 -> 435 | 899 -> 729 -> 599' + (got.join() === want.join() ? ', fight 1 reproduced' : '') + ')'); }
  // ---- 3. no Kolorado: the early sweep
  { const r = await run(page, 'fast', { noKol: true }), f = r.fights.f1 || {}, s = lastOf(f, 'ecSearch'), c = lastOf(f, 'ecCands'), e = lastOf(f, 'ecEarly');
    ok(s.via === 'early' && (s.first || [])[0] === 'd92b6ef8' && (c.seeds || [])[0] === '835edaa9' && c.states === 192, '3. no Kolorado: fight 1\'s sweep began on picture ' + e.pictures + ' (anchor frame ' + e.anchor + ', ' + e.nAbs + ' bits), the read ' + (s.first || []) + ' -> ' + c.seeds + ' ' + c.states + ' states (via ' + s.via + '), frames -> plan ' + f.frToPlan + ' ms (the sweep\'s rest)'); }
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
