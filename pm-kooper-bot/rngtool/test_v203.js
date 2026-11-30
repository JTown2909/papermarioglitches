/* v203: (a) a lock off the previous fight's stream says so on the Charge panel (gapfNote -> CHG.info.offStream, chgShow), one on it does not;
 * (b) the % box shows the plans' track record for the claim's band (CAL_BUILT: 80-89% -> 71% of 31) and learns each outcome (calNote /
 * calOutcome; Jr. Troopa through jrPressOutcome). usage: PAGE=... node test_v203.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + (process.env.PAGE || process.argv[2]));
  const r = await p.evaluate(() => window.__tot.v111.ev(`(() => { const o = {}; const rp = CHG.replay; CHG.replay = null; try { localStorage.removeItem(GAPF_KEY); localStorage.removeItem(CAL_KEY); } catch (x) {}
    GAPF.dup = GAPF.jr = GAPF.hw = GAPF.p1 = null; const st0 = CHG.state;
    gapfNote('jr', 0x1777da2f, 1000); CHG.info = {}; CHG.state = 'locked'; gapfNote('hw', 0x5f16b23b, 144100); o.on = CHG.info.offStream; chgShow(); o.onTxt = /Check this lock/.test($('chg-status').innerHTML);
    GAPF.hw = null; CHG.info = {}; gapfNote('hw', 0x12345678, 144100); o.off = CHG.info.offStream; chgShow(); o.offTxt = $('chg-status').innerHTML.match(/Check this lock[^<]*/); CHG.state = st0; CHG.info = {}; chgShow();
    o.t85 = calText(0.85); o.t35 = calText(0.35); o.t95 = calText(0.95);
    calNote('fb14:4', 0.85); calOutcome('fb14:4', false); calNote('fb14:2', 0.86); calOutcome('fb14:2', true); calOutcome('fb14:2', true); o.after = calBand(0.85); o.n = calLoad().length;
    st.lastPress = { k: 5, onBeeps: true, p: 0.82 }; jrPressOutcome(5, true); jrPressOutcome(5, true); o.jr = calLoad().length;
    CHG.replay = rp; return o; })()`));
  console.log('     ' + JSON.stringify(r));
  ok(r.on === null && !r.onTxt, '(a) Hallway T1 on Jr. Troopa\'s stream (5988 steps): no warning');
  ok(r.off && r.off.kind === 'jh' && r.off.sec === 143 && r.offTxt && /Jr\. Troopa/.test(r.offTxt[0]), '(a) a seed off it: "Check this lock" on the panel');
  ok(r.t85 === ' · your runs: 71% of 31 at 80-89%' && r.t35 === '' && r.t95 === ' · your runs: 92% of 12 at 90-99%', '(b) the track record per band (none under ' + 8 + ' plans)');
  ok(r.n === 2 && r.after.n === 33 && r.after.k === 23, '(b) each outcome counted once (a miss, a dodge)');
  ok(r.jr === 3, '(b) a Jr. Troopa Close Call on the beeps is counted once');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
