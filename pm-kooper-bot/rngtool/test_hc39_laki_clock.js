/* High Caps v39: Lakilester's press clock (high_caps/README.md v39). The 12-20 console session (fixtures/hc39_console_1220.json: 08:51 /
 * 08:52, the two videos' facts) and the 12-19 one (fixtures/hc38_console_1219.json: 15:56 / 15:57, the four true-lock presses).
 *  1. Every press: the frame the page reads (v38's clock, v39's) against the frames the bounce's count gives (hcPressTruth). v38's +2.1 puts
 *     the 12-20 reads 5 and 3 frames off; v39's -1.9 puts all six within a frame; no shift in -4..+4 keeps the six within a frame unless
 *     it is near -1.9 (and +2.1 is outside it).
 *  2. The videos: the A on the input display against a coin shine of the lock - one constant (the shine seen 8.5 frames after its draw)
 *     puts 08:52's A on 992 (its count's frame) and 08:51's on 3019 (its count's), not on 3014 / 3015 (the other 5s).
 *  3. 08:51's lock re-found from its 10 flowers (one state): the page's counts on 3023..3025 (7, 9, 7), the 5s on 3014 / 3015 / 3019,
 *     nothing else giving 5 within 4 of the read (HC39_FAST=1 skips it: ~10 s).
 *  4. The clock: frameNow / pressT move by HC_PRESS_SHIFT.laki (-1.9); window.__hcLakiShift38 brings v38's +2.1 back.
 * usage: node test_hc39_laki_clock.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, clear: () => { for (const k in store) delete store[k]; } };
const G = globalThis; require(path.join(HC, 'hc_ext.js')); const LM = require(path.join(HC, 'laki_model.js')); G.LAKI_MODEL = LM;
const F38 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc38_console_1219.json'), 'utf8')).logs;
const F39 = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc39_console_1220.json'), 'utf8'));
const ev = (E, n) => E.filter(e => e.ev === n);

// ---- 1. reads against the counts
const presses = [];
const add = (E, shiftAtLog, tag) => { for (const t of ev(E, 'hcPressTruth')) { if (t.none) continue; const r = ev(E, 'hcPressRead').filter(x => x.d === t.d && x.t < t.t).pop();
  presses.push({ tag, d: t.d, c: t.c, r0: r.d + r.off - shiftAtLog, logged: r.frame, frames: t.frames }); } };
add(F38.laki_1557.events, 0, '12-19');
add(F39.logs.laki_0851.events, 2.1, '12-20 08:51'); add(F39.logs.laki_0852.events, 2.1, '12-20 08:52');
const near = (p, f) => Math.min(...p.frames.map(x => Math.abs(x - f)));
const at = (p, s) => Math.round(p.r0 + s);
const S39 = G.HC_PRESS_SHIFT.laki;
console.log('   press      read v38 -> v39   truth (the count\'s frames)');
for (const p of presses) console.log('   ' + (p.tag + ' d' + p.d).padEnd(20) + String(at(p, 2.1)).padStart(5) + ' -> ' + String(at(p, S39)).padEnd(6) + p.c + ' on ' + p.frames.join('/') + '  (off ' + (near(p, at(p, 2.1)) ? '±' + near(p, at(p, 2.1)) : '0') + ' -> ' + (near(p, at(p, S39)) ? '±' + near(p, at(p, S39)) : '0') + ')');
ok(presses.length === 6, '1. six presses with a count on a true lock (4 on 12-19, 2 on 12-20)');
const n20 = presses.filter(p => p.tag !== '12-19');
ok(n20.every(p => p.logged === at(p, 2.1)) && near(n20[0], at(n20[0], 2.1)) === 5 && near(n20[1], at(n20[1], 2.1)) === 3, '1. v38 (+2.1): the 12-20 reads ' + n20.map(p => at(p, 2.1)).join(' / ') + ' sit 5 and 3 frames from their counts\' frames ' + n20.map(p => p.frames.join('/')).join(' / '));
ok(presses.every(p => near(p, at(p, S39)) <= 1), '1. v39 (' + S39 + '): every read within a frame of its count\'s frame (' + presses.map(p => at(p, S39) + ':' + near(p, at(p, S39))).join(', ') + ')');
const grid = []; for (let s = -4; s <= 4.0001; s += 0.01) if (presses.every(p => near(p, at(p, s)) <= 1)) grid.push(+s.toFixed(2));
ok(grid.length && grid[0] > -2.7 && grid[grid.length - 1] < -1.0 && grid.includes(S39) && !grid.includes(2.1) && grid.every((x, i) => !i || x - grid[i - 1] < 0.011), '1. the shifts that keep all six within a frame: ' + grid[0] + '..' + grid[grid.length - 1] + ' (one run; +2.1 is not in it, -1.9 is)');
{ let exact = 0; for (const p of presses) if (p.frames.includes(at(p, S39))) exact++; let ex38 = 0; for (const p of presses) if (p.frames.includes(at(p, 2.1))) ex38++;
  const sgn = presses.map(p => { const f = at(p, S39), t = p.frames.reduce((a, x) => (Math.abs(x - f) < Math.abs(a - f) ? x : a)); return f - t; }), mean = sgn.reduce((a, x) => a + x, 0) / sgn.length;
  ok(Math.abs(mean) < 0.5, '1. v39: ' + exact + ' of 6 exact, the rest one frame either side (mean ' + mean.toFixed(2) + '); v38 had ' + ex38 + ' of 6 exact and two 3-5 frames off'); }

// ---- 2. the videos
{ const V = F39.video, fr = x => x / 2;     // 60 fps video frames -> console frames (two fields a frame)
  const Ls = (992 - 1) + 1 - V.laki_0852.shine.p - fr(V.laki_0852.A.videoFrame - V.laki_0852.shine.videoFrame);     // 08:52: the count's single frame (992) fixes the constant
  const a51 = V.laki_0851.shine.p + fr(V.laki_0851.A.videoFrame - V.laki_0851.shine.videoFrame) + Ls;
  ok(Math.abs(Ls - 8.5) < 0.01 && Math.round(a51) === 3019 && Math.abs(a51 - 3014.5) > 3, '2. videos: 08:52\'s A is ' + fr(V.laki_0852.A.videoFrame - V.laki_0852.shine.videoFrame) + ' frames after shine p' + V.laki_0852.shine.p + ' (constant ' + Ls + ' to its count\'s frame 992); the same constant puts 08:51\'s A on ' + a51.toFixed(1) + ' -> 3019, its count\'s frame (not 3014 / 3015)');
  const dtPage = V.laki_0851.vanish.pageAt - V.laki_0851.shine.pageAt, dtVid = (V.laki_0851.vanish.videoFrame - V.laki_0851.shine.videoFrame) * 1000 / 60;
  ok(Math.abs(dtPage - dtVid) < 17, '2. the page saw shine -> vanish ' + dtPage + ' ms apart, the video ' + dtVid.toFixed(0) + ' ms: the page\'s reads of both were right; the clock\'s constant was off');
  const As = V.laki_0852.actionAs, gaps = As.slice(1).map((x, i) => x - As[i]), first = fr(As[0] - V.laki_0852.A.videoFrame), per = fr(gaps.slice(1).reduce((a, x) => a + x, 0) / (gaps.length - 1));
  ok(As.length === V.laki_0852.hits && Math.abs(first - 42.5) < 1.5 && Math.abs(per - 26) < 0.3, '2. 08:52: ' + As.length + ' action-command A presses for the ' + V.laki_0852.hits + ' hits, the first ' + first + ' frames after the target A (the model: A on d + 40..43 before d + 44), then every ' + per.toFixed(2) + ' frames (Normal Boots\' 26, not Ultra\'s 27)'); }

// ---- 3. the lock
if (!process.env.HC39_FAST) {
  const S = require(path.join(HC, 'laki_search.js')), E = F39.logs.laki_0851.events;
  const obs = ev(E, 'hcxFlower').filter(e => e.t < 576319 && e.t > 567000).sort((a, b) => a.f - b.f).map(e => ({ f: e.f, x: e.x, z: e.z }));
  const r = S.lakiFastSearch(obs, { coins: [125, 342] }), c = r.cands[0], cnt = f => LM.bounces({ s: c.s, nf: c.nf, nc: c.nc }, c.f0, f, 1, Infinity, 26);
  const fives = []; for (let f = 3013; f <= 3030; f++) if (cnt(f) === 5) fives.push(f);
  ok(r.cands.length === 1 && [3023, 3024, 3025].map(cnt).join() === '7,9,7' && cnt(3022) === 10 && fives.join() === '3014,3015,3019,3030', '3. 08:51\'s lock from its ' + obs.length + ' flowers: one state; 3022 (the plan) ' + cnt(3022) + ', 3023..3025 ' + [3023, 3024, 3025].map(cnt).join(', ') + ' (the page\'s band); the 5s on ' + fives.join(', ') + ' (3013..3030): 3019 is the only one within 4 of the read');
} else console.log('(3 skipped: HC39_FAST)');

// ---- 4. the clock
{ G.hcxSetLock('laki', { t0: 1000, rate: 33.43, cands: [{ s: 1, nf: 0, nc: 0, f0: 0 }] }); G.__hcNoPressBias = true;
  const B = G.HCX_BOSSES.laki, t = B.pressT(100);
  const a = Math.abs(t - (1000 + (100 + 1.9) * 33.43)) < 1e-6 && Math.abs(B.frameNow(t) - 100) < 1e-9;
  G.__hcLakiShift38 = true; const b = Math.abs(B.pressT(100) - (1000 + (100 - 2.1) * 33.43)) < 1e-6; delete G.__hcLakiShift38;
  ok(S39 === -1.9 && a && b, '4. HC_PRESS_SHIFT.laki ' + S39 + ': the beep for frame d comes 1.9 frames LATER than the shine clock (v38: 2.1 earlier); window.__hcLakiShift38 restores v38');
  G.__hcNoPressBias = false; G.hcxSetLock('laki', null); }
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
