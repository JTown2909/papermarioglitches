"""alloclib room assets from the ROM: the JP asset table (ROM 0x1E00020, AssetHeader {name[16], offset,
compressedLength, decompressedLength}, 0x1C each; the first entry's offset = table size 0x7118) and the map list's
background names (world.c gAreas MAP(...) .bgName).  For every map: the general-heap requests of a map (re)load:
  load_asset_by_name(X): heap_malloc(0x7118) table -> general_heap_malloc(compressed X) -> heap_free(table)
  shape: load, decode_yay0 into the static gMapShapeData, free the compressed copy
  bg (if the map has one): load_map_bg -> load, decode into the bg buffer, free the compressed copy
  hit: load_map_hit_asset -> load compressed, malloc decompressed, decode, free compressed (collision data kept
       in the static collision heap)
  tex: get_asset_offset (table malloc/free only)
NULL is never checked on these (DMA to address 0 -> freeze).

build:  python3 -I alloclib_rooms.py build DECOMP_DIR ROM [OUT.json]
lib:    load()[map] -> {'shape': [comp, decomp], 'hit': [...], 'bg': name, 'bg_size': [...], 'table': 0x7118}"""
import json, os, re, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DEFAULT = os.path.join(HERE, 'data', 'alloclib', 'rooms_rom.json')
ASSET_TABLE = 0x1E00020


def yay0(b, off=0):
    """decode a Yay0 block at b[off:] (header 'Yay0', decompressed size, link table offset, chunk offset)"""
    assert b[off:off + 4] == b'Yay0'
    size, lo, co = struct.unpack('>III', b[off + 4:off + 16])
    out = bytearray(); mp = off + 16; lp = off + lo; cp = off + co
    bits = 0; nb = 0
    while len(out) < size:
        if nb == 0:
            bits = struct.unpack('>I', b[mp:mp + 4])[0]; mp += 4; nb = 32
        if bits & 0x80000000:
            out.append(b[cp]); cp += 1
        else:
            v = struct.unpack('>H', b[lp:lp + 2])[0]; lp += 2
            dist = (v & 0xFFF) + 1; n = v >> 12
            if n == 0: n = b[cp] + 18; cp += 1
            else: n += 2
            for _ in range(n): out.append(out[-dist])
        bits = (bits << 1) & 0xFFFFFFFF; nb -= 1
    return bytes(out)


def hit_counts(r, a):
    """numColliders of the collision and zone parts of a hit asset (HitFile {collisionOffset, zoneOffset} ->
    HitFileHeader.numColliders s16); backup_map_collision_data mallocs 8 * each at pause open / battle start"""
    d = yay0(r, ASSET_TABLE + a[0])
    co, zo = struct.unpack('>II', d[:8])
    nc = struct.unpack('>h', d[co:co + 2])[0] if co else 0
    nz = struct.unpack('>h', d[zo:zo + 2])[0] if zo else 0
    return nc, nz


def build(dec, rom, out):
    r = open(rom, 'rb').read()
    n = struct.unpack('>I', r[ASSET_TABLE + 0x10:ASSET_TABLE + 0x14])[0]
    assets = {}
    for i in range(n // 0x1C):
        o = ASSET_TABLE + 0x1C * i
        nm = r[o:o + 16].split(b'\0')[0].decode('ascii', 'replace')
        off, comp, dec_ = struct.unpack('>III', r[o + 16:o + 28])
        if nm: assets[nm] = [off, comp, dec_]
    src = open(os.path.join(dec, 'src', 'world', 'world.c')).read()
    bgs = {}
    for m in re.finditer(r'\{\s*MAP(?:_WITH_INIT)?\((\w+)\)([^}]*)\}', src):
        b = re.search(r'\.bgName\s*=\s*"(\w+)"', m.group(2))
        bgs[m.group(1)] = b.group(1) if b else None
    # area/map indices (gAreas order, then the order inside <area>_maps[]) -> 'a%d_m%d' room keys used by captures
    idx = {}
    order = re.findall(r'AREA\((\w+),', src[src.index('AreaConfig gAreas[]'):])
    for ai, area in enumerate(order):
        m = re.search(r'MapConfig %s_maps\[\]\s*=\s*\{(.*?)\n\};' % area, src, re.S)
        if not m: continue
        for mi, mm in enumerate(re.finditer(r'MAP(?:_WITH_INIT)?\((\w+)\)', m.group(1))):
            idx[mm.group(1)] = 'a%d_m%d' % (ai, mi)
    maps = {}
    for mp, bg in bgs.items():
        d = {'table': n, 'bg': bg, 'room': idx.get(mp)}
        for k in ('shape', 'hit'):
            a = assets.get('%s_%s' % (mp, k))
            if a: d[k] = a[1:]
            if a and k == 'hit':
                try: d['ncol'], d['nzone'] = hit_counts(r, a)
                except Exception as ex: d['hit_err'] = str(ex)
        d['tex'] = mp[:3] + '_tex'
        if bg and bg in assets: d['bg_size'] = assets[bg][1:]
        maps[mp] = d
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump({'asset_table_rom': ASSET_TABLE, 'table_size': n, 'maps': maps, 'assets': assets}, open(out, 'w'))
    print('wrote', out, len(maps), 'maps', len(assets), 'assets')


_R = None


def load(path=OUT_DEFAULT):
    global _R
    if _R is None: _R = json.load(open(path))
    return _R['maps']


def by_room(room):
    """'a0_m3' -> map name ('kmr_03')"""
    for k, v in load().items():
        if v.get('room') == room: return k
    return None


def reload_requests(mp, between_hit_and_bg=()):
    """general-heap requests of the map reload on unpause (verified on kmr_03/kmr_04/mac_02 captures; the same
    functions run at battle end), as [('m', size, tag) | ('f', tag)] ('f' frees the last block with that tag):
      shape: table, compressed shape, free table, (decode into the static shape buffer) free compressed
      hit:   table, compressed hit, free table, heap_malloc(decompressed), free compressed, free decompressed
      (restore_map_collision_data then frees the two collider backups: `between_hit_and_bg`)
      bg:    table, compressed bg, free table, free compressed           (only if the map has a background)
    No texture-table lookup happens on this path."""
    d = load()[mp]
    T = d['table']
    out = []
    def asset(name, comp):
        out.append(('m', T, 'asset_table')); out.append(('m', comp, name)); out.append(('f', 'asset_table'))
    asset(mp + '_shape', d['shape'][0]); out.append(('f', mp + '_shape'))
    asset(mp + '_hit', d['hit'][0]); out.append(('m', d['hit'][1], mp + '_hit_dec'))
    out.append(('f', mp + '_hit')); out.append(('f', mp + '_hit_dec'))
    out.extend(between_hit_and_bg)
    if d.get('bg'):
        asset(d['bg'], d['bg_size'][0]); out.append(('f', d['bg']))
    return out


if __name__ == '__main__':
    if sys.argv[1] == 'build':
        build(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else OUT_DEFAULT)
    else:
        print(json.dumps(load()[sys.argv[1]]))
