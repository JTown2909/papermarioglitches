/* v226 (console 2026-12-03 15:15, Normal Boots Goombario: Hallway T4's lock kept the Charge reader 'locked' through Phase 1's holding step
 * and phase 2 T2: no Super Charge trigger until the route was stepped by hand to T3): on a Normal Boots Final Bowser step an earlier
 * fight's lock is reset and the reader arms on the next bar hide; a Final Bowser lock there stays. usage: PAGE=... node test_v226.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'normal', duproute: 'charge', jrroute: 'pl', fbnbroute: 'goomba' })); } catch (e) {} });
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v226', 'page version v226+');
  const run = (find, prof) => E(`(() => { const T = window.__tot, R = T.RT(), i = R.findIndex(${find}); T.setStep(i); CHG.state = 'locked'; CHG.prof = CHG_PROF.${prof};
    const n0 = SLOG.length; chgFrame(performance.now(), true);
    return JSON.stringify({ i, state: CHG.state, step: T.step(), ev: SLOG.slice(n0).filter(e => e.ev === 'chargeRearmAfterHallway').map(e => e.prof) }); })()`).then(JSON.parse);
  const a = await run('s => s.fbnbP1', 'nbhw');
  ok(a.i >= 0 && a.state === 'idle' && a.ev[0] === 'nbhw', "Phase 1's holding step: the Hallway's lock is reset (" + JSON.stringify(a) + ')');
  const b2 = await run('s => s.nbg === 2', 'nbhw');
  ok(b2.i >= 0 && b2.state === 'idle', 'phase 2 T2 step: the Hallway lock is reset (' + JSON.stringify(b2) + ')');
  const c = await run('s => s.nbg === 3', 'fb2');
  ok(c.state === 'locked' && !c.ev.length, "phase 2 T3: Final Bowser's own lock stays (" + JSON.stringify(c) + ')');
  const d = await run("s => s.chg === 'nbhw' || /^Hallway Bowser T4/.test(s.t)", 'nbhw');
  ok(d.state === 'locked', 'a Hallway step: its lock stays (' + JSON.stringify(d) + ')');
  // the armed reader triggers on the Charge's burst on Phase 1's holding step (bar hidden, then a brightness rise)
  const e = JSON.parse(await E(`(() => { const T = window.__tot, R = T.RT(), i = R.findIndex(s => s.fbnbP1); T.setStep(i); CHG.state = 'locked'; CHG.prof = CHG_PROF.nbhw;
    let t = performance.now(); chgFrame(t, true); V.hudGone = t + 17; V.hudWasUp = 2000; chgFrame(t + 17, false);
    return JSON.stringify({ state: CHG.state, armP: CHG.armP && CHG.armP.id }); })()`));
  ok(e.state === 'armed' && e.armP === 'fb2', "after the reset a real bar hide arms the reader with Final Bowser's profile (" + JSON.stringify(e) + ')');
  // the Boots setting: two rows with a check, Normal Boots on top, Ultra Boots the default; a click switches the route
  const bp = await p.evaluate(() => { localStorage.removeItem('tot-settings'); const sel = document.getElementById('s-boots'); sel.value = 'ultra'; sel.dispatchEvent(new Event('change'));
    const rows = () => [...document.querySelectorAll('.bootspick [data-boots]')].map(x => x.dataset.boots + ':' + x.getAttribute('aria-checked'));
    const a = rows(), hidden = sel.hidden; document.querySelector('.bootspick [data-boots="normal"]').click();
    const b = { rows: rows(), v: sel.value, nb: window.__tot.RT().every(s => s.nb) }; document.querySelector('.bootspick [data-boots="ultra"]').click();
    return { a, hidden, b, c: rows(), v2: sel.value }; });
  ok(bp.a.join() === 'normal:false,ultra:true' && bp.hidden, 'Boots rows: Normal Boots on top, Ultra Boots checked, no dropdown (' + JSON.stringify(bp.a) + ')');
  ok(bp.b.v === 'normal' && bp.b.nb && bp.b.rows.join() === 'normal:true,ultra:false', 'clicking Normal Boots checks it and switches the route');
  ok(bp.v2 === 'ultra' && bp.c.join() === 'normal:false,ultra:true', 'clicking Ultra Boots switches back');
  // the close hold (Final Bowser T6, the stage lightning through Lakilester's box 4 frames before its real close): a dip that comes back is
  // no close; the real close 4 frames later counts with its own time; a Hallway close is not held
  const ch = JSON.parse(await E(`(() => { const T = window.__tot, R = T.RT(); localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'ultra' }));
    const sel = document.getElementById('s-boots'); sel.value = 'ultra'; sel.dispatchEvent(new Event('change'));
    const i = T.RT().findIndex(s => s.turn === 'fb2_k'); T.setStep(i); const got = []; const cp = checkPress; checkPress = t => got.push(Math.round(t));
    const t0 = 1e6, F = 1000 / 30; V.onFor = 3000; V.closeCand = null;
    T.closeStart(t0); for (let k = 1; k <= 2; k++) T.closeHoldTick(t0 + k * F / 2, false); T.closeHoldTick(t0 + 3 * F / 2, true);
    const dip = { got: got.slice(), cand: !!V.closeCand, onFor: Math.round(V.onFor) };
    const t1 = t0 + 4 * F; T.closeStart(t1); for (let k = 1; k <= 8; k++) T.closeHoldTick(t1 + k * F / 2, false);
    const real = got.slice(); const hw = T.RT().findIndex(s => s.turn === 'hw_to'); T.setStep(hw >= 0 ? hw : 0); got.length = 0; T.closeStart(2e6); const hwNow = got.slice();
    checkPress = cp; return JSON.stringify({ i, dip, real, t1: Math.round(t1), hwNow, dips: SLOG.filter(e => e.ev === 'closeDip').length }); })()`));
  ok(ch.i >= 0 && !ch.dip.got.length && !ch.dip.cand && ch.dip.onFor >= 3000 && ch.dips >= 1, 'T6: a dip back on within the hold is no close (' + JSON.stringify(ch.dip) + ')');
  ok(ch.real.length === 1 && ch.real[0] === ch.t1, 'T6: the real close counts once, at its own first frame (' + JSON.stringify(ch.real) + ' vs ' + ch.t1 + ')');
  ok(ch.hwNow.length === 1, 'a Hallway close is not held (' + JSON.stringify(ch.hwNow) + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
