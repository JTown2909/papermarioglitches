"""magical-seed dupe helpers. start states: make_state2.py, then MAC02_ENTRY=3 make_state_mac02.py, copy
states/mac02_start.st to /dev/shm/seedstates/mac02_e3.st; bubulb_front.st = jump into the planter and stand at
(129.5, 20, 480) facing Bub-ulb (see seed_make_bombette.py for the same steps).
 (jp 1.0 addresses from pmret/papermario ver/jp/symbol_addrs.txt)."""
import math
from emu import *
from pm import *

AREA_MAC, MAP_MAC_02, MAP_MAC_03 = 1, 3, 4   # where() map index: machi=0, mac_00=1, mac_01=2, mac_02=3, ...
ITEM_MAGICAL_SEED1 = 0x2B
GF_SEED1_WORD, GF_SEED1_BIT = SAVE + 0xFB0 + 4 * (0x11B // 32), 0x11B % 32   # GF_MAC02_Gift_MagicalSeed1
KEY_ITEMS = PLAYER_DATA + 0x74                # s16[32]
PS_INPUT_DISABLED_COUNT = PLAYER + 0x15       # s8
PS_FLAG_INPUT_DISABLED = 0x2000
MSG_CLOSED = 0x802DB264                       # bool (s32) shared by every ShowMessage*/SpeakToPlayer call
CUR_PRINT_CTX = 0x802DB260                    # gCurrentPrintContext
PRINTERS, PRINTER_SIZE = 0x80159C70, 0x514    # gMessagePrinters[3] (jp size)
P_MSGID, P_WINSTATE, P_STATEFLAGS, P_WRITEBACK = 0x08, 0x4B8, 0x4BC, 0x4C4
ENCOUNTER_STATE = 0x8009A5E0
SIGNPOST = (-375.0, 0.0, 190.0)
BUBULB = (150.0, 20.0, 500.0)


def seed_flag(e):
    return (e.u32(GF_SEED1_WORD) >> GF_SEED1_BIT) & 1


def key_items(e):
    return [e.s16(KEY_ITEMS + 2 * i) for i in range(32) if e.s16(KEY_ITEMS + 2 * i) != 0]


def n_seeds(e):
    return key_items(e).count(ITEM_MAGICAL_SEED1)


def printers(e):
    out = []
    for i in range(3):
        p = PRINTERS + i * PRINTER_SIZE
        sf = e.u32(p + P_STATEFLAGS)
        if sf & 2:   # MSG_STATE_FLAG_2: active/drawn
            out.append((i, hex(e.u32(p + P_MSGID)), e.u8(p + P_WINSTATE), hex(sf), hex(e.u32(p + P_WRITEBACK))))
    return out


def status(e):
    p = player(e)
    return dict(map=where(e), mode=e.s16(GAME_MODE), x=round(p['x'], 1), z=round(p['z'], 1), act=p['action'],
                cnt=e.s8(PS_INPUT_DISABLED_COUNT), dis=int(bool(p['flags'] & PS_FLAG_INPUT_DISABLED)),
                closed=e.u32(MSG_CLOSED), enc=e.s32(ENCOUNTER_STATE), flag=seed_flag(e), seeds=n_seeds(e),
                pr=printers(e))


def stick_to(e, tx, tz, mag=80):
    """stick (x, y) pointing mario at world (tx, tz), camera looking toward -z"""
    p = player(e)
    dx, dz = tx - p['x'], tz - p['z']
    d = math.hypot(dx, dz)
    if d < 1e-3:
        return 0, 0, d
    return int(round(mag * dx / d)), int(round(-mag * dz / d)), d


def walk_to(e, tx, tz, tol=4.0, mag=80, maxf=400, btn=0):
    for i in range(maxf):
        sx, sy, d = stick_to(e, tx, tz, mag if True else mag)
        if d < tol:
            return True
        m = mag if d > 25 else max(20, int(mag * d / 25))
        sx, sy, d = stick_to(e, tx, tz, m)
        e.step(btn, sx, sy, 2)
    return False
