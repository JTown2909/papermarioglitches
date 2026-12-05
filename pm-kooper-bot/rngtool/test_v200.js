/* v200: (a) the worker's pad follows its last job's time (console 11-30 18:57 T4: 2.7-2.8 s jobs against a 60-frame pad, every answer short of the
 * plan's moved window, no plan for 7.5 s), at most FBS_PADMAX; (b) an answer covering the window's start and half of it stands in (zeros past its
 * end); (c) a Do Nothing close seen across a gap of 133 ms (18:57 T2, the clip's input display ~4.6 frames before the reading) is carried over the
 * whole gap: fb14GapShifts reaches -6. usage: PAGE=... node test_v200.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + (process.env.PAGE || process.argv[2]));
  const r = await p.evaluate(() => window.__tot.v111.ev('(() => {' + `
    const out = {}; FBS.lastMs = 0; out.p0 = fbsPad(); FBS.lastMs = 2800; out.p1 = fbsPad(); FBS.lastMs = 20000; out.p2 = fbsPad();
    const g = fbsGen(), now = performance.now(); FBS.cache = [{ key: 'x', a: 100, b: 260, sh: Float64Array.from({ length: 161 }, (_, i) => i / 1000), turn: 4, kind: 'nothing', gen: g, t: now }];
    const L = [{ s: 1, nc: 0, f: 0, l: 0, w: 1, lw: 1, ph: [0, 0], c: [], ev: [], out: {} }];
    FBS.live = true; FBS.want = []; const sh = fbsLookup(L, 120, 400, 4, 'nothing'); out.part = sh ? [sh.length, +sh[0].toFixed(3), +sh[140].toFixed(3), sh[141], sh[280]] : null; out.soft = FBS.want.length && FBS.want[0].soft; FBS.live = false; FBS.want = [];
    FBS.live = true; const sh2 = fbsLookup(L, 120, 800, 4, 'nothing'); out.tooShort = sh2 ? Array.from(sh2).every(x => x === 0) && FBS.want.some(w => !w.soft) : null; FBS.live = false; FBS.want = []; FBS.cache = [];
    const S = fb14GapShifts(FB14_SHIFTS_S, 133); out.gap = [S[0][0], S[S.length - 1][0], +S.reduce((a, x) => a + x[1], 0).toFixed(3)];
    out.wid = fb14Widen([[0, 1]], 2).map(x => x[0]);
    return out; })()`.replace(/window\.__fb14\./g, 'fb14') + ''));
  console.log('     ' + JSON.stringify(r));
  ok(r.p0 === 60 && r.p1 >= 140 && r.p1 <= 180 && r.p2 === 180, '(a) pad 60 at first, ~147 after a 2.8 s job, capped at 180');
  ok(r.part && r.part[0] === 281 && r.part[1] === 0.02 && r.part[2] === 0.16 && r.part[3] === 0 && r.part[4] === 0 && r.soft, '(b) a half-covering answer stands in, zeros past it, a soft refresh asked');
  ok(r.tooShort === true, '(b) under half: the plan waits on a hard job (zeros meanwhile)');
  ok(r.gap[0] === -7 && r.gap[1] === 4 && r.gap[2] === 1, '(c) a 133 ms gap carries the confirm on -7 .. +4 (v246: the spread -4 .. +4)');
  ok(r.wid.join() === '-2,-1,0,1,2', '(c) a backup-feed read is widened 2 frames either way');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
