//@ v209: Goombario's Charge rays as a second seed read (charge_live/README.md v209). Inlined into page_template.html after
//@ charge_live.js (needs chgMapsGen, chgGrab, CHG_WASM, CHG_WORKER, CHG_ND, slog). Works in node for the tests (gchRead with a scorer).
/* Goombario's Charge is the same energy_in_out effect as Mario's Super Charge (two effects of 10 rays, one rand_int(360) and 10 x
 * (10, 10) each, on his confirm G + 14 and G + 17; fb2_route/gch_render.py logs), centred on him (-95, 15, 0), under a camera of its
 * own that zooms in on him (readouts/data/charge_cams_goombario.json: the same in Final Bowser, Jr. Troopa and the Hallway, any seed, frame 0 =
 * G + 14). Alone, his rays place the true seed first of all 2^32 (emulator renders 2.2-3.3x, through the capture simulation 2.2x).
 * His burst barely lights the screen (+5 at most against +50 for Mario's), so nothing triggers on it: the pictures are placed on game
 * frames by the page's clock from the confirm the page already read (the status bar). Frame n of his rays (the state after game frame
 * G + 14 + n) shows on the picture of clock frame G + 14 + n + GCH_OFF.
 * The read scores, for each confirm frame P the page still holds, the seed each of its states has before the rays' first draw, on the
 * pictures placed for that P: a wrong P misplaces every frame (the true seed scores 17-50% less one or two frames off), a wrong seed
 * scores at the noise. Each (P, seed) gets a likelihood exp(GCH_KAPPA (score / best - 1)); the caller reweighs its states by it. */
const CHG_CAMS_GCH = /*CHG_CAMS_GCH*/null;
const GCH_OFF = 1, GCH_N = 48, GCH_KAPPA = 10, GCH_MINW = 0.02, GCH_SLACK = 0.75;
/* a read whose best score is under GCH_MINSC changes nothing (fixtures/gch: the true seed 4681, the best of 6 wrong ones 383; the
 * emulator renders' true seeds 4254-8745) */
const GCH_MINSC = 1500;
/* v247 (console 12-05 10:38, Jr. T2 / T3 in Press-A mode: the box A was planned on Goombario's confirm, his read came 2.7 s later, 40 ms
 * before the press, ruled the frame out, and the beeps stopped 'late'): a read that a box-A plan waits on (jrGchStart: src.n) uses his
 * rays' first GCH_NR frames. On fixtures/gch the first 28 frames give 0.89 of the 48-frame score, the next seed 2.6x behind (1.5x on 48),
 * the next confirm frame 1.13x (1.16x): most of what separates seeds is in the rays' first second. The read then lands ~0.7 s earlier
 * (20 frames fewer to wait, ~40% less to score), and GCH_CPU_F frames after its last picture at the most */
const GCH_NR = 28, GCH_CPU_F = 16;
/* v247: the short read's answer stands unless it is under GCH_MINSC or the next seed scores within 1 / GCH_SHORT_MIN of it: then the full read (12 emulator
 * renders through the capture simulation, 4 seeds: the short read picked the same (P, seed) as the full one every time, its next-seed ratio
 * 1.26-2.2 against the full read's 1.12-1.45 with the seeds 3 steps either side among the candidates) */
const GCH_SHORT_MIN = 1.1;
let GCH = { on: false };
/* src: { clock: t -> clock frame of the picture at t, Ps: [[P, w]] the confirm frames held (w: their weight), cands: P -> [seed]
 * (the seeds before the rays' first draw), done: res -> void, tag } ; c: the confirm as read (clock frame) */
