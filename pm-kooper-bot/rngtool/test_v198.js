/* v198 (console 11-29 18:04: the clip's input display put the A 214 / 224 / 213 ms after the planned beep on T2 / T3 / T4, but the page
 * stamped T2's and T3's closes 84 ms late / early and read "3 frames late" / "2 early"): a target screen's close seen across a gap of more than
 * ~2 pictures, or on a backup-feed picture, is an uncertain read (pressReadUncertain) and stays out of the press corrections (leverAdd and the
 * global presses); the backup feed's clock rebases on the window's smallest delay. usage: PAGE=... node test_v198.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  ok(await E('VERSION') >= 'v198', 'page version v198+');
  const r = JSON.parse(await E(`(() => { const out = {};
    V.onAt = 1000; V.onSrc = 'vfc'; V.curSrc = 'vfc'; closeTimingNote(1017); out.clean = pressUncertain();
    const n0 = leverList('fb14').length; leverAdd('fb14', 0.2); out.added = leverList('fb14').length !== n0 || leverList('fb14').slice(-1)[0] === 0.2;
    V.onAt = 2000; V.onSrc = 'vfc'; V.curSrc = 'vfc'; closeTimingNote(2120); out.gap = pressUncertain();
    const L0 = JSON.stringify(leverList('fb14')); leverAdd('fb14', 2.86); out.skipped = JSON.stringify(leverList('fb14')) === L0;
    V.onAt = 3000; V.onSrc = 'vfc'; V.curSrc = 'bg'; closeTimingNote(3017); out.bg = pressUncertain();
    out.logged = SLOG.filter(e => e.ev === 'pressReadUncertain').length; out.skipLog = SLOG.filter(e => e.ev === 'pressBiasSkipped').length;
    // the backup feed's clock: a stall at the 30 s rebase does not move it
    V.bgOff = null; V.bgWin = null; V.bgOffT = 0; const base = 100000; bgTime(base * 1000 - 20000, base); const off1 = V.bgOff;
    V.bgOffT = base - 31000; bgTime((base + 100) * 1000 - 20000 * 1000 / 1000, base + 100 + 300); out.offKept = Math.abs(V.bgOff - off1) < 1;
    return JSON.stringify(out); })()`));
  console.log('     ' + JSON.stringify(r));
  ok(!r.clean && r.added, 'a close seen on the next picture is a clean read and counts');
  ok(r.gap && r.skipped, 'a close across a 120 ms gap is uncertain and left out of the press correction');
  ok(r.bg, 'a close seen on a backup-feed picture is uncertain');
  ok(r.logged >= 2 && r.skipLog >= 1, 'logged (pressReadUncertain, pressBiasSkipped)');
  ok(r.offKept, "the backup feed's 30 s rebase keeps the window's smallest delay, not a stall's");
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
