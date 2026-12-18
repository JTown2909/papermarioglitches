//@ Shared (v302, v303: per-fight plateau length; phase 1 and Blooper references from console clips): Mario's battle entry animation, read off the capture. Every battle starts with Mario's entry roll RandInt(100) (decomp
//@ btl_states_actions / the battle's Mario entry: > 50 he runs in, 21-50 he hops in, <= 20 he runs in and trips), on the frame E the
//@ battle's fade-in starts from. The class is a constraint on that roll (and so on the seed), and the fade gives E's time (the first menu
//@ is a fixed number of frames after it per fight). Pure: node (module.exports) and the pages (window.EntryAnim). No page globals.
/* Use:
 *   const ea = EntryAnim.make(EntryAnim.FIGHTS.jan15);       // a fight's config (shared/entry_anim_data.js), or your own
 *   per capture picture from the battle's start: ea.frame(t, gray)   // gray: Uint8Array cfg.sw x cfg.sh, the region cfg.region (game px,
 *                                                                    // 320 x 240) sampled from the picture (luminance, any capture scale)
 *   ea.result(rate) -> null until the fade has finished and the frames the references cover are in, then
 *     { cls: 'run' | 'hop' | 'trip', conf (0..1), score: { run, hop, trip } (mean NCC), tE (the time the picture of frame E shows),
 *       t50, shift, roll: [lo, hi] }
 *   EntryAnim.rollRange(cls) -> [lo, hi] (inclusive) of the roll; EntryAnim.rollOk(cls, v); EntryAnim.classOf(v)
 * A fight's config (v305: shifts, the frame shifts tried, default [-1, 0, 1]): { id, region: [x, y, w, h] (game px), sw, sh, plateau (pictures the fade's top holds, default 4), half (frames from E to the fade's 50% crossing of the region's mean
 *   luminance; halfBy: { run, hop, trip } the same per class, used once the class is known), o0, o1 (the frames E + o0 .. E + o1 the references hold), refs: { run: [b64 gray sw*sh per frame], hop: [...], trip: [...] } }
 *   Record one with shared/entry_anim/build_refs.py from emulator renders of each class (Mario's start and the camera differ per battle).
 * The fade: a dark stretch (the region's mean under dark + 3 for 4+ pictures), then a rise of 20+ to a plateau (4 pictures within 2 %);
 * t50 = the interpolated time of the 50 % crossing between the dark level and the plateau. Each class scores the mean NCC of its frames
 * against the pictures nearest to tE + o x rate (within 0.6 frame), the best of shifts -1 / 0 / +1; conf from the lead over the second class
 * as a share of 1 - the second's score (v304; EntryAnim.CONF_K: a share of 0.58 = 0.9). */
