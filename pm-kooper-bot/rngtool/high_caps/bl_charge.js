/* High Caps, Blooper "Charge read (fast)": turn 1 Mario's Charge (badge 0x10A, 1 FP, jump attack +2) is read from its rays by the
 * page's Charge reader with the Blooper profile (charge_live/hc_blcharge.js), turn 2's coin finds the seed again a few steps further
 * on, and the Power Bounce is planned with first-hit damage 1 + 2 = 3 (Normal Boots). High Caps page only (build_page.py), after
 * hc_ext.js and hc_live.js. Emulator facts (high_caps/README.md, "Blooper Charge read"):
 *  - from the rays' frame 0 to turn 2's menu the coin keeps drawing on its 24 / 48 schedule (also while the HUD is hidden) and the
 *    per-frame step runs; the other draws are the rays' 114 and 10-20 from the partner's and Blooper's turns. Over 5 logged turns
 *    (partner Headbonk or none, guarded or not) a turn-2 coin draw sat F + 136..148 steps after frame 0 (F = its frame), so turn 2's
 *    first tapped shine is searched for along the stream at F + 95 .. F + 205 (PMRNG.resync); with one place left the lock is the
 *    coin-only lock's (hc_live.js hcxBlooperLock), so the plan, beeps and later pruning are the coin-only mode's.
 *  - Charge + Power Bounce on Normal Boots: hits do 3, 2, 1, 1, ...; star counts and roll values matched blmodel.js on 3 runs. */
