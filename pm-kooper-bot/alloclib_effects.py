"""alloclib effects table: every effect type of the JP ROM with its heap footprint and lifetime rules.

Heap model of one effect (effects.c):
  fx_<name>(args) (shim 0x8006F870 + 0x60*id) -> load_effect(id) (0x8005A214): if the type is not loaded, malloc the
  graphics (gfx ROM end - start; caller 0x8005A320; ASSERT on NULL) -> <name>_main: create_effect_instance: malloc 0x14
  (EffectInstance, block 0x20, caller 0x80059FC8; the lowest free slot of gEffectInstances[96]) -> malloc
  numParts * sizeof(data struct) (caller = the effect overlay) [a few types allocate nothing or more].
  Removal (remove_effect, from the type's update): free data, free instance.  Graphics: freed by update_effects
  4 frames after the frame in which no instance of the type was updated any more (freeDelay 3), i.e. at
  (last removal step) + 4, after that step's creations and updates; a new instance of the type before that keeps
  them.  Each effect type loads its own copy of its graphics even when it shares the gfx file with another type
  (walking_dust, landing_dust and smoke_impact each hold a 0x3270 copy).

build:  python3 -I alloclib_effects.py build DECOMP_DIR ROM OUT.json      (DECOMP_DIR = a pmret/papermario checkout)
show:   python3 alloclib_effects.py show [name|id]
lib:    EFFECTS = load(); data_size(id, nparts); gfx_size(id); LIFETIME (verified rules) ; lifetime(id, args)"""
import json, os, re, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DEFAULT = os.path.join(HERE, 'data', 'alloclib', 'effects.json')
ROM_TABLE = 0x5A5E0           # gEffectTable in the JP ROM (0x18-byte entries)
SHIM_BASE = 0x8006F870        # fx_<name> shim = SHIM_BASE + 0x60 * id
INSTANCE_SIZE = 0x14

# Verified effect rules (emulator, alloclib_verify_fx.py): lifetime in steps (game frames) from the creation step to
# the removal step, when the effect is created before update_effects in its frame (scripts, player, npcs). Created
# after update_effects (update_entities: blocks, item entities' sparkles) -> removal one step later.
# 'rand': draws random numbers (main/init/update) -> also its heap size or lifetime may depend on the draw.
LIFETIME = {
    'walking_dust': {'rule': 'arg0 == 2 ? 16 : 14', 'fixed': None},
    'landing_dust': {'rule': 'type 0: 14, 1: 16, 2: 128?, 3: 64? (table D_E000CD24[type] until -1)', 'fixed': None},
    'smoke_impact': {'rule': 'arg7 (time) + 1?', 'fixed': None},
}


def align16(n):
    return (n + 15) & ~15


# ---------------------------------------------------------------- build (decomp + ROM -> json)
def _yaml(path):
    ents, cur = [], None
    for l in open(path).read().split('\n'):
        if l.startswith('- '):
            cur = {}; ents.append(cur)
            l2 = l[2:].strip()
            if l2 == '{}': continue
            k, v = l2.split(':', 1); cur[k.strip()] = v.strip()
        elif l.startswith('  ') and ':' in l:
            k, v = l.strip().split(':', 1); cur[k.strip()] = v.strip()
    return ents


def _func(src, name):
    m = re.search(r'\n[A-Za-z_][\w\* ]*\b' + re.escape(name) + r'\s*\(([^)]*)\)\s*\{', src)
    if not m: return None, None
    i = m.end(); depth = 1
    while depth and i < len(src):
        if src[i] == '{': depth += 1
        elif src[i] == '}': depth -= 1
        i += 1
    return m.group(1), src[m.end():i - 1]


