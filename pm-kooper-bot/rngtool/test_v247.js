/* v247 (T1 reads: the 8 uploaded Final Bowser T1 Charge reads that no placement locked live, each's true seed found back from that
 * attempt's next lock): the Final Bowser phase 2 search runs a second stage-1 pass on tables that score the frames where the game holds
 * A's master alpha at 255 (kernel.c setHold, CHG_FB1_HOLD 192; the first pass's tables drop them), CHG_K_HOLD per effect, and its joint
 * best and A's own picks (CHG_HOLD_OWN_A) are scored when a re-read's first pass does not lock; after the first shift, the first
 * read's placement is read again with the held pass alone. Each read is replayed as live (the first read, the shift -1 re-read with the
 * held pass after it, then the held pass on the first placement) and must lock its true seed on the read listed. The captures are the runner's uploads
 * (too big for a fixture): a read whose log is not on this machine is skipped. usage: node test_v247.js [page] */
const { chromium } = require('playwright'), fs = require('fs');
let fails = 0, skipped = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const U = process.env.UPLOADS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
const READS = [     // [log, capture index, true seed (before A's base-angle draw), where it locks: 0 the first read, 1 the shift -1 re-read, 2 the held pass on the first placement]
  ['139f2ff2-pm-rng-log-1794669128310.json', 3, '1c403dbf', 1],
  ['6b0ea0f2-pm-rng-log-2026-11-18_17-35-35.json', 0, '380824d5', 0],     // v248: the first read (the held tables in its own scan; v247: the third)
  ['8cc2055f-pm-rng-log-1794343342044.json', 0, 'ec60ec34', 0],
  ['9c35f7c3-pm-rng-log-2026-11-15_14-51-41.json', 0, '681fb2fe', 1],
  ['a39b0c04-pm-rng-log-2026-11-26_12-26-46.json', 0, '5007d584', 1],
  ['ee4290fe-pm-rng-log-2026-11-26_10-16-01.json', 0, '29b7ee50', 0],
  ['feaebc22-pm-rng-log-2026-11-29_14-44-05.json', 1, '7835293f', 1],
  ['9715bd93-pm-rng-log-2026-12-05_10-26-16.json', 0, '71c9bd58', 0],
];
(async () => {
  const b = await chromium.launch();
  { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
    const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
    const r = JSON.parse(await E(`JSON.stringify({ hold: CHG_FB1_HOLD, prof: CHG_PROF.fb1.s1hold, others: Object.keys(CHG_PROF).filter(k => k !== 'fb1' && k !== 'fbp1' && CHG_PROF[k].s1hold), own: CHG_M2_OWN_A, k2: CHG_K_HOLD, own2: CHG_HOLD_OWN_A })`));
    ok(r.hold === 192 && r.prof === 192 && !r.others.length, 'stage-1 hold 192 on fb1 (and Phase 1\'s copy of it) only (' + JSON.stringify(r) + ')');
    ok(r.own === 256 && r.k2 === 4096 && r.own2 === 256, 'the second pass: K 4096, 256 own A picks (the first pass\'s 256 unchanged)');
    const k = await p.evaluate(async () => { const inst = await WebAssembly.instantiate(await WebAssembly.compile(Uint8Array.from(atob(window.__tot.v111.ev('CHG_WASM')), c => c.charCodeAt(0))), {}); return typeof inst.exports.setHold; });
    ok(k === 'function', 'the kernel exports setHold');
    ok(!errs.length, 'no page errors ' + errs.join(' | ')); await p.close(); }
  for (const [f, i, seed, alt] of READS) {
    const path = U + '/' + f; if (!fs.existsSync(path)) { console.log('skip ' + f + ' (not on this machine)'); skipped++; continue; }
    const cap = JSON.parse(fs.readFileSync(path, 'utf8')).chargeCaptures[i];
    const p = await b.newPage(); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
    const r = await p.evaluate(async ({ cap }) => {
      const T = window.__tot, ev = T.v111.ev; const e = document.getElementById('s-boots'); e.value = 'ultra'; e.dispatchEvent(new Event('change'));
      T.setStep(T.RT().findIndex(s => s.fb14 && s.chg === 'fb1')); ev("CHG.state = 'idle'");
      const rr = await T.chgReplay(cap, { fb1: true, maxAlts: 2 }); return { state: rr.state, seed: rr.best && rr.best.seed, ratio: rr.best && rr.best.ratio, alt: rr.alt, ms: rr.ms };
    }, { cap }).catch(e => ({ err: String(e).slice(0, 200) }));
    ok(r.state === 'locked' && r.seed === seed && r.alt === alt, f.slice(0, 8) + ' T1: ' + (r.err || r.state + ' ' + r.seed + ' (want ' + seed + ') ' + r.ratio + 'x on ' + ['the first read', 'the shift -1 re-read', 'the held pass on the first placement'][r.alt] + ', ' + r.ms + ' ms'));
    await p.close();
  }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok' + (skipped ? ' (' + skipped + ' skipped)' : '')); process.exit(fails ? 1 : 0);
})();
