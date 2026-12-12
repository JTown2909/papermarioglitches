/* v249 (console 12-05 17:56, Normal Boots Goombario phase 2: T4's and T7's Super Charge reads ended at noise (best 1754 / 1762, 1.0x)
 * and the page beeped nothing after T3. Each true seed was on the stream from the turn's last lock: T4's 3a641227 1484 steps after T2's
 * 55930523 (31.8 s between their rays), T7's 55091615 5090 steps after T4's (82.3 s), and searched there it locks at 6137 / 2341 with
 * every runner-up off its stream far behind. Nine console lock-to-lock pairs of this route (Dec 1-5, 12.4-91.1 s, plus these two) ran
 * 46-64 steps a second): a Super Charge read on this route searches the window after the last Super Charge lock first (the narrowed
 * search, as T6 after a carried seed), the full search after it if that does not lock. */
/* a pick with no runner-up off its stream among the scored (the narrowed search scores only the candidates its bounds keep): it stands at
 * FB2_NBG_LONE, past every fb2 full search's noise best (1700-1900 on the kept no-locks) - T4's true seed 6137 had none */
const FB2_NBG_LONE = 3500;
const FB2_NBG_RATE = [40, 68], FB2_NBG_PAD = [150, 250], FB2_NBG_SEC = [5, 120];     // (past 120 s: Phase 1 to phase 2, ~21.7k steps in 131-134 s, the full search)
function fb2NbgWin(sec) {
  if (!(sec >= FB2_NBG_SEC[0] && sec <= FB2_NBG_SEC[1])) return null;
  return [Math.max(1, Math.round(FB2_NBG_RATE[0] * sec - FB2_NBG_PAD[0])), Math.round(FB2_NBG_RATE[1] * sec + FB2_NBG_PAD[1])];
}
/* v270 (console 12-12 16:01: phase 2 T2's Super Charge was searched first in the window after phase 1 T1's lock, 90.8 s back across the
 * phase change - the practice ROM's warp, a status-bar break of 20.8 s - and missed (2.5 s), then the full search; the kept read locks
 * c7515b2a on the full search alone): a status-bar break since the last lock (the phase change, a save loaded) leaves its stream - the
 * full search goes first. window.__nbgCarryBrk: v269 (the window whatever the breaks) */
function fb2NbgBrk() {
  if (window.__nbgCarryBrk || typeof fbBreaksSince !== 'function' || !FB2_T6 || !CHG.trig) return false;
  const n = fbBreaksSince(FB2_T6.t, CHG.trig.t); if (!n) return false;
  if (fb2NbgBrk.logged !== CHG.trig.t) { fb2NbgBrk.logged = CHG.trig.t; slog('fb2NbgCandsBreak', { from: (FB2_T6.seed >>> 0).toString(16).padStart(8, '0'), sec: +((CHG.trig.t - FB2_T6.t) / 1000).toFixed(2), brks: n }); }
  return true;
}
// (the early stage 1 is skipped when this window will be searched first, as T6's narrowed read skips it)
function fb2NbgCarryOn() {
  const z = typeof isRoute === 'function' && isRoute() && RT()[routeStep];
  if (!z || !z.nbg || z.turn !== 'fb2_k' || z.nbgCarry || window.__noNbgCarry || typeof FB2_T6 === 'undefined' || !FB2_T6 || !CHG.trig) return false;
  return !!fb2NbgWin((CHG.trig.t - FB2_T6.t) / 1000) && !fb2NbgBrk();
}
function fb2NbgCands() {
  const z = typeof isRoute === 'function' && isRoute() && RT()[routeStep];
  if (!z || !z.nbg || z.turn !== 'fb2_k' || z.nbgCarry || window.__noNbgCarry) return null;     // (__noNbgCarry: tests)
  if (typeof FB2_T6 === 'undefined' || !FB2_T6 || !CHG.trig) return null;
  const sec = (CHG.trig.t - FB2_T6.t) / 1000, w = fb2NbgWin(sec); if (!w || fb2NbgBrk()) return null;
  const out = []; let x = FB2_T6.seed >>> 0; for (let i = 0; i < w[0]; i++) x = fbAdv(x);
  for (let n = w[0]; n <= w[1]; n++) { out.push(x >>> 0); x = fbAdv(x); }
  slog('fb2NbgCands', { from: (FB2_T6.seed >>> 0).toString(16).padStart(8, '0'), sec: +sec.toFixed(2), lo: w[0], hi: w[1], cands: out.length, turn: z.nbg });
  return out;
}
