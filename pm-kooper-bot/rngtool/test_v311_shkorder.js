/* v311: the Shaking text library in story order (shake_map/library/library_data.json, library.js).
 * 1. The data: every entry has "story" (its script's GB_StoryProgress, with a fraction for the order inside a scene), "story_name" (that
 *    value's STORY_ name) and "chapter"; the entries are sorted by story; each chapter key is the data.chapters section whose range holds
 *    the story value, and data.chapters is in story order (the Fice T. / Bootler scene, STORY_CH2_STAR_SPRIT_DEPARTED, opens Chapter 3).
 *    The re-audited verdicts (Lakilulu MSG_CH6_00A8 optional, Jr. Troopa's transform and the mac_05 Jr. Troopa scene depends) and the
 *    clips re-recorded without a teleport (approach "natural", clip_note "No teleport") are there (their sizes: test_v300_shkclips.js).
 * 2. In the page (the standalone build): one section per chapter that has lines, in data.chapters order, with the chapter title; the cards
 *    in story order (a group card at its first line); the area on each card; the filters and the search still work.
 * usage: node test_v311_shkorder.js   (TOT_OUT: the build folder) */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const D = process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer';
const LIB = path.join(__dirname, 'shake_map', 'library');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const data = JSON.parse(fs.readFileSync(path.join(LIB, 'library_data.json'), 'utf8')), E = data.entries, CH = data.chapters, G = data.groups || {};
  const byId = Object.fromEntries(E.map(e => [e.id, e]));
  // ---- 1: the data
  ok(E.every(e => typeof e.story === 'number' && typeof e.chapter === 'string' && 'story_name' in e), 'every entry has story, story_name and chapter (' + E.length + ')');
  ok(E.every((e, i) => i === 0 || E[i - 1].story <= e.story), 'the entries are sorted by story progress');
  ok(CH.every((c, i) => i === 0 || CH[i - 1].from < c.from), 'data.chapters in story order (' + CH.map(c => c.key).join(' ') + ')');
  const chOf = sp => CH.filter(c => sp >= c.from).pop().key;
  ok(E.every(e => e.chapter === chOf(e.story)), 'each entry\'s chapter is the section whose range holds its story value');
  ok(E.filter(e => e.story < 200).every(e => e.story_name === '' || /^STORY_/.test(e.story_name)) && E.filter(e => e.story < 200 && !e.story_name).length === 0, 'story_name is the STORY_ name of each value');
  const fice = byId['0x040023'], ch3 = CH.find(c => c.key === 'ch3');
  ok(fice.chapter === 'ch3' && /^Chapter 3/.test(ch3.title) && ch3.from_name === 'STORY_CH2_STAR_SPRIT_DEPARTED' && byId['0x0D00E3'].chapter === 'ch2' && byId['0x0E0002'].chapter === 'ch3'
    && E.indexOf(fice) > E.indexOf(byId['0x0D00E3']) && E.indexOf(fice) < E.indexOf(byId['0x0E0002']),
    'the Fice T. scene (mac_02) opens Chapter 3: after Tutankoopa (Ch.2), before Bootler\'s invitation (Ch.3) - "' + ch3.title + '"');
  ok(byId['0x140071'].chapter === 'peach2' && byId['0x1400AB'].chapter === 'peach4' && byId['0x0B00C0'].chapter === 'prologue' && byId['0x0C0109'].chapter === 'ch1' && byId['0x130094'].chapter === 'ch8',
    'Peach sections between their chapters (kkj_16 after Ch.2, kkj_18 after Ch.4), battles at their fight (Goomba Bros. prologue, Koopa Bros. Ch.1, Peach vs Kammy Ch.8)');
  ok(Object.keys(G).every(k => E.filter(e => e.group === k).every(e => e.story === G[k].story && e.chapter === G[k].chapter)), 'a group card\'s lines share its story value and chapter');
  ok(byId['0x1100A8'].verdict === 'optional' && /Yes/.test(byId['0x1100A8'].note) && byId['0x13005E'].verdict === 'depends' && byId['0x0700B4'].verdict === 'depends' && byId['0x0700B7'].verdict === 'depends'
    && byId['0x100008'].verdict === 'mandatory', 'the re-audited verdicts: MSG_CH6_00A8 optional, CH8_005E / MAC_Port_00B4 / 00B7 depends (jan_00 stays mandatory)');
  ok(byId['0x1000BB'].cats && byId['0x1000BB'].cats.glitchless && byId['0x2000C4'].cats && byId['0x2000C4'].cats.en_cc, 'per-category notes (Glitchless, English CC) where a line differs');
  const nat = E.filter(e => e.approach === 'natural');
  ok(nat.length >= 30 && nat.every(e => e.clip === 'real' && e.source === 'emulator' && /No teleport/.test(e.clip_note) && !/DIAGNOSTIC teleport|Mario placed|Mario dropped/.test(e.clip_note)),
    nat.length + ' clips re-recorded with a natural approach (entrance + stick), none with a teleport');
  const mandNat = E.filter(e => e.verdict === 'mandatory' && e.source === 'emulator');
  ok(mandNat.every(e => !/teleport/i.test(e.clip_note) || /No teleport/.test(e.clip_note)), 'no mandatory emulator clip says it used a teleport (' + mandNat.length + ')');
  // ---- 2: the page
  const SA = path.join(D, 'timeout_timer_standalone.html');
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('file://' + SA); await p.waitForTimeout(800); await p.selectOption('#s-cat', 'shake-lib'); await p.waitForTimeout(800);
  const v = await p.evaluate(() => ({ secs: [...document.querySelectorAll('#shklib details.sl-area')].map(d => ({ ch: d.dataset.ch, t: d.querySelector('summary').firstChild.textContent,
      ids: [...d.querySelectorAll('.sl-e')].map(c => c.dataset.g ? 'g:' + c.dataset.g : c.querySelector('.sl-id').textContent.match(/0x[0-9A-F]{6}/)[0]),
      where: [...d.querySelectorAll('.sl-e')].every(c => (c.querySelector('.sl-where') || {}).textContent) })) }));
  const want = CH.filter(c => E.some(e => e.chapter === c.key));
  ok(JSON.stringify(v.secs.map(s => s.ch)) === JSON.stringify(want.map(c => c.key)) && v.secs.every((s, i) => s.t === want[i].title), 'one section per chapter with lines, in story order, titled ' + JSON.stringify(v.secs.map(s => s.t)));
  const cardIds = ch => { const seen = {}; return E.filter(e => e.chapter === ch).map(e => e.group && G[e.group] ? (seen[e.group] ? null : (seen[e.group] = 1, 'g:' + e.group)) : e.id).filter(x => x); };
  ok(v.secs.every(s => JSON.stringify(s.ids) === JSON.stringify(cardIds(s.ch))), 'the cards in each section in story order (a group card at its first line)');
  ok(v.secs.every(s => s.where), 'the area on every card');
  await p.click('#shklib .sl-filter button[data-f="mandatory"]');
  const vm = await p.$$eval('#shklib .sl-e:not(.sl-hidden)', a => a.length);
  ok(vm === E.filter(e => e.verdict === 'mandatory').length, 'the Mandatory filter: ' + vm + ' cards');
  await p.click('#shklib .sl-filter button[data-f="all"]'); await p.fill('#shklib .sl-search', 'lakilulu');
  const vs = await p.$$eval('#shklib .sl-e:not(.sl-hidden)', a => a.map(c => c.dataset.v));
  ok(vs.length >= 1 && vs.every(x => x === 'optional'), 'the search finds Lakilulu\'s line, now optional (' + vs.join(',') + ')');
  ok(!errs.length, 'no page errors ' + JSON.stringify(errs.slice(0, 2)));
  await p.evaluate(() => { localStorage.removeItem('chargetime-category'); }); await br.close();
  console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
})();
