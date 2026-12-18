//@ ChargeTime v312 (Glitchless): the page glue for the Power Bounce fights - Big Lantern Ghost, General Guy, Lava Piranha, Crystal King.
//@ Included by page_template.html after gl_live.js; needs charge_live/gl_bounce.js (GLB), charge_live/glpb_lines.js (GLB_LINES),
//@ shared/shake_core.js (SHK), shared/shake_search.js (SHKSEARCH) and the page globals (shkGray / shkSmall / shkChanged / SHK_WASM, CPH,
//@ consoleRate, psPD, playBeeps, cancelBeeps, beepsInFlight, pressTime, earliestFrame, num, slog). README "v312".
/* The route column runs in story order: Big Lantern Ghost (omo_12) -> General Guy (omo_15) -> Putrid Piranha (jan_15, gl_live.js) ->
 * Lava Piranha (kzn_19) -> Crystal King (pra_32). GBR.cur is the fight the pictures go to (glRouteFrame); a click on a row moves it.
 * Per fight:
 *  1. the line (held: let it print, keep the box open ~1 s, close it with A; or B held): read off the capture with the v275 generic reader
 *     (SHK.plan: the shifts against the line's own reference frame, the 2^32 search, SHK.solve with 1-2 draws between frames: the step and
 *     the coin) -> the seed: the anchor, the stream every later state is on;
 *  2. each bounce turn: the coin's spin starts (CPH) of the bounce turn's menu (the stretch of starts after the status bar's gap: the
 *     partner's action first on Big Lantern Ghost's T1 / T2, Lava Piranha's T1 / T2 and Crystal King's T2, so the second stretch) relock
 *     the state: every stream position W draws on from the anchor (GLB.relock: the coin's draws and the boss's own: the lantern, the
 *     crystal bits) weighed by the starts; the turn between is not carried (enemy AI, Mega Shock, the partner's action command);
 *  3. the plan: P(bounces >= the needed count) per target-A frame with the press spread (GLB.table / chances / plan), the earliest frame
 *     reaching the aim (Bounce aim), beeped as the Spook's (playBeeps); replanned as the starts come in until the beeps begin;
 *  4. after the press the anchor is the top state at the planned frame and the next bounce turn relocks from it.
 * Crystal King: the needed count of each turn from the HP left (GLB.ckNeed: the later turns at 4 bounces each), the runner's own count
 * after each turn (the -/+ on the panel), and the 'fewest bounces' splits (GLB.ckSplits). */
const GBX = { STRETCH_GAP: 1800, W: 20000, WBITS: 8000, HORIZON: 900, MIN_STARTS: 3, KEEP: 48, LAT: 5.2, SD: 0.5, AFTER: 12000 };
/* the fights: turn c = the bounce model (GLB.bounces: v, H0, P, B, hp); pre = the partner acts first (the bounce menu is the turn's 2nd
 * stretch of coin starts). Emulator (charge_live/tools/glpb, test_v312): H0 / P / B / the extra draws of every turn below were measured
 * on the route's own turns (151 chains, every draw matched). */
