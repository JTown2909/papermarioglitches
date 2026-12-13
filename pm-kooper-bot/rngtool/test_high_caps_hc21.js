/* High Caps v21 (12-12 15:13 Blooper 20 cap, the runner: "fix any timing thing that might be wrong here").
 *  1. the countdown vs the heard beeps on the runner's videos: browser lag + the countdown offset (default 65 ms)
 *  2. a coin-detection dropout keeps the lock when the locked stream has a shine at the new one (blKeepThroughGap)
 *  3. the page: the offset setting (persisted, logged in hcCount), the fb2 turn-5 watcher off in Blooper mode
 * usage: node test_high_caps_hc21.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// ---- 1. the videos: heard minus scheduled (ms), the browser's report, and what v21 draws
{ const V = [{ v: '14:26', heard: 108, browser: null }, { v: '14:59', heard: 113, browser: 50 }, { v: '15:13', heard: 119, browser: 49 }];
  const res = V.filter(x => x.browser != null).map(x => x.heard - (x.browser + 65));
  ok(res.every(d => Math.abs(d) <= 10), '1. dots / PRESS A vs the heard beeps with browser lag + 65 ms: ' + res.map(d => (d > 0 ? '+' : '') + d + ' ms').join(', ') + ' (v20: -63 / -70 ms)'); }
// ---- 2. keep the lock through a dropout
{ global.window = undefined; global.localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = String(v); } };
  const SL = []; globalThis.__tot = { v106: { SLOG: SL } }; globalThis.document = { getElementById: () => null };
  ['hcxSetLock', 'hcxCoinBack', 'hcxShine', 'hcxFrame'].forEach(k => { globalThis[k] = () => {}; }); globalThis.hcxStatus = () => '';
  require(path.join(H, 'high_caps/bl_charge.js')); const B = globalThis.__blCharge, X = globalThis.BLX;
  const R = require(path.join(H, 'pmrng_core.js')), adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0, dv = Math.floor(0xFFFFFFFF / 1010);
  const S0 = 0x2468ace1, rate = 33.43; globalThis.HCX = { blooper: { t0: 0, rate, cands: [{ s: S0, nc: 0, f0: 0 }] } };
  const shines = []; { const st = { s: S0, nc: 0 }; for (let f = 0; f < 900; f++) { if (f === st.nc) { const b = st.s; let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > 1009); const sh = Math.floor(v / 10) >= 70; if (sh) shines.push({ f, b }); st.nc += sh ? 48 : 24; } st.s = adv(st.s); } }
  const tgt = shines.find(x => x.f > 450), tOf = f => (f + 6) * rate;
  X.taps = [tOf(shines[0].f), tOf(tgt.f)]; X.qOff = null; SL.push({ t: tOf(shines[0].f) + 9000, ev: 'coinNoShine' });
  const k = B.blKeepThroughGap(R, tOf(tgt.f) + 20, rate);
  ok(k && k.seeds.length === 1 && k.seeds[0] === tgt.b, '2. after coinNoShine, a shine on the locked stream\'s frame ' + tgt.f + ' (+0.6 frame) keeps the lock: the seed before that draw');
  const free = (() => { for (let f = 460; f < 800; f++) if (!shines.some(x => Math.abs(x.f - f) <= 4)) return f; })();
  X.taps = [tOf(shines[0].f), tOf(free)]; ok(!B.blKeepThroughGap(R, tOf(free), rate), '2. a shine where the stream has none (frame ' + free + '): not kept (the lock is lost as before)');
  SL.length = 0; const near = shines.find(x => x.f > 40 && x.f < 300); X.taps = [tOf(shines[0].f), tOf(near.f)];
  ok(!B.blKeepThroughGap(R, tOf(near.f), rate), '2. no dropout (no coinNoShine, ' + ((tOf(near.f) - tOf(shines[0].f)) / 1000).toFixed(1) + ' s): the usual rule'); }
// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  const r = await pg.evaluate(async () => { const P = window.__hcPage, $ = id => document.getElementById(id); P.audioClock = () => ({ state: 'running', out: 0.05, base: 0, ts: null });
    await new Promise(r => setTimeout(r, 700)); P.playBeeps(performance.now() + 2500); await new Promise(r => setTimeout(r, 300));
    const e1 = window.__tot.v106.SLOG.filter(e => e.ev === 'hcCount').pop(), inp = $('hc-count-off');
    inp.value = 80; inp.dispatchEvent(new Event('change')); P.cancelBeeps({ force: true }); P.playBeeps(performance.now() + 2600); await new Promise(r => setTimeout(r, 300));
    const e2 = window.__tot.v106.SLOG.filter(e => e.ev === 'hcCount').pop();
    return { e1, e2, stored: localStorage.getItem('hc-countoff'), ver: $('ver').textContent, t5: typeof window.fb2T5Watch }; });
  ok(r.e1 && r.e1.lag === 115 && r.e1.lagBrowser === 50 && r.e1.countOff === 65, '3. default: browser 50 + offset 65 = 115 ms (hcCount ' + JSON.stringify(r.e1 && { lag: r.e1.lag, b: r.e1.lagBrowser, o: r.e1.countOff }) + ')');
  ok(r.e2 && r.e2.lag === 130 && r.stored === '80', '3. offset set to 80: the next series is drawn +130 ms, kept in hc-countoff');
  ok(/^v(2[1-9]|[3-9][0-9])(\.\d+)?$/.test(r.ver), '3. header ' + r.ver + ' (v21 or later)'); ok(!errs.length, '3. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + e); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
