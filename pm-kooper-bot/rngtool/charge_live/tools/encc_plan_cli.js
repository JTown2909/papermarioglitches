/* ChargeTime v307 (Any% English CC): the model's plan for one banner, from a JSON on stdin (the emulator end to end, charge_live/tools/encc_us/encc_e2e.py):
 * { fight: 'f1' | 'f2', env: 'emu' | 'console', chain: [{ f, s (hex: the seed before the frame's shake block) }] (banner frames 4..39 in order),
 *   gaps: [draws between the blocks], earliest: A tick, aim } -> { plan, states, rolls (the plan's A on every state) } on stdout */
'use strict';
const path = require('path'), ECM = require(process.env.ECM || path.join(__dirname, '..', 'encc_model.js'));
const I = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const C = I.chain.map((c, j) => ({ f: c.f, j, list: [...Array(23).keys()] })), sol = { s: I.chain.map(c => parseInt(c.s, 16) >>> 0), gaps: I.gaps };
const S = ECM.statesOf(ECM.seedsOf([sol], C)), from = I.earliest, N = 1800, T = S.map(x => ECM.table(x, I.fight, from, N, { env: I.env }));
const PD = (() => { const sd = 0.96, o = []; let z = 0; for (let d = -4; d <= 4; d++) { const w = Math.exp(-d * d / (2 * sd * sd)); o.push([d, w]); z += w; } return o.map(([d, w]) => [d, w / z]); })();
const p = ECM.chances(S, T), P = ECM.plan(p, from, from, PD, { aim: I.aim || 0.9 });
const W = S.reduce((a, x) => a + x.w, 0);
console.log(JSON.stringify({ plan: P, states: S.map(x => ({ s: (x.s >>> 0).toString(16), nc: x.nc, pre: x.pre, w: +(x.w / W).toFixed(4) })),
  rolls: S.map(x => ECM.rollsAt(x, I.fight, P.A, { env: I.env })) }));
