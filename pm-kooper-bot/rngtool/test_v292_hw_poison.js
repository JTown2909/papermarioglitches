/* v292 (charge_live/README.md v292): Hallway Bowser's Claw not guarded poisons Mario; the poison's damage at each later turn start.
 * Console 12-13 15:27 (fixtures/console_1213_hw_1527.json, log 9b38104f, v290; the seed watch on the clip): Bowser's T1 Claw hit an
 * unguarded Mario (10 -> 4, poisoned), Time Out planned and worked, then T2's Spiny Flip: the poison's 6 x rand(359) at T3's start
 * (impact + 53) was not in the model, the doubt went to 1 and every state out (zwInconsistent), no T3 plan (the runner's 5 caps: luck).
 *  1. The model (pmrng_core.js): an unguarded Claw marks the state poisoned; hw_spiny2's turn-start damage on impact + 53 for it only;
 *     the T2 damage on AI + 172 when the runner's A skips the "poisoned" message (guard 'skip') or + 231 without.
 *     Time Out's confirm split over 0 / -1 / -2 frames (its STOP sparkles swap with the coin's draws by the frame; 15:27: 1 frame early).
 *  2. 15:27 replayed (the phase read's starts fed ~19 frames late as live): the tracker keeps states through T2's Spiny Flip, the doubt
 *     on the T3 menu under 0.5 with a plan (v290 replayed: doubt 1 / no states), the states left on the seed watch stream and poisoned;
 *     the status line says Mario is poisoned.
 * usage: PAGE=.../timeout_timer_standalone.html node test_v292_hw_poison.js */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_hw_1527.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LAG_F = 18.8, TICK = 250;
