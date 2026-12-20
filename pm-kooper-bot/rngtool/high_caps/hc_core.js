//@ High Caps (high_caps/README.md). Inlined by high_caps/build_hc.py (not by the Time Out Timer's build_page.py, which has no High Caps
//@ code) after fbbolt_live.js; //@ lines are dropped. High Caps reuses the page engine (capture, Charge reader, lightning reader, beeps).
/* ---------- High Caps ----------
 * Final Bowser phase 2 (supported): the route's T6 turn as on the timer (Super Charge: its rays lock the seed; Lakilester's Do Nothing on
 * the beep -> Close Call), then on the Power Bounce target screen the page plans the target-A frame for the target cap (Settings:
 * Auto = the highest cap whose best frame reaches Best chance with the learned press spread). fb2PB counts the bounces: the cap
 * rolls rand_int(100) on d + 71 + 27k must stay <= 120, 72, 43, 25, 15, 9, 5, 3, 1, 0, 0 ... (bounces = rolls passed + 2), each
 * hit's star draws by its damage, the lightning and the coin between (powerbounce/README.md section 1). The kill ends the try:
 * Enemy HP left (0 = no limit), first-hit damage -1 a bounce, at least 1.
 * Blooper / Lakilester: not supported here yet. The interface a boss model fills (HC_BOSSES[id]):
 *   states(now)     -> [{ w, ... }]   the weighted RNG states the page holds for that fight at the page clock `now` (frames)
 *   bounces(o, d)   -> integer        the bounces for state o with the target-screen A on frame d (the cap or the kill)
 *   frameNow(now)   -> number         the game frame shown at page time `now` (the clock the beeps use)
 *   pressT(d)       -> ms             the page time to beep for frame d
 * hcPlanGeneric() plans any boss that fills it (the same Auto / spread / beep rules as phase 2). */
const HC_BOSSES = {
  fb2c: { name: 'Final Bowser phase 2 (coin + lightning)', supported: true },     /* high_caps/hc_fb2.js: no Charge, no route */
  fb2: { name: 'Final Bowser phase 2 (Super Charge read)', supported: true },
  blooper: { name: 'Blooper', supported: false, why: 'Blooper is not in High Caps yet: its seed comes from the coin alone (no Super Charge). Until it lands here, use the older High Power Bounce Manipulator page for Blooper (coin lock on the Power Bounce target screen, verified in the emulator up to a 20 cap): high_power_bounce_manipulator.html, built by powerbounce/build_hpbm.py in the same tools folder.' },
  laki: { name: 'Lakilester', supported: false, why: 'Lakilester is not in High Caps yet: the Flower Fields fight\'s seed read (the background flowers) and his Power Bounce model are being worked out.' }
};
const HC_KEY = 'settings-v1'     /* (stored as hc-settings-v1: the page's storage adds 'hc-') */, HC_TARGETS = ['route', 'auto'].concat(Array.from({ length: 26 }, (_, i) => String(i + 5)));
/* the two modes: 'route' (Route test: the shortest time that still gets the bounces the route needs, high_caps/hc_route.js) and 'max'
 * (Max: the highest bounce, however long the wait, high_caps/hc_max.js) */
const HC_MODES = { route: 'Route test: the soonest frame that gets the bounces this turn needs (Bounces needed), at Best chance with your press spread.',
  max: 'Max: the highest bounce the page can find, however long you wait (up to the horizon); speed does not matter.' };
