/* ChargeTime v320: Any% (English, Crooked Cartridge), the runner's console attempt 12-18 18:29 (charge_live/README.md v320).
 * Fixtures (charge_live/tools/encc_fixture_1829.py, from the clip and its fp seed watch of gRandSeed 0x80074410):
 *   fixtures/encc_ban_c.json.gz (fight 1, jump: the make), encc_ban_d.json.gz (fight 2, hammer: the fail), encc_kol_c.json.gz (Kolorado's line)
 *  1. the banners: fight 1 reads to the watch's seed; fight 2 (world draws on every frame after fight 1's make, a frame never seen) reads to
 *     none with v319's verify span (3 a frame) and to the watch's seed with GMAX 16; the true states are among the states (fight 1's coin
 *     phase is one the gaps rule out: WR; fight 2's unread frame 39 drew 9-10: wx); the runner's presses give the watch's rolls; the plans.
 *  2. Kolorado: his line's glyph bottoms -> the watch's y bits, one seed (the watch's after the line), fight 1's banner 888 draws on, and the
 *     banner's seed found from his alone (the window).
 *  3. the page: the pictures painted where the console capture has them (not through a render map): Kolorado's row reads and carries,
 *     fight 1 and fight 2 read and plan; ecBox is the identity at the default map and follows the runner's area adjustment.
 * usage: node test_v320_encc_1829.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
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
const GMAX = 16, eq = () => Array.from({ length: 23 }, () => [false, false]);
const solve = (C, cons, hits, gmax) => { const sols = []; for (const h of hits) sols.push(...SHK.verify(h, C, cons.A, 0, eq(), 1, gmax, 4, 24, true, 2)); return sols; };
function read(FX) {
  const fr = []; for (const p of FX.pics) { const g = un4(p.g4, FX.W * FX.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= 12) fr.push({ t: p.t, pres }); }
  const C = ECM.chainOf(fr, TB), cons = ECM.anchorCons(C, AC); return { fr, C, cons, hits: kscan(cons) };
}
// ---- 1. the banners
const B = {};
{ const FX = load('encc_ban_c.json.gz'), T = FX.truth, R = read(FX), sols = solve(R.C, R.cons, R.hits, GMAX), Cf = sols.length ? ECM.fixFrames(R.C, sols[0]) : null, seeds = sols.length ? ECM.seedsOf(sols, Cf) : [];
  ok(sols.length === 1 && hex(seeds[0].s) === T.s38 && Cf[Cf.length - 1].f === 38 && seeds[0].pre === 1, '1a. fight 1 (jump): ' + R.fr.length + ' pictures at rest -> ' + R.C.length + ' frames, ' + R.hits.length + ' hit -> ' + sols.map(s => hex(s.s[0])) + '; after frame 38: ' + (seeds[0] ? hex(seeds[0].s) : '-') + ' = the watch\'s ' + T.s38 + ' (frame 39 under the load: pre 1)');
  const S = ECM.statesOf(seeds), tr = S.find(x => x.nc === T.nc && x.ex === T.ex), r = tr ? ECM.rollsAt(tr, 'f1', T.A) : null, strong = seeds[0].ncs.filter(q => q.w >= 1).map(q => q.nc);
  ok(!!tr && tr.w0 > 0 && Math.abs(seeds[0].ncs.find(q => q.nc === T.nc).w - ECM.WR) < 1e-9 && r[0] === T.rolls[0] && r[1] === T.rolls[1] && r[2] === 1, '1b. fight 1: the true state (coin ' + T.ncL + ' ticks after L, 1 world draw in frame 39) is on the list at WR ' + ECM.WR + ' (the banner\'s gaps rule its coin out: strong ' + strong + '); at the runner\'s A ' + T.A + ' its rolls ' + (r && r.slice(0, 2)) + ' = the watch\'s ' + T.rolls + ': all fled');
  const from = ECM.FIGHTS.f1.menu + ECM.FIGHTS.f1.menuMin, TT = S.map(x => ECM.table(x, 'f1', from, 1800)), p = ECM.chances(S, TT), P = ECM.plan(p, from, from, PD, { aim: 0.95 }), P8 = ECM.plan(p, from, from, PD, { aim: 0.8 });
  ok(P && ECM.rollsAt(tr, 'f1', P.A)[2] === 1, '1c. fight 1, no coin read: Aim 95% -> A ' + P.A + ' (' + (P.wait / 30).toFixed(1) + ' s, p ' + P.p.toFixed(2) + '), the true state flees there; Aim 80% -> A ' + P8.A + ' (p ' + P8.p.toFixed(2) + ', the true state ' + (ECM.rollsAt(tr, 'f1', P8.A)[2] ? 'flees' : 'fails: its coin phase is one the gaps rule out (v321: no coin read, no lock)') + '); the runner\'s ' + T.A + ' was p ' + p[T.A - from].toFixed(2));
  B.c = { FX, R, sols, Cf }; }
{ const FX = load('encc_ban_d.json.gz'), T = FX.truth, R = read(FX), old = solve(R.C, R.cons, R.hits, 3), sols = solve(R.C, R.cons, R.hits, GMAX), Cf = sols.length ? ECM.fixFrames(R.C, sols[0]) : null, seeds = sols.length ? ECM.seedsOf(sols, Cf) : [];
  ok(old.length === 0 && sols.length === 1 && hex(seeds[0].s) === T.s38 && Cf[Cf.length - 1].f === 38, '1d. fight 2 (hammer, after fight 1\'s make): ' + R.C.length + ' frames, ' + R.hits.length + ' hit; v319\'s verify (3 a frame) -> ' + old.length + ' seeds (the read failed); GMAX ' + GMAX + ' -> ' + sols.map(s => hex(s.s[0]) + ' gaps ' + s.gaps.join(',')) + '; after frame 38 ' + (seeds[0] ? hex(seeds[0].s) : '-') + ' = the watch\'s ' + T.s38);
  const x = seeds[0] || {}, S = ECM.statesOf(seeds), trs = T.alts.map(a => S.find(s => s.nc === a.nc && s.ex === a.ex)), rr = T.alts.map((a, i) => trs[i] ? ECM.rollsAt(trs[i], 'f2', a.A) : null);
  const wv = e => (x.wx && (x.wx.find(q => q[0] === e) || [0, 0])[1]) || 0;     /* v321: frame 39 not read draws 1 + two frames' world draws (9 / 10 here) */
  ok(x.floor === 5 && wv(9) >= 0.5 && wv(10) >= 0.1 && trs.every(Boolean) && rr.every(r => r && r[0] === T.rolls[0] && r[1] === T.rolls[1] && r[2] === 0), '1e. fight 2: gap floor ' + x.floor + ' (world draws every frame), frame 39\'s world draws ' + (x.wx ? x.wx[0][0] + '..' + x.wx[x.wx.length - 1][0] : '-') + ' (wx, ' + S.length + ' states); both readings of the watch on the list and at their A (' + T.alts.map(a => a.A) + ') the rolls ' + rr.map(r => r && r.slice(0, 2)).join(' / ') + ' = the watch\'s ' + T.rolls + ': one Spike Top stayed');
  const from = ECM.FIGHTS.f2.menu + ECM.FIGHTS.f2.menuMin, TT = S.map(s => ECM.table(s, 'f2', from, 1800)), p = ECM.chances(S, TT), P = ECM.plan(p, from, from, PD, { aim: 0.95 });
  ok(P && P.aimed && trs.every(s => ECM.rollsAt(s, 'f2', P.A)[2] === 1), '1f. fight 2, no coin read: A ' + P.A + ' (' + (P.wait / 30).toFixed(1) + ' s, p ' + P.p.toFixed(2) + '); both readings flee there (' + trs.map(s => ECM.rollsAt(s, 'f2', P.A).slice(0, 2)).join(' / ') + '); the runner\'s blind ' + T.alts[0].A + ' was p ' + p[T.alts[0].A - from].toFixed(2));
  // with world draws on every frame the old 0-2 world draws in frame 39 never held the true state
  const S0 = ECM.statesOf(seeds.map(q => Object.assign({}, q, { wx: null })));
  ok(!S0.some(s => T.alts.some(a => s.nc === a.nc && s.ex === a.ex)), '1g. fight 2: v319\'s 0-2 world draws in the unread frame would not hold the true state (' + S0.length + ' states)');
  B.d = { FX, R, sols }; }
