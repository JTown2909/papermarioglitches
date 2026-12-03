/* v225 (2): the Normal Boots Goombario phase 2's T5 (Repel Gel; Do Nothing) and T6 (Jammin' Jelly; Do Nothing) beeped.
 *  A. the model (charge_live/nbg_model.js) is the game's on every logged item turn (fixtures/nbg_items.json, fb2_route/nbg_item_check.js
 *     --fixture: nbg_route_log.py MODE=turn ITEM=97 / a2): every frame's seed from the item's A to Bowser's choice, his choice the game's;
 *     T5's Claw / Body Slam / Fire Breath misses and the wave (Repel Gel) on to T6's menu, its frame the game's.
 *  B. the page's T5: T4's state carried to the Repel Gel's A (fb2NbgJelly), the Do Nothing plan (fb2PlanP) aims at a frame where the
 *     model gives no Star Shield; the Do Nothing close (fb2SetP) carries the true state to T6's menu; "Bowser's wave" follows T5's carry.
 *  C. the page's T6 with Goombario KO'd (the wave on T5): the Jelly's A is the lever (fb2NbgJLever, fb2PlanT7 / fb2NbgJGoal), the page's
 *     goal per frame the model's on the true state; the Jelly read moves the route to T7. With Goombario up: the Jelly's sparkles carried
 *     (fb2NbgJelly), his Do Nothing planned.
 *  D. the page's Jelly turns on the logged T6 states: Bowser's choice at the game's Do Nothing (Goombario up) or Jelly A (Goombario KO'd).
 * usage: PAGE=... node test_v225b.js */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), N = require('./charge_live/nbg_model.js');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_items.json'), 'utf8')).runs;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const same = (m, g) => m === g || (g === 'other' && (m === 'fire' || m === 'lightning'));
