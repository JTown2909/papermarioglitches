//@ ChargeTime v275 (v303: the entry roll on phase 1's carry, entryWeigh): the carries from a shaking line's seed to the fight's first menu (ports of rngtool/shake_map: carry_fb1.py,
//@ quickprint.py, print_watch.py, carry_nc.py, carry_dup.py). Pure: node (module.exports) and the page (window.SHKC).
/* The state at the first menu is the Charge Timer's own format (pmrng_core.js): the seed before the menu frame's draws and the next
 * status-bar coin draw, in ticks from the menu frame. Every carry also counts the LCG steps it took, so the page knows where each
 * menu state lies on the stream from the read (the T1 Charge's narrowed window, chgSolve). */
(function (G) {
  'use strict';
  const MUL = 0x5D588B65, MSK = 0xFFFFFFFF;
  let ST = 0;     // steps counted by the carries
  const adv = s => { ST++; return (Math.imul(s, MUL) + 1) >>> 0; };
  function rint(s, mx) {
    if (mx === 1) { const r = ri(s, 1000); return [r[0], r[1] >= 501 ? 1 : 0]; }
    if (mx === 100) { const r = ri(s, 1009); return [r[0], Math.floor(r[1] / 10)]; }
    return ri(s, mx);
  }
  function ri(s, mx) { const d = Math.floor(MSK / (mx + 1)) || 1; for (;;) { s = adv(s); const v = Math.floor(s / d); if (v <= mx) return [s, v]; } }
  const hexb = h => { const a = []; for (let i = 0; i < h.length; i += 2) a.push(parseInt(h.substr(i, 2), 16)); return a; };

  /* ---------- the printer (quickprint.py: msg.c PRINTING / WAITING / SCROLLING, msg_copy_to_print_buffer) ---------- */
  const FUNC_ARGS = { 0x00: 1, 0x01: 1, 0x02: 1, 0x05: 1, 0x0B: 1, 0x0C: 1, 0x0D: 2, 0x0F: 2, 0x10: 2, 0x11: 1, 0x12: 1, 0x13: 1, 0x14: 1, 0x15: 1, 0x16: 3, 0x17: 2, 0x18: 7, 0x19: 1, 0x1A: 3, 0x1B: 2, 0x1C: 1, 0x1D: 1, 0x1E: 1, 0x1F: 1, 0x20: 1, 0x21: 1, 0x28: 1, 0x29: 1, 0x2A: 1, 0x2C: 8, 0x2E: 1, 0x2F: 1 };
  const FX_ARG = { 0x03: 1, 0x05: 1, 0x07: 1 }, WAITING = 5, PRINTING = 4, SCROLLING = 6, DONE = 0;
  function Printer(b) { Object.assign(this, { b, p: 0, ws: PRINTING, quick: false, f4: false, delay: 0, pdt: 1, cpc: 1, lc: 0, cur: 0, nxt: 0, shake: false, nshake: 0, size: 1 }); }
  Printer.prototype.copy = function (arg1) {
    const b = this.b; let n = 0, df = 0;
    for (;;) {
      const c = b[this.p++];
      if (c === 0xF0) this.lc += this.size;
      else if (c === 0xF1) { this.ws = WAITING; df |= 1; this.quick = false; }
      else if (c === 0xF2) { this.delay = b[this.p++]; df |= 1; }
      else if (c >= 0xF3 && c <= 0xF9) { /* */ }
      else if (c === 0xFA) arg1--;
      else if (c === 0xFB) { if (this.lc) { this.ws = SCROLLING; this.nxt = this.cur + 16 * this.lc; df |= 1; } this.lc = 0; }
      else if (c === 0xFC) { const st = b[this.p++]; if (st === 5 || st === 0x0C) this.p += 4; else if (st === 8 || st === 9) this.p += 1; }
      else if (c === 0xFD) { this.ws = DONE; break; }
      else if (c === 0xFF) {
        const f = b[this.p++];
        if (f === 0x26) { const fx = b[this.p++]; if (fx === 0) this.shake = true; this.p += FX_ARG[fx] || 0; }
        else if (f === 0x27) { const fx = b[this.p++]; if (fx === 0) this.shake = false; }
        else if (f === 0x09) df |= 2; else if (f === 0x0A) df &= ~2;
        else if (f === 0x0F) { this.pdt = b[this.p]; this.cpc = b[this.p + 1]; this.p += 2; }
        else if (f === 0x0D) { this.size = 1; this.p += 2; } else if (f === 0x0E) this.size = 1;
        else if (f === 0x24 || f === 0x25) { /* */ } else this.p += FUNC_ARGS[f] || 0;
      } else { arg1--; n++; if (this.shake) this.nshake++; }
      if (!(df & 6) && arg1 <= 0) { df |= 1; this.delay = this.pdt; }
      if (!(df & 1)) continue;
      break;
    }
    return n;
  };
  Printer.prototype.tick = function (aPr, aHeld, bHeld) {
    let cond = false, n = 0;
    if (this.ws === WAITING && (aPr || bHeld)) { this.ws = PRINTING; this.delay = 0; this.f4 = true; if (aPr) cond = true; else if (this.b[this.p] !== 0xFD) this.quick = true; }
    if (this.f4 && !aHeld) this.f4 = false;
    if (this.ws === PRINTING) {
      if ((aPr || bHeld) && !cond) this.quick = true;
      let k = this.cpc; if (this.quick) { k = 12; this.delay = 0; } else if (!this.f4 && aHeld) { k = 6; this.delay = 0; }
      if (this.delay === 0) n = this.copy(k); else { this.delay--; if (this.delay === 0) n = this.copy(k); }
    } else if (this.ws === SCROLLING) {
      if (aPr || bHeld) this.quick = true;
      this.cur += 6; if (this.quick || (!this.f4 && aHeld)) this.cur += 6;
      if (this.cur >= this.nxt) { this.ws = PRINTING; this.cur = this.nxt; this.f4 = true; this.delay = this.b[this.p] === 0xF1 ? 0 : 5; }
    }
    return n;
  };
  // inp(t) -> [aPressed, aHeld, bHeld] -> { t: { print, shake, ws, quick, held6, cur } }
  function sim(b, start, inp, T) {
    const pr = new Printer(b), out = {};
    for (let t = start; t < start + T; t++) { const [ap, ah, bh] = inp(t), n = pr.tick(ap, ah, bh); out[t] = { print: n, shake: pr.nshake, ws: pr.ws, quick: pr.quick, held6: !pr.quick && n === 6, cur: pr.cur }; if (pr.ws === DONE) break; }
    return out;
  }

  /* ---------- print_watch.py: the printing from the capture (ink = dark pixels in the bubble; GLYPH dark px a glyph at full res) ----------
   * ink: { frame: [ink, open] } -> [[tick, 'fast' | 'advance']] (frame k shows tick k - 1's printing) */
  function events(ink, glyph) {
    glyph = glyph || 270; const ks = Object.keys(ink).map(Number).sort((a, b) => a - b), ev = []; let fastPrev = false, falling = false;
    for (let i = 1; i < ks.length; i++) {
      const a = ks[i - 1], b = ks[i], [ia, oa] = ink[a], [ib, ob] = ink[b];
      if (oa && !ob) { ev.push([b - 1, 'advance']); fastPrev = false; continue; }
      if (!ob) continue;
      if (ob && !oa) { const nx = ks.slice(i, i + 3).filter(c => ink[c][1]).map(c => ink[c][0]); const fast = nx.length >= 2 && nx[1] - nx[0] > 2.5 * glyph; if (fast) ev.push([b - 1, 'fast']); fastPrev = fast; falling = false; continue; }
      const d = ib - ia, fast = d > 2.5 * glyph;
      if (fast && !fastPrev) ev.push([b - 1, 'fast']);
      fastPrev = fast;
      if (d < -2 * glyph && !falling) { ev.push([b - 2, 'advance']); falling = true; fastPrev = false; }
      if (d >= 0) falling = false;
    }
    const seen = new Set(); return ev.filter(e => { const k = e[0] + e[1]; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1));
  }
  // an advance followed within 12 ticks by fast printing = B held; else an A press -> { tick: [aPr, aHeld, bHeld] }
  function toInputs(ev) {
    const P = {};
    ev.forEach(([t, k], i) => { if (k === 'fast') { if (!P[t]) P[t] = [true, true, false]; } else { const n = ev[i + 1]; P[t] = n && n[1] === 'fast' && n[0] - t <= 12 ? [false, false, true] : [true, true, false]; } });
    return P;
  }
  // print_watch.refine without the scroll check: which press during a scroll makes the next page print fast on the tick seen
  function refine(P, ev, mb, start) {
    P = Object.assign({}, P);
    ev.forEach(([a, k], i) => {
      if (k !== 'advance' || i + 1 >= ev.length || ev[i + 1][1] !== 'fast' || ev[i + 1][0] - a > 12) return;
      const want = ev[i + 1][0], opts = [{ [a]: [false, false, true] }, { [a]: [true, true, false] }];
      for (let j = 1; j < 9; j++) opts.push({ [a]: [true, true, false], [a + j]: [true, true, false] });
      for (const o of opts) {
        const Q = {}; for (const t in P) if (!(+t >= a && +t <= want)) Q[t] = P[t]; Object.assign(Q, o); Q[want] = P[want] || [true, true, false];
        const out = sim(mb, start, t => Q[t] || [false, false, false], 600);
        const ft = Object.keys(out).map(Number).sort((x, y) => x - y).find(t => t > a && out[t].print > 1);
        if (ft === want) { if (o !== opts[0] && !(want in o)) delete Q[want]; P = Q; break; }
      }
    });
    return P;
  }

  /* ---------- Final Bowser phase 1 (carry_fb1.py) ---------- */
  // per-tick shake draws (2 a printed shaking glyph) and speech blips from the printer: page 1 + 2 of 0082 from tick -1, 0083 at A2 + 108
  function printingFb1(D, inp, A1, A2) {
    const m1 = hexb(D.msg['130082']), m2 = hexb(D.msg['130083']), s1 = sim(m1, -1, inp, 3000), s2 = sim(m2, A2 + 108, inp, 3000), speech = {}, shake = {};
    for (const o of [s1, s2]) for (const t in o) if (o[t].print) speech[t] = o[t].print;
    for (let t = 0; t < A1 + 8; t++) {
      if (t <= A1) shake[t] = s1[t - 1] ? 2 * s1[t - 1].shake : 0;
      else if (s1[t - 1] && s1[A1] && s1[t - 1].cur - s1[A1].cur < 15) shake[t] = 2 * s1[A1].shake;
    }
    return { shake, speech };
  }
  /* s: seed before tick t0's shake block; nc: next coin tick; p5 / p30 the arena lightning phases; A1, A2, A3 the advances; TM the menu
   * tick -> [seed before the menu tick, next coin relative to TM, steps] */
  /* v303: r[3] = Mario's battle-entry roll (EVS_MarioEnterStage RandInt(100), the first battle draw: the spec's evt_RandInt on TM - 43,
   * [roll, bolt, bolt, step]; console 12-13 09:48: 12 = he tripped); -1 when the carry starts after it */
  function carryFb1(spec, s, nc, p5, p30, A1, A2, A3, TM, shake, speech, t0) {
    ST = 0; const bt = spec.battle; let roll = -1;
    for (let t = t0; t < TM; t++) {
      for (let i = shake[t] || 0; i > 0; i--) s = rint(s, 10000)[0];
      if (t < TM + spec.cut) { if (t % 30 === p30) { s = rint(s, 359)[0]; s = rint(s, 7)[0]; s = rint(s, 359)[0]; } else if (t % 5 === p5) s = rint(s, 359)[0]; }
      for (const x of bt[String(t - TM)] || []) { const r = rint(s, x[1]); s = r[0]; if (roll < 0 && x[0] === 'evt_RandInt' && x[1] === 100) roll = r[1]; }
      for (let i = speech[t] || 0; i > 0; i--) s = rint(s, 15)[0];
      if (t === nc) { const r = rint(s, 100); s = r[0]; nc = t + (r[1] >= 70 ? 48 : 24); }
      s = rint(s, 1)[0];
    }
    return [s, nc - TM, ST, roll];
  }
  /* the lightning phases and the next coin tick that take the read's seeds from chain frame to chain frame: ticks[j] (from R) and seeds[j]
   * (before each tick's shake block) -> [[p5, p30, nc0]] */
  function phasesFb1(ticks, seeds, shake, speech) {
    const out = [], t0 = ticks[0], tl = ticks[ticks.length - 1];
    for (let p5 = 0; p5 < 5; p5++) for (let p30 = p5; p30 < 30; p30 += 5) for (let nc0 = t0; nc0 < t0 + 48; nc0++) {
      let x = seeds[0] >>> 0, nc = nc0, ok = true, j = 1;
      for (let t = t0; t < tl && ok; t++) {
        for (let i = shake[t] || 0; i > 0; i--) x = rint(x, 10000)[0];
        if (t % 30 === p30) { x = rint(x, 359)[0]; x = rint(x, 7)[0]; x = rint(x, 359)[0]; } else if (t % 5 === p5) x = rint(x, 359)[0];
        for (let i = speech[t] || 0; i > 0; i--) x = rint(x, 15)[0];
        if (t === nc) { const r = rint(x, 100); x = r[0]; nc = t + (r[1] >= 70 ? 48 : 24); }
        x = rint(x, 1)[0];
        if (j < ticks.length && t + 1 === ticks[j]) { if (x !== seeds[j] >>> 0) ok = false; j++; }
      }
      if (ok) out.push([p5, p30, nc0]);
    }
    return out;
  }

  /* ---------- Jr. Troopa (carry_nc.py): q = LCG advances other than the coin, k = ticks, per frame from R ---------- */
  function framesNc(spec, M) {
    const out = []; for (let f = 0; f < spec.G; f++) out.push([spec.q[f], spec.k[f]]);
    const L = spec.tail_q.length; for (let f = spec.G; f < M; f++) { const o = f - M; out.push(o >= -L ? [spec.tail_q[o + L], spec.tail_k[o + L]] : [1, 1]); }
    return out;
  }
  // s: seed before frame F0's draws; nc: tick (from R) of the next coin -> [seed before the menu frame, next coin from the menu, steps]
  function carryNc(spec, s, nc, M, F0) {
    ST = 0; const fr = framesNc(spec, M); let T = 0; for (let f = 0; f < F0; f++) T += fr[f][1];
    for (let f = F0; f < M; f++) { const [q, k] = fr[f];
      for (let i = 0; i < q - k; i++) s = adv(s);
      for (let j = 0; j < k; j++) { if (T + j === nc) { const r = rint(s, 100); s = r[0]; nc = T + j + (r[1] >= 70 ? 48 : 24); } s = rint(s, 1)[0]; }
      if (k === 0 && T === nc) { const r = rint(s, 100); s = r[0]; nc = T + (r[1] >= 70 ? 48 : 24); }
      T += k; }
    return [s, nc - T, ST];
  }

  /* ---------- Duplighosts (carry_dup.py) ---------- */
  const TORCH = 12, OV0 = 21, OV1 = 5, OV2 = 41, OV3 = 2;
  const enabled = (f, H, Gm) => (OV0 <= f && f < H + OV1) || (H + OV2 <= f && f < Gm + OV3);
  // v286: the earliest third hammer hit the frames allow: after the line's own frames (the last r_q / r_k entry that is not an idle 1 / 1)
  function hLoDup(spec) { let i = spec.r_q.length; while (i > 0 && spec.r_q[i - 1] === 1 && spec.r_k[i - 1] === 1) i--; return i + 1; }
  function carryDup(spec, s, nc, H, M, TP, F0, c0, lv) {
    ST = 0; const Gm = H + spec.GH, ld = spec.loads[String(M - Gm)]; if (!ld || !ld[lv || 0]) return null; const [lq, lk] = ld[lv || 0];
    let T = 0, c = c0 || 0;
    // v286 (console 12-13 11:30: the third hammer hit came ~29 frames after the line, before the renders' earliest, Hmin 40: no state): the
    // frames before H are the line's (r_q) and then idle; from H the hammer's, whatever H
    const fq = f => (f < H ? (f < spec.r_q.length ? [spec.r_q[f], spec.r_k[f]] : [1, 1]) : f < Gm ? [spec.h_q[f - H], spec.h_k[f - H]] : [lq[f - Gm], lk[f - Gm]]);
    for (let f = 0; f < F0; f++) T += fq(f)[1];
    for (let f = F0; f < M; f++) {
      const [q, k] = fq(f); let torch = false;
      if (enabled(f, H, Gm)) { c++; torch = c >= TP && (c - TP) % 50 === 0; }
      for (let i = 0; i < q - k; i++) s = adv(s);
      for (let j = 0; j < k; j++) {
        if (T + j === nc) { const r = rint(s, 100); s = r[0]; nc = T + j + (r[1] >= 70 ? 48 : 24); }
        if (torch && j === 0) for (let i = 0; i < TORCH; i++) s = adv(s);
        if (j < q) s = rint(s, 1)[0];
      }
      if (k === 0 && T === nc) { const r = rint(s, 100); s = r[0]; nc = T + (r[1] >= 70 ? 48 : 24); }
      T += k;
    }
    return [s, nc - T, ST];
  }

  /* ---------- the menu: coin + step a frame (the Jr. Troopa and Duplighost menus; pmrng_core frameEv with no events) ----------
   * a menu state (seed before frame 0's draws, next coin nc) -> the frames of its next n coin draws and whether each shines */
  function menuCoins(s, nc, n) {
    const out = []; let f = 0; s >>>= 0;
    while (out.length < n) { for (; f < nc; f++) s = rint(s, 1)[0]; const r = rint(s, 100); s = r[0]; out.push([f, r[1] >= 70]); nc = f + (r[1] >= 70 ? 48 : 24); s = rint(s, 1)[0]; f++; }
    return out;
  }
  /* ---------- v303: Mario's battle entry against the carried states (each with its roll, carryFb1 r[3]) ----------
   * ea: the entry read off the battle's fade (shared/entry_anim.js: { cls, conf }) or null; dx / ncc: Mario's shift at the T1 Charge
   * (CHG.info.mario, capture px, and its NCC): the hop leaves him ~17 px right of home until his first move (5.56 world units, emulator),
   * a run or a trip at 0. Soft: a state whose roll's class the read says against is weighed x max(FLOOR, 1 - conf), one the shift says
   * against x (1 - DXC) (v304: a read under PRUNE (0.9) at most down to KEEP: it orders, it never cuts on its own); kept: weight >= KEEP x the heaviest, so the set is never emptied and two cues that disagree keep both classes.
   * Neither cue (or no state with a roll): every state kept, on = false. -> { on, hop, keep, drop, w, by, keptBy, rolls } */
  const ENT = { FLOOR: 0.02, KEEP: 0.25, PRUNE: 0.9, DXC: 0.9, HOP: [10, 24], RUN: 5, NCC: 0.6 };
  const entryCls = v => (v > 50 ? 'run' : v > 20 ? 'hop' : 'trip');
  function entryHop(dx, ncc) { if (dx == null || !(ncc >= ENT.NCC)) return null; return dx >= ENT.HOP[0] && dx <= ENT.HOP[1] ? true : Math.abs(dx) <= ENT.RUN ? false : null; }
  function entryWeigh(S, ea, dx, ncc) {
    const hop = entryHop(dx, ncc), on = (!!ea || hop != null) && S.some(c => c.roll != null && c.roll >= 0);
    const W = S.map(c => { if (!on || c.roll == null || c.roll < 0) return 1; const k = entryCls(c.roll); let w = 1;
      if (ea && ea.cls !== k) w *= Math.max(ea.conf >= ENT.PRUNE ? ENT.FLOOR : ENT.KEEP, 1 - ea.conf);     // (v304: a read under ENT.PRUNE weighs, never cuts)
      if ((hop === true && k !== 'hop') || (hop === false && k === 'hop')) w *= 1 - ENT.DXC;
      return w; });
    const has = c => c.roll != null && c.roll >= 0, mx = Math.max(0, ...W.filter((w, i) => has(S[i]))), keep = [], drop = [], by = {}, keptBy = {}, rolls = {};
    S.forEach((c, i) => { const k = has(c) ? entryCls(c.roll) : '-', kept = !has(c) || W[i] >= ENT.KEEP * mx;     /* (a state without a roll: kept, and out of the heaviest) */ (kept ? keep : drop).push(c); by[k] = (by[k] || 0) + 1; if (kept) { keptBy[k] = (keptBy[k] || 0) + 1; rolls[c.roll] = (rolls[c.roll] || 0) + 1; } });
    return { on, hop, keep, drop, w: W, by, keptBy, rolls };
  }
  /* v304 (console 12-17: the Duplighost carry still running at the T1 Charge on 3 of 3 runs, 8.5 s from the bar on 17:15): carryDup's jobs
   * as a tree, exactly the same results. For one packing, seed, sparkle phase TP and next coin nc0, the frames before the third hammer hit H
   * do not depend on H (the line's frames, then idle; the torch counter runs from OV0 whatever H), and the hammer's frames H .. Gm do not
   * depend on M / the load: each frame is stepped once for all the jobs that share it.
   * dupUnit(spec, s, nc0, TP, F0, MD, hLo) -> [{ s, nc, st, M, H, lv }] for every (M, d = M - Gm) in MD ([[M, d], ...]) with H >= hLo and every
   * load variant: carryDup(spec, s, nc0, H, M, TP, F0, 0, lv) for each */
  function dupUnit(spec, s0, nc0, TP, F0, MD, hLo) {
    const MUL_ = MUL; let s = s0 >>> 0, nc = nc0, T = 0, c = 0, st = 0;
    const a1 = x => { st++; return (Math.imul(x, MUL_) + 1) >>> 0; };
    const d1 = Math.floor(MSK / 1001), r1 = x => { for (;;) { x = a1(x); if (Math.floor(x / d1) <= 1000) return x; } };     // rint(x, 1): ri(x, 1000)
    const d100 = Math.floor(MSK / 1010), r100 = x => { for (;;) { x = a1(x); const v = Math.floor(x / d100); if (v <= 1009) return [x, Math.floor(v / 10)]; } };
    const step = (f, q, k, en) => {     // one frame of carryDup's loop on the running state (s, nc, T, c, st)
      let torch = false; if (en) { c++; torch = c >= TP && (c - TP) % 50 === 0; }
      for (let i = 0; i < q - k; i++) s = a1(s);
      for (let j = 0; j < k; j++) {
        if (T + j === nc) { const r = r100(s); s = r[0]; nc = T + j + (r[1] >= 70 ? 48 : 24); }
        if (torch && j === 0) for (let i = 0; i < TORCH; i++) s = a1(s);
        if (j < q) s = r1(s);
      }
      if (k === 0 && T === nc) { const r = r100(s); s = r[0]; nc = T + (r[1] >= 70 ? 48 : 24); }
      T += k;
    };
    const pre = f => (f < spec.r_q.length ? [spec.r_q[f], spec.r_k[f]] : [1, 1]);
    const byH = new Map(); for (const [M, d] of MD) { const ld = spec.loads[String(d)]; if (!ld) continue; const H = M - spec.GH - d; if (H < hLo || H <= F0) continue; if (!byH.has(H)) byH.set(H, []); byH.get(H).push([M, d]); }
    const Hs = [...byH.keys()].sort((a, b) => a - b), out = [];
    for (let f = 0; f < F0; f++) T += pre(f)[1];
    let f = F0;
    for (const H of Hs) {
      for (; f < H; f++) { const [q, k] = pre(f); step(f, q, k, OV0 <= f); }     // (f < H: enabled iff f >= OV0)
      const sv = [s, nc, T, c, st], Gm = H + spec.GH;
      for (let g = H; g < Gm; g++) step(g, spec.h_q[g - H], spec.h_k[g - H], enabled(g, H, Gm));
      const sg = [s, nc, T, c, st];
      for (const [M, d] of byH.get(H)) { const ld = spec.loads[String(d)];
        for (let lv = 0; lv < ld.length; lv++) { const [lq, lk] = ld[lv]; [s, nc, T, c, st] = sg;
          for (let g = Gm; g < M; g++) step(g, lq[g - Gm], lk[g - Gm], enabled(g, H, Gm));
          out.push({ s, nc: nc - T, st, M, H, lv }); } }
      [s, nc, T, c, st] = sv;
    }
    return out;
  }
  const API = { dupUnit, rint, sim, events, toInputs, refine, printingFb1, carryFb1, phasesFb1, carryNc, carryDup, hLoDup, menuCoins, framesNc, enabled, hexb, ENT, entryCls, entryHop, entryWeigh };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.SHKC = API;
})(typeof window !== 'undefined' ? window : globalThis);
