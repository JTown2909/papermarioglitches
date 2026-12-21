/* v279 (charge_live/README.md v279): two console runs of 12-13 on v274, replayed.
 *  A. Ultra Boots partnerless Jr. Troopa 09:18 (fixtures/console_1213_jr_pl.json; Mario died on T2's Close Call): the replay matches the live
 *     carry (T2's input frame 270, the T4 / T5 dodges' dropped weights, the revive's agreeing T4 lock), T2's re-lock plan now beeps the likeliest
 *     frame of its run (271), not the first frame to reach KEY_AIM (270, the live beep); T4 / T5 keep their frames; at T7's press read the
 *     states give 6+ only from 738 on and 4 at 737 (the clip: 4 bounces after a press read 0.9 early across a 67 ms picture gap).
 *  B. Final Bowser phase 1 09:34 (fixtures/console_1213_fbp1.json.gz; the seed watch shows the lock 5cb80a80; planned 4+ at 0.91, Bowser
 *     capped the bounce at 3): fbp1Weigh's background keeps the prior of the states the coin pruned (FBP1.wGone), so a prune does not
 *     lower the doubt by itself (v274: 0.60 -> 0.05 as 47982 states became 963); the log's T1 capture still locks 5cb80a80.
 * usage: PAGE=.../timeout_timer_standalone.html node test_v279_jr_fbp1.js */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const JR = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_jr_pl.json'), 'utf8'));