function hcMode() { const e = hcEl('hc-mode'); return e && e.value === 'max' ? 'max' : 'route'; }
const hcEl = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
function hcBoss() { const e = hcEl('hc-boss'); return e ? e.value : 'fb2c'; }
/* 'route' (from the HP / the route: hcRouteNeed), 'auto' (the highest cap at Best chance) or a number */
function hcTarget() { const e = hcEl('hc-target'); if (!e) return 'route'; if (e.value === 'auto' || e.value === 'route') return e.value; return Math.max(2, parseInt(e.value, 10) || 7); }
/* phase 2's need in Route mode: the kill (Enemy HP left, first-hit damage) or the route's 6+ */
function hcFb2Need() { const hp = hcHp(); if (hp === Infinity) return 6; let n = 0, t = 0; const d0 = hcDmg0(); while (t < hp && n < 200) { t += Math.max(1, d0 - n); n++; } return Math.max(2, n); }
function hcHp() { const e = hcEl('hc-hp'), v = e ? parseInt(e.value, 10) : 0; return v > 0 ? v : Infinity; }
function hcDmg0() { const e = hcEl('hc-dmg0'), v = e ? parseInt(e.value, 10) : 3; return v > 0 ? v : 3; }
function hcWin() { const e = hcEl('hc-win'), v = e ? parseFloat(e.value) : 10; return v >= 1 ? Math.min(60, v) : 10; }
function hcGoal() { const t = hcTarget(); return t === 'auto' ? ((typeof FB2 !== 'undefined' && FB2.hcG) || 7) : t === 'route' ? hcFb2Need() : t; }
/* the press spread as fb2PlanT7 uses it: the learned one (press_spread.js), kept to +-2 frames */
function hcPDOld() { const P0 = typeof psPD === 'function' ? psPD() : PRESS_ERR, P1 = P0.filter(([d]) => Math.abs(d) <= 2), z = P1.reduce((a, [, q]) => a + q, 0); return P1.map(([d, q]) => [d, q / z]); }
/* v38 (12-19 console: six one-frame windows beeped at "45%" - Lakilester d848 / d1064 / d1436 / d944, Blooper d335 / d550 - and none landed;
 * 2 of 11 one-frame windows since 12-17): the 45% was the press spread alone (sd ~0.9 about a perfectly known offset), renormalised to
 * +-2. What a press really scatters by is that spread AND the error of the learned offset: between sessions the runner's mean moved
 * 1.4-1.6 frames (Blooper +1.41 -> -0.56, Lakilester -0.72 -> +0.9), within one it is known to sd / sqrt(n). So the spread High Caps plans
 * with is sqrt(sd^2 + u^2), u = sd / sqrt(n) with n presses this session (2+), 0.9 with one, 1.3 with none; over -4..+4, the tails
 * put on +-2 (the plans' rows reach +-2), never renormalised onto the middle. One-frame window: 24% (no press this session) / 29% / 34% (2) / 38% (8). */
function hcRealSd(id) { const sd = typeof psSd === 'function' ? psSd() : 0.96, W = typeof window !== 'undefined' ? window : globalThis, I = typeof W.hcPressBiasInfo === 'function' ? W.hcPressBiasInfo(id) : null, n = I ? I.recent : 0;
  const u = n >= 2 ? sd / Math.sqrt(n) : n === 1 ? 0.9 : 1.3; return { sd: Math.sqrt(sd * sd + u * u), sdPress: sd, u, n }; }
function hcPDFor(sd) { const o = [], q = {}; let s = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); o.push([d, w]); s += w; }
  for (const [d, w] of o) { const c = Math.max(-2, Math.min(2, d)); q[c] = (q[c] || 0) + w / s; } return [-2, -1, 0, 1, 2].map(d => [d, q[d]]); }     // (the tails on +-2: the rows reach +-2)
function hcPD() { if (typeof window !== 'undefined' && (window.__psOff || window.__hcPdOld)) return hcPDOld(); return hcPDFor(hcRealSd(hcBoss()).sd); }
/* Auto: the highest cap G whose best frame in [from, from + W] reaches Best chance with the spread, over states whose rows are already
 * worked out (fb2PlanT7's budget fills them; until then the last G stands). Sets FB2.hcG for the plan. */
