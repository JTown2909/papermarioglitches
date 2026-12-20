/* v331 (charge_live/README.md v331): console 12-20 09:06 on v330, Any% (No ACE) Ultra Boots, won; the runner: "what's with the annoying and
 * random beeping in between turns? does not belong". The session log (Final Bowser phase 1 T1-T4, phase 2 T6 / T7) and the run's video:
 * the page's sounds on the video (the Desktop Audio track minus the Mic track: the page alone) are 15 countdown beeps (T2, T3, T4, T6, T7:
 * 880 / 880 / 1320 Hz, 0.5 s apart, the last on each final plan's press) and one pair of 494 Hz tones 140 ms apart on T6's Super Charge
 * trigger (fb2LeadIn, v322's lead-in cue): VIDEO below, onsets in video seconds.
 *  1. The log's beep schedule replayed through the page's own beep code (playBeeps / cancelBeeps / beepAt / fb2LeadCue) on the log's clock
 *     (performance.now = the log's times) with a recording AudioContext: each plan event (fb14Plan, fb2PlanP, fb2PlanT7) as its planner does
 *     it in one task (cancelBeeps, then playBeeps on its press), each step change's forced cancel, the lead-in cue at fb2LeadIn.
 *     v331: the only sounds are the 15 countdown beeps on the final plans (they match the video, one offset, within 40 ms); 3 oscillators
 *     a countdown, made at its first plan and never remade: T4's four plans on 2262 and T7's five on 874 keep the first series; the cue
 *     is silent (still logged, silent: true). window.__v331BeepsOff (and the v330 build): the cue sounds (the video's two tones) and every
 *     replan remakes its three oscillators.
 *  2. A cancel with no replay goes quiet at once (by the end of the task); a beep that has started is cut at once; a replan on a press
 *     more than 5 ms away moves the series (the old oscillators stop); a begun series is kept as before (BEEP_GUARD), and a later
 *     series a cancel was to stop while one plays stops (v330 kept it: two countdowns).
 *  3. T6's capture replayed (chgReplay, the log's trigger-to-lock time; the plan on a clock held 4 s after the lock, the lock on the log's time):
 *     the plan, its hypotheses (hash) and target as 5a9e70f's (T6_V330), its countdown's 3 beeps the only sound after the trigger.
 * usage: node test_v331_beeps.js   (TOT_OUT=... the build; parts 1 and 3 need the session log: CT331_LOG or the uploads copy) */
'use strict';
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const LOG = process.env.CT331_LOG || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/a83d2936-ChargeTime-v330-2026-12-20_09-06-52.json';
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
// the page's sounds on the video (onset s, Hz): Desktop Audio - Mic, 2 ms envelope, 30% of each peak
const VIDEO = [[37.334, 880], [37.834, 880], [38.332, 1320], [54.243, 880], [54.748, 880], [55.248, 1320], [79.903, 880], [80.403, 880], [80.899, 1320],
  [109.940, 494], [110.080, 494], [114.124, 880], [114.624, 880], [115.124, 1320], [137.274, 880], [137.774, 880], [138.274, 1320]];
