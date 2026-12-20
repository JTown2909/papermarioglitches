/* High Caps "Max" mode: wait any amount of time for the highest bounce (high_caps/README.md, "Max mode"). Loaded by the High Caps
 * page after hc_live.js (build_page.py appends it); node tests load it as a module.
 *
 * Once a boss holds a lock, every state's bounce count is worked out for every target-A frame from now to a long horizon (Settings:
 * up to 60 minutes) in slices that keep the capture running, each state's RNG walked forward once (an incremental scanner per
 * state, not a replay from the lock per frame). For each frame:
 *   capP (best possible)       the highest K that half the states' weight reaches on that exact frame (one state: its count)
 *   capS (best with spread)    the highest K whose chance under the learned press spread (frames d-2 .. d+2) reaches Best chance
 * The candidates are the frames where the cap first reaches each K (the soonest frame for every cap): the list shows them by cap,
 * with the ETA and P(>= K) with the spread and with a perfect press. The target is the highest cap in the horizon (or the one the
 * runner clicks); "Skip" takes the highest cap after the current target. Beeps are played once the target is a few seconds away.
 * The kill caps each count (Enemy HP left, first-hit damage: the bosses' own bounce functions apply them).
 * Waiting: the RNG keeps running while the runner sits on the Power Bounce target screen without inputs; the lock is kept by the
 * boss's own reads (Lakilester: the flowers, with the clock re-fitted to them; Blooper: the coin shines, the clock fitted to all of
 * them; phase 2: fb2Prune on the coin), so the frame clock follows the console's real frame time. */