const goal = a => a != null && a !== 'starrod' && a !== 'recover';
const t5 = [], t6u = [], t6k = [];
for (const r of X) {
  const s = r.s.map(h => parseInt(h, 16) >>> 0), jelly = r.item === 'jelly', mv = r.G == null ? 'none' : 'donothing';
  const o = N.turn({ s: s[0], nc: r.nc, inst: [] }, 0, { move: mv, G: r.G, J: jelly ? 0 : null, mario: false, vars: r.vars, ph: r.ph, transparent: !jelly, danger: true, trace: true });
  let k = 0; while (k < o.trace.length && o.trace[k] === s[k]) k++;
  let msg = '', good = k === o.trace.length && same(o.atk, r.atk);
  if (!jelly && N.RMISS[o.atk] != null) {
    const a = N.after(o.S, o.f, { repel: true, atk: o.atk, aiAt: o.aiAt, ph: r.ph, hp: r.hp, trace: true });
    const tr = o.trace.concat(a.trace); good = good && a.f === r.menu && tr[tr.length - 1] === parseInt(r.last, 16) >>> 0;
    msg = ', on to T6\'s menu on +' + a.f + ' (game +' + r.menu + ')' + (a.wave ? ', Goombario KO\'d' : '');
    t5.push(Object.assign({}, r, { s0: s[0], atkM: o.atk, S6: a.S.s >>> 0, nc6: a.S.nc, f6: a.f, wave: !!a.wave }));
  } else if (!jelly) msg = ' (not carried)';
  if (jelly && r.G != null) t6u.push(Object.assign({}, r, { s0: s[0] }));
  if (jelly && r.G == null) t6k.push(Object.assign({}, r, { s0: s[0] }));
  ok(good, 'A. ' + r.file + ' (' + (jelly ? 'Jelly' : 'Repel Gel') + (r.G == null ? ', Goombario KO\'d' : ', Do Nothing on +' + r.G) + '): ' + k + ' / ' + o.trace.length + ' seeds, ' + o.atk + ' / game ' + r.atk + msg);
}
const kinds = new Set(t5.map(r => r.atkM));
ok(t5.length >= 12 && ['claw', 'slam', 'fire', 'wave'].every(a => kinds.has(a)), 'A. T5 carried to T6\'s menu: ' + t5.length + ' turns (' + [...kinds].join(', ') + ')');
ok(t6u.length >= 3 && t6k.length >= 3, 'A. T6 Jelly turns: ' + t6u.length + ' with Goombario up, ' + t6k.length + ' KO\'d');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); await p.waitForTimeout(500);
  await p.evaluate(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }; set('s-boots', 'normal'); set('s-fbnbroute', 'goomba'); set('s-nbgwave', '6'); });
  const steps = await p.evaluate(() => [5, 6].map(t => { const z = window.__tot.RT().find(s => s.nbg === t); return z && { t, turn: z.turn, goal: z.nbgGoal, carry: !!z.nbgCarry, item: z.nbgItem }; }));
  ok(steps[0] && steps[0].turn === 'fb2_k' && steps[0].goal === 'noshield' && steps[0].carry && steps[0].item === 'repel' && steps[1] && steps[1].carry && steps[1].item === 'jelly' && steps[1].goal === 'noshield', 'B. T5 / T6 are beeped steps ' + JSON.stringify(steps));
  // B: T5 from the true state at the Repel Gel's A (frame 0 here), as if carried from T4
  const B = [];
  for (const r of t5) {
    const res = await p.evaluate(r => {
      const T = window.__tot, ev = T.v111.ev, step = t => T.RT().findIndex(s => s.nbg === t); window.__r = r; window.__nbgVars = null;
      T.setStep(step(4)); T.setStep(step(5)); document.getElementById('s-nbgwave').value = r.wave ? '6' : '5';
      ev(`CHG.trig = { t: performance.now() }; FB2.nbgLast = { t: 4, atk: { fire: 1 } }; FB2.t7 = { states: [{ a: { S: { s: window.__r.s0, nc: window.__r.nc, coins: [] }, T: -1 }, h: { ph: window.__r.ph }, l: 0, w: 1 }] }; FB2.nbgJ = null;`);
      ev('fb2NbgJelly(0)'); const H = ev('(FB2.hyps || []).map(h => ({ s: h.s >>> 0, f0: h.f0 }))');
      const pl = ev(`fb2PlanP(${r.G} - 25)`), plan = pl && { k: pl.k, pp: pl.pp, none: pl.none || null, W: pl.W };
      ev(`fb2SetP(${r.G})`);
      const st = ev('(FB2.t7 && FB2.t7.states || []).map(o => ({ s: o.a.S.s >>> 0, f: o.a.T + 1, wave: !!o.a.wave, w: o.w }))');
      return { H, plan, st, wave: ev('FB2.t7 && FB2.t7.wave'), set: document.getElementById('s-nbgwave').value, last: ev('FB2.nbgLast'), cutF: ev('FB2.t7 && FB2.t7.cutF') };
    }, r);
    B.push(res);
    const hit = res.st.find(o => o.s === r.S6 && o.f === r.f6);
    let pm = null; if (res.plan && res.plan.k != null) pm = N.turn({ s: r.s0, nc: r.nc, inst: [] }, 0, { move: 'donothing', G: res.plan.k, mario: false, vars: r.vars, ph: r.ph, transparent: true }).atk;
    let any = false; if (res.plan && res.plan.none) for (let k = r.G - 25; k <= r.G - 25 + res.plan.W && !any; k++) any = goal(N.turn({ s: r.s0, nc: r.nc, inst: [] }, 0, { move: 'donothing', G: k, mario: false, vars: r.vars, ph: r.ph, transparent: true }).atk);
    const s1 = N.turn({ s: r.s0, nc: r.nc, inst: [] }, 0, { move: 'donothing', G: 900, mario: false, vars: r.vars, ph: r.ph, stopAt: 1 }).S.s >>> 0;
    ok(res.H.length === 1 && res.H[0].f0 === 1 && res.H[0].s === s1, 'B. ' + r.file + ': the Repel Gel carry (no draws of its own) ' + JSON.stringify(res.H) + ' (model ' + s1 + ')');
    r.share = res.wave;
    ok(res.plan && (res.plan.k != null ? res.plan.pp > 0.99 && goal(pm) : !any), 'B. ' + r.file + ': the Do Nothing plan ' + (res.plan && res.plan.k != null ? 'on +' + res.plan.k + ', the model there: ' + pm : 'none (' + (res.plan && res.plan.none) + '), the model has no goal frame there: ' + !any));
    const ws = res.wave, want = ws != null && ws >= 0.8 ? '5' : ws != null && ws <= 0.2 ? '6' : (r.wave ? '6' : '5');     // (FB2_NBG_WSURE; in between: left as it was)
    ok(hit && res.cutF != null && res.set === want && res.last && res.last.t === 5, 'B. ' + r.file + ' (' + r.atkM + '): the close carries the true state to T6\'s menu on +' + r.f6 + ' (' + res.st.length + ' states' + (hit ? ', the true one in' : ', the true one MISSING') + '), wave share ' + (ws != null ? ws.toFixed(2) : ws) + ' -> "Bowser\'s wave" ' + res.set);
  }
  // C: T6 from T5's carried states (the page's own, kept from B's last close per run)
  // (the runs whose read shifts leave the wave share on the true side: the page sets "Bowser's wave" from the share)
  for (const r of t5.filter(x => x.wave && x.share >= 0.8).slice(0, 3).concat(t5.filter(x => !x.wave && x.share <= 0.2).slice(0, 4))) {
    const res = await p.evaluate(r => {
      const T = window.__tot, ev = T.v111.ev, step = t => T.RT().findIndex(s => s.nbg === t); window.__r = r; window.__nbgVars = null;
      T.setStep(step(4)); T.setStep(step(5)); document.getElementById('s-nbgwave').value = '6';
      ev(`CHG.trig = { t: performance.now() }; FB2.nbgLast = { t: 4, atk: { fire: 1 } }; FB2.t7 = { states: [{ a: { S: { s: window.__r.s0, nc: window.__r.nc, coins: [] }, T: -1 }, h: { ph: window.__r.ph }, l: 0, w: 1 }] }; FB2.nbgJ = null; FB2.taps = []; FB2.vis = []; FB2.visFrom = null;`);
      ev('fb2NbgJelly(0)'); ev(`fb2SetP(${r.G})`); const set = document.getElementById('s-nbgwave').value;
      T.setStep(step(6)); const out = { set, jl: ev('fb2NbgJLever()'), on: ev('FB2.on'), n: ev('FB2.t7 && FB2.t7.states.length'), words: ev('fb2LeverName(fb2Nbg())') };
      if (out.jl) {
        const c = r.f6 + 10, pl = ev(`fb2PlanT7(${c})`); out.plan = pl && { d: pl.d, pp7: pl.pp7, none: pl.none || null };
        const d = pl && pl.d != null ? pl.d : r.f6 + 40; out.d = d;
        out.goals = ev(`(() => { const o = { s: window.__r.S6, nc: window.__r.nc6 }, g = []; for (let x = ${d} - 5; x <= ${d} + 5; x++) g.push(fb2NbgJGoal(o, ${r.f6}, x, window.__r.ph)); return g; })()`);
        ev(`fb2NbgJRead(${d})`); out.to = T.step(); out.want = step(7); out.last = ev('FB2.nbgLast');
      } else {
        const J = r.f6 + 40; ev(`fb2NbgJelly(${J})`); out.J = J; out.H = ev('(FB2.hyps || []).map(h => ({ s: h.s >>> 0, f0: h.f0 }))');
        const pl = ev(`fb2PlanP(${J} + 205)`); out.plan = pl && { k: pl.k, pp: pl.pp, none: pl.none || null };
        if (pl && pl.k != null) { ev(`fb2SetP(${pl.k})`); out.last = ev('FB2.nbgLast'); out.set2 = document.getElementById('s-nbgwave').value; }
      }
      return out;
    }, r);
    if (r.wave) {
      const v = N.vars(6, null, 5), gm = []; for (let x = res.d - 5; x <= res.d + 5; x++) gm.push(goal(N.turn({ s: r.S6, nc: r.nc6, inst: [] }, r.f6, { move: 'none', J: x, mario: false, vars: v, ph: r.ph, transparent: true }).atk) ? 6 : 0);
      ok(res.set === '5' && res.jl && res.on && res.n > 0 && /Jelly/.test(res.words), 'C. ' + r.file + ' (the wave on T5): T6 is the Jelly lever (' + res.n + ' states, "' + res.words + '")');
      ok(res.plan && (res.plan.d != null || res.plan.none === 'edge') && JSON.stringify(res.goals) === JSON.stringify(gm), 'C. ' + r.file + ': the plan ' + (res.plan && res.plan.d != null ? 'on +' + res.plan.d + ' (perfect press ' + res.plan.pp7.toFixed(2) + ')' : 'none (' + (res.plan && res.plan.none) + ')') + ', the page\'s goal per Jelly frame the model\'s on the true state ' + res.goals.join(''));
      ok(res.to === res.want && res.last && res.last.t === 6, 'C. ' + r.file + ': the Jelly read moves the route to T7 (' + res.to + ' / ' + res.want + ')');
    } else {
      const v = N.vars(6, null, 6); v.sinceSlam = r.atkM === 'slam' ? 0 : v.sinceSlam; v.sinceClaw = r.atkM === 'claw' ? 0 : v.sinceClaw;
      const want = N.turn({ s: r.S6, nc: r.nc6, inst: [] }, r.f6, { move: 'donothing', G: res.J + 900, J: res.J, mario: false, vars: v, ph: r.ph, stopAt: res.J + 119 }).S.s >>> 0;
      ok(res.set !== '5' && !res.jl && res.H && res.H.length === 1 && res.H[0].s === want && res.H[0].f0 === res.J + 119, 'C. ' + r.file + ' (' + r.atkM + ' on T5, Goombario up): the Jelly carry from T6\'s menu ' + JSON.stringify(res.H) + ' (model ' + want + ')');
      let gm = null; if (res.plan && res.plan.k != null) gm = N.turn({ s: r.S6, nc: r.nc6, inst: [] }, r.f6, { move: 'donothing', G: res.plan.k, J: res.J, mario: false, vars: v, ph: r.ph, transparent: true }).atk;
      ok(res.plan && (res.plan.k != null ? goal(gm) && res.last && res.last.t === 6 && (res.set2 === '6' || res.set2 === '0') : !!res.plan.none), 'C. ' + r.file + ': his Do Nothing plan ' + (res.plan && res.plan.k != null ? 'on +' + res.plan.k + ', the model there: ' + gm + ', "Bowser\'s wave" -> ' + res.set2 : 'none (' + (res.plan && res.plan.none) + ')'));
    }
  }
  // D: the logged T6 states
  for (const r of t6u.concat(t6k)) {
    const res = await p.evaluate(r => {
      const T = window.__tot, ev = T.v111.ev, step = t => T.RT().findIndex(s => s.nbg === t); window.__r = r; window.__nbgVars = r.vars;
      document.getElementById('s-nbgwave').value = r.G == null ? '5' : '6'; T.setStep(step(5)); T.setStep(step(6));
      if (r.G == null) return { g: ev(`fb2NbgJGoal({ s: window.__r.s0, nc: window.__r.nc }, 0, 0, window.__r.ph)`) };
      ev(`CHG.trig = { t: performance.now() }; FB2.t7 = { states: [{ a: { S: { s: window.__r.s0, nc: window.__r.nc, coins: [] }, T: -1 }, h: { ph: window.__r.ph }, l: 0, w: 1 }] }; FB2.nbgJ = null;`);
      ev('fb2NbgJelly(0)');
      return { atk: ev(`(() => { const h = FB2.hyps[0], S = { s: h.s, nc: h.nc }; fb2Idle(S, h.f0, ${r.G}, h.ph); return fb2NbgTurnK(S, ${r.G}, { move: 'donothing', G: ${r.G} }, h.ph, ${r.vars.sinceSlam !== 0}, ${r.vars.sinceClaw !== 0}, fb2Nbg(), 1)[0].a.atk; })()`) };
    }, r);
    if (r.G == null) ok(res.g === (goal(r.atk) ? 6 : 0), 'D. ' + r.file + ' (Goombario KO\'d): the page\'s Jelly lever at the game\'s A: ' + res.g + ' (game ' + r.atk + ')');
    else ok(same(res.atk, r.atk), 'D. ' + r.file + ' (Goombario up): the page\'s Jelly carry and Do Nothing at the game\'s +' + r.G + ': ' + res.atk + ' (game ' + r.atk + ')');
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
