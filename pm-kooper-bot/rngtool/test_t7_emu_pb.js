/* The page's T7 Power Bounce model (fb2_live.js fb2PB) against the emulator on the runner's route (README "After v268, emulator"):
 * fixtures/t7_emu_pb.json holds 12 Power Bounces from fb2_route/t7trace.py (T6 Super Charge, Lakilester's Do Nothing, Bowser's Fire Breath
 * dodged or a hit and the Life Shroom, the T7 target A 0-700 frames after the menu): the state at the T7 base frame, the next coin, the
 * lightning phases fitted to the logged bolts, the build's first-hit damage (13) and the emulator's bounces. Every one must match.
 * usage: node test_t7_emu_pb.js   (PAGE=... for another build) */
'use strict';
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 't7_emu_pb.json'), 'utf8'));
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const { chromium } = require('playwright'), b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(({ rows, dmg0 }) => { const ev = window.__tot.v111.ev;
    window.__fb2Override = { dmg0: () => dmg0, hp: () => 80, active: () => true, standDown: () => false, win: () => 1, auto() {}, dist() {}, shown() {} };
    const out = rows.map(x => { window.__x = x; return ev('fb2PB({ s: window.__x.s0 >>> 0, nc: window.__x.nc }, window.__x.f0, window.__x.d, window.__x.ph[0])'); }); window.__fb2Override = undefined; return out; }, FX);
  let fails = 0; FX.rows.forEach((x, i) => { const ok = r[i] === x.bounces; if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + x.seed + ' target A ' + x.d + ' (menu + ' + x.D + '): emulator ' + x.bounces + ', page ' + r[i]); });
  if (errs.length) { fails++; console.log('FAIL page errors ' + errs.join(' | ')); }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok (' + FX.rows.length + ' Power Bounces)'); process.exit(fails ? 1 : 0);
})();
