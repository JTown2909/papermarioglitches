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
    maps = {}
    for mp, bg in bgs.items():
        d = {'table': n, 'bg': bg}
        for k in ('shape', 'hit'):
            a = assets.get('%s_%s' % (mp, k))
            if a: d[k] = a[1:]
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


def reload_requests(mp):
    """general-heap requests of the map reload (unpause / battle end order: shape, bg, hit, tex), as
    [(op, size_or_ref, tag)]: ('m', size, tag) mallocs, ('f', tag) frees of the last block with that tag"""
    d = load()[mp]
    T = d['table']
    out = []
    def asset(name, comp):
        out.append(('m', T, 'asset_table')); out.append(('m', comp, name)); out.append(('f', 'asset_table'))
    asset(mp + '_shape', d['shape'][0]); out.append(('f', mp + '_shape'))
    if d.get('bg'):
        asset(d['bg'], d['bg_size'][0]); out.append(('f', d['bg']))
    asset(mp + '_hit', d['hit'][0]); out.append(('m', d['hit'][1], mp + '_hit_dec'))
    out.append(('f', mp + '_hit')); out.append(('f', mp + '_hit_dec'))
    out.append(('m', T, 'asset_table')); out.append(('f', 'asset_table'))
    return out


if __name__ == '__main__':
    if sys.argv[1] == 'build':
        build(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else OUT_DEFAULT)
    else:
        print(json.dumps(load()[sys.argv[1]]))
