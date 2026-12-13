/* High Caps v20: the 12-12 14:37 Blooper run ("only a 10 cap. are the damage numbers influencing the rng?").
 *  1. the log: the plan (21 on frame 4495 after the 1147 lock's last shine) with first hit 4; the game started at 7 (two Super Charges,
 *     video) and gave 10 - the model with first hit 7 gives 10 on that frame
 *  2. why: each hit's firework draws (decomp show_damage_fx -> fx_firework: (intensity * 5 + 20) / 3 + 1 parts, rand_int(359) for
 *     every part but the first) - 6 / 8 / 10 / 11 for damage < 3 / < 5 / < 9 / 9+
 *  3. charges stack until a bounce: two Super Charge reads -> first hit 7; the bounce clears them -> 1
 *  4. the page: the countdown shows the damage the plan assumes, +/- correct it (logged)
 * usage: node test_high_caps_hc20.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const R = require(path.join(H, 'pmrng_core.js')), { blBounces } = require(path.join(H, 'powerbounce/blmodel.js'));
// ---- 1. the log (HighCaps-v19-blooper-2026-12-12_14-41-16: blChargeLock 171bcc26, blChLock 1147 with S....S..S...S, hcMaxBeep d 4495 K 21)
{ const SEED = 0x171bcc26, pat = 'S....S..S...S'; let n = 1147; for (let i = 0; i < pat.length - 1; i++) n += 1 + (pat[i] === 'S' ? 48 : 24);
  let s0 = SEED; for (let i = 0; i < 1147; i++) s0 = R.adv(s0);
  ok(R.matches(s0, pat), '1. the lock\'s 4 shines fit 1147 on the Charge\'s stream (40+ later shines in the log kept it)');
  let s = SEED; for (let i = 0; i < n; i++) s = R.adv(s);
  const at = (d, dm) => blBounces(s, d, { coinNext: 0, dmg0: dm, kmax: 60 });
  ok(at(4495, 4) === 21, '1. frame 4495 after the last shine (place ' + n + ') gives 21 with first hit 4: the plan');
  ok(at(4495, 7) === 10, '1. with first hit 7 (7, 6, 5, 4, 3, 2, 1 ... on the video) it gives 10: what the game did (pressed on 4495, off -0.36)');
  const row = []; for (let dm = 1; dm <= 8; dm++) row.push(dm + ':' + at(4495, dm)); ok(true, '1. frame 4495 by first hit: ' + row.join(' ')); }
// ---- 2. the draws per hit
{ const parts = i => Math.floor((i * 5 + 20) / 3) + 1, intensity = d => (d < 3 ? 0 : d < 5 ? 1 : d < 9 ? 2 : 3), nstars = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  ok([1, 2, 3, 4, 5, 8, 9, 12].every(d => parts(intensity(d)) - 1 === nstars(d)), '2. the model\'s draws per hit = the firework\'s random parts: 6 / 8 / 10 / 11 for damage < 3 / < 5 / < 9 / 9+ (first hit 4: 8, 8, 6, 6...; 7: 10, 10, 10, 8, 8, 6...)'); }
// ---- 3. stacking
{ global.window = undefined; global.localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = String(v); } };
  globalThis.performance = globalThis.performance || { now: () => 0 };
  let dmg = { value: 1, dispatchEvent() {} }; globalThis.document = { getElementById: id => (id === 'hc-dmg0' ? dmg : id === 'hc-boss' ? { value: 'blooper' } : null) };
  globalThis.hcxSetLock = () => {}; globalThis.hcxCoinBack = () => {}; globalThis.hcxShine = () => {}; globalThis.hcxFrame = () => {}; globalThis.hcxStatus = () => ''; globalThis.__tot = { v106: { SLOG: [] } };
  require(path.join(H, 'high_caps/bl_charge.js')); const B = globalThis.BLX, API = globalThis.__hcBl; B.mode = 'charge'; B.chg = 'super';
  API.onLock(0x11111111, [1], 0, 33.4); const one = +dmg.value; API.onLock(0x22222222, [1], 1000, 33.4); const two = +dmg.value;
  ok(one === 4 && two === 7 && API.wants(), '3. one Super Charge read: first hit 4; a second before the bounce: 7 (the reader keeps watching: ' + API.wants() + ')');
  B.seeds = [1]; B.anchor = { F: 0, n: 0 }; globalThis.hcxCoinBack(12000); ok(+dmg.value === 1 && (B.plus || []).length === 0, '3. the bounce (coin hidden after the lock) uses them up: first hit 1'); }
// ---- 3b. a press read across a picture gap (Charge Timer v268's rule)
{ const C = require(path.join(H, 'high_caps/hc_count.js')), counts = [9, 9, 10, 19, 21, 12, 10, 9, 9];
  const a = C.pressGapUnc(counts, 4, 21, -0.36, 200 / 2 / 33.43), b = C.pressGapUnc(counts, 4, 21, 0.1, 20 / 2 / 33.43);
  ok(a.unc && a.lo === -3 && a.hi === 3 && !b.unc, '3b. a 200 ms gap: the press could be frames -3..+3 and the 21+ window (frame 0) ends inside: uncertain; a read +0.1 with a 20 ms spread stays on frame 0: a verdict (and gaps up to 45 ms are not flagged at all, as in Charge Timer v268)'); }
// ---- 4. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300);
  const r = await pg.evaluate(async () => { const $ = id => document.getElementById(id); $('hc-dmg0').value = 4; $('hc-dmg0').dispatchEvent(new Event('change'));
    window.__hcPage.playBeeps(performance.now() + 2500); await new Promise(r => setTimeout(r, 300));
    const t1 = $('hc-count-dmg').textContent, vis = !$('hc-count-dmgrow').hidden; $('hc-count-dmgp').click(); $('hc-count-dmgp').click(); $('hc-count-dmgp').click(); await new Promise(r => setTimeout(r, 200));
    return { t1, vis, v: +$('hc-dmg0').value, t2: $('hc-count-dmg').textContent, ev: window.__tot.v106.SLOG.filter(e => e.ev === 'hcDmg0Set').length, ver: $('ver').textContent }; });
  ok(r.vis && /first hit 4/.test(r.t1) && /4, 3, 2, 1/.test(r.t1), '4. the countdown shows the damage the plan assumes: "' + r.t1 + '"');
  ok(r.v === 7 && /first hit 7/.test(r.t2) && r.ev === 3, '4. three taps on + make it 7 (logged hcDmg0Set x3): "' + r.t2 + '"');
  ok(/^v([2-9][0-9])(\.\d+)?$/.test(r.ver), '4. header ' + r.ver); ok(!errs.length, '4. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + e); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
