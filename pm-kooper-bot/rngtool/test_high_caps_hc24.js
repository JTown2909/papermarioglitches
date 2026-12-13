/* High Caps v24: the Blooper plan (the fastest kill on the runner's route; high_caps/README.md "v24", high_caps/bl_plan.js).
 *  1. the tables (blooper_plan/blsim.c): Power Bounce at once when the need is 3-8 (exactly the menu + the hits), Goombario first at 1-2,
 *     T1 expected ~50 s from Mario's first menu; Goombario's choice after a bounce (Headbonk only where it saves a turn)
 *  2. the tables against an independent Monte Carlo on blmodel.js (blind presses, the same turn timings and partner choices)
 *  3. the bounce count from the coin's hide on the 12-09 console logs (10 and 13 hits) and the hide kinds
 *  4. the expected-time frame pick with a lock (a kill frame 4 frames on is worth waiting for, one 20 s on is not)
 *  5. the page: plan on by default, "don't hold", HP / turn / Goombario followed from the coin's hides, one-tap corrections, the
 *     Enemy HP field kept in step, Route test's Blooper plan picks the least expected time (off: Route test's own), header v24
 * usage: node test_high_caps_hc24.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const BP = require(path.join(HC, 'bl_plan.js')), { blBounces } = require(path.join(H, 'powerbounce', 'blmodel.js'));
const T = BP.T;
// ---- 1. the tables
{ let exact = true; for (let h = 3; h <= 8; h++) for (let pb = 1; pb <= 3; pb++) if (BP.advice(h, pb, 2).act !== 'pb' || Math.abs(BP.V(h, pb, 2) - (T.MENU + T.HIT0 + T.PER * (h - 1))) > 1) exact = false;
  ok(exact, '1. need 3-8: Power Bounce at once, exactly the menu + the hits (' + (BP.V(8, 2, 2) / 30).toFixed(1) + ' s at 8 HP)');
  ok(BP.advice(1, 2, 2).act === 'hbfirst' && BP.advice(2, 2, 2).act === 'hbfirst' && BP.advice(2, 2, 0).act === 'pb', '1. 1-2 HP: Goombario first (Headbonk) kills; without the Headbonk, Power Bounce');
  let allPb = true; for (let h = 3; h <= 30; h++) for (let pb = 1; pb <= 3; pb++) if (BP.advice(h, pb, 2).act !== 'pb' || BP.advice(h, pb, 2, true).act !== 'pb') allPb = false;
  ok(allPb, '1. from 3 HP up, every turn: Power Bounce at once (waiting for the re-find and a planned frame never pays: ~10 s of shines)');
  const v30 = BP.V(30, 3, 2) / 30; ok(v30 > 47 && v30 < 53, '1. T1 from Mario\'s first menu: ' + v30.toFixed(1) + ' s expected (+ ~7.3 s from the message: ~57.5 s)');
  const a = c => BP.afterPb(30, c, 2, 2).partner, seq = [8, 10, 13, 14, 16, 18, 19, 21].map(c => c + ':' + a(c)).join(' ');
  ok(a(10) === 'dn' && a(13) === 'dn' && a(14) === 'hb' && a(18) === 'hb' && a(19) === 'dn', '1. Goombario after a T1 bounce of c: ' + seq + ' (Headbonk only where it saves a turn)');
  ok(BP.V(30, 3, 4) < BP.V(30, 3, 2) && BP.V(30, 3, 2) < BP.V(30, 3, 0), '1. a Super rank Headbonk (4) is faster, no Headbonk slower: ' + [4, 2, 0].map(k => (BP.V(30, 3, k) / 30).toFixed(1)).join(' / ') + ' s');
  ok(Math.abs(BP.pKill(10) - 0.794) < 0.01 && BP.pKill(8) === 1 && BP.pKill(20) < 0.002, '1. P(kill on a random frame): 10 HP ' + BP.pKill(10).toFixed(3) + ', 8 HP 1, 20 HP ' + BP.pKill(20).toFixed(4)); }
// ---- 2. Monte Carlo on blmodel.js
{ let x = 0x1234567; const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const bounce = h => { const s = (rnd() * 4294967296) >>> 0, nc = rnd() < 0.65 ? Math.floor(rnd() * 24) : Math.floor(rnd() * 48); return Math.min(h, blBounces(s, 0, { coinNext: nc, dmg0: 1, kmax: Math.max(1, h - 2), per: 26 })); };
  function fight(hb) {     // from Mario's first menu: the plan's choices, the blind presses' counts from the model
    let h = 30, pb = 3, t = 0, turns = 1;
    for (;;) {
      let pu = false; const ad = BP.advice(h, pb, hb);
      if (ad.act === 'hbfirst') { if (h <= hb) return { t: t + 6 + (h <= hb / 2 ? T.HB1 : T.HB2), turns }; t += T.HBF; h -= hb; pu = true; }
      const c = bounce(h); t += T.MENU + T.HIT0 + T.PER * (Math.min(c, h) - 1); if (c >= h) return { t, turns };
      const a = BP.afterPb(h, c, pb - 1, hb, pu); h -= c; pb--; turns++;
      if (pu) { t += T.NOP + T.ENEMY; continue; }
      if (a.partner === 'hb') { if (h <= hb) return { t: t + T.PBEND + (h <= hb / 2 ? T.HB1 : T.HB2), turns: turns - 1 }; t += T.PBEND + T.HB + T.ENEMY; h -= hb; }
      else t += T.PBEND + T.DN + T.ENEMY;
      if (pb === 0) return { t: t + BP.V(h, 0, hb), turns: turns + 1 };
    }
  }
  for (const hb of [2, 4, 0]) { const N = 3000, r = []; for (let i = 0; i < N; i++) r.push(fight(hb)); const m = r.reduce((a, o) => a + o.t, 0) / N / 30, tab = BP.V(30, 3, hb) / 30;
    const by = k => r.filter(o => o.turns === k).length / N;
    ok(Math.abs(m - tab) < 0.6, '2. Headbonk ' + hb + ': Monte Carlo on blmodel.js ' + m.toFixed(2) + ' s vs the table ' + tab.toFixed(2) + ' s (kill on T2 ' + (100 * by(2)).toFixed(0) + '%, T3 ' + (100 * by(3)).toFixed(0) + '%, T4+ ' + (100 * (1 - by(1) - by(2) - by(3))).toFixed(1) + '%)'); } }
// ---- 3. the bounce count from the coin's hide (console 12-09)
{ const A = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_1209_bl.json'))), B = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_1209_1534_bl.json')));
  const ev = (L, name) => L.filter(e => e.ev === name);
  const l1435 = A.logs.find(l => l.name === '14:35').events, back10 = ev(l1435, 'hcxCoinBack').find(e => e.ms > 9000).ms, back13 = ev(B.events, 'hcxCoinBack').find(e => e.ms > 9000).ms;
  const c10 = BP.hideCount(back10, 33.43), c13 = BP.hideCount(back13, 33.43);
  ok(c10.c === 10 && c13.c === 13 && Math.abs(c10.res) < 0.1 && Math.abs(c13.res) < 0.1, '3. the coin hidden ' + back10 + ' ms -> ' + c10.c + ' hits (the video: 10), ' + back13 + ' ms -> ' + c13.c + ' (13); residuals ' + c10.res + ', ' + c13.res);
  const dn = ev(l1435, 'hcxCoinBack').find(e => e.ms < 2500).ms;
  ok(BP.hideKind(back10) === 'pb' && BP.hideKind(dn) === 'none' && BP.hideKind(3600) === 'hb', '3. hide kinds: ' + back10 + ' ms a Power Bounce, ' + dn + ' ms (Do Nothing) nothing, 3600 ms a Headbonk'); }
// ---- 4. the frame pick with a lock
{ const row = (n, f) => { const r = new Int8Array(n + 5).fill(11); f(r); return r; };
  const PDx = [[0, 1]], PDf = [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]];
  const a = BP.pickFrame([row(60, () => {})], [1], PDf, 8, 2, 2, 60);
  const b = BP.pickFrame([row(60, r => { r[4 + 2] = 20; })], [1], PDx, 20, 2, 2, 60), b2 = BP.pickFrame([row(60, r => { r[4 + 2] = 20; })], [1], PDf, 20, 2, 2, 60);
  const c = BP.pickFrame([row(700, r => { r[600 + 2] = 20; })], [1], PDf, 20, 2, 2, 700);
  ok(a.k === 0 && a.p === 1, '4. need 8: now (any frame kills)');
  ok(b.k === 4 && b.p === 1 && b2.k === 4 && Math.abs(b2.p - 0.38) < 1e-9, '4. need 20, a 20 four frames on: wait for it (exact press: sure; the fitted spread: 38%)');
  ok(c.k === 0, '4. need 20, a 20 twenty seconds on: not worth the wait (press now, k ' + c.k + ')'); }
// ---- 5. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { const e = $(id); if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
    const st = () => { window.__hc.hcShow(); return $('hc-status').textContent; }, out = {};
    set('hc-boss', 'blooper'); await wait(300);
    out.on = $('hc-blplan').checked; out.noHold = window.BLPLAN.noHold(); out.mode = $('hc-mode').value; out.s0 = st(); out.boxShown = !$('hc-blplan-box').hidden;
    $('hc-blplan-new').click(); out.hp0 = +$('hc-hp').value;
    window.hcxCoinBack(10233); out.hp1 = +$('hc-hp').value; out.s1 = st(); out.stage1 = window.BLPLAN.stage;
    window.hcxCoinBack(1600); out.turn2 = window.BLPLAN.turn; out.s2 = st();
    window.hcxCoinBack(12867); out.hp2 = +$('hc-hp').value; out.s3 = st();
    window.hcxCoinBack(1500); out.s4 = st(); out.turn3 = window.BLPLAN.turn;
    document.querySelector('.hc-blplan-c[data-c="12"]').click(); out.hpFix = +$('hc-hp').value; out.stFix = window.BLPLAN.stage;
    // a lock on the T3 menu: Route test's Blooper plan (the least expected time to the kill)
    window.hcxSetLock('blooper', { t0: performance.now() - 5000, rate: 33.427, cands: [{ w: 1, s: 0x2468ace1, nc: 7, f0: 0 }] });
    const pl = window.hcxPlan('test'); out.plan = pl && { how: pl.how, g: pl.g, p: +pl.p.toFixed(3), wait: +pl.wait.toFixed(2) };
    set('hc-blplan', false); const pl2 = window.hcxPlan('test'); out.planOff = pl2 && { how: pl2.how, g: pl2.g }; out.noHoldOff = window.BLPLAN.noHold();
    set('hc-blplan', true); window.hcxSetLock('blooper', null);
    // Goombario first on a 2-HP Blooper: the Headbonk's hide kills it
    $('hc-blplan-new').click(); window.__blPlan.marioBounce(14, 'tap'); window.hcxCoinBack(1600); window.__blPlan.marioBounce(14, 'tap'); out.s5 = st(); window.hcxCoinBack(3600);
    out.afterHb = { hp: window.BLPLAN.hp, turn: window.BLPLAN.turn, stage: window.BLPLAN.stage };
    out.log = window.__tot.v106.SLOG.filter(e => /^blPlan/.test(e.ev)).map(e => e.ev + (e.c != null ? ':' + e.c : '') + (e.hp != null ? '/' + e.hp : ''));
    out.ver = $('ver').textContent; return out; });
  console.log('   ' + JSON.stringify({ s0: r.s0.slice(0, 260), s1: r.s1.slice(0, 220), s2: r.s2.slice(0, 200), s4: r.s4.slice(0, 160), plan: r.plan, planOff: r.planOff, log: r.log.slice(0, 14) }));
  ok(r.on && r.noHold && r.mode === 'route' && r.boxShown, '5. Blooper plan on by default, the message is not held, Route test');
  ok(/don.t hold the message/.test(r.s0) && /Power Bounce at once/.test(r.s0), '5. T1 guidance: don\'t hold, Power Bounce at once');
  ok(r.hp0 === 30 && r.hp1 === 20 && r.stage1 === 'partner' && /T1 bounce: 10/.test(r.s1) && /Goombario: Do Nothing/.test(r.s1), '5. a 10.2 s hide = 10 hits: 30 -> ' + r.hp1 + ' HP, "Goombario: Do Nothing"');
  ok(r.turn2 === 2 && /T2 · Blooper 20 HP: Power Bounce at once/.test(r.s2) && /kills now under 1%/.test(r.s2), '5. Do Nothing (1.6 s) -> T2 at 20 HP: Power Bounce at once');
  ok(r.hp2 === 7 && r.turn3 === 3 && /kills on any frame/.test(r.s4), '5. T2 13 hits (12.9 s hide) -> 7 HP; T3: kills on any frame');
  ok(r.hpFix === 8 && r.stFix === 'mario', '5. one tap on the T3 menu: the last bounce (T2) was 12, not 13 -> ' + r.hpFix + ' HP');
  ok(r.plan && r.plan.how === 'blplan' && r.plan.g === 8 && r.plan.p === 1, '5. with a lock: Route test\'s Blooper plan for the kill at 8 HP ' + JSON.stringify(r.plan));
  ok(r.planOff && r.planOff.how !== 'blplan' && !r.noHoldOff, '5. plan off: Route test\'s own plan, the hold planner back ' + JSON.stringify(r.planOff));
  ok(/Goombario: Headbonk — it kills/.test(r.s5) && r.afterHb.hp === 0 && r.afterHb.stage === 'done', '5. 14 + 14 hits: 2 HP left, "Goombario: Headbonk — it kills"; a 3.6 s hide (the Headbonk) -> down ' + JSON.stringify(r.afterHb));
  ok(/^v(2[4-9]|[3-9][0-9])/.test(r.ver), '5. header ' + r.ver); ok(!errs.length, '5. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + e); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0; }
