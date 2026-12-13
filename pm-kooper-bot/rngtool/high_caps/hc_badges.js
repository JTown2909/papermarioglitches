/* High Caps v23: attack badges and Mario's HP from the battle HUD (generic: practice and other fights; nothing is assumed on).
 * Decomp (battle/dmg_player.c, calc_player_damage_enemy; the Power Bounce hits go through it with DAMAGE_TYPE_JUMP): the first hit's
 * damage = the move's base (Boots) + Power Plus (+1 each) + the jump Charge + P-Up D-Down (+1) - P-Down D-Up (1) + Turbo / Merlee
 * ('other') - HP Drain (1) / Mega HP Drain (2) + a Rush (Power Rush +2 when HP <= 5, Mega Rush +4 when HP <= 1, Mega replacing
 * Power; set at the turn's start from the current HP: btl_states_actions.c) + All or Nothing (+1; a missed command: 0), less the
 * defence; every later hit one less (powerBounceCounter), never below 1. So the bonus moves the whole 6 / 8 / 10 / 11 spark ladder.
 * Mario's HP is read from the battle HUD's "HP n/10" (templates from the runner's captures: 0 1 2 4 5 6 7 8, and "1" of 10; 3 and 9
 * were never on a capture yet: read as unknown) every 0.25 s while the status bar is up; 3 reads in a row set it.
 * window.hcAtkBonus() -> { total, parts: [[name, +n]], hp, text } (hc_boots.js adds total to the first hit). */
