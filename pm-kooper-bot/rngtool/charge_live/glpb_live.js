//@ ChargeTime v312 (Glitchless): the page glue for the Power Bounce fights - Big Lantern Ghost, General Guy, Lava Piranha, Crystal King.
//@ Included by page_template.html after gl_live.js; needs charge_live/gl_bounce.js (GLB), charge_live/glpb_lines.js (GLB_LINES),
//@ shared/shake_core.js (SHK), shared/shake_search.js (SHKSEARCH) and the page globals (shkGray / shkSmall / shkChanged / SHK_WASM, CPH,
//@ consoleRate, psPD, playBeeps, cancelBeeps, beepsInFlight, pressTime, earliestFrame, num, slog). README "v312".
/* The route column runs in story order: Big Lantern Ghost (omo_12) -> General Guy (omo_15) -> Putrid Piranha (jan_15, gl_live.js) ->
 * Lava Piranha (kzn_19) -> Crystal King (pra_32). GBR.cur is the fight the pictures go to (glRouteFrame); a click on a row moves it.
 * Per fight:
 *  1. the line (held: let it print, keep the box open ~1 s, close it with A; or B held): read off the capture with the v275 generic reader
 *     (SHK.plan: the shifts against the line's own reference frame, the 2^32 search, SHK.solve with 1-2 draws between frames: the step and
 *     the coin) -> the seed: the anchor, the stream every later state is on;
 *  2. each bounce turn: the coin's spin starts (CPH) of the bounce turn's menu (the stretch of starts after the status bar's gap: the
 *     partner's action first on Big Lantern Ghost's T1 / T2, Lava Piranha's T1 / T2 and Crystal King's T2, so the second stretch) relock
 *     the state: every stream position W draws on from the anchor (GLB.relock: the coin's draws and the boss's own: the lantern, the
 *     crystal bits) weighed by the starts; the turn between is not carried (enemy AI, Mega Shock, the partner's action command);
 *  3. the plan: P(bounces >= the needed count) per target-A frame with the press spread (GLB.table / chances / plan), the earliest frame
 *     reaching the aim (Bounce aim), beeped as the Spook's (playBeeps); replanned as the starts come in until the beeps begin;
 *  4. after the press the anchor is the top state at the planned frame and the next bounce turn relocks from it.
 * Crystal King: the needed count of each turn from the HP left (GLB.ckNeed: the later turns at 4 bounces each), the runner's own count
 * after each turn (the -/+ on the panel), and the 'fewest bounces' splits (GLB.ckSplits). */
const GBX = { STRETCH_GAP: 1800, W: 20000, WBITS: 8000, HORIZON: 900, MIN_STARTS: 3, KEEP: 48, LAT: 5.2, SD: 0.5, AFTER: 12000, CCN: 450, WIDE: 6000, CARRYN: 400, WIDEN: 8, CCMIN: 0.7, CCWAIT: 45000, FADE_F: 15, FADE_TOL: 4, CARRYB: 60 };
/* v316 (the endgame: Jr. Troopa, Hallway Bowser): a stretch relocks in a narrow window when the page knows how far the stream went since its
 * anchor: D frames on the page's clock from the anchor's frame (a locked stretch's last start, or a planned press) to the new stretch's g0,
 * the coin's D / 48 .. D / 24 draws, and the turns' own draws between (F.xs per stretch, T.xNext after a press; emulator-measured) ->
 * [D + D / 48 + x0, D + D / 24 + x1] (+-4). A stretch short of 90 % carries its states (up to CARRYN, each its weight as the prior): a
 * menu's 20 s of starts leave hundreds of states (~15 bits against 2^16.6 candidates), so the menus' starts add up only this way. */
/* the fights: turn c = the bounce model (GLB.bounces: v, H0, P, B, hp); pre = the partner acts first (the bounce menu is the turn's 2nd
 * stretch of coin starts). Emulator (charge_live/tools/glpb, test_v312): H0 / P / B / the extra draws of every turn below were measured
 * on the route's own turns (151 chains, every draw matched). */
const GBF = {
  blg: { name: 'Big Lantern Ghost', map: 'omo_12', line: 'blg', en: '"I\'ll beat Mario... nowhere to run..."', kind: 'lantern', setup: 'Super Boots, Mega Rush (1 HP), Power Bounce; Goombario',
    turns: [{ id: 'T1', what: 'T1: Headbonk ×2 (the lantern), Power Bounce ×5', need: 5, pre: true, c: { v: 75, H0: 41, P: 39, B: 6 } },
            { id: 'T2', what: 'T2: Headbonk ×2, Power Bounce ×5 (the kill)', need: 5, pre: true, c: { v: 75, H0: 41, P: 39, B: 6, hp: 20 } }] },
  gg: { name: 'General Guy', map: 'omo_15', line: 'gg', en: '"Chaaarge!"', kind: null, lead: 8, setup: 'Super Boots, Mega Rush (1 HP), Power Bounce; Watt (Super)',
    info: ['T1: Jump ×2; Electro Dash · T2: Star Storm · T3: Jump ×2; Power Shock · T4: Jump ×2 (no plan)', 'T3 Close Call on the Shy Stack: not built (README v312, v314)',
      'Tank phase: General Guy throws the bomb on a roll of 60+ (40 %), else the lightning; T5: the General Guy bomb setting beeps the A that closes his last box (README v315: it costs more holding than it saves; breaking the light bulb: not used, costs a turn)'],
    turns: [{ id: 'T5', what: 'T5: Power Bounce ×6 on the tank; Electro Dash', need: 6, pre: false, bomb: true, c: { v: 75, H0: 52, P: 39, B: 4 } },
            { id: 'T6', what: 'T6: Power Bounce ×4; Electro Dash', need: 4, pre: false, c: { v: 75, H0: 52, P: 39, B: 4 } }] },
  // v324: Huff N. Puff (flo_21), the route's first Charge: the runner's plans. Normal = the Parakarry plan, Risky = the Sushie plan (the runner:
  // "always Sushie"). v328: every Charge's rays are read (Any%'s reader, profile huff: charge_live.js), the menus' coin relocks from the
  // latest lock in the draws the turns between make (gbHuff*, README v328), the bounce turn plans and beeps (the turns: gbTurns 'huff')
  huff: { name: 'Huff N. Puff', map: 'flo_21', rays: true, en: 'each Charge\'s rays are read (no line)', setup: 'Super Boots, Mega Rush (Mario at 1 HP for the bounce), S.Jump Charge, Power Bounce',
    infoN: ['Block (2/3)', 'T1: Charge [Up 1]; Do Nothing - Block', 'T2: Charge; Do Nothing - Block for 3', 'T3: Charge; Switch to Parakarry [Up 4] - Block if 4 HP, do not block if 6 HP', 'T4: Bounce ×5 [Down 1]; Shell Shot if 4 capped'],
    infoR: ['Sushie risky (31.8 %)', 'T1: Charge [Up 1]; Do Nothing - Don\'t Block', 'T2: Charge; Switch to Sushie [Up 1] - Block for 4', 'T3: Bounce ×7 [Down 1]; Belly Flop if 6 capped'], turns: [{ id: 'bounce' }] },     // (v328: the turn by the route: gbTurns 'huff')
  lp: { name: 'Lava Piranha', map: 'kzn_19', line: 'lp', en: 'its speech, page 4', kind: null, lineX: [165, 240], setup: 'Super Boots, Mega Rush (1 HP), Power Bounce; Watt (Ultra) or Bow',
    turns: [{ id: 'T1', what: 'T1: Mega Shock, Power Bounce ×4', need: 4, pre: true, c: { v: 70, H0: 48, P: 39, B: 6 } },
            { id: 'T2', what: 'T2: Turbo Charge, Power Bounce ×4 (phase 1\'s kill)', need: 4, pre: true, c: { v: 70, H0: 48, P: 39, B: 7, hp: 22 } },
            { id: 'T3', what: 'T3 (phase 2): Power Bounce ×6; Electro Dash (untimed)', need: 6, pre: false, c: { v: 70, H0: 48, P: 39, B: 8, hp: 40 } }],
    bow: [{ id: 'T1', what: 'T1: Power Bounce ×5; Outta Sight', need: 5, pre: false, c: { v: 70, H0: 47, P: 39, B: 6 } },
          { id: 'T2', what: 'T2: Power Bounce ×5 (phase 1\'s kill)', need: 5, pre: false, c: { v: 70, H0: 48, P: 39, B: 6, hp: 20 } },
          { id: 'T3', what: 'T3 (phase 2): Power Bounce ×7; Smack ×5', need: 7, pre: false, carry: true, c: { v: 70, H0: 48, P: 39, B: 8, hp: 40 } }],
    // v325 (for fun, the Triple Close Call option): T1 Mario first (no Mega Shock / no Outta Sight: all three attack Mario), then the partner's
    // Do Nothing A on the beep - Lava Piranha's Spit Fire and both Lava Buds' Petit Piranhas each roll Close Call (rand_int(100) < 30) on the
    // A + 72 / 182 / 326 (GLB.LP3; emulator tools/glpb/lp3cc: Watt and Bow alike, H0 47 with nobody paralysed)
    // T1's bounce -> the partner's menu (the same tools, 14 runs of 1-7 hits): the chain's sparks and rolls only (10 .. 60 draws) besides
    // the coin and the step, the menu on the A + 66 + 39 x hits: the partner's menu relocks in that window from T1's kept states (xNext)
    lp3: { T1: { what: 'T1: Power Bounce ×4 first (no Mega Shock); then Watt: Do Nothing', pre: false, after: 2500, H0: 47, xNext: [8, 80], carryTops: true },
           T1b: { what: 'T1: Power Bounce ×5; then Bow: Do Nothing (not Outta Sight)', pre: false, after: 2500, H0: 47, xNext: [8, 80], carryTops: true },
           cc: { id: 'T1cc', cc: true, lp3: true, what: 'T1: Do Nothing on the beep → Triple Close Call (Lava Piranha + both Lava Buds)', after: 2500, blind: 0.026 } } },
  ck: { name: 'Crystal King', map: 'pra_32', line: 'ck', en: 'his speech, page 3', kind: 'ck', hp: 70, lead: 2, setup: 'Ultra Boots, Mega Rush (1 HP), Super Charge, P-Up D-Down; Watt (Ultra)',
    info: ['T1: Super Charge; Do Nothing (no plan; block the Crystal Bits)'],
    turns: [{ id: 'T2', what: 'T2: Mega Shock, Power Bounce', pre: true, c: { v: 70, H0: 49, H0b: 46, P: 27, B: 9 } },
            { id: 'T3', what: 'T3: Power Bounce', pre: false, c: { v: 70, H0: 49, H0b: 46, P: 27, B: 6 } },
            { id: 'T4', what: 'T4: Power Bounce', pre: false, c: { v: 70, H0: 49, H0b: 46, P: 27, B: 6 } }] },
  // v316: the endgame (charge_live/tools/gl_end REPORT.md rounds 1-2; the runner's setup: 10 max HP, P-Up D-Down, Parakarry Super)
  dup: { name: 'Duplighosts', map: 'kpa_53', en: 'no line', info: ['T1: Spook (no plan: 100 % with Bow)'], turns: [] },
  jr: { name: 'Jr. Troopa', map: 'kpa_83', line: 'jr', shk: true, en: '"マリオっ 見つけたゼーーーーーっっっ" (page 2; hold it open, then A)', kind: null, lead: 3,
    setup: '10 max HP, P-Up D-Down, Ultra Boots, Mega Rush, Super Charge, Power Bounce, Close Call; Bow (Super)',
    info: ['T1: Charge; Bow Do Nothing - don\'t block (Leap 9: 10 → 1 HP; no plan, the menus relock)'],
    // the turns' draws (emulator, tools/glpb/jr_route.py, 11 runs): the Super Charge 110-116 (Bow's menu on the Charge's A + 154), Jr.'s hit
    // sparks 11 (Mario's T2 menu on Bow's A + 110), the Close Call roll 1 (a dodge: Mario's T3 menu on Bow's A + 94)
    xs: [null, null, [104, 122], [11, 11], [104, 122]],
    turns: [{ id: 'T2', cc: true, what: 'T2: Charge; Bow Do Nothing on the beep → Close Call', spec: { T0: 26 }, after: 2500, xNext: [1, 1] },
            { id: 'T3', what: 'T3: Power Bounce ×7 (the kill)', need: 7, pre: false, c: { v: 70, H0: 52, P: 27, B: 12, hp: 60 } }] },
  hw: { name: 'Hallway Bowser', map: 'kkj_13', from: 'jr', en: 'no line: the lock is carried from Jr. Troopa\'s', kind: null,
    setup: '10 max HP (1 HP: Close Call), P-Up D-Down, Ultra Boots, Mega Rush, Power Bounce, Close Call; Bow (Super)',
    turns: [{ id: 'T1', what: 'T1: Power Bounce ×5', need: 5, pre: false, c: { v: 65, H0: 48, P: 27, B: 7 }, after: 5000, xNext: [24, 80] },
            { id: 'T1cc', cc: true, what: 'T1: Bow Do Nothing on the beep → Close Call (not Outta Sight)', spec: { AI: 13, T: { slam: 54, claw: 70, fire: 55 } }, after: 2500, xNext: [2, 3] },
            { id: 'T2', what: 'T2: Power Bounce ×5 (the kill)', need: 5, pre: false, c: { v: 65, H0: 48, P: 27, B: 7, hp: 25 } }] },
  // v317: the runner's risky Final Bowser (10 max HP, P-Up D-Down, Damage Dodge, Parakarry Super: Shell Shot 4). Emulator (tools/glpb/
  // p1_run.py / p2_run.py): phase 1's bounces and Shell Shots count (99 - phase 1 = phase 2's HP); Bowser's AI on Parakarry's Shell Shot
  // release + 61 (phase 1) / + 62 (phase 2, after the Star Rod check), the reticle rand_int(58) on his target A + 19, 8 sparks on the
  // release + 9; the Close Call + 52 / 62 / 55 after the AI, the next menu + 101 / 83 / 134 after it (Body Slam / Claw / Fire Breath)
  fb1: { name: 'Final Bowser, phase 1', map: 'kkj_25', from: 'hw', en: 'no line: the lock is carried from Hallway Bowser\'s, the lightning from the battle\'s fade-in', kind: 'bolts', fade: true,
    setup: '1 HP (from the Hallway), P-Up D-Down, Ultra Boots, Mega Rush, Power Bounce, Close Call, Damage Dodge; Parakarry (Super)',
    info: ['T3: Star Beam (no plan). Phase 2 starts with the HP phase 1 left: ×5 + ×5 + two Shell Shots leave 51'],
    turns: [{ id: 'T1', what: 'T1: Power Bounce ×5', need: 5, pre: false, c: { v: 50, H0: 45, P: 27, B: 6 }, after: 5000, xNext: [20, 80], minP: 0.6 },
            { id: 'T1cc', cc: true, what: 'T1: Shell Shot, released on the beep → Close Call', after: 2500, xNext: [10, 11],
              spec: { AI: 61, T: { slam: 52, claw: 62, fire: 55 }, ev: [[19, 58, 1, 'hold'], [9, 359, 8]], holds: [30, 50, 80] } },
            { id: 'T2', what: 'T2: Power Bounce ×5; Shell Shot (Bowser recasts: no attack)', need: 5, pre: false, c: { v: 50, H0: 45, P: 27, B: 6 }, minP: 0.6 }] },
  fb2: { name: 'Final Bowser, phase 2', map: 'kkj_25', en: 'the T2 Charge\'s rays (Any%\'s Final Bowser reader)', chg: true,
    setup: '10 HP at the start, P-Up D-Down, Damage Dodge (a guarded Fire Breath: 10 → 1), Mega Rush, S.Jump Charge; Parakarry (Super)',
    info: ['T1: Peach Beam; Shell Shot - no lock yet (blind): guard a Fire Breath (→ 1 HP), take a Body Slam unguarded (→ 1 HP, Jump lost 1 in 3); a Claw fails (guarded 3 HP: no Mega Rush; unguarded: the poison) - 67 % blind'],
    turns: [{ id: 'T2', cc: true, what: 'T2: Charge (its rays are read); Shell Shot, released on the beep → Close Call' },
            { id: 'T3', what: 'T3: Power Bounce (the kill with the Shell Shot after it)', c: { v: 60, H0: 45, P: 27, B: 9 } }] }
};
const GB_ORDER = ['blg', 'gg', 'huff', 'put', 'lp', 'ck', 'dup', 'jr', 'hw', 'fb1', 'fb2'];
/* v328: Huff N. Puff's bounce turn by the route (emulator, tools/glpb/huff: H0 49, P 39, v 70 (his powerBounceChance), the hits' damage
 * 2 (Super Boots) + 3 a S.Jump Charge + 4 (Mega Rush at 1 HP), minus 1 a bounce; 60 HP; the Tuff Puffs every hit summons draw (GLB.bounces
 * c.tuff): Normal - three Charges, ×5 kills (15+14+13+12+11), ×4 and the Shell Shot; Risky - two Charges, ×7 kills (12 .. 6), ×6 and the
 * Belly Flop. chgN: the Charges before it (the bounce menu is the 2nd stretch after the last one: the partner's menu, Huff's turn, Mario's).
 * xs: the turns' own draws besides the coin and the step (emulator, huff_run.py): the partner's menu after a Charge none; Huff's turn
 * after Charge i - Body Slam (i = 1, 3) 26 unguarded (10 sparks + 16), 8 guarded; Hurricane Breath (i = 2) 135-139 (25 puffs x 5,
 * 4, the sparks 6 / 8 / 10 by the damage the mash leaves); a Charge whose rays did not lock: its 109-116 (20 runs), +-1 */
