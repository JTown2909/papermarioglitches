/* v269 (README v269): console 2026-12-12 15:43 on v268 with the fp seed watch on screen ("the rng address may be skipping frames when bowser
 * uses his fire attack ... t7 had a 5 cap into a fluke win by a random close call into a 5 cap"). The watch's truth: fixtures/v269_watch.json.
 * 0. The stream: the watch's seeds are one LCG stream (its two misread jumps bridge in 3 steps); during the T6 Fire Breath the display
 *    trails the model by a few steps and catches up exactly (a display lag, no skipped RNG).
 * 1. T6: the lock 0e7966d9 is the seed before the first sparkle creation; the hypothesis the watch follows (s48 4b33cb05, nc 69, ph 81/111)
 *    is among the page's; the Fire Breath AI at E 271: P 258 (read 257.81, planned 258).
 * 2. T7: the first hit of target A 808 lands where the watch jumps 11 draws (video 7488); the true state gives 5 on 808, 6 on 809 / 810;
 *    the page planned 810 with FB2_UB_PB 1 (beeps a frame sooner) and read 810.45 (809.45 without the frame).
 * 3. FB2_UB_PB is 0: a live Ultra Boots trigger plans and reads the Power Bounce on the T6 clock alone.
 * usage: node test_v269_ub.js   (PAGE=... for another build; exit 77 without the page) */
