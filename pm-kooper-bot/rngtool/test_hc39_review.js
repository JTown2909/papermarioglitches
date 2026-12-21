/* High Caps v39: the post-press review, the exact counts and each bounce's landing, the one Final Bowser phase 2 entry, and the 12-20 phase 2
 * logs (fixtures/hc39_console_1220.json; high_caps/README.md v39).
 *  1. pure: reviewOf (hc_count.js) builds ChargeTime's pressShow object (src 'press': the plan's frames, the aimed frame, the frame hit,
 *     works / edge), the count moves the hit to its frame; timesText (hc_max.js) lands hit k on d + 44 + 26 (k - 1) for Lakilester,
 *     d + 51 for Blooper, d + 45 for phase 2, the Boots' rhythm; exactAt gives the top state's count and its own chance.
 *  2. the logs: 09:01 locked (chargeLock, fb2Lock 53 states) and went "outside" (fb2DnOutside) with no screen close / Do Nothing confirm
 *     and no plan or beep after it in 50 s; 08:59's second read "no Mario" at NCC 0.89 (the early stage's veto).
 *  3. the page (TOT_OUT): a press on a Lakilester plan shows the review (the strip on the press, "you ✓/✗", the % box, the strip line),
 *     the bounce's count moves it, the next series ends it, nothing on the page moves; the countdown's bounce line; no "N+" in High Caps'
 *     panels; one Final Bowser phase 2 entry (a saved 'fb2' loads as it), both reads on (coin shines to the coin read without a Super
 *     Charge lock, to the carry with one); the 08:59 read replayed with the early stage's veto: v39 searches it (cdbbea55), v38 did not
 *     (needs the 08:59 log with its pictures in the uploads; skipped without).
 * usage: node test_hc39_review.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const CNT = require(path.join(HC, 'hc_count.js')), MAX = require(path.join(HC, 'hc_max.js'));
const F39 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc39_console_1220.json'), 'utf8'));

// ---- 1. pure
{ const rows = [[5, 5, 9, 9, 10, 4, 5], [5, 9, 9, 9, 4, 4, 5]], w = [3, 1];
  const r = CNT.reviewOf({ rows, w, first: 100, d: 103, K: 9, n: 9, off: 0.3, sure: true, rate: 33.43, boss: 'laki', t: 1 });
  ok(r.src === 'press' && r.target === 103 && r.works && r.w.start === 102 && r.w.end === 104 && r.cap.join() === '5,5,9,9,10,4,5' && r.chance[4] === 0.75 && Math.abs(r.hit - 103.3) < 1e-9 && !r.edge,
    '1. reviewOf: the plan\'s window 102-104 (half the weight or more), the hit 103.3 inside (works), per-frame chance and the top state\'s counts (' + r.cap.join(',') + ')');
  const m = CNT.reviewOf({ rows, w, first: 100, d: 103, K: 9, n: 9, off: 2.2, sure: false, rate: 33.43 }), t = CNT.reviewOf({ rows, w, first: 100, d: 103, K: 9, n: 9, off: 2.2, sure: false, truthE: 2, truthC: 4, rate: 33.43 });
  ok(!m.works && m.edge && t.hit === 105 && !t.works && !t.edge && t.truth === 4, '1. an unsure read is shown on the edge; the bounce\'s count (4 on 105) moves the hit there, a miss'); }
{ const T = MAX.bounceTimes('laki', 1000, 3, 33.43, 26), B = MAX.bounceTimes('blooper', 0, 2, 33.43, 27), F = MAX.bounceTimes('fb2c', 0, 1, 33.43, 26);
  const s = MAX.timesText('laki', 996, 10, 33.43, 26);
  ok(T.map(x => x.f).join() === '1044,1070,1096' && Math.abs(T[0].s - 1.471) < 0.001 && B.map(x => x.f).join() === '51,78' && F[0].f === 45 && /^10 bounces from the target A on frame 996: bounce 1 lands \+1\.47 s · 2 lands \+2\.34 s/.test(s) && /10 is the last/.test(s) && !/\d\+/.test(s.replace(/\+\d/g, '')),
    '1. landings: Lakilester d + 44 + 26 (k - 1) (1044, 1070, 1096; +1.47 s first), Blooper d + 51 + per, phase 2 d + 45: "' + s.slice(0, 110) + '…"');
  const x = MAX.exactAt([Int8Array.from([5, 10, 9, 9]), Int8Array.from([5, 9, 10, 4])], [3, 1], 1, [[-1, 0.25], [0, 0.5], [1, 0.25]]);
  ok(x.n === 10 && Math.abs(x.pN - (3 * 0.5 + 1 * 0.25) / 4) < 1e-9, '1. exactAt: the top state\'s count on the frame (10) and its chance with the spread (' + x.pN.toFixed(3) + ')'); }

// ---- 2. the logs
{ const A = F39.logs.fb2sc_0901.events, lk = A.find(e => e.ev === 'chargeLock'), fl = A.find(e => e.ev === 'fb2Lock'), out = A.find(e => e.ev === 'fb2DnOutside');
  const after = A.filter(e => e.t > lk.t), last = A[A.length - 1].t;
  ok(lk && fl && fl.states === 53 && out && out.t - lk.t < 10 && !after.some(e => /^(screenClosed|fb2Confirm|hcMaxPlan|hcMaxBeep|fb2T7|hcScStart)/.test(e.ev)) && last - lk.t > 45000,
    '2. 09:01: locked (' + fl.states + ' states, kSeen ' + fl.kSeen + '), "outside" at once, then ' + ((last - lk.t) / 1000).toFixed(0) + ' s with no screen close, no Do Nothing confirm, no plan: the old entry\'s T6 flow waits for a Strategies screen the page never saved (the video: Do Nothing ' + F39.video.fb2sc_0901.doNothingMenu.join('-') + ' s, target screen ' + F39.video.fb2sc_0901.targetScreen.join('-') + ' s)');
  const B = F39.logs.fb2sc_0859.events.filter(e => e.ev === 'chargeNotSeen');
  ok(B.length === 2 && B[0].marioNcc < 0.25 && B[0].scan.some(([ms, n]) => ms > 50 && n > 0.8) && B[1].marioNcc >= 0.5 && B[1].scan.some(([ms, n]) => ms < -150 && n > 0.8),
    '2. 08:59: read 1 "no Mario" (NCC ' + B[0].marioNcc + ', Mario standing ' + B[0].scan.filter(([, n]) => n > 0.8).map(([ms]) => '+' + ms).join(', ') + ' ms after the trigger: it came ~10 frames early, the capture ends before the rays do); read 2 "no Mario" with Mario at NCC ' + B[1].marioNcc + ' on the full read: only the early stage\'s veto said so'); }

// ---- 3. the page
(async () => {
  const D = process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', page = path.join(D, 'high_caps_standalone.html');
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('(3 skipped: no playwright)'); return done(); }
  if (!fs.existsSync(page)) { console.log('(3 skipped: no page at ' + page + ')'); return done(); }
  const br = await chromium.launch(), errs = [];
  const open = async init => { const pg = await br.newPage({ viewport: { width: 1440, height: 900 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(s => { try { localStorage.clear(); if (s) for (const k in s) localStorage.setItem(k, s[k]); } catch (e) {} }, init || null); await pg.goto('file://' + page); await pg.waitForTimeout(1500); return pg; };
  { const pg = await open();
    const r = await pg.evaluate(async () => {
      const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, wait = ms => new Promise(z => setTimeout(z, ms));
      const box = () => { const o = {}; for (const id of ['hc-count', 'strip', 'hc-max-out', 'pct-box', 'hc-panel', 'hc-fight']) { const e = $(id); if (e) { const b = e.getBoundingClientRect(); o[id] = [Math.round(b.top), Math.round(b.height)]; } } if (o['hc-panel']) o['hc-panel'] = o['hc-panel'][0]; return JSON.stringify(o); };     // (the panel's top; its status paragraph below the strip is free text, as in v38)
      const o = { ver: $('ver') && $('ver').textContent }; set('hc-boss', 'laki'); await wait(300);
      const c0 = { w: 1, s: 0x1234abcd, nf: 0, nc: 7, f0: 0 };
      window.hcxSetLock('laki', { t0: performance.now() - 5000, rate: 33.43, rate0: 33.43, anch: [], canch: [], cands: [c0], unconf: false });
      const B = window.__hc.HC_BOSSES.laki; let d = Math.ceil(B.frameNow(performance.now())) + 120; while (B.bounces(c0, d) < 6) d++;
      const n = B.bounces(c0, d);
      window.HCXL.plan = { id: 'laki', d, g: n, n, p: 0.5, pp: 1, dist: {}, hi: n, tPress: B.pressT(d), made: performance.now(), states: 1 };
      await wait(400); o.box0 = box(); o.tl = $('hc-count-rd').textContent; o.d = d; o.n = n;
      const hcAll = () => ['hc-panel', 'hc-count', 'hc-max-out', 'hc-side', 'hc-fight'].map(id => ($(id) || {}).innerText || '').join(' | ');
      o.plus = (hcAll().match(/\b\d+\+(?!\d)/g) || []);
      // the press: 1.2 frames late, learned
      window.hcOnPress({ err: 1.2, bias: 0, boss: 'laki', rate: 33.43, cue: 'vanish', u: 1, at: performance.now(), learned: true });
      await wait(500); const st = window.__tot.v106.st(); o.ps = st.pressShow ? { src: st.pressShow.src, hit: st.pressShow.hit, works: st.pressShow.works, target: st.pressShow.target, got: st.pressShow.got } : null;
      o.sd = window.hcxStripData(); o.sd = o.sd ? { src: o.sd.src, target: o.sd.target } : null; o.view = window.HCXS.view;
      o.pct = $('pct-big').textContent + ' / ' + $('pct-small').textContent; o.tl2 = $('hc-count-rd').title; o.box1 = box();
      o.line = window.__tot.stripState ? (window.__tot.stripState() || {}).text : null;
      // the bounce's count: a frame 3 off the read gives it
      let want = null, wantF = null; for (const e of [3, -3, 4, -4, 2, -2]) { const v = B.bounces(c0, d + e); let k = 0; for (let x = -4; x <= 4; x++) if (B.bounces(c0, d + x) === v) k++; if (k === 1) { want = v; wantF = d + e; break; } }
      window.hcOnBounce(want, { ms: 5000, src: 'lakiHide' }); await wait(400); o.wantF = wantF;
      o.ps2 = st.pressShow ? { hit: st.pressShow.hit, truth: st.pressShow.truth, works: st.pressShow.works } : null; o.box2 = box(); o.want = want;
      // the next series ends it
      window.__hcPage.playBeeps(performance.now() + 3000); await wait(400); o.after = !!(st.pressShow && st.pressShow.src === 'press') || !!window.hcReviewNow(); window.__hcPage.cancelBeeps({ force: true });
      window.__hcNoReview = true; window.hcOnPress({ err: 0, bias: 0, boss: 'laki', rate: 33.43, cue: 'vanish', u: 1, at: performance.now(), learned: true }); await wait(200); o.off = !!window.hcReviewNow(); delete window.__hcNoReview;
      window.hcxSetLock('laki', null);
      // one phase 2 entry, both reads
      const vis = [...$('hc-boss').options].filter(x => !x.hidden).map(x => x.value); o.vis = vis; set('hc-boss', 'fb2c'); await wait(300);
      o.scOn = window.__hcSc.on(); o.p2hidden = !$('hc-p2read') || $('hc-p2read').parentNode.hidden;
      const n0 = window.HCFB2X.taps.length; window.hcxShine(performance.now()); window.hcxShine(performance.now() + 800); o.coinTaps = window.HCFB2X.taps.length - n0;
      window.__hcSc.X.lock = { at: performance.now(), t0: performance.now() - 3000, rate: 33.43, hyps: [] }; const n1 = window.HCFB2X.taps.length, s1 = window.HCSCX.taps.length;
      window.hcxShine(performance.now() + 1600); o.scTaps = [window.HCFB2X.taps.length - n1, window.HCSCX.taps.length - s1]; window.__hcSc.reset('');
      o.status = (window.hcxStatus() || '').replace(/<[^>]+>/g, '').slice(0, 160);
      return o; });
    console.log('   ' + JSON.stringify({ d: r.d, n: r.n, ps: r.ps, ps2: r.ps2, pct: r.pct, line: r.line, vis: r.vis, coinTaps: r.coinTaps, scTaps: r.scTaps }).slice(0, 700));
    ok(/^v\d+$/.test(r.ver) && +r.ver.slice(1) >= 39, '3. the header says ' + r.ver + ' (v39+; v40: the v338 build)');
    ok(/^Plan: \d+ bounces from the target A on frame \d+: bounce 1 lands \+1\.47 s · 2 lands \+2\.34 s/.test(r.tl), '3. the countdown\'s bounce line on a plan: "' + r.tl.slice(0, 100) + '…"');
    ok(!r.plus.length, '3. no "N+" in High Caps\' panels (' + (r.plus.join(' ') || 'none') + ')');
    ok(r.ps && r.ps.src === 'press' && r.ps.target === r.d && Math.abs(r.ps.hit - (r.d + 1.2)) < 1e-6 && r.sd && r.sd.src === 'press' && r.view && r.view.review && /last press/.test(r.line || ''), '3. after the press: the page\'s own post-press review (st.pressShow, the strip on it, hit ' + (r.ps && r.ps.hit.toFixed(1)) + ' on the plan ' + r.d + ', got ' + (r.ps && r.ps.got) + '), the strip line "' + r.line + '", the % box "' + r.pct + '"');
    ok(/^Last press: .* — Last press \(frame \d+\): \d+ bounces? from the target A/.test(r.tl2), '3. after the press the line is the readout, its tooltip the readout and the landings from the frame hit: "' + r.tl2.slice(0, 140) + '…"');
    ok(r.ps2 && r.ps2.truth === r.want && r.ps2.hit === r.wantF, '3. the bounce\'s count (' + r.want + ', given only by frame ' + r.wantF + ' near the plan) moves the review\'s hit there (' + (r.ps2 && r.ps2.hit) + ')');
    ok(r.box0 === r.box1 && r.box1 === r.box2, '3. nothing moves: ' + r.box0 + (r.box0 === r.box1 && r.box1 === r.box2 ? '' : ' | ' + r.box1 + ' | ' + r.box2));
    ok(!r.after && !r.off, '3. the next series ends the review; window.__hcNoReview: none');
    ok(r.vis.join() === 'blooper,laki,fb2c' && r.scOn && r.p2hidden, '3. one Final Bowser phase 2 entry (' + r.vis.join(', ') + '), the Super Charge read on with it, no Phase 2 read choice');
    ok(r.coinTaps === 2 && r.scTaps.join() === '0,1' && /every read on/.test(r.status), '3. coin shines go to the coin + lightning read without a Super Charge lock, to the carry with one: "' + r.status.slice(0, 90) + '…"');
    await pg.close(); }
  { const pg = await open({ 'hc-settings-v1': JSON.stringify({ boss: 'fb2', mode: 'max' }) }); const v = await pg.evaluate(() => document.getElementById('hc-boss').value);
    ok(v === 'fb2c', '3. a saved \'fb2\' (the old Super Charge read entry) loads as Final Bowser phase 2 (' + v + ')'); await pg.close(); }
  { const LOG = ['/dev/shm/hcfb2.VM4M/fb2sc_0859.json', '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/24db4eb7-HighCaps-v38-final-bowser-p2-sc-2026-12-20_08-59-43.json'].find(f => fs.existsSync(f));
    if (!LOG) console.log('(3: the 08:59 replay skipped: no log with pictures)');
    else { const cap = JSON.parse(fs.readFileSync(LOG, 'utf8')).chargeCaptures.find(c => c.id.endsWith('gesbqp')), res = {};
      for (const veto of [true, false]) { const pg = await open();
        res[veto] = await pg.evaluate(async ([c, veto]) => { const T = window.__tot, ev = T.v111.ev; if (veto) window.__chgEarlyNoMarioWins = true;
          ev('(() => { chgEarly = function () { if (CHG.early) CHG.early.noMario = true; }; return 1; })()');     // the live read's early stage: "no Mario"
          const r = await T.chgReplay(c, { fb2: true, maxAlts: 0 }); return { state: r.state, seed: r.best && r.best.seed }; }, [cap, veto]); await pg.close(); }
      ok(res[true].state === 'notseen' && res[false].state === 'locked' && res[false].seed === 'cdbbea55', '3. 08:59 read 2 with its early stage\'s "no Mario": v38\'s rule ' + res[true].state + ', v39 searches it (Mario at 0.89): ' + res[false].state + ' ' + res[false].seed); } }
  ok(!errs.length, '3. no page errors ' + errs.join(' | ').slice(0, 300));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
