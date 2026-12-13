/* v291 (charge_live/README.md v291): the Hallway on FP 10 (Whacka's Bump in the field after Jr. Troopa): T3 Power Bounce 3+, T4 Power
 * Bounce x3, T5 Jump x2; Spiny Flip.
 *  1. The damage model (hw_ub_cc/README.md, emulator + decomp: Bowser 50 HP, def 1, STOPped T2-T5; Mario in Danger from Bowser's T1 hit,
 *     Power Rush +2; S.Jump Charge +3 for 4 FP; Power Bounce 3 FP, hit k = max(1, 3 + charge + 2 - 1 - (k - 1)), 3 hits minimum; Spiny Flip 3;
 *     Jump 4 + 4): FP 10 -> 6 -> 3 -> 0; 3 / 3 caps reach exactly 50 on T5's Spiny Flip; every cap pair >= 3 / 3 kills by T5; T4 kills
 *     only when its two bounces make 38+ (T3 5 / T4 7+, 6 / 5+, 7+ / 4+); FP 7 cannot bounce on T4.
 *  2. The route text: FP 10 shows T3 "Bounce x3+", T4 "Bounce x3; Spiny Flip", T5 "Jump x2; Spiny Flip"; FP 7 keeps v125's; one FP row pair.
 *  3. A synthetic FP 10 T3 plan (hwpb3, 12 seeds): the beeped frame gives 3+ for every state and 4+ for most; FP 7 (hwpb4) aims at 5+.
 * usage: PAGE=.../timeout_timer_standalone.html node test_v291_hw_fp10.js */
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// 1. the damage model
const HP = 50, SPINY = 3, JUMP = [4, 4];
const pb = (charge, n) => Array.from({ length: n }, (_, k) => Math.max(1, 3 + charge + 2 - 1 - k));
function fight(c3, c4) {     // the turn and action on which Bowser reaches 0 (Mario acts before Lakilester), and the HP left after each turn
  let hp = HP; const acts = [['T1', [SPINY]], ['T2', [SPINY]], ['T3', [...pb(3, c3), SPINY]], ['T4', [...pb(0, c4), SPINY]], ['T5', [...JUMP, SPINY]]], left = {};
  for (const [t, hits] of acts) { for (let i = 0; i < hits.length; i++) { hp -= hits[i]; if (hp <= 0) return { turn: t, hit: i, over: -hp, left }; } left[t] = hp; }
  return { turn: null, left };
}
{ const fp = 10 - 4 - 3 - 3, fp7 = 7 - 4 - 3;
  ok(fp === 0 && fp7 === 0, '1. FP: 10 -> 6 (Charge) -> 3 (T3) -> 0 (T4); FP 7 is at 0 after T3, so its T4 cannot bounce');
  const f33 = fight(3, 3);
  ok(f33.turn === 'T5' && f33.hit === 2 && f33.over === 0, '1. 3 / 3 caps: 0 HP exactly on T5\'s Spiny Flip (' + JSON.stringify(f33) + ')');
  let all = true, t4 = []; for (let c3 = 3; c3 <= 9; c3++) for (let c4 = 3; c4 <= 9; c4++) { const f = fight(c3, c4); if (!f.turn) all = false; if (f.turn === 'T4' || f.turn === 'T3') t4.push(c3 + '/' + c4); }
  ok(all, '1. every T3 / T4 cap from 3 kills by T5');
  const sum = (c3, c4) => pb(3, c3).concat(pb(0, c4)).reduce((x, y) => x + y, 0);
  ok(t4.length && t4.every(x => sum(...x.split('/').map(Number)) >= 38) && !t4.includes('5/6') && !t4.includes('4/9') && t4.includes('5/7') && t4.includes('6/5') && t4.includes('7/4'), '1. T4 kills only when the two bounces make 38+ (T3 5 / T4 7+, 6 / 5+, 7+ / 4+; never at T3 4 or less): ' + t4.slice(0, 8).join(' ') + ' ...');
  ok(fight(4, 3).left.T4 === 7 && fight(5, 3).left.T4 === 4, '1. after T4: 11 / 7 / 4 HP left at T3 3 / 4 / 5 (' + [3, 4, 5].map(c => fight(c, 3).left.T4).join(' / ') + ')');
}
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'ultra', jrroute: 'pl', duproute: 'charge' })); } catch (e) {} });
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(() => { const T = window.__tot, E = c => T.v111.ev(c), o = {}, txt = () => document.getElementById('route-list').textContent;
    const i3 = T.RT().findIndex(s => s.hwfp); T.setStep(i3);
    o.v = E('VERSION'); o.t7 = ['T3: Bounce x5; Spiny Flip', 'T4: Jump x2; Do Nothing', 'T5: Jump x2'].every(x => txt().includes(x)); o.rows = document.querySelectorAll('[data-hwfp]').length;
    const plan = id => { const PD = E('pressDist()'), out = [];
      for (let k = 0; k < 12; k++) { const s = Math.imul(k + 3, 2654435761) >>> 0, L = [{ s, nc: 5 + k, g: 0, w: 1 }, { s: E(`R.adv(${s})`), nc: 6 + k, g: 0, w: 0.5 }];
        const C = E(`zwChoose(${JSON.stringify(L)}, 40, 30, pressDist(), R.PROFILES.${id}, { d: 0, b3: 1, b4: 0.84 }, null, null)`);
        const t = C.target, tab = q => E(`fastTable(${q.s}, ${q.nc}, 0, ${t}, ${t}, R.PROFILES.${id})`)[0], top = q => E(`fastTable(${q.s}, ${q.nc}, 0, ${t}, ${t}, R.PROFILES[R.TOP.${id}])`)[0];
        out.push({ t, base: L.every(q => tab(q)), top: L.filter(q => top(q)).length / L.length, p: C.p }); }
      return out; };
    document.querySelector('[data-hwfp="10"]').click();
    o.t10 = ['T3: Bounce x3+; Spiny Flip', 'T4: Bounce x3; Spiny Flip', 'T5: Jump x2; Spiny Flip'].every(x => txt().includes(x)); o.rows10 = document.querySelectorAll('[data-hwfp]').length;
    o.prof10 = E('PROF().id'); o.p10 = plan('hwpb3');
    document.querySelector('[data-hwfp="7"]').click(); o.prof7 = E('PROF().id'); o.back = ['T4: Jump x2; Do Nothing'].every(x => txt().includes(x)); o.p7 = plan('hwpb4');
    return o; });
  ok(r.v >= 'v291', 'page v291+ (' + r.v + ')');
  ok(r.t7 && r.rows === 2, "2. FP 7: v125's T3 / T4 / T5 text, one pair of FP rows");
  ok(r.t10 && r.rows10 === 2 && r.prof10 === 'hwpb3', '2. FP 10: "Bounce x3+" / "Bounce x3; Spiny Flip" / "Jump x2; Spiny Flip", T3 on hwpb3');
  ok(r.back && r.prof7 === 'hwpb4', '2. back to FP 7: v125 text, hwpb4');
  const p10 = r.p10, p7 = r.p7;
  ok(p10.every(x => x.base && x.t != null), '3. FP 10: every planned frame gives 3+ for every state (12 seeds)');
  ok(p10.filter(x => x.top >= 0.5).length >= 10, '3. FP 10: the beep is on a 4+ frame for most seeds (' + p10.map(x => x.top).join(',') + ')');
  ok(p7.filter(x => x.t != null && x.base).length >= 8, '3. FP 7: hwpb4 plans 4+ frames as before (' + p7.map(x => x.base ? 1 : 0).join('') + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
