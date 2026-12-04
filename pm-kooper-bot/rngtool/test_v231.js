/* v231 (console 12-03: "the page didnt automatically read the capture"): in the claude.ai frame Chrome's saved grant is not seen
 * (permissions "prompt", device labels empty), so the page asks for the camera itself, then opens the OBS Virtual Camera; with no
 * OBS camera yet it starts when one appears; the outcome is saved in the log (more.camAuto). usage: PAGE=... node test_v231.js */
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const PAGE = process.env.PAGE || process.argv[2];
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
    let mid = null; if (mode === 'late') { mid = await p.evaluate(() => !!window.__tot.v111.ev('V.camOn')); await p.evaluate(() => window.__obsStart()); await p.waitForTimeout(1200); }
    const r = await p.evaluate(() => ({ v: window.__tot.VERSION, on: !!window.__tot.v111.ev('V.camOn'), asks: window.__asks, opened: window.__opened, label: window.__tot.v111.ev("V.stream ? V.stream.getVideoTracks()[0].label : ''"), msg: document.getElementById('cam-msg').textContent, why: window.__tot.v111.ev('V.camAutoWhy') }));
    if (mode === 'prompt') ok(r.v >= 'v231', 'page version v231+');
    ok(r.on === want && (!want || r.label === 'OBS Virtual Camera') && (mode !== 'late' || mid === false), mode + ': ' + (want ? 'asks Chrome, then watches the OBS camera' : 'does not start') + (mode === 'late' ? ' once OBS starts its Virtual Camera' : '') + ' (' + JSON.stringify(r).slice(0, 300) + ')');
    ok(r.why && (want ? r.why.started === true : r.why.ask === 'NotAllowedError'), '  the outcome is kept for the log');
    ok(!errs.length, '  no page errors ' + errs.slice(0, 2).join(' | ')); await p.close(); }
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
