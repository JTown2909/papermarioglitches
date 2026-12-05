"""Rebuild the omo_10 save-load start state that data/omo11/goombario_inputs.json starts from, without writing
into the repo's states/.  Stages (run each as its own process, cwd = the bot dir holding pm-jp.z64):
  apglib_mkstate.py warp OUTDIR   nok14_start_goombario.st -> nok_14 left exit patched to omo_10 entry 0,
                                  Goompa (5) the only partner -> OUTDIR/omo10_e0_goompa.st   (same as make_state_omo.py
                                  with PRA_MAP=omo_10 PARTNER=5 ONLY=1 PRA_AREA=16)
  apglib_mkstate.py save OUTDIR   omo10_save.py's inputs: save at the omo_10 save block into OUTDIR/flash/
  apglib_mkstate.py boot OUTDIR   boot_load.py: power on with that flash file -> OUTDIR/omo10_saveload.st"""
import os, struct, sys
from emu import *
from pm import *
stage, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
fl = os.path.join(out, 'flash')
if stage == 'warp':
    e = Emu('pm-jp.z64', os.path.join(out, 'tmpdata'))
    e.load('states/nok14_start_goombario.st'); e.step(0, 0, 0, 2)
    lo, hi = 0x80200000, 0x80400000
    raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
    patched = False
    i = raw.find(b'nok_13\x00')
    while i >= 0:
        s = lo + i
        j = raw.find(struct.pack('>II', s, 2))
        while j >= 0:
            for k, ch in enumerate(b'omo_10\x00\x00'): e.w8(s + k, ch)
            e.w32(lo + j + 4, 0); patched = True
            j = raw.find(struct.pack('>II', s, 2), j + 1)
        i = raw.find(b'nok_13\x00', i + 1)
    assert patched
    for p in range(1, 12): e.w8(PLAYER_DATA + 0x14 + 8 * p, 0)
    e.w8(PLAYER_DATA + 0x14 + 8 * 5, 1); e.w8(PLAYER_DATA + 0x12, 5)
    for f in range(300):
        e.step(0, -80, 0, 2)
        if where(e)[0] == 16 and e.s16(GAME_MODE) == GM_WORLD: break
    for f in range(200): e.step(0, 0, 0, 2)
    print('now in', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12), flush=True)
    e.save(os.path.join(out, 'omo10_e0_goompa.st'))
elif stage == 'save':
    from nav import go_to
    e = Emu('pm-jp.z64', fl)
    e.load(os.path.join(out, 'omo10_e0_goompa.st')); e.step(0, 0, 0, 2)
    print('start', where(e), player(e), flush=True)
    go_to(e, 150, 55, maxf=600, tol=2); print('under block', player(e), flush=True)
    for i in range(10): e.step(0, 0, 0, 2)
    for i in range(6): e.step(A, 0, 0, 2)
    for f in range(1500): e.step(A if f % 10 == 0 else 0, 0, 0, 2)
    for i in range(200): e.step(0, 0, 0, 2)
    print('end', where(e), player(e), 'mode', e.s16(GAME_MODE), flush=True)
elif stage == 'boot':
    e = Emu('pm-jp.z64', fl)
    for f in range(6000):
        m = e.s16(GAME_MODE)
        if m == 4 and where(e)[:2] == (16, 9): break
        e.step(A if f % 20 == 0 else 0, 0, 0, 2)
    for i in range(60): e.step(0, 0, 0, 2)
    print('loaded', where(e), player(e), 'partner', e.s8(PLAYER_DATA + 0x12), 'frame', e.frame, flush=True)
    e.save(os.path.join(out, 'omo10_saveload.st')); e.step(0, 0, 0, 2)