def _structs(hdr):
    sizes = {}
    for m in re.finditer(r'\}\s*(\w+)\s*;\s*//\s*size\s*=\s*(0x[0-9A-Fa-f]+|\d+)', hdr):
        sizes[m.group(1)] = int(m.group(2), 0)
    # structs without a size comment: last offset comment + field size (rough)
    for m in re.finditer(r'typedef struct (\w+) \{(.*?)\}\s*(\w+)\s*;', hdr, re.S):
        nm = m.group(3)
        if nm in sizes: continue
        offs = re.findall(r'/\* (0x[0-9A-Fa-f]+) \*/\s*([\w\*]+)\s+(\w+)(\[[^\]]+\])?', m.group(2))
        if offs:
            o, t, f, arr = offs[-1]
            base = {'s8': 1, 'u8': 1, 's16': 2, 'u16': 2}.get(t, 4)
            n = 1
            if arr:
                try: n = eval(arr[1:-1], {})
                except Exception: n = 1
            sizes[nm] = align16(0) or ((int(o, 16) + base * n + 3) & ~3)
    return sizes


def build(dec, rom, out):
    ents = _yaml(os.path.join(dec, 'src', 'effects.yaml'))
    hdr = open(os.path.join(dec, 'include', 'effects.h')).read()
    sizes = _structs(hdr)
    r = open(rom, 'rb').read()
    W = lambda o: struct.unpack('>I', r[o:o + 4])[0]
    # spawner search corpus: generic world code (not per-map scripts)
    corpus = []
    for sub in ('src', 'src/world', 'src/world/partner', 'src/world/action', 'src/entity', 'src/evt'):
        d = os.path.join(dec, sub)
        if not os.path.isdir(d): continue
        for f in sorted(os.listdir(d)):
            if f.endswith('.c'):
                corpus.append((sub + '/' + f, open(os.path.join(d, f), errors='replace').read().split('\n')))
    table = []
    for i, e in enumerate(ents):
        rec = {'id': i, 'name': e.get('name'), 'shim': SHIM_BASE + 0x60 * i}
        o = ROM_TABLE + 0x18 * i
        ep, ds, de, dd, gs, ge = (W(o + 4 * k) for k in range(6))
        rec['rom'] = {'entry': ep, 'dma': [ds, de], 'vram': dd, 'gfx': [gs, ge]}
        rec['gfx_size'] = (ge - gs) if gs else 0
        rec['gfx_name'] = e.get('gfx', e.get('name'))
        if not e.get('name'):
            table.append(rec); continue
        rec['args'] = e.get('args')
        p = os.path.join(dec, 'src', 'effects', e['name'] + '.c')
        if not os.path.exists(p):
            rec['note'] = 'no source'; table.append(rec); continue
        src = open(p, errors='replace').read()
        args, body = _func(src, e['name'] + '_main')
        rec['main_args'] = args
        if body is None:
            rec['note'] = 'main not decompiled'; table.append(rec); continue
        decl = dict((v, t) for t, v in re.findall(r'(\w+FXData)\s*\*\s*(\w+)\s*[;=,]', body))
        mallocs = []
        for m in re.finditer(r'general_heap_malloc\(([^;]*?)\)\s*;', body):
            ex = m.group(1)
            mm = re.match(r'\s*(.+?)\s*\*\s*sizeof\(\*?(\w+)\)', ex)
            if mm:
                cnt, var = mm.group(1), mm.group(2)
                st = decl.get(var)
                if not st:
                    # 'effect->data.x = general_heap_malloc' with var declared outside the scanned pattern
                    st = next((t for t, v in re.findall(r'(\w+FXData)\s*\*\s*(\w+)', body) if v == var), None)
                mallocs.append({'count': cnt, 'struct': st, 'struct_size': sizes.get(st)})
            else:
                mallocs.append({'expr': ex})
        rec['mallocs'] = mallocs
        rec['numParts'] = sorted(set(v for v in re.findall(r'(?<![>\w])numParts\s*=\s*([^;]+);', body)))
        cv = mallocs[0].get('count') if mallocs else None
        if cv and re.fullmatch(r'\w+', cv):
            pre = body[:body.find('general_heap_malloc')]
            rec['count_adjust'] = re.findall(r'\b' + cv + r'\s*(\+\+|--|[+\-*/]=\s*[^;]+);', pre)
        # constant part count?
        if len(mallocs) == 1 and 'struct_size' in mallocs[0] and mallocs[0]['struct_size']:
            c = mallocs[0]['count']
            vals = []
            if re.fullmatch(r'\d+', c): vals = [int(c)]
            elif c in ('numParts', 'effect->numParts'):
                vals = [int(v) for v in rec['numParts'] if re.fullmatch(r'\d+', v)]
                if len(vals) != len(rec['numParts']) or 'numParts' in (args or ''): vals = []
            if rec.get('count_adjust'): vals = []
            if vals:
                rec['data_sizes'] = sorted(set(v * mallocs[0]['struct_size'] for v in vals))
        # removal conditions in update / main / init
        rem = []
        lines = src.split('\n')
        for k, l in enumerate(lines):
            if 'remove_effect(' in l:
                ctx = [x.strip() for x in lines[max(0, k - 3):k + 1] if x.strip()]
                rem.append(' | '.join(ctx))
        rec['removal'] = rem
        # random draws per function
        rnd = []
        for fn in ('main', 'init', 'update', 'render', 'appendGfx'):
            a, b = _func(src, e['name'] + '_' + fn)
            if b and re.search(r'\brand_(int|float)\(', b): rnd.append(fn)
        for m in re.finditer(r'\n(?:void|s32|f32|static void) (func_\w+|\w+_helper\w*)\(', src):
            a, b = _func(src, m.group(1))
            if b and re.search(r'\brand_(int|float)\(', b): rnd.append(m.group(1))
        rec['rand'] = rnd
        # spawners in generic world code
        sp = []
        pat = re.compile(r'\bfx_' + re.escape(e['name']) + r'\s*\(')
        for f, L in corpus:
            for k, l in enumerate(L):
                if pat.search(l): sp.append('%s:%d: %s' % (f, k + 1, l.strip()[:140]))
        enum = 'EFFECT_' + e['name'].upper()
        for f, L in corpus:
            for k, l in enumerate(L):
                if enum + ',' in l or enum + ')' in l:
                    if f.endswith('effects.c'): continue
                    sp.append('%s:%d: %s' % (f, k + 1, l.strip()[:140]))
        rec['spawners'] = sp
        table.append(rec)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump({'rom_table': ROM_TABLE, 'shim_base': SHIM_BASE, 'effects': table}, open(out, 'w'), indent=1)
    print('wrote', out, len(table), 'effects;', sum(1 for t in table if t.get('gfx_size')), 'with graphics;',
          sum(1 for t in table if t.get('data_sizes')), 'with a constant data size')


