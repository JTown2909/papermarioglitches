#!/usr/bin/env python3
"""Decode US (English) messages from the US ROM with the decomp's pm_msg.py charset (CHARSET_STANDARD root).
usage: python3 -I msg_us.py ROM SEC:IDX [...]"""
import sys, os, types
DEC = os.environ.get('DECOMP', 'decomp/pm')     # the decomp checkout (tools/splat_ext/pm_msg.py)
MSG_ROM = 0x1B83000
for name in ('splat', 'splat.segtypes', 'splat.segtypes.segment', 'splat.util', 'pylibyaml'):
    m = types.ModuleType(name); sys.modules[name] = m
sys.modules['splat.segtypes.segment'].Segment = object
sys.modules['splat.util'].options = None
g = {'__name__': 'pm_msg'}
exec(compile(open(os.path.join(DEC, 'tools/splat_ext/pm_msg.py'), encoding='utf-8').read(), 'pm_msg.py', 'exec'), g)
PM = g


def decode(data, pos):
    root = PM['CHARSET_STANDARD']; toks = []
    while data[pos] != 0xFD:
        cs = root; fb = None; p0 = pos
        while True:
            ch = data[pos]
            v = cs.get(ch, cs.get(None)) if isinstance(cs, dict) else None
            if v is None: v = fb
            if isinstance(v, str): toks.append((p0, data[p0:pos + 1].hex(), v)); pos += 1; break
            elif callable(v):
                mk, d = v(data[pos:pos + 16]); toks.append((p0, data[p0:pos + d].hex(), mk)); pos += d; break
            elif isinstance(v, dict):
                if None in cs: fb = cs[None]
                cs = v; pos += 1
            else: raise ValueError((hex(pos), v))
    return toks


def message(rom, sec, idx):
    data = rom[MSG_ROM:MSG_ROM + 0x300000]
    so = int.from_bytes(data[4 * sec:4 * sec + 4], 'big')
    o = int.from_bytes(data[so + 4 * idx:so + 4 * idx + 4], 'big')
    return decode(data, o)


if __name__ == '__main__':
    rom = open(sys.argv[1], 'rb').read()
    for a in sys.argv[2:]:
        s, i = [int(x, 16) for x in a.split(':')]
        t = message(rom, s, i)
        print(a, ''.join(x[2] for x in t))
        print('  bytes', ' '.join(x[1] for x in t))
