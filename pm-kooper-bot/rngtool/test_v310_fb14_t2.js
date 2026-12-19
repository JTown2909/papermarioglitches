/* ChargeTime v310 (console 12-17 16:35 on v303, Final Bowser phase 2 T2; charge_live/README.md v310; fixtures/console_1217_1635_fb14t2.json.gz,
 * built by tools/fixture_1635_fb14t2.py: the T2 events, the T2 Charge capture and the seed watch's reads, video frames 40800-42700).
 * Live: the plan 1365 (window 1364-1366, after "No edge" at 0.059 1.5 s earlier), the press read 1366.79 = frame 1367, "works: false" 0.29
 * past the edge; Bowser's Fire Breath missed.
 *  1. The true state (node, fb14_live.js fbStep): the T2 lock's seed 35611cc2 on 943 (M 930 + 13), after the rays (991) seed 6e8e941d, the
 *     aura split 00310102101000014020 (f mod 20; a 4 on residue 15), lightning phases 37 / 107, the coin on 1000: the watch's reads from the
 *     rays' end through the watch's gap (1511.4-1516.8 s) to the AI are on its stream, the coin's shines on 1168 / 1216 / 1336 are the page's
 *     reads 1167.5 / 1215.4 / 1336.0 (page frame = logic frame). Per press frame 1360-1370 (AI = press + 13): the planned 1364-1366 all miss,
 *     1367 and 1368 hit; Bowser missed, so the press was on 1366 or before: the read was late (0.3-1.3), not the window narrow.
 *  2. The bolt read at 0.059 (F1 1230, type 1): right about the bolt (the true state draws a type 1 on 1231), not about its frame (FBB_WIN
 *     looks 1-9 before the first picture): every state at the floor (flat). The 0.059 was the share worker: the round queued while a job
 *     ran was sent 0.9 s later on states that had stepped past its first frame, so every frame's share came back 0 (0.12 x 0.495).
 *  3. The page (TOT_OUT build): the T2 capture's lock (replayed) holds the true state; a queued round keeps the states as asked (v309:
 *     zeros); a flat bolt read is flagged and moves no plan; the Final Bowser press judge's edge band is 0.5 (1366.79 on 1364-1366: the edge).
 * usage: node test_v310_fb14_t2.js */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'console_1217_1635_fb14t2.json.gz'))).toString('utf8'));
const src = fs.readFileSync(path.join(H, 'charge_live', 'fb14_live.js'), 'utf8').split('\n'), end = src.findIndex(l => l.startsWith('function fbRun'));
const X = { window: {}, performance: { now: () => 0 } }; vm.createContext(X);
vm.runInContext(src.slice(0, end + 1).join('\n').replace(/^const /gm, 'var ').replace(/^let /gm, 'var ') + '\nthis.M = { fbStep, fbNew, fbEv, fbClone, fbRun, fbAdv };', X);
const { fbStep, fbNew, fbEv, fbClone, fbRun, fbAdv } = X.M;
const ev = n => FX.events.filter(e => e.ev === n);
// the true state on the live page's frames (the replayed lock's M 0 is the live M 930: aura residues +10, phases -930)
const C_TRUE = '01003101021000014020', PH_TRUE = [37, 107];
const truth = t1 => { const S = fbNew({ s: 0x6e8e941d, nc: 1000, f: 991, c: Uint8Array.from(C_TRUE.split('').map(Number)), ph: PH_TRUE.slice(), l: 0, w: 1 }); if (t1) S.out[1] = { atk: t1, ai: -500 }; return S; };
// ---- 1. the model against the watch
const R = FX.watch.reads.filter(r => r[2] >= 0.88).map(([v, h]) => ({ v, s: parseInt(h, 16) >>> 0 })), U = []; for (const r of R) if (!U.length || U[U.length - 1].s !== r.s) U.push(r);
{ let x = 0x35611cc2, k = -1; for (let i = 0; i < 60 && k < 0; i++) { if (x === parseInt('395f7f24', 16) >>> 0) k = i; x = fbAdv(x); }
  ok(k === 22 && FX.events.some(e => e.ev === 'fb14Lock' && e.turn === 2 && e.a === '269dae8b'), '1. T2\'s lock 35611cc2 (a 269dae8b): the watch reads its seed 22 steps on at video 41008 (' + k + ')'); }
{ const S = truth(), pos = new Map(); while (S.f <= 1378) { pos.set(S.s >>> 0, S.f); fbStep(S); }
  const W = U.filter(r => r.v >= 41100 && r.v <= 41880), hit = W.filter(r => pos.has(r.s)), gapR = hit.filter(r => r.v > 41860);
  ok(hit.length === W.length && gapR.length >= 2, '1. the true state: every confident watch read from the rays\' end to the AI is on its stream (' + hit.length + ' / ' + W.length + '), ' + gapR.length + ' after the watch\'s gap (frames ' + gapR.map(r => pos.get(r.s)).join(', ') + ')');
  ok(JSON.stringify(S.sh.filter(f => f > 1150)) === '[1168,1216,1336]', '1. its shines 1168 / 1216 / 1336 (' + S.sh.filter(f => f > 1150).join(' ') + '); the page read ' + ev('shine').filter(e => e.at > 1510000 && e.at < 1516000).length + ' shines there (fb14FreshConfirmed ' + (ev('fb14FreshConfirmed')[0] || {}).shine + ')'); }