(function (G) {
  const BL_CHG_PLUS = 2;               // Charge badge: jump attack +2 (emulator: BattleStatus jump charge 0 -> 2, FP 10 -> 9)
  const BL_SUPER_PLUS = 3;             // Super Charge (4 FP): +3 - what the runner used on console (12-08 15:29: FP 10 -> 6, 'ジャンプのこうげき力が 3アップ')
  const BL_WIN = [95, 205];            // turn 2's first shine's draw: F + 95 .. F + 205 steps after the rays' frame 0
  /* v258 console 12-09 14:35 / 14:39 (high_caps/README.md, "Blooper Charge read after the bounce"): after the bounce the page kept
   * re-finding with turn 2's window on the Charge's seed (n 0 every shine, for minutes), and 4 min later a new fight's Super Charge
   * was never read (the old read still held, so the reader stayed off) and turn 2's shines locked a false place 7704 steps on.
   * Now: a lock is the anchor (its last tracked shine's place on the stream); after an action (the coin hidden) or a shine that fits
   * none of the locked seeds the next re-find searches from the anchor on, bounded by the frames since it plus BL_NEXT_HIDE (the
   * bounce, the partner's and Blooper's turns; 10 hits + Blooper's attack drew ~110 on console) or BL_NEXT (no hide: Blooper's attack
   * with the coin in view drew 24). BL_FAILS empty re-finds in a row, an anchor older than BL_STALE_F frames or turn 2 not found
   * within BL_T2_MAX_F frames of the Charge end the Charge read: the coin-only read takes the shines and the Charge reader watches
   * again (a new Charge starts a fresh read). */
  const BL_NEXT = 300, BL_NEXT_HIDE = 700, BL_FAILS = 4, BL_STALE_F = 1800, BL_T2_MAX_F = 2700, BL_MIN_TAPS = 2, BL_CAP = 512;
  /* v29 (12-13 10:56 console: the carried stream was exact - every later shine is a coin draw on it - but the page's clock put the
   * battle's shines 51 frames later than the stream's rows: the console's battle load runs ~1.7 s of real time with no game frames
   * that the emulator's frame count does not show. The carry's window (a few places) missed the true place, and 2 shines locked a
   * false one, twice (10:51: the bounce did 10 where the plan said 16; 10:56: lost at once, 12 s to re-find): a message carry's window
   * reaches BL_MSG_LAG places back (the load's lag) and needs BL_MSG_TAPS shines */
  const BL_MSG_LAG = 110, BL_MSG_TAPS = 3;
  const minTaps = () => (BLX.anchor && BLX.anchor.msg ? BL_MSG_TAPS : BL_MIN_TAPS);
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem('hc-bl-' + k); localStorage.setItem('hc-bl-' + k, v); } catch (e) { return null; } };
  const bootsDmg = () => { const b = G.hcBoots ? G.hcBoots() : 'normal'; return { normal: 1, super: 2, ultra: 3 }[b] || 1; };
  const blDmg0Now = () => Math.max(1, bootsDmg() + (BLX.plus || []).reduce((a, x) => a + x, 0) + (typeof G.hcAtkBonus === 'function' ? G.hcAtkBonus().total : 0));     // v23: + the attack badges (hc_badges.js)
  const BLX = G.BLX = { mode: LS('mode') || 'charge', chg: LS('chg3') || 'super', ch: null, taps: [], seeds: null, msg: '' };
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const bossNow = () => { const e = el('hc-boss'); return e ? e.value : ''; };
  // v22: a seed carried from Blooper's message (bl_msg_live.js) is confirmed through this read's re-find in either Blooper read mode
  const chargeMode = () => bossNow() === 'blooper' && (BLX.mode === 'charge' || !!(BLX.ch && BLX.ch.msg));
  const Pg = () => G.__hcPage || null, FR = () => (Pg() ? Pg().FRAME : 1000 / 30), Rr = () => (Pg() ? Pg().R : G.PMRNG);
  const vlag = () => { const e = el('s-vlag'); return e ? +e.value || 0 : 0; };
  const log = (ev, o) => { if (G.__tot && G.__tot.v106 && G.__tot.v106.SLOG) G.__tot.v106.SLOG.push(Object.assign({ t: Math.round(performance.now()), ev }, o)); };
  const show = () => { if (G.__hc && G.__hc.hcShow) G.__hc.hcShow(); };
  const core = () => G.__hcBlCore || null;
  function resetCh(why, keepReader) {
    BLX.attacks = []; BLX.attMsg = '';
    BLX.ch = null; BLX.multi = null; BLX.lk = null; BLX.taps = []; BLX.seeds = null; BLX.cands = null; BLX.anchor = null; BLX.fails = 0; BLX.ph = null; BLX.after = false; BLX.lkLo = null; BLX.lkTaps = 0; BLX.qOff = null; BLX.hid0 = null; BLX.readFrom = null; BLX.cph = null; BLX.lockRead = null; BLX.startBack = false; BLX.msg = why || '';
    if (keepReader) return; const c = core(); if (c) { const C = c.CHG(); if (C.prof && C.prof.id === 'bl' && C.state !== 'idle') c.reset('blooper ' + (why || 'reset')); }
  }
  /* turn 2: shines (taps, ms) -> the seeds before the first tapped shine's draw that fit the pattern, on the stream from the rays */
  /* visFrom (ms, optional): the coin in view since then, so every draw between it and the first tapped shine was not a shine; a
   * place whose earlier draws (each 24 frames back: 24 steps and the draw) would have shone is out */
  /* anchor (optional, after a lock): { F, n } = the frame and stream place of the last tracked shine's draw, hide = the coin was
   * hidden since (an action): the first tapped shine's draw sits after the anchor's draw, the Fd frames' steps and Fd / 48 .. Fd / 24
   * coin draws between, plus up to BL_NEXT(_HIDE) other draws */
  const frameOf = (ch, t) => Math.round((t - ch.t0) / ch.rate) - 6;
  function blWindow(ch, F, anchor) {
    if (!anchor) return [Math.max(0, F + BL_WIN[0]), F + BL_WIN[1]];
    const Fd = Math.max(0, F - anchor.F), m = 6 + Math.ceil(Fd * 0.004);
    const lo = Math.max(0, anchor.n + 1 + Fd + Math.floor(Fd / 48) - 1 - m);
    // hc16: an anchor from a lock that no later shine confirmed (lost on its first new shine) may be a false place: the window also
    // reaches back to where that lock's own window started (lo0)
    // v22: the message's carry knows the battle's place to a few draws (anchor.span), not the BL_NEXT bound of an unseen turn
    const lo1 = anchor.msg ? Math.max(0, lo - BL_MSG_LAG) : lo;
    return [anchor.lo0 != null ? Math.min(lo1, anchor.lo0) : lo1, anchor.n + 1 + Fd + Math.ceil(Fd / 24) + m + (anchor.span != null ? anchor.span : anchor.hide ? BL_NEXT_HIDE : BL_NEXT)];
  }
  function blChargeResync(R, ch, taps, visFrom, anchor) {
    const pt = R.patternFromTaps(taps); if (pt.error) return { error: pt.error };
    const F = frameOf(ch, taps[0]), [lo, hi] = blWindow(ch, F, anchor);
    let out = R.resync(ch.seed, pt.pattern, hi, BL_CAP, lo);     // hc16: 512 (64 cut a one-shine window of 300-800 places short)
    const kq = visFrom != null ? Math.floor((F - ((visFrom - ch.t0) / ch.rate - 6) - 3) / 24) : 0;
    let kqAll = false;
    if (kq > 0) { const f = out.filter(o => { let s = o.seed >>> 0; for (let j = 0; j < kq; j++) { for (let i = 0; i < 25; i++) s = R.back(s); if (R.adv(s) >= R.SHINE_MIN) return false; } return true; });
      // (v32 tried keeping every place when this silence rules them all out: on the 12-09 14:35 log (test_high_caps_blnext) that
      // locked false places after Blooper acted - the window then holds no true place. Only flagged: the late shine is kept instead)
      kqAll = !f.length && out.length > 0; out = f; }
    return { F, lo, hi, pattern: pt.pattern, seeds: out.map(o => o.seed >>> 0), ns: out.map(o => o.n), kq, kqAll };
  }
  /* no shine since the last tap: a seed whose coin would have shone by now (draw + 10 frames before now) is out. seed = before the
   * pattern's first draw; in a menu the stream moves only by the coin and the per-frame step, so draw k + 1 is 24 / 48 steps on */
  const stepN = (R, s, n) => { for (let i = 0; i < n; i++) s = R.adv(s); return s; };
  /* v31 (Charge Timer v290: the coin spin-phase read reports a shine the flash detector missed ~19 frames late, cphMissedShine): the
   * silence only counts against a draw once that late shine could have come in - else the true place is ruled out by its own missed
   * shine (and a false one can lock from the silence) before the late shine arrives */
  const BL_QUIET_LATE = 22, BL_BACK_KEEP_MS = 1500;
  /* v36 (12-17 16:53 console, the seed watch on the video: the true place 18303 fits the battle's shines SSSS........S, but the first
   * shine's silence check ruled it out, so S / SS / SSS -> 0 places and the carry locked 13 s later from a fresh start): at the battle's
   * start the coin is back (HUD up) while the battle still draws (the stream jumps 2-3 places on frames ~0.4-0.7 s after the HUD
   * returns), so the coin's own 24-frame schedule does not reach back across that stretch: the place's draw 2 back (50 steps) is not a
   * coin draw there. The first coin back after the message's hand-over counts the silence from the coin back's own time (the read
   * ~0.9 s after the coin is back), not 0.9 s before it: on 16:53 that is 1 draw back (18278, no shine) instead of 2 (18253, a shine) */
  const BL_START_SETTLE_MS = 900;
  const blVisFrom = (now0, start) => now0 - 900 + (start ? BL_START_SETTLE_MS : 0);
  function blQuietOk(R, seed, pattern, framesSinceLast) {
    let s = seed >>> 0;
    for (let i = 0; i < pattern.length; i++) { s = R.adv(s); s = stepN(R, s, s >= R.SHINE_MIN ? 48 : 24); }
    for (let f = 48; f + 10 + BL_QUIET_LATE < framesSinceLast; f += 24) { s = R.adv(s); if (s >= R.SHINE_MIN) return false; s = stepN(R, s, 24); }
    return true;
  }
  /* v32: the coin spin-phase read (shared/coin_phase.js CPH.ev, Charge Timer v284) as evidence for the places. Every spin start the
   * read reports: whether a draw happened there (the spin before was normal) and whether the spin shone, with the read's confidence c.
   * A place's own coin from its first tapped shine (frame 0) is known exactly: forward (draw, then 24 or 48 frames to the next) and
   * backward (a start that drew: its draw did not shine; a start without a draw: the draw two starts back shone), so each reported start
   * is a 70 / 30 bit against it. Soft only: a place the read disagrees with is never dropped, it only collects misses (weight
   * x max(0.1, 1 - c) each); the read's lag (a start is reported ~19 frames after it, Charge Timer v290) needs nothing here because the
   * places are weighed again from all the starts reported so far on every check - a start not reported yet counts for no place.
   * E: the starts on the taps' frames, relative to the first tap's draw (f 0), sorted by f: [{ f, d, s, c }] */
  const BL_CPH_TOL = 2, BL_CPH_C = 0.8, BL_CPH_SURE = 0.9, BL_CPH_BOUND = 0.02, BL_CPH_GAP = 2;
  function blCphFit(R, seed, E) {
    let miss = 0, lw = 0, n = 0, off = 0; const hit = c => { lw += Math.log(Math.max(0.1, 1 - c)); if (c >= BL_CPH_C) miss++; };
    const at = {}; for (const e of E) { const j = Math.round(e.f / 24); if (Math.abs(e.f - 24 * j) > BL_CPH_TOL) { off++; continue; } if (!at[j]) at[j] = e; }
    // forward from the first tap's draw (start 0)
    let s = seed >>> 0, next = 0, j = 0; const ty = {}, drew = {};
    const js = Object.keys(at).map(Number).sort((a, b) => a - b), jMax = js.length ? js[js.length - 1] : -1;
    for (; j <= jMax; j++) {
      if (j === next) { s = R.adv(s); const sh = s >= R.SHINE_MIN; ty[j] = sh; drew[j] = true; next = j + (sh ? 2 : 1); s = stepN(R, s, sh ? 48 : 24); }
      else { ty[j] = false; drew[j] = false; }
      const e = at[j]; if (!e) continue;
      if (e.s != null) { n++; if (e.s !== ty[j]) hit(e.c); }
      if (e.d != null && j > 0 && !(at[j - 1] && at[j - 1].s != null)) { n++; if (e.d !== drew[j]) hit(e.c); }     // (the spin before's own read says the same)
    }
    // backward from the first tap's draw: Y = the seed before the draw on the drawn start jd
    let Y = seed >>> 0, jd = 0; const bk = (y, k) => { for (let i = 0; i < k; i++) y = R.back(y); return y; };
    for (let g = 0; g < 400; g++) {
      const e = at[jd - 1]; if (!e || e.d == null) break;
      const y1 = bk(Y, 25), ok1 = R.adv(y1) < R.SHINE_MIN, y2 = bk(Y, 49), ok2 = R.adv(y2) >= R.SHINE_MIN; n++;
      if (e.d) { if (ok1) { Y = y1; jd -= 1; } else { hit(e.c); if (ok2) { Y = y2; jd -= 2; } else break; } }
      else { if (ok2) { Y = y2; jd -= 2; } else { hit(e.c); if (ok1) { Y = y1; jd -= 1; } else break; } }
    }
    return { miss, lw, n, off };
  }
  /* the read's pick among the places: r = a re-find's result (seeds, ns, lo, hi), k = the shines tapped. A lock by the read needs:
   *  - one place with no sure miss while every other place has BL_CPH_GAP+ (one wrong read of a spin can not make the lock);
   *  - the chance that some place of the window that is not the true one fits all the evidence below BL_CPH_BOUND: the window's size x
   *    0.3 per shine x 0.7 per no-shine draw the read is sure of (so a window that missed the true place does not lock a false one -
   *    the v29 10:51 / 10:56 hazard; v29's 3 shines alone gave 135 x 0.027 = 3.6 before the dots);
   *  - 2+ shines (one could be a false flash) */
  function blCphPick(R, r, E, k) {
    if (!E || !E.length || !r || !r.seeds || !r.seeds.length) return null;
    const fits = r.seeds.map(s => blCphFit(R, s, E)), m = E.filter(e => e.d === true && e.s === false && e.c >= BL_CPH_SURE && Math.abs(e.f - 24 * Math.round(e.f / 24)) <= BL_CPH_TOL).length;
    let lead = -1; fits.forEach((f, i) => { if (lead < 0 || f.miss < fits[lead].miss || (f.miss === fits[lead].miss && f.lw > fits[lead].lw)) lead = i; });
    const W = Math.max(1, (r.hi - r.lo + 1) || r.seeds.length), bound = W * Math.pow(0.3, k) * Math.pow(0.7, m);
    const zero = fits[lead].miss === 0, apart = fits.every((f, i) => i === lead || f.miss >= BL_CPH_GAP), off = fits[lead].off;
    const ok = k >= 2 && zero && apart && bound < BL_CPH_BOUND && off <= Math.max(1, E.length >> 3);
    return { ok, lead, n: r.ns[lead], seed: r.seeds[lead], m, bound, misses: fits.map(f => f.miss), reads: fits[lead].n, off, k };
  }
  /* the read's starts since the coin came back, on the taps' frames (relative to the first tap) */
  const cphNow = () => (typeof G.__hcCph === 'function' ? G.__hcCph() : typeof CPH !== 'undefined' ? CPH : null);     // (the page scope's CPH: hc_core.js)
  function blCphStarts(taps, rate, from) {
    const CPH = cphNow(); if (!CPH || !CPH.ev || !CPH.ev.length || !taps || !taps.length) return null;
    const lo = Math.max(from != null ? from : -Infinity, CPH.lockT != null ? CPH.lockT - 60 * rate : -Infinity);
    const E = []; for (const e of CPH.ev) if (e.t >= lo && e.c >= BL_CPH_C) E.push({ f: (e.t - taps[0]) / rate, d: e.draw, s: e.shine, c: e.c, t: e.t });
    return E.length ? E : null;
  }
  /* the Charge reader watches (wants) while no Charge read is held, and also once turn 2 is locked or a later turn's re-find runs:
   * a new Charge (another turn, or a new fight) then starts a fresh read. Not between a fresh read and its turn-2 lock (the partner's
   * and Blooper's turns), unless that read went stale. A reader left 'locked' / 'nolock' / 'failed' is reset so it can arm again. */
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  /* v20 (12-12 14:37 console: Super Charge on turn 1 AND turn 2, the bounce's first hit did 7; the reader rested between the first read
   * and its turn-2 lock, so the second Charge was never seen and the plan used first hit 4 - the planned 21 frame gives 10 with 7, what
   * the game did): the reader now watches all the time; a read that locks before any bounce stacks its damage on the earlier one's */
  const rearmOk = () => true;
  function rearmReader(why) {
    const c = core(); if (!c) return; const C = c.CHG();
    if (['locked', 'nolock', 'failed'].includes(C.state) && (!C.prof || C.prof.id === 'bl' || !C.prof.id)) { c.reset('blooper ' + why); log('blChRearm', { why, was: C.state }); }
  }
  // the page's Charge reader asks (charge_live/hc_blcharge.js)
  G.__hcBl = {
    blWindow, blChargeResync, minTaps,     // (v29: tests)
    wants: () => chargeMode() && rearmOk(),
    onLock(seed, qs, t0, rate) {
      const was = BLX.ch, plus = (BLX.plus || []).slice(); resetCh('', true);     // (the reader is locking right now: not reset)
      BLX.ch = { seed, qs, t0, rate, at: nowMs() }; BLX.ph = 't2'; G.hcxSetLock('blooper', null);
      // charges stack until a bounce uses them (blChNext clears them): the first hit is the Boots' damage + every charge held
      BLX.plus = plus.concat([BLX.chg === 'charge' ? BL_CHG_PLUS : BL_SUPER_PLUS]);
      const d = el('hc-dmg0'), v = blDmg0Now(); if (d && +d.value !== v) { d.value = v; d.dispatchEvent(new Event('change')); }
      BLX.msg = 'Charge read: seed ' + seed.toString(16).padStart(8, '0') + '.' + (BLX.plus.length > 1 ? ' Charges held: ' + BLX.plus.length + ' (first hit ' + v + ').' : '') + (was ? ' (A new Charge: the earlier read is replaced.)' : ''); log('blChargeLock', { seed: seed.toString(16), qs, fresh: !!was, charges: BLX.plus.length, dmg0: v });  try { if (G.BLPLAN && G.BLPLAN.onCharge) G.BLPLAN.onCharge(v, BLX.plus.slice()); } catch (e) {} show();
    }
  };
  /* v22: Blooper's message read (bl_msg_live.js) hands over the stream: o = { seed: the seed at its row 0, t0 / rate: its row clock,
   * F: row B (after the battle's intro text), n: the place there minus 1 (the least over the 3 load phases), span: the places it may be
   * beyond n }. The battle's first shines are searched from there (blWindow with the anchor), 2 shines lock: no cold search */
  G.__hcBl.onMessage = function (o) {
    resetCh('', true); BLX.plus = [];
    BLX.ch = { seed: o.seed >>> 0, qs: null, t0: o.t0, rate: o.rate, at: nowMs(), msg: true };
    BLX.anchor = { F: o.F, n: o.n, hide: false, span: o.span, msg: true }; BLX.ph = 'next'; G.hcxSetLock('blooper', null);
    BLX.startBack = true;     // v36: the next coin back is the battle's start (BL_START_SETTLE_MS)
    // v22.1: several seeds carried (the message closed at once): each its own stream, clock and window; the shines pick one
    BLX.multi = o.multi && o.multi.length > 1 ? o.multi.map(m => ({ seed: m.seed >>> 0, t0: m.t0, rate: m.rate, anchor: { F: m.F, n: m.n, hide: false, span: m.span, msg: true } })) : null;
    const d = el('hc-dmg0'), v = blDmg0Now(); if (d && +d.value !== v) { d.value = v; d.dispatchEvent(new Event('change')); }
    BLX.msg = 'Message read: the battle\'s seed is carried (' + (BLX.multi ? BLX.multi.length + ' seeds, ' : '') + (o.span + 1) + ' places each to check).';
    log('blMsgHandOver', { seed: (o.seed >>> 0).toString(16), F: o.F, n: o.n, span: o.span, multi: BLX.multi ? BLX.multi.length : 0 }); show();
  };
  // the Charge read is used up / stale: the coin-only read (hc_live.js) takes the shines, the Charge reader watches again
  function blChEnd(why, msg) {
    log('blChEnd', { why, anchor: BLX.anchor ? BLX.anchor.n : null, fails: BLX.fails || 0 });
    resetCh(msg, true); BLX.after = true; G.hcxSetLock('blooper', null); rearmReader(why); show();
  }
  // the stream place of the last tap's draw, from the place before the first tapped draw (n0) and the taps' pattern
  function tapPlace(n0, pattern) { let n = n0; for (let i = 0; i < pattern.length - 1; i++) n += 1 + (pattern[i] === 'S' ? 48 : 24); return n; }
  function setAnchor(R) {
    if (!BLX.lk || !BLX.taps.length) return; const pat = R.patternFromTaps(BLX.taps).pattern;
    BLX.anchor = { F: frameOf(BLX.ch, BLX.taps[BLX.taps.length - 1]), n: tapPlace(BLX.lk.n0, pat), t: BLX.taps[BLX.taps.length - 1], hide: false };
  }
  /* a fresh run of taps (from shine t): the silence check since the coin came back (visFrom) no longer holds - earlier shines were
   * seen, and a restart is often a missed shine - so it is dropped (it kept the true place out of every later re-find) */
  function restartTaps(t) { BLX.taps = t == null ? [] : [t]; BLX.cands = null; BLX.visFrom = null; BLX.readFrom = t == null ? null : t - 2 * FR(); }     // v32: the read only from the new first shine on (the stream may have jumped before it)
  function blChShine(t) {
    const fms = FR(), R = Rr();
    if (BLX.taps.length) { const g = (t - BLX.taps[BLX.taps.length - 1]) / fms, k = Math.round((g - 48) / 24);
      if (k < 0 || Math.abs(g - (48 + 24 * k)) > Math.max(3, 0.01 * g)) { log('blChReject', { at: Math.round(t) }); return; } }
    BLX.taps.push(t);
    if (BLX.seeds) {     // locked: keep the seeds the new shine still fits (as the coin-only lock does); the last fitting shine is the anchor
      const pat = R.patternFromTaps(BLX.taps).pattern, keep = BLX.seeds.filter(s => R.matches(s, pat));
      if (keep.length) { BLX.seeds = keep; const lk = G.hcxBlooperLock(R, BLX.taps, keep, fms, vlag()); lk.seeds = keep; G.hcxSetLock('blooper', lk); setAnchor(R); return; }
      /* v21 (12-12 15:13: the coin detector saw nothing for 15 s - coinNoShine - then the first shine fit no tap pattern and the lock
       * went, 9.6 s to re-find the same stream): after a detection dropout with the coin in view, keep the lock if the locked stream
       * has a shine within 3 frames of this one (the missed shines are just missed); the taps start again from it */
      { const k = BLX.taps.length >= 2 ? blKeepThroughGap(R, t, fms) : null;
        if (k) { BLX.taps = [t]; BLX.seeds = k.seeds; BLX.lk = { n0: (BLX.lk ? BLX.lk.n0 : 0) }; const lk = G.hcxBlooperLock(R, BLX.taps, k.seeds, fms, vlag()); lk.seeds = k.seeds; G.hcxSetLock('blooper', lk);
          log('blChGapKept', { at: Math.round(t), quietMs: k.quietMs, df: k.df, seeds: k.seeds.length }); BLX.msg = 'The coin was not read for ' + (k.quietMs / 1000).toFixed(0) + ' s; the shine after it fits the locked seed: kept.'; return; } }
      const confirmed = BLX.taps.length - 1 > (BLX.lkTaps || 0);     // a shine after the lock's own had fit it
      BLX.taps.pop(); setAnchor(R); if (!confirmed && BLX.anchor && BLX.lkLo != null) BLX.anchor.lo0 = BLX.lkLo;
      BLX.seeds = null; BLX.lk = null; BLX.ph = 'next'; G.hcxSetLock('blooper', null);
      BLX.msg = 'A shine fit none of the locked seeds (Blooper acting with the coin in view, or a missed shine): finding the seed again from the last lock on.';
      log('blChLost', { at: Math.round(t), anchor: BLX.anchor ? BLX.anchor.n : null, confirmed, lo0: BLX.anchor && BLX.anchor.lo0 != null ? BLX.anchor.lo0 : null }); restartTaps(t);
    }
    if (BLX.ph === 't2' && frameOf(BLX.ch, BLX.taps[0]) > BL_T2_MAX_F) return blChEnd('t2 late', 'Turn 2\'s coin was not found within ' + Math.round(BL_T2_MAX_F / 30) + ' s of the Charge: the Charge read is dropped.');
    if (BLX.anchor && frameOf(BLX.ch, BLX.taps[0]) - BLX.anchor.F > BL_STALE_F) return blChEnd('stale', 'No shine fit the Charge\'s stream for over ' + Math.round(BL_STALE_F / 30) + ' s since the last lock: the Charge read is dropped.');
    let r = blChargeResync(R, BLX.ch, BLX.taps, BLX.visFrom, BLX.ph === 'next' ? BLX.anchor : null);
    if (BLX.multi && BLX.ph === 'next') {     // v22.1: every carried seed's window; one place left -> that seed's stream is the read's
      const all = []; for (const m of BLX.multi) { const q = blChargeResync(R, { seed: m.seed, t0: m.t0, rate: m.rate }, BLX.taps, BLX.visFrom, m.anchor); if (!q.error) q.ns.forEach((n, i) => all.push({ m, n, seed: q.seeds[i], q })); }
      log('blMsgMultiResync', { taps: BLX.taps.length, n: all.length, seeds: [...new Set(all.map(x => x.m.seed))].length });
      if (all.length === 1) { const a = all[0]; Object.assign(BLX.ch, { seed: a.m.seed, t0: a.m.t0, rate: a.m.rate }); BLX.anchor = a.m.anchor; BLX.multi = null; r = a.q; }
      else r = Object.assign({}, r, { seeds: all.map(x => x.seed), ns: all.map(x => x.n) });
    }
    if (r.error) { restartTaps(t); return; }
    log('blChResync', { F: r.F, pattern: r.pattern, n: r.seeds.length, ns: r.ns.slice(0, 8), ph: BLX.ph, lo: r.lo, hi: r.hi });
    // v17: an attack seen this turn (the Ink / Body slam buttons) checks the places too; one that fits none is ignored
    { const A = (BLX.attacks || []).filter(a => a.at > (BLX.ch.at || 0) - 1000 && a.at < t); const a = A[A.length - 1];
      if (a && r.seeds.length > 1) { const f = blAttackFilter(BLX.ch.seed, r.ns, r.seeds, a.kind, a.F != null ? a.F : frameOf(BLX.ch, a.at));
        if (!f.contra && f.removed) { log('blAttackCut', { kind: a.kind, from: r.ns.length, to: f.ns.length }); r.ns = f.ns; r.seeds = f.seeds; } else if (f.contra) log('blAttackContra', { kind: a.kind, n: r.ns.length }); } }
    if (!r.seeds.length) {
      BLX.fails = (BLX.fails || 0) + 1;
      if (BLX.fails >= BL_FAILS) return blChEnd('no fit', BLX.fails + ' re-finds in a row fit nothing on the Charge\'s stream (the fight moved on, or a new fight).');
      BLX.msg = 'The shines fit nothing on the Charge\'s stream (a missed shine, or Blooper acting?): reading again (' + BLX.fails + ' of ' + BL_FAILS + ').'; restartTaps(t); show(); return;
    }
    if (r.seeds.length > 1 || BLX.taps.length < minTaps()) { BLX.cands = { taps: BLX.taps.slice(), r }; BLX.msg = r.seeds.length + ' place' + (r.seeds.length > 1 ? 's' : '') + ' on the stream fit: waiting for more shines.';
      if (blChRead(t, 'shine')) return; show(); return; }
    blChLock(r);
  }
  /* v32: the coin spin-phase read weighs the places held (BLX.cands) on each shine and a few times a second: a clear pick (blCphPick)
   * locks before the shines alone could; else the shines lock as before (the read never removes a place) */
  function blChRead(now, why) {
    const c = BLX.cands; if (!c || !c.r || !c.r.seeds.length || !BLX.ch) { BLX.cph = null; return false; }
    const R = Rr(), rate = BLX.ch.rate || FR(), E = blCphStarts(c.taps, rate, BLX.readFrom != null ? BLX.readFrom : c.taps[0] - 2 * rate);
    if (!E) { BLX.cph = null; return false; }
    const pk = blCphPick(R, c.r, E, c.taps.length); if (!pk) { BLX.cph = null; return false; }
    BLX.cph = { reads: E.length, m: pk.m, places: c.r.seeds.length, lead: pk.n, ok: pk.ok, others: pk.misses.filter((x, i) => i !== pk.lead), bound: pk.bound };
    const key = c.r.seeds.length + ':' + E.length + ':' + pk.n; if (BLX.cphLog !== key) { BLX.cphLog = key; log('blChRead', { why, places: c.r.seeds.length, starts: E.length, m: pk.m, lead: pk.n, misses: pk.misses.slice(0, 12), bound: +pk.bound.toPrecision(2), ok: pk.ok, taps: c.taps.length }); }
    if (!pk.ok) return false;
    blChLock(Object.assign({}, c.r, { seeds: [pk.seed], ns: [pk.n] }), { m: pk.m, starts: E.length, bound: pk.bound, places: c.r.seeds.length });
    return true;
  }
  /* the lock's states walked to the new shine's draw frame: a shine draw within 3 frames -> the seeds before it. Only after a detection
   * dropout (the engine's coinNoShine since the last tap, or 12+ s without a tap) and with the coin not hidden since */
  function blKeepThroughGap(R, t, fms) {
    const L = G.HCX && G.HCX.blooper, last = BLX.taps[BLX.taps.length - 2]; if (!L || !L.cands || !L.cands.length || BLX.qOff === last) return null;
    const SL = G.__tot && G.__tot.v106 ? G.__tot.v106.SLOG : [], quietMs = t - last;
    const drop = SL.slice(-60).some(e => e.ev === 'coinNoShine' && e.t > last) || quietMs > 12000; if (!drop) return null;
    const F = (t - 6 * L.rate - vlag() - L.t0) / L.rate, dv = Math.floor(0xFFFFFFFF / 1010), adv = s => (Math.imul(s, 0x5D588B65) + 1) >>> 0, seeds = []; let df = null;
    for (const c of L.cands) { const st = { s: c.s >>> 0, nc: c.nc }; for (let f = c.f0 || 0; f <= F + 3; f++) { if (f === st.nc) { const before = st.s; let v; do { st.s = adv(st.s); v = Math.floor(st.s / dv); } while (v > 1009);
          const sh = Math.floor(v / 10) >= 70; if (sh && Math.abs(f - F) <= 3) { seeds.push(before); df = +(f - F).toFixed(1); break; } st.nc += sh ? 48 : 24; } st.s = adv(st.s); } }
    return seeds.length ? { seeds, quietMs: Math.round(quietMs), df } : null;
  }
  /* v32: the read as the shines' check - a shines-only lock whose place the read disagrees with on BL_CPH_VETO+ sure starts waits for
   * one more shine (then it locks as before: the read only delays, it never drops a place) */
  const BL_CPH_VETO = 3;
  function readVeto(r) {
    if (r.seeds.length !== 1 || !BLX.ch || BLX.taps.length > minTaps()) return false;
    const E = blCphStarts(BLX.taps, BLX.ch.rate || FR(), BLX.readFrom != null ? BLX.readFrom : BLX.taps[0] - 2 * (BLX.ch.rate || FR())); if (!E) return false;
    const f = blCphFit(Rr(), r.seeds[0], E); if (f.miss < BL_CPH_VETO) return false;
    BLX.cands = { taps: BLX.taps.slice(), r }; BLX.msg = 'One place fits the shines, but the coin\'s spin read disagrees with it on ' + f.miss + ' of ' + f.n + ' spin starts: one more shine to confirm.';
    log('blChReadVeto', { n: r.ns[0], taps: BLX.taps.length, miss: f.miss, of: f.n }); show(); return true;
  }
  function blChLock(r, byRead) {
    if (!byRead && readVeto(r)) return;
    const fms = FR(), R = Rr(); BLX.cands = null; BLX.fails = 0; BLX.lockRead = byRead || null;
    const turn2 = BLX.ph === 't2';
    BLX.seeds = r.seeds; BLX.lk = { n0: r.ns[0] }; BLX.ph = 'lock'; BLX.lkLo = r.lo; BLX.lkTaps = BLX.taps.length; setAnchor(R);
    const lk = G.hcxBlooperLock(R, BLX.taps, r.seeds, fms, vlag()); lk.seeds = r.seeds; G.hcxSetLock('blooper', lk);
    BLX.msg = 'Locked: ' + (turn2 ? 'turn 2\'s' : 'the') + ' coin found the seed ' + r.ns[0] + ' steps after ' + (BLX.ch && BLX.ch.msg ? 'Blooper\'s message' : 'the Charge') + ' (' + BLX.taps.length + ' shines' + (byRead ? ' and ' + byRead.m + ' coin draws the phase read: the other ' + (byRead.places - 1) + ' place' + (byRead.places > 2 ? 's' : '') + ' disagree with it' : '') + ').'; log('blChLock', { n: r.ns[0], taps: BLX.taps.length, turn2, by: byRead ? 'read' : 'shines', m: byRead ? byRead.m : undefined, bound: byRead ? +byRead.bound.toPrecision(2) : undefined });
    rearmReader('locked'); show();
  }
  // ambiguous places: the coin's silence since the last shine rules some out (checked a few times a second)
  function blChQuiet(now) {
    const c = BLX.cands; if (!c || BLX.taps.length !== c.taps.length || BLX.taps[0] !== c.taps[0]) { BLX.cands = null; return; }
    if (BLX.qOff != null && BLX.qOff === BLX.taps[BLX.taps.length - 1]) return;     // hc16: the coin was hidden since the last shine: its silence says nothing
    const R = Rr(), el2 = (now - c.taps[c.taps.length - 1]) / FR(), keep = [], ns = [];
    c.r.seeds.forEach((s, i) => { if (blQuietOk(R, s, c.r.pattern, el2)) { keep.push(s); ns.push(c.r.ns[i]); } });
    if (keep.length === c.r.seeds.length) return;
    if (!keep.length) { BLX.fails = (BLX.fails || 0) + 1; if (BLX.fails >= BL_FAILS) return blChEnd('no fit', 'The coin\'s silence fit no place ' + BLX.fails + ' times in a row.'); BLX.msg = 'The coin\'s silence fit no place: reading again.'; restartTaps(); show(); return; }
    c.r = Object.assign({}, c.r, { seeds: keep, ns }); log('blChQuiet', { left: keep.length });
    if (keep.length === 1 && BLX.taps.length >= minTaps()) blChLock(c.r); else { BLX.msg = keep.length + ' place' + (keep.length > 1 ? 's' : '') + ' on the stream fit: waiting for more shines.'; show(); }
  }
  const oShine = G.hcxShine, oBack = G.hcxCoinBack, oStatus = G.hcxStatus, oFrame = G.hcxFrame;
  /* hc16 (12-09 15:34 console): the silence check kept running while the coin was hidden for the bounce (13 s) and "locked" a place
   * from that silence (1246), and Max mode beeped it: the coin hidden for 8+ frames since the last shine stops the silence check
   * until the next shine (a coin back after an action starts the read over anyway) */
  function coinSeen(t, present) {
    if (present !== false) { BLX.hid0 = null; return; }
    if (BLX.hid0 == null) BLX.hid0 = t; else if (t - BLX.hid0 > 8 * FR() && BLX.taps.length && BLX.qOff !== BLX.taps[BLX.taps.length - 1]) { BLX.qOff = BLX.taps[BLX.taps.length - 1]; log('blChQuietOff', { hidMs: Math.round(t - BLX.hid0) }); }
  }
  if (oFrame) G.hcxFrame = function (t, present) {
    if (chargeMode() && BLX.ch) coinSeen(t, present);
    if (chargeMode() && BLX.cands && (!BLX.qt || t - BLX.qt > 250)) { BLX.qt = t; blChQuiet(t); if (BLX.cands && !BLX.seeds) blChRead(t, 'tick'); }
    if (chargeMode() && BLX.ph === 't2' && BLX.ch && (!BLX.rq || t - BLX.rq > 1000)) { BLX.rq = t; if (nowMs() - BLX.ch.at > BL_T2_MAX_F * BLX.ch.rate) blChEnd('t2 late', 'Turn 2\'s coin was not found within ' + Math.round(BL_T2_MAX_F / 30) + ' s of the Charge: the Charge read is dropped.'); }
    if (chargeMode() && rearmOk() && (!BLX.ra || t - BLX.ra > 1000)) { BLX.ra = t; const c = core(), C = c ? c.CHG() : null; if (C && ['locked', 'nolock', 'failed'].includes(C.state) && (C.trig ? t - C.trig.t > 5000 : true)) rearmReader('watch'); }
    return oFrame.apply(this, arguments);
  };
  if (oShine) G.hcxShine = function (t) { if (chargeMode() && BLX.ch) return blChShine(t); return oShine.apply(this, arguments); };
  // the coin hidden: turn 2's pattern starts again (the Charge, the partner's and Blooper's turns: the Charge's seed stays); after a
  // lock it was an action (the bounce): the next turn's re-find starts from the lock's anchor with the wider window
  if (oBack) G.hcxCoinBack = function (ms) {
    if (chargeMode() && BLX.ch && (ms == null || ms >= 800)) {
      if (BLX.seeds || BLX.ph === 'next') {
        if (BLX.seeds) {     // v17 (12-12 12:48 console: the next bounce was planned with the Super Charge's first hit 4; it did 1, 1, ...): the
          // Charge is used up by the bounce, so the next one starts from the Boots' damage (a new Charge read sets it again)
          BLX.plus = []; const d = el('hc-dmg0'), v = blDmg0Now();
          if (d && +d.value !== v) { d.value = v; d.dispatchEvent(new Event('change')); log('blDmgAfterBounce', { dmg0: v }); } }
        if (BLX.seeds) { BLX.msg = 'Coin hidden ' + (ms == null ? '' : (ms / 1000).toFixed(1) + ' s ') + 'after the lock (the bounce or another action): the next turn\'s coin finds the seed again from the lock on (or use Charge again).'; log('blChNext', { ms: ms == null ? null : Math.round(ms), anchor: BLX.anchor ? BLX.anchor.n : null }); }
        if (BLX.anchor) BLX.anchor.hide = true; BLX.ph = BLX.anchor ? 'next' : 't2'; BLX.lk = null; G.hcxSetLock('blooper', null);
      }
      /* v32 (15:34 / 14:56 console: the spin-phase read's shine, the battle's first, came in ~650 ms late - just before the page's coin
       * back (which runs ~1 s after the coin is back) - and the coin back dropped it and counted its draw as silence, so the true place
       * was ruled out on the next shine): the shines tapped since the coin came back are kept */
      const now0 = nowMs(), keepT = BLX.taps.filter(x => x >= now0 - BL_BACK_KEEP_MS && x <= now0);
      const start = !!(BLX.startBack && BLX.anchor && BLX.anchor.msg); BLX.startBack = false;
      BLX.taps = []; BLX.seeds = null; BLX.cands = null; BLX.cph = null; BLX.visFrom = ms == null ? null : blVisFrom(now0, start); BLX.readFrom = BLX.visFrom; /* coinBack runs ~1 s after the coin is back */
      if (start && ms != null) log('blChStartSettle', { visFrom: Math.round(BLX.visFrom), ms: Math.round(ms) });
      if (keepT.length) { BLX.taps = keepT; BLX.readFrom = Math.min(BLX.readFrom != null ? BLX.readFrom : Infinity, keepT[0] - 2 * FR()); log('blChKeepBack', { taps: keepT.map(x => Math.round(x)), visFrom: BLX.visFrom != null ? Math.round(BLX.visFrom) : null }); }
    }
    return oBack.apply(this, arguments);
  };
  if (oStatus) G.hcxStatus = function () {
    const s = oStatus.apply(this, arguments); if (!chargeMode()) return s;
    const parts = s.split('<br>'), head = parts[0], rest = parts.slice(2).join('<br>'), c = core(), C = c ? c.CHG() : null;
    const coinMsg = (G.HCXL && G.HCXL.blMsg) || '';
    let m;
    if (!BLX.ch && BLX.after) m = BLX.msg + (G.HCX.blooper ? ' Coin-only lock: ' + coinMsg + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep.'
      : ' Next bounce turn: use Charge again (the page reads it), or stay on Mario\'s menu / the target screen with the coin in view: the coin alone finds the seed (~40 s). ' + coinMsg);
    else if (!BLX.ch) m = 'Charge read: on turn 1 use Mario\'s Charge (Jump, then Charge, hand on Mario) with the battle in view; the page reads its rays (a few seconds after them); turn 2\'s coin then finds the seed again (Blooper read: Coin only reads the coin alone, ~40 s). '
      + (C && C.prof && C.prof.id === 'bl' && C.state !== 'idle' ? 'Reader: ' + C.state + '. ' : '') + (BLX.msg || '');
    else if (!G.HCX.blooper && BLX.ph === 'next') m = BLX.msg + ' Stay on Mario\'s menu or the target screen with the coin in view: a few shines find it again.';
    else if (!G.HCX.blooper) m = BLX.msg + ' Do the partner\'s turn and let Blooper act; on turn 2 stay on Mario\'s menu with the coin in view: 2-6 shines find the seed again. Set Enemy HP left to Blooper\'s HP now (30 minus your partner\'s damage).';
    else m = BLX.msg + ' Go to the Power Bounce target screen and press Plan &amp; beep (or Space); press A on the last beep. First-hit damage ' + (el('hc-dmg0') ? el('hc-dmg0').value : 3) + ' (' + (G.hcBoots ? G.hcBoots() : 'normal') + ' Boots + ' + (BLX.chg === 'charge' ? 'Charge 2' : 'Super Charge 3') + ').';
    return head + '<br>' + m + cphText() + (rest ? '<br>' + rest : '');
  };
  /* v32: the coin spin-phase read on the status line ("coin: phase locked - 12 draws read, ...") */
  function cphText() {
    const C = cphNow(), on = !!(C && C.locked), X = BLX.cph;
    if (BLX.seeds && BLX.lockRead) return ' <small>coin: phase locked - locked by the spin read (' + BLX.lockRead.m + ' draws read)</small>';
    if (!on) return BLX.ch ? ' <small>coin: spin read not locked (the shines alone)</small>' : '';
    if (!X) return ' <small>coin: phase locked</small>';
    const o = X.others || [], far = o.filter(x => x >= BL_CPH_GAP).length;
    return ' <small>coin: phase locked - ' + X.reads + ' spin start' + (X.reads === 1 ? '' : 's') + ' read (' + X.m + ' sure draws)' + (X.places > 1 ? '; ' + far + ' of ' + (X.places - 1) + ' other place' + (X.places > 2 ? 's' : '') + ' ruled unlikely' : '') + (X.ok ? '' : '; waiting for shines to confirm') + '</small>';
  }
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const dm = el('hc-dm'); if (!dm) return setTimeout(wire, 300);
    if (!el('hc-blmode')) {
      const lab = document.createElement('label'); lab.className = 'f'; lab.appendChild(document.createTextNode('Blooper read'));
      const sel = document.createElement('select'); sel.id = 'hc-blmode';
      for (const [v, txt] of [['charge', 'Charge read (fast)'], ['coin', 'Coin only (~40 s)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      sel.value = BLX.mode; lab.appendChild(sel); dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      sel.addEventListener('change', () => { BLX.mode = sel.value; LS('mode', sel.value); resetCh(''); G.hcxSetLock('blooper', null); show(); });
    }
    if (!el('hc-blchg')) {     // which Charge the runner uses on turn 1: its burst and its damage bonus differ
      const lab = document.createElement('label'); lab.className = 'f'; lab.appendChild(document.createTextNode('Charge used'));
      const sel = document.createElement('select'); sel.id = 'hc-blchg';
      for (const [v, txt] of [['super', 'Super Charge (4 FP, +3)'], ['charge', 'Charge (1 FP, +2)']]) { const o = document.createElement('option'); o.value = v; o.textContent = txt; sel.appendChild(o); }
      sel.value = BLX.chg; lab.appendChild(sel); dm.parentNode.parentNode.insertBefore(lab, dm.parentNode);
      sel.addEventListener('change', () => { BLX.chg = sel.value; LS('chg3', sel.value); if (G.__hcStratSetDmg) G.__hcStratSetDmg(); resetCh(''); G.hcxSetLock('blooper', null); show(); });
    }
    const rs = el('hc-reset'); if (rs) rs.addEventListener('click', () => { BLX.plus = []; resetCh('Reset.'); });
    const bs = el('hc-boss'); if (bs) bs.addEventListener('change', () => { BLX.plus = []; resetCh(''); });
    if (!el('hc-blatt')) {     // v17: what Blooper did on its turn (one tap; keys I / B)
      const box = document.createElement('div'); box.id = 'hc-blatt'; box.className = 'row'; box.style.cssText = 'gap:8px; flex-wrap:wrap; align-items:center; margin-top:6px';
      box.innerHTML = '<span class="note" style="font-weight:bold" title="Logged for later analysis: the attack cannot narrow the seed with what the page sees (high_caps/README.md, v17)">Blooper attacked with (log only):</span><button type="button" id="hc-blatt-ink" title="Key I">Ink (I)</button><button type="button" id="hc-blatt-slam" title="Key B">Body slam (B)</button><span class="note" id="hc-blatt-msg"></span>';
      const st = el('hc-status'); if (st) st.parentNode.insertBefore(box, st);
      el('hc-blatt-ink').addEventListener('click', () => blObserve('ink')); el('hc-blatt-slam').addEventListener('click', () => blObserve('slam'));
      document.addEventListener('keydown', e => { if (bossNow() !== 'blooper' || /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || '') || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'i' || e.key === 'I') blObserve('ink'); else if (e.key === 'b' || e.key === 'B') blObserve('slam'); });
      setInterval(() => { box.hidden = bossNow() !== 'blooper'; const m = el('hc-blatt-msg'); if (m && m.textContent !== (BLX.attMsg || '')) m.textContent = BLX.attMsg || ''; }, 300);
    }
  }, 0);
  /* v17: Blooper's attack (the runner: "blooper has 2 attacks, ink, and body slam. that can pinpoint the seed down further").
   * Decomp (pmret/papermario src/battle/area/tik2/actor/blooper.c EVS_TakeTurn; JP ROM 0x61357C has the same script: GetStatusFlags,
   * IfNotFlag SHRINK, Call RandInt(100, LVar0), IfLt(LVar0, 50) ExecWait SpinDrop, Else ExecWait InkBlast): ONE draw at the start of its
   * turn, rand_int(100) = rand_int_internal(1009) / 10 (src/43F0.c: the new seed / floor(0xFFFFFFFF / 1010), redrawn if >= 1010), body
   * slam (SpinDrop) when < 50 - the new seed below 500 * 4252403 = 2126201500, 49.5% - else ink (InkBlast). Shrunk: always body slam.
   * No other draw in TakeTurn before it; the attacks' own draws (ink effect, the hit's stars) come after it.
   * What it can tell the page: the attack is one bit about the stream place c of that draw. c is the place at Blooper's turn start, which
   * the page does not see to the frame (it follows the partner's turn, the runner's menu time); every place c in the window it could
   * be in gives ink or body slam about half the time, so a turn-2 place survives unless no place in its window fits - with a window of
   * W places a wrong place is ruled out with chance 0.5^W. blAttackFilter applies it exactly (it never rules out the true place), and
   * the page logs each observation with the places that fit, so the windows can be narrowed from real runs later. */
  const BL_SLAM_MAX = 500 * Math.floor(0xFFFFFFFF / 1010), BL_REJ = 1010 * Math.floor(0xFFFFFFFF / 1010);
  const blAttackAt = s => { s = s >>> 0; if (s >= BL_REJ) return null; return s < BL_SLAM_MAX ? 'slam' : 'ink'; };     // s = the seed after the draw
  /* the window of places for the choice draw: after the rays (114) and the popup / partner's turn (>= 90 frames: steps), and before the
   * candidate's place by at least the attack's own frames (>= 40), and not after the observation's frame (+ its coin draws, 40 spare) */
  const BL_C_LO = 114 + 90, BL_C_GAP = 40;
  function blAttackWindow(n, Fobs) { const hi = Fobs != null ? Math.min(n - BL_C_GAP, Fobs + Math.ceil(Fobs / 24) + 114 + 40) : n - BL_C_GAP; return [BL_C_LO, hi]; }
  function blAttackFits(seed0, n, kind, Fobs) {
    const [lo, hi] = blAttackWindow(n, Fobs); if (hi < lo) return { ok: true, w: 0 };     // no room to say anything: kept
    let s = seed0 >>> 0; for (let i = 0; i <= lo; i++) s = (Math.imul(s, 0x5D588B65) + 1) >>> 0;
    let fit = 0; for (let p = lo; p <= hi; p++) { if (blAttackAt(s) === kind) fit++; s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; }
    return { ok: fit > 0, w: hi - lo + 1, fit };
  }
  // the turn-2 places ns (and seeds) that the attack leaves; all ruled out -> the observation is ignored (contra)
  function blAttackFilter(seed0, ns, seeds, kind, Fobs) {
    const keep = [], keepS = []; ns.forEach((n, i) => { if (blAttackFits(seed0, n, kind, Fobs).ok) { keep.push(n); keepS.push(seeds[i]); } });
    if (!keep.length) return { ns, seeds, removed: 0, contra: true };
    return { ns: keep, seeds: keepS, removed: ns.length - keep.length, contra: false };
  }
  function blObserve(kind, t) {
    const ch = BLX.ch; t = t != null ? t : nowMs();
    const rec = { kind, at: Math.round(t) }; BLX.attacks = (BLX.attacks || []).concat([rec]).slice(-6);
    if (!ch) { log('blAttack', { kind, ph: null, note: 'no Charge read' }); BLX.attMsg = 'Blooper used ' + (kind === 'ink' ? 'ink' : 'body slam') + ': logged (no Charge read held).'; show(); return rec; }
    const Fobs = frameOf(ch, t); let before = null, after = null, contra = false;
    if (BLX.cands && BLX.cands.r) { const r = BLX.cands.r, f = blAttackFilter(ch.seed, r.ns, r.seeds, kind, Fobs); before = r.ns.length; after = f.ns.length; contra = f.contra;
      if (!f.contra && f.removed) BLX.cands.r = Object.assign({}, r, { ns: f.ns, seeds: f.seeds }); }
    else if (BLX.seeds && BLX.lk) { const ok = blAttackFits(ch.seed, BLX.lk.n0, kind, Fobs).ok; before = 1; after = ok ? 1 : 0; contra = !ok; }
    BLX.attMsg = 'Blooper used ' + (kind === 'ink' ? 'ink' : 'body slam') + ': logged. ' + (before == null ? '' : contra ? 'It fits none of the ' + before + ' place' + (before > 1 ? 's' : '') + ' held - ignored (kept them all).' : before === after ? 'It does not narrow the seed (the attack\'s draw is only known to ~100 places).' : (before - after) + ' of ' + before + ' place' + (before > 1 ? 's' : '') + ' ruled out, ' + after + ' left.');
    rec.F = Fobs; rec.before = before; rec.after = after; rec.contra = contra;
    log('blAttack', { kind, F: Fobs, ph: BLX.ph, before, after, contra, n: BLX.lk ? BLX.lk.n0 : null }); show(); return rec;
  }
  G.__blCharge = { BL_START_SETTLE_MS, blVisFrom, blCphFit, blCphPick, blCphStarts, BL_BACK_KEEP_MS, blKeepThroughGap, blDmg0Now, blAttackAt, blAttackFits, blAttackFilter, blAttackWindow, blObserve, BL_SLAM_MAX, BL_CAP, blChargeResync, blQuietOk, blWindow, tapPlace, resetCh, BL_WIN, BL_NEXT, BL_NEXT_HIDE, BL_FAILS, BL_STALE_F, BL_T2_MAX_F, BL_CHG_PLUS, BL_SUPER_PLUS };
})(typeof window !== 'undefined' ? window : globalThis);
