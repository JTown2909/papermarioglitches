/* High Caps v16 (hc16): the hc15 console run 12-09 15:34 (fixtures/console_1209_1534_bl.json; Blooper, Normal Boots, T1 Super Charge +
 * Do Nothing, T2 Power Bounce, Max mode). What went wrong there:
 *  - turn 2's first two tapped shines came during Blooper's attack (video), so the turn-2 lock (382) was false; the next shine lost it
 *    (a real loss), but the re-find window started at that false lock's anchor (431) and left the true place (457) out: 812 was locked
 *    (false), lost again, and the silence check went on through the 13 s bounce (coin hidden) and "locked" 1246 (false), which Max beeped;
 *  - Max beeped 20+ (from the false 812) before its scan was done, the scan then moved the target to 22+ minutes away while the beeps
 *    played, and the lock was lost 2.3 s before the beep: the list and the strip showed nothing for the frame being beeped.
 * Checked here: the stream facts, the replay through hc_live.js + bl_charge.js (node, stubbed page: the lost lock re-finds 457 and
 * keeps it through the last shines, no lock while the coin is hidden), and in the built page: one Caps table (fixed size, Next
 * column filled), a lost lock cancels Max's beeps, a beeped target is kept. usage: node test_high_caps_hc16.js [HC=page] */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const R0 = require(path.join(H, 'pmrng_core.js')), { blBounces } = require(path.join(H, 'powerbounce/blmodel.js'));
const E = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_1209_1534_bl.json'), 'utf8')).events, SEED = 0x3280cfae;
const shines = E.filter(e => e.ev === 'shine' && e.at > 263000).map(e => e.at);     // turn 2 on (the first shine is before the Charge)
// ---- 0. facts
{ const fit = (a, b, lo, hi) => R0.resync(SEED, R0.patternFromTaps(shines.slice(a, b)).pattern, hi, 512, lo).map(o => o.n);
  ok(fit(0, 3, 0, 3000).every(n => n < 283 || n > 393), '0. turn 2\'s first three shines fit no place in turn 2\'s window 283..393 (the first two came during Blooper\'s attack)');
  ok(JSON.stringify(fit(2, 6, 0, 3000)) === '[457]', '0. the shines from 269.9 s on (S.........S....SS) fit the Charge\'s stream at 457 only (not hc15\'s 812 or 1246)');
  let s = SEED; for (let i = 0; i < 457; i++) s = R0.adv(s);
  const near = []; for (let d = 485; d <= 494; d++) near.push(blBounces(s, d, { coinNext: 0, dmg0: 4 }));
  ok(near.filter(b => b === 13).length >= 3, '0. the bounce (press ~16.3 s after the 457 shine) gave 13 hits in the video: 13 on ' + near.filter(b => b === 13).length + ' of the 10 frames around it (' + near.join(',') + ')'); }
