/* ChargeTime v303: Mario's battle entry roll on Final Bowser phase 1's shaking-line carry (charge_live/README.md v303).
 * Every battle starts with EVS_MarioEnterStage's RandInt(100): > 50 Mario runs in, 21-50 he hops in, <= 20 he runs in and trips. On phase 1 it is
 * the first draw of the frame 43 before the menu ([roll, bolt, bolt, step]: the spec's evt_RandInt on TM - 43), it changes no later draw.
 * Fixture fixtures/entry_roll_v303.json.gz (+ the console line fixtures of test_v283 / test_v295):
 *  1. emulator: the four debug-core phase 1 carries (shake_map/carry_log.py): carryFb1 from frame M - 45 lands on the logged menu seed, and its r[3]
 *     is the logged roll (the frame's first draw, before the bolts);
 *  2. the console reads (12-13 09:48 / 10:08, 12-14 14:42): every carried state has a roll; 09:48's states include roll 12 (he tripped);
 *  3. the classifier (shared/entry_anim.js, EntryAnim.FIGHTS.fbp1 from the console clips): the 8 JP phase 1 clips (4 run, 2 trip, 2 hop) and the US
 *     one (Bombette, a hop) read right with the shipped references, and 8 / 8 leave-one-out;
 *  4. the replay: each read log's clip read + Mario's shift at its T1 lock weigh the carried states (SHKC.entryWeigh): no state of the true class
 *     is weighed down, the others are; the T1 window narrows; no cue -> nothing changes; cues that disagree keep both classes;
 *  5. the page (TOT_OUT build): the fbp1 references are in, shkEntryStep reads the 09:48 clip's pictures (entryRead trip), shkChargeWin searches the
 *     kept states' window first and the rest next (entryPrune / entryWindow), and the per-picture cost.
 * usage: node test_v303_entry_roll.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const SHK = require(path.join(H, 'shared', 'shake_core.js')), C = require(path.join(H, 'charge_live', 'shake_carry.js')), D = require(path.join(H, 'charge_live', 'shake_data.js'));
const EA = require(path.join(H, 'shared', 'entry_anim.js')), BCR = require(path.join(H, 'shared', 'entry_anim', 'build_clip_refs.js'));
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'entry_roll_v303.json.gz'))));
const F13 = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_console_1213.json.gz')))), F14 = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(H, 'fixtures', 'shake_console_1214.json.gz'))));
const RATE = 1000 / (60000 / 1001 / 2), hex = s => (s >>> 0).toString(16).padStart(8, '0');
const un4 = (b, n) => { const r = Buffer.from(b, 'base64'), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const v = r[i >> 1]; o[i] = (i & 1 ? v & 15 : v >> 4) * 16 + 8; } return o; };
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function kscan(cons) { const M = new Uint32Array(K.memory.buffer), put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; }); put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  const hits = []; for (let k = 0; k < 256; k++) { const m = K.scan((k * 0x1000000) >>> 0, 0x1000000, cons.abs.length, 0, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const cls = v => C.entryCls(v);

// ---- 1. emulator: the roll's slot
for (const [name, L] of Object.entries(FX.fb1Logs)) {
  const M = L.menu, row = f => L.rows.find(r => r.f === f), r43 = row(M - 43), r0 = row(M - 45);
  const first = r43.d[0], roll = C.rint(r43.s0 >>> 0, 100)[1], ncRow = L.rows.find(r => r.f >= M - 45 && r.d.some(x => x[0] === 'coin'));
  const TM = M + 2, nc = ncRow ? ncRow.f + 2 : TM + 1000, r = C.carryFb1(D.specs.fb1, r0.s0 >>> 0, nc, 0, 0, 0, 0, 0, TM, {}, {}, TM - 45);
  ok(first[0] === 'evt_RandInt' && first[1] === 100 && r[0] === (row(M).s0 >>> 0) && r[3] === roll, '1. ' + name + ': frame M - 43 draws ' + r43.d.map(x => x[0].slice(0, 12) + '(' + x[1] + ')').join(' ') + '; carryFb1 from M - 45 -> menu seed ' + hex(r[0]) + ' (log ' + hex(row(M).s0) + '), roll ' + r[3] + ' (log ' + roll + ', ' + cls(roll) + ')');
}

// ---- 2. the console reads, carried as shkFb1Carry (B held and the ink's inputs, R -3 .. +1), each state with its roll
function frames(X) { const L = SHK.lineOf(D.lines[X.line]), N = X.W * X.H; return X.frames.map(x => { const g = un4(x.g4, N), off = SHK.detect(L, g); return { f: Math.round(x.t / RATE), t: x.t, g, off, pres: SHK.presence(L, g, off) }; }); }
function carryOf(X) {
  const L = SHK.lineOf(D.lines[X.line]), P = SHK.plan(L, frames(X).map(x => Object.assign({}, x)), { clip: 'draw', rate: RATE }), sols = SHK.solve(kscan(P.cons), P, 1, 20, 4, L.n).sols;
  const mb = C.hexb(D.msg['130082']), sp = D.specs.fb1, out = [];
  for (let R = -3; R <= 1; R++) { const ink = {}; for (const k in X.inkNum) ink[+k - R] = X.inkNum[k];
    const ev = C.events(ink, 67.5), adv = ev.filter(e => e[1] === 'advance').map(e => e[0]); if (adv.length < 3) continue; let Pi = C.toInputs(ev); Pi = C.refine(Pi, ev, mb, -1);
    for (const [mode, inp] of [['ink', t => Pi[t] || [false, false, false]], ['B', () => [false, false, true]]]) { const pr = C.printingFb1(D, inp, adv[0], adv[1]);
      for (const sol of sols) { const ticks = P.chain.map(c => c.f - R); if (ticks[0] < 0) continue;
        for (const TMo of [109, 110, 111]) for (const [p5, p30, nc] of C.phasesFb1(ticks, sol.s, pr.shake, pr.speech)) { const r = C.carryFb1(sp, sol.s[0], nc, p5, p30, adv[0], adv[1], adv[2], adv[2] + TMo, pr.shake, pr.speech, ticks[0]);
          out.push({ s: r[0], nc: r[1], st: r[2], roll: r[3], M: adv[2] + TMo - 2, R, base: sol.s[0] >>> 0, mode }); } } } }
  const m = new Map(); for (const c of out) { const k = c.s + ':' + c.nc + ':' + c.M + ':' + c.base + ':' + c.roll; if (!m.has(k)) m.set(k, c); }
  return { sols, S: [...m.values()] };
}
const RUNS = { '0948': { X: F13.lines.fb1_0948, clip: 'c0948' }, '1008': { X: F13.lines.fb1_1008, clip: 'c1008' }, '1214': { X: F14.lines.fb1_1214, clip: 'c1442' } };
for (const [k, R] of Object.entries(RUNS)) { Object.assign(R, carryOf(R.X)); const by = {}; R.S.forEach(c => { by[cls(c.roll)] = (by[cls(c.roll)] || 0) + 1; });
  ok(R.S.length > 0 && R.S.every(c => c.roll >= 0 && c.roll <= 100) && (k !== '0948' || R.S.some(c => c.roll === 12)), '2. ' + k + ': seed ' + R.sols.map(s => hex(s.s[0])).join(',') + ', ' + R.S.length + ' states carried, every one with a roll; by class ' + JSON.stringify(by) + (k === '0948' ? ' (roll 12, the console trip, among them)' : '')); }

// ---- 3. the classifier on the console clips
const clip = c => ({ name: c, cls: FX.clips[c].cls, sw: 24, sh: 28, G: FX.clips[c].frames.map(([t, b]) => [t, new Uint8Array(Buffer.from(b, 'base64'))]) });
const CFG = EA.FIGHTS.fbp1, reads = {};
ok(!!CFG && CFG.plateau === 12 && ['run', 'hop', 'trip'].every(c => CFG.refs[c] && CFG.refs[c].length === CFG.o1 - CFG.o0 + 1), '3. EntryAnim.FIGHTS.fbp1: region ' + (CFG && CFG.region) + ' at ' + (CFG && CFG.sw + 'x' + CFG.sh) + ', plateau ' + (CFG && CFG.plateau) + ', E + ' + (CFG && CFG.o0) + '..' + (CFG && CFG.o1) + ', half ' + (CFG && CFG.half) + ', sources ' + (CFG && CFG.src.map(s => s.join(':')).join(' ')));
for (const c of Object.keys(FX.clips)) { const X = clip(c), r = BCR.classify(X, CFG); reads[c] = r;
  ok(r && r.cls === X.cls && r.conf >= (FX.clips[c].us ? 0.5 : 0.9), '3. ' + c + (FX.clips[c].us ? ' (US, Bombette)' : '') + ': ' + X.cls + ' read ' + (r ? r.cls + ' (' + Math.round(100 * r.conf) + '%, NCC ' + JSON.stringify(r.score) + ')' : 'nothing')); }
{ const JP = Object.keys(FX.clips).filter(c => !FX.clips[c].us).map(c => Object.assign(clip(c), {})); let n = 0; const got = [];
  for (const X of JP) X.fd = BCR.fadeOf(X, CFG.plateau);
  for (const X of JP) { const cfg = Object.assign({}, CFG, { refs: BCR.refsOf(JP.filter(y => y !== X), CFG.o0, CFG.o1, CFG.half, CFG.plateau) }), r = BCR.classify(X, cfg); if (r && r.cls === X.cls) n++; got.push(X.name + ':' + (r ? r.cls : '-')); }
  ok(n === JP.length, '3. leave-one-out (each clip read on the others\' references): ' + n + ' / ' + JP.length + ' (' + got.join(' ') + ')'); }

// ---- 4. the replay: the read and the shift weigh the carried states
const WIN = (S, n) => { const iv = S.map(c => [Math.max(0, Math.floor(c.st + 0.5 * n - 100)), Math.ceil(c.st + 2.6 * n + 200)]).sort((a, b) => a[0] - b[0]), R = []; for (const r of iv) { const L = R[R.length - 1]; if (L && r[0] <= L[1] + 1) L[1] = Math.max(L[1], r[1]); else R.push(r.slice()); } return R.reduce((a, r) => a + r[1] - r[0] + 1, 0); };
for (const [k, R] of Object.entries(RUNS)) {
  const truth = FX.clips[R.clip].cls, r = reads[R.clip], [dx, ncc] = FX.t1[k], P = C.entryWeigh(R.S, r, dx, ncc), Pr = C.entryWeigh(R.S, r, null, null), Pd = C.entryWeigh(R.S, null, dx, ncc);
  const trueKept = R.S.filter(c => cls(c.roll) === truth).every(c => P.keep.includes(c)), trueW = P.w.filter((w, i) => cls(R.S[i].roll) === truth);
  const offOut = R.S.filter(c => cls(c.roll) !== truth).every(c => P.drop.includes(c));
  ok(P.on && trueKept && trueW.every(w => w === 1) && offOut && P.keep.length >= 1, '4. ' + k + ' (' + truth + ', clip read ' + r.cls + ' ' + Math.round(100 * r.conf) + '%, Mario +' + dx + ' px at T1): ' + R.S.length + ' -> ' + P.keep.length + ' states (rolls ' + JSON.stringify(P.rolls) + '); every ' + truth + ' state at weight 1, the others out; the read alone keeps ' + Pr.keep.length + ', the shift alone ' + Pd.keep.length);
  ok(WIN(P.keep, 53) <= WIN(R.S, 53), '4. ' + k + ': the T1 window 53 frames after the menu: ' + WIN(R.S, 53) + ' -> ' + WIN(P.keep, 53) + ' seeds first (the rest next)'); }
{ const S = RUNS['1008'].S, n = C.entryWeigh(S, null, null, null), far = C.entryWeigh(S, null, 8, 0.9), weak = C.entryWeigh(S, null, 17, 0.3), mix = C.entryWeigh(S, { cls: 'run', conf: 0.97 }, 17.1, 0.86), lo = C.entryWeigh(S, { cls: 'trip', conf: 0.5 }, null, null);
  ok(!n.on && n.keep.length === S.length && !far.on && !weak.on, '4. no cue (no read, no T1 shift; a shift of 8 px; Mario at NCC 0.3): all ' + S.length + ' states kept, entryWeigh off');
  ok(mix.on && ['run', 'hop'].every(c => mix.keep.some(x => cls(x.roll) === c)) && !mix.keep.some(x => cls(x.roll) === 'trip'), '4. a run read against a +17 px shift: both classes kept (' + JSON.stringify(mix.keptBy) + '), the trips out');
  ok(lo.on && lo.keep.length === S.length, '4. a 50% read: the others weigh 0.5 of it, all kept (' + lo.keep.length + ')'); }

// ---- 5. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip 5: no build at ' + page); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [], pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const S = RUNS['0948'].S.map(c => ({ s: c.s, nc: c.nc, st: c.st, roll: c.roll, M: c.M, R: c.R, base: c.base, mode: c.mode })), fr = FX.clips.c0948.frames;
  const v = await pg.evaluate(([S, fr, dx, ncc]) => {
    const W = window.__shk, SL = W.S, out = { cfg: !!W.eaCfg(), ver: document.title + ' ' + (document.body.innerText.match(/v\d{3}/) || [''])[0] };
    W.reset('fb1'); Object.assign(SL, { st: 'carried', inkDone: true, t0: 0, rate: 1000 / (60000 / 1001 / 2), entA3: 100, tR: 0, cands: S, carriedT: performance.now(), used: false, sol: [{}] });
    // the clip's pictures through shkEntryStep (given as the region's samples: the page's own come from the capture canvas)
    const G = fr.map(([t, b]) => Uint8Array.from(atob(b), c => c.charCodeAt(0))); let i = 0; const t0 = (100 + 40) * SL.rate - fr[0][0];
    const ms = []; let n = 0;
    for (i = 0; i < G.length && !SL.ent; i++) { const a = performance.now(); W.entry(fr[i][0] + t0, G[i]); ms.push(performance.now() - a); n++; }
    out.ent = SL.ent; out.pics = n; out.msMed = ms.slice().sort((a, b) => a - b)[ms.length >> 1]; out.msMax = Math.max(...ms);
    W.chgInfo({ mario: dx, marioNcc: ncc });
    const win = W.win('fbp1', (100 + 109 + 53) * SL.rate); out.win = win ? { first: win.cands.length, rest: win.rest ? win.rest.cands.length : 0, states: win.states } : null;
    const L = window.__tot.v106.SLOG; out.ev = L.filter(e => ['entryRead', 'entryPrune', 'entryWindow'].includes(e.ev)).map(e => JSON.stringify(e));
    // the idle cost: shkFrame watching (no line), as on every Any% picture
    W.reset(null); const a = performance.now(); for (let k = 0; k < 2000; k++) W.frame(10000 + k * 16.7, true); out.idleUs = (performance.now() - a) / 2000 * 1000;
    return out; }, [S, fr, ...FX.t1['0948']]);
  ok(v.cfg && v.ent && v.ent.cls === 'trip' && v.ent.conf >= 0.9, '5. the page reads the 09:48 entry: ' + (v.ent ? v.ent.cls + ' ' + Math.round(100 * v.ent.conf) + '%' : 'nothing') + ' after ' + v.pics + ' pictures (shkEntryStep ' + v.msMed.toFixed(3) + ' ms median, ' + v.msMax.toFixed(2) + ' max a picture, the sampling not counted)');
  ok(v.win && v.win.first > 0 && v.win.rest > 0 && v.ev.some(e => e.includes('"entryPrune"') && e.includes('"trip"')) && v.ev.some(e => e.includes('"entryWindow"')), '5. the T1 window: ' + JSON.stringify(v.win) + '; ' + v.ev.join(' | ').slice(0, 600));
  console.log('info 5. shkFrame while watching (every Any% picture): ' + v.idleUs.toFixed(1) + ' us a call');
  ok(!errs.length, '5. no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await br.close(); done();
})().catch(e => { ok(false, 'page: ' + (e && e.stack || e)); done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0); }
