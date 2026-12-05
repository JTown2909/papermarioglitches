/* v248 (T1 reads: the held stage-1 pass of v247 ran only after a read's plain pass failed, so 6b0ea0f2's T1 locked 20 s after the rays,
 * past the live re-reads): every Final Bowser phase 2 full search scores effect A on the held tables (kernel.c setHold2) in the same
 * stage-1 scan as the plain ones. Checks: (1) the fused scan's four heaps are exactly the two separate scans' heaps (plain A / B with
 * K, held A with K2), on random maps over a few bases; (2) the flags (fb1 fuses; __chgFuse = false: the v247 order); the 8 reads are
 * test_v247.js. usage: node test_v248.js [page] */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE);
  const r = await p.evaluate(async () => {
    const ev = window.__tot.v111.ev, mod = await WebAssembly.compile(Uint8Array.from(atob(ev('CHG_WASM')), c => c.charCodeAt(0)));
    const X = (await WebAssembly.instantiate(mod, {})).exports, N = 48, ND = 96, D360 = 11897416;
    const S = new Float32Array(X.memory.buffer, X.ptrS(), 52 * 360 * (ND + 1)), C = new Float32Array(X.memory.buffer, X.ptrC(), 52 * 360 * (ND + 1));
    let z = 12345; const rnd = () => { z = (Math.imul(z, 1103515245) + 12345) >>> 0; return z / 4294967296; };
    for (let n = 0; n < N; n++) for (let t = 0; t < 360; t++) { let s = 0, c = 0; const o = (n * 360 + t) * (ND + 1); S[o] = 0; C[o] = 0;
      for (let d = 1; d <= ND; d++) { let v = (rnd() * 200 - 100) * 0.3; if ((n * 7 + t * 3 + d) % 23 === 0) v += 60; s += v; c++; S[o + d] = s; C[o + d] = c; } }
    const bases = [0, 1, 2, 3, 90, 200], heaps = es => es.map(e => Array.from(new Uint32Array(X.memory.buffer, X.heapD(e), X.heapN(e))).sort((a, b) => a - b).join(','));
    const run = fused => { for (const e of [0, 1]) for (const bb of bases) { if (X.ub(e, bb) <= X.thr(e) && (!fused || e === 1 || X.ub(e + 2, bb) <= X.thr(e + 2))) continue; X.stage1g(e, bb, (bb * D360) >>> 0, D360, -1e30); } };
    X.setHold(0); X.setHold2(192, 256); X.prepare(N, ND); X.setK(1024); run(true); const F = heaps([0, 1, 2]);
    X.setHold2(0, 0); X.setHold(0); X.prepare(N, ND); X.setK(1024); run(false); const P = heaps([0, 1]);
    X.setHold(192); X.prepare(N, ND); X.setK(256); run(false); const H = heaps([0]);
    return { same: F[0] === P[0] && F[1] === P[1] && F[2] === H[0], n: F.map(x => x.split(',').length), fuse: ev('chgHoldFuse()'), hold: ev('chgHoldW(CHG_PROF.fb1)'),
      off: (window.__chgFuse = false, ev('chgHoldFuse()')), kh: ev('CHG_K_HOLD') };
  });
  ok(r.same, 'the fused scan\'s heaps = the plain scan\'s (A, B) and the held scan\'s (A), exactly (' + r.n.join(' / ') + ' seeds)');
  ok(r.fuse === true && r.hold === 192 && r.off === false && r.kh === 4096, 'fb1 fuses the held tables (192, K 4096); __chgFuse = false turns it off');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
