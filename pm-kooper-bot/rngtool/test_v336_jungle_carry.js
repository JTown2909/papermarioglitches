/* ChargeTime v336: Any% (English, Crooked Cartridge) - Kolorado's jungle shout (US MSG 0x1000BC) read and carried to his "Yaaaah!!!"
 * (charge_live/README.md v336). One attempt, 12-20 09:16-09:18: the runner's two clips (page 1 09:16:00, page 2 09:16:28: fixtures/
 * encc_jun_0916.json.gz, charge_live/tools/encc_fixture_jungle.py) and the 09:18 run (its log 84bf48c3: Kolorado 13a60050 after a 5146 ms
 * search; fixtures/encc_kol_h.json.gz, encc_ban_h.json.gz from v334).
 *  1. pure: each page read off its pictures (ECM.junLook / junFit / junBits), the 2^32 search on its anchor frame (the shake kernel), the
 *     hits chained through every frame: one seed each = v333's fits (page 1 3407d42e .. 4213e738, page 2 ff973594 .. 47784c73).
 *  2. pure: the carries: page 1's end -> page 2's first frame 24836 draws (in P12WIN); page 2's end -> his "Yaaaah!!!" (the kolCheck base)
 *     2739 draws, the window (JUN.WIN) finds him alone = the log's 13a60050; from page 1's end too (31114); a seed from elsewhere finds none.
 *  3. page: the jungle pages fed as pictures -> the row reads (page 1 by the search, page 2 by page 1's window), then his line: read from the
 *     window (no 2^32 search, ecKolSearch absent) in well under the log's 5146 ms, the row "his "Yaaaah!!!" 2739 draws on ✓"; fight 1's
 *     banner then read from his seed as on v334; the route column's rows and numbers as before (the jungle row in its own list above).
 *  4. page: no jungle read -> his line searched as before (13a60050); __ecJun = false -> nothing of it runs.
 * usage: node test_v336_jungle_carry.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const ECM = require(path.join(H, 'charge_live', 'encc_model.js')), D = require(path.join(H, 'charge_live', 'encc_data.js'));
const hex = s => (s >>> 0).toString(16).padStart(8, '0'), load = n => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', n))));
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const AC = n => { let a = 1, c = 0; for (let i = 0; i < n; i++) { a = Math.imul(a, 0x5D588B65) >>> 0; c = (Math.imul(c, 0x5D588B65) + 1) >>> 0; } return [a, c]; };
const FJ = load('encc_jun_0916.json.gz'), FK = load('encc_kol_h.json.gz'), FH = load('encc_ban_h.json.gz'), TR = FJ.truth;
const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/84bf48c3-ChargeTime-v330-2026-12-20_09-18-51.json';
/* ---------- 1. each page read ---------- */
const pages = {};
for (const P of FJ.pages) {
  const F = []; for (const p of P.pics) { const r = ECM.junLook(un4(p.g4, FJ.W * FJ.H), FJ.W, FJ.H); if (!r.ok || r.page !== P.page || ECM.junSame(r, F[F.length - 1])) continue; F.push(r); }
  const fit = ECM.junFit(F.slice(0, ECM.JUN.K)), R = F.map(f => ECM.junBits(f, fit)), cons = ECM.junCons(R[0], AC), t0 = Date.now(), hits = kscan(cons), ms = Date.now() - t0;
  const fits = hits.map(h => [h, ECM.junChain(h, R)]).filter(x => x[1]);
  const want = TR['p' + P.page], known = R.reduce((a, r) => a + r.filter(b => b >= 0).length, 0);
  ok(F.length === want.frames && fits.length === 1 && hex(fits[0][0]) === want.seed0 && hex(fits[0][1].end) === want.end,
    '1. page ' + P.page + ' "' + ECM.JUN.text[P.page] + '": ' + F.length + ' frames, ' + known + ' bits (the first ' + ECM.JUN.K + ' frames\' clusters), frame 0 ' + cons.nAbs + ' bits -> ' + hits.length + ' hits (' + ms + ' ms) -> chained: ' + fits.map(x => hex(x[0]) + '..' + hex(x[1].end)).join(', '));
  pages[P.page] = { F, R, end: fits.length ? fits[0][1].end : null, cons };
}
/* ---------- 2. the carries ---------- */
const kP = FK.pics.map(p => ({ t: p.t, r: ECM.kolLook(un4(p.g4, FK.W * FK.H), FK.W, FK.H) })), KF = ECM.kolFrames(kP), kc = ECM.kolCons(KF, AC);
const p12 = ECM.scanWin(pages[2].cons, pages[1].end, ECM.JUN.P12WIN, 64).map(h => [h, ECM.junChain(h, pages[2].R)]).filter(x => x[1]);
ok(p12.length === 1 && hex(p12[0][0]) === TR.p2.seed0 && ECM.stepsTo(pages[1].end, p12[0][0], 1e5) === TR.p1to2, '2. page 1\'s end -> page 2: ' + ECM.stepsTo(pages[1].end, p12.length ? p12[0][0] : 0, 1e5) + ' draws (the runner sat ~28 s on page 1), found by P12WIN ' + ECM.JUN.P12WIN);
const win = (s, n) => { const o = []; const t0 = process.hrtime.bigint(); for (const b of ECM.scanWin(kc, s, n, 16)) { const e = ECM.kolCheck(b, KF); if (e != null) o.push([b, e]); } return { o, ms: Number(process.hrtime.bigint() - t0) / 1e6 }; };
const w2 = win(pages[2].end, ECM.JUN.WIN), d2 = w2.o.length ? ECM.stepsTo(pages[2].end, w2.o[0][0], ECM.JUN.WIN) : -1;
let logSeed = TR.kol, logMs = 5146; try { const L = JSON.parse(fs.readFileSync(LOG, 'utf8')); const e = L.events.find(q => q.ev === 'ecKolRead'), s = L.events.find(q => q.ev === 'ecKolSearch'); logSeed = e.seed; logMs = s.ms; } catch (e) { console.log('(the 09:18 log is not on this machine: its seed from the fixture)'); }
ok(w2.o.length === 1 && hex(w2.o[0][1]) === logSeed && d2 === TR.p2toKol, '2. page 2\'s end -> his "Yaaaah!!!": ' + d2 + ' draws, alone in JUN.WIN ' + ECM.JUN.WIN + ' (' + w2.ms.toFixed(1) + ' ms) -> ' + (w2.o.length ? hex(w2.o[0][1]) : '-') + ' = the 09:18 log\'s ' + logSeed + ' (its search ' + logMs + ' ms)');
const w1 = win(pages[1].end, ECM.JUN.WIN); ok(w1.o.length === 1 && hex(w1.o[0][1]) === logSeed, '2. from page 1\'s end too (' + ECM.stepsTo(pages[1].end, w1.o.length ? w1.o[0][0] : 0, 1e5) + ' draws)');
const wx = win(0x12345678, ECM.JUN.WIN), wy = win(ECM.adv(w2.o.length ? w2.o[0][0] : 0), ECM.JUN.WIN); ok(!wx.o.length && !wy.o.length, '2. a seed from elsewhere (12345678; his own base + 1) finds none in the window');
/* ---------- 3-4. the page ---------- */
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
const tpl = fs.readFileSync(path.join(H, 'page_template.html'), 'utf8'); ok(/const VERSION = 'v33[6-9]'|const VERSION = 'v3[4-9]\d'/.test(tpl), 'page VERSION v336+');
(async () => {
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  async function run(mode) {
    const pg = await br.newPage({ viewport: { width: 1400, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'any-en-cc'); localStorage.setItem('tot-ec-aim', '0.9'); } catch (e) {}
      const real = performance.now.bind(performance); window.__RT = real; window.__VT = null; performance.now = () => (window.__VT != null ? window.__VT : real()); });
    await pg.goto('file://' + page); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async ([JF, KF, HF, ban, mode]) => {
      const T = window.__tot, E = window.__ec, RT = window.__RT, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), unp = (g4, n) => { const r = b64(g4), v = new Uint8Array(n); for (let i = 0; i < n; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } return v; };
      const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(tc, X, Y, W || w, Hh || h); };
      const wait = ms => new Promise(z => setTimeout(z, ms)), black = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); };
      let task = 0; const feed = t => { window.__VT = t; T.V.src = c; const a = RT(); E.frame(t, true); task = Math.max(task, RT() - a); T.V.src = null; };
      const until = async (f, ms) => { const a = RT(); while (!f() && RT() - a < ms) await wait(5); return Math.round(RT() - a); };
      if (mode === 'off') window.__ecJun = false;
      E.reset('test'); const out = { pages: [], task: 0 };
      if (mode !== 'nojun') for (const P of JF.pages) {
        const [jx, jy, jw, jh] = JF.region; let t = 0;
        for (const p of P.pics) { black(); paint(unp(p.g4, JF.W * JF.H), JF.W, JF.H, jx, jy, jw, jh); t = p.t; feed(t); await wait(1); }
        for (let k = 0; k < 10; k++) { black(); t += 16.7; feed(t); }
        const ms = await until(() => { const J = E.jun(); return J && J.pages[P.page] && ['read', 'failed'].includes(J.pages[P.page].st); }, 120000);
        const J = E.jun(), Q = J.pages[P.page] || {}; out.pages.push({ page: P.page, st: Q.st, s0: Q.s0, end: Q.end, n: Q.n, ms, row: J.row.text, ev: T.v106.SLOG.filter(q => /^ecJun/.test(q.ev)).map(q => q.ev + (q.via ? ':' + q.via : '')) });
      }
      out.task = Math.round(task); task = 0;
      // his "Yaaaah!!!" (09:18's pictures, on the log's clock)
      const [kx, ky, kw, kh] = KF.region, v0 = 1510, n0 = T.v106.SLOG.length;
      for (const p of KF.pics) { black(); paint(unp(p.g4, KF.W * KF.H), KF.W, KF.H, kx, ky, kw, kh); feed(KF.truth.seen + (p.v - v0) * 1000 / 60); await wait(3); }
      let t = KF.truth.seen + (KF.pics[KF.pics.length - 1].v - v0) * 1000 / 60, a = 0; for (let k = 0; k < 8; k++) { black(); t += 33.4; feed(t); if (!a && E.kol().st !== 'reading' && E.kol().st !== 'watch') a = RT(); }
      const ms = await until(() => ['read', 'failed'].includes(E.kol().st), 90000);
      const rows = () => [...document.querySelectorAll('#ec-route li')].map(q => q.textContent), pre = () => [...document.querySelectorAll('#ec-pre li')].map(q => q.textContent);
      out.kol = { st: E.kol().st, seed: E.kol().seed, via: E.kol().via, ms, task: Math.round(task), ev: T.v106.SLOG.slice(n0).filter(q => /^ec(Kol|Jun)/.test(q.ev)).map(q => q.ev), used: E.jun() && E.jun().used, rows: rows(), pre: pre() };
      // fight 1's banner (09:18) from his seed, as v334
      if (mode !== 'off') { const [rx, ry, rw, rh] = ban.region, P = 16, W = rw + 2 * P, Hh = rh + 2 * P, TRh = HF.truth, vb = 2285, n1 = T.v106.SLOG.length;
        for (const p of HF.pics) { black(); paint(unp(p.g4, W * Hh), W, Hh, rx - P, ry - P, W, Hh); feed(TRh.seen + (p.v - vb) * 1000 / 60); await wait(2); }
        let tb = TRh.seen + (HF.pics[HF.pics.length - 1].v - vb) * 1000 / 60; for (let k = 0; k < 4; k++) { black(); tb += 33.4; feed(tb); }
        await until(() => ['planned', 'failed'].includes(E.E().st), 120000);
        const se = T.v106.SLOG.slice(n1).find(q => q.ev === 'ecSearch'); out.f1 = { st: E.E().st, via: se && se.via, first: se && se.first, rows: rows() }; }
      out.ver = T.VERSION; return out;
    }, [FJ, FK, FH, D.ban, mode]);
    await pg.close(); return r;
  }
  try {
    const R = await run('jun'), [P1, P2] = R.pages || [];
    ok(P1 && P1.st === 'read' && ECM.stepsTo(parseInt(TR.p1.seed0, 16), P1.s0, 400) >= 0 && hex(P1.end) === TR.p1.end && /ecJunRead/.test(P1.ev.join()) && /ecJunSearch:search/.test(P1.ev.join()), '3. page: page 1 read by the search (' + (P1 && [P1.st, P1.s0 != null ? hex(P1.s0) : '-', 'end ' + (P1.end != null ? hex(P1.end) : '-'), P1.n + ' frames', P1.ms + ' ms'].join(', ')) + ')');
    ok(P2 && P2.st === 'read' && P2.s0 != null && ECM.stepsTo(parseInt(TR.p2.seed0, 16), P2.s0, 400) >= 0 && hex(P2.end) === TR.p2.end && /ecJunSearch:page 1/.test(P2.ev.join()) && P2.ms < 500, '3. page: page 2 from page 1\'s window (' + (P2 && [P2.st, P2.s0 != null ? hex(P2.s0) + ' (its anchor, ' + ECM.stepsTo(parseInt(TR.p2.seed0, 16), P2.s0, 400) + ' draws after the clip\'s first frame)' : '-', 'end ' + (P2.end != null ? hex(P2.end) : '-'), P2.n + ' frames', P2.ms + ' ms'].join(', ')) + '); row "' + (P2 && P2.row) + '"');
    const Kr = R.kol || {};
    ok(Kr.st === 'read' && hex(Kr.seed) === TR.kol && Kr.via === 'jungle' && !Kr.ev.includes('ecKolSearch') && !Kr.ev.includes('ecKolEarly') && Kr.ms < 300 && Kr.used && Kr.used.draws === TR.p2toKol,
      '3. page: his "Yaaaah!!!" from the jungle\'s window: ' + [Kr.st, Kr.seed != null ? hex(Kr.seed) : '-', Kr.via, Kr.ms + ' ms after his line (the log: 5146 ms search)', JSON.stringify(Kr.used), Kr.ev.join(',')].join(' · '));
    ok(Kr.pre && /^Kolorado: held by the Spear Guys/.test(Kr.pre[0]) && /his "Yaaaah!!!" 2739 draws on ✓/.test(Kr.pre[1]) && !/(jan|kzn)_\d\d/.test(Kr.pre.join()), '3. page: the jungle row: ' + JSON.stringify(Kr.pre));
    ok(Kr.rows && Kr.rows.length === 6 && /^1\. Kolorado: Yeowch \(kzn_02\)/.test(Kr.rows[0]) && /carries to fight 1's banner/.test(Kr.rows[1]) && /^2\. Fight 1/.test(Kr.rows[2]), '3. page: the route column as before (' + (Kr.rows || []).length + ' items; ' + (Kr.rows || [])[1] + ')');
    ok(R.task < 100 && Kr.task < 100, '3. page: the longest picture task ' + R.task + ' ms (the jungle pages), ' + Kr.task + ' ms (his line)');
    ok(R.f1 && R.f1.st === 'planned' && R.f1.via === 'kolorado' && R.f1.first && R.f1.first[0] === FH.truth.first, '3. page: fight 1\'s banner from his seed as v334 (' + JSON.stringify(R.f1 && { st: R.f1.st, via: R.f1.via, first: R.f1.first }) + ')');
    const N = await run('nojun'), Nk = N.kol || {};
    ok(Nk.st === 'read' && hex(Nk.seed) === TR.kol && Nk.via !== 'jungle' && Nk.ev.includes('ecKolSearch') && N.f1 && N.f1.st === 'planned', '4. page: no jungle read: his line searched as before (' + [Nk.st, Nk.seed != null ? hex(Nk.seed) : '-', Nk.ms + ' ms'].join(', ') + ')');
    const O = await run('off'), Ok = O.kol || {};
    ok(O.pages.every(p => !p.ev.length && p.st == null) && Ok.st === 'read' && Ok.ev.includes('ecKolSearch'), '4. page: __ecJun = false: no jungle read, his line searched (' + Ok.st + ')');
    ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } finally { await br.close(); }
  done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
