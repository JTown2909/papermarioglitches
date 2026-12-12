/* v272 (README v272): console 2026-12-12 17:18 on v271 (Ultra Boots; Mario on 3 HP after Bowser's T5 hit). "great except for turn 6 which was
 * slow and a 50/50, then turn 7 never triggered, but i got a lucky 6 cap anyway".
 * 0. The log: T6 held 5.5 s on the Strategies screen (v253; its 74% frame 189 passed, the bolt reads never told the states apart), then 342 at
 *    55%; dodged; the attack read "not a Fire Breath" (kept 0.117); "No edge" at doubt 0.795 -> 0.995 and no T7 plan for the 32 s to the
 *    runner's Power Bounce.
 * 1. The T6 capture replayed with the log's shines, dodge and attack read: the four shines in Bowser's turn (every 48 frames) fit none of the
 *    1002 states; v271 (window.__fb2CoinOffNo) weighs them in: doubt 0.99+; v272 leaves that coin out on the Claw / Body Slam branch: doubt
 *    under 0.5, fb2T7CoinOff logged, and T7 weighs its states again (v273: on the replay's own clock its best is 33% - it says "no edge"
 *    for its frames rather than "no state fits"; v272's 63% was the replay's clock drifting).
 * 2. The Fire Breath branch (attack read "fire") keeps the coin: the same doubt as v271.
 * (v273: the confirm and the shines are placed on the replay's own clock - the trigger picture's time plus the live trigger-to-confirm time - not
 *  on the time the replay ended, which moved them a few frames with the machine's load)
 * usage: node test_v272_ub.js [17:18 log]   (PAGE=... for another build) */
'use strict';
const fs = require('fs');
const PAGE = process.env.PAGE || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.argv[2] || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/c4ee8e32-ChargeTime-v271-2026-12-12_17-18-33.json';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  if (!fs.existsSync(PAGE) || !fs.existsSync(LOG)) { console.log('(skipped: no page or log)'); process.exit(77); }
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), E = Lg.events, f = (k, pr) => E.find(e => e.ev === k && (!pr || pr(e))), fa = k => E.filter(e => e.ev === k);
  // ---- 0. the log
  const lk = f('fb2Lock'), un = fa('fb2DnUnsure'), pl = f('fb2PlanP'), cf = f('fb2Confirm'), dg = f('fb2Dodged'), at = f('fb2T6Attack'), ne = fa('fb2NoEdge');
  ok(un.length === 5 && un[0].k === 189 && un[0].p === 0.743 && pl.k === 342 && Math.abs(pl.p - 0.547) < 0.001 && pl.t - lk.t === 5467, '0. T6: held ' + (pl.t - lk.t) + ' ms (first frame 189 at ' + un[0].p + '), then 342 at ' + pl.p.toFixed(3));
  ok(cf.c === 341.07 && dg && at.fire === false && at.kept === 0.117 && ne.map(e => e.doubt).join() === '0.795,0.995' && !f('fb2PlanT7') && !f('fb2T7LaterPick'), '0. dodged; the attack not a Fire Breath (kept ' + at.kept + '); No edge at ' + ne.map(e => e.doubt).join(' -> ') + '; no T7 plan');
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const run = async (opts) => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
    await p.addInitScript(s => { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); }, Lg.settings); await p.goto('file://' + PAGE);
    const cap = Lg.chargeCaptures.find(c => c.prof === 'fb2'), tr = E.filter(e => e.ev === 'chargeTrigger' && e.t < cf.t).pop(), rel = x => x - cf.t;
    const sh = E.filter(e => e.ev === 'shine' && e.at > tr.t).map(e => rel(e.at));
    const r = await p.evaluate(async ({ cap, dt, c6, sh, dod, opts }) => { const T = window.__tot, ev = T.v111.ev; T.v106.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k')"));
      await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      const now = +ev("CHG.trig.tRaw") + dt; ev(`fb2Confirm(${now}, ${c6})`); ev('cancelBeeps()'); window.__R = { now, sh, dod }; if (opts.old) window.__fb2CoinOffNo = true;
      return JSON.parse(ev(`(() => { const { now, sh, dod } = window.__R, T7 = FB2.t7; if (FB2.kSeen == null || FB2.kSeen < 0) FB2.kSeen = 89; FB2.taps = FB2.taps.filter(x => x < fb2Pic(now) - 30); for (const x of sh) if (x > 0) fb2Tap(now + x);
        T7.outcome = 'dodge'; T7.outT = now + dod; T7.atkSeen = ${opts.fire ? 'true' : 'false'}; for (const o of T7.states) if ((o.a.atk === 'fire') !== ${opts.fire ? 'true' : 'false'}) o.w *= FB2_ATKW;
        const cut = fb2Pic(now + dod), TT = FB2.taps.filter(x => x > cut && x < cut + 160); let fit = 0; for (const o of T7.states) { const S = { s: o.a.S.s, nc: o.a.S.nc, coins: o.a.S.coins.slice() }; fb2Idle(S, o.a.T + 1, Math.ceil(cut + 170), o.h.ph); const shn = S.coins.filter(c => c[1]).map(c => c[0] + (o.l || 0)); if (TT.some(x => shn.some(g => x - g >= -2 && x - g <= 3.5))) fit++; }
        const K = fb2Prune(fb2Pic(now + 8100)); window.__t7WaitTest = true; const PL = [12000, 16000, 20000, 24000, 28000, 32000].map(ms => { const P = fb2PlanT7(fb2Pic(now + ms)); return P && { at: Math.round(ms / 1000), d: P.d, p7: P.p7 != null ? +P.p7.toFixed(3) : null, none: P.none }; }), P = PL.filter(x => x && x.p7 != null).sort((a, b) => b.p7 - a.p7)[0] || PL[1];
        return JSON.stringify({ n: T7.states.length, tt: TT.map(x => +x.toFixed(1)), fit, doubt: +(K.doubt || 0).toFixed(3), coinOff: !!K.coinOff, logged: SLOG.filter(e => e.ev === 'fb2T7CoinOff').length, plan: P, plans: PL }); })()`)); }, { cap, dt: cf.t - tr.t, c6: cf.c, sh, dod: rel(dg.t), opts });
    await p.close(); return r; };
  const o = await run({ old: true }), n = await run({}), fi = await run({ fire: true }), fo = await run({ fire: true, old: true });
  console.log(JSON.stringify({ o, n, fi, fo }));
  ok(n.tt.length === 4 && n.tt.every((x, i) => !i || Math.abs(x - n.tt[i - 1] - 48) < 1) && n.fit === 0, '1. the shines in Bowser\'s turn ' + n.tt.join(', ') + ' (every 48 frames) fit none of the ' + n.n + ' states');
  ok(o.doubt >= 0.99 && !o.coinOff && o.logged === 0, '1. v271 (window.__fb2CoinOffNo): doubt ' + o.doubt + ', plan ' + JSON.stringify(o.plan));
  ok(n.doubt < 0.5 && n.coinOff && n.logged === 1 && n.plans.every(x => x && x.d != null && x.none !== 'no state fits') && n.plan.p7 > 0.25, '1. v272: the coin left out on the Claw branch: doubt ' + n.doubt + ', fb2T7CoinOff, T7\'s best plan from 12 to 32 s after the confirm ' + JSON.stringify(n.plan));
  ok(fi.doubt === fo.doubt && !fi.coinOff && fi.logged === 0, '2. the Fire Breath branch keeps the coin: doubt ' + fi.doubt + ' (v271 ' + fo.doubt + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0;
})();
