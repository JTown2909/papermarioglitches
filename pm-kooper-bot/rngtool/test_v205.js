/* v205: Hallway T2's Spiny Flip thrown with A (console 11-30 14:55, fixtures/logs/log_2026-11-30_14-55-56.json; video checked).
 * The T3 Power Bounce beeped 1237 at 96% and capped at 3: the T2 Spiny Flip's impact frames were +138..+170 (the aim timer
 * running out), but the runner throws with A (+40..+175, CHG_IMPS, as T1 since v86; both throws hit ~2.45 s after the confirm
 * on the video). Rebuilt from the log's lock (45abfeda q5), confirms and shines: Time Out's plan is live's (485); at the
 * Power Bounce the leading state gives 3 hits on 1237 (the game's), and the plan is a later frame every leading state passes.
 * B. a carried Final Bowser lock's background fresh read is held near a confident press (fb14FreshQuiet; 15:12 Phase 2 T2 / T4 stalls).
 * usage: PAGE=... node test_v205.js */
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const TRIG = +(process.env.TRIG || 642548);
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { const real = performance.now.bind(performance); window.__dt = 0; window.__fz = null; performance.now = () => window.__fz != null ? window.__fz : real() + window.__dt; });
  await p.goto('file://' + PAGE);
  const out = await p.evaluate(({ TRIG, VIS }) => {
    const T = window.__tot, ev = T.v111.ev, setNow = t => { window.__fz = t; };
    document.getElementById('s-prof').value = 'endgame';
    const hi = T.RT().findIndex(s => s.turn === 'hw_spiny'), ti = T.RT().findIndex(s => s.prof === 'timeout'), si = T.RT().findIndex(s => s.turn === 'hw_spiny2'), pi = T.RT().findIndex(s => s.prof === 'hwpb4');
    const r = {}; setNow(644649); T.setStep(hi - 1); if (T.hwHpReset) T.hwHpReset();
    T.hwTrackerAt(0x45abfeda, [5], TRIG); const zw = T.zw; r.t0 = zw.t0; r.rate = zw.rate; r.p0 = zw.parts.length;
    const vl = +document.getElementById('s-vlag').value || 0, pf = +document.getElementById('s-pfix').value || 0;
    r.vl = vl; r.pf = pf; r.vanB = T.VAN.B();
    const fOf = t => (t - zw.t0 - vl) / zw.rate - pf;
    T.setStep(hi); setNow(646203); if (T.HWHP) T.HWHP.tens = Array(10).fill(0.5);
    T.zwInput('hw_spiny', 645909, T.VAN.B(), Array.from({ length: 136 }, (_, i) => 40 + i)); r.cSp = fOf(645909) - T.VAN.B();
    T.setStep(ti); r.shF = [];
    for (const at of [653975, 655592, 657192]) { setNow(at + 7); r.shF.push(fOf(at)); T.zwTap(at); }
    zw.vis = VIS[0]; zw.visLocked = true;
    r.taps = zw.taps.slice(); r.partsT2 = ev(`zw.parts.map(p => { let imp = null, g = null; for (const [f, e] of p.ev) { if (e.pre.length === 8 && f > 150 && f < 330) imp = f; if (e.ai) g = e.guard; } return [imp, g, +p.w.toFixed(4), p.S.branch || null]; })`);
    // v338: live (v204) planned with its reach then; since v325 a new plan's first beep is TL_LEAD_MS (1 s) after it shows: the plan with the
    // old reach (window.__tlLeadOff, as v325's other replays) must be live's, the page's own a frame whose first beep is 1 s or more on
    setNow(656667); window.__tlLeadOff = true; T.st.plan = null; T.makePlan(); const P0 = T.st.plan; r.toPlanOff = P0 ? { target: P0.zwAbs, p: P0.mix.p } : T.st.msg; delete window.__tlLeadOff;
    setNow(656667); T.st.plan = null; T.makePlan(); const P1 = T.st.plan; r.toPlan = P1 ? { target: P1.zwAbs, p: P1.mix.p, lead: P1.tPress - (ev('nBeeps()') - 1) * ev("Math.min(num('gapms') || 500, 500)") - P1.tMade } : T.st.msg;
    setNow(658716); T.zwInput('hw_to', 658675, T.VAN.B()); r.cTo = fOf(658675) - T.VAN.B();
    T.setStep(si); setNow(675701); T.zwInput('hw_spiny2', 675408, T.VAN.B(), Array.from({ length: 136 }, (_, i) => 40 + i)); r.cSp2 = fOf(675408) - T.VAN.B();
    T.setStep(pi); for (const at of [680475]) { setNow(at + 7); r.shF.push(fOf(at)); T.zwTap(at); }
    zw.vis = VIS[1]; zw.visLocked = true;
    r.parts3 = ev(`zw.parts.map(p => { const imps = []; let g = null; for (const [f, e] of p.ev) { if (e.pre.length === 8) imps.push(f); if (e.ai) g = e.guard; } return [imps.join('/'), g, +p.w.toFixed(4)]; })`); r.taps2 = zw.taps.slice();
    setNow(681809); T.st.plan = null; T.makePlan(); const P = T.st.plan; r.pbPlan = P ? { target: P.zwAbs, p: P.mix.p, doubt: P.mix.doubt, groups: P.mix.groups, w: P.w } : T.st.msg;
    const press = fOf(683808); r.press = press;
    const S = T.zwStatesAtT ? T.zwStatesAtT(1200) : null, R = T.R, prof = R.PROFILES.hwpb4, top = R.PROFILES.hwpb5;
    r.states = S.list.slice(0, 40).map(q => { const o = {}; for (let F = 1233; F <= 1241; F++) o[F] = R.works(q.s, q.nc, F, q.g, prof) ? (R.works(q.s, q.nc, F, q.g, top) ? 5 : 4) : 3; return { s: q.s.toString(16), nc: q.nc, g: q.g, w: +q.w.toFixed(5), o: Object.values(o).join('') }; });
    r.nStates = S.list.length; r.doubt = S.doubt;
    return r;
  }, { TRIG, VIS: JSON.parse(process.env.VIS || '[[[300,481]],[[1100,1233]]]') });
  let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  console.log('Time Out plan', JSON.stringify(out.toPlan), '| Power Bounce plan', JSON.stringify(out.pbPlan));
  console.log('states at 1200 (hits on 1233..1241):', JSON.stringify(out.states.slice(0, 6)));
  ok(out.toPlanOff && out.toPlanOff.target === 485, 'Time Out planned on 485 with the reach live had (as live; window.__tlLeadOff) ' + JSON.stringify(out.toPlanOff));
  ok(out.toPlan && out.toPlan.target === 499 && out.toPlan.lead >= 1000, 'v325+: with the 1 s lead Time Out plans 499, its first beep ' + (out.toPlan && out.toPlan.lead != null ? (out.toPlan.lead / 1000).toFixed(2) : '-') + ' s after it shows (485 is under 1 s away)');
  const top = out.states[0], P = out.pbPlan;
  ok(top && top.o[4] === '3', 'the leading state gives 3 hits on 1237, the frame the game capped at 3 (' + (top && top.o) + ')');
  ok(P && P.target && P.target !== 1237 && P.p >= 0.9, 'the Power Bounce plan moved off 1237 (' + JSON.stringify(P) + ')');
  // B. v205: a carried Final Bowser lock's background fresh read is held while a confident plan of the turn is due within 3 s
  // (console 15:12 Phase 2 T2 / T4: it came in 1.7 / 1.9 s before the press at doubt 0.002 / 0, stalled the countdown, moved the clock)
  const q = await p.evaluate(() => { const T = window.__tot, ev = T.v111.ev, i = T.RT().findIndex(s => s.fb14 === 2 && s.fb14role === 'lever'); T.setStep(i);
    const at = (dt, d) => ev(`(() => { st.plan = { prof: 'fb14', fb14: 2, tPress: performance.now() + ${dt} }; FB14.doubt = ${d}; const q = fb14FreshQuiet(); st.plan = null; return q; })()`);
    return { near: at(1700, 0.002), far: at(5000, 0.002), doubtful: at(1700, 0.5), past: at(-1000, 0) }; });
  console.log('B. fb14FreshQuiet', JSON.stringify(q));
  ok(q.near != null && q.far == null && q.doubtful == null && q.past == null, 'B. the carry-fresh read is held only near a confident press (1.7 s, doubt 0.002), not at 5 s, not on a doubtful carry, not after the press');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  console.log(fails ? 'FAILED ' + fails : 'ALL OK'); await b.close(); process.exit(fails ? 1 : 0);
})();
