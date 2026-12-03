/* v225: Bowser's attack carried to the next Mario menu (charge_live/nbg_model.js after()) against turns logged by nbg_route_log.py
 * MODE=turn (GUARD=1: the runner's guard, an A 2 frames before Mario's HP drops; HP=1 / 10). As nbg_turn_check.js to Bowser's choice
 * (and the Close Call roll when Mario is in Danger), then every frame's seed to the menu must be the game's.
 * usage: node nbg_after_check.js LOG.json ...   (--fixture OUT.json writes the compact runs) */
'use strict';
const fs = require('fs'), path = require('path'), N = require('../charge_live/nbg_model.js');
const args = process.argv.slice(2), fxi = args.indexOf('--fixture'), FX = fxi >= 0 ? args.splice(fxi, 2)[1] : null, V = args.includes('-v') ? (args.splice(args.indexOf('-v'), 1), true) : false;
const varsOf = p => ({ turn: p.bvars[0], sinceShock: p.bvars[2], sinceStar: p.bvars[3], sinceClaw: p.bvars[4], sinceSlam: p.bvars[5],
  sinceRecover: p.bvars[6], recovers: p.bvars[7], enchanted: !!p.ench, charged: true, hpGap: Math.trunc(p.hp * 100 / 10) - Math.trunc(p.bhp * 100 / p.bmax) });
let fails = 0; const runs = [];
for (const file of args) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), name = path.basename(file);
  if (d.error || !d.marks || !d.marks.M) { console.log('skip ' + name + ': ' + (d.error || 'no marks')); continue; }
  const M = d.marks.M[0], pop = d.goomba_up === false, G = pop ? null : d.marks.G[0] - M, Pk = pop && d.marks.K ? d.marks.K[0] - M : null, L = d.log, end = d.marks.end;
  const s = []; for (let f = 13; M + f < end; f++) s.push(parseInt(L[M + f].s0, 16) >>> 0);
  let nc = null; for (let f = 13; M + f < end; f++) if (L[M + f].c.some(c => c[0] === 'coin')) { nc = f; break; }
  const v = varsOf(d.pre), danger = d.pre.hp <= 5, gd = !!(d.marks.guard && d.marks.guard.length), shroom = (d.pre.items || []).includes(0x95);
  const o0 = { move: pop ? 'popup' : 'donothing', G, P: Pk, vars: v, danger };
  let best = null;
  for (let p2 = 0; p2 < 220 && !(best && best.full); p2++) for (let p1 = 0; p1 < 130; p1++) {
    const o = N.turn({ s: s[0], nc, inst: [] }, 13, Object.assign({ ph: [p1, p2], trace: true }, o0));
    let k = 0; while (k < o.trace.length && o.trace[k] === s[k]) k++;
    const full = k === o.trace.length;
    if (!best || k > best.k) best = { k, o, ph: [p1, p2], full };
    if (full) break;
  }
  const o = best.o, a = best.full ? N.after(o.S, o.f, { atk: o.atk, aiAt: o.aiAt, cc: o.cc, hp: d.pre.hp, gd, ph: best.ph, shroom, trace: true }) : null;
  let k2 = 0, n2 = 0, why = '';
  if (a) { const off = o.f - 13; n2 = s.length - off; while (k2 < a.trace.length && off + k2 < s.length && a.trace[k2] === s[off + k2]) k2++;
    if (a.f + M !== end) why = ' menu ' + a.f + ' / game ' + (end - M); }
  if (best.full && !a && !N.HIT.g[o.atk]) { console.log('n/a  ' + name + ': ' + o.atk + ' (not an attack the route carries), to the AI ' + best.k + ' / ' + o.trace.length); continue; }
  const ok = !!a && k2 === a.trace.length && a.trace.length === n2 && a.hp === d.post.hp && !why;
  if (!ok) fails++;
  console.log((ok ? 'ok   ' : 'FAIL ') + name + ': ' + o.atk + (o.cc != null ? ' roll ' + o.cc : '') + (gd ? ' guarded' : '') + ', Mario ' + d.pre.hp + ' -> ' + d.post.hp + (a ? ' (model ' + a.hp + (a.ko ? ', KO + Life Shroom' : a.dodge ? ', dodge' : '') + ')' : '') +
    ', to the AI ' + best.k + ' / ' + o.trace.length + ', then ' + k2 + ' / ' + n2 + ' frames to the menu' + why + (a ? '' : ' (not carried)'));
  if (!ok && a && V) { const f = o.f + k2; console.log('    first miss on AI + ' + (f - o.aiAt) + ': game calls ' + JSON.stringify(L[M + f] && L[M + f].c) + ' / prev ' + JSON.stringify(L[M + f - 1] && L[M + f - 1].c)); }
  if (ok) runs.push({ file: name, move: o0.move, G, P: Pk, nc, vars: v, danger, hp: d.pre.hp, gd, shroom, ph: best.ph, s0: s[0].toString(16), last: s[s.length - 1].toString(16), n: s.length, atk: o.atk, cc: o.cc, hpPost: d.post.hp, menu: end - M });
}
if (FX) fs.writeFileSync(FX, JSON.stringify({ about: 'v225: nbg_route_log.py MODE=turn runs carried to the next Mario menu (frame 0 = the Super Charge confirm; s from frame 13)', runs }));
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