const GBF = {
  blg: { name: 'Big Lantern Ghost', map: 'omo_12', line: 'blg', en: '"I\'ll beat Mario... nowhere to run..."', kind: 'lantern', setup: 'Super Boots, Mega Rush (1 HP), Power Bounce; Goombario',
    turns: [{ id: 'T1', what: 'T1: Headbonk ×2 (the lantern), Power Bounce ×5', need: 5, pre: true, c: { v: 75, H0: 41, P: 39, B: 6 } },
            { id: 'T2', what: 'T2: Headbonk ×2, Power Bounce ×5 (the kill)', need: 5, pre: true, c: { v: 75, H0: 41, P: 39, B: 6, hp: 20 } }] },
  gg: { name: 'General Guy', map: 'omo_15', line: 'gg', en: '"Chaaarge!"', kind: null, lead: 8, setup: 'Super Boots, Mega Rush (1 HP), Power Bounce; Watt (Super)',
    info: ['T1: Jump ×2; Electro Dash · T2: Star Storm · T3: Jump ×2; Power Shock · T4: Jump ×2 (no plan)', 'T3 Close Call on the Shy Stack: not built (README v312, v314)',
      'Tank phase: General Guy throws the bomb on a roll of 60+ (40 %), else the lightning; T5: the General Guy bomb setting beeps the A that closes his last box (README v315: it costs more holding than it saves; breaking the light bulb: not used, costs a turn)'],
    turns: [{ id: 'T5', what: 'T5: Power Bounce ×6 on the tank; Electro Dash', need: 6, pre: false, bomb: true, c: { v: 75, H0: 52, P: 39, B: 4 } },
            { id: 'T6', what: 'T6: Power Bounce ×4; Electro Dash', need: 4, pre: false, c: { v: 75, H0: 52, P: 39, B: 4 } }] },
  lp: { name: 'Lava Piranha', map: 'kzn_19', line: 'lp', en: 'its speech, page 4', kind: null, setup: 'Super Boots, Mega Rush (1 HP), Power Bounce; Watt (Ultra) or Bow',
    turns: [{ id: 'T1', what: 'T1: Mega Shock, Power Bounce ×4', need: 4, pre: true, c: { v: 70, H0: 48, P: 39, B: 6 } },
            { id: 'T2', what: 'T2: Turbo Charge, Power Bounce ×4 (phase 1\'s kill)', need: 4, pre: true, c: { v: 70, H0: 48, P: 39, B: 7, hp: 22 } },
            { id: 'T3', what: 'T3 (phase 2): Power Bounce ×6; Electro Dash (untimed)', need: 6, pre: false, c: { v: 70, H0: 48, P: 39, B: 8, hp: 40 } }],
    bow: [{ id: 'T1', what: 'T1: Power Bounce ×5; Outta Sight', need: 5, pre: false, c: { v: 70, H0: 47, P: 39, B: 6 } },
          { id: 'T2', what: 'T2: Power Bounce ×5 (phase 1\'s kill)', need: 5, pre: false, c: { v: 70, H0: 48, P: 39, B: 6, hp: 20 } },
          { id: 'T3', what: 'T3 (phase 2): Power Bounce ×7; Smack ×5', need: 7, pre: false, carry: true, c: { v: 70, H0: 48, P: 39, B: 8, hp: 40 } }] },
  ck: { name: 'Crystal King', map: 'pra_32', line: 'ck', en: 'his speech, page 3', kind: 'ck', hp: 70, lead: 2, setup: 'Ultra Boots, Mega Rush (1 HP), Super Charge, P-Up D-Down; Watt (Ultra)',
    info: ['T1: Super Charge; Do Nothing (no plan; block the Crystal Bits)'],
    turns: [{ id: 'T2', what: 'T2: Mega Shock, Power Bounce', pre: true, c: { v: 70, H0: 49, H0b: 46, P: 27, B: 9 } },
            { id: 'T3', what: 'T3: Power Bounce', pre: false, c: { v: 70, H0: 49, H0b: 46, P: 27, B: 6 } },
            { id: 'T4', what: 'T4: Power Bounce', pre: false, c: { v: 70, H0: 49, H0b: 46, P: 27, B: 6 } }] }
};
const GB_ORDER = ['blg', 'gg', 'put', 'lp', 'ck'];
var GBR = { cur: 'blg' };
var GB = {};
const gbEl = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
function gbLog(ev, d) { if (typeof slog === 'function') slog(ev, Object.assign({ cat: 'glitchless', fight: GBR.cur }, d || {})); }
const gbRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
const gbHex = s => (s >>> 0).toString(16).padStart(8, '0');
function gbOpt(id, key, def) { const el = gbEl(id); return el ? el.value : def; }
function gbLpBow() { return gbOpt('gb-lp', 'tot-gb-lp', 'watt') === 'bow'; }
function gbAim() { const v = parseFloat(gbOpt('gb-aim', 'tot-gb-aim', '0.9')); return v > 0 && v < 1 ? v : 0.9; }
function gbPh2B() { return gbOpt('gb-lp2', 'tot-gb-lp2', 'ice') === 'fire' ? 6 : 8; }     // v313: Ice Power +2 on phase 2 (emulator: 8 with Bow, no Turbo Charge left on the Watt route's T3 either)
function gbTurns(k) {
  const F = GBF[k]; if (!F) return [];
  if (k === 'lp') { const T = (gbLpBow() ? F.bow : F.turns).map(t => Object.assign({}, t, { c: Object.assign({}, t.c) })); T[2].c.B = gbPh2B();
    // v313 (Bow): T2's kill is at the HP T1 left (T1's count as got, else as needed): the need the fewest bounces that reach it
    if (gbLpBow()) { const G = GB.lp, g1 = G && G.got.T1 != null ? G.got.T1 : T[0].need; T[1].c.hp = 40 - GLB.dmgOf(g1, T[0].c.B); let n = 1; while (GLB.dmgOf(n, T[1].c.B) < T[1].c.hp && n < 20) n++; T[1].need = n; }
    return T; }
  return F.turns;
}
function gbNew(k) {
  return { k, st: 'watch', row: { cls: 'watch', text: GB_LINES_OK(k) ? 'watching… (hold the line open, then A)' : 'no line data yet: the line is not read (README v312)' }, fr: [], last: null, lastSmall: null, down: 0,
    anchors: null, anchorT: null, turn: 0, stretch: 0, ev0: null, evN: 0, lastEvT: null, T0: null, L: null, plan: null, rows: {}, got: {}, hpLeft: GBF[k] && GBF[k].hp || null, job: null, msg: '' };
}
function GB_LINES_OK(k) { return typeof GLB_LINES !== 'undefined' && !!GLB_LINES[GBF[k] && GBF[k].line]; }
function gbF() { if (!GB[GBR.cur]) GB[GBR.cur] = gbNew(GBR.cur); return GB[GBR.cur]; }
/* ---------- the pictures (onFrame0 -> glRouteFrame, Glitchless only) ---------- */
function glRouteFrame(t, present) {
  if (GBR.cur === 'put') {
    // the Putrid Piranhas' Spook pressed 20 s ago: the route moves on to Lava Piranha
    if (typeof GL !== 'undefined' && GL.st === 'pressed' && GL.pressT && performance.now() > GL.pressT + 20000) { gbNext('put'); return gbFrame(t, present); }
    return typeof glFrame === 'function' ? glFrame(t, present) : undefined;
  }
  return gbFrame(t, present);
}
// the next fight in story order (a fight done: its last bounce turn pressed)
function gbNext(k) { const i = GB_ORDER.indexOf(k); if (i < 0 || i + 1 >= GB_ORDER.length) return; GBR.cur = GB_ORDER[i + 1]; if (GBR.cur !== 'put' && !GB[GBR.cur]) GB[GBR.cur] = gbNew(GBR.cur); gbLog('gbRoute', { auto: true, from: k, to: GBR.cur }); gbShow(); }
let GB_LINE = {};
function gbLine(k) { const id = GBF[k] && GBF[k].line; if (!id || typeof GLB_LINES === 'undefined' || !GLB_LINES[id] || typeof SHK === 'undefined') return null; return GB_LINE[id] || (GB_LINE[id] = SHK.lineOf(GLB_LINES[id])); }
function gbFrame(t, present) {
  const G = gbF();
  if (G.st === 'watch' || G.st === 'reading') { const L = gbLine(G.k); if (L) gbLineStep(G, t, L); }
  if (G.anchors) gbCoin(G, t);
}
/* 1. the line: the watcher starts on a picture of the line (its template, most glyphs present), reads every changed picture while the
 * line shows, and searches once it is gone 3 pictures (or 240 read) */
