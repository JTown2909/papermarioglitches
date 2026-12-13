// High Caps: the Power Bounce rhythm by boots (12-08 emulator, Lakilester 0x1905, seed 12345678, the same target-A frame 0, boots written
// before the battle; scratchpad boots/bt.py): HP drops (hits) and the cap rolls (rand_int(100) one frame before the next hit).
// Checks: the models' frame formulas (first hit, +per a hit, roll one frame before the next hit) give exactly the measured frames, the
// default per (26) keeps the old Normal Boots answers, and the built page's Boots setting reaches the models.
'use strict';
const path = require('path'), fs = require('fs');
let ok = 0, bad = 0; const t = (c, m) => { if (c) { ok++; console.log('ok  ', m); } else { bad++; console.log('FAIL', m); } };
const MEAS = { normal: { per: 26, hits: [44, 70, 96, 122, 148, 174, 200], rolls: [69, 95, 121] },
  super: { per: 39, hits: [44, 83, 122, 161, 200, 239, 278], rolls: [82, 121, 160] },
  ultra: { per: 27, hits: [44, 71, 98, 125, 152, 179, 206], rolls: [70, 97, 124] } };
for (const [b, m] of Object.entries(MEAS)) {
  t(m.hits.every((h, k) => h === 44 + m.per * k), '1. ' + b + ' Boots: hits on 44 + ' + m.per + 'k');
  t(m.rolls.every((r, k) => r === 43 + m.per * (k + 1)), '1. ' + b + ' Boots: roll k one frame before hit k + 1 (d + 43 + ' + m.per + '(k + 1))');
}
// 2. default per = the old Normal Boots model (old Blooper loop copied here)
global.window = undefined;
const blsrc = fs.readFileSync(path.join(__dirname, 'powerbounce', 'blmodel.js'), 'utf8');
const BL = new Function(blsrc.replace("'use strict';", '') + '\nreturn { blBounces };')();
const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
function randInt(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
const TH = (() => { const r = []; let c = 200; for (let i = 0; i < 60; i++) { c = Math.floor(c * 90 / 100); r.push(c); } return r; })(), ns = d => d >= 9 ? 11 : d >= 5 ? 10 : d >= 3 ? 8 : 6;
function old(seed, d, o) { const st = { s: seed >>> 0 }, dmg0 = o.dmg0 || 1, kmax = 60; let nc = o.coinNext, k = 0, hit = 0;
  for (let f = 0; f < d + 76 + 26 * kmax; f++) { if (f === d + 51 + 26 * hit && hit === k) { for (let i = ns(Math.max(1, dmg0 - hit)); i > 0; i--) randInt(st, 359); hit++; }
    if (f === d + 76 + 26 * k) { if (randInt(st, 100) > TH[k]) return k + 2; k++; if (k >= kmax) return k + 2; } if (f === nc) nc += randInt(st, 100) >= 70 ? 48 : 24; st.s = adv(st.s); } return k + 2; }
let same = 0, diff39 = 0; for (let i = 0; i < 300; i++) { const s = (Math.random() * 2 ** 32) >>> 0, d = i % 40, o = { coinNext: 7 + i % 24, dmg0: 1 + i % 4 };
  if (BL.blBounces(s, d, o) === old(s, d, o)) same++; if (BL.blBounces(s, d, { ...o, per: 39 }) !== old(s, d, o)) diff39++; }
t(same === 300, '2. Blooper default (26) = the old model, ' + same + '/300'); t(diff39 > 100, '2. Super Boots (39) changes the answers (' + diff39 + '/300)');
const L = require('./high_caps/laki_model.js');
const lk = (per) => { let n = 0; for (let i = 0; i < 200; i++) { const S = { s: (i * 2654435761) >>> 0, nf: 3, nc: 17 }; n += L.bounces(S, 0, 10 + i % 30, 1, Infinity, per); } return n; };
t(lk() === lk(26) && lk(27) !== lk(26), '2. Lakilester: default 26, Ultra 27 differs');
// 3. the page: Boots setting -> window.hcBootsPer, strat box, damage default
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => { const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, o = {};
    o.side = getComputedStyle($('side')).display; o.p0 = window.hcBootsPer(); o.dmg = $('hc-dmg0').value; o.strat = $('hc-strat').textContent;
    set('hc-boots', 'super'); await new Promise(r => setTimeout(r, 300)); o.p1 = window.hcBootsPer(); o.dmg1 = $('hc-dmg0').value;
    set('hc-boss', 'fb2c'); await new Promise(r => setTimeout(r, 900)); o.strat2 = $('hc-strat').textContent; set('hc-boots', 'normal'); await new Promise(r => setTimeout(r, 300)); o.dmg2 = $('hc-dmg0').value; return o; });
  t(r.side === 'none', '3. the endgame route side panel is gone'); t(r.p0 === 26 && r.p1 === 39, '3. Boots setting reaches the models (Normal 26, Super 39)');
  // v23: Blooper / Lakilester start from the Boots alone (a Charge counts once the reader sees it); phase 2 keeps its strat's Super Charge
  t(r.dmg === '1' && r.dmg1 === '2' && r.dmg2 === '2', '3. first-hit damage = boots (+ the charges read): Blooper Normal 1, Super 2; phase 2 (Super Charge, defence 2) Normal 2 (got ' + r.dmg + ', ' + r.dmg1 + ', ' + r.dmg2 + ')');
  t(/T1: \(a Charge, if used\)/.test(r.strat) && /T2: Bounce/.test(r.strat) && /Peach Beam/.test(r.strat2) && /T3: Bounce/.test(r.strat2), '3. strat box: Blooper and phase 2 turns');
  t(!errs.length, '3. no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})();