const GB_HUFF = { N: { id: 'T4', what: 'T4: Power Bounce ×5 [Down 1] (Shell Shot if 4 capped)', need: 5, need2: 4, chgN: 3, B: 15 },
  R: { id: 'T3', what: 'T3: Power Bounce ×7 [Down 1] (Belly Flop if 6 capped)', need: 7, need2: 6, chgN: 2, B: 12 },
  turnX: [null, [8, 26], [135, 139], [8, 26]], rayX: [108, 117], F60: 60 };
function gbHuffTurn() { const R = GB_ROUTE === 'risky' ? GB_HUFF.R : GB_HUFF.N;
  return Object.assign({}, R, { pre: true, after: 8000, minP: 0.6, c: { v: 70, H0: 49, P: 39, B: R.B, hp: 60, tuff: 0 } }); }
GBF.huff.info = GBF.huff.infoN;     // v324: the Normal route's until the tabs say otherwise
var GBR = { cur: 'blg' };
let GB_NOW = null;     // v316: a replay's clock (test_v316 2b: an emulator trace's times); null = performance.now()
function gbNow() { return GB_NOW != null ? GB_NOW : performance.now(); }
var GB = {};
const gbEl = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
function gbLog(ev, d) { if (typeof slog === 'function') slog(ev, Object.assign({ cat: 'glitchless', fight: GBR.cur }, d || {})); }
const gbRate = () => (typeof consoleRate === 'function' ? consoleRate() : FRAME);
const gbHex = s => (s >>> 0).toString(16).padStart(8, '0');
function gbOpt(id, key, def) { const el = gbEl(id); return el ? el.value : def; }
/* v323 (the runner: "a tab that says normal route and risky route at the top"): one switch for the route, remembered per browser.
 * Normal: Lava Piranha with Watt; the endgame's safe RTA plan (block, Watt's Electro Dash: no RNG, the page shows its notes, no beep).
 * Risky: Lava Piranha with Bow; the endgame's ChargeTime plans (v316 Jr. Troopa / Hallway Bowser, v317 Final Bowser). Huff N. Puff: the
 * Parakarry plan / the Sushie plan (the runner: "always Sushie"; the Watt variant only in tools). It replaces v312's Lava Piranha partner. */
var GB_ROUTE = 'normal';
function gbRoute() { return GB_ROUTE; }
function gbLpBow() { return GB_ROUTE === 'risky'; }
const GB_SAFE = {
  jr: { setup: 'the safe RTA plan (no RNG: the page does not beep); Block (2/2)',
    info: ['T1: Charge [Up 1]; Switch to Watt [Down 1]', 'T2: Charge; Electro Dash', 'T3: Bounce ×6 [Up 2]; Electro Dash if 5 capped / Power Shock if 4 or 3 capped',
      'T4: Bounce ×3 if 4 capped / Bounce ×4, Electro Dash if 3 capped', 'Caps: 3 = Power Shock, Bounce ×4; Electro Dash · 4 = Power Shock, Bounce ×3 · 5 = Electro Dash'] },
  hw: { setup: 'the safe RTA plan (no RNG: the page does not beep); 50 HP',
    info: ['T1: Bounce ×5 [Up 2]; Outta Sight', 'T2: Bounce ×5', 'T3: Power Jump [Down 1]; Outta Sight', 'T4: Jump ×2 if double 3 capped / Jump ×1 if 3+4 capped'] },
  fb1: { setup: 'the safe RTA plan (no RNG: the page does not beep); Bow',
    info: ['T1: Bounce; Outta Sight', 'T2: Bounce', 'T3: Switch to Watt [Down 1]; Star Beam'] },
  fb2: { setup: 'the safe RTA plan (no RNG: the page does not beep); Watt',
    info: ['T1: Charge; Turbo Charge - Life Shroom', 'T2: Peach Beam; Electro Dash - get peril (4)', 'T3: Repel Gel [Mash A]; Electro Dash (3)', 'T4: Bounce; Electro Dash (2)', 'T5: Bounce; Electro Dash (1)'] } };
const GBF_RISKY = {};
function gbApplyRoute(r, why) {
  GB_ROUTE = r === 'risky' ? 'risky' : 'normal';
  for (const k of Object.keys(GB_SAFE)) { if (!GBF_RISKY[k]) GBF_RISKY[k] = GBF[k]; const R = GBF_RISKY[k];
    GBF[k] = GB_ROUTE === 'risky' ? R : { name: R.name, map: R.map, en: 'no line (Normal route: the safe plan)', setup: GB_SAFE[k].setup, info: GB_SAFE[k].info, turns: [] };
    if (GB[k]) GB[k] = gbNew(k); }
  GBF.huff.info = GB_ROUTE === 'risky' ? GBF.huff.infoR : GBF.huff.infoN;
  for (const k of ['lp', 'huff']) { const G = GB[k]; if (G && G.S && G.S.length && !(typeof beepsInFlight === 'function' && beepsInFlight())) { G.plan = null; gbPlan(G, 'route'); } }
  if (typeof document !== 'undefined') for (const b of document.querySelectorAll('#gb-route [data-route]')) b.setAttribute('aria-selected', String(b.dataset.route === GB_ROUTE));
  if (why) gbLog('gbSetting', { id: 'gb-route', v: GB_ROUTE, why });
}
/* v325: the Triple Close Call (for fun; #gb-lp3, default off): latched on Lava Piranha's fight once its T1 is pressed (a toggle later does
 * not move the turns under it). The beep: the first frame reaching LP3_AIM (60 %: a run of two good frames) in LP3N frames (30 s), else
 * the best there; none under LP3_MIN while the menu is under CCWAIT old. window.__gbLp3Min / __gbLp3Aim (tests, tuning). */
GBX.LP3N = 900; GBX.LP3_AIM = 0.6; GBX.LP3_MIN = 0.3;
function gbLp3Opt() { const el = gbEl('gb-lp3'); if (el) return !!el.checked; return typeof window !== 'undefined' && !!window.__gbLp3; }
function gbLp3() { const G = GB.lp; return G && G.lp3 != null ? G.lp3 : gbLp3Opt(); }
function gbLp3Min() { return typeof window !== 'undefined' && window.__gbLp3Min != null ? +window.__gbLp3Min : GBX.LP3_MIN; }
function gbLp3Aim() { return typeof window !== 'undefined' && window.__gbLp3Aim != null ? +window.__gbLp3Aim : GBX.LP3_AIM; }
function gbAim() { const v = parseFloat(gbOpt('gb-aim', 'tot-gb-aim', '0.9')); return v > 0 && v < 1 ? v : 0.9; }
function gbPh2B() { return 8; }     // v313: Ice Power +2 on phase 2 (emulator: 8 with Bow, no Turbo Charge left on the Watt route's T3 either); v323: Ice Power always (the selector is gone)
function gbTurns(k) {
  const F = GBF[k]; if (!F) return [];
  if (k === 'lp') { const T = (gbLpBow() ? F.bow : F.turns).map(t => Object.assign({}, t, { c: Object.assign({}, t.c) })); T[2].c.B = gbPh2B();
    // v313 (Bow): T2's kill is at the HP T1 left (T1's count as got, else as needed): the need the fewest bounces that reach it
    if (gbLpBow()) { const G = GB.lp, g1 = G && G.got.T1 != null ? G.got.T1 : T[0].need; T[1].c.hp = 40 - GLB.dmgOf(g1, T[0].c.B); let n = 1; while (GLB.dmgOf(n, T[1].c.B) < T[1].c.hp && n < 20) n++; T[1].need = n; }
    if (gbLp3()) { const L = F.lp3, o = gbLpBow() ? L.T1b : L.T1, who = gbLpBow() ? 'Bow' : 'Watt';     // v325: T1 Mario first, then the partner's Do Nothing (the lever)
      T.splice(0, 1, Object.assign({}, T[0], { what: o.what, pre: o.pre, after: o.after, xNext: o.xNext, carryTops: o.carryTops, c: Object.assign({}, T[0].c, { H0: o.H0 }) }),
        Object.assign({}, L.cc, { what: L.cc.what.replace('Do Nothing', who + '\'s Do Nothing'), who, spec: GLB.LP3, ccMin: gbLp3Min(), ccN: GBX.LP3N, ccAim: gbLp3Aim() })); }
    return T; }
  if (k === 'huff') return [gbHuffTurn()];     // v328
  if (k === 'hw' && F.turns.length) { const T = F.turns.map(t => Object.assign({}, t, { c: t.c && Object.assign({}, t.c) })), G = GB.hw, g1 = G && G.got.T1 != null ? G.got.T1 : T[0].need;
    T[2].c.hp = 50 - GLB.dmgOf(g1, T[0].c.B); let n = 1; while (GLB.dmgOf(n, T[2].c.B) < T[2].c.hp && n < 20) n++; T[2].need = n; return T; }     // v316: T2 kills at what T1 left
  return F.turns;
}
function gbNew(k) {
  const F = GBF[k] || {}, txt = F.rays ? 'waiting for T1\'s Charge (its rays are read)' : F.chg ? 'waiting for T2\'s Charge (its rays are read)' : F.from ? 'waiting for ' + GBF[F.from].name + '\'s lock' : !(F.turns || []).length ? 'no plan' : GB_LINES_OK(k) ? 'watching… (hold the line open, then A)' : 'no line data yet: the line is not read (README v312)';
  const G = { k, st: F.from || (!F.chg && !F.rays && !(F.turns || []).length) ? 'idle' : 'watch', nChg: 0, row: { cls: 'watch', text: txt }, fr: [], last: null, lastSmall: null, down: 0,
    anchors: null, anchorT: null, anchorF: null, anchorW: null, ax: null, seg: 0, turn: 0, stretch: 0, ev0: null, evN: 0, lastEvT: null, T0: null, L: null, plan: null, rows: {}, got: {}, hpLeft: F.hp || null, job: null, msg: '' };
  if (F.from) gbFrom(G);
  return G;
}
/* v316: a fight with no line of its own (Hallway Bowser) starts from the fight before's last press: its state on the planned frame, that
 * frame's time; the first stretch relocks in [D - 60, D + D / 24 + WIDE] (the victory, the walk, the hallway scene's text in between) */
function gbFrom(G) {
  const F = GBF[G.k], P = GB[F.from]; if (!P || !P.out) return false;
  Object.assign(G, { anchors: P.out.anchors.slice(), anchorW: P.out.w ? P.out.w.slice() : null, anchorT: P.out.t, anchorF: P.out.F, ax: null, wide: true, st: 'battle', seg: 0, stretch: 0, lead: F.lead || 0, ev0: null, lastEvT: null, L: null, rate: P.rate });
  G.row = { cls: 'ok', text: 'carried from ' + GBF[F.from].name + '\'s last press (' + G.anchors.slice(0, 3).map(gbHex).join(', ') + ')' };
  G.msg = 'waiting for the battle\'s menus (the coin)'; gbLog('gbFrom', { from: F.from, anchors: G.anchors.length }); return true;
}
function gbLineData(k) { const F = GBF[k], id = F && F.line; if (!id) return null;     // v316: Jr. Troopa's line is Any%'s (shake_data.js SHK_DATA.lines.jr)
  if (F.shk) return typeof SHK_DATA !== 'undefined' && SHK_DATA.lines ? SHK_DATA.lines[id] || null : null;
  return typeof GLB_LINES !== 'undefined' ? GLB_LINES[id] || null : null; }
