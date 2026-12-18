// v316 e2e: the page module (glpb_live.js) in a vm with stubs, driven over stdin lines (JSON): init / tick / eval -> one JSON line each
const vm = require('vm'), fs = require('fs'), path = require('path'), rl = require('readline');
const RT = process.env.RT || path.join(__dirname, '..', '..', '..');
const FR = 1000 / (60000 / 1001 / 2), LEADMS = +(process.env.LEADMS || 1800);
let clock = 0; const logs = [];
const ctx = { console, Math, JSON, Object, Array, Uint8Array, Uint32Array, Float64Array, Int32Array, Map, Set, Number, String, Boolean, Infinity, NaN, isFinite, parseInt, parseFloat,
  setTimeout: f => f(), performance: { now: () => clock }, FRAME: FR, CPH: { ev: [], nEv: 0 }, consoleRate: () => FR, psPD: () => [[-1, 0.25], [0, 0.5], [1, 0.25]],
  playBeeps: () => true, cancelBeeps: () => {}, beepsInFlight: () => false, pressTime: (t0, rate, A) => t0 + (A + 0.5) * rate,
  earliestFrame: (t0, rate, now) => Math.ceil((now + LEADMS - t0) / rate), num: () => 0, slog: (ev, d) => logs.push(Object.assign({ ev }, d)) };
ctx.globalThis = ctx; vm.createContext(ctx);
ctx.GLB = require(path.join(RT, 'charge_live', 'gl_bounce.js'));
vm.runInContext(fs.readFileSync(path.join(RT, 'charge_live', 'glpb_live.js'), 'utf8'), ctx, { filename: 'glpb_live.js' });
const R = rl.createInterface({ input: process.stdin });
R.on('line', line => {
  const q = JSON.parse(line); let out = {};
  try {
    if (q.cmd === 'init') {
      clock = q.now; ctx.__q = q; ctx.CPH.ev = []; ctx.CPH.nEv = 0; logs.length = 0;
      vm.runInContext(`(() => { const q = __q; GB = {}; GBR.cur = q.k; for (const [k, v] of Object.entries(q.pre || {})) GB[k] = Object.assign(gbNew(k), v); const G = GB[q.k] = gbNew(q.k);
        Object.assign(G, { anchors: q.anchors, anchorW: q.anchorW || null, anchorT: q.anchorT, anchorF: q.anchorF == null ? null : q.anchorF, ax: null, wide: !!q.wide, seg: 0, st: 'battle', turn: q.turn || 0, stretch: 0, lead: q.lead != null ? q.lead : (GBF[q.k].lead || 0), ev0: null, lastEvT: null, L: null, rate: FRAME, evN: 0 }); })()`, ctx);
      out = { ok: true };
    } else if (q.cmd === 'tick') {
      clock = q.now; for (const e of q.ev || []) ctx.CPH.ev.push(e); ctx.CPH.nEv += (q.ev || []).length;
      ctx.glRouteFrame(q.now, true);
      out = JSON.parse(vm.runInContext(`(() => { const G = GB[GBR.cur], T = G && gbTurn(G); return JSON.stringify({ k: GBR.cur, turn: G ? G.turn : null, tid: T && T.id, st: G && G.st, stretch: G && G.stretch, seg: G && G.seg,
        plan: G && G.plan ? { A: G.plan.A, p: G.plan.p, cc: !!G.plan.cc, need: G.plan.need, hp: G.plan.hp, tPress: G.plan.tPress, T0: G.T0, aimed: G.plan.aimed } : null, nH: G && G.H ? G.H.length : null, top: G && G.S && G.S[0] ? G.S[0].w : null, nS: G && G.S ? G.S.length : 0,
        win: G && G.L ? G.L.win : null, T0: G && G.T0, g0: G && G.L ? G.L.g0 : null, topS: G && G.S && G.S[0] ? G.S[0].s : null, topNc: G && G.S && G.S[0] ? G.S[0].nc : null }); })()`, ctx));
      out.logs = logs.splice(0);
    } else if (q.cmd === 'fb2set') {     // v317: phase 2's read as Any%'s reader would hand it over (states at the confirm + 61)
      clock = q.now; ctx.__q = q; ctx.CPH.ev = []; logs.length = 0;
      vm.runInContext(`(() => { const q = __q; GBR.cur = 'fb2'; GB.fb2 = gbNew('fb2'); for (const [k, v] of Object.entries(q.pre || {})) GB[k] = Object.assign(gbNew(k), v); const G = GB.fb2; G.c0 = q.c0; G.rate = FRAME; gbFb2Set(G, q.hyps, q.now); })()`, ctx);
      out = { ok: true };
    } else if (q.cmd === 'eval') out = { v: vm.runInContext(q.code, ctx) };
  } catch (e) { out = { err: String(e && e.stack || e) }; }
  process.stdout.write(JSON.stringify(out) + '\n');
});
