/* High Caps "Caps" panel tables (high_caps/README.md, "Caps panel"): node high_caps/caps_gen.js --laki lw1.json lw2.json ... > high_caps/caps_tables.json
 * Per-frame odds are exact (pure roll odds, hc_caps.js capP); this file stores the measured waits and neighbour odds:
 *   Blooper (value 90 / 97 Dodge Master) and phase 2 (value 60): powerbounce/ladder_tables.txt (ladder.c: 2000 random locked states,
 *     2 h of confirm frames each, first frame at least 3 s after the lock): median / 90th percentile wait to the first frame >= K, and the
 *     chances that the frames one before and one after the soonest >= K frame also give >= K, summed (n1 = (P - 0.5) / 0.25 from its
 *     50/25/25 press column; for rare K the frame before is < K by construction, so n1 is the frame after alone); n2 (two frames off) is
 *     not in the ladder: 0.8 n1
 *   Lakilester (value 75): high_caps/caps_laki_sim.js runs (laki_model.js scanner, 1 damage a hit, no HP limit), pooled.
 * Rows keep only K whose median (and 90th percentile) were reached in the scan; hc_caps.js extends with the geometric wait. */
'use strict';
const fs = require('fs'), path = require('path');
const lad = fs.readFileSync(path.join(__dirname, '..', 'powerbounce', 'ladder_tables.txt'), 'utf8').split('\n');
function ladder(boss, dm) {
  const out = {}; let on = false;
  for (const l of lad) {
    if (l.startsWith('# boss')) { on = l.includes('boss ' + boss + ' dm ' + dm + ' '); continue; }
    if (!on || l.startsWith('#') || !l.trim()) continue;
    const t = l.trim().split(/\s+/), K = +t[0], med = t[3] === '-' ? null : +t[3], p90 = t[4] === '-' ? null : +t[4], press = +t[t.length - 1];
    if (med != null) { const n1 = Math.max(0, (press - 0.5) / 0.25); out[K] = { med, p90, n1: +n1.toFixed(4), n2: +(0.8 * n1).toFixed(4) }; }
  }
  return out;
}
function capP(v, K) { let c = 200, p = 1; for (let k = 0; k <= K - 3; k++) { c = Math.floor(c * v / 100); p *= Math.min(1, (c + 1) / 101); } return p; }
const lakiFiles = []; { const i = process.argv.indexOf('--laki'); if (i >= 0) lakiFiles.push(...process.argv.slice(i + 1)); }
function laki() {
  const runs = lakiFiles.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), out = {};
  if (!runs.length) return out;
  for (const K of Object.keys(runs[0])) {
    const r = runs.map(x => x[K]); if (r.some(x => x.med == null)) continue;
    const avg = k => r.reduce((a, x) => a + x[k], 0) / r.length, wavg = k => r.reduce((a, x) => a + x[k] * x.nfirst, 0) / r.reduce((a, x) => a + x.nfirst, 0);
    // the sim's c1 / c2 are the frames 1 / 2 after a run's first frame (the frame before is < K); a frequent K's soonest frame is the scan's
    // first, so its frame before is a fresh frame: + P(>= K) (pK from the exact odds, value 75)
    const pK = capP(75, +K), fr = pK > 0.2 ? pK : 0;
    out[K] = { med: +avg('med').toFixed(2), p90: r.some(x => x.p90 == null) ? null : +avg('p90').toFixed(2), n1: +(wavg('c1') + fr).toFixed(4), n2: +(wavg('c2') + fr).toFixed(4) };
  }
  return out;
}
process.stdout.write(JSON.stringify({ src: 'ladder.c (Blooper, phase 2) + caps_laki_sim.js x' + lakiFiles.length + ' (Lakilester)', blooper: ladder('blooper', 0), blooperDM: ladder('blooper', 1), fb2: ladder('fb2', 0), laki: laki() }) + '\n');