function hcAutoG(SP, from, W, force) {
  if (hcTarget() !== 'auto' || !SP.length) return;
  if (!force) for (const o of SP) if (!fb2PBHas(o, from - 1 - o.l, from + W + 1 - o.l)) return;
  const tot = SP.reduce((a, o) => a + o.w, 0), PD = hcPD(), rows = SP.map(o => fb2PBRow(o, from - 1 - o.l, from + W + 1 - o.l));
  let mx = 2; for (const b of rows) for (const v of b) if (v > mx) mx = v;
  const edge = typeof num === 'function' ? num('zwedge') : 0.4;
  let G = 2;
  for (let g = mx; g > 2; g--) { let best = 0;
    for (let k = 0; k <= W; k++) { let s = 0; rows.forEach((b, i) => { for (const [d, q] of PD) if (b[k + 1 + d] >= g) s += SP[i].w * q; }); if (s > best) best = s; }
    if (best / tot >= edge) { G = g; break; } }
  if (FB2.hcG !== G) slog('hcAutoG', { G, max: mx, states: SP.length });
  FB2.hcG = G;
}
/* the bounce distribution at frame d: perfect press (pp) and with the spread (p), { K: P(bounces >= K) }, the mean and the highest */
function hcDist(SP, d, tot) {
  const PD = hcPD(), pp = new Map(), p = new Map(); let mean = 0, hi = 0;
  for (const o of SP) { const b = fb2PBRow(o, d - 2 - o.l, d + 2 - o.l), w = o.w / tot;
    pp.set(b[2], (pp.get(b[2]) || 0) + w); mean += w * PD.reduce((a, [e, q]) => a + q * b[2 + e], 0); if (b[2] > hi) hi = b[2];
    for (const [e, q] of PD) p.set(b[2 + e], (p.get(b[2 + e]) || 0) + w * q); }
  const atLeast = m => { const r = {}; for (let K = 2; K <= hi; K++) { let s = 0; for (const [v, w] of m) if (v >= K) s += w; r[K] = +s.toFixed(3); } return r; };
  return { pp: atLeast(pp), p: atLeast(p), mean: +mean.toFixed(2), hi };
}
/* a generic plan for a boss model that fills the interface (not used by phase 2, which plans through fb2PlanT7) */
function hcPlanGeneric(B, now, W, G) {
  const S = B.states(now); if (!S || !S.length) return null;
  const tot = S.reduce((a, o) => a + o.w, 0), PD = hcPD(), from = Math.ceil(B.frameNow(now)) + 1; let best = null;
  for (let d = from; d <= from + W; d++) { let s = 0; for (const o of S) for (const [e, q] of PD) if (B.bounces(o, d + e) >= G) s += o.w * q; if (!best || s > best.s) best = { d, s }; }
  return best && { d: best.d, p: best.s / tot, tPress: B.pressT(best.d) };
}
function hcShow() {
  const el = hcEl('hc-status'); if (!el) return;
  const B = HC_BOSSES[hcBoss()] || HC_BOSSES.fb2;
  { const lr = hcEl('hc-live-row'); if (lr) lr.hidden = !B.live; }
  { const m = hcMode(), md = hcEl('hc-mode-desc'); if (md) md.innerHTML = '<b>' + (m === 'max' ? 'Max mode' : 'Route test mode') + '</b>: ' + HC_MODES[m].replace(/^[^:]*: /, '');
    for (const e of document.querySelectorAll('.hc-only-route')) e.hidden = m !== 'route'; for (const e of document.querySelectorAll('.hc-only-max')) e.hidden = m !== 'max'; }
  if (B.live && typeof window.hcxStatus === 'function') { el.innerHTML = window.hcxStatus(); return; }
  if (!B.supported) { el.innerHTML = '<b>' + B.name + ':</b> ' + B.why; return; }
  const pc = x => Math.round(100 * x) + '%', T = typeof FB2 !== 'undefined' && FB2.on ? FB2.t7 : null, P = T && T.plan;
  const tg = hcTarget() === 'auto' ? 'Auto (now ' + hcGoal() + ')' : hcTarget() === 'route' ? hcGoal() + ' (' + (hcHp() === Infinity ? '6+ with no HP set' : 'the kill') + ')' : String(hcTarget()), hp = hcHp() === Infinity ? 'no HP limit' : 'kill at ' + hcHp() + ' HP';
  let h = '<b>Final Bowser phase 2</b> · ' + (hcMode() === 'max' ? 'Max mode (the panel below plans; the route plan stands down)' : 'needs ' + tg + ' bounces') + ' · ' + hp + ', first hit ' + hcDmg0() + '.';
  // 12-08 console (15:35, 15:36): the lock came at once and the page beeped Lakilester's Do Nothing (the Charge Timer's T6 Close Call),
  // which High Caps does not want: no beep before the Power Bounce; the partner's turn is read, not timed
  if ((!FB2 || !FB2.on) && HC_AURA.msg) h += '<br><b>' + HC_AURA.msg + '</b>';
  if (!FB2 || !FB2.on) h += '<br>To lock: use Super Charge with <b>Lakilester</b> out (its rays lock the seed). Then do Lakilester\'s Do Nothing whenever you like (no beep: the page reads it) and let Bowser act. Then go to the Power Bounce target screen: the plan and its beeps come there. With Goombario (or another partner) out, use "coin + lightning" instead, with Mario not charged.';
  else if (!P || (P.none === 'outside')) h += '<br>Locked. Do Lakilester\'s Do Nothing when you are ready (no beep) and let Bowser act; then go to the Power Bounce target screen: the plan comes there.';
  else if (P.none) h += '<br>No beep yet (' + P.none + ').';
  else if (P.capDist) { const K = P.g, row = k => (P.capDist.p[k] != null ? pc(P.capDist.p[k]) : '0%') + ' (perfect ' + (P.capDist.pp[k] != null ? pc(P.capDist.pp[k]) : '0%') + ')';
    h += '<br>Target A on +' + P.d + ': ' + K + ' or more bounces ' + row(K) + (P.capDist.p[K + 1] ? ' · ' + (K + 1) + ' or more ' + row(K + 1) : '') + (P.capDist.p[K + 2] ? ' · ' + (K + 2) + ' or more ' + row(K + 2) : '') + (K > 2 && P.capDist.p[K - 1] != null ? ' · ' + (K - 1) + ' or more ' + row(K - 1) : '') + '. Mean ' + P.capDist.mean + ', highest on this frame ' + P.capDist.hi + '.'; }
  el.innerHTML = h;
}
/* 12-08 15:34 / 17:05 console (Super Charge read, no lock, best at noise 1340 / 1789): Bowser's blue Star Rod aura was up (it stays until
 * the Peach Beam) and draws 16 rand_int(359) per 20 frames among the rays, which the fb2 profile (no aura) cannot fit. Replayed with the
 * aura profile (fb1) both lock: 3abeef22 5167 at 2.16x, 6fbbab0c 6133 at 2.41x (15:35's aura-free read locks its same seed with either).
 * High Caps' bounce models (fb2model / fb2PB) have no aura, so with the aura up the page says so instead of planning on a wrong state.
 * Hooked from the engine where a read is kept (build_hc.py). */
