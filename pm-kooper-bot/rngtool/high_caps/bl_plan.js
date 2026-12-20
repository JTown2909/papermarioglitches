/* High Caps v24: Blooper plan - the fastest kill on the runner's route (no Super Charge, no Power Rush, Normal Boots Power Bounce at
 * 1 damage a hit, Goombario, FP for 3 Power Bounces). The study is in high_caps/README.md "v24" (blooper_plan/blsim.c: the message ->
 * battle model of bl_msg.js, blmodel.js's bounces, emulator turn timings, the runner's press spread, every hold length and turn plan).
 *
 * The answer: holding the message, or waiting for a high cap in battle, costs more time than it saves. A Power Bounce gives 8+ on any
 * frame, an extra turn costs ~12 s, and every planned frame needs the read first (the hold planner needs ~16 s of hold, the in-battle
 * confirm ~6 s) and lands only ~38% of the time. Fastest: release the message at once, mash the intro text, Power Bounce at once every
 * turn, Goombario by the table below. Expected ~57.5 s from the message to the kill (sd ~2.5 s; T2 13%, T3 87%, T4 <1%).
 *
 * Tables (frames, 30 a second; blsim.c 'v' over 2000 random battle states, the fitted press spread):
 *   TABS[hb].V[h][pb]   expected frames from Mario's menu (need h HP, pb Power Bounces left) to the kill, Goombario's Headbonk doing hb
 *                       (2: Normal rank with the action command, 4: Super rank, 0: not used)
 *   TABS[hb].pol[h][pb] 0 Power Bounce at once, 1 wait for the re-find and a planned frame, 2 Goombario first (Z): Headbonk, then Mario
 *   T                   the turn timings (tm.py, emulator: target A -> first hit 53, a hit every 26, last hit -> partner menu 50,
 *                       Headbonk 131 + menu, Do Nothing 11 + menu, Blooper's turn 177-181, Mario's menu -> target A 35)
 * Page: the guidance in the status, HP tracking (the bounce count from the coin's hide: hidden ms / frame = 73 + 26 (c - 1), the
 * 12-09 console logs: 10 hits 10233 ms, 13 hits 12867 ms; or the press read; one-tap correction), Goombario's advice, Enemy HP left
 * kept in step, Route test's plan for Blooper picks the frame with the least expected time to the kill (when a lock exists), and the
 * message read does not plan a hold (bl_msg_live.js asks noHold()). Window: G.BLPLAN (state), G.__blPlan (tests). Logs: blPlan*. */
