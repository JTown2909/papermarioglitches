/* High Caps v22.1: the message read on console (12-12 17:36: v22 "did it read" - it never started).
 *  1. the cause: v22 sampled the text region with its own clip map (capture x = 3.031 x + 310, y = 3 y) instead of the page's raster map
 *     (chgMap: 3.2637 x + 272.82, 3.3221 y - 31.09), 27 px off and 8% too large: the template never matched. A 1280x720 picture
 *     with the message where the console clips have it, sampled through the page's real capture path (V.src), must be seen.
 *  2. the 3 clips (fixtures/hc221_clips.json, numbers only): 17:36 and 17:38:08 held -> the first 4 full frames give one seed, the
 *     overlay's; tracked over every frame read; 17:38:49 no hold (B held: 4 readable frames, the 2 closing ones too faint) -> 4
 *     frames one seed (3 leave 76), the overlay's
 *  3. the page: the no-hold frames fed (onRel) -> the box gone -> the search over every frame -> carried to the Blooper read;
 *     a held clip's frames -> locked on the overlay's seed; header v22.1; no page errors
 * usage: node test_high_caps_hc221.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname, HC = path.join(H, 'high_caps');
const B = require(path.join(HC, 'bl_msg.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'hc221_clips.json'))).clips;
const K = new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(fs.readFileSync(path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64'), 'utf8').trim(), 'base64')), {}).exports;
function wsearch(cons) { const M = new Uint32Array(K.memory.buffer), n = cons.abs.length, np = cons.pairs.length;
  const put = (p, a) => a.forEach((v, i) => { M[p / 4 + i] = v >>> 0; });
  put(K.ptrA(), cons.abs.map(x => x.a)); put(K.ptrC(), cons.abs.map(x => x.c)); put(K.ptrB(), cons.abs.map(x => x.b));
  put(K.ptrP1A(), cons.pairs.map(x => x.a1)); put(K.ptrP1C(), cons.pairs.map(x => x.c1)); put(K.ptrP2A(), cons.pairs.map(x => x.a2)); put(K.ptrP2C(), cons.pairs.map(x => x.c2));
  const hits = []; for (let k = 0; k < 256; k++) { const m = n >= 4 ? K.scan((k * 0x1000000) >>> 0, 0x1000000, n, np, 1024) : K.scanp((k * 0x1000000) >>> 0, 0x1000000, n, np, 1024); for (let i = 0; i < m; i++) hits.push(M[K.ptrOut() / 4 + i] >>> 0); } return hits; }
const win = (fr, j0, J) => { const r0 = fr[j0].rel; return fr.slice(j0, j0 + J).map(f => ({ n: 12, c0: 0, e: 0, rel: f.rel.map((v, i) => (v == null || r0[i] == null || Math.abs(v - r0[i]) > 1 ? null : v - r0[i])) })); };
const C0 = [0, 0, 0, 0, 0, 0], hex = s => (s >>> 0).toString(16).padStart(8, '0');
// ---- 1. the map
{ const box = B.RG.box, cx = x => 3.2637 * x + 272.82, cy = y => 3.3221 * y - 31.09;
  ok(Math.abs(cx(box.x) - (310 + 44 * 3.031)) < 0.01 && Math.abs(cy(box.y) - 14 * 3) < 0.01 && Math.abs(cx(box.x + box.w) - (310 + 252 * 3.031)) < 0.01 && Math.abs(cy(box.y + box.h) - 68 * 3) < 0.01,
    '1. the sampled region on the page\'s raster map lands on the clips\' text region (capture ' + cx(box.x).toFixed(1) + '..' + cx(box.x + box.w).toFixed(1) + ' x ' + cy(box.y).toFixed(1) + '..' + cy(box.y + box.h).toFixed(1) + ')'); }
// ---- 2. the clips
for (const [name, J] of [['clip1736', 4], ['clip1738', 4], ['clip173849', 4], ['clip173849', 3]]) {
  const c = FX[name], fr = win(c.frames, 0, J), cons = B.relCons(fr, C0), t0 = Date.now(), hits = wsearch(cons).filter(s => B.relCheck(s, fr, C0).miss === 0);
  const truth = parseInt(c.seed, 16) >>> 0, after = hex(B.shakeBits(truth, 12)[1]);
  if (name === 'clip173849' && J === 3) ok(hits.length > 1 && hits.includes(truth), '2. ' + name + ' (no hold), 3 frames: ' + hits.length + ' seeds fit, the true one among them (the page carries up to 64)');
  else ok(hits.length === 1 && hits[0] === truth && after === c.overlay, '2. ' + name + ': ' + J + ' frames (~' + cons.info + ' bits) -> ' + hits.map(hex).join(',') + ' in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s (one thread); after its shake ' + after + ' = the overlay ' + c.overlay);
}
for (const name of ['clip1736', 'clip1738']) {     // tracked over every frame from the true seed (absolute bits: the true seed's bits on the first picture + the shifts)
  const c = FX[name], s0 = parseInt(c.seed, 16) >>> 0, [b0] = B.shakeBits(s0, 12); let s = s0, miss = 0, used = 0, skips = 0;
  for (let j = 1; j < c.frames.length; j++) { const bits = c.frames[j].rel.map((v, i) => (v == null ? null : b0[i] + v)), nk = bits.filter(x => x === 0 || x === 1).length; if (nk < 10) continue;
    const t = B.trackNext(B.shakeBits(s, 12)[1], bits.map(x => (x === 0 || x === 1 ? x : null)), 1); if (t.miss) miss += t.miss; else used++; if (t.extra >= 12) skips++; s = t.s; }
  ok(miss === 0 && used >= c.frames.length - 3, '2. ' + name + ': tracked over ' + used + ' of ' + (c.frames.length - 1) + ' later frames from the overlay\'s seed, 0 misses (' + skips + ' skipped pictures)');
}
// ---- 3. the page
(async () => {
  const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  const tmplB64 = fs.readFileSync(path.join(HC, 'bl_msg_tmpl.b64'), 'utf8').trim();
  const open = async () => { const pg = await br.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
    await pg.goto('file://' + page); await pg.waitForTimeout(2500); await pg.selectOption('#hc-boss', 'blooper'); await pg.waitForTimeout(300); return pg; };
  // 3a. the real capture path: a 1280x720 picture with the template where the clips have the text (x = 310 + 3.031 gx, y = 3 gy)
  { const pg = await open();
    const r = await pg.evaluate(async (tb) => { const tm = Uint8Array.from(atob(tb), ch => ch.charCodeAt(0)), c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d');
      x.fillStyle = '#302820'; x.fillRect(0, 0, 1280, 720); const id = x.getImageData(0, 0, 1280, 720);
      for (let Y = 0; Y < 720; Y++) for (let X0 = 0; X0 < 1280; X0++) { const gx = Math.floor((X0 - 310) / 3.031) - 44, gy = Math.floor(Y / 3) - 14; if (gx < 0 || gx >= 208 || gy < 0 || gy >= 54) continue; const v = tm[gy * 208 + gx], i = 4 * (Y * 1280 + X0); id.data[i] = id.data[i + 1] = id.data[i + 2] = v; }
      x.putImageData(id, 0, 0); window.__tot.V.src = c; window.__hcPage.onTarget = () => false;
      for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(0,0,0,0.002)'; x.fillRect(0, 0, 1, 1); window.hcxFrame(1000 + k * 33, true); }
      const g = window.__blMsg.sampleGray(), d = window.BLMSG.msgDetect(g, tm);
      return { det: d.score, st: window.BLMSGX.st, seen: window.__tot.v106.SLOG.some(e => e.ev === 'blMsgSeen'), cfg: window.__tot.v106.SLOG.some(e => e.ev === 'blMsgCfg'), ver: document.getElementById('ver').textContent }; }, tmplB64);
    ok(r.det > 0.9 && r.seen && r.cfg, '3a. page capture path: the clip-placed message is seen (template NCC ' + r.det.toFixed(3) + ', blMsgSeen; v22: 0.52, never seen); blMsgCfg logged at load');
    ok(/^v(2[2-9]|[3-9][0-9])(\.\d+)?$/.test(r.ver), '3a. header ' + r.ver); await pg.close(); }
  // 3b. no hold: the 17:38:49 frames, then the box gone
  { const pg = await open();
    const r = await pg.evaluate(async (fr) => { const t0 = performance.now(); fr.forEach((f, k) => window.__blMsg.onRel(t0 + k * 33.4, f.rel, f.pr));
      // the box gone: seven pictures with nothing drawn (each different, so each is a new game frame)
      for (let k = 0; k < 7; k++) { const g = new Uint8Array(624 * 162).fill(30 + 20 * (k % 2)); window.__blMsg.onFrame(t0 + (fr.length + k) * 33.4, g); }
      for (let k = 0; k < 120 && window.BLMSGX.st !== 'carried' && window.BLMSGX.st !== 'gone'; k++) await new Promise(z => setTimeout(z, 500));
      const ch = window.BLX && window.BLX.ch; return { st: window.BLMSGX.st, msg: window.BLMSGX.msg, ch: ch && ch.msg ? (ch.seed >>> 0).toString(16) : null, multi: window.BLX && window.BLX.multi ? window.BLX.multi.length : 0,
        log: window.__tot.v106.SLOG.filter(e => /^blMsg/.test(e.ev)).map(e => e.ev).join(' ') }; }, FX.clip173849.frames);
    ok(r.st === 'carried' && r.ch === FX.clip173849.seed, '3b. no hold: carried to the battle read: ' + r.msg + ' (the read\'s seed ' + r.ch + ')'); if (r.st !== 'carried') console.log('   log ' + r.log);
    await pg.close(); }
  // 3c. held: the 17:38:08 frames -> locked on the overlay's seed
  { const pg = await open();
    const r = await pg.evaluate(async (fr) => { const t0 = performance.now(); for (let k = 0; k < fr.length; k++) { window.__blMsg.onRel(t0 + k * 33.4, fr[k].rel, fr[k].pr); if (window.BLMSGX.searching) while (window.BLMSGX.searching) await new Promise(z => setTimeout(z, 200)); }
      return { st: window.BLMSGX.st, lock: window.BLMSGX.lock ? (window.BLMSGX.lock.s0 >>> 0).toString(16) : null, msg: window.BLMSGX.msg, rel: window.BLMSGX.release }; }, FX.clip1738.frames);
    ok((r.st === 'locked' || r.st === 'released') && r.lock === FX.clip1738.seed, '3c. held (17:38:08): locked on ' + r.lock + ' (the overlay\'s); ' + r.msg); await pg.close(); }
  ok(!errs.length, '3. no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await br.close(); done();
})().catch(e => { console.log('FAIL page: ' + (e && e.stack || e)); fails++; done(); });
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
