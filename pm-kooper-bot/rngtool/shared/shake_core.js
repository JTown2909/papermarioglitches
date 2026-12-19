//@ ChargeTime v275: the shaking-line reader, generalised from High Caps' Blooper reader (high_caps/bl_msg.js) to N glyphs, partial
//@ frames (printing / a closing bubble) and unknown draws between frames. Pure: node (module.exports) and the page (window.SHK).
/* Each shaking glyph draws rand_int(10000) % 2 for x, then y, every frame it is drawn (msg_draw.c), glyphs in print order; the shake
 * moves it 0 / +1 game px (~3 capture px at 1280x720). README "Every RNG text shake in the game", rngtool/shake_map.
 *  1. the picture: the line's region is sampled at 1 sample a capture px with PAD px around it; detect() finds the line against its
 *     template (the layout's reference frame), presence() scores each glyph against its template patch (drawn or not);
 *  2. measure(): every frame's glyph shifts against the reference frame (the frame of this read with the most glyphs), in game px;
 *  3. bits(): per glyph axis seen at both positions over the read, the lower one is bit 0 -> absolute bits; an axis seen at one
 *     position only gives "equal to the reference's bit" (pairs);
 *  4. the search: the anchor frame's absolute bits (the frame with the most) -> kernel constraints over all 2^32 seeds (the Blooper reader's
 *     WebAssembly kernel, shared/shake_kernel), each hit followed frame to frame over the unknown draws between frames (gaps) by
 *     verify(): every frame's absolute bits and pairs must hold. -> { s: seed before each chain frame's first shake draw, gaps } */
