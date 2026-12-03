/* v225: the Normal Boots Goombario phase 2 completed: T8's states carried through Bowser's attack to T9's Power Bounce.
 *  A. the carry (charge_live/nbg_model.js after()) is the game's on every logged turn (fixtures/nbg_t8.json, fb2_route/nbg_after_check.js
 *     --fixture: nbg_route_log.py MODE=turn GUARD=1 / 0, HP=1 / 10): from frame 13 through Bowser's choice, the Close Call roll (Danger only),
 *     the hit, the KO and the Life Shroom to the next Mario menu, the seed there and Mario's HP the game's.
 *  B. the page's T8 popup close (fb2SeenK -> fb2SetK -> fb2NbgTurnK) on the true state: the route moves to T9, its states include the
 *     model's state at the menu for the run's own HP / guard, on its menu frame; T9's coin watch starts at the menu (cutF).
 *  C. T7's close gives T8 Mario's HP shares (FB2.nbgHp: a dodge keeps 1, a KO is the Life Shroom's 10).
 *  D. T9 is a beeped Power Bounce step (nbg 9, fb2_pb, 6 bounces, the Normal Boots bounce model) and plans on the carried states.
 * usage: PAGE=... node test_v225.js */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), N = require('./charge_live/nbg_model.js');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const X = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_t8.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const runs = [];
