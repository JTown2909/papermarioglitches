"""caption seed_demo_video.py frames with the RAM readout and encode an mp4.  usage: seed_caption.py DIR OUT.mp4"""
import json, os, sys, subprocess
d, out = sys.argv[1], sys.argv[2]
L = json.load(open(os.path.join(d, 'log.json')))
for s in L:
    boxes = ','.join(p[1].replace('0x400', '') for p in s['pr']) or '-'
    t1 = '%s' % s['tag']
    t2 = 'f%03d GF_Seed1=%d seeds=%d input=%s enc=%s box=%s' % (
        s['i'], s['flag'], s['seeds'], 'OFF' if s['dis'] else 'on', {2: 'neutral', 4: 'TALK'}.get(s['enc'], s['enc']), boxes)
    src = os.path.join(d, 'f%04d.png' % s['i'])
    subprocess.run(['convert', src, '-crop', '592x400+24+40', '+repage', '-background', 'black', '-gravity', 'south',
                    '-splice', '0x44', '-fill', 'white', '-font', 'DejaVu-Sans-Mono', '-pointsize', '13',
                    '-annotate', '+0+24', t1, '-annotate', '+0+6', t2, os.path.join(d, 'c%04d.png' % s['i'])], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', os.path.join(d, 'c%04d.png'),
                '-c:v', 'libx264', '-crf', '28', '-pix_fmt', 'yuv420p', out], check=True)
print('wrote', out, os.path.getsize(out))
