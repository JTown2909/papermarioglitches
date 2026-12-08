/* High Caps, 12-08 console captures 16:13 (Blooper, "9 capped") and 16:15 (Lakilester, "no beeps").
 * 1. Blooper: the Super Charge lock (f7d13516) and turn 2's coin (n 321) are the only stream place within 2000 steps that fits all 9
 *    shines the page saw; on that state the planned confirm frame gives 20 and the next frame 9 - the bounce the runner got (the
 *    input display shows the A ~1 frame after the beep), so the page was right and the press one frame late.
 * 2. Lakilester: the page's tracker on the capture (the page's game box, 160x120) and the search lock the true stream (e11298a0 at
 *    the flower of frame ~565, found from 21 flowers and confirmed by 10 coin shines) from 8 flowers, frame 0 pinned by a coin shine.
 *    Needs the capture in the uploads folder and ffmpeg (skipped otherwise). */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
// 1. Blooper
{
  const R = require(path.join(H, 'pmrng_core.js')), { blBounces } = require(path.join(H, 'powerbounce/blmodel.js'));
  const taps = [88625, 90209, 91809, 93392, 96642, 98225, 103042, 107059, 111859];
  const p = R.patternFromTaps(taps).pattern, fit = R.resync(0xf7d13516, p, 2000, 64, 0).map(o => o.n);
  ok(fit.length === 1 && fit[0] === 321, 'Blooper 16:13: only n 321 fits all 9 shines (' + fit.join(',') + ')');
  let s = 0xf7d13516; for (let i = 0; i < 321; i++) s = R.adv(s); const s0 = R.seedBeforeLastDraw(s, p);
  const b = d => blBounces(s0, d, { coinNext: 0, dmg0: 4 });
  ok(b(164) === 20 && b(165) === 9 && b(163) === 10, 'Blooper 16:13: frame 164 gives 20, 165 gives 9 (the result), 163 gives 10 (' + [b(163), b(164), b(165)] + ')');
}
// 2. Lakilester
{
  const V = '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/06b3c719-2026-12-08_16-15-08.mkv';
  let have = fs.existsSync(V); try { cp.execSync('ffmpeg -version', { stdio: 'ignore' }); } catch (e) { have = false; }
  if (!have) console.log('skip Lakilester 16:15 (capture or ffmpeg missing)');
  else {
    const W = 160, Hh = 120, FS = W * Hh * 4, N = 700;
    // the page's game box (charge_live chgMap at size 100%: x 272.8, y -31.1, 1044.4 x 797.3 of 1280x720), 30 game frames a second
    const buf = cp.execSync(`ffmpeg -v error -i "${V}" -frames:v ${N} -vf "fps=30,pad=1360:840:0:32,crop=1044:797:273:1,scale=${W}:${Hh}" -f rawvideo -pix_fmt rgba -`, { maxBuffer: N * FS + 1 });
    const LF = require(path.join(H, 'high_caps/laki_flowers.js')), LS = require(path.join(H, 'high_caps/laki_search.js')), L = require(path.join(H, 'high_caps/laki_model.js'));
    const T = LF.lakiFlowerTracker({}); for (let f = 0; f < buf.length / FS; f++) T.feed(new Uint8ClampedArray(buf.buffer, buf.byteOffset + f * FS, FS), W, Hh, f);
    const fl = T.flowers().filter(o => o.f >= 300 && o.f <= 640);
    ok(fl.length >= 10, 'Lakilester 16:15: ' + fl.length + ' flowers tracked over frames 300-640 (12 spawned)');
    const obs = fl.slice(-10).map(o => ({ f: o.f, x: o.x, z: null }));
    const r = LS.lakiFastSearch(obs, { coins: [579] }), seeds = [...new Set(r.cands.map(c => c.s))];
    let hit = null; if (r.cands.length) { const c = r.cands[0], S = { s: c.s, nf: c.nf, nc: c.nc }; for (let f = c.f0; f < 700; f++) { const s = S.s, x = L.idle(S, f); if (x && f >= 555 && f <= 575) hit = { f, s }; } }
    ok(seeds.length === 1 && hit && hit.s === 0xe11298a0, 'Lakilester 16:15: 10 flowers lock one state on the true stream (' + seeds.map(x => x.toString(16)) + ', ' + r.ms + ' ms)');
    ok(hit && Math.abs(hit.f - 565) <= 1, 'Lakilester 16:15: the coin shine pins frame 0 (true flower at ' + (hit && hit.f) + ', expected 565 +-1)');
  }
}
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
