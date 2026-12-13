/* v280 (charge_live/README.md v280): console 12-13 09:48 (a full run on v278; fixtures/console_1213_0948.json.gz). Final Bowser T4 after T3's
 * KO: the narrowed read on the carry was skipped (fb14NarrowSkipped, v148), the history window missed in 5.6 s, the full search locked 41813e6a
 * (the seed the seed watch shows) 13.7 s after the rays; 149 carried states held that seed.
 *  1. The log: T4's path and time as above (the fixture's events).
 *  2. The T4 capture: narrowed on a carried window that holds the seed it locks 41813e6a with a search of about a second (the full search
 *     here ~5 s); a window that misses it still ends on the full search's lock.
 *  3. fb14ChgCands after a hit: narrows (v148-v279: skipped); a carry the coin ruled out is still skipped; over FB14_HIT_NARROW candidates
 *     too (test_v148 runs the v148 rule with window.__fb14NoHitNarrow).
 * usage: PAGE=.../timeout_timer_standalone.html node test_v280_fb_t4.js */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const L = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname, 'fixtures', 'console_1213_0948.json.gz'))).toString('utf8'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const back = x => Number((BigInt((x - 1) >>> 0) * 0x6A76AE6Dn) & 0xffffffffn), fwd = x => Number((BigInt(x) * 0x5D588B65n + 1n) & 0xffffffffn);
const win = (seed, n, before) => { let x = seed; for (let i = 0; i < before; i++) x = back(x); const a = new Uint32Array(n); for (let i = 0; i < n; i++) { a[i] = x; x = fwd(x); } return Buffer.from(a.buffer).toString('base64'); };
(async () => {
  // 1. the log
  const ev = L.events, lk = ev.find(e => e.ev === 'chargeLock' && e.t > 895000 && e.t < 912000), tg = ev.find(e => e.ev === 'chargeTrigger' && e.t > 895000);
  ok(ev.some(e => e.ev === 'fb14NarrowSkipped' && e.turn === 4) && ev.some(e => e.ev === 'chargeStream' && e.histOnly && !e.locked) && lk && lk.best.seed === '41813e6a' && lk.lockAfterRaysMs > 13000,
    '1. live T4: narrow skipped after the hit, the history window missed, the full search locked 41813e6a ' + (lk && (lk.t - tg.t)) + ' ms after the Charge');
  ok(ev.some(e => e.ev === 'fb14CarryWeakLate' && e.turn === 4 && e.matched > 0), '1. the carry held that seed (fb14CarryWeakLate matched ' + (ev.find(e => e.ev === 'fb14CarryWeakLate') || {}).matched + ')');
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [], p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + PAGE); const E = s => p.evaluate(x => window.__tot.v111.ev(x), s);
  ok(await E('VERSION') >= 'v280', 'page v280+');
  // 2. the T4 capture
  const rep = cap => p.evaluate(async cap => { const t0 = performance.now(); const r = await window.__tot.chgReplay(cap, { maxAlts: 0, fb1: true }); return { state: r.state, seed: r.best && r.best.seed, ms: Math.round(performance.now() - t0), narrow: r.info && r.info.narrow }; }, cap);
  const full = await rep(L.capT4), hit = await rep(Object.assign({}, L.capT4, { cands: win(0x41813e6a, 3000, 1500) })), miss = await rep(Object.assign({}, L.capT4, { cands: win(0x41813e6a, 3000, 6000) }));
  console.log('     full ' + JSON.stringify(full) + ' | narrow ' + JSON.stringify(hit) + ' | narrow miss ' + JSON.stringify(miss));
  ok(full.state === 'locked' && full.seed === '41813e6a', '2. the T4 capture locks 41813e6a on the full search (' + full.ms + ' ms)');
  ok(hit.seed === '41813e6a' && hit.narrow && hit.narrow.locked && hit.narrow.ms < 0.6 * full.ms, '2. narrowed on a 3000-seed carried window holding it: locked in ' + (hit.narrow && hit.narrow.ms) + ' ms');
  ok(miss.seed === '41813e6a' && miss.narrow && !miss.narrow.locked, '2. a window without it: the narrow misses and the full search still locks it (' + miss.ms + ' ms)');
  // 3. fb14ChgCands after a hit
  const r = JSON.parse(await E(`(() => { const T = window.__tot, out = {};
    const S = fbNew({ s: 0x12345678, nc: 400, f: 900, c: new Uint8Array(20), ph: [10, 20], l: 0, w: 1 }); FB14.on = true; FB14.pre = null;
    const run = (states, hitT, freshT, lostT) => { FB14.states = states; FB14.pendChg = { M: 1000, turn: 4 }; FB14.hitT = hitT; FB14.freshT = freshT; FB14.lostT = lostT; const n0 = T.SLOG.length; const c = fb14ChgCands();
      const hold = !!(FB14.holdRefine && FB14.holdRefine.turn === 4); FB14.holdRefine = null; CHG.narrow14 = null; return { cands: c ? c.length : null, skipped: T.SLOG.slice(n0).some(e => e.ev === 'fb14NarrowSkipped'), hold }; };
    out.hit = run([S], 5000, 1000, null); out.lost = run([S], 5000, 1000, 5500);
    const many = []; for (let i = 0; i < 700; i++) many.push(fbNew({ s: (0x1000 + i * 7919) >>> 0, nc: 400, f: 900, c: new Uint8Array(20), ph: [10, 20], l: 0, w: 1 }));
    out.many = run(many, 5000, 1000, null); out.cap = FB14_HIT_NARROW; FB14.lostT = null; FB14.pendChg = null; return JSON.stringify(out); })()`));
  console.log('     ' + JSON.stringify(r));
  ok(r.hit.cands > 0 && !r.hit.skipped && !r.hit.hold, '3. after a hit the Charge is narrowed on the carry (' + r.hit.cands + ' candidates)');
  ok(r.lost.cands == null && r.lost.skipped && r.lost.hold, '3. a carry the coin ruled out: skipped as before');
  ok(r.many.cands == null && r.many.skipped && r.many.hold, '3. 700 carried states x the Charge shifts, over FB14_HIT_NARROW (' + r.cap + ') candidates after a hit: skipped, the full search at once');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
