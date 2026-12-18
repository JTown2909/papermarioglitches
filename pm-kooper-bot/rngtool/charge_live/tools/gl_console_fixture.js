/* ChargeTime v305: the Glitchless console fixture (fixtures/gl_console_1217_2249.json.gz) from the runner's clip 2026-12-17 22:49:28 (JP,
 * B held, the fp seed watch 0x800743F0 on screen). Crops only:
 *   laugh: the page's own samples of the line 'put' (shkGray: L.W x L.H, 4 bits a pixel) of pictures 256-269 (gl_clip_feed.js DUMP=1);
 *   entry: the page's samples of the jan15 entry region (24 x 27 bytes) of pictures 690-800;
 *   coin:  the coin box (crop 53x53+1075+47, area-scaled to 32 x 32 RGB, as test_v284 reads it) of pictures 700-959;
 *   watch: the seed watch read with tools/seed_ocr.py (box 923,692,208,26, 8 calibration frames read by eye), every new value [picture, seed]
 *          of pictures 250-1260;
 *   truth: from the watch (README v305).
 * usage: node gl_console_fixture.js RUN.json (gl_clip_feed DUMP=1) SEEDS.csv (seed_ocr) COIN.bin (pictures 700-959, 3072 bytes each) OUT.json.gz */
'use strict';
const fs = require('fs'), zlib = require('zlib');
const [RUN, CSV, COIN, OUT] = process.argv.slice(2);
const path = require('path'), R = path.join(__dirname, '..', '..'), L = require(path.join(R, 'shared', 'shake_core.js')).lineOf(require(path.join(R, 'charge_live', 'shake_data.js')).lines.put);
const run = JSON.parse(fs.readFileSync(RUN)), pack4 = b => { const o = Buffer.alloc(Math.ceil(b.length / 2)); for (let i = 0; i < b.length; i++) { const v = b[i] >> 4; o[i >> 1] |= i & 1 ? v : v << 4; } return o.toString('base64'); };
const laugh = run.dump.filter(x => x.lg && x.n >= 256 && x.n <= 269).map(x => ({ n: x.n, g4: pack4(Buffer.from(x.lg, 'base64')) }));
const entry = run.dump.filter(x => x.eg && x.n >= 690 && x.n <= 800).map(x => ({ n: x.n, g: x.eg }));
const rows = fs.readFileSync(CSV, 'utf8').trim().split('\n').slice(1).map(l => l.split(',')), watch = []; let last = null;
for (const r of rows) { const n = +r[0]; if (n < 250 || n > 1260 || r[5] !== '1' || r[2] === last) continue; watch.push([n, r[2]]); last = r[2]; }
const coin = fs.readFileSync(COIN);
const out = {
  clip: '2026-12-17_22-49-28.mkv', fps: 60, note: 'picture n at n * 1000 / 60 ms; the clean frame (all 9 glyphs) is picture 260',
  laugh: { W: L.W, H: L.H, frames: laugh }, entry: { sw: 24, sh: 27, frames: entry },
  coin: { first: 700, n: coin.length / 3072, rgb32: coin.toString('base64') }, watch,
  truth: { clean: 260, s0: '0b48a7c7', M: 254, menuPic: 788, s_menu: '8c33705e', nc_menu: 12, roll: 38, roll2: 64, entry: 'run', spookA: 293, spawnPic: 1157, rolls: [5, 60, 34, 64], result: 'all4' },
};
fs.writeFileSync(OUT, zlib.gzipSync(JSON.stringify(out), { level: 9 }));
console.log(OUT, fs.statSync(OUT).size, 'laugh', laugh.length, 'entry', entry.length, 'coin', out.coin.n, 'watch', watch.length);