// ---- 1. replay (stubbed page)
global.window = undefined; global.localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = v; } };
require(path.join(H, 'high_caps/hc_ext.js'));
let CLOCK = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => CLOCK }, configurable: true, writable: true });
const SL = [], R = Object.assign({}, R0, { searchShineStart: () => (SL.push({ ev: 'coinOnlySearch' }), []) }), CH = { state: 'idle', prof: null, trig: null };
globalThis.LAKI_MODEL = require(path.join(H, 'high_caps/laki_model.js')); globalThis.blBounces = blBounces; globalThis.__tot = { v106: { SLOG: SL } };
globalThis.__hcPage = { R, FRAME: 1000 / (60000 / 1001 / 2), slog: (e, d) => SL.push(Object.assign({ t: CLOCK, ev: e }, d)), num: k => (k === 'vlag' ? 50 : 0), onTarget: () => false, consoleRate: () => 33.427, coreText: '' };
globalThis.__hc = { hcBoss: () => 'blooper', hcShow() {}, hcMode: () => 'max', hcTarget: () => 'auto', hcHp: () => 30, hcDmg0: () => 4 };
globalThis.__hcBlCore = { CHG: () => CH, reset: () => Object.assign(CH, { state: 'idle', prof: null, trig: null }) };
Object.assign(globalThis, require(path.join(H, 'high_caps/hc_live.js')));
require(path.join(H, 'high_caps/bl_charge.js'));
globalThis.document = { getElementById: id => (id === 'hc-boss' ? { value: 'blooper' } : null) };
const BLX = globalThis.BLX; BLX.mode = 'charge'; BLX.chg = 'super';
const hide = [[286117, 299009]], present = t => !hide.some(([a, z]) => t >= a && t < z);
CLOCK = 262000;
for (const e of E.concat([{ t: 302000, ev: 'end' }])) {
  while (CLOCK + 33 < e.t) { CLOCK += 33; globalThis.hcxFrame(CLOCK, present(CLOCK)); }
  CLOCK = e.t;
  if (e.ev === 'shine') globalThis.hcxShine(e.at);
  else if (e.ev === 'hcxCoinBack' && e.t > 263000) globalThis.hcxCoinBack(e.ms);
  else if (e.ev === 'blChargeLock') { CH.state = 'locked'; CH.prof = { id: 'bl' }; CH.trig = { t: 258821 }; globalThis.__hcBl.onLock(SEED, e.qs, 265084 - 194 * 33.46, 33.46); }
}
const ev = n => SL.filter(x => x.ev === n), locks = ev('blChLock').map(x => x.n), lost = ev('blChLost');
console.log('   locks ' + JSON.stringify(locks) + ', lost ' + JSON.stringify(lost.map(x => [x.anchor, x.confirmed, x.lo0])));
ok(locks[0] === 382 && lost.length === 1 && lost[0].confirmed === false && lost[0].lo0 === 283, '1. the false turn-2 lock 382 is lost on the next shine (a real loss: unconfirmed), the re-find reaches back to turn 2\'s window (283)');
ok(locks.length === 2 && locks[1] === 457, '1. the re-find locks the true place 457 (hc15: 812, then 1246)');
ok(!SL.some(x => x.ev === 'blChLock' && x.t >= 286117 && x.t < 300000), '1. no lock while the coin is hidden for the bounce (hc15 locked 1246 from that silence)');
ok(ev('blChNext').length === 1 && ev('blChNext')[0].anchor === 929, '1. the coin back after the bounce starts the next turn\'s re-find from the 457 lock\'s last shine (929)');
// ---- 2. the built page
(async () => {
  const a = process.argv.find(x => x.startsWith('HC=')), page = a ? a.slice(3) : path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(2 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(2 skipped: no page)'); return done(); }
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1600, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const o = { ver: $('ver').textContent, headerFirst: !!(document.querySelector('header') && document.querySelector('header').compareDocumentPosition($('strip')) & 4) };
    set('hc-boss', 'blooper'); set('hc-mode', 'max'); set('hc-hp', '30'); set('hc-dmg0', '4'); set('hc-max-min', '2');
    const calls = { play: 0, cancel: 0 }, P = window.__hcPage, pb = P.playBeeps, cb = P.cancelBeeps; P.playBeeps = () => (calls.play++, true); P.cancelBeeps = o2 => (calls.cancel++, cb.call(P, o2));
    await wait(800); o.rows = [...document.querySelectorAll('#hc-caps tbody tr[data-cap]')].map(x => +x.dataset.cap); o.tables = document.querySelectorAll('#hc-side table').length;
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x1c08132d, nc: 5, f0: 0 }] });
    const sizes = new Set(); for (let i = 0; i < 16; i++) { await wait(400); const t = document.querySelector('#hc-caps table').getBoundingClientRect(), s = $('hc-side').getBoundingClientRect(); sizes.add([t.width, t.height, s.width, s.height].map(Math.round).join('x')); }
    o.sizes = [...sizes]; o.next = [...document.querySelectorAll('#hc-caps tbody tr')].map(x => x.cells[4].textContent).slice(0, 12);
    // aim at the soonest 12+ frame (a click on its row), wait for the beeps, then lose the lock
    const row = document.querySelector('#hc-caps tbody tr[data-cap="12"]'); row.click(); o.sel = !!row.classList.contains('sel');
    for (let i = 0; i < 40 && !window.HCMAX.beeped; i++) await wait(250);
    o.beeped = window.HCMAX.beeped; o.line = $('hc-max-out').textContent;
    const c0 = calls.cancel; window.hcxSetLock('blooper', null); await wait(700);
    o.cancelOnLost = calls.cancel > c0; o.lostLog = window.__tot.v106.SLOG.some(e => e.ev === 'hcMaxLost'); o.lostLine = $('hc-max-out').textContent;
    P.playBeeps = pb; P.cancelBeeps = cb; return o; });
  console.log('   page: ' + JSON.stringify(r));
  ok(/^v(1[6-9]|[2-9][0-9])(\.\d+)?$/.test(r.ver) && r.headerFirst, '2. the header (High Caps ' + r.ver + ') comes before the Hit Line');
  ok(r.tables === 1 && r.rows[0] === 8 && r.rows[r.rows.length - 1] === 24, '2. the right column is one table, Blooper caps 8+ .. 24+ (median wait up to a day)');
  ok(r.sizes.length === 1, '2. the table and the column keep their size while the scan and the clock run: ' + r.sizes.join(' '));
  ok(r.next.filter(x => /^\d+:\d\d · \d+%$/.test(x)).length >= 8, '2. the Next column shows the soonest frame per cap and its chance: ' + r.next.join(' | '));
  ok(r.sel && r.beeped != null && /BEEPING/.test(r.line) && /Press A on the last beep/.test(r.line), '2. a row click aims Max at it (highlighted) and beeps: ' + r.line);
  ok(r.cancelOnLost && r.lostLog && /beeps are cancelled/.test(r.lostLine), '2. the lock lost while beeping: the beeps are cancelled and the line says so');
  ok(!errs.length, '2. no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0; }
