/* High Caps v23: the first hit from what this fight really has; attack badges + Mario's HP from the HUD; Lakilester's fixes.
 *  1. the first hit = Boots + the charges read in this fight (+ badges, - defence): no Super Charge assumed (12-12 17:45-17:52
 *     Lakilester: plans on 4, the hits did 1 - the default carried a Super Charge into every fight)
 *  2. the badges: the 17:33 Blooper (Super Charge read, Power Rush, HUD HP 4): first hit 6 = what the video shows (6, 5, 4, 3, 2, 1, ...);
 *     HP 6: 4; Mega Rush at HP 1: +4 not +2; P-Up / P-Down / drains / All or Nothing
 *  3. the HUD HP read on 12 console captures (HP 1, 4, 6, 7, 8, 10): all right
 *  4. the page: a 3.4 s coin hide (Lakilester's Spiny Toss) drops the held Lakilester state (v22: 4 s kept it through his turn);
 *     route mode follows the turns by itself (3 actions = a turn; the press read's count); the badge UI sets the first hit and the
 *     plan line says why; header v23; no page errors
 * usage: node test_high_caps_hc23.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// ---- 1. first hit
{ const G = globalThis; G.document = undefined; G.__hcBoots = 'normal'; require(path.join(HC, 'hc_boots.js'));
  G.BLX = { plus: [] }; G.LKX = { ch: null }; G.hcAtkBonus = () => ({ total: 0 });
  const r = { bl0: G.hcStratDmg0('blooper'), lk0: G.hcStratDmg0('laki') };
  G.BLX.plus = [3]; r.bl1 = G.hcStratDmg0('blooper'); G.BLX.plus = [3, 3]; r.bl2 = G.hcStratDmg0('blooper');
  G.LKX.ch = { seed: 1 }; r.lk1 = G.hcStratDmg0('laki'); r.fb2 = G.hcStratDmg0('fb2'); r.fb2c = G.hcStratDmg0('fb2c');
  ok(r.bl0 === 1 && r.lk0 === 1 && r.bl1 === 4 && r.bl2 === 7 && r.lk1 === 4 && r.fb2 === 2 && r.fb2c === 2, '1. first hit (Normal Boots): Blooper 1 / one Super Charge 4 / two 7, Lakilester 1 / Super Charge read 4, phase 2 (its strat\'s Super Charge, defence 2) 2 / 2 ' + JSON.stringify(r)); }
// ---- 2. badges
{ const Bd = require(path.join(HC, 'hc_badges.js')), base = { pplus: 0, pupd: false, pdnd: false, prush: false, mrush: false, aon: false, drain: false, mdrain: false, other: 0 };
  const b = (o, hp) => Bd.bonus(Object.assign({}, base, o), hp).total;
  const d1733 = 1 + 3 + b({ prush: true }, 4);
  ok(d1733 === 6, '2. 17:33 Blooper: Normal Boots 1 + Super Charge 3 + Power Rush 2 at HP 4 = ' + d1733 + ' (the video: 6, 5, 4, 3, 2, 1, 1, 1, 1)');
  ok(b({ prush: true }, 6) === 0 && b({ prush: true }, 5) === 2 && b({ prush: true, mrush: true }, 1) === 4 && b({ mrush: true }, 2) === 0, '2. Power Rush only at HP <= 5, Mega Rush (+4, replacing it) at HP 1');
  ok(b({ pplus: 2, pupd: true, aon: true }) === 4 && b({ pdnd: true, drain: true }) === -2 && b({ mdrain: true, other: 1 }) === -1, '2. Power Plus x2 + P-Up + All or Nothing = +4; P-Down + HP Drain = -2; Mega Drain + other 1 = -1');
  ok(Bd.bonus(Object.assign({}, base, { prush: true }), 4).text === '+2 Power Rush (HP 4)', '2. the plan line text: "' + Bd.bonus(Object.assign({}, base, { prush: true }), 4).text + '"'); }
// ---- 3. HUD HP
{ const Bd = require(path.join(HC, 'hc_badges.js')), D = JSON.parse(fs.readFileSync(path.join(HC, 'hp_digits.json'))), FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc23_hud_hp.json'))).samples;
  const dec = s => Uint8Array.from(Buffer.from(s, 'base64')), T = { w: 38, h: 46, tw: 20, d: {}, t1: dec(D.tens1) }; for (const k in D.digits) T.d[k] = dec(D.digits[k]);
  let good = 0; const bad = []; for (const s of FX) { const v = Bd.readHp(Float32Array.from(s.u), Float32Array.from(s.t), T); if (v === s.hp) good++; else bad.push([s.hp, v]); }
  ok(good === FX.length, '3. HUD HP read on ' + FX.length + ' console captures (HP ' + [...new Set(FX.map(s => s.hp))].join(', ') + '): ' + good + ' right' + (bad.length ? ' ' + JSON.stringify(bad) : '')); }
// ---- 4. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { const e = $(id); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const out = {};
    set('hc-boss', 'blooper'); await wait(300); out.dmgBl = +$('hc-dmg0').value;
    set('hc-boss', 'laki'); await wait(300); out.dmgLk = +$('hc-dmg0').value;
    // a held Lakilester state, then the coin hidden 3.4 s
    window.hcxSetLock('laki', { t0: 0, rate: 33.4, cands: [{ w: 1, s: 1, nf: 5, nc: 3, f0: 0 }] }); window.hcxCoinBack(3400); out.lakiAfter = window.HCX.laki;
    // route mode: turn 1 (B+BF), a press read of 8 bounces, then 3 actions
    set('hc-lr-on', true); $('hc-lr-text').value = 'B+BF, B+BF, W+SQ'; $('hc-lr-text').dispatchEvent(new Event('change')); $('hc-lr-turn').value = 1; $('hc-lr-turn').dispatchEvent(new Event('change'));
    set('hc-hp', 50); await wait(100);
    window.HCCNT.read = { pr: { boss: 'laki' }, r: { got: 8 } };
    for (let k = 0; k < 3; k++) window.hcxCoinBack(3500);
    out.turn = +$('hc-lr-turn').value; out.hp = +$('hc-hp').value;
    out.log = window.__tot.v106.SLOG.filter(e => /^laki(Auto|Turn)/.test(e.ev)).map(e => e.ev);
    // badges on Blooper: Power Rush, HP 4 typed
    set('hc-boss', 'blooper'); await wait(200); set('hcb-hpAuto', false); set('hcb-hp', 4); set('hcb-prush', true); await wait(200);
    out.dmgRush = +$('hc-dmg0').value; window.__hcPage.playBeeps(performance.now() + 3000); await wait(400); out.line = ($('hc-count-dmg') || {}).textContent || '';
    out.ver = $('ver').textContent; return out; });
  ok(r.dmgBl === 1 && r.dmgLk === 1, '4. page: first hit on picking Blooper ' + r.dmgBl + ', Lakilester ' + r.dmgLk + ' (v22: 4 / 4)');
  ok(!r.lakiAfter, '4. page: a 3.4 s coin hide drops the held Lakilester state');
  ok(r.turn === 2 && r.hp === 50 - 8 - 3, '4. page: route mode followed the turn by itself: turn ' + r.turn + ', Lakilester HP ' + r.hp + ' (8 bounces + Belly Flop 3) ' + r.log.join(' '));
  ok(r.dmgRush === 3 && /Power Rush/.test(r.line), '4. page: Power Rush at HP 4 makes the first hit ' + r.dmgRush + '; the plan line: "' + r.line.slice(0, 90) + '"');
  ok(/^v(2[3-9]|[3-9][0-9])/.test(r.ver), '4. header ' + r.ver); ok(!errs.length, '4. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