(function (G) {
  'use strict';
  const CONF_K = 4, MAXF = 160;     // v304: on the relative lead (was 77 on the lead itself)
  const RANGE = { run: [51, 99], hop: [21, 50], trip: [0, 20] };
  const classOf = v => v > 50 ? 'run' : v > 20 ? 'hop' : 'trip';
  const rollRange = c => RANGE[c] ? RANGE[c].slice() : [0, 99];
  const rollOk = (c, v) => !RANGE[c] || (v >= RANGE[c][0] && v <= RANGE[c][1]);
  function b64u8(s) { const raw = typeof atob === 'function' ? atob(s) : Buffer.from(s, 'base64').toString('binary'), o = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) o[i] = raw.charCodeAt(i); return o; }
  function ncc(a, b) {
    const n = a.length; let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let i = 0; i < n; i++) { const p = a[i], q = b[i]; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; }
    const va = saa - sa * sa / n, vb = sbb - sb * sb / n; return va > 1e-6 && vb > 1e-6 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : 0;
  }
  const mean = g => { let s = 0; for (let i = 0; i < g.length; i++) s += g[i]; return s / g.length; };
  // v304: a read's confidence from its class scores: the lead over the second as a share of 1 - the second's score
  function confOf(score) { const v = Object.values(score).sort((a, b) => b - a); if (!v.length) return 0; const second = v.length > 1 ? v[1] : -1, rel = Math.max(0, v[0] - second) / Math.max(0.02, 1 - second); return +(1 - Math.exp(-CONF_K * rel)).toFixed(3); }
  function make(cfg) {
    const refs = {}; for (const c of Object.keys(cfg.refs || {})) refs[c] = cfg.refs[c].map(x => (typeof x === 'string' ? b64u8(x) : x));
    const F = [];     // { t, g, l }
    let fade = null, res = null;
    const I = {
      cfg, frames: F,
      reset() { F.length = 0; fade = null; res = null; },
      frame(t, g) { if (!g || g.length !== cfg.sw * cfg.sh) return; F.push({ t, g, l: mean(g) }); if (F.length > MAXF) F.shift(); res = null; },
      // the fade: the last dark stretch followed by a rise to a plateau -> { t50, dark, top } or null
      fade() {
        if (fade) return fade;
        const n = F.length, PN = cfg.plateau || 4, PK = []; for (let k = 1; k < PN; k++) PK.push(k); if (n < 8 + PN) return null;
        // the plateau: the latest PN pictures (cfg.plateau, default 4) within 2 % of each other, 20+ over a dark stretch before them (v303:
        // Final Bowser phase 1's fade pauses for 2 frames half way when Mario trips, so its config asks for 12)
        for (let i = n - PN; i >= 3; i--) {
          const a = F[i].l; if (!(F[i + 1].l > 0) || PK.some(k => Math.abs(F[i + k].l - a) > 0.02 * Math.max(a, 10))) continue;
          // the plateau's first picture: walk back while within 2 %
          let p = i; while (p > 0 && Math.abs(F[p - 1].l - a) <= 0.02 * Math.max(a, 10)) p--;
          // the rise before it, and the dark stretch it starts from (4+ pictures within 3 of the darkest)
          if (p < 1) continue; let r = p - 1; while (r > 0 && F[r - 1].l < F[r].l + 0.5) r--;
          const dark = F[r].l; let d = 0; for (let k = r; k >= 0 && F[k].l <= dark + 3; k--) d++; for (let k = r + 1; k < p && F[k].l <= dark + 3; k++) d++;     // (v303: also after r - a buffer that starts in the dark)
          if (a - dark < 20 || d < 4) continue;
          const mid = (dark + a) / 2; let t50 = null;
          for (let k = p; k > 0; k--) if (F[k - 1].l < mid && F[k].l >= mid) { t50 = F[k - 1].t + (F[k].t - F[k - 1].t) * (mid - F[k - 1].l) / (F[k].l - F[k - 1].l); break; }
          if (t50 == null) continue;
          return (fade = { t50, dark, top: a });
        }
        return null;
      },
      result(rate) {
        if (res) return res; const fd = I.fade(); if (!fd || !rate) return null;
        const tE = fd.t50 - cfg.half * rate, last = F[F.length - 1].t; if (last < tE + (cfg.o1 + 1) * rate) return null;     // (all the frames the references cover are in)
        const near = t => { let b = null, bd = 0.6 * rate; for (const x of F) { const d = Math.abs(x.t - t); if (d <= bd) { bd = d; b = x; } } return b; };
        const score = {}; let shift = 0, best = -2;
        for (const c of Object.keys(refs)) { let bc = -2;
          for (const s of cfg.shifts || [-1, 0, 1]) { let sum = 0, n = 0;     // v305: cfg.shifts (jan15 on console: the frames after the load race, best at -2)
            for (let o = cfg.o0; o <= cfg.o1; o++) { const x = near(tE + (o + s) * rate), r = refs[c][o - cfg.o0]; if (!x || !r) continue; sum += ncc(x.g, r); n++; }
            const v = n >= 0.6 * (cfg.o1 - cfg.o0 + 1) ? sum / n : -2; if (v > bc) { bc = v; if (v > best) { best = v; shift = s; } } }
          score[c] = +bc.toFixed(4); }
        const ord = Object.keys(score).sort((a, b) => score[b] - score[a]); if (!ord.length || score[ord[0]] <= -1) return null;
        // v304 (console 12-17 16:35 / 17:16 phase 1: run 0.75 / hop 0.748 / trip 0.769 read trip at 78 %, then 0.734 / 0.692 / 0.724 at 54 %): conf
        // is the lead over the second class as a share of what the second still lacks of a perfect fit (1 - second), not the lead alone: a
        // near-tie between poor fits is no read (the clips: leads 0.047-0.053 over seconds 0.94-0.95 = 0.94-1.0 of the gap, 97-98 %; the
        // US clip 0.024 of 0.12, 55 %; 16:35 0.019 of 0.25, 27 %; 17:16 0.010 of 0.28, 13 %)
        const conf = confOf(score);
        const hc = cfg.halfBy && cfg.halfBy[ord[0]] != null ? cfg.halfBy[ord[0]] : cfg.half, tEc = fd.t50 - hc * rate + shift * 0;     // E's time from the class's own crossing
        return (res = { cls: ord[0], conf, score, tE: tEc, t50: fd.t50, shift, roll: rollRange(ord[0]), dark: +fd.dark.toFixed(1), top: +fd.top.toFixed(1) });
      },
    };
    return I;
  }
  const API = { make, confOf, classOf, rollRange, rollOk, ncc, CONF_K, FIGHTS: (G && G.ENTRY_ANIM_FIGHTS) || {} };
  if (typeof module !== 'undefined' && module.exports) { try { API.FIGHTS = require('./entry_anim_data.js'); } catch (e) {} module.exports = API; } else G.EntryAnim = API;
})(typeof window !== 'undefined' ? window : globalThis);