function GB_LINES_OK(k) { return !!gbLineData(k); }
function gbF() { if (!GB[GBR.cur]) GB[GBR.cur] = gbNew(GBR.cur); return GB[GBR.cur]; }
/* ---------- the pictures (onFrame0 -> glRouteFrame, Glitchless only) ---------- */
function glRouteFrame(t, present) {
  if (GBR.cur === 'put') {
    // the Putrid Piranhas' Spook pressed 20 s ago: the route moves on to Lava Piranha
    if (typeof GL !== 'undefined' && GL.st === 'pressed' && GL.pressT && gbNow() > GL.pressT + 20000) { gbNext('put'); return gbFrame(t, present); }
    return typeof glFrame === 'function' ? glFrame(t, present) : undefined;
  }
  return gbFrame(t, present);
}
// the next fight in story order (a fight done: its last bounce turn pressed)
function gbNext(k) { let i = GB_ORDER.indexOf(k); if (i < 0) return;
  // v316: the fights with no plan (Duplighosts, Final Bowser) are passed over; a fight carried from this one starts from its last press
  do i++; while (i < GB_ORDER.length && GB_ORDER[i] !== 'put' && !(GBF[GB_ORDER[i]].turns || []).length);
  if (i >= GB_ORDER.length) return; GBR.cur = GB_ORDER[i];
  if (GBR.cur !== 'put' && (!GB[GBR.cur] || GBF[GBR.cur].from === k)) GB[GBR.cur] = gbNew(GBR.cur); gbLog('gbRoute', { auto: true, from: k, to: GBR.cur }); gbShow(); }
let GB_LINE = {};
function gbLine(k) { const id = GBF[k] && GBF[k].line, D = gbLineData(k); if (!id || !D || typeof SHK === 'undefined') return null; return GB_LINE[id] || (GB_LINE[id] = SHK.lineOf(D)); }
function gbFrame(t, present) {
  const G = gbF(), F = GBF[G.k];
  if (F.chg) return gbFb2Frame(G, t, present);     // v317: Final Bowser phase 2 (the T2 Charge read)
  if (F.rays) return gbHuffFrame(G, t, present);     // v328: Huff N. Puff (every Charge read)
  if (F.fade && !G.S) gbFade(G, t);
  if (G.st === 'watch' || G.st === 'reading') { const L = gbLine(G.k); if (L) gbLineStep(G, t, L); }
  if (G.anchors) gbCoin(G, t);
}
/* ---------- v317: Final Bowser phase 2 - the T2 Charge read (Any%'s reader, profile fb2: the rays with the lightning) ----------
 * charge_live.js asks gbChgProf which profile to read with while the Glitchless category is on (fb2 while phase 2 waits for its T2
 * Charge, else none) and hands the lock to gbChgLock instead of Any%'s T6 tracker. The lock: every (lightning pattern, first coin)
 * within the read's tolerance, each with every phase pair behind its pattern (fb2Patterns, as fb2Lock) - states at the confirm + 61 on
 * the read's clock (frame 0 = the Charge's confirm). Then everything to the T3 menu is modelled (GLB.ccRoll with the lightning):
 * T2 - Parakarry's Shell Shot (the reticle on his target A + 19: the target A 35 or 70 frames before the release, each alike; 8 sparks on
 * the release + 9), Bowser's AI on the release + 62 (the Star Rod check, chance 0 two turns after the Peach Beam; then RandInt(80) /
 * RandInt(60), the attack he used on T1 barred), the Close Call + 52 / 62 / 55: the beep is the release. T3: the dodged turns carried
 * to the menu (+ 101 / 83 / 134) with the press spread, the Power Bounce (first hit 9 at 1 HP with the Charge, A + 45 + 27k, v 60) for
 * the count that kills with the Shell Shot after it. */
const GB2 = { HMAX: 96, HOLDS: [35, 70], N3: 900 };
function gbChgProf() {
  if (!(typeof catGl === 'function' && catGl())) return undefined;
  if (GBR.cur === 'huff') { const H = GB.huff; return H && H.st !== 'done' && H.nChg < gbHuffTurn().chgN && typeof CHG_PROF !== 'undefined' && CHG_PROF.huff ? CHG_PROF.huff : null; }     // v328
  const G = GB.fb2; return GBR.cur === 'fb2' && G && !G.H && typeof CHG_PROF !== 'undefined' ? CHG_PROF.fb2 : null;
}
/* ---------- v328: Huff N. Puff - every Charge's rays read (charge_live.js profile huff), the menus' coin relocked from the latest lock ----------
 * A Charge's lock (gbHuffLock: the read's seed and its first-coin frames q, each weighed by the menu's coin when chgQBack had one) gives the
 * state on the Charge's frame 60 (GLB.chgAfter: the rays' own draws, the coin, the step); the stretches after it relock in gbWin's window
 * from there to Mario's bounce menu after the route's last Charge (T.chgN; the reader stops after it): the draws Huff's turns made (gbHuffX),
 * and a Charge whose read did not lock (gbHuffNoLock) adds its rays' draws (the window goes on from the last lock). */
function gbHuffTrig(t3) {
  const G = GB.huff; if (!G || GBR.cur !== 'huff') return;
  G.nChg++; G.chgT = t3; G.wheelN = 0; G.wheelOff = null; G.bounceT = null; G.ev0 = null; G.evN = 0; G.L = null; G.S = null;     // (the wheel's count starts again after each Charge)
  G.row = { cls: 'read', text: 'T' + G.nChg + '\'s Charge seen: reading its rays…' }; gbLog('gbHuffCharge', { n: G.nChg, anchored: !!G.anchors }); gbShow(true);
}
function gbHuffLock(seed, qs, qw, f0t) {
  const G = GB.huff; if (!G || GBR.cur !== 'huff') return;
  const S = new Map(); for (const q of qs) { const o = GLB.chgAfter(seed, q, GB_HUFF.F60), w = qw ? Math.max(0.05, qw[q] || 0) : 1; S.set(o.s, (S.get(o.s) || 0) + w); }
  const A = [...S.entries()].sort((a, b) => b[1] - a[1]), z = A.reduce((a, x) => a + x[1], 0);
  G.rate = G.rate || gbRate();
  Object.assign(G, { anchors: A.map(x => x[0]), anchorW: A.length > 1 ? A.map(x => x[1] / z) : null, anchorPh: null, anchorT: f0t + GB_HUFF.F60 * FRAME, anchorF: f0t + GB_HUFF.F60 * FRAME + GBX.LAT * G.rate,
    ax: [0, 0], axFresh: false, seg: 0, stretch: 0, lead: 0, ev0: null, lastEvT: null, evN: 0, L: null, S: null, st: 'battle', turn: 0, lockN: G.nChg, lockT: gbNow(), ev0K: null });
  G.row = { cls: 'ok', text: 'T' + G.nChg + '\'s Charge read ✓ (' + gbHex(seed) + ', q ' + qs.join('/') + ')' };
  G.msg = G.nChg >= gbHuffTurn().chgN ? 'last Charge read: the bounce menu relocks from it' : 'Charge read: the next Charge reads again (the menus relock in between)';
  gbLog('gbHuffLock', { n: G.nChg, seed: gbHex(seed), qs, anchors: G.anchors.length }); gbShow();
}
function gbHuffNoLock(why) {
  const G = GB.huff; if (!G || GBR.cur !== 'huff') return;
  G.row = { cls: G.anchors ? 'read' : 'bad', text: 'T' + G.nChg + '\'s Charge not read (' + (why || '?') + ')' + (G.anchors ? ': the window goes on from T' + G.lockN + '\'s lock' : ': no lock yet') };
  gbLog('gbHuffNoLock', { n: G.nChg, why: why || null, anchored: !!G.anchors }); gbShow();
}
/* The coin shows through Huff's turns too (the status bar stays up: the clip's spin starts run on through the partner's menus and his
 * attacks, the only gaps are the Charges'): no stretch ends where his turn starts, and his draws land at frames the page cannot see. The
 * bounce menu is found by the battle menu's wheel instead (its dark blue in the bottom-left corner, 320-space x 12..46, y 199..220: luma
 * ~73, B - R +32 on the clip; the cloud floor there reads 157-240, B - R -70 .. -158): after the last Charge, the partner's menu shows
 * the wheel, his turn none (2.5 s+), Mario's menu shows it again - the bounce stretch is the starts from then on (gbHuffCoin) */
const GBH_WHEEL = [12, 199, 46, 220], GBH_GAP = 2500;
function gbHuffWheel(G, t) {
  if (typeof sample !== 'function' || typeof chgArenaBox !== 'function') return;
  const g = sample(chgArenaBox(GBH_WHEEL), 11, 7); if (!g) return; let r = 0, gr = 0, b = 0; const n = g.length / 4;
  for (let i = 0; i < g.length; i += 4) { r += g[i]; gr += g[i + 1]; b += g[i + 2]; } r /= n; gr /= n; b /= n;
  const L = 0.299 * r + 0.587 * gr + 0.114 * b, on = L < 105 && b - r > 10;
  if (on && !G.wheel) { if (G.nChg >= gbHuffTurn().chgN && G.chgT != null && t > G.chgT && (G.wheelOff == null || t - G.wheelOff >= GBH_GAP || G.wheelN == null)) { G.wheelN = (G.wheelN || 0) + 1;
      if (G.wheelN === 2 && G.bounceT == null) { G.bounceT = t; gbLog('gbHuffMenu', { n: G.nChg, at: Math.round(t), offMs: G.wheelOff == null ? null : Math.round(t - G.wheelOff) }); } } }
  if (!on && G.wheel) G.wheelOff = t;
  G.wheel = on;
}
// the bounce stretch: the starts from Mario's menu on (the wheel), relocked in gbWin's window from the latest lock: the draws Huff's turns made
// since it (GB_HUFF.turnX), and the rays of every Charge after it that did not lock
function gbHuffX(G) { let x0 = 0, x1 = 0; for (let j = G.lockN; j <= G.nChg; j++) { const X = GB_HUFF.turnX[j] || [8, 139]; x0 += X[0]; x1 += X[1]; if (j > G.lockN) { x0 += GB_HUFF.rayX[0]; x1 += GB_HUFF.rayX[1]; } } return [x0, x1]; }
function gbHuffCoin(G, t) {
  if (typeof CPH === 'undefined' || G.st === 'done' || G.bounceT == null || !G.anchors) return;
  if (G.plan && gbNow() > G.plan.tPress) { gbTick(G); return; }
  const evs = CPH.ev.filter(e => e.t > Math.max(G.anchorT, G.bounceT - 200) && e.draw != null); if (!evs.length || evs.length === G.evN) return; G.evN = evs.length;
  if (G.ev0 == null || G.ev0K !== G.lockN) { G.ev0 = evs[0].t; G.T0 = evs[0].t; G.ev0K = G.lockN; G.L = null; G.S = null; G.stretch = 2; G.seg = 1; G.ax = gbHuffX(G); G.axFresh = false;
    gbLog('gbStretch', { turn: gbTurn(G) && gbTurn(G).id, stretch: 2, bounce: gbIsBounce(G), ax: G.ax, lock: G.lockN }); }
  const E = evs.filter(e => e.t >= G.ev0).map(e => ({ f: (e.t - G.T0) / G.rate - GBX.LAT, d: e.draw, c: e.c == null ? 0.9 : e.c, t: e.t }));
  if (E.filter(e => e.d === true).length < GBX.MIN_STARTS) { gbShow(true); return; }
  G.lastE = E[E.length - 1]; gbRelock(G, E);
}
function gbHuffFrame(G, t, present) {
  const prof = gbChgProf();
  if (prof && typeof CHG !== 'undefined' && typeof chgFrame === 'function') {
    // a finished read (locked / no lock) waits for the next Charge once Mario's next menu has shown 1 s (the reader stays on its result otherwise)
    if (['locked', 'nolock', 'failed'].includes(CHG.state)) { if (present) { if (G.presT == null) G.presT = t; if (t - G.presT > 1000 && typeof chgReset === 'function') { chgReset(); gbLog('gbHuffRearm', { n: G.nChg }); } } else G.presT = null; }
    else G.presT = null;
    chgFrame(t, present);
  }
  gbHuffWheel(G, t);
  if (G.anchors) gbHuffCoin(G, t);
  if (typeof V !== 'undefined' && V.frames % 30 === 0) gbShow(true);
}
function gbFb2Hp() { const el = gbEl('gb-fb2hp'), v = el ? parseInt(el.value, 10) : NaN, P = GB.fb1;
  if (P && P.got && P.got.T1 != null && P.got.T2 != null) return 99 - GLB.dmgOf(P.got.T1, 6) - GLB.dmgOf(P.got.T2, 6) - 8;     // phase 1's bounces and two Shell Shots
  return v >= 30 && v <= 99 ? v : 51; }
function gbFb2T1() { return gbOpt('gb-fb2t1', 'tot-gb-fb2t1', 'fire'); }
function gbFb2Spec(menu) { const a = gbFb2T1();
  return { AI: 62, starrod: true, srChance: 0, T: { slam: 52, claw: 62, fire: 55 }, slamOk: a !== 'slam', clawOk: a !== 'claw', ev: [[19, 58, 1, 'hold'], [9, 359, 8]], holds: GB2.HOLDS, menu: menu ? { slam: 101, claw: 83, fire: 134 } : undefined }; }
// the read's clock: frame k (from the Charge's confirm) <-> time (Any%'s fb2Pic / fb2PressT when the reader ran; G.c0 otherwise: tests)
function gbK(G, t) { return typeof fb2Pic === 'function' && typeof CHG !== 'undefined' && CHG.trig && G.c0 == null ? fb2Pic(t) : (t - G.c0) / G.rate; }
function gbKT(G, k) { return typeof fb2PressT === 'function' && typeof CHG !== 'undefined' && CHG.trig && G.c0 == null ? fb2PressT(k) : G.c0 + (k - 0.5) * G.rate; }
/* v325: the earliest press / frame a new or moved plan may take: its first beep TL_LEAD_MS (page_template.html) after it shows; a plan on
 * screen is kept once it is inside that (gbPlan / gbCcPlan: the keep guard is the same reach, so a kept plan is never pushed off its frame) */