function gbLook(L, g) { const det = SHK.detect(L, g); if (det.score < 0.3) return { det }; const pres = SHK.presence(L, g, det, 6), np = pres.sc.filter(v => v >= 0.6).length; return { det, pres, np }; }
function gbLineStep(G, t, L) {
  if (G.st === 'watch') {
    const gs = typeof shkSmall === 'function' ? shkSmall(L) : null; if (!gs) return; if (!shkChanged(gs, G.lastSmall)) return; G.lastSmall = gs; if (SHK.detectSmall(L, gs) < 0.4) return;
    const g = shkGray(L); if (!g) return; const r = gbLook(L, g); if (!r.pres || r.np < Math.max(3, Math.ceil(0.9 * L.n)) || r.det.score < 0.6) return;
    G.st = 'reading'; G.fr = []; G.t0 = t; G.rate = gbRate(); G.down = 0; G.last = g; G.fr.push({ f: 0, t, g, off: r.det, pres: r.pres });
    G.row = { cls: 'read', text: 'reading…' }; gbLog('gbSeen', { score: +r.det.score.toFixed(3), glyphs: r.np, of: L.n }); gbShow(); return;
  }
  const g = shkGray(L); if (!g) return;
  if (!shkChanged(g, G.last)) { if (G.miss && ++G.down >= 3) gbAnalyse(G, L, 'gone'); return; }     // the same picture again: a gone line stays gone
  G.last = g;
  const r = gbLook(L, g);
  if (r.pres && r.np >= Math.ceil(0.9 * L.n)) { G.fr.push({ f: Math.round((t - G.t0) / G.rate), t, g, off: r.det, pres: r.pres }); G.down = 0; G.miss = false; G.lastT = t; G.row = { cls: 'read', text: 'box open: ' + G.fr.length + ' pictures read' }; if (G.fr.length >= 240) gbAnalyse(G, L, 'held'); else gbShow(true); return; }
  G.miss = true; if (++G.down >= 3) gbAnalyse(G, L, 'gone');
}
function gbAnalyse(G, L, why) {
  G.st = 'search';
  // the box's own closing pictures (fewer glyphs) are not read: every picture kept shows 90 %+ of the glyphs; the last 2 dropped (a closing bubble's first frames)
  const fr = G.fr.length > 6 ? G.fr.slice(0, -2) : G.fr;
  const P = SHK.plan(L, fr, { clip: 'draw', rate: G.rate });
  if (P.chain) { P.chain.forEach(c => { c.list = Array.from({ length: L.n }, (_, k) => k); }); const c = SHK.anchorCons(P.chain); P.cons = c; P.A = c.A; P.nAbs = c.nAbs; }     // held: every glyph drawn every frame
  gbLog('gbFrames', { why, pictures: G.fr.length, used: fr.length, chain: P.chain ? P.chain.length : 0, nAbs: P.nAbs || 0, fail: P.fail || null });
  if (P.fail || !P.chain || P.chain.length < 2) return gbFail(G, P.fail || 'too few pictures', true);
  G.P = P; G.pairs = P.nAbs < 24 ? gbPairs(P.chain) : null; G.try = 0;
  if (G.pairs && !G.pairs.length) return gbFail(G, 'too few shake bits (' + P.nAbs + ')', true);
  gbSearch(G, L);
}
function gbPairs(C) { return GLB.linePairs(SHK, C); }     // a short line: a two-frame anchor (gl_bounce.js linePairs)
function gbSearch(G, L) {
  const P = G.P; if (G.pairs) { const c = G.pairs[G.try]; P.cons = c; P.A = c.A; P.nAbs = c.nAbs; }
  G.row = { cls: 'read', text: 'searching the seed…' }; gbShow();
  const t1 = performance.now(), J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), P.cons, { cap: 200000 }) : null;
  if (!J) return gbFail(G, 'no worker / kernel for the search');
  G.job = J;
  J.done.then(hits => { if (G.job === J) G.job = null; if (hits == null || G.st !== 'search') return; gbSolved(G, L, P, hits, t1); });
}
function gbSolved(G, L, P, hits, t1) {
  const R = SHK.solve(hits, P, 1, 2, 4, L.n), sols = R.sols;
  gbLog('gbSearch', { hits: hits.length, seeds: sols.length, pass: R.pass, pair: G.pairs ? G.try : null, first: sols.slice(0, 4).map(s => gbHex(s.s[0])), ms: Math.round(performance.now() - t1) });
  if (!sols.length && G.pairs && ++G.try < G.pairs.length) return gbSearch(G, L);
  if (!sols.length) return gbFail(G, 'no seed fits the pictures read');
  if (sols.length > 4) return gbFail(G, sols.length + ' seeds fit (too few pictures)');
  // the anchor: each seed's block start on the last chain frame (the stream's position at that picture); the time: that picture's
  const C = P.chain, j = C.length - 1, tj = G.fr[C[j].j] ? G.fr[C[j].j].t : G.lastT;
  G.anchors = sols.map(s => s.s[j] >>> 0); G.anchorT = tj; G.st = 'battle'; G.turn = 0; G.stretch = 0; G.lead = GBF[G.k].lead || 0; G.ev0 = null; G.lastEvT = null; G.L = null;
  G.row = { cls: 'ok', text: 'read ✓ (' + G.anchors.map(gbHex).join(', ') + ')' };
  G.msg = 'line read: waiting for the battle\'s menus (the coin)'; gbShow();
}
function gbFail(G, why, again) { gbLog('gbFallback', { why }); G.st = again ? 'watch' : 'failed'; G.row = { cls: again ? 'watch' : 'bad', text: again ? 'watching… (' + why + ')' : 'not read (' + why + ')' }; G.fr = []; G.lastSmall = null; gbShow(); }
/* 2. the coin's spin starts: a stretch is the run of starts with no gap of STRETCH_GAP ms (the status bar hides between menus) */
function gbCoin(G, t) {
  if (typeof CPH === 'undefined' || G.st === 'done') return;
  if (!G.rate) G.rate = gbRate();     // (an anchor set without a line read: a row click after a reload)
  const evs = CPH.ev.filter(e => e.t > G.anchorT && e.draw != null);
  if (evs.length === G.evN) { gbTick(G); return; } G.evN = evs.length;
  const last = evs[evs.length - 1];
  if (G.lastEvT == null || last.t - G.lastEvT > GBX.STRETCH_GAP) {     // a new stretch: the starts since the gap
    let i = evs.length - 1; while (i > 0 && evs[i].t - evs[i - 1].t <= GBX.STRETCH_GAP) i--;
    if (G.ev0 == null || evs[i].t !== G.ev0) {
      // the stretch before locked (90 %+): the anchor moves to its state at its last start (the stream's place then), so the next relock's window starts there
      if (G.L && G.S && G.S[0] && G.S[0].w >= 0.9 && G.lastE) { const q = GLB.idle(G.S[0], Math.max(0, Math.floor(G.lastE.f) - G.L.g0)); G.anchors = [q.s]; G.anchorT = G.lastE.t; gbLog('gbCarry', { from: G.stretch, w: +G.S[0].w.toFixed(3) }); }
      G.ev0 = evs[i].t; if (G.lead > 0) G.lead--; else G.stretch++; G.L = null; G.S = null; G.plan = null; G.T0 = evs[i].t; gbLog('gbStretch', { turn: gbTurn(G) && gbTurn(G).id, stretch: G.stretch, lead: G.lead, bounce: gbIsBounce(G) }); }
  }
  G.lastEvT = last.t;
  const E = evs.filter(e => e.t >= G.ev0).map(e => ({ f: (e.t - G.T0) / G.rate - GBX.LAT, d: e.draw, c: e.c == null ? 0.9 : e.c, t: e.t }));
  if (E.filter(e => e.d === true).length < GBX.MIN_STARTS) { gbShow(true); return; }
  G.lastE = E[E.length - 1];
  gbRelock(G, E);     // every stretch relocks (a lead stretch too: its lock carries the anchor); only the bounce stretch plans
}
const gbTurn = G => gbTurns(G.k)[G.turn] || null;
/* the crystal bits' relock (57 bit sets a candidate) in slices of 400 draws (a slice ~0.3 s), the pools merged, then every start */
function gbRelockSliced(G, E, kind, W) {
  if (G.slicing) return; G.slicing = true; const a = G.anchors[0], pool = [], t1 = performance.now(); let lo = 0, g0 = null, n = 0;
  const step = () => {
    if (G.st === 'failed') { G.slicing = false; return; }
    const R = GLB.relock(a, lo, Math.min(W, lo + 399), E, kind, { keep: 400, sd: GBX.SD }); if (R) { pool.push(...R.pool); g0 = R.g0; n += R.n; }
    lo += 400; if (lo <= W) { G.msg = 'the crystal bits are out: relocking with them (' + Math.round(100 * lo / W) + '%)'; gbShow(true); setTimeout(step, 0); return; }
    G.slicing = false; if (!pool.length) return;
    G.L = Object.assign(GLB.rescore({ pool, g0, n }, E, { keep: 400, sd: GBX.SD }), { anchor: a, kind, n }); G.msg = '';
    gbLog('gbRelock', { turn: gbTurn(G) && gbTurn(G).id, kind, sliced: true, cands: n, pool: pool.length, ms: Math.round(performance.now() - t1) });
    G.S = GLB.merge(G.L.states).slice(0, GBX.KEEP); if (gbIsBounce(G)) gbPlan(G, 'bits'); else gbShow(true);
  };
  setTimeout(step, 0);
}
function gbIsBounce(G) { const T = gbTurn(G); return !!T && !(G.lead > 0) && G.stretch === (T.pre ? 2 : 1); }
function gbKind(G) { const K = GBF[G.k].kind; return K === 'ck' ? (G.bits ? 'bits' : null) : K; }
/* the relock: from each anchor over [0, W] (the crystal bits: WBITS); the first 3 starts on every candidate, the rest on the survivors */
function gbRelock(G, E) {
  const Tc = gbTurn(G);
  if (Tc && Tc.carry && G.carry && gbIsBounce(G)) {     // v313: the carried states (no window): the stretch's starts pick among them
    const sh = (G.carry.T0 - G.T0) / G.rate, C = G.carry.cands.map(c => Object.assign({}, c, { at: Math.round(c.at + sh) })), W = GLB.carryWeigh(C, E, GBX.SD);
    if (W.best > -4.6 || E.length < 6) { G.L = { g0: W.g0, best: W.best, n: C.length, kind: 'carry', states: W.states }; G.S = GLB.merge(W.states.filter(x => x.w > 1e-4)).slice(0, GBX.KEEP);
      gbLog('gbRelock', { turn: Tc.id, carried: true, starts: E.length, cands: C.length, top: +(G.S[0] ? G.S[0].w : 0).toFixed(3), best: +W.best.toFixed(2) }); return gbPlan(G, 'carry'); }
    gbLog('gbCarryLost', { best: +W.best.toFixed(2), starts: E.length }); G.carry = null; G.L = null;     // nothing carried fits: the window relock
  }
  const t1 = performance.now(), kind = gbKind(G), W = kind === 'bits' ? GBX.WBITS : GBX.W;
  if (kind === 'bits' && (!G.L || G.L.kind !== kind)) return gbRelockSliced(G, E, kind, W);
  if (!G.L || G.L.kind !== kind) {
    let best = null; for (const a of G.anchors) { const R = GLB.relock(a, 0, W, E, kind, { keep: 400, sd: GBX.SD }); if (R && (!best || R.best > best.best)) best = Object.assign(R, { anchor: a }); }
    if (!best) return; G.L = Object.assign(best, { kind });
  } else if (E.length !== G.L.nE) G.L = Object.assign(GLB.rescore(G.L, E, { keep: 400, sd: GBX.SD }), { anchor: G.L.anchor, kind });
  const S = GLB.merge(G.L.states).slice(0, GBX.KEEP); G.S = S;
  // Crystal King: a poor fit (3+ starts off) with no bits tried: the bits are out (a summon's 3 sparkles): relock with them
  if (GBF[G.k].kind === 'ck' && !G.bits && E.length >= 8 && G.L.best < -6) { gbLog('gbBits', { best: +G.L.best.toFixed(2) }); G.bits = true; G.L = null; return gbRelock(G, E); }
  gbLog('gbRelock', { turn: gbTurn(G) && gbTurn(G).id, bounce: gbIsBounce(G), starts: E.length, kind, cands: G.L.n, kept: S.length, top: +(S[0] ? S[0].w : 0).toFixed(3), best: +G.L.best.toFixed(2), ms: Math.round(performance.now() - t1) });
  if (gbIsBounce(G)) gbPlan(G, 'starts'); else gbShow(true);
}
/* v315: General Guy's bomb (T5): the beep for the A that closes his last box (GLB.ggPlan: the kept states x Mario's press spread x the
 * runner's own pace for Electro Dash and the text) on T5's clock. Modes (#gb-ggbomb): quick (the best frame within 1 s of the box's
 * likely end: ~65 %), sure (the first frame reaching 85 %: ~4 s more holding), off. The beep series is played at once (it is ~25-35 s on). */
