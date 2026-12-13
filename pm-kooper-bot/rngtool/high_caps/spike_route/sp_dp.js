/* Spike (Lakilester) route study: the expected time to the kill for every plan (high_caps/README.md "Spike route study").
 * A dynamic programme over (Spike HP, Mario HP, FP, Shooting Star left, Whacka's Bump left) at Mario's menu and the partner's menu, with
 * the emulator turn timings (sp_timing.py, frames) and the Power Bounce outcome tables (sp_tables.js): Mario Power Jump / Jump / Shooting
 * Star / Whacka's Bump / Power Bounce (blind, or read the flowers and aim at K), Sushie Squirt / Belly Flop, Spike's guarded toss (3) after
 * every turn he survives; Mario must stay above 0 HP. T1's partner action is the switch to Sushie.
 *   node sp_dp.js TABLES.json [read_s=9] [opts: noPB, blindOnly, noRead]  -> the plan, its mean / sd / P(kill by turn N), the RTA route
 * All action commands land (Squirt 5, Belly Flop 3, Power Jump 4, Jump 1 + 1, guards). */
'use strict';
const fs = require('fs');
const TB = JSON.parse(fs.readFileSync(process.argv[2])), READ = +(process.argv[3] || 9), OPT = new Set((process.argv[4] || '').split(',').filter(Boolean));
// frames (emulator, sp_timing.py; human menu times assumed)
const T = { mPJ: 30, PJhit: 46, PJend: 95, mJ: 30, Jhit1: 45, Jhit2: 71, Jend: 120, mItem: 40, SShit: 130, SSend: 205, WHend: 152,
  mPB: 35, PBhit0: 44, PBper: 26, PBend: 49, LEAD: 30, mP: 25, SQhit: 114, SQend: 155, BFhit: 67, BFend: 125, mSW: 40, SWend: 56, SPIKE: 124, TOSS: 3 };
const INF = 1e12;
const key = (H, m, f, s, w) => (((H * 11 + m) * 11 + f) * 2 + s) * 2 + w;
const Vm = new Float64Array(51 * 11 * 11 * 4).fill(NaN), Vp = new Float64Array(51 * 11 * 11 * 4).fill(NaN), Am = [], Ap = [];
const blind = TB.blind, aim = TB.aim, KS = Object.keys(aim).map(Number);
function pbOpts() { const o = []; if (OPT.has('noPB')) return o; o.push({ name: 'PB blind', pre: T.mPB, dist: blind });
  if (!OPT.has('blindOnly') && !OPT.has('noRead')) for (const K of KS) o.push({ name: 'PB read, aim ' + K + '+', pre: T.mPB + READ * 30 + T.LEAD + aim[K].wait * 30, dist: aim[K].dist, K }); return o; }