const INIT = () => {
  const rn = performance.now.bind(performance); let off = 0, frozen = null; performance.now = () => frozen != null ? frozen : rn() + off; window.__freeze = t => { frozen = t; }; window.__jump = t => { const d = t - rn(); if (d > off) off = d; return performance.now(); };
  window.__osc = [];     // every oscillator: made (page ms), t (its start, page ms: the audio clock is performance.now), f, cut (an immediate stop)
  class N { connect(n) { return n || this; } }
  class Pm { setValueAtTime() {} exponentialRampToValueAtTime() {} }
  function AC() { this.state = 'running'; this.destination = new N(); }
  Object.defineProperty(AC.prototype, 'currentTime', { get() { return performance.now() / 1000; } });
  AC.prototype.resume = function () { return Promise.resolve(); };
  AC.prototype.createGain = function () { const g = new N(); g.gain = new Pm(); return g; };
  AC.prototype.createOscillator = function () { const o = new N(), r = { made: performance.now(), t: null, f: null, cut: null }; o.frequency = { value: 0 }; window.__osc.push(r);
    o.start = t => { r.t = t * 1000; r.f = o.frequency.value; }; o.stop = t => { if (t === undefined) { if (r.cut == null) r.cut = performance.now(); } else r.end = t * 1000; }; return o; };
  window.AudioContext = AC; window.webkitAudioContext = AC;
};
const T6_V330 = process.env.T6_V330 || '[{"k":303,"p":0.7959,"pp":0.8696,"win":5},447,771239542,303,2305]';     // v330's (5a9e70f) T6 replay: [plan, hyps, hash, target, press - plan ms]
const sounded = O => O.filter(r => r.t != null && (r.cut == null || r.cut > r.t));
(async () => {
  if (!fs.existsSync(page)) { ok(false, 'no page build at ' + page); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const Lg = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : null;
  const open = async (flags, settings) => { const p = await br.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(String(e) + (process.env.DBG ? ' @' + (e.stack || '').split('\n').slice(1, 3).join(' ') : '')));
    await p.addInitScript(INIT); await p.addInitScript(([s, fl]) => { try { localStorage.clear(); if (s) localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} Object.assign(window, fl || {}); }, [settings || null, flags || {}]);
    await p.goto('file://' + page); await p.waitForTimeout(600); return p; };
  const ver = async p => p.evaluate(() => window.__tot.VERSION);
  // ---- 1. the log's schedule
  const replay = async flags => {
    const p = await open(flags, Lg.settings), E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    await E(`(() => { setStep(RT().findIndex(s => s.fb14 === 1)); return 1; })()`);
    const evs = Lg.events.filter(e => /^(fb14Plan|fb2PlanP|fb2PlanT7|fb2LeadIn|step)$/.test(e.ev)), out = { plans: [] };
    await p.evaluate(t0 => window.__jump(t0), evs[0].t - 100); await E('(() => { window.__osc.length = 0; return 1; })()');
    for (const e of evs) {
      await p.evaluate(t => window.__jump(t), e.t);
      if (e.ev === 'step') await E(`(() => { cancelBeeps({ force: true }); st.series = null; st.plan = null; return 1; })()`);
      else if (e.ev === 'fb2LeadIn') await E(`(() => { fb2LeadCue(${JSON.stringify(e.why)}); return 1; })()`);
      else { const tg = e.target != null ? e.target : e.k != null ? e.k : e.d, prof = e.ev === 'fb14Plan' ? 'fb14' : 'fb2';
        const r = await E(`(() => { const n0 = window.__osc.length; cancelBeeps(); const P = { tMade: performance.now(), target: ${tg}, tPress: ${e.tPress}, prof: '${prof}', w: { start: ${tg}, end: ${tg}, length: 1 }, rate: 33.4, tLast: ${e.tPress} - ${tg} * 33.4, first: ${tg} - 30, from: ${tg} - 30, to: ${tg} + 30, mix: { p: 0.9, pp: 0.9, win: 1 }, tab: new Array(61).fill(0) }; if (${prof === 'fb14'}) P.fb14 = ${e.turn || 0}; st.plan = P; const b = playBeeps(${e.tPress}); return JSON.stringify({ b, made: window.__osc.length - n0 }); })()`);
        await p.waitForTimeout(5); out.plans.push(Object.assign({ t: e.t, ev: e.ev, target: tg, tPress: e.tPress }, JSON.parse(r))); }
    }
    await p.evaluate(t => window.__jump(t), Lg.events[Lg.events.length - 1].t + 1000); await p.waitForTimeout(50);
    out.osc = await p.evaluate(() => window.__osc); out.log = await E(`JSON.stringify(SLOG.filter(e => /^(beepsKeptSame|fb2LeadIn|beepsSeriesKept|beepsNoFit|beepsQuiet)$/.test(e.ev)).map(e => e.ev + (e.silent ? ':silent' : '') + (e.n != null ? ':' + e.n : '')))`);
    out.ver = await ver(p); await p.close(); return out;
  };
  const finals = Lg ? (() => { const P = Lg.events.filter(e => /^(fb14Plan|fb2PlanP|fb2PlanT7)$/.test(e.ev)), last = {}; for (const e of P) last[e.ev === 'fb14Plan' ? 'T' + e.turn : e.ev === 'fb2PlanP' ? 'T6' : 'T7'] = e; return last; })() : null;
  const want = finals ? Object.entries(finals).flatMap(([k, e]) => [[e.tPress - 1000, 880, k], [e.tPress - 500, 880, k], [e.tPress, 1320, k]]) : [];
  const match = (S, video) => { const off = video.map(([v, f]) => { const s = S.filter(r => r.f === f).sort((a, b) => Math.abs(a.t - v * 1000 - 51770) - Math.abs(b.t - v * 1000 - 51770))[0]; return s ? s.t - v * 1000 : null; });
    const o = off.filter(x => x != null).sort((a, b) => a - b), med = o[o.length >> 1]; return { med, res: off.map(x => x == null ? null : Math.round(x - med)) }; };
  if (Lg) {
    const A = await replay({}), Sa = sounded(A.osc);
    console.log('     ' + A.ver + ': sounded ' + JSON.stringify(Sa.map(r => [Math.round(r.t), r.f])) + '; made ' + A.osc.length + '; log ' + A.log);
    const wantOk = Sa.length === want.length && want.every(([t, f]) => Sa.some(r => r.f === f && Math.abs(r.t - t) < 1));
    ok(wantOk && Sa.every(r => r.f === 880 || r.f === 1320), '1. v331: the only sounds are the ' + want.length + ' countdown beeps on the final plans (' + Object.keys(finals).join(', ') + '), 880 / 880 / 1320 Hz on press - 1 s, - 0.5 s, the press');
    const mv = match(Sa, VIDEO.filter(([, f]) => f !== 494));
    ok(mv.res.every(x => x != null && Math.abs(x) <= 40), '1. they are the video\'s 15 countdown beeps: one offset (page = video + ' + Math.round(mv.med) + ' ms), residuals ' + JSON.stringify(mv.res) + ' ms');
    ok(A.osc.length === want.length && A.osc.every(r => r.cut == null || r.cut > r.t), '1. v331: ' + A.osc.length + ' oscillators made in all (3 a countdown), none cut before it sounded: no countdown restarted');
    const t4 = A.plans.filter(x => x.ev === 'fb14Plan' && x.target === 2262), t7 = A.plans.filter(x => x.ev === 'fb2PlanT7');
    ok(t4.length === 4 && t4[0].made === 3 && t4.slice(1).every(x => x.made === 0 && x.b) && t7.length === 5 && t7[0].made === 3 && t7.slice(1).every(x => x.made === 0 && x.b),
      '1. T4\'s four plans on 2262 and T7\'s five on 874: the first makes the 3 beeps, the replans keep them (made ' + t4.map(x => x.made) + ' / ' + t7.map(x => x.made) + ')');
    ok(/fb2LeadIn:silent/.test(A.log) && /beepsKeptSame:3/.test(A.log) && !Sa.some(r => r.f === 494), '1. T6\'s trigger: the lead-in cue logged silent, no 494 Hz tone (' + A.log + ')');
    const B = await replay({ __v331BeepsOff: true }), Sb = sounded(B.osc), lead = Sb.filter(r => r.f === 494);
    const mb = match(Sb, VIDEO);
    ok(lead.length === 2 && Sb.length === want.length + 2 && B.osc.length > want.length + 2 && mb.res.every(x => x != null && Math.abs(x) <= 40),
      '1. __v331BeepsOff (v330): the cue\'s two tones sound with the countdowns, all 17 the video\'s (residuals ' + JSON.stringify(mb.res) + ' ms); ' + B.osc.length + ' oscillators made (each replan remade its 3)');
  } else console.log('     (1. skipped: no session log)');
  // ---- 2. the rules, on a quiet page
  { const p = await open({}), E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    const r = JSON.parse(await E(`(async () => { const O = window.__osc, now = performance.now(), R = {};
      O.length = 0; playBeeps(now + 3000); cancelBeeps(); R.syncCut = O.filter(r => r.cut != null).length; await Promise.resolve(); await new Promise(r => setTimeout(r, 0)); R.cut = O.filter(r => r.cut != null).length; R.cutAt = O.map(r => Math.round(r.cut - now));
      O.length = 0; st.series = null; playBeeps(now + 4000); cancelBeeps(); playBeeps(now + 4002); await new Promise(r => setTimeout(r, 0)); R.same = { made: O.length, cut: O.filter(r => r.cut != null).length };
      O.length = 0; cancelBeeps(); st.series = null; playBeeps(now + 5000); cancelBeeps(); playBeeps(now + 5040); await new Promise(r => setTimeout(r, 0)); R.moved = { made: O.length, cut: O.filter(r => r.cut != null).length, t: O.filter(r => r.cut == null).map(r => Math.round(r.t - now)) };
      cancelBeeps({ force: true }); O.length = 0; st.series = null; beepAt(performance.now() + 10, 880, 0.06); cancelBeeps(); R.startedCut = O.filter(r => r.cut != null).length;
      O.length = 0; st.series = null; const t = performance.now(); playBeeps(t + 1030); await new Promise(r => setTimeout(r, 80)); window.__jump(t + 100); const k = cancelBeeps(); await new Promise(r => setTimeout(r, 0)); R.begun = { kept: k === false, cut: O.filter(r => r.cut != null).length };
      cancelBeeps({ force: true }); O.length = 0; st.series = null; const u = performance.now(); playBeeps(u + 1030); playBeeps(u + 6000); await new Promise(r => setTimeout(r, 80)); window.__jump(u + 100);
      const k2 = cancelBeeps(); await new Promise(r => setTimeout(r, 0)); R.after = { kept: k2 === false, cut: O.filter(r => r.cut != null).map(r => Math.round(r.t - u)), live: O.filter(r => r.cut == null).map(r => Math.round(r.t - u)) };
      cancelBeeps({ force: true }); return JSON.stringify(R); })()`));
    console.log('     ' + JSON.stringify(r));
    ok(r.syncCut === 0 && r.cut === 3, '2. a cancel with nothing played again: its 3 beeps stop by the end of the task (' + r.cut + ' cut)');
    ok(r.same.made === 3 && r.same.cut === 0, '2. a replan 2 ms off the press: the series kept (' + r.same.made + ' made, ' + r.same.cut + ' cut)');
    ok(r.moved.made === 6 && r.moved.cut === 3 && r.moved.t.join() === '4040,4540,5040', '2. a replan 40 ms off, before the first beep: the series moves (the old 3 stop, ' + r.moved.t + ')');
    ok(r.startedCut === 1, '2. a beep due within 25 ms is cut at once');
    ok(r.begun.kept && r.begun.cut === 0, '2. a begun series is still kept by BEEP_GUARD');
    ok(r.after.kept && r.after.live.join() === '30,530,1030' && r.after.cut.join() === '5000,5500,6000', '2. a cancel while a series plays: that series kept (' + r.after.live + '), the later one it was to replace stops (' + r.after.cut + ')');
    await p.close(); }
  // ---- 3. T6's capture
  if (Lg) {
    const cap = Lg.chargeCaptures.find(x => x.prof === 'fb2'), t6 = Lg.events.find(e => e.ev === 'chargeTrigger' && e.t > 161000), l6 = Lg.events.find(e => e.ev === 'fb2Lock'), p6 = Lg.events.find(e => e.ev === 'fb2PlanP');
    const q = await open({}, Lg.settings), r = await q.evaluate(async ({ cap, dt }) => { const T = window.__tot, ev = T.v111.ev; T.setStep(ev("RT().findIndex(s => s.turn === 'fb2_k' && !s.nbg && !s.b7)"));
      window.__osc.length = 0; ev('(() => { FB2LEAD.cue = null; fb2TrigHook(); return 1; })()'); const lead = window.__osc.length;
      const t0 = performance.now() - dt; await ev('chgReplay')(cap, { t0, fb2: true }); if (!ev('FB2.on')) return { lock: false };
      const tl = ev('FB2.tLock'); window.__freeze(t0 + dt + 4000); ev('FB2.tLock = ' + (t0 + dt) + '; FB2.plan = null; st.plan = null; 1');     // one clock for both builds: the lock on the log's time, the plan 4 s after it
      for (let i = 0; i < 30; i++) { ev('fb2PlanP()'); const x = JSON.parse(ev('JSON.stringify(FB2.plan && { k: FB2.plan.k, unsure: !!FB2.plan.unsure, none: FB2.plan.none || null })')); if (x && !x.unsure && !x.none) break; await new Promise(r => setTimeout(r, 300)); }
      const H = ev(`(() => { let h = 0; const mix = x => { h = Math.imul(h ^ (x | 0), 16777619) >>> 0; }; for (const S of FB2.hyps || []) for (const v of Object.values(S)) if (typeof v === 'number') mix(Math.round(v * 1e6)); return h; })()`);
      const R = JSON.parse(ev('JSON.stringify({ lead: ' + lead + ', plan: FB2.plan && { k: FB2.plan.k, p: +FB2.plan.p.toFixed(4), pp: +FB2.plan.pp.toFixed(4), win: FB2.plan.win }, states: (FB2.hyps || []).length, hash: ' + H + ', sp: st.plan && { target: st.plan.target, lead: Math.round(st.plan.tPress - st.plan.tMade) }, osc: window.__osc.map(r => [Math.round(r.t - (st.plan ? st.plan.tPress : 0)), r.f, r.cut != null]) })')); window.__freeze(null); return R; }, { cap, dt: l6.t - t6.t });
    await q.close(); console.log('     T6 replay: ' + JSON.stringify(r));
    ok(r.plan && r.plan.k != null && r.lead === 0 && r.osc.length === 3 && r.osc.map(x => x[0] + ':' + x[1]).join() === '-1000:880,-500:880,0:1320',
      '3. T6 replayed: the plan on ' + (r.plan && r.plan.k) + ' (fresh, no T5 carry: the log\'s was ' + p6.k + '), hyps hash ' + r.hash + ' (v330: ' + T6_V330 + '); no tone on the trigger, the countdown\'s 3 beeps the only sound');
    ok(JSON.stringify([r.plan, r.states, r.hash, r.sp && r.sp.target, r.sp && r.sp.lead]) === T6_V330, '3. T6\'s plan, hyps, press target and press time as v330\'s (5a9e70f)');
  } else console.log('     (3. skipped: no session log)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
