"""Every message in the JP ROM that uses an RNG-drawing text effect (Shake, SizeJitter, Blur).

Reads the JP message archive (ROM 0x1D40000, section table -> message offsets) and decodes each message with the decomp's
own charset tables (tools/splat_ext/pm_msg.py, loaded with splat stubbed out) and the JP message names
(tools/splat_ext/msg_jp.yaml). For each page (split at [Next]) it counts the glyphs drawn with each effect active:
  Shake      : 2 draws per drawn glyph   (msg_draw.c: charPosX += rand_int(10000) % 2; then charPosY)
  SizeJitter : 1 draw per drawn glyph    (rand_int(10000) % 101 -> scale 0.75..1.25), not under PrintRising/Growing
  Blur       : 5 copies x (1 draw for dir x or y, 2 for xy) per drawn glyph (rand_int(10000) % 3 - 1)
Spaces, line breaks, colours, charset switches, images and sprites draw nothing.
Then it greps the decomp's src/ for each message name to give the map / battle / script that shows it.

usage: python3 msg_fx_scan.py ROM OUT.json [DECOMP_DIR]
"""
import sys, os, re, json, types, glob, subprocess

ROM = sys.argv[1]; OUT = sys.argv[2]
DEC = sys.argv[3] if len(sys.argv) > 3 else os.environ.get(
    'DECOMP', '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/decomp/pm')
MSG_ROM = 0x1D40000


def load_pm_msg():
    for name in ('splat', 'splat.segtypes', 'splat.segtypes.segment', 'splat.util', 'pylibyaml'):
        m = types.ModuleType(name); sys.modules[name] = m
    sys.modules['splat.segtypes.segment'].Segment = object
    sys.modules['splat.util'].options = None
    src = open(os.path.join(DEC, 'tools/splat_ext/pm_msg.py'), encoding='utf-8').read()
    g = {'__name__': 'pm_msg', '__file__': os.path.join(DEC, 'tools/splat_ext/pm_msg.py')}
    exec(compile(src, 'pm_msg.py', 'exec'), g)
    return g


PM = load_pm_msg()


def decode(data, pos):
    """-> list of markup tokens, like pm_msg.write_message_markup (JP root charset Kana, switches on [Charset ...])."""
    root = PM['CHARSET_KANA']; toks = []
    while data[pos] != 0xFD:
        cs = root; fallback = None
        while True:
            ch = data[pos]
            if ch in cs: v = cs[ch]
            elif None in cs: v = cs[None]
            else: v = None
            if v is None: v = fallback
            if isinstance(v, str):
                toks.append(v); pos += 1; break
            elif callable(v):
                mk, d = v(data[pos:pos + 16]); toks.append(mk); pos += d; break
            elif isinstance(v, dict):
                if None in cs: fallback = cs[None]
                cs = v; pos += 1
            else:
                raise ValueError((hex(pos), v))
        t = toks[-1].strip().lower()
        if t == '[font title]' or t == '[font subtitle]': root = PM['CHARSET_CREDITS']
        elif t == '[charset kana]': root = PM['CHARSET_KANA']
        elif t == '[charset latin]': root = PM['CHARSET_LATIN']
        elif t == '[charset kanji]': root = PM['CHARSET_KANJI']
        elif t == '[charset buttons]': root = PM['CHARSET_BUTTONS']
    return toks


GLYPH_BRACKETS = re.compile(r'^\[(~?(A|B|START|C-UP|C-DOWN|C-LEFT|C-RIGHT|Z|L|R)|NOTE|Raw 0x[0-9A-F]+|HALFSPACE)\]$')


def is_glyph(t):
    s = t.strip('\n\t')
    if s in (' ', '　', '', '[HALFSPACE]'): return False
    if s == '\\[': return True
    if GLYPH_BRACKETS.match(s): return True
    return not s.startswith('[')


