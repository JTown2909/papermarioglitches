// v325: h0.py's chains against GLB.bounces (H0 47, Mario first). usage: node h0chk.js RNGTOOL_DIR H0_JSON
const GLB = require(process.argv[2] + '/charge_live/gl_bounce.js');
const D = require(require('path').resolve(process.argv[3] || 'h0.json'));
for (const r of D) { const A0 = r.A0, coin = r.draws.filter(d => d[1] === '80146d54' && d[0] >= A0)[0];
  const o = { s: parseInt(r.sA, 16), nc: coin[0] - A0 }; const n = GLB.bounces(o, 0, { v: 70, H0: 47, P: 39, B: 6 });
  const obs = new Set(r.draws.filter(d => d[2] === 359 && d[0] >= A0).map(d => d[0])).size; console.log('model', n, 'emu', obs); }
