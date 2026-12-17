/* ChargeTime v304 (console 12-17 16:35 / 17:15 / 17:16 on v303, charge_live/README.md v304):
 *  1. the Duplighost carry as a tree (SHKC.dupUnit): exactly carryDup's states, faster - the 12-14 line's seed and the 17:15 read 9d1675d5 at
 *     the bar's menu 232; 16:35's stale read at 1462;
 *  2. Mario's entry read (EntryAnim.confOf): the 16:35 / 17:16 near-ties are weak reads and cut no state; the console clips stay 97-98 %;
 *  3. the page (TOT_OUT build): a Duplighost read waiting for its bar is superseded by the line again (16:35: the read 24 s before, the line not
 *     looked at); a bar 1442 frames after the line is not its battle; the T1 Charge waits for a running carry (shkDupWait) and gets the states;
 *     Final Bowser T1-T4: a beeping frame that still holds 0.75 stays against a pick 0.09 better (16:35 T2 1365 -> 1475 -> 1365);
 *     Normal Boots Goombario (17:16): phase 1's line puts the count before the fight; the late hide that moved the route is not a confirm.
 * usage: node test_v304_dup_carry.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js')), EA = require(path.join(H, 'shared', 'entry_anim.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_console_1214.json.gz'))));
const hex = s => (s >>> 0).toString(16).padStart(8, '0');

// ---- 1. the carry
function jobsOld(s, Mb, F0) { const hLo = C.hLoDup(D.specs.dup), out = [];
  for (const k of ['dup', 'dup_v']) { const sp = D.specs[k]; for (let M = Mb - 3; M <= Mb + 3; M++) for (const d in sp.loads) { const Hh = M - sp.GH - +d; if (Hh < hLo) continue;
    for (let lv = 0; lv < sp.loads[d].length; lv++) for (let TP = 1; TP <= 50; TP++) for (let nc = F0; nc < F0 + 48; nc++) { const r = C.carryDup(sp, s, nc, Hh, M, TP, F0, 0, lv); if (r) out.push([hex(r[0]), r[1], r[2], k, M, Hh, TP, lv, nc].join()); } } }
  return out; }
function jobsNew(s, Mb, F0) { const hLo = C.hLoDup(D.specs.dup), out = [];
  for (const k of ['dup', 'dup_v']) { const sp = D.specs[k], MD = []; for (let M = Mb - 3; M <= Mb + 3; M++) for (const d in sp.loads) MD.push([M, +d]);
    for (let TP = 1; TP <= 50; TP++) for (let nc = F0; nc < F0 + 48; nc++) for (const r of C.dupUnit(sp, s, nc, TP, F0, MD, hLo)) out.push([hex(r.s), r.nc, r.st, k, r.M, r.H, TP, r.lv, nc].join()); }
  return out; }
for (const [name, s, Mb, F0] of [['17:15 read 9d1675d5, bar menu 232', 0x9d1675d5, 232, 0], ['12-14 line ' + FX.lines.dup_1214.truth.seed, parseInt(FX.lines.dup_1214.truth.seed, 16), 228, 1], ['16:35 stale read, bar menu 1462', 0x1f7aa3ed, 1462, 0]]) {
  let t = Date.now(); const a = jobsOld(s, Mb, F0), ta = Date.now() - t; t = Date.now(); const b = jobsNew(s, Mb, F0), tb = Date.now() - t;
  ok(a.length > 0 && a.length === b.length && JSON.stringify(a.sort()) === JSON.stringify(b.sort()), '1. ' + name + ': ' + a.length + ' carries, the tree gives the same states (' + ta + ' ms -> ' + tb + ' ms)');
}

// ---- 2. the entry read's confidence
{ const live1635 = { run: 0.75, hop: 0.7484, trip: 0.7694 }, live1716 = { run: 0.7339, hop: 0.6924, trip: 0.7239 }, c1 = EA.confOf(live1635), c2 = EA.confOf(live1716);
  ok(c1 < 0.5 && c2 < 0.5, '2. the live near-ties: 16:35 trip ' + c1 + ' (v303 0.775), 17:16 run ' + c2 + ' (v303 0.537)');
  const F13 = FX, BCR = require(path.join(H, 'shared', 'entry_anim', 'build_clip_refs.js')), FE = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'entry_roll_v303.json.gz'))));
  const got = Object.keys(FE.clips).map(c => { const X = { name: c, cls: FE.clips[c].cls, sw: 24, sh: 28, G: FE.clips[c].frames.map(([t, b]) => [t, new Uint8Array(Buffer.from(b, 'base64'))]) }, r = BCR.classify(X, EA.FIGHTS.fbp1); return [c, r.cls === X.cls, r.conf, !!FE.clips[c].us]; });
  ok(got.every(([, okc, cf, us]) => okc && cf >= (us ? 0.5 : 0.9)), '2. the console clips still read right: ' + got.map(g => g[0] + ' ' + Math.round(100 * g[2]) + '%').join(', '));
  // a carried set with every class: the weak read keeps them all (ordered by weight), a 98 % read cuts the others
  const S = []; for (let r = 0; r < 100; r += 3) S.push({ s: r, nc: 0, st: r, roll: r, M: 0, base: 0 });
  const weak = C.entryWeigh(S, { cls: 'trip', conf: c1 }, null, null), weak2 = C.entryWeigh(S, { cls: 'run', conf: c2 }, null, null), firm = C.entryWeigh(S, { cls: 'trip', conf: 0.98 }, null, null), mid = C.entryWeigh(S, { cls: 'trip', conf: 0.85 }, null, null);
  ok(weak.on && weak.keep.length === S.length && weak2.keep.length === S.length && Math.min(...weak.w) < 1, '2. the 16:35 / 17:16 reads cut nothing (' + weak.keep.length + ' / ' + weak2.keep.length + ' of ' + S.length + '; the others weigh ' + Math.min(...weak.w).toFixed(2) + ')');
  ok(mid.keep.length === S.length && firm.keep.length === S.filter(c => C.entryCls(c.roll) === 'trip').length, '2. an 85 % read orders but cuts nothing (' + mid.keep.length + '); a 98 % read keeps its class (' + firm.keep.length + ')');
  const sh = C.entryWeigh(S, { cls: 'trip', conf: c1 }, 0.3, 0.89);
  ok(sh.keep.every(c => C.entryCls(c.roll) !== 'hop') && ['run', 'trip'].every(k => sh.keep.some(c => C.entryCls(c.roll) === k)), '2. 16:35: with Mario 0.3 px from home at T1 (not a hop) the hops go, run and trip both stay (' + JSON.stringify(sh.keptBy) + ')'); }

// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => window.__tot.v111.ev('VERSION')) >= 'v304', '3. page v304+');
  const feed = (lines, opt) => pg.evaluate(async ([lines, D, opt]) => {
    const T = window.__tot, S = window.__shk, c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'), b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0)), FR = 1000 / (60000 / 1001 / 2);
    const blank = j => { x.fillStyle = j % 2 ? '#202028' : '#101018'; x.fillRect(0, 0, 1280, 720); };
    const paint = (id, g4) => { const [rx, ry, rw, rh] = D[id].region, P = 16, W = rw + 2 * P, H = rh + 2 * P, r = b64(g4), li = x.createImageData(W, H); for (let i = 0; i < W * H; i++) { const v = r[i >> 1], g = (i & 1 ? v & 15 : v >> 4) * 16 + 8, o = 4 * i; li.data[o] = li.data[o + 1] = li.data[o + 2] = g; li.data[o + 3] = 255; }
      const tc = document.createElement('canvas'); tc.width = W; tc.height = H; tc.getContext('2d').putImageData(li, 0, 0); const b = S.box(rx - P, ry - P, W, H); x.imageSmoothingEnabled = true; x.drawImage(tc, b.x * 1280, b.y * 720, b.w * 1280, b.h * 720); };
    window.__t = Math.max(window.__t || 0, performance.now()) + 2000; const t0 = window.__t + FR; let last = 0;
    for (const L of lines) { for (const f of L.frames) { blank(0); paint(L.id, f.g4); T.V.src = c; S.frame(t0 + f.t, false); T.V.src = null; last = f.t; await new Promise(z => setTimeout(z, 5)); } }
    window.__t = t0 + last; for (let j = 0; j < 4; j++) { blank(j); T.V.src = c; window.__t += FR; S.frame(window.__t, false); T.V.src = null; }
    if (opt.wait) for (let j = 0; j < 160 && !opt.wait.includes(S.S.st); j++) await new Promise(z => setTimeout(z, 250));
    return { st: S.S.st, sol: S.S.sol ? S.S.sol.map(s => (s.s[0] >>> 0).toString(16).padStart(8, '0')) : null, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + JSON.stringify(e).slice(0, 240)) };
  }, [lines, { dup: D.lines.dup }, opt || {}]);
  const DX = FX.lines.dup_1214;
  await pg.evaluate(() => { const T = window.__tot; T.setStep(window.__shk.t1('dup')); T.v110.rerender(); window.__shk.frame(performance.now(), false); });
  // 3a. a read from the attempt before still waiting for its battle's bar (16:35): the line again is read
  await pg.evaluate(() => { const S = window.__shk; S.reset(null); Object.assign(S.S, { st: 'carrying', fight: 'dup', sol: [{ s: [0x1f7aa3ed] }], chain: [{ f: 0, nvis: 27 }], dupR: 0, tR: performance.now() - 24000, t0: performance.now() - 24000, rate: 1000 / (60000 / 1001 / 2), bar: null, dupJob: false, lastSeen: -1e9 }); window.__tot.v106.SLOG.length = 0; });
  const r = await feed([{ id: 'dup', frames: DX.frames }], { wait: ['carrying', 'failed'] });
  ok(r.log.some(l => /^shakeRearm .*"was":"carrying"/.test(l)) && r.log.some(l => /^shakeSeen .*"fight":"dup"/.test(l)) && r.st === 'carrying' && r.sol && r.sol.includes(DX.truth.seed), '3a. a read waiting for its bar, the line again: read afresh (' + r.st + ', ' + JSON.stringify(r.sol) + '; ' + (r.log.find(l => l.startsWith('shakeRearm')) || 'no shakeRearm').slice(0, 140) + ')');
  // 3b. its bar 1442 frames after the line: not its battle (no 23 s carry of the wrong line)
  const b = await pg.evaluate(() => { const S = window.__shk, T = window.__tot, FR = 1000 / (60000 / 1001 / 2); Object.assign(S.S, { tR: performance.now() - 1442 * FR, bar: performance.now() - 20 }); T.v106.SLOG.length = 0; T.v111.ev('shkDupCarry()'); return { st: S.S.st, log: T.v106.SLOG.filter(e => /^shake/.test(e.ev)).map(e => e.ev + ' ' + (e.why || '')) }; });
  ok(b.st === 'failed' && b.log.some(l => /not this line's battle/.test(l)), '3b. the bar 1442 frames after the line: ' + b.st + ' (' + b.log.join(' | ') + ')');
  // 3c. the bar 212 frames after the line (17:15): the carry starts; the T1 Charge waits for it at full speed and gets every state
  const c = await pg.evaluate(async seed => { const S = window.__shk, T = window.__tot, FR = 1000 / (60000 / 1001 / 2); S.reset(null);
    Object.assign(S.S, { st: 'carrying', fight: 'dup', sol: [{ s: [parseInt(seed, 16)] }], chain: [{ f: 0, nvis: 27 }], dupR: 0, tR: performance.now() - 212 * FR, t0: performance.now() - 212 * FR, rate: FR, bar: performance.now(), dupJob: false });
    T.v106.SLOG.length = 0; const t0 = performance.now(); T.v111.ev('shkDupCarry()'); const running = !!S.S.dupRun, w = await T.v111.ev('shkDupWait(SHK_DUPWAIT)'), ms = Math.round(performance.now() - t0);
    const sc = T.v106.SLOG.find(e => e.ev === 'shakeCands'); return { running, w, ms, st: S.S.st, sc: sc ? { states: sc.states, jobs: sc.jobs, units: sc.units, ms: sc.ms, rushMs: sc.rushMs } : null, none: await T.v111.ev('shkDupWait(10)') }; }, '9d1675d5');
  ok(c.running && c.w === true && c.st === 'carried' && c.sc && c.sc.states > 0 && c.sc.jobs === 151200 && c.none === false, '3c. 17:15: the carry runs, the Charge waits ' + c.ms + ' ms for it and gets ' + JSON.stringify(c.sc) + '; with nothing running it does not wait');
  // 3d. Final Bowser T2: the beeping 1365 (realistic 0.81) against a pick at 0.90 stays; against 0.98 it moves; a beeping frame at 0.60 moves for 0.70 as before
  const keep = (vK, vP) => pg.evaluate(([vK, vP]) => window.__tot.v111.ev(`(() => { const a = 1330, share = []; for (let c = a; c <= 1500; c++) share.push(c >= 1364 && c <= 1366 ? ${vK} : c >= 1472 && c <= 1478 ? ${vP} : 0.05);
    FB14.anchor = { 2: 1365 }; const S0 = FB14.states; FB14.states = []; window.__fb14NoBroad = true; const P0 = st.plan; st.plan = { fb14: 2, target: 1365 };
    const C = { a, b: 1500, share, target: 1475, pp: ${vP}, doubt: 0, p: ${vP} }; const n0 = SLOG.length; const R = fb14Anchor(C, 1340, 150, 2, [[0, 1]], 0);
    FB14.states = S0; window.__fb14NoBroad = false; st.plan = P0; return JSON.stringify({ target: R.target, ev: SLOG.slice(n0).map(e => e.ev) }); })()`), [vK, vP]).then(JSON.parse);
  const k1 = await keep(0.81, 0.90), k2 = await keep(0.81, 0.98), k3 = await keep(0.60, 0.70);
  ok(k1.target === 1365 && k1.ev.includes('fb14ReplanKeptCurrent'), '3d. T2: the beeping 1365 at 0.81 stays against 1475 at 0.90 (' + JSON.stringify(k1) + ')');
  ok(k2.target >= 1472 && k2.target <= 1478 && k3.target >= 1472 && k3.target <= 1478, '3d. it moves for 0.98 (' + k2.target + '); a beeping 0.60 moves for 0.70 as before (' + k3.target + ')');
  // 3e. Normal Boots Goombario (17:16): phase 1 T1 picked in the field, then phase 1's line, the fight's start (a break) and phase 1's T1 Super
  // Charge (Mario NCC 0.89): with the line seen the break is the fight's start and the Charge stays phase 1's; v303 took them for phase 2 T1 / T2
  const pn = await br.newPage({ viewport: { width: 1280, height: 720 } }); pn.on('pageerror', e => errs.push(String(e)));
  await pn.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('tot-settings', JSON.stringify({ prof: 'endgame', boots: 'normal', fbnbroute: 'goomba' })); } catch (e) {} }); await pn.goto('file://' + page); await pn.waitForTimeout(1000);
  const nb = line => pn.evaluate(line => JSON.parse(window.__tot.v111.ev(`(() => { fbnbReset(); applyProfile(); const jh = RT().findIndex(s => s.fbnbP1); setStep(jh); V.hudUp = 0; fbnbPick('1.1'); FBNB.last = 100000;
    const n0 = SLOG.length; if (${line}) fbnbLineSeen(); fbnbBar(160000, 1500); const r = fbnbSC(160700, 0.89);
    return JSON.stringify({ r, step: routeStep === jh ? 'H' : routeStep, ev: SLOG.slice(n0).filter(e => /^fbnb/.test(e.ev)).map(e => e.ev + (e.phase != null ? ':' + e.phase : '')) }); })()`)), line);
  const n1 = await nb(true), n0 = await nb(false);
  ok(n1.r === 'p1' && n1.step === 'H' && n1.ev.includes('fbnbTurn:0') && n1.ev.includes('fbnbLineSeen'), '3e. NB: phase 1 T1 picked in the field, the line, the fight\'s break, its T1 Super Charge: phase 1, the route holds (' + JSON.stringify(n1) + ')');
  ok(n0.r === 'p2', '3e. without the line (v303): the break read as the phase change, the Charge as phase 2 T2\'s (' + JSON.stringify(n0) + ')');
  const src = await pn.evaluate(() => window.__tot.v111.ev('fbnbTrack.toString()'));
  ok(/fbnbTurnLate[\s\S]*FB2\.nbgStepT = t;/.test(src), '3e. NB: the late hide that moved the route marks the step move (its own confirm read is not the next turn\'s: 17:16 T4 -> T6)');
  ok(!errs.length, '3. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