function gbBombMode() { const v = gbOpt('gb-ggbomb', 'tot-gb-ggbomb', 'off'); return v === 'quick' || v === 'sure' ? v : 'off'; }
function gbBombPlan(G, T, P) {
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], mode = gbBombMode(), S = GLB.merge(G.L.states || G.S).slice(0, 24);
  const B = GLB.ggPlan(S, G.L.g0, P.A, T.c, PD, mode === 'sure' ? { aim: 0.85, w: 300 } : { aim: 0.99, w: 30 }); if (!B) return;
  const rate = G.rate, t0 = G.T0 - (typeof num === 'function' ? num('vlag') : 0) - rate, tPress = typeof pressTime === 'function' ? pressTime(t0, rate, B.c) : t0 + (B.c - 0.5) * rate;
  // the hold: from the median pace's end of page 2 to the beep (the beep waits for the slow paces too); the expected gain against
  // closing at once (40 % bomb): 2.83 s x (p - 0.4) - the hold (the runner: the bomb is 2.83 s faster than the lightning)
  const R = (() => { let q = 77; return () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return q / 4294967296; }; })(), end = GLB.ggChainEnd(S[0], P.A - G.L.g0, T.c), e3 = [];
  if (end != null) for (let i = 0; i < 101; i++) e3.push(GLB.ggScen(end, R).end3); e3.sort((a, b) => a - b);
  const hold = e3.length ? Math.max(0, (B.c - G.L.g0 - e3[50]) / 30) : 0;
  G.bomb = { c: B.c, p: B.p, hold, net: 2.83 * (B.p - 0.4) - hold, tPress, mode };
  gbLog('gbBomb', { mode, c: B.c, p: +B.p.toFixed(3), hold: +(G.bomb.hold).toFixed(2), net: +G.bomb.net.toFixed(2), inMs: Math.round(tPress - performance.now()) });
  const ok = typeof playBeeps === 'function' ? playBeeps(tPress) : false; G.bomb.beeped = !!ok;
  G.rows.bomb = { cls: 'ok', text: 'General Guy bomb: close his last box on the beep (' + (mode === 'sure' ? 'sure' : 'quick') + '): ~' + Math.round(100 * B.p) + '% (blind 40%)' };
}
// Crystal King: each turn's need from the HP left after the turns before it (their counts as got, else as needed)
function gbCkNeeds(G) { const T = gbTurns('ck'), out = []; let hp = GBF.ck.hp;
  T.forEach((t, i) => { const n = GLB.ckNeed(hp, t.c.B, T.length - 1 - i, 6, 4); out.push(n); hp = Math.max(0, hp - GLB.dmgOf(G.got[t.id] != null ? G.got[t.id] : n, t.c.B)); }); return out; }
