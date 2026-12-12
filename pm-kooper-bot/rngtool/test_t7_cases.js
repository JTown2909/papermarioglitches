/* The console T7 Power Bounces since FB2_UB_PB (v264), checked together (README "After v268"). For each: its T6 capture replayed on its carried
 * candidates and confirmed on its live read, then every lucky Fire Breath state's bounces at the T7 read frame + k (k -3..4); and the T6 capture
 * searched in full without the candidates (is the T6 seed right?). Prints the tables and checks what the README states:
 *  - 14:49 (4 bounces): the full search locks the live seed e2dd064d at 4x: the T6 seed was right;
 *  - no single frame offset k makes every outcome likely (FB2_UB_PB alone does not explain the 3 / 4 caps; v269 adds 15:43, the seed-watch
 *    fight: k -1 = no FB2_UB_PB scores over k 0);
 *  - 14:31's T6 capture does not lock when replayed (its stored pictures).
 * Diagnostic (slow, ~3 min): node test_t7_cases.js   (exit 77 when the logs are not on this machine) */
'use strict';
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const fs = require('fs'), U = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/';
const RUNS = [['12:34', '43668a23-pm-rng-log-2026-12-12_12-37-17.json', 6], ['12:39', 'c522a49f-pm-rng-log-2026-12-12_12-41-46.json', 6], ['13:33', '1d85ba8b-ChargeTime-v265-2026-12-12_13-36-29.json', 6],
  ['14:17', 'd422918c-ChargeTime-v266-2026-12-12_14-20-20.json', 7], ['14:31', '00342ec8-ChargeTime-v267-2026-12-12_14-34-09.json', 3], ['14:49', 'a3f7ed94-ChargeTime-v268-2026-12-12_14-51-39.json', 4], ['12-10', '4440b2c4-pm-rng-log-2026-12-10_16-17-40.json', 4], ['15:43', '9ded28f4-ChargeTime-v268-2026-12-12_15-43-31.json', 5]];
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; }; const OUT = {};
(async () => { if (RUNS.some(r => !fs.existsSync(U + r[1])) || !fs.existsSync(PAGE)) { console.log('(skipped: logs or page not on this machine)'); process.exit(77); }
  const { chromium } = require('playwright'), b = await chromium.launch();
  for (const [name, f, got] of RUNS) { const Lg = JSON.parse(fs.readFileSync(U + f, 'utf8')), E = Lg.events;
    const cap = Lg.chargeCaptures.find(c => c.prof === 'fb2'), cf = E.find(e => e.ev === 'fb2Confirm'), tr = E.filter(e => e.ev === 'chargeTrigger' && e.t < cf.t).pop(), pr = E.find(e => e.ev === 'press' && e.prof === 'fb2'), ps = E.filter(e => e.ev === 'pressShow' && /T7/.test(e.label)).pop(), lk = E.find(e => e.ev === 'fb2Lock'), atk = E.find(e => e.ev === 'fb2T6Attack');
    const q = await b.newPage(); q.on('pageerror', e => {}); await q.addInitScript(s => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); }, Lg.settings); await q.goto('file://' + PAGE);
    const r = await q.evaluate(async ({ cap, dt, c6, cT7 }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      const rr = await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { state: rr.state, best: rr.best };
      ev(`fb2Confirm(performance.now(), ${c6})`); ev('cancelBeeps()');
      return JSON.parse(ev(`(() => { const L = FB2.t7.states.filter(o => o.a.lucky && o.a.atk === 'fire'); const out = { seed: '${rr.best && rr.best.seed}', n: FB2.t7.states.length, lf: L.length, tab: {} }; const W = L.reduce((a, o) => a + o.w, 0);
        const base = Math.floor(${cT7}); for (let k = -3; k <= 4; k++) { const d = base + k, v = {}; for (const o of L) { const n = fb2PB(o.a.S, o.a.T + 1, d - (o.l || 0), o.h.ph); v[n] = (v[n] || 0) + o.w / W; } out.tab[k] = Object.fromEntries(Object.entries(v).map(([a, b]) => [a, +b.toFixed(2)])); } return JSON.stringify(out); })()`)); }, { cap, dt: cf.t - tr.t, c6: cf.c, cT7: ps.c });
    console.log(name, 'got', got, 'T7 c', ps.c, 'planned', ps.target, 'liveSeed', cap.result && cap.result.seed, JSON.stringify(r)); OUT[name] = { got, r };
    if (name === '14:49') { const c2 = Object.assign({}, cap); delete c2.cands; const f2 = await q.evaluate(async ({ c2 }) => { const T = window.__tot, ev = T.v111.ev; ev('chgReset()'); const rr = await ev('chgReplay')(c2, { t0: performance.now() - 5000 }); return { state: rr.state, best: rr.best }; }, { c2 }); OUT.full = f2; }
    await q.close(); }
  await b.close();
  ok(OUT.full && OUT.full.state === 'locked' && OUT.full.best.seed === 'e2dd064d' && OUT.full.best.ratio > 3, '14:49: the full search locks the live T6 seed e2dd064d (' + JSON.stringify(OUT.full && OUT.full.best) + ')');
  ok(OUT['14:31'] && OUT['14:31'].r.state === 'nolock', '14:31: the stored T6 capture does not lock when replayed');
  const ks = []; for (let k = -3; k <= 4; k++) { let ll = 0; for (const n of Object.keys(OUT)) { const o = OUT[n]; if (!o.r || !o.r.tab) continue; ll += Math.log(Math.max(0.01, o.r.tab[k][o.got] || 0)); } ks.push([k, +ll.toFixed(2)]); }
  const fit = ks.filter(([, ll]) => ll > -6); console.log('log-likelihood by k', JSON.stringify(ks));
  ok(!fit.length, 'no single offset k makes the six outcomes likely (best ' + Math.max(...ks.map(x => x[1])) + ')');
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); })();
