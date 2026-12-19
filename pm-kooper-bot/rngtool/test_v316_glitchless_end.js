/* ChargeTime v316: Glitchless - the endgame (charge_live/gl_bounce.js ccRoll / ccRows / ccPlan, glpb_live.js; README "v316").
 *  1. pure (node):
 *     a. the turns on the emulator (fixtures/glpb_end_turns.json, tools/gl_end/erun.py logs, Mario's real HP): Jr. Troopa plan A - the
 *        Super Charge (Bow's menu on its A + 154), Bow's Do Nothing with Jr.'s hit (Mario's menu on its A + 110), with a dodge (+ 94);
 *        Hallway Bowser T1 x5 -> Bow's menu, Bow's Do Nothing with a dodge (+ 202): every turn's draws (other than the step and the coin)
 *        inside the page's window for it (GBF xs / xNext);
 *     b. the Close Call model (GLB.ccRoll) against every roll logged: Jr. Troopa's on Bow's A + 26, Hallway Bowser's AI on Bow's A + 13 and
 *        the roll on the AI + 54 / 70 / 55 - the value (and the attack) from the partner menu's state;
 *     c. ccRows = ccRoll frame by frame; the odds with the state known (blind ~30 %, the plan's frame with the press spread);
 *     d. the Jr. Troopa line (Any%'s shake_data.js 'jr') read held off synthetic captures of an emulator render (fixtures/glpb_line_jr.json.gz),
 *        when the fixture is there;
 *  2. the page (the build): the route column in story order after Crystal King; the phase 2 kill text; an emulator end to end trace
 *     (fixtures/glpb_end_e2e.json: tools/glpb/e2e_end.py - the coin's starts of every menu as the page saw them) replayed into the page:
 *     the same plans (turn, frame) as the harness's module run, the outcomes logged with them.
 * usage: node test_v316_glitchless_end.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const G = require(path.join(H, 'charge_live', 'gl_bounce.js')), hex = s => (s >>> 0).toString(16).padStart(8, '0');
const SRC = fs.readFileSync(path.join(H, 'charge_live', 'glpb_live.js'), 'utf8');
// the page's fight table (GBF) without the page: the module in a sandbox
const vm = require('vm'), ctx = { GLB: G, console, Math, JSON, Object, Array, Map, Set, Uint8Array, Float64Array, performance: { now: () => 0 } }; vm.createContext(ctx); vm.runInContext(SRC, ctx);
const GBF = vm.runInContext('GBF', ctx), GBX = vm.runInContext('GBX', ctx);
const F = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'glpb_end_turns.json')));
// ---- 1a. the turns' draws against the page's windows
{ const jr = F.runs.filter(r => r.fight === 'jr'), hw = F.runs.filter(r => r.fight === 'hw'), xs = GBF.jr.xs, inR = (x, r) => r && x >= r[0] && x <= r[1];
  let good = 0, n = 0; const dts = new Set();
  for (const r of jr) r.turns.forEach((t, i) => { n++; dts.add(t.kind[0] + t.dt); const want = i === 3 ? GBF.jr.turns[0].xNext : xs[i + 2]; if (inR(t.x, want)) good++; else console.log('  jr turn', i, t, want); });
  let hg = 0, hn = 0;
  for (const r of hw) r.turns.forEach((t, i) => { hn++; dts.add('h' + t.kind[0] + t.dt); const want = i === 0 ? GBF.hw.turns[0].xNext : GBF.hw.turns[1].xNext; if (inR(t.x, want)) hg++; else console.log('  hw turn', i, t, want); });
  ok(jr.length >= 10 && good === n && hw.length >= 10 && hg === hn && dts.has('m154') && dts.has('p110') && dts.has('p94'),
    '1a. the turns on the emulator inside the page\'s windows: Jr. Troopa ' + good + ' / ' + n + ', Hallway Bowser ' + hg + ' / ' + hn + ' (menus: ' + [...dts].sort().join(' ') + ' frames after the confirm)'); }
// ---- 1b. the Close Call rolls
const SPEC = { jr: GBF.jr.turns[0].spec, hw: GBF.hw.turns[1].spec };
{ let good = 0, n = 0; const atks = {};
  for (const c of F.cc) { if (!c.cc) continue; n++; const r = G.ccRoll({ s: parseInt(c.s, 16), nc: c.nc }, -1e9, null, c.K, SPEC[c.fight]);
    const atk = c.fight === 'jr' ? 'leap' : c.ai.length === 1 ? 'slam' : c.ai[1][2] < 20 ? 'claw' : 'fire';
    if (r && r.v === c.cc[1] && r.atk === atk) good++; else console.log('  cc', c, r); atks[atk] = (atks[atk] || 0) + 1; }
  ok(n >= 20 && good === n, '1b. the Close Call model: ' + good + ' / ' + n + ' emulator rolls exact (' + Object.entries(atks).map(([k, v]) => k + ' ' + v).join(', ') + '; Jr. Troopa on Bow\'s A + 26, Hallway Bowser\'s AI on + 13)'); }
// ---- 1c. ccRows = ccRoll; the odds with the state known
{ let bad = 0, blind = 0, nb = 0; const P90 = [], PD = [[-1, 0.25], [0, 0.5], [1, 0.25]]; let s = 7;
  for (let t = 0; t < 40; t++) { s = (Math.imul(s, 1103515245) + 12345) >>> 0; const o = { s, nc: t % 24, w: 1 }, k = t % 2 ? 'jr' : 'hw', row = G.ccRows(o, 0, 60, 90, SPEC[k]);
    for (let i = 0; i < 92; i += 7) { const r = G.ccRoll(o, -1e9, null, 59 + i, SPEC[k]); if ((r.v < 30 ? 1 : 0) !== row[i]) bad++; }
    for (let i = 1; i <= 90; i++) { nb++; blind += row[i]; }
    const P = G.ccPlan([o], 0, SPEC[k], 60, 90, PD, 0.999); P90.push(P.p); }
  P90.sort((a, b) => a - b);
  ok(bad === 0 && Math.abs(blind / nb - 0.3) < 0.04 && P90[20] >= 0.75, '1c. ccRows = ccRoll; blind ' + Math.round(100 * blind / nb) + ' %; the state known, the best frame within 3 s with the press spread: median ' + Math.round(100 * P90[20]) + ' %, 90th percentile ' + Math.round(100 * P90[36]) + ' %'); }
// ---- 1d. Jr. Troopa's line, held
{ const fx = path.join(H, 'fixtures', 'glpb_line_jr.json.gz');
  if (!fs.existsSync(fx)) console.log('skip 1d (no ' + fx + ')');
  else {
    const SHK = require(path.join(H, 'shared', 'shake_core.js')), D = require(path.join(H, 'charge_live', 'shake_data.js')), LD = (D.lines || globalThis.SHK_DATA.lines).jr;
    const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
    const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
    const kscan = cons => { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
      const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; };
    const X = JSON.parse(zlib.gunzipSync(fs.readFileSync(fx))), L = SHK.lineOf(LD), RATE = 1000 / (60000 / 1001 / 2), fr = [];
    for (const f of X.frames) { const g = un4(f.g4, X.W * X.H), det = SHK.detect(L, g); if (det.score < 0.3) continue; const pres = SHK.presence(L, g, det, 6); if (pres.sc.filter(v => v >= 0.6).length >= Math.ceil(0.9 * L.n)) fr.push({ f: f.f, t: f.f * RATE, g, off: det, pres }); }
    let fr2 = fr.slice(0, -2); { const full = fr2.filter(x => x.pres.sc.filter(v => v >= 0.6).length === L.n); if (full.length >= 8) fr2 = full; }     // the page's read (gbAnalyse, v316)
    const P = SHK.plan(L, fr2, { clip: 'draw', rate: RATE }), t0 = Date.now();
    let R = { sols: [] }, cons = null, hits = [];
    if (P.chain) { P.chain.forEach(c => { c.list = Array.from({ length: L.n }, (_, k) => k); }); cons = SHK.anchorCons(P.chain); P.A = cons.A; P.cons = cons; hits = kscan(cons); R = SHK.solve(hits, P, 1, 2, 4, L.n); }
    const s0 = R.sols[0] && R.sols[0].s[0]; let at = null; { let x = parseInt(X.truth.s0[0], 16); for (let i = 0; i < 8000; i++) { if (x === s0) { at = i; break; } x = G.adv(x); } }
    ok(R.sols.length === 1 && at != null, '1d. Jr. Troopa\'s line (' + L.n + ' glyphs, Any%\'s template) off ' + fr.length + ' held pictures: chain ' + (P.chain ? P.chain.length : 0) + ', ' + (cons ? cons.nAbs : 0) + ' anchor bits, ' + hits.length + ' kernel hits -> ' + R.sols.map(z => hex(z.s[0])).join(', ') + ', on the emulator\'s stream ' + at + ' draws after its frame ' + X.truth.k0 + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  }
}
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [], pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'glitchless'); localStorage.setItem('tot-gb-route', 'risky'); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  // 2a. the route column; the phase 2 notes
  const r = await pg.evaluate(() => { const W = window.__glpb, el = document.getElementById('gl-route'); W.show();
    const heads = [...el.querySelectorAll('.glhead b')].map(b => b.textContent); W.click('fb2:info'); const t2 = document.getElementById('gb-status').textContent; W.click('dup:info'); const b2 = document.getElementById('gb-badge').textContent;     // (v317: phase 2 is planned now; Duplighosts still has none)
    W.click('jr:line'); const tj = document.getElementById('gb-status').textContent, rows = [...el.querySelectorAll('[data-gb^="jr:"], [data-gb^="hw:"]')].map(x => x.textContent);
    return { heads, t2, b2, tj, rows }; });
  const order = ['Crystal King', 'Duplighosts', 'Jr. Troopa', 'Hallway Bowser', 'Final Bowser, phase 1', 'Final Bowser, phase 2'].map(n => r.heads.findIndex(h => h.startsWith(n)));
  ok(order.every((x, i) => x >= 0 && (i === 0 || x > order[i - 1])) && /Phase 2 HP \d+/.test(r.t2) && /NO PLAN/.test(r.b2) && r.rows.some(x => /Close Call beep/.test(x)),
    '2a. the route after Crystal King: ' + order.map(i => r.heads[i]).join(' → ') + '; phase 2: "' + (r.t2.split('\n').pop() || '').slice(0, 110) + '…"');
  // 2b. an emulator end to end trace replayed into the page: the same plans
  const ef = path.join(H, 'fixtures', 'glpb_end_e2e.json');
  if (fs.existsSync(ef)) {
    const E2 = JSON.parse(fs.readFileSync(ef));
    for (const [i, tr] of E2.traces.entries()) {
      const res = await pg.evaluate(async T => {
        const W = window.__glpb, tot = window.__tot, ev = tot.v111.ev, FR = ev('consoleRate()'), q = T.trace.init;
        W.click(q.k + ':line'); const g = W.G(q.k); const real = performance.now(), sh = real - q.now;     // the trace's clock moved onto the page's
        Object.assign(g, { anchors: q.anchors, anchorW: null, anchorT: q.anchorT + sh, anchorF: q.anchorF == null ? null : q.anchorF + sh, ax: null, wide: !!q.wide, seg: 0, st: 'battle', turn: 0, stretch: 0, lead: W.cfg[q.k].lead || 0, ev0: null, lastEvT: null, L: null, evN: 0, rate: FR, plan: null, rows: {}, got: {} });
        ev('CPH.ev.length = 0');
        // the harness's stubs (tools/glpb/e2e_page.js): its press spread, its earliest frame (now + 1.8 s), its press time, its frame time
        const FRH = 1000 / (60000 / 1001 / 2);     // (the page's own scope: window.x = ... does not reach its functions)
        window.__tlLeadOff = true;     // v325: the harness planned with its own reach (now + 1.8 s), not the page's new-plan lead
        window.__gbRelockSync = true;     // v326: the relocks on the page's thread (the trace's ticks run in one go)
        ev("psPD = () => [[-1, 0.25], [0, 0.5], [1, 0.25]]; earliestFrame = (t0, rate, now) => Math.ceil((now + 1800 - t0) / rate); pressTime = (t0, rate, A) => t0 + (A + 0.5) * rate; consoleRate = () => " + FRH + "; beepsInFlight = () => false; playBeeps = () => true; cancelBeeps = () => {}; 0");
        g.rate = FRH; const vl = document.getElementById('s-vlag'); if (vl) vl.value = '0';
        const seen = [];
        for (const [now, evs] of T.trace.ticks) {     // the harness's ticks: its clock (setNow) and the starts it gave the page then
          if (evs.length) ev('CPH.ev.push(...' + JSON.stringify(evs.map(e => Object.assign({}, e, { t: e.t + sh, b: e.b + sh }))) + '); CPH.nEv += ' + evs.length);
          W.setNow(now + sh); W.frame(now + sh, true);
          const P = g.plan, tid = g.turn < W.turns(q.k).length ? W.turns(q.k)[g.turn].id : null;
          if (P && (!seen.length || seen[seen.length - 1].A !== P.A || seen[seen.length - 1].tid !== tid)) seen.push({ A: P.A, tid, cc: !!P.cc });
        }
        W.setNow(null); window.__tlLeadOff = false; window.__gbRelockSync = false;
        return { seen };
      }, tr);
      const want = tr.trace.plans.map(p => p.tid + ':' + p.A), got = res.seen.map(p => p.tid + ':' + p.A), outc = tr.out.turns.filter(t => t.p != null).map(t => t.dodge != null ? (t.dodge ? 'dodged' : 'hit') : t.hits + ' hits');
      if (process.env.DBG) console.log(got.join(' '), '|', want.join(' '));
      // the plan each turn was pressed on (its last) the same; the replans on the way (each new start) nearly all the same
      const last = L => { const m = {}; L.forEach(x => { m[x.split(':')[0]] = x; }); return Object.values(m).join(', '); }, share = want.filter(w => got.includes(w)).length / want.length;
      ok(last(got) === last(want) && share >= 0.9, '2b.' + i + ' ' + tr.trace.init.k + ' trace (seed ' + tr.out.seed + '): the page pressed on ' + last(got) + ' as the harness (' + last(want) + '), ' + Math.round(100 * share) + ' % of its ' + want.length + ' replans the same; in the game: ' + outc.join(', '));
    }
  } else console.log('skip 2b (no ' + ef + ')');
  ok(!errs.length, '2c. no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
