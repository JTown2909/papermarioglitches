"""LZS + Bub-ulb helpers (mac_02): trigger list / exit script inspection."""
from seedlib import *
TRIGGER_LIST, TRIGGER_FLOOR_ABOVE, TRIGGER_FLOOR_TOUCH = 0x8015E110, 0x80000, 0x80
EVT_FLAG_PAUSED = 0x02


def exit_triggers(e):
    """(index, collider, flags, running Evt*, script stateFlags, groupFlags, blocked) for floor triggers"""
    out = []
    for i in range(64):
        t = e.u32(TRIGGER_LIST + 4 * i)
        if t == 0:
            continue
        fl = e.u32(t)
        if not fl & (TRIGGER_FLOOR_ABOVE | TRIGGER_FLOOR_TOUCH):
            continue
        sc = e.u32(t + 0x14)
        out.append(dict(i=i, col=e.s32(t + 8), flags=fl, script=sc,
                        st=e.u8(sc) if sc else None, grp=e.u8(sc + 4) if sc else None,
                        pc=hex(e.u32(sc + 0xC)) if sc else None))
    return out


def stored_exit(e):
    """the running floor exit script, if any: dict with col, paused flag"""
    for t in exit_triggers(e):
        if t['script']:
            return dict(col=t['col'], paused=bool(t['st'] & EVT_FLAG_PAUSED), st=t['st'], grp=t['grp'], pc=t['pc'])
    return None


def lz_status(e):
    s = status(e)
    s['floor'] = e.s16(COLLISION + 2); s['below'] = e.s16(COLLISION + 6)
    s['y'] = round(player(e)['y'], 1)
    s['changing'] = bool(e.u32(PLAYER + PS_ANIMFLAGS) & 0x100000)
    s['exit'] = stored_exit(e)
    return s
