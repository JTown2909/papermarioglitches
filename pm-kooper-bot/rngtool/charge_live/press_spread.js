/* Press spread learned from the runner (the runner: "if there is more that can be added to make consistent higher let's run it").
 * Every plan scores its frames over a press spread. Up to v254 most planners used PRESS_ERR (25/50/25 over -1/0/+1, sd 0.71), and
 * pressDist() only learned from the few non-lever presses. Over the runner's 683 beeped presses in the uploaded logs (12-01..12-06)
 * the error about each lever's own mean (the bias the lever stores already remove) has sd 0.96 (MAD 0.98): -2 7%, -1 23%, 0 38%,
 * +1 27%, +2 5%. So the old spread overrated 1-frame windows and, against a wider window, picked them too often.
 * Here: a pooled store of the runner's residuals (each lever's error after its own bias; localStorage tot-pspread-v1, the last 80,
 * per lever), a spread sd from them shrunk toward the fitted prior PS_SEED_SD (PS_PRIOR_N pseudo-presses), clamped to
 * [PS_MIN_SD, PS_MAX_SD], and psPD(): a normal over -4..+4 frames with that sd. pressDist() falls back to it (and blends it in), and
 * the planners that used PRESS_ERR directly (Jr., Final Bowser T6 / T7, Phase 1 T2, the mix plan) use it.
 * window.__psOff = true: the old PRESS_ERR everywhere (tests). */
const PS_KEY = 'tot-pspread-v1', PS_KEEP = 80, PS_SEED_SD = 0.96, PS_PRIOR_N = 20, PS_MIN_SD = 0.7, PS_MAX_SD = 1.6, PS_CLIP = 4;
function psLoad() { try { const L = JSON.parse(localStorage.getItem(PS_KEY) || '[]'); return Array.isArray(L) ? L.filter(x => x && typeof x.e === 'number' && Math.abs(x.e) <= PS_CLIP) : []; } catch (e) { return []; } }
function psAdd(k, e) {
  if (typeof e !== 'number' || !isFinite(e) || Math.abs(e) > PS_CLIP) return;
  const L = psLoad().concat([{ k: String(k || '-'), e: +e.toFixed(2) }]).slice(-PS_KEEP);
  try { localStorage.setItem(PS_KEY, JSON.stringify(L)); } catch (x) {}
  psSd.cache = null;
}
function psSd() {
  if (window.__psSd != null) return window.__psSd;     // (tests)
  if (psSd.cache != null) return psSd.cache;
  const L = psLoad(), by = {}; for (const x of L) (by[x.k] = by[x.k] || []).push(x.e);
  let ss = 0, n = 0; for (const k of Object.keys(by)) { const a = by[k]; if (a.length < 2) continue; const m = a.reduce((s, v) => s + v, 0) / a.length; for (const v of a) ss += (v - m) * (v - m); n += a.length - 1; }
  const sd = Math.sqrt((PS_PRIOR_N * PS_SEED_SD * PS_SEED_SD + ss) / (PS_PRIOR_N + n));
  return (psSd.cache = Math.min(PS_MAX_SD, Math.max(PS_MIN_SD, sd)));
}
function psNormal(sd) { const out = []; let s = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); out.push([d, w]); s += w; } return out.map(([d, w]) => [d, w / s]); }
function psPD() { return window.__psOff || typeof PRESS_ERR === 'undefined' ? PRESS_ERR : psNormal(psSd()); }
/* The weak-window notice: a beeped plan whose chance with the learned spread is under PS_WEAK still beeps when it clears the runner's
 * "Best chance" setting, but the display says so (logged weakWindow), so a coin flip is never beeped silently. */
const PS_WEAK = 0.6;
function psWeakText(P) {
  const p = P && P.mix ? (P.mix.p != null ? P.mix.p : P.mix.pp) : null;
  if (p == null || !(p < PS_WEAK)) return '';
  // v262 (console 12-09 16:00, Normal Boots Goombario T4: 9% beeped on no window - no frame worked for most of the 24 states - against 1.6% blind):
  // a plan with no majority frame is a long shot, not a coin flip; it still beeps (it beats blind), the words say what it is
  if (P.mix.win === 0) { if (!P._psLong) { P._psLong = true; try { slog('longShot', { prof: P.prof || null, p: +(+p).toFixed(3), pp: P.mix.pp != null ? +(+P.mix.pp).toFixed(3) : null, blind: P.mix.blind != null ? +(+P.mix.blind).toFixed(3) : null }); } catch (e) {} }
    return 'LONG SHOT (' + Math.round(100 * p) + '% with your press spread' + (P.mix.blind != null ? ', blind about ' + Math.max(1, Math.round(100 * P.mix.blind)) + '%' : '') + '): no frame works for most of the states; the beep is still better than blind. '; }
  if (!P._psWeak) { P._psWeak = true; try { slog('weakWindow', { prof: P.prof || null, p: +(+p).toFixed(3), sd: +psSd().toFixed(2) }); } catch (e) {} }
  return 'WEAK WINDOW (' + Math.round(100 * p) + '% with your press spread): about a coin flip. ';
}
