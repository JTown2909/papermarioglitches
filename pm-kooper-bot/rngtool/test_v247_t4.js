/* v247 (console 12-05 10:21 T4 after T3's KO): after a hit, a Charge whose rays the carry drew also takes states built on its own seed with
 * the carried aura pattern / lightning phase at every coin offset (fb14Lock buildStream). Replays the 10:21 T4 capture with a carry on the
 * true seed and pattern but the wrong coin offset (q 30, true 9): with a hit the true state (M 1903, q 9, lag 0) is among the states; with
 * no hit nothing changes (no stream states).
 * usage: PAGE=... [LOG=...] node test_v247_t4.js */
const { chromium } = require('playwright'), fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
const LOG = process.env.LOG || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887/4c7ed27e-pm-rng-log-2026-12-05_10-21-29.json';
async function run(b, cap, hit) {
  const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); await p.goto('file://' + PAGE);
  const r = await p.evaluate(async ({ cap, hit }) => { const T = window.__tot, X = window.__fb14; X.reset();
    T.setStep(T.RT().findIndex(x => x.fb14 === 4)); const T0 = performance.now() - 5000;
    T.v111.ev(`(() => { const M = 1903, trigT = ${T0} - (${cap.trig.n} - 3) * FRAME; FB14.on = true; FB14.rate = chgRate(); FB14.t0 = trigT - (M + 16) * fbRate(); FB14.turn = 4;
      const back = s => Number((BigInt((s - 1) >>> 0) * 0x6a76ae6dn) & 0xffffffffn) >>> 0;
      const mk = q => { const c = Uint8Array.from('20002021102112110000'.split('').map(Number)), ph = [36, 106], f0 = M + 13; let nb = 0; if ([78, 83, 113, 118].includes((f0 + ph[0]) % 130)) nb++; if ([18, 78, 88, 178].includes((f0 + ph[1]) % 220)) nb++;
        let s = 0x8a0d9b38; for (let i = 0; i < nb; i++) s = back(s); const S = fbNew({ s, nc: f0 + q, f: f0, c, ph, l: 0, w: 1, shroom: 2 }); S.out = { 1: { atk: 'claw' }, 2: { atk: 'fire' }, 3: { atk: 'fire' } }; fbEv(S, { k: 'chg', f: M + 13 }); fbEv(S, { k: 'chg', f: M + 16 }); return S; };
      const Tr = mk(9); fbRun(Tr, M + 61); window.__t61 = { s: Tr.s >>> 0, nc: Tr.nc };
      FB14.states = [mk(30)]; if (${hit}) { FB14.hitT = trigT - 6000; FB14.hit = 3; } FB14.freshT = null; return 1; })()`);
    const rr = await T.chgReplay(cap, { fb14: true, t0: T0 });
    return { state: rr.state, o: JSON.parse(T.v111.ev(`(() => { const t = window.__t61, L = FB14.states.slice().sort((x, y) => y.w * y.lw - x.w * x.lw), tot = L.reduce((x, S) => x + S.w * S.lw, 0);
      const i = L.findIndex(S => (S.s >>> 0) === t.s && S.nc === t.nc && S.l === 0), ss = SLOG.filter(e => e.ev === 'fb14StreamStates'), lk = SLOG.filter(e => e.ev === 'fb14Lock').pop();
      return JSON.stringify({ n: L.length, rank: i, w: i >= 0 ? L[i].w * L[i].lw / tot : 0, stream: ss.length ? ss[ss.length - 1] : null, how: lk && lk.how, M: FB14.M[4] }); })()`)) }; }, { cap, hit });
  await p.close(); return Object.assign(r, { errs });
}
(async () => {
  const b = await chromium.launch();
  if (!fs.existsSync(LOG)) { console.log('SKIP: the 12-05 10:21 session log is not on this machine (' + LOG + '; LOG= another copy)'); process.exit(77); }     // v338
  const Lg = JSON.parse(fs.readFileSync(LOG, 'utf8')), cap = Lg.chargeCaptures.find(c => c.stepT === 'Final Bowser T4');
  const A = await run(b, cap, true); console.log('     hit: ' + JSON.stringify(A.o));
  ok(A.state === 'locked' && A.o.how === 'carried' && A.o.M === 1903, 'the T4 capture locks carried at M 1903');
  ok(A.o.stream && A.o.stream.stream > 40, 'after a hit the carry\'s seed builds stream states (' + (A.o.stream && A.o.stream.stream) + ')');
  ok(A.o.rank >= 0 && A.o.rank < 50 && A.o.w > 0.003, 'the true state (q 9, lag 0) is among the states, rank ' + A.o.rank + ', weight ' + A.o.w.toFixed(4));
  const B = await run(b, cap, false); console.log('     no hit: ' + JSON.stringify(B.o));
  ok(B.state === 'locked' && !B.o.stream, 'no hit: no stream states (unchanged)');
  ok(!A.errs.length && !B.errs.length, 'no page errors ' + A.errs.concat(B.errs).slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
