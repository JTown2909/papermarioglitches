/* v325 (charge_live/README.md v325):
 *  Task 1 - Lava Piranha's Triple Close Call (for fun; Glitchless, kzn_19). fixtures/glpb_lp3cc.json (charge_live/tools/glpb/lp3cc, emulator JP):
 *   1a. the enemy phase after T1 (Mario first, then the partner's Do Nothing on frame K): the three Close Call rolls on K + 72 / 182 / 326,
 *       the attacks' own draws on K + 307 / 325 - the same on every forced-dodge run, Watt and Bow alike (GLB.LP3);
 *   1b. GLB.ccRoll(LP3) against the natural runs (the state at the A, every roll the game drew): the same outcome on all but a savestate
 *       fluke (one run's roll a frame early, its replay on time);
 *   1c. the blind odds (~2.6 %) and the plan's odds on a known state with the press spread (a lone frame ~42 %, a run of two ~66 %);
 *   1d. T1's bounce -> the partner's menu: only the chain's draws (10 .. 60) between: GBF.lp T1 xNext [8, 80] holds them all;
 *   1e. the end to end runs (e2e_lp3.py): the model on the true state at the A agrees with the game on every run, and the page's planned
 *       frame was a triple on the true state.
 *  2. the page (TOT_OUT build): the option (default off; the route's turns unchanged), on: T1 first / Do Nothing / T2 / T3, the plan's text and
 *     odds; an e2e trace replayed into the page plans the same frames.
 *  Task 2 - the runner: "instant presses are fine as long as the timeline is visible before i have to press the buttons":
 *  3. a new plan's first beep TL_LEAD_MS (1 s) after it shows: the reach (earliestPressShow) with the default and a shorter Lead time; the
 *     Glitchless bounce planner's earliest plan, before (window.__tlLeadOff: v324) and after; Final Bowser T6's planner (the 12-19 08:55
 *     capture, the session log) before / after; a plan already shown keeps v324's reach.
 *  4. user-visible text says "fit", not "fitted".
 * usage: node test_v325_lp3cc_lead.js   (TOT_OUT=... or PAGE=... for the build) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
const GLB = require(path.join(H, 'charge_live', 'gl_bounce.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_lp3cc.json'), 'utf8'));
// ---- 1a. the structure
{ const want = JSON.stringify([[72, 100], [182, 100], [307, 64, 64], [325, 360].concat(Array(16).fill(64)), [326, 100].concat([50, 50, 20, 40, 20, 30, 15, 15, 50, 50, 20, 40, 20, 30, 15, 15])]);
  const pats = FX.forced, runs = r => pats.filter(x => x.route === r).reduce((a, x) => a + x.runs, 0);
  const lp3 = JSON.stringify([[GLB.LP3.rolls[0], 100], [GLB.LP3.rolls[1], 100]].concat(GLB.LP3.post.map(p => p.slice()), [[GLB.LP3.rolls[2], 100]]).sort((a, b) => a[0] - b[0]));
  const got = pats.map(x => JSON.stringify(x.draws.map(r => r[0] === 326 ? r.slice(0, 2) : r)));
  ok(pats.length === 2 && pats.every(x => JSON.stringify(x.draws) === want) && runs('watt') >= 40 && runs('bow') >= 12 && got.every(g => g === lp3),
    '1a. forced dodges (' + runs('watt') + ' Watt, ' + runs('bow') + ' Bow): one draw pattern after the Do Nothing A on K - rolls K + 72 / 182 / 326, the attacks\' 2 + 17 draws on K + 307 / 325 (GLB.LP3)'); }
// ---- 1b. the natural runs
{ let same = 0, flukes = 0, tri = 0; const N = FX.natural.length;
  for (const r of FX.natural) { const m = GLB.ccRoll({ s: parseInt(r.sK, 16), nc: r.nc }, -1e9, null, 0, GLB.LP3), n = r.rolls.length, emuOk = n === 3 && r.hp > 0;
    if (emuOk) tri++;
    if (m.k + 1 === n && (m.v < 30) === emuOk && JSON.stringify(r.rolls) === JSON.stringify(GLB.LP3.rolls.slice(0, n))) same++; else if (r.rolls[0] !== 72) flukes++; }
  ok(N >= 90 && same >= N - 1 && same + flukes === N && tri >= 4, '1b. GLB.ccRoll(LP3) on ' + N + ' natural runs (Watt + Bow): ' + same + ' the same rolls and outcome' + (flukes ? ', ' + flukes + ' a savestate fluke (the first roll a frame early; its replay on time)' : '') + '; ' + tri + ' triples'); }
// ---- 1c. odds
{ let q = 4242; const R = () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return q; };
  let n = 0, t3 = 0; for (let i = 0; i < 40000; i++) { const m = GLB.ccRoll({ s: (R() ^ (R() << 16)) >>> 0, nc: R() % 48 }, -1e9, null, 0, GLB.LP3); n++; if (m.k === 2 && m.v < 30) t3++; }
  const PD = (sd => { const o = []; let s = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); o.push([d, w]); s += w; } return o.map(([d, w]) => [d, w / s]); })(0.96);
  const ps = []; for (let i = 0; i < 60; i++) ps.push(GLB.ccPlan([{ s: (R() ^ (R() << 16)) >>> 0, nc: R() % 24, w: 1 }], 0, GLB.LP3, 1, 900, PD, 0.6).p); ps.sort((a, b) => a - b);
  ok(t3 / n > 0.024 && t3 / n < 0.029 && ps[0] > 0.4 && ps[30] >= 0.41, '1c. blind ' + (100 * t3 / n).toFixed(2) + '% (0.297^3); one known state, 30 s of frames, the default spread: the best ' + Math.round(100 * ps[0]) + '-' + Math.round(100 * ps[59]) + '% (median ' + Math.round(100 * ps[30]) + '%)'); }
// ---- 1d. T1 -> the partner's menu
{ const X = FX.xnext, x0 = Math.min(...X.map(r => r.x)), x1 = Math.max(...X.map(r => r.x));
  ok(X.length >= 10 && x0 >= 8 && x1 <= 80 && X.every(r => r.D === 66 + 39 * Math.round((r.D - 66) / 39)), '1d. T1\'s bounce -> the partner\'s menu on ' + X.length + ' runs: ' + x0 + '-' + x1 + ' draws besides the coin and the step (xNext [8, 80]), the menu on the A + 66 + 39 x hits'); }
// ---- 1e. end to end
{ const E = FX.e2e.filter(r => r.turns && r.turns.length === 2 && r.turns[1].sK);
  // the state a frame back (the A was pressed on the plan + e): no coin on that frame (one step back), or the coin on it (two back, nc 0) -
  // the one that steps forward onto the state seen
  const INV = 0x6A76AE6D, bk = s => (Math.imul((s - 1) >>> 0, INV)) >>> 0;
  const stepBack = o => { for (const c of [{ s: bk(o.s), nc: o.nc + 1 }, { s: bk(bk(o.s)), nc: 0 }]) { const q = GLB.idle(c, 1); if (q.s === o.s && q.nc === o.nc) return c; } return null; };
  let agree = 0, onTri = 0, known = 0; const out = [];
  for (const r of E) { const T = r.turns[1], o = { s: parseInt(T.sK, 16), nc: T.ncK }, m = GLB.ccRoll(o, -1e9, null, 0, GLB.LP3), emuOk = T.dodge;
    if ((m.k === 2 && m.v < 30) === emuOk && m.k + 1 === T.cc.length) agree++;
    let pl = o; for (let i = 0; i < (T.e || 0) && pl; i++) pl = stepBack(pl); if (pl && T.e < 0) pl = GLB.idle(o, -T.e);
    if (pl) { known++; const q = GLB.ccRoll(pl, -1e9, null, 0, GLB.LP3); if (q.k === 2 && q.v < 30) onTri++; }
    out.push((emuOk ? 'T' : '-') + (T.e > 0 ? '+' + T.e : T.e)); }
  const wins = E.filter(r => r.turns[1].dodge).length, pm = E.reduce((a, r) => a + (r.turns[1].p || 0), 0) / Math.max(1, E.length);
  ok(E.length >= 10 && agree === E.length && known >= E.length - 1 && onTri >= known - 1, '1e. end to end (' + E.length + ' runs, Watt + Bow; the press on the plan + e, the spread): the model on the true state at the A agrees with the game ' + agree + ' / ' + E.length +
    '; the planned frame itself a triple on the true state ' + onTri + ' / ' + known + '; triples in the game ' + wins + ' (the plans said ' + Math.round(100 * pm) + '% on average; outcome, e: ' + out.join(' ') + ')'); }
// ---- 2 / 3 / 4. the page
(async () => {
  const page = process.env.PAGE || path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { ok(false, '2. no page build at ' + page); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async (cat, extra) => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(([c, x]) => { try { localStorage.clear(); if (c) localStorage.setItem('chargetime-category', c); for (const [k, v] of Object.entries(x || {})) localStorage.setItem(k, v); } catch (e) {} }, [cat, extra]);
    await p.goto('file://' + page); await p.waitForTimeout(1200); return p; };
  const pg = await open('glitchless');
  // 2a. the option and the turns
  const a = await pg.evaluate(() => { const W = window.__glpb, ev = window.__tot.v111.ev, el = document.getElementById('gb-lp3'), sum = T => T.map(t => [t.id, t.pre, t.c ? t.c.H0 : null, !!t.cc, !!t.lp3, t.need || null].join(':')).join(' ');
    W.click('lp:line'); const off = { normal: (W.route('normal'), sum(W.turns('lp'))), risky: (W.route('risky'), sum(W.turns('lp'))) };
    el.checked = true; el.dispatchEvent(new Event('change')); const on = { normal: (W.route('normal'), sum(W.turns('lp'))), risky: (W.route('risky'), sum(W.turns('lp'))) };
    const T = W.turns('lp'), cc = T[1]; const r = { off, on, def: !!document.getElementById('gb-lp3').defaultChecked, stored: localStorage.getItem('tot-gb-lp3'), rolls: cc && cc.spec && cc.spec.rolls, ccMin: cc && cc.ccMin, what: T.map(t => t.what), xNext: T[0].xNext };
    el.checked = false; el.dispatchEvent(new Event('change')); W.route('normal'); return r; });
  ok(!a.def && a.off.normal === 'T1:true:48:false:false:4 T2:true:48:false:false:4 T3:false:48:false:false:6' && a.off.risky === 'T1:false:47:false:false:5 T2:false:48:false:false:5 T3:false:48:false:false:7'
     && a.on.normal === 'T1:false:47:false:false:4 T1cc:::true:true: T2:true:48:false:false:4 T3:false:48:false:false:6' && a.on.risky === 'T1:false:47:false:false:5 T1cc:::true:true: T2:false:48:false:false:5 T3:false:48:false:false:7'
     && a.stored === '1' && JSON.stringify(a.rolls) === '[72,182,326]' && JSON.stringify(a.xNext) === '[8,80]',
    '2a. "Triple Close Call (for fun)" off by default (the turns as v324: ' + a.off.normal + ' | ' + a.off.risky + '); on: ' + a.on.normal + ' | ' + a.on.risky + ' - "' + a.what[0] + '", "' + a.what[1] + '"');
  // 2b. a plan on a known state: the frame a triple, the text and the odds
  const st0 = { s: 0x1234abcd, nc: 7 };
  const b = await pg.evaluate(o => { const W = window.__glpb, ev = window.__tot.v111.ev; window.__gbLp3 = true; W.click('lp:line'); const G = W.G('lp'); G.lp3 = true;
    ev("psPD = () => [[-1, 0.25], [0, 0.5], [1, 0.25]]; 0"); const FR = ev('consoleRate()'), now = performance.now();
    Object.assign(G, { anchors: [o.s], st: 'battle', turn: 1, stretch: 1, T0: now - 1000, rate: FR, S: [{ s: o.s, nc: o.nc, w: 1 }], L: { g0: 0, states: [{ s: o.s, nc: o.nc, w: 1 }] }, plan: null });
    ev('gbPlan(GB.lp, "test")'); const P = G.plan || G.ccWait; W.show(); const r = { A: P && P.A, p: P && P.p, cc: P && !!P.cc, lp3: P && !!P.lp3, text: document.getElementById('gb-plan').textContent, wait: !G.plan };
    window.__gbLp3 = false; G.plan = null; G.S = null; G.L = null; G.lp3 = null; G.turn = 0; return r; }, st0);
  { const row = b.A != null ? GLB.ccRoll(GLB.idle({ s: st0.s, nc: st0.nc }, b.A), -1e9, null, 0, GLB.LP3) : null;
    ok(b.A != null && row && row.k === 2 && row.v < 30 && /Triple Close Call/.test(b.text) && /blind 2\.6%/.test(b.text) && b.p >= 0.45,
      '2b. a known state: the plan on frame ' + b.A + ' (' + Math.round(100 * b.p) + '%, the frame a triple on that state: rolls to ' + (row && row.v) + ') - "' + b.text + '"'); }
  // 2c. an emulator end to end trace replayed into the page: the same plans
  for (const [i, tr] of FX.traces.entries()) {
    const res = await pg.evaluate(async T => {
      const W = window.__glpb, ev = window.__tot.v111.ev, q = T.trace.init; W.route(T.route === 'bow' ? 'risky' : 'normal');
      W.click('lp:line'); const g = W.G('lp'); const real = performance.now(), sh = real - q.now;
      Object.assign(g, { anchors: q.anchors, anchorW: null, anchorT: q.anchorT + sh, anchorF: null, ax: null, wide: false, seg: 0, st: 'battle', turn: 0, stretch: 0, lead: 0, ev0: null, lastEvT: null, L: null, evN: 0, plan: null, rows: {}, got: {}, lp3: true });
      ev('CPH.ev.length = 0'); const FRH = 1000 / (60000 / 1001 / 2); window.__tlLeadOff = true; window.__gbRelockSync = true;     // the harness's own reach (now + 1.8 s); v326: the relocks on the thread (the trace's ticks run in one go)
      ev("psPD = () => [[-1, 0.25], [0, 0.5], [1, 0.25]]; earliestFrame = (t0, rate, now) => Math.ceil((now + 1800 - t0) / rate); earliestPress = now => now + 1800; pressTime = (t0, rate, A) => t0 + (A + 0.5) * rate; consoleRate = () => " + FRH + "; beepsInFlight = () => false; playBeeps = () => true; cancelBeeps = () => {}; 0");
      g.rate = FRH; const vl = document.getElementById('s-vlag'); if (vl) vl.value = '0'; const seen = [];
      for (const [now, evs] of T.trace.ticks) {
        if (evs.length) ev('CPH.ev.push(...' + JSON.stringify(evs.map(e => Object.assign({}, e, { t: e.t + sh, b: e.b + sh }))) + '); CPH.nEv += ' + evs.length);
        W.setNow(now + sh); W.frame(now + sh, true);
        const P = g.plan, tid = g.turn < W.turns('lp').length ? W.turns('lp')[g.turn].id : null;
        if (P && (!seen.length || seen[seen.length - 1].A !== P.A || seen[seen.length - 1].tid !== tid)) seen.push({ A: P.A, tid });
      }
      W.setNow(null); window.__tlLeadOff = false; window.__gbRelockSync = false; g.lp3 = null; return { seen };
    }, tr);
    const want = tr.trace.plans.map(p => p.tid + ':' + p.A), got = res.seen.map(p => p.tid + ':' + p.A), last = L => { const m = {}; L.forEach(x => { m[x.split(':')[0]] = x; }); return Object.values(m).join(', '); };
    const share = want.filter(w => got.includes(w)).length / Math.max(1, want.length), T1 = tr.out.turns[1] || {};
    ok(last(got) === last(want) && share >= 0.9, '2c.' + i + ' ' + tr.route + ' trace (seed ' + tr.out.seed + '): the page planned ' + last(got) + ' as the harness (' + last(want) + '); in the game: T1 ×' + (tr.out.turns[0] || {}).hits + ', rolls ' + JSON.stringify(T1.cc) + (T1.dodge ? ' (triple)' : ''));
  }
  await pg.close();
  // 3. the lead (a fresh page: 2c stood in for the page's beep functions)
  const pg3 = await open('glitchless');
  const c = await pg3.evaluate(() => { const ev = window.__tot.v111.ev, W = window.__glpb, now = performance.now(), n = ev('nBeeps()'), gap = ev("num('gapms')"), lead = () => ev("earliestPress(performance.now()) - performance.now()");
    const fb = (shown, off) => { window.__tlLeadOff = !!off; const t = performance.now(), v = ev('earliestPressShow(' + t + ', ' + shown + ')') - t - (n - 1) * gap; window.__tlLeadOff = false; return Math.round(v); };
    const r = { n, gap, old: Math.round(lead() - (n - 1) * gap), newFirst: fb(false), shown: fb(true), off: fb(false, true) };
    window.__tlLeadMs = 1500; r.ms1500 = fb(false); window.__tlLeadMs = null;
    const L = document.getElementById('s-lead'), l0 = L.value; L.value = '1'; r.old1 = Math.round(lead() - (n - 1) * gap); r.new1 = fb(false); L.value = l0;
    // the Glitchless bounce planner's earliest plan: Crystal King T2 with 1 HP left (Bounce ×1: every frame works, the earliest is taken)
    const gb = off => { window.__tlLeadOff = !!off; W.click('ck:line'); const G = W.G('ck'), FR = ev('consoleRate()'), t = performance.now(), o = { s: 0x2468ace0, nc: 5, w: 1 };
      Object.assign(G, { anchors: [o.s], st: 'battle', turn: 0, stretch: 2, T0: t - 2000, rate: FR, S: [o], L: { g0: 0, states: [o] }, plan: null, hpLeft: 1 }); ev('gbPlan(GB.ck, "test")');
      const P = G.plan, v = P ? Math.round(P.tPress - (n - 1) * gap - t) : null; G.plan = null; G.S = null; G.L = null; window.__tlLeadOff = false; return v; };
    r.gbOld = gb(true); r.gbNew = gb(false);
    // a plan on screen keeps the old reach (Any%: st.plan's press ahead)
    const S = ev('st'), keep = S.plan; S.plan = { tPress: performance.now() + 5000 }; const t2 = performance.now(); r.shownAuto = Math.round(ev('earliestPressShow(' + t2 + ')') - t2 - (n - 1) * gap); S.plan = keep;
    return r; });
  ok(c.old === 500 && c.newFirst === 1000 && c.shown === 500 && c.off === 500 && c.ms1500 === 1500 && c.old1 === 150 && c.new1 === 1000 && c.shownAuto === 500,
    '3a. the reach of a new plan (' + c.n + ' beeps ' + c.gap + ' ms apart): first beep ' + c.old + ' ms -> ' + c.newFirst + ' ms after it shows (Lead time 1 s: ' + c.old1 + ' -> ' + c.new1 + ' ms; __tlLeadMs 1500: ' + c.ms1500 + '; __tlLeadOff: ' + c.off + '); a plan on screen keeps ' + c.shown + ' / ' + c.shownAuto + ' ms');
  ok(c.gbOld != null && c.gbOld >= 500 && c.gbOld < 540 && c.gbNew >= 1000 && c.gbNew < 1040, '3b. the Glitchless bounce planner\'s earliest plan: its first beep ' + c.gbOld + ' ms after it shows (v324) -> ' + c.gbNew + ' ms');
  await pg3.close();
  // 3c. Final Bowser T6 (Any%): the 12-19 08:55 capture replayed (the session log), the planner's first frame before / after
  const LOG = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/e1253440-ChargeTime-v320-2026-12-19_08-55-53.json';
  const FXF = path.join(H, 'fixtures', 'console_1219_0855_fb.json.gz');
  if (fs.existsSync(LOG) && fs.existsSync(FXF)) {
    const F2 = JSON.parse(zlib.gunzipSync(fs.readFileSync(FXF)).toString('utf8')), E = F2.events, rel = t => (t - F2.t0) / 1000;
    const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), cap = Lg.chargeCaptures.find(x => x.prof === 'fb2'), t6 = E.filter(e => e.ev === 'chargeTrigger').find(e => rel(e.t) > 745), l6 = E.filter(e => e.ev === 'fb2Lock')[0];
    const q = await br.newPage(); q.on('pageerror', e => errs.push(String(e))); await q.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} }, F2.settings); await q.goto('file://' + page); await q.waitForTimeout(600);
    const r = await q.evaluate(async ({ cap, dt }) => { const T = window.__tot, ev = T.v111.ev; T.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)"));
      await ev('chgReplay')(cap, { t0: performance.now() - dt, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      window.__noDnWait = true; const n = ev('nBeeps()'), gap = ev("num('gapms')"), out = {};
      for (const off of [true, false]) { window.__tlLeadOff = off; ev('cancelBeeps({ force: true }); st.plan = null; FB2.plan = null; 0'); const t = performance.now(); ev('fb2PlanP()');
        const k = ev('FB2.plan && FB2.plan.kFirst'); out[off ? 'old' : 'new'] = k != null ? Math.round(ev('fb2DnPressT(' + k + ')') - (n - 1) * gap - t) : null; }
      window.__tlLeadOff = false; window.__noDnWait = false; ev('cancelBeeps({ force: true }); 0'); return out; }, { cap, dt: l6.t - t6.t });
    await q.close();
    ok(r.old != null && r.old >= 480 && r.old < 560 && r.new >= 1000 && r.new < 1060, '3c. Final Bowser T6 (08:55 capture replayed): the earliest Do Nothing frame a new plan may take - its first beep ' + r.old + ' ms after the plan (v324; the runner\'s 0.4-0.5 s) -> ' + r.new + ' ms');
  } else console.log('     (3c. skipped: no session log / fixture)');
  // 4. "fit", not "fitted", in what the page shows
  // (every text node outside scripts and styles, hidden panels too, every title / placeholder; and the page's message strings: the
  // literals in the build that read as English text, not data keys)
  const p4 = await open('any-noace'); const t4 = await p4.evaluate(() => { const T = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const P = n.parentElement; if (P && !P.closest('script,style')) T.push(n.textContent); }
    document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(e => T.push(e.title || '', e.placeholder || '', e.getAttribute('aria-label') || '')); return T.join(' '); });
  const src = fs.readFileSync(page, 'utf8'), lit = (src.match(/'[^'\n]{0,200}\bfitted\b[^'\n]{0,200}'/g) || []).filter(x => / /.test(x) && !/^'\s*\/\//.test(x));
  ok(!/\bfitted\b/i.test(t4) && !lit.length, '4. the page\'s text, titles and message strings say "fit" (no "fitted")' + (lit.length ? ': ' + lit.slice(0, 2).join(' | ') : ''));
  await p4.close();
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
