"""Show a message in Blooper's room (tik_01) and log every frame's rand_int calls while it is held: checks the shake draw count
per frame (2 per drawn shaking glyph), their order, and what else draws. With MSG=0xSSIIII the Blooper trigger's message id
(MSG_MGM_0000 = 0x00080000, found as the SpeakToPlayer / ShowMessage argument in the tik_01 overlay) is replaced by another
message before the walk-in (DIAGNOSTIC setup write, so any message can be drawn in a real speech bubble).
usage: M64P_DBG=1 PYTHONPATH=. msg_probe.py OUT.json HOLD [SEEDHEX] [MSG] [PRESSES]
  PRESSES: comma list of frames (after the message's first draw) on which A is pressed (to page through [Next] / [Wait]).
Run from a work dir with the repo's *.py, harness.so, pm-jp.z64, states/ff_tik01.st (made by ff_map/ff_mkstate.py)."""
import sys, os, json, struct
sys.path.insert(0, os.getcwd())
from fflib import *

OUT, HOLD = sys.argv[1], int(sys.argv[2])
SD = int(sys.argv[3], 16) if len(sys.argv) > 3 and sys.argv[3] != '-' else 0x12345678
MSG = int(sys.argv[4], 16) if len(sys.argv) > 4 and sys.argv[4] != '-' else None
PRESS = set(int(x) for x in sys.argv[5].split(',')) if len(sys.argv) > 5 and sys.argv[5] else set()
# msg_draw.c (appendGfx_message) rand_int return addresses in JP: shake x / shake y (unnamed in the JP symbol list)
SHAKE_X, SHAKE_Y = '8012ffd0', '8012fff0'
MSGSITE = {SHAKE_X, SHAKE_Y}
f = FF('smp')
f.load('states/ff_tik01.st', SD)
e = f.e
patched = []
if MSG is not None:
    # the overlay's script words: find 0x00080000 (MSG_MGM_0000) in the map overlay and replace it (DIAGNOSTIC)
    for a in range(0x80240000, 0x80260000, 4):
        if e.u32(a) == 0x00080000 and e.u32(a - 12) == 0x43 and 0x802C0000 <= e.u32(a - 4) < 0x802E0000:   # Call(api, MSG, ...)
            patched.append(a); e.w32(a, MSG)
m0 = None
for k in range(900):
    r = f.step(0, -80, 0)
    if any(c[0] in MSGSITE or c[0].startswith('msg_play_speech') for c in r['c']): m0 = len(f.rows) - 1; break
rows0 = len(f.rows)
for k in range(HOLD):
    f.step(A if k in PRESS else 0)
fr = []
for r in f.rows[m0:]:
    sh = [c for c in r['c'] if c[0] in MSGSITE]
    fr.append(dict(f=r['f'] - m0, n=r['n'], s0='%08x' % r['s0'], msg=len(sh), sites=[c[0] + '(%d)' % c[1] for c in r['c']]))
json.dump(dict(seed='%08x' % SD, msg=('0x%06x' % MSG) if MSG is not None else '0x080000', patched=['%08x' % a for a in patched],
               first_frame=m0, frames=fr), open(OUT, 'w'), indent=1)
print('patched', ['%08x' % a for a in patched], 'first msg frame', m0)
for x in fr[:8] + fr[-3:]: print(x['f'], x['n'], x['msg'], x['sites'][:4], '...', x['sites'][-3:])
print('msg draws per frame:', [x['msg'] for x in fr])
