/* Shaking text library (shake_map/library): renders library_data.json into a container.
 *   ShakeLib.render(container, data, media)  data: library_data.json; media: { "<id>": "<img src>" } (data: URIs or paths)
 *   ShakeLib.mount(container)                 reads <script type="application/json" id="shklib-data"> and (optional)
 *                                             id="shklib-media" the first time it is called (lazy: nothing is parsed or decoded
 *                                             before the tab opens), then renders. Later calls do nothing.
 * The filter (All / Mandatory / Optional / Depends) and the search box only hide cards; GIFs load as their area is opened.
 * Real clips are animated WebP (source: "console" = the runner's own recording, "emulator" = the real scene on the JP ROM); clip_note says
 * where each came from, or why a line is still a stand-in.
 * "Real clips: X of N mandatory" at the top counts the mandatory lines whose entry has clip: "real"; each card has a REAL CLIP / STAND-IN badge.
 * v301: entries with "group": "<key>" are drawn as ONE card from data.groups[<key>] (its description, speaker, area, trigger, verdict and one
 * representative clip), at the place of the group's first line, with a collapsible list of its lines (message name, JP text, frames; no media).
 * The counts at the top still count lines, and say how many of them are in a group card.
 * v311: the cards are in story order, not by area: each entry has "story" (the GB_StoryProgress value its script runs at, or first allows it,
 * with a fraction for the order inside a scene), "story_name" and "chapter" (a key of data.chapters, in story order: the prologue, each
 * chapter, the Peach intermissions between them, the epilogue, unused); one collapsible section per chapter that has lines, and the area on
 * each card. "cats" holds the notes for the runner's other routes (glitchless, en_cc) where a line differs there. */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const VLABEL = { mandatory: 'MANDATORY', optional: 'OPTIONAL', depends: 'DEPENDS' };
  const CATL = { glitchless: 'Glitchless', en_cc: 'Any% English (Crooked Cartridge)' };
  const story = e => e.story_name ? '<span class="sl-story" title="GB_StoryProgress when it shows">' + esc(e.story_name.replace(/^STORY_/, '')) + '</span>' : '';
  const cats = e => e.cats ? Object.keys(e.cats).map(k => '<div class="sl-cat"><b>' + esc(CATL[k] || k) + ':</b> ' + esc(e.cats[k]) + '</div>').join('') : '';

  // clip: "real" (the actual cutscene) or "stand-in" (the line rendered in Blooper's room, or text only); missing = stand-in
  const isReal = e => e.clip === 'real';
  const clipBadge = e => isReal(e) ? '<span class="sl-clip real" title="A real clip of the scene (' + (e.source === 'console' ? 'a console recording' : 'the emulator') + ')">REAL CLIP</span>'
    : '<span class="sl-clip" title="Stand-in: ' + (e.gif ? 'the line rendered in Blooper\'s room, not the real scene' : 'no clip yet, text only') + '">STAND-IN</span>';

  function card(e, media) {
    const src = media && e.gif ? media[e.gif] : null;
    const fr = e.frames_known == null ? 'n/a (' + esc(e.effect) + ': no seed read model)'
      : '<b>' + e.frames_known + '</b> (known layout) / <b>' + e.frames_relative + '</b> (relative)';
    return '<div class="sl-e' + (src ? '' : ' sl-noimg') + '" data-v="' + e.verdict + '" data-q="' +
      esc(qOf(e)) + '">' +
      (src ? '<div class="sl-media"><img alt="' + esc(e.speaker) + ' text box" data-src="' + esc(src) + '" width="' + (e.w || '') + '" height="' + (e.h || '') + '"></div>' : '') +
      '<div><div class="sl-head"><span class="sl-badge ' + e.verdict + '">' + VLABEL[e.verdict] + '</span>' + clipBadge(e) + '<span class="sl-speaker">' + esc(e.speaker) +
      '</span><span class="sl-trig">' + esc(e.trigger) + '</span><span class="sl-id">' + esc(e.name || '(no name)') + ' ' + esc(e.id) + ' · ' + esc(e.room) + '</span></div>' +
      '<div class="sl-where">' + esc(e.area) + story(e) + '</div>' +
      '<div class="sl-when">' + esc(e.when) + '</div>' +
      '<div class="sl-gist">' + esc(e.gist) + '</div>' +
      '<div class="sl-jp" lang="ja">' + esc(e.jp) + '</div>' +
      '<div class="sl-meta">page ' + esc(e.page) + ' · ' + esc(e.effect) + ' · frames for a seed read: ' + fr +
      (e.pages_rng > 1 ? ' · ' + e.pages_rng + ' pages draw RNG' : '') + (src ? '' : ' · text only (no GIF)') +
        (e.clip_note ? ' · ' + esc(e.clip_note) : '') + '</div>' +
      (e.note ? '<div class="sl-note">' + esc(e.note) + '</div>' : '') + cats(e) + '</div></div>';
  }

  const frames = e => e.frames_known == null ? 'n/a' : e.frames_known + ' / ' + e.frames_relative;
  const qOf = e => (e.speaker + ' ' + e.when + ' ' + e.gist + ' ' + e.room + ' ' + e.area + ' ' + e.name + ' ' + e.id + ' ' + e.jp).toLowerCase();
  // one card for a group of lines (v301: Koopa Koot's favours); L: the group's entries in data order
  function groupCard(k, g, L, media) {
    const src = media && g.gif ? media[g.gif] : null;
    return '<div class="sl-e sl-group' + (src ? '' : ' sl-noimg') + '" data-v="' + g.verdict + '" data-g="' + esc(k) + '" data-q="' +
      esc((g.title + ' ' + g.speaker + ' ' + g.trigger + ' ' + g.room + ' ' + g.desc + ' ' + L.map(qOf).join(' ')).toLowerCase()) + '">' +
      (src ? '<div class="sl-media"><img alt="' + esc(g.speaker) + ' text box" data-src="' + esc(src) + '" width="' + (g.w || '') + '" height="' + (g.h || '') + '"></div>' : '') +
      '<div><div class="sl-gtitle">' + esc(g.title) + '</div>' +
      '<div class="sl-head"><span class="sl-badge ' + g.verdict + '">' + VLABEL[g.verdict] + '</span>' + clipBadge(g) + '<span class="sl-speaker">' + esc(g.speaker) +
      '</span><span class="sl-trig">' + esc(g.trigger) + '</span><span class="sl-id">' + L.length + ' lines</span></div>' +
      '<div class="sl-where">' + esc(g.area) + ' · ' + esc(g.room) + story(L[0]) + '</div>' +
      '<div class="sl-gist">' + esc(g.desc) + '</div>' +
      '<div class="sl-meta">frames for a seed read (known layout / relative): ' + Math.min(...L.map(e => e.frames_known == null ? 99 : e.frames_known)) + ' to ' +
        Math.max(...L.map(e => e.frames_known || 0)) + ' / ' + Math.min(...L.map(e => e.frames_relative == null ? 99 : e.frames_relative)) + ' to ' + Math.max(...L.map(e => e.frames_relative || 0)) +
        (g.clip_note ? ' · ' + esc(g.clip_note) : '') + '</div>' +
      '<details class="sl-glist"><summary>Show all ' + L.length + ' lines</summary><ol>' + L.map(e =>
        '<li data-q="' + esc(qOf(e)) + '"><span class="sl-gname">' + esc(e.name || '(no name)') + ' ' + esc(e.id) + '</span> <span class="sl-gfr">page ' + esc(e.page) +
        ' · frames ' + frames(e) + '</span><div class="sl-jp" lang="ja">' + esc(e.jp) + '</div></li>').join('') + '</ol></details></div></div>';
  }

  function render(root, data, media) {
    const E = data.entries.slice().sort((a, b) => a.story - b.story), cnt = { mandatory: 0, optional: 0, depends: 0 };
    E.forEach(e => cnt[e.verdict]++);
    // v311: one section per chapter (data.chapters, in story order), the cards in story order inside it
    const CH = data.chapters || [], title = {}; CH.forEach(c => { title[c.key] = c.title; });
    const byArea = {}; E.forEach(e => { (byArea[e.chapter] = byArea[e.chapter] || []).push(e); });
    const areas = CH.map(c => c.key).filter(k => byArea[k]);
    root.classList.add('shklib');
    const G = data.groups || {};
    const gNote = Object.keys(G).map(k => { const n = E.filter(e => e.group === k).length; return n ? n + ' of them ' + esc(G[k].title.split(':')[0]) + ', shown as one card' : ''; }).filter(x => x).join('; ');
    // the cards of an area: each group's card at the place of its first line
    const cards = L => { const seen = {}; return L.map(e => { if (!(e.group && G[e.group])) return card(e, media); if (seen[e.group]) return ''; seen[e.group] = 1;
      return groupCard(e.group, G[e.group], E.filter(x => x.group === e.group), media); }).join(''); };
    const realM = E.filter(e => e.verdict === 'mandatory' && isReal(e)).length;
    root.innerHTML = '<h2>Shaking text library</h2><div class="sl-clips" role="status">Real clips: <b>' + realM + '</b> of <b>' + cnt.mandatory +
      '</b> mandatory</div><p class="sl-intro">' + data.intro + '</p>' +
      '<div class="sl-bar"><span class="sl-filter" role="group" aria-label="Filter">' +
      ['all', 'mandatory', 'optional', 'depends'].map(v => '<button type="button" data-f="' + v + '" aria-pressed="' + (v === 'all') + '">' +
        (v === 'all' ? 'All' : v[0].toUpperCase() + v.slice(1)) + '</button>').join(' ') + '</span>' +
      '<span class="sl-count">' + E.length + ' lines' + (gNote ? ' (' + gNote + ')' : '') + ': <b>' + cnt.mandatory + '</b> mandatory · <b>' + cnt.optional + '</b> optional · <b>' +
      cnt.depends + '</b> depends</span><input class="sl-search" type="search" placeholder="Search speaker, room, text…" aria-label="Search"></div>' +
      areas.map(a => { const L = byArea[a]; const m = L.filter(e => e.verdict === 'mandatory').length, ng = L.filter(e => e.group && G[e.group]).length;
        const nc = L.length - ng + new Set(L.filter(e => e.group && G[e.group]).map(e => e.group)).size;
        return '<details class="sl-area sl-chapter" data-ch="' + esc(a) + '"' + (m || nc < 12 ? ' open' : '') + '><summary>' + esc(title[a] || a) + '<span class="sl-acount">' + L.length +
          ' lines' + (m ? ', ' + m + ' mandatory' : '') + (ng ? ', ' + ng + ' in one card' : '') + '</span></summary><div class="sl-list">' + cards(L) + '</div></details>'; }).join('');
    const load = d => d.querySelectorAll('img[data-src]').forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
    root.querySelectorAll('details.sl-area').forEach(d => { if (d.open) load(d); d.addEventListener('toggle', () => { if (d.open) load(d); }); });
    let f = 'all', q = '';
    const apply = () => {
      root.querySelectorAll('details.sl-area').forEach(d => { let n = 0;
        d.querySelectorAll('.sl-e').forEach(c => { const ok = (f === 'all' || c.dataset.v === f) && (!q || c.dataset.q.indexOf(q) >= 0);
          c.classList.toggle('sl-hidden', !ok); if (ok) n++;
          if (c.dataset.g) { let gm = 0; c.querySelectorAll('.sl-glist li').forEach(li => { const h = !!q && li.dataset.q.indexOf(q) < 0; li.classList.toggle('sl-hidden', h); if (!h) gm++; });
            const gl = c.querySelector('.sl-glist'); if (q && ok && gm) gl.open = true; } });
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
