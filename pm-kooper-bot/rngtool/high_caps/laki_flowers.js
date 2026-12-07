/* High Caps: Lakilester seed read from the background flowers (battle 0x1905, stage flo_01). Needs laki_model.js.
 * 1. lakiFlowerTracker(): feed the game picture (RGBA, any size; coordinates are taken as fractions of it) once per game frame;
 *    it finds the pink flowers rising out of the flower bed and reports each one: spawn frame, x and z draws (from where it rises),
 *    life (from when it vanishes). Projection fitted in the emulator (glide64 640x480, high_caps/README): for a flower at world
 *    X = x - 125 - 0.0005 t^2, Y = 10 + 1.4 t, Z = z - 100, t frames after its spawn:
 *      sx = (331.1 + 1.544 X + 0.067 Y + 0.226 Z) / 640,  sy = (321.4 - 1.567 Y + 0.166 Z) / 480   (fit sd 4.4 px / 2.0 px)
 * 2. lakiFlowerSearch(obs): every seed consistent with the observed flowers (x +-TX, z +-TZ, life +-TL, wait exact), searching
 *    only the seeds whose first draw lands in the x window (the LCG output range for x is contiguous): ~13 x 17.1M candidates for
 *    TX 6, about 2-4 s in a worker. Three flowers leave one seed (C check, laki_flower_info.c: 2^32 seeds, x +-6 / z +-20 /
 *    life +-2: 1.5M after 1, 556 after 2, 1 after 3). */
