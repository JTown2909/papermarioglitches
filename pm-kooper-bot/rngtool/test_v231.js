/* v231 / v244: without a camera grant (permissions "prompt", device labels empty) the page does NOT ask Chrome on load (v244, the
 * runner: the prompt kept coming back; "it should not appear until after i press start watching"); it waits, the outcome saved in
 * the log (more.camAuto). Start watching then asks Chrome and opens the OBS Virtual Camera (also when the default camera is busy);
 * a refusal does not start. usage: PAGE=... node test_v231.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';     // v338: the default build when neither is given (it was file://undefined)
const fake = (mode) => { try { localStorage.setItem('tot-camauto', '1'); } catch (e) {}
  const md = navigator.mediaDevices; let granted = false, obsOn = mode !== 'late'; window.__asks = 0; window.__opened = [];
  window.__obsStart = () => { obsOn = true; md.dispatchEvent(new Event('devicechange')); };
  md.enumerateDevices = async () => { const L = granted; const d = [{ kind: 'videoinput', label: L ? 'Capture Card' : '', deviceId: L ? 'cc' : '', groupId: '' }]; if (obsOn) d.push({ kind: 'videoinput', label: L ? 'OBS Virtual Camera' : '', deviceId: L ? 'obs1' : '', groupId: '' }); return d; };
  md.getUserMedia = async (c) => { window.__asks++; if (mode === 'deny') throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); granted = true;
    const id = c && c.video && c.video.deviceId && c.video.deviceId.exact; window.__opened.push(id || 'default');
    if (mode === 'busy' && !id) throw Object.assign(new Error('busy'), { name: 'NotReadableError' });
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const g = cv.getContext('2d'); setInterval(() => { g.fillStyle = '#' + (Math.random() * 0xffffff | 0).toString(16).padStart(6, '0'); g.fillRect(0, 0, 320, 180); }, 30);
    const s = cv.captureStream(30), t = s.getVideoTracks()[0]; Object.defineProperty(t, 'label', { value: id === 'obs1' ? 'OBS Virtual Camera' : 'Capture Card' }); return s; };
  navigator.permissions.query = async () => ({ state: 'prompt' }); };
(async () => {
  const b = await chromium.launch();
  for (const [mode, want] of [['prompt', true], ['busy', true], ['deny', false], ['late', true]]) {
    const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(`(${fake.toString()})(${JSON.stringify(mode)})`);
    await p.goto('file://' + PAGE); await p.waitForTimeout(1500);
    const r0 = await p.evaluate(() => ({ v: window.__tot.VERSION, on: !!window.__tot.v111.ev('V.camOn'), asks: window.__asks, why: window.__tot.v111.ev('V.camAutoWhy') }));
    if (mode === 'prompt') ok(r0.v >= 'v244', 'page version v244+');
    ok(!r0.on && r0.asks === 0 && r0.why && r0.why.waits === 'Start watching', mode + ': no camera prompt on load, waits for Start watching (' + JSON.stringify(r0).slice(0, 200) + ')');
    if (mode === 'late') { await p.evaluate(() => window.__obsStart()); await p.waitForTimeout(1200); ok(!(await p.evaluate(() => !!window.__tot.v111.ev('V.camOn'))) && (await p.evaluate(() => window.__asks)) === 0, '  OBS starting its camera does not prompt either'); }
    await p.click('#cam-start'); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => ({ on: !!window.__tot.v111.ev('V.camOn'), asks: window.__asks, opened: window.__opened, label: window.__tot.v111.ev("V.stream ? V.stream.getVideoTracks()[0].label : ''"), msg: document.getElementById('cam-msg').textContent }));
    ok(r.asks >= 1 && r.on === want && (!want || r.label === 'OBS Virtual Camera'), '  Start watching ' + (want ? 'asks Chrome, then watches the OBS camera' : 'asks Chrome; refused: does not start') + ' (' + JSON.stringify(r).slice(0, 260) + ')');
    ok(!errs.length, '  no page errors ' + errs.slice(0, 2).join(' | ')); await p.close(); }
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
