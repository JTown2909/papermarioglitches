// press_spread.js: the learned press spread (prior sd 0.96, pooled per-lever residuals, clamps), psPD's shape, the old PRESS_ERR
// behind __psOff, the weak-window text and log, and that the page wires it in (pressDist fallback, leverAdd hook, the planners).
const fs = require('fs'), path = require('path'), vm = require('vm');
const SRC = fs.readFileSync(path.join(__dirname, 'charge_live/press_spread.js'), 'utf8');
const PAGE = fs.readFileSync(path.join(__dirname, 'page_template.html'), 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
function ctx() {
  const store = {}, logs = [];
  const c = { window: {}, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    PRESS_ERR: [[-1, 0.25], [0, 0.5], [1, 0.25]], slog: (k, o) => logs.push([k, o]), Math, JSON, Object, Array, String, isFinite };
  vm.createContext(c); vm.runInContext(SRC + ';this.api={psAdd,psSd,psPD,psNormal,psWeakText,PS_SEED_SD,PS_MIN_SD,PS_MAX_SD};', c);
  return { api: c.api, store, logs, win: c.window };
}
const sdOf = PD => { const m = PD.reduce((a, [d, q]) => a + d * q, 0); return Math.sqrt(PD.reduce((a, [d, q]) => a + q * (d - m) * (d - m), 0)); };
{ const { api } = ctx();
  ok(Math.abs(api.psSd() - 0.96) < 1e-9, 'a fresh page: the fitted prior sd 0.96');
  const PD = api.psPD(); ok(PD.length === 9 && Math.abs(PD.reduce((a, [, q]) => a + q, 0) - 1) < 1e-9, 'psPD: 9 frames, sums to 1');
  ok(Math.abs(sdOf(PD) - 0.96) < 0.02, 'psPD sd ~0.96 (' + sdOf(PD).toFixed(3) + ')');
  ok(PD.find(x => x[0] === 0)[1] < 0.5, 'a 1-frame window is worth less than PRESS_ERR\'s 50%'); }
{ const { api } = ctx(); for (let i = 0; i < 60; i++) api.psAdd('jr', i % 2 ? 0.1 : -0.1);
  ok(api.psSd() < 0.96 && api.psSd() >= 0.7, 'a tight runner pulls the sd down toward the floor (' + api.psSd().toFixed(3) + ')'); }
{ const { api } = ctx(); for (let i = 0; i < 80; i++) api.psAdd('hw', [-3, 3][i % 2]);
  ok(api.psSd() <= 1.6 && api.psSd() > 1.4, 'a wide runner widens it, clamped at 1.6 (' + api.psSd().toFixed(3) + ')'); }
{ const { api } = ctx(); for (let i = 0; i < 40; i++) { api.psAdd('jr', -1.4 + (i % 2 ? 0.5 : -0.5)); api.psAdd('timeout', 0.1 + (i % 2 ? 0.5 : -0.5)); }
  ok(api.psSd() < 0.96, 'each lever\'s own bias is removed (two levers 1.5 apart, 0.5 spread each: ' + api.psSd().toFixed(3) + ')'); }
{ const { api, store } = ctx(); api.psAdd('jr', 9); api.psAdd('jr', NaN); ok(!store['tot-pspread-v1'], 'presses 4+ frames off (misreads) and NaN are not kept'); }
{ const { api, win } = ctx(); win.__psOff = true; ok(api.psPD().length === 3, '__psOff: the old PRESS_ERR'); }
{ const { api, logs } = ctx(); const P = { prof: 'jrcc_gch', mix: { p: 0.41 } };
  const t = api.psWeakText(P); ok(/WEAK WINDOW \(41%/.test(t), 'a 41% plan says WEAK WINDOW'); api.psWeakText(P);
  ok(logs.filter(x => x[0] === 'weakWindow').length === 1, 'weakWindow logged once per plan');
  ok(api.psWeakText({ mix: { p: 0.85 } }) === '', 'an 85% plan says nothing'); }
ok(/@include charge_live\/press_spread\.js/.test(PAGE), 'the page includes press_spread.js');
ok(/presses\.length < 3\) return typeof psPD === 'function' \? psPD\(\)/.test(PAGE), 'pressDist falls back to the learned spread');
ok(/psAdd\(k, e\)/.test(PAGE), 'leverAdd feeds the store');
ok(/psWeakText\(P\)/.test(PAGE), 'the plan display shows the weak-window text');
ok(/jrcc_nothing: 3/.test(PAGE), 'the Jr. menu Close Calls look 3 s ahead for a better window');
for (const f of ['jr_live.js', 'fbp1_live.js', 'fb2_live.js']) ok(/psPD\(\)/.test(fs.readFileSync(path.join(__dirname, 'charge_live', f), 'utf8')), f + ' plans with the learned spread');
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
