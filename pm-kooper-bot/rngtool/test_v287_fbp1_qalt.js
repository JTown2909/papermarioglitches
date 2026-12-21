/* v287 (console 12-13 10:08, Final Bowser phase 1; log ChargeTime-v279-2026-12-13_10-16-30, fixture console_1213_1008_fbp1.json.gz, seed watch on the clip):
 * the true state is the lock's best fit (lightning [18, 88], seed index 167 on 61) with its coin on 67 (q 30) instead of 78 (q 17), Spiny Flip
 * confirmed on 114, impact 185, a guarded Claw: it fits the run's six shines (235, 475, 595, 667, 763, 931) and 131 of 137 watch samples.
 *   A. no coin read: the first shine after the Spiny Flip makes the core roots' alternatives on its phase (fbp1QAlts); the true lineage is split,
 *      among the heaviest at 939, the doubt under FBP1_GIVEUP and a plan's frame (the frame most states give 4+) gives 4+ on the true state;
 *   B. with the menu coin read (8 starts on 19 mod 24, FBP1_CPH on): the alternatives come at the lock; the same;
 *   C. / D. without the alternatives (with / without the read) no state of the true lineage is kept: the doubt's floor (fbp1Cap) keeps it over
 *      FBP1_GIVEUP (v284 / v285: 0.002 / 0.89 from the coin alone).
 * usage: PAGE=.../timeout_timer_standalone.html node test_v287_fbp1_qalt.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_1008_fbp1.json.gz'))).toString('utf8'));
const X = { T0L: 444588, tapF: 240.4, hide: 440473, shines: [444588, 452638, 456671, 459088, 462271, 467871, 470271, 471888, 473521], vis: [[434955, 436638], [439317, 440473], [443500, 473754]] };
async function run(b, o) {
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  await E(`window.__fbp1Cph = ${!!o.cph}; window.__fbp1NoQAlt = ${!!o.noq}; 1`);
  await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); }, Object.assign({}, FX.chargeCaptures[0], { prof: 'fbp1' }));
  const s = JSON.parse(await E(`(() => { const X = ${JSON.stringify(X)}, rate = FBP1.rate, T0L = X.T0L - X.tapF * rate, map = x => FBP1.t0 + (x - T0L), out = { seq: [] };
    if (${!!o.cph}) { CPH.ev = []; for (let k = 8; k >= 1; k--) CPH.ev.push({ t: FBP1.t0 + (19 - 24 * k + 4.8) * rate, b: 0, draw: true, shine: false, c: 0.95 }); fbp1Build(CHG.res, FBP1.t0 + 16 * rate); }
    const is88 = S => S.ph[0] === 18 && S.ph[1] === 88 && S.l === 0;
    const R0 = FBP1.states.find(S => is88(S) && S.nc === 78), TR = fbClone(R0); TR.nc = 67; TR.p1m = 1; TR.gd = null; TR.aiF = 228;
    fbEv(TR, { k: 'spin', f: 153, end: 233 }); fbEv(TR, { k: 'p1d', f: 185, m: [359, 359, 359, 359, 359, 359] }); fbEv(TR, { k: 'ai', f: 228, turn: 1 });
    const truthAt = h => { const T = fbClone(TR); while (T.f < h) { if (T.f > T.aiF && T.gd === null) T.gd = 1; fbStep(T); } return T; };
    out.trueSh = truthAt(945).sh.filter(x => x > 150).join(' '); out.atLock = FBP1.states.some(S => is88(S) && S.nc === 67);
    FBP1V.taps = X.shines.map(map); FBP1V.vis = X.vis.map(([a, b]) => [map(a), map(b)]); FBP1V.visFrom = null;
    const tag = S => { const sp = S.ev.find(e => e.k === 'spin'), im = S.ev.find(e => e.k === 'p1d'); if (sp && im) S.tag = [S.ph[0], S.ph[1], (S.nc + S.l) % 24, S.l, sp.f - 39, im.f].join(','); };
    fbp1SpinyInput(map(X.hide)); FBP1.states.forEach(tag); fbp1Resplit(200); fbp1Resplit(245); FBP1.states.forEach(S => { if (!S.tag || S.tag === 'p1') tag(S); });
    const isT = S => S.tag === '18,88,19,0,114,185';
    out.split = FBP1.states.some(isT);
    for (const h of [300, 500, 700, 939]) { fbp1Advance(h); const W = fbp1Weigh(h), L = W.list.slice().sort((x, y) => y.w * y.lw - x.w * x.lw), tot = L.reduce((a, S) => a + S.w * S.lw, 0);
      const ti = L.findIndex(isT), r = { h, n: L.length, doubt: +W.doubt.toFixed(3), cap: FBP1.cap, ti, share: ti >= 0 ? +(L[ti].w * L[ti].lw / tot).toFixed(3) : 0, top: L.length ? +(L[0].w * L[0].lw / tot).toFixed(3) : 0 };
      if (h === 939 && L.length) { const a = h + 30, n = 150, SP = L.slice(0, 300), tw = SP.reduce((x, S) => x + S.w * S.lw, 0), e5 = new Float64Array(n + 1);
        for (const S of SP) { const row = fbp1Row(S, a - S.l, a + n - S.l); if (row) for (let i = 0; i <= n; i++) if (row[i] >= 4) e5[i] += S.w * S.lw / tw; }
        const tr = fbp1Row(truthAt(h), a, a + n); let k = 0; for (let i = 0; i <= n; i++) if (e5[i] > e5[k]) k = i; r.plan = { d: a + k, e5: +e5[k].toFixed(3), truth: tr[k] }; }
      out.seq.push(r);
      if (W.list.length && W.list.length < FBP1.states.length) { const K = new Set(W.list); let g = 0; for (const S of FBP1.states) if (!K.has(S)) g += S.w; FBP1.wGone += g; FBP1.states = W.list; } }
    return JSON.stringify(out); })()`));
  s.errs = errs; await p.close(); return s;
}
(async () => {
  const b = await chromium.launch();
  { const p = await b.newPage(); await p.goto('file://' + PAGE); ok(await p.evaluate(() => window.__tot.v111.ev('VERSION')) >= 'v287', 'page version v287+'); await p.close(); }
  const show = s => s.seq.map(r => [r.h, r.n, r.doubt, r.ti, r.share, r.top, r.plan ? JSON.stringify(r.plan) : ''].join(' ')).join(' | ');
  for (const [k, o] of [['A', {}], ['B', { cph: 1 }]]) {
    const s = await run(b, o); console.log('    ' + k + ': ' + show(s));
    if (k === 'A') ok(s.trueSh === '235 475 595 667 763 931', 'A. the true state (root [18, 88], coin 67, confirm 114, impact 185, guarded) shines on the run\'s six shines: ' + s.trueSh);
    ok(k === 'A' ? !s.atLock : s.atLock, k + '. the true root\'s coin-phase alternative is made ' + (k === 'A' ? 'at the first shine (not at the lock)' : 'at the lock, on the read\'s phase'));
    ok(s.split, k + '. the true lineage is split');
    const L = s.seq[s.seq.length - 1];
    ok(L.ti >= 0 && L.share >= 0.9 * L.top, k + '. at 939 it is among the heaviest (rank ' + L.ti + ', share ' + L.share + ', top ' + L.top + ')');
    // v292: with the read (B) the floor's prior is the one the read leaves (the alternatives on its phase made at the lock), so B's doubt is the coin's
    ok(L.doubt < 0.5 && (k === 'B' || s.seq.every(r => r.doubt >= 0.05)), k + '. the doubt is under FBP1_GIVEUP at 939 (' + L.doubt + ')' + (k === 'B' ? ' (v292: the floor on the prior the read leaves)' : ' and never under 0.05 (many lineages fit the shines: ' + JSON.stringify(L.cap) + ')'));
    ok(L.plan && L.plan.e5 > 0.9 && L.plan.truth >= 4, k + '. the frame most states give 4+ on gives 4+ on the true state ' + JSON.stringify(L.plan));
    ok(!s.errs.length, k + '. no page errors ' + s.errs.slice(0, 1).join(''));
  }
  for (const [k, o] of [['C', { cph: 1, noq: 1 }], ['D', { noq: 1 }]]) {
    const s = await run(b, o); console.log('    ' + k + ': ' + show(s));
    ok(s.seq.every(r => r.ti < 0), k + '. without the alternatives no state of the true lineage is kept');
    ok(s.seq.every(r => r.doubt >= 0.5), k + '. the doubt stays over FBP1_GIVEUP (' + s.seq.map(r => r.doubt).join(' / ') + ')');
  }
  const src = fs.readFileSync(path.join(__dirname, 'charge_live', 'fbp1_live.js'), 'utf8');
  ok(/const FBP1_CPH = true/.test(src), 'phase 1 uses the coin spin-phase read again (FBP1_CPH)');
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
})();
