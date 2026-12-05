"""alloclib scenarios: a scenario = start state + a list of player actions.  This module expands the actions into
raw controller inputs (buttons, stick x, stick y) per step (1 step = 1 game frame = 2 VIs), the same way for the
emulator capture (alloclib_cap.py) and for the offline predictor (alloclib_predict.py).  Stick directions given
as world yaws are converted with the room's camera yaw (scenario['camyaw'], a room property read once from the
start state; world yaw 0 = -z, 90 = +x, stick angle = world yaw - camera yaw).

Actions:
  ['wait', n]                          stand n steps
  ['walk', wyaw, n, mag=80]            hold the stick toward world yaw for n steps (mag > 55 + 4 deadzone -> run)
  ['stick', x, y, n, buttons=0]        raw stick/buttons for n steps
  ['jump', hold=5, wyaw=None, mag=60, wait=30]   A held `hold` steps (stick toward wyaw while A is held, if given),
                                       then neutral `wait` steps (neutral stick on landing -> LAND -> landing dust)
  ['hammer', wait=20]                  B 2 steps, then wait
  ['spin', wait=20]                    Z 2 steps, then wait
  ['spinmove', wyaw, n, mag=80]        Z + stick 2 steps, then the stick for n-2 steps (moving spin)
  ['press', buttons, n=1, wait=0]      buttons for n steps then wait (e.g. Start = 0x10, C-down 0x400)
  ['pause', open=40, wait=40]          Start 1 step, wait `open`, Start 1 step, wait `wait`
  ['ability', wait=60]                 C-down 1 step (partner ability), then wait
  ['cmenu', 'left'|'right', open=20, wait=30]   C-left/C-right 1 step (item / partner popup), wait open, B 1 step
                                       (close), wait
"""
import math

A, B, Z, START = 0x80, 0x40, 0x20, 0x10
C_RIGHT, C_LEFT, C_DOWN, C_UP = 0x100, 0x200, 0x400, 0x800


def stick(camyaw, wyaw, mag=80):
    a = math.radians(wyaw - camyaw)
    return int(round(mag * math.sin(a))), int(round(mag * math.cos(a)))


def expand(actions, camyaw):
    """-> list of (buttons, x, y, wyaw, mag) per step (wyaw = intended world yaw or None; x, y from camyaw)"""
    out = []
    put = lambda b, x, y, n, w=None, m=0: out.extend([(b, x, y, w, m)] * n)
    for a in actions:
        k = a[0]
        if k == 'wait':
            put(0, 0, 0, a[1])
        elif k == 'walk':
            m = a[3] if len(a) > 3 else 80
            x, y = stick(camyaw, a[1], m)
            put(0, x, y, a[2], a[1], m)
        elif k == 'stick':
            put(a[4] if len(a) > 4 else 0, a[1], a[2], a[3])
        elif k == 'jump':
            hold = a[1] if len(a) > 1 else 5
            wy = a[2] if len(a) > 2 else None
            mag = a[3] if len(a) > 3 else 60
            wait = a[4] if len(a) > 4 else 30
            x, y = stick(camyaw, wy, mag) if wy is not None else (0, 0)
            put(A, x, y, hold, wy, mag if wy is not None else 0); put(0, 0, 0, wait)
        elif k == 'hammer':                 # ['hammer', wait=20, 'hit'|'miss'] (hit = the swing test hits a wall/entity)
            put(B, 0, 0, 2); put(0, 0, 0, a[1] if len(a) > 1 else 20)
        elif k == 'spin':
            put(Z, 0, 0, 2); put(0, 0, 0, a[1] if len(a) > 1 else 20)
        elif k == 'spinmove':               # ['spinmove', wyaw, n, mag=80]: Z + stick 2 steps, then the stick n-2 steps
            m = a[3] if len(a) > 3 else 80
            x, y = stick(camyaw, a[1], m)
            put(Z, x, y, 2, a[1], m); put(0, x, y, a[2] - 2, a[1], m)
        elif k == 'press':
            put(a[1], 0, 0, a[2] if len(a) > 2 else 1); put(0, 0, 0, a[3] if len(a) > 3 else 0)
        elif k == 'pause':
            put(START, 0, 0, 1); put(0, 0, 0, a[1] if len(a) > 1 else 40)
            put(START, 0, 0, 1); put(0, 0, 0, a[2] if len(a) > 2 else 40)
        elif k == 'ability':
            put(C_DOWN, 0, 0, 1); put(0, 0, 0, a[1] if len(a) > 1 else 60)
        elif k == 'cmenu':
            put(C_LEFT if a[1] == 'left' else C_RIGHT, 0, 0, 1)
            put(0, 0, 0, a[2] if len(a) > 2 else 20)
            put(B, 0, 0, 1); put(0, 0, 0, a[3] if len(a) > 3 else 30)
        else:
            raise ValueError(a)
    return out
