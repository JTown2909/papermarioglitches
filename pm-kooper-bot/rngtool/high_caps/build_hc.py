"""Build the High Caps pages (high_caps.html for claude.ai, high_caps_standalone.html to open from disk) on their own, apart from
the Time Out Timer (ChargeTime). High Caps reuses the page engine in ../page_template.html (camera / capture, coin detector, Charge
reader, lightning reader, press-spread learning, beeps), with nothing of High Caps in that file: this script inserts High Caps'
own pieces at fixed anchors (each anchor must occur once, or the build stops):
  high_caps/hc_panel.html    three parts: hc:top (the hidden read reset; the Hit Line goes right under the header), hc:main
                             (the High Caps panel: settings, status) and hc:side (the right column: the Fight card - boss,
                             Boots, mode - then the Caps)
  high_caps/hc_storage.js    HC_PAGE, HC_VERSION (High Caps' own version: the header, the log's "page") and the 'hc-' storage
  high_caps/hc_core.js, hc_blcharge.js   the boss interface, the phase 2 plan, Blooper's Charge profile (inside the page scope)
  three hooks                the coin shine, every capture frame, the coin back after an action
  high_caps/*.js (hc-extra)  Lakilester's flowers, Blooper, phase 2's coin + lightning lock, Route test / Max / Caps
The timer's route list is hidden here: High Caps has no route. usage: python3 high_caps/build_hc.py (TOT_OUT: output folder)"""
import base64, gzip, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); H = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(H, 'shared'))
from inline import inline
D = os.environ.get('TOT_OUT') or '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer'
os.makedirs(D, exist_ok=True)
def rd(*p): return open(os.path.join(H, *p)).read()
t = rd('page_template.html')
def ins(anchor, text, before=False):
    global t
    assert t.count(anchor) == 1, 'anchor not unique: ' + anchor[:60]
    t = t.replace(anchor, (text + anchor) if before else (anchor + text), 1)
