/* v242 (diagnostic): after a T6 hit the page reads Bowser's T6 attack (Fire Breath or not) and logs it against the prediction at the
 * confirm (fb2T6AtkDiag), so a wrong locked state shows apart from a missed press; no state changes. Only on the main T6 (not T7).
 * usage: node test_v242.js [PAGE] */
'use strict';
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(s => window.__tot.v111.ev(s), s);
  ok(await ev('VERSION') >= 'v242', 'page version v242+');
  const run = async (leg, backup, fire) => JSON.parse(await ev(`(() => { const n0 = SLOG.length, on0 = FB2B.on;
    window.__fbVisTest = () => { const g = new Uint8ClampedArray(32 * 24 * 4); for (let i = 0; i < g.length; i += 4) { const f = ${fire} && i < g.length / 3; g[i] = f ? 240 : 60; g[i + 1] = f ? 90 : 60; g[i + 2] = f ? 20 : 60; g[i + 3] = 255; } return g; };
    const st = [{ w: 1, a: { atk: 'fire', lucky: true } }]; FB2.t7 = { states: st, pLucky: 0.7, atk: { fire: 0.6, slam: 0.4 }, hitAtk: { fire: 0.25, slam: 0.75 }, leg: '${leg}' };
    FB2B.on = ${backup}; FB2.pT = 1000; for (let i = 0; i < 300; i++) fb2AtkDiag(1100 + 33 * i, true);
    FB2B.on = on0; delete window.__fbVisTest; return JSON.stringify({ e: SLOG.slice(n0).filter(e => e.ev === 'fb2T6AtkDiag'), w: FB2.t7.states[0].w }); })()`));
  let r = await run('main', true, true);
  ok(r.e.length === 1 && r.e[0].fire === true && r.e[0].pFireHit === 0.25 && r.e[0].agree === 0.25, 'a T6 hit with Fire Breath on screen logs fire against the hit states\' 25% ' + JSON.stringify(r.e[0]));
  ok(r.w === 1, 'no state reweighed');
  r = await run('main', true, false);
  ok(r.e.length === 1 && r.e[0].fire === false && r.e[0].agree === 0.75, 'no flames: not fire, agrees 75%, logged once ' + JSON.stringify(r.e[0]));
  r = await run('b7', true, true); ok(r.e.length === 0, 'the backup T7\'s own confirm: nothing');
  r = await run('main', false, true); ok(r.e.length === 0, 'a dodge (no backup): nothing (fb2T6Attack reads it)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
})();
