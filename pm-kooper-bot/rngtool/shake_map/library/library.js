/* Shaking text library (shake_map/library): renders library_data.json into a container.
 *   ShakeLib.render(container, data, media)  data: library_data.json; media: { "<id>": "<img src>" } (data: URIs or paths)
 *   ShakeLib.mount(container)                 reads <script type="application/json" id="shklib-data"> and (optional)
 *                                             id="shklib-media" the first time it is called (lazy: nothing is parsed or decoded
 *                                             before the tab opens), then renders. Later calls do nothing.
 * The filter (All / Mandatory / Optional / Depends) and the search box only hide cards; GIFs load as their area is opened.
 * Real clips are animated WebP (source: "console" = the runner's own recording, "emulator" = the real scene on the JP ROM); clip_note says
 * where each came from, or why a line is still a stand-in.
 * "Real clips: X of N mandatory" at the top counts the mandatory lines whose entry has clip: "real"; each card has a REAL CLIP / STAND-IN badge. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const VLABEL = { mandatory: 'MANDATORY', optional: 'OPTIONAL', depends: 'DEPENDS' };

  // clip: "real" (the actual cutscene) or "stand-in" (the line rendered in Blooper's room, or text only); missing = stand-in
  const isReal = e => e.clip === 'real';
  const clipBadge = e => isReal(e) ? '<span class="sl-clip real" title="A real clip of the scene (' + (e.source === 'console' ? 'a console recording' : 'the emulator') + ')">REAL CLIP</span>'
    : '<span class="sl-clip" title="Stand-in: ' + (e.gif ? 'the line rendered in Blooper\'s room, not the real scene' : 'no clip yet, text only') + '">STAND-IN</span>';

  function card(e, media) {
    const src = media && e.gif ? media[e.gif] : null;
    const fr = e.frames_known == null ? 'n/a (' + esc(e.effect) + ': no seed read model)'
      : '<b>' + e.frames_known + '</b> (known layout) / <b>' + e.frames_relative + '</b> (relative)';
    return '<div class="sl-e' + (src ? '' : ' sl-noimg') + '" data-v="' + e.verdict + '" data-q="' +
      esc((e.speaker + ' ' + e.when + ' ' + e.gist + ' ' + e.room + ' ' + e.name + ' ' + e.id + ' ' + e.jp).toLowerCase()) + '">' +
      (src ? '<div class="sl-media"><img alt="' + esc(e.speaker) + ' text box" data-src="' + esc(src) + '" width="' + (e.w || '') + '" height="' + (e.h || '') + '"></div>' : '') +
      '<div><div class="sl-head"><span class="sl-badge ' + e.verdict + '">' + VLABEL[e.verdict] + '</span>' + clipBadge(e) + '<span class="sl-speaker">' + esc(e.speaker) +
      '</span><span class="sl-trig">' + esc(e.trigger) + '</span><span class="sl-id">' + esc(e.name || '(no name)') + ' ' + esc(e.id) + ' · ' + esc(e.room) + '</span></div>' +
      '<div class="sl-when">' + esc(e.when) + '</div>' +
      '<div class="sl-gist">' + esc(e.gist) + '</div>' +
      '<div class="sl-jp" lang="ja">' + esc(e.jp) + '</div>' +
      '<div class="sl-meta">page ' + esc(e.page) + ' · ' + esc(e.effect) + ' · frames for a seed read: ' + fr +
      (e.pages_rng > 1 ? ' · ' + e.pages_rng + ' pages draw RNG' : '') + (src ? '' : ' · text only (no GIF)') +
        (e.clip_note ? ' · ' + esc(e.clip_note) : '') + '</div>' +
      (e.note ? '<div class="sl-note">' + esc(e.note) + '</div>' : '') + '</div></div>';
  }

  function render(root, data, media) {
    const E = data.entries, cnt = { mandatory: 0, optional: 0, depends: 0 };
    E.forEach(e => cnt[e.verdict]++);
    const areas = []; const byArea = {};
    E.forEach(e => { if (!byArea[e.area]) { byArea[e.area] = []; areas.push(e.area); } byArea[e.area].push(e); });
    areas.sort((a, b) => data.area_order.indexOf(a) - data.area_order.indexOf(b));
    root.classList.add('shklib');
    const realM = E.filter(e => e.verdict === 'mandatory' && isReal(e)).length;
    root.innerHTML = '<h2>Shaking text library</h2><div class="sl-clips" role="status">Real clips: <b>' + realM + '</b> of <b>' + cnt.mandatory +
      '</b> mandatory</div><p class="sl-intro">' + data.intro + '</p>' +
      '<div class="sl-bar"><span class="sl-filter" role="group" aria-label="Filter">' +
      ['all', 'mandatory', 'optional', 'depends'].map(v => '<button type="button" data-f="' + v + '" aria-pressed="' + (v === 'all') + '">' +
        (v === 'all' ? 'All' : v[0].toUpperCase() + v.slice(1)) + '</button>').join(' ') + '</span>' +
      '<span class="sl-count">' + E.length + ' lines: <b>' + cnt.mandatory + '</b> mandatory · <b>' + cnt.optional + '</b> optional · <b>' +
      cnt.depends + '</b> depends</span><input class="sl-search" type="search" placeholder="Search speaker, room, text…" aria-label="Search"></div>' +
      areas.map(a => { const L = byArea[a]; const m = L.filter(e => e.verdict === 'mandatory').length;
        return '<details class="sl-area"' + (m || L.length < 12 ? ' open' : '') + '><summary>' + esc(a) + '<span class="sl-acount">' + L.length +
          ' lines' + (m ? ', ' + m + ' mandatory' : '') + '</span></summary><div class="sl-list">' + L.map(e => card(e, media)).join('') + '</div></details>'; }).join('');
    const load = d => d.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
    root.querySelectorAll('details.sl-area').forEach(d => { if (d.open) load(d); d.addEventListener('toggle', () => { if (d.open) load(d); }); });
    let f = 'all', q = '';
    const apply = () => {
      root.querySelectorAll('details.sl-area').forEach(d => { let n = 0;
        d.querySelectorAll('.sl-e').forEach(c => { const ok = (f === 'all' || c.dataset.v === f) && (!q || c.dataset.q.indexOf(q) >= 0);
          c.classList.toggle('sl-hidden', !ok); if (ok) n++; });
        d.classList.toggle('sl-hidden', n === 0); if (n && (f !== 'all' || q) && !d.open) { d.open = true; } });
    };
    root.querySelectorAll('.sl-filter button').forEach(b => b.addEventListener('click', () => {
      f = b.dataset.f; root.querySelectorAll('.sl-filter button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); }));
    root.querySelector('.sl-search').addEventListener('input', ev => { q = ev.target.value.trim().toLowerCase(); apply(); });
  }

  let mounted = false;
  function mount(root) {
    if (mounted) return; mounted = true;
    const d = document.getElementById('shklib-data'), m = document.getElementById('shklib-media');
    render(root, JSON.parse(d.textContent), m ? JSON.parse(m.textContent) : null);
  }
  window.ShakeLib = { render, mount };
})();
