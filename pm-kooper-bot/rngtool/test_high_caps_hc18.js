/* High Caps v18: the Spike (Lakilester) No-ACE plan (spike_plan.js) and the v17.1 flower tuning (console videos).
 *  1. the route text with Mario's damage (SS 6, J 2, J1 1), FP / HP over the route (toss 3 guarded / 4), the Shooting Star placements
 *  2. the value tables: P(kill by turn 5) for the suggested order and the runner's, the bounce turn's objective (kill by T5, else T6)
 *  3. the frame pick on rows (spikePick)
 *  4. v17.1: the console videos' flower errors (fixtures/console_1212_laki_flowers.json) fit the prune tolerance; 6 flowers search
 *  5. the built page: route controls, "Use the suggested Spike order", Turn done with the actual actions (HP / FP, a swapped
 *     Shooting Star), RE-READ after a bounce turn
 * usage: node test_high_caps_hc18.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const S = require(path.join(H, 'high_caps/spike_plan.js')), LR = require(path.join(H, 'high_caps/laki_route.js'));
// ---- 1. route, FP / HP
{ const best = S.spikeParse(S.SPIKE_BEST), runner = S.spikeParse('SS+SQ, PB+SQ, W+SQ, PB+SQ, J+BF');
  ok(best.reduce((a, t) => a + t.p, 0) === 27 && best.filter(t => t.m === 'B').length === 3, '1. suggested order: fixed 27 (SS 6 + SQ 5 x3 + BF 3 x2), three bounce turns (23 to go)');
  ok(runner.reduce((a, t) => a + t.p, 0) === 31 && LR.lakiParseRoute('SS+SQ, PB+SQ, W+SQ, PB+SQ, J+BF').reduce((a, t) => a + t.p, 0) === 31, '1. the runner\'s order: fixed 31 (19 to go), the route parser counts Mario\'s damage too');
  const s3 = S.spikeSim(best, 1, 10, 10, { toss: 3 }), s4 = S.spikeSim(best, 1, 10, 10, { toss: 4 });
  ok(!s3.bad.length && s3.alive6 && s3.hp6 === 1 && s3.fp6 === 1, '1. guarded: 10 -> 7 -> 4 -> Whacka 10 -> 7 -> 4 -> 1 HP, FP 1 at turn 6 (a 6th turn survives)');
  ok(!s4.bad.length && !s4.alive6, '1. unguarded (4): the 6th turn would be fatal (' + s4.hp6 + ' HP)');
  const place = t => { const p = 'SS+SQ, PB+SQ, W+SQ, PB+SQ, J+BF'.split(', ').map(x => x.split('+')); const i = 0, tmp = p[t][0]; p[t][0] = 'SS'; p[i][0] = tmp; return S.spikeSim(S.spikeParse(p.map(x => x.join('+')).join(', ')), 1, 10, 10).bad.length === 0; };
  ok(place(0) && place(1) && !place(2) && !place(3) && place(4), '1. the Shooting Star swapped onto T1 / T2 / T5: playable; onto T3 / T4: the FP does not reach the second Power Bounce'); }
// ---- 2. the tables
{ const best = S.spikeParse(S.SPIKE_BEST), runner = S.spikeParse('SS+SQ, PB+SQ, W+SQ, PB+SQ, J+BF');
  const pb = w => S.spikePKill(best, 1, 50, w), pr = w => S.spikePKill(runner, 1, 50, w);
  ok(pb(10) > 0.7 && pb(10) < 0.82 && pr(10) > 0.12 && pr(10) < 0.25, '2. P(kill by T5), 10 s look-ahead: suggested ' + Math.round(100 * pb(10)) + '%, the runner\'s ' + Math.round(100 * pr(10)) + '% (5 s: ' + Math.round(100 * pb(5)) + ' / ' + Math.round(100 * pr(5)) + '%, 30 s: ' + Math.round(100 * pb(30)) + ' / ' + Math.round(100 * pr(30)) + '%)');
  const g = S.spikeGoal(best, 5, 8, S.spikeSim(best, 5, 4, 4)), U = S.spikeU(g, 10);
  ok(g.R === 5 && g.later === 0 && g.cap6 > 0 && U(0) === 1 && U(3) === 0.5 && U(g.cap6 + 1) === 0, '2. the last bounce turn: the exact need (' + g.R + '), short of it a 6th turn can finish up to ' + g.cap6 + ' (worth less than the kill now)');
  const g2 = S.spikeGoal(best, 2, 39, null); ok(g2.later === 2 && g2.R === 23, '2. turn 2 of the suggested order: 23 over 3 bounce turns, 2 after this one'); }
// ---- 3. the pick
{ const rows = [Int16Array.from([0, 0, 9, 6, 11, 7, 7, 0, 0])], PD = [[-1, 0.25], [0, 0.5], [1, 0.25]];
  const U = r => (r <= 0 ? 1 : r <= 2 ? 0.5 : 0), pk = S.spikePick(rows, [1], 4, PD, b => U(10 - b));
  ok(pk.k === 2, '3. the pick takes the frame whose spread reaches the need most (k ' + pk.k + ', value ' + pk.v.toFixed(2) + ')'); }
// ---- 4. the console videos (v17.1)
{ const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_1212_laki_flowers.json'), 'utf8'));
  for (const v of F.videos.filter(v => v.truth)) { const e = v.frameErr, x = v.xErr, lo = Math.min(...e), hi = Math.max(...e), m = e.reduce((a, b) => a + b, 0) / e.length;
    ok(e.every(d => Math.abs(d - Math.round(m)) <= 4.5) && x.every(d => Math.abs(d) <= 6), '4. ' + v.name + ': ' + e.length + ' of ' + v.trueFlowers + ' true flowers tracked, spawn ' + lo + '..+' + hi + ' frames, x within +-' + Math.max(...x.map(Math.abs)) + ' - inside the prune check (+-4.5 frames, +-10 x)');
    ok(v.k6.truth && v.k6.seeds <= 64 && v.k7.seeds <= 2, '4. ' + v.name + ': 6 flowers leave ' + v.k6.seeds + ' seeds with the true one (the lock), 7 leave ' + v.k7.seeds); } }
// ---- 5. the built page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 390, height: 900 } }), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  await pg.selectOption('#hc-boss', 'laki'); await pg.waitForTimeout(300);
  const a = await pg.evaluate(async () => { const $ = id => document.getElementById(id); $('hc-lr-on').click(); $('hc-lr-spike').click(); await new Promise(r => setTimeout(r, 300));
    $('hc-hp').value = 50; $('hc-hp').dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 300));
    const st1 = $('hc-status').textContent;
    // turn 1 done with a Jump instead of the Shooting Star: the Shooting Star moves to the Jump's... (none) - here: SS done on T1 as written
    $('hc-lr-done').click(); await new Promise(r => setTimeout(r, 200));
    const after1 = { hp: +$('hc-hp').value, mhp: +$('hc-lr-mhp').value, mfp: +$('hc-lr-mfp').value, turn: +$('hc-lr-turn').value };
    // turn 2: Mario does the Shooting Star? no - a Power Bounce of 9 as written
    $('hc-lr-got').value = 9; $('hc-lr-done').click(); await new Promise(r => setTimeout(r, 300));
    const after2 = { hp: +$('hc-hp').value, mhp: +$('hc-lr-mhp').value, mfp: +$('hc-lr-mfp').value, st: $('hc-status').textContent, big: ($('hc-count-big') || {}).textContent };
    return { text: $('hc-lr-text').value, st1, after1, after2 }; });
  ok(a.text === 'SS+SQ, PB+SQ, W+SQ, PB+BF, PB+BF' && /Kill by turn 5/.test(a.st1) && /about 7\d%/.test(a.st1), '5. the suggested order is set and the status gives P(kill by turn 5): ' + (a.st1.match(/P\(kill by turn 5\) about \d+%/) || [''])[0]);
  ok(a.after1.hp === 39 && a.after1.mhp === 7 && a.after1.mfp === 7 && a.after1.turn === 2, '5. turn 1 done: Lakilester 50 -> 39, Mario 7 HP / 7 FP');
  ok(a.after2.hp === 25 && a.after2.mhp === 4 && a.after2.mfp === 1, '5. turn 2 done (9 bounces + Squirt): 25 left, Mario 4 HP / 1 FP ' + JSON.stringify(a.after2).slice(0, 120));
  const b = await pg.evaluate(async () => { const $ = id => document.getElementById(id); $('hc-lr-mdid').value = 'PB'; $('hc-lr-got').value = 5; $('hc-lr-done').click(); await new Promise(r => setTimeout(r, 200)); return { text: $('hc-lr-text').value, hp: +$('hc-hp').value, st: $('hc-status').textContent }; });
  ok(/^SS\+SQ, PB\+SQ, PB\+SQ, W\+BF/.test(b.text), '5. a Power Bounce on turn 3 instead of the Whacka\'s Bump: the route swaps them (' + b.text + ')');
  const c = await pg.evaluate(async () => { const $ = id => document.getElementById(id); await new Promise(r => setTimeout(r, 300)); const w4 = $('hc-count-big').textContent; $('hc-lr-done').click(); await new Promise(r => setTimeout(r, 400)); return { w4, turn: +$('hc-lr-turn').value, st: $('hc-status').textContent, big: ($('hc-count-big') || {}).textContent, dmg0: +$('hc-dmg0').value, lk: ($('hc-lkmode') || {}).value }; });
  ok(c.w4 !== 'RE-READ' && c.turn === 5 && /RE-READ NOW/.test(c.st) && c.big === 'RE-READ', '5. RE-READ only on a bounce turn: not on turn 4 (the Whacka\'s Bump), then on turn 5 (status and countdown)');
  ok(c.dmg0 === 1 && c.lk === 'flowers', '5. the Spike plan sets first hit 1 (Normal Boots, no Super Charge) and Lakilester read = flowers only');
  ok(!errs.length, '5. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + e); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
