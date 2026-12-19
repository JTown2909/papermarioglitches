/* v327.1 (charge_live/README.md v327.1): the Charge reader after a late or false trigger. HighCaps v37 Final Bowser phase 2 Super Charge log
 * 12-19 16:09 (the session log in the uploads: its two kept reads; no pictures are stored here, the test skips without it), on ChargeTime's
 * page and the High Caps page (the same reader):
 *  1. read ...i8wcxi ("not seen: no Mario", its scan's best its first picture: -250 ms, NCC 0.86): Mario standing is found before the trigger
 *     and the read placed again from 4 frames after it (chgLateTrig: 3-4 frames late); window.__chgNoLateTrig: none; with Mario where the
 *     trigger has him (the read placed from there) nothing moves;
 *  2. read ...lmy6aw (the Jump menu opening triggered it 1.1 s before the confirm; the bar hid at +0.95 s, the burst rose from +1.45 s): its
 *     pictures through the live reader with that bar hide: the capture given up at the hide, the reader armed from it, and the burst triggers
 *     at +1.4..1.6 s (chgHideRestart); window.__chgNoHideRestart: the capture runs on (v327, the burst never read);
 *  3. a replay of each read gives what v327 gave (a kept read that searched: the same best, the same state).
 * usage: node test_v327_1_charge_retrigger.js   (TOT_OUT=... the build, with high_caps_standalone.html) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LOG = ['/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/ae0b3f26-HighCaps-v37-final-bowser-p2-sc-2026-12-19_16-09-06.json', '/dev/shm/hclaki.a6YF/fb2sc_1609.json'].find(f => fs.existsSync(f));
if (!LOG) { console.log('(skipped: no HighCaps 12-19 16:09 log)'); process.exit(77); }
const FX = { caps: JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures, v327: { i8wcxi: { state: 'nolock', best: ['a75a48d4', 1544] }, lmy6aw: { state: 'notseen', best: null } } };     // (v327's replays, this machine)
const capOf = s => FX.caps.find(c => c.id.endsWith(s));
(async () => {
  const D = process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
  const pages = [['ChargeTime', path.join(D, 'timeout_timer_standalone.html')], ['High Caps', path.join(D, 'high_caps_standalone.html')]].filter(([, f]) => fs.existsSync(f));
  if (!pages.length) { ok(false, 'no page build in ' + D); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const open = async f => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + f); await p.waitForTimeout(800); return p; };
  // the read's pictures as the reader's frames (as chgReplay builds them), on page time t0 for the trigger picture
  const SETUP = `async (cap, t0) => { const ev = window.__tot.v111.ev, Ys = []; for (const b of cap.pics) Ys.push(await window.__tot.chgPicDecode(b, cap.fmt)); window.__Ys = Ys;
    return ev('(() => { CHG.prof = CHG_PROF.fb2; return 1; })()'); }`;
  for (const [name, file] of pages) {
    // 1. the late trigger
    for (const off of [false, true]) { const p = await open(file), c = capOf('i8wcxi');
      const r = await p.evaluate(async ([cap, off]) => { const T = window.__tot, ev = T.v111.ev, Ys = []; for (const b of cap.pics) Ys.push(await T.chgPicDecode(b, cap.fmt));
        window.__chgNoLateTrig = off; const t0 = performance.now() - 5000; window.__F = cap.F.map(e => ({ t: t0 + e[0], m: e[1], fresh: e[2], Y: e[3] >= 0 ? Ys[e[3]] : null }));
        return JSON.parse(ev(`(() => { CHG.prof = CHG_PROF.fb2; CHG.frames = window.__F; CHG.trig = { t: ${t0}, tRaw: ${t0}, n: 3, i: ${cap.trig.i}, base: ${cap.trig.base} }; const n0 = SLOG.length, moved = chgLateTrig(), T = CHG.trig;
          const L = SLOG.slice(n0).filter(e => e.ev === 'chargeTrigLate'); const again = moved ? chgLateTrig() : null; CHG.frames = []; CHG.trig = null; return JSON.stringify({ moved, dMs: Math.round(T.t - ${t0}), late: T.late || null, L, again }); })()`)); }, [c, off]);
      if (!off) ok(r.moved && r.late >= 3 && r.late <= 4.5 && r.dMs < -90 && r.dMs > -160 && r.L.length === 1 && r.again === false, '1. ' + name + ': ...i8wcxi\'s trigger ' + r.late + ' frames late (Mario standing ' + (r.L[0] && r.L[0].standMs) + ' ms before it): placed again ' + r.dMs + ' ms (frame 3), once');
      else ok(!r.moved && r.dMs === 0, '1. ' + name + ': window.__chgNoLateTrig: not moved (v327: "no Mario")');
      await p.close(); }
    { const p = await open(file), c = capOf('i8wcxi');     // a trigger already where Mario has his frame -1: not moved
      const r = await p.evaluate(async cap => { const T = window.__tot, ev = T.v111.ev, Ys = []; for (const b of cap.pics) Ys.push(await T.chgPicDecode(b, cap.fmt));
        const k = 8, t0 = performance.now() - 5000; window.__F = cap.F.map(e => ({ t: t0 + e[0] - cap.F[k][0], m: e[1], fresh: e[2], Y: e[3] >= 0 ? Ys[e[3]] : null }));
        return ev(`(() => { CHG.prof = CHG_PROF.fb2; CHG.frames = window.__F; CHG.trig = { t: ${t0}, tRaw: ${t0}, n: 3, i: 8, base: 82 }; const m = chgLateTrig(); CHG.frames = []; CHG.trig = null; return m; })()`); }, c);
      ok(r === false, '1. ' + name + ': the same read triggered 4 frames after Mario stood: not moved'); await p.close(); }
    // 2. the bar hide inside a false capture
    for (const off of [false, true]) { const p = await open(file), c = capOf('lmy6aw');
      const r = await p.evaluate(async ([cap, off]) => { const T = window.__tot, ev = T.v111.ev, Ys = []; for (const b of cap.pics) Ys.push(await T.chgPicDecode(b, cap.fmt));
        window.__chgNoHideRestart = off; window.__pics = cap.F.map(e => [e[0], e[1], e[3] >= 0 ? Ys[e[3]] : null]); window.__hideMs = cap.hideMs;
        return JSON.parse(ev(`(() => { const t0 = performance.now() - 8000, hide = t0 - window.__hideMs, P = CHG_PROF.fb2; CHG.state = 'armed'; CHG.prof = P; CHG.armP = P; CHG.hideT = t0 - 900; CHG.ring = []; CHG.means = []; CHG.frames = []; CHG.trig = null;
          const n0 = SLOG.length, out = { trig0: null, hide: Math.round(hide - t0) }; let last = null, Y = null;
          for (const [dt, m, y] of window.__pics) { const t = t0 + dt; if (y) Y = y; if (last != null && last < hide && t >= hide && CHG.state === 'capture' && !window.__chgNoHideRestart) chgHideRestart(hide); last = t;
            chgPic(t, m, Y, 0); if (out.trig0 == null && CHG.trig) out.trig0 = Math.round(CHG.trig.tRaw - t0); }
          out.state = CHG.state; out.trig = CHG.trig ? Math.round(CHG.trig.tRaw - t0) : null; out.L = SLOG.slice(n0).filter(e => /^charge/.test(e.ev)).map(e => e.ev);
          if (CHG.workers) { CHG.workers.forEach(w => w.terminate()); CHG.workers = null; } CHG.state = 'idle'; CHG.frames = []; CHG.trig = null; CHG.early = null; return JSON.stringify(out); })()`)); }, [c, off]);
      if (!off) ok(r.trig0 === 0 && r.L.includes('chargeHideRestart') && r.state === 'capture' && r.trig >= 1400 && r.trig <= 1620, '2. ' + name + ': ...lmy6aw: the menu\'s capture (from 0) given up at the bar hide (+' + r.hide + ' ms), the burst read from +' + r.trig + ' ms (' + r.L.join(', ') + ')');
      else ok(r.trig === 0 && !r.L.includes('chargeHideRestart'), '2. ' + name + ': window.__chgNoHideRestart: the menu\'s capture runs on (trigger ' + r.trig + ', v327)');
      await p.close(); }
    // 3. the replays (no live bar hide, Mario where the reads placed him): as v327
    for (const s of ['i8wcxi', 'lmy6aw']) { const p = await open(file), c = capOf(s);
      const r = await p.evaluate(async cap => { const T = window.__tot, ev = T.v111.ev; if (!window.__hcPage) T.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)"));
        const n0 = ev('SLOG.length'), r = await T.chgReplay(cap, { fb2: true, maxAlts: 0 }); return { state: r.state, best: r.best && [r.best.seed, Math.round(r.best.score || 0)], late: ev('SLOG.slice(' + n0 + ').some(e => e.ev === "chargeTrigLate")') }; }, c);
      const want = FX.v327[s]; ok(r.state === want.state && JSON.stringify(r.best) === JSON.stringify(want.best), '3. ' + name + ': ...' + s + ' replayed: ' + r.state + (r.best ? ' (best ' + r.best.join(' ') + ')' : '') + ' as v327' + (r.late ? ', placed again' : ''));
      await p.close(); }
  }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
