//@ Shared by the Time Out Timer (page_template.html) and the High Power Bounce Manipulator (powerbounce/hpbm_template.html).
//@ Web Audio beeps scheduled on the performance.now() clock. Inlined at build time (shared/inline.py); //@ lines are dropped.
let ac = null;
function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
// v106: the scheduled beep times (a series = beeps no more than BEEP_CHAIN ms apart), kept whether or not audio plays, so
// a page can tell a series that has begun (beepsInFlight) and, with BEEP_GUARD on, never cut one short (cancelBeeps)
let beepT = []; const BEEP_CHAIN = 1500; var BEEP_GUARD;     // (var: a page sets it true before this file is inlined)
//@ v331 (ChargeTime, console 12-20 09:06: the runner, "what's with the annoying and random beeping in between turns?"): a replan cancels its
//@ series and plays it again in the same task (cancelBeeps then playBeeps), up to five times a turn on the same press. With BEEP_REUSE
//@ on (a page sets it) a cancel stops the beeps that have not started only at the end of the task (a microtask: at once, before any audio
//@ plays), and a beep made again in that task on the same tone within BEEP_SAME_MS of a cancelled one keeps the cancelled one's
//@ oscillator: the countdown the runner follows goes on untouched; whatever is not made again stops. The bookkeeping (beepT) takes the
//@ new time as v330's did, so the checks on it (planKeptBolt, playBeeps' same series) see what they saw. window.__v331BeepsOff: v330's.
var BEEP_REUSE; const BEEP_SAME_MS = 5; let beepDrop = null, beepSameN = 0;
const beepReuse = () => !!BEEP_REUSE && !(typeof window !== 'undefined' && window.__v331BeepsOff);
function beepDropFlush() {
  const D = beepDrop, n = beepSameN; beepDrop = null; beepSameN = 0; let k = 0;
  if (D) for (const q of D) { try { q.o.stop(); } catch (e) {} k++; }
  if (n && typeof slog === 'function') slog('beepsKeptSame', { n, stopped: k });
}
function beepAt(perfMs, freq, dur, noTrack) {
  if (!noTrack && beepDrop) { const k = beepDrop.findIndex(q => q.freq === freq && q.dur === dur && Math.abs(q.perfMs - perfMs) < BEEP_SAME_MS);
    if (k >= 0) { const q = beepDrop.splice(k, 1)[0], now = performance.now(); beepT = beepT.filter(t => t > now - 4000); beepT.push(perfMs); beepT.sort((x, y) => x - y);
      beeps.push(q.o); beepQ.push(q); beepSameN++; beepWatch(); return; } }
  if (!noTrack) { const now = performance.now(); if (perfMs >= now - 5) { beepT = beepT.filter(t => t > now - 4000); beepT.push(perfMs); beepT.sort((x, y) => x - y); } }
  const a = audio(); if (!a) return;
  const off = beepOff(a), t = perfMs / 1000 + off; if (t < a.currentTime) return;
  const prev = beepQ.length ? beepQ.reduce((x, y) => (y.perfMs > x.perfMs ? y : x)) : null;      // v207: a series = beeps no more than BEEP_CHAIN apart
  const q = { perfMs, freq, dur, off, ser: prev && perfMs - prev.perfMs <= BEEP_CHAIN && perfMs > prev.perfMs ? prev.ser : (beepSerN = (beepSerN || 0) + 1), o: beepOsc(a, t, freq, dur) };
  beeps.push(q.o); beepQ.push(q); beepWatch();
}
function beepOsc(a, t, freq, dur) {
  const o = a.createOscillator(), g = a.createGain(); o.frequency.value = freq; o.type = 'square';
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02); return o;
}
let beeps = [];
//@ v206 (console 11-30 15:12 Final Bowser T6, checked on the video's audio: all three beeps 80 ms late, T4 / T7 within 25 ms): the audio
//@ clock can lose time against performance.now() after the beeps are scheduled (the audio thread starved under load).
//@ v207 (console 11-30 17:14 T6, on its video: the first beep 58 ms late, then v206's watchdog pulled beeps 2 and 3 in by 65 ms, so the
//@ first gap was 443 ms, not 500, and the runner pressed early on the quicker rhythm; it also moved series by 15-21 ms on jitter): the
//@ audio-to-page offset is sampled every 50 ms (the median of the last 300 ms, not a few samples minutes old), and a drift over
//@ BEEP_RESYNC moves a series only before its first beep sounds, all of it together: a series that has begun is never touched.
let beepQ = [], beepSamp = [], beepTimer = null, beepSampler = null, beepSerN = 0; const BEEP_RESYNC = 0.025;
function beepSample(a) { const now = performance.now(); beepSamp.push([now, a.currentTime - now / 1000]); while (beepSamp.length && beepSamp[0][0] < now - 300) beepSamp.shift(); }
function beepOff(a) {
  if (!beepSampler) beepSampler = setInterval(() => { if (ac && ac.state === 'running') beepSample(ac); else beepSamp = []; }, 50);
  beepSample(a); const s = beepSamp.map(x => x[1]).sort((x, y) => x - y); return s[s.length >> 1];
}
function beepWatch() {
  if (beepTimer || !beepQ.length) return;
  beepTimer = setInterval(() => {
    const a = ac, now = performance.now(), live = new Set(beepQ.filter(q => q.perfMs + q.dur * 1000 > now - 50).map(q => q.ser));
    beepQ = beepQ.filter(q => live.has(q.ser));      // a series stays (its sounded beeps too) until its last beep is over
    if (!a || !beepQ.length || a.state !== 'running') { if (!beepQ.length) { clearInterval(beepTimer); beepTimer = null; } return; }
    const cur = beepOff(a); let n = 0, lost = 0;
    // a series with a beep already sounding (or due within 25 ms) is left as it is
    for (const id of new Set(beepQ.map(q => q.ser))) {
      const S = beepQ.filter(q => q.ser === id);
      if (S.some(q => q.perfMs < now + 25) || S.every(q => Math.abs(q.off - cur) <= BEEP_RESYNC)) continue;
      for (const q of S) { lost = Math.round((q.off - cur) * 1000); try { q.o.stop(); } catch (e) {}
        const j = beeps.indexOf(q.o); q.o = beepOsc(a, q.perfMs / 1000 + cur, q.freq, q.dur); q.off = cur; if (j >= 0) beeps[j] = q.o; n++; }
    }
    if (n && typeof slog === 'function') slog('beepsResync', { n, lostMs: lost });
  }, 20);
}
// the series that has sounded its first beep and not yet its last: { tEnd: the last beep, left: beeps still to come, n }
function beepsInFlight(now) {
  now = now != null ? now : performance.now(); const T = beepT;
  for (let i = 0; i + 1 < T.length; i++) if (T[i] <= now && T[i + 1] > now && T[i + 1] - T[i] <= BEEP_CHAIN) {
    let s = i; while (s > 0 && T[s] - T[s - 1] <= BEEP_CHAIN) s--; let j = i + 1; while (j + 1 < T.length && T[j + 1] - T[j] <= BEEP_CHAIN) j++;
    return { tEnd: T[j], left: j - i, n: j - s + 1 }; }
  return null;
}
//@ v331 (test_beeps_window on v330: 5 beeps, a plan made while the last plan's series played, then a replan 48 ms off: 10 beeps queued): a
//@ cancel the guard refuses (a series has begun) kept every beep, the later series a replan had replaced too, so two countdowns played.
//@ With BEEP_REUSE the begun series alone is kept; the beeps after it go as a cancel's do (made again in the task: kept).
function beepDropAfter(tEnd) {
  const later = beepQ.filter(q => q.perfMs > tEnd + 1 && beeps.includes(q.o)); if (!later.length) return;
  const L = new Set(later.map(q => q.o)); beeps = beeps.filter(o => !L.has(o)); beepQ = beepQ.filter(q => !L.has(q.o)); beepT = beepT.filter(t => t <= tEnd + 1);
  if (typeof slog === 'function') slog('beepsCancelledAfter', { n: later.length });
  if (!beepDrop) { beepDrop = []; (typeof queueMicrotask === 'function' ? queueMicrotask : f => Promise.resolve().then(f))(beepDropFlush); } beepDrop.push(...later);
}
// o.force: cut a series that has begun (a visible STOP only); o.why: logged when a begun series is kept
function cancelBeeps(o) {
  if (BEEP_GUARD && !(o && o.force)) { const f = beepsInFlight(); if (f) { if (typeof slog === 'function') slog('beepsKept', { why: (o && o.why) || null, left: f.left, msLeft: Math.round(f.tEnd - performance.now()) }); if (beepReuse()) beepDropAfter(f.tEnd); return false; } }
  if (beeps.length && typeof slog === 'function') slog('beepsCancelled', { n: beeps.length }); const now = performance.now();
  if (beepReuse()) {     // v331: the beeps still ahead stop at the end of this task unless made again in it (beepAt)
    const later = beepQ.filter(q => q.perfMs > now + 25 && beeps.includes(q.o)), L = new Set(later.map(q => q.o));
    beeps.forEach(o => { if (!L.has(o)) try { o.stop(); } catch (e) {} });
    if (later.length) { if (!beepDrop) { beepDrop = []; (typeof queueMicrotask === 'function' ? queueMicrotask : f => Promise.resolve().then(f))(beepDropFlush); } beepDrop.push(...later); }
  } else beeps.forEach(o => { try { o.stop(); } catch (e) {} });
  beeps = []; beepQ = []; beepT = beepT.filter(t => t <= now); return true; }
