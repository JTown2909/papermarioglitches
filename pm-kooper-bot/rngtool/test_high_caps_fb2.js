/* High Caps (high_caps/hc_core.js, high_caps/README.md): its own page (high_caps/build_hc.py), apart from ChargeTime.
 * 1. The High Caps page: its title, panel and boss picker; Blooper / Lakilester say plainly they are not supported yet; the timer page
 *    keeps HC off (its title, no panel).
 * 2. The bounce count with no HP limit (High Caps): the page's fb2PB on the emulator state fb2_t7like_pb (lightning phases 90/90,
 *    first coin on frame 3, first hit 13) gives the two caps verified in the emulator (powerbounce/README: 192a7c5a confirm 3 -> 12,
 *    038c7d04 confirm 119 -> 13), and matches an independent port of fb2model.py (113/113 emulator-matched) on 300 random
 *    (seed, confirm, phases, coin) cases; the HP setting ends the try at the kill.
 * 3. End to end on a console capture (12-05 17:38's T6 Super Charge, as test_v249_t7): the High Caps plan for a fixed target cap
 *    (8) carries the cap distribution on its frame (P(>= K) with the press spread and perfect, the mean, the highest).
 * usage: node test_high_caps_fb2.js [HC=page] [PAGE=timer page] [LOGS=uploads dir] */
