/* v230: (1) Normal Boots Hallway T5 Power Bounce (hwpb6n) with Power Rush in Danger: hits 8, 7, 6, 5, ten effect draws each (the
 * emulator, console 12-03 15:15 / 16:28 / 18:59: three 5 caps on frames the page called 6+); hwpb6n_nopr keeps the emulator fixtures'
 * no-Power-Rush loadout. (2) The OBS Virtual Camera starts by itself on load when Chrome already allows the camera (cam-auto), not
 * when the box is off or access is not granted yet (v244: not granted -> no prompt on load, Start watching asks). usage: PAGE=... node test_v230.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const fakeCam = (perm, auto) => { try { localStorage.setItem('tot-camauto', auto ? '1' : '0'); } catch (e) {}
  const md = navigator.mediaDevices; if (!md) return;
  md.enumerateDevices = async () => [{ kind: 'videoinput', label: 'OBS Virtual Camera', deviceId: 'obs1', groupId: 'g' }];
  md.getUserMedia = async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d'); setInterval(() => { g.fillStyle = '#' + (Math.random() * 0xffffff | 0).toString(16).padStart(6, '0'); g.fillRect(0, 0, 640, 360); }, 30);
    const s = c.captureStream(30), t = s.getVideoTracks()[0]; Object.defineProperty(t, 'label', { value: 'OBS Virtual Camera' }); window.__camOpened = (window.__camOpened || 0) + 1; return s; };
  navigator.permissions.query = async () => ({ state: perm }); };
(async () => {
  const b = await chromium.launch();
  const R = await (async () => { const p = await b.newPage(); await p.goto('file://' + PAGE);
    const r = await p.evaluate(() => { const P = window.__tot.v111.ev('R.PROFILES'); const n = id => Object.values(P[id].effects).map(a => a.length).join(); return { v: window.__tot.VERSION, pr: n('hwpb6n'), nopr: n('hwpb6n_nopr') }; }); await p.close(); return r; })();
  ok(R.v >= 'v230', 'page version v230+');
  ok(R.pr === '10,10,10,10' && R.nopr === '10,10,8,8', 'hwpb6n: ten draws on each of hits 1-4 (Power Rush, Danger); the no-Power-Rush profile 10,10,8,8 (' + JSON.stringify(R) + ')');
  for (const [perm, auto, want] of [['granted', true, true], ['granted', false, false], ['prompt', true, false], ['denied', true, false]]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(`(${fakeCam.toString()})(${JSON.stringify(perm)}, ${auto})`);
    await p.goto('file://' + PAGE); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => ({ on: !!window.__tot.v111.ev('V.camOn'), opened: window.__camOpened || 0, msg: document.getElementById('cam-msg').textContent, box: document.getElementById('cam-auto').checked, log: window.__tot.v111.ev("SLOG.filter(e => e.ev === 'camAuto').map(e => JSON.stringify(e)).join(' ')") }));
    ok(r.on === want && (want ? r.opened >= 1 && /automatically/.test(r.msg) : r.opened === 0), 'permission ' + perm + ', auto ' + auto + ': ' + (want ? 'starts watching by itself' : 'does not start') + ' (' + JSON.stringify(r).slice(0, 260) + ')');
    ok(!errs.length, '  no page errors ' + errs.slice(0, 2).join(' | ')); await p.close(); }
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