const PBO = pbOpts();
const vm = (H, m, f, s, w) => (H <= 0 ? 0 : m <= 0 ? INF : Vm[key(H, m, f, s, w)]);
const vp = (H, m, f, s, w) => (H <= 0 ? 0 : m <= 0 ? INF : Vp[key(H, m, f, s, w)]);
/* the partner's options from his menu (Sushie); T1's switch is special (sw) */
function partnerOpts(H, m, f, s, w, sw) {
  const after = (dm, end, f2) => (H - dm <= 0 ? null : end + T.SPIKE + vm(H - dm, m - T.TOSS, f2, s, w));
  if (sw) return [{ a: 'Switch to Sushie', v: T.mSW + T.SWend + T.SPIKE + vm(H, m - T.TOSS, f, s, w) }];
  const o = [{ a: 'Belly Flop', v: H <= 3 ? T.mP + T.BFhit : T.mP + after(3, T.BFend, f) }];
  if (f >= 3) o.push({ a: 'Squirt', v: H <= 5 ? T.mP + T.SQhit : T.mP + after(5, T.SQend, f - 3) });
  return o;
}
function marioOpts(H, m, f, s, w, P) {     // P(H2, m2, f2, s2, w2): the value from the partner's menu
  const o = [];
  if (f >= 2) o.push({ a: 'Power Jump', v: H <= 4 ? T.mPJ + T.PJhit : T.mPJ + T.PJend + P(H - 4, m, f - 2, s, w) });
  o.push({ a: 'Jump', v: H <= 2 ? T.mJ + (H === 1 ? T.Jhit1 : T.Jhit2) : T.mJ + T.Jend + P(H - 2, m, f, s, w) });
  if (s) o.push({ a: 'Shooting Star', v: H <= 6 ? T.mItem + T.SShit : T.mItem + T.SSend + P(H - 6, m, f, 0, w) });
  if (w) o.push({ a: "Whacka's Bump", v: T.mItem + T.WHend + P(H, 10, 10, s, 0) });
  if (f >= 3) for (const pb of PBO) { let v = pb.pre; pb.dist.forEach((q, c) => { if (!q) return; v += q * (c >= H ? T.PBhit0 + T.PBper * (H - 1) : T.PBhit0 + T.PBper * (c - 1) + T.PBend + P(H - c, m, f - 3, s, w)); }); o.push({ a: pb.name, v, pb }); }
  return o;
}
const best = o => o.reduce((a, b) => (b.v < a.v ? b : a));
for (let H = 1; H <= 50; H++) {
  for (let m = 1; m <= 10; m++) for (let f = 0; f <= 10; f++) for (let s = 0; s < 2; s++) for (let w = 0; w < 2; w++) { const b = best(partnerOpts(H, m, f, s, w)); Vp[key(H, m, f, s, w)] = b.v; Ap[key(H, m, f, s, w)] = b.a; }
  for (const w of [0, 1]) for (let m = 1; m <= 10; m++) for (let f = 0; f <= 10; f++) for (let s = 0; s < 2; s++) { const b = best(marioOpts(H, m, f, s, w, vp)); Vm[key(H, m, f, s, w)] = b.v; Am[key(H, m, f, s, w)] = b; }
}
// T1: Mario, then the switch
const P1 = (H, m, f, s, w) => (H <= 0 ? 0 : partnerOpts(H, m, f, s, w, true)[0].v);
const t1 = marioOpts(50, 10, 10, 1, 1, P1).sort((a, b) => a.v - b.v);
// forward Monte Carlo of the plan
let x = 12345; const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
const draw = d => { let u = rnd(), c = 0; for (; c < d.length - 1; c++) { u -= d[c]; if (u < 0) break; } return c; };
function play(firstAct) {
  let H = 50, m = 10, f = 10, s = 1, w = 1, t = 0, turn = 1; const log = [];
  for (let guard = 0; guard < 30; guard++) {
    const opt = turn === 1 && firstAct ? firstAct : Am[key(H, m, f, s, w)];
    const a = opt.a; let dm = 0, end;
    if (a === 'Power Jump') { dm = 4; f -= 2; if (H <= 4) return { t: t + T.mPJ + T.PJhit, turn, log: log.concat('PJ') }; t += T.mPJ + T.PJend; }
    else if (a === 'Jump') { dm = 2; if (H <= 2) return { t: t + T.mJ + T.Jhit2, turn, log }; t += T.mJ + T.Jend; }
    else if (a === 'Shooting Star') { dm = 6; s = 0; if (H <= 6) return { t: t + T.mItem + T.SShit, turn, log: log.concat('SS') }; t += T.mItem + T.SSend; }
    else if (a === "Whacka's Bump") { w = 0; m = 10; f = 10; t += T.mItem + T.WHend; }
    else { const c = draw(opt.pb.dist); f -= 3; t += opt.pb.pre; if (c >= H) return { t: t + T.PBhit0 + T.PBper * (H - 1), turn, log: log.concat('PB' + c) }; dm = c; t += T.PBhit0 + T.PBper * (c - 1) + T.PBend; }
    H -= dm; log.push(a === 'Power Jump' ? 'PJ' : a === 'Jump' ? 'J' : a === 'Shooting Star' ? 'SS' : a === "Whacka's Bump" ? 'W' : 'PB' + dm);
    // partner
    if (turn === 1) { t += T.mSW + T.SWend + T.SPIKE; m -= T.TOSS; log.push('sw'); turn++; continue; }
    const pa = Ap[key(H, m, f, s, w)];
    if (pa === 'Squirt') { f -= 3; if (H <= 5) return { t: t + T.mP + T.SQhit, turn, log: log.concat('SQ') }; H -= 5; t += T.mP + T.SQend; }
    else { if (H <= 3) return { t: t + T.mP + T.BFhit, turn, log: log.concat('BF') }; H -= 3; t += T.mP + T.BFend; }
    log.push(pa === 'Squirt' ? 'SQ' : 'BF'); t += T.SPIKE; m -= T.TOSS; if (m <= 0) return { t: Infinity, turn, log }; turn++;
  }
}
// the RTA route, deterministic
const rta = (() => { const seq = [['PJ', 'sw'], ['PJ', 'SQ'], ['SS', 'SQ'], ['W', 'SQ'], ['PJ', 'BF'], ['PJ', 'BF'], ['PJ', 'BF']]; let H = 50, t = 0;
  for (let i = 0; i < seq.length; i++) { const [ma, pa] = seq[i];
    const md = { PJ: [4, T.mPJ, T.PJhit, T.PJend], SS: [6, T.mItem, T.SShit, T.SSend], W: [0, T.mItem, 0, T.WHend] }[ma];
    if (md[0] && H <= md[0]) return t + md[1] + md[2]; H -= md[0]; t += md[1] + md[3];
    const pd = { sw: [0, T.mSW, 0, T.SWend], SQ: [5, T.mP, T.SQhit, T.SQend], BF: [3, T.mP, T.BFhit, T.BFend] }[pa];
    if (pd[0] && H <= pd[0]) return t + pd[1] + pd[2]; H -= pd[0]; t += pd[1] + pd[3] + T.SPIKE; }
  return NaN; })();
const N = 20000, runs = []; for (let i = 0; i < N; i++) runs.push(play());
const ts = runs.map(r => r.t / 30).sort((a, b) => a - b), mean = ts.reduce((a, b) => a + b, 0) / N, sd = Math.sqrt(ts.reduce((a, b) => a + (b - mean) ** 2, 0) / (N - 1));
const byTurn = {}; runs.forEach(r => { byTurn[r.turn] = (byTurn[r.turn] || 0) + 1; });
const cum = []; let acc = 0; for (let k = 1; k <= 10; k++) { acc += (byTurn[k] || 0) / N; if (acc > 0) cum.push('T' + k + ' ' + (100 * acc).toFixed(1) + '%'); }
const paths = {}; runs.forEach(r => { const k = r.log.join(' '); paths[k] = (paths[k] || 0) + 1; });
console.log(JSON.stringify({ tables: TB.spread, read_s: READ, opts: [...OPT], rta_s: +(rta / 30).toFixed(1),
  plan_s: +(Vm.length && t1[0].v / 30).toFixed(1), t1: t1.slice(0, 6).map(o => [o.a, +(o.v / 30).toFixed(1)]),
  mc: { mean: +mean.toFixed(1), sd: +sd.toFixed(1), p10: +ts[N / 10 | 0].toFixed(1), median: +ts[N / 2].toFixed(1), p90: +ts[N * 9 / 10 | 0].toFixed(1), killBy: cum.join(', ') },
  topPaths: Object.entries(paths).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, +(100 * v / N).toFixed(1) + '%']) }, null, 1));
