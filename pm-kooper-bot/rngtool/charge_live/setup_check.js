/* Setup check (the runner: "what can we do to help it read the seed very accurately and consistently" / "add what would help").
 * Three parts, all quiet unless something is off:
 *  1. A capture check (button "Setup check", and once by itself a minute after watching starts): the frame timing (mean / spread of
 *     the gaps between pictures, the share over 20 ms, pictures dropped), the tab hidden, main-thread stalls, the capture size and
 *     rate, the boxes, and the capture's burst brightness against the page's curves. Each line pass / warn / fail with what to do.
 *     Logged as setupCheck.
 *  2. A per-setup brightness gain: after each locked Charge read the burst's levels as placed are compared with the profile's curve
 *     (least squares through 0 on the curve's plateau, levels 40+). Kept per profile (localStorage tot-capgain-v1, the last 12); once
 *     5+ reads agree (spread <= 0.03) on a gain 2-15% off 1, the next reads place the pictures on the curve scaled by it.
 *  3. A live warning while watching: frames arriving 20+ ms apart for 6 s (a read then may fail). Logged as frameGapWarn. */
const SC_KEY = 'tot-capgain-v1', SC_KEEP = 12, SC_MIN_N = 5, SC_MAX_SD = 0.03, SC_LO = 0.85, SC_HI = 1.15, SC_MIN_OFF = 0.02;
const SC_WARN_GAP = 20, SC_OK_GAP = 18.5, SC_WARN_POLLS = 3, SC_POLL_MS = 2000;
const SC = { t0: null, hiddenMs: 0, hiddenSince: null, hidAt: null, lt: [], win: [], arr: null, idx: 0, bad: 0, good: 0, warn: false, auto: false, camT: null, gainMemo: null };
function scLoad() { try { const o = JSON.parse(localStorage.getItem(SC_KEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function scSave(o) { try { localStorage.setItem(SC_KEY, JSON.stringify(o)); } catch (e) {} SC.gainMemo = null; }
function scMedian(a) { const b = a.slice().sort((x, y) => x - y); return b.length ? (b.length & 1 ? b[b.length >> 1] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null; }
/* one locked read's gain: the burst's levels (picture minus the pre-burst base) over the curve, on the curve's plateau */
function scReadGain(B, placed) {
  if (!B || !placed || !placed.length) return null; let sxy = 0, sxx = 0, n = 0; const seen = new Set();
  for (const [nn, d] of placed) { if (seen.has(nn)) continue; seen.add(nn); const b = B[nn - 3]; if (b == null || b < 40 || !isFinite(d)) continue; sxy += d * b; sxx += b * b; n++; }
  return n >= 6 ? sxy / sxx : null;
}
function scLearnLock(pid, placed, moved) {
  if (!pid || moved || (typeof CHG !== 'undefined' && CHG.replay && !window.__scLearnReplay)) return;
  const P = typeof CHG_PROF !== 'undefined' && CHG_PROF[pid]; if (!P || !P.bright) return;
  const g = scReadGain(P.bright(), placed); if (g == null || g < 0.6 || g > 1.6) return;
  const o = scLoad(), L = (o[pid] = (o[pid] || []).concat([+g.toFixed(4)]).slice(-SC_KEEP)); scSave(o);
  try { const a = scGain(pid); slog('capGain', { prof: pid, g: +g.toFixed(3), n: L.length, use: a.use, med: a.g != null ? +a.g.toFixed(3) : null, sd: a.sd != null ? +a.sd.toFixed(3) : null }); } catch (e) {}
}
/* the profile's learned gain: used only when enough reads agree */
function scGain(pid) {
  const L = (scLoad()[pid] || []).filter(x => isFinite(x)); if (!L.length) return { n: 0, g: null, sd: null, use: false };
  const g = scMedian(L), sd = 1.4826 * scMedian(L.map(x => Math.abs(x - g)));
  const use = !window.__scNoGain && L.length >= SC_MIN_N && sd <= SC_MAX_SD && Math.abs(g - 1) >= SC_MIN_OFF;
  return { n: L.length, g, sd, use, gc: Math.min(SC_HI, Math.max(SC_LO, g)) };
}
function scBrightAdj(B, pid) {
  if (!B || !pid) return B; const k = pid + ':' + (window.__scNoGain ? 0 : 1), M = SC.gainMemo || (SC.gainMemo = {});
  if (!(k in M)) { const a = scGain(pid); M[k] = a.use ? a.gc : null; } const g = M[k];
  return g == null ? B : B.map(b => (b == null ? b : b * g));
}
function scResetGain() { scSave({}); try { slog('capGainReset', {}); } catch (e) {} }
/* the picture timing: new gaps from the capture's own frame stats (shared/capture.js frameStat keeps V.fstat.gaps for 30 s) */
function scPoll() {
  if (typeof V === 'undefined') return; const F = V.fstat;
  if (F && F.gaps) { if (SC.arr !== F.gaps) { SC.arr = F.gaps; SC.idx = 0; } for (; SC.idx < F.gaps.length; SC.idx++) SC.win.push([performance.now(), F.gaps[SC.idx]]); }
  const now = performance.now(); while (SC.win.length && now - SC.win[0][0] > 20000) SC.win.shift();
  const on = !!(V.stream && V.camOn !== false) && !document.hidden;
  if (on && SC.camT == null) SC.camT = now; if (!V.stream) SC.camT = null;
  // the live warning: the last 6 s
  const rec = SC.win.filter(w => now - w[0] <= SC_POLL_MS + 50).map(w => w[1]);
  if (on && rec.length >= 20) { const m = rec.reduce((a, x) => a + x, 0) / rec.length;
    if (m > SC_WARN_GAP) { SC.bad++; SC.good = 0; } else if (m < SC_OK_GAP) { SC.good++; SC.bad = 0; }
    if (!SC.warn && SC.bad >= SC_WARN_POLLS) { SC.warn = true; scWarnShow(m); try { slog('frameGapWarn', { on: true, gapMs: +m.toFixed(1) }); } catch (e) {} }
    else if (SC.warn && SC.good >= 2) { SC.warn = false; scWarnShow(null); try { slog('frameGapWarn', { on: false, gapMs: +m.toFixed(1) }); } catch (e) {} } }
  // the quiet check, once: a minute after watching starts
  if (!SC.auto && SC.camT != null && now - SC.camT > 60000) { SC.auto = true; const r = scCheck(); scShow(r, false); }
}
function scWarnShow(m) {
  const b = document.getElementById('sc-warn'); if (!b) return;
  if (m == null) { b.hidden = true; return; }
  b.hidden = false; b.textContent = 'Frames are arriving ' + Math.round(m) + ' ms apart (should be about 17): a Charge read or lightning read may fail. Close other tabs or windows, lower the OBS encoder load, and keep this tab visible.';
}
function scGapStats(gaps) {
  const G = gaps.filter(g => g > 0 && g < 200); if (G.length < 30) return null;
  const m = G.reduce((a, x) => a + x, 0) / G.length, sd = Math.sqrt(G.reduce((a, x) => a + (x - m) * (x - m), 0) / G.length);
  const over = G.filter(g => g > 20).length / G.length, drop = G.filter(g => g > 25).reduce((a, g) => a + Math.round(g / 16.68) - 1, 0);
  return { n: G.length, m, sd, over, drop, fps: 1000 / m };
}
const SC_PROF_NAME = { fb1: 'Final Bowser phase 2 T1-T4', fb2: 'Final Bowser phase 2 T6', fbp1: 'Final Bowser Phase 1', hw: 'Hallway (Ultra Boots)', nbhw: 'Hallway (Normal Boots)', jr: 'Jr. Troopa', dup: 'Duplighosts' };
function scCheck() {
  const items = [], add = (k, st, msg) => items.push({ k, st, msg }), now = performance.now(), watching = typeof V !== 'undefined' && !!V.stream;
  if (!watching) add('capture', 'warn', 'Not watching yet: press Start watching, then run the check again during the game.');
  else {
    // timing
    const s = scGapStats(SC.win.map(w => w[1]));
    if (!s) add('frames', 'warn', 'Not enough pictures yet to judge the timing: run the check again after 20 s of watching.');
    else { const txt = 'frames ' + s.m.toFixed(1) + ' ms apart on average (about ' + Math.round(s.fps) + ' fps), spread ' + s.sd.toFixed(1) + ' ms, ' + Math.round(100 * s.over) + '% over 20 ms, ' + s.drop + ' dropped in the last ' + Math.round((now - SC.win[0][0]) / 1000) + ' s';
      if (s.m < 18 && s.over < 0.03) add('frames', 'pass', 'Timing good: ' + txt + '.');
      else if (s.m < 21 && s.over < 0.10) add('frames', 'warn', 'Timing a little uneven: ' + txt + '. Close other tabs, and if OBS is recording or streaming, lower its encoder load.');
      else add('frames', 'fail', 'Pictures are arriving late: ' + txt + '. Reads will fail like this. Close other tabs and programs, lower the OBS encoder preset or bitrate, keep this tab visible, and turn on hardware acceleration in Chrome.'); }
    // size and rate
    try { const [w, h] = dims(); const tr = V.stream.getVideoTracks && V.stream.getVideoTracks()[0], st = tr && tr.getSettings ? tr.getSettings() : {};
      if (w && h && (w < 640 || h < 480)) add('size', 'fail', 'The capture comes in at ' + w + '×' + h + ', smaller than the game picture: feed it at its full size (640×480 or larger), without cropping or scaling down.');
      else if (w && h) add('size', 'pass', 'Capture size ' + w + '×' + h + '.');
      if (st.frameRate && st.frameRate < 50) add('rate', 'fail', 'The video source reports ' + Math.round(st.frameRate) + ' fps: set the OBS Virtual Camera / capture to 60 fps.'); } catch (e) {}
    // stalls
    const lt = SC.lt.filter(t => now - t[0] < 120000), big = lt.filter(t => t[1] >= 300).length;
    if (lt.length >= 20 || big >= 5) add('stalls', 'fail', 'The page stalled ' + lt.length + ' times in the last 2 minutes (' + big + ' over 0.3 s): this computer is busy. Close other programs and tabs.');
    else if (lt.length >= 6) add('stalls', 'warn', 'The page stalled ' + lt.length + ' times in the last 2 minutes: close other tabs if reads are slow.');
    else add('stalls', 'pass', 'No real stalls (' + lt.length + ' short ones in 2 minutes).');
  }
  // hidden
  const hid = SC.hiddenMs + (SC.hiddenSince != null ? now - SC.hiddenSince : 0);
  if (document.hidden) add('hidden', 'fail', 'This tab is hidden: Chrome slows hidden tabs. Keep it visible (its own window, not minimised or behind another tab).');
  else if (SC.hidAt != null && now - SC.hidAt < 600000) add('hidden', 'warn', 'This tab was hidden for ' + Math.round(hid / 1000) + ' s recently: keep it visible while you play.');
  else add('hidden', 'pass', 'Tab visible.');
  // boxes
  try { const saved = !!localStorage.getItem('tot-boxes'); const c = V.boxes && V.boxes.coin;
    if (!c || !saved) add('boxes', 'warn', 'The coin box has never been placed on this computer: draw it over the coin (Draw coin box) before the run.');
    else if (watching && V.coinQuiet) add('boxes', 'warn', 'No coin shine seen for a while: if the coin is on screen, check the coin box sits on it.');
    else add('boxes', 'pass', 'Coin box placed.'); } catch (e) {}
  // brightness
  const o = scLoad(), ps = Object.keys(o).filter(k => (o[k] || []).length);
  if (!ps.length) add('bright', 'pass', 'Brightness: no locked Charge reads yet to compare (the page learns it from your own reads).');
  for (const pid of ps) { const a = scGain(pid), nm = SC_PROF_NAME[pid] || pid; if (a.g == null) continue;
    const pct = Math.round(100 * (a.g - 1)), lv = Math.round(60 * (a.g - 1)), dir = pct >= 0 ? 'brighter' : 'darker', base = nm + ': the Charge burst reads ' + Math.abs(pct) + '% ' + dir + ' than the page expects (about ' + Math.abs(lv) + ' levels, ' + a.n + ' reads, spread ' + (100 * a.sd).toFixed(1) + '%)';
    if (a.n < SC_MIN_N) add('bright', 'pass', base + '. Needs ' + SC_MIN_N + ' reads before it is used.');
    else if (a.sd > SC_MAX_SD) add('bright', 'warn', base + ': the reads disagree, so it is not used. Keep the capture card\'s brightness, contrast and colour fixed, and turn off auto brightness, sharpening and image enhancement.');
    else if (Math.abs(a.g - 1) >= 0.05) add('bright', 'warn', base + '. The page now corrects for it, but turn off auto brightness, sharpening or enhancement on the capture card, and keep its settings the same between runs.');
    else add('bright', 'pass', base + (a.use ? ', corrected for.' : '.')); }
  const worst = items.some(i => i.st === 'fail') ? 'fail' : items.some(i => i.st === 'warn') ? 'warn' : 'pass';
  const r = { worst, items };
  try { slog('setupCheck', { worst, items: items.map(i => ({ k: i.k, st: i.st, msg: i.msg.slice(0, 220) })) }); } catch (e) {}
  return r;
}
function scShow(r, all) {
  const el = document.getElementById('sc-out'); if (!el) return;
  const list = all ? r.items : r.items.filter(i => i.st !== 'pass');
  if (!list.length) { el.hidden = !all; if (all) el.textContent = 'Setup check: everything looks good.'; return; }
  el.hidden = false; el.textContent = '';
  const h = document.createElement('strong'); h.textContent = 'Setup check: ' + (r.worst === 'pass' ? 'everything looks good' : r.worst === 'warn' ? 'a few things to look at' : 'this will cause failed reads'); el.appendChild(h);
  for (const i of list) { const d = document.createElement('div'); d.textContent = (i.st === 'pass' ? 'OK  ' : i.st === 'warn' ? 'Check  ' : 'Fix  ') + i.msg; d.style.color = i.st === 'fail' ? '#c62828' : i.st === 'warn' ? '#b26a00' : ''; el.appendChild(d); }
}
function scInit() {
  if (SC.t0 != null) return; SC.t0 = performance.now();
  if (document.hidden) { SC.hiddenSince = SC.t0; SC.hidAt = SC.t0; }
  document.addEventListener('visibilitychange', () => { const t = performance.now(); if (document.hidden) { SC.hiddenSince = t; SC.hidAt = t; } else if (SC.hiddenSince != null) { SC.hiddenMs += t - SC.hiddenSince; SC.hiddenSince = null; } });
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.duration >= 100) { SC.lt.push([performance.now(), e.duration]); if (SC.lt.length > 500) SC.lt.shift(); } }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  const b = document.getElementById('sc-run'); if (b) b.onclick = () => scShow(scCheck(), true);
  const z = document.getElementById('sc-reset'); if (z) z.onclick = () => { scResetGain(); scShow(scCheck(), true); };
  setInterval(() => { try { scPoll(); } catch (e) {} }, SC_POLL_MS);
}
setTimeout(() => { try { scInit(); } catch (e) {} }, 0);
