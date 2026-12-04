/* v237 (console 2026-12-04 17:11, Normal Boots Goombario phase 2):
 * 1. T3 out of Danger (Mario on 10 after the Life Shroom): every frame 246-261 works; the window drawn is that whole run (it was ppPick's
 *    6 frames 253-258, and the box A on 252.79 was shown outside it though it worked), and the Press check row shows the box A;
 * 2. T4 (Mario on 3): no frame gives the Close Call (best ~18%) because Bowser mostly uses the Star Rod (71% at the runner's press, as on
 *    the video): the no-plan message says so;
 * 3. a reset while a read is still searching (T7's, killed by T8's entry) is logged (chargeAbandoned).
 * usage: node test_v237.js [PAGE] [LOG] (the 17:11 log; parts 1-2 skipped without it) */
'use strict';
const { chromium } = require('playwright'), fs = require('fs');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[3] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/728c49f0-pm-rng-log-2026-12-04_17-18-59.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SETUP = `
  const ev = T.v111.ev;
  for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); }
  const L = T.RT(); if (prev) T.setStep(L.findIndex(s => s.nbg === prev)); T.setStep(L.findIndex(s => s.nbg === nbg));
  ev('FB2HP5 = { v: ' + hp + ', d: ' + hp + ', run: 15, t5ko: ' + (hp === 10) + ', koT: performance.now(), vT: performance.now() + 1 };'); ev("CHG.state = 'idle'"); ev('window.gchStart = function () {}');`;
(async () => {
  const b = await chromium.launch(), errs = [];
  const page = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE); return p; };
  let p = await page();
  ok(await p.evaluate(() => window.__tot.v111.ev('VERSION')) >= 'v237', 'page version v237+');
  // 3
  const r3 = await p.evaluate(() => { const ev = window.__tot.v111.ev; ev("CHG.state = 'search'; CHG.trig = { t: performance.now() - 3000 }"); const n0 = ev('SLOG.length'); ev("chgReset('test')"); return ev(`JSON.stringify(SLOG.slice(${n0}).filter(e => e.ev === 'chargeAbandoned'))`); });
  const A = JSON.parse(r3); ok(A.length === 1 && A[0].state === 'search' && A[0].why === 'test' && A[0].afterMs >= 2900, '3. a reset during a search is logged (' + r3 + ')');
  await p.close();
  const caps = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures : null;
  if (!caps) console.log('skip parts 1-2: the 17:11 log is not on this machine');
  else {
    p = await page();
    const r1 = await p.evaluate(async ({ c, setup }) => {
      const T = window.__tot, ev = T.v111.ev; new Function('T', 'hp', 'nbg', 'prev', setup)(T, 10, 3, 2);
      const rr = await T.chgReplay(c, { fb2: true, t0: performance.now() }); if (rr.state !== 'locked') return { state: rr.state };
      ev('fb2BoxOpen(performance.now(), 125.17)'); for (let i = 0; i < 100 && ev('FB2.box && FB2.box.prep'); i++) await new Promise(r => setTimeout(r, 50));
      const k = ev('FB2.plan && FB2.plan.k'); if (k == null) return { state: rr.state, plan: ev('JSON.stringify(FB2.plan)') };
      const w = JSON.parse(ev('JSON.stringify(st.plan.w)')), A = k - 3.21;
      ev(`fb2BoxBack(CHG.trig.t + (${A} + (typeof NB_BACK_H !== 'undefined' ? NB_BACK_H : 6) - 16) * fb2Rate(), 'bar')`); ev('showPresses()');
      return { state: rr.state, k, w, A, works: ev('st.pressShow && st.pressShow.works'), msg: document.getElementById('press-msg').innerText };
    }, { c: caps[3], setup: SETUP });
    console.log('     ' + JSON.stringify(r1).slice(0, 600));
    ok(r1.state === 'locked' && r1.k != null && r1.w.start <= 247 && r1.w.end >= 260 && r1.w.start <= r1.k && r1.k <= r1.w.end, '1. T3 out of Danger: the window drawn is the whole working run (' + JSON.stringify(r1.w) + ', aimed ' + r1.k + ')');
    ok(r1.works && /inside/.test(r1.msg || '') && /early/.test(r1.msg || ''), '1. the box A ' + (r1.A != null ? r1.A.toFixed(2) : '') + ' is shown working, inside, in the Press check row');
    await p.close(); p = await page();
    const r2 = await p.evaluate(async ({ c, setup }) => {
      const T = window.__tot, ev = T.v111.ev; new Function('T', 'hp', 'nbg', 'prev', setup)(T, 3, 4, 3);
      const rr = await T.chgReplay(c, { fb2: true }); if (rr.state !== 'locked') return { state: rr.state };
      const q = {}; for (const k of [100, 252, 400]) q[k] = JSON.parse(ev(`JSON.stringify(fb2PlanP(${k}))`) || 'null');
      return { state: rr.state, q };
    }, { c: caps[4], setup: SETUP });
    console.log('     ' + JSON.stringify(r2).slice(0, 700));
    const qs = r2.q ? Object.values(r2.q) : [];
    ok(r2.state === 'locked' && qs.length && qs.every(q => q && q.none && /Bowser mostly does not attack this turn \(his Star Rod power-up \d+%/.test(q.none)), '2. T4 on 3 HP: no plan, and the message says Bowser mostly does not attack (' + (qs[0] && qs[0].none) + ')');
    await p.close();
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
})();
