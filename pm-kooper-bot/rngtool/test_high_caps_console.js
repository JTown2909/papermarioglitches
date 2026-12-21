/* High Caps on the runner's first console captures (12-08), run through the built page as a camera (frames served from disk):
 *  1. Blooper, Charge read: the runner's Super Charge (4 FP, +3) in Blooper's arena. The burst is the Duplighosts' / Hallway's curve on
 *     console (not the emulator Charge badge's half-height curve the Blooper profile had): both Super Charges of the capture must lock,
 *     and the second's seed must sit on the first's stream (472 steps on: the two reads agree with each other).
 *  2. Lakilester: the page's flower picture is the whole game picture (the page's sample() canvas is 32x32: High Caps samples into its
 *     own), the tracker reports the flowers on real footage (13 over the 22 s capture; v258 reported 1), and the Charge reader does not
 *     arm on the Lakilester read.
 *  3. Phase 2, Super Charge read: no Do Nothing beeps on High Caps (window.__fb2Override.noDn).
 * The captures are the runner's uploads (too big for fixtures): a capture not on this machine is skipped. Needs ffmpeg.
 * usage: node test_high_caps_console.js [high_caps_standalone.html]   (or HC=; v338: run_suite.sh's PAGE, the ChargeTime page, is not used) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
let fails = 0, skipped = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.argv[2] || process.env.HC || (process.env.PAGE && /high_caps/.test(process.env.PAGE) ? process.env.PAGE : null) || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/high_caps_standalone.html';
const U = process.env.UPLOADS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
const BL = U + '/4ba0349e-2026-12-08_15-29-23.mkv', LK = U + '/56d14388-2026-12-08_15-30-50.mkv', TMP = '/dev/shm/hc_console_test';
function frames(video, dir, ss, t) {      // 60 fps jpgs f00000.. of [ss, ss + t) s
  fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
  const a = ['-v', 'error']; if (ss != null) a.push('-ss', String(ss)); if (t != null) a.push('-t', String(t));
  execFileSync('ffmpeg', a.concat(['-i', video, '-q:v', '3', '-start_number', '0', path.join(dir, 'f%05d.jpg')]));
  return fs.readdirSync(dir).filter(f => f.endsWith('.jpg')).length;
}
async function feed(b, dir, nf, boss, init) {
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.route('http://hc.test/**', r => { const u = new URL(r.request().url()), f = u.pathname === '/page.html' ? PAGE : path.join(dir, path.basename(u.pathname));
    r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: f.endsWith('.html') ? 'text/html' : 'image/jpeg' }); });
  await p.addInitScript(i => { localStorage.clear(); localStorage.setItem('hc-bl-chg2', 'super');     /* these captures used Super Charge */ localStorage.setItem('tot-boxes', JSON.stringify({ coin: { x: 0.8399, y: 0.0657, w: 0.0412, h: 0.0732 }, target: { x: 0.55, y: 0.12, w: 0.2, h: 0.08 } }));
    for (const k in i) localStorage.setItem(k, i[k]); }, init || {});
  await p.goto('http://hc.test/page.html');
  const out = await p.evaluate(async ({ nf, boss }) => {
    const T = window.__tot, bs = document.getElementById('hc-boss'); bs.value = boss; bs.dispatchEvent(new Event('change'));
    const url = i => 'http://hc.test/f' + String(i).padStart(5, '0') + '.jpg', bmp = new Map(); let next = 0;
    const want = i => { while (next < Math.min(nf, i + 90)) { const k = next++; bmp.set(k, fetch(url(k)).then(r => r.blob()).then(x => createImageBitmap(x))); } };
    want(0); for (let i = 0; i < Math.min(60, nf); i++) await bmp.get(i);
    const t0 = performance.now() + 300, late = [];
    for (let i = 0; i < nf; i++) { want(i); const im = await bmp.get(i); bmp.delete(i); const tf = t0 + i * 1000 / 60, w = tf - performance.now();
      if (w > 1) await new Promise(r => setTimeout(r, w)); else if (w < -25) { late.push(i); im.close(); continue; }
      const vf = new VideoFrame(im, { timestamp: Math.round(i * 1e6 / 60) }); im.close(); T.V.src = vf; try { T.onFrame(tf); } finally { T.V.src = null; vf.close(); } }
    const C = T.v106.CHG(); for (let k = 0; k < 300 && ['maps', 'search', 'capture', 'armed'].includes(C.state); k++) await new Promise(r => setTimeout(r, 100));
    const S = T.v106.SLOG, X = window.HCXL;
    return { late: late.length, bl: window.BLX && window.BLX.ch && window.BLX.ch.seed.toString(16).padStart(8, '0'), dmg0: (document.getElementById('hc-dmg0') || {}).value,
      triggers: S.filter(x => x.ev === 'chargeTrigger').length, flowers: X && X.tracker ? X.tracker.done.length : 0 };
  }, { nf, boss });
  await p.close(); return Object.assign(out, { errs });
}
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // 1. Blooper: two Super Charges
  if (!fs.existsSync(BL)) { console.log('skip Blooper (capture not on this machine)'); skipped++; } else {
    const seeds = [];
    for (const [ss, t, want] of [[4.5, 5, '25c65d7a'], [16, 6, '43e56ce2']]) {
      const n = frames(BL, TMP, ss, t), r = await feed(b, TMP, n, 'blooper', { 'hc-bl-mode': 'charge' });
      ok(r.bl === want && +r.dmg0 === 4, 'Blooper Super Charge at ' + ss + ' s locks ' + r.bl + ' (want ' + want + '), first hit ' + r.dmg0 + ' (1 + 3), ' + r.late + ' late frames' + (r.errs.length ? ' ' + r.errs[0] : ''));
      seeds.push(r.bl);
    }
    if (seeds[0] && seeds[1]) { let s = parseInt(seeds[0], 16) >>> 0, n = 0; const t = parseInt(seeds[1], 16) >>> 0; while (s !== t && n < 100000) { s = (Math.imul(s, 0x5D588B65) + 1) >>> 0; n++; }
      ok(n === 472, 'the second lock is ' + n + ' steps on from the first (the two reads agree)'); }
  }
  // 2. Lakilester: flowers on real footage, no Charge trigger
  if (!fs.existsSync(LK)) { console.log('skip Lakilester (capture not on this machine)'); skipped++; } else {
    const n = frames(LK, TMP), r = await feed(b, TMP, n, 'laki', { 'hc-lk-mode': 'flowers' });     // (the Super Charge read, laki_charge.js, arms the reader on purpose)
    ok(r.flowers >= 10, 'Lakilester: the tracker reports ' + r.flowers + ' flowers over the capture (v258: 1)');
    ok(r.triggers === 0, 'Lakilester, Flowers only: the Charge reader stays off (' + r.triggers + ' triggers)');
    ok(!r.errs.length, 'no page errors ' + r.errs.slice(0, 2).join(' | '));
  }
  // 3. phase 2 Super Charge read: no Do Nothing beep
  { const p = await b.newPage(); await p.addInitScript(() => localStorage.clear()); await p.goto('file://' + PAGE);
    const r = await p.evaluate(() => { const bs = document.getElementById('hc-boss'); bs.value = 'fb2'; bs.dispatchEvent(new Event('change'));
      const ret = window.__tot.v111.ev('fb2PlanP()'), pl = window.__tot.v111.ev('FB2.plan'); return { ret, none: pl && pl.none, noDn: !!(window.__fb2Override && window.__fb2Override.noDn && window.__fb2Override.noDn()) }; });
    ok(r.noDn && r.none === 'outside', 'phase 2 Super Charge read: the Do Nothing planner stands down on High Caps (' + JSON.stringify(r) + ')');
    await p.close(); }
  await b.close(); try { for (const f of fs.readdirSync(TMP)) fs.unlinkSync(path.join(TMP, f)); fs.rmdirSync(TMP); } catch (e) {}
  console.log(fails ? fails + ' FAILED' : 'all ok' + (skipped ? ' (' + skipped + ' skipped)' : '')); process.exit(fails ? 1 : 0);
})();
