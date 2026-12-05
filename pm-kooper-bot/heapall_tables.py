"""Build data/heapall/tables.json (offline, run with python3 -I): everything heapall_* needs that comes from the ROM or
the decomp, so the other tools never read the decomp at run time.
  - JP function names (decomp ver/jp/symbol_addrs.txt, read as data) for naming callers
  - effect overlays: VRAM -> effect name (ver/jp/splat.yaml) and gEffectTable (ROM 0x5A5F8 = 0x8007F1F8): per effect
    index the overlay VRAM, and the graphics size that load_effect mallocs on the general heap
  - the ROM asset table (0x1E00020): every asset's compressed / decompressed size, and the table size itself
    (load_asset_by_name / get_asset_offset heap_malloc the whole table: firstHeader.offset bytes)
  - gAreas (ROM 0x6E8C0 = 0x800934C0): every map's area/map index, name and background name, joined with its
    shape/hit/bg/tex asset sizes
  - null_checks: for every decomp function that calls an allocator, what the code does when it gets NULL
    ('assert' = ASSERT/PANIC right after the call: the game halts on the crash screen; 'checked' = an if (!p)
    test; 'none' = no test: the caller writes through NULL / DMAs to address 0), scanned from the decomp sources
    in DECOMP_DIR (downloaded .c files, read as text)
usage: python3 -I heapall_tables.py ROM.z64 SYMBOL_ADDRS.txt SPLAT.yaml OUT.json [DECOMP_DIR...]"""
import json, re, struct, sys

rom_path, sym_path, splat_path, out = sys.argv[1:5]
r = open(rom_path, 'rb').read()
MAIN = 0x80024C00                       # main segment: vaddr - rom offset
u32 = lambda va: struct.unpack('>I', r[va - MAIN:va - MAIN + 4])[0]


def cstr(va):
    o = va - MAIN
    return r[o:r.index(b'\0', o)].decode('latin1')


# ---- function names ----
funcs = {}
for l in open(sym_path, encoding='latin1'):
    m = re.match(r'\s*(\w+)\s*=\s*0x([0-9A-Fa-f]+);(.*)', l)
    if m and 'type:func' in m.group(3):
        funcs['%08x' % int(m.group(2), 16)] = m.group(1)

# ---- effect overlays (splat) ----
overlays = {}
name = None
for l in open(splat_path, encoding='latin1'):
    m = re.match(r'\s*- name: (effect_\w+)', l)
    if m: name = m.group(1); continue
    m = re.match(r'\s*vram: 0x([0-9A-Fa-f]+)', l)
    if m and name and not name.startswith('effect_gfx') and name != 'effect_globals':
        overlays['%08x' % int(m.group(1), 16)] = name[len('effect_'):]
        name = None
EFFECT_TABLE_ROM, EFFECT_TABLE = 0x5A5F8, 0x8007F1F8   # entry 0 = big_smoke_puff (entries 1-4 empty)
effects = []
for k in range(200):
    w = struct.unpack('>6I', r[EFFECT_TABLE_ROM + 0x18 * k:EFFECT_TABLE_ROM + 0x18 * k + 0x18])
    if k > 140 and not any(w): break
    if not any(w):
        effects.append(None); continue
    if (w[3] >> 24) != 0xE0: break
    effects.append({'index': k, 'vram': '%08x' % w[3], 'name': overlays.get('%08x' % w[3], '?'),
                    'code_size': w[2] - w[1], 'gfx_rom': '%x' % w[4] if w[4] else None,
                    'gfx_size': (w[5] - w[4]) if w[4] else 0})

# ---- asset table ----
ASSET_TABLE = 0x1E00020
assets = {}
k = 0
while True:
    o = ASSET_TABLE + k * 0x1C
    nm = r[o:o + 16].split(b'\0')[0].decode('latin1')
    if nm in ('', 'end_data'): break
    off, cl, dl = struct.unpack('>III', r[o + 16:o + 28])
    assets[nm] = [cl, dl]
    k += 1
table_size = struct.unpack('>I', r[ASSET_TABLE + 16:ASSET_TABLE + 20])[0]

# ---- maps ----
maps = {}
AREAS = 0x800934C0
for i in range(40):
    n, mp, idp = u32(AREAS + 16 * i), u32(AREAS + 16 * i + 4), u32(AREAS + 16 * i + 8)
    if not mp: break
    for j in range(n):
        c = mp + 0x20 * j
        mid = cstr(u32(c))
        bgp = u32(c + 0x14)
        bg = cstr(bgp) if bgp else None
        tex = mid[:3] + '_tex'
        maps[mid] = {'area': i, 'map': j, 'area_name': cstr(idp), 'bg': bg, 'has_init': bool(u32(c + 0x18)),
                     'shape': assets.get(mid + '_shape'), 'hit': assets.get(mid + '_hit'),
                     'bg_size': assets.get(bg) if bg else None, 'tex': assets.get(tex)}

# ---- NULL behaviour per allocating function (decomp text scan) ----
import glob
null_checks = {}
for dd in sys.argv[5:]:
    for f in sorted(glob.glob(dd + '/*.c')):
        L = open(f, encoding='latin1').read().split('\n')
        fn = '?'
        for i, l in enumerate(L):
            m = re.match(r'^[A-Za-z_][\w\s\*]*?\b(\w+)\s*\([^;]*\)\s*\{\s*$', l)
            if m: fn = m.group(1)
            m = re.search(r'(\w[\w\->\.\[\]\(\)\* ]*?)\s*=\s*(?:\([^)]*\)\s*)?(general_heap_malloc|heap_malloc|'
                          r'collision_heap_malloc|_heap_malloc|_heap_malloc_tail|general_heap_malloc_tail)\s*\(', l)
            if m:
                var = m.group(1).split()[-1].lstrip('*')
                nxt = ' '.join(L[i:i + 4])
                if 'ASSERT' in nxt or 'PANIC' in nxt: k = 'assert'
                elif re.search(r'if\s*\(\s*(!\s*' + re.escape(var) + r'|' + re.escape(var) + r'\s*==\s*(nullptr|NULL))', nxt):
                    k = 'checked'
                else: k = 'none'
                ent = null_checks.setdefault(fn, {'kinds': [], 'sites': []})
                if k not in ent['kinds']: ent['kinds'].append(k)
                ent['sites'].append('%s:%d %s' % (f.split('/')[-1], i + 1, m.group(2)))

json.dump({'null_checks': null_checks, 'funcs': funcs, 'effect_overlays': overlays, 'effects': effects, 'assets': assets,
           'asset_table_size': table_size, 'maps': maps}, open(out, 'w'))
print('funcs', len(funcs), 'effects', len(effects), 'overlays', len(overlays), 'assets', len(assets),
      'table', hex(table_size), 'maps', len(maps))
print('kmr_03', maps.get('kmr_03'), 'null_checks', len(null_checks))
