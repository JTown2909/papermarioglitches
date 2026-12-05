/* v249 (console 2026-12-05 17:56, Normal Boots Goombario phase 2: the route went a turn ahead, the runner stepped back by hand and the
 * real T3 read was dropped, T4's and T7's Super Charge reads did not lock, and the headline stayed "WAIT: reading the seed" for 40 s):
 * 1. the carried window (fb2_nbg_carry.js): 12.4-91 s windows hold every console lock-to-lock pair; none past 120 s;
 * 2. the 17:56 T4 / T7 reads searched on the window after the last lock lock their true seeds (3a641227, 1484 steps after T2's 55930523;
 *    55091615, 5090 after T4's) - both were no-locks live;
 * 3. after a no-lock on a Goombario turn the no-lock words stay (makePlan passes) and name Goombario and the turn, not Lakilester / T6;
 * 4. a step back by hand between Goombario Super Charge turns while a read is under way keeps the read;
 * 5. a Goombario hide that is not this turn's (late, no lock) starts the menu count over: the next hide is Mario's menu, the turn stays.
 * usage: node test_v249_nbg.js [PAGE] [LOG] (the 17:56 log; part 2 skipped without it) */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[3] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/82374895-pm-rng-log-2026-12-05_17-56-32.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const nbgSetup = `(() => { for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); } })()`;
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE); return p; };
  let p = await open();
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v248', 'page version v248+');
  // 1
  const W = JSON.parse(await ev('JSON.stringify([[12.42, 633], [13.47, 663], [15.03, 720], [14.22, 703], [27.63, 1648], [23.84, 1524], [31.83, 1484], [46.16, 2135], [82.34, 5090], [91.14, 5237]].map(([s, n]) => { const w = fb2NbgWin(s); return w && w[0] <= n && n <= w[1]; }).concat([fb2NbgWin(131.4) === null, fb2NbgWin(3) === null]))'));
  ok(W.every(Boolean), '1. the window holds all 10 console pairs, none past 120 s (' + JSON.stringify(W) + ')');
  // 2
  if (!fs.existsSync(LOG)) console.log('skip part 2: the 17:56 log is not on this machine');
  else {
    const D = JSON.parse(fs.readFileSync(LOG, 'utf8'));
    for (const [id, nbg, prev, sec, want] of [['001796511255636-tnabd8', 4, '55930523', 31.83, '3a641227'], ['001796511337987-n8j7mf', 7, '3a641227', 82.34, '55091615']]) {
      const cap = Object.assign({}, D.chargeCaptures.find(c => c.id === id)); await p.close(); p = await open();
      const r = await p.evaluate(async ([c, nbg, prev, sec, setup]) => {
        const T = window.__tot, ev = T.v111.ev; ev(setup);
        const L = T.RT(), j = L.findIndex(s => s.nbg === nbg); T.setStep(j - 1); T.setStep(j);
        const [lo, hi] = ev(`fb2NbgWin(${sec})`), cs = ev(`gapfCands(${parseInt(prev, 16) >>> 0}, [[${lo}, ${hi}]])`);
        const by = new Uint8Array(new Uint32Array(cs).buffer); let s = ''; for (let i = 0; i < by.length; i++) s += String.fromCharCode(by[i]); c.cands = btoa(s);
        window.__nbgCarryReplay = true; ev("CHG.state = 'idle'");
        const r = await T.chgReplay(c, { fb2: true }); const a = ev('CHG.res && CHG.res.top && CHG.res.top[0]');
        return { state: r.state, seed: a ? (a.seed >>> 0).toString(16).padStart(8, '0') : null, sc: a ? Math.round(a.sc) : null, n: cs.length };
      }, [cap, nbg, prev, sec, nbgSetup]);
      ok(r.state === 'locked' && r.seed === want, '2. T' + nbg + ' on the window after ' + prev + ' (' + r.n + ' seeds): ' + r.state + ' ' + r.seed + ' ' + r.sc + ' (want ' + want + ')');
    }
    await p.close(); p = await open();
  }
  // 3
  const r3 = await p.evaluate(async setup => {
    const T = window.__tot, ev = T.v111.ev; ev(setup);
    const L = T.RT(), j = L.findIndex(s => s.nbg === 4); T.setStep(j - 1); T.setStep(j);
    ev("CHG.state = 'nolock'"); const out = [];
    for (let k = 0; k < 4; k++) { ev('makePlan()'); out.push(ev('st.msg')); }
    return { out, head: document.getElementById('headline').textContent, n: ev("SLOG.filter(e => e.ev === 'fb2NoLockShown').length") };
  }, nbgSetup);
  ok(r3.out.every(m => /^No lock on T4 .*Goombario Headbonk/.test(m)), '3. the no-lock words stay over 4 passes, T4 and Goombario named (' + r3.out[3] + ')');
  ok(!/WAIT/.test(r3.head) && r3.n === 1, '3. the headline is not the wait (' + r3.head + '), logged once (' + r3.n + ')');
  // 4
  const r4 = await p.evaluate(async setup => {
    const T = window.__tot, ev = T.v111.ev; ev(setup);
    const L = T.RT(), j3 = L.findIndex(s => s.nbg === 3), j4 = L.findIndex(s => s.nbg === 4); T.setStep(j3); T.setStep(j4);
    ev("CHG.state = 'search'"); ev(`userStep(${j3})`);
    const a = { state: ev('CHG.state'), keep: ev('FB2.keepRead'), step: T.step(), j3, kept: ev("SLOG.some(e => e.ev === 'fb2ReadKept')") };
    ev("CHG.state = 'locked'"); T.setStep(j4); ev("CHG.state = 'locked'"); ev(`userStep(${j3})`); a.after = ev('CHG.state');
    return a; }, nbgSetup);
  ok(r4.state === 'search' && r4.keep === false && r4.step === r4.j3 && r4.kept, '4. a step back during a read keeps it (' + JSON.stringify(r4) + ')');
  ok(r4.after !== 'locked', '4. a step back with no read under way re-arms as before (' + r4.after + ')');
  // 5
  const r5 = await p.evaluate(async setup => {
    const T = window.__tot, ev = T.v111.ev; ev(setup);
    const L = T.RT(), j = L.findIndex(s => s.nbg === 2); T.setStep(j - 1); T.setStep(j);
    const now = performance.now();
    ev(`CHG.state = 'idle'; CHG.trig = { t: ${now} - 20000, fal: true }; FB2.nbgMenuSeen = true; FB2.pObs = null; FB2.box = null;`);
    ev(`fb2NbgHide(${now}, 2500)`); const late = ev("SLOG.some(e => e.ev === 'fb2NbgHideLate')"), seen = ev('FB2.nbgMenuSeen');
    ev(`CHG.trig = { t: ${now} - 3000, fal: true }`); ev(`fb2NbgHide(${now} + 500, 6000)`);
    return { late, seen, menu: ev("SLOG.some(e => e.ev === 'fb2NbgMenuHide')"), step: T.step(), j }; }, nbgSetup);
  ok(r5.late && r5.seen === false && r5.menu && r5.step === r5.j, '5. a late hide starts the count over; the next is Mario\'s menu, T2 stays (' + JSON.stringify(r5) + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
