/* v252 (console 12-06 14:20 Hallway T1: a lock only on the 5th placement, 7.5 s after the rays; over the 24 uploaded Normal Boots Hallway
 * reads 15 first placements failed, 14 the same way: a skip put at game frame 8): the Normal Boots Hallway profile (nbhw) has its own burst
 * curve, CHG_BRIGHT_NBHW (Goombario out: 2-3 levels above CHG_BRIGHT on frames 7-19). Checks the profile tables, then replays the 14:20 reads
 * (skipped when the runner's log is not on this machine): each must lock its live seed on the first placement, and the old curve must not.
 * usage: node test_v252.js [page] */
const { chromium } = require('playwright'), fs = require('fs');
let fails = 0, skipped = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = process.env.UPLOADS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
const LOG = U + '/7d87c676-pm-rng-log-2026-12-06_14-20-46.json';
const READS = [[5, 'f6858948'], [6, '917ee81a']];     // [capture index, the live lock's seed] (T1: the 5th placement live; T4: the 2nd)
(async () => {
  const b = await chromium.launch();
  { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    const r = await p.evaluate(() => { const ev = window.__tot.v111.ev; return JSON.parse(ev(`JSON.stringify({ nb: CHG_PROF.nbhw.bright() === CHG_BRIGHT_NBHW, hw: CHG_PROF.hw.bright() === CHG_BRIGHT, n: CHG_BRIGHT_NBHW.length, n0: CHG_BRIGHT.length, f8: CHG_BRIGHT_NBHW[5], o8: CHG_BRIGHT[5] })`)); });
    ok(r.nb && r.hw, 'nbhw reads CHG_BRIGHT_NBHW, hw (Ultra Boots) keeps CHG_BRIGHT (' + JSON.stringify(r) + ')');
    ok(r.n === r.n0 && r.f8 > r.o8 + 2, 'the same frames (3..45), frame 8 brighter by 2+ levels');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close(); }
  if (!fs.existsSync(LOG)) { console.log('skip the 14:20 replays (log not on this machine)'); skipped++; }
  else { const L = JSON.parse(fs.readFileSync(LOG, 'utf8'));
    for (const [i, seed] of READS) for (const old of [false, true]) {
      const p = await b.newPage(); await p.addInitScript(o => { localStorage.clear(); if (o) window.__nbhwOldBright = true; }, old); await p.goto('file://' + PAGE);
      const r = await p.evaluate(async c => { const rr = await window.__tot.chgReplay(c, { maxAlts: 6 }); return { s: rr.state, seed: rr.best && rr.best.seed, alt: rr.alt, ratio: rr.best && rr.best.ratio }; }, L.chargeCaptures[i]).catch(e => ({ err: String(e).slice(0, 120) }));
      if (!old) ok(r.s === 'locked' && r.seed === seed && r.alt === 0, '14:20 capture ' + i + ': ' + JSON.stringify(r) + ' (want ' + seed + ' on the first placement)');
      else ok(r.alt > 0, '14:20 capture ' + i + ' with the old curve needs a re-read (' + JSON.stringify(r) + ')');
      await p.close(); } }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok' + (skipped ? ' (' + skipped + ' skipped)' : '')); process.exit(fails ? 1 : 0);
})();
