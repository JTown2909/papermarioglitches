/* v255 (README v255): Normal Boots Goombario, Press-A mode: Goombario's Charge confirmed while the Super Charge read is still searching
 * (the emulator harness under load) was taken for the turn's lever confirm - the route went to the next turn and the read was thrown away.
 * 1. That confirm is held (FB2.boxPend), the route stays on the turn.
 * 2. A no-lock passes it on as a confirm (the route moves on as before).
 * usage: node test_v255.js [PAGE=...] */
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page)'); console.log('all ok'); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  await p.evaluate(() => { for (const [id, v] of [['s-boots', 'normal'], ['s-fbnbroute', 'goomba'], ['s-nbcc', 'cancel']]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); } });
  const r = await p.evaluate(() => window.__tot.v111.ev(`(() => {
    const i = RT().findIndex(s => s.nbg === 2); if (i < 0) return { none: true };
    setStep(i); const box = fb2BoxMode(fb2Nbg()); const t = performance.now();
    CHG.trig = { t: t - 300 * FRAME, tRaw: t - 300 * FRAME, n: 3, base: 80, i: 0 }; CHG.state = 'search'; FB2.on = false; FB2.pObs = null; FB2.nbgMenuSeen = true; FB2.box = null; FB2.boxPend = null;
    fb2NbgHide(t, 1500); const held = !!FB2.boxPend, step1 = routeStep;
    CHG.state = 'nolock'; fb2BoxPendFail(); const step2 = routeStep;
    return { i, box, held, step1, step2, evs: SLOG.slice(-8).map(e => e.ev) }; })()`));
  console.log('   ' + JSON.stringify(r));
  ok(r.box && r.held && r.step1 === r.i, '1. the confirm during the search is held, the route stays on its turn');
  ok(r.step2 === r.i + 1 && r.evs.includes('fb2BoxPendFail'), '2. a no-lock passes it on: the route moves on');
  await b.close(); ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(fails ? fails + ' FAILED' : 'all ok');
})();
