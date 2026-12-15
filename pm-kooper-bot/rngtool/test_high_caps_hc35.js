/* High Caps v35: Mario's battle-entry roll in Blooper's message -> battle carry (high_caps/README.md v35).
 *  1. which draw it is (fixtures/entry_roll_v303.json.gz "blooper": 24 debug-core runs from the start of row L + 4 of the 9abcdef0 hold-92 trace,
 *     gRandSeed written there, Mario's battle actor x per row): row L + 4 draws the step, then the group of 9 (RandInt 100, 200, 100, 200, 100,
 *     200, 100, 200, 100); the group's FIRST value's class (> 50 run, 21-50 hop, <= 20 trip) is Mario's entry on all 24 (hop: he stays at
 *     x -89.44 = home + 5.56; trip: home on row 20; run: home on row 25); every other RandInt(100) of the group misses on some run;
 *  2. the model: bl_msg.js msgRun to row L + 4 then rint(100) (bl_msg_live.js carryOne's roll, logged in blMsgCarry's phases) is the first 'e'
 *     of the group on the five emulator traces of test_high_caps_hc22 (fixtures/hc22_msg_traces.json; the group is logged at the end of row L + 4
 *     or, after a coin there, as the first draws of row L + 5): nothing draws between row L + 4's step and the roll;
 *  3. the build: HC_VERSION v35, carryOne logs the roll.
 * The roll is NOT used to weigh the Blooper read's places (README v35: on console the true places sit 1-70 draws before the carry's own battle
 * place, so a place cannot be tied to one load phase's roll).
 * usage: node test_high_caps_hc35.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const B = require(path.join(HC, 'bl_msg.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'entry_roll_v303.json.gz')))).blooper;
const cls = v => (v > 50 ? 'run' : v > 20 ? 'hop' : 'trip');
// ---- 1. the slot, from Mario's path
const seen = r => { const x = r.x, home = x.findIndex((v, i) => i > 2 && v === -95), last = x.filter(v => v != null).pop(); return Math.abs(last + 89.44) < 0.05 ? 'hop' : home === 20 ? 'trip' : home === 25 ? 'run' : '?'; };
{ const R = FX.runs, obs = R.map(seen), slot = k => R.filter((r, i) => cls(r.burst[k]) === obs[i]).length, by = {};
  R.forEach((r, i) => { by[obs[i]] = (by[obs[i]] || 0) + 1; });
  ok(R.every(r => r.draws0.join() === 'step,evt_RandInt,evt_RandInt,evt_RandInt,evt_RandInt,evt_RandInt,evt_RandInt,evt_RandInt,evt_RandInt,evt_RandInt' && r.burst.length === 9) && R.every(r => r.menu === R[0].menu),
    '1. row L + 4: the step, then the group of 9, on every run; the menu ' + R[0].menu + ' rows on whatever the roll (it changes no later draw)');
  ok(slot(0) === R.length && obs.every(o => o !== '?') && Object.keys(by).length === 3, '1. the group\'s first value is Mario\'s entry on ' + slot(0) + ' / ' + R.length + ' runs (' + JSON.stringify(by) + ')');
  ok([2, 4, 6, 8].every(k => slot(k) < R.length), '1. the group\'s other RandInt(100)s: ' + [2, 4, 6, 8].map(k => slot(k) + ' / ' + R.length).join(', ')); }
// ---- 2. the model's roll against the emulator traces
const TR = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc22_msg_traces.json'))).traces;
const parse = T => T.rows.map(r => { const [c, h] = r.split(':'); return { c, s1: parseInt(h, 16) >>> 0 }; });
for (const [name, T] of Object.entries(TR)) {
  const R = parse(T), a = T.a - T.first, r0 = T.m0 - T.first + 5, L = R.findIndex((r, i) => i >= a && (r.c.match(/\./g) || []).length === 2);
  const cn = R.findIndex((r, i) => i >= r0 && r.c.includes('C')), speech = {}; R.forEach((r, i) => { const n = (r.c.match(/s/g) || []).length; if (n) speech[i] = n; });
  // the emulator's roll: row L + 4's draws in order from row L + 3's seed after, up to the first 'e'
  const rg = R[L + 4].c.includes('e') ? L + 4 : L + 5, g = R[rg].c, CODE = { X: 10000, Y: 10000, d: 200, C: 100, s: 15, e: 100, '.': 1 }; let s = R[rg - 1].s1, roll = null;
  for (const ch of g) { const r = B.rint(s, CODE[ch]); if (ch === 'e') { roll = r[1]; break; } s = r[0]; }
  // the model from the release row (its seed and coin from the trace; the drips' first draws as test_high_caps_hc22 finds them)
  const run = fs2 => { let st = { s: R[r0 - 1].s1, cn, drips: fs2.slice() }; const seeds = []; for (let r = r0; r < a; r++) { st = B.holdRow(st, r); seeds.push(st.s); }
    return { st, seeds: seeds.concat(B.msgRun({ s: st.s, A: a, cn: st.cn, drips: st.drips }, { L, speech, upto: R.length - 1, rows: true }).seeds) }; };
  const firsts = []; let res = null;
  for (let it = 0; it < 8; it++) { const o = run(firsts); let bad = -1;
    for (let i = 0; i < o.seeds.length; i++) { const row = r0 + i, burst = R[row].c.includes('e') && !(R[row + 1] && R[row + 1].c.includes('e')); if (o.seeds[i] !== R[row].s1 && !burst) { bad = row; break; } }
    if (bad < 0) { const e = B.msgRun({ s: o.st.s, A: a, cn: o.st.cn, drips: o.st.drips }, { L, speech, upto: L + 4 }); res = B.rint(e.s, 100)[1]; break; }
    if (R[bad].c.includes('d') && !firsts.includes(bad)) firsts.push(bad); else break; }
  const coinFirst = (!g.includes('C') || g.indexOf('C') < g.indexOf('e')) && (rg === L + 4 || g.indexOf('e') === 0);
  ok(roll != null && res === roll && coinFirst, '2. ' + name + ': row L + ' + (rg - L) + ' "' + g + '"' + (rg > L + 4 ? ' (row L + 4 "' + R[L + 4].c + '")' : '') + ', the emulator\'s roll ' + roll + ' (' + cls(roll) + '), the model\'s ' + res + (g.includes('C') ? ' (the coin draws first)' : ''));
}
// ---- 3. the build
{ const st = fs.readFileSync(path.join(HC, 'hc_storage.js'), 'utf8'), lv = fs.readFileSync(path.join(HC, 'bl_msg_live.js'), 'utf8');
  ok(/HC_VERSION = 'v(3[5-9]|[4-9]\d)'/.test(st) && /x\.n, x\.roll\]/.test(lv) && /roll = BM\.rint\(re\.s, 100\)\[1\]/.test(lv), '3. HC_VERSION v35+, blMsgCarry logs each phase\'s roll'); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