async function replay(b) {
  const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} window.__now = 1000; performance.now = () => window.__now; }, LOG.settings);
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(([L, LAG_F, TICK, CPH0]) => {
    if (CPH0) window.__zwCph = false;
    const T = window.__tot, E = c => T.v111.ev(c), ev = L.events, res = { errs: [], d: [] };
    const lk = ev.find(e => e.ev === 'chargeLock'), zs = ev.find(e => e.ev === 'zwInput' && e.id === 'hw_spiny');
    const pbClose = ev.find(e => e.ev === 'screenClosed' && e.step === 11);
    const D = []; for (const e of ev) if (e.ev === 'coinPhaseDraws') for (const [t, d, s] of e.starts) D.push({ t, d, s, c: e.conf }); D.sort((a, b) => a.t - b.t);
    const locks = ev.filter(e => e.ev === 'coinPhaseLock'), losts = ev.filter(e => e.ev === 'coinPhaseLost'), cov = [];
    for (const l of locks) { const n = losts.find(x => x.at > l.at); cov.push([l.at, n ? n.at - 1500 : 1e9]); }
    const i8 = T.RT().findIndex(s => s.turn === 'hw_spiny'), i10 = T.RT().findIndex(s => s.turn === 'hw_spiny2'); let trigT = lk.t - 2560;
    const spClose = ev.find(e => e.ev === 'screenClosed' && e.step === i8);
    for (let it = 0; it < 6; it++) {
      window.__now = lk.t; E('CPH.ev.length = 0; CPH.cov.length = 0; CPH.nEv = 0;'); T.setStep(i8); T.hwTrackerAt(parseInt(lk.best.seed, 16), lk.qs, trigT);
      const c = E(`Math.round(zwF(${spClose.at}, VAN.B() + num('pfix')))`); if (c === zs.c) break; trigT += (c - zs.c) * E('chgRate()');
    }
    res.c0 = E(`Math.round(zwF(${spClose.at}, VAN.B() + num('pfix')))`); res.i8 = i8; res.i10 = i10;
    let di = 0; const F = 1000 / 29.97;
    const feed = now => { while (di < D.length && D[di].t + LAG_F * F <= now) { window.__x = D[di++]; E('CPH.ev.push({ t: __x.t, b: __x.t - 5.2 * 33.37, draw: __x.d < 0 ? null : !!__x.d, shine: __x.s < 0 ? null : !!__x.s, c: __x.c }); CPH.nEv++;'); }
      window.__cov = cov.filter(c => c[0] < now).map(c => [c[0], Math.min(c[1], now)]); E('CPH.cov = __cov.slice(); CPH.covFrom = null;'); };
    const ticks = []; for (let t = lk.t + 100; t < pbClose.at; t += TICK) ticks.push({ t, ev: '_tick' });
    for (const e of ev.filter(e => e.t > lk.t && e.t < pbClose.at).concat(ticks).sort((a, b) => a.t - b.t)) {
      window.__now = e.t; feed(e.t);
      try {
        if (e.ev === 'shine') E(`addShine(${e.at}, true)`);
        else if (e.ev === 'coinBack') E(`coinBack(${e.hiddenMs})`);
        else if (e.ev === 'screenClosed') { if (e.step === i8 + 1) E('V.steadyT = performance.now() - 30'); E(`checkPress(${e.at})`); }
        else if (e.ev === '_tick') {
          const step = E('routeStep');
          if ((step === i8 + 1 || step === i10 + 1) && E('V.coinOn !== false')) E('V.steadyT = performance.now() - 30');
          E('zw.on && zwStates(performance.now())');
          if (step >= i8 + 1 && (!res.d.length || e.t - res.d[res.d.length - 1].t >= 490)) {
            const pl = E("st.plan = null; st.planTry = 0; makePlan(); st.plan && st.plan.mix ? { target: st.plan.zwAbs, p: st.plan.mix.p } : null");
            res.d.push({ t: e.t, step, d: E('zwDoubt()'), pl, n: E('zw.parts ? zw.parts.length : 0'), pois: E('zw.parts && zw.parts.length ? zw.parts.filter(q => q.S.pois).reduce((a, q) => a + q.w, 0) / zw.parts.reduce((a, q) => a + q.w, 0) : null'),
              S: E('zwStatesAt(zwHorizon(performance.now())).list.map(q => (q.s >>> 0).toString(16))'), line: E("typeof hwPoisonText === 'function' ? hwPoisonText() : ''") });
          }
        }
      } catch (er) { res.errs.push(e.ev + ': ' + er); }
    }
    res.dead = E('zw.dead');
    return res;
  }, [LOG, LAG_F, TICK, process.env.CPH === '0']);
  await p.close(); r.pageErrs = errs; return r;
}
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch();
  // 1. the model
  { const p = await b.newPage(); await p.goto('file://' + PAGE);
    const m = await p.evaluate(() => { const R = window.__tot.v111.ev('R'), o = {};
      const run = (guard, id2) => { const ev = R.buildEv([{ f: 0, id: 'hw_spiny', imp: 60, guard }]); if (id2) for (const [k, v] of R.buildEv([{ f: 600, id: 'hw_spiny2', imp: 60 }])) ev.set(k, v);
        // find a seed whose AI picks the Claw: RandInt(80) >= 20 then RandInt(60) < 20
        for (let s0 = 1; s0 < 5000; s0++) { const S = { s: Math.imul(s0, 2654435761) >>> 0, nc: 30, inst: [] }; let k = 0; for (let f = 0; f < 1000; f++) { R.frameEv(S, f, ev); k++; }
          if (S.branch === 'claw swipe') return { pois: !!S.pois, s: S.s }; }
        return null; };
      o.g = run(true); o.u = run(false); o.k = run('skip'); o.u2 = run(false, true); o.k2 = run('skip', true);
      o.T = JSON.stringify(R.TURNS.hw_spiny2);
      return o; });
    ok(m.g && !m.g.pois && m.u && m.u.pois && m.k && m.k.pois, '1. an unguarded Claw (A late or none) poisons the state, a guarded one does not (' + JSON.stringify({ g: m.g && m.g.pois, u: m.u && m.u.pois, k: m.k && m.k.pois }) + ')');
    ok(/pois/.test(m.T), '1. hw_spiny2 carries the poison damage (' + m.T + ')');
    await p.close(); }
  // 2. 15:27
  const W = new Set(LOG.watch.seeds);
  const r = await replay(b), t3 = r.d.filter(x => x.step === r.i10 + 1), last = t3[t3.length - 1], late = t3.filter(x => x.t > 352000);
  ok(!r.errs.length && !r.pageErrs.length, '2. no errors ' + r.errs.concat(r.pageErrs).slice(0, 2).join(' | '));
  console.log('     T2 states on watch: ' + r.d.filter(x => x.step === r.i8 + 1).slice(-1).map(x => x.S.map(s => s + (W.has(s) ? '+' : '-')).join(' ')) + ' / T2 spiny: ' + r.d.filter(x => x.step === r.i10).slice(-2).map(x => x.S.map(s => s + (W.has(s) ? '+' : '-')).join(' ')).join(' / '));
  console.log('     T2 spiny: ' + r.d.filter(x => x.step === r.i10).map(x => (x.t / 1000).toFixed(1) + ':' + x.d.toFixed(3) + '/' + x.n).join(' '));
  console.log('     c0 ' + r.c0 + '; T2: ' + r.d.filter(x => x.step === r.i8 + 1).slice(-3).map(x => x.d.toFixed(3) + '/' + x.n).join(' ') + '; T3: ' + t3.map(x => x.d.toFixed(3) + '/' + x.n + (x.pl ? '@' + x.pl.p.toFixed(2) : '')).join(' '));
  { const t2 = r.d.filter(x => x.step === r.i8 + 1).pop(), sp = r.d.find(x => x.step === r.i10);
    ok(t2 && sp && sp.n === 3 * t2.n, '2. Time Out\'s confirm split over 3 frames (0, -1, -2): ' + (t2 && t2.n) + ' -> ' + (sp && sp.n) + ' states'); }
  ok(!r.dead && late.length && late.every(x => x.d < 0.5 && x.pl), '2. T3 menu (352 s on): states kept, doubt < 0.5 and a plan every time (live v290: doubt 1, zwInconsistent at 353.9 s)');
  ok(last && last.S.length && last.S.every(s => W.has(s)), '2. the states left are on the seed watch stream (' + (last && last.S.slice(0, 6).join(' ')) + ')');
  ok(last && last.pois > 0.99, '2. the states left are poisoned (share ' + (last && last.pois) + ')');
  ok(last && /poison/i.test(last.line), '2. the status line says Mario is poisoned (' + (last && last.line) + ')');
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