function gchStart(c, src) {
  if (!CHG_CAMS_GCH) return;
  const Ps = src.Ps.filter(([, w]) => w >= GCH_MINW).map(([P]) => P);
  if (!Ps.length) return;
  const n = src.n || GCH_N;
  GCH = { on: true, c, src, Ps, n, pics: [], lo: Math.min(...Ps) + 14 + GCH_OFF - 1, hi: Math.max(...Ps) + 14 + GCH_OFF + n, t0: Date.now() };
  // v247: the pictures kept since the confirm (gchArm) on this clock; all of the rays there already: read now
  let pre = 0, done = false;
  if (src.pre) for (const p of src.pre) { const f = src.clock(p.t); if (f < GCH.lo) continue; if (f > GCH.hi + 1) { done = true; break; }
    const last = GCH.pics[GCH.pics.length - 1]; if (last && Math.abs(last.f - f) < 0.2) continue; GCH.pics.push({ t: p.t, f, Y: p.Y }); pre++; }
  slog('gchStart', { c: +c.toFixed(2), Ps, tag: src.tag, n: n !== GCH_N ? n : undefined, pre: src.pre ? pre : undefined, now: done || undefined });
  if (done) { const G = GCH; GCH = { on: false }; gchSolve(G).catch(e => slog('gchError', { msg: String(e && e.message || e) })); }
}
/* v247: the clock frame by which a read under way has its answer (null: none under way) */
function gchEta() { return GCH.on ? GCH.hi + 1 + GCH_CPU_F : null; }
function gchStop(why) { if (GCH.on) slog('gchStop', { why }); GCH = { on: false }; }
/* v247 (logs 12-01 17:34 / 18:06 / 18:10, the Hallway's T1: Goombario's Charge confirm came 0.6-1.2 s before the Charge lock that starts
 * the Hallway's states, so it went in only when the lock replayed it (jrApply re) and no read ever started; 18:10 T4: the read began on
 * the Jr. clock and the lock 0.13 s later moved it, so its answer was dropped). Every Goombario Charge confirm arms GCH_KEEP: the pictures
 * of his rays' time window, kept by time alone (no clock needed), so a read can start (or start again on a new lock's clock and states)
 * after the confirm, on the pictures already there. One grab feeds both. */
let GCH_KEEP = null;
const GCH_KEEP_PRE = 8, GCH_KEEP_POST = 8, GCH_KEEP_MS = 30000;
function gchArm(k, tConf, rate) {
  if (!CHG_CAMS_GCH || !(rate > 0)) return;
  GCH_KEEP = { k, tConf, from: tConf + (14 + GCH_OFF - GCH_KEEP_PRE) * rate, to: tConf + (14 + GCH_OFF + GCH_N + 3 + GCH_KEEP_POST) * rate, pics: [] };
}
/* the kept pictures of Goombario's Charge k ([{ t, Y }], none: null) */
function gchKept(k) { return GCH_KEEP && GCH_KEEP.k === k && GCH_KEEP.pics.length ? GCH_KEEP.pics.slice() : null; }
/* per picture: keep the rays' pictures (a 640x480 luma raster each), then read */
function gchFrame(t) {
  const K = GCH_KEEP; if (K && t > K.to + GCH_KEEP_MS) GCH_KEEP = null;
  const inK = !!K && t >= K.from && t <= K.to;
  if (!GCH.on && !inK) return;
  let Y = null; const grab = () => Y || (Y = chgGrab());
  if (inK) { const last = K.pics[K.pics.length - 1]; if (!last || t - last.t > 4) K.pics.push({ t, Y: grab() }); }
  if (!GCH.on) return;
  const f = GCH.src.clock(t);
  if (f < GCH.lo) return;
  if (f > GCH.hi + 1) { const G = GCH; GCH = { on: false }; gchSolve(G).catch(e => slog('gchError', { msg: String(e && e.message || e) })); return; }
  const last = GCH.pics[GCH.pics.length - 1]; if (last && Math.abs(last.f - f) < 0.2) return;
  GCH.pics.push({ t, f, Y: grab() });
}
/* the pictures on game frames 0..47 for confirm frame P: each frame the picture nearest its clock frame (none within GCH_SLACK: a gap) */
function gchPlace(pics, P) {
  const G = new Array(GCH_N).fill(null);
  for (let n = 0; n < GCH_N; n++) { const want = P + 14 + n + GCH_OFF; let b = null;
    for (const p of pics) if (Math.abs(p.f - want) <= GCH_SLACK && (!b || Math.abs(p.f - want) < Math.abs(b.f - want))) b = p;
    G[n] = b; }
  return G;
}
/* the read: maps per P (chgMapsGen with Goombario's cameras), each P's seeds scored (best over the coin frame q). scorer(maps, seeds)
 * -> Promise of [score]. Returns { rows: [{ P, seed, sc }], best, like: (P, seed) -> likelihood, frames: per P the frames placed } */
