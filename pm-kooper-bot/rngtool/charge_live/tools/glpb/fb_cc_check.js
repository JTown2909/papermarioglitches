// v317: GLB.ccRoll with the lightning against phase 1 T1 / phase 2 T2 emulator runs (p1_*.json, p2g_*.json): the partner menu's state,
// the bolt phases fitted on the log, the reticle on the target A + 19, 8 sparks on the release + 9, the AI on the release + 61 / 62
const G = require(process.argv[2]), fs = require('fs'); const out = [], fixc = []; let ok = 0, n = 0;
for (const fn of process.argv.slice(3)) {
  const d = JSON.parse(fs.readFileSync(fn)), M = d.marks, rows = d.rows, byF = new Map(rows.map(x => [x.f, x]));
  const p2 = /p2/.test(fn), pm = M.filter(m => m[0] === 'pmenu').map(m => m[1]), ta = M.filter(m => m[0] === 'tA').map(m => m[1]), rel = M.filter(m => m[0] === 'rel').map(m => m[1]);
  const ti = p2 ? 1 : 0; if (rel.length <= ti) continue;
  const m = pm[ti], R = rel[ti], K = R - m, tA = ta[ti] - m;
  // bolts on the log from m on
  const bf = []; let cc = null, nc = null;
  for (let f = m; f < R + 200; f++) { const x = byF.get(f); if (!x) continue; for (const z of x.d) { if (z[0] === 'bolt') bf.push(f - m); if (z[0] === 'coin' && nc == null) nc = f - m; if (/80277518/.test(z[0]) && cc == null) cc = f - m; } }
  if (cc == null) continue;
  const upto = cc + 1, ph = [];
  for (let a = 0; a < 130; a++) for (let b = 0; b < 220; b++) { const o = { ph: [a, b] }, L = []; for (let f = 0; f < upto; f++) for (let i = G.nbolts(o, f); i > 0; i--) L.push(f); if (L.length === bf.filter(f => f < upto).length && L.every((f, i) => f === bf[i])) ph.push([a, b]); }
  // the roll's true value: replay the frame's draws
  const x = byF.get(cc + m); let s = x.s0 >>> 0, v = null; for (const z of x.d) { const r = G.rint(s, z[1]); s = r[0]; if (/80277518/.test(z[0])) v = r[1]; }
  const spec = p2 ? { AI: 62, starrod: true, srChance: 0, T: { slam: 52, claw: 62, fire: 55 }, clawOk: !(d.marks.find(q => /^ai_/.test(q[0])) || [''])[0].includes('claw'), slamOk: !(d.marks.find(q => /^ai_/.test(q[0])) || [''])[0].includes('slam') }
                  : { AI: 61, T: { slam: 52, claw: 62, fire: 55 } };
  spec.ev = [[tA + 19 - K, 58, 1], [9, 359, 8]];
  const res = ph.map(p => G.ccRoll({ s: byF.get(m).s0 >>> 0, nc, ph: p }, -1e9, null, K, spec));
  const good = res.some(r => r && r.v === v); n++; if (good) ok++;
  if (process.env.FIX) fixc.push({ log: fn.split('/').pop(), phase: p2 ? 2 : 1, s: (byF.get(m).s0 >>> 0).toString(16), nc, ph: ph[0], K, tA, roll: v, at: cc - K, clawOk: spec.clawOk !== false, slamOk: spec.slamOk !== false, atk: (res[0] || {}).atk });
  out.push([fn.split('/').pop(), 'K', K, 'tA', tA, 'phases', ph.length, 'roll', v, 'at', cc - K, 'model', res.map(r => r && r.atk + ':' + r.v).join(' '), good ? 'ok' : 'BAD']);
}
out.forEach(r => console.log(r.join(' '))); console.log('cc with bolts', ok, '/', n); if (process.env.FIX) fs.writeFileSync(process.env.FIX, JSON.stringify({ about: 'v317 Final Bowser Close Calls with the lightning (tools/glpb/p1_run.py / p2_run.py, emulator JP): the partner menu state, its bolt phases, the release K and Parakarry\'s target A (frames from the menu), the roll', cases: fixc }));