(function (G) {
  'use strict';
  const TABS = {"2":{"V":[[0,0,0,0],[135,84,84,84],[135,110,110,110],[241,140,140,140],[241,166,166,166],[606,192,192,192],[606,218,218,218],[712,244,244,244],[712,270,270,270],[1077,303,303,303],[1077,343,343,343],[1183,412,405,405],[1183,502,483,483],[1548,612,570,570],[1548,719,652,652],[1654,836,722,722],[1654,954,777,777],[2019,1076,820,820],[2019,1189,857,857],[2125,1308,894,893],[2125,1426,933,932],[2490,1548,978,976],[2490,1660,1029,1026],[2596,1780,1091,1083],[2596,1897,1164,1148],[2961,2019,1249,1217],[2961,2131,1344,1286],[3067,2251,1448,1351],[3067,2368,1558,1408],[3432,2490,1672,1459],[3432,2602,1788,1506]],"pol":[[0,0,0,0],[0,2,2,2],[0,2,2,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],"W":[[0,0,0,0],[135,88,88,88],[135,114,114,114],[241,140,140,140],[241,166,166,166],[606,192,192,192],[606,218,218,218],[712,244,244,244],[712,270,270,270],[1077,320,316,316],[1077,392,384,384],[1183,489,468,468],[1183,587,553,553],[1548,700,628,628],[1548,816,688,688],[1654,937,733,733],[1654,1049,770,770],[2019,1168,803,803],[2019,1286,833,833],[2125,1408,866,866],[2125,1520,907,905],[2490,1640,960,953],[2490,1758,1027,1012],[2596,1880,1108,1078],[2596,1991,1202,1149],[2961,2110,1305,1218],[2961,2228,1414,1282],[3067,2350,1528,1340],[3067,2462,1644,1390],[3432,2582,1761,1436],[3432,2700,1878,1480]],"wpol":[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]},"4":{"V":[[0,0,0,0],[135,84,84,84],[135,84,84,84],[241,110,110,110],[241,110,110,110],[606,192,192,192],[606,218,218,218],[712,244,244,244],[712,270,270,270],[1077,303,303,303],[1077,341,341,341],[1183,384,384,384],[1183,423,423,423],[1548,480,476,476],[1548,553,542,542],[1654,646,618,618],[1654,740,692,692],[2019,850,758,758],[2019,963,813,813],[2125,1083,859,859],[2125,1194,900,900],[2490,1312,937,937],[2490,1430,972,972],[2596,1552,1005,1005],[2596,1664,1040,1040],[2961,1784,1078,1077],[2961,1902,1120,1119],[3067,2024,1170,1166],[3067,2135,1230,1220],[3432,2254,1302,1281],[3432,2372,1385,1345]],"pol":[[0,0,0,0],[0,2,2,2],[0,2,2,2],[0,2,2,2],[0,2,2,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],"W":[[0,0,0,0],[135,88,88,88],[135,114,114,114],[241,140,140,140],[241,166,166,166],[606,192,192,192],[606,218,218,218],[712,244,244,244],[712,270,270,270],[1077,320,316,316],[1077,392,382,382],[1183,489,463,463],[1183,587,540,540],[1548,700,610,610],[1548,816,667,667],[1654,937,714,714],[1654,1049,756,756],[2019,1168,794,794],[2019,1286,828,828],[2125,1408,862,862],[2125,1520,896,896],[2490,1640,934,933],[2490,1758,976,975],[2596,1880,1026,1022],[2596,1991,1086,1076],[2961,2110,1158,1137],[2961,2228,1241,1201],[3067,2350,1334,1264],[3067,2462,1435,1325],[3432,2582,1542,1380],[3432,2700,1654,1430]],"wpol":[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]},"0":{"V":[[0,0,0,0],[135,88,88,88],[135,114,114,114],[241,140,140,140],[241,166,166,166],[606,192,192,192],[606,218,218,218],[712,244,244,244],[712,270,270,270],[1077,322,319,319],[1077,399,391,391],[1183,501,482,482],[1183,605,572,572],[1548,723,653,653],[1548,842,715,715],[1654,965,762,762],[1654,1078,800,800],[2019,1198,834,834],[2019,1316,870,869],[2125,1438,914,911],[2125,1550,971,964],[2490,1670,1043,1028],[2490,1788,1130,1100],[2596,1910,1228,1172],[2596,2021,1335,1241],[2961,2140,1447,1303],[2961,2258,1563,1356],[3067,2380,1680,1403],[3067,2492,1798,1448],[3432,2612,1916,1494],[3432,2730,2034,1545]],"pol":[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]],"W":[[0,0,0,0],[135,88,88,88],[135,114,114,114],[241,140,140,140],[241,166,166,166],[606,192,192,192],[606,218,218,218],[712,244,244,244],[712,270,270,270],[1077,320,317,317],[1077,392,384,384],[1183,489,470,470],[1183,587,555,555],[1548,700,630,630],[1548,816,689,689],[1654,937,734,734],[1654,1049,771,771],[2019,1168,804,804],[2019,1286,840,839],[2125,1408,884,881],[2125,1520,941,934],[2490,1640,1013,998],[2490,1758,1100,1070],[2596,1880,1198,1142],[2596,1991,1305,1211],[2961,2110,1417,1273],[2961,2228,1533,1326],[3067,2350,1650,1373],[3067,2462,1768,1418],[3432,2582,1886,1464],[3432,2700,2004,1515]],"wpol":[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]}};
  const T = { HIT0: 53, PER: 26, PBEND: 50, DN: 41, HB: 155, HB1: 78, HB2: 104, ENEMY: 179, MENU: 35, HBF: 165, NOP: 61, HIDE0: 73 };
  /* the per-frame cap on a random frame (P(c = k), Normal Boots, value 90; blsim.c, 1.2 M frames) */
  const CAPD = { 8: 0.05931, 9: 0.14827, 10: 0.19546, 11: 0.19442, 12: 0.15966, 13: 0.11085, 14: 0.06798, 15: 0.03623, 16: 0.01709, 17: 0.00702, 18: 0.00257, 19: 0.00081, 20: 0.00024, 21: 0.00007, 22: 0.00001 };
  const HP0 = 30, PB0 = 3;
  const tab = hb => TABS[String(hb)] || TABS['2'];
  function V(h, pb, hb) { if (h <= 0) return 0; const t = tab(hb); return t.V[Math.min(h, 30)][Math.max(0, Math.min(3, pb))]; }
  function pol(h, pb, hb) { if (h <= 0) return 0; return tab(hb).pol[Math.min(h, 30)][Math.max(0, Math.min(3, pb))]; }
  /* the same with Goombario's turn already used this turn (he went first): Mario's bounce, then Blooper's turn */
  function W(h, pb, hb) { if (h <= 0) return 0; return tab(hb).W[Math.min(h, 30)][Math.max(0, Math.min(3, pb))]; }
  function wpol(h, pb, hb) { if (h <= 0) return 0; return tab(hb).wpol[Math.min(h, 30)][Math.max(0, Math.min(3, pb))]; }
  /* P(a Power Bounce on a random frame kills h HP) */
  function pKill(h) { if (h <= 8) return 1; let s = 0; for (const k in CAPD) if (+k >= h) s += CAPD[k]; return s; }
  /* after a Power Bounce that did c of h (pbLeft after it): the partner's choice and the frames from the last hit to the kill */
  function afterPb(h, c, pbLeft, hb, pu) {
    const h1 = h - c; if (h1 <= 0) return { f: 0, partner: 'none', kill: true };
    if (pu) return { f: T.NOP + T.ENEMY + V(h1, pbLeft, hb), partner: 'used', h: h1 };
    const dn = T.PBEND + T.DN + T.ENEMY + V(h1, pbLeft, hb); let best = { f: dn, partner: 'dn', h: h1 };
    if (hb > 0) { const h2 = h1 - hb, f = h2 <= 0 ? T.PBEND + (h1 <= hb / 2 ? T.HB1 : T.HB2) : T.PBEND + T.HB + T.ENEMY + V(h2, pbLeft, hb);
      if (f < dn) best = { f, partner: 'hb', h: Math.max(0, h2), kill: h2 <= 0 }; }
    return best;
  }
  /* frames from the press frame to the kill when the bounce did b (need h, pb Power Bounces left counting this one) */
  function costFrom(h, b, pb, hb, pu) { if (b >= h) return T.HIT0 + T.PER * (h - 1); return T.HIT0 + T.PER * (b - 1) + afterPb(h, b, pb - 1, hb, pu).f; }
  /* what to do at Mario's menu with h HP left: { act: 'pb' | 'plan' | 'hbfirst', f: expected frames to the kill, p: P(kill now) } */
  function advice(h, pb, hb, pu) { const a = pu ? wpol(h, pb, hb) : pol(h, pb, hb); return { act: a === 2 ? 'hbfirst' : a === 1 ? 'plan' : 'pb', f: pu ? W(h, pb, hb) : V(h, pb, hb), p: pKill(h) }; }
  /* with a lock: rows[i][k + 2] = bounces on frame from + k for state i (weights w), PD [[e, q]] the press spread: the frame with the
   * least expected time to the kill (the wait counts) -> { k, f (frames from 'from' to the kill), p (P(kill this bounce)) } */
  function pickFrame(rows, w, PD, h, pb, hb, kMax, pu) {
    let best = null;
    for (let k = 0; k <= kMax; k++) {
      if (best && k > best.f) break;
      let v = k, p = 0; rows.forEach((r, i) => { for (const [e, q] of PD) { const b = r[k + 2 + e]; if (b === undefined) continue; v += w[i] * q * costFrom(h, Math.min(b, h), pb, hb, pu); if (b >= h) p += w[i] * q; } });
      if (!best || v < best.f - 1e-9) best = { k, f: v, p };
    }
    return best;
  }
  /* the coin's hide after Mario's Power Bounce -> the bounce count (hidden ms / frame = 73 + 26 (c - 1)) and how well it fits */
  function hideCount(ms, rate, per) { const x = (ms / (rate || 33.43) - T.HIDE0) / (per || T.PER) + 1, c = Math.max(1, Math.round(x)); return { c, res: +(x - c).toFixed(2) }; }
  /* what a hide was: Mario's Power Bounce (8+ hits: 8.5 s and more), Goombario's Headbonk (~3-4 s), or nothing (Do Nothing, menus) */
  const HIDE_PB = 6000, HIDE_HB = 2500;
  const hideKind = ms => (ms >= HIDE_PB ? 'pb' : ms >= HIDE_HB ? 'hb' : 'none');
  /* v31 (14:56 console: a 9-hit bounce with first hit 6 was booked as 9 damage, Blooper 30 -> 21; the video shows 6, 5, 4, 3, 2, 1, 1, 1, 1
   * = 24, Blooper at 6): the damage of c hits from first hit d0 (-1 a hit, at least 1) */
  const dealt = (c, d0) => { let s = 0; for (let i = 0; i < c; i++) s += Math.max(1, (d0 || 1) - i); return s; };
  /* v32: the Boots from the bounce. The hits' rhythm is the Boots' (a hit every 26 / 39 / 27 frames: Normal / Super / Ultra), so a
   * bounce's hide fits the Boots used to ~0.1 hit. Warn (never switch) when the selected Boots' count sits 0.25+ hit off while another's
   * fits within 0.15 - unless a press read (the seed's cap at the pressed frame) agrees with the selected Boots' count. The fixture
   * bounces (Normal Boots, 12-12 / 12-13; 14:56 on Ultra) give no warning; 14:56 read with Normal selected warns "Ultra". */
  const BOOTS_PER = { normal: 26, super: 39, ultra: 27 };
  function bootsCheck(ms, rate, sel, got) {
    const per = BOOTS_PER[sel] || 26, hs = hideCount(ms, rate, per);
    if (Math.abs(hs.res) < 0.25 || (got != null && got === hs.c)) return { ok: true, sel, c: hs.c, res: hs.res };
    let best = null; for (const b in BOOTS_PER) { if (b === sel) continue; const h = hideCount(ms, rate, BOOTS_PER[b]); if (Math.abs(h.res) <= 0.15 && (!best || Math.abs(h.res) < Math.abs(best.res))) best = Object.assign({ boots: b }, h); }
    return best ? { ok: false, sel, c: hs.c, res: hs.res, to: best.boots, cTo: best.c, resTo: best.res } : { ok: true, sel, c: hs.c, res: hs.res, unsure: true };
  }
  const API = { bootsCheck, BOOTS_PER, dealt, TABS, T, CAPD, V, pol, W, wpol, pKill, afterPb, costFrom, advice, pickFrame, hideCount, hideKind, HP0, PB0, HIDE_PB, HIDE_HB };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; return; }

  /* ---------- the page ---------- */
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const P = () => G.__hcPage || null, HC = () => G.__hc || null, slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(G.localStorage.getItem('hc-blplan-' + k) || 'null'); G.localStorage.setItem('hc-blplan-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  const RATE = () => { const p = P(); const r = p && typeof p.consoleRate === 'function' ? p.consoleRate() : 0; return r > 30 && r < 36 ? r : 33.43; };
  const cfg0 = LS('cfg') || {};
  const BP = G.BLPLAN = { on: cfg0.on !== false, mode: cfg0.mode === 'farm' ? 'farm' : 'fast', hb: cfg0.hb != null ? cfg0.hb : 2, hp: HP0, pb: PB0, turn: 1, stage: 'mario', pu: false, last: null, hist: [], msgAt: null };
  const boss = () => { const h = HC(); return h ? h.hcBoss() : ''; };
  const active = () => BP.on && boss() === 'blooper';
  /* v25: the Blooper mode - 'fast' (the v24 plan: release at once) or 'farm' (farm a high cap: hold the message, bl_msg_live.js's rolling
   * hold scan beeps the release for the Target cap; in battle Max mode beeps the highest cap after the 2-shine confirm) */
  BP.farm = () => active() && BP.mode === 'farm';
  BP.noHold = () => active() && BP.mode !== 'farm';
  const sec = f => (f / 30).toFixed(1);
  /* v31 (the runner: "idc if blooper dies early, all im interested in is getting the highest bounce we can"): in farm mode Enemy HP left is
   * 0 (no limit: Max scans the highest cap the RNG gives); the in-game kill comes from BP.hp (hc_max.js killNow) and is only a warning,
   * or the aim when a pick is past it. Fastest kill keeps Enemy HP left = Blooper's HP (Route test's kill) */
  function setHpField() { const e = el('hc-hp'), v = BP.mode === 'farm' ? 0 : BP.hp; if (e && +e.value !== v) { e.value = v; e.dispatchEvent(new Event('change')); } }
  function newFight(why) { Object.assign(BP, { hp: HP0, pb: PB0, turn: 1, stage: 'mario', pu: false, last: null, hist: [], charge: null }); slog('blPlanFight', { why, hb: BP.hb }); if (active()) setHpField(); show(); }     // v29 (12-13 10:51 / 10:56: Enemy HP left stayed 17 / 20 from an earlier fight, so Max capped every plan at the kill and the Caps rows 21+ were 'past kill'): every new fight sets it to 30
  BP.newFight = newFight;
  function record(kind, o) { BP.hist.push(Object.assign({ kind, turn: BP.turn, at: Math.round(typeof performance !== 'undefined' ? performance.now() : 0) }, o)); if (BP.hist.length > 40) BP.hist.shift(); }
  /* Mario's Power Bounce did c (src: 'hide' | 'press' | 'tap') */
  function marioBounce(c, src, extra) {
    const h = HC(), d0 = (extra && extra.d0) || (h && h.hcDmg0 ? h.hcDmg0() : 1), dmg = dealt(c, d0);
    extra = Object.assign({}, extra || {}, { d0, dmg }); BP.charge = null;     // (a Charge is used up by the bounce)
    const hp0 = BP.hp, pu = BP.pu; BP.hp = Math.max(0, BP.hp - dmg); BP.pb = Math.max(0, BP.pb - 1);
    BP.last = { c, src, hp0, turn: BP.turn, pu }; record('pb', Object.assign({ c, src, hp0, hp: BP.hp, pu }, extra || {}));
    const a = BP.hp > 0 ? afterPb(hp0, Math.min(hp0, dmg), BP.pb, BP.hb, pu) : null;
    // Goombario already went first this turn: Blooper's turn, then Mario's next menu
    if (BP.hp <= 0) BP.stage = 'done'; else if (pu) { BP.stage = 'mario'; BP.turn++; BP.pu = false; } else BP.stage = 'partner';
    slog('blPlanBounce', Object.assign({ turn: BP.turn, c, src, hp0, hp: BP.hp, pbLeft: BP.pb, partner: a ? a.partner : null, expS: a ? +(a.f / 30).toFixed(1) : 0 }, extra || {}));
    if (src === 'hide' && typeof G.hcOnBounce === 'function') { try { G.hcOnBounce(c, extra); } catch (e) {} }     // v36: the count checks the press read (hc_count.js)
    setHpField(); show();
  }
  function partnerDid(dmg, src) {
    const first = BP.stage === 'mario'; BP.hp = Math.max(0, BP.hp - dmg); record(dmg ? 'hb' : 'dn', { dmg, src, first, hp: BP.hp });
    if (!first) { BP.stage = BP.hp > 0 ? 'mario' : 'done'; BP.turn++; BP.pu = false; }
    else { BP.pu = true; if (BP.hp <= 0) BP.stage = 'done'; }
    slog('blPlanPartner', { turn: BP.turn, dmg, src, first, hp: BP.hp }); setHpField(); show();
  }
  /* the coin back after a hide (an action) */
  function onHide(ms) {
    if (!active() || ms == null || BP.stage === 'done') return;
    let k = hideKind(ms); const rate = RATE();
    /* v27 (12-13 09:10 console): the status bar is hidden from Blooper's message through the battle's start (44.7 s there), and that
     * hide was read as a 50-hit bounce (Blooper "dead" on T1). Not a bounce: a hide that began before (or around) the message read's
     * last picture, or longer than any bounce can be (more hits than Blooper's HP + 2) */
    { const X = G.BLMSGX, now = performance.now(), from = now - ms, msgT = X && (X.release && X.release.t != null ? X.release.t : X.seenAt);
      if (k === 'pb' && msgT != null && msgT >= from - 2000 && msgT <= now) k = 'start';
      else if (k === 'pb' && hideCount(ms, rate, perNow()).c > BP.hp + 2) k = 'long'; }
    slog('blPlanHide', { ms: Math.round(ms), kind: k, stage: BP.stage, turn: BP.turn });
    if (k === 'start' || k === 'long') return;
    if (k === 'pb') {
      const hc = hideCount(ms, rate, perNow()), rd = G.HCCNT && G.HCCNT.read, pr = rd && rd.r && rd.pr && rd.pr.boss !== 'laki' && rd.r.sure !== false && rd.pr.at != null && performance.now() - rd.pr.at < ms + 3000 ? rd.r.got : null;     // v36: the press's time is pr.at (pr.t never existed, so this never applied), and only a read sure of its count
      // the hide is measured to ~0.1 hit (12-09: 10 and 13 hits within 0.05); a press read (a planned press on a lock) when the hide sits between two counts
      const c = Math.abs(hc.res) > 0.3 && pr != null ? pr : hc.c;
      if (BP.stage !== 'mario') { BP.stage = 'mario'; BP.turn++; BP.pu = false; }     // (a partner turn not seen: a new Mario turn all the same)
      marioBounce(c, c === hc.c ? 'hide' : 'press', { ms: Math.round(ms), res: hc.res, press: pr });
      { const sel = typeof G.hcBoots === 'function' ? G.hcBoots() : 'normal', bc = bootsCheck(ms, rate, sel, pr);
        slog('blBootsCheck', { ms: Math.round(ms), sel, c: bc.c, res: bc.res, ok: bc.ok, to: bc.to || null, cTo: bc.cTo || null, press: pr });
        BP.bootsWarn = bc.ok ? null : Object.assign({ ms: Math.round(ms), at: performance.now() }, bc); show(); }
    } else if (k === 'hb') partnerDid(BP.hb || 2, 'hide');
    else if (BP.stage === 'partner') partnerDid(0, 'hide');
  }
  const perNow = () => (typeof G.hcBootsPer === 'function' ? G.hcBootsPer() : T.PER);     // v31: the hits' rhythm by Boots (Ultra 27 frames)
  /* v31: a Charge read in battle (bl_charge.js onLock). Farm / Max are about the highest bounce and plan with no Charge; a Charge raises the
   * first hit, so Blooper dies sooner and the highest possible cap drops to the kill: say so plainly; Max re-plans on the new first hit */
  function onCharge(d0, plus) {
    if (!active()) return; const X = G.BLMSGX, Pl = X && X.plan && !X.plan.none ? X.plan : null, rel = X && X.release;
    const kill = (() => { let n = 0, s = 0; while (s < BP.hp && n < 200) { s += Math.max(1, d0 - n); n++; } return n; })();
    const name = plus.length > 1 ? plus.length + ' Charges' : plus[0] === 2 ? 'Charge' : 'Super Charge';
    BP.charge = { d0, kill, name, plan: Pl ? { A: Pl.A, K: Pl.K, d0: Pl.dmg0 } : null, afterRelease: !!(rel && Pl) };
    slog('blFarmCharge', { mode: BP.mode, d0, charges: plus.length, hp: BP.hp, kill, holdK: Pl ? Pl.K : null, holdD0: Pl ? Pl.dmg0 : null, released: !!rel });
    show();
  }
  BP.onCharge = onCharge;
  function chargeLine() {
    const C = BP.charge; if (!C) return '';
    return '<b>' + C.name + ' used: first hit ' + C.d0 + ' → Blooper dies at bounce ' + C.kill + ', so ' + C.kill + ' is the highest possible cap now.</b>'
      + (C.plan ? ' The hold plan (' + C.plan.K + ' or more at release row ' + C.plan.A + ') assumed no Charge (first hit ' + (C.plan.d0 || '?') + '); a Charge draws the RNG and changes every hit, so that plan is gone.' : '')
      + ' Re-planned on the Charge read with first hit ' + C.d0 + ': Max beeps the soonest ' + C.kill + ' (the kill). For the highest caps, skip the Charge in this mode.';
  }
  BP.chargeLine = chargeLine;
  const oBack = G.hcxCoinBack;
  G.hcxCoinBack = function (ms) { try { onHide(ms); } catch (e) { slog('blPlanError', { msg: String(e && e.message || e).slice(0, 160) }); } return oBack ? oBack.apply(this, arguments) : undefined; };
  // a new message read = a new fight
  const oFrame = G.hcxFrame;
  G.hcxFrame = function () { try { const X = G.BLMSGX; if (active() && X && X.seenAt != null && X.seenAt !== BP.msgAt) { BP.msgAt = X.seenAt; newFight('message'); } } catch (e) {} return oFrame ? oFrame.apply(this, arguments) : undefined; };
  /* Route test's plan for Blooper (hc_route.js hcRoutePlan, called by hc_live.js hcxPlan when a lock exists): the least expected time */
  const oRoute = G.hcRoutePlan;
  G.hcRoutePlan = function (id, B, S, now, rate) {
    if (id !== 'blooper' || !active() || BP.mode === 'farm' || !G.HCMAXCORE || typeof HC().hcTarget() === 'number') return oRoute ? oRoute.apply(this, arguments) : null;     // (Bounces needed set to a number: Route test's own plan)
    const p = P(), h = HC(), lead = Math.max(0.6, (p ? p.num('lead') : 1) || 1) * 1000, from = Math.ceil(B.frameNow(now + lead)) + 1;
    const kMax = Math.round(30000 / rate), ctx = { dmg0: h.hcDmg0(), hp: BP.hp, dm: !!G.hcxDM }, C = G.HCMAXCORE;
    const rows = S.map(o => { const r = new Int8Array(kMax + 5), sc = C.scanner('blooper', o, from - 2, ctx); for (let k = 0; k < kMax + 5; k++) r[k] = Math.min(127, sc.next()); return r; });
    const tot = S.reduce((a, o) => a + (o.w || 1), 0), w = S.map(o => (o.w || 1) / tot), PD = p.hcPD();
    const pk = pickFrame(rows, w, PD, BP.hp, Math.max(1, BP.pb), BP.hb, kMax, BP.pu);
    let hi = 2; for (const r of rows) for (let k = 0; k <= pk.k + 4; k++) if (r[k] > hi) hi = r[k];
    const dist = {}; for (let K = 2; K <= Math.min(hi, BP.hp); K++) { let s = 0; rows.forEach((r, i) => { for (const [e, q] of PD) if (r[pk.k + 2 + e] >= K) s += w[i] * q; }); dist[K] = +s.toFixed(3); }
    slog('blPlanPick', { hp: BP.hp, pb: BP.pb, k: pk.k, waitS: +(pk.k * rate / 1000).toFixed(2), expS: +((pk.f) * rate / 1000).toFixed(1), p: +pk.p.toFixed(3), states: S.length });
    return { d: from + pk.k, g: BP.hp, p: pk.p, pp: pk.p, dist, hi, goal: 'route', need: { K: BP.hp, why: 'kill' }, wait: pk.k * rate / 1000, how: 'blplan', route: true };
  };
  /* ---------- the guidance ---------- */
  function guide() {
    const hb = BP.hb, h = BP.hp, n = BP.turn, L = [];
    if (BP.stage === 'done') { L.push('<b>Blooper down</b> on turn ' + n + '. (New fight resets.)'); return L; }
    if (BP.stage === 'partner') {
      const c = BP.last ? BP.last.c : 0, a = afterPb(BP.last ? BP.last.hp0 : h + c, c, BP.pb, hb, false);
      L.push('<b>T' + n + ' bounce: ' + c + '</b> (' + (BP.last && BP.last.src === 'hide' ? 'from the coin\'s hide' : BP.last && BP.last.src === 'press' ? 'the press read' : 'typed') + ') → Blooper <b>' + h + ' HP</b>.');
      L.push(a.partner === 'hb' ? '<b>Goombario: Headbonk</b>' + (a.kill ? ' — it kills.' : ' (→ ' + Math.max(0, h - hb) + ' HP).') : '<b>Goombario: Do Nothing</b>' + (hb > 0 ? ' (a Headbonk costs ~4 s and saves no turn here).' : '.'));
      L.push('Expected ~' + sec(a.f) + ' s to the kill from the last hit.'); return L; }
    if (BP.charge && BP.mode === 'farm') { L.push(chargeLine()); return L; }
    const ad = advice(h, BP.pb, hb, BP.pu), tag = 'T' + n + ' · Blooper <b>' + h + ' HP</b>' + (BP.pu ? ' (Goombario went first)' : '');
    if (n === 1 && h === HP0 && BP.mode === 'farm') { const X = G.BLMSGX; L.push('<b>Farm a high cap: HOLD the message</b> (do not press A) — the page reads its shake and beeps the release' + (X && X.target > 0 ? ' for <b>' + X.target + ' or more</b>' : ' for the best cap') + ' (Target cap / Hold up to below); then mash the intro text, stay on Mario\'s menu for 2-3 coin shines (do nothing else first: Goombario first or a Charge loses the carried seed), then Power Bounce and press A on the target screen beep. <b>No Charge in this mode</b> (it plans with the Boots\' first hit; a Charge makes Blooper die sooner and lowers the highest cap).'); }
    else if (n === 1 && h === HP0) L.push('<b>T1: don\'t hold the message</b> — press A at once and mash the intro text, then <b>Power Bounce at once</b> (any frame gives 8+). Holding or waiting for a high cap costs more than it saves (study: ~57.5 s from the message to the kill, vs ~131 s for "hold for 22").');
    else if (BP.pb <= 0) L.push(tag + ': no Power Bounce left (FP): Jump, and Goombario Headbonk.');
    else if (ad.act === 'hbfirst') L.push(tag + ': <b>Goombario first (Z): Headbonk</b> (→ ' + Math.max(0, h - hb) + ' HP)' + (h - hb > 0 ? ', then <b>Power Bounce at once</b>.' : ' — it kills.'));
    else L.push(tag + ': <b>Power Bounce at once</b> — ' + (h <= 8 ? 'kills on any frame.' : 'kills now ' + (ad.p < 0.005 ? 'under 1%' : Math.round(100 * ad.p) + '%') + ' (any frame).') + (ad.act === 'plan' ? ' (A lock, if one comes first, beeps a better frame.)' : ''));
    L.push('Expected ~' + sec(ad.f) + ' s from this menu to the kill · Power Bounces left ' + BP.pb + '.');
    { const hh = HC(); if (hh && hh.hcMode && hh.hcMode() === 'max' && BP.mode !== 'farm') L.push('(Max mode is on: it beeps the highest cap, not the plan; switch to Route test.)'); }
    return L;
  }
  BP.guide = guide;
  const oStatus = G.hcxStatus;
  G.hcxStatus = function () {
    const s = oStatus ? oStatus.apply(this, arguments) : ''; bootsBanner(); if (!active()) return s;
    const parts = s.split('<br>');
    return parts[0] + '<br><span id="hc-blplan-line" style="display:block;padding:4px 8px;border-left:3px solid var(--good)">Blooper plan: ' + guide().join(' ') + '</span>' + (parts.length > 1 ? parts.slice(1).join('<br>') : '');
  };
  /* v33 (the runner: "this red line is moving the page around. nothing should move the page."): the boots warning is a banner in the
   * fixed stack bottom-left (#banners, ChargeTime v278), not a line in the status: it comes and goes without moving anything */
  function bootsBanner() {
    if (typeof document === 'undefined') return; const W = active() ? BP.bootsWarn : null; let b = el('hc-boots-warn');
    if (!W) { if (b) b.remove(); return; }
    const host = el('banners'); if (!host) return; const nm = x => x.charAt(0).toUpperCase() + x.slice(1);
    if (!b) { b = document.createElement('div'); b.id = 'hc-boots-warn'; b.setAttribute('role', 'alert');
      b.style.cssText = 'pointer-events:auto; background:#c62828; color:#fff; font-weight:700; font-size:13px; padding:8px 12px; display:flex; gap:8px 10px; align-items:center; flex-wrap:wrap; border-radius:6px; box-shadow:0 2px 10px rgba(0,0,0,.35)';
      host.insertBefore(b, host.firstChild); }
    const key = [W.to, W.sel, W.cTo, W.c, W.res].join('|'); if (b.dataset.k === key) return; b.dataset.k = key;
    b.innerHTML = '<span style="flex:1 1 100%">The bounce looked like ' + nm(W.to) + ' Boots (' + W.cTo + ' hits on its rhythm; ' + nm(W.sel) + ' Boots would be ' + W.c + ' off by ' + Math.abs(W.res).toFixed(2) + ' hit) - switch?</span>'
      + '<button type="button" class="b" style="background:#fff; color:#c62828" data-hc-boots-switch="' + W.to + '">Switch to ' + nm(W.to) + '</button> <button type="button" class="b" style="background:transparent; color:#fff; border-color:#fff" data-hc-boots-keep="1">Keep ' + nm(W.sel) + '</button>';
  }
  BP.bootsBanner = bootsBanner;
  /* the warning's buttons: Switch sets the Boots (Max, the Caps and the first hit follow) and books the bounce again on their rhythm */
  if (typeof document !== 'undefined') document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest ? ev.target.closest('[data-hc-boots-switch],[data-hc-boots-keep]') : null; if (!b) return; const W = BP.bootsWarn; BP.bootsWarn = null;
    if (b.dataset.hcBootsSwitch && W) { const sel = el('hc-boots'); if (sel) { sel.value = W.to; sel.dispatchEvent(new Event('change')); }
      const e = BP.hist.slice().reverse().find(x => x.kind === 'pb');
      if (e && e.src === 'hide' && BP.last) { const d0 = e.d0 || 1, dB = { normal: 1, super: 2, ultra: 3 }, d1 = Math.max(1, d0 - (dB[W.sel] || 1) + (dB[W.to] || 1)), dmg = dealt(W.cTo, d1);
        BP.hp = Math.max(0, BP.last.hp0 - dmg); BP.last.c = W.cTo; Object.assign(e, { c: W.cTo, d0: d1, dmg, hp: BP.hp, boots: W.to }); setHpField(); }
      slog('blBootsSwitch', { from: W.sel, to: W.to, c: W.cTo, hp: BP.hp }); }
    else slog('blBootsKeep', { sel: W ? W.sel : null });
    show(); });
  function show() { const h = HC(); if (h && h.hcShow) h.hcShow(); bootsBanner(); const g = el('hc-blplan-st'); if (g) g.innerHTML = 'Blooper ' + BP.hp + ' HP · turn ' + BP.turn + ' · ' + ({ mario: 'Mario\'s turn', partner: 'Goombario\'s turn', done: 'down' })[BP.stage] + (BP.last ? ' · last bounce ' + BP.last.c + ' (' + BP.last.src + ')' : ''); }
  BP.show = show;
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const row = el('hc-live-row'); if (!row || !HC()) return setTimeout(wire, 300);
    if (el('hc-blplan')) return;
    const box = document.createElement('div'); box.id = 'hc-blplan-box'; box.style.cssText = 'flex:1 1 100%; display:flex; flex-wrap:wrap; gap:8px; align-items:center';
    let btns = ''; for (let c = 8; c <= 22; c++) btns += '<button type="button" class="hc-blplan-c" data-c="' + c + '">' + c + '</button>';
    box.innerHTML = '<label class="f" style="font-weight:bold">Blooper mode<select id="hc-blplan-mode"><option value="fast" title="the v24 plan: don\'t hold the message">Fastest kill</option><option value="farm" title="hold the message for the Target cap">Farm a high cap</option></select></label>'
      + '<label class="f" style="flex-direction:row;align-items:center;gap:6px;font-weight:bold"><input type="checkbox" id="hc-blplan"> Blooper plan (fastest kill)</label>'
      + '<label class="f">Goombario Headbonk<select id="hc-blplan-hb"><option value="2">2 (Normal rank)</option><option value="4">4 (Super rank)</option><option value="0">not used</option></select></label>'
      + '<span class="note" id="hc-blplan-st"></span>'
      + '<span class="note">Last bounce was:</span>' + btns
      + '<span class="note">Goombario did:</span><button type="button" id="hc-blplan-p0">0</button><button type="button" id="hc-blplan-p1">1</button><button type="button" id="hc-blplan-p2">2</button>'
      + '<button type="button" id="hc-blplan-new">New fight (30 HP)</button>';
    row.insertBefore(box, row.firstChild);
    const cb = el('hc-blplan'), hbs = el('hc-blplan-hb'), md = el('hc-blplan-mode'); cb.checked = BP.on; hbs.value = String(BP.hb); md.value = BP.mode;
    const save = () => LS('cfg', { on: BP.on, hb: BP.hb, mode: BP.mode });
    cb.addEventListener('change', () => { BP.on = cb.checked; save(); slog('blPlanCfg', { on: BP.on, hb: BP.hb, mode: BP.mode }); if (active()) (BP.mode === 'farm' ? toMax : toRoute)(); show(); });
    md.addEventListener('change', () => setMode(md.value));
    hbs.addEventListener('change', () => { BP.hb = +hbs.value; save(); slog('blPlanCfg', { on: BP.on, hb: BP.hb }); show(); });
    for (const b of box.querySelectorAll('.hc-blplan-c')) b.addEventListener('click', () => fixBounce(+b.dataset.c));
    for (const d of [0, 1, 2]) el('hc-blplan-p' + d).addEventListener('click', () => fixPartner(d === 2 ? (BP.hb || 2) : d));
    el('hc-blplan-new').addEventListener('click', () => newFight('button'));
    const bs = el('hc-boss'); if (bs) bs.addEventListener('change', () => { if (active()) { newFight('boss'); if (BP.mode === 'farm') toMax(); } });
    if (active() && BP.mode === 'farm') { toMax(); setHpField(); }     // v27 (v31: and Enemy HP left 0): farm mode remembered -> Max on load too
    const rs = el('hc-reset'); if (rs) rs.addEventListener('click', () => { if (active()) newFight('reset'); });
    setInterval(() => { box.hidden = boss() !== 'blooper'; }, 500);
    slog('blPlanCfg', { on: BP.on, hb: BP.hb, mode: BP.mode, why: 'load' });
    show();
  }, 0);
  /* v25: the mode switch (remembered): farm turns the plan on with the hold planner (noHold off) and Max mode (the highest cap in battle);
   * fastest kill turns noHold back on and Route test */
  function setMode(m) { BP.mode = m === 'farm' ? 'farm' : 'fast'; BP.on = true; const cb = el('hc-blplan'), md = el('hc-blplan-mode'); if (cb) cb.checked = true; if (md && md.value !== BP.mode) md.value = BP.mode;
    LS('cfg', { on: BP.on, hb: BP.hb, mode: BP.mode }); slog('blPlanCfg', { on: BP.on, hb: BP.hb, mode: BP.mode, why: 'mode' });
    const X = G.BLMSGX; if (X && X.plan) X.plan.stale = true;
    if (boss() === 'blooper') setHpField();     // v31: farm = no HP limit, fastest kill = Blooper's HP
    if (boss() === 'blooper') (BP.mode === 'farm' ? toMax : toRoute)(); show(); }
  BP.setMode = setMode;
  function toMax() { const m = el('hc-mode'); if (m && m.value !== 'max') { m.value = 'max'; m.dispatchEvent(new Event('change')); slog('blPlanMode', { mode: 'max' }); } }
  /* the plan is Route test's (the kill from Enemy HP left): Max mode would beep the highest cap instead */
  function toRoute() { const m = el('hc-mode'), t = el('hc-target');
    if (m && m.value !== 'route') { m.value = 'route'; m.dispatchEvent(new Event('change')); slog('blPlanMode', { mode: 'route' }); }
    if (t && t.value !== 'route') { t.value = 'route'; t.dispatchEvent(new Event('change')); } }
  /* one-tap corrections: the last Mario bounce did c; Goombario's last action did d. HP and Power Bounces left are worked out again
   * from the fight's record (30 less every bounce and Headbonk) */
  function recompute() {
    let hp = HP0, pb = PB0; for (const e of BP.hist) { if (e.kind === 'pb') { hp -= e.dmg != null ? e.dmg : e.c; pb--; } else if (e.kind === 'hb' || e.kind === 'dn') hp -= e.dmg || 0; }
    BP.hp = Math.max(0, hp); BP.pb = Math.max(0, pb);
    const lastEv = BP.hist[BP.hist.length - 1];
    if (BP.hp <= 0) BP.stage = 'done'; else if (BP.stage === 'done') BP.stage = lastEv && lastEv.kind === 'pb' && !lastEv.pu ? 'partner' : 'mario';
    setHpField(); show();
  }
  function fixBounce(c) {
    const e = BP.hist.slice().reverse().find(x => x.kind === 'pb'); if (!e) { marioBounce(c, 'tap'); return; }
    slog('blPlanFix', { c, was: e.c, turn: e.turn }); e.c = c; e.dmg = dealt(c, e.d0 || 1); e.src = 'tap'; if (BP.last) BP.last = Object.assign({}, BP.last, { c, src: 'tap' }); recompute();
  }
  function fixPartner(d) {
    const ip = BP.hist.map(x => x.kind).lastIndexOf('pb'), e = BP.hist.slice().reverse().find(x => x.kind === 'hb' || x.kind === 'dn');
    const ie = e ? BP.hist.lastIndexOf(e) : -1;
    if (!e || (ie < ip && BP.stage === 'partner')) { partnerDid(d, 'tap'); return; }     // Goombario's turn not seen yet: this is it
    slog('blPlanFix', { partner: d, was: e.dmg }); e.dmg = d; e.kind = d ? 'hb' : 'dn'; recompute();
  }
  G.__blPlan = Object.assign({ BP, onCharge, chargeLine, setMode, onHide, marioBounce, partnerDid, fixBounce, fixPartner, newFight, guide, recompute }, API);
})(typeof window !== 'undefined' ? window : globalThis);