// ---- 2. Kolorado
{ const FX = load('encc_kol_c.json.gz'), T = FX.truth, P = FX.pics.map(p => ({ t: p.t, v: p.v, r: ECM.kolLook(un4(p.g4, FX.W * FX.H), FX.W, FX.H) })), F = ECM.kolFrames(P), cons = ECM.kolCons(F, AC);
  const vs = F.map(f => P.find(p => p.t === f.t).v), lev = F.filter(f => !f.r.bits).length;
  ok(F.length === 5 && vs.join() === T.frames.join() && lev === 1 && cons.nAbs === 36, '2a. Kolorado: ' + P.filter(p => p.r.ok).length + ' pictures of his line -> ' + F.length + ' frames (' + vs + '), one level (no bits), ' + cons.nAbs + ' y bits off the glyph bottoms; the next page\'s text and the empty bubble refused (' + P.filter(p => !p.r.ok).map(p => p.v).join(' ') + ')');
  // the bits against the watch: each frame's y bits from its seed (the seed after the frame, 18 draws back)
  const MUL = 0x5D588B65, INV = (() => { let x = 1n; const m = 1n << 32n, a = BigInt(MUL); for (let i = 0; i < 6; i++) x = (x * (2n - a * x)) % m; return Number((x + m) % m) >>> 0; })(), back = s => Math.imul((s - 1) >>> 0, INV) >>> 0;
  let bad = 0, n = 0; for (const f of F) { if (!f.r.bits) continue; const v = P.find(p => p.t === f.t).v, sd = FX.pics.find(p => p.v === v).seed; let s = parseInt(sd, 16) >>> 0; for (let i = 0; i < 18; i++) s = back(s);
    const bb = []; let x = s; for (let i = 0; i < 18; i++) { let q; do { x = ECM.adv(x); q = Math.floor(x / SHK.DIV); } while (q > 10000); bb.push(q & 1); } f.r.bits.forEach((b, k) => { if (b == null) return; n++; if (b !== bb[2 * k + 1]) bad++; }); }
  ok(n === 36 && bad === 0, '2b. Kolorado: every y bit read (' + n + ') is the watch\'s (' + bad + ' off)');
  const hits = kscan(cons), seeds = hits.map(h => ECM.kolCheck(h, F)).filter(e => e != null);
  ok(seeds.length === 1 && hex(seeds[0]) === T.seed, '2c. Kolorado: ' + hits.length + ' hit -> the seed after his line ' + seeds.map(hex) + ' = the watch\'s ' + T.seed);
  const d = seeds.length ? ECM.stepsTo(seeds[0], parseInt(T.banner1, 16), ECM.KOL.WIN) : -1, C = B.c && B.c.sols[0];
  ok(d === T.toBanner && C && hex(C.s[0]) === T.banner1, '2d. Kolorado -> fight 1\'s banner (its first frame read, ' + T.banner1 + '): ' + d + ' draws (the window ' + ECM.KOL.WIN + ')');
  // the window: the banner's seed from Kolorado's alone (no 2^32 search)
  if (seeds.length && B.c) { const { C: Cb, cons: kb } = B.c.R; let s = seeds[0], found = []; const t0 = Date.now();
    for (let i = 0; i <= ECM.KOL.WIN + 60 * (kb.A + 1) && found.length <= 16; i++, s = ECM.adv(s)) found.push(...SHK.verify(s, Cb, kb.A, 0, eq(), 1, GMAX, 4, 24, true, 2));
    ok(found.length === 1 && hex(found[0].s[0]) === T.banner1, '2e. the window: fight 1\'s banner from Kolorado\'s seed alone -> ' + found.map(x => hex(x.s[0])) + ' (' + (Date.now() - t0) + ' ms)'); }
  B.k = { FX, T };
}
// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'any-en-cc'); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const box = await pg.evaluate(() => { const E = window.__ec, a = E.box(452, 222, 680, 52), T = window.__tot; const v = document.getElementById('s-chgdx'); let b = null;
    if (v) { v.value = '12'; v.dispatchEvent(new Event('input')); v.dispatchEvent(new Event('change')); b = E.box(452, 222, 680, 52); v.value = '0'; v.dispatchEvent(new Event('input')); v.dispatchEvent(new Event('change')); }
    return { a, b, ver: T.VERSION }; });
  ok(+String(box.ver).slice(1) >= 320 && Math.abs(box.a.x * 1280 - 452) < 0.01 && Math.abs(box.a.y * 720 - 222) < 0.01 && Math.abs(box.a.w * 1280 - 680) < 0.01 && Math.abs(box.a.h * 720 - 52) < 0.01 && (!box.b || Math.abs(box.b.x * 1280 - 464) < 0.01),
    '3a. ecBox: the banner\'s console px are the capture\'s at the default map (' + [box.a.x * 1280, box.a.y * 720, box.a.w * 1280, box.a.h * 720].map(v => v.toFixed(1)) + '), and follow the area adjustment (dx 12 -> x ' + (box.b ? (box.b.x * 1280).toFixed(1) : 'n/a') + ')');
  const r = await pg.evaluate(async ([KF, CF, DF, ban]) => {
    const T = window.__tot, E = window.__ec, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
    const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), unp = (g4, n) => { const r = b64(g4), v = new Uint8Array(n); for (let i = 0; i < n; i++) { const q = r[i >> 1]; v[i] = (i & 1 ? q & 15 : q >> 4) * 16 + 8; } return v; };
    const paint = (vals, w, h, X, Y, W, Hh) => { const tc = document.createElement('canvas'); tc.width = w; tc.height = h; const id = tc.getContext('2d').createImageData(w, h); for (let i = 0; i < w * h; i++) { const o = 4 * i; id.data[o] = id.data[o + 1] = id.data[o + 2] = vals[i]; id.data[o + 3] = 255; } tc.getContext('2d').putImageData(id, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(tc, X, Y, W, Hh); };
    let T0 = performance.now() + 50; const feed = t => { T.V.src = c; E.frame(t, true); T.V.src = null; }, black = () => { x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 720); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const until = async (f, n) => { for (let j = 0; j < (n || 240) && !f(); j++) await wait(250); };
    E.reset('test');
    // Kolorado: his region, at the console px the capture has it
    const [kx, ky, kw, kh] = KF.region, v0 = KF.pics[0].v;
    for (const p of KF.pics) { black(); paint(unp(p.g4, KF.W * KF.H), KF.W, KF.H, kx, ky, kw, kh); feed(T0 + (p.v - v0) * 1000 / 60); await wait(5); }
    for (let k = 0; k < 8; k++) { black(); feed(T0 + (KF.pics[KF.pics.length - 1].v - v0 + 2 * (k + 1)) * 1000 / 60); }
    await until(() => ['read', 'failed'].includes(E.kol().st));
    const kol = { st: E.kol().st, seed: E.kol().seed, row0: document.querySelectorAll('#ec-route li')[1].textContent };
    // fight 1's banner, then fight 2's
    const [rx, ry, rw, rh] = ban.region, P = 16, W = rw + 2 * P, Hh = rh + 2 * P, out = { kol };
    for (const [name, FX, step] of [['c', CF, 1], ['d', DF, 2]]) {
      if (step === 2) { T.v111.ev('EC.step = 2'); E.reset('test'); }
      T0 = performance.now() + 50; const w0 = FX.pics[0].v;
      for (const p of FX.pics) { black(); paint(unp(p.g4, W * Hh), W, Hh, rx - P, ry - P, W, Hh); feed(T0 + (p.v - w0) * 1000 / 60); await wait(5); }
      for (let k = 0; k < 4; k++) { black(); feed(T0 + (FX.pics[FX.pics.length - 1].v - w0 + 2 * (k + 1)) * 1000 / 60); }
      await until(() => ['planned', 'failed'].includes(E.E().st));
      const e = E.E(), log = T.v106.SLOG.filter(q => /^ec/.test(q.ev)), cands = log.filter(q => q.ev === 'ecCands').pop() || {};
      out[name] = { st: e.st, seeds: cands.seeds, states: e.states ? e.states.length : 0, plan: e.plan && { A: e.plan.A, p: e.plan.p, beeped: e.plan.beeped }, rows: [...document.querySelectorAll('#ec-route li')].map(q => q.textContent), carry: e.kol && e.kol.carry };
    }
    out.evs = [...new Set(T.v106.SLOG.filter(q => /^ec/.test(q.ev)).map(q => q.ev))]; return out;
  }, [B.k.FX, B.c.FX, B.d.FX, D.ban]);
  ok(r.kol.st === 'read' && hex(r.kol.seed) === B.k.T.seed && /read ✓ \(a826873d\)/.test(r.kol.row0), '3b. page: Kolorado\'s line read -> ' + (r.kol.seed != null ? hex(r.kol.seed) : '-') + ' (row: "' + r.kol.row0 + '")');
  ok(r.c.st === 'planned' && r.c.seeds && r.c.seeds[0] === B.c.FX.truth.s38 && r.c.carry && r.c.carry.draws === 888 && /fight 1's banner 888 draws on ✓/.test(r.c.rows[1]) && r.c.plan && r.c.plan.beeped, '3c. page, fight 1: read ' + r.c.seeds + ', carried from Kolorado (' + JSON.stringify(r.c.carry) + '), ' + r.c.states + ' states, plan A ' + (r.c.plan && r.c.plan.A) + ' p ' + (r.c.plan && r.c.plan.p.toFixed(2)) + ' (beeps ' + (r.c.plan && r.c.plan.beeped) + '); row 1: "' + r.c.rows[1] + '"');
  ok(r.d.st === 'planned' && r.d.seeds && r.d.seeds[0] === B.d.FX.truth.s38 && r.d.states >= 300 && r.d.plan, '3d. page, fight 2: read ' + r.d.seeds + ' (v319: "no seed fits"), ' + r.d.states + ' states (frame 39\'s world draws), plan A ' + (r.d.plan && r.d.plan.A) + ' p ' + (r.d.plan && r.d.plan.p.toFixed(2)) + '; row 3: "' + r.d.rows[5] + '"');
  ok(['ecKolSeen', 'ecKolFrames', 'ecKolSearch', 'ecKolRead', 'ecKolCarry'].every(k => r.evs.includes(k)), '3e. the log: ' + r.evs.join(' '));
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
