/* ChargeTime v286: the Duplighost line's carry when the third hammer hit comes early (console 12-13 11:30, log 33bb613f on v283: the read gave
 * one seed, the status bar came 211.4 frames after R, and the carry gave 0 states: every third-hammer frame H = M - 150 - (49..52) was under the
 * renders' earliest, Hmin 40), and the route-order watching (the runner: "it's not possible to encounter these lines out of order").
 * Fixture fixtures/shake_console_1213.json.gz (dup_1130: the clip's 4 line pictures after the 6-glyph one the page also saw; log1141: the run's
 * shake events; door_1130 / jrp1_1130: the two lines the page rejected live; the truth: the Duplighosts' own T1 Charge lock ec3b7c31).
 *  1. pure: the read (46478741, the live 063b31b4 21 draws before it); the carry under v277-v283's H >= Hmin: 0 states; from the end of the
 *     line's own frames (SHKC.hLoDup): states, H 26-35, the T1 Charge lock 44 frames after the menu in the window; the 09:48 / 10:08 Duplighost
 *     reads carry as before; the Bowser door and Jr.'s own page 1 never start a phase 1 read.
 *  2. page: the route on the Duplighosts' T1, the line, the bar 211 frames after R -> carried, the window holds ec3b7c31; the route's line rows
 *     (only the current one watched: the others "next when the route gets here"); Jr.'s line on the Duplighosts' T1 is not read (not armed).
 * usage: node test_v286_shake_dup_early.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_console_1213.json.gz'))));
const hex = s => (s >>> 0).toString(16).padStart(8, '0'), RATE = 1000 / (60000 / 1001 / 2);
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const steps = (a, b) => { let x = (typeof a === 'string' ? parseInt(a, 16) : a) >>> 0; const t = parseInt(b, 16) >>> 0; for (let i = 0; i <= 5000; i++) { if (x === t) return i; x = SHK.adv(x); } return -1; };
function readLine(X) { const L = SHK.lineOf(D.lines[X.line]), N = X.W * X.H, fr = X.frames.map(x => { const g = un4(x.g4, N), off = SHK.detect(L, g); return { f: Math.round(x.t / RATE), t: x.t, g, off, pres: SHK.presence(L, g, off) }; });
  const P = SHK.plan(L, fr, { clip: 'draw', rate: RATE }), hits = kscan(P.cons), r = SHK.solve(hits, P, 1, 40, 4, L.n); return { P, r }; }
// the page's carry jobs (shake_live.js shkDupCarry) with a lower bound on H -> [states [st, M, H]]
function carry(s0, F0, Mb, hLo) { const out = []; for (const k of ['dup', 'dup_v']) { const sp = D.specs[k]; for (let M = Mb - 3; M <= Mb + 3; M++) for (const d in sp.loads) { const Hh = M - sp.GH - +d; if (Hh < hLo) continue;
  for (let lv = 0; lv < sp.loads[d].length; lv++) for (let TP = 1; TP <= 50; TP++) for (let nc = F0; nc < F0 + 48; nc++) { const r = C.carryDup(sp, s0, nc, Hh, M, TP, F0, 0, lv); if (r) out.push([r[2], M, Hh]); } } } return out; }
const rng = (a, i) => a.length ? [a.reduce((x, o) => Math.min(x, o[i]), 1e9), a.reduce((x, o) => Math.max(x, o[i]), -1)] : null;
// ---- 1. pure
{ const X = FX.lines.dup_1130, T = X.truth, { P, r } = readLine(X), s0 = r.sols[0] ? r.sols[0].s[0] : 0;
  ok(r.sols.length === 1 && hex(s0) === T.seed && steps(T.liveSeed, T.seed) === 21, '1. 11:30 Duplighost read: chain ' + P.chain.map(c => c.f + ':' + c.nvis).join(' ') + ' -> ' + r.sols.map(s => hex(s.s[0]) + ' g' + s.gaps).join(' ') + ' (the live read ' + T.liveSeed + ', with the 6-glyph picture before these, ' + steps(T.liveSeed, T.seed) + ' draws before it)');
  const full = P.chain.find(c => c.nvis === 27), R = full.f - 3, F0 = P.chain[0].f - R, cs = steps(s0, T.charge), n = T.chargeAfterMenu;
  const old = carry(s0, F0, T.Mbar, D.specs.dup.Hmin), now = carry(s0, F0, T.Mbar, C.hLoDup(D.specs.dup)), inW = S => S.some(o => { const nn = n + (T.Mbar - o[1]); return cs >= o[0] + 0.5 * nn - 80 && cs <= o[0] + 1.6 * nn + 200; });
  ok(old.length === 0, '1. v277-v283 (H >= Hmin ' + D.specs.dup.Hmin + '): ' + old.length + ' states (the live shakeCands states 0)');
  ok(now.length > 0 && inW(now) && rng(now, 0)[1] < cs, '1. v286 (H >= ' + C.hLoDup(D.specs.dup) + '): ' + now.length + ' carries, steps ' + rng(now, 0).join('-') + ', H ' + rng(now, 2).join('-') + '; the T1 Charge lock ' + T.charge + ' ' + cs + ' steps on, ' + n + ' frames after the menu: in the window ' + inW(now));
  // the earlier Duplighost reads carry as before (their H was 38+: the same states under either bound)
  for (const k of ['dup_1008']) { const Y = FX.lines[k], q = readLine(Y), f = q.P.chain.find(c => c.nvis === 27), R2 = f.f - 3, F2 = q.P.chain[0].f - R2, a = carry(q.r.sols[0].s[0], F2, 240, D.specs.dup.Hmin), b = carry(q.r.sols[0].s[0], F2, 240, C.hLoDup(D.specs.dup));
    const key = o => o.join(':'), A = new Set(a.map(key)); ok(a.length > 0 && a.every(o => b.some(p => key(p) === key(o))), '1. ' + k + ' (bar -> M 240): ' + a.length + ' carries under Hmin, all among v286\'s ' + b.length + ' (H ' + rng(b, 2).join('-') + ')'); }
  const gateOf = (id, X) => { const L = SHK.lineOf(D.lines[id]), N = L.W * L.H; return X.map(x => { const g = un4(x.g4, N), off = SHK.detect(L, g); if (off.score < 0.3) return null; const pr = SHK.presence(L, g, off), np = pr.sc.filter(v => v >= 0.6).length; return np < 3 ? null : SHK.gate(pr, { start: true }); }); };
  for (const k of ['door_1130', 'jrp1_1130']) { const g = gateOf('fb1', FX.lines[k].frames); ok(g.filter(Boolean).length >= 1 && !g.some(x => x && x.ok), '1. ' + k + ' under the phase 1 template: ' + g.filter(Boolean).length + ' looks, 0 starts (' + [...new Set(g.filter(Boolean).map(x => x.why))].join('; ') + ')'); }
  const lg = FX.log1141.events, cands = lg.find(e => e.ev === 'shakeCands' && e.fight === 'dup');
  ok(cands && cands.states === 0 && cands.Mbar === T.Mbar, '1. the log: shakeCands ' + JSON.stringify(cands).slice(0, 160)); }
// ---- 2. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const feed = (lines, opt) => pg.evaluate(async ([lines, D, opt]) => {
    const T = window.__tot, S = window.__shk, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'), b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), FR = 1000 / (60000 / 1001 / 2);
    const blank = j => { x.fillStyle = j % 2 ? '#202028' : '#101018'; x.fillRect(0, 0, 1280, 720); };
    const paint = (id, g4) => { const [rx, ry, rw, rh] = D[id].region, P = 16, W = rw + 2 * P, H = rh + 2 * P, r = b64(g4), li = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = r[i >> 1], g = (i & 1 ? v & 15 : v >> 4) * 16 + 8, o = 4 * i; li.data[o] = li.data[o + 1] = li.data[o + 2] = g; li.data[o + 3] = 255; }
      const tc = document.createElement('canvas'); tc.width = W; tc.height = H; tc.getContext('2d').putImageData(li, 0, 0); const b = S.box(rx - P, ry - P, W, H); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    window.__t = window.__t || performance.now() + 50; const t0 = window.__t + FR; let last = 0;
    for (const L of lines) { for (const f of L.frames) { blank(0); paint(L.id, f.g4); T.V.src = c; S.frame(t0 + f.t, false); T.V.src = null; last = f.t; await new Promise(z => setTimeout(z, 5)); } }
    window.__t = t0 + last; for (let j = 0; j < 4; j++) { blank(j); T.V.src = c; window.__t += FR; S.frame(window.__t, false); T.V.src = null; }
    if (opt.wait) for (let j = 0; j < 160 && !opt.wait.includes(S.S.st); j++) await new Promise(z => setTimeout(z, 250));
    return { st: S.S.st, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 240)) };
  }, [lines, { fb1: D.lines.fb1, jr: D.lines.jr, dup: D.lines.dup }, opt || {}]);
  const X = FX.lines.dup_1130, T = X.truth;
  await pg.evaluate(() => { const T = window.__tot; T.setStep(window.__shk.t1('dup')); T.v110.rerender(); });
  const r = await feed([{ id: 'dup', frames: X.frames }], { wait: ['carrying', 'failed'] });
  // the battle's status bar from 211 frames after R (the live bar 211.4), the carry, the T1 Charge 44 frames after the menu
  const w = await pg.evaluate(async ([o]) => { const S = window.__shk, FR = S.S.rate; if (S.S.st !== 'carrying') return { st: S.S.st };
    const tR = S.S.tR; for (let f = o.bar; f < o.bar + 30; f++) S.frame(tR + f * FR, true);
    for (let j = 0; j < 120 && S.S.st !== 'carried' && S.S.st !== 'failed'; j++) await new Promise(z => setTimeout(z, 100));
    if (S.S.st !== 'carried') return { st: S.S.st, msg: S.S.msg };
    const Mx = Math.max(...S.S.cands.map(c => c.M)), W = S.win('dup', tR + (o.Mbar + o.n) * FR), x = parseInt(o.charge, 16) >>> 0;
    return { st: 'carried', n: S.S.cands.length, M: [Math.min(...S.S.cands.map(c => c.M)), Mx], win: W ? W.cands.length : 0, inW: !!W && W.cands.includes(x), log: window.__tot.v106.SLOG.filter(e => /^shake(Bar|Cands|Fallback)/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 200)) };
  }, [{ bar: Math.round(T.bar), Mbar: T.Mbar, n: T.chargeAfterMenu, charge: T.charge }]);
  ok(w.st === 'carried' && w.n > 0 && w.inW, '2. page, route on the Duplighosts\' T1: ' + (r.log.find(l => l.startsWith('shakeSearch')) || 'no search').slice(0, 150) + ' -> ' + w.st + ', ' + w.n + ' states, menus ' + (w.M || []).join('-') + '; the T1 Charge window ' + w.win + ' seeds holds ' + T.charge + ': ' + w.inW);
  if (!(w.st === 'carried' && w.inW)) console.log('   ' + r.log.concat(w.log || []).join('\n   '));
  const rows = await pg.evaluate(() => [...document.querySelectorAll('#route-list .shkrow')].map(e => e.dataset.shk + ':' + e.className.replace('shkrow ', '') + ':' + e.textContent));
  ok(rows.length === 3 && /^dup:shk-ok shk-cur:"No!! Ow! Stop it!" — read ✓/.test(rows.find(x => x.startsWith('dup')) || '') && rows.filter(x => /next when the route gets here/.test(x)).length === 2, '2. the route\'s lines: ' + rows.join(' | '));
  // Jr.'s line while the route is still on the Duplighosts' T1: not armed, not read
  const j = await feed([{ id: 'jr', frames: FX.lines.jr_1008.frames }]);
  ok(!j.log.some(l => /^shakeSeen .*"fight":"jr"/.test(l)), '2. Jr.\'s line with the route on the Duplighosts\' T1: not read (' + j.log.filter(l => /"fight":"jr"|"line":"jr"/.test(l)).length + ' Jr. events)');
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
