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
t = t.replace('/*SHK_WASM*/', open(os.path.join(H, 'shared', 'shake_kernel', 'shake_kernel.wasm.b64')).read().strip(), 1)   # v275: the shaking-line search (shake_live.js)
t = t.replace('/*CHG_CAMS_GCH*/null', open(os.path.join(H, 'readouts', 'data', 'charge_cams_goombario.json')).read().strip(), 1)
t = t.replace('/*CHG_CAMS_FB2*/null', open(os.path.join(H, 'readouts', 'data', 'charge_cams_mario_fb2.json')).read().strip(), 1)
t = t.replace('/*CHG_MARIO_FB2*/null', open(os.path.join(H, 'charge_live', 'mario_ref_fb2.json')).read().strip(), 1)
_lib = os.path.join(H, 'shake_map', 'library', 'build_library.py'); exec(compile(open(_lib).read(), _lib, 'exec'), g := {'__file__': _lib, '__name__': 'build_library'})   # v299: the Shaking text library (a category option; unparsed JSON until chosen)
assert t.count('<!--SHK_LIB-->') == 1
t = t.replace('<!--SHK_LIB-->', g['assets_html']() if os.environ.get('SHK_LIB') != '0' else '', 1)   # SHK_LIB=0: a build without it (tests)
core = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pmrng_core.js')).read()
assert '</script' not in core
standalone = t.replace('/*CORE*/', core)
open(os.path.join(D, 'timeout_timer_standalone.html'), 'w').write(standalone)
# v300: the copy carries the library's clips (#shklib-media) only once - the page itself has them; the Save button puts them back
_mt = '<script type="application/json" id="shklib-media">'
copy = standalone
if _mt in copy:
    _a = copy.index(_mt) + len(_mt); _z = copy.index('</script>', _a)
    copy = copy[:_a] + '/*SHK_MEDIA*/' + copy[_z:]
    assert copy.count(_mt) == 1 and copy.count(_mt + '/*SHK_MEDIA*/') == 1
b64 = base64.b64encode(gzip.compress(copy.encode(), 9, mtime=0)).decode()   # v236: gzipped (the Save button inflates it)
art = standalone.replace('<script id="core-src">', '<script type="text/plain" id="standalone" data-enc="gzip">' + b64 + '</script>\n<script id="core-src">', 1)
open(os.path.join(D, 'timeout_timer.html'), 'w').write(art)
print('standalone', len(standalone), 'artifact', len(art))
