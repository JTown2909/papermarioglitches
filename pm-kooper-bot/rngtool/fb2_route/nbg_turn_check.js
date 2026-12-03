/* v224: the page's Normal Boots Goombario turn model (charge_live/nbg_model.js, Do Nothing) against turns logged by nbg_route_log.py
 * MODE=turn (the runner's v223 phase 2: T7 / T8 after T5 Repel Gel and T6 Jammin' Jelly). Frame 0 = Mario's Super Charge confirm; from
 * the seed before frame 13 (the lightning phases searched), every frame's seed to Bowser's choice (and the Close Call roll when he
 * attacks Mario in Danger) must be the game's, with Bowser's vars as the game held them before his turn.
 * usage: node nbg_turn_check.js turn_*.json   (prints one line per turn; --fixture OUT.json writes the compact runs) */
'use strict';
const fs = require('fs'), path = require('path'), N = require('../charge_live/nbg_model.js');
const args = process.argv.slice(2), fxi = args.indexOf('--fixture'), FX = fxi >= 0 ? args.splice(fxi, 2)[1] : null;
const varsOf = (p, chargedAfter) => ({ turn: p.bvars[0], sinceShock: p.bvars[2], sinceStar: p.bvars[3], sinceClaw: p.bvars[4], sinceSlam: p.bvars[5],
  sinceRecover: p.bvars[6], recovers: p.bvars[7], enchanted: !!p.ench, charged: chargedAfter, hpGap: Math.trunc(p.hp * 100 / p.hpmax) - Math.trunc(p.bhp * 100 / p.bmax) });
let fails = 0; const runs = [];
for (const file of args) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (d.error || !d.marks || !d.marks.M || (!d.marks.G && d.goomba_up !== false)) { console.log('skip ' + path.basename(file) + ': ' + (d.error || 'no marks')); continue; }
  const M = d.marks.M[0], pop = d.goomba_up === false, G = pop ? null : d.marks.G[0] - M, Pk = pop && d.marks.K ? d.marks.K[0] - M : null, L = d.log, end = d.marks.end;
  const rel = f => L[M + f];
  // the frames to compare: 13 .. the frame after Bowser's choice / Close Call roll (the model stops there)
  const s = []; for (let f = 13; M + f < end; f++) s.push(parseInt(rel(f).s0, 16) >>> 0);
  let nc = null; for (let f = 13; M + f < end; f++) if (rel(f).c.some(c => c[0] === 'coin')) { nc = f; break; }
  const pre = Object.assign({ hpmax: 10 }, d.pre), v = varsOf(pre, true);
  let best = null;
  for (let p2 = 0; p2 < 220 && !(best && best.full); p2++) for (let p1 = 0; p1 < 130; p1++) {
    const o = N.turn({ s: s[0], nc, inst: [] }, 13, { move: pop ? 'popup' : 'donothing', G, P: Pk, vars: v, ph: [p1, p2], trace: true });
    let k = 0; while (k < o.trace.length && k < s.length && o.trace[k] === s[k]) k++;
    const full = k === o.trace.length;
    if (!best || k > best.k) best = { k, o, ph: [p1, p2], full };
    if (full) break;
  }
  const o = best.o, atkG = d.atk, same = (o.atk === atkG) || (atkG === 'other' && (o.atk === 'fire' || o.atk === 'lightning'));
  const ok = best.full && same;
  if (!ok) fails++;
  console.log((ok ? 'ok   ' : 'FAIL ') + path.basename(file) + (pop ? ': popup A = M + ' + Pk : ': G = M + ' + G) + ', vars ' + JSON.stringify([v.turn, v.sinceShock, v.sinceStar, v.sinceClaw, v.sinceSlam, v.hpGap]) +
    ', model ' + o.atk + (o.cc != null ? ' roll ' + o.cc + ' on +' + o.ccAt : '') + ' / game ' + atkG + ', seeds ' + best.k + ' / ' + o.trace.length + ' (ph ' + best.ph + ')' +
    ', Mario ' + d.pre.hp + ' -> ' + (d.post || {}).hp);
  runs.push({ file: path.basename(file), seed: d.seed, move: pop ? 'popup' : 'donothing', G, P: Pk, nc, vars: v, ph: best.ph, s: s.slice(0, o.trace.length).map(x => x.toString(16).padStart(8, '0')), atk: atkG, model: o.atk, cc: o.cc, ccAt: o.ccAt, hpPre: d.pre.hp, hpPost: (d.post || {}).hp });
}
if (FX) fs.writeFileSync(FX, JSON.stringify({ about: 'v224: nbg_route_log.py MODE=turn runs (frame 0 = the Super Charge confirm; s from frame 13)', runs }));
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
