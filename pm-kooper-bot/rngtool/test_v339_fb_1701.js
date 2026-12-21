/* v339 (charge_live/README.md v339): console 12-21 17:01 on v338, Any% (No ACE) Ultra Boots: "good until final bowser completely failed".
 * fixtures/console_1221_1701_fb.json.gz (tools/fixture_1221_1701.py: phase 2's events, T1's and T2's Charge captures, T4's lock seed).
 *  1. The log: T2's carried lock voted the Charge onto 607 (0.912), its own read's re-lock onto 604 (0.822) two seconds later, while the read
 *     and the joint fit of T1's and T2's rays put it on 605; the fresh fits were built on 604 (fb14FreshOnFix), the lock cut to 12000, and the
 *     first shine after the plan took the doubt from 0.21 to 0.92 (p 0.80 -> 0.53); T3's re-lock fit nothing, the carry went, T4 locked fresh
 *     with no edge. The fbsLookup RangeError on T1. The 173 ms task: two "No edge" plans in one task.
 *  2. What the game was in: one of T2's own fits on 605 (its seed after the rays ef342206) runs through everything seen - T2's Do Nothing near
 *     the reading, the Body Slam missed, the Jelly, T3's Do Nothing, the Fire Breath hit and the Life Shroom - to T4's lock seed c132cb73 on the
 *     frame T4's trigger gives, and its coin after T4's Charge shines on all 6 shines the page saw there (the model on the fixture's taps; T4's
 *     own fits had that seed after its rays, none its aura split or coin); and it is on the seeds fp's gRandSeed watch shows on the video.
 *  3. The page, replayed on the log's clock (performance.now = the log's times; T1 / T2 captures through chgReplay, the shines, the bar's up
 *     stretches and the coin phase's spin starts fed as live, the states stepped as the page's ticks do, the log's presses and attacks):
 *     a. with v338's switches (__fb14ClockOverJoint, __fb14JointMOld): the re-lock moves the clock off the joint's frame, none of T2's states
 *        is the game's, the doubt climbs past 0.7 in T2's menu, T3's re-lock fits nothing and the carry goes - the log's failure;
 *     b. v339: the joint's frame kept (fb14ClockJointKept), the game's lineage in T2's lock, T2 planned on a frame Bowser misses for it, T3
 *        planned off the carry (doubt under 0.4, the game's lineage most of the weight) on a frame he misses for it, the first beep 1 s+ on.
 *     c. the clock moved as v338 but the joint's patterns read on the frame the joint scored (v339's other half): the game's lineage in T2's lock.
 *  4. fbsLookup: a cached answer longer than the window (v338: RangeError); autoPlan after a plan in the same task (v338: a second plan).
 * usage: node test_v339_fb_1701.js   (TOT_OUT=... the build; QUICK=1: 1, 2 and 4 only) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_1221_1701_fb.json.gz'))).toString('utf8'));
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
const E0 = FX.events, ev = n => E0.filter(e => e.ev === n), cap = t => FX.captures.find(c => c.stepT === 'Final Bowser ' + t && c.prof === 'fb1' && c.pics);
const TAPS = ev('shine').map(e => e.at), VIS = ev('barHide').map(e => [e.at - e.upMs, e.at]);
// the coin phase's spin starts [t, drew, shone] (logged without their confidence: the locks' leads were 36-60, CPH's 0.95)
const CPHS = []; for (const e of ev('coinPhaseDraws')) for (const [t, d, sh] of e.starts) if (t > 600000 && !CPHS.some(x => x.t === t)) CPHS.push({ t, b: t - 5.2 * 33.4, draw: d < 0 ? null : !!d, shine: sh < 0 ? null : !!sh, c: 0.95 });
CPHS.sort((a, b) => a.t - b.t);
// T2's fits that run as the game did (2): [nc - f, l, (ph0 + f) % 130, (ph1 + f) % 220] at f = M + 61, the seed after the rays ef342206, the
// aura split as read on M (the window's own residues); the same lineage ids the page gives them (fb14LineId) on any M
const TS = 0xef342206, TQ = [[45, 0, 54, 114], [45, 1, 54, 114], [46, 1, 37, 117], [46, 0, 41, 131], [46, 1, 41, 131], [46, 0, 46, 126], [46, 1, 46, 126], [46, 0, 37, 127], [46, 1, 37, 127], [46, 0, 38, 128], [46, 1, 38, 128], [46, 0, 38, 218], [46, 1, 38, 218], [46, 0, 39, 129], [46, 1, 39, 129], [46, 0, 39, 219], [46, 1, 39, 219], [46, 0, 40, 130], [46, 1, 40, 130], [45, 0, 56, 126], [45, 1, 56, 126], [45, 0, 57, 127], [45, 1, 57, 127], [46, 0, 46, 116], [46, 0, 37, 117], [46, 1, 46, 116], [45, 0, 54, 124], [45, 1, 54, 124]];
const TAURA = '11011000012011202003';     // the first tuple's aura split from the window's first frame (M + 13) on (T4's window: the same, 10 frames on)
const IDS = `((M) => { const md = (x, m) => ((x % m) + m) % m; return new Set(${JSON.stringify(TQ)}.map(([dn, l, p0, p1]) => fb14LineId({ s: ${TS}, nc: M + 61 + dn, f: M + 61, l, ph: [md(p0 - M - 61, 130), md(p1 - M - 61, 220)], rg: 0, st: 0 }))); })`;
const SHARE = `(() => { const ids = ${IDS}(FB14.M[2]); let a = 0, b = 0, n = 0; for (const S of FB14.states) { const v = S.w * (S.lw == null ? 1 : S.lw); b += v; if (ids.has(S.id)) { a += v; n++; } } return JSON.stringify({ n, share: b ? a / b : 0, states: FB14.states.length }); })()`;
// the game's lineage's outcome on Do Nothing on each frame a..b of a turn ('?': past it; upper case: Bowser misses)
const OUTS = (turn, a, b) => `(() => { const ids = ${IDS}(FB14.M[2]), L = FB14.states.filter(S => ids.has(S.id) && !S.gd2), out = {};
  for (const S0 of L.slice(0, 4)) { let r = ''; for (let F = ${a}; F <= ${b}; F++) { const A = fbClone(S0); A.ev = S0.ev.map(e => Object.assign({}, e)); A.out = JSON.parse(JSON.stringify(S0.out)); if (A.f > F - A.l + 13) { r += '?'; continue; }
    fbInputEv(A, 'nothing', F - A.l, ${turn}); fbRun(A, F + 13 + 80 - A.l); const o = A.out[${turn}]; r += !o ? '?' : o.miss ? o.atk[0].toUpperCase() : o.atk[0]; } out[S0.l] = r; } return JSON.stringify(out); })()`;
async function open(br, flags) {
  const errs = [], p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(([s, fl]) => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {});
    const rn = performance.now.bind(performance); let off = 0; performance.now = () => rn() + off; window.__jump = t => { const d = t - rn(); if (d > off) off = d; return performance.now(); }; }, [FX.settings, flags]);
  await p.goto('file://' + page); await p.waitForTimeout(1500);
  const E = s => p.evaluate(x => window.__tot.v111.ev(x), s), J = s => E(s).then(x => JSON.parse(x));
  return { p, errs, E, J, at: t => E(`window.__jump(${t})`) };
}
async function run(br, flags) {
  const { p, errs, E, J, at } = await open(br, flags), R = { errs };
  const feed = (t, adv) => E(`(() => { const V = ${JSON.stringify(VIS)}, T = ${JSON.stringify(TAPS)}, C = ${JSON.stringify(CPHS)}, t = ${t}; CPH.ev = C.filter(e => e.b + 330 <= t).map(e => Object.assign({}, e));
    FB14.vis = V.filter(v => v[1] <= t); const o = V.find(v => v[0] <= t && v[1] > t); FB14.visFrom = o ? o[0] : null; FB14.taps = T.filter(x => x <= t); FB14.lastT = t; ${adv ? 'if (FB14.on && FB14.t0 != null) fb14Advance(fb14Horizon(t));' : ''} return 1; })()`);
  const tick = (t, turn) => E(`(() => { if (!(st.plan && st.plan.fb14 === ${turn}) && !(FB14.plan && FB14.plan.turn === ${turn} && performance.now() - (FB14.plan.tTest || 0) < 900)) { fb14Plan(); if (FB14.plan) FB14.plan.tTest = performance.now(); } else fb14Tick(${t}); return 1; })()`);
  const stepTo = turn => E(`(() => { window.__tot.setStep(RT().findIndex(s => s.fb14 === ${turn} && s.fb14role === 'lever')); return 1; })()`);
  const lead = `(() => { const P = st.plan; return P ? P.tPress - (P.beeps - 1) * Math.min(num('gapms') || 500, 500) - P.tMade : null; })()`;
  // T1: the stream lock off Phase 1's seed (gap history first, as live), Cloud Nine (the bar, 690122), the box on P 123, the skip read 418.75
  await at(686471); await E(`(() => { window.__fb14.reset(); window.__tot.setStep(RT().findIndex(s => s.fb14 === 1 && s.fb14role === 'charge')); FBFADE.t = 640405; CHG.trig = { t: 686521 }; FB14.lastT = 686521; return 1; })()`); await feed(686521);
  await p.evaluate(async c => window.__tot.chgReplay(c, { fb14: true, t0: 686521, maxAlts: 0, stream: '8b5200de', streamHi: 31626, streamHow: 'p1', histSec: 225.57, histFirst: true, menuRel: c.menu.from }), cap('T1')); await p.waitForTimeout(800);
  /* (the capture's pictures are the live read's after a lossy codec: the stream locks them one picture early here, -1; live read them as placed, 0:
     the clock as live's) */
  await at(690463); await feed(690463);
  await E(`(() => { if (SLOG.some(e => e.ev === 'fb14Placement' && e.kept === -1 && e.skipped === 'stream')) FB14.t0 += fbRate(); const tObs = 690122 - (FB14_C9HIDE - FB14_VAN.M) * FRAME; FB14.pT[1] = tObs; FB14.P[1] = 125;
    fb14Advance(Math.min(fb14Horizon(performance.now()), 122)); fb14Input('cn', 125, 1, FB14_C9SHIFTS, tObs, fbPic(tObs) - 124.7); return 1; })()`);
  await at(699979); await feed(699979);
  await E(`(() => { FB14.box = { t: 698488, c: 377.87, P: 123, P1: 125, gap: 0 }; cancelBeeps({ force: true }); st.plan = null; FB14.sk = 419; fb14Advance(Math.min(fb14Horizon(performance.now()), 416)); fb14Input('skip', 419, 1, FB14_SKSHIFTS, 699979, fbPic(699979) - 418.75); return 1; })()`);
  // T2: Bowser missed T1; the Charge on 605 (the log's), its narrowed carried lock, then the carried lock's own read (placement, joint) as live
  await at(706736); await feed(706736);
  await E(`(() => { FB14.atk[1] = { fire: false, cls: null }; FB14.missed = { 1: true }; window.__tot.setStep(RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever')); FB14.pendChg = { M: 605, turn: 2 }; FB14.M[2] = 605; fb14Advance(615); fb14PreCands(); return 1; })()`);
  for (let i = 0; i < 300 && !(await E('!!(FB14.pre && FB14.pre.done)')); i++) await p.waitForTimeout(10);
  await E(`(() => { CHG.trig = { t: 706736 }; fb14ChgCands(); return 1; })()`);
  await p.evaluate(async c => window.__tot.chgReplay(c, { fb14: true, asLive: true, t0: 706736, maxAlts: 0, menuRel: c.menu.from }), cap('T2'));
  for (let i = 0; i < 400 && !(await E(`SLOG.some(e => e.ev === 'fb14Lock' && e.turn === 2)`)); i++) await p.waitForTimeout(20);
  for (let i = 0; i < 600 && !(await E(`SLOG.filter(e => e.ev === 'fb14Lock' && e.turn === 2).length >= 2`)); i++) { await p.waitForTimeout(20); await feed(await E('performance.now()'), true); }
  await p.waitForTimeout(300);
  R.lk2 = await J(`JSON.stringify(SLOG.filter(e => /^fb14(Lock|ClockFix|ClockJointKept|Check|HitFresh|FreshOnFix|Joint|PrepMiss)$/.test(e.ev) && e.turn !== 1).map(e => ({ ev: e.ev, M: e.M, Mt: e.Mt, how: e.how, states: e.states, fits: e.fits, matched: e.matched, dM: e.dM })))`);
  R.sh2 = await J(SHARE);
  // T2's menu to the press, the page's ticks every 200 ms (the shares in this task: __fbsSync)
  await E('(() => { window.__fbsSync = true; return 1; })()');
  let first2 = null; R.dmax2 = 0;
  for (let t = Math.max(await E('performance.now()'), 711800); t <= 721900; t += 200) { await at(t); await feed(t, true); await tick(t, 2); R.dmax2 = Math.max(R.dmax2, await E('FB14.doubt || 0'));
    if (!first2) { const P = await J('JSON.stringify(st.plan && st.plan.fb14 === 2 ? { target: st.plan.target, p: st.plan.mix.p } : null)'); if (P) { first2 = P; R.lead2 = await E(lead); R.out2 = await J(OUTS(2, P.target - 3, P.target + 3)); } } }
  R.p2 = first2; R.end2 = await J(`JSON.stringify({ plan: st.plan && st.plan.fb14 === 2 ? { target: st.plan.target, p: +st.plan.mix.p.toFixed(3) } : null, doubt: +(FB14.doubt || 0).toFixed(3), msg: st.msg })`);
  R.sh2e = await J(SHARE);
  R.plans2 = await J(`JSON.stringify(SLOG.filter(e => e.ev === 'fb14Plan' && e.turn === 2).map(e => [e.target, +e.p.toFixed(3), +e.doubt.toFixed(3)]))`);
  // T2's Do Nothing (the panel's close 722088), Bowser's Body Slam missed, the Jelly (its bar's hide 728738)
  await at(722230); await feed(722230, true); await E(`(() => { cancelBeeps({ force: true }); fb14Confirm(722088, fb14Step()); return 1; })()`);
  await stepTo(3); await E('(() => { st.plan = null; FB14.plan = null; return 1; })()');
  for (let t = 722400; t <= 729043; t += 400) { await at(t); await feed(t, true); }
  await E(`(() => { FB14.atk[2] = { fire: false, cls: 'slam' }; FB14.missed = Object.assign(FB14.missed || {}, { 2: true }); return 1; })()`);
  await at(729114); await feed(729114, true); await E(`(() => { FB14.M[3] = Math.round(fbPic(728738) - FB14_HIDE.jelly); fb14Advance(Math.min(fb14Horizon(performance.now()), FB14.M[3])); fb14Input('jelly', FB14.M[3], 3, FB14_JSHIFTS, 728738, FB14_HIDE.jelly); return 1; })()`);
  // T3 to the runner's press (745688)
  let first3 = null;
  for (let t = 729400; t <= 745500; t += 250) { await at(t); await feed(t, true); await tick(t, 3);
    if (!first3) { const P = await J('JSON.stringify(st.plan && st.plan.fb14 === 3 ? { target: st.plan.target, p: st.plan.mix.p, doubt: st.plan.mix.doubt } : null)'); if (P) { first3 = P; R.lead3 = await E(lead); R.sh3 = await J(SHARE); R.out3 = await J(OUTS(3, P.target - 3, P.target + 3)); } } }
  R.p3 = first3; R.t3 = await J(`JSON.stringify(SLOG.filter(e => /^fb14(Relock|NoEdge|CarryGone|AllOut)$/.test(e.ev) && e.turn !== 1 && e.turn !== 2).map(e => ({ ev: e.ev, doubt: e.doubt, states: e.states })))`);
  R.on3 = await J(`JSON.stringify({ on: FB14.on, n: FB14.states.length, msg: st.msg })`);
  await p.close(); return R;
}
// 2: the game's lineage, on the model (the fixture's taps), from T2's fit through T4's Charge and its coin
async function truth(br) {
  const { p, E, J, at } = await open(br, {});
  await at(706686);
  const r = await J(`(() => { FB14.rate = 33.427; FB14.t0 = 706736 - 16 * FB14.rate; const M = 0, md = (x, m) => ((x % m) + m) % m, [dn, l, p0, p1] = ${JSON.stringify(TQ[0])}, c = new Uint8Array(20);
    for (let j = 0; j < 20; j++) c[mod20(M + 13 + j)] = +'${TAURA}'[j];
    const S0 = fbNew({ s: ${TS}, nc: M + 61 + dn, f: M + 61, c, ph: [md(p0 - M - 61, 130), md(p1 - M - 61, 220)], l, rg: 0, w: 1 });
    const c2 = fbPic(722088) - fb14Van('S'), cj = fbPic(728738) - FB14_HIDE.jelly, c3 = fbPic(745688) - fb14Van('S'), m4 = fbPic(763207) - 16, taps4 = ${JSON.stringify(TAPS)}.filter(t => t > 763207 && t < 790000).map(t => fbPic(t) - 4.8);
    const cl = S => { const C = fbClone(S); C.ev = S.ev.map(e => Object.assign({}, e)); C.out = JSON.parse(JSON.stringify(S.out)); return C; }, run = (S, to, acc) => { while (S.f < to) { fbStep(S); if (S.kids) { for (const K of S.kids) acc.push(K); S.kids = null; } } };
    const out = [];
    for (let d2 = -2; d2 <= 3; d2++) { const A = cl(S0), F2 = Math.round(c2) + d2; fbInputEv(A, 'nothing', F2 - A.l, 2); run(A, F2 + 90 - A.l, []); if (!(A.out[2] && A.out[2].atk === 'slam' && A.out[2].miss)) continue;
      for (let dj = -1; dj <= 1; dj++) for (let d3 = -2; d3 <= 3; d3++) { const B = cl(A), F3 = Math.round(c3) + d3; fbInputEv(B, 'jelly', Math.round(cj) + dj - B.l, 3); fbInputEv(B, 'nothing', F3 - B.l, 3); const Bs = [B]; for (let i = 0; i < Bs.length; i++) run(Bs[i], F3 + 90 - Bs[i].l, Bs);
        for (const B1 of Bs) { const o3 = B1.out[3]; if (!o3 || o3.miss || o3.atk !== 'fire') continue;
          for (let m = Math.round(m4) - 3; m <= Math.round(m4) + 3; m++) { const f4 = m + 13 - B1.l; const C = cl(B1); run(C, f4, []); let x = C.s; for (let j = fbBolts(f4, C.ph); j; j--) x = fbRi(x, 359); if ((x >>> 0) !== 0xc132cb73) continue;
            C.mk = m; fbInputEv(C, 'chg', m - C.l, 4); const n0 = C.sh.length; fbRun(C, m + 700 - C.l); const sh = C.sh.slice(n0).map(x => x + C.l), hit = taps4.filter(t => sh.some(x => t - x >= -1.5 && t - x <= 2.5)).length, extra = sh.filter(x => x > taps4[0] - 5 && x < taps4[taps4.length - 1] + 5 && !taps4.some(t => t - x >= -1.5 && t - x <= 2.5)).length;
            // the video's seed watch (fp's gRandSeed watch, read by eye): each read's RNG steps from T2's Charge seed against this path's on the
            // frame the read was on (the reads placed on the frames by the last one, 15 steps before T4's lock seed)
            const W = ${JSON.stringify(FX.video.seeds)}, ix = new Map(); { let x = 0x4cd70e09; for (let i = 0; i < 6000; i++) { ix.set(x >>> 0, i); x = fbAdv(x); } }
            const Q = cl(S0), at = []; fbInputEv(Q, 'nothing', F2 - Q.l, 2); fbInputEv(Q, 'jelly', Math.round(cj) + dj - Q.l, 3); fbInputEv(Q, 'nothing', F3 - Q.l, 3); Q.gd2 = B1.gd2;
            while (Q.f <= m + 13 - Q.l) { at[Q.f + Q.l] = ix.get(Q.s >>> 0); fbStep(Q); if (Q.kids) { if (B1.gd2 === 1) Object.assign(Q, Q.kids[0]); Q.kids = null; } }
            const kL = W[W.length - 1], fL = at.findIndex(v => v != null && v >= ix.get(parseInt(kL[1], 16) >>> 0)), vw = W.map(([v, h]) => { const f = Math.round(fL - (kL[0] - v) * 1000 / 33.427), want = ix.get(parseInt(h, 16) >>> 0);
              let best = 1e9; for (let d = -2; d <= 2; d++) if (at[f + d] != null) best = Math.min(best, Math.abs(at[f + d] - want)); return [v, want, best]; });
            out.push({ d2, dj, d3, fire: o3.v, m4: m, m4trig: +m4.toFixed(1), hit, extra, of: taps4.length, vw }); } } } }
    return JSON.stringify(out); })()`);
  await p.close(); return r;
}
(async () => {
  // ---- 1. the log
  { const ck = ev('fb14ClockFix').filter(e => e.turn === 2), fof = ev('fb14FreshOnFix').find(e => e.turn === 2), jn = ev('fb14Joint')[0], hf = ev('fb14HitFresh')[0], lk = ev('fb14Lock').filter(e => e.turn === 2);
    ok(ck.length === 2 && ck[0].Mt === 607 && ck[1].Mt === 604 && jn && jn.dM === -1 && fof && fof.Mt === 604 && hf && lk[1].fits === 13029 && lk[1].states === 12000,
      '1. T2: the carried states voted ' + ck.map(e => e.M + ' -> ' + e.Mt + ' (' + e.share + ')').join(', then ') + '; the joint fit put the rays on ' + (lk[1] && lk[1].M + 1) + ' (dM ' + (jn && jn.dM) + '), the fresh fits were built on ' + (fof && fof.Mt) + '; carried ' + (hf && hf.carried) + ' + fresh ' + (hf && hf.fresh) + ' -> ' + (lk[1] && lk[1].states));
    const P = ev('fb14Plan').filter(e => e.turn === 2), D = ev('fb14Evidence').filter(e => e.turn === 2), c2 = ev('fb14Confirm').find(e => e.turn === 2);
    ok(P[0].p > 0.8 && P[0].doubt < 0.25 && P.some(e => e.doubt > 0.9) && Math.max(...D.map(e => e.doubt)) > 0.95 && c2.planned === 1080 && P[P.length - 1].p < 0.6,
      '1. T2\'s plans ' + P.map(e => e.target + ' (' + e.p.toFixed(2) + ', doubt ' + e.doubt.toFixed(2) + ')').join(', ') + '; pressed ' + c2.c + ' on ' + c2.planned);
    const rl = ev('fb14Relock')[0], l4 = ev('fb14Lock').find(e => e.turn === 4), n4 = ev('fb14NoEdge').find(e => e.turn === 4);
    ok(rl && rl.doubt > 0.99 && ev('fb14CarryGone').length && l4 && l4.how === 'fresh' && n4 && n4.doubt > 0.9 && ev('fb14Hit').some(e => e.turn === 3),
      '1. T3: re-locked ' + rl.states + ' states at doubt ' + rl.doubt + ', the carry gone, Bowser hit; T4 locked fresh (' + l4.states + ' states), no edge at doubt ' + n4.doubt);
    const fe = ev('frameError')[0], lt = ev('longTask').find(e => e.ms > 170 && e.after === 'fb14NoEdge'), ne = ev('fb14NoEdge').filter(e => e.turn === 2 && e.t > 715500 && e.t < 715700);
    ok(fe && /fbsLookup/.test(fe.at) && /out of bounds/.test(fe.msg) && !/Users/.test(fe.at) && lt && ne.length === 2,
      '1. T1\'s frameError in fbsLookup ("' + fe.msg + '"); the ' + lt.ms + ' ms task held ' + ne.length + ' "No edge" plans (' + ne.map(e => Math.round(e.t)).join(', ') + ')'); }
  if (!fs.existsSync(page)) { ok(false, 'no page build at ' + page); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  // ---- 2. the game's lineage
  { const r = await truth(br), full = r.filter(x => x.hit === x.of && x.extra === 0);
    const vw = full.length ? full[0].vw : [];
    ok(full.length > 0 && full.every(x => Math.abs(x.m4 - x.m4trig) <= 1.5) && vw.length === FX.video.seeds.length && vw.every(x => x[1] != null && x[2] <= 6),
      '2. T2\'s fit ef342206 (on 605): Do Nothing ' + (full[0] ? '+' + full[0].d2 : '?') + ' on the reading, the Body Slam missed, T3 +' + (full[0] ? full[0].d3 : '?') + ', the Fire Breath (' + (full[0] ? full[0].fire : '?') + ') hit; T4\'s seed c132cb73 on ' + (full[0] ? full[0].m4 + ' (the trigger: ' + full[0].m4trig + ')' : 'none') + ', its coin on ' + (full[0] ? full[0].hit + ' of ' + full[0].of : 0) + ' shines after T4\'s Charge, none extra (' + r.length + ' paths to the seed); the video\'s seed watch at ' + vw.map(x => x[0] + ' s: step ' + x[1] + ' (the path ' + (x[2] <= 6 ? 'within ' + x[2] : x[2] + ' off') + ')').join(', ')); }
  // ---- 4. fbsLookup, autoPlan
  { const q = await open(br, {}), x = await q.J(`(() => { const o = []; for (const old of [true, false]) { window.__fbsPartOld = old; FBS.cache = [{ key: 'x', a: 100, b: 260, sh: new Float64Array(161).fill(0.5), turn: 1, kind: 'skip', gen: fbsGen(), t: performance.now() - 2 * FBS_STALE + 100 }]; FBS.live = true; FBS.want = []; FBS.pend = new Set();
      let r = null, err = null; try { r = fbsLookup([], 120, 200, 1, 'skip'); } catch (e) { err = String(e); } FBS.live = false; o.push({ old, err, n: r && r.length, v: r && r[0] }); } window.__fbsPartOld = false; FBS.cache = []; return JSON.stringify(o); })()`);
    ok(/RangeError/.test(x[0].err || '') && !x[1].err && x[1].n === 81 && x[1].v === 0.5, '4. fbsLookup on a cached answer 100..260 for 120..200: __fbsPartOld ' + (x[0].err || 'no error') + '; v339 ' + x[1].n + ' frames');
    const y = await q.J(`(() => { const o = []; const i2 = RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever'); for (const old of [true, false]) { window.__fb14AutoPlanTwice = old; window.__tot.setStep(i2); st.plan = null; st.planTry = 0; let n = 0; const f0 = fb14Plan; fb14Plan = function () { n++; return f0.apply(this, arguments); };
      try { fb14Plan(); autoPlan(); } finally { fb14Plan = f0; } o.push(n); } window.__fb14AutoPlanTwice = false; return JSON.stringify(o); })()`);
    ok(y[0] === 2 && y[1] === 1, '4. a plan, then autoPlan in the same task: fb14Plan ran ' + y[0] + ' times with __fb14AutoPlanTwice, ' + y[1] + ' on v339');
    ok(!q.errs.length, '4. no page errors ' + q.errs.slice(0, 2).join(' | ')); await q.p.close(); }
  if (process.env.QUICK) { await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
  // ---- 3. the replay
  await br.close();     // (a browser of its own each: three replays in one ran this machine out of memory)
  const one = async fl => { const b = await chromium.launch({ args: ['--disable-dev-shm-usage'] }); try { return await run(b, fl); } finally { await b.close(); } };
  const A = await one({ __fb14ClockOverJoint: true, __fb14JointMOld: true }), B = await one({}), C = await one({ __fb14ClockOverJoint: true });
  for (const [n, R] of [['v338', A], ['v339', B]]) console.log('     ' + n + ': ' + JSON.stringify({ lk2: R.lk2.filter(e => e.ev !== 'fb14Joint'), sh2: R.sh2, plans2: R.plans2, end2: R.end2, dmax2: R.dmax2, out2: R.out2, p3: R.p3, sh3: R.sh3, out3: R.out3, t3: R.t3, on3: R.on3 }).slice(0, 1600));
  { const fx = A.lk2.filter(e => e.ev === 'fb14ClockFix'), fo = A.lk2.find(e => e.ev === 'fb14FreshOnFix');
    ok(fx.length === 2 && fo && A.sh2.n === 0 && A.dmax2 > 0.7 && !A.p3 && A.t3.some(e => e.ev === 'fb14Relock' && e.doubt > 0.99) && A.t3.some(e => e.ev === 'fb14CarryGone'),
      '3a. v338\'s switches: the clock moved twice (' + fx.map(e => e.M + ' -> ' + e.Mt).join(', ') + '), the fresh fits on ' + (fo && fo.Mt) + '; ' + A.sh2.n + ' of T2\'s ' + A.sh2.states + ' states the game\'s; the doubt up to ' + A.dmax2.toFixed(2) + ' in T2\'s menu; T3: ' + A.t3.map(e => e.ev + (e.doubt != null ? ' ' + e.doubt : '')).join(', ') + ' - the log\'s failure'); }
  { const kj = B.lk2.find(e => e.ev === 'fb14ClockJointKept'), lk = B.lk2.filter(e => e.ev === 'fb14Lock').pop(), o2 = Object.values(B.out2 || {}), o3 = Object.values(B.out3 || {});
    ok(kj && !B.lk2.some(e => e.ev === 'fb14FreshOnFix') && lk && lk.M === kj.M && B.sh2.n > 0,
      '3b. v339: the re-lock kept the joint\'s ' + (kj && kj.M) + ' (the carried states voted ' + (kj && kj.Mt) + '); T2\'s lock ' + (lk && lk.states) + ' states, ' + B.sh2.n + ' of them the game\'s lineage');
    ok(B.p2 && o2.length && o2.every(r => r[3] === r[3].toUpperCase() && r[3] !== '?') && B.lead2 >= 1000,
      '3b. T2 planned ' + (B.p2 && B.p2.target + ' (' + Math.round(100 * B.p2.p) + '%)') + ', the first beep ' + (B.lead2 / 1000).toFixed(2) + ' s after it shows; the game\'s lineage on ' + (B.p2 && B.p2.target - 3) + '..' + (B.p2 && B.p2.target + 3) + ': ' + JSON.stringify(B.out2) + ' (upper case: Bowser misses)');
    ok(B.p3 && B.p3.doubt < 0.4 && B.sh3 && B.sh3.share > 0.5 && o3.length && o3.every(r => r[3] === r[3].toUpperCase() && r[3] !== '?') && B.lead3 >= 1000 && !B.t3.some(e => e.ev === 'fb14CarryGone'),
      '3b. T3 planned off the carry: ' + (B.p3 && B.p3.target + ' (' + Math.round(100 * B.p3.p) + '%, doubt ' + B.p3.doubt.toFixed(3) + ')') + ', the game\'s lineage ' + (B.sh3 && Math.round(100 * B.sh3.share)) + '% of the weight, on ' + (B.p3 && B.p3.target - 3) + '..' + (B.p3 && B.p3.target + 3) + ': ' + JSON.stringify(B.out3) + '; first beep ' + (B.lead3 / 1000).toFixed(2) + ' s on (the runner pressed 1787 with no plan, the Fire Breath hit)');
    const fo = C.lk2.find(e => e.ev === 'fb14FreshOnFix'), o2c = Object.values(C.out2 || {});
    ok(fo && C.sh2.n > 0 && C.p2 && o2c.length && o2c.every(r => r[3] === r[3].toUpperCase() && r[3] !== '?'),
      '3c. the clock moved as v338 (__fb14ClockOverJoint: the fresh fits on ' + (fo && fo.Mt) + '), the joint\'s patterns read on its own frame: ' + C.sh2.n + ' of T2\'s states the game\'s, T2 planned ' + (C.p2 && C.p2.target) + ', the game\'s lineage ' + JSON.stringify(C.out2));
    ok(!A.errs.length && !B.errs.length && !C.errs.length, '3. no page errors ' + A.errs.concat(B.errs, C.errs).slice(0, 2).join(' | ')); }
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