const press = (P, t1) => { const B = truth(t1); fbRun(B, P); const T = fbClone(B); T.ev = B.ev.slice(); fbEv(T, { k: 'ai', f: P + 13, turn: 2 }); while (T.f < P + 140 && !(T.out[2] && T.out[2].v != null)) fbStep(T); return T.out[2]; };
const rows = {}; for (const t1 of ['claw', 'slam']) { rows[t1] = {}; for (let P = 1360; P <= 1370; P++) rows[t1][P] = press(P, t1); }
console.log('     per press frame (T1 claw | slam): ' + Object.keys(rows.claw).map(P => P + ' ' + [rows.claw[P], rows.slam[P]].map(o => o.atk + (o.ok ? ' miss' : ' HIT')).join('|')).join(', '));
const plan = ev('fb14Plan').filter(e => e.turn === 2).pop(), conf = ev('fb14Confirm').find(e => e.turn === 2), ps = ev('pressShow').find(e => /T2/.test(e.label));
ok(plan.target === 1365 && plan.w.start === 1364 && plan.w.end === 1366 && conf.c === 1366.79 && conf.F === 1367 && ps.works === false && ev('fb14Missed').some(e => e.turn === 2), '1. live: the plan 1365 (1364-1366), the press read 1366.79 (frame 1367), "works: false", Bowser missed (fb14Missed)');
ok(['claw', 'slam'].every(t1 => [1364, 1365, 1366].every(P => rows[t1][P].ok)), '1. the planned window 1364-1366: Bowser misses on every frame (either T1 attack)');
ok(['claw', 'slam'].every(t1 => !rows[t1][1367].ok && !rows[t1][1368].ok), '1. 1367 and 1368 are hits (1367: ' + rows.claw[1367].atk + ' ' + rows.claw[1367].v + ' / ' + rows.slam[1367].atk + ' ' + rows.slam[1367].v + '): Bowser missed, so the press was on 1366 or before - the read was late, the window right');
// ---- 2. the bolt read and the 0.059
{ const rd = ev('boltRead').find(e => e.F1 === 1230), bolt = []; for (let f = 1215; f <= 1240; f++) { const m2 = ((f + PH_TRUE[1]) % 220 + 220) % 220; if ([18, 78, 88, 178].includes(m2)) bolt.push(f + ':' + ({ 18: 1, 78: 2, 88: 3, 178: 4 })[m2]); }
  ok(rd && rd.type === 1 && rd.kept === 0.25 && JSON.stringify(bolt) === '["1231:1"]', '2. the read at F1 1230 said a type 1 sky bolt; the true state draws one on 1231 (' + bolt + '), after the picture: no state in the window, all at the floor (kept ' + (rd && rd.kept) + ')'); }
{ const ne = ev('fb14NoEdge').find(e => e.t > 1513000), sh = ev('fbsShares').map(e => [e.t, e.ms]), q = sh.find(([t]) => t === 1513025), prev = sh.find(([t]) => t === 1512097);
  ok(ne && Math.abs(ne.best - 0.12 * 0.495) < 1e-9 && q && prev && q[0] - q[1] - prev[0] < 10, '2. "No edge" ' + (ne && ne.best.toFixed(4)) + ' = the fresh floor 0.12 x blind 0.495 (every share 0); its shares were sent ' + (q && prev ? q[0] - q[1] - prev[0] : '?') + ' ms after the answer before them (a queued round)'); }
// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { ok(false, '3. no page build at ' + page + ' (python3 build_page.py with TOT_OUT)'); process.exit(1); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} const o = performance.now.bind(performance); window.__vt = { on: false, log: 0, real: 0 }; performance.now = () => (window.__vt.on ? window.__vt.log + (o() - window.__vt.real) : o()); window.__setT = t => { window.__vt.on = true; window.__vt.log = t; window.__vt.real = o(); }; });
  await pg.goto('file://' + page); await pg.waitForTimeout(1000);
  const E = s => pg.evaluate(x => window.__tot.v111.ev(x), s), T = t => pg.evaluate(t => window.__setT(t), t);
  ok(/^v(31\d|3[2-9]\d|[4-9]\d\d)(\.\d+)?$/.test(await E('VERSION')), '3. page v310+');
  // 3a. the T2 capture's lock (replayed; M 0 = live 930) holds the true state
  await T(1500000); await E(`(() => { window.__fb14.reset(); window.__tot.setStep(17); return 1; })()`);
  await T(1502793); await E(`(() => { CHG.trig = { t: 1502793 }; FB14.M[2] = 929; FB14.pendChg = { M: 929, turn: 2 }; fb14ChgCands(); return 1; })()`);
  await pg.evaluate(async cap => { await window.__tot.chgReplay(cap, { fb14: true, t0: 1502793, maxAlts: 0 }); }, FX.captures[0]);
  const lk = JSON.parse(await E(`JSON.stringify({ n: FB14.states.length, a: (SLOG.filter(e => e.ev === 'fb14Lock').pop() || {}).a, tr: FB14.states.filter(S => (S.s >>> 0) === 0x6e8e941d && S.f === 61 && S.nc === 70 && Array.from(S.c).join('') === '10000140200100310102' && S.ph[0] === 57 && S.ph[1] === 157).length })`));
  ok(lk.a === '269dae8b' && lk.tr > 0, '3a. the replayed T2 lock (a ' + lk.a + ', ' + lk.n + ' states) holds the true state (' + lk.tr + ')');
  // 3b. a round queued while a job runs: the states as asked (v309: run on the live states, past the round's first frame: all 0)
  const q = async snap => JSON.parse(await E(`(async () => { window.__fbsNoSnap = ${!snap}; const L = []; for (let i = 0; i < 6; i++) { const S = fbNew({ s: (0x6e8e941d + i * 7919) >>> 0, nc: 1000, f: 991, c: Uint8Array.from('${C_TRUE}'.split('').map(Number)), ph: [37, 107], l: 0, w: 1 }); fbRun(S, 1250); L.push(S); }
    const ref = fb14ShareSync(L.map(S => fbClone(S)), 1262, 1460, 2, 'nothing');
    fbsOn(); FBS.cache = []; FBS.pend = new Set(); FBS.next = null; FBS.jobs = { 9999: { W: [], t0: performance.now(), turn: 2, hard: false, left: 1, parts: [[]], out: [] } };
    fbsBegin(); fb14Share(L, 1262, 1460, 2, 'nothing'); const queued = fbsEnd(2) && !!FBS.next;
    for (const S of L) fbRun(S, 1290);     /* the states step on while the job before runs (0.9 s: ~27 frames) */
    delete FBS.jobs[9999]; const N = FBS.next; FBS.next = null; fbsSend(N.W, N.turn, false);
    for (let i = 0; i < 100 && FBS.pend.size; i++) await new Promise(r => setTimeout(r, 50));
    const e = FBS.cache.find(x => x.a === 1262), sh = e ? Array.from(e.sh).slice(0, 199) : null;
    window.__fbsNoSnap = false; return JSON.stringify({ queued, got: !!e, max: sh ? Math.max(...sh) : null, diff: sh ? Math.max(...sh.map((v, i) => Math.abs(v - ref[i]))) : null, refMax: Math.max(...ref) }); })()`));
  const A = await q(true), B = await q(false);
  ok(A.queued && A.got && A.refMax > 0.5 && A.diff < 1e-9, '3b. v310: the queued round\'s answer is the share of the states as asked (max ' + A.max + ', off by ' + A.diff + ')');
  ok(B.queued && B.got && B.max === 0, '3b. v309 (__fbsNoSnap): the same round comes back 0 on every frame (max ' + B.max + ')');
  // 3c. a flat bolt read (every state the same factor) is flagged; one that tells states apart is not
  const fl = JSON.parse(await E(`(() => { const mk = ph => { const S = fbNew({ s: 0x6e8e941d, nc: 1000, f: 991, c: Uint8Array.from('${C_TRUE}'.split('').map(Number)), ph, l: 0, w: 1 }); fbRun(S, 1200); return S; };
    const S0 = FB14.states; const C = { 1: {}, 2: {}, 3: {}, 4: {} }; for (const t in C) for (let L0 = 1; L0 <= 5; L0++) C[t][L0] = new Float64Array(512);
    const R = { kind: 'sky', k: 'fb14', F1: 1230, n: 5, best: { c: 0, type: 1, u: 0, L0: 2 }, C };
    FB14.states = [mk([37, 17]), mk([37, 107])]; const a = fbbApply(R);
    FB14.states = [mk([37, 17]), mk([37, 107])]; const b = fbbApply(Object.assign({}, R, { F1: 1233 }));
    FB14.states = S0; return JSON.stringify({ a: { flat: a.flat, kept: a.kept }, b: { flat: b.flat, kept: b.kept } }); })()`));
  ok(fl.a.flat === true && fl.a.kept === 0.25 && !fl.b.flat, '3c. F1 1230: every state at the floor, flat (' + JSON.stringify(fl.a) + '); F1 1233 (the 1231 bolt in the window): not flat (' + JSON.stringify(fl.b) + ')');
  const fbbSrc = fs.readFileSync(path.join(H, 'charge_live', 'fbbolt_live.js'), 'utf8');
  ok(/if \(res\.flat && !window\.__boltFlatReplan\) return;[^\n]*\n\s*if \(res\.states && !dnStep[^\n]*fbbReplan\(\)/.test(fbbSrc), '3c. a flat read returns before fbbReplan');
  // 3d. the press judge: 1366.79 on 1364-1366 is on the edge for the Final Bowser lever (0.5), not for the others (0.25)
  const pj = JSON.parse(await E(`(() => { const first = 1340, tab = [], chance = [], frameP = []; for (let F = first; F <= 1400; F++) { const w = F >= 1364 && F <= 1366; tab.push(w); chance.push(w ? 0.9 : 0.1); frameP.push(w ? 0.9 : 0.1); }
    const P = { tab, chance, frameP, first, target: 1365, prof: 'fb14', rate: 33.43 }; const n0 = SLOG.length; pressShow(P, 1366.79, 'test fb14'); pressShow(Object.assign({}, P, { prof: 'jr' }), 1366.79, 'test jr'); pressShow(P, 1367.2, 'test fb14 far');
    const L = SLOG.slice(n0).filter(e => e.ev === 'pressShow'); return JSON.stringify(L.map(e => ({ works: e.works, edge: !!e.edge, dEdge: e.dEdge }))); })()`));
  ok(pj[0].edge && !pj[0].works && !pj[1].edge && !pj[2].edge, '3d. 1366.79 on 1364-1366: the Final Bowser lever shows the edge (' + JSON.stringify(pj[0]) + '), another lever does not (' + JSON.stringify(pj[1]) + '); 1367.2 is out (' + JSON.stringify(pj[2]) + ')');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await br.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