const HC_AURA = { msg: '', t: 0 };
function hcOnReadKept(cap) {
  try {
    // v36 (12-17 17:07: a fresh lock under a 2-min-old "aura is up" note, the countdown said NO PLAN): a Super Charge that locks with the
    // fb2 profile (no aura) clears the note
    if (HC_PAGE && cap && cap.prof === 'fb2' && cap.result && cap.result.outcome === 'lock' && HC_AURA.msg) { HC_AURA.msg = ''; HC_AURA.t = 0; slog('hcAuraClear', { why: 'lock' }); hcShow(); return; }
    if (!HC_PAGE || (hcBoss() !== 'fb2' && !(window.__hcSc && window.__hcSc.on())) || !cap || cap.prof !== 'fb2' || !cap.result || cap.result.outcome !== 'nolock') return;
    HC_AURA.msg = 'The Super Charge did not lock; checking for Bowser\'s Star Rod aura...'; hcShow();
    setTimeout(async () => {
      if (['capture', 'maps', 'search'].includes(CHG.state) || CHG.replay) { HC_AURA.msg = ''; hcShow(); return; }
      let r; try { r = await chgReplay(Object.assign({}, cap, { prof: 'fb1' }), { maxAlts: 0 }); } catch (e) { r = { state: 'error' }; }
      const b = r.best || {};
      slog('hcAuraRead', { state: r.state, seed: b.seed || null, score: b.score || null, ratio: b.ratio || null, ms: r.ms || null });
      HC_AURA.t = performance.now();
      HC_AURA.msg = r.state === 'locked'
        ? 'Bowser\'s blue Star Rod aura is up: it uses random numbers every frame, so this Super Charge only reads with the aura counted (seed ' + b.seed + '), and High Caps cannot plan a bounce with the aura up (its phase 2 models have no aura): no plan, no beeps - a bounce now is luck. Remove it first (Peach Beam), or wait until it is gone, then Charge again, or use "coin + lightning" with no aura.'
        : 'The Super Charge did not lock (not the aura either). Try again, or use "coin + lightning" with Mario not charged.';
      hcShow();
    }, 300);
  } catch (e) {}
}
window.__hcAura = { onKept: c => hcOnReadKept(c), st: HC_AURA };     // tests
function hcLoad() { try { return JSON.parse(localStorage.getItem(HC_KEY) || '{}') || {}; } catch (e) { return {}; } }
function hcSave() { try { localStorage.setItem(HC_KEY, JSON.stringify({ boss: hcBoss(), target: hcEl('hc-target').value, hp: hcEl('hc-hp').value, dmg0: hcEl('hc-dmg0').value, win: hcEl('hc-win').value, mode: hcMode(), turnS: (hcEl('hc-turn-s') || {}).value })); } catch (e) {} }
function hcInit() {
  if (!HC_PAGE) return;
  if (typeof chgCapKeep === 'function' && !chgCapKeep.hc) { const k0 = chgCapKeep; chgCapKeep = function (cap) { const r = k0.apply(this, arguments); hcOnReadKept(cap); return r; }; chgCapKeep.hc = true; }     // the aura re-read (HC_AURA)
  document.title = 'High Caps';
  { const a = document.querySelector('h1 .ct-charge'), b = document.querySelector('h1 .ct-time'); if (a) a.textContent = 'High '; if (b) b.textContent = 'Caps'; }
  { const c = document.querySelector('.cat-row'); if (c) c.hidden = true; }
  const P = hcEl('hc-panel'); if (P) P.hidden = false;
  const ts = hcEl('hc-target'); if (ts && ts.options.length < 3) for (const v of HC_TARGETS.slice(2)) { const o = document.createElement('option'); o.value = v; o.textContent = v + ' or more'; ts.appendChild(o); }
  /* v39: one Final Bowser phase 2 entry (hc_fb2sc_page.js): a saved 'fb2' (the old Super Charge read entry) loads as it; window.__hcFb2Split:
   * the old second entry back */
  /* (the old entry stays in the select, hidden: the timer's T6 flow for the tests and the off switch) */
  if (window.__hcFb2Split && hcEl('hc-boss')) for (const o of hcEl('hc-boss').options) if (o.value === 'fb2') o.hidden = false;
  const S = hcLoad(); if (S.boss === 'fb2' && !window.__hcFb2Split) S.boss = 'fb2c';
  if (S.boss && HC_BOSSES[S.boss]) hcEl('hc-boss').value = S.boss; if (S.target && HC_TARGETS.includes(S.target)) ts.value = S.target; if (S.hp != null) hcEl('hc-hp').value = S.hp; if (S.dmg0 != null) hcEl('hc-dmg0').value = S.dmg0; if (S.win != null) hcEl('hc-win').value = S.win;
  if (S.mode && hcEl('hc-mode')) hcEl('hc-mode').value = S.mode; if (S.turnS != null && hcEl('hc-turn-s')) hcEl('hc-turn-s').value = S.turnS;
  for (const id of ['hc-boss', 'hc-target', 'hc-hp', 'hc-dmg0', 'hc-win', 'hc-mode', 'hc-turn-s'].filter(hcEl)) hcEl(id).addEventListener('change', () => { hcSave(); if (typeof FB2 !== 'undefined') FB2.hcG = null; hcShow(); if (typeof fb2PlanT7 === 'function' && FB2.on && FB2.t7) fb2PlanT7(); });
  // the Super Charge read (boss 'fb2'): the page engine's phase 2 tracker (a Super Charge whose rays lock, then a turn with Lakilester's
  // Do Nothing, then the Power Bounce), started internally; High Caps shows no route
  const fb2Engine = () => { if (hcBoss() !== 'fb2') return; try { const R0 = RT(), i = R0.findIndex(s => s.turn === 'fb2_k' && !s.nb && !s.b7 && !s.backup); if (i >= 0 && typeof setStep === 'function' && routeStep !== i) setStep(i); } catch (e) { slog('hcInitError', { msg: String(e && e.message || e).slice(0, 120) }); } };
  fb2Engine(); hcEl('hc-boss').addEventListener('change', fb2Engine);
  hcShow(); setInterval(hcShow, 1000);
}
if (HC_PAGE) setTimeout(hcInit, 0);
if (typeof window !== 'undefined') window.__hc = { HC_BOSSES, HC_MODES, hcMode, hcFb2Need, hcBoss, hcTarget, hcHp, hcDmg0, hcGoal, hcAutoG, hcDist, hcWin, hcPlanGeneric, hcShow, on: HC_PAGE };
/* the full 320x240 game raster in 0..1 capture units (chgMap), for the flower tracker */
function hcGameBox() { const [SX, OX, SY, OY] = chgMap(); return { x: OX / 1280, y: OY / 720, w: 320 * SX / 1280, h: 240 * SY / 720 }; }
/* 12-08 console (Lakilester, 15:30): the page's sample() draws into V.small, a 32x32 canvas (the coin box and the Charge's 32x24), so
 * the flower tracker's 160x120 picture was that canvas's top-left 32x32 corner and black elsewhere: no flower was ever seen (the
 * synthetic tests fed the tracker directly). High Caps samples into its own canvas of the asked size */
