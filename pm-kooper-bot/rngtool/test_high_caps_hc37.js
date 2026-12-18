/* High Caps v37: Lakilester's press read (fixtures/hc37_laki_vanish_1217.json: the five presses of 12-17 16:54-17:00 on their videos).
 *  1. the bar's vanish on the video crops (hc_ext.js hcBarVanishStep): one per press, one game frame after the target name tag goes on
 *     all five (the game's own reaction to the press), nothing else in the band moves past 3 / 255
 *  2. the read from the vanish (hcPressCue 'vanish', 250 ms): the two hits are on their frames (d806 the 10 on 806; d233 the 11 on 233,
 *     its window 233..234), the three misses (6 / 6 / 9 against 10+ / 10+ / 11+) are off their one-frame windows; the v35 bar-hide reads
 *     were 0.9-4.2 frames later (mean 2.35): the tan beam behind the coin box, a different time each press
 *  3. the bar hide as the fallback (no vanish seen): 474 ms and +-2 frames hold all five; never learned from the read
 *  4. learning (hcReadPress / hcPressLearn): a vanish read is learned, a bar-hide read is not; the old Laki offsets move by -2.35 to the
 *     v3 key; Blooper's read and key are unchanged; the bounce's count names the frame and is learned in the read's place (hc_count.js)
 *  5. the page (TOT_OUT): header v37, the press read from a vanish through the page's own hooks
 * usage: node test_high_caps_hc37.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc37_laki_vanish_1217.json'), 'utf8')), PR = FX.presses, RATE = FX.rate, LB = FX.LB;
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, clear: () => { for (const k in store) delete store[k]; } };
require(path.join(HC, 'hc_ext.js')); const CNT = require(path.join(HC, 'hc_count.js')), G = globalThis, HV = G.HC_VANISH;
const rgba = b64 => { const y = Buffer.from(b64, 'base64'), o = new Uint8ClampedArray(y.length * 4); for (let i = 0; i < y.length; i++) { o[4 * i] = o[4 * i + 1] = o[4 * i + 2] = y[i]; o[4 * i + 3] = 255; } return o; };
const pageMs = (p, tv) => p.tBeep + (tv - p.beep) * 1000 + LB;     // a video instant on the page clock
// ---- 1. the vanish on the crops
const V = PR.map(p => { const st = {}, evs = []; p.band.forEach((b, i) => { const tv = p.t0 + i / 60, ev = G.hcBarVanishStep(st, pageMs(p, tv), rgba(b), p.w, p.h); if (ev) evs.push(Object.assign({ tv }, ev)); }); return evs; });
ok(V.every(e => e.length === 1), '1. one vanish per press (' + V.map(e => e.length).join(' / ') + '), diff ' + V.map(e => e[0] && e[0].diff).join(' / ') + ' (threshold ' + HV.THR + ')');
const tagToV = PR.map((p, i) => Math.round((V[i][0].tv - p.tagGone) * 1000)), aToTag = PR.map(p => Math.round((p.tagGone - p.aDown) * 1000));
ok(tagToV.every(x => Math.abs(x - 33.4) < 9), '1. the bar goes one game frame after the name tag on all five (' + tagToV.join(' / ') + ' ms); A down -> tag ' + aToTag.join(' / ') + ' ms (the console\'s 4.5-5.5 frames)');
{ let mx = 0; PR.forEach((p, i) => { let prev = null; p.band.forEach((b, k) => { const y = Buffer.from(b, 'base64'); if (prev && p.t0 + k / 60 < V[i][0].tv - 0.001) { let d = 0; for (let j = 0; j < y.length; j++) d += Math.abs(y[j] - prev[j]); mx = Math.max(mx, d / y.length); } prev = y; }); });
  ok(mx < 3, '1. before the vanish the band never moves more than ' + mx.toFixed(1) + ' from picture to picture (the name tag, petals; after it the camera pans)'); }
// ---- 2. the read from the vanish
const reads = PR.map((p, i) => { const hideT = p.hideAt, v = { t: V[i][0].t, tPrev: V[i][0].tPrev }, cue = G.hcPressCue('laki', hideT, p.tBeep, v), err = ((cue.t - p.tBeep) - cue.lat) / RATE;
  return { cue, err, off: err - p.bias, frame: p.d + Math.round(err - p.bias), old: p.offV35 }; });
console.log('   ' + PR.map((p, i) => 'd' + p.d + ' K' + p.K + ' bounce ' + p.bounce + ': v35 ' + p.offV35.toFixed(2) + ' -> ' + p.frameV35 + ', v37 ' + reads[i].off.toFixed(2) + ' -> ' + reads[i].frame).join(' | '));
ok(reads.every(r => r.cue.cue === 'vanish' && r.cue.lat === 250 && r.cue.u === 1), '2. every press read from the vanish (250 ms, +-1 frame)');
const inW = (p, f) => f >= p.win[0] && f <= p.win[1];
ok(reads[2].frame === 806 && PR[2].bounce >= PR[2].K && reads[3].frame === 233 && inW(PR[3], reads[3].frame) && PR[3].bounce >= PR[3].K, '2. the hits on their frames: d806 -> ' + reads[2].frame + ' (the 10), d233 -> ' + reads[3].frame + ' (the 11; window ' + PR[3].win.join('..') + ')');
ok([0, 1, 4].every(i => !inW(PR[i], reads[i].frame) && PR[i].bounce < PR[i].K), '2. the misses off their windows: d1427 -> ' + reads[0].frame + ', d802 -> ' + reads[1].frame + ', d823 -> ' + reads[4].frame + ' (bounces ' + [0, 1, 4].map(i => PR[i].bounce).join(' / ') + ')');
ok(PR.every((p, i) => (inW(p, p.frameV35) && p.bounce >= p.K) || (!inW(p, p.frameV35))) && !inW(PR[2], PR[2].frameV35) && !inW(PR[3], PR[3].frameV35), '2. v35 called both hits misses (807, 236)');
const lag = PR.map((p, i) => p.offV35 - reads[i].off), mean = lag.reduce((a, b) => a + b, 0) / lag.length;
ok(Math.min(...lag) > 0.5 && Math.max(...lag) > 3.5 && Math.abs(mean - 2.35) < 0.1, '2. the v35 bar-hide read against the vanish: ' + lag.map(x => '+' + x.toFixed(2)).join(' / ') + ' frames late (mean ' + mean.toFixed(2) + ')');
// ---- 3. the fallback: the bar hide with 474 ms, +-2
const fb = PR.map(p => { const cue = G.hcPressCue('laki', p.hideAt, p.tBeep, null), err = ((cue.t - p.tBeep) - cue.lat) / RATE; return { cue, off: err - p.bias }; });
const dev = fb.map((f, i) => f.off - reads[i].off);
ok(fb.every(f => f.cue.cue === 'hide' && f.cue.lat === HV.LAKI_HIDE_LAT && f.cue.u === HV.LAKI_HIDE_U) && dev.every(x => Math.abs(x) <= HV.LAKI_HIDE_U), '3. no vanish: the bar hide at ' + HV.LAKI_HIDE_LAT + ' ms is within +-' + HV.LAKI_HIDE_U + ' of the vanish read (' + dev.map(x => (x >= 0 ? '+' : '') + x.toFixed(2)).join(' / ') + ')');
ok(CNT.pressU({ boss: 'laki' }) === 2 && CNT.pressU({ boss: 'laki', u: 1 }) === 1 && CNT.pressU({ boss: 'blooper' }) === 0, '3. hc_count.js pressU: Laki bar hide 2, Laki vanish 1, Blooper the default (PRESS_U ' + CNT.PRESS_U + ')');
{ const v = { t: PR[2].hideAt - 1000, tPrev: null }; ok(G.hcPressCue('laki', PR[2].hideAt, PR[2].tBeep, v).cue === 'hide' && G.hcPressCue('blooper', 1000, 700, { t: 900 }).cue === 'hide' && G.hcPressCue('blooper', 1000, 700).lat === 250, '3. a vanish too long before the hide is not the press\'s; Blooper reads the bar hide at 250 ms as before'); }
// ---- 4. learning
{ localStorage.clear(); store['hc-pressbias-v2-laki'] = JSON.stringify([1.4, 1.7, 2.48, 2.95]); store['hc-pressbias-v2-blooper'] = JSON.stringify([1.2, 1.9]);
  const a0 = G.hcPressBias('laki'); ok(Math.abs(a0 - ((1.4 + 1.7 + 2.48 + 2.95) / 4 - 2.35)) < 0.01 && Math.abs(G.hcPressBias('blooper') - 1.55) < 1e-9, '4. the old Laki offsets (bar hide) move by -2.35 (' + a0.toFixed(2) + '); Blooper\'s stay (1.55)');
  const seen = []; G.hcOnPress = pr => seen.push(pr); const lg = []; const plog = (e, d) => lg.push(Object.assign({ ev: e }, d));
  G.__hcLakiVanish = { t: reads[2].cue.t, tPrev: reads[2].cue.t - 25 };
  const p1 = G.hcReadPress({ t: PR[2].tBeep, rate: RATE, boss: 'laki', bias: PR[2].bias }, PR[2].hideAt, plog);
  const s1 = JSON.parse(store['hc-pressbias-v3-laki']);
  ok(p1.cue === 'vanish' && p1.learned && Math.abs(s1[s1.length - 1] - reads[2].err) < 0.01 && !store['hc-pressbias-v2-laki'].includes(String(reads[2].err.toFixed(2))), '4. a vanish read is learned (+' + reads[2].err.toFixed(2) + ' into hc-pressbias-v3-laki: ' + s1.join(', ') + ')');
  G.__hcLakiVanish = null; const n1 = s1.length;
  const p2 = G.hcReadPress({ t: PR[3].tBeep, rate: RATE, boss: 'laki', bias: PR[3].bias }, PR[3].hideAt, plog);
  ok(p2.cue === 'hide' && p2.u === 2 && !p2.learned && JSON.parse(store['hc-pressbias-v3-laki']).length === n1 && lg.some(e => e.ev === 'pressBiasSkipped' && e.why === 'lakiHide'), '4. a bar-hide read (no vanish) is not learned (pressBiasSkipped lakiHide)');
  const hp = lg.filter(e => e.ev === 'hcPress'); ok(hp.length === 2 && hp[0].cue === 'vanish' && hp[0].lat === 250 && hp[1].cue === 'hide' && hp[1].lat === 474, '4. hcPress logs the cue and its latency (' + hp.map(e => e.cue + ' ' + e.lat + ' ' + e.err).join(', ') + ')');
  // the bounce's count then teaches it. d233's 11 is frames 233 and 234 (its window): neither read can split them (a tie, not learned);
  // d806's 10 is frame 806 alone: the bar-hide read (805) is learned as the count says
  const c233 = [7, 7, 7, 7, 11, 11, 7, 7, 7], tH = CNT.pressTruth(c233, 4, 11, fb[3].off, 2), tV = CNT.pressTruth(c233, 4, 11, reads[3].off, 1);
  ok(tH.e == null && tV.e == null && tH.near.join() === '0,1', '4. d233\'s 11 on 233 or 234: the bar-hide read (' + fb[3].off.toFixed(2) + ', +-2) and the vanish read (' + reads[3].off.toFixed(2) + ', +-1) both a tie: not learned');
  const c806 = [5, 5, 5, 5, 10, 5, 6, 5, 5], T = CNT.pressTruth(c806, 4, 10, fb[2].off, 2);
  const nb = G.hcPressRelearn('laki', fb[2].off + PR[2].bias, T.e + PR[2].bias, true), s2 = JSON.parse(store['hc-pressbias-v3-laki']);
  ok(T.e === 0 && !T.agrees && s2.length === n1 + 1 && Math.abs(s2[s2.length - 1] - PR[2].bias) < 0.01, '4. d806\'s 10 names frame 806 alone; the bar-hide read said ' + (806 + Math.round(fb[2].off)) + ' (' + fb[2].off.toFixed(2) + '): learned as ' + PR[2].bias.toFixed(2) + ' (offset ' + nb + ')');
  const tie = CNT.pressTruth([7, 7, 7, 11, 7, 11, 7, 7, 7], 4, 11, 0.1); ok(tie.e == null, '4. a tie (the count on frames either side of the read) names no frame: not learned (as v36)'); }
// ---- 5. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(5 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(5 skipped: no page at ' + page + ')'); return done(); }
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms)), SL = () => window.__tot.v106.SLOG;
    const o = { ver: $('ver') && $('ver').textContent }; set('hc-boss', 'laki'); await wait(300);
    const now = performance.now(); window.HCCNT.plan = { d: 806, K: 10, src: 'route' }; window.__hcBeepSeries = null;
    window.HCCNT.read = null; window.__hcLakiVanish = { t: now - 179, tPrev: now - 204 };
    window.hcReadPress({ t: now - 478, rate: 33.43, boss: 'laki', bias: 1.48 }, now, (e, d) => window.__hcPage.slog(e, d));
    await wait(100); o.press = SL().filter(e => e.ev === 'hcPress').pop(); o.read = SL().filter(e => e.ev === 'hcPressRead').pop();
    o.fn = typeof window.hcBarVanishStep === 'function' && typeof window.hcxFrame === 'function'; return o; });
  console.log('   page: ' + JSON.stringify(r).slice(0, 600));
  ok(+String(r.ver).slice(1) >= 37, '5. the header says ' + r.ver + ' (v37+)');
  ok(r.fn && r.press && r.press.cue === 'vanish' && r.press.lat === 250 && Math.abs(r.press.err - (299 - 250) / 33.43) < 0.02 && (!r.read || r.read.cue === 'vanish'), '5. the page reads the press from the vanish (' + (r.press && r.press.err) + ' frames' + (r.read ? ', hcPressRead cue ' + r.read.cue + ' u ' + r.read.u : '') + ')');
  ok(!errs.length, '5. no page errors ' + errs.join(' | '));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
