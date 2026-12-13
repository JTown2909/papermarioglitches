/* v288 (charge_live/README.md v288): Mario's item turn on the Jr. Troopa routes is not always the route's item. Console 12-13 12:58
 * (fixtures/console_1213_jr_maple.json, Ultra Boots partnerless, log f9511490): Mario died on T5's Close Call, the runner took Maple
 * Syrup at T6 (full HP after the Life Shroom) instead of Whacka's Bump; the carry had Whacka's 22 sparkles, the game drew 10, and T7's
 * Power Bounce planned nothing (doubt 1).
 *  1. pmrng_core.js: every healing item draws N x [359, 10, 10] on +118 (emulator, jr_item_log.py): Whacka 22, Syrup 10, Mushroom 12,
 *     Super / Life Shroom 15, Ultra 35.
 *  2. The log replayed from its T5 lock: v287 (window.__jrItemOff, Whacka only) ends at doubt >= 0.9 with no T7 plan; the T6 tap
 *     "Syrup" keeps the carry (doubt < 0.5) and plans T7; untapped, the split holds every item (5 x the states) with Syrup 0.8 after
 *     the death, and the states the runner's press read gives are the tapped run's.
 *  3. jrItemPick after the confirm drops the other items' states; the Charge panel shows the item buttons.
 * usage: PAGE=.../timeout_timer_standalone.html node test_v288_jr_item.js */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_jr_maple.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  // the replay from the log's T5 lock (k 8), its clock set so T5's Do Nothing reads where live read it (c 289)
  const run = async ovr => {
    const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} window.__now = 1000; performance.now = () => window.__now; }, LOG.settings);
    await p.goto('file://' + PAGE);
    const r = await p.evaluate(([L, ovr]) => {
      const T = window.__tot, E = c => T.v111.ev(c), ev = L.events.slice(), res = { errs: [], plans: [] };
      const lk = ev.filter(e => e.ev === 'chargeLock')[3], k = ev.filter(x => x.ev === 'jrChargeBurst' && x.t < lk.t).pop().k;
      const hide = ev.find(x => x.ev === 'jrHide' && x.k === k), nxt = ev.find(x => x.ev === 'jrInput' && x.k === k + 1), sc = ev.find(x => x.ev === 'jrStrategiesClosed' && x.k === k + 1);
      const i1 = T.RT().findIndex(s => (s.seq || 'ultra') === 'ultrapl' && s.jr === 1); let trigT = hide.at + 16 * 1000 / 30;
      for (let it = 0; it < 4; it++) {
        window.__now = lk.t; T.setStep(i1 + Math.floor(k / 2)); T.jrTrackerAt(parseInt(lk.best.seed, 16), lk.qs, trigT, k);
        const c = E(`Math.round(zwF(${sc.at}, R.PROFILES.jrcc_nothing.vanish + num('pfix') + jrFix()))`); if (c === nxt.c) break; trigT += (c - nxt.c) * E('chgRate()');
      }
      if (ovr.off) E('window.__jrItemOff = true');
      if (ovr.pickBefore) E(`JRT.itemPick = { 10: '${ovr.pickBefore}' }`);
      const all = ev.filter(e => e.t > lk.t).concat([255000, 258500, 261000, 261800].map(t => ({ t, ev: '_plan' }))).sort((a, b) => a.t - b.t);
      for (const e of all) {
        window.__now = e.t;
        try {
          if (e.ev === '_plan') res.plans.push({ t: e.t, doubt: E('zwDoubt()'), plan: E("st.plan = null; st.planTry = 0; makePlan(); st.plan && st.plan.mix ? { target: st.plan.zwAbs, p: st.plan.mix.p, p4: st.plan.mix.p4 } : null") });
          else if (e.ev === 'shine') E(`addShine(${e.at}, true)`);
          else if (e.ev === 'coinBack') E(`coinBack(${e.hiddenMs})`);
          else if (e.ev === 'jrStrategiesClosed') E(`jrScreenClosed(${e.at})`);
          else if (e.ev === 'jrHide') {
            E(`jrHide(${e.at}, ${e.upMs})`);
            if (e.k === 10) {
              res.t6 = E('({ n: zw.parts.length, prior: jrItemPrior(10), shares: [...(jrItemShares(10) || [])], line: jrItemLine() })');
              if (ovr.pickAfter) { res.pick = E(`jrItemPick(10, '${ovr.pickAfter}')`); res.afterPick = E("({ n: zw.parts.length, other: zw.parts.filter(p => (JR_ITEM.get(p) || {}).id !== '" + ovr.pickAfter + "').length, line: jrItemLine() })"); }
            }
          }
          else if (e.ev === 'jrOutcome' && !e.dodge) E(`JRT.ccPend = null; jrDeath(${e.k}, ${e.frames})`);
        } catch (er) { res.errs.push(e.ev + ': ' + er); }
      }
      res.inputs = T.SLOG.filter(x => x.t >= lk.t && x.ev === 'jrInput').map(x => [x.k, x.id, x.c, x.particles]);
      res.picks = T.SLOG.filter(x => x.t >= lk.t && x.ev === 'jrItemPick');
      return res;
    }, [LOG, ovr]);
    await p.close(); return r;
  };
  // 1. the core
  const core = require('./pmrng_core.js'), TU = core.TURNS || (core.R && core.R.TURNS);
  const sp = id => TU && TU[id] && TU[id].pre[118] ? TU[id].pre[118].length / 3 : null;
  ok(TU && sp('nb_whacka') === 22 && sp('nb_syrup') === 10 && sp('item_mush') === 12 && sp('item_super') === 15 && sp('item_ultra') === 35 &&
     ['nb_syrup', 'item_mush', 'item_super', 'item_ultra'].every(id => Object.keys(TU[id].pre).join() === '118' && TU[id].pre[118].every((x, i) => x === [359, 10, 10][i % 3])),
     '1. the healing items\' sparkles on +118: Whacka 22, Syrup 10, Mushroom 12, Super / Life 15, Ultra 35 (' + ['nb_whacka', 'nb_syrup', 'item_mush', 'item_super', 'item_ultra'].map(sp).join(' / ') + ')');
  // 2. the replay
  const v287 = await run({ off: true }), tap = await run({ pickBefore: 'nb_syrup' }), auto = await run({}), after = await run({ pickAfter: 'nb_syrup' });
  const last = r => r.plans[r.plans.length - 1], inp = (r, k) => (r.inputs.find(x => x[0] === k) || []);
  console.log('     v287', JSON.stringify(last(v287)), '| tap', JSON.stringify(last(tap)), '| auto', JSON.stringify(last(auto)), '| T6 inputs', JSON.stringify([v287, tap, auto].map(r => inp(r, 10))));
  ok(![v287, tap, auto, after].some(r => r.errs.length), '2. no replay errors ' + [v287, tap, auto, after].map(r => r.errs.slice(0, 1).join('')).join(''));
  ok(inp(v287, 10)[2] === 786 && inp(v287, 11)[2] === 958 && inp(v287, 12)[2] === 1318, '2. T6 Whacka / Do Nothing / T7 read where live read them (786, 958, 1318)');
  ok(last(v287).doubt >= 0.9 && !last(v287).plan, '2. v287 (Whacka only): T7 doubt ' + last(v287).doubt.toFixed(3) + ', no plan (live: doubt 1)');
  ok(last(tap).doubt < 0.5 && last(tap).plan && last(tap).plan.p > 0.7, '2. Syrup tapped: T7 doubt ' + last(tap).doubt.toFixed(3) + ', planned ' + JSON.stringify(last(tap).plan));
  const pr = new Map(auto.t6.prior);
  ok(auto.t6 && Math.abs(pr.get('nb_syrup') - 0.8) < 1e-9 && Math.abs(pr.get('nb_whacka') - 0.15) < 1e-9 && auto.t6.prior.length === 5 && inp(auto, 10)[3] > 4 * inp(v287, 10)[3],
     '2. untapped, after the T5 death: every item split in (Syrup 0.8, Whacka 0.15; ' + inp(auto, 10)[3] + ' states vs ' + inp(v287, 10)[3] + ')');
  ok(last(auto).doubt < last(v287).doubt - 0.3, '2. untapped, the carry still fits the coin at T7 (doubt ' + last(auto).doubt.toFixed(3) + ' vs v287 ' + last(v287).doubt.toFixed(3) + ')');
  // 3. the tap after the confirm, the buttons
  ok(after.pick === true && after.afterPick && after.afterPick.other === 0 && after.afterPick.n > 0 && after.picks.length === 1, '3. jrItemPick after the T6 confirm keeps only the Syrup states (' + JSON.stringify(after.afterPick && { n: after.afterPick.n, other: after.afterPick.other }) + ')');
  ok(/data-jritem="nb_syrup"/.test(auto.t6.line) && /data-jritem="item_ultra"/.test(auto.t6.line) && /Maple \/ Honey Syrup likeliest/.test(auto.t6.line) && / on"[^>]*data-jritem="nb_syrup"/.test(after.afterPick.line), '3. the Charge panel line: the five item buttons, the likeliest named, the tapped one marked');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