async function gchRead(pics, Ps, candsOf, scorer, yieldFn, nArg) {
  const rows = [], frames = {}, NN = nArg || GCH_N;
  for (const P of Ps) {
    const G = gchPlace(pics, P), nf = G.filter(Boolean).length; frames[P] = nf; if (nf < Math.min(30, NN - 6)) continue;
    const g = chgMapsGen(G, CHG_CAMS_GCH.centre, NN, null, CHG_CAMS_GCH); let r; do { r = g.next(); if (yieldFn && !r.done) await yieldFn(); } while (!r.done);
    const seeds = [...new Set(candsOf(P).map(s => s >>> 0))]; if (!seeds.length) continue;
    const sc = await scorer(r.value, seeds, NN); seeds.forEach((s, i) => rows.push({ P, seed: s, sc: sc[i] }));
  }
  if (!rows.length) return { rows, best: null, frames, like: () => 1 };
  rows.sort((a, b) => b.sc - a.sc); const best = rows[0], key = (P, s) => P + ':' + (s >>> 0), L = new Map();
  for (const x of rows) L.set(key(x.P, x.seed), Math.exp(GCH_KAPPA * (x.sc / best.sc - 1)));
  const other = rows.find(x => x.seed !== best.seed), nextP = rows.find(x => x.seed === best.seed && x.P !== best.P);
  return { rows, best, frames, confident: best.sc >= GCH_MINSC, ratio: other ? +(best.sc / other.sc).toFixed(2) : null, ratioP: nextP ? +(best.sc / nextP.sc).toFixed(2) : null,
    like: (P, s) => (L.has(key(P, s)) ? L.get(key(P, s)) : Math.exp(-GCH_KAPPA)) };
}
/* the page's scorer: one worker on the kernel (as chgSearch's), its 'q' scores (best over q) */
function gchScoreWorker(maps, seeds, nArg) {
  return new Promise((resolve, reject) => {
    const mod = chgSearch.mod || (chgSearch.mod = new WebAssembly.Module(Uint8Array.from(atob(CHG_WASM), c => c.charCodeAt(0))));
    const url = chgSearch.url || (chgSearch.url = URL.createObjectURL(new Blob([CHG_WORKER], { type: 'text/javascript' })));
    const w = new Worker(url), done = (f, v) => { w.terminate(); f(v); };
    w.onerror = e => done(reject, new Error('worker: ' + (e.message || 'error')));
    w.onmessage = e => { const m = e.data; if (m.type === 'error') done(reject, new Error(m.msg));
      else if (m.type === 'ready') w.postMessage({ type: 'q', seeds });
      else if (m.type === 'q') done(resolve, m.out.map(q => Math.max(...q))); };
    w.postMessage({ type: 'init', mod, S: maps.S, C: maps.C, N: nArg || GCH_N, ND: CHG_ND, K: 16, pat: null });
  });
}
async function gchSolve(G) {
  const t0 = performance.now(), yieldFn = () => (typeof chgYieldP === 'function' ? chgYieldP() : new Promise(r => setTimeout(r, 0)));
  const res = await gchRead(G.pics, G.Ps, G.src.cands, gchScoreWorker, yieldFn, G.n);
  const b = res.best;
  slog('gchRead', { tag: G.src.tag, c: +G.c.toFixed(2), n: G.n, pics: G.pics.length, frames: res.frames, ms: Math.round(performance.now() - t0),
    confident: !!res.confident, best: b ? { P: b.P, seed: (b.seed >>> 0).toString(16).padStart(8, '0'), sc: Math.round(b.sc) } : null, ratio: res.ratio, ratioP: res.ratioP,
    top: res.rows.slice(0, 6).map(x => [x.P, (x.seed >>> 0).toString(16).padStart(8, '0'), Math.round(x.sc)]) });
  // v247: a short read (GCH_NR frames) that is not clear about the seed reads again on all GCH_N frames (the kept pictures and the rest live)
  if (G.n < GCH_N && !(b && res.confident && (res.ratio == null || res.ratio >= GCH_SHORT_MIN))) {
    if (GCH.on) return;     // a newer read (a lock's replay) is under way
    slog('gchShortWeak', { tag: G.src.tag, ratio: res.ratio, sc: b ? Math.round(b.sc) : null });
    gchStart(G.c, Object.assign({}, G.src, { n: undefined, pre: (G.src.k != null && gchKept(G.src.k)) || G.pics }));
    return;
  }
  if (b && res.confident) G.src.done(res);
}
if (typeof module !== 'undefined' && module.exports) module.exports = { gchRead, gchPlace, GCH_OFF, GCH_KAPPA, GCH_MINSC, GCH_NR, GCH_SHORT_MIN };