(function (G) {
  'use strict';
  /* ---------- pure parts (node tests) ---------- */
  const MUL = 0x5D588B65, adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  function randInt(st, mx) { const m = mx === 100 ? 1009 : mx, dv = Math.floor(0xFFFFFFFF / (m + 1)); let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > m); return mx === 100 ? Math.floor(v / 10) : v; }
  const TH = v => { const t = []; let c = 200; for (let i = 0; i < 60; i++) { c = Math.floor(c * v / 100); t.push(c); } return t; };
  const TH90 = TH(90), TH97 = TH(97), nstars = dm => (dm >= 9 ? 11 : dm >= 5 ? 10 : dm >= 3 ? 8 : 6);
  /* Blooper (powerbounce/blmodel.js): one idle frame f of { s, nc }, and the bounces with the target A on frame d from the state at the
   * start of d (blBounces(seed, d, o) gives the same from frame 0) */
  function blIdle(st, f) { if (f === st.nc) st.nc += randInt(st, 100) >= 70 ? 48 : 24; st.s = adv(st.s); }
  function blFrom(st0, d, o) {
    const st = { s: st0.s }, T = o.dm ? TH97 : TH90, dmg0 = o.dmg0 || 1, kmax = o.kmax || 60, P = o.per || (typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : 26); let nc = st0.nc, k = 0, hit = 0;
    for (let f = d; f < d + 51 + P * (kmax + 1); f++) {     // P: frames between hits by boots (Normal 26, Super 39, Ultra 27; blmodel.js)
      if (f === d + 51 + P * hit && hit === k) { for (let i = nstars(Math.max(1, dmg0 - hit)); i > 0; i--) randInt(st, 359); hit++; }
      if (f === d + 50 + P * (k + 1)) { if (randInt(st, 100) > T[k]) return k + 2; k++; if (k >= kmax) return k + 2; }
      if (f === nc) nc += randInt(st, 100) >= 70 ? 48 : 24;
      st.s = adv(st.s);
    }
    return k + 2;
  }
  const killHits = (hp, dmg0) => { if (!(hp < Infinity)) return 200; let n = 0, s = 0; while (s < hp && n < 200) { s += Math.max(1, dmg0 - n); n++; } return n; };
  /* a scanner walks one state forward a frame at a time: next() = the bounces with the target A on the current frame, then a frame on */
  function scanner(kind, o, d0, ctx) {
    if (kind === 'blooper') { const st = { s: o.s >>> 0, nc: o.nc }; let f = o.f0 || 0; for (; f < d0; f++) blIdle(st, f);
      const opt = { dm: !!ctx.dm, dmg0: ctx.dmg0, kmax: Math.max(1, killHits(ctx.hp, ctx.dmg0) - 2) };
      return { d: d0, st, next() { const b = blFrom(st, this.d, opt); blIdle(st, this.d); this.d++; return b; } }; }
    if (kind === 'laki') { const L = ctx.LAKI || G.LAKI_MODEL, S = { s: o.s >>> 0, nf: o.nf, nc: o.nc }; for (let f = o.f0; f < d0; f++) L.idle(S, f);
      return { d: d0, next() { const b = L.bounces(S, this.d, this.d, ctx.dmg0, ctx.hp); L.idle(S, this.d); this.d++; return b; } }; }
    if (kind === 'fb2') { const F = ctx.FB2F, a = o.a, ph = o.h.ph, l = o.l || 0, S = { s: a.S.s, nc: a.S.nc }; F.idle(S, a.T + 1, d0 - l, ph);
      return { d: d0, next() { const m = this.d - l, b = F.pb(S, m, m, ph); F.frame1(S, m, ph); this.d++; return b; } }; }
    if (kind === 'fb2c') { const F = ctx.FB2C || G.HCFB2, st = { s: o.s >>> 0, nc: o.nc }; for (let f = o.f0 || 0; f < d0; f++) F.idle(st, f, o.p130, o.p220);
      return { d: d0, next() { const b = F.bouncesFrom(st, this.d, o.p130, o.p220, ctx.dmg0, ctx.hp); F.idle(st, this.d, o.p130, o.p220); this.d++; return b; } }; }     // high_caps/hc_fb2.js
    throw new Error('hc_max: no scanner for ' + kind);
  }
  /* the caps at index k of rows (Int8Array per state, rows[i][k] = bounces on frame base + k): capP / pP (perfect press, half the weight)
   * and capS / pS (the spread PD [[e, q]], Best chance `edge`) */
  function capsAt(rows, w, k, PD, edge) {
    const vp = [], vs = []; for (let i = 0; i < rows.length; i++) { const r = rows[i]; vp.push([r[k], w[i]]); for (const [e, q] of PD) { const v = r[k + e]; vs.push([v === undefined ? 0 : v, w[i] * q]); } }
    const top = (v, need) => { v.sort((a, b) => b[0] - a[0]); let c = 0; for (const [b, x] of v) { c += x; if (c >= need - 1e-12) return b; } return 0; };
    const capP = top(vp, 0.5), capS = top(vs, edge);
    const p = (v, K) => v.reduce((a, [b, x]) => a + (b >= K ? x : 0), 0);
    return { capP, pP: p(vp, capP), capS, pS: p(vs, capS), pPs: p(vs, capP), pSp: p(vp, capS) };
  }
  /* P(>= K) on frame index k: the spread PD [[e, q]] (or [[0, 1]] for a perfect press) over the states' weights */
  function pAtLeast(rows, w, k, K, PD) { let s = 0; for (let i = 0; i < rows.length; i++) for (const [e, q] of PD) { const v = rows[i][k + e]; if (v !== undefined && v >= K) s += w[i] * q; } return s; }
  /* the soonest frame for every cap from index i0 (cap = capS or capP per frame): [{ k, K }] by cap, highest first */
  function soonest(caps, i0, i1) { const best = new Map(); for (let k = i0; k < i1; k++) { const K = caps[k]; if (K > 0 && !best.has(K)) best.set(K, k); }
    let out = [...best].map(([K, k]) => ({ K, k })).sort((a, b) => b.K - a.K); const r = []; let lastK = Infinity;
    for (const c of out) if (c.K < lastK) { if (!r.length || c.k < r[r.length - 1].k) { r.push(c); lastK = c.K; } } return r; }
  /* v31 (14:56 console, a 9 cap: the runner picked 21, used a Super Charge - first hit 6, so Blooper (30 HP) dies on bounce 15 - and
   * Max never beeped: "No 21+ frame", since no frame can give more than the kill): the in-game kill and why, in plain words.
   * o = { boss, hp (HP left, Infinity = not known), hp0 (the boss's full HP, used when hp is not set), dmg0, boots, plus ([2 | 3] the charges) } */
  const NAME = { blooper: 'Blooper', laki: 'Lakilester', fb2: 'Bowser', fb2c: 'Bowser' };
  function killInfo(o) {
    const hp = o.hp < Infinity ? o.hp : o.hp0 < Infinity ? o.hp0 : Infinity, kill = killHits(hp, o.dmg0), name = NAME[o.boss] || 'The enemy';
    if (!(hp < Infinity)) return { kill: 200, hp, name, why: '' };
    const plus = o.plus || [], ch = !plus.length ? '' : plus.length > 1 ? plus.length + ' Charges' : plus[0] === 2 ? 'Charge' : 'Super Charge';
    const head = ch ? ch + ': first hit ' + o.dmg0 : 'First hit ' + o.dmg0 + (o.boots ? ' (' + o.boots + ' Boots)' : '');
    const why = head + ' → ' + name + (hp !== o.hp0 ? ' (' + hp + ' HP left)' : '') + ' dies at bounce ' + kill;
    return { kill, hp, name, why, charges: plus.length, tip: name + ' has ' + hp + ' HP' + (hp !== o.hp0 ? ' left' : '') + '. The first hit does ' + o.dmg0 + (ch ? ' (' + (o.boots || '') + ' Boots + ' + ch + ')' : '') + ', then 1 less each hit, at least 1: the ' + kill + 'th bounce kills, and the game stops the chain there.' };
  }
  /* v38: a chance in plain words (the runner saw "45%" on one-frame windows that, with his real spread, land about 1 in 3) */
  function chanceWords(p) { if (!(p >= 0)) return ''; if (p >= 0.9) return 'almost sure'; if (p >= 0.7) return 'about 3 in 4'; if (p >= 0.58) return 'about 2 in 3';
    if (p >= 0.45) return 'about a coin flip'; if (p >= 0.3) return 'about 1 in 3'; if (p >= 0.22) return 'about 1 in 4'; if (p >= 0.15) return 'about 1 in 6'; return 'a long shot (1 in ' + Math.max(7, Math.round(1 / Math.max(p, 0.01))) + ')'; }
  /* the frames around index k on the heaviest state that give >= K (the window the press has to land in) */
  function winAt(rows, w, k, K) { if (!rows.length) return 0; let top = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[top]) top = i; const r = rows[top]; if (!(r[k] >= K)) return 0;
    let lo = k, hi = k; while (lo - 1 >= 0 && r[lo - 1] >= K) lo--; while (hi + 1 < r.length && r[hi + 1] >= K) hi++; return hi - lo + 1; }
  /* v38: why a locked boss has no plan / no beeps, in words (null = nothing in the way) */
  function noPlanWhy(id, env) {
    env = env || {}; const R = env.ready;
    if (R && !R.ok && R.msg) return R.msg;
    if (id !== 'fb2') return null;
    const F = env.FB2, C = env.CHG;
    if (!F || !F.on) { if (C && C.state === 'notseen') return 'No beeps: the Super Charge was not read - ' + (C.why || 'Mario not found on the captured frames') + '. No seed, no plan: Super Charge again on a later turn with the whole battle in view.';
      if (C && C.trig && C.trig.fal && C.state === 'armed') return 'No beeps: the last burst looked like a false trigger and no Charge was read after it. No seed yet.';
      if (C && (C.state === 'maps' || C.state === 'search' || C.state === 'grab')) return 'Reading the Super Charge…';
      return 'No beeps: no Super Charge read yet (Mario\'s Super Charge on phase 2 is the read).'; }
    if (!F.t7) return 'Charge locked. No beep until Mario\'s next target screen: Lakilester\'s Do Nothing and Bowser\'s turn come first (no beep for them), then the plan.';
    if (F.t7.hit) return 'The bounce is done.';
    if (env.S0 && !env.S0.length) return 'Charge locked, but Bowser\'s turn fits none of its states: no plan. Re-read (Super Charge again).';
    if (env.S0 && env.S0.doubt >= 0.5) return 'Charge locked, but the coin / lightning fit few of its states (doubt ' + Math.round(100 * env.S0.doubt) + '%): no plan until it settles.';
    return null;
  }
  /* v39 (the runner: "the page should specify when each bounce should land. it should not say '47+' for anything"): a plan is said as the
   * exact count on its frame (the top state's count if A is pressed on that frame) with its own odds, and each bounce's landing.
   * The landings are the models' own frames: hit k lands on d + HIT1 + per (k - 1) (Lakilester laki_model.js d + 44, Blooper blFrom
   * d + 51, phase 2 hc_fb2.js / fb2model.js d + 45; per = the Boots' 26 / 39 / 27), the action-command A for it on the 4 frames before;
   * the cap roll that ends a count of n fails on the frame before hit n lands (roll n - 2), so hit n is the last. */
  const HIT1 = { laki: 44, blooper: 51, fb2c: 45, fb2: 45 };
  const bounceWord = n => n + (n === 1 ? ' bounce' : ' bounces');
  function exactAt(rows, w, k, PD) {     // -> { n: the top state's count on frame k, pN: its chance with the spread PD (all states) }
    if (!rows || !rows.length) return null; let top = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[top]) top = i;
    const n = rows[top][k]; if (n === undefined) return null; let s = 0, tw = 0;
    for (let i = 0; i < rows.length; i++) { tw += w[i]; for (const [e, q] of PD) { const v = rows[i][k + e]; if (v === n) s += w[i] * q; } }
    return { n, pN: tw ? s / tw : 0 }; }
  function bounceTimes(boss, d, n, rate, per) {     // -> [{ k, f, s }]: hit k lands on frame f, s seconds after the target A on frame d
    const h1 = HIT1[boss] != null ? HIT1[boss] : 44, P = per || 26, r = rate || 33.43, out = [];
    for (let k = 1; k <= Math.min(n, 99); k++) { const f = d + h1 + P * (k - 1); out.push({ k, f, s: (f - d) * r / 1000 }); }
    return out; }
  function timesText(boss, d, n, rate, per) {     // one line: "Bounce 1 lands +1.47 s · 2 +2.34 s · … · 10 +9.3 s (the cap roll ends it there)"
    if (!(n >= 1) || d == null) return ''; const T = bounceTimes(boss, d, n, rate, per), f2 = x => x.toFixed(2);
    return bounceWord(n) + ' from the target A on frame ' + d + ': bounce ' + T.map(t => t.k + ' lands +' + f2(t.s) + ' s').join(' · ') + ' - the cap roll before bounce ' + n + ' fails, so ' + n + ' is the last (each A on the 4 frames before its landing, every ' + (per || 26) + ' frames).'; }
  const API = { blIdle, blFrom, scanner, capsAt, soonest, killHits, pAtLeast, killInfo, chanceWords, winAt, noPlanWhy, HIT1, bounceWord, exactAt, bounceTimes, timesText };
  G.HCBT = { HIT1, bounceWord, exactAt, bounceTimes, timesText };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }
  G.HCMAXCORE = API;

  /* ---------- the page ---------- */
  const MX_AFTER_PRESS_MS = 60000;     // v36: no new series this long after a press unless the coin is back (the action over)
  const MX = G.HCMAX = { on: false, key: null, rows: [], sc: [], st: [], w: [], base: 0, H: 0, filled: 0, capS: null, capP: null, pS: null, pP: null, cand: [], target: null, skipFrom: null, beeped: null, msg: '', t: 0 };
  const $ = id => document.getElementById(id), P = () => G.__hcPage, HC = () => G.__hc;
  const slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const num = k => (P() ? P().num(k) : 0);
  /* Max mode is on when the page's mode switch says 'max' (hc-mode); 'with spread' uses Best chance, 'exact frame' is the pure highest */
  /* v27 (12-13 09:10 console, farm mode: after the carried lock Max aimed at a 23 on frame 54718, 30 min away, and beeps only once the
   * 60 min horizon is worked out - "waiting for a coin check that never came"): Blooper's farm mode looks 1 min ahead (the hold plan's
   * frame is ~9-19 s after the intro text), so the scan is done in a moment and the beep comes on the target screen */
  const farmMin = () => !!(G.BLPLAN && typeof G.BLPLAN.farm === 'function' && G.BLPLAN.farm());
  /* v31 (the runner: "the page should not omit information from me if it takes more than 1 minute. if it knows how long we have to wait,
   * then just say it"): farm mode looks as far as Max's "Look up to" too (the scan is fast: 60 min of one state in ~0.2 s of CPU), and
   * shows the best it knows with its wait however long, plus the best within 30 s / 1 min / 5 min */
  function cfg() { const m = $('hc-mode'); return { on: !!(m ? m.value === 'max' : ($('hc-max') && $('hc-max').checked)), min: Math.min(60, Math.max(1, +(($('hc-max-min') || {}).value) || 60)), mode: (($('hc-max-mode') || {}).value) || 'spread', farm: farmMin() }; }
  function PD() { const p = P(); return p ? p.hcPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]]; }
  /* the boss's states, clock and scanner kind now */
  function bossNow() {
    const h = HC(), id = h.hcBoss(), ctx = { dmg0: h.hcDmg0(), hp: h.hcHp(), dm: !!G.hcxDM };
    MX.why = null;
    if (id === 'fb2') { const env = { FB2: typeof FB2 !== 'undefined' ? FB2 : null, CHG: typeof CHG !== 'undefined' ? CHG : null };
      if (typeof FB2 === 'undefined' || !FB2.on || !FB2.t7 || FB2.t7.hit || typeof fb2Prune !== 'function') { MX.why = noPlanWhy(id, env); return null; }
      const now = performance.now(), S0 = fb2Prune(fb2Pic(now + num('vlag'))); if (!S0.length || S0.doubt >= 0.5) { env.S0 = S0; MX.why = noPlanWhy(id, env); return null; }
      const S = S0.length > 32 ? S0.slice().sort((a, b) => b.w - a.w).slice(0, 32) : S0;
      ctx.FB2F = { idle: fb2Idle, pb: fb2PB, frame1: fb2Frame1 };
      return { id, kind: 'fb2', S, ctx, frameNow: t => fb2Pic(t + num('vlag')), pressT: d => fb2PressT(d), rate: fb2Rate(), lockKey: 'fb2:' + FB2.t7.made + ':' + S0.length };
    }
    const L = G.HCX && G.HCX[id]; if (!L || !L.cands || !L.cands.length) return null;
    const B = h.HC_BOSSES[id];
    if (id === 'blooper') { // frame 0 moves to the last shine on every shine: keep the first lock's numbering (sh frames on)
      if (MX.bl0 == null) MX.bl0 = L.t0; const sh = Math.round((L.t0 - MX.bl0) / L.rate);
      return { id, kind: id, S: L.cands.map(o => ({ w: o.w, s: o.s, nc: o.nc + sh, f0: (o.f0 || 0) + sh })), ctx, frameNow: t => B.frameNow(t) + sh, pressT: d => B.pressT(d - sh), rate: L.rate }; }
    return { id, kind: id, S: L.cands, ctx, frameNow: t => B.frameNow(t), pressT: d => B.pressT(d), rate: L.rate };
  }
  /* the in-game kill now: Enemy HP left if set, else the boss's own HP (Blooper: the plan's tracked HP, 30 at the start) - Max and the
   * farm plan scan with no HP limit (the highest cap the RNG gives), and only a pick past this is moved down to it */
  const HP0 = { blooper: 30 };     // (the others: only Enemy HP left, as before)
  function killNow(id, ctx) {
    const bp = G.BLPLAN; let hp = ctx.hp;
    if (!(hp < Infinity) && id === 'blooper' && bp && bp.hp > 0) hp = bp.hp;
    return killInfo({ boss: id, hp, hp0: HP0[id], dmg0: ctx.dmg0, boots: typeof G.hcBoots === 'function' ? G.hcBoots() : '', plus: id === 'blooper' && G.BLX ? (G.BLX.plus || []) : [] });
  }
  G.hcKillNow = () => { const h = HC(); if (!h) return null; const id = h.hcBoss(); return killNow(id, { hp: h.hcHp(), dmg0: h.hcDmg0() }); };
  const stKey = (kind, o) => (kind === 'fb2' ? o : (o.s >>> 0) + ':' + o.f0 + ':' + o.nc + ':' + (o.nf == null ? '' : o.nf) + (o.p130 == null ? '' : ':' + o.p130 + ':' + o.p220));
  function reset(msg) { Object.assign(MX, { bl0: null, keys: null, key: null, rows: [], sc: [], st: [], w: [], filled: 0, capS: null, capP: null, cand: [], soonK: null, done: false, target: null, skipFrom: null, beeped: null, msg: msg || '' }); }
  /* (re)build when the boss, the settings or the lock's states change; states kept from the last build keep their rows */
  function sync(b, c) {
    const key = [b.id, c.min, b.ctx.dmg0, b.ctx.hp, b.ctx.dm].join('|');
    const keys = b.S.map(o => stKey(b.kind, o));
    if (MX.key !== key || MX.kind !== b.kind) { const bl0 = MX.bl0; reset(); MX.bl0 = bl0; MX.key = key; MX.kind = b.kind; MX.base = Math.ceil(b.frameNow(performance.now())) + 1; MX.H = Math.round(c.min * 60000 / b.rate); }
    let old = new Map(MX.keys ? MX.keys.map((k, i) => [k, i]) : []);
    // a Blooper lock whose seeds match none of the scanned ones and start after the scan's first frame: start over from now
    if (b.kind === 'blooper' && MX.sc.length && b.S.some(o => o.f0 > MX.base - 2 && sameAs(o) === undefined)) { const bl0 = MX.bl0; reset(); MX.bl0 = bl0; MX.key = key; MX.kind = b.kind; MX.base = Math.ceil(b.frameNow(performance.now())) + 1; MX.H = Math.round(c.min * 60000 / b.rate); old = new Map(); }
    const rows = [], sc = [], st = [], w = [];
    b.S.forEach((o, i) => { let j = old.get(keys[i]);
      if (j === undefined && b.kind === 'blooper') j = sameAs(o);
      if (j !== undefined && MX.rows[j]) { rows.push(MX.rows[j]); sc.push(MX.sc[j]); }
      else { rows.push(new Int8Array(MX.H + 3)); sc.push(scanner(b.kind, o, MX.base - 2, b.ctx)); }
      st.push(o); w.push(o.w || 1); });
    const tot = w.reduce((a, x) => a + x, 0); MX.w = w.map(x => x / tot);
    const changed = rows.length !== MX.rows.length || rows.some((r, i) => r !== MX.rows[i]);
    MX.rows = rows; MX.sc = sc; MX.st = st; MX.keys = keys;
    if (changed) { MX.filled = Math.min(...sc.map(s => s.d - (MX.base - 2))); MX.capS = null; }
  }
  /* a Blooper state from a later shine's lock: the same seed if, walked to an old scanner's frame, it matches that scanner's state */
  function sameAs(o) {
    for (let j = 0; j < MX.sc.length; j++) { const sc = MX.sc[j]; if (!sc || !sc.st || o.f0 > sc.d) continue;
      const s = { s: o.s >>> 0, nc: o.nc }; for (let f = o.f0; f < sc.d; f++) blIdle(s, f);
      if (s.s === sc.st.s && s.nc === sc.st.nc) return j; }
    return undefined;
  }
  /* fill the rows in slices (lockstep, so every frame up to `filled` has all states) */
  function fill(budgetMs) {
    const t0 = performance.now(), n = MX.H + 3; let stepped = false;
    while (MX.filled < n && performance.now() - t0 < budgetMs) {
      const to = Math.min(n, MX.filled + 400);
      for (let i = 0; i < MX.sc.length; i++) { const s = MX.sc[i], r = MX.rows[i]; while (s.d - (MX.base - 2) < to) { const k = s.d - (MX.base - 2), b = s.next(); if (k >= 0) r[k] = Math.min(127, b); } }
      MX.filled = to; stepped = true;
    }
    return stepped;
  }
  /* the caps per frame over what is filled, then the candidates from now */
  function rank(b, c) {
    const n = Math.max(0, MX.filled - 4), pd = PD(), edge = num('zwedge') || 0.4;
    { const pk = pd.map(x => x[1].toFixed(3)).join(',') + ':' + edge; if (MX.pdKey !== pk) { MX.pdKey = pk; MX.capS = null; } }     // v38: the spread moves with each press (hc_core.js hcRealSd)
    if (!MX.capS || MX.capS.length !== MX.H + 3) { MX.capS = new Int8Array(MX.H + 3); MX.capP = new Int8Array(MX.H + 3); MX.pS = new Float32Array(MX.H + 3); MX.pP = new Float32Array(MX.H + 3); MX.ranked = 2; }
    for (let k = MX.ranked; k < n; k++) { const r = capsAt(MX.rows, MX.w, k, pd, edge); MX.capS[k] = r.capS; MX.capP[k] = r.capP; MX.pS[k] = r.pS; MX.pP[k] = r.pP; }
    MX.ranked = Math.max(MX.ranked, n);
    const now = performance.now(), lead = Math.max(1.2, num('lead') || 1) * 1000 + 600;
    const iNow = Math.max(2, Math.ceil(b.frameNow(now + lead)) - (MX.base - 2)), iFrom = MX.skipFrom != null ? Math.max(iNow, MX.skipFrom) : iNow;
    let caps = c.mode === 'perfect' ? MX.capP : MX.capS; const capsRaw = caps;
    /* v31: the in-game kill caps what a frame can give (the scan has no HP limit when Enemy HP left is 0, as in farm mode) */
    const KI = MX.kill = killNow(b.id, b.ctx), kill = KI.kill;
    if (kill < 127) { const cc = new Int8Array(caps.length); for (let i = 0; i < caps.length; i++) cc[i] = Math.min(caps[i], kill); caps = cc; }
    MX.cand = soonest(caps, iFrom, n).slice(0, 10).map(x => { const d = MX.base - 2 + x.k, r = capsAt(MX.rows, MX.w, x.k, pd, edge);
      if (x.K >= kill) { const pS = pAtLeast(MX.rows, MX.w, x.k, kill, pd), pP = pAtLeast(MX.rows, MX.w, x.k, kill, [[0, 1]]); return { d, K: x.K, eta: (b.pressT(d) - now) / 1000, pS, pSK: pS, pPK: pP, kill: true }; }     // v31: P(the kill)
      return { d, K: x.K, eta: (b.pressT(d) - now) / 1000, pS: r.pS, pSK: c.mode === 'perfect' ? r.pPs : r.pS, pPK: c.mode === 'perfect' ? r.pP : r.pSp }; });
    /* hc16: the soonest frame for every cap (the table's Next column) and its chance with the spread (perfect press in 'perfect') */
    { const sk = {}; let top = 0; for (let i = iFrom; i < n; i++) { const cc = caps[i]; if (cc > top) { for (let K = top + 1; K <= cc; K++) sk[K] = i; top = cc; } }
      MX.soonK = {}; for (const K in sk) { const i = sk[K], d = MX.base - 2 + i; MX.soonK[K] = { d, eta: (b.pressT(d) - now) / 1000, p: pAtLeast(MX.rows, MX.w, i, +K, c.mode === 'perfect' ? [[0, 1]] : pd) }; }
      MX.done = MX.filled >= MX.H + 3; MX.horizonS = c.min * 60;
      /* v32 (the runner: the Caps table's Next said "Blooper dies first" from 21+; "the user doesn't care whether Blooper dies"): the
       * soonest frame for every cap the RNG gives, past the kill too (the table shows its time and odds, with a small "kills" note) */
      const sr = {}; let tr = 0; for (let i = iFrom; i < n; i++) { const cc = capsRaw[i]; if (cc > tr) { for (let K = tr + 1; K <= cc; K++) sr[K] = i; tr = cc; } }
      MX.soonRaw = {}; for (const K in sr) { const i = sr[K], d = MX.base - 2 + i; MX.soonRaw[K] = { d, eta: (b.pressT(d) - now) / 1000, p: pAtLeast(MX.rows, MX.w, i, +K, c.mode === 'perfect' ? [[0, 1]] : pd) }; } }
    /* hc16 (12-09 15:34 console): once the beeps are on, the aim stays on that frame until it passes (or a click / Skip / the lock
     * lost): the scan kept going and moved the target to a higher cap minutes away while the beeps for the first one still played,
     * so the strip and the list showed a different frame from the one being beeped */
    if (MX.target && MX.beeped === MX.target.d) { MX.target.eta = (b.pressT(MX.target.d) - now) / 1000; return; }
    /* v31: the best within 30 s / 1 min / 5 min / the horizon (what is worked out), each with its frame and wait */
    { const fps = 1000 / b.rate, o = []; for (const w of [30, 60, 300, Infinity]) { const i1 = Math.min(n, isFinite(w) ? iFrom + Math.round(w * fps) : n); let bk = -1;
        for (let i = iFrom; i < i1; i++) if (bk < 0 || caps[i] > caps[bk]) bk = i;
        if (bk >= 0 && caps[bk] > 0) { const d = MX.base - 2 + bk; o.push({ w, K: caps[bk], d, eta: (b.pressT(d) - now) / 1000 }); } }
      MX.opts = o; }
    /* farm mode with no pick: the Target cap (Blooper panel) is the pick */
    const fT = c.farm && G.BLMSGX && G.BLMSGX.target > 0 ? G.BLMSGX.target : null;
    const pick0 = G.hcCapPick || fT, pick = pick0 && pick0 > kill ? kill : pick0;
    MX.pickFrom = G.hcCapPick ? 'pick' : fT ? 'farm' : null;
    /* v31: a pick past the kill is not possible in-game: aim at the kill (the highest the game allows), and say why */
    MX.fallback = pick0 && pick0 > kill ? { pick: pick0, kill, why: KI.why } : null;
    if (MX.fallback) { const fk = pick0 + ':' + kill + ':' + b.ctx.dmg0; if (MX.fbLog !== fk) { MX.fbLog = fk; slog('hcMaxKillAim', { pick: pick0, kill, dmg0: b.ctx.dmg0, hp: KI.hp, charges: KI.charges || 0 }); } }
    if (pick) { // the Caps panel's pick: the soonest frame whose cap (this aim) reaches it
      let k = -1; for (let i = iFrom; i < n; i++) if (caps[i] >= pick) { k = i; break; }
      /* v31 (15:07 console: locked, the pick 21 had no frame in farm mode's 1 min window, and for 68 s nothing was planned or beeped):
       * no frame with the pick -> the best in what is worked out (once it is all worked out), said plainly, and beeped */
      if (k < 0) { const best = MX.cand[0];
        if (!best || !MX.done) { MX.target = null; MX.short = null; const sc = MX.filled * b.rate / 1000;
          MX.msg = 'Locked · no ' + pick + ' or more in the first ' + mmss(sc) + ' worked out yet' + (best ? '; best so far ' + best.K + ' or more in ' + mmss(best.eta) : '') + ' (scanning to ' + mmss(c.min * 60) + ')'; return; }
        MX.short = { pick, K: best.K, horizon: c.min * 60 };
        const sk = pick + ':' + best.d; if (MX.shortLog !== sk) { MX.shortLog = sk; slog('hcMaxShort', { pick, K: best.K, d: best.d, horizonS: c.min * 60 }); }
        MX.target = Object.assign({ auto: true, short: pick }, best); return; }
      MX.short = null;
      const d = MX.base - 2 + k, r = capsAt(MX.rows, MX.w, k, pd, edge);
      MX.target = { auto: false, picked: true, fallback: !!MX.fallback, d, K: caps[k], eta: (b.pressT(d) - now) / 1000, pS: r.pS, pSK: c.mode === 'perfect' ? r.pPs : r.pS, pPK: c.mode === 'perfect' ? r.pP : r.pSp };
      if (caps[k] >= kill) { const pS = pAtLeast(MX.rows, MX.w, k, kill, pd); Object.assign(MX.target, { pS, pSK: pS, pPK: pAtLeast(MX.rows, MX.w, k, kill, [[0, 1]]) }); }
      if (!MX.cand.some(x => x.d === d)) MX.cand.push(Object.assign({}, MX.target)); return; }
    const keep = MX.target && MX.cand.find(x => x.d === MX.target.d);
    if (!keep || MX.target.auto || MX.target.picked) MX.target = MX.cand.length ? Object.assign({ auto: true }, MX.cand[0]) : null;
    else Object.assign(MX.target, keep);
  }
  function beepTick(b) {
    const T = MX.target; if (!T) return; const now = performance.now(), tP = b.pressT(T.d - 0.5 + (num('off') || 0));
    if (tP < now - 1500) { slog('hcMaxPassed', { d: T.d, K: T.K }); MX.skipFrom = T.d - (MX.base - 2) + 1; MX.target = null; MX.beeped = null; return; }
    /* v38: never a beep (and no series left to play) on a doubtful / unconfirmed Lakilester lock */
    { const R = typeof G.hcLockReady === 'function' ? G.hcLockReady(b.id) : { ok: true };
      if (!R.ok) { const S0 = G.__hcBeepSeries; if (MX.beeped === T.d && S0 && !S0.hold && S0.tPress > now - 50) { P().cancelBeeps({ force: true }); slog('hcMaxNotReady', { d: T.d, K: T.K, why: R.why, cancelled: true }); }
        else if (MX.nrLog !== R.why + ':' + T.d) slog('hcMaxNotReady', { d: T.d, K: T.K, why: R.why, cancelled: false });
        MX.nrLog = R.why + ':' + T.d; MX.beeped = null; MX.why = R.msg; return; } }
    if (MX.beeped === T.d) return;
    if (T.auto && !MX.done) return;     // hc16: the highest cap is only known once the whole horizon is worked out (no early beep for a lower one)
    /* v22.1 (12-12 17:41 console, a 22 cap: 1.5 s after the bounce's bar hide Max beeped a new series for d 3376 while Mario was still
     * bouncing): with the status bar hidden (the bounce or another action under way) no new series starts; the coin's return after the
     * action starts the read over anyway */
    { const V = G.__tot && G.__tot.V; if (V && V.hudGone && !V.hudUp && now - V.hudGone > 0) { if (!MX.hidLog || MX.hidLog !== V.hudGone) { MX.hidLog = V.hudGone; slog('hcMaxHidden', { d: T.d, K: T.K, hidMs: Math.round(now - V.hudGone) }); } return; } }
    /* v36 (12-17 16:57 Lakilester: 1.3 s after the press's bar hide Max beeped a new series for d981 K11 while Mario was still bouncing - over
     * the flowers the bar reads as up again): after a press (a bar hide read after a beep) no new series starts until the coin is back */
    { const LP = G.__hcLastPress; if (LP && LP.at != null && now - LP.at < MX_AFTER_PRESS_MS && !(G.__hcCoinBackAt > LP.at)) { if (MX.pressLog !== LP.at) { MX.pressLog = LP.at; slog('hcMaxAfterPress', { d: T.d, K: T.K, sincePressMs: Math.round(now - LP.at) }); } return; } }
    /* v17: 'beepsCancelled n 3' before each new series was only the last series' three beeps, already played (shared/beeps.js keeps
     * them in its list): cancel only a series still to come */
    if (tP - now < 4500) { const p = P(), S0 = G.__hcBeepSeries; if (S0 && S0.tPress > now - 50) p.cancelBeeps({ force: true }); const ok = p.playBeeps(tP); if (ok) { MX.beeped = T.d; const rs = p.hcRealSd ? p.hcRealSd(b.id) : null; slog('hcMaxBeep', { d: T.d, K: T.K, pS: +T.pSK.toFixed(3), pP: +T.pPK.toFixed(3), win: winAt(MX.rows, MX.w, T.d - (MX.base - 2), T.K), sd: rs ? +rs.sd.toFixed(2) : null, nRecent: rs ? rs.n : null, inMs: Math.round(tP - now), dmg0: b.ctx.dmg0, hp: b.ctx.hp === Infinity ? 0 : b.ctx.hp, kill: MX.kill ? MX.kill.kill : null, fallback: T.fallback ? G.hcCapPick : null, short: T.short || null }); } }
  }
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  /* hc16: the short target / plan line above the Caps table (#hc-max-out, two lines of fixed height); the table itself (one row per
   * cap, with Max's soonest frame per cap in its Next column) is high_caps/hc_caps.js */
  /* v31: the best within 30 s / 1 min / 5 min and in all that is worked out, with the waits */
  function optsText() { const o = MX.opts || []; if (!o.length) return '';
    const lab = w => (w === 30 ? '30 s' : w === 60 ? '1 min' : w === 300 ? '5 min' : 'all'); let last = 0;
    return ' · best: ' + o.filter(x => { const k = x.K > last; if (k) last = x.K; return k; }).map(x => lab(x.w) + ' ' + x.K + ' or more in ' + mmss(x.eta)).join(', '); }
  MX.optsText = optsText;
  function show(b, c) {
    const el = $('hc-max-out'); if (!el) return; el.hidden = false;
    const pc = x => Math.round(100 * x) + '%', esc = x => String(x).replace(/</g, '&lt;');
    let l1 = '', l2 = '';
    if (!c.on) {     // Route test: the plan (Plan & beep / Space)
      const pl = G.HCXL && G.HCXL.plan, now = performance.now();
      if (pl && !pl.none && pl.g != null && pl.tPress > now - 1500) l1 = '<b>Plan: ' + bounceWord(pl.n != null ? pl.n : pl.g) + ' in ' + Math.max(0, (pl.tPress - now) / 1000).toFixed(1) + ' s</b> (frame ' + pl.d + ')' + (pl.beeped ? ' · <b>press A on the last beep</b>' : '');
      else l1 = '<b>Route test</b> · ' + (pl && pl.none ? esc(pl.none) : 'Plan &amp; beep (Space) on the target screen');
      l2 = 'Click a row to set Bounces needed.';
    } else if (!b) { l1 = '<b>Max</b> · ' + esc(MX.why || MX.msg || 'Waiting for a lock: do the boss\'s read first (the status says how).'); l2 = c.min + ' min ahead, ' + (c.mode === 'perfect' ? 'best possible (exact frame)' : 'best with your press spread') + '.'; }
    else {
      const T = MX.target, sc = MX.H ? Math.min(1, MX.filled / (MX.H + 3)) : 0, kh = killHits(b.ctx.hp, b.ctx.dmg0);
      const bp = !!(T && MX.beeped === T.d);
      const R = typeof G.hcLockReady === 'function' ? G.hcLockReady(b.id) : { ok: true };
      if (T && !R.ok) l1 = '<b>NO BEEPS · ' + esc(R.msg) + '</b>';
      else if (T) { const wn = winAt(MX.rows, MX.w, T.d - (MX.base - 2), T.K), rs = P() && P().hcRealSd ? P().hcRealSd(b.id) : null;
        const nT = T.n != null ? T.n : T.K;     // v39: the exact count on the aimed frame, not "K+"
        l1 = '<b>' + (bp ? 'BEEPING · ' : '') + 'Target ' + bounceWord(nT) + ' in ' + mmss(T.eta) + '</b> (frame ' + T.d + ') · ' + (T.pN != null ? pc(T.pN) + ' for exactly ' + nT + ', ' : '') + (c.mode === 'perfect' ? pc(T.pPK) + ' for ' + T.K + ' or more on the exact frame, ' + pc(T.pSK) + ' with your timing' : '<b>' + pc(T.pSK) + ' (' + chanceWords(T.pSK) + ')</b> for ' + T.K + ' or more with your timing' + (rs ? ' (±' + rs.sd.toFixed(1) + ' frames)' : '')) + (wn ? ' · ' + wn + '-frame window' : '') + (!bp && T.auto && !MX.done ? ' · beeps once the scan is done' : ''); }
      else l1 = '<b>Max</b> · ' + (MX.pickFrom && MX.msg ? esc(MX.msg) : 'no target yet');
      const F = MX.fallback, KI = MX.kill;
      const Sh = T && T.short ? MX.short : null;
      l2 = (bp ? '<b>Press A on the last beep.</b> ' : '') + (Sh ? '<b>No ' + Sh.pick + ' or more in the next ' + mmss(Sh.horizon) + ': aiming at the best there, ' + Sh.K + '</b>' : F ? '<b>' + esc(F.why) + '; aiming ' + F.kill + ' (the kill)</b>, not ' + F.pick + ': ' + F.pick + ' or more can\'t happen in this fight' : G.hcCapPick ? 'Aiming at ' + G.hcCapPick + ' or more (click it again or Highest for the highest)' : MX.pickFrom === 'farm' ? 'Aiming at the Target cap ' + G.BLMSGX.target + ' or more (or click a row)' : 'Aiming at the highest cap') + optsText() + (KI && KI.kill < 60 && !F ? ' · ' + esc(KI.why) : '') + (G.BLPLAN && G.BLPLAN.farm && G.BLPLAN.farm() && !(KI && KI.charges) ? ' · no Charge in this mode' : '') + ' · worked out ' + mmss(sc * c.min * 60) + ' of ' + mmss(c.min * 60) + ' · ' + MX.st.length + ' state' + (MX.st.length > 1 ? 's' : '') + (kh < 200 && !(KI && KI.kill < 60) ? ' · kill at ' + kh : '');
    }
    const h = '<div class="l">' + l1 + '</div><div class="l"><small>' + l2 + '</small></div>';
    if (el.innerHTML !== h) { el.innerHTML = h; el.title = (l1 + ' · ' + l2).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&'); }
  }
  function tick() {
    const c = cfg(); MX.on = c.on;
    try {
      if (!c.on || !HC()) { show(null, c); return; }
      const b = bossNow();
      if (!b) { if (MX.key) { const beeping = MX.beeped != null && MX.target && MX.target.d === MX.beeped;
          if (beeping) { P().cancelBeeps({ force: true }); slog('hcMaxLost', { d: MX.target.d, K: MX.target.K }); }     // hc16: a plan from a lost lock is not played on
          reset(beeping ? 'The lock was lost: the beeps are cancelled. Reading again; the scan restarts once it is back.' : 'The lock was lost: reading again, the scan restarts once it is back.'); }
        show(null, c); return; }
      /* v31: the window slides - once the scan is done and half of it has passed (farm: 1 min), it starts again from now, so a lock
       * held for minutes keeps getting plans (15:07 console: 68 s locked with nothing) */
      if (MX.key && MX.done && MX.H && !(MX.target && MX.beeped === MX.target.d)) { const i = b.frameNow(performance.now()) - (MX.base - 2);
        if (i > MX.H / 2) { slog('hcMaxSlide', { from: MX.base, i: Math.round(i), H: MX.H }); MX.key = null; } }
      MX.b = b; sync(b, c); fill(18); rank(b, c);
      { const T = MX.target; if (T && MX.rows.length && (T.nKey !== T.d + ':' + MX.filled)) { const x = exactAt(MX.rows, MX.w, T.d - (MX.base - 2), c.mode === 'perfect' ? [[0, 1]] : PD()); T.nKey = T.d + ':' + MX.filled; if (x) { T.n = x.n; T.pN = x.pN; } } }     // v39: the exact count on the aimed frame
      /* v32 (15:34 / 15:36 console: nothing in the log between the lock and the runner's click - what Max aimed at was not known): each
       * new aim is logged once, with where it came from (a pick, farm's Target cap, or the highest) */
      { const T = MX.target; if (T && MX.planLog !== T.d + ':' + T.K) { MX.planLog = T.d + ':' + T.K; slog('hcMaxPlan', { d: T.d, K: T.K, eta: +T.eta.toFixed(1), from: MX.pickFrom || 'highest', pick: G.hcCapPick || null, farm: !!c.farm, done: !!MX.done, short: T.short || null, fallback: !!T.fallback }); } }
      beepTick(b); show(b, c);
    } catch (e) { slog('hcMaxError', { msg: String(e && e.message || e).slice(0, 160) }); }
  }
  if (typeof document !== 'undefined') setTimeout(function wire() {
    if (!G.__hc || !G.__hcPage || !$('hc-max-min')) return setTimeout(wire, 200);
    const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('hc-' + k) || 'null'); localStorage.setItem('hc-' + k, JSON.stringify(v)); } catch (e) { return null; } };
    const s = LS('max2') || {}; if (s.min) $('hc-max-min').value = s.min; if (s.mode) $('hc-max-mode').value = s.mode;
    for (const id of ['hc-mode', 'hc-max-min', 'hc-max-mode'].filter($)) $(id).addEventListener('change', () => { LS('max2', { min: $('hc-max-min').value, mode: $('hc-max-mode').value }); MX.target = null; MX.skipFrom = null; MX.beeped = null; MX.key = null; });
    $('hc-max-skip').addEventListener('click', () => { if (MX.target) { slog('hcMaxSkip', { d: MX.target.d, K: MX.target.K }); MX.skipFrom = MX.target.d - (MX.base - 2) + 1; P().cancelBeeps({ force: true }); } MX.target = null; MX.beeped = null; });
    setInterval(tick, 250);
  }, 0);
})(typeof window !== 'undefined' ? window : globalThis);
