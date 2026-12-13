/* v290 (charge_live/README.md v290): the coin spin-phase read on the zero-wait tracker (zwStep) held until its spin starts are read;
 * a late shine takes back its miss; one flag for every zwStep fight; the Hallway T3 bounce on FP 10.
 * Console 12-13 14:19 (fixtures/console_1213_hw_1419.json, log d9947d03, v289; the seed watch on the clip): Hallway T2 Time Out had doubt 1
 * from the T2 menu to the press (no plan, a blind press, Time Out failed). The phase read logs each spin start ~19 frames (630 ms) after
 * it (cphTick reads spin k once spin k + 1 has started); this replay feeds them with that lag, the tracker stepped every 250 ms (zwTick).
 *  1. zwCphOn: the Hallway on, the Duplighosts / Jr. / the walk off; window.__zwCph overrides all; window.__jrCph still turns Jr. on.
 *  2. 14:19 with the phase read: the doubt after the Spiny Flip under 0.1 (v289: 0.74 / 0.89, the late phase shine charged twice), under
 *     0.1 on the Time Out screen (v289: 1), a Time Out plan p > 0.9; the states left are on the seed watch's stream.
 *  3. The same with window.__zwCph = false.
 *  4. FP 10: the route row (s-hwfp) puts T3 on hwpb3 (3+ on every frame, top 4+), the turn text "Bounce x3+", the plan line's names;
 *     FP 7 keeps hwpb4 (aims at 5+).
 *  5. coinPhaseDraws logs its starts under 'starts' (the event keeps its name).
 * usage: PAGE=.../timeout_timer_standalone.html node test_v290_hw_cph.js */