ins('.count[hidden] { display: block; visibility: hidden; }\n', '#hc-panel [hidden], #hc-side [hidden] { display: none !important; }\n#route, .cat-row, #cat-none, #side { display: none !important; }\n'
    # the page in two columns: the main column (Hit Line, Reset the read, the High Caps panel, camera) and the Caps column on the right,
    # fixed width and height with its own scroll areas, so the caps / Max updates never move the rest; under 1100 px it stacks below
    '.layout { grid-template-columns: minmax(0, 1fr) clamp(420px, 38vw, 760px) !important; }\n'
    # the runner: "the thing on the right should not be cut off so early. it should be bigger": wider, the full window height,
    # one scroll for the whole column (no split boxes), so the caps list and the Max table show in full
    '#hc-side { position: sticky; top: 12px; max-height: calc(100vh - 24px); display: flex; flex-direction: column; gap: 10px; overflow: auto; overflow-anchor: none; }\n'
    '#hc-side > div { flex: 0 0 auto; max-width: none; }\n'
    '#hc-side table { width: 100%; }\n'
    '#hc-top { display: none !important; }\n'
    # v39: the % box keeps one height whatever its caption says (the post-press review's "on the edge · aimed 100%" wrapped it 6 px taller)
    '.pctb { height: 60px; min-height: 60px; overflow: hidden; } .pctb small { max-height: 2.3em; overflow: hidden; }\n'
    # v26: the Fight card first in the right column (hc_panel.html hc:side, wired by hc_fight.js): the boss, the Boots (ChargeTime's
    # .bootspick look, in a row), the mode, Blooper's mode / Target cap / Hold up to, the first hit; compact, so the Caps table keeps the room
    '#hc-fight { flex: 0 0 auto; display: grid; gap: 8px; padding: 0 0 10px; border-bottom: 1px solid var(--line); }\n'
    '#hc-fight [hidden] { display: none !important; }\n'
    '#hc-fight.hc-fight-alone { padding: 12px 16px; border-bottom: 1px solid var(--line); margin: 0 0 18px; }\n'
    '#hc-fight .hc-fight-head { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }\n'
    '#hc-fight .hc-fight-head h2 { margin: 0; }\n'
    '#hc-fight .bootspick { grid-auto-flow: column; }\n'
    '#hc-fight .hc-fight-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 170px), 1fr)); gap: 8px; }\n'
    '#hc-fight .hc-fight-grid label.f, #hc-fight .hc-fight-dmg label.f { min-width: 0; }\n'
    '#hc-fight #hc-fight-bl { grid-template-columns: repeat(auto-fit, minmax(min(100%, 130px), 1fr)); }\n'
    '#hc-fight #hc-fight-bl > label:first-child { grid-column: 1 / -1; }\n'
    '#hc-fight #hc-fight-bl input { width: 100% !important; }\n'
    '#hc-fight .hc-fight-dmg { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 6px 8px; }\n'
    '#hc-fight .hc-fight-dmg label.f { flex: 0 0 9.5em; }\n'
    '#hc-fight .hc-fight-pm { display: inline-flex; gap: 4px; }\n'
    '#hc-fight .hc-fight-pm button { font: 600 1rem var(--mono); min-width: 2.2em; padding: 5px 8px; border-radius: 6px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; }\n'
    '#hc-fight .hc-fight-pm button:hover { border-color: var(--muted); }\n'
    '#hc-fight .hc-fight-plan { flex: 1 1 14em; min-width: 0; font-size: .82rem; color: var(--muted); line-height: 1.35; align-self: center; }\n'
    # v34 (the runner, after v33: "the layout before was better"): the first hit's plan line is one line (an ellipsis, the whole line in
    # its tooltip), kept with visibility when hidden: no taller than the - / + buttons beside it, so a lock moves nothing and adds no room
    '#hc-fight .hc-fight-plan { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n'
    '#hc-fight .hc-fight-plan[hidden] { display: block !important; visibility: hidden; }\n'
    '#hc-fight #hc-strat { margin: 0; padding: 4px 8px; border-left: 3px solid var(--gold); font-size: .82rem; line-height: 1.5; }\n'
    '@media (max-width: 1100px) { .layout { grid-template-columns: minmax(0, 1fr) !important; } #hc-side { position: static; max-height: none; } }\n'
    # v27 (the runner: "the stuff on the right goes too low to see really so can you move it up slightly"): on desktop the Fight card is
    # one 3-column grid (Boss | Mode | Blooper mode, then Target cap | Hold up to, then the first hit on one line), tighter fields and
    # gaps, and 21 px Caps rows, so the caps the runner aims for (18+ to 23+) are on screen at 1280x720 and 1440x900 without scrolling
    '@media (min-width: 1101px) {\n'
    '  #hc-side { padding: 10px 12px; gap: 6px; top: 8px; max-height: calc(100vh - 16px); }\n'
    '  #hc-fight { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px 8px; padding: 0 0 6px; }\n'
    '  #hc-fight .hc-fight-grid, #hc-fight #hc-fight-bl { display: contents; }\n'
    '  #hc-fight #hc-fight-bl[hidden] { display: none !important; }\n'
    '  #hc-fight #hc-fight-bl > label:first-child { grid-column: auto; }\n'
    '  #hc-fight .hc-fight-head, #hc-fight .hc-fight-dmg, #hc-fight #hc-strat { grid-column: 1 / -1; }\n'
    '  #hc-fight label.f { gap: 1px; font-size: .78rem; }\n'
    '  #hc-fight label.f input, #hc-fight label.f select { padding: 3px 6px; font-size: .86rem; }\n'
    '  #hc-fight .hc-fight-head h2 { font-size: 1rem; }\n'
    '  #hc-fight .bootspick button { padding: 2px 7px; }\n'
    '  #hc-fight .hc-fight-dmg { align-items: center; flex-wrap: nowrap; }\n'
    '  #hc-fight .hc-fight-dmg label.f { flex: 0 0 auto; display: flex; align-items: center; gap: 6px; white-space: nowrap; }\n'
    '  #hc-fight .hc-fight-dmg label.f input { width: 4em; }\n'
    '  #hc-fight .hc-fight-pm button { padding: 2px 7px; font-size: .9rem; }\n'
    '  #hc-fight .hc-fight-plan { font-size: .76rem; line-height: 1.25; }\n'
    '  #hc-fight #hc-strat { padding: 2px 8px; font-size: .76rem; line-height: 1.35; }\n'
    '  #hc-caps .hc-ct th, #hc-caps .hc-ct td { height: 21px !important; line-height: 21px !important; }\n'
    '}\n')
