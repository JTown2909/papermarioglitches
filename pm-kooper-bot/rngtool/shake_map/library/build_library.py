"""Shaking text library: inline bundle for ChargeTime, and a standalone page for checking.

  from shake_map.library.build_library import assets_html     (or exec this file)
  assets_html() -> '<style>library.css</style><script type="application/json" id="shklib-data">...</script>
                    <script type="application/json" id="shklib-media">{"<id>.webp": "data:image/webp;base64,...", "<id>.gif": ...}</script>
                    <script>library.js</script>'
  The JSON stays unparsed text until ShakeLib.mount(container) is called (when the tab opens), so the clips cost nothing before then.
  data.groups (v301): entries with "group" are drawn as one card; the group's own gif is its representative clip.
  Media: real clips (clip "real", source "console" | "emulator") are animated WebP <id>.webp at 15 fps (v300: 320 px wide; v308: 224-256 px;
  a line may share another real line's file when its chapter shows the same text in the same scene); stand-ins are GIFs.

usage: python3 build_library.py OUT.html     writes a standalone page (the same bundle around a <div>)
"""
import os, sys, json, base64

H = os.path.dirname(os.path.abspath(__file__))


def _rd(n):
    return open(os.path.join(H, n), encoding='utf-8').read()


def _json_tag(i, obj):
    return '<script type="application/json" id="%s">%s</script>' % (i, json.dumps(obj, ensure_ascii=False).replace('</', '<\\/'))


def assets_html():
    data = json.loads(_rd('library_data.json'))
    media = {}
    for e in data['entries'] + list(data.get('groups', {}).values()):      # v301: a group card (Koopa Koot's favours) has one clip
        if e.get('gif'):
            mime = 'image/webp' if e['gif'].endswith('.webp') else 'image/gif'      # real clips: animated WebP; stand-ins: GIF
            media[e['gif']] = 'data:' + mime + ';base64,' + base64.b64encode(open(os.path.join(H, 'media', e['gif']), 'rb').read()).decode()
    return ('<style>\n' + _rd('library.css') + '</style>\n' + _json_tag('shklib-data', data) + '\n' + _json_tag('shklib-media', media) +
            '\n<script>\n' + _rd('library.js') + '</script>\n')


def standalone():
    return ('<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'
            '<title>Shaking text library</title>\n<style>:root { color-scheme: dark; } body { margin: 0; background: #14161a; color: #e6e6e6; '
            'font-family: system-ui, -apple-system, Segoe UI, sans-serif; } #shklib { max-width: 1100px; margin: 0 auto; padding: 16px; }</style>\n'
            + assets_html() + '</head><body><div id="shklib"></div>\n<script>ShakeLib.mount(document.getElementById("shklib"));</script>\n</body></html>\n')


if __name__ == '__main__':
    open(sys.argv[1], 'w', encoding='utf-8').write(standalone())
    print(sys.argv[1], os.path.getsize(sys.argv[1]), 'bytes')
