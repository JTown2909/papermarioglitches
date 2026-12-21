/* v292 (charge_live/README.md v292): Final Bowser phase 1, console 12-13 15:27 (fixtures/console_1213_1527_fbp1.json.gz: the fbp1 Charge capture with
 * the 600 seeds from 300 before its lock as cands (live: the shaking line's carry, 692 seeds), the log's shines / coin spin starts, the seed watch).
 * Live: the lock 7b49d877 (on the seed watch), the read's phase (5 spin starts) left 48 of 352 states on its grid, fbP1NoPlan doubt 0.886 (the
 * v287 floor against the whole prior), no plan to the Power Bounce. The floor's prior is now the one the read leaves when the alternatives were
 * made on the read's phase (fbp1Build: FBP1.priorRead).
 *  1. With the read: the doubt under 0.1 at every horizon (420 / 543 / 692 / 902), the heaviest state on the seed watch's stream, the frame most
 *     states give 4+ gives 4+ on the states on the stream.
 *  2. window.__fbp1FloorAll = true (v287's floor): the floor is over 0.3 (the read's corner of the whole prior).
 *  3. Without the read: as before (no priorRead).
 * usage: PAGE=.../timeout_timer_standalone.html node test_v292_fbp1_floor.js */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), zlib = require('zlib');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const FX = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_1527_fbp1.json.gz'))).toString('utf8'));
async function run(b, o) {
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = src => p.evaluate(s => window.__tot.v111.ev(s), src);
  await E(`window.__fbp1Cph = ${!!o.cph}; window.__fbp1FloorAll = ${!!o.all}; 1`);
  await p.evaluate(async cap => { await window.__tot.chgReplay(cap, { maxAlts: 0, fbp1: true }); }, Object.assign({}, FX.chargeCaptures[0], { prof: 'fbp1' }));
  const r = JSON.parse(await E(`(() => { const W = new Set(${JSON.stringify(FX.watch.map(x => parseInt(x, 16) >>> 0))}), L = ${JSON.stringify(FX.events)}, out = { seq: [] };
    const tHide = FBP1.t0 + (115.41 + VAN.B()) * FBP1.rate, map = x => tHide + (x - 490435);     // live: the Spiny Flip's bar hide 490435 read as c 115.41 (fbP1Spiny)
    if (${!!o.cph}) { CPH.ev = []; for (const e of L) if (e.ev === 'coinPhaseDraws') for (const [t, d, sh] of e.starts) CPH.ev.push({ t: map(t), b: map(t) - 5.2 * 33.37, draw: d < 0 ? null : !!d, shine: sh < 0 ? null : !!sh, c: 0.95 });
      CPH.ev.sort((a, b) => a.t - b.t); CPH.evAll = CPH.ev.slice(); CPH.ev = CPH.evAll.filter(x => x.t < map(492694) - 18.8 * 33.37); fbp1Build(CHG.res, FBP1.t0 + 16 * FBP1.rate); }
    out.priorRead = FBP1.priorRead;
    const taps = L.filter(e => e.ev === 'shine' && e.fb && e.at > 492000).map(e => e.at);
    FBP1V.taps = []; FBP1V.vis = [[map(489913), map(491915)]]; FBP1V.visFrom = map(493945);
    fbp1SpinyInput(map(490435));
    for (const tl of [500895, 505000, 510000, 517000]) {
      for (const x of taps) if (x <= tl && !FBP1V.taps.includes(map(x))) FBP1V.taps.push(map(x));
      if (CPH.evAll) CPH.ev = CPH.evAll.filter(x => x.t < map(tl) - 18.8 * 33.37);
      const h = Math.floor(fbp1Pic(map(tl)) - 10); fbp1Resplit(h); fbp1Advance(h); const Wt = fbp1Weigh(h);
      const Ls = Wt.list.slice().sort((x, y) => y.w * y.lw - x.w * x.lw); let plan = null;
      if (Ls.length) { const a = h + 30, n = 150, SP = Ls.slice(0, 300), tw = SP.reduce((x, S) => x + S.w * S.lw, 0), e4 = new Float64Array(n + 1), tr = new Float64Array(n + 1); let trw = 0;
        for (const S of SP) { const row = fbp1Row(S, a - S.l, a + n - S.l), on = W.has(S.s >>> 0); if (on) trw += S.w * S.lw; if (row) for (let i = 0; i <= n; i++) if (row[i] >= 4) { e4[i] += S.w * S.lw / tw; if (on) tr[i] += S.w * S.lw; } }
        let k = 0; for (let i = 0; i <= n; i++) if (e4[i] > e4[k]) k = i; plan = { d: a + k, e4: +e4[k].toFixed(3), onE4: trw ? +(tr[k] / trw).toFixed(3) : null }; }
      out.seq.push({ h, n: Ls.length, doubt: +Wt.doubt.toFixed(3), cap: FBP1.cap && FBP1.cap.cap, topOn: Ls.length ? W.has(Ls[0].s >>> 0) : false, plan });
      if (Wt.list.length && Wt.list.length < FBP1.states.length) { const K = new Set(Wt.list); let g = 0; for (const S of FBP1.states) if (!K.has(S)) g += S.w; FBP1.wGone += g; FBP1.states = Wt.list; }
    }
    return JSON.stringify(out); })()`));
  r.errs = errs; await p.close(); return r;
}
(async () => {
  const b = await chromium.launch(), show = s => s.seq.map(r => [r.h, r.n, r.doubt, r.cap, r.topOn, JSON.stringify(r.plan)].join(' ')).join(' | ');
  const A = await run(b, { cph: 1 }); console.log('    read: ' + show(A));
  ok(A.priorRead > 0 && A.seq.every(r => r.doubt < 0.1 && r.topOn && r.plan && r.plan.onE4 >= 0.9), '1. with the read: doubt < 0.1 at 420-902, the heaviest state on the seed watch, the plan frame 4+ on the states on it');
  const B = await run(b, { cph: 1, all: 1 }); console.log('    v287 floor: ' + show(B));
  ok(B.priorRead == null && B.seq.every(r => r.cap >= 0.3), '2. window.__fbp1FloorAll: v287\'s floor (over 0.3 here; live 0.886 with the 352 states of the 692-seed carry)');
  const C = await run(b, {}); console.log('    no read: ' + show(C));
  ok(C.priorRead == null && C.seq.every(r => r.topOn), '3. without the read: no priorRead; the heaviest state on the seed watch');
  ok(!A.errs.length && !B.errs.length && !C.errs.length, 'no page errors ' + A.errs.concat(B.errs, C.errs).slice(0, 1).join(''));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'all ok'); process.exit(fails ? 1 : 0);
})();