function gbReach(now, shown) { return typeof earliestPressShow === 'function' ? earliestPressShow(now, !!shown) : typeof earliestPress === 'function' ? earliestPress(now) : now + 1800; }
function gbGuard(now) { return typeof earliestPressShow === 'function' ? earliestPressShow(now, false) : now + 1500; }     // (no page: v324's 1.5 s, as the harness)
function gbEF(t0, rate, now) { return typeof earliestFrameShow === 'function' ? earliestFrameShow(t0, rate, now, false) : typeof earliestFrame === 'function' ? earliestFrame(t0, rate, now) : Math.ceil((now + 2000 - t0) / rate); }
function gbKFirst(G, now) { let k = Math.ceil(gbK(G, now)); const e = gbReach(now, G.plan && G.plan.tPress > now); for (let i = 0; i < 900 && gbKT(G, k) < e; i++) k++; return k; }
function gbChgLock(res) {
  const G = GB.fb2; if (!G || typeof fb2Patterns !== 'function') return false;
  const hy = res && res.fb2 && res.fb2.hyps; if (!hy || !hy.pairs || !hy.pairs.length) { G.row = { cls: 'bad', text: 'the Charge read gave no state' }; gbShow(); return true; }
  const P = fb2Patterns(5), seen = new Set(), H = [];
  for (const [p, q, sc, s48, nc48] of hy.pairs) for (const ph of P.list[p].ph) {
    const key = s48 + ':' + nc48 + ':' + ph; if (seen.has(key)) continue; seen.add(key);
    H.push({ s: s48 >>> 0, nc: nc48 + 13 - 61, ph: [(ph[0] + 61) % 130, (ph[1] + 61) % 220], w: (ph[0] - ph[1]) % 10 === 0 ? 1 : 0.5 });
  }
  return gbFb2Set(G, H, gbNow());
}
// the hypotheses (states at the confirm + 61, weights) -> the T2 plan; capped at HMAX (an even sample of a bigger set)
function gbChgNoLock(why) { const G = GB.fb2; if (!G) return; G.row = { cls: 'bad', text: 'the Charge read did not lock (' + (why || '?') + '): T2 / T3 blind' }; gbLog('gbFb2NoLock', { why: why || null }); gbShow(); }
function gbFb2Set(G, H, now) {
  const z0 = H.reduce((a, h) => a + h.w, 0); H.forEach(h => { h.w /= z0; });
  let S = H.length > GB2.HMAX ? H.filter((h, i) => i % Math.ceil(H.length / GB2.HMAX) === 0) : H.slice(); const z = S.reduce((a, h) => a + h.w, 0); S = S.map(h => Object.assign({}, h, { w: h.w / z }));
  Object.assign(G, { H: S, Hall: H, nH: H.length, st: 'battle', turn: 0, plan: null, rate: G.rate || gbRate(), lockT: now, nE: 0 });
  G.row = { cls: 'ok', text: 'Charge read ✓ (' + H.length + ' states with the lightning)' }; gbLog('gbFb2Lock', { hyps: H.length, kept: S.length });
  gbFb2Plan(G, now); return true;
}
function gbFb2Plan(G, now) {
  const T = gbTurns('fb2')[G.turn]; if (!T || !G.H) return;
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], k0 = gbKFirst(G, now), t1 = gbNow();
  let P;
  if (T.cc) { const from = Math.max(k0, 154 + 130); P = GLB.ccPlan(G.H, 0, gbFb2Spec(false), from - 61, GBX.CCN, PD, gbAim()); P.A += 61; P.cc = true;
    if (P.p < GBX.CCMIN && now - G.lockT < GBX.CCWAIT) { if (G.plan && typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless phase 2: unsure' }); G.plan = null; G.ccWait = { p: P.p }; gbLog('gbCcWait', { fight: 'fb2', p: +P.p.toFixed(3) }); return gbShow(true); } }
  else {
    const hp = gbFb2Hp() - 8, need = (() => { let n = 1; while (GLB.dmgOf(n, 9) + 4 < hp && n < 20) n++; return n; })(), g = Math.max(...G.H.map(h => h.at));
    const S = G.H.map(h => Object.assign(GLB.idle(h, g - h.at), { w: h.w })), from = Math.max(k0, g + 1), c = Object.assign({}, T.c, { hp });
    const Tb = GLB.table(S, g, from, GB2.N3, c), C = GLB.chances(S, Tb, need, PD); P = GLB.plan(C, from, from, gbAim()); if (!P) return; P.need = need; P.hp = hp;
  }
  P.tPress = gbKT(G, P.A); P.turn = T.id; G.plan = P;
  gbLog('gbPlan', { fight: 'fb2', turn: T.id, cc: !!P.cc, A: P.A, p: +P.p.toFixed(3), aimed: P.aimed, need: P.need, hp: P.hp, states: G.H.length, ms: Math.round(gbNow() - t1) });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless phase 2 plan' });
  P.beeped = typeof playBeeps === 'function' ? !!playBeeps(P.tPress) : false; gbShow();
}
// after the T2 release: every state x the press spread carried through Bowser's turn (a dodge only) to the T3 menu
function gbFb2Next(G) {
  const P = G.plan, PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], C = [], sp = gbFb2Spec(true);
  for (const h of G.H) for (const [e, q] of PD) for (const hold of GB2.HOLDS) {
    const r = GLB.ccRoll(h, -1e9, null, P.A + e - 61, Object.assign({}, sp, { holds: undefined, ev: sp.ev.map(x => (x[3] === 'hold' ? [x[0] - hold, x[1], x[2]] : x)) }));
    if (r && r.f != null) C.push({ s: r.s, nc: r.nc, ph: r.ph, at: 61 + r.f, w: h.w * q / GB2.HOLDS.length });
  }
  G.rows.T2 = { cls: 'ok', text: 'pressed: Close Call beep, ' + Math.round(100 * P.p) + '%' };
  const z = C.reduce((a, c) => a + c.w, 0); gbLog('gbPressed', { fight: 'fb2', turn: 'T2', A: P.A, p: +P.p.toFixed(3), carried: C.length, dodge: +z.toFixed(3) });
  if (!C.length) { G.st = 'done'; G.msg = 'no state dodges at the planned frame'; return gbShow(); }
  // merged by the state and its frame
  const m = new Map(); for (const c of C) { const k = c.s + ':' + c.nc + ':' + c.at + ':' + c.ph; const o = m.get(k); if (o) o.w += c.w; else m.set(k, Object.assign({}, c)); }
  const Hall = [...m.values()].sort((a, b) => b.w - a.w), z1 = Hall.reduce((a, c) => a + c.w, 0); Hall.forEach(c => { c.w /= z1; });
  const H = Hall.slice(0, GB2.HMAX).map(c => Object.assign({}, c)), zz = H.reduce((a, c) => a + c.w, 0); H.forEach(c => { c.w /= zz; });
  G.H = H; G.Hall = Hall; G.nE = 0; G.turn = 1; G.plan = null; gbFb2Plan(G, gbNow());
}
/* the read leaves every lightning phase pair behind its bolt pattern (hundreds); they part as the coin draws on (a bolt moves the
 * stream): Parakarry's menu's spin starts weigh them all, on the read's clock with one offset for all (the best of -10..+10 frames:
 * the picture's lag against the read's), and the plan takes the heaviest HMAX */
function gbFb2Weigh(G) {
  if (typeof CPH === 'undefined' || G.turn > 1) return false;
  // T2: Parakarry's menu (the states at + 61); T3: Mario's T3 menu (the carried states, each at its own menu frame)
  const fMin = G.turn === 0 ? 150 : Math.min(...G.Hall.map(h => h.at)) - 2, at = h => (G.turn === 0 ? 61 : h.at);
  const E0 = CPH.ev.filter(e => e.t > G.lockT - 3000 && e.draw != null).map(e => ({ f: gbK(G, e.t), d: e.draw, c: e.c == null ? 0.9 : e.c })).filter(e => e.f > fMin);
  if (E0.length === G.nE || E0.filter(e => e.d === true).length < 2) return false; G.nE = E0.length;
  const H = G.Hall, lastF = E0[E0.length - 1].f, D = H.map(h => GLB.coinDraws(h, Math.max(0, Math.ceil(lastF - at(h)) + 20)).map(f => f + at(h)));
  let best = null;
  for (let off = -10; off <= 10; off++) { const E = E0.map(e => ({ f: e.f - off, d: e.d, c: e.c })), lw = D.map((d, i) => Math.log(H[i].w) + GLB.coinLog(d, E, 1.5, GBX.SD)), m = Math.max(...lw);
    const tot = m + Math.log(lw.reduce((a, x) => a + Math.exp(x - m), 0)); if (!best || tot > best.tot) best = { off, lw, tot, m }; }
  const W = best.lw.map(x => Math.exp(x - best.m)), z = W.reduce((a, x) => a + x, 0), idx = H.map((h, i) => i).sort((a, b) => W[b] - W[a]).slice(0, GB2.HMAX), zz = idx.reduce((a, i) => a + W[i], 0);
  G.H = idx.map(i => Object.assign({}, H[i], { w: W[i] / zz })); G.off = best.off; G.topW = W[idx[0]] / z;
  gbLog('gbFb2Weigh', { starts: E0.length, off: best.off, top: +G.topW.toFixed(3), kept: G.H.length, mass: +(zz / z).toFixed(3) }); return true;
}
function gbFb2Frame(G, t, present) {
  if (!G.H) { if (typeof chgFrame === 'function' && gbChgProf()) chgFrame(t, present); if (typeof V !== 'undefined' && V.frames % 30 === 0) gbShow(true); return; }
  if (G.turn <= 1 && (!G.plan || G.plan.tPress - gbNow() > 1500) && gbFb2Weigh(G)) gbFb2Plan(G, gbNow());
  const P = G.plan; if (!P) return;
  if (gbNow() > P.tPress + 2500) { if (P.cc && G.turn === 0) return gbFb2Next(G); if (!P.cc && G.turn === 1) { G.rows.T3 = { cls: 'ok', text: 'pressed: ×' + P.need + ' needed (' + P.hp + ' HP left before it), ' + Math.round(100 * P.p) + '%' }; gbLog('gbPressed', { fight: 'fb2', turn: 'T3', A: P.A, need: P.need, p: +P.p.toFixed(3) }); G.plan = null; G.turn = 2; G.st = 'done'; return gbShow(); } }
  else if (P.tPress < gbNow() + 1500 && !P.beeped) { /* too late to beep: keep (the runner presses by the shown time) */ }
  if (typeof V !== 'undefined' && V.frames % 10 === 0) gbShow(true);
}
/* v317: the battle's fade-in (as Any%'s fb14FadeWatch): 20+ dark pictures of the game area, then one brighter than 3.2 - the last such
 * edge before the fight's first lock is its load (gbPhs) */
function gbFade(G, t) {
  if (typeof sample !== 'function' || typeof chgGame !== 'function') return;
  const g = sample(chgGame(), 32, 24); if (!g) return; let m = 0; for (let i = 0; i < g.length; i += 4) m += 0.299 * g[i] + 0.587 * g[i + 1] + 0.114 * g[i + 2]; m /= 768;
  if (m < 2.5) { G.fdark = (G.fdark || 0) + 1; return; }
  if (m > 3.2 && (G.fdark || 0) >= 20) { G.fadeT = t; gbLog('gbFade', { at: Math.round(t), dark: G.fdark, m: +m.toFixed(1) }); }
  G.fdark = 0;
}
/* 1. the line: the watcher starts on a picture of the line (its template, most glyphs present), reads every changed picture while the
 * line shows, and searches once it is gone 3 pictures (or 240 read) */
function gbLook(L, g) { const det = SHK.detect(L, g); if (det.score < 0.3) return { det }; const pres = SHK.presence(L, g, det, 6), np = pres.sc.filter(v => v >= 0.6).length; return { det, pres, np }; }
/* v323 (console 12-19, Big Lantern Ghost twice, General Guy: the runner held B, so the box printed in a few frames, showed whole for one or
 * two game frames and closed: the read took the 1-2 whole pictures only and no seed fit; emulator renders held the box open): the watcher
 * keeps a ring of the line's recent pictures (any with 3+ glyphs: the printing ones), a read starts as before on a whole picture and takes
 * the ring's last 1.5 s with it, then every picture with 3+ glyphs (the closing ones too) until 3 without. A held box (8+ whole pictures)
 * is read as v312-v316 (every glyph drawn every picture); else as a B-held print (SHK.plan's own glyph lists: the drawn glyphs 0..k, as
 * Any%'s B-held lines; 'skip' - from the first glyph seen - if 'draw' fits no seed). */
const GB_RING = { N: 40, MS: 1500, MINP: 3, START: 0.8, SCORE: 0.5 };
/* v323 (Crystal King 12-19, mashed through page 3: the best picture 39/42 glyphs at 0.62 - the v312 gate 38/42 at 0.6 missed it live):
 * a read starts on 80 % of the glyphs at 0.5, and a line that printed (70 %+ of its glyphs in the ring) and closed without passing the
 * gate is read from the ring when it closes. */
function gbLineStep(G, t, L) {
  if (G.st === 'watch') {
    const gs = typeof shkSmall === 'function' ? shkSmall(L) : null; if (!gs) return; if (!shkChanged(gs, G.lastSmall)) return; G.lastSmall = gs;
    const closed = () => { const R = (G.ring || []).filter(x => t - x.t <= GB_RING.MS); if (R.length < 3 || t - R[R.length - 1].t > 400 || Math.max(...R.map(x => x.np)) < Math.ceil(0.7 * L.n)) return false;
      G.st = 'reading'; G.t0 = R[R.length - 1].t; G.rate = gbRate(); G.fr = R.map(x => ({ t: x.t, g: x.g, off: x.off, pres: x.pres })); G.ring = [];
      gbLog('gbSeen', { closed: true, glyphs: Math.max(...R.map(x => x.np)), of: L.n, ring: G.fr.length }); gbAnalyse(G, L, 'gone'); return true; };
    if (SHK.detectSmall(L, gs) < 0.25) { closed(); return; }
    const g = shkGray(L); if (!g) return; const r = gbLook(L, g);
    if (r.pres && r.np >= GB_RING.MINP) { G.ring = (G.ring || []).filter(x => t - x.t <= GB_RING.MS); G.ring.push({ t, g, off: r.det, pres: r.pres, np: r.np }); if (G.ring.length > GB_RING.N) G.ring.shift(); }
    else { closed(); return; }
    if (r.np < Math.max(3, Math.ceil(GB_RING.START * L.n)) || r.det.score < GB_RING.SCORE) return;
    G.st = 'reading'; G.t0 = t; G.rate = gbRate(); G.down = 0; G.last = g; G.fr = (G.ring || []).filter(x => t - x.t <= GB_RING.MS).map(x => ({ t: x.t, g: x.g, off: x.off, pres: x.pres })); G.ring = [];
    G.row = { cls: 'read', text: 'reading…' }; gbLog('gbSeen', { score: +r.det.score.toFixed(3), glyphs: r.np, of: L.n, ring: G.fr.length - 1 }); gbShow(); return;
  }
  const g = shkGray(L); if (!g) return;
  if (!shkChanged(g, G.last)) { if (G.miss && ++G.down >= 3) gbAnalyse(G, L, 'gone'); return; }     // the same picture again: a gone line stays gone
  G.last = g;
  const r = gbLook(L, g);
  if (r.pres && r.np >= GB_RING.MINP && r.det.score >= 0.3) { G.fr.push({ t, g, off: r.det, pres: r.pres }); G.down = 0; G.miss = false; G.lastT = t; G.row = { cls: 'read', text: 'box open: ' + G.fr.length + ' pictures read' }; if (G.fr.length >= 240) gbAnalyse(G, L, 'held'); else gbShow(true); return; }
  G.miss = true; if (++G.down >= 3) gbAnalyse(G, L, 'gone');
}
/* v323 (console 12-19: the game drops frames while a text box is up - one game frame shows on 2-4 captures, read a little differently, so
 * the pictures' times mislabel the frames and the duplicates slip through SHK.plan's exact test; emulator renders had one picture a frame):
 * consecutive pictures whose absolute shake bits agree (90 %+ of the bits both read) are one game frame (the one with more bits read is
 * kept), the rest are one game frame apart (the solve's wide pass still takes a label off by one). The overlay seed on the runner's
 * clips (a debug readout under the game) confirmed it: every picture's bits were right, only the frame count between them was wrong. */
function gbDedup(P) {
  const ref = P.chain[P.ref], out = [], bits = z => z.abs.reduce((s, q) => s + (q ? (q[0] != null) + (q[1] != null) : 0), 0);
  for (const c of P.chain) {
    const p = out[out.length - 1];
    if (p) { let n = 0, d = 0; const m = Math.min(p.abs.length, c.abs.length);
      for (let k = 0; k < m; k++) for (let a = 0; a < 2; a++) { const x = p.abs[k] && p.abs[k][a], y = c.abs[k] && c.abs[k][a]; if (x != null && y != null) { n++; if (x !== y) d++; } }
      if (n >= 8 && d <= Math.floor(0.1 * n)) { if (bits(c) > bits(p) || c === ref) out[out.length - 1] = c; continue; } }
    out.push(c);
  }
  out.forEach((c, i) => { c.f = i; }); P.chain = out; const r = out.indexOf(ref); P.ref = r >= 0 ? r : 0;
  const cs = SHK.anchorCons(out); P.cons = cs; P.A = cs.A; P.nAbs = cs.nAbs; return P;
}
/* the reads a line's pictures get, in order, until one gives 1-4 seeds: whole pictures as one held box (every glyph drawn), the printing
 * pictures too (B held: the drawn glyphs 0..k, then from the first one seen), each with the frames merged (gbDedup); last v316's own
 * read (the pictures' times as the frame labels) -> [{ name, P, fr }] */
function gbReadPlans(L, all, rate) {
  const np = x => x.pres.sc.filter(v => v >= 0.6).length, whole = all.filter(x => x.pres && np(x) === L.n), part = all.filter(x => x.pres && np(x) >= GB_RING.MINP), out = [];
  const lab = fr => { const t0 = fr.length ? fr[0].t : 0; return fr.map(x => Object.assign({}, x, { f: Math.round((x.t - t0) / rate) })); };
  const mk = (name, fr0, clip, held, dedup) => { const fr = lab(fr0), P = SHK.plan(L, fr, { clip, rate });
    if (P.chain && held) P.chain.forEach(c => { c.list = Array.from({ length: L.n }, (_, k) => k); });
    if (P.chain && dedup) gbDedup(P); else if (P.chain) { const c = SHK.anchorCons(P.chain); P.cons = c; P.A = c.A; P.nAbs = c.nAbs; }
    out.push({ name, P, fr, held }); };
  if (whole.length >= 3) mk('whole', whole, 'draw', true, true);
  if (part.length > whole.length) { mk('print', part, 'draw', false, true); mk('print skip', part, 'skip', false, true); }
  if (whole.length >= 2) mk('whole by time', whole, 'draw', true, false);
  return out;
}
function gbAnalyse(G, L, why) {
  G.st = 'search'; if (why !== 'next') { G.plans = gbReadPlans(L, G.fr, G.rate); G.pi = 0; }
  while (G.pi < G.plans.length && !(G.plans[G.pi].P.chain && G.plans[G.pi].P.chain.length >= 2)) G.pi++;
  const R = G.plans[G.pi]; if (!R) { gbLog('gbFrames', { why, pictures: G.fr.length, reads: G.plans.map(x => x.name + ' ' + (x.P.chain ? x.P.chain.length : 0)) }); return gbFail(G, 'too few pictures', true); }
  const P = R.P; G.held = R.held; G.frUsed = R.fr;
  gbLog('gbFrames', { why, read: R.name, pictures: G.fr.length, used: R.fr.length, chain: P.chain.length, nAbs: P.nAbs || 0 });
  G.P = P; G.pairs = P.nAbs < 24 ? gbPairs(P.chain) : null; G.try = 0;
  if (G.pairs && !G.pairs.length) { G.pi++; return gbAnalyse(G, L, 'next'); }
  gbSearch(G, L);
}
function gbPairs(C) { return GLB.linePairs(SHK, C); }     // a short line: a two-frame anchor (gl_bounce.js linePairs)
function gbSearch(G, L) {
  const P = G.P; if (G.pairs) { const c = G.pairs[G.try]; P.cons = c; P.A = c.A; P.nAbs = c.nAbs; }
  G.row = { cls: 'read', text: 'searching the seed…' }; gbShow();
  const t1 = gbNow(), J = typeof SHKSEARCH !== 'undefined' ? SHKSEARCH.run(SHK_WASM.length > 100 ? SHK_WASM : (window.__shkWasm || ''), P.cons, { cap: 200000 }) : null;
  if (!J) return gbFail(G, 'no worker / kernel for the search');
  G.job = J;
  J.done.then(hits => { if (G.job === J) G.job = null; if (hits == null || G.st !== 'search') return; gbSolved(G, L, P, hits, t1); });
}
function gbSolved(G, L, P, hits, t1) {
  const R = SHK.solve(hits, P, 1, 2, 4, L.n), sols = R.sols;
  gbLog('gbSearch', { hits: hits.length, seeds: sols.length, pass: R.pass, pair: G.pairs ? G.try : null, first: sols.slice(0, 4).map(s => gbHex(s.s[0])), ms: Math.round(gbNow() - t1) });
  if (!sols.length && G.pairs && ++G.try < G.pairs.length) return gbSearch(G, L);
  if ((!sols.length || sols.length > 4) && G.plans && G.pi + 1 < G.plans.length) { G.pi++; return gbAnalyse(G, L, 'next'); }     // v323: the next read
  if (!sols.length) return gbFail(G, 'no seed fits the pictures read');
  if (sols.length > 4) return gbFail(G, sols.length + ' seeds fit (too few pictures)');
  // the anchor: each seed's block start on the last chain frame (the stream's position at that picture); the time: that picture's
  const C = P.chain, j = C.length - 1, FU = G.frUsed || G.fr, tj = FU[C[j].j] ? FU[C[j].j].t : G.lastT;
  // v324 (Lava Piranha 12-19, the overlay on lp2 / lp3: the first menu sits 180-220 draws past the line's frames + 1 a frame, but the
  // relock scanned [0, 20000] x 5 phases against the 3-8 starts a console menu gives: top 0.3 %): a fight with a measured line -> first
  // menu window (F.lineX) relocks its first stretch there (the formula of gbWin, D from the anchor picture's time); later stretches as before
  const LX = GBF[G.k].lineX;
  G.anchors = sols.map(s => s.s[j] >>> 0); G.anchorT = tj; G.anchorF = LX ? tj : null; G.anchorW = null; G.ax = LX ? LX.slice() : null; G.axFresh = false; G.seg = 0; G.st = 'battle'; G.turn = 0; G.stretch = 0; G.lead = GBF[G.k].lead || 0; G.ev0 = null; G.lastEvT = null; G.L = null;
  G.row = { cls: 'ok', text: 'read ✓ (' + G.anchors.map(gbHex).join(', ') + ')' };
  G.msg = 'line read: waiting for the battle\'s menus (the coin)'; gbShow();
}
function gbFail(G, why, again) { gbLog('gbFallback', { why }); G.plans = null; G.ring = []; G.st = again ? 'watch' : 'failed'; G.row = { cls: again ? 'watch' : 'bad', text: again ? 'watching… (' + why + ')' : 'not read (' + why + ')' }; G.fr = []; G.lastSmall = null; gbShow(); }
/* 2. the coin's spin starts: a stretch is the run of starts with no gap of STRETCH_GAP ms (the status bar hides between menus) */
function gbCoin(G, t) {
  if (typeof CPH === 'undefined' || G.st === 'done') return;
  if (!G.rate) G.rate = gbRate();     // (an anchor set without a line read: a row click after a reload)
  const evs = CPH.ev.filter(e => e.t > G.anchorT && e.draw != null);
  if (evs.length === G.evN || (G.plan && gbNow() > G.plan.tPress)) { gbTick(G); return; } G.evN = evs.length;     // v316: after a press only the tick (no relock of the next menu on the old turn)
  const last = evs[evs.length - 1];
  if (G.lastEvT == null || last.t - G.lastEvT > GBX.STRETCH_GAP) {     // a new stretch: the starts since the gap
    let i = evs.length - 1; while (i > 0 && evs[i].t - evs[i - 1].t <= GBX.STRETCH_GAP) i--;
    if (G.ev0 == null || evs[i].t !== G.ev0) {
      // the stretch before locked (90 %+): the anchor moves to its state at its last start (the stream's place then), so the next relock's window starts there
      const F = GBF[G.k], fa = G.lastE ? Math.floor(G.lastE.f) : 0;
      if (G.L && G.S && G.S[0] && G.S[0].w >= 0.9 && G.lastE) { const q = GLB.idle(G.S[0], Math.max(0, fa - G.L.g0)); G.anchors = [q.s]; G.anchorPh = q.ph ? [q.ph] : null; G.anchorW = null; G.anchorT = G.lastE.t; G.anchorF = G.T0 + (fa + GBX.LAT) * G.rate; G.ax = [0, 0]; G.axFresh = false; gbLog('gbCarry', { from: G.stretch, w: +G.S[0].w.toFixed(3) }); }
      else if (F.xs && G.L && G.S && G.S.length && G.lastE) {     // v316: short of 90 %: the states carried (each its weight), if they hold 50 %+
        const top = GLB.merge(G.L.states).slice(0, F.kind === 'bolts' ? GBX.CARRYB : GBX.CARRYN), z = top.reduce((a, x) => a + x.w, 0);     // (v317: the lightning's 3 phases a state: fewer)
        if (z >= 0.5) { const qs = top.map(x => GLB.idle(x, Math.max(0, fa - G.L.g0))); G.anchors = qs.map(q => q.s); G.anchorPh = F.kind === 'bolts' ? qs.map(q => q.ph) : null; G.anchorW = top.map(x => x.w / z); G.anchorT = G.lastE.t; G.anchorF = G.T0 + (fa + GBX.LAT) * G.rate; G.ax = [0, 0]; G.axFresh = false; gbLog('gbCarry', { from: G.stretch, top: top.length, w: +z.toFixed(3) }); }
      }
      G.seg = (G.seg || 0) + 1;
      if (G.axFresh) G.axFresh = false; else { const x = F.xs && F.xs[G.seg]; G.ax = G.ax && x ? [G.ax[0] + x[0], G.ax[1] + x[1]] : null; }
      G.ev0 = evs[i].t; if (G.lead > 0) G.lead--; else G.stretch++; G.L = null; G.S = null; G.plan = null; G.T0 = evs[i].t; gbLog('gbStretch', { turn: gbTurn(G) && gbTurn(G).id, stretch: G.stretch, lead: G.lead, bounce: gbIsBounce(G) }); }
  }
  G.lastEvT = last.t;
  const E = evs.filter(e => e.t >= G.ev0).map(e => ({ f: (e.t - G.T0) / G.rate - GBX.LAT, d: e.draw, c: e.c == null ? 0.9 : e.c, t: e.t }));
  if (E.filter(e => e.d === true).length < GBX.MIN_STARTS) { gbShow(true); return; }
  G.lastE = E[E.length - 1];
  gbRelock(G, E);     // every stretch relocks (a lead stretch too: its lock carries the anchor); only the bounce stretch plans
}
const gbTurn = G => gbTurns(G.k)[G.turn] || null;
/* the crystal bits' relock (57 bit sets a candidate) in slices of 400 draws (a slice ~0.3 s), the pools merged, then every start */
function gbRelockSliced(G, E, kind, W) {
  if (G.slicing) return; G.slicing = true; const a = G.anchors[0], pool = [], t1 = gbNow(); let lo = 0, g0 = null, n = 0;
  const step = () => {
    if (G.st === 'failed') { G.slicing = false; return; }
    const R = GLB.relock(a, lo, Math.min(W, lo + 399), E, kind, { keep: 400, sd: GBX.SD }); if (R) { pool.push(...R.pool); g0 = R.g0; n += R.n; }
    lo += 400; if (lo <= W) { G.msg = 'the crystal bits are out: relocking with them (' + Math.round(100 * lo / W) + '%)'; gbShow(true); setTimeout(step, 0); return; }
    G.slicing = false; if (!pool.length) return;
    G.L = Object.assign(GLB.rescore({ pool, g0, n }, E, { keep: 400, sd: GBX.SD }), { anchor: a, kind, n }); G.msg = '';
    gbLog('gbRelock', { turn: gbTurn(G) && gbTurn(G).id, kind, sliced: true, cands: n, pool: pool.length, ms: Math.round(gbNow() - t1) });
    G.S = GLB.merge(G.L.states).slice(0, GBX.KEEP); if (gbIsBounce(G)) gbPlan(G, 'bits'); else gbShow(true);
  };
  setTimeout(step, 0);
}
function gbIsBounce(G) { const T = gbTurn(G); return !!T && !(G.lead > 0) && G.stretch === (T.pre ? 2 : 1) && !(T.chgN && G.nChg < T.chgN); }     // v328: Huff's after its last Charge
function gbKind(G) { const K = GBF[G.k].kind; return K === 'ck' ? (G.bits ? 'bits' : null) : K; }
/* the relock: from each anchor over [0, W] (the crystal bits: WBITS); the first 3 starts on every candidate, the rest on the survivors */
function gbRelock(G, E) {
  const Tc = gbTurn(G);
  if (Tc && Tc.carry && G.carry && gbIsBounce(G)) {     // v313: the carried states (no window): the stretch's starts pick among them
    const sh = (G.carry.T0 - G.T0) / G.rate, C = G.carry.cands.map(c => Object.assign({}, c, { at: Math.round(c.at + sh) })), W = GLB.carryWeigh(C, E, GBX.SD);
    if (W.best > -4.6 || E.length < 6) { G.L = { g0: W.g0, best: W.best, n: C.length, kind: 'carry', states: W.states }; G.S = GLB.merge(W.states.filter(x => x.w > 1e-4)).slice(0, GBX.KEEP);
      gbLog('gbRelock', { turn: Tc.id, carried: true, starts: E.length, cands: C.length, top: +(G.S[0] ? G.S[0].w : 0).toFixed(3), best: +W.best.toFixed(2) }); return gbPlan(G, 'carry'); }
    gbLog('gbCarryLost', { best: +W.best.toFixed(2), starts: E.length }); G.carry = null; G.L = null;     // nothing carried fits: the window relock
  }
  const t1 = gbNow(), kind = gbKind(G), W = kind === 'bits' ? GBX.WBITS : GBX.W;
  if (kind === 'bits' && (!G.L || G.L.kind !== kind)) return gbRelockSliced(G, E, kind, W);
  if (kind === 'bolts' && (!G.L || G.L.kind !== kind)) return gbRelockBolts(G, E);
  if (!G.L || G.L.kind !== kind) {
    const [lo, hi] = gbWin(G, E);
    if (G.anchorW) {     // v316: the carried top states, each its weight as the prior; the pools weighed together
      let pool = [], g0 = null, n = 0; const nA = !G.ax && G.wide ? GBX.WIDEN : G.anchors.length;     // the wide window (a carried fight's first menu): its top anchors only
      G.anchors.slice(0, nA).forEach((a, i) => { const lp = Math.log(G.anchorW[i] || 1e-6), R = GLB.relock(a, lo, hi, E, kind, { keep: 400, sd: GBX.SD, prior: () => lp }); if (R) { pool.push(...R.pool); g0 = R.g0; n += R.n; } });
      if (!pool.length) return;
      { let m = -Infinity; for (const o of pool) if (o.lw > m) m = o.lw; pool = pool.filter(o => o.lw >= m - 8); }     // the anchors' own bests differ: the pool within 8 nats of the best
      G.L = Object.assign(GLB.rescore({ pool, g0, n }, E, { keep: 400, sd: GBX.SD }), { anchor: G.anchors[0], kind, win: [lo, hi] });
    } else {
      if (typeof gbrwRelock === 'function' && gbrwRelock(G, E, lo, hi, kind)) return;     // v326: a wide window in workers (glpb_relockw.js: gbRelock again when it is in)
      let best = null; for (const a of G.anchors) { const R = GLB.relock(a, lo, hi, E, kind, { keep: 400, sd: GBX.SD }); if (R && (!best || R.best > best.best)) best = Object.assign(R, { anchor: a }); }
      if (!best) return; G.L = Object.assign(best, { kind, win: [lo, hi] });
    }
  } else if (E.length !== G.L.nE) { if (G.L.wk && typeof gbrwRescore === 'function' && gbrwRescore(G, E)) return; G.L = Object.assign(GLB.rescore(G.L, E, { keep: 400, sd: GBX.SD }), { anchor: G.L.anchor, kind, win: G.L.win }); }
  const S = GLB.merge(G.L.states).slice(0, GBX.KEEP); G.S = S;
  // Crystal King: a poor fit (3+ starts off) with no bits tried: the bits are out (a summon's 3 sparkles): relock with them
  if (GBF[G.k].kind === 'ck' && !G.bits && E.length >= 8 && G.L.best < -6) { gbLog('gbBits', { best: +G.L.best.toFixed(2) }); G.bits = true; G.L = null; return gbRelock(G, E); }
  gbLog('gbRelock', { turn: gbTurn(G) && gbTurn(G).id, bounce: gbIsBounce(G), starts: E.length, kind, cands: G.L.n, kept: S.length, win: G.L.win, top: +(S[0] ? S[0].w : 0).toFixed(3), best: +G.L.best.toFixed(2), ms: Math.round(gbNow() - t1) });
  if (gbIsBounce(G)) gbPlan(G, 'starts'); else gbShow(true);
}
/* v317: Final Bowser's lightning in the relock (kind 'bolts'): each anchor's candidates over the bolt phases it can have at the stretch's g0 -
 * a carried state's own phases moved on by the clock's D frames (+-1), or for the fight's first menu the battle's fade-in: its first
 * picture shows battle frame ~15 (Any%: fb14_live.js FB14_FADE_E), bolts on battle frames f with (f + 70) mod 130 in P130 and (f + 10) mod
 * 220 in P220 (emulator, tools/glpb/p1_load.py: phase 1's load) - the load frame +-GBX.FADE_TOL. Sliced (one anchor a slice: the first
 * menu's window is ~6000 wide). */
function gbPhs(G, i, g0, D, Df) {
  const out = [], sh = (ph, d) => [((ph[0] + d) % 130 + 130) % 130, ((ph[1] + d) % 220 + 220) % 220];
  // a carried state's phases: D frames on, weighed by how far D + d lies from the clock's own (unrounded) count (sd 0.3 frame)
  if (G.anchorPh && G.anchorPh[i]) { for (const d of [-1, 0, 1]) out.push({ ph: sh(G.anchorPh[i], D + d), ppr: Df == null ? 0 : -Math.pow(D + d - Df, 2) / (2 * 0.09) }); return out; }
  if (G.fadeT == null) return out;
  const L = (G.fadeT - G.T0) / G.rate - GBX.LAT - GBX.FADE_F;     // the load frame on this stretch's clock
  for (let d = -GBX.FADE_TOL; d <= GBX.FADE_TOL; d++) { const l = Math.round(L) + d; out.push(sh([70, 10], g0 - l)); }
  return out;
}
function gbRelockBolts(G, E) {
  if (G.slicing) return; const Ed = E.filter(e => e.d != null), first = Ed.find(e => e.d === true) || Ed[0]; if (!first) return;
  const [lo, hi] = gbWin(G, E), g0 = Math.floor(first.f) - 2, Df = G.anchorF == null ? 0 : (G.T0 + (g0 + GBX.LAT) * G.rate - G.anchorF) / G.rate, D = Math.round(Df);
  const nA = !G.ax && G.wide ? Math.min(GBX.WIDEN, G.anchors.length) : G.anchors.length, pool = [], t1 = gbNow(); let n = 0, i = 0, gg = null;
  if (!gbPhs(G, 0, g0, D).length) { G.msg = 'no fade-in seen: the lightning\'s phases are not known (the lock needs the battle\'s fade-in on the capture)'; gbShow(true); return; }
  G.slicing = true;
  const stepA = () => {
    // a carried anchor's own bolts between it and g0 are draws too: its window moves on by their count (its phases known)
    if (i < nA) { const phs = gbPhs(G, i, g0, D, Df), lp = Math.log((G.anchorW && G.anchorW[i]) || 1 / nA);
      let nb = 0; if (G.anchorPh && G.anchorPh[i] && G.ax) { const o = { ph: G.anchorPh[i] }; for (let f = 0; f < D; f++) nb += GLB.nbolts(o, f); }
      const R = GLB.relock(G.anchors[i], lo + nb - (nb ? 1 : 0), hi + nb + (nb ? 1 : 0), E, 'bolts', { keep: 400, sd: GBX.SD, prior: () => lp, phs });
      if (R) { pool.push(...R.pool); gg = R.g0; n += R.n; } i++; G.msg = 'relocking with the lightning (' + i + ' / ' + nA + ')'; gbShow(true); setTimeout(stepA, 0); return; }
    G.slicing = false; G.msg = ''; if (!pool.length) return;
    let m = -Infinity; for (const o of pool) if (o.lw > m) m = o.lw; const P = pool.filter(o => o.lw >= m - 8);
    G.L = Object.assign(GLB.rescore({ pool: P, g0: gg, n }, E, { keep: 400, sd: GBX.SD }), { anchor: G.anchors[0], kind: 'bolts', win: [lo, hi] });
    G.S = GLB.merge(G.L.states).slice(0, GBX.KEEP);
    gbLog('gbRelock', { turn: gbTurn(G) && gbTurn(G).id, bounce: gbIsBounce(G), starts: E.length, kind: 'bolts', cands: n, kept: G.S.length, win: [lo, hi], D, top: +(G.S[0] ? G.S[0].w : 0).toFixed(3), best: +G.L.best.toFixed(2), ms: Math.round(gbNow() - t1) });
    if (gbIsBounce(G)) gbPlan(G, 'starts'); else gbShow(true);
  };
  setTimeout(stepA, 0);
}
/* v316: the relock's window: [0, W] from a line's anchor; from a lock or a press, the draws the page can count (GBX note) */
function gbWin(G, E) {
  if (G.anchorF == null) return [0, GBX.W];
  const Ed = E.filter(e => e.d != null), first = Ed.find(e => e.d === true) || Ed[0]; if (!first) return [0, GBX.W];
  const g0 = Math.floor(first.f) - 2, D = Math.round((G.T0 + (g0 + GBX.LAT) * G.rate - G.anchorF) / G.rate);
  if (D < 0) return [0, GBX.W];
  if (!G.ax) return G.wide ? [Math.max(0, D - 60), D + Math.ceil(D / 24) + GBX.WIDE] : [0, GBX.W];
  return [Math.max(0, D + Math.floor(D / 48) - 1 + G.ax[0] - 4), D + Math.ceil(D / 24) + 1 + G.ax[1] + 4];
}
/* v315: General Guy's bomb (T5): the beep for the A that closes his last box (GLB.ggPlan: the kept states x Mario's press spread x the
 * runner's own pace for Electro Dash and the text) on T5's clock. Modes (#gb-ggbomb): quick (the best frame within 1 s of the box's
 * likely end: ~65 %), sure (the first frame reaching 85 %: ~4 s more holding), off. The beep series is played at once (it is ~25-35 s on). */
function gbBombMode() { const v = gbOpt('gb-ggbomb', 'tot-gb-ggbomb', 'off'); return v === 'quick' || v === 'sure' ? v : 'off'; }
function gbBombPlan(G, T, P) {
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], mode = gbBombMode(), S = GLB.merge(G.L.states || G.S).slice(0, 24);
  const B = GLB.ggPlan(S, G.L.g0, P.A, T.c, PD, mode === 'sure' ? { aim: 0.85, w: 300 } : { aim: 0.99, w: 30 }); if (!B) return;
  const rate = G.rate, t0 = G.T0 - (typeof num === 'function' ? num('vlag') : 0) - rate, tPress = typeof pressTime === 'function' ? pressTime(t0, rate, B.c) : t0 + (B.c - 0.5) * rate;
  // the hold: from the median pace's end of page 2 to the beep (the beep waits for the slow paces too); the expected gain against
  // closing at once (40 % bomb): 2.83 s x (p - 0.4) - the hold (the runner: the bomb is 2.83 s faster than the lightning)
  const R = (() => { let q = 77; return () => { q = (Math.imul(q, 1103515245) + 12345) >>> 0; return q / 4294967296; }; })(), end = GLB.ggChainEnd(S[0], P.A - G.L.g0, T.c), e3 = [];
  if (end != null) for (let i = 0; i < 101; i++) e3.push(GLB.ggScen(end, R).end3); e3.sort((a, b) => a - b);
  const hold = e3.length ? Math.max(0, (B.c - G.L.g0 - e3[50]) / 30) : 0;
  G.bomb = { c: B.c, p: B.p, hold, net: 2.83 * (B.p - 0.4) - hold, tPress, mode };
  gbLog('gbBomb', { mode, c: B.c, p: +B.p.toFixed(3), hold: +(G.bomb.hold).toFixed(2), net: +G.bomb.net.toFixed(2), inMs: Math.round(tPress - gbNow()) });
  const ok = typeof playBeeps === 'function' ? playBeeps(tPress) : false; G.bomb.beeped = !!ok;
  G.rows.bomb = { cls: 'ok', text: 'General Guy bomb: close his last box on the beep (' + (mode === 'sure' ? 'sure' : 'quick') + '): ~' + Math.round(100 * B.p) + '% (blind 40%)' };
}
// Crystal King: each turn's need from the HP left after the turns before it (their counts as got, else as needed)
function gbCkNeeds(G) { const T = gbTurns('ck'), out = []; let hp = GBF.ck.hp;
  T.forEach((t, i) => { const n = GLB.ckNeed(hp, t.c.B, T.length - 1 - i, 6, 4); out.push(n); hp = Math.max(0, hp - GLB.dmgOf(G.got[t.id] != null ? G.got[t.id] : n, t.c.B)); }); return out; }
