// Rebuild the 14:55 Hallway tracker from the log (lock 45abfeda q5) and look at its states at the T3 Power Bounce.
const { chromium } = require('playwright');
const PAGE = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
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
    T.zwInput('hw_spiny', 645909, T.VAN.B(), Array.from({ length: 33 }, (_, i) => 138 + i)); r.cSp = fOf(645909) - T.VAN.B();
    T.setStep(ti); r.shF = [];
    for (const at of [653975, 655592, 657192]) { setNow(at + 7); r.shF.push(fOf(at)); T.zwTap(at); }
    zw.vis = VIS[0]; zw.visLocked = true;
    setNow(656667); T.st.plan = null; T.makePlan(); const P1 = T.st.plan; r.toPlan = P1 ? { target: P1.zwAbs, p: P1.mix.p } : T.st.msg;
    setNow(658716); T.zwInput('hw_to', 658675, T.VAN.B()); r.cTo = fOf(658675) - T.VAN.B();
    T.setStep(si); setNow(675701); T.zwInput('hw_spiny2', 675408, T.VAN.B(), Array.from({ length: 33 }, (_, i) => 138 + i)); r.cSp2 = fOf(675408) - T.VAN.B();
    T.setStep(pi); for (const at of [680475]) { setNow(at + 7); r.shF.push(fOf(at)); T.zwTap(at); }
    zw.vis = VIS[1]; zw.visLocked = true;
    setNow(681809); T.st.plan = null; T.makePlan(); const P = T.st.plan; r.pbPlan = P ? { target: P.zwAbs, p: P.mix.p, doubt: P.mix.doubt, groups: P.mix.groups, w: P.w } : T.st.msg;
    const press = fOf(683808); r.press = press;
    const S = T.zwStatesAtT ? T.zwStatesAtT(1200) : null, R = T.R, prof = R.PROFILES.hwpb4, top = R.PROFILES.hwpb5;
    r.states = S.list.slice(0, 40).map(q => { const o = {}; for (let F = 1233; F <= 1241; F++) o[F] = R.works(q.s, q.nc, F, q.g, prof) ? (R.works(q.s, q.nc, F, q.g, top) ? 5 : 4) : 3; return { s: q.s.toString(16), nc: q.nc, g: q.g, w: +q.w.toFixed(5), o: Object.values(o).join('') }; });
    r.nStates = S.list.length; r.doubt = S.doubt;
    return r;
  }, { TRIG, VIS: JSON.parse(process.env.VIS || '[[[300,481]],[[1100,1233]]]') });
  console.log(JSON.stringify(out, null, 1)); console.log('errors', errs); await b.close();
})();
