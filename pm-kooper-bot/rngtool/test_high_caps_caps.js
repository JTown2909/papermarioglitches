/* High Caps Caps panel (high_caps/hc_caps.js, caps_tables.json; high_caps/README.md "Caps panel").
 * 1. capP (the exact per-frame odds) against the bosses' own models, frame by frame over random states: Blooper (blmodel via the Max
 *    scanner), Lakilester (laki_model), phase 2 (fb2model), and its independence from the first-hit damage
 * 2. the tables: Blooper / phase 2 waits are ladder.c's (powerbounce/README.md step-up table), Lakilester's are in range; beyond the
 *    measured caps the waits grow with the odds; guaranteed caps (Blooper 8, Dodge Master 22, Lakilester 4, phase 2 3)
 * 3. facts: phase 2's 12 / 13 per frame and per seed, the 99 HP ceilings
 * 4. the page: the panel shows before any lock; Route test: a click sets Bounces needed; Max: a click aims at the soonest frame with
 *    that cap (on a synthetic Blooper lock, checked with blBounces); Enemy HP set disables caps past the kill
 * usage: node test_high_caps_caps.js [HC=page] */
const fs = require('fs'), path = require('path');
const H = path.join(__dirname, 'high_caps'), C = require(path.join(H, 'hc_caps.js')), T = require(path.join(H, 'caps_tables.json'));
const MX = require(path.join(H, 'hc_max.js')), L = require(path.join(H, 'laki_model.js')), F = require(path.join(__dirname, 'powerbounce', 'fb2model.js')), BL = require(path.join(__dirname, 'powerbounce', 'blmodel.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
let rnd = 777; const r32 = () => { rnd = (Math.imul(rnd, 1103515245) + 12345) >>> 0; return rnd; };
// ---- 1
function freq(rows, K) { let n = 0, h = 0; for (const a of rows) for (const b of a) { n++; if (b >= K) h++; } return h / n; }
const near = (e, a, n) => Math.abs(e - a) <= 4 * Math.sqrt(a * (1 - a) / n) + 1e-3;
{ const mk = (dmg0) => { const rows = []; for (let i = 0; i < 40; i++) { const sc = MX.scanner('blooper', { s: r32(), nc: r32() % 48, f0: 0 }, 0, { dmg0, hp: Infinity }); const a = []; for (let d = 0; d < 1500; d++) a.push(sc.next()); rows.push(a); } return rows; };
  const r1 = mk(1), r3 = mk(3), n = 60000;
  for (const K of [10, 12, 14, 16]) { const p = C.capP(90, K), e1 = freq(r1, K), e3 = freq(r3, K); ok(near(e1, p, n) && near(e3, p, n), '1. Blooper ' + K + '+: exact ' + p.toFixed(4) + ', model ' + e1.toFixed(4) + ' (first hit 1), ' + e3.toFixed(4) + ' (first hit 3)'); } }
{ const rows = []; for (let i = 0; i < 40; i++) { const sc = MX.scanner('laki', { s: r32(), nf: r32() % 40, nc: r32() % 48, f0: 0 }, 0, { dmg0: 1, hp: Infinity, LAKI: L }); const a = []; for (let d = 0; d < 1500; d++) a.push(sc.next()); rows.push(a); }
  for (const K of [6, 7, 8, 9]) { const p = C.capP(75, K), e = freq(rows, K); ok(near(e, p, 60000), '1. Lakilester ' + K + '+: exact ' + p.toFixed(4) + ', model ' + e.toFixed(4)); } }
{ const rows = []; for (let i = 0; i < 30; i++) { const s = r32(), o = { p130: r32() % 130, p220: r32() % 220, coinNext: r32() % 48, dmg0: i % 2 ? 3 : 15 }; const a = []; for (let d = 0; d < 400; d++) a.push(F.fb2Bounces(s, d, o)); rows.push(a); }
  for (const K of [4, 5, 6]) { const p = C.capP(60, K), e = freq(rows, K); ok(near(e, p, 12000), '1. phase 2 ' + K + '+: exact ' + p.toFixed(4) + ', model ' + e.toFixed(4)); } }
// ---- 2
{ const tb = C.table('blooper', T), tf = C.table('fb2', T), tl = C.table('laki', T), td = C.table('blooperDM', T), at = (t, K) => t.find(r => r.K === K);
  ok(at(tb, 15).med === 0.4 && at(tb, 17).med === 2.3 && at(tb, 19).med === 22.6 && at(tb, 22).med === 1307, '2. Blooper waits are ladder.c\'s: 15+ ' + at(tb, 15).med + ' s, 17+ ' + at(tb, 17).med + ', 19+ ' + at(tb, 19).med + ', 22+ ' + at(tb, 22).med);
  ok(at(tf, 8).med === 18.3 && at(tf, 9).med === 331.1, '2. phase 2 waits are ladder.c\'s: 8+ ' + at(tf, 8).med + ' s, 9+ ' + at(tf, 9).med);
  ok(at(tl, 10).med > 3 && at(tl, 10).med < 8 && at(tl, 11).med > 20 && at(tl, 11).med < 60, '2. Lakilester measured: 10+ ' + at(tl, 10).med + ' s, 11+ ' + at(tl, 11).med + ' s');
  let up = true; for (const t of [tb, tf, tl, td]) for (let i = 1; i < t.length; i++) if (t[i].med < t[i - 1].med - 0.11 || t[i].p > t[i - 1].p) up = false;
  ok(up, '2. odds fall and waits grow with the cap in every table');
  ok(tb[0].K === 8 && tb[0].p === 1 && td[0].K === 22 && tl[0].K === 4 && tf[0].K === 3 && tb[tb.length - 1].K === 30 && td[td.length - 1].K === 40 && tl[tl.length - 1].K === 16 && tf[tf.length - 1].K === 13,
    '2. ranges: Blooper 8-30, Dodge Master 22-40, Lakilester 4-16, phase 2 3-13 (guaranteed caps first)');
  const PD = [[-2, 0.07], [-1, 0.23], [0, 0.38], [1, 0.27], [2, 0.05]];
  ok(Math.abs(C.spreadP(at(tb, 8), PD) - 1) < 0.03 && Math.abs(C.spreadP(at(tb, 20), PD) - 0.38) < 0.01, '2. with spread: a guaranteed cap ~100%, a rare cap ~ the on-time share (' + C.spreadP(at(tb, 20), PD).toFixed(3) + ')'); }
// ---- 3
{ const f = C.facts('fb2', { T, hp: Infinity, dmg0: 3 }).join(' ');
  ok(/12 or more 1 in 1\.7 billion/.test(f) && /038c7d04/.test(f) && /192a7c5a/.test(f) && /2\.5 of the 4\.3 billion/.test(f), '3. phase 2 facts: 12+ per frame 1 in 1.7 billion, per delay ~2.5 seeds, the verified 12 / 13 seeds');
  ok(/99 HP/.test(f) && /15 \(four Super Charges\) on 9/.test(f) && C.killHits(99, 15) === 9 && C.killHits(99, 3) === 96, '3. 99 HP ceilings: first hit 15 kills on bounce 9, 3 on 96'); }
// ---- 4
(async () => {
  const hcArg = process.argv.find(a => a.startsWith('HC=')), page = hcArg ? hcArg.slice(3) : path.join(process.env.TOT_OUT || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer', 'high_caps_standalone.html');
  if (!fs.existsSync(page)) { console.log('(4 skipped: no page)'); return done(); }
  const { chromium } = require('playwright'), br = await chromium.launch(), pg = await br.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) {} });
  await pg.goto('file://' + page); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(async () => {
    const $ = id => document.getElementById(id), set = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('change')); }, btn = K => document.querySelector('#hc-caps tr[data-cap="' + K + '"]');     // hc16: one table, a row per cap
    const o = {}; await new Promise(r => setTimeout(r, 1200));
    o.defBoss = $('hc-boss').value; set('hc-boss', 'fb2c'); await new Promise(r => setTimeout(r, 1200));     // Blooper is the first (default) boss; check phase 2 by choosing it
    o.fb2Btns = document.querySelectorAll('#hc-caps tr[data-cap]').length; o.hp0 = $('hc-hp').value; o.dmg = $('hc-dmg0').value; o.fb2Facts = /038c7d04/.test($('hc-caps').innerHTML);
    set('hc-boss', 'blooper'); await new Promise(r => setTimeout(r, 1200)); o.blDmg = $('hc-dmg0').value; set('hc-dmg0', '1');     // (the checks below are for first hit 1)
    o.blBtns = [...document.querySelectorAll('#hc-caps tr[data-cap]')].map(b => +b.dataset.cap); o.b19 = btn(19) && btn(19).innerText.replace(/\s+/g, ' ');
    btn(19).click(); o.target = $('hc-target').value;
    set('hc-hp', '20'); await new Promise(r => setTimeout(r, 1200)); o.dis21 = btn(21).classList.contains('no'); o.en20 = !btn(20).classList.contains('no'); set('hc-hp', '0');
    set('hc-max-min', '2'); set('hc-mode', 'max'); await new Promise(r => setTimeout(r, 1200));
    btn(13).click(); o.pick = window.hcCapPick;
    window.hcxSetLock('blooper', { t0: performance.now() - 3000, rate: 33.427, cands: [{ w: 1, s: 0x1c08132d, nc: 5, f0: 0 }] });
    await new Promise(r => setTimeout(r, 6000));
    const M = window.HCMAX; o.tgt = M.target && { K: M.target.K, d: M.target.d, picked: !!M.target.picked }; o.base = M.base;
    // no earlier frame from the scan's start has 13+ on the aim's caps (spread aim): the target is the soonest
    o.maxText = /Aiming at 13 or more/.test($('hc-max-out').textContent) && btn(13).classList.contains('sel');
    btn(13).click(); o.unpick = window.hcCapPick; return o; });
  console.log('   page: ' + JSON.stringify(r));
  ok(r.defBoss === 'blooper' && r.fb2Btns === 8 && r.hp0 === '0' && r.dmg === '2' && r.fb2Facts, '4. before any lock: Blooper is the default boss; phase 2 shows 8 cap rows (3-10: median wait up to a day) and its facts; HP 0 (no limit), first hit 2 (Normal Boots + Super Charge - Bowser\'s defence 2)');
  ok(r.blDmg === '1' && r.blBtns[0] === 8 && r.blBtns[r.blBtns.length - 1] === 24 && /^19\b/.test(r.b19) && /23 s/.test(r.b19), '4. Blooper: first hit 1 (Normal Boots; v23: no Super Charge assumed), rows 8-24, 19+ shows its wait: ' + r.b19);
  ok(r.target === '19', '4. Route test: clicking 19+ sets Bounces needed to 19');
  ok(r.dis21 && r.en20, '4. Enemy HP 20 (first hit 1): 21+ is greyed out (past the kill), 20+ stays');
  ok(r.pick === 13 && r.tgt && r.tgt.picked && r.tgt.K >= 13 && BL.blBounces(0x1c08132d, r.tgt.d, { coinNext: 5, dmg0: 1 }) >= 13 && r.maxText, '4. Max: clicking 13+ aims at a 13+ frame: ' + JSON.stringify(r.tgt) + ', blBounces ' + (r.tgt ? BL.blBounces(0x1c08132d, r.tgt.d, { coinNext: 5, dmg0: 1 }) : '-'));
  ok(r.unpick === null, '4. clicking it again goes back to the highest cap');
  ok(!errs.length, '4. no page errors' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
  await br.close(); done();
})();
function done() { console.log(fails ? fails + ' FAILED' : 'all ok'); process.exitCode = fails ? 1 : 0; }