# High Caps' own version (high_caps/hc_storage.js HC_VERSION): the header shows it, the session log's "page" says "HighCaps vN" (v17: the
# runner wants the tool name first, no space; logs before v17 say "High Caps vN")
assert t.count("const VERSION = 'v") == 1
t = t.replace("const VERSION = 'v", "const VERSION = 'HighCaps ' + HC_VERSION;   // High Caps (build_hc.py); the timer's own, unused here:\nconst TOT_VERSION = 'v", 1)
assert t.count("{ const e = document.getElementById('ver'); if (e) e.textContent = VERSION; }") == 1
t = t.replace("{ const e = document.getElementById('ver'); if (e) e.textContent = VERSION; }", "{ const e = document.getElementById('ver'); if (e) { e.textContent = HC_VERSION; e.title = 'High Caps version'; } }", 1)
# the Hit Line (the timeline strip) right under the header (hc16; hc14-hc15 put it above the header), then the High Caps panel
hp = rd('high_caps', 'hc_panel.html'); a, b, c = hp.index('<!--hc:top'), hp.index('<!--hc:main'), hp.index('<!--hc:side')
HL = '  <section class="panel">\n    <div class="row" style="justify-content:space-between; align-items:center">\n      <h2 style="margin:0">Hit Line</h2>'
assert t.count(HL) == 1; i = t.index(HL); j = t.index('  </section>\n', i) + len('  </section>\n'); hit = t[i:j]; t = t[:i] + t[j:]
# the runner: "move the entire row that starts with download log to under the timeline": Download session log, Reset seed, Erase log
SB = '      <div class="row" id="status-btns">'
assert t.count(SB) == 1; i = t.index(SB); j = t.index('      </div>\n', i) + len('      </div>\n'); row = t[i:j]; t = t[:i] + t[j:]
hit = hit[:hit.rindex('  </section>')] + row.replace('<div class="row" id="status-btns">', '<div class="row" id="status-btns" style="margin-top:10px">', 1) + '  </section>\n'
# the runner (hc16): "high caps should be at the top of the page": the header (High Caps + version) first, then the Hit Line
ins('  </header>\n', hit + hp[a:b])
ins('  <section class="panel cat-none" id="cat-none">', hp[b:c], before=True)
ins('<aside class="panel side" id="side"', hp[c:], before=True)
ins('const coreText = document.getElementById(\'core-src\').textContent;', rd('high_caps', 'hc_storage.js'), before=True)
ins('/*@include charge_live/fbbolt_live.js*/\n', '/*@include high_caps/hc_core.js*/\n/*@include high_caps/hc_blcharge.js*/\n/*@include high_caps/hc_lkcharge.js*/\n/*@include high_caps/hc_fb2sc_core.js*/\n')
ins('function addShine(t, auto) {\n', "  if (auto && HC_PAGE && typeof window.hcxShine === 'function') window.hcxShine(t);     // High Caps: the coin (high_caps/hc_live.js, hc_fb2.js)\n")
ins('  if (typeof fbp1Frame === \'function\') fbp1Frame(t, present);     // v132: Final Bowser Phase 1 to its T2 Power Bounce (fbp1_live.js)\n',
    "  if (HC_PAGE && typeof window.hcxFrame === 'function') window.hcxFrame(t, present);     // High Caps: flowers, coin, lightning (high_caps/hc_live.js, hc_fb2.js)\n")
