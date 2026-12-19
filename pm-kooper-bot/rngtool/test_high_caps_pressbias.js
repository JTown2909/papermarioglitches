/* High Caps press offset (12-08 console, Blooper Super Charge + Max mode, both with the seed re-found from the recorded coin
 * shines): 16:13 planned 164 (20) and got 9 = frame 165; 16:56 planned 170 (19) and got 11 = frame 172 (the frames either side
 * give 8 / 13, and the bar hide puts the press on 171.5). Both late; the page now learns the offset from the target-A bar hide
 * after each beep (HC_PRESS_LAT 250 ms after an on-time press) and moves the beeps earlier by the mean. */
'use strict';
const path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const R = require(path.join(H, 'pmrng_core.js')), { blBounces } = require(path.join(H, 'powerbounce/blmodel.js'));
function at(seed, taps) { const p = R.patternFromTaps(taps).pattern, fit = R.resync(seed, p, 3000, 64, 0).map(o => o.n); if (fit.length !== 1) return { fit };
  let s = seed; for (let i = 0; i < fit[0]; i++) s = R.adv(s); const s0 = R.seedBeforeLastDraw(s, p); return { fit, b: d => blBounces(s0, d, { coinNext: 0, dmg0: 4 }) }; }
const a = at(0xf7d13516, [88625, 90209, 91809, 93392, 96642, 98225, 103042, 107059, 111859]);
ok(a.b && a.b(164) === 20 && a.b(165) === 9 && a.b(163) === 10, '16:13: plan 164 gives 20, the result 9 is frame 165 (one late)');
const b = at(0x8e95197d, [41038, 43438, 46655, 49821, 52271, 53855, 55438, 57088, 58688, 65905, 69105, 76304]);
ok(b.fit.length === 1 && b.fit[0] === 362, '16:56: the lock 8e95197d and 12 shines fit one stream place (n ' + b.fit + ')');
ok(b.b && b.b(170) === 19 && b.b(169) === 8 && b.b(171) === 13 && b.b(172) === 11, '16:56: plan 170 gives 19; 169/171 give 8/13; the result 11 is frame 172 (two late)');
global.window = undefined; const G = {}; global.localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = v; } };
require(path.join(H, 'high_caps/hc_ext.js'));
const err1 = globalThis.hcPressErr(117225, 116928, 33.43), err2 = globalThis.hcPressErr(81888, 81582, 33.43);
ok(err1 > 1 && err1 < 1.5 && err2 > 1.5 && err2 < 2, 'bar hide - beep target: +' + err1.toFixed(2) + ' / +' + err2.toFixed(2) + ' frames (rounding to the found 1 and 2 late)');
ok(Math.abs(globalThis.hcPressBias() - 1.353) < 0.01, 'the default offset (seeded from these two and 12-09 14:35\'s +0.96, test_high_caps_blnext.js) is 1.35 frames: beeps 1.35 frames earlier');
globalThis.hcPressLearn(0); globalThis.hcPressLearn(0);
ok(Math.abs(globalThis.hcPressBias()) < 0.01, 'on-time presses pull it back (v38: two presses this session, only they count; v37: 0.81, the mean of the last 8)');
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