(function (G) {
  const L = typeof module !== 'undefined' ? require('./laki_model.js') : G.LAKI_MODEL;
  const PX = [331.1, 1.544, 0.067, 0.226], PY = [321.4, 0, -1.567, 0.166], W0 = 640, H0 = 480, VY = 1.4;
  /* the screen point (fractions) of a flower with draws x, z, t frames after its spawn */
  function lakiFlowerXY(x, z, t) { const X = x - 125 - 0.0005 * t * t, Y = 10 + VY * t, Z = z - 100;
    return [(PX[0] + PX[1] * X + PX[2] * Y + PX[3] * Z) / W0, (PY[0] + PY[2] * Y + PY[3] * Z) / H0]; }
  function lakiFlowerTracker() {
    const T = { tracks: [], done: [], f: -1, bg: null, frames: 0 };
    const pink = (r, g, b) => r > 200 && r - g > 40 && b > 140;
    T.feed = function (rgba, w, h, f) {
      T.f = f; const N = w * h;
      if (!T.bg) { T.bg = new Float32Array(N * 3); for (let i = 0; i < N; i++) { T.bg[3 * i] = rgba[4 * i]; T.bg[3 * i + 1] = rgba[4 * i + 1]; T.bg[3 * i + 2] = rgba[4 * i + 2]; } }
      const y0 = Math.floor(0.09 * h), y1 = Math.floor(0.69 * h), seen = new Uint8Array(N), blobs = [];
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x, r = rgba[4 * i], g = rgba[4 * i + 1], b = rgba[4 * i + 2];
        const dv = Math.abs(r - T.bg[3 * i]) + Math.abs(g - T.bg[3 * i + 1]) + Math.abs(b - T.bg[3 * i + 2]);
        if (pink(r, g, b) && dv > 60) seen[i] = 1; }
      for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!seen[i]) continue;
        let n = 0, sx = 0, sy = 0; const st = [i]; seen[i] = 0;
        while (st.length) { const j = st.pop(), jx = j % w, jy = (j / w) | 0; n++; sx += jx; sy += jy;
          for (const k of [j - 1, j + 1, j - w, j + w, j - w - 1, j - w + 1, j + w - 1, j + w + 1]) if (k >= 0 && k < N && seen[k]) { seen[k] = 0; st.push(k); } }
        if (n >= 6 * (w * h) / (640 * 480)) blobs.push({ x: sx / n / w, y: sy / n / h, n }); }
      // slow background update where nothing pink is
      if ((T.frames++ & 7) === 0) for (let i = 0; i < N; i++) { const a = 0.05; T.bg[3 * i] += a * (rgba[4 * i] - T.bg[3 * i]); T.bg[3 * i + 1] += a * (rgba[4 * i + 1] - T.bg[3 * i + 1]); T.bg[3 * i + 2] += a * (rgba[4 * i + 2] - T.bg[3 * i + 2]); }
      // match blobs to tracks: a flower rises VY * 1.567 px (at 480) per frame
      const dy = VY * 1.567 / H0, used = new Set();
      for (const tr of T.tracks) { const p = tr.pts[tr.pts.length - 1]; let bj = -1, bd = 1e9;
        blobs.forEach((b, j) => { if (used.has(j)) return; const ex = b.x - p.x, ey = b.y - (p.y - dy * (f - p.f)); const d = ex * ex * 4 + ey * ey; if (d < bd) { bd = d; bj = j; } });
        if (bj >= 0 && bd < 0.0004) { used.add(bj); tr.pts.push({ f, x: blobs[bj].x, y: blobs[bj].y }); tr.miss = 0; } else tr.miss = (tr.miss || 0) + 1; }
      blobs.forEach((b, j) => { if (!used.has(j)) T.tracks.push({ pts: [{ f, x: b.x, y: b.y }], miss: 0 }); });
      const keep = [];
      for (const tr of T.tracks) { if (tr.miss <= 3) { keep.push(tr); continue; }
        if (tr.pts.length >= 12) { const o = fitTrack(tr); if (o) T.done.push(o); } }
      T.tracks = keep;
    };
    T.flowers = () => T.done.slice().sort((a, b) => a.f - b.f);
    return T;
  }
  /* least squares over a track: spawn frame (from the rise), x, z (from position); life from the last seen point */
  function fitTrack(tr) {
    const P = tr.pts; let best = null;
    for (let z = 0; z <= 40; z += 2) { // sy = (321.4 - 1.567 (10 + 1.4 t) + 0.166 (z - 100)) / 480 -> t from sy
      let e = 0; const ts = [];
      for (const p of P) { const Y = (PY[0] + PY[3] * (z - 100) - p.y * H0) / 1.567; const t = (Y - 10) / VY; ts.push(p.f - t); }
      const f0 = ts.reduce((a, b) => a + b, 0) / ts.length; for (const t of ts) e += (t - f0) * (t - f0);
      let sxs = 0; for (const p of P) { const t = p.f - f0, Y = 10 + VY * t; sxs += ((p.x * W0 - PX[0] - PX[2] * Y - PX[3] * (z - 100)) / PX[1]) + 125 + 0.0005 * t * t; }
      const x = sxs / P.length; if (!best || e < best.e) best = { e, f: Math.round(f0), x: Math.round(x), z, last: P[P.length - 1].f };
    }
    if (!best || best.x < -10 || best.x > 260) return null;
    return { f: best.f, x: Math.max(0, Math.min(250, best.x)), z: best.z, lifeSeen: best.last - best.f };
  }
  /* obs: [{ f, x, z, life? }] with exact relative spawn frames (wait_k = f_{k+1} - f_k - 20). opts: { TX, TZ, TL, coins: [frames] or null,
   * cap } -> [{ s (seed before the first spawn's draws), nc (next coin frame then), f0 }] */
  function lakiFlowerSearch(obs, opts) {
    opts = opts || {}; const TX = opts.TX == null ? 6 : opts.TX, TZ = opts.TZ == null ? 20 : opts.TZ, TL = opts.TL == null ? 2 : opts.TL;
    const M = 0xFFFFFFFF, d250 = Math.floor(M / 251), INV = 0x6A76AE6D >>> 0; // INV: 0x5D588B65^-1 mod 2^32
    const o0 = obs[0], waits = obs.slice(1).map((o, k) => o.f - obs[k].f - 20);
    const lo = Math.max(0, o0.x - TX) * d250, hi = Math.min(251, o0.x + TX + 1) * d250;
    const out = [], cap = opts.cap || 5000;
    const coinPhases = opts.coins && opts.coins.length ? [opts.coins.find(c => c >= o0.f)] : Array.from({ length: 48 }, (_, i) => o0.f + i);
    for (let s1 = lo; s1 < hi; s1++) {   // s1: the state right after the x draw
      let r = L.rint(s1 >>> 0, 40); if (Math.abs(r[1] - o0.z) > TZ) continue;
      r = L.rint(r[0], 30); if (o0.life != null && Math.abs(r[1] - o0.life) > TL) continue;
      r = L.rint(r[0], 20); if (obs.length > 1 && r[1] !== waits[0]) continue;
      const s0 = (Math.imul((s1 - 1) >>> 0, INV)) >>> 0;
      for (const nc of coinPhases) { if (check(s0, nc)) { out.push({ s: s0, nc, f0: o0.f }); if (out.length >= cap) return out; } }
    }
    return out;
    function check(s0, nc) { const S = { s: s0, nf: o0.f, nc }; let k = 0;
      for (let f = o0.f; k < obs.length; f++) { const fl = L.idle(S, f); if (!fl) continue; const o = obs[k];
        if (fl.f !== o.f || Math.abs(fl.x - o.x) > TX || Math.abs(fl.z - o.z) > TZ || (o.life != null && Math.abs(fl.life - o.life) > TL)) return false; k++; }
      return true; }
  }
  const API = { lakiFlowerXY, lakiFlowerTracker, lakiFlowerSearch };
  if (typeof module !== 'undefined') module.exports = API; else Object.assign(G, API);
})(typeof window !== 'undefined' ? window : globalThis);
