/* High Caps v26: the Fight card on top of the right column (high_caps/hc_panel.html hc:side, high_caps/hc_fight.js).
 *  1. the card is the first child of #hc-side (desktop width) and holds the fight's controls, each id once in the page
 *  2. the Boots buttons (ChargeTime's .bootspick) drive the hidden #hc-boots (aria-checked follows; the first hit follows the Boots)
 *  3. the first hit's - / + (moved from the countdown) still change #hc-dmg0; the Blooper group hides for another boss
 *  4. the saved values come back after a reload (boss, Boots, mode, Blooper mode, Target cap, Hold up to), the card still first
 *  5. phone width (390 px): no horizontal scroll, the card above the High Caps panel; back in the right column when wide again
 * usage: node test_high_caps_hc26.js (TOT_OUT: the build folder) */
'use strict';
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip (no build at ' + page + ')'); process.exit(0); }
  const { chromium } = require('playwright'), br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + page); await pg.evaluate(() => { try { localStorage.clear(); } catch (e) {} }); await pg.reload(); await pg.waitForTimeout(2500);
  const IDS = ['hc-boss', 'hc-boots', 'hc-mode', 'hc-dmg0', 'hc-strat', 'hc-blplan-mode', 'hc-blmsg-target', 'hc-blmsg-hold', 'hc-count-dmgm', 'hc-count-dmgp', 'hc-count-dmg'];
  const where = () => pg.evaluate(IDS => { const f = document.getElementById('hc-fight'), s = document.getElementById('hc-side');
    return { first: !!f && s.firstElementChild === f, inCard: IDS.filter(id => f.contains(document.getElementById(id))), once: IDS.filter(id => document.querySelectorAll('[id="' + id + '"]').length === 1),
      bl: !document.getElementById('hc-fight-bl').hidden, checked: [...f.querySelectorAll('[data-hcboots]')].filter(b => b.getAttribute('aria-checked') === 'true').map(b => b.dataset.hcboots),
      vals: ['hc-boss', 'hc-boots', 'hc-mode', 'hc-blplan-mode', 'hc-blmsg-target', 'hc-blmsg-hold', 'hc-dmg0'].map(id => document.getElementById(id).value).join(' '),
      capsUnder: (() => { const c = document.getElementById('hc-caps'); return !!c && s.contains(c) && !!(f.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); })() }; }, IDS);
  // ---- 1
  const w0 = await where();
  ok(w0.first && w0.capsUnder, '1. #hc-fight is the first child of #hc-side, the Caps table under it');
  ok(w0.inCard.length === IDS.length && w0.once.length === IDS.length, '1. in the card, each id once: ' + w0.inCard.join(', ') + (w0.inCard.length < IDS.length ? ' (missing: ' + IDS.filter(i => !w0.inCard.includes(i)).join(', ') + ')' : ''));
  // ---- 2
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(200);
  await pg.click('#hc-fight [data-hcboots="ultra"]'); await pg.waitForTimeout(300);
  const b1 = await pg.evaluate(() => ({ v: document.getElementById('hc-boots').value, per: window.hcBootsPer(), dmg: +document.getElementById('hc-dmg0').value, saved: localStorage.getItem('hc-boots-v1') }));
  const w1 = await where();
  ok(b1.v === 'ultra' && b1.per === 27 && b1.saved === 'ultra' && w1.checked.join() === 'ultra', '2. the Ultra button: #hc-boots ultra, 27 frames a hit, saved, only Ultra checked (' + w1.checked.join() + ')');
  ok(b1.dmg === 3, '2. the first hit follows the Boots (Ultra, no charge: 3; got ' + b1.dmg + ')');
  // ---- 3
  const pm = await pg.evaluate(async () => { const d = document.getElementById('hc-dmg0'), a = +d.value; document.getElementById('hc-count-dmgp').click(); await new Promise(r => setTimeout(r, 100)); const b = +d.value;
    document.getElementById('hc-count-dmgm').click(); document.getElementById('hc-count-dmgm').click(); await new Promise(r => setTimeout(r, 100)); return [a, b, +d.value]; });
  ok(pm[1] === pm[0] + 1 && pm[2] === pm[0] - 1, '3. + / - in the card change the first hit: ' + pm.join(' -> '));
  await pg.selectOption('#hc-boss', 'laki'); await pg.waitForTimeout(700); const wl = await where();
  await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(700); const wb = await where();
  ok(!wl.bl && wb.bl, '3. the Blooper group (Blooper mode, Target cap, Hold up to) shows only for Blooper');
  // ---- 4
  await pg.selectOption('#hc-blplan-mode', 'farm'); await pg.waitForTimeout(200);
  await pg.fill('#hc-blmsg-target', '22'); await pg.dispatchEvent('#hc-blmsg-target', 'change');
  await pg.fill('#hc-blmsg-hold', '60'); await pg.dispatchEvent('#hc-blmsg-hold', 'change'); await pg.waitForTimeout(300);
  const before = (await where()).vals;
  await pg.reload(); await pg.waitForTimeout(2500); const w4 = await where();
  ok(before === w4.vals && /^blooper ultra max farm 22 60 /.test(w4.vals), '4. after a reload the same values: ' + w4.vals + ' (before: ' + before + ')');
  ok(w4.first && w4.inCard.length === IDS.length && w4.checked.join() === 'ultra', '4. after a reload the card is still first with all its controls, Ultra checked');
  // ---- 5
  await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(500);
  const ph = await pg.evaluate(() => { const f = document.getElementById('hc-fight'), r = f.getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
    before: f.nextElementSibling && f.nextElementSibling.id, l: Math.round(r.left), r: Math.round(document.documentElement.clientWidth - r.right),
    wide: [...f.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5).map(e => e.id || e.tagName).slice(0, 5) }; });
  ok(ph.sw <= ph.cw && !ph.wide.length, '5. phone 390 px: no horizontal scroll (' + ph.sw + ' / ' + ph.cw + ')' + (ph.wide.length ? ' too wide: ' + ph.wide.join(', ') : ''));
  ok(ph.before === 'hc-panel' && ph.l >= 16 && ph.r >= 16, '5. phone: the card right above the High Caps panel, gutters ' + ph.l + ' / ' + ph.r + ' px');
  await pg.setViewportSize({ width: 1440, height: 900 }); await pg.waitForTimeout(500);
  ok((await where()).first, '5. wide again: the card back first in #hc-side');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL ' + (e && e.stack || e)); process.exit(1); });
