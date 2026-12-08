"""Build the Time Out Timer pages: timeout_timer_standalone.html (open from disk for OBS mode) and the claude.ai
version, which also carries the standalone file (base64) for its Save for OBS mode button."""
import base64, gzip, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'shared'))
from inline import inline
D = os.environ.get('TOT_OUT') or '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer'   # TOT_OUT: another folder (parallel worktrees)
os.makedirs(D, exist_ok=True)
t = inline(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'page_template.html')).read())
H = os.path.dirname(os.path.abspath(__file__))
t = t.replace('/*CHG_CAMS*/null', open(os.path.join(H, 'readouts', 'data', 'charge_cams_mario_route.json')).read().strip(), 1)
t = t.replace('/*CHG_MARIO*/null', open(os.path.join(H, 'charge_live', 'mario_ref.json')).read().strip(), 1)
t = t.replace('/*CHG_WASM*/', open(os.path.join(H, 'charge_live', 'kernel.wasm.b64')).read().strip(), 1)
t = t.replace('/*CHG_CAMS_GCH*/null', open(os.path.join(H, 'readouts', 'data', 'charge_cams_goombario.json')).read().strip(), 1)
t = t.replace('/*CHG_CAMS_FB2*/null', open(os.path.join(H, 'readouts', 'data', 'charge_cams_mario_fb2.json')).read().strip(), 1)
t = t.replace('/*CHG_MARIO_FB2*/null', open(os.path.join(H, 'charge_live', 'mario_ref_fb2.json')).read().strip(), 1)
core = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pmrng_core.js')).read()
assert '</script' not in core
standalone = t.replace('/*CORE*/', core)
open(os.path.join(D, 'timeout_timer_standalone.html'), 'w').write(standalone)
b64 = base64.b64encode(gzip.compress(standalone.encode(), 9, mtime=0)).decode()   # v236: gzipped (the Save button inflates it)
art = standalone.replace('<script id="core-src">', '<script type="text/plain" id="standalone" data-enc="gzip">' + b64 + '</script>\n<script id="core-src">', 1)
open(os.path.join(D, 'timeout_timer.html'), 'w').write(art)
print('standalone', len(standalone), 'artifact', len(art))
# High Caps (charge_live/high_caps.js): the same page with HC_PAGE true and its own title, its Save for OBS file its own
assert standalone.count('const HC_PAGE = /*HC*/false;') == 1
hc = standalone.replace('const HC_PAGE = /*HC*/false;', 'const HC_PAGE = /*HC*/true;', 1).replace('<title>ChargeTime</title>', '<title>High Caps</title>', 1)
# Lakilester / Blooper (high_caps/): the flower read, the fast search (also as the worker's source), Blooper's model, the glue
import json
def _rd(*p): return open(os.path.join(H, *p)).read()
_lm, _ls = _rd('high_caps', 'laki_model.js'), _rd('high_caps', 'laki_search.js')
_extra = ('window.HCX_WORKER_SRC = ' + json.dumps(_lm + '\n' + _ls) + ';\n' + _lm + '\n' + _rd('high_caps', 'laki_flowers.js') + '\n' + _ls + '\n'
          + '(function () { ' + _rd('powerbounce', 'blmodel.js').replace("'use strict';", '') + '\nwindow.blBounces = blBounces; window.blPAtLeast = blPAtLeast; })();\n'
          + _rd('high_caps', 'hc_ext.js') + '\n' + _rd('high_caps', 'hc_live.js') + '\n' + _rd('high_caps', 'laki_route.js'))
# Blooper's Charge read: the profile's camera table and Mario patch (readouts/data/*_bl.json) into charge_live/hc_blcharge.js (High
# Caps only: the timer keeps the placeholders), the glue high_caps/bl_charge.js after hc_live.js
assert hc.count('/*BL_CAMS*/null') == 1 and hc.count('/*BL_MARIO*/null') == 1
hc = (hc.replace('/*BL_CAMS*/null', _rd('readouts', 'data', 'charge_cams_mario_bl.json').strip(), 1)
      .replace('/*BL_MARIO*/null', _rd('readouts', 'data', 'charge_mario_ref_bl.json').strip(), 1))
_extra += '\n' + _rd('high_caps', 'bl_charge.js') + '\n' + _rd('high_caps', 'hc_max.js') + '\n' + _rd('high_caps', 'hc_route.js')
# the Caps panel: its measured tables (high_caps/caps_gen.js) and the panel
_extra += '\nwindow.HC_CAPS_TABLES = ' + _rd('high_caps', 'caps_tables.json').strip() + ';\n' + _rd('high_caps', 'hc_caps.js')
assert '</script' not in _extra
hc = hc.rstrip()
assert hc.endswith('</script>')
hc = hc + '\n<script id="hc-extra">\n' + _extra + '\n</script>\n'
open(os.path.join(D, 'high_caps_standalone.html'), 'w').write(hc)
hb = base64.b64encode(gzip.compress(hc.encode(), 9, mtime=0)).decode()
open(os.path.join(D, 'high_caps.html'), 'w').write(hc.replace('<script id="core-src">', '<script type="text/plain" id="standalone" data-enc="gzip">' + hb + '</script>\n<script id="core-src">', 1))
print('high caps', len(hc))