const HC_SCV = typeof document !== 'undefined' ? document.createElement('canvas') : null;
function hcSample(b, w, h) { if (!HC_SCV) return sample(b, w, h); if (HC_SCV.width !== w) HC_SCV.width = w; if (HC_SCV.height !== h) HC_SCV.height = h;
  const c = HC_SCV.getContext('2d', { willReadFrequently: true }); c.clearRect(0, 0, w, h); c.drawImage(V.src || V.video, ...region(b), 0, 0, w, h); return c.getImageData(0, 0, w, h).data; }
// v32: the coin spin-phase read's state (shared/coin_phase.js CPH, in this page scope) for Blooper's coin lock (bl_charge.js, outside it)
if (typeof window !== 'undefined' && HC_PAGE) window.__hcCph = () => (typeof CPH !== 'undefined' ? CPH : null);
if (typeof window !== 'undefined' && HC_PAGE) window.__hcPage = { sample: (b, w, h) => hcSample(b, w, h), gameBox: hcGameBox, playBeeps: (t, n, g) => { n = n || nBeeps(); g = g || num('gapms'); const r = playBeeps(t, n, g);     // v17: the series the beeps play is the one the countdown shows (hc_count.js): one schedule, both read it
    if (r !== false) window.__hcBeepSeries = { tPress: t, n, g, t1: t - (n - 1) * g, made: performance.now() }; return r; },
  cancelBeeps: o => { const r = cancelBeeps(o); if (r !== false) window.__hcBeepSeries = null; return r; },
  // v19: the beeps' own audio clock (shared/beeps.js: ac, beepOff - the engine's, as ChargeTime schedules its beeps) for the countdown to
  // draw when the beeps are heard: the output timestamp maps the context's time to performance.now at the speaker
  audioClock: () => { try { if (typeof ac === 'undefined' || !ac) return null; const ts = ac.getOutputTimestamp ? ac.getOutputTimestamp() : null;
    return { state: ac.state, cur: ac.currentTime, now: performance.now(), off: ac.state === 'running' ? beepOff(ac) : null, ts: ts ? { contextTime: ts.contextTime, performanceTime: ts.performanceTime } : null, out: ac.outputLatency, base: ac.baseLatency }; } catch (e) { return null; } },
  slog: (e, d) => slog(e, d), num: k => num(k), FRAME, coreText, R, hcPD: () => hcPD(), hcRealSd: id => hcRealSd(id || hcBoss()), hcPDFor, onTarget: () => !!V.wasOn, consoleRate: () => consoleRate(),
  boltOnset: (kind, F) => (typeof fbbOnset === 'function' ? fbbOnset(kind, F) : false) };
/* the page engine's phase 2 T7 plan, overridden for High Caps' Super Charge read (charge_live/fb2_live.js: window.__fb2Override) */
if (typeof window !== 'undefined' && HC_PAGE) window.__fb2Override = { dmg0: () => hcDmg0(), goal: () => hcGoal(), hp: () => hcHp(), win: () => hcWin(),
  active: () => hcBoss() === 'fb2', noDn: () => true, standDown: () => !!(window.HCMAX && window.HCMAX.on), auto: (SP, from, W, force) => hcAutoG(SP, from, W, force),
  dist: (SP, d, tot) => hcDist(SP, d, tot), shown: () => hcShow() };

/* v21 (12-12 15:13: an fb2T5Hp line in a Blooper session): the engine's Final Bowser turn-5 HP watcher follows the timer's (hidden) route
 * step; on the High Caps page it only runs for High Caps' own phase 2 Super Charge mode */
if (typeof window !== 'undefined' && HC_PAGE && typeof fb2T5Watch === 'function') { const fb2T5Watch0 = fb2T5Watch; fb2T5Watch = function () { if (hcBoss() !== 'fb2') return; return fb2T5Watch0.apply(this, arguments); }; }