(function SHKCORE(G) {
  'use strict';
  const MUL = 0x5D588B65, MSK = 0xFFFFFFFF;
  const adv = s => (Math.imul(s, MUL) + 1) >>> 0;
  const INV = (() => { let x = MUL; for (let i = 0; i < 5; i++) x = Math.imul(x, (2 - Math.imul(MUL, x)) >>> 0) >>> 0; return x; })();
  const back = s => Math.imul((s - 1) >>> 0, INV) >>> 0;
  function rint(s, mx) {     // rand_int (src/43F0.c): [s after, value]
    mx = Math.abs(mx); if (!mx) return [s, 0];
    const m = mx === 1 ? 1000 : mx === 100 ? 1009 : mx, d = Math.floor(MSK / (m + 1)) || 1; let v;
    do { s = adv(s); v = Math.floor(s / d); } while (v > m);
    return [s, mx === 1 ? (v >= 501 ? 1 : 0) : mx === 100 ? Math.floor(v / 10) : v];
  }
  const DIV = Math.floor(MSK / 10001);     // 429453
  // n shake bits from s (rejections included) -> [bits, s after]
  function bitsN(s, n) { const b = new Array(n); for (let i = 0; i < n; i++) { let v; do { s = adv(s); v = Math.floor(s / DIV); } while (v > 10000); b[i] = v & 1; } return [b, s]; }
  const AFF = { A: [1], C: [0] };
  function AC(n) { while (AFF.A.length <= n) { const i = AFF.A.length; AFF.A.push(Math.imul(AFF.A[i - 1], MUL) >>> 0); AFF.C.push((Math.imul(AFF.C[i - 1], MUL) + 1) >>> 0); } return [AFF.A[n], AFF.C[n]]; }
  const fwdN = (s, n) => { const [a, c] = AC(n); return (Math.imul(s, a) + c) >>> 0; };
  function backN(s, n) { for (let i = 0; i < n; i++) s = back(s); return s; }

  /* ---------- 1. the picture ---------- */
  const PAD = 16;
  function toGray(px, n) { const g = new Uint8Array(n); for (let i = 0; i < n; i++) g[i] = (px[4 * i] * 77 + px[4 * i + 1] * 150 + px[4 * i + 2] * 29) >> 8; return g; }
  function ncc(a, aw, ax, ay, b, bw, bx, by, w, h) {
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; const n = w * h;
    for (let y = 0; y < h; y++) { let ia = (ay + y) * aw + ax, ib = (by + y) * bw + bx;
      for (let x = 0; x < w; x++, ia++, ib++) { const p = a[ia], q = b[ib]; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; } }
    const va = saa - sa * sa / n, vb = sbb - sb * sb / n; return va > 1e-6 && vb > 1e-6 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : 0;
  }
  /* a line: { region: [x, y, w, h] (capture px of a 1280x720 picture), boxes: [[x, y, w, h]] (glyph boxes in the region), tmpl: Uint8Array
   * (w x h gray) }. The sampled frame g is (w + 2 PAD) x (h + 2 PAD), the region at (PAD, PAD). */
  function lineOf(D) {
    const [x, y, w, h] = D.region, raw = typeof atob === 'function' ? atob(D.tmpl) : Buffer.from(D.tmpl, 'base64').toString('binary');
    const t = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) t[i] = raw.charCodeAt(i);
    const S = 3, sw = Math.floor(w / S), sh = Math.floor(h / S), ts = down(t, w, h, S);
    return { region: [x, y, w, h], boxes: D.boxes, tmpl: t, W: w + 2 * PAD, H: h + 2 * PAD, w, h, ts, sw, sh, n: D.boxes.length };
  }
  function down(g, w, h, S) { const sw = Math.floor(w / S), sh = Math.floor(h / S), o = new Float32Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) { let t = 0; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) t += g[(y * S + j) * w + x * S + i]; o[y * sw + x] = t / (S * S); } return o; }
  /* the line against its template: coarse (game px, +-5) then +-2 capture px -> { score, ox, oy } (offset of the region in g from PAD) */
  function detect(L, g) {
    const S = 3, gs = down(g, L.W, L.H, S), GW = Math.floor(L.W / S), R = Math.floor(PAD / S) - 1, P0 = Math.floor(PAD / S);
    let best = { score: -1, ox: 0, oy: 0 };
    for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) { const c = ncc(L.ts, L.sw, 0, 0, gs, GW, P0 + ox, P0 + oy, L.sw, L.sh); if (c > best.score) best = { score: c, ox: ox * S + (P0 * S - PAD), oy: oy * S + (P0 * S - PAD) }; }
    if (best.score < 0.3) return best;
    let fine = best; const cx = best.ox, cy = best.oy;
    for (let oy = cy - 2; oy <= cy + 2; oy++) for (let ox = cx - 2; ox <= cx + 2; ox++) { if (PAD + ox < 0 || PAD + oy < 0 || PAD + ox + L.w > L.W || PAD + oy + L.h > L.H) continue;
      const c = ncc(L.tmpl, L.w, 0, 0, g, L.W, PAD + ox, PAD + oy, L.w, L.h); if (c > fine.score || fine === best) fine = { score: c, ox, oy }; }
    return fine;
  }
  /* v283: the coarse stage alone on a picture sampled at 1/3 scale (floor(W / 3) x floor(H / 3)): the watcher's cheap look at every line */
  function detectSmall(L, gs) {
    const GW = Math.floor(L.W / 3), GH = Math.floor(L.H / 3), R = Math.floor(PAD / 3) - 1, P0 = Math.floor(PAD / 3); let best = -1;
    for (let oy = -R; oy <= R; oy++) for (let ox = -R; ox <= R; ox++) { if (P0 + ox < 0 || P0 + oy < 0 || P0 + ox + L.sw > GW || P0 + oy + L.sh > GH) continue; const c = ncc(L.ts, L.sw, 0, 0, gs, GW, P0 + ox, P0 + oy, L.sw, L.sh); if (c > best) best = c; }
    return best;
  }
  /* each glyph against its template patch near the line's offset (+-R capture px) -> { sc: [best NCC], loc: [[dx, dy]] } */
  function presence(L, g, off, R) {
    R = R == null ? 4 : R; const sc = [], loc = [];
    for (const [bx, by, bw, bh] of L.boxes) {
      let b = -2, bl = [0, 0];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const X = PAD + off.ox + bx + dx, Y = PAD + off.oy + by + dy; if (X < 0 || Y < 0 || X + bw > L.W || Y + bh > L.H) continue;
        const c = ncc(L.tmpl, L.w, bx, by, g, L.W, X, Y, bw, bh); if (c > b) { b = c; bl = [dx, dy]; } }
      sc.push(+b.toFixed(3)); loc.push(bl);
    }
    return { sc, loc };
  }
  /* ---------- 2. shifts against the reference frame ----------
   * fr: [{ g, off, pres: { sc, loc } }]; ref: index. Each glyph's patch on the reference (its box at the reference's offset and local
   * place, 2 px margin) is searched +-R capture px on every frame where the glyph is present -> per frame, per glyph [dx, dy] in game px
   * (null when not present or not on the 1-px grid) */
  function measure(L, fr, ref, opt) {
    opt = opt || {}; const R = opt.R || 5, PX = opt.PX || 3, THR = opt.thr || 0.6, m = 2, F = fr[ref], out = [], med = F.pres.sc.slice().sort((x, y) => x - y)[F.pres.sc.length >> 1], PRE = opt.prethr || 0.92 * med;     // (console 12-13 09:16: full glyphs at NCC ~0.93, synthetic ~0.99)
    for (let j = 0; j < fr.length; j++) {
      const row = [];
      for (let k = 0; k < L.n; k++) {
        if (!(fr[j].pres.sc[k] >= (j < ref ? PRE : THR)) || !(F.pres.sc[k] >= THR)) { row.push(null); continue; }     // a frame before the reference is still printing: a glyph fading in (NCC under PRE, 0.92 of the reference's median) is not drawn yet (Jr. 13572468: glyphs 9-11 at 0.68-0.85 against 0.99)
        const [bx, by, bw, bh] = L.boxes[k], ax = PAD + F.off.ox + F.pres.loc[k][0] + bx - m, ay = PAD + F.off.oy + F.pres.loc[k][1] + by - m, w = bw + 2 * m, h = bh + 2 * m;
        if (ax < 0 || ay < 0 || ax + w > L.W || ay + h > L.H) { row.push(null); continue; }
        if (j === ref) { row.push([0, 0]); continue; }
        const S = []; let best = -2, bi = 0, bj = 0;
        for (let dy = -R; dy <= R; dy++) { const r = []; for (let dx = -R; dx <= R; dx++) { const X = ax + dx, Y = ay + dy; const c = X < 0 || Y < 0 || X + w > L.W || Y + h > L.H ? -1 : ncc(F.g, L.W, ax, ay, fr[j].g, L.W, X, Y, w, h); r.push(c); if (c > best) { best = c; bi = dx + R; bj = dy + R; } } S.push(r); }
        if (best < (opt.mthr || 0.7)) { row.push(null); continue; }
        const sub = (a, i) => { if (i > 0 && i < a.length - 1) { const d = a[i - 1] - 2 * a[i] + a[i + 1]; if (d < 0) return i + 0.5 * (a[i - 1] - a[i + 1]) / d; } return i; };
        const fx = sub(S[bj], bi) - R, fy = sub(S.map(r => r[bi]), bj) - R, vx = Math.round(fx / PX), vy = Math.round(fy / PX);
        const okx = Math.abs(vx) <= 1 && Math.abs(fx / PX - vx) <= 0.4, oky = Math.abs(vy) <= 1 && Math.abs(fy / PX - vy) <= 0.4;
        row.push([okx ? vx : null, oky ? vy : null]);
      }
      out.push(row);
    }
    return out;
  }
  /* ---------- 3. bits ----------
   * rel: measure()'s rows -> { abs[j][k][a] (0 / 1 / null), eq[k][a] (true: one position only, every frame equal to the reference) } */
  function bits(rel) {
    const J = rel.length, N = rel[0] ? rel[0].length : 0, abs = rel.map(() => Array.from({ length: N }, () => [null, null])), eq = Array.from({ length: N }, () => [false, false]);
    for (let k = 0; k < N; k++) for (let a = 0; a < 2; a++) {
      const v = []; for (let j = 0; j < J; j++) { const r = rel[j][k]; if (r && r[a] != null) v.push(r[a]); }
      if (!v.length) continue; const lo = Math.min(...v), hi = Math.max(...v);
      if (hi - lo > 1) continue;      // both ways: a misread, dropped
      if (hi === lo) { eq[k][a] = true; continue; }
      for (let j = 0; j < J; j++) { const r = rel[j][k]; if (r && r[a] != null) abs[j][k][a] = r[a] - lo; }
    }
    return { abs, eq };
  }
  /* ---------- 4. the search ----------
   * chain: [{ f: frame index (time), list: [glyphs drawn, in order], abs: [[bx, by] per glyph], eq }] in frame order; ref: the chain index of
   * the reference frame. The anchor (most absolute bits) -> kernel constraints for its block start s_A. */
  function anchorCons(chain) {
    let A = -1, nb = -1;
    chain.forEach((c, j) => { let n = 0; c.list.forEach(k => { for (let a = 0; a < 2; a++) if (c.abs[k][a] != null) n++; }); if (n > nb) { nb = n; A = j; } });
    const c = chain[A], abs = [];
    c.list.forEach((k, i) => { for (let a = 0; a < 2; a++) if (c.abs[k][a] != null) { const [x, y] = AC(2 * i + a + 1); abs.push({ a: x, c: y, b: c.abs[k][a] }); } });
    return { A, abs, pairs: [], nAbs: nb };
  }
  /* each kernel hit s_A followed over the chain: forward from A, then back from A, each step trying gaps in [gmin, gmax] (scaled when
   * frames were skipped); every frame's absolute bits pruned on the way, the pairs (equal to the reference's bit) at the end.
   * -> [{ s: [block start seed per chain frame], gaps: [draws between frame j's block end and j+1's start] }] (at most cap) */
  function verify(sA, chain, A, refJ, eq, gmin, gmax, cap, NG, wide, tol) {
    const J = chain.length, s = new Array(J), b = new Array(J), gaps = new Array(Math.max(0, J - 1)), out = []; cap = cap || 8;
    const n2 = j => 2 * chain[j].list.length;
    // v283 (console 12-13 10:08, phase 1: the printing frame's glyph 9, next to the glyph still printing, read -1 x: both its bits wrong, no seed):
    // with tol, a partial frame (fewer glyphs drawn than the line has) may miss tol of its absolute bits; complete frames never
    const part = j => !!tol && NG && chain[j].list.length < NG;
    const okAbs = (j, bb) => { const c = chain[j]; let bad = 0, lim = part(j) ? tol : 0; for (let i = 0; i < c.list.length; i++) { const k = c.list[i]; for (let a = 0; a < 2; a++) { const x = c.abs[k][a]; if (x != null && x !== bb[2 * i + a] && ++bad > lim) return false; } } return true; };
    // v283: wide (the second pass, solve()): a frame label off by one either way (capture timing: a duplicated or a lagging picture, a game frame
    // never seen) -> from gmin up to one more hidden frame than the labels say
    const span = j => { const d = chain[j + 1].f - chain[j].f; if (wide) { const e = Math.max(1, d) + 1; return [gmin, gmax * e + 2 * (NG || 64) * (e - 1)]; } return d <= 1 ? [gmin, gmax] : [gmin * d, gmax * d + 2 * (NG || 64) * (d - 1)]; };
    const order = []; for (let j = A + 1; j < J; j++) order.push(j); for (let j = A - 1; j >= 0; j--) order.push(j);
    const leaf = () => {     // pairs: an axis seen at one position only has the reference's bit on every frame it was measured
      const R = chain[refJ], rb = {}; R.list.forEach((k, i) => { rb[k] = [b[refJ][2 * i], b[refJ][2 * i + 1]]; });
      for (let j = 0; j < J; j++) { const c = chain[j]; if (part(j)) continue; for (let i = 0; i < c.list.length; i++) { const k = c.list[i]; for (let a = 0; a < 2; a++) if (eq[k] && eq[k][a] && c.meas && c.meas[k] && c.meas[k][a] != null && rb[k] && rb[k][a] !== b[j][2 * i + a]) return false; } }
      return true;
    };
    const rec = d => {
      if (out.length >= cap) return;
      if (d === order.length) { if (leaf()) out.push({ s: s.slice(), gaps: gaps.slice() }); return; }
      const j = order[d];
      if (j > A) {     // forward: frame j-1's block ends, g draws, frame j's block
        const [g0, g1] = span(j - 1); let x = fwdN(bitsN(s[j - 1], n2(j - 1))[1], g0);
        for (let g = g0; g <= g1; g++, x = adv(x)) { const [bb] = bitsN(x, n2(j)); if (!okAbs(j, bb)) continue; s[j] = x; b[j] = bb; gaps[j - 1] = g; rec(d + 1); if (out.length >= cap) return; }
      } else {         // backward: frame j's block ends g draws before frame j+1's block
        const [g0, g1] = span(j); let e = backN(s[j + 1], g0);
        for (let g = g0; g <= g1; g++, e = back(e)) { const x = backN(e, n2(j)), [bb, se] = bitsN(x, n2(j)); if (se !== e || !okAbs(j, bb)) continue; s[j] = x; b[j] = bb; gaps[j] = g; rec(d + 1); if (out.length >= cap) return; }
      }
    };
    const [b0] = bitsN(sA >>> 0, n2(A)); if (!okAbs(A, b0)) return out; s[A] = sA >>> 0; b[A] = b0; rec(0);
    return out;
  }
  /* JS search (tests without the kernel, small constraint sets): every seed against the absolute constraints */
  function scanJS(cons, lo, hi, cap) {
    const A = cons.abs, out = [];
    for (let x = lo; x < hi; x++) { const s0 = x >>> 0; let ok = true; for (const q of A) if ((Math.floor(((Math.imul(q.a, s0) + q.c) >>> 0) / DIV) & 1) !== q.b) { ok = false; break; } if (ok) { out.push(s0); if (out.length >= (cap || 1e6)) break; } }
    return out;
  }
  /* the whole read from buffered frames: fr [{ f, g, off, pres }] -> { chain, ref, A, cons, eq } or { fail } */
  function plan(L, fr, opt) {
    opt = opt || {}; const THR = opt.thr || 0.6, mode = opt.clip || 'draw';
    if (!fr.length) return { fail: 'no frames' };
    let ref = 0, best = -1; fr.forEach((x, j) => { const n = x.pres.sc.filter(v => v >= THR).length, m = n + x.pres.sc.reduce((a, v) => a + Math.max(0, v), 0) / 1000; if (m > best) { best = m; ref = j; } });
    const rel = measure(L, fr, ref, opt), part = opt.noPart ? [] : partFix(rel), B = bits(rel), chain = [];
    for (let j = 0; j < fr.length; j++) {
      const vis = []; for (let k = 0; k < L.n; k++) if (rel[j][k]) vis.push(k);
      if (!vis.length) continue;
      const k0 = mode === 'skip' ? vis[0] : 0, k1 = vis[vis.length - 1], list = []; for (let k = k0; k <= k1; k++) list.push(k);
      chain.push({ f: fr[j].f, j, list, abs: B.abs[j], meas: rel[j], nvis: vis.length });
    }
    if (!chain.length) return { fail: 'no glyph read' };
    // v283 (console 12-13 10:08: chain 0, 1, 1, 2, 3, 4 -> no seed): the same game frame seen twice (a 60 Hz capture of a 30 fps game: the second
    // copy passed as a changed picture on capture noise, or a lagging frame held 3 pictures) gives the same shifts on every glyph both frames
    // measured. Two different frames agree on all of SHK_DUPAX+ axes with odds 2^-16: the later copy is dropped (the reference kept).
    const dups = [];
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1], b = chain[i]; let n = 0, same = true;
      for (let k = 0; k < L.n && same; k++) { const p = a.meas[k], q = b.meas[k]; if (!p || !q) continue; for (let x = 0; x < 2; x++) if (p[x] != null && q[x] != null) { n++; if (p[x] !== q[x]) { same = false; break; } } }
      if (same && n >= (opt.dupAx || 16) && a.nvis === b.nvis) { const drop = b.j === ref ? i - 1 : i; dups.push(chain[drop].f); chain.splice(drop, 1); i--; }
    }
    // the labels: the capture's time says how many game frames lie between two pictures; a picture 1.5 frames on (a lagging frame) is the next
    // one, so a jump counts only from 1.75 frames (verify's second pass takes a label off by one either way)
    const lab = [];
    for (let i = 0; i < chain.length; i++) { if (!i) { lab.push(chain[0].f); continue; } const dt = fr[chain[i].j].t != null && fr[chain[i - 1].j].t != null && opt.rate ? (fr[chain[i].j].t - fr[chain[i - 1].j].t) / opt.rate : chain[i].f - chain[i - 1].f; lab.push(lab[i - 1] + Math.max(1, dt < 1.75 ? 1 : Math.round(dt))); }
    chain.forEach((c, i) => { c.f0 = c.f; c.f = lab[i]; });
    // the longest run of frames (no gap of more than 3 frames) holding the reference
    const refJ = chain.findIndex(c => c.j === ref); let a = refJ, z = refJ;
    // (v283: up to 3: a game frame never seen next to a lagging one, 09:48's vf 37 -> 42)
    while (a > 0 && chain[a].f - chain[a - 1].f <= 3) a--; while (z < chain.length - 1 && chain[z + 1].f - chain[z].f <= 3) z++;
    const ch = chain.slice(a, z + 1), cons = anchorCons(ch);
    return { chain: ch, ref: refJ - a, A: cons.A, cons, eq: B.eq, nAbs: cons.nAbs, rel, dups, part };
  }
  /* v295 (console 12-14 14:49, phase 1: chain 0:12, 1-5:19, 0 kernel hits; the seed watch: glyph 9's x never moved, but the printing frame read it
   * -1 x, so bits() made the axis absolute and every complete frame's bit for it wrong, the anchor's too): a partial frame's shift (printing /
   * closing: fewer glyphs measured than the most any frame has) outside the range the complete frames measured on that axis (2+ of them) is a
   * misread of that frame, not a shake: it is dropped (that frame's one axis only). Only with 3+ different complete pictures measuring
   * that axis (a picture of the same game frame twice counts once: test_v276 2c's repeated frames). Truly constant axes lose nothing; an axis the
   * complete frames happen to agree on loses only the partial frame's bit. -> [[row, glyph, axis]] dropped (rel is changed in place) */
  function partFix(rel) {
    const nv = rel.map(r => r.filter(Boolean).length), full = Math.max(...nv), out = [];
    if (!(full > 0)) return out;
    const N = rel[0].length, seen = new Set(), comp = [];
    for (let j = 0; j < rel.length; j++) { if (nv[j] !== full) continue; const sig = JSON.stringify(rel[j]); if (!seen.has(sig)) { seen.add(sig); comp.push(j); } }
    for (let k = 0; k < N; k++) for (let a = 0; a < 2; a++) {
      const v = []; for (const j of comp) if (rel[j][k] && rel[j][k][a] != null) v.push(rel[j][k][a]);
      if (v.length < 3) continue; const lo = Math.min(...v), hi = Math.max(...v);
      for (let j = 0; j < rel.length; j++) { const r = rel[j][k]; if (nv[j] === full || !r || r[a] == null || (r[a] >= lo && r[a] <= hi)) continue; const c = r.slice(); c[a] = null; rel[j][k] = c; out.push([j, k, a]); }
    }
    return out;
  }
  /* v283: every kernel hit through verify, the labels' spans first, then (no seed) the wide spans; the chain's frame labels are then set from
   * the gaps found (a gap past gmax is a game frame not seen: its block and a gap). -> { sols, pass: 'narrow' | 'narrow+tol2' | 'wide' | 'wide+tol2' | null, relabel } */
  function solve(hits, P, gmin, gmax, cap, NG, opt) {
    opt = opt || {}; const max = opt.max || 32; let sols = [], pass = null;
    // strict on the labels' spans, then a partial (printing / closing) frame allowed opt.tol (2) misread bits, then the wide spans
    for (const [wide, tol] of solvePasses(opt)) {
      sols = []; for (const h of hits) { for (const s of verify(h, P.chain, P.A, P.ref, P.eq, gmin, gmax, cap, NG, wide, tol)) sols.push(s); if (sols.length > max) break; }
      if (sols.length) { pass = (wide ? 'wide' : 'narrow') + (tol ? '+tol' + tol : ''); break; }
    }
    return solveEnd(sols, pass, P, gmin, gmax);
  }
  const solvePasses = opt => [[false, 0], [false, opt.tol == null ? 2 : opt.tol], [true, 0], [true, opt.tol == null ? 2 : opt.tol]];
  // (v326: solve's end, shared with the workers' solve, shared/shake_search.js solveW)
  function solveEnd(sols, pass, P, gmin, gmax) {
    let relabel = null;
    if (sols.length) {
      const g = sols[0].gaps, C = P.chain, f = [C[0].f], mid = (gmin + gmax) / 2;
      for (let j = 0; j < g.length; j++) { let k = 0; if (g[j] > gmax) { k = Math.max(1, Math.round((g[j] - mid) / (2 * C[j + 1].list.length + mid))); } f.push(f[j] + 1 + k); }
      if (f.some((x, j) => x !== C[j].f)) { relabel = { from: C.map(c => c.f), to: f }; C.forEach((c, j) => { c.f = f[j]; }); }
    }
    return { sols, pass, relabel };
  }
  /* v283: is this picture the line itself (its first glyph and an unbroken run of glyphs from it), not another text in the same bubble?
   * (console 12-13 09:48 / 10:08: the Bowser door's (the stone Bowser face's) "うおおおお…ぉっ! わからなくなってきたぞ~っ!!" before Final Bowser matched 16 of the 19
   * "お" glyphs at 0.9; its first glyph "う" at 0.27.) -> { ok, why, run: [a, b], n, med } */
  function gate(pres, opt) {
    opt = opt || {}; const thr = opt.thr || 0.6, sc = pres.sc, n = sc.length, on = sc.map(v => v >= thr), idx = []; on.forEach((v, k) => { if (v) idx.push(k); });
    if (idx.length < (opt.min || 3)) return { ok: false, why: 'few glyphs', n: idx.length };
    const a = idx[0], b = idx[idx.length - 1], holes = b - a + 1 - idx.length, med = idx.map(k => sc[k]).sort((x, y) => x - y)[idx.length >> 1];
    const r = { ok: true, run: [a, b], n: idx.length, holes, med: +med.toFixed(3) };
    if (opt.start && a !== 0) return Object.assign(r, { ok: false, why: 'the first glyph missing (' + sc[0].toFixed(2) + ')' });
    if (holes > Math.max(1, Math.floor(0.1 * idx.length))) return Object.assign(r, { ok: false, why: holes + ' glyphs missing inside the run' });
    if (med < (opt.med || 0.8)) return Object.assign(r, { ok: false, why: 'weak glyphs (median ' + med.toFixed(2) + ')' });
    return r;
  }
  const API = { adv, back, rint, bitsN, AC, fwdN, backN, toGray, ncc, lineOf, detect, presence, measure, bits, anchorCons, verify, scanJS, plan, solve, solvePasses, solveEnd, gate, detectSmall, PAD, DIV,
    src: () => '(' + SHKCORE.toString() + ')(self);' };     // v326: this module's text for a worker (shared/shake_search.js solveW)
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.SHK = API;
})(typeof window !== 'undefined' ? window : globalThis);
