/* v251 (log 12-06 13:59, Phase 2 T1 after a failed Phase 1 T2 and a skipped Twink: Phase 1's gap-history window missed in 5.5 s - the gap
 * was 13114 steps over 127.6 s, 5852 off the history's rate - and the full search locked 4.9 s after it, 12.3 s after the Charge, past
 * Cloud Nine's message window: no T1 beep). When Phase 1's lock is under FBH_TWINK_S (180 s) old - Twink skipped - the full search goes first
 * (the history pass, then the whole window, after it if it does not lock); with Twink fought the v195 order stays. Checks: (1) each Phase 2 T1
 * read on Phase 1's stream since v195 locks its seed, and the 13:59 read locks with no history pass, sooner than the v195 order (histFirst);
 * (2) the reads with Twink fought keep the history pass first; (3) the look-ahead T7 plan says it waits (the header). The captures are the runner's uploads: a log not on this machine is skipped. usage: node test_v251.js [page] */
const { chromium } = require('playwright'), fs = require('fs');
let fails = 0, skipped = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = process.env.UPLOADS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
const READS = [     // [log, true seed, histSec (the Charge's time since Phase 1's lock), whether the v195 history pass missed live]
  ['b163082d-pm-rng-log-2026-12-06_13-59-47.json', '8321c4af', 115.37, true],
  ['e4d0984c-pm-rng-log-2026-11-29_18-17-41.json', 'cf5286d4', 219.91, false],     // Twink fought: the history pass first (it misses, the full search locks)
  ['d489a2d7-pm-rng-log-2026-11-30_15-12-46.json', 'ed4b243a', 225.2, false],
  ['db962d71-pm-rng-log-2026-12-01_17-14-44.json', '2f3b6e45', 228.9, false],
  ['b06db6d6-pm-rng-log-2026-12-03_15-49-00.json', '10cc0df7', 228.78, false],     // the full search misses here: the history pass after it locks
];
const replay = async (b, cap, o) => { const p = await b.newPage(); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const r = await p.evaluate(async ([cap, o]) => { const T = window.__tot, ev = T.v111.ev; const e = document.getElementById('s-boots'); e.value = 'ultra'; e.dispatchEvent(new Event('change'));
    T.setStep(T.RT().findIndex(s => s.fb14 && s.chg === 'fb1')); ev("CHG.state = 'idle'");
    const t0 = performance.now(), r = await T.chgReplay(cap, o), s = r.info && r.info.stream;
    return { state: r.state, seed: r.best && r.best.seed, ms: Math.round(performance.now() - t0), histOnly: !!(s && s.histOnly), hist: !!(s && s.histWin && s.histWin.locked), stream: !!s }; }, [cap, o]).catch(e => ({ err: String(e).slice(0, 200) }));
  await p.close(); return r; };
(async () => {
  const b = await chromium.launch();
  { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    const r = await p.evaluate(() => { const T = window.__tot, ev = T.v111.ev, st = T.v106.st();
      st.msg = null; st.lock = null; st.plan = { tMade: performance.now(), w: { start: 939, end: 941, length: 3 }, target: 940, tPress: performance.now() + 11800, prof: 'fb2', later: { waitS: 11.8, pFrom: 0.41 }, mix: { p: 0.91, pp: 0.97, win: 3, doubt: 0, groups: 124, zw: true } };
      try { ev('render()'); } catch (e) {} const h = document.getElementById('headline').textContent; st.plan.later = null; try { ev('render()'); } catch (e) {} const h2 = document.getElementById('headline').textContent; st.plan = null; return { h, h2, v: T.VERSION }; });
    ok(/better window about 12 s on/.test(r.h) && /41%/.test(r.h) && !/better window/.test(r.h2), 'the look-ahead T7 plan\'s header says it waits (' + r.h + ')');
    ok(+String(r.v).slice(1) >= 251, 'VERSION v251 or later (' + r.v + ')');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close(); }     // (render's strip needs a whole plan: its throw on this stub is caught; the headline is set before it)
  for (const [f, seed, histSec, missed] of READS) {
    const path = U + '/' + f; if (!fs.existsSync(path)) { console.log('skip ' + f + ' (not on this machine)'); skipped++; continue; }
    const d = JSON.parse(fs.readFileSync(path, 'utf8')), ev = d.events, i = ev.findIndex(e => e.ev === 'chargeStream' && (e.histOnly || e.histWin)), s = ev[i];
    const kept = ev.slice(i, i + 60).find(e => e.ev === 'chargeReadKept'), cap = d.chargeCaptures.find(c => c.id === kept.id), tsec = parseInt(kept.id.slice(0, 15), 10) / 1000;
    const o = { maxAlts: 2, fb1: true, stream: s.from, streamHi: s.hi, streamHow: 'p1', hist: d.more.fbGaps.filter(g => g[2] < tsec - 5).map(g => [g[0], g[1]]), histSec, lateStream: true };
    const n = await replay(b, cap, o);
    ok(n.state === 'locked' && n.seed === seed, f.slice(0, 8) + ': the v251 order locks ' + seed + ' ' + JSON.stringify(n));
    if (missed) { const h = await replay(b, cap, Object.assign({ histFirst: true }, o));
      ok(!n.stream && h.histOnly && h.seed === seed && n.ms < h.ms, f.slice(0, 8) + ': no history pass first, sooner than the v195 order (' + JSON.stringify(h) + ')'); }
    else ok(n.stream, f.slice(0, 8) + ': Twink fought (' + histSec + ' s): the history pass stays first');
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok' + (skipped ? ' (' + skipped + ' skipped)' : '')); process.exit(fails ? 1 : 0);
})();