def analyse(toks):
    fx = set(); blurdir = None; pages = []; cur = None
    ctrl = []

    def newpage():
        return dict(text='', shake=0, jitter=0, blur=0, blur_draws=0, lines=1, chars=0, ends=None, ctrl=[])
    cur = newpage(); style = None
    for t in toks:
        s = t.strip('\n\t')
        if s.startswith('[Style'): style = s
        if s == '[Shake]': fx.add('shake')
        elif s == '[/Shake]': fx.discard('shake')
        elif s == '[SizeJitter]': fx.add('jitter')
        elif s == '[/SizeJitter]': fx.discard('jitter')
        elif s.startswith('[Blur'): fx.add('blur'); blurdir = s[10:-1]
        elif s == '[/Blur]': fx.discard('blur')
        elif s in ('[PrintRising]', '[PrintGrowing]'): fx.add('print')
        elif s in ('[/PrintRising]', '[/PrintGrowing]'): fx.discard('print')
        if is_glyph(t):
            cur['chars'] += 1
            mark = ''
            if 'shake' in fx: cur['shake'] += 1; mark += '~'
            if 'jitter' in fx and 'print' not in fx: cur['jitter'] += 1; mark += '^'
            if 'blur' in fx:
                cur['blur'] += 1; cur['blur_draws'] += 5 * (2 if blurdir == 'xy' else 1); mark += '*'
            cur['text'] += (s if not mark else '{' + s + '}')
        elif s == '[BR]':
            cur['lines'] += 1; cur['text'] += '/'
        elif s in (' ', '　'):
            cur['text'] += ' '
        elif s.startswith('['):
            if s in ('[Wait]', '[InputOff]', '[InputOn]', '[DelayOff]', '[DelayOn]', '[Yield]') or s.startswith('[Pause') \
                    or s.startswith('[Speed') or s.startswith('[Voice') or s.startswith('[Size') or s in (
                    '[Shake]', '[/Shake]', '[SizeJitter]', '[/SizeJitter]') or s.startswith('[Blur') or s == '[/Blur]':
                cur['ctrl'].append(s)
                cur['text'] += s if s not in ('[Shake]', '[/Shake]') else ''
        if s == '[Next]':
            cur['ends'] = 'Next'; pages.append(cur); cur = newpage()
    cur['ends'] = 'End'; pages.append(cur)
    return pages, style


def main():
    rom = open(ROM, 'rb').read()
    data = rom[MSG_ROM:MSG_ROM + 0x300000]
    names = {}
    import yaml
    for e in yaml.safe_load(open(os.path.join(DEC, 'tools/splat_ext/msg_jp.yaml'), encoding='utf-8')):
        names[(e[0], e[1])] = e[2]
    secs = []; p = 0
    while True:
        o = int.from_bytes(data[p:p + 4], 'big')
        if o == 0: break
        secs.append(o); p += 4
    out = []; nmsg = 0
    for si, so in enumerate(secs):
        p = so; mo = []
        while True:
            o = int.from_bytes(data[p:p + 4], 'big')
            if o == so or len(mo) > 4000: break
            mo.append(o); p += 4
        for mi, o in enumerate(mo):
            nmsg += 1
            toks = decode(data, o)
            if not any(t.strip() in ('[Shake]', '[SizeJitter]') or t.startswith('[Blur') for t in toks): continue
            pages, style = analyse(toks)
            nm = names.get((si, mi))
            out.append(dict(id='%02X:%03X' % (si, mi), msg_id='0x%02X%04X' % (si, mi), name=('MSG_' + nm) if nm else None,
                            style=style, pages=pages, full=''.join(toks)))
    # where each one is used (decomp src): one grep for every MSG_ name
    r = subprocess.run(['grep', '-rnoE', r'MSG_[A-Za-z0-9_]+', os.path.join(DEC, 'src')], capture_output=True, text=True)
    idx = {}
    for l in r.stdout.splitlines():
        f, ln, nm = l.split(':', 2)
        idx.setdefault(nm, set()).add(os.path.relpath(f, os.path.join(DEC, 'src')))
    for m in out:
        m['used_in'] = sorted(idx.get(m['name'], ())) if m['name'] else []
    json.dump(dict(rom_offset=hex(MSG_ROM), sections=len(secs), messages_scanned=nmsg, with_rng_fx=len(out), messages=out),
              open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('sections', len(secs), 'messages', nmsg, 'with RNG fx', len(out))


main()