'use strict';
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/v269_watch.json'), 'utf8'));
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/' + FX.log;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE)) { console.log('(skipped: no page at ' + PAGE + ')'); process.exit(77); }
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, (Lg && Lg.settings) || { prof: 'endgame', boots: 'ultra' });
  await p.goto('file://' + PAGE);
  const ev = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await ev('VERSION') >= 'v269', 'page v269+');
  await p.evaluate(fx => { window.__FX = fx; }, FX);

  // ---- 0. the stream, and the display lag in the Fire Breath
  { const r = JSON.parse(await ev(`(() => { const X = window.__FX, steps = (a, b) => { let s = parseInt(a, 16) >>> 0; const t = parseInt(b, 16) >>> 0; for (let i = 0; i < 100000; i++) { if (s === t) return i; s = R.adv(s) >>> 0; } return -1; };
      const out = { lock: steps(X.r0.seed, X.lock), s48: steps(X.lock, X.s48.seed), hit: steps(X.s48.seed, X.t7.hit.seed), jump: steps(X.t7.hit.before, X.t7.hit.seed), mis: X.misreads.map(m => steps(m[0], m[1])) };
      // the model's stream index per game frame through T6 (idle from 61, the Fire Breath at E 271), against the watch in the Fire Breath
      const idx = new Map(); { let s = parseInt(X.s48.seed, 16) >>> 0; for (let i = 0; i < 20000; i++) { if (!idx.has(s)) idx.set(s, i); s = R.adv(s) >>> 0; } }
      const S = { s: parseInt(X.s48.seed, 16) | 0, nc: X.s48.nc }; fb2Idle(S, 61, X.t6.E, X.s48.ph); const a = fb2AI({ s: S.s, nc: S.nc }, X.t6.E, X.s48.ph, false, true, true);
      out.ai = { atk: a.atk, lucky: a.lucky, T: a.T, menu: a.menu };
      const model = new Map(); { const S2 = { s: a.S.s, nc: a.S.nc }; for (let f = a.T + 1; f < a.T + 140; f++) { model.set(f, idx.get(S2.s >>> 0)); fb2Frame1(S2, f, X.s48.ph); } }
      const lag = []; for (const [v, sd] of X.watchFire) { const f = Math.round((v - X.line.a) / X.line.b), m = model.get(f), w = idx.get(parseInt(sd, 16) >>> 0); if (m != null && w != null) lag.push([f, m - w]); }
      out.lagIn = Math.max(...lag.filter(x => x[0] < 390).map(x => x[1])); out.lagAfter = lag.filter(x => x[0] >= 400).map(x => x[1]); out.n = lag.length; out.lag = lag; return JSON.stringify(out); })()`));
    ok(r.lock === 1 && r.s48 > 0 && r.hit > r.s48 && r.jump === 12 && r.mis.every(x => x === 3), '0. one stream: lock = R0 + 1, s48 + ' + r.s48 + ', the T7 hit + ' + r.hit + ' (the hit frame jumps ' + r.jump + ' = 11 draws + its step); misreads bridge in ' + r.mis.join(' / '));
    ok(r.ai.atk === 'fire' && r.ai.lucky && r.ai.T === FX.t6.T && r.ai.menu === FX.t6.menu, '0. T6 Fire Breath at E ' + FX.t6.E + ': test ' + r.ai.T + ', T7 menu ' + r.ai.menu);
    ok(r.n > 50 && r.lagIn >= 2 && r.lagAfter.length > 5 && r.lagAfter.every(x => Math.abs(x) <= 2), (process.env.V ? JSON.stringify(r.lag) + ' ' : '') + '0. in the Fire Breath the watch trails the model by up to ' + r.lagIn + ' steps, then matches (' + r.lagAfter.length + ' frames after 400 within 2 steps, the video-to-frame rounding): a display lag, no skipped RNG');
  }

  // ---- 1-2. the log against the truth
  if (Lg) { const E = Lg.events, cap = Lg.chargeCaptures.find(c => c.prof === 'fb2'), cf = E.find(e => e.ev === 'fb2Confirm'), tr = E.filter(e => e.ev === 'chargeTrigger' && e.t < cf.t).pop();
    const ps = E.filter(e => e.ev === 'pressShow' && /T7/.test(e.label)).pop(), pr = E.find(e => e.ev === 'press' && e.prof === 'fb2');
    ok(cap.result.seed === FX.lock && cf.c === FX.t6.pageRead && cf.planned === FX.t6.planned, '1. T6: lock ' + cap.result.seed + ', read ' + cf.c + ' (planned ' + cf.planned + '; true ' + FX.t6.P + ': ' + (FX.t6.P - cf.c).toFixed(2) + ')');
    ok(ps.target === FX.t7.planned && ps.c === FX.t7.pageRead && pr.pbD === 1, '2. T7: planned ' + ps.target + ', read ' + ps.c + ' with pbD ' + pr.pbD + ' (true ' + FX.t7.d + ': ' + (FX.t7.d - ps.c).toFixed(2) + ', ' + (FX.t7.d - ps.c + 1).toFixed(2) + ' without the frame)');
    const q = await b.newPage(); q.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400)));
    await q.addInitScript(s => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); }, Lg.settings); await q.goto('file://' + PAGE);
    const r = await q.evaluate(async ({ cap, dt, X }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false }; window.__FX = X;
      return JSON.parse(ev(`(() => { const X = window.__FX, s48 = parseInt(X.s48.seed, 16) | 0; const h = FB2.hyps.find(h => (h.s | 0) === s48 && h.nc === X.s48.nc && h.ph[0] === X.s48.ph[0] && h.ph[1] === X.s48.ph[1]);
        const S = { s: s48, nc: X.s48.nc }; fb2Idle(S, 61, X.t6.E, X.s48.ph); const a = fb2AI({ s: S.s, nc: S.nc }, X.t6.E, X.s48.ph, false, true, true);
        const bn = {}; for (let d = 806; d <= 811; d++) bn[d] = fb2PB({ s: a.S.s, nc: a.S.nc }, a.T + 1, d, X.s48.ph);
        // the first hit's 11 draws (frame d + 45, after that frame's bolts) end on the seed the watch shows at video 7488
        const S2 = { s: a.S.s, nc: a.S.nc }; fb2Idle(S2, a.T + 1, X.t7.hitFrame, X.s48.ph); for (let i = fb2nb(X.t7.hitFrame, X.s48.ph[0], X.s48.ph[1]); i; i--) S2.s = R.randInt(S2.s, 359)[0];
        let s2 = S2.s; for (let k = 0; k < 11; k++) s2 = R.randInt(s2, 359)[0]; let near = -1; { let s = s2 >>> 0; const t = parseInt(X.t7.hit.seed, 16) >>> 0; for (let i = 0; i < 4; i++) { if (s === t) { near = i; break; } s = R.adv(s) >>> 0; } }
        return JSON.stringify({ lock: true, hyp: !!h, nh: FB2.hyps.length, bn, near }); })()`)); }, { cap, dt: cf.t - tr.t, X: FX });
    await q.close();
    ok(r.lock && r.hyp, '1. the replayed T6 lock carries the watch\'s hypothesis (of ' + r.nh + ')');
    ok(r.near >= 0 && r.near <= 1, '2. target A ' + FX.t7.d + ': its first hit\'s 11 draws reach the watch\'s seed at video ' + FX.t7.hit.v + ' (+' + r.near + ')');
    ok(r.bn[808] === 5 && r.bn[809] === 6 && r.bn[810] === 6, '2. the true state\'s bounces ' + JSON.stringify(r.bn) + ': the press on 808 (beeps a frame sooner than v263\'s) gave the 5');
  }

  // ---- 3. FB2_UB_PB 0
  { const r = JSON.parse(await ev(`(() => { const sv = CHG.trig; CHG.trig = { t: 100000, hideT: 99550 }; const o = { pb: fb2PbD(), d0: fb2D0(), k: FB2_UB_PB }; window.__fb2UbPb = 1; o.ovr = fb2PbD(); window.__fb2UbPb = undefined; CHG.trig = sv; return JSON.stringify(o); })()`));
    ok(r.k === 0 && r.pb === 0 && r.d0 === 1 && r.ovr === 1, '3. FB2_UB_PB ' + r.k + ': a live Ultra Boots trigger reads the bounce on FB2_UB_D0 ' + r.d0 + ' alone (window.__fb2UbPb = 1 brings v264-v268 back: ' + r.ovr + ')'); }

  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
