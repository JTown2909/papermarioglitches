/* High Caps, Blooper Charge read after the bounce (high_caps/bl_charge.js; README "Blooper Charge read after the bounce").
 * v258 console 12-09 (fixtures/console_1209_bl.json, page events of two logs from one page session):
 *  14:35  Super Charge read d282496b, turn 2's coin re-find n 336, Max beeped frame 154 for 20; the bounce gave 10 = frame 153 on
 *         the locked seed (one early with the 1.55-frame press offset; bar hide 282 ms after the beep target = +0.96). Then Do Nothing,
 *         Blooper's attack (with the coin in view) and turn 3 on the target screen for ~70 s: the page re-found with turn 2's window
 *         on the Charge's seed for ever (n 0), locking false places on the way (1294 from a stale candidate list, 1443 from 1 shine).
 *  14:39  a new fight, a new Super Charge: never read (the old read still held, the reader stayed off); turn 2's shines locked
 *         a false place 7704 steps after the OLD Charge.
 * Replayed through hc_live.js + bl_charge.js (node, stubbed page): every lock must be on the true stream (turn 3's shines from
 * 60.5 s fit the Charge's stream at 1380, from 87.0 s at 2193 - checked here by a plain resync), turn 3 must lock again (from
 * the turn-2 lock's anchor), the old read must end before the new fight and the reader must watch for the new Charge.
 * usage: node test_high_caps_blnext.js */
'use strict';
const fs = require('fs'), path = require('path'), H = __dirname;
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const R0 = require(path.join(H, 'pmrng_core.js')), { blBounces } = require(path.join(H, 'powerbounce/blmodel.js'));
const FX = JSON.parse(fs.readFileSync(path.join(H, 'fixtures', 'console_1209_bl.json'), 'utf8'));
const L1 = FX.logs[0].events, L2 = FX.logs[1].events, SEED = 0xd282496b;
const shines = E => E.filter(e => e.ev === 'shine').map(e => e.at);

// ---- 0. the facts (plain core): the stream, the bounce, the press
const adv = (s, n) => { for (let i = 0; i < n; i++) s = R0.adv(s); return s >>> 0; };
const runFit = (lo, hi) => { const p = R0.patternFromTaps(shines(L1).filter(t => t > lo && t < hi)).pattern; return R0.resync(SEED, p, 5000, 64, 0).map(o => o.n); };
ok(runFit(60000, 76000).includes(1380) && runFit(66000, 90000).includes(1576) && JSON.stringify(runFit(86000, 130000)) === '[2193]',
  '0. turn 3\'s shines fit the Charge\'s stream: from 60.5 s at 1380, from 67.0 s at 1576 (196 on: 192 frames + 4 draws), from 87.0 s alone at 2193');
ok(R0.searchShineStart && adv(SEED, 2193) === 0x47652aa8, '0. (the coin-only search of the shines from 87.0 s gives 47652aa8 = the Charge\'s seed 2193 steps on)');
{ const taps = [29266, 30833, 33266, 36466], p = R0.patternFromTaps(taps).pattern, s0 = R0.seedBeforeLastDraw(adv(SEED, 336), p), b = d => blBounces(s0, d, { coinNext: 0, dmg0: 4 });
  ok(b(154) === 20 && b(153) === 10 && b(155) === 11 && b(152) === 12, '0. the lock\'s frame 154 gives 20 (the beep); the bounce\'s 10 hits (4,3,2,1 x7 in the video) = frame 153: one early (152 / 155 give 12 / 11)'); }
global.window = undefined; global.localStorage = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = v; } };
require(path.join(H, 'high_caps/hc_ext.js'));
{ const e = globalThis.hcPressErr(41416, 38896 + 2238, 33.43); ok(e > 0.8 && e < 1.1, '0. bar hide 282 ms after the beep target: +' + e.toFixed(2) + ' frames after the beep (the beep was 1.55 earlier: the press landed ~0.6 early)');
  ok(Math.abs(globalThis.hcPressBias() - 1.353) < 0.01, '0. the seeded press offset now includes it: ' + globalThis.hcPressBias().toFixed(2) + ' frames'); }