function gbNeed(G) {
  const T = gbTurn(G); if (!T) return null; if (G.k !== 'ck') return T.need;
  const later = gbTurns('ck').length - 1 - G.turn;
  return GLB.ckNeed(G.hpLeft, T.c.B, later, 6, 4);
}
/* 3. the plan: the table over [earliest, + HORIZON] for the kept states, P(hits >= need) with the press spread, the aim's earliest frame */
function gbPlan(G, why) {
  const T = gbTurn(G); if (!T || !G.S || !G.S.length) return;
  if (G.plan && typeof beepsInFlight === 'function' && beepsInFlight(performance.now())) return;
  const rate = G.rate, now = performance.now(), t0 = G.T0 - (typeof num === 'function' ? num('vlag') : 0) - rate;
  const eF = typeof earliestFrame === 'function' ? earliestFrame(t0, rate, now) : Math.ceil((now + 2000 - t0) / rate), g0 = G.L.g0;
  const c = Object.assign({}, T.c); if (G.bits && c.H0b) c.H0 = c.H0b;
  const need = gbNeed(G), from = Math.max(eF, g0 + 1), N = GBX.HORIZON, Tb = GLB.table(G.S, g0, from, N, c);
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], C = GLB.chances(G.S, Tb, need, PD), P = GLB.plan(C, from, from, gbAim());
  if (!P) return;
  const plan = Object.assign(P, { need, turn: T.id, tPress: typeof pressTime === 'function' ? pressTime(t0, rate, P.A) : t0 + (P.A - 0.5) * rate, top: G.S[0].w, states: G.S.length, why, g0 });
  const old = G.plan;
  if (old && old.A === plan.A) { Object.assign(old, { p: plan.p, pp: plan.pp, top: plan.top }); gbShow(); return; }
  if (old && old.tPress - now < 1500) return;
  G.plan = plan;
  gbLog('gbPlan', { turn: T.id, need, A: P.A, fromMenu: +((P.A + GBX.LAT) * rate / 1000).toFixed(2), p: +P.p.toFixed(3), pp: +P.pp.toFixed(3), aimed: P.aimed, wait: P.wait, top: +plan.top.toFixed(3), states: plan.states, aim: gbAim(), H0: c.H0, B: c.B, why });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless bounce replan' });
  plan.beeped = typeof playBeeps === 'function' ? !!playBeeps(plan.tPress) : false;
  gbLog('gbBeep', { A: P.A, ok: plan.beeped, inMs: Math.round(plan.tPress - now) });
  gbShow();
}
/* 4. after the press: the anchor moves to the top state at the planned frame; the next bounce turn relocks from it */
function gbTick(G) {
  const P = G.plan; if (!P || performance.now() < P.tPress + GBX.AFTER) { if (P) gbShow(true); return; }
  const T = gbTurn(G), top = G.S[0], at = GLB.idle(top, Math.max(0, P.A - G.L.g0));
  // v313: Lava Piranha's phase 1 kill (the Bow route's T2) is carried exactly to T3's menu: every kept state x the press spread
  // (GLB.lpCarry; all the relock's states, not only the plan's 48: the truth is often outside them), each with its menu's frame on this stretch's clock; T3 weighs them by its own starts (GLB.carryWeigh)
  const nxt = gbTurns(G.k)[G.turn + 1];
  if (nxt && nxt.carry) { const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], C = [];
    for (const o of GLB.merge(G.L.states || G.S)) for (const [e, w] of PD) { if (Math.abs(e) > 2) continue; const r = GLB.lpCarry(o, P.A + e - G.L.g0, Object.assign({}, T.c)); if (r && r.kill) C.push({ s: r.s, nc: r.nc, w: o.w * w, at: G.L.g0 + r.f }); }
    G.carry = C.length ? { cands: C, T0: G.T0, rate: G.rate } : null; gbLog('gbCarry', { to: nxt.id, cands: C.length }); }
  if (T.bomb && gbBombMode() !== 'off') gbBombPlan(G, T, P);     // v315 (before the lock is let go)
  G.anchors = [at.s]; G.anchorT = P.tPress; G.evN = 0; G.lastEvT = null; G.ev0 = null; G.stretch = 0; G.L = null; G.S = null;
  G.got[T.id] = G.got[T.id] != null ? G.got[T.id] : P.need;
  if (G.k === 'ck') G.hpLeft = Math.max(0, GBF.ck.hp - gbTurns('ck').reduce((a, t) => a + (G.got[t.id] != null ? GLB.dmgOf(G.got[t.id], t.c.B) : 0), 0));
  G.rows[T.id] = { cls: 'ok', text: 'pressed: ×' + P.need + ' needed, ' + Math.round(100 * P.p) + '%' };
  gbLog('gbPressed', { turn: T.id, A: P.A, need: P.need, p: +P.p.toFixed(3), hpLeft: G.hpLeft });
  G.plan = null; G.turn++; if (!gbTurn(G)) { G.st = 'done'; return gbNext(G.k); }
  gbShow();
}
/* ---------- the panel and the route column ---------- */
function gbPlanText(G) {
  const P = G.plan, T = gbTurn(G); if (!T) return G.st === 'done' ? 'done' : '–';
  if (!P) { if (!G.anchors) return T.id + ': waiting for the line'; return T.id + ': ' + (gbIsBounce(G) ? 'reading the coin (' + (G.L ? 'top ' + Math.round(100 * (G.S && G.S[0] ? G.S[0].w : 0)) + '%' : 'starts') + ')' : (T.pre && G.stretch < 2 ? 'waiting for the bounce menu (after the partner)' : 'waiting for the menu')); }
  const s = ((P.A + GBX.LAT) * G.rate / 1000).toFixed(1), left = (P.tPress - performance.now()) / 1000;
  return T.id + ' Bounce ×' + P.need + ' needed: A at +' + s + ' s, ' + Math.round(100 * P.p) + '%' + (P.aimed ? '' : ' (the best in 30 s)') + (left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : '') + (P.beeped ? '' : ' · no beeps (too soon)');
}
function gbBadge(G) {
  if (G.st === 'reading' || G.st === 'search') return { state: 'reading', text: 'READING LINE', why: GBF[G.k].name };
  if (!G.anchors) return { state: 'no', text: 'NOT LOCKED', why: G.st === 'failed' ? 'no read' : 'watching for the line' };
  if (!G.S || !G.S.length) return { state: 'reading', text: 'LINE READ', why: 'waiting for the coin' };
  const w = G.S[0].w; return w >= 0.9 ? { state: 'ok', text: 'LOCKED', why: 'one state (' + Math.round(100 * w) + '%)' } : { state: 'doubt', text: 'NARROWING', why: 'top ' + Math.round(100 * w) + '%' };
}
function gbRouteHtml(part) {
  if (typeof document === 'undefined') return '';
  const ks = part === 'pre' ? ['blg', 'gg'] : ['lp', 'ck'], esc = s => String(s).replace(/[<>&]/g, '');
  let h = '';
  for (const k of ks) {
    const F = GBF[k], G = GB[k] || gbNew(k), on = GBR.cur === k;
    h += '<li class="glhead' + (on ? ' on' : '') + '" data-gb="' + k + ':line" role="button" tabindex="0"><b>' + esc(F.name + ' (' + F.map + ')') + '</b> <i class="note">' + esc(F.en) + '</i></li>';
    h += '<li class="glrow shkrow shk-' + G.row.cls + (on && !G.anchors ? ' shk-cur' : '') + '" data-gb="' + k + ':line" role="button" tabindex="0" title="Click: watch for this line again."><span class="shkt">line: ' + esc(G.row.text) + '</span></li>';
    for (const s of F.info || []) h += '<li class="glrow shkrow shk-watch" data-gb="' + k + ':info"><span class="shkt">' + esc(s) + '</span></li>';
    gbTurns(k).forEach((T, i) => {
      const cur = on && G.anchors && G.turn === i, r = G.rows[T.id];
      const need = k === 'ck' ? gbCkNeeds(G)[i] : T.need;
      const txt = r ? r.text : cur && G.plan ? gbPlanText(G) : cur ? gbPlanText(G) : (need ? 'Bounce ×' + need + ' needed' : 'Bounce');
      h += '<li class="glrow shkrow shk-' + (r ? r.cls : cur ? 'read' : 'watch') + (cur ? ' shk-cur' : '') + '" data-gb="' + k + ':' + i + '" role="button" tabindex="0" title="Click: the route on this turn (its relock starts from the anchor the page holds)."><span class="shkt">' + esc(T.what + ' · ' + txt) + (k === 'ck' && G.got[T.id] != null ? ' · got ' + G.got[T.id] : '') + '</span></li>';
    });
  }
  return h;
}
function gbShow(light) {
  if (typeof document === 'undefined') return;
  if (!light && typeof glShow === 'function') { if (typeof GL !== 'undefined') GL._shown = false; glShow(); }
  const pan = gbEl('glpb-panel'); if (!pan) return;
  const k = GBR.cur, G = GB[k] || gbNew(k), F = GBF[k];
  pan.hidden = k === 'put';
  if (!F) return;
  const ti = gbEl('gb-title'); if (ti && ti.textContent !== 'Glitchless: ' + F.name + ' (JP)') ti.textContent = 'Glitchless: ' + F.name + ' (JP)';
  const B = gbBadge(G), bb = gbEl('gb-badge'); if (bb) { bb.className = 'lockb ' + B.state; bb.dataset.state = B.state; const a = bb.querySelector('b'), s = bb.querySelector('small'); if (a.textContent !== B.text) a.textContent = B.text; if (s.textContent !== B.why) s.textContent = B.why; }
  const pl = gbEl('gb-plan'); if (pl) { const t = gbPlanText(G); if (pl.textContent !== t) pl.textContent = t; }
  const st = gbEl('gb-status'); if (st) {
    let t = 'Line: ' + G.row.text + '\nSetup: ' + F.setup;
    if (k === 'ck') { const left = gbTurns('ck').slice(G.turn).map(T => T.c.B), sp = GLB.ckSplits(G.hpLeft, left.length ? left : [6], 9).slice(0, 4);
      t += '\nHP left ' + G.hpLeft + ' · fewest bounces: ' + (sp.length ? sp.map(r => r[0].join('+') + ' (' + r[1] + ')').join(', ') : '–'); }
    if (k === 'gg' && G.bomb) { const l = (G.bomb.tPress - performance.now()) / 1000; t += '\nGeneral Guy\'s bomb: close his last box on the beep' + (l > 0 ? ' (in ' + l.toFixed(1) + ' s)' : '') + ': ~' + Math.round(100 * G.bomb.p) + '% (blind 40%), holding the box ~' + G.bomb.hold.toFixed(1) + ' s: ' + (G.bomb.net >= 0 ? '+' : '') + G.bomb.net.toFixed(1) + ' s expected'; }
    if (G.msg) t += '\n' + G.msg; if (st.textContent !== t) st.textContent = t; }
  const gr = gbEl('gb-got'); if (gr) { const T = gbTurns(k)[Math.max(0, G.turn - 1)]; gr.hidden = !((k === 'ck' || (k === 'lp' && gbLpBow())) && G.turn > 0 && T); /* v313: Lava Piranha's Bow route too (T1's count sets T2's kill) */ if (!gr.hidden) { const v = gbEl('gb-got-n'); if (v) v.textContent = T.id + ' got ' + G.got[T.id] + ' (' + GLB.dmgOf(G.got[T.id] || 0, T.c.B) + ' damage)'; } }
}
function gbClick(key) {
  const [k, what] = String(key).split(':'); if (!GBF[k]) return;
  GBR.cur = k; const G = GB[k] || (GB[k] = gbNew(k));
  if (what === 'line') { if (G.job) { try { G.job.stop(); } catch (e) {} } GB[k] = gbNew(k); }
  else if (/^\d+$/.test(what)) { G.turn = +what; G.stretch = 0; G.lead = 0; G.ev0 = null; G.lastEvT = null; G.L = null; G.S = null; G.plan = null; if (G.st === 'done') G.st = 'battle'; }
  gbLog('gbRoute', { row: key }); gbShow();
}
function gbGot(d) { const k = GBR.cur, G = GB[k]; if (!G || G.turn < 1) return; const T = gbTurns(k)[G.turn - 1]; G.got[T.id] = Math.max(1, Math.min(20, (G.got[T.id] || 1) + d));
  if (k === 'ck') G.hpLeft = Math.max(0, GBF.ck.hp - gbTurns('ck').reduce((a, t) => a + (G.got[t.id] != null ? GLB.dmgOf(G.got[t.id], t.c.B) : 0), 0));
  gbLog('gbGot', { turn: T.id, got: G.got[T.id], hpLeft: G.hpLeft }); gbShow(); }