const fs = require('fs'), path = require('path');
const DIR = '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
const HC = process.env.HC || path.join(DIR, 'high_caps_standalone.html'), PAGE = process.env.PAGE || path.join(DIR, 'timeout_timer_standalone.html');
const LOGS = process.env.LOGS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
/* fb2model.py, ported (lightning frames from the phases) */
const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
function ri(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
const TH = (() => { const t = []; let c = 200; for (let i = 0; i < 64; i++) { c = Math.floor(c * 60 / 100); t.push(c); } return t; })();
const nb = (f, p1, p2) => ([78, 83, 113, 118].includes(((f + p1) % 130 + 130) % 130) ? 1 : 0) + ([18, 78, 88, 178].includes(((f + p2) % 220 + 220) % 220) ? 1 : 0);
const nst = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
function model(seed, d, dmg0, coin0, p1, p2, HP = Infinity) {
  const st = { s: seed >>> 0 }; let nc = coin0, k = 0, hit = 0, dmg = 0;
  for (let f = 0; f < d + 71 + 27 * 60; f++) {
    for (let i = nb(f, p1, p2); i; i--) ri(st, 359);
    if (f === d + 71 + 27 * k && k === hit - 1) { if (ri(st, 100) > TH[k]) return k + 2; k++; }
    if (f === d + 45 + 27 * hit) { const dm = Math.max(1, dmg0 - hit); for (let i = nst(dm); i; i--) ri(st, 359); hit++; dmg += dm; if (dmg >= HP) return hit; }
    if (f === nc) nc += ri(st, 100) >= 70 ? 48 : 24;
    st.s = adv(st.s);
  }
  return k + 2;
}
(async () => {
  if (!fs.existsSync(HC)) { console.log('(skipped: no page at ' + HC + ')'); return; }
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const open = async (file, set) => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(([s, k]) => { try { localStorage.clear(); localStorage.setItem(k, JSON.stringify(s)); } catch (e) {} }, [Object.assign({ prof: 'endgame', off: '-4.5', vlag: '50', zwedge: '0.4', zwwin: '1' }, set || {}), file === HC ? 'hc-tot-settings' : 'tot-settings']);
    await p.goto('file://' + file); await p.waitForTimeout(300); return p; };
  // ---- 1
  { const p = await open(HC);
    const r = await p.evaluate(() => { const g = id => document.getElementById(id), pick = v => { g('hc-boss').value = v; g('hc-boss').dispatchEvent(new Event('change')); return g('hc-status').textContent; };
      const o = { title: document.title, on: window.__hc.on, panel: !g('hc-panel').hidden, h1: document.querySelector('h1').textContent, targets: g('hc-target').options.length };
      o.fb2 = pick('fb2'); o.blooper = pick('blooper'); o.laki = pick('laki'); pick('fb2'); return o; }).catch(e => ({ err: String(e) }));
    if (r.err) { // routeStep may not be exposed: read the rest without it
      const r2 = await p.evaluate(() => { const g = id => document.getElementById(id), pick = v => { g('hc-boss').value = v; g('hc-boss').dispatchEvent(new Event('change')); return g('hc-status').textContent; };
        const o = { title: document.title, on: window.__hc.on, panel: !g('hc-panel').hidden, h1: document.querySelector('h1').textContent, targets: g('hc-target').options.length }; o.fb2 = pick('fb2'); o.blooper = pick('blooper'); o.laki = pick('laki'); pick('fb2'); return o; });
      Object.assign(r, r2); }
    ok(r.title === 'High Caps' && r.on === true && r.panel && /High\s*Caps/.test(r.h1) && r.targets >= 20, '1. the High Caps page: title, panel, targets ' + JSON.stringify({ title: r.title, on: r.on, panel: r.panel, h1: r.h1.slice(0, 20), targets: r.targets }));
    ok(/Final Bowser phase 2/.test(r.fb2) && /coin/.test(r.blooper) && /flowers/.test(r.laki), '1. Blooper / Lakilester say what to do (the coin / the flowers): ' + JSON.stringify({ b: r.blooper.slice(0, 60), l: r.laki.slice(0, 60) }));
    await p.close();
    if (fs.existsSync(PAGE)) { const q = await open(PAGE); const t = await q.evaluate(() => ({ title: document.title, on: !!window.__hc, panel: !!document.getElementById('hc-panel'), ovr: !!window.__fb2Override, src: /HC_PAGE|hcxPlan|hcxSetLock|HCFB2SC|__hcSc|id="hc-panel"/.test(document.documentElement.innerHTML) }));     // v338: High Caps' own code (v299's Shaking text library data and the shared code's comments name High Caps; base64 clips hold "hcx")
      ok(t.title === 'ChargeTime' && !t.on && !t.panel && !t.ovr && !t.src, '1. ChargeTime has no High Caps at all (no panel, no hooks, no HC code) ' + JSON.stringify(t)); await q.close(); } }
  // ---- 2
  { const p = await open(HC);
    await p.evaluate(() => { const g = id => document.getElementById(id); g('hc-dmg0').value = '13'; g('hc-hp').value = '0'; g('hc-dmg0').dispatchEvent(new Event('change')); });
    const pb = (s, nc, ph, f0, d) => p.evaluate(([s, nc, ph, f0, d]) => window.__fb2.v114.pb(s, nc, ph, f0, d), [s, nc, ph, f0, d]);
    const has = await p.evaluate(() => typeof (window.__fb2 && window.__fb2.v114 && window.__fb2.v114.pb));
    let v1, v2;
    if (has === 'function') { v1 = await pb(0x192a7c5a, 3, [90, 90], 0, 3); v2 = await pb(0x038c7d04, 3, [90, 90], 0, 119); }
    else { const k = await p.evaluate(() => Object.keys(window.__fb2).join(',')); console.log('   __fb2 keys: ' + k); }
    ok(v1 === 12 && v2 === 13 && model(0x192a7c5a, 3, 13, 3, 90, 90) === 12 && model(0x038c7d04, 119, 13, 3, 90, 90) === 13, '2. the emulator-verified caps: 192a7c5a/3 -> ' + v1 + ' (12), 038c7d04/119 -> ' + v2 + ' (13)');
    let s = 0x2468ace1, bad = 0, n = 0, hi = 0; const cases = [];
    for (let i = 0; i < 300; i++) { s = adv(s ^ (i * 2654435761)); const seed = s; s = adv(s); const d = s % 160; s = adv(s); const p1 = s % 130; s = adv(s); const p2 = p1 % 5 + 5 * (s % 44); s = adv(s); const c0 = 1 + s % 24; cases.push([seed, d, p1, p2, c0]); }
    const got = await p.evaluate(C => C.map(([seed, d, p1, p2, c0]) => window.__fb2.v114.pb(seed, c0, [p1, p2], 0, d)), cases);
    cases.forEach(([seed, d, p1, p2, c0], i) => { const m = model(seed, d, 13, c0, p1, p2); n++; if (m !== got[i]) bad++; if (m > hi) hi = m; });
    ok(n === 300 && bad === 0, '2. the page against fb2model.py (ported): ' + (n - bad) + '/' + n + ' agree (highest ' + hi + ')');
    await p.evaluate(() => { const g = id => document.getElementById(id); g('hc-hp').value = '40'; g('hc-hp').dispatchEvent(new Event('change')); });
    const capd = await pb(0x192a7c5a, 3, [90, 90], 0, 3);
    ok(capd === model(0x192a7c5a, 3, 13, 3, 90, 90, 40) && capd === 4, '2. Enemy HP 40 ends the 12 at the kill (13 + 12 + 11 + 10 = 46): ' + capd);
    await p.close(); }
  // ---- 3
  { const L = path.join(LOGS, 'ca772f21-pm-rng-log-2026-12-05_17-38-09.json');
    if (!fs.existsSync(L)) console.log('(3 skipped: no log ' + L + ')');
    else { const Lg = JSON.parse(fs.readFileSync(L, 'utf8')), E = Lg.events, cap = Lg.chargeCaptures.filter(c => c.prof === 'fb2' && c.stepT === 'Final Bowser T6').pop();
      const TR = 169044, CREAD = 258.3, TPLAN = 196792, taps = E.filter(e => e.ev === 'shine' && e.at > TR && e.at < TPLAN).map(e => e.at), ON = E.filter(e => e.ev === 'boltOnset' && e.clk === 'fb2').map(e => [e.kind, e.F]);
      const one = async TG => { const p = await open(HC);
      const r = await p.evaluate(async ({ cap, TR, CREAD, TPLAN, taps, ON, TG }) => {
        const g = id => document.getElementById(id); g('hc-boss').value = 'fb2'; g('hc-boss').dispatchEvent(new Event('change')); g('hc-target').value = TG; g('hc-hp').value = '0'; g('hc-dmg0').value = '15'; g('hc-target').dispatchEvent(new Event('change'));
        const T = window.__tot, X = window.__fb2, FB2 = X.FB2;
        T.setStep(T.RT().findIndex(s => s.turn === 'fb2_k' && !s.nb && !s.b7));
        const t0 = performance.now() - 3000, rel = t => t0 + (t - TR);
        await T.chgReplay(cap, { t0, fb2: true }); if (!FB2.on) return { off: true };
        FB2.pObs = CREAD; X.setP(CREAD); X.v108.outcome('dodge', { test: true }); FB2.t7.outT = t0;
        FB2.taps = taps.map(t => X.pic(rel(t)) - 4.8); FB2.vis = []; FB2.visFrom = null;
        const c = X.pic(rel(TPLAN) + 50);
        for (const [kind, F] of ON) if (F + 1 < c) window.__fbbV249.timing(kind, F + 1);
        window.__t7WaitTest = true; const pl = X.planT7At(c); window.__t7WaitTest = false;
        return pl && { d: pl.d, g: pl.g, none: pl.none || null, p7: +(pl.p7 || 0).toFixed(3), pp7: +(pl.pp7 || 0).toFixed(3), capDist: pl.capDist };
      }, { cap, TR, CREAD, TPLAN, taps, ON, TG });
      await p.close(); return r; };
      const r = await one('8'), ra = await one('auto');
      console.log('   17:38 High Caps plan, target 8 ' + JSON.stringify(r)); console.log('   17:38 High Caps plan, Auto ' + JSON.stringify(ra));
      ok(r && r.g === 8 && r.capDist && r.capDist.p && r.capDist.pp && r.capDist.hi >= 2 && r.capDist.mean > 1 && Math.abs((r.capDist.pp[8] || 0) - r.pp7) < 0.02, '3. the High Caps plan on the 17:38 T6 capture: target 8, the cap distribution on its frame (P(8+) perfect ' + (r && r.hc ? r.hc.pp[8] : '?') + ' = the plan\'s ' + (r && r.pp7) + ')');
      ok(ra && ra.g >= 6 && !ra.none && ra.pp7 >= 0.4 && ra.capDist && ra.capDist.pp[ra.g] >= 0.4, '3. Auto on the same capture: the highest cap at Best chance (0.4) with a perfect press: ' + (ra && ra.g) + '+ at ' + (ra && ra.pp7) + ' on +' + (ra && ra.d));
    } }
  // ---- 4. storage: High Caps never writes the timer's keys (both pages opened from disk share one origin)
  { const ctx = await b.newContext(), p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    const T0 = { 'tot-route-step': '3', 'tot-settings': JSON.stringify({ prof: 'endgame', zwedge: '0.6', off: '-2' }), 'tot-pspread-v1': JSON.stringify([0.5, -0.5, 1, 0]) };
    await p.goto('file://' + HC); await p.evaluate(T => { localStorage.clear(); for (const [k, v] of Object.entries(T)) localStorage.setItem(k, v); }, T0);
    await p.reload(); await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const T = window.__tot, g = id => document.getElementById(id);
      T.setStep(T.RT().findIndex(s => s.turn === 'fb2_pb')); g('hc-target').value = '9'; g('hc-target').dispatchEvent(new Event('change'));
      const z = document.getElementById('s-zwedge'); if (z) { z.value = '0.3'; z.dispatchEvent(new Event('change')); }
      const all = {}; for (let i = 0; i < window.localStorage.length; i++) { const k = window.localStorage.key(i); all[k] = window.localStorage.getItem(k); } return all; });
    const same = Object.entries(T0).every(([k, v]) => r[k] === v), foreign = Object.keys(r).filter(k => !k.startsWith('hc-') && !(k in T0));
    ok(same && !foreign.length && r['hc-tot-route-step'] != null && r['hc-tot-route-step'] !== '3' && /"target":"9"/.test(r['hc-settings-v1'] || ''), '4. High Caps writes only hc- keys; the timer\'s step, settings and press spread unchanged ' + JSON.stringify({ same, foreign, hcStep: r['hc-tot-route-step'], hcKeys: Object.keys(r).filter(k => k.startsWith('hc-')).length }));
    await ctx.close(); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);     // v338: the exit code says it (it exited 0 on a failure)
})().catch(e => { console.error(e); process.exit(2); });