// ---- the stubbed page
let CLOCK = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => CLOCK }, configurable: true, writable: true });
const SL = [], R = Object.assign({}, R0, { searchShineStart: () => (SL.push({ ev: 'coinOnlySearch' }), []) });
const CH = { state: 'idle', prof: null, trig: null }, resets = [];
globalThis.LAKI_MODEL = require(path.join(H, 'high_caps/laki_model.js')); globalThis.blBounces = blBounces;
globalThis.__tot = { v106: { SLOG: SL } };
globalThis.__hcPage = { R, FRAME: 1000 / (60000 / 1001 / 2), slog: (e, d) => SL.push(Object.assign({ t: CLOCK, ev: e }, d)), num: k => (k === 'vlag' ? 50 : 0), onTarget: () => false, consoleRate: () => 33.427, coreText: '' };
globalThis.__hc = { hcBoss: () => 'blooper', hcShow() {}, hcMode: () => 'max', hcTarget: () => 'auto', hcHp: () => Infinity, hcDmg0: () => 4 };
globalThis.__hcBlCore = { CHG: () => CH, reset: why => { resets.push({ t: CLOCK, why, was: CH.state }); Object.assign(CH, { state: 'idle', prof: null, trig: null }); } };
Object.assign(globalThis, require(path.join(H, 'high_caps/hc_live.js')));     // (node: its pure parts come as module.exports)
require(path.join(H, 'high_caps/bl_charge.js'));
globalThis.document = { getElementById: id => (id === 'hc-boss' ? { value: 'blooper' } : null) };
const BLX = globalThis.BLX; BLX.mode = 'charge'; BLX.chg = 'super';
function replay(E, t1, hook) {
  for (const e of E.concat([{ t: t1, ev: 'end' }])) {
    while (CLOCK + 100 < e.t) { CLOCK += 100; globalThis.hcxFrame(CLOCK); if (hook) hook(CLOCK); }
    CLOCK = e.t;
    if (e.ev === 'shine') globalThis.hcxShine(e.at);
    else if (e.ev === 'hcxCoinBack') globalThis.hcxCoinBack(e.ms);
    else if (e.ev === 'blChargeLock' && e.seed === 'd282496b') { CH.state = 'locked'; CH.prof = { id: 'bl' }; CH.trig = { t: 22242 }; globalThis.__hcBl.onLock(SEED, e.qs, 22020, 33.427); }
  }
}
const ev = (n, a, b) => SL.filter(x => x.ev === n && (a == null || x.t >= a) && (b == null || x.t < b));