ins('function coinBack(hiddenMs) {\n', "  if (HC_PAGE && typeof window.hcxCoinBack === 'function') window.hcxCoinBack(hiddenMs);\n")
ins('function stripData() {\n', "  if (HC_PAGE && typeof window.hcxStripData === 'function') { const o = window.hcxStripData(); if (o) return o; }     // High Caps: its plan on the strip (high_caps/hc_strip.js)\n")
ins('function lockBadgeState() {\n', "  if (HC_PAGE && typeof window.hcxLockBadge === 'function') { const o = window.hcxLockBadge(); if (o) return o; }     // High Caps v31: its bosses' own locks on the badge (high_caps/hc_count.js; 15:07 console: Blooper locked, the badge said NOT LOCKED)\n")
ins('function loop() { drawStrip();', " if (HC_PAGE && typeof window.hcxStripOverlay === 'function') window.hcxStripOverlay();")
assert t.count('<title>ChargeTime</title>') == 1
t = t.replace('<title>ChargeTime</title>', '<title>High Caps</title>', 1)
t = inline(t)
for k, f in [('/*CHG_CAMS*/null', ('readouts', 'data', 'charge_cams_mario_route.json')), ('/*CHG_MARIO*/null', ('charge_live', 'mario_ref.json')),
             ('/*CHG_CAMS_GCH*/null', ('readouts', 'data', 'charge_cams_goombario.json')), ('/*CHG_CAMS_FB2*/null', ('readouts', 'data', 'charge_cams_mario_fb2.json')),
             ('/*CHG_MARIO_FB2*/null', ('charge_live', 'mario_ref_fb2.json')), ('/*BL_CAMS*/null', ('readouts', 'data', 'charge_cams_mario_bl.json')),
             ('/*BL_MARIO*/null', ('readouts', 'data', 'charge_mario_ref_bl.json')), ('/*LK_MARIO*/null', ('readouts', 'data', 'charge_mario_ref_lk.json'))]:
    assert t.count(k) == 1, k
    t = t.replace(k, rd(*f).strip(), 1)
