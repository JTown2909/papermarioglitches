"""Per-step Mario + Goompa trace capture for the Goompa follow model (apglib_goompa.py).
Replays saved search captures (their raw inputs from their base state, then their WMAX idle steps) and logs, after
every step (= 1 game frame = 2 VIs): Mario pos/flags/animFlags/action, Goompa (partner npc) pos/yaw/moveSpeed/jumpVel/
jumpScale/flags/curFloor/curWall, and the follow globals (JP = US + 0x1C0 for partners.c BSS; npc.c data -0x30):
history index/pointer, tether distance, follow state, D_8010CFCA, the default-surface walking-dust counter
D_80077C14 (Goompa's only: Mario's dust uses surfaces.c) and the landing-dust angle D_80077C10 (+35 per Goompa
landing).  The 40-entry move history ring is dumped at step -1 (before the first input).
usage: apglib_trace.py OUTDIR cap1.json [cap2.json ...]   (writes OUTDIR/<capname>.trace.json; skips existing)
env DUMPCOLL=path: also dump the loaded collision (gCollisionData, as in RAM) of the first capture's base state."""
import json, os, sys, threading
from apglib import Rec
from pm import PLAYER, npcs

HIST, IDX, PTR, TETHER, C4, STATE, CA = 0x8010CEF8, 0x8010D178, 0x8010D17C, 0x8010D180, 0x8010D184, 0x8010D188, 0x8010D18A
DUSTCNT, LANDANG = 0x80077BE4, 0x80077BE0
CAM = 0x800B1D60            # gCameras[0] (curYaw +0x6C, mtxPerspective +0xD4)
GCOLL = 0x800B42C0          # gCollisionData


def partner(e):
    for n in npcs(e):
        if n['id'] == -4: return n['addr']


def snap(e, g):
    p = PLAYER
    m = [e.f32(p + 0x28), e.f32(p + 0x2C), e.f32(p + 0x30), e.u32(p), e.u32(p + 4), e.s8(p + 0xB4), e.f32(p + 0xA8), e.f32(p + 0x80)]
    gp = [e.f32(g + o) for o in (0x38, 0x3C, 0x40, 0x0C, 0x18, 0x1C, 0x14)] + [e.u32(g), e.s16(g + 0x84), e.s16(g + 0x86)] + \
         [e.f32(g + o) for o in (0x60, 0x64, 0x68, 0x10)] + [e.s16(g + 0x8E)]
    cam = [e.f32(CAM + 0x6C)] + [e.f32(CAM + 0xD4 + 4 * k) for k in range(16)]
    v = [e.s32(IDX), e.s32(PTR), e.f32(TETHER), e.s32(C4), e.s16(STATE), e.s16(CA), e.s16(DUSTCNT), round(e.f32(LANDANG), 2)]
    return {'m': m, 'g': gp, 'v': v, 'cam': cam}


def read_collision(e):
    """colliders as stored in RAM: flags, aabb, triangles (v1,v2,v3, e13, e21, e32, normal, oneSided)"""
    vp0, cp, n = e.u32(GCOLL), e.u32(GCOLL + 4), e.s16(GCOLL + 0xC)
    out = []
    for i in range(n):
        c = cp + 0x1C * i
        ab = e.u32(c + 0x10)
        tris = []
        for t in range(e.s16(c + 0xA)):
            tp = e.u32(c + 0xC) + 0x40 * t
            vs = [[e.f32(e.u32(tp + 4 * k) + 4 * j) for j in range(3)] for k in range(3)]
            vec = [[e.f32(tp + 0xC + 12 * k + 4 * j) for j in range(3)] for k in range(4)]
            tris.append(vs + vec + [e.s16(tp + 0x3C)])
        out.append({'id': i, 'flags': e.u32(c), 'aabb': [e.f32(ab + 4 * k) for k in range(6)] if ab else None, 'tris': tris})
    return out


def ring(e):
    return [[e.s8(HIST + 16 * i)] + [e.f32(HIST + 16 * i + 4 + 4 * k) for k in range(3)] for i in range(40)]


def trace_inputs(R, base, inputs, idle):
    R.load(base)
    e = R.e
    g = partner(e)
    out = {'ring0': ring(e), 'g_addr': g, 'steps': [snap(e, g)]}
    for s in list(inputs) + [(0, 0, 0, 2)] * idle:
        R.step(*s)
        out['steps'].append(snap(e, g))
    out['ring_end'] = ring(e)
    return out


if __name__ == '__main__':
    outdir = sys.argv[1]; os.makedirs(outdir, exist_ok=True)
    R = Rec(dbg=False)
    if os.environ.get('DUMPCOLL'):
        c = json.load(open(sys.argv[2])); R.load(c['base'])
        json.dump({'colliders': read_collision(R.e)}, open(os.environ['DUMPCOLL'], 'w')); print('collision dumped')
    for f in sys.argv[2:]:
        op = os.path.join(outdir, os.path.basename(f).replace('.json', '.trace.json'))
        if os.path.exists(op): continue
        c = json.load(open(f))
        res = {}
        th = threading.Thread(target=lambda: res.setdefault('r', trace_inputs(R, c['base'], c['inputs'], c['WMAX'])), daemon=True)
        th.start(); th.join(120)
        if th.is_alive(): print('FROZE', f, flush=True); os._exit(3)
        t = res['r']; t['src'] = f; t['T'] = c['T']
        json.dump(t, open(op, 'w'))
        print('ok', f, len(t['steps']), flush=True)