// ---- 1. the 14:35 log
CLOCK = 13000; replay(L1, 128500);
const locks = ev('blChLock');
ok(locks.length && locks[0].n === 336 && locks[0].t < 39000, '1. turn 2: the re-find locks 336 as the page did (' + (locks[0] ? 'at ' + (locks[0].t / 1000).toFixed(1) + ' s from ' + locks[0].taps + ' shines' : 'none') + ')');
ok(resets.some(r => /^blooper (locked|watch)$/.test(r.why) && r.t < 39000), '1. by turn 2\'s lock the Charge reader is watching again (v20: it always watches - a later Charge starts a fresh read and stacks)');
ok(ev('blChNext', 52000, 53000).length === 1 && !ev('blChEnd', 0, 128500).length, '1. the coin hidden 10.2 s after the lock (the bounce) moves the read to the next turn (from the lock\'s anchor), it does not end it');
// the true places: 1132 (53.3 s, before Blooper's attack drew 24 with the coin in view) and the 1380 chain from 60.5 s
const T3 = shines(L1).filter(t => t >= 60533), trueN = new Set([336, 1132]);
{ const p = R0.patternFromTaps(T3).pattern; let n = 1380; for (let i = 0; i < p.length; i++) { if (p[i] === 'S') trueN.add(n); n += 1 + (p[i] === 'S' ? 48 : 24); } }
const bad = locks.filter(l => !trueN.has(l.n));
ok(!bad.length, '1. every lock is on the true stream (' + locks.map(l => l.n + '@' + (l.t / 1000).toFixed(1)).join(', ') + ')' + (bad.length ? ' FALSE: ' + bad.map(l => l.n).join(',') : ''));
const l3 = locks.filter(l => l.t > 60000);
ok(l3.length >= 1 && l3[0].t < 75000, '1. turn 3 (the target screen from 60.5 s) is locked again from the anchor: ' + (l3[0] ? 'n ' + l3[0].n + ' at ' + (l3[0].t / 1000).toFixed(1) + ' s' : 'never'));
const lastLock = locks[locks.length - 1];
ok(lastLock && !ev('blChResync', lastLock.t + 1, 128500).length && globalThis.HCX.blooper, '1. after turn 3\'s lock every later shine is tracked (no re-find, ' + ev('blChResync', 60000, 128500).length + ' re-finds on turn 3 in all); the lock holds at the end (Max can beep)');
ok(ev('blChResync').filter(x => x.n === 0).length <= 6, '1. empty re-finds: ' + ev('blChResync').filter(x => x.n === 0).length + ' (was 27, for ever)');
{ const pat = R0.patternFromTaps(BLX.taps).pattern, s = globalThis.HCX.blooper && globalThis.HCX.blooper.cands[0].s, nLast = [...trueN].pop();
  ok(s === R0.seedBeforeLastDraw(adv(SEED, 1380 + 0), R0.patternFromTaps(shines(L1).filter(t => t >= 60533)).pattern) || (s === adv(SEED, nLast)) || s === R0.seedBeforeLastDraw(adv(SEED, lastLock.n), pat),
    '1. the held lock\'s frame-0 state is the Charge\'s stream at the last shine'); }

// ---- 2. the 14:39 log on the same session (the old read must not hold the reader off, nor lock the new fight's shines)
let wantsAtCharge = null; CLOCK = 258600;
replay(L2, 301500, t => { if (t >= 262000 && t < 264900 && wantsAtCharge == null) wantsAtCharge = globalThis.__hcBl.wants(); });
ok(wantsAtCharge === true, '2. the reader watches during the new fight\'s Super Charge (~263 s): wants() ' + wantsAtCharge);
ok(!ev('blChLock', 258600).length, '2. no lock on the old Charge\'s stream in the new fight (was the false 7704)');
ok(ev('blChEnd', 258600).length === 1 && !BLX.ch && BLX.after, '2. the old read ends (' + (ev('blChEnd', 258600)[0] || {}).why + ') at the new fight\'s first shine: the coin-only read takes the shines');
{ const st = globalThis.hcxStatus(); ok(/use Charge again/.test(st) && /coin alone/.test(st), '2. the status says what to do: ' + st.split('<br>')[1].slice(0, 160)); }
const nResync2 = ev('blChResync', 258600).length;
ok(nResync2 <= 1, '2. no endless re-finds (' + nResync2 + ')');
// a fresh Charge read then starts a clean cycle
CH.state = 'locked'; CH.prof = { id: 'bl' }; globalThis.__hcBl.onLock(0x12345678, [16, 17, 18], CLOCK - 9000, 33.427);
ok(BLX.ch && BLX.ch.seed === 0x12345678 && BLX.ph === 't2' && !BLX.anchor && !BLX.after && !BLX.fails && globalThis.__hcBl.wants(), '2. a new Charge read starts a fresh turn-2 cycle (no anchor, no failures; v20: the reader keeps watching for a stacked Charge)');

// ---- 3. the pure window
{ const B = globalThis.__blCharge, ch = { t0: 0, rate: 33.427 }, w0 = B.blWindow(ch, 211, null), fr = t => Math.round((t - 22020) / 33.427) - 6, w1 = B.blWindow(ch, fr(60533), { F: fr(38899), n: B.tapPlace(336, 'SS.S..S.S'), hide: true });
  ok(w0[0] === 306 && w0[1] === 416, '3. turn 2\'s window F + 95 .. F + 205 unchanged');
  ok(1380 >= w1[0] && 1380 <= w1[1], '3. after a lock and a hide the window from the anchor holds turn 3\'s true place 1380 (' + w1.join('..') + ')'); }
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
