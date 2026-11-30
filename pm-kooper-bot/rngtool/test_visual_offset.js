// At the moment the beep plays (tPress), where is the now-line relative to the gold middle line? For voff = off it must coincide.
const { chromium } = require('playwright');
let fails = 0;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 1300 } }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const PG = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html', url = /^\w+:/.test(PG) ? PG : 'file://' + PG;
  for (const [off, voff] of [[-6, -6], [-6, 0], [-6, -12]]) {
    await p.goto(url); await p.evaluate(([o, v]) => { localStorage.setItem('tot-settings', JSON.stringify({ off: String(o), voff: String(v), zoom: '1.5' })); }, [off, voff]); await p.goto(url);
    const r = await p.evaluate(async () => {
      const T = window.__tot, R = T.R; let s = 0x2468ace0, f = 0; const taps = []; const now = performance.now();
      while (taps.length < 20) { s = R.adv(s); const sh = s >= R.SHINE_MIN; if (sh) taps.push(f); for (let i = 0; i < (sh ? 48 : 24); i++) s = R.adv(s); f += sh ? 48 : 24; }
      const end = taps[taps.length - 1]; T.st.segs[0].taps = taps.map(x => now - (end - x) * R.FRAME_MS + 6 * R.FRAME_MS + 200); T.find();
      while (!T.st.lock) await new Promise(r => setTimeout(r, 100));
      T.setStep(T.RT().findIndex(x => x.prof === 'timeout')); T.makePlan(); const P = T.st.plan;
      while (performance.now() < P.tPress - 20) await new Promise(r => requestAnimationFrame(r));
      while (performance.now() < P.tPress) await new Promise(r => setTimeout(r, 1));
      await new Promise(r => requestAnimationFrame(r));
      const N = T.V.stripNow, M = T.V.stripAim; return { diff: N && M ? (N.x - M.x) / N.cw : null };
    });
    const want = off - voff, ok = r.diff != null && Math.abs(r.diff - want) <= 1; if (!ok) fails++;
    console.log((ok ? 'ok  ' : 'FAIL') + ' beep offset', off, 'visual offset', voff, '-> at the beep, now-line minus aim =', r.diff == null ? 'none' : r.diff.toFixed(2), 'frames (want', want + ')');
  }
  if (errs.length) fails++; console.log('errors', errs); await b.close(); console.log(fails ? 'FAIL ' + fails : 'PASS'); process.exit(fails ? 1 : 0);
})();