const fs = require('fs'), path = require('path');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_hw_1419.json'), 'utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LAG_F = 18.8, TICK = 250;
async function replay(b, flag) {
  const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} window.__now = 1000; performance.now = () => window.__now; }, LOG.settings);
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(([L, flag, LAG_F, TICK]) => {
    if (flag != null) window.__zwCph = flag;
    const T = window.__tot, E = c => T.v111.ev(c), ev = L.events, res = { errs: [], d: [] };
    const lk = ev.find(e => e.ev === 'chargeLock'), zs = ev.find(e => e.ev === 'zwInput' && e.id === 'hw_spiny'), toIn = ev.find(e => e.ev === 'zwInput' && e.id === 'hw_to');
    const spClose = ev.find(e => e.ev === 'screenClosed' && e.step === 8), toClose = ev.find(e => e.ev === 'screenClosed' && e.step === 9);
    const D = []; for (const e of ev) if (e.ev === 'coinPhaseDraws') for (const [t, d, s] of e.starts) D.push({ t, d, s, c: e.conf }); D.sort((a, b) => a.t - b.t);
    const locks = ev.filter(e => e.ev === 'coinPhaseLock'), losts = ev.filter(e => e.ev === 'coinPhaseLost'), cov = [];
    for (const l of locks) { const n = losts.find(x => x.at > l.at); cov.push([l.at, n ? n.at - 1500 : 1e9]); }
    const i8 = T.RT().findIndex(s => s.turn === 'hw_spiny'); let trigT = 272678;
    for (let it = 0; it < 5; it++) {
      window.__now = lk.t; E('CPH.ev.length = 0; CPH.cov.length = 0; CPH.nEv = 0;'); T.setStep(i8); T.hwTrackerAt(parseInt(lk.best.seed, 16), lk.qs, trigT);
      const c = E(`Math.round(zwF(${spClose.at}, VAN.B() + num('pfix')))`); if (c === zs.c) break; trigT += (c - zs.c) * E('chgRate()');
    }
    res.on = E('zwPh() !== null || !CPH.ev.length');     // (no starts yet: zwPh is null either way)
    let di = 0; const F = 1000 / 29.97;
    const feed = now => { while (di < D.length && D[di].t + LAG_F * F <= now) { window.__x = D[di++]; E('CPH.ev.push({ t: __x.t, b: __x.t - 5.2 * 33.37, draw: __x.d < 0 ? null : !!__x.d, shine: __x.s < 0 ? null : !!__x.s, c: __x.c }); CPH.nEv++;'); }
      window.__cov = cov.filter(c => c[0] < now).map(c => [c[0], Math.min(c[1], now)]); E('CPH.cov = __cov.slice(); CPH.covFrom = null;'); };
    const ticks = []; for (let t = lk.t + 100; t < toClose.at; t += TICK) ticks.push({ t, ev: '_tick' });
    for (const e of ev.filter(e => e.t > lk.t && e.t <= toIn.t).concat(ticks).sort((a, b) => a.t - b.t)) {
      window.__now = e.t; feed(e.t); if (e.t > 280204 && e.t < 306190) E('V.steadyT = performance.now() - 30');
      try {
        if (e.ev === 'shine') E(`addShine(${e.at}, true)`);
        else if (e.ev === 'coinBack') E(`coinBack(${e.hiddenMs})`);
        else if (e.ev === 'screenClosed') E(`checkPress(${e.at})`);
        else if (e.ev === '_tick') {
          E('zw.on && zwStates(performance.now())');
          if (E('routeStep') === i8 + 1 && (!res.d.length || e.t - res.d[res.d.length - 1].t >= 490)) {
            const pl = E("st.plan = null; st.planTry = 0; makePlan(); st.plan && st.plan.mix ? { target: st.plan.zwAbs, p: st.plan.mix.p } : null");
            res.d.push({ t: e.t, d: E('zwDoubt()'), pl, S: E('zwStatesAt(zwHorizon(performance.now())).list.map(q => (q.s >>> 0).toString(16))') });
          }
        }
      } catch (er) { res.errs.push(e.ev + ': ' + er); }
    }
    res.ph = E('zwPh() !== null');
    return res;
  }, [LOG, flag, LAG_F, TICK]);
  await p.close(); r.pageErrs = errs; return r;
}
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch();
  // 1. the flag
  { const p = await b.newPage(); await p.goto('file://' + PAGE);
    const g = await p.evaluate(() => { const E = c => window.__tot.v111.ev(c), o = {};
      for (const f of ['hw', 'dup', 'jr', 'walk']) o[f] = E(`zw.fight = '${f}'; zwCphOn()`);
      window.__zwCph = false; o.hwOff = E("zw.fight = 'hw'; zwCphOn()"); window.__zwCph = true; o.dupOn = E("zw.fight = 'dup'; zwCphOn()"); delete window.__zwCph;
      window.__jrCph = true; o.jrOn = E("zw.fight = 'jr'; zwCphOn()"); delete window.__jrCph;
      // 5. the log key
      const n0 = E('SLOG.length'); E("CPH.logQ.push([1, 1, 0]); cphFlushLog()"); const l = E('SLOG.slice(' + n0 + ')').pop(); o.log = l && l.ev === 'coinPhaseDraws' && Array.isArray(l.starts);
      return o; });
    ok(g.hw && !g.dup && !g.jr && !g.walk && !g.hwOff && g.dupOn && g.jrOn, '1. zwCphOn: Hallway on, Duplighosts / Jr. / walk off, __zwCph overrides, __jrCph turns Jr. on (' + JSON.stringify(g) + ')');
    ok(g.log, "5. coinPhaseDraws keeps its name and logs the starts under 'starts'");
    await p.close(); }
  // 2-3. the 14:19 Hallway
  const W = new Set(LOG.watch.seeds);
  for (const [flag, name] of [[null, '2. with the phase read'], [false, '3. window.__zwCph = false']]) {
    const r = await replay(b, flag), first = r.d[0], last = r.d[r.d.length - 1], screen = r.d.filter(x => x.t > 288000);
    ok(!r.errs.length && !r.pageErrs.length, name + ': no errors ' + r.errs.concat(r.pageErrs).slice(0, 2).join(' | '));
    ok(flag === false ? !r.ph : r.ph, name + ': the read is ' + (flag === false ? 'off' : 'on') + ' on the Hallway');
    ok(first && first.d < 0.1, name + ': doubt after the Spiny Flip ' + (first && first.d.toFixed(3)) + ' (v289 replayed: 0.74 / 0.89)');
    ok(screen.length && screen.every(x => x.d < 0.1 && x.pl && x.pl.p > 0.85), name + ': on the Time Out screen (288-306 s) doubt < 0.1 and a plan every time (max doubt ' + Math.max(...screen.map(x => x.d)).toFixed(3) + ', plans ' + [...new Set(screen.map(x => x.pl && x.pl.target + '@' + x.pl.p.toFixed(2)))].join(' ') + '; live v289: doubt 1, no plan)');
    ok(last && last.S.length && last.S.every(s => W.has(s)), name + ': the states left are on the seed watch stream (' + (last && last.S.join(' ')) + ')');
  }
  // 4. FP 10
  { const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, LOG.settings);
    await p.goto('file://' + PAGE);
    const f = await p.evaluate(() => { const T = window.__tot, E = c => T.v111.ev(c), o = {};
      const i3 = T.RT().findIndex(s => s.hwfp); T.setStep(i3); o.p7 = E('PROF().id'); o.text7 = E("$('route-list').textContent.includes('T3: Bounce x5')");
      o.rows = document.querySelectorAll('[data-hwfp]').length;
      document.querySelector('[data-hwfp="10"]').click(); o.v = E("$('s-hwfp').value"); o.saved = JSON.parse(localStorage.getItem('tot-settings')).hwfp;
      o.p10 = E('PROF().id'); o.text10 = E("$('route-list').textContent.includes('T3: Bounce x3+')"); o.help = E("$('fight-help').textContent.includes('3+ (FP 10')"); o.legend = E("$('legend4-text').textContent");
      o.top = E("R.TOP.hwpb3"); let all = true; for (let k = 0; k < 20; k++) { const s = (Math.imul(k + 1, 2654435761) >>> 0); const t = E(`fastTable(${s}, ${k}, 0, 0, 300, R.PROFILES.hwpb3)`); if (!Array.from(t).every(Boolean)) all = false; } o.all3 = all;
      let some4 = 0; for (let k = 0; k < 20; k++) { const s = (Math.imul(k + 7, 2246822519) >>> 0); some4 += Array.from(E(`fastTable(${s}, ${k}, 0, 0, 300, R.PROFILES.hwpb4)`)).filter(Boolean).length; } o.share4 = some4 / (20 * 301);
      o.line = E("ppText({ p: 0.97, p4: 0.8, pp: 1, pp4: 0.86, ppStates: 1, win: 40, win4: 3, doubt: 0.02 }, 'hwpb3')"); o.line7 = E("ppText({ p: 0.8, p4: 0.4, pp: 0.9, pp4: 0.5, ppStates: 1, win: 3, win4: 1, doubt: 0.02 }, 'hwpb4')");
      o.zw = E("ZW_BLIND.hwpb3 === 1 && KEY_LATER_S.hwpb3 === 6");
      document.querySelector('[data-hwfp="7"]').click(); o.back = E('PROF().id');
      return o; });
    ok(f.p7 === 'hwpb4' && f.text7 && f.rows === 2, '4. FP 7 (default): T3 on hwpb4 (aims at 5+), "Bounce x5", two FP rows (' + JSON.stringify({ p7: f.p7, rows: f.rows }) + ')');
    ok(f.v === '10' && f.saved === '10' && f.p10 === 'hwpb3' && f.text10 && f.help && f.legend === 'top band: 4+ bounces', '4. FP 10 row: saved, T3 on hwpb3, "Bounce x3+", the step help and the legend (' + JSON.stringify({ v: f.v, saved: f.saved, p10: f.p10, help: f.help, legend: f.legend }) + ')');
    ok(f.top === 'hwpb4' && f.all3 && f.share4 > 0.5 && f.share4 < 1 && f.zw, '4. hwpb3: 3+ on every frame (20 seeds), the top band 4+ (' + f.share4.toFixed(2) + ' of frames)');
    ok(/3\+ bounces/.test(f.line) && /4\+/.test(f.line) && /4\+ bounces/.test(f.line7) && /5\+/.test(f.line7), '4. the plan line names the target (' + f.line + ' | ' + f.line7 + ')');
    ok(f.back === 'hwpb4' && !errs.length, '4. back to FP 7: hwpb4; no page errors ' + errs.slice(0, 2).join(' | '));
    await p.close(); }
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
