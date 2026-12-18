#!/usr/bin/env python3
"""High Caps v37: the Lakilester press clips -> fixtures/hc37_laki_vanish_1217.json (the bar band's pictures around each target-A press).

For each press: the countdown's last beep (1319 Hz) found in the recording's desktop audio (track 0 minus the game's track 1), the input
display's A going down, the target name tag going (the game's first reaction to the press) and the bar band's pictures from 0.45 s before
the beep to 0.25 s after it, as the page samples them for the vanish read (hc_ext.js hcBarVanishStep): the 320x240 game raster's x 20..300,
y 6..38, area-averaged to 40x6 luma, one picture per video frame (60 fps). The recording: OBS 1280x720, the game raster at x 310..1280,
y 0..727 (cut at 720), the input display at x 220..236, y 53..69.

usage: python3 -I laki_vanish_crops.py OUT.json VIDEO:d:beepFrom:beepTo [...]   (untrusted videos: read-only copies, run with -I)
Needs ffmpeg and numpy."""
import base64, json, subprocess, sys
import numpy as np

SX = 970 / 320.0


def band_crops(video, t0, dur):
    x0, y0, w, h = 310 + 20 * SX, 6 * SX, 280 * SX, 32 * SX
    vf = 'crop=%d:%d:%d:%d,scale=40:6:flags=area,format=gray' % (round(w), round(h), round(x0), round(y0))
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.4f' % t0, '-i', video, '-t', '%.4f' % dur, '-vf', vf, '-f', 'rawvideo', '-'],
                         capture_output=True, check=True).stdout
    return [raw[i * 240:(i + 1) * 240] for i in range(len(raw) // 240)]


def audio(video, track, t0, dur):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', '%.4f' % t0, '-i', video, '-t', '%.4f' % dur, '-map', '0:a:%d' % track, '-ac', '1',
                          '-ar', '44100', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def last_beep(video, t0, dur):
    """onset (s) of the last 1319 Hz beep: the desktop track (0) minus the game's (1), 0.5 ms steps"""
    a, g = audio(video, 0, t0, dur), audio(video, 1, t0, dur)
    n = min(len(a), len(g)); d = a[:n] - g[:n]; sr = 44100; w = 22; last = None; t_prev = -1
    for q in range(0, n - w, w):
        if np.abs(d[q:q + w]).max() > 0.02:
            t = q / sr
            if t - t_prev > 0.15:
                seg = d[q:q + 2048]
                f = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n=8192)); hz = np.argmax(f) * sr / 8192
                if abs(hz - 1319) < 30: last = t0 + t
            t_prev = t
    return last


def rgb_frames(video, t0, dur):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', '%.4f' % t0, '-i', video, '-t', '%.4f' % dur, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'],
                         stdout=subprocess.PIPE)
    i = 0
    while True:
        b = p.stdout.read(1280 * 720)
        if len(b) < 1280 * 720: break
        yield t0 + i / 60.0, np.frombuffer(b, np.uint8).reshape(720, 1280).astype(np.float32); i += 1
    p.wait()


def main():
    out, rows = sys.argv[1], []
    for arg in sys.argv[2:]:
        video, d, b0, b1 = arg.rsplit(':', 3); d, b0, b1 = int(d), float(b0), float(b1)
        B = last_beep(video, b0, b1 - b0)
        t0 = round((B - 0.45) * 60) / 60.0
        A = tag = None; tag0 = None; a0 = None
        for t, g in rgb_frames(video, t0, 0.7):
            av, tv = g[53:69, 220:236].mean(), g[190:240, 450:670].mean()
            if a0 is None: a0, tag0 = av, tv
            if A is None and av - a0 > 40: A = t
            if tag is None and abs(tv - tag0) > 40: tag = t
        fr = band_crops(video, t0, 0.7)
        rows.append({'video': video.rsplit('/', 1)[-1], 'd': d, 'beep': round(B, 4), 't0': round(t0, 4), 'aDown': round(A, 4) if A else None,
                     'tagGone': round(tag, 4) if tag else None, 'w': 40, 'h': 6, 'band': [base64.b64encode(f).decode() for f in fr]})
        print(rows[-1]['video'], d, 'beep %.4f A %+.0f tag %+.0f, %d pictures' % (B, (A - B) * 1000 if A else 0, (tag - B) * 1000 if tag else 0, len(fr)))
    json.dump(rows, open(out, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    main()
