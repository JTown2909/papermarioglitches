/* v300: real clips in the Shaking text library (animated WebP, shake_map/library/media/<id>.webp; clip "real", source console | emulator).
 * 1. The data: every clip "real" entry has its .webp in media/ (a RIFF WEBP with an ANIM chunk), source console | emulator and a clip_note;
 *    every stand-in still has its GIF (or none); no unused file in media/; the media total stays under 7 MB.
 *    v308: the newer emulator clips are 224-256 px wide (the 69 earlier ones 320); a line whose chapter shows the same text in the same
 *    scene may share another real line's file (clip_note: "The same clip as 0x...").
 * 2. The artifact build carries the clips once: its gzipped standalone copy has the SHK_MEDIA marker in #shklib-media, and standaloneHtml()
 *    (the Save for OBS mode button) rebuilds timeout_timer_standalone.html byte for byte from it and the page's own #shklib-media.
 *    Both files are under 16 MB.
 * 3. In the page: choosing the library shows the counts from the data, each real card's <img> is a data:image/webp that decodes to its
 *    width x height, and the REAL CLIP badge's title names the source.
 * usage: node test_v300_shkclips.js   (TOT_OUT: the build folder) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const D = process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
const LIB = path.join(__dirname, 'shake_map', 'library');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  // ---- 1: the data and media/
  const E = JSON.parse(fs.readFileSync(path.join(LIB, 'library_data.json'), 'utf8')).entries;
  const real = E.filter(e => e.clip === 'real'), stand = E.filter(e => e.clip !== 'real');
  const GR = JSON.parse(fs.readFileSync(path.join(LIB, 'library_data.json'), 'utf8')).groups || {}, GK = Object.keys(GR);
  const files = fs.readdirSync(path.join(LIB, 'media')), used = new Set(E.filter(e => e.gif).map(e => e.gif).concat(GK.map(k => GR[k].gif).filter(x => x)));
  const isAnimWebp = f => { const b = fs.readFileSync(path.join(LIB, 'media', f)); return b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP' && b.indexOf('ANIM') > 0; };
  const own = e => e.gif === e.id.slice(2) + '.webp', shared = real.filter(e => !own(e));
  ok(real.every(e => (own(e) || (e.clip_note.includes('The same clip as 0x' + e.gif.slice(0, 6)) && real.some(o => o !== e && own(o) && o.gif === e.gif)))
    && files.includes(e.gif) && isAnimWebp(e.gif)), real.length + ' real clips, each an animated WebP <id>.webp in media/ (' + shared.length + ' share another real line\'s file)');
  ok(real.every(e => (e.source === 'console' || e.source === 'emulator') && e.clip_note && e.w >= 220 && e.w <= 320 && e.h > 150),
    'each real clip: source console / emulator, a clip_note, 220-320 px wide (' + real.filter(e => e.w === 320).length + ' at 320)');
  ok(stand.every(e => !e.gif || (e.gif.endsWith('.gif') && files.includes(e.gif))), stand.length + ' stand-ins keep their GIF (or text only)');
  ok(files.every(f => used.has(f)), 'no unused file in media/ (' + files.filter(f => !used.has(f)).join(',') + ')');
  // v301: a group (Koopa Koot's favours) is one card: its lines have no media of their own, the group has one real clip
  const inG = E.filter(e => e.group && GR[e.group]), realG = GK.filter(k => GR[k].clip === 'real');
  ok(GK.length && inG.length && inG.every(e => !e.gif && e.clip !== 'real') && GK.every(k => E.some(e => e.group === k)),
    'groups ' + GK.join(',') + ': ' + inG.length + ' lines without media of their own');
  ok(realG.every(k => { const g = GR[k]; return g.gif === g.clip_id.slice(2) + '.webp' && files.includes(g.gif) && isAnimWebp(g.gif) && g.source === 'emulator' && g.clip_note && g.w === 320 && g.h > 200; }),
    realG.length + ' group card(s) with a real clip (animated WebP <id>.webp, 320 px, source and clip_note)');
  const tot = files.reduce((a, f) => a + fs.statSync(path.join(LIB, 'media', f)).size, 0);
  ok(tot < 7e6, 'media/ total ' + (tot / 1e6).toFixed(2) + ' MB (under 7)');
  const M = E.filter(e => e.verdict === 'mandatory'), RM = M.filter(e => e.clip === 'real');
  console.log('     real clips: ' + real.length + ' (console ' + real.filter(e => e.source === 'console').length + ', emulator ' + real.filter(e => e.source === 'emulator').length + '); mandatory ' + RM.length + ' of ' + M.length);
  // ---- 2: the artifact's copy, rebuilt by the Save button's function
  const ART = path.join(D, 'timeout_timer.html'), SA = path.join(D, 'timeout_timer_standalone.html');
  const art = fs.readFileSync(ART, 'utf8'), sa = fs.readFileSync(SA, 'utf8');
  ok(fs.statSync(ART).size < 16e6 && fs.statSync(SA).size < 16e6, 'artifact ' + (fs.statSync(ART).size / 1e6).toFixed(2) + ' MB, standalone ' + (fs.statSync(SA).size / 1e6).toFixed(2) + ' MB (under 16)');
  const br = await chromium.launch();
  { const ctx = await br.newContext(), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + ART); await p.waitForTimeout(1000);
    const r = await p.evaluate(async () => { const src = document.getElementById('standalone');
      const raw = await new Response(new Blob([Uint8Array.from(atob(src.textContent.trim()), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      const h = await window.__tot.v111.ev("standaloneHtml(document.getElementById('standalone'))"); return { marker: raw.indexOf('id="shklib-media">/*SHK_MEDIA*/') >= 0, rawLen: raw.length, h }; });
    ok(r.marker, 'the artifact\'s gzipped copy has /*SHK_MEDIA*/ in place of the clips (' + r.rawLen + ' chars)');
    ok(r.h === sa, 'standaloneHtml() rebuilds timeout_timer_standalone.html exactly (' + r.h.length + ' / ' + sa.length + ')');
    ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 2)));
    await ctx.close(); }
  // ---- 3: the library in the page
  { const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
    await p.goto('file://' + SA); await p.waitForTimeout(800); await p.selectOption('#s-cat', 'shake-lib'); await p.waitForTimeout(800);
    await p.evaluate(() => document.querySelectorAll('#shklib details.sl-area').forEach(d => { d.open = true; })); await p.waitForTimeout(1500);
    const v = await p.evaluate(() => ({ clips: document.querySelector('#shklib .sl-clips').textContent,
      real: [...document.querySelectorAll('#shklib .sl-e')].filter(c => c.querySelector('.sl-clip.real')).map(c => { const i = c.querySelector('img');
        return { webp: !!i && /^data:image\/webp;base64,/.test(i.src), w: i && i.naturalWidth, h: i && i.naturalHeight, aw: i && +i.getAttribute('width'), ah: i && +i.getAttribute('height'), t: c.querySelector('.sl-clip.real').title }; }),
      stand: document.querySelectorAll('#shklib .sl-e .sl-clip:not(.real)').length }));
    const realCards = real.filter(e => !(e.group && GR[e.group])).length + realG.length, nCards = E.length - inG.length + GK.length;
    ok(v.clips === 'Real clips: ' + RM.length + ' of ' + M.length + ' mandatory', '"' + v.clips + '"');
    ok(v.real.length === realCards && v.stand === nCards - realCards, v.real.length + ' REAL CLIP cards, ' + v.stand + ' STAND-IN (' + nCards + ' cards)');
    ok(v.real.every(x => x.webp && x.w === x.aw && x.h === x.ah && x.w >= 220 && x.w <= 320), 'each real card shows a WebP that decodes to its size (' + v.real.filter(x => !(x.webp && x.w === x.aw && x.h === x.ah)).length + ' bad)');
    ok(v.real.every(x => /console recording|emulator/.test(x.t)), 'the REAL CLIP badge names the source');
    ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 2)));
    await p.evaluate(() => { localStorage.removeItem('chargetime-category'); }); await ctx.close(); }
  await br.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
