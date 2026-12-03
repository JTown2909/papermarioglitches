/* v225: the page's Normal Boots Goombario item turns (T5 Repel Gel, T6 Jammin' Jelly; then Goombario's Do Nothing) against turns logged by
 * nbg_route_log.py MODE=turn ITEM=... (marks I = the item's confirm A, G = his Do Nothing confirm). Frame 0 = I; from the seed before frame 0
 * (the lightning phases searched), every frame's seed to Bowser's choice must be the game's: Repel Gel draws nothing, the Jelly its 10
 * sparkles of (359, 10, 10) on I + 118 (nbg_model.js events: J = 0), Bowser's AI on G + 13 with the vars the game held.
 * usage: node nbg_item_check.js t5a_*.json t6a_*.json   (--fixture OUT.json writes the compact runs) */
'use strict';
const fs = require('fs'), path = require('path'), N = require('../charge_live/nbg_model.js');
const args = process.argv.slice(2), fxi = args.indexOf('--fixture'), FX = fxi >= 0 ? args.splice(fxi, 2)[1] : null;
const varsOf = (p, ch) => ({ turn: p.bvars[0], sinceShock: p.bvars[2], sinceStar: p.bvars[3], sinceClaw: p.bvars[4], sinceSlam: p.bvars[5],
  sinceRecover: p.bvars[6], recovers: p.bvars[7], enchanted: !!p.ench, charged: ch, hpGap: Math.trunc(p.hp * 100 / (p.hpmax || 10)) - Math.trunc(p.bhp * 100 / p.bmax) });
let fails = 0; const runs = [];
for (const file of args) {
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (d.error || !d.marks || !d.marks.I || (!d.marks.G && d.goomba_up !== false)) { console.log('skip ' + path.basename(file) + ': ' + (d.error || 'no I / G')); continue; }
  const I = d.marks.I[0], G = d.marks.G ? d.marks.G[0] - I : null, L = d.log, end = d.marks.end, jelly = /jelly|t6/i.test(JSON.stringify(d.moves)) || /^t6/.test(path.basename(file));
  const s = []; for (let f = 0; I + f < end; f++) s.push(parseInt(L[I + f].s0, 16) >>> 0);
  let nc = null; for (let f = 0; I + f < end; f++) if (L[I + f].c.some(c => c[0] === 'coin')) { nc = f; break; }
  let best = null;
  for (const ch of [true, false]) { const v = varsOf(d.pre, ch);
    for (let p2 = 0; p2 < 220 && !(best && best.full); p2++) for (let p1 = 0; p1 < 130; p1++) {
      const o = N.turn({ s: s[0], nc, inst: [] }, 0, { move: G == null ? 'none' : 'donothing', G, J: jelly ? 0 : null, mario: false, vars: v, ph: [p1, p2], trace: true, danger: d.pre.hp <= 5, transparent: !jelly });
      let k = 0; while (k < o.trace.length && k < s.length && o.trace[k] === s[k]) k++;
      const full = k === o.trace.length;
      if (!best || k > best.k) best = { k, o, ph: [p1, p2], full, v };
      if (full) break;
    }
    if (best.full && (best.o.atk === d.atk || d.atk === 'other')) break; }
  const o = best.o; let ok = best.full && (o.atk === d.atk || (d.atk === 'other' && (o.atk === 'fire' || o.atk === 'lightning')));
  // v225: Repel Gel: on through Bowser's turn to the next menu (nbg_model.js after(), repel)
  let aft = '';
  if (!jelly && ok && N.RMISS[o.atk] != null) {
    const a = N.after(o.S, o.f, { repel: true, atk: o.atk, aiAt: o.aiAt, ph: best.ph, hp: d.pre.hp, trace: true });
    let k = 0; while (k < a.trace.length && o.f + k < s.length && a.trace[k] === s[o.f + k]) k++;
    const menuG = end - I, good = k === a.trace.length && a.f === menuG;
    aft = ', to the menu ' + (good ? 'exact' : 'MISS at +' + (o.f + k)) + ' (model ' + a.f + ' / game ' + menuG + ')'; if (!good) ok = false;
  } else if (!jelly) aft = ', after: ' + o.atk + ' not carried';
  if (!ok) fails++;
  const v = best.v;
  console.log((ok ? 'ok   ' : 'FAIL ') + path.basename(file) + (jelly ? ' (Jelly)' : ' (Repel Gel)') + (G == null ? ': Goombario KO\'d, AI on I + 177' : ': G = I + ' + G) + ', vars ' + JSON.stringify([v.turn, v.sinceShock, v.sinceStar, v.charged, v.hpGap]) +
    ', model ' + o.atk + ' / game ' + d.atk + ', seeds ' + best.k + ' / ' + o.trace.length + ' (ph ' + best.ph + '), Mario ' + d.pre.hp + ' -> ' + (d.post || {}).hp + aft);
  runs.push({ file: path.basename(file), seed: d.seed, item: jelly ? 'jelly' : 'repel', G, nc, hp: d.pre.hp, vars: v, ph: best.ph, menu: end - I, last: L[end - 1].s0, s: s.slice(0, o.trace.length).map(x => x.toString(16).padStart(8, '0')), atk: d.atk, model: o.atk, goombaUp: d.goomba_up });
}
if (FX) fs.writeFileSync(FX, JSON.stringify({ about: 'v225: nbg_route_log.py item turns (frame 0 = the item confirm A; s from frame 0)', runs }));
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