# ---------------------------------------------------------------- library
_E = None


def load(path=OUT_DEFAULT):
    global _E
    if _E is None:
        _E = json.load(open(path))['effects']
    return _E


def by_name(name):
    for e in load():
        if e.get('name') == name: return e
    raise KeyError(name)


def gfx_size(eid):
    return load()[eid]['gfx_size']


def struct_size(eid):
    m = load()[eid].get('mallocs') or []
    return m[0].get('struct_size') if m else None


def data_size(eid, nparts):
    s = struct_size(eid)
    return None if s is None else s * nparts


if __name__ == '__main__':
    if sys.argv[1] == 'build':
        build(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else OUT_DEFAULT)
    elif sys.argv[1] == 'show':
        for e in load():
            if len(sys.argv) > 2 and sys.argv[2] not in (str(e['id']), e.get('name'), hex(e['id'])): continue
            if not e.get('name'): continue
            print('%3d 0x%02X %-24s gfx 0x%-5X data %s parts %s rand %s' % (
                e['id'], e['id'], e['name'], e['gfx_size'],
                [(m.get('count'), hex(m['struct_size']) if m.get('struct_size') else m.get('expr')) for m in e.get('mallocs', [])],
                e.get('numParts'), e.get('rand')) + (' adj %s' % e['count_adjust'] if e.get('count_adjust') else ''))
            if len(sys.argv) > 2:
                for k in ('removal', 'spawners'):
                    for x in e.get(k, []): print('   ', k, x)