(function (G) {
  'use strict';
  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(G.localStorage.getItem('hc-badges-' + k) || 'null'); G.localStorage.setItem('hc-badges-' + k, JSON.stringify(v)); } catch (e) { return null; } };
  const P = () => G.__hcPage || null, slog = (e, d) => { const p = P(); if (p) p.slog(e, d); };
  const B = G.HCBADGE = { cfg: Object.assign({ pplus: 0, pupd: false, pdnd: false, prush: false, mrush: false, aon: false, drain: false, mdrain: false, other: 0, hpAuto: true, hp: null }, LS('cfg') || {}), hp: null, hpRead: null, reads: [] };
  /* the bonus from the settings and an HP (null: the read / typed HP); exported for tests */
  function bonus(cfg, hp) {
    const parts = []; const add = (n, v) => { if (v) parts.push([n, v]); };
    add('Power Plus', +cfg.pplus || 0); add('P-Up D-Down', cfg.pupd ? 1 : 0); add('P-Down D-Up', cfg.pdnd ? -1 : 0); add('other', +cfg.other || 0);
    add('HP Drain', cfg.drain ? -1 : 0); add('Mega HP Drain', cfg.mdrain ? -2 : 0);
    if (hp != null) { if (cfg.mrush && hp <= 1) add('Mega Rush', 4); else if (cfg.prush && hp <= 5) add('Power Rush', 2); }
    add('All or Nothing', cfg.aon ? 1 : 0);
    const total = parts.reduce((a, x) => a + x[1], 0);
    const text = parts.map(([n, v]) => (v > 0 ? '+' : '') + v + ' ' + n).join(' ') + ((cfg.prush || cfg.mrush) ? ' (HP ' + (hp == null ? '?' : hp) + ')' : '');
    return { total, parts, hp, text };
  }
  const curHp = () => (B.cfg.hpAuto && B.hpRead != null ? B.hpRead : B.cfg.hp);
  G.hcAtkBonus = () => bonus(B.cfg, curHp());
  /* ---------- the HUD HP read ---------- */
  const TPL = (() => { const D = G.HC_HP_DIGITS; if (!D || typeof atob !== 'function') return null; const dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const o = { w: D.w, h: D.h, tw: D.tw, d: {}, t1: dec(D.tens1) }; for (const k in D.digits) o.d[k] = dec(D.digits[k]); return o; })();
  function ncc(a, aw, ax, ay, b, w, h) { let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0; const n = w * h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = a[(ay + y) * aw + ax + x], q = b[y * w + x]; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; }
    const va = saa - sa * sa / n, vb = sbb - sb * sb / n; return va > 0 && vb > 0 ? (sab - sa * sb / n) / Math.sqrt(va * vb) : 0; }
  /* gray units window (42 x 48: the digit's 38 x 46 with +-2 / +-1 px) and tens window (22 x 48) -> HP or null */
  function readHp(gu, gt, T) {
    T = T || TPL; if (!T) return null; let best = null, second = -1;
    for (const k in T.d) { let m = -1; for (let dy = 0; dy <= 2; dy++) for (let dx = 0; dx <= 4; dx++) { const c = ncc(gu, 42, dx, dy, T.d[k], 38, 46); if (c > m) m = c; }
      if (!best || m > best.s) { if (best) second = Math.max(second, best.s); best = { k, s: m }; } else second = Math.max(second, m); }
    if (!best || best.s < 0.75 || best.s - second < 0.03) return null;
    let tn = -1; for (let dy = 0; dy <= 2; dy++) for (let dx = 0; dx <= 2; dx++) { const c = ncc(gt, 22, dx, dy, T.t1, 20, 46); if (c > tn) tn = c; }
    return (tn > 0.7 ? 10 : 0) + +best.k;
  }
  // capture px (the route clips' layout) -> the page's raster map, as the message read (bl_msg.js RG.box)
  const RB = (cx0, cy0, w, h) => ({ x: (cx0 - 272.82) / 3.2637, y: (cy0 + 31.09) / 3.3221, w: w / 3.2637, h: h / 3.3221 });
  const UB = RB(486, 49, 42, 48), TB = RB(470, 49, 22, 48);
  function sampleGray(b, w, h) { const p = P(); if (!p || !p.gameBox) return null; const gb = p.gameBox();
    const px = p.sample({ x: gb.x + b.x / 320 * gb.w, y: gb.y + b.y / 240 * gb.h, w: b.w / 320 * gb.w, h: b.h / 240 * gb.h }, w, h); if (!px) return null;
    const g = new Float32Array(w * h); for (let i = 0; i < w * h; i++) g[i] = (px[4 * i] * 77 + px[4 * i + 1] * 150 + px[4 * i + 2] * 29) / 256; return g; }
  function tick(t) {
    if (!B.cfg.hpAuto || !TPL || !(B.cfg.prush || B.cfg.mrush)) return;
    const V = G.__tot && G.__tot.V; if (!V || !V.hudUp) return;     // the status bar is up (a menu)
    if (B.tAt && t - B.tAt < 250) return; B.tAt = t;
    const gu = sampleGray(UB, 42, 48), gt = sampleGray(TB, 22, 48); if (!gu || !gt) return;
    const v = readHp(gu, gt); B.reads.push(v); if (B.reads.length > 3) B.reads.shift();
    if (B.reads.length === 3 && B.reads.every(x => x != null && x === B.reads[0]) && B.hpRead !== v) {
      const was = B.hpRead, b0 = G.hcAtkBonus().total; B.hpRead = v; const b1 = G.hcAtkBonus().total;
      slog('hcHpRead', { hp: v, was, bonus: b1 });
      if (b0 !== b1 && G.__hcStratSetDmg) { G.__hcStratSetDmg(); slog('hcAtkBonus', { why: 'hp', hp: v, total: b1, text: G.hcAtkBonus().text }); }
      show();
    }
  }
  function show() { const s = el('hc-badge-st'); if (s) s.textContent = (B.hpRead != null ? 'HUD HP ' + B.hpRead : 'HUD HP not read') + ' · first-hit bonus ' + (G.hcAtkBonus().text || 'none'); }
  const oFrame = G.hcxFrame;
  G.hcxFrame = function (t) { try { tick(t); } catch (e) {} return oFrame ? oFrame.apply(this, arguments) : undefined; };
  if (typeof document !== 'undefined') setTimeout(function wire() {
    const row = el('hc-live-row'); if (!row || !G.__hc) return setTimeout(wire, 300);
    const d = document.createElement('details'); d.id = 'hc-badges';
    d.innerHTML = '<summary>Attack badges (first-hit damage)</summary>'
      + '<label class="f">Power Plus (count)<input id="hcb-pplus" type="number" min="0" max="5" step="1" style="width:4em"></label>'
      + ['pupd:P-Up D-Down (+1)', 'pdnd:P-Down D-Up (-1)', 'prush:Power Rush (+2 at HP 5 or less)', 'mrush:Mega Rush (+4 at HP 1)', 'aon:All or Nothing (+1)', 'drain:HP Drain (-1)', 'mdrain:Mega HP Drain (-2)', 'hpAuto:Read Mario\'s HP from the HUD']
        .map(x => { const [k, n] = x.split(':'); return '<label class="f" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="hcb-' + k + '"> ' + n + '</label>'; }).join('')
      + '<label class="f">Mario HP (if not read)<input id="hcb-hp" type="number" min="0" max="99" step="1" style="width:4em"></label>'
      + '<label class="f">Other bonus (Merlee, Turbo...)<input id="hcb-other" type="number" min="-5" max="10" step="1" style="width:4em"></label>'
      + '<div class="note" id="hc-badge-st"></div>';
    row.appendChild(d);
    const ids = ['pplus', 'pupd', 'pdnd', 'prush', 'mrush', 'aon', 'drain', 'mdrain', 'hpAuto', 'hp', 'other'];
    for (const k of ids) { const e = el('hcb-' + k); if (!e) continue; if (e.type === 'checkbox') e.checked = !!B.cfg[k]; else e.value = B.cfg[k] == null ? '' : B.cfg[k];
      e.addEventListener('change', () => { B.cfg[k] = e.type === 'checkbox' ? e.checked : (e.value === '' ? null : +e.value); LS('cfg', B.cfg); if (G.__hcStratSetDmg) G.__hcStratSetDmg(); slog('hcAtkBonus', { why: 'setting', k, cfg: B.cfg, total: G.hcAtkBonus().total, text: G.hcAtkBonus().text }); show(); }); }
    show(); setInterval(show, 1000);
  }, 0);
  const API = { bonus, readHp };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.__hcBadges = API;
})(typeof window !== 'undefined' ? window : globalThis);