function gbNeed(G) {
  const T = gbTurn(G); if (!T) return null; if (G.k !== 'ck') return T.need;
  const later = gbTurns('ck').length - 1 - G.turn;
  return GLB.ckNeed(G.hpLeft, T.c.B, later, 6, 4);
}
/* 3. the plan: the table over [earliest, + HORIZON] for the kept states, P(hits >= need) with the press spread, the aim's earliest frame */
function gbPlan(G, why) {
  const T = gbTurn(G); if (!T || !G.S || !G.S.length) return;
  if (G.plan && typeof beepsInFlight === 'function' && beepsInFlight(gbNow())) return;
  if (T.cc) return gbCcPlan(G, T, why);
  const rate = G.rate, now = gbNow(), t0 = G.T0 - (typeof num === 'function' ? num('vlag') : 0) - rate;
  const eF = gbEF(t0, rate, now), g0 = G.L.g0;
  const c = Object.assign({}, T.c); if (G.bits && c.H0b) c.H0 = c.H0b;
  const need = gbNeed(G), from = Math.max(eF, g0 + 1), N = GBX.HORIZON, Tb = GLB.table(G.S, g0, from, N, c);
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], C = GLB.chances(G.S, Tb, need, PD), P = GLB.plan(C, from, from, gbAim());
  if (!P) return;
  if (T.need2) P.p2 = GLB.chances(G.S, Tb, T.need2, PD).p[P.A - from];     // v328: Huff's fallback (×4 + Shell Shot / ×6 + Belly Flop)
  const plan = Object.assign(P, { need, turn: T.id, tPress: typeof pressTime === 'function' ? pressTime(t0, rate, P.A) : t0 + (P.A - 0.5) * rate, top: G.S[0].w, states: G.S.length, why, g0 });
  const old = G.plan;
  if (old && old.A === plan.A) { Object.assign(old, { p: plan.p, pp: plan.pp, top: plan.top }); gbShow(); return; }
  if (old && old.tPress < gbGuard(now)) return;     // v325: kept once inside a new plan's reach (v324: 1.5 s)
  // v317 (T.minP: phase 1's bounces - a weak first lock's beep loses the states the Close Call needs): no beep under minP while the menu is
  // under CCWAIT old; the runner keeps waiting, the coin keeps narrowing
  if (T.minP && P.p < T.minP && now - G.T0 < GBX.CCWAIT) { if (old) { G.plan = null; if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless bounce: unsure' }); } G.pWait = { p: P.p }; gbLog('gbPlanWait', { turn: T.id, p: +P.p.toFixed(3) }); return gbShow(true); }
  G.plan = plan; G.pWait = null;
  gbLog('gbPlan', { turn: T.id, need, A: P.A, fromMenu: +((P.A + GBX.LAT) * rate / 1000).toFixed(2), p: +P.p.toFixed(3), pp: +P.pp.toFixed(3), aimed: P.aimed, wait: P.wait, top: +plan.top.toFixed(3), states: plan.states, aim: gbAim(), H0: c.H0, B: c.B, why });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless bounce replan' });
  plan.beeped = typeof playBeeps === 'function' ? !!playBeeps(plan.tPress) : false;
  gbLog('gbBeep', { A: P.A, ok: plan.beeped, inMs: Math.round(plan.tPress - now) });
  gbShow();
}
/* v316: a Close Call turn: the beep for the lever (the partner's last confirm: Bow's Do Nothing) - P(dodge) per frame over the kept states
 * with the press spread (GLB.ccPlan: Jr. Troopa's roll on the A + 26; Hallway Bowser's AI on the A + 13, the roll + 54 / 70 / 55) */
function gbCcPlan(G, T, why) {
  const rate = G.rate, now = gbNow(), t0 = G.T0 - (typeof num === 'function' ? num('vlag') : 0) - rate;
  const eF = gbEF(t0, rate, now), g0 = G.L.g0, from = Math.max(eF, g0 + 1);
  const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], P = GLB.ccPlan(G.S, g0, T.spec, from, T.ccN || GBX.CCN, PD, T.ccAim || gbAim());
  const plan = Object.assign(P, { cc: true, lp3: !!T.lp3, turn: T.id, tPress: typeof pressTime === 'function' ? pressTime(t0, rate, P.A) : t0 + (P.A - 0.5) * rate, top: G.S[0].w, states: G.S.length, why, g0 });
  const ccMin = T.ccMin != null ? T.ccMin : GBX.CCMIN;     // v325: the triple's own floor (a lone good frame is ~42 % with the press spread)
  const old = G.plan;
  if (old && old.A === plan.A) { Object.assign(old, { p: plan.p, top: plan.top }); gbShow(); return; }
  if (old && old.tPress < gbGuard(now)) return;     // v325: kept once inside a new plan's reach (v324: 1.5 s)
  // a miss kills Mario: no beep under CCMIN while the menu is younger than CCWAIT (the runner keeps waiting; the coin keeps narrowing)
  if (P.p < ccMin && now - G.T0 < GBX.CCWAIT) { G.ccWait = { p: P.p, A: P.A }; if (old) { G.plan = null; if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless close call: unsure' }); gbLog('gbCcWait', { turn: T.id, p: +P.p.toFixed(3) }); } gbShow(); return; }
  G.plan = plan; G.ccWait = null;
  gbLog('gbPlan', { turn: T.id, cc: true, lp3: !!T.lp3 || undefined, A: P.A, fromMenu: +((P.A + GBX.LAT) * rate / 1000).toFixed(2), p: +P.p.toFixed(3), aimed: P.aimed, wait: P.wait, top: +plan.top.toFixed(3), states: plan.states, aim: gbAim(), why });
  if (typeof cancelBeeps === 'function') cancelBeeps({ why: 'glitchless close call replan' });
  plan.beeped = typeof playBeeps === 'function' ? !!playBeeps(plan.tPress) : false;
  gbLog('gbBeep', { A: P.A, cc: true, ok: plan.beeped, inMs: Math.round(plan.tPress - now) });
  gbShow();
}
/* 4. after the press: the anchor moves to the top state at the planned frame; the next bounce turn relocks from it */
function gbTick(G) {
  const P = G.plan, T0t = gbTurn(G); if (!P || gbNow() < P.tPress + ((T0t && T0t.after) || GBX.AFTER)) { if (P) gbShow(true); return; }
  const T = gbTurn(G), top = G.S[0], at = GLB.idle(top, Math.max(0, P.A - G.L.g0));
  if (G.k === 'lp' && G.turn === 0 && G.lp3 == null) { G.lp3 = gbLp3Opt(); gbLog('gbLp3', { on: G.lp3 }); }     // v325: the turns stay as pressed
  // v313: Lava Piranha's phase 1 kill (the Bow route's T2) is carried exactly to T3's menu: every kept state x the press spread
  // (GLB.lpCarry; all the relock's states, not only the plan's 48: the truth is often outside them), each with its menu's frame on this stretch's clock; T3 weighs them by its own starts (GLB.carryWeigh)
  const nxt = gbTurns(G.k)[G.turn + 1];
  if (nxt && nxt.carry) { const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], C = [];
    for (const o of GLB.merge(G.L.states || G.S)) for (const [e, w] of PD) { if (Math.abs(e) > 2) continue; const r = GLB.lpCarry(o, P.A + e - G.L.g0, Object.assign({}, T.c)); if (r && r.kill) C.push({ s: r.s, nc: r.nc, w: o.w * w, at: G.L.g0 + r.f }); }
    G.carry = C.length ? { cands: C, T0: G.T0, rate: G.rate } : null; gbLog('gbCarry', { to: nxt.id, cands: C.length }); }
  if (T.bomb && gbBombMode() !== 'off') gbBombPlan(G, T, P);     // v315 (before the lock is let go)
  // v316: the starts of the next menu only (a start or two the old menu showed between the beep and the real press made a stretch of
  // their own, and the next menu became the turn's 2nd stretch: no plan); every next menu opens 2 s+ after the press
  G.anchors = [at.s]; G.anchorW = null; G.anchorT = P.tPress + 500; G.evN = 0; G.lastEvT = null; G.ev0 = null; G.stretch = 0;
  // v316: the anchor's frame (the planned press) on this stretch's clock; the draws to the next menu (T.xNext); the endgame carries its top states
  G.anchorF = G.T0 + (P.A + GBX.LAT) * G.rate; G.ax = T.xNext ? T.xNext.slice() : null; G.axFresh = !!T.xNext;
  if (GBF[G.k].xs || GBF[G.k].from || T.carryTops) { let tops = GLB.merge(G.L.states || G.S).slice(0, GBF[G.k].kind === 'bolts' ? GBX.CARRYB : GBX.CARRYN);
    // v317 (the lightning): a bounce turn's states weighed by their chance of the count it got (as needed, or the - / + count) over the press
    // spread - the lightning's phase is often a frame unsure (the fade, the clock), and the chain's rolls tell those phases apart
    if (GBF[G.k].kind === 'bolts' && T.c && !P.cc) { const PD = typeof psPD === 'function' ? psPD() : [[-1, 0.25], [0, 0.5], [1, 0.25]], got = G.got[T.id] != null ? G.got[T.id] : P.need;
      const tw = tops.map(x => { let q = 0; for (const [e, w] of PD) { const h = GLB.bounces(GLB.idle(x, Math.max(0, P.A + e - G.L.g0)), 0, T.c); if (h === got || (got >= P.need && h >= got)) q += w; } return x.w * q; });
      const zt = tw.reduce((a, x) => a + x, 0); if (zt > 1e-6) { tops = tops.map((x, i) => Object.assign({}, x, { w: tw[i] / zt })).filter(x => x.w > 1e-4).sort((a, b) => b.w - a.w); gbLog('gbCountWeigh', { turn: T.id, got, kept: tops.length, mass: +zt.toFixed(3) }); } }
    const z = tops.reduce((a, x) => a + x.w, 0);
    const qs = tops.map(x => GLB.idle(x, Math.max(0, P.A - G.L.g0))); G.anchorPh = GBF[G.k].kind === 'bolts' ? qs.map(q => q.ph) : null;
    if (tops.length > 1) { G.anchors = qs.map(q => q.s); G.anchorW = tops.map(x => x.w / z); } else if (qs.length) { G.anchors = [qs[0].s]; G.anchorW = null; if (G.anchorPh) G.anchorPh = G.anchorPh.slice(0, 1); } }
  // v325 (the triple's T1): a T1 that was not locked (top under 90 %) hands on its window, not its top states (on the emulator the 400 top
  // states of a 4 s menu missed the truth 5 times in 7): the relock's anchor, its frame 0 and its window moved on by the chain (xNext)
  if (T.carryTops && !(top.w >= 0.9) && G.L.anchor != null && G.L.win) { G.anchors = [G.L.anchor]; G.anchorW = null; G.anchorPh = null; G.anchorF = G.T0 + (G.L.g0 + GBX.LAT) * G.rate;
    G.ax = [G.L.win[0] + T.xNext[0], G.L.win[1] + T.xNext[1]]; G.axFresh = true; gbLog('gbCarryWin', { turn: T.id, top: +top.w.toFixed(3), win: G.L.win, ax: G.ax }); }
  G.out = { anchors: G.anchors.slice(), w: G.anchorW && G.anchorW.slice(), t: P.tPress, F: G.anchorF };
  G.L = null; G.S = null;
  if (P.cc) { G.rows[T.id] = { cls: 'ok', text: 'pressed: ' + (T.lp3 ? 'Triple ' : '') + 'Close Call beep, ' + Math.round(100 * P.p) + '%' }; gbLog('gbPressed', { turn: T.id, cc: true, A: P.A, p: +P.p.toFixed(3) }); G.plan = null; G.turn++; if (!gbTurn(G)) { G.st = 'done'; return gbNext(G.k); } return gbShow(); }
  G.got[T.id] = G.got[T.id] != null ? G.got[T.id] : P.need;
  if (G.k === 'ck') G.hpLeft = Math.max(0, GBF.ck.hp - gbTurns('ck').reduce((a, t) => a + (G.got[t.id] != null ? GLB.dmgOf(G.got[t.id], t.c.B) : 0), 0));
  G.rows[T.id] = { cls: 'ok', text: 'pressed: ×' + P.need + ' needed, ' + Math.round(100 * P.p) + '%' };
  gbLog('gbPressed', { turn: T.id, A: P.A, need: P.need, p: +P.p.toFixed(3), hpLeft: G.hpLeft });
  G.plan = null; G.turn++; if (!gbTurn(G)) { G.st = 'done'; return gbNext(G.k); }
  gbShow();
}
/* ---------- the panel and the route column ---------- */
function gbPlanText(G) {
  if (GBF[G.k].chg) { const T = gbTurns('fb2')[G.turn], P = G.plan; if (!T) return G.st === 'done' ? 'done' : '–'; if (!G.H) return T.id + ': waiting for the Charge read';
    if (!P) return T.id + (G.ccWait && T.cc ? ' Close Call: reading Parakarry\'s menu coin (best ' + Math.round(100 * G.ccWait.p) + '% now: no beep under ' + Math.round(100 * GBX.CCMIN) + '%)' : ': planning'); const left = (P.tPress - gbNow()) / 1000;
    return P.cc ? 'T2 Close Call: release the Shell Shot on the beep (frame ' + P.A + ' from the Charge), ' + Math.round(100 * P.p) + '% (blind 30%)' + (left > 0 ? ' · in ' + left.toFixed(1) + ' s' : '')
      : 'T3 Bounce ×' + P.need + ' needed (' + P.hp + ' HP: ×' + P.need + ' + the Shell Shot), ' + Math.round(100 * P.p) + '%' + (P.aimed ? '' : ' (the best in 30 s)') + (left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : ''); }
  const P = G.plan, T = gbTurn(G); if (!T) return G.st === 'done' ? 'done' : '–';
  if (!P && T.minP && G.pWait && G.S) return T.id + ' Bounce ×' + T.need + ': reading the coin (the best frame now ' + Math.round(100 * G.pWait.p) + '%: no beep under ' + Math.round(100 * T.minP) + '%)';
  if (!P && T.cc && G.ccWait && G.S) return T.id + (T.lp3 ? ' Triple' : '') + ' Close Call: reading the coin (the best frame now ' + Math.round(100 * G.ccWait.p) + '%: no beep under ' + Math.round(100 * (T.ccMin != null ? T.ccMin : GBX.CCMIN)) + '%' + (T.lp3 ? ', blind ' + (100 * T.blind).toFixed(1) + '%' : '') + ')';
  if (!P && GBF[G.k].rays && !(G.nChg >= T.chgN && G.anchors)) return T.id + ': ' + (G.nChg < T.chgN ? 'reading the Charges (' + G.nChg + ' of ' + T.chgN + ' seen' + (G.anchors ? ', T' + G.lockN + ' locked' : '') + ')' : 'no Charge read locked');     // v328
  if (!P) { if (!G.anchors) return T.id + ': ' + (GBF[G.k].from ? 'no lock carried from ' + GBF[GBF[G.k].from].name : 'waiting for the line'); return T.id + ': ' + (gbIsBounce(G) ? 'reading the coin (' + (G.L ? 'top ' + Math.round(100 * (G.S && G.S[0] ? G.S[0].w : 0)) + '%' : 'starts') + ')' : (T.pre && G.stretch < 2 ? 'waiting for the bounce menu (after the partner)' : 'waiting for the menu')); }
  const s = ((P.A + GBX.LAT) * G.rate / 1000).toFixed(1), left = (P.tPress - gbNow()) / 1000;
  if (P.cc && T.lp3) return 'T1 Triple Close Call: ' + T.who + '\'s Do Nothing A at +' + s + ' s, ' + Math.round(100 * P.p) + '% (blind ' + (100 * T.blind).toFixed(1) + '%)' + (P.aimed ? '' : ' (the best in ' + Math.round((T.ccN || GBX.CCN) / 30) + ' s)') + (left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : '') + (P.beeped ? '' : ' · no beeps (too soon)');
  if (P.cc) return T.id + ' Close Call: Bow\'s Do Nothing A at +' + s + ' s, ' + Math.round(100 * P.p) + '% (blind 30%)' + (P.aimed ? '' : ' (the best in 15 s)') + (left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : '') + (P.beeped ? '' : ' · no beeps (too soon)');
  return T.id + ' Bounce ×' + P.need + ' needed: A at +' + s + ' s, ' + Math.round(100 * P.p) + '%' + (P.p2 != null ? ' (×' + T.need2 + '+: ' + Math.round(100 * P.p2) + '%)' : '') + (P.aimed ? '' : ' (the best in 30 s)') + (left > 0 ? ' · press in ' + left.toFixed(1) + ' s' : '') + (P.beeped ? '' : ' · no beeps (too soon)');
}
function gbBadge(G) {
  if (GBF[G.k].chg) return G.H ? { state: 'ok', text: 'CHARGE READ', why: G.H.length + ' states' } : { state: 'no', text: 'NOT LOCKED', why: 'waiting for the T2 Charge' };
  if (GBF[G.k].rays && !G.anchors) return typeof CHG !== 'undefined' && ['capture', 'maps', 'search'].includes(CHG.state) ? { state: 'reading', text: 'READING CHARGE', why: 'T' + (G.nChg + (CHG.state === 'capture' ? 1 : 0)) + '\'s rays' } : { state: 'no', text: 'NOT LOCKED', why: 'waiting for a Charge' };     // v328
  if (GBF[G.k].rays && (!G.S || !G.S.length)) return { state: 'reading', text: 'CHARGE READ', why: 'T' + G.lockN + '\'s; waiting for the coin' };
  if (G.st === 'reading' || G.st === 'search') return { state: 'reading', text: 'READING LINE', why: GBF[G.k].name };
  if (!G.anchors) return { state: 'no', text: 'NOT LOCKED', why: G.st === 'failed' ? 'no read' : 'watching for the line' };
  if (!G.S || !G.S.length) return { state: 'reading', text: 'LINE READ', why: 'waiting for the coin' };
  const w = G.S[0].w; return w >= 0.9 ? { state: 'ok', text: 'LOCKED', why: 'one state (' + Math.round(100 * w) + '%)' } : { state: 'doubt', text: 'NARROWING', why: 'top ' + Math.round(100 * w) + '%' };
}
function gbRouteHtml(part) {
  if (typeof document === 'undefined') return '';
  const ks = part === 'pre' ? ['blg', 'gg', 'huff'] : ['lp', 'ck', 'dup', 'jr', 'hw', 'fb1', 'fb2'], esc = s => String(s).replace(/[<>&]/g, '');
  let h = '';
  for (const k of ks) {
    const F = GBF[k], G = GB[k] || gbNew(k), on = GBR.cur === k;
    h += '<li class="glhead' + (on ? ' on' : '') + '" data-gb="' + k + ':line" role="button" tabindex="0"><b>' + esc(F.name + ' (' + F.map + ')') + '</b> <i class="note">' + esc(F.en) + '</i></li>';
    const plays = !!(F.turns || []).length;     // v316: Duplighosts / Final Bowser: the route's turns only (no plan)
    if (plays) h += '<li class="glrow shkrow shk-' + G.row.cls + (on && !G.anchors && !G.H ? ' shk-cur' : '') + '" data-gb="' + k + ':line" role="button" tabindex="0" title="' + (F.chg ? 'Click: wait for the T2 Charge again.' : F.rays ? 'Click: start the fight again (T1\'s Charge is read first).' : F.from ? 'Click: take the lock from ' + GBF[F.from].name + ' again.' : 'Click: watch for this line again.') + '"><span class="shkt">' + (F.chg || F.rays ? 'read: ' : F.from ? 'lock: ' : 'line: ') + esc(G.row.text) + '</span></li>';
    for (const s of F.info || []) h += '<li class="glrow shkrow shk-watch" data-gb="' + k + ':info"><span class="shkt">' + esc(s) + '</span></li>';
    gbTurns(k).forEach((T, i) => {
      const cur = on && (G.anchors || G.H) && G.turn === i, r = G.rows[T.id];
      const need = k === 'ck' ? gbCkNeeds(G)[i] : T.need;
      const txt = r ? r.text : cur && G.plan ? gbPlanText(G) : cur ? gbPlanText(G) : T.cc ? (T.lp3 ? 'Triple Close Call beep (for fun, blind ' + (100 * T.blind).toFixed(1) + '%)' : 'Close Call beep') : (need ? 'Bounce ×' + need + ' needed' : 'Bounce');
      h += '<li class="glrow shkrow shk-' + (r ? r.cls : cur ? 'read' : 'watch') + (cur ? ' shk-cur' : '') + '" data-gb="' + k + ':' + i + '" role="button" tabindex="0" title="Click: the route on this turn (its relock starts from the anchor the page holds)."><span class="shkt">' + esc(T.what + ' · ' + txt) + (k === 'ck' && G.got[T.id] != null ? ' · got ' + G.got[T.id] : '') + '</span></li>';
    });
  }
  return h;
}
function gbShow(light) {
  if (typeof document === 'undefined') return;
  if (!light && typeof glShow === 'function') { if (typeof GL !== 'undefined') GL._shown = false; glShow(); }
  const pan = gbEl('glpb-panel'); if (!pan) return;
  const k = GBR.cur, G = GB[k] || gbNew(k), F = GBF[k];
  pan.hidden = k === 'put'; const gp = gbEl('gl-panel'); if (gp) gp.hidden = k !== 'put';     // v323: one panel at a time
  if (!F) return;
  const ti = gbEl('gb-title'); if (ti && ti.textContent !== 'Glitchless: ' + F.name + ' (JP)') ti.textContent = 'Glitchless: ' + F.name + ' (JP)';
  if (!(F.turns || []).length) {     // v316: a fight with no plan: its route notes (phase 2: the HP and the bounces that kill on T4)
    const bb = gbEl('gb-badge'); if (bb) { bb.className = 'lockb no'; bb.dataset.state = 'no'; bb.querySelector('b').textContent = 'NO PLAN'; bb.querySelector('small').textContent = 'route notes'; }
    const pl = gbEl('gb-plan'); if (pl) pl.textContent = '–';
    const st = gbEl('gb-status'); if (st) { const t = (F.info || []).join('\n') + (F.p2 ? '\n' + gbFb2Text() : ''); if (st.textContent !== t) st.textContent = t; }
    const gr = gbEl('gb-got'); if (gr) gr.hidden = true; return; }
  const B = gbBadge(G), bb = gbEl('gb-badge'); if (bb) { bb.className = 'lockb ' + B.state; bb.dataset.state = B.state; const a = bb.querySelector('b'), s = bb.querySelector('small'); if (a.textContent !== B.text) a.textContent = B.text; if (s.textContent !== B.why) s.textContent = B.why; }
  const pl = gbEl('gb-plan'); if (pl) { const t = gbPlanText(G); if (pl.textContent !== t) pl.textContent = t; }
  const st = gbEl('gb-status'); if (st) {
    let t = (F.rays ? 'Charges: ' : 'Line: ') + G.row.text + '\nSetup: ' + F.setup;
    if (F.rays) t += '\nRoute (' + (GB_ROUTE === 'risky' ? 'Risky' : 'Normal') + '): ' + (F.info || []).join(' · ');
    if (k === 'ck') { const left = gbTurns('ck').slice(G.turn).map(T => T.c.B), sp = GLB.ckSplits(G.hpLeft, left.length ? left : [6], 9).slice(0, 4);
      t += '\nHP left ' + G.hpLeft + ' · fewest bounces: ' + (sp.length ? sp.map(r => r[0].join('+') + ' (' + r[1] + ')').join(', ') : '–'); }
    if (k === 'gg' && G.bomb) { const l = (G.bomb.tPress - gbNow()) / 1000; t += '\nGeneral Guy\'s bomb: close his last box on the beep' + (l > 0 ? ' (in ' + l.toFixed(1) + ' s)' : '') + ': ~' + Math.round(100 * G.bomb.p) + '% (blind 40%), holding the box ~' + G.bomb.hold.toFixed(1) + ' s: ' + (G.bomb.net >= 0 ? '+' : '') + G.bomb.net.toFixed(1) + ' s expected'; }
    if (k === 'fb2') t += '\n' + gbFb2Text();
    if (G.msg) t += '\n' + G.msg; if (st.textContent !== t) st.textContent = t; }
  const gr = gbEl('gb-got'); if (gr) { const T = gbTurns(k)[Math.max(0, G.turn - 1)]; gr.hidden = !((k === 'ck' || k === 'hw' || k === 'fb1' || (k === 'lp' && gbLpBow())) && G.turn > 0 && T && !T.cc); /* v313: Lava Piranha's Bow route too (T1's count sets T2's kill) */ if (!gr.hidden) { const v = gbEl('gb-got-n'); if (v) v.textContent = T.id + ' got ' + G.got[T.id] + ' (' + GLB.dmgOf(G.got[T.id] || 0, T.c.B) + ' damage)'; } }
}
/* v316: Final Bowser phase 2, plan B: from his HP when phase 2 starts (#gb-fb2hp), the Shell Shots (4 on each of T1-T4; T4's after Mario's
 * bounce) and the bounces T2-T4 (first hit 6 at 1 HP: Mega Rush 4 + Ultra Boots 3 + P-Up D-Down 1 - his defense 2; v 60): what each turn
 * must get to kill on T4 (GLB.ckSplits: the fewest bounces, the most even first) and the HP left after T1 */
function gbFb2Text() {     // v317: the risky plan's kill: T1 / T2 Shell Shots (4 each), T3's bounces (first hit 9) + its Shell Shot
  const hp = gbFb2Hp(), h3 = hp - 8; let n = 1; while (GLB.dmgOf(n, 9) + 4 < h3 && n < 20) n++;
  return 'Phase 2 HP ' + hp + (GB.fb1 && GB.fb1.got.T2 != null ? ' (from phase 1\'s counts)' : '') + ': ' + h3 + ' at T3 → Bounce ×' + n + ' (' + GLB.dmgOf(n, 9) + ') + the Shell Shot kills · Bowser\'s T1 attack: ' + gbFb2T1();
}
function gbClick(key) {
  const [k, what] = String(key).split(':'); if (!GBF[k]) return;
  GBR.cur = k; const G = GB[k] || (GB[k] = gbNew(k));
  if (what === 'line') { if (G.job) { try { G.job.stop(); } catch (e) {} } GB[k] = gbNew(k); }
  else if (/^\d+$/.test(what) && GBF[k].from && !G.anchors) gbFrom(G);     // v316: a turn row of a carried fight: take the lock first
  else if (/^\d+$/.test(what)) { G.turn = +what; G.stretch = 0; G.lead = 0; G.ev0 = null; G.lastEvT = null; G.L = null; G.S = null; G.plan = null; if (G.st === 'done') G.st = 'battle'; }
  gbLog('gbRoute', { row: key }); gbShow();
}
function gbGot(d) { const k = GBR.cur, G = GB[k]; if (!G || G.turn < 1) return; const T = gbTurns(k)[G.turn - 1]; G.got[T.id] = Math.max(1, Math.min(20, (G.got[T.id] || 1) + d));
  if (k === 'ck') G.hpLeft = Math.max(0, GBF.ck.hp - gbTurns('ck').reduce((a, t) => a + (G.got[t.id] != null ? GLB.dmgOf(G.got[t.id], t.c.B) : 0), 0));
  gbLog('gbGot', { turn: T.id, got: G.got[T.id], hpLeft: G.hpLeft }); gbShow(); }
if (typeof window !== 'undefined') {
  window.__glpb = { G: k => GB[k || GBR.cur], R: () => GBR, route: r => { if (r) { gbApplyRoute(r, 'api'); gbShow(); } return GB_ROUTE; }, cfg: GBF, X: GBX, frame: (t, p) => glRouteFrame(t, p), click: k => gbClick(k), show: () => gbShow(), relock: (k, E) => gbRelock(GB[k], E), turns: k => gbTurns(k), got: d => gbGot(d), need: k => gbNeed(GB[k]), setNow: v => { GB_NOW = v; } };
  try {
    const R = document.getElementById('gl-route');
    if (R) { R.addEventListener('click', e => { const x = e.target.closest('[data-gb]'); if (x) gbClick(x.dataset.gb); else if (e.target.closest('[data-gl]')) { GBR.cur = 'put'; gbShow(); } });
      R.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const x = e.target.closest('[data-gb]'); if (x) { e.preventDefault(); gbClick(x.dataset.gb); } }); }
    for (const [id, key] of [['gb-aim', 'tot-gb-aim'], ['gb-ggbomb', 'tot-gb-ggbomb'], ['gb-fb2hp', 'tot-gb-fb2hp'], ['gb-fb2t1', 'tot-gb-fb2t1'], ['gb-lp3', 'tot-gb-lp3']]) {
      const el = document.getElementById(id); if (!el) continue;
      try { const v = localStorage.getItem(key); if (v != null) { if (el.type === 'checkbox') el.checked = v === '1'; else if (el.type === 'number') el.value = v; else if ([...el.options].some(o => o.value === v)) el.value = v; } } catch (e) {}
      el.addEventListener('change', () => { try { localStorage.setItem(key, el.type === 'checkbox' ? (el.checked ? '1' : '0') : el.value); } catch (e) {} gbLog('gbSetting', { id, v: el.type === 'checkbox' ? el.checked : el.value }); const G = GB[GBR.cur]; if (G && G.S && G.S.length && !(typeof beepsInFlight === 'function' && beepsInFlight())) { G.plan = null; gbPlan(G, 'setting'); } gbShow(); });
    }
    { let r = null; try { r = localStorage.getItem('tot-gb-route'); if (r == null && localStorage.getItem('tot-gb-lp') === 'bow') r = 'risky'; } catch (e) {}     // v323: v312's Bow setting -> Risky
      gbApplyRoute(r || 'normal'); const rb = document.getElementById('gb-route');
      if (rb) rb.addEventListener('click', e => { const b = e.target.closest('[data-route]'); if (!b || b.dataset.route === GB_ROUTE) return; try { localStorage.setItem('tot-gb-route', b.dataset.route); } catch (e2) {} gbApplyRoute(b.dataset.route, 'tab'); gbShow(); }); }
    const gm = document.getElementById('gb-got-m'), gp = document.getElementById('gb-got-p'); if (gm) gm.addEventListener('click', () => gbGot(-1)); if (gp) gp.addEventListener('click', () => gbGot(1));
  } catch (e) {}
}
