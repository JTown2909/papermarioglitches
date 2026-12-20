/* High Caps v31: the 12-13 14:56 farm run (HighCaps v30; fixtures/hc31_console_1213d.json), the runner: "9 cap. why's this not working
 * is it because i clicked ultra boots late? it should have locked seed after charge but it just says 'past kill'".
 * The log: hold plan 21+ (first hit 1 = Normal Boots on the page then), Caps pick 21, released 2 rows early, then a Super Charge in
 * battle (first hit 6 = Ultra 3 + 3): the Charge read locked a new seed, but with first hit 6 Blooper (30 HP) dies on bounce 15, so
 * no frame could give 21 and Max never beeped. The bounce did 9 (video: 6, 5, 4, 3, 2, 1, 1, 1, 1 = 24 damage).
 *  1. the log facts
 *  2. the kill in plain words (killInfo), the damage of a bounce (dealt), the hide count on Ultra Boots' rhythm
 *  3. the release offset on the three farm runs (v28 10:52 -2, 10:56 -1, v30 -2): the old learner vs v31's
 * The 15:07 run (FX.v30b, same page session): "it never locked" - the coin lock came (blChLock 16340, 3 taps) but the pick 21 had no
 * frame in farm mode's 1 min window, Max planned nothing, the window never moved on, and the badge by the Hit Line said NOT LOCKED.
 *  5. the page: a pick with no frame in the window beeps the best there and says so; the window slides; the badge says LOCKED
 *  4. the page: farm + Max, pick 21, Super Charge -> aims 15 (the kill), beeps, says why; the Caps rows past the kill stay selectable
 *     and say "Blooper dies first"; Enemy HP left 0 in farm; HP after the 9-hit bounce 6; the release beeps follow the learned offset
 * usage: node test_high_caps_hc31.js (TOT_OUT: the build folder) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc31_console_1213d.json'), 'utf8')), EV = FX.v30.events;
const ev = n => EV.filter(e => e.ev === n), EV2 = FX.v30b.events;
// ---- 1. the log
{ const pl = ev('blMsgPlan')[0], pick = ev('hcCapPick')[0], cnt = ev('hcCount')[0], rel = ev('blMsgRelease')[0], chg = ev('blChargeLock')[0], b = ev('blPlanBounce')[0];
  ok(pl.A === 1871 && pl.K === 21 && pick.K === 21 && rel.err === -2, '1. hold plan 21+ at row 1871, Caps pick 21, released on ' + rel.A + ' (err ' + rel.err + ')');
  ok(cnt.dmg0 === 1 && FX.v30.settings.boots === 'ultra', '1. the release beep was planned with first hit ' + cnt.dmg0 + ' (Normal Boots on the page then); the settings at the end say ' + FX.v30.settings.boots);
  ok(chg.charges === 1 && chg.dmg0 === 6 && ev('blChLock').length >= 1 && ev('blChLock').every(e => e.t > chg.t), '1. the Super Charge read locked seed ' + chg.seed + ' (first hit 6) and the coin kept it (blChLock at ' + ev('blChLock').map(e => (e.t / 1000).toFixed(1)).join(', ') + ' s)');
  ok(!ev('hcMaxBeep').length && b.c === 9 && b.hp === 21, '1. no hcMaxBeep ever; the bounce read 9 and v30 booked Blooper 30 -> 21 (1 a hit)'); }
{ const lk = EV2.find(e => e.ev === 'blChLock'), last = EV2[EV2.length - 1], rel = EV2.find(e => e.ev === 'blMsgRelease');
  ok(lk && lk.n === 16340 && lk.taps === 3 && rel.err === -1, '1. 15:07: released ' + rel.err + ', the coin locked ' + lk.n + ' (3 shines) at ' + (lk.t / 1000).toFixed(1) + ' s');
  ok(!EV2.some(e => /^hcMax/.test(e.ev) || e.ev === 'blChLost') && last.t - lk.t > 60000, '1. 15:07: then ' + ((last.t - lk.t) / 1000).toFixed(0) + ' s with the lock held and no Max plan, beep or pass'); }
{ const E3 = FX.v30c.events, pk = E3.find(e => e.ev === 'hcCapPick'), bp = E3.find(e => e.ev === 'hcMaxBeep'), pr = E3.find(e => e.ev === 'hcPressRead'), b = E3.find(e => e.ev === 'blPlanBounce');
  const lk = EV2.find(e => e.ev === 'blChLock');
  ok(pk.K === 22 && (pk.t - lk.t) > 250000 && bp.K === 22 && pr.got === 22 && b.c === 22, '1. 15:12: ' + ((pk.t - lk.t) / 1000).toFixed(0) + ' s after the lock the runner picked 22 by hand; Max beeped frame ' + bp.d + ', the press read ' + pr.got + ', the coin hide ' + b.c + ': the carried lock was right all along');
  ok(require(path.join(HC, 'bl_plan.js')).hideCount(b.ms, 33.43, 26).c === 22, '1. 15:12: the ' + b.ms + ' ms hide is 22 hits on Normal Boots\' rhythm (the page had first hit ' + bp.dmg0 + ')'); }
// ---- 2. pure parts
const MXC = require(path.join(HC, 'hc_max.js')), CAPS = require(path.join(HC, 'hc_caps.js')), BP = require(path.join(HC, 'bl_plan.js'));
{ const k = MXC.killInfo({ boss: 'blooper', hp: 30, hp0: 30, dmg0: 6, boots: 'ultra', plus: [3] });
  ok(k.kill === 15 && k.why === 'Super Charge: first hit 6 → Blooper dies at bounce 15', '2. ' + k.why);
  ok(/30 HP\. The first hit does 6 \(ultra Boots \+ Super Charge\), then 1 less each hit, at least 1: the 15th bounce kills/.test(k.tip), '2. tooltip: ' + k.tip);
  ok(MXC.killHits(30, 1) === 30 && MXC.killHits(30, 3) === 27 && CAPS.killHits(30, 6) === 15, '2. kill: Normal 30, Ultra 27, Ultra + Super Charge 15');
  const k2 = MXC.killInfo({ boss: 'blooper', hp: 6, hp0: 30, dmg0: 3, boots: 'ultra', plus: [] });
  ok(k2.kill === 3 && /Blooper \(6 HP left\) dies at bounce 3/.test(k2.why), '2. later turn: ' + k2.why);
  ok(BP.dealt(9, 6) === 24 && BP.dealt(9, 1) === 9 && BP.dealt(3, 3) === 6, '2. a 9-hit bounce from first hit 6 does 24 (6+5+4+3+2+1+1+1+1)');
  const h26 = BP.hideCount(9634, 33.43), h27 = BP.hideCount(9634, 33.43, 27);
  ok(h27.c === 9 && Math.abs(h27.res) < Math.abs(h26.res), '2. the 9634 ms hide on Ultra Boots\' 27-frame rhythm: 9 hits (res ' + h27.res + ', 26-frame res ' + h26.res + ')'); }
// ---- 3. the release offset on the three farm runs
{ const runs = [FX.v28a, FX.v28b, EV, EV2].map(E => E.find(e => e.ev === 'blMsgRelease').err);
  ok(runs.join() === '-2,-1,-2,-1', '3. the four farm releases: ' + runs.join(', ') + ' rows against the plan');
  const mem = {}; globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  require(path.join(HC, 'hc_ext.js')); const G = globalThis; G.__hcPbNoRecency = true;     // (v38's recency rule off: these replay the v22-v31 learners)
  // the old learner (v22-v30): 'blmsg', seeded with the battle presses (1.4, 1.7, 0.96), plan-relative errors
  const used = [], outl = []; for (const e of runs) { used.push(G.hcPressBias('blmsg')); G.hcPressLearn(e, 'blmsg'); outl.push(G.hcPressLastOutlier); }
  const oldB = G.hcPressBias('blmsg');
  ok(Math.abs(used[0] - 1.353) < 0.01 && outl[0] === true && outl[2] === true && Math.abs(used[3] - 0.765) < 0.01 && Math.abs(oldB - 0.412) < 0.01,
    '3. old: the release beeps took the battle seed\'s +' + used[0].toFixed(2) + ' rows (early: ' + used.map(x => x.toFixed(2)).join(', ') + '), both -2s were rejected as outliers, offset after 4 runs ' + oldB.toFixed(2) + ' (still early)');
  // v31: 'blrel', no seed, errors against the beep (err + the offset the beeps used)
  ok(G.hcPressBias('blrel') === 0, '3. v31: the release offset starts at 0 (no battle seed)');
  const eb = runs.map((e, i) => e + used[i]); for (const e of eb) G.hcPressLearn(e, 'blrel');
  const nb = G.hcPressBias('blrel'), want = eb.reduce((a, x) => a + x, 0) / eb.length;
  ok(Math.abs(nb - want) < 1e-9 && G.hcPressLastOutlier === false && nb < 0, '3. v31 on the same releases (against their beeps: ' + eb.map(x => x.toFixed(2)).join(', ') + '): all learned, offset ' + nb.toFixed(2) + ' rows (the beeps move ' + (-nb).toFixed(2) + ' rows later)'); }
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(4 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(4 skipped: no page at ' + page + ')'); return done(); }
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1440, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('hc-blplan-cfg', JSON.stringify({ on: true, hb: 2, mode: 'farm' })); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(2000);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const o = {}; set('hc-boss', 'blooper'); await wait(300); set('hc-boots', 'ultra'); await wait(300);
    window.__blPlan.newFight('test'); await wait(200);
    o.mode = $('hc-mode').value; o.hp = $('hc-hp').value; o.dmg0a = $('hc-dmg0').value;
    const calls = [], P = window.__hcPage, pb = P.playBeeps; P.playBeeps = t => (calls.push(t), true);
    const SL = () => window.__tot.v106.SLOG;
    // the Caps pick 21 (a row click), no Charge: the kill (27) is above it - no fallback, the reminder
    document.querySelector('#hc-caps tbody tr[data-cap="21"]').click(); await wait(300);
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x30cab7ed, nc: 5, f0: 0 }] });
    await wait(1500); o.fb0 = window.HCMAX.fallback; o.line0 = $('hc-max-out').textContent;
    // the Super Charge (bl_charge.js onLock's part): first hit 6
    window.BLX.plus = [3]; window.__hcStratSetDmg(); window.BLPLAN.onCharge(+$('hc-dmg0').value, [3]); o.dmg0b = $('hc-dmg0').value;
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x30cab7ed, nc: 5, f0: 0 }] });
    for (let i = 0; i < 60 && !window.HCMAX.beeped; i++) await wait(250);
    const T = window.HCMAX.target; o.target = T && { K: T.K, fallback: T.fallback, pS: T.pSK }; o.beeped = window.HCMAX.beeped; o.calls = calls.length;
    o.line = $('hc-max-out').textContent; o.status = ($('hc-blplan-line') || {}).textContent || '';
    o.aimLog = SL().filter(e => e.ev === 'hcMaxKillAim').map(e => [e.pick, e.kill, e.dmg0]); o.beepLog = SL().filter(e => e.ev === 'hcMaxBeep').map(e => [e.K, e.kill, e.fallback]);
    o.farmLog = SL().filter(e => e.ev === 'blFarmCharge').map(e => [e.d0, e.kill]);
    try { window.hcCapsRender(); } catch (e) { o.renderErr = String(e); }     // (the table's own 500 ms render may not have run since the Charge)
    const tr21 = document.querySelector('#hc-caps tbody tr[data-cap="21"]'), tr12 = document.querySelector('#hc-caps tbody tr[data-cap="12"]');
    o.row21 = { next: tr21.cells[4].textContent, spread: tr21.cells[3].textContent, title: tr21.title, sel: tr21.classList.contains('sel'), aria: tr21.getAttribute('aria-disabled') };
    o.hint = $('hc-caps-hint').textContent; o.caps = $('hc-caps').textContent;
    tr12.click(); await wait(300); o.pick12 = window.hcCapPick; tr21.click(); await wait(300); o.pick21 = window.hcCapPick;     // rows past the kill are selectable
    // the 9-hit bounce with first hit 6
    window.__blPlan.marioBounce(9, 'hide'); o.hpAfter = window.BLPLAN.hp;
    // the release beeps follow the learned release offset
    const X = window.BLMSGX; X.lock = { t0: 1000, rows: [{ row: 0, t: 1000 }, { row: 100, t: 1000 + 100 * 33.427 }, { row: 200, t: 1000 + 200 * 33.427 }] };
    const t0 = window.__blMsg.releaseT(300, 0), t1 = window.__blMsg.releaseT(300, 1); window.hcPressLearn(-1, 'blrel'); window.hcPressLearn(-0.5, 'blrel');
    o.rel = { per: +(t0 - t1).toFixed(2), bias: window.__blMsg.relBias(), shift: +(window.__blMsg.releaseT(300) - t0).toFixed(2) };
    X.lock = null;
    // 5. (15:07) no Charge, a pick with no frame in the window: the best there is beeped and said
    window.hcxSetLock('blooper', null); window.BLX.plus = []; window.__hcStratSetDmg(); window.__blPlan.newFight('test'); await wait(400);
    // v31: no pick in farm mode -> the Target cap (21) is aimed at, over the whole "Look up to" (60 min), with the waits shown
    window.hcCapPick = null; window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x32bd9531, nc: 5, f0: 0 }] });
    for (let i = 0; i < 40 && !(window.HCMAX.done && window.HCMAX.target); i++) await wait(250);
    o.farm = { from: window.HCMAX.pickFrom, T: window.HCMAX.target && { K: window.HCMAX.target.K, eta: Math.round(window.HCMAX.target.eta) }, H: window.HCMAX.horizonS, line: $('hc-max-out').textContent, count: $('hc-count-l2') ? $('hc-count-l2').textContent : '' };
    window.hcxSetLock('blooper', null); await wait(300);
    set('hc-max-min', '1');     // (the runner's Look up to: 1 min for the short-window case)
    window.hcCapPick = 25; calls.length = 0; window.HCMAX.beeped = null;
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x32bd9531, nc: 5, f0: 0 }] });
    for (let i = 0; i < 60 && !window.HCMAX.beeped; i++) await wait(250);
    const T2 = window.HCMAX.target; o.short = T2 && { K: T2.K, short: T2.short }; o.calls2 = calls.length; o.line2 = $('hc-max-out').textContent;
    o.shortLog = SL().filter(e => e.ev === 'hcMaxShort').map(e => [e.pick, e.K]);
    await wait(600); o.badge2 = [$('lock-badge-text').textContent, $('lock-badge-why').textContent];
    // the window slides: pretend the lock is 40 s old (more than half of the 1 min window passed)
    const base0 = window.HCMAX.base; window.HCMAX.beeped = null; window.HCMAX.target = null; window.HCMAX.base -= 1000;     // (as if 33 s had passed)
    await wait(1500); o.slide = [base0 - 1000, window.HCMAX.base, SL().filter(e => e.ev === 'hcMaxSlide').length];
    window.hcCapPick = null; window.hcxSetLock('blooper', null);
    P.playBeeps = pb; return o; });
  console.log('   page: ' + JSON.stringify(Object.assign({}, r, { caps: undefined })).slice(0, 2500));
  ok(r.mode === 'max' && r.hp === '0' && r.dmg0a === '3', '4. farm: Max, Enemy HP left 0 (no limit), first hit 3 (Ultra, no Charge)');
  ok(!r.fb0 && /no Charge in this mode/.test(r.line0), '4. no Charge: 21 is under the kill (27), no fallback; the line says "no Charge in this mode"');
  ok(r.dmg0b === '6' && r.target && r.target.K === 15 && r.target.fallback && r.beeped != null && r.calls >= 1, '4. Super Charge (first hit 6): Max aims at 15 (the kill) and beeps it');
  ok(/Super Charge: first hit 6 → Blooper dies at bounce 15; aiming 15 \(the kill\), not 21/.test(r.line), '4. the line: ' + r.line);
  ok(r.aimLog.some(x => x[0] === 21 && x[1] === 15 && x[2] === 6) && r.beepLog.some(x => x[0] === 15 && x[1] === 15 && x[2] === 21), '4. logged hcMaxKillAim 21 -> 15 and hcMaxBeep K 15 (fallback from 21)');
  ok(r.farmLog.some(x => x[0] === 6 && x[1] === 15) && /Super Charge used: first hit 6 → Blooper dies at bounce 15/.test(r.status) && /Re-planned/.test(r.status), '4. the farm warning: ' + r.status.slice(0, 220));
  // v32: Next always shows a time (with a small "kills" note past the kill), never "Blooper dies first"; the tooltip keeps HP / first hit
  ok(/\d|~/.test(r.row21.next) && !/dies first/.test(r.row21.next) && /Blooper dies on bounce 15 first.*The first hit does 6/.test(r.row21.title) && r.row21.aria == null && !/past kill/.test(r.caps), '4. Caps row 21 (v32): Next "' + r.row21.next + '", tooltip with HP / first hit, no "past kill"');
  ok(r.pick12 === 12 && r.pick21 === 21, '4. rows past the kill stay selectable (12 then 21 picked)');
  ok(/Blooper dies at 15/.test(r.hint), '4. the table hint: ' + r.hint);
  ok(r.hpAfter === 6, '4. the 9-hit bounce from first hit 6 leaves Blooper at 6 HP (v30: 21)');
  ok(Math.abs(r.rel.per - 33.43) < 0.01 && Math.abs(r.rel.bias + 0.75) < 1e-9 && Math.abs(r.rel.shift - 0.75 * 33.427) < 0.05, '4. the release beep moves with the learned offset (' + r.rel.bias + ' rows -> ' + r.rel.shift + ' ms later)');
  ok(r.farm.from === 'farm' && r.farm.H === 3600 && r.farm.T && r.farm.T.K >= 20 && (/Aiming at the Target cap 21 or more/.test(r.farm.line) || /No 21 or more in the next 60:00: aiming at the best there, 20/.test(r.farm.line)) && /best: 30 s \d+ or more in 0:\d\d/.test(r.farm.line), '5. farm, no pick: the Target cap 21 over 60 min: ' + JSON.stringify(r.farm.T) + ' · ' + r.farm.line.slice(0, 260));
  ok(/^Best: 30 s \d+ or more in/.test(r.farm.count), '5. the countdown box lists the waits too: ' + r.farm.count.slice(0, 160));
  ok(r.short && r.short.short === 25 && r.short.K < 25 && r.calls2 >= 1 && r.shortLog.some(x => x[0] === 25), '5. pick 25 (under the kill, 27), none in the 1 min window: the best there (' + (r.short && r.short.K) + '+) is beeped');
  ok(/No 25 or more in the next 1:00: aiming at the best there/.test(r.line2), '5. the line: ' + r.line2);
  ok(r.badge2[0] === 'LOCKED' && /Blooper lock/.test(r.badge2[1]), '5. the badge by the Hit Line: ' + r.badge2.join(' · ') + ' (v30: NOT LOCKED)');
  ok(r.slide[2] >= 1 && r.slide[1] > r.slide[0], '5. the window slides on after half of it passed (base ' + r.slide[0] + ' -> ' + r.slide[1] + ')');
  ok(!errs.length, '4. no page errors ' + errs.join(' | '));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
