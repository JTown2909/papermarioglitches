/* ChargeTime v333: Kolorado's jungle shout (US MSG 0x1000BC, held by the Spear Guys), the runner's two console clips 12-20 09:16
 * (charge_live/README.md v333). Fixture fixtures/encc_jungle_fit.json: each page's shake bits per frame seen (charge_live/tools/
 * encc_jungle_fit.py), the seed and the gaps (charge_live/tools/encc_jungle_search.c: 2^32 on frame 0, then each next frame).
 *  1. the fits: each page's seed gives every known bit of every frame with the fixture's gaps, each gap the smallest that fits (0..300), the
 *     gaps are the step's one draw (2 now and then; one frame never seen = a whole frame's draws + 1); seeds a draw either side fail.
 *  2. the model's frame: [step][2 draws a glyph]: page 1 13 glyphs (26), page 2 30 (60); frame 0 alone leaves 73 / 1 (the search's count).
 *  3. no read on the route: the English route column keeps its three rows (no jungle row: the seed does not carry to Mt. Lavalava).
 *  4. the library card 0x1000BC carries the English route's note (both pages, both seeds, why it is not on the route); every other card
 *     and the route's own files as on v332 (encc_live / encc_model / encc_data untouched).
 *  5. the page: VERSION v333; the English route shows its three rows; the library card shows the note.
 * usage: node test_v333_kolorado_jungle.js   (the page checks need the build: TOT_OUT or the scratchpad's timeout_timer) */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const ECM = require(path.join(H, 'charge_live', 'encc_model.js'));
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'encc_jungle_fit.json'), 'utf8'));
const DIV = Math.floor(0xFFFFFFFF / 10001), hex = s => (s >>> 0).toString(16).padStart(8, '0');
function drawBits(s, n) { const b = []; for (let i = 0; i < n; i++) { let v; do { s = ECM.adv(s); v = Math.floor(s / DIV); } while (v > 10000); b.push(v & 1); } return [s, b]; }
const fits = (bits, row) => bits.every((b, i) => row[i] === '.' || +row[i] === b);
// the chain from a seed: each frame at its smallest gap 0..G -> gaps, or null at the first frame that does not fit
function chain(seed, P, G) {
  const n = 2 * P.glyphs; let [s, b] = drawBits(seed >>> 0, n); if (!fits(b, P.bits[0])) return null; const gaps = [];
  for (let j = 1; j < P.bits.length; j++) { let t = s, g = 0, hit = null;
    for (; g <= G; g++) { const [e, bb] = drawBits(t, n); if (fits(bb, P.bits[j])) { hit = e; break; } t = ECM.adv(t); }
    if (hit == null) return null; gaps.push(g); s = hit; }
  return gaps;
}
/* ---------- 1-2: the fits ---------- */
for (const P of FX.pages) {
  const known = P.bits.reduce((a, r) => a + [...r].filter(c => c !== '.').length, 0), all = P.bits.length * 2 * P.glyphs;
  ok(P.bits.every(r => r.length === 2 * P.glyphs), 'page ' + P.page + ' "' + P.text + '": ' + P.glyphs + ' glyphs, ' + 2 * P.glyphs + ' draws a frame, ' + P.bits.length + ' frames, ' + known + ' of ' + all + ' bits measured');
  const g = chain(parseInt(P.seed, 16), P, 300);
  ok(g && g.join(',') === P.gaps.join(','), 'page ' + P.page + ': seed ' + P.seed + ' fits every measured bit of all ' + P.bits.length + ' frames at the fixture\'s gaps');
  const whole = 2 * P.glyphs + 1, odd = P.gaps.filter(x => x !== 1);
  ok(odd.every(x => x === 2 || x === whole + 1 || x === whole), 'page ' + P.page + ': the gaps are the step (1), now and then one more (2), or a frame never seen (' + whole + '+): ' + JSON.stringify(odd));
  let near = 0, s = parseInt(P.seed, 16) >>> 0; for (let d = 1; d <= 3; d++) { s = ECM.adv(s); if (chain(s, P, 300)) near++; }
  ok(near === 0, 'page ' + P.page + ': the seeds 1-3 draws on do not fit');
  ok(P.frame0_candidates === (P.page === 1 ? 73 : 1), 'page ' + P.page + ': its first frame alone leaves ' + P.frame0_candidates + ' (the 2^32 search), the rest of the frames one');
}
/* ---------- 3-4: the route and the library ---------- */
const live = fs.readFileSync(path.join(H, 'charge_live', 'encc_live.js'), 'utf8');
ok(/const EC_HEADS = \['Kolorado: Yeowch \(kzn_02\)', 'Fight 1: [^']+', 'Fight 2: [^']+'\];/.test(live) && !/Yaaaaaaargh|Yeeeeek/.test(live), 'the route column keeps its three rows; no jungle row (it does not carry)');
const LIB = JSON.parse(fs.readFileSync(path.join(H, 'shake_map', 'library', 'library_data.json'), 'utf8')), E = LIB.entries.find(e => e.id === '0x1000BC');
const note = E && E.cats && E.cats.en_cc || '';
ok(/"Yaaaaaaargh!!" \(13 shaking glyphs/.test(note) && /"Yeeeeek! \/ H---E---L---P\.\.\. HELP!!" \(30 shaking glyphs/.test(note), 'the library card 0x1000BC: both pages\' US text and glyph counts');
ok(/page 1 one seed \(54 frames; its first frame alone leaves 73\)/.test(note) && /page 2 one seed \(57 frames; its first frame alone leaves 1\)/.test(note) && /too many unknown draws for the seed to carry/.test(note), 'the card: both reads and why it is not on the route');
ok(!/\b(jan|kzn)_\d\d\b/.test(note), 'the card\'s note names no map code');
ok(LIB.entries.filter(e => e.cats && e.cats.en_cc).length === 2, 'two cards carry an English-route note (the First Strike banner, this one)');
/* ---------- 5: the page ---------- */
const page = path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'timeout_timer_standalone.html');
const tpl = fs.readFileSync(path.join(H, 'page_template.html'), 'utf8'); ok(/const VERSION = 'v33[3-9]'/.test(tpl) || /const VERSION = 'v3[4-9]\d'/.test(tpl), 'page VERSION v333+');
(async () => {
  if (!fs.existsSync(page)) { console.log('skip page checks (no build at ' + page + ')'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), errs = [];
  try {
    const p = await br.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { try { localStorage.clear(); localStorage.setItem('chargetime-category', 'any-en-cc'); } catch (e) {} });
    await p.goto('file://' + page); await p.waitForTimeout(1200);
    const r = await p.evaluate(() => { const c = document.getElementById('s-cat'); if (c.value !== 'any-en-cc') { c.value = 'any-en-cc'; c.dispatchEvent(new Event('change')); }
      try { window.__ec.show(); } catch (e) {}
      return { heads: [...document.querySelectorAll('#ec-route .echead')].map(x => x.textContent), txt: document.getElementById('ec-route').textContent, ver: document.body.textContent.includes('v333') }; });
    ok(r.heads.length === 3 && /^1\. Kolorado/.test(r.heads[0]) && !/Yaaaaaaargh|jungle/i.test(r.txt), 'the English route: three rows, no jungle row (' + r.heads.length + ')');
    await p.evaluate(() => { const c = document.getElementById('s-cat'); c.value = 'shake-lib'; c.dispatchEvent(new Event('change')); }); await p.waitForTimeout(600);
    const L = await p.evaluate(() => { const cards = [...document.querySelectorAll('#shklib .sl-e')], c = cards.find(x => x.textContent.includes('Kolorado held captive by the Spear Guys'));
      return { n: cards.length, cat: c ? (c.querySelector('.sl-cat') || {}).textContent || '' : null }; });
    ok(L.cat && /Any% English \(Crooked Cartridge\):/.test(L.cat) && /Yaaaaaaargh!!/.test(L.cat) && /HELP!!/.test(L.cat), 'the library shows the card\'s English-route note (' + L.n + ' cards)');
    ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  } finally { await br.close(); }
  done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0); }
