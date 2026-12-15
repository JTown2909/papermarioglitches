/* v303: a fight's Mario entry-animation references for shared/entry_anim.js from console clips (clip_samp.py samples), with a
 * leave-one-out check. Each clip is aligned on its own fade exactly as the page aligns a capture (EntryAnim.fade with the fight's plateau):
 * E = t50 - HALF frames; HALF (E to the fade's 50 % crossing) from the clips' menus, which come 43 frames after the entry roll (Final
 * Bowser phase 1: the first picture with the menu icons in the region, 43 frames on). A class's reference per frame E + o is the mean of
 * its clips' pictures nearest to E + o.
 * usage: node build_clip_refs.js FIGHT 'x,y,w,h' SW SH O0 O1 PLATEAU HALF CLASS=SAMPLE.json [...]   (writes FIGHT.json; then
 *        python3 build_refs.py --js). HALF '-' measures it from the clips' menus (printed, per class too); LOO=1 only checks. */
'use strict';
const fs = require('fs'), path = require('path'), EA = require(path.join(__dirname, '..', 'entry_anim.js'));
const RATE = 1000 / (60000 / 1001 / 2), MENU = 43;
function load(p) { const d = JSON.parse(fs.readFileSync(p, 'utf8')); return { name: path.basename(p, '.json'), sw: d.sw, sh: d.sh, G: d.frames.map(([t, b]) => [t, new Uint8Array(Buffer.from(b, 'base64'))]) }; }
function fadeOf(c, PN) { const ea = EA.make({ sw: c.sw, sh: c.sh, half: 0, o0: 0, o1: 0, plateau: PN, refs: {} }); for (const [t, g] of c.G) { ea.frame(t, g); const f = ea.fade(); if (f) return f; } return null; }
const mean = g => g.reduce((a, v) => a + v, 0) / g.length;
function menuHalf(c, fd) { const i = c.G.findIndex(([t, g]) => t > fd.t50 && mean(g) > fd.top + 10); return i < 0 ? null : (fd.t50 - (c.G[i][0] - MENU * RATE)) / RATE; }
const near = (G, t) => { let b = null, bd = 1e9; for (const x of G) { const d = Math.abs(x[0] - t); if (d < bd) { bd = d; b = x; } } return b[1]; };
function refsOf(clips, O0, O1, HALF, PN) {
  const R = {};
  for (const cls of ['run', 'hop', 'trip']) { const src = clips.filter(c => c.cls === cls); if (!src.length) continue; R[cls] = [];
    for (let o = O0; o <= O1; o++) { const acc = new Float64Array(src[0].sw * src[0].sh);
      for (const c of src) { const g = near(c.G, c.fd.t50 - HALF * RATE + o * RATE); for (let i = 0; i < g.length; i++) acc[i] += g[i]; }
      R[cls].push(Uint8Array.from(acc, v => Math.round(v / src.length))); } }
  return R;
}
function classify(c, cfg) { const ea = EA.make(cfg); for (const [t, g] of c.G) { ea.frame(t, g); const r = ea.result(RATE); if (r) return r; } return null; }
if (require.main === module) {
  const [fid, reg, sw, sh, o0, o1, pn, half] = process.argv.slice(2, 10), A = process.argv.slice(10);
  const O0 = +o0, O1 = +o1, PN = +pn, clips = A.map(a => { const [cls, p] = a.split('='); return Object.assign(load(p), { cls }); });
  for (const c of clips) { c.fd = fadeOf(c, PN); if (!c.fd) throw new Error('no fade in ' + c.name); c.half = menuHalf(c, c.fd); }
  const hs = clips.map(c => c.half).filter(v => v != null), HALF = half === '-' ? +(hs.reduce((a, v) => a + v, 0) / hs.length).toFixed(3) : +half, halfBy = {};
  for (const cls of ['run', 'hop', 'trip']) { const v = clips.filter(c => c.cls === cls && c.half != null).map(c => c.half); if (v.length) halfBy[cls] = +(v.reduce((a, x) => a + x, 0) / v.length).toFixed(3); }
  console.log('half', HALF, 'by class', JSON.stringify(halfBy), clips.map(c => c.name + ':' + (c.half == null ? '-' : c.half.toFixed(2))).join(' '));
  const base = { id: fid, region: reg.split(',').map(Number), sw: +sw, sh: +sh, plateau: PN, half: HALF, o0: O0, o1: O1 };
  let ok = 0; for (const c of clips) { const others = clips.filter(x => x !== c), r = classify(c, Object.assign({}, base, { refs: refsOf(others, O0, O1, HALF, PN) }));
    if (r && r.cls === c.cls) ok++; console.log('LOO', c.name, c.cls, '->', r ? r.cls + ' ' + r.conf + ' ' + JSON.stringify(r.score) : 'none'); }
  console.log('leave-one-out', ok + '/' + clips.length);
  if (process.env.LOO !== '1') { const refs = refsOf(clips, O0, O1, HALF, PN), b64 = {}; for (const k in refs) b64[k] = refs[k].map(u => Buffer.from(u).toString('base64'));
    fs.writeFileSync(path.join(__dirname, fid + '.json'), JSON.stringify(Object.assign(base, { halfBy, src: clips.map(c => [c.cls, c.name]), refs: b64 })));
    console.log('wrote', fid + '.json'); }
}
module.exports = { load, fadeOf, refsOf, classify, RATE };
