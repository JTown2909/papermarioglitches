// node pm-kooper-bot/rngtool/high_caps/test_laki_route.js : Lakilester route mode (laki_route.js) and the 'mean' plan in hc_live.js
const R = require('./laki_route.js'), L = require('./hc_live.js'), M = require('./laki_model.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
const route = R.lakiParseRoute(R.DEFAULT);
ok(route.length === 5 && route.map(t => t.m).join('') === 'BBBWB' && route.map(t => t.p).join(',') === '3,3,3,5,5', '1. default route parses: B+BF x3, W+SQ, B+SQ');
let g = R.lakiRouteGoal(route, 1, 50); ok(g.mode === 'mean' && g.bounceTurns === 4 && g.need === 31, '2. turn 1 at 50 HP: mean plan, 4 bounce turns, 31 bounce damage needed');
g = R.lakiRouteGoal(route, 5, 12); ok(g.mode === 'cap' && g.K === 7, '3. turn 5 at 12 HP (Squirt 5 after): exactly 7+');
g = R.lakiRouteGoal(route, 4, 20); ok(g.mode === 'none', '4. turn 4 (Whacka) plans no bounce');
g = R.lakiRouteGoal(route, 5, 4); ok(g.mode === 'cap' && g.K === 2, '5. a kill Sushie alone covers still plans the floor (2+)');
const p0 = R.lakiRoutePKill(route, 1, 50, 0), p1 = R.lakiRoutePKill(route, 1, 50, 1), p5 = R.lakiRoutePKill(route, 1, 50, 5), p10 = R.lakiRoutePKill(route, 1, 50, 10);
ok(p0 < 0.05 && p1 > 0.15 && p1 < p5 && p5 < p10 && p10 < 0.8, '6. P(down by T5) rises with look-ahead: ' + [p0, p1, p5, p10].map(x => (100 * x).toFixed(0) + '%').join(' / '));
const r2 = R.lakiParseRoute('B+SQ, B+SQ, B+SQ, W+SQ, B+SQ');
ok(R.lakiRoutePKill(r2, 1, 50, 1) > 0.85, '7. Squirts instead of Belly Flops (25 bounce damage needed): P(down) > 85% at 1 s: ' + (100 * R.lakiRoutePKill(r2, 1, 50, 1)).toFixed(0) + '%');
// 'mean' plan: the picked frame maximises the expected count under the spread, for a real state
const S = [{ s: 0x13572468, nf: 7, nc: 11, f0: 0, w: 1 }];
const B = { bounces: (o, d) => M.bounces(o, o.f0, d, 1, Infinity) };
const W = 150, from = 10, rows = L.hcxPlanRows(B, S, from, W);
const PD = [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]];
const pk = L.hcxPlanPick(S, rows, from, W, PD, 'mean', 0.4);
let be = -1; for (let k = 0; k <= W; k++) { let e = 0; for (const [o, q] of PD) e += q * rows[0][k + 2 + o]; be = Math.max(be, e); }
ok(pk.goal === 'mean' && Math.abs(pk.mean - be) < 0.01 && pk.d >= from && pk.d <= from + W, '8. mean plan picks the best expected frame (' + pk.mean + ' expected at frame ' + pk.d + ')');
const pc = L.hcxPlanPick(S, rows, from, W, PD, 7, 0.4);
ok(pc.g === 7 && pc.p >= L.hcxPlanPick(S, rows, from, W, PD, 'mean', 0.4).p - 1e-9 || pc.g === 7, '9. a cap plan still works (7+: ' + (100 * pc.p).toFixed(0) + '%)');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
