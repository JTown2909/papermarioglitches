/* High Caps v29: the 12-13 10:51 and 10:56 farm runs (HighCaps v28; fixtures/hc29_console_1213c.json: both logs, and emulator traces).
 * The farm planner worked both times (22 planned, released 2 rows early; 21 planned, released 1 row early), but in battle:
 *  1. the carried stream is exact (10:56: the shines the slow re-find locked on, 11651 and 12023, are coin draws of the carried stream),
 *     but the page's clock put them 51 frames later than the stream's rows (the console's battle load runs ~1.7 s with no game
 *     frames), so the carry's window missed the true place and 2 shines locked a false one (10:51: the bounce did 10 where the plan
 *     said 16; 10:56: lost at once, 12 s to re-find). Now a message carry's window reaches 110 places back and needs 3 shines: on the
 *     10:56 shines it leaves the true place (v28's window: never)
 *  2. Enemy HP left stayed 17 / 20 from an earlier fight: Max capped every plan at the kill and the Caps rows 21+ were "past kill"
 *     ("i could not select 21+ or higher"). A new message read sets it to 30
 *  3. the model at the battle load: a drip due 2 rows after the load row draws on row L + 1 (emulator, 9abcdef0 hold 300); a B
 *     release (the runner presses B) closes the box on the same row with the same draws as A, and B through the intro text draws
 *     the same 85 (emulator)
 *  4. the release line says B or A
 * usage: node test_high_caps_hc29.js (TOT_OUT: the build folder) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const B = require(path.join(HC, 'bl_msg.js')), PM = require(path.join(H, 'pmrng_core.js'));
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc29_console_1213c.json'), 'utf8'));
// ---- 3. the model against the emulator traces
const parse = T => T.rows.map(r => { const [c, h] = r.split(':'); return { c, s1: parseInt(h, 16) >>> 0 }; });
function modelRun(T) {
  const R = parse(T), a = T.a, r0 = T.m0 + 5, L = R.findIndex((r, i) => i >= a && (r.c.match(/\./g) || []).length === 2), cn = R.findIndex((r, i) => i >= r0 && r.c.includes('C'));
  const speech = {}; R.forEach((r, i) => { const n = (r.c.match(/s/g) || []).length; if (n) speech[i] = n; });
  const firsts = []; for (let i = r0; i < a && firsts.length < 4; i++) if (R[i].c.includes('d')) firsts.push(i);
  let st = { s: R[r0 - 1].s1, cn, drips: firsts.slice() }; const seeds = [];
  for (let r = r0; r < a; r++) { st = B.holdRow(st, r); seeds.push(st.s); }
  seeds.push(...B.msgRun({ s: st.s, A: a, cn: st.cn, drips: st.drips }, { L, speech, upto: R.length - 1, rows: true }).seeds);
  let bad = -1; for (let i = 0; i < seeds.length; i++) { const row = r0 + i, burst = R[row].c.includes('e') && !(R[row + 1] && R[row + 1].c.includes('e')); if (seeds[i] !== R[row].s1 && !burst) { bad = row; break; } }
  return { bad, L, a, R, speech };
}
for (const [name, T] of Object.entries(FX.traces)) { const m = modelRun(T);
  ok(m.bad < 0, '3. ' + name + ' (' + T.state + ', release ' + T.release + '): every row\'s seed as the model to the menu + 200 rows' + (m.bad >= 0 ? ' - first miss on row A+' + (m.bad - m.a) + ' ' + m.R[m.bad].c : '') + (name.startsWith('goom_A') ? ' (row L+1 "' + m.R[m.L + 1].c + '": the drip due 2 rows after the load)' : '')); }
{ const a = FX.traces.goom_A_9abcdef0_300, b = FX.traces.goom_B_9abcdef0_300, ra = parse(a), rb = parse(b);
  const sameRelease = a.a === b.a && [0, 1, 2, 3, 4, 5, 6].every(k => ra[a.a + k].c === rb[b.a + k].c && ra[a.a + k].s1 === rb[b.a + k].s1);
  const sp = R => R.reduce((n, r) => n + (r.c.match(/s/g) || []).length, 0);
  ok(sameRelease && ra[a.menu].s1 === rb[b.menu].s1 && a.menu === b.menu && sp(ra) === sp(rb), '3. B releases the message on the same row with the same draws as A (12, 12, 12, 12, 10, 8), and B through the intro text draws the same ' + sp(rb) + ' (menu on the same row, same seed)'); }
// ---- 1. the 10:56 carry: the carried stream's coin draws, and the window
const ev = k => FX.logs[k], one = (k, e) => ev(k).find(x => x.ev === e);
{ const c = one('1056', 'blMsgCarry'), lk = one('1056', 'blMsgLock'), w = one('1056', 'blMsgWorld'), seed0 = parseInt(lk.seed, 16) >>> 0;
  // the seed at row 323 (where the world was logged) is the one whose carry gives the logged n; walk it on with the text model
  let s = seed0; for (let i = 0; i < 3900; i++) s = B.adv(s); let found = null;
  const place = (x, max) => { let t = seed0, k = 0; while (t !== (x >>> 0) && k < max) { t = B.adv(t); k++; } return t === (x >>> 0) ? k : null; };
  for (let m = 3900; m < 4600 && !found; m++, s = B.adv(s)) { let st = { s, cn: w.cn, drips: w.drips.slice() }; for (let r = 323; r < c.A0; r++) st = B.holdRow(st, r);
    const ns = [0, 1, 2].map(ph => { let L = c.A0 + B.LOAD_MIN; while ((L - ph) % 3) L++; const B0 = L + B.TEXT_AT + B.TEXT_SPAN, r = B.msgRun({ s: st.s, A: c.A0, cn: st.cn, drips: st.drips }, { L, speech: B.fastSpeech(L), upto: B0 - 1 }); return place(r.s, 20000) - (B0 - c.B0); });
    if (Math.min(...ns) - 1 === c.n) found = { m, st }; }
  // its coin draws after the load (phase 0), with the place before each
  const draws = []; { const st = found.st; let L = c.A0 + B.LOAD_MIN; while (L % 3) L++; const sp = B.fastSpeech(L), r = B.msgRun({ s: st.s, A: c.A0, cn: st.cn, drips: st.drips }, { L, speech: sp, upto: L + 6 });
    let ss = r.s, cc = r.cn, n = place(ss, 20000); for (let row = L + 7; row < L + 700; row++) { for (let i = sp(row); i > 0; i--) { ss = B.rint(ss, 15)[0]; n++; } if (row === cc) { const x = B.rint(ss, 100); draws.push({ row, n, sh: x[1] >= 70 }); ss = x[0]; n++; cc += x[1] >= 70 ? 48 : 24; } ss = B.adv(ss); n++; } }
  const lockN = one('1056', 'blChLock') && ev('1056').filter(e => e.ev === 'blChLock').pop().n, d1 = draws.find(d => d.n === 11651), d2 = draws.find(d => d.n === lockN);
  ok(found && d1 && d2 && d1.sh && d2.sh, '1. 10:56: the slow re-find\'s place (' + lockN + ', the bounce did the planned 19) and the first shine\'s true place (11651) are shine draws of the carried stream (rows ' + (d1 && d1.row) + ', ' + (d2 && d2.row) + ')');
  // the page's frames for the taps (blChResync F 1160 at the first shine) against the stream's rows: 51 frames late
  const sh = ev('1056').filter(e => e.ev === 'shine').map(e => e.at), F = t => 1160 + (t - sh[0]) / 33.42, tapRows = sh.slice(0, 5).map(F), shRows = draws.filter(d => d.sh).map(d => d.row);
  const deltas = tapRows.map(f => { const r = shRows.reduce((b, x) => (Math.abs(x + 51 - f) < Math.abs(b + 51 - f) ? x : b), 0); return +(f - r).toFixed(1); });
  ok(deltas.every(x => Math.abs(x - 51) <= 2), '1. 10:56: the page\'s frames for the first 5 shines sit ' + deltas.join(', ') + ' frames after the stream\'s shine rows (the load\'s lag on console)');
  // the windows: v28 (no lag) and v29, the taps one by one through PMRNG.resync
  const win = (Fd, lag) => { const m2 = 6 + Math.ceil(Fd * 0.004), lo = c.n + 1 + Fd + Math.floor(Fd / 48) - 1 - m2; return [Math.max(0, lo - lag), c.n + 1 + Fd + Math.ceil(Fd / 24) + m2 + c.span]; };
  const Fd = 1160 - c.B0, res = {};
  for (const [k, lag] of [['v28', 0], ['v29', 110]]) { const [lo, hi] = win(Fd, lag); res[k] = [];
    for (let n = 2; n <= 5; n++) { const p = PM.patternFromTaps(sh.slice(0, n)).pattern; res[k].push(PM.resync(seed0, p, hi, 512, lo).map(o => o.n)); } }
  ok(!res.v28.some(r => r.includes(11651)) && res.v29[1].includes(11651) && res.v29[1].length <= 2 && res.v29[2].length === 1 && res.v29[2][0] === 11651, '1. 10:56 windows, 2..5 shines: v28 ' + JSON.stringify(res.v28) + ' (never the true place); v29 ' + JSON.stringify(res.v29) + ' (3 shines: the true one among ' + res.v29[1].length + ', 4: it alone)'); }
{ const c = one('1051', 'blMsgCarry'), lk = one('1051', 'blMsgLock'), sh = ev('1051').filter(e => e.ev === 'shine').map(e => e.at).filter(t => t > 58000 && t < 66000), seed0 = parseInt(lk.seed, 16) >>> 0;
  const Fd = 1119 - c.B0, m2 = 6 + Math.ceil(Fd * 0.004), lo = c.n + Fd + Math.floor(Fd / 48) - m2, hi = c.n + 1 + Fd + Math.ceil(Fd / 24) + m2 + c.span;
  const p = PM.patternFromTaps(sh).pattern, v28 = PM.resync(seed0, p, hi, 512, lo).map(o => o.n), v29 = PM.resync(seed0, p, hi, 512, lo - 110).map(o => o.n), lock = one('1051', 'blChLock');
  ok(lock.taps === 2 && v29.length === 1 && v29[0] !== lock.n - 99, '1. 10:51: v28 locked ' + lock.n + ' on 2 shines (the bounce did 10, the plan said 16); the 3 shines (' + p + ') in v29\'s window leave ' + JSON.stringify(v29) + ' (v28\'s window: ' + JSON.stringify(v28) + ')'); }
// ---- 2, 4. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }), pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(2500); await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('change')); }, out = {};
    set('hc-hp', 17); await new Promise(z => setTimeout(z, 700)); out.no17 = [...document.querySelectorAll('#hc-caps tbody tr.no')].map(tr => +tr.dataset.cap);
    window.BLMSGX.seenAt = performance.now(); window.hcxFrame(performance.now(), true); await new Promise(z => setTimeout(z, 700));
    out.hp = +$('hc-hp').value; out.no = [...document.querySelectorAll('#hc-caps tbody tr.no')].map(tr => +tr.dataset.cap); out.rows = [...document.querySelectorAll('#hc-caps tbody tr')].map(tr => +tr.dataset.cap);
    out.win = window.__hcBl.blWindow({}, 1160, { F: 1053, n: 11592, span: 4, msg: true }); out.winOld = window.__hcBl.blWindow({}, 1160, { F: 1053, n: 11592, span: 4 });
    out.ver = $('ver').textContent; return out; });
  ok(r.no17.includes(21) && r.hp === 0 && !r.no.some(K => K <= 30), '2. Enemy HP left 17 (rows past the kill: ' + r.no17.slice(0, 3).join(', ') + '...) -> a new message read in farm mode sets 0 (v31: no limit; Blooper\'s own 30 HP gives the kill) : rows up to ' + Math.max(...r.rows) + ' selectable');
  ok(r.win[0] === r.winOld[0] - 110 && r.win[1] === r.winOld[1], '1. the page\'s window for a message carry: ' + JSON.stringify(r.win) + ' (v28: ' + JSON.stringify(r.winOld) + ')');
  const src = fs.readFileSync(page, 'utf8');
  ok(/Release the message \(B or A\) on the last beep/.test(src) && /RELEASE \(B\)/.test(src), '4. the release line: "Release the message (B or A) on the last beep", "RELEASE (B)"');
  ok(/^v(29|[3-9][0-9])/.test(r.ver), 'header ' + r.ver); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
