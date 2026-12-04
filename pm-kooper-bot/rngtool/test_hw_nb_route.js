/* v208: the Normal Boots Hallway from Time Out to the T5 Power Bounce on the page's core (pmrng_core.js TURNS to_nb / nb_gch /
 * nb_syrup / hw_charge, profile hwpb6n) against an emulator fight (fixtures/hw_nb_route.json, nb_cc/hw_route_log.py): every frame's
 * seed from the Time Out confirm to the Power Bounce target A (Bowser STOPped on T2-T4: Goombario's box As draw nothing), the T4 Super
 * Charge read point among them, and the bounce count the profile gives from the target A's seed.
 * usage: node test_hw_nb_route.js */
'use strict';
const fs = require('fs'), path = require('path'), R = require('./pmrng_core.js');
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'hw_nb_route.json'), 'utf8')), m = X.marks, s = X.s.map(h => parseInt(h, 16) >>> 0);
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const PB = m['T5 Power Bounce'];
const E = R.buildEv([{ f: 0, id: 'to_nb' }, { f: m['T2 Goombario Charge'], id: 'nb_gch' }, { f: m['T2 cancel A'], id: 'nb_hwstop' }, { f: m['T3 Maple Syrup'], id: 'nb_syrup' },
  { f: m['T3 Goombario Charge'], id: 'nb_gch' }, { f: m['T3 cancel A'], id: 'nb_hwstop' }, { f: m['T4 Super Charge'], id: 'hw_charge' }, { f: m['T4 Goombario Charge'], id: 'nb_gch' }, { f: m['T4 cancel A'], id: 'nb_hwstop' }]);
const S = { s: s[0], nc: X.nc, inst: [] }; let k = 0;
for (; k < PB; k++) { if (S.s !== s[k]) break; R.frameEv(S, k, E); }
check(k === PB, 'every seed from the Time Out confirm to the T5 target A (' + k + ' / ' + PB + ' frames; T4\'s Super Charge on +' + m['T4 Super Charge'] + ')');
// the bounces from the target A frame's seed (hwpb6n: hits' draws and the cap rolls; hits = 2 + the rolls passed in a row)
const P = R.PROFILES.hwpb6n_nopr,     /* v230: the emulator fight (fixture) has no Power Rush; the route's hwpb6n has it */ T = { s: s[PB], nc: S.nc }; let passed = 0, stop = false, f = PB, okSeeds = true;
for (; f < PB + 152; f++) { if (T.s !== s[f]) { okSeeds = false; break; } const roll = P.rolls.find(r => r.at === f - PB);
  if (f === T.nc) { const q = R.randInt(T.s, 100); T.s = q[0]; T.nc = f + (q[1] >= 70 ? 48 : 24); }
  if (roll) { const q = R.randInt(T.s, 100); T.s = q[0]; if (!stop && roll.ok(q[1])) passed++; else stop = true; }
  for (const mx of P.effects[f - PB] || []) T.s = R.randInt(T.s, mx)[0]; T.s = R.adv(T.s); }
check(okSeeds && 2 + passed === X.hits, 'the Power Bounce: every seed to +152, ' + (2 + passed) + ' hits by the profile, the emulator ' + X.hits);
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