t = t.replace('/*CHG_WASM*/', rd('charge_live', 'kernel.wasm.b64').strip(), 1)
core = rd('pmrng_core.js'); assert '</script' not in core
hc = t.replace('/*CORE*/', core)
# the extra modules (also the Lakilester worker's source)
lm, ls = rd('high_caps', 'laki_model.js'), rd('high_caps', 'laki_search.js')
extra = ('window.HCX_WORKER_SRC = ' + json.dumps(lm + '\n' + ls) + ';\n' + lm + '\n' + rd('high_caps', 'laki_flowers.js') + '\n' + ls + '\n'
         + '(function () { ' + rd('powerbounce', 'blmodel.js').replace("'use strict';", '') + '\nwindow.blBounces = blBounces; window.blPAtLeast = blPAtLeast; })();\n'
         + '(function () { ' + rd('powerbounce', 'fb2model.js').replace("'use strict';", '') + '\nwindow.fb2mBounces = fb2Bounces; window.fb2mLightAt = lightAt; })();\n'
         + rd('high_caps', 'hc_boots.js') + '\n' + rd('high_caps', 'hc_ext.js') + '\n' + rd('high_caps', 'hc_live.js') + '\n' + rd('high_caps', 'laki_route.js') + '\n'
         + rd('high_caps', 'bl_charge.js') + '\n' + rd('high_caps', 'laki_charge.js') + '\n' + rd('high_caps', 'hc_fb2.js') + '\n' + rd('high_caps', 'hc_fb2sc.js') + '\n' + 'window.HCSC_WORKER_SRC = ' + json.dumps(rd('charge_live', 'nbg_model.js') + '\n' + rd('high_caps', 'hc_fb2sc.js')) + ';\n' + rd('high_caps', 'hc_fb2sc_page.js') + '\n' + rd('high_caps', 'hc_max.js') + '\n' + rd('high_caps', 'hc_count.js') + '\n' + rd('high_caps', 'hc_route.js') + '\n' + rd('high_caps', 'spike_plan.js')
         + '\n' + rd('high_caps', 'hc_strip.js')
         # v22: Blooper's message read (the shake search kernel and the detection template inlined)
         + '\nwindow.BLMSG_WASM = ' + json.dumps(rd('shared', 'shake_kernel', 'shake_kernel.wasm.b64').strip()) + '; window.BLMSG_TMPL = ' + json.dumps(rd('high_caps', 'bl_msg_tmpl.b64').strip()) + ';\n'
         + rd('high_caps', 'bl_msg.js') + '\n' + rd('high_caps', 'bl_msg_live.js')
         # v24: the Blooper plan (the fastest kill: guidance, HP tracking, Goombario's advice, the expected-time frame)
         + '\n' + rd('high_caps', 'bl_plan.js')
         # v23: attack badges and Mario's HP from the HUD
         + '\nwindow.HC_HP_DIGITS = ' + rd('high_caps', 'hp_digits.json').strip() + ';\n' + rd('high_caps', 'hc_badges.js')
         + '\nwindow.HC_CAPS_TABLES = ' + rd('high_caps', 'caps_tables.json').strip() + ';\n' + rd('high_caps', 'hc_caps.js')
         # v26: the Fight card on top of the right column (moves the boss / boots / mode / Blooper mode / first-hit controls into it)
         + '\n' + rd('high_caps', 'hc_fight.js'))
# v17: the saved log says what it is (hc_count.js __hcLogMeta / __hcLogName), High Caps build only: "tool": "HighCaps" as the first key,
# boss / mode / bosses after "page", the file named HighCaps-v17-<boss>-<date>_<time>.json. Anchored on the log writer's line (the one
# with events: SLOG) so a change elsewhere in that line (e.g. ChargeTime's own "tool") does not break it
import re
i = hc.index('events: SLOG, chargeCaptures'); a = hc.rindex('\n', 0, i) + 1; b = hc.index('\n', i); line = hc[a:b]
assert line.count('JSON.stringify({') == 1 and line.count('page: VERSION,') == 1, 'log writer anchor'
line = re.sub(r"tool: '[A-Za-z ]*', ?", '', line)
line = line.replace('JSON.stringify({', "JSON.stringify({ tool: 'HighCaps',", 1).replace('page: VERSION,', 'page: VERSION, ...(window.__hcLogMeta ? window.__hcLogMeta() : {}),', 1)
hc = hc[:a] + line + hc[b:]
LF = 'function logFileName(d) {'
assert hc.count(LF) == 1, 'log name anchor'
hc = hc.replace(LF, LF + ' if (window.__hcLogName) return window.__hcLogName(d);', 1)
assert '</script' not in extra
hc = hc.rstrip(); assert hc.endswith('</script>')
extra += "\n{ const r = document.getElementById('reset'), h = document.getElementById('hc-reset'); if (r && h) r.addEventListener('click', () => h.click()); }     // the timer's Reset seed also resets the High Caps read\n"
hc = hc + '\n<script id="hc-extra">\n' + extra + '\n</script>\n'
assert 'ChargeTime</title>' not in hc
open(os.path.join(D, 'high_caps_standalone.html'), 'w').write(hc)
hb = base64.b64encode(gzip.compress(hc.encode(), 9, mtime=0)).decode()
open(os.path.join(D, 'high_caps.html'), 'w').write(hc.replace('<script id="core-src">', '<script type="text/plain" id="standalone" data-enc="gzip">' + hb + '</script>\n<script id="core-src">', 1))
print('high caps', len(hc))
