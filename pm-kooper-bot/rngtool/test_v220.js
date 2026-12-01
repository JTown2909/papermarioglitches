/* v220 (the runner: "just heal and take a hit ... replace turn 1 normal boots with T1: Super Charge; Charge"; "copy a lot from the ultra
 * boots route"): Normal Boots Hallway T1 has no Close Call; Mario, out of Danger, takes Bowser's hit, carried with the Ultra Boots T1's
 * hit model (pmrng_core.js nb_hwhit: his AI on Goombario's box A + 16, bowserT1 without Danger).
 * 1. the route text and step (no beep on T1), the sequence's T1 entry ends on nb_hwhit.
 * 2. model games (seed, first coin): T1's Super Charge lock, Goombario's Charge confirm, his box A right away (+74), Bowser's hit, the
 *    coin where the bar is up; the page's Time Out plan from the carry (no shine lock) works on the game in 90%+ of the games planned,
 *    and is planned in 80%+.
 * usage: node test_v220.js [PAGE]   (env N, default 30) */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const N = +process.env.N || 30;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ boots: 'normal', nbcc: 'cancel' })); localStorage.setItem('tot-nbccA2', '1'); });
  await p.goto('file://' + PAGE); await p.evaluate(() => { window.__tot.v110.BUILTIN_FIX.jr = 0; });
  const r = await p.evaluate(({ N }) => {
    const T = window.__tot, R = T.R, K = R.NB_K, out = { games: [] };
    let rs = 0x5bd1e995; const rnd = n => { rs = (Math.imul(rs, 1103515245) + 12345) >>> 0; return rs % n; };
    const L = T.RT(), st = L.find(s => s.seq === 'nbhw' && s.jr === 1), stI = L.indexOf(st);
    out.step = { t: st.t, prof: st.prof || null, label: st.label }; out.seq = T.HW_SEQ_NB[1];
    function Game(seed, q) { return { S: { s: seed >>> 0, nc: q, inst: [] }, g: 0, ev: [{ f: -13, id: 'hw_charge' }], shines: [] }; }
    const run = (G, to) => { const e = R.buildEv(G.ev); for (; G.g < to; G.g++) { const x = R.frameEv(G.S, G.g, e); if (x) G.shines.push(G.g); } };
    const coin = (G, a, bb) => { bb -= 6; if (bb <= a) return; T.zw.vis.push([a, bb]); for (const f of G.shines) if (f >= a && f <= bb) T.zw.taps.push(f); };
    for (let n = 0; n < N; n++) {
      const seed = (Math.imul(n + 13, 0x27d4eb2d) ^ 0x2c1b3c6d) >>> 0, q = rnd(48), G = Game(seed, q), row = {};
      T.setStep(stI); T.jrReset(); T.st.plan = null;
      if (!T.nbTrackerAt(seed, [q], performance.now() + 3600000, 0, 'nbhw')) { row.noStart = true; out.games.push(row); continue; }
      const G1 = 110 + rnd(10), P = G1 + 74 + rnd(4);
      run(G, G1); coin(G, 100, G1); G.ev.push({ f: G1, id: 'nb_gch' }); T.st.plan = null; T.jrConfirmClock(1, G1);
      run(G, P); G.ev.push({ f: P, id: 'nb_hwhit' }); T.nbCancelSeenClock(P);
      const cS = P + 230 + rnd(40); run(G, cS - 4); coin(G, P + 100, cS - 4);
      row.branch = G.S.branch; row.zw = T.zw.on;
      const pl = T.jrPlanAt(cS, 1.5, 1, 'timeout'); row.none = pl.none || null;
      if (pl.target != null && !pl.none) { run(G, pl.target); row.works = R.works(G.S.s, G.S.nc, pl.target, pl.target, R.PROFILES.timeout); row.pp = pl.pp; }
      out.games.push(row);
    }
    return out; }, { N });
  const g = r.games, planned = g.filter(x => x.works != null), works = planned.filter(x => x.works).length;
  console.log(JSON.stringify(r.step), JSON.stringify(r.seq)); console.log('branches', JSON.stringify(g.map(x => x.branch)), 'none', JSON.stringify(g.filter(x => x.none).map(x => x.none)));
  ok(r.step.t.endsWith('T1') && !r.step.prof && /take Bowser's hit/.test(r.step.label) && r.seq.cancel === 'nb_hwhit', '1. Hallway T1: no beep, the step says take the hit, the sequence ends T1 on nb_hwhit');
  ok(planned.length >= 0.8 * N, '2. Time Out planned from the carry through Bowser\'s T1 hit in ' + planned.length + ' / ' + N + ' games');
  ok(planned.length && works >= 0.9 * planned.length, '2. the planned Time Out works on the game in ' + works + ' / ' + planned.length);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
