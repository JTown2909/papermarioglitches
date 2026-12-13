/* v289 (charge_live/README.md v289): the Jr. carry does not use v284's coin spin-phase read unless window.__jrCph is set.
 * Console 12-13 13:02 (fixtures/console_1213_jr_1302.json, log 603482e5; the seed watch on the clip): the T2 lock 075aef94 was right and the
 * carry's RNG count equalled the watch's through T3's Syrup, yet live the doubt was 0.80 before any shine and 0.995 at the first phase
 * shine: no T3 plan, a blind Do Nothing, a death. The flash-only carry (this replay: the log holds no phase reads) plans T3.
 *  1. zwPh() is null on the Jr. carry, and the phase read again with window.__jrCph (other fights keep it).
 *  2. 13:02 from the T2 lock: T3's carry at doubt < 0.7 and a Close Call plan p > 0.8 before the runner's blind press.
 * usage: PAGE=.../timeout_timer_standalone.html node test_v289_jr_cph.js */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_jr_1302.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} window.__now = 1000; performance.now = () => window.__now; }, LOG.settings);
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(L => {
    const T = window.__tot, E = c => T.v111.ev(c), ev = L.events.slice(), res = { errs: [] };
    const fight = ev.find(x => x.ev === 'jrFight'), lk = ev.filter(e => e.ev === 'chargeLock' && e.t > fight.t - 3000)[1];
    const k = ev.filter(x => x.ev === 'jrChargeBurst' && x.t < lk.t).pop().k, hide = ev.find(x => x.ev === 'jrHide' && x.k === k);
    const nxt = ev.find(x => x.ev === 'jrInput' && x.k === k + 1), sc = ev.find(x => x.ev === 'jrStrategiesClosed' && x.k === k + 1);
    const i1 = T.RT().findIndex(s => (s.seq || 'ultra') === 'ultrapl' && s.jr === 1); let trigT = hide.at + 16 * 1000 / 30;
    for (let it = 0; it < 4; it++) {
      window.__now = lk.t; T.setStep(i1 + Math.floor(k / 2)); T.jrTrackerAt(parseInt(lk.best.seed, 16), lk.qs, trigT, k);
      const c = E(`Math.round(zwF(${sc.at}, R.PROFILES.jrcc_nothing.vanish + num('pfix') + jrFix()))`); if (c === nxt.c) break; trigT += (c - nxt.c) * E('chgRate()');
    }
    res.ph = [E("zw.fight === 'jr' && zwPh() === null"), E("window.__jrCph = true; zw.phK = null; const x = JSON.stringify(zwPh()) === JSON.stringify(cphFrames(t => zwF(t, 6), (zw.f0 || 0) - 2, 1e9)); window.__jrCph = false; zw.phK = null; x")];
    const press = ev.find(x => x.ev === 'jrStrategiesClosed' && x.k === k + 3);
    for (const e of ev.filter(e => e.t > lk.t && e.t < press.t).concat([{ t: press.t - 600, ev: '_plan' }]).sort((a, b) => a.t - b.t)) {
      window.__now = e.t;
      try {
        if (e.ev === '_plan') res.plan = { doubt: E('zwDoubt()'), plan: E("st.plan = null; st.planTry = 0; makePlan(); st.plan && st.plan.mix ? { target: st.plan.zwAbs, p: st.plan.mix.p } : null") };
        else if (e.ev === 'shine') E(`addShine(${e.at}, true)`);
        else if (e.ev === 'coinBack') E(`coinBack(${e.hiddenMs})`);
        else if (e.ev === 'jrStrategiesClosed') E(`jrScreenClosed(${e.at})`);
        else if (e.ev === 'jrHide') E(`jrHide(${e.at}, ${e.upMs})`);
      } catch (er) { res.errs.push(e.ev + ': ' + er); }
    }
    return res;
  }, LOG);
  ok(r.ph[0] && r.ph[1], '1. the phase read is off on the Jr. carry, on with window.__jrCph (the read frames: ' + JSON.stringify(r.ph) + ')');
  ok(!r.errs.length, '2. no replay errors ' + r.errs.slice(0, 1).join(''));
  ok(r.plan && r.plan.doubt < 0.7 && r.plan.plan && r.plan.plan.p > 0.8, '2. 13:02 T3: planned from the T2 lock (' + JSON.stringify(r.plan) + '; live: doubt 0.995, no plan)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