for (const r of X.runs) {
  const o = N.turn({ s: parseInt(r.s0, 16) >>> 0, nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, P: r.P, vars: r.vars, ph: r.ph, danger: r.danger, trace: true });
  const a = N.after(o.S, o.f, { atk: o.atk, aiAt: o.aiAt, cc: o.cc, hp: r.hp, gd: r.gd, ph: r.ph, shroom: r.shroom, trace: true });
  const tr = o.trace.concat(a ? a.trace : []), last = tr[tr.length - 1];
  ok(a && tr.length === r.n && last === parseInt(r.last, 16) >>> 0 && a.f === r.menu && a.hp === r.hpPost, 'A. ' + r.file + ': ' + o.atk + (o.cc != null ? ' roll ' + o.cc : '') + (r.gd ? ' guarded' : '') + ', Mario ' + r.hp + ' -> ' + (a && a.hp) + ' (game ' + r.hpPost + ')' + (a && a.ko ? ', KO + Life Shroom' : a && a.dodge ? ', dodge' : '') + ', ' + tr.length + ' frames to the menu on +' + (a && a.f) + ' (game +' + r.menu + ')');
  const o61 = N.turn({ s: parseInt(r.s0, 16) >>> 0, nc: r.nc, inst: [] }, 13, { move: r.move, G: r.G, P: r.P, vars: r.vars, ph: r.ph, danger: r.danger, stopAt: 61 });
  if (a && r.move === 'popup') runs.push(Object.assign({}, r, { s61: o61.S.s, nc61: o61.S.nc, S9: a.S.s >>> 0, f9: a.f }));
}
const kinds = new Set(X.runs.map(r => (r.cc != null && r.cc < 30 ? 'dodge' : r.hpPost === 10 && r.hp < 10 ? 'ko' : 'hit') + (r.gd ? 'g' : 'u')));
ok(X.runs.length >= 20 && ['dodgeu', 'kog', 'kou', 'hitg'].every(k => kinds.has(k)), 'A. ' + X.runs.length + ' turns: dodges, guarded hits, KOs (guarded and not): ' + [...kinds].join(', '));
// E. T9's Power Bounce (the page's fb2PBnb, here as the page runs it) on 16 emulator bounces from T9 menu states (fixtures/nbg_t9pb.json)
const PB = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nbg_t9pb.json'), 'utf8')).runs;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); await p.waitForTimeout(500);
  const pick = (f) => runs.filter(f);
  const B = pick(r => r.hp === 10 && r.gd).slice(0, 4).concat(pick(r => r.hp === 1 && r.hpPost === 10).slice(0, 3)).concat(pick(r => r.hp === 1 && r.cc < 30).slice(0, 2));
  const res = await p.evaluate(({ B }) => {
    const T = window.__tot, ev = T.v111.ev, set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); };
    set('s-boots', 'normal'); set('s-fbnbroute', 'goomba'); set('s-nbgwave', '6');
    const step = t => T.RT().findIndex(s => s.nbg === t), z9 = T.RT()[step(9)];
    const out = { z9: z9 && { turn: z9.turn, nomodel: !!z9.nomodel, goal: ev('(() => { const i = routeStep; setStep(' + step(9) + '); const g = fb2Goal(), t = fb2Txt(); setStep(i); return { g, t }; })()') }, B: [] };
    for (const r of B) {
      window.__r = r; window.__nbgVars = r.vars; T.setStep(step(8));
      ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.kSeen = null; FB2.plan = null; FB2.nbgHp = { t: 7, hp: [[window.__r.hp, 1]] }; CHG.trig = { t: performance.now() - 5000 };`);
      ev(`fb2SeenK(${r.P}, 'popup')`);
      const st = ev(`(FB2.t7 && FB2.t7.states || []).map(o => ({ s: o.a.S.s >>> 0, f: o.a.T + 1 + (o.l || 0), l: o.l || 0, hp: o.a.hp, gd: o.a.gd, w: o.w }))`);
      const hit = st.find(o => o.s === r.S9 && o.f === r.f9 + o.l);
      const plan = ev(`(() => { const n = fb2Prune(${r.f9} + 40).length; const pl = fb2PlanT7(${r.f9} + 40); return { n, pl: pl && { d: pl.d, pp7: pl.pp7, none: pl.none } }; })()`);
      out.B.push({ file: r.file, to: T.step(), want: step(9), n: st.length, hit: !!hit, hitW: hit ? hit.w / st.reduce((a, o) => a + o.w, 0) : 0, cutF: ev('FB2.t7 && FB2.t7.cutF'), plan });
    }
    // C: T7's close -> T8's HP shares
    const r1 = B.find(r => r.hp === 1 && r.hpPost === 10) || B[0]; window.__r = r1; window.__nbgVars = r1.vars; T.setStep(step(7));
    ev(`FB2.hyps = [{ s: window.__r.s61, nc: window.__r.nc61, ph: window.__r.ph, w: 1 }]; FB2.on = true; FB2.kSeen = null; FB2.plan = null; FB2.nbgHp = null; CHG.trig = { t: performance.now() - 5000 };`);
    ev(`fb2SeenK(${r1.P}, 'popup')`); out.C = { hp: ev('FB2.nbgHp'), to: T.step(), want: step(8), r: { hp: r1.hp, post: r1.hpPost, cc: r1.cc } };
    return out;
  }, { B });
  ok(res.z9 && res.z9.turn === 'fb2_pb' && !res.z9.nomodel && res.z9.goal.g === 6 && /6\+ bounces about \d+%/.test(res.z9.goal.t.blind), 'D. T9 is a beeped Power Bounce step (' + JSON.stringify(res.z9) + ')');
  for (const o of res.B) ok(o.to === o.want && o.hit && o.cutF != null && o.plan && o.plan.n > 0 && o.plan.pl && (o.plan.pl.d != null), 'B. ' + o.file + ': T8 close -> T9 (' + o.to + ' / ' + o.want + '), ' + o.n + ' states, the true one ' + (o.hit ? 'in (' + (100 * o.hitW).toFixed(0) + '% of the weight)' : 'MISSING') + ', coin watch from +' + o.cutF + ', T9 plan ' + JSON.stringify(o.plan.pl) + ' on ' + o.plan.n + ' states');
  ok(res.B.length >= 5, 'B. ' + res.B.length + ' T8 closes checked');
  const C = res.C, hm = C.hp && new Map(C.hp.hp);
  ok(C.hp && C.hp.t === 7 && hm.has(C.r.post) && C.to === C.want, 'C. T7 close (Mario ' + C.r.hp + ', roll ' + C.r.cc + ', game: ' + C.r.post + ' after): T8\'s HP shares ' + JSON.stringify(C.hp && C.hp.hp) + ', the route on to T8');
  const pbr = await p.evaluate(PB => { const ev = window.__tot.v111.ev, T = window.__tot; T.setStep(T.RT().findIndex(s => s.nbg === 9));
    return PB.map(r => ev(`fb2PB({ s: 0x${r.s0} >>> 0, nc: ${r.nc} + ${r.D} }, ${r.D}, ${r.D}, [${r.ph}])`)); }, PB);
  PB.forEach((r, i) => ok(pbr[i] === r.hits, 'E. ' + r.file + ' (Mario ' + r.hp + ' HP): the page\'s T9 Power Bounce ' + pbr[i] + ' / game ' + r.hits));
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
