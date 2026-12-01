/* v219: Normal Boots Hallway T1 Close Call odds at the runner's pace (console 2026-12-01 logs): the lock on the re-read (L 157 frames after
 * Mario's confirm; 108 on a first read), 3 first-coin frames held (NQ), the coin seen from frame 100; Wait it out planned looking 1 / 3 / 5 s
 * ahead, Press A with his confirm on G1 112 and the box A no earlier than the lock + 1.5 s; truth: the model game, the press 25/50/25 over
 * -1/0/+1. usage: node fb2_route/hw_t1_odds.js PAGE   (env N, L, G1, NQ) */
const { chromium } = require('playwright');
const N = +process.env.N || 150, L = +process.env.L || 157, G1 = +process.env.G1 || 112, NQ = +process.env.NQ || 3;
(async () => { const b = await chromium.launch(), p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ boots: 'normal' })); });
  await p.goto('file://' + process.argv[2]); await p.evaluate(() => { window.__tot.v110.BUILTIN_FIX.jr = 0; window.__noKeyLater = true; });
  const r = await p.evaluate(({ N, L, G1, NQ }) => {
    const T = window.__tot, R = T.R, K = R.NB_K, ev = T.v111.ev; let rs = 0x2468ace1; const rnd = n => { rs = (Math.imul(rs, 1103515245) + 12345) >>> 0; return rs % n; };
    function Game(seed, q) { return { S: { s: seed >>> 0, nc: q, inst: [] }, g: 0, ev: [{ f: -13, id: 'hw_charge' }], shines: [] }; }
    const run = (G, to) => { const e = R.buildEv(G.ev); for (; G.g < to; G.g++) { const x = R.frameEv(G.S, G.g, e); if (x) G.shines.push(G.g); } };
    const ccAfter = G => { const e = R.buildEv(G.ev); for (let i = 0; i < 400 && !G.S.cc; i++, G.g++) { const x = R.frameEv(G.S, G.g, e); if (x) G.shines.push(G.g); } return G.S.cc; };
    const coin = (G, a, bb) => { bb -= 6; if (bb <= a) return; T.zw.vis.push([a, bb]); for (const f of G.shines) if (f >= a && f <= bb) T.zw.taps.push(f); };
    const cloneG = G => ({ S: { s: G.S.s, nc: G.S.nc, inst: G.S.inst.map(I => ({ rm: I.rm, per: I.per, p: I.p.slice() })), extra: G.S.extra ? new Map(G.S.extra) : undefined }, g: G.g, ev: G.ev.slice(), shines: [] });
    const spread = (G, f) => { let v = 0; for (const [d, w] of [[-1, 0.25], [0, 0.5], [1, 0.25]]) if (f(cloneG(G), d)) v += w; return v; };
    const step = T.RT().findIndex(s => s.seq === 'nbhw' && s.jr === 1), setMode = m => { const e = document.getElementById('s-nbcc'); e.value = m; e.dispatchEvent(new Event('change')); };
    const qsOf = q => Array.from({ length: NQ }, (_, i) => (q + i - Math.floor(NQ / 2) + 48) % 48);
    const W = [1, 3, 5], res = { wait: W.map(() => ({ real: 0, claim: 0, none: 0 })), boxA: { real: 0, claim: 0, none: 0 }, n: 0 };
    for (let n = 0; n < N; n++) { const seed = (Math.imul(n + 5, 0x27d4eb2d) ^ 0x165667b1) >>> 0, q = rnd(48); res.n++;
      // wait it out
      W.forEach((w, k) => { setMode('wait'); const G = Game(seed, q); T.setStep(step); T.jrReset(); T.st.plan = null;
        if (!T.nbTrackerAt(seed, qsOf(q), performance.now() + 3600000, 0, 'nbhw')) { res.wait[k].none++; return; }
        run(G, L); coin(G, 100, L);
        const pl = T.jrPlanAt(L, 1.5, w, 'hwcc_gchw'); if (pl.none || pl.target == null) { res.wait[k].none++; return; }
        const Gf = pl.target; res.wait[k].claim += pl.p;
        res.wait[k].real += spread(G, (H, d) => { H.ev.push({ f: Gf + d, id: 'nb_gch' }, { f: Gf + d + K.none, id: 'nb_hwcc' }); const c = ccAfter(H); return !!(c && c.lucky); }); });
      // press A: his confirm at G1, the lock at L, the box A no earlier than L + 1.5 s
      { setMode('cancel'); const G = Game(seed, q); T.setStep(step); T.jrReset(); T.st.plan = null;
        if (!T.nbTrackerAt(seed, qsOf(q), performance.now() + 3600000, 0, 'nbhw')) { res.boxA.none++; continue; }
        run(G, G1); coin(G, 100, G1); G.ev.push({ f: G1, id: 'nb_gch' }); T.jrConfirmClock(1, G1); run(G, L);
        T.st.plan = null; const lo = Math.max(G1 + K.lo, L + 45), hi = G1 + K.hi;
        ev(`zwPlan('box', { lo: ${lo}, hi: ${hi}, h: ${G1 + 63} })`); const P0 = T.st.plan;
        if (!P0 || P0.zwAbs == null || P0.mix == null) { res.boxA.none++; continue; }
        const P = P0.zwAbs; res.boxA.claim += P0.mix.p;
        res.boxA.real += spread(G, (H, d) => { H.ev.push({ f: Math.min(G1 + K.none, P + d), id: 'nb_hwcc' }); const c = ccAfter(H); return !!(c && c.lucky); }); } }
    const f = a => ({ real: +(100 * a.real / res.n).toFixed(1), claim: +(100 * a.claim / res.n).toFixed(1), noPlan: a.none });
    return { n: res.n, L, G1, NQ, wait: W.map((w, k) => Object.assign({ W: w }, f(res.wait[k]))), boxA: f(res.boxA) };
  }, { N, L, G1, NQ });
  console.log(JSON.stringify(r), errs.slice(0, 2)); await b.close(); })();
