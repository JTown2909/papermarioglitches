/* v249 (README v249): Final Bowser T7's Power Bounce after the console logs of 12-05 17:38 and 10:26 (both 3 bounces).
 * 1. A bolt whose capture dropped frames is scored at each picture's own frame (dk): a bolt drawn on pictures 0, 2, 3 reads its
 *    lifetime and value (without dk: the wrong lifetime, cost 8 against 0.6).
 * 2. 17:38: the T7 look-ahead (ppPick never looked past W when given the 6-bounce shares) moves the 1-frame 915 (50% with the
 *    spread) to a window later where every state gives 6+ (75%); the Phase 2 onsets' timing (fbbTiming) puts the phases that
 *    Phase 1's bolts imply on top.
 * 3. 10:26: without the onsets the states disagree (perfect press under FB2_T7_SURE): held ('unsure'), not beeped; with them, a
 *    later frame at 60%+ with the spread (was 578 at 38%).
 * usage: node test_v249_t7.js [PAGE=...] [LOGS=uploads dir] */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOGS = process.env.LOGS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  // ---- 1. gaps
  { const C = require('./charge_live/fbbolt_core.js');
    const draw = (ty, u, L) => { const { P, ok } = C.fbbLine(ty, u, L), m = new Uint8Array(640 * 480);
      for (let j = 0; j < 11; j++) { if (!ok[j]) continue; const ax = P[2 * j], ay = P[2 * j + 1], bx = P[2 * j + 2], by = P[2 * j + 3], n = Math.ceil(Math.hypot(bx - ax, by - ay)) + 1;
        for (let t = 0; t <= n; t++) for (let dx = -1; dx <= 1; dx++) { const x = Math.round(ax + (bx - ax) * t / n) + dx, y = Math.round(ay + (by - ay) * t / n); if (x >= 0 && y >= 60 && x < 640 && y < 480) m[y * 640 + x] = 1; } } return m; };
    const mk = gaps => [0, 2, 3].map(dk => { const o = C.fbbObs(draw(2, 100, 3 + dk), 640, 480, [0, 60, 640, 480]); if (gaps) o.dk = dk; return o; });
    const R = {}; for (const g of [true, false]) C.fbbScore(mk(g), [1, 2, 3, 4], T => { R[g] = C.fbbBest(T); });
    ok(R.true && R.true.type === 2 && R.true.u === 100 && R.true.L0 === 3 && R.true.c < 2 && R.false.c > 4, '1. a bolt on pictures 0, 2, 3 read at its frames: ' + JSON.stringify(R)); }
  if (!fs.existsSync(PAGE)) { console.log('(2-3 skipped: no page at ' + PAGE + ')'); console.log(fails ? fails + ' FAILED' : 'all ok'); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const run = async (LOG, TR, CREAD, TPLAN, onsets) => {
    const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), E = Lg.events, cap = Lg.chargeCaptures.filter(c => c.prof === 'fb2' && c.stepT === 'Final Bowser T6').pop();
    const taps = E.filter(e => e.ev === 'shine' && e.at > TR && e.at < TPLAN).map(e => e.at), ON = onsets ? E.filter(e => e.ev === 'boltOnset' && e.clk === 'fb2').map(e => [e.kind, e.F]) : [];
    const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, { prof: 'endgame', off: '-4.5', vlag: '50', zwedge: '0.4', zwwin: '1', fb2t5: 'any', lead: '1.5' });
    await p.goto('file://' + PAGE);
    const r = await p.evaluate(async ({ cap, TR, CREAD, TPLAN, taps, ON }) => {
      const T = window.__tot, X = window.__fb2, FB2 = X.FB2, out = {};
      T.setStep(T.RT().findIndex(s => s.turn === 'fb2_k'));
      const t0 = performance.now() - 3000, rel = t => t0 + (t - TR);
      await T.chgReplay(cap, { t0, fb2: true }); if (!FB2.on) return out;
      FB2.pObs = CREAD; X.setP(CREAD); X.v108.outcome('dodge', { test: true }); FB2.t7.outT = t0;     /* (as test_v108: the coin counts from here) */
      FB2.taps = taps.map(t => X.pic(rel(t)) - 4.8); FB2.vis = []; FB2.visFrom = null;
      const c = X.pic(rel(TPLAN) + 50), pick = pl => pl && { d: pl.d, p7: +pl.p7.toFixed(3), pp7: +pl.pp7.toFixed(3), none: pl.none || null };
      window.__noT7Later = true; out.old = pick(X.planT7At(c)); window.__noT7Later = false;
      for (const [kind, F] of ON) if (F + 1 < c) window.__fbbV249.timing(kind, F + 1);
      window.__t7WaitTest = true; out.now = pick(X.planT7At(c)); window.__t7WaitTest = false;
      const S = X.v108.prune(c), tot = S.reduce((a, o) => a + o.w, 0), fam = {}; for (const o of S) { const k = o.h.ph.join('/'); fam[k] = (fam[k] || 0) + o.w / tot; }
      out.top = Object.entries(fam).sort((x, y) => y[1] - x[1])[0]; out.top[1] = +out.top[1].toFixed(3);
      return out; }, { cap, TR, CREAD, TPLAN, taps, ON });
    await p.close(); return r; };
  const L1738 = path.join(LOGS, 'ca772f21-pm-rng-log-2026-12-05_17-38-09.json'), L1026 = path.join(LOGS, '9715bd93-pm-rng-log-2026-12-05_10-26-16.json');
  if (!fs.existsSync(L1738)) console.log('(2 skipped: no log ' + L1738 + ')');
  else { const r = await run(L1738, 169044, 258.3, 196792, true); console.log('   17:38 ' + JSON.stringify(r));
    ok(r.old && r.old.d === 915 && r.old.p7 < 0.55, '2. 17:38 as v248: the 1-frame 915 (' + JSON.stringify(r.old) + ')');
    ok(r.now && !r.now.none && r.now.d > 1000 && r.now.p7 >= 0.65 && r.now.pp7 >= 0.95, /* press_spread.js: 0.70 with the learned spread, 0.75 with PRESS_ERR */ '2. the look-ahead: a later frame every state gives 6+ (' + JSON.stringify(r.now) + ')');
    ok(r.top && r.top[0] === '1/71' && r.top[1] > 0.5, '2. the onsets\' timing: the phases Phase 1 implies (1/71) on top ' + JSON.stringify(r.top)); }
  if (!fs.existsSync(L1026)) console.log('(3 skipped: no log ' + L1026 + ')');
  else { const a = await run(L1026, 167477, 264.68, 184012, false), c = await run(L1026, 167477, 264.68, 184012, true); console.log('   10:26 ' + JSON.stringify({ a, c }));
    ok(a.now && a.now.none === 'unsure', '3. 10:26 without the onsets: held while the states disagree (' + JSON.stringify(a.now) + ')');
    ok(c.now && !c.now.none && c.now.p7 >= 0.6 && c.old.p7 < 0.45, '3. with them: ' + JSON.stringify(c.now) + ' (was ' + JSON.stringify(c.old) + ')'); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok');
})();
