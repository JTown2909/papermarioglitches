/* High Caps v26: the Fight card (the runner: "move the person you're fighting to the top right on the right bar, and whatever else might
 * be appropriate. Maybe the boots selection similar to ChargeTime").
 * hc_panel.html puts the card (#hc-fight) first in the right column with the boss (#hc-boss), the mode (#hc-mode), the first-hit damage
 * (#hc-dmg0), the strat line (#hc-strat) and the Boots (#hc-boots, now a hidden select driven by ChargeTime-style .bootspick buttons).
 * This file only wires the card: the Boots buttons, and it MOVES (never copies) the controls other modules create into it, so their ids,
 * handlers and saved settings stay as they were:
 *   Blooper mode (#hc-blplan-mode, bl_plan.js), Target cap (#hc-blmsg-target) and Hold up to (#hc-blmsg-hold, bl_msg_live.js) -> #hc-fight-bl
 *   the first hit's plan line and its - / + (#hc-count-dmg, #hc-count-dmgm, #hc-count-dmgp, hc_count.js) -> #hc-fight-dmg
 * Under 1100 px the right column stacks below the page, so the card moves above the High Caps panel (where the boss used to be). */
(function (G) {
  if (typeof document === 'undefined') return;
  const $ = id => document.getElementById(id), card = $('hc-fight'); if (!card) return;
  const bossNow = () => { const b = $('hc-boss'); return b ? b.value : ''; };
  /* the Boots: ChargeTime's look (page_template.html .bootspick), the select stays the source of truth (hc_boots.js reads and saves it) */
  const sel = $('hc-boots'), picks = [...card.querySelectorAll('[data-hcboots]')];
  const bootsShow = () => { if (sel) for (const b of picks) b.setAttribute('aria-checked', String(b.dataset.hcboots === sel.value)); };
  for (const b of picks) b.addEventListener('click', () => { if (!sel || sel.value === b.dataset.hcboots) return; sel.value = b.dataset.hcboots; sel.dispatchEvent(new Event('change')); bootsShow(); });
  if (sel) sel.addEventListener('change', bootsShow);
  /* the moves (each control appears once its module has wired it; checked until all are in) */
  const lab = id => { const e = $(id); return e ? e.closest('label') || e : null; };
  const bl = $('hc-fight-bl'), dmg = $('hc-fight-dmg');
  const moves = [
    () => { const l = lab('hc-blplan-mode'); if (!l || l.parentNode === bl) return !!l; l.style.fontWeight = ''; bl.appendChild(l); return true; },
    () => { const l = lab('hc-blmsg-target'); if (!l || l.parentNode === bl) return !!l; bl.appendChild(l); return true; },
    () => { const l = lab('hc-blmsg-hold'); if (!l || l.parentNode === bl) return !!l; bl.appendChild(l); return true; },
    () => { const s = $('hc-count-dmg'), m = $('hc-count-dmgm'), p = $('hc-count-dmgp'); if (!s || !m || !p) return false;
      if (s.parentNode === dmg) return true;
      const row = s.parentNode; let pm = document.createElement('span'); pm.className = 'hc-fight-pm'; pm.appendChild(m); pm.appendChild(p);
      s.classList.add('hc-fight-plan'); dmg.appendChild(pm); dmg.appendChild(s);
      /* what stays in the countdown's row is its offset: drop the loose separators left there */
      for (const n of [...row.childNodes]) if (n.nodeType === 3 && /^[\s·]*$/.test(n.nodeValue)) row.removeChild(n);
      return true; } ];
  let done = moves.map(() => false);
  function tick() {
    done = moves.map((f, i) => done[i] || f());
    const isBl = bossNow() === 'blooper'; if (bl.hidden === isBl) bl.hidden = !isBl;
    /* the plan line shows when the countdown shows it (hc_count.js hides its row otherwise) */
    const s = $('hc-count-dmg'), row = $('hc-count-dmgrow'); if (s && s.parentNode === dmg && row && s.hidden !== row.hidden) s.hidden = row.hidden; if (s && s.parentNode === dmg && s.title !== s.textContent) s.title = s.textContent;
    bootsShow();
  }
  /* narrow screens: the card above the High Caps panel; wide: first in the right column */
  const side = $('hc-side'), panel = $('hc-panel'), mq = G.matchMedia ? G.matchMedia('(max-width: 1100px)') : null;
  function place() {
    const narrow = !!(mq && mq.matches);
    if (narrow && panel && card.nextElementSibling !== panel) { panel.parentNode.insertBefore(card, panel); card.classList.add('panel', 'hc-fight-alone'); }
    else if (!narrow && side && side.firstElementChild !== card) { side.insertBefore(card, side.firstChild); card.classList.remove('panel', 'hc-fight-alone'); }
  }
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', place); else if (mq.addListener) mq.addListener(place); }
  place(); tick(); setInterval(tick, 300);
  G.__hcFight = { place, tick };
})(typeof window !== 'undefined' ? window : globalThis);
