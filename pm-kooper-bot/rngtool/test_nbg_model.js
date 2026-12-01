/* v208: Normal Boots Goombario Final Bowser, phase 2 turn model (charge_live/nbg_model.js) against 10 emulator turns
 * (fixtures/nbg_turns.json: fb2_route/nbg_log.py; Do Nothing, Goombario's Charge left to run out, his box closed with A, and his
 * Headbonk x2 at charge 6).
 * From the seed before frame 13 of Mario's Super Charge, every frame's seed to the Close Call roll is the game's, and the roll
 * (< 30: Bowser misses) is Mario's fate. usage: node test_nbg_model.js */
'use strict';
const fs = require('fs'), path = require('path'), N = require('./charge_live/nbg_model.js');
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_turns.json'), 'utf8'));
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const moves = {};
for (const r of X.runs) {
  const s = r.s.map(h => parseInt(h, 16) >>> 0);
  let best = null;
  for (let p2 = 0; p2 < 220 && !(best && best.k === s.length); p2++) for (let p1 = 0; p1 < 130; p1++) {
    const o = N.turn({ s: s[0], nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, P: r.P, vars: X.vars, ph: [p1, p2], trace: true });
    let k = 0; while (k < o.trace.length && k < s.length && o.trace[k] === s[k]) k++;
    if (!best || k > best.k) best = { k, o };
    if (k === s.length) break;
  }
  const o = best.o, full = best.k === s.length && o.ccAt === r.cc;
  check(full && o.lucky === (r.hpEnd > 0), r.file + ': ' + r.move + (r.P != null ? ' (box A on G + ' + (r.P - r.G) + ')' : '') + ', every seed to the roll on +' + r.cc + ' (' + best.k + ' / ' + s.length + '), ' + o.atk + ', roll ' + o.cc + (o.lucky ? ' (Mario lives)' : ' (hit)'));
  moves[r.move + (r.P != null ? '+A' : '')] = (moves[r.move + (r.P != null ? '+A' : '')] || 0) + 1;
}
check(Object.keys(moves).length === 4, 'all four levers covered: ' + JSON.stringify(moves));
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
