// High Caps, Final Bowser phase 2 Super Charge read with Bowser's Star Rod aura up (12-08 15:34 / 17:05 console no-locks).
// 1. the kept reads do not lock on the fb2 profile (no aura) but do on the aura profile (fb1); 15:35's aura-free read locks its seed on both
// 2. in the built High Caps page, a kept no-lock on boss 'fb2' runs the aura re-read and says the aura is up (seed shown)
// Skips when the uploaded logs are not on this machine.
const fs = require('fs'), path = require('path');
const LOGS = process.env.LOGS || '/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887';
const OUT = process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
const HC = path.join(OUT, 'high_caps_standalone.html');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const capOf = f => { const p = path.join(LOGS, f); if (!fs.existsSync(p)) return null; return JSON.parse(fs.readFileSync(p, 'utf8')).chargeCaptures.filter(c => c.prof === 'fb2').pop(); };
(async () => {
  const C = { a1534: capOf('fcc6af18-pm-rng-log-2026-12-08_15-34-42.json'), a1705: capOf('92fc8c9e-pm-rng-log-2026-12-08_17-05-27.json'), n1535: capOf('0031a50c-pm-rng-log-2026-12-08_15-35-48.json') };
  if (!C.a1534 || !C.a1705 || !C.n1535 || !fs.existsSync(HC)) { console.log('(skipped: ' + (!fs.existsSync(HC) ? 'no page at ' + HC : 'the 12-08 15:34 / 17:05 / 15:35 logs are not on this machine') + ')'); process.exit(77); }     // v338: a skip (exit 77), not a pass: the input is not on this machine
  const { chromium } = require('playwright'), b = await chromium.launch(), errs = [];
  const open = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { try { localStorage.clear(); } catch (e) {} }); await p.goto('file://' + HC); await p.waitForTimeout(500); return p; };
  const rep = async (cap, prof) => { const p = await open(); const r = await p.evaluate(async ([c, prof]) => { const x = await window.__tot.chgReplay(Object.assign({}, c, { prof }), { maxAlts: 0 }); return { state: x.state, best: x.best }; }, [cap, prof]); await p.close(); return r; };
  // ---- 1
  const r = {}; for (const [k, c] of Object.entries(C)) { r[k] = { fb2: await rep(c, 'fb2'), fb1: await rep(c, 'fb1') }; console.log('   ' + k + ' ' + JSON.stringify(r[k])); }
  ok(r.a1534.fb2.state === 'nolock' && r.a1705.fb2.state === 'nolock', '1. the aura-up reads do not lock without the aura (fb2)');
  ok(r.a1534.fb1.state === 'locked' && r.a1534.fb1.best.seed === '3abeef22' && r.a1705.fb1.state === 'locked' && r.a1705.fb1.best.seed === '6fbbab0c', '1. with the aura (fb1) they lock: 15:34 3abeef22, 17:05 6fbbab0c');
  ok(r.n1535.fb2.state === 'locked' && r.n1535.fb1.state === 'locked' && r.n1535.fb2.best.seed === r.n1535.fb1.best.seed, '1. 15:35 (no aura) locks the same seed on both profiles');
  // ---- 2
  { const p = await open();
    const o = await p.evaluate(async c => { const g = id => document.getElementById(id); g('hc-boss').value = 'fb2'; g('hc-boss').dispatchEvent(new Event('change'));
      window.__hcAura.onKept(Object.assign({}, c, { result: { outcome: 'nolock' } }));
      for (let i = 0; i < 120 && !/aura is up|not the aura/.test(window.__hcAura.st.msg); i++) await new Promise(r => setTimeout(r, 250));
      return { msg: window.__hcAura.st.msg, status: g('hc-status').textContent }; }, C.a1705);
    ok(/aura is up/.test(o.msg) && /6fbbab0c/.test(o.msg) && /Peach Beam/.test(o.status), '2. High Caps: a phase 2 no-lock re-reads with the aura and says so: ' + o.msg.slice(0, 90));
    await p.close(); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'all ok');
})();