if (typeof window !== 'undefined') {
  window.__glpb = { G: k => GB[k || GBR.cur], R: () => GBR, cfg: GBF, X: GBX, frame: (t, p) => glRouteFrame(t, p), click: k => gbClick(k), show: () => gbShow(), relock: (k, E) => gbRelock(GB[k], E), turns: k => gbTurns(k), got: d => gbGot(d), need: k => gbNeed(GB[k]) };
  try {
    const R = document.getElementById('gl-route');
    if (R) { R.addEventListener('click', e => { const x = e.target.closest('[data-gb]'); if (x) gbClick(x.dataset.gb); else if (e.target.closest('[data-gl]')) { GBR.cur = 'put'; gbShow(); } });
      R.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const x = e.target.closest('[data-gb]'); if (x) { e.preventDefault(); gbClick(x.dataset.gb); } }); }
    for (const [id, key] of [['gb-lp', 'tot-gb-lp'], ['gb-aim', 'tot-gb-aim'], ['gb-lp2', 'tot-gb-lp2'], ['gb-dd', 'tot-gb-dd'], ['gb-ggbomb', 'tot-gb-ggbomb']]) {
      const el = document.getElementById(id); if (!el) continue;
      try { const v = localStorage.getItem(key); if (v != null) { if (el.type === 'checkbox') el.checked = v === '1'; else if ([...el.options].some(o => o.value === v)) el.value = v; } } catch (e) {}
      el.addEventListener('change', () => { try { localStorage.setItem(key, el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value); } catch (e) {} gbLog('gbSetting', { id, v: el.type === 'checkbox' ? el.checked : el.value }); const G = GB[GBR.cur]; if (G && G.S && G.S.length && !(typeof beepsInFlight === 'function' && beepsInFlight())) { G.plan = null; gbPlan(G, 'setting'); } gbShow(); });
    }
    const gm = document.getElementById('gb-got-m'), gp = document.getElementById('gb-got-p'); if (gm) gm.addEventListener('click', () => gbGot(-1)); if (gp) gp.addEventListener('click', () => gbGot(1));
  } catch (e) {}
}