const FB = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_fbp1.json.gz'))).toString('utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  // A. the Jr. replay at the log's clock; each later lock's clock is set so the next Close Call press reads where live read it (its
  // jrRelockReplan frame + the press error): the live trigger time is not in the log
  const jr = async (plans, leadOff) => {     // v338: leadOff = window.__tlLeadOff (the reach before v325's 1 s lead, which live had)
    const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(s => { try { localStorage.clear(); localStorage.setItem('tot-jrpl', '1'); localStorage.setItem('tot-settings', JSON.stringify(s)); } catch (e) {} window.__now = 1000; performance.now = () => window.__now; if (s.__lo) window.__tlLeadOff = true; }, Object.assign({}, JR.settings, leadOff ? { __lo: 1 } : {}));
    await p.goto('file://' + PAGE);
    const r = await p.evaluate(([L, plans]) => {
      const T = window.__tot, E = c => T.v111.ev(c), ev = L.events.slice(), res = { errs: [], plans: {}, pb: null };
      for (const t of plans) ev.push({ t, ev: '_plan' }); ev.push({ t: 339900, ev: '_pb' }); ev.sort((a, b) => a.t - b.t);
      const i1 = T.RT().findIndex(s => (s.seq || 'ultra') === 'ultrapl' && s.jr === 1), fight = ev.filter(e => e.ev === 'jrFight').pop();
      window.__now = fight.t - 2000; T.setStep(i1); const n0 = T.SLOG.length; let started = false;
      for (const e of ev) {
        if (e.t < fight.t - 3000) continue; window.__now = e.t;
        try {
          if (e.ev === 'chargeLock' && !started) { started = true; T.jrTrackerAt(parseInt(e.best.seed, 16), e.qs, fight.at, 0); for (const x of ev.filter(x => x.ev === 'jrStrategiesClosed' && x.t < e.t && x.t > fight.t)) E(`jrScreenClosed(${x.at})`); }
          else if (e.ev === 'chargeLock') {
            const kb = ev.filter(x => x.ev === 'jrChargeBurst' && x.t < e.t).pop(), k = kb.k, pr = ev.find(x => x.ev === 'press' && x.k === k + 1), rr = ev.find(x => x.ev === 'jrRelockReplan' && x.t > e.t), sc = ev.find(x => x.ev === 'jrStrategiesClosed' && x.k === k + 1);
            E(`{ const tr = { t: ${sc.at} - (${rr.to + pr.err} + R.PROFILES.jrcc_nothing.vanish + num('pfix') + jrFix() - 4.2) * chgRate() }; Object.assign(CHG, { prof: CHG_PROF.jr, trig: tr, taps: [], pres: [], state: 'locked', qs: ${JSON.stringify(e.qs)} }); JRT.trigSeen = tr; JRT.chargeK = ${k}; jrLock(${parseInt(e.best.seed, 16)}, ${JSON.stringify(e.qs)}); }`);
          }
          else if (!started) continue;
          else if (e.ev === '_plan') { E('st.plan = null; st.planTry = 0; makePlan();'); res.plans[e.t] = E("st.plan && { target: st.plan.zwAbs, p: st.plan.mix.p, later: !!st.plan.mix.later, lead: st.plan.tPress - (nBeeps() - 1) * Math.min(num('gapms') || 500, 500) - st.plan.tMade }"); }
          else if (e.ev === '_pb') { E('zwUpdate(726)'); res.pb = E(`zw.parts.map(q => ({ w: q.w, cls: window.__tot.jrClasses(q.S.s, q.S.nc, q.g, 736, 741, 'jrpb5p') }))`); }
          else if (e.ev === 'shine') E(`addShine(${e.at}, true)`);
          else if (e.ev === 'coinBack') E(`coinBack(${e.hiddenMs})`);
          else if (e.ev === 'jrStrategiesClosed') E(`jrScreenClosed(${e.at})`);
          else if (e.ev === 'jrHide') E(`jrHide(${e.at}, ${e.upMs})`);
          else if (e.ev === 'jrOutcome' && !e.dodge) E(`JRT.ccPend = null; jrDeath(${e.k}, ${e.frames})`);
        } catch (er) { res.errs.push(e.ev + ': ' + er); }
      }
      res.log = T.SLOG.slice(n0).filter(x => /^(jrInput|jrDodge|jrCrossCheck|jrReviveCarry|keyLater)$/.test(x.ev));
      return res;
    }, [JR, plans]);
    await p.close(); return r;
  };
  const r = await jr([271406, 307497, 318167]), L = r.log, inp = k => (L.find(x => x.ev === 'jrInput' && x.k === k) || {}).c, dg = k => L.find(x => x.ev === 'jrDodge' && x.k === k) || {};
  const cx = L.filter(x => x.ev === 'jrCrossCheck'), kl = L.filter(x => x.ev === 'keyLater');
  console.log('     inputs', JSON.stringify([3, 7, 9, 12].map(inp)), 'dodges', JSON.stringify([dg(7), dg(9)].map(x => [x.dropped, x.left])), 'plans', JSON.stringify(r.plans), 'keyLater', JSON.stringify(kl.map(x => [x.from, x.to, x.p1])));
  ok(!r.errs.length, 'A. no replay errors ' + r.errs.slice(0, 1).join(''));
  ok(inp(3) === 270 && inp(7) === 170 && inp(9) === 191 && inp(12) === 738, 'A. the Close Calls / Power Bounce read where live read them (270, 170, 191, 738)');
  ok(Math.abs(dg(7).dropped - 2.0464) < 1e-3 && dg(7).left === 1 && Math.abs(dg(9).dropped - 70.3141) < 1e-3 && dg(9).left === 2, 'A. the T4 / T5 dodges drop what they dropped live (2.0464 / 70.3141)');
  ok(cx.length === 3 && cx.every(x => x.agree) && L.some(x => x.ev === 'jrReviveCarry' && x.k === 3), 'A. the T2 death\'s revive carry and every later lock agree (the T2 seed was right)');
  const p2 = r.plans[271406], k2 = kl.find(x => x.from != null && x.to >= 268 && x.to <= 273);
  ok(p2 && p2.target === 271 && p2.p > 0.9, 'A. T2\'s re-lock plan beeps 271, the middle of 270-272 (live: 270, the first 90% frame): ' + JSON.stringify(p2));
  ok(k2 && k2.p1 > 0.94, 'A. keyLater logs the run\'s likeliest frame (' + JSON.stringify(k2) + ')');
  // v338: live planned T4 / T5 with the reach it had (window.__tlLeadOff); since v325 a new plan's first beep is 1 s or more after it shows:
  // T4's 170 is under that, the page takes 182 (its first beep 1 s+ on); T5's 192 is the same either way
  const r0 = await jr([271406, 307497, 318167], true);
  ok(r0.plans[307497] && r0.plans[307497].target === 170 && r0.plans[318167] && r0.plans[318167].target === 192, 'A. T4 / T5 keep their live frames (170, 192) with live\'s reach (__tlLeadOff) ' + JSON.stringify([r0.plans[307497], r0.plans[318167]]));
  ok(r.plans[307497] && r.plans[307497].target === 182 && r.plans[307497].lead >= 1000 && r.plans[318167] && r.plans[318167].target === 192 && r.plans[318167].lead >= 1000, 'A. v325+: T4 on 182 with the 1 s lead, T5 on 192; first beeps ' + [r.plans[307497], r.plans[318167]].map(x => x && x.lead != null ? (x.lead / 1000).toFixed(2) + ' s' : '-').join(' / ') + ' after they show');
  let w = 0, w737 = 0, w738 = 0; for (const q of r.pb || []) { w += q.w; if (q.cls[1] === 4) w737 += q.w; if (q.cls[2] === 6) w738 += q.w; }
  ok(w > 0 && w737 / w > 0.99 && w738 / w > 0.5, 'A. T7: every state gives 4 on 737 and 6 for ' + (w ? (w738 / w).toFixed(2) : '?') + ' on 738 (read 738.1 across a 67 ms gap; the clip: 4 bounces)');
  // B. Final Bowser phase 1
  { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE); const E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
    ok(await E('VERSION') >= 'v279', 'page v279+');
    const rr = await p.evaluate(async cap => { const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); return { state: r.state, best: r.best }; }, Object.assign({}, FB.chargeCaptures[0], { prof: 'fbp1' }));
    ok(rr.state === 'locked' && rr.best && rr.best.seed === '5cb80a80', 'B. the 09:34 phase 1 Charge locks 5cb80a80 (the seed watch shows it at the burst) ' + JSON.stringify(rr.best));
    const s = JSON.parse(await E(`(() => { const t0 = FBP1.t0, X = { hide: 1281277, shines: [1277203, 1281205, 1288469, 1295669], vis: [[1275453, 1277236], [1280003, 1281277], [1284276, 1299586]] }, map = x => t0 + (x - 1277170);
      FBP1V.taps = X.shines.map(map); FBP1V.vis = X.vis.map(([a, b]) => [map(a), map(b)]); FBP1V.visFrom = null; fbp1SpinyInput(map(X.hide));
      const h = 406; fbp1Advance(h); const W1 = fbp1Weigh(h); const n1 = FBP1.states.length;
      // the heaviest tenth stays (a prune as fbp1Frame's, harder): with nothing new seen the doubt must not fall (v274's arithmetic: it fell)
      const L = W1.list.slice().sort((a, b) => b.w * b.lw - a.w * a.lw), keep = L.slice(0, Math.max(65, Math.floor(L.length / 10))), K = new Set(keep);
      let g = 0; for (const S of FBP1.states) if (!K.has(S)) g += S.w; FBP1.wGone += g; FBP1.states = keep; const W2 = fbp1Weigh(h);
      FBP1.wGone -= g; const W3 = fbp1Weigh(h);     // v274's arithmetic (the pruned prior forgotten)
      return JSON.stringify({ n1, n2: keep.length, d1: W1.doubt, d2: W2.doubt, old: W3.doubt }); })()`));
    console.log('     ' + JSON.stringify(s));
    ok(s.d1 > 0.3 && s.d2 >= s.d1 - 0.01 && s.old < s.d1 - 0.05, 'B. a prune does not lower the doubt (the states cut held some of the fit, so it rises: ' + s.d1.toFixed(3) + ' -> ' + s.d2.toFixed(3) + '; without FBP1.wGone ' + s.old.toFixed(3) + ')');
    const src = fs.readFileSync(path.join(__dirname, 'charge_live', 'fbp1_live.js'), 'utf8');
    ok(/tot0 = FBP1\.wGone \|\| 0/.test(src) && /FBP1\.wGone = \(FBP1\.wGone \|\| 0\) \+ g; FBP1\.states = W\.list;/.test(src), 'B. fbp1Weigh starts the background\'s mass at FBP1.wGone; fbp1Frame\'s prune adds to it');
    await p.close(); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
