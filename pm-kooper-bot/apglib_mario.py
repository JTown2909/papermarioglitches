"""Mario model for the omo_11 APG planner: raw controller inputs (b, stick x, stick y) per step -> Mario's per-step
state (x, y, z, flags, animFlags, action, spriteFacingAngle), the input to the Goompa model (apglib_goompa.py).

A port of the parts of the player code the action library uses, on the flat top of block 22 (map colliders from
data/omo11/apglib_collision.json; entities ignored):
  * input.c deadzone (4 per axis); player_input_to_move_vector (game atan2, magnitude clamped to 70)
  * idle.c / walk.c action_update_walk / action_update_run (targetYaw update with the PA_FLAG_80000000 one-frame
    turn delay against PrevPlayerCamRelativeYaw, walk/run switch at stick^2 > 55^2), the action loop running the
    new state's update in the same frame
  * jump.c / 7BB60.c: initialize_jump, phys_update_jump (A release -> hop, hop -4.5/frame), integrate_gravity with
    GravityParamsStartJump/StartFall, landing on the floor (LAND for one frame if the stick is neutral, else
    straight to walk/run), timeInAir
  * collision_main_lateral (default case: bump from the stick + curSpeed along targetYaw, capped at runSpeed in the
    air), player_test_move_with_slipping (4 + rest split), player_test_lateral_overlap (+-35 deg),
    collision_check_player_intersecting_world (4 directions)
  * hammer: B -> action 18 for 10 frames, no movement (measured)
  * player_update_sprite: curYaw, the 0/180 facing with the 28 deg/frame flip, PrevPlayerCamRelativeYaw
Camera yaw is 0 in this room.  Validated step by step against the captured traces (apglib_mario.py validate).

Mario's own effect events follow from the action sequence (surfaces.c surface_standard_behavior): walking dust
on RUN frames (counter D_80109488: reset to 4 off RUN; dust when counter++ >= 4), landing dust on the LAND frame if
timeInAir before landing >= 10 (hops reset timeInAir)."""
import json, math, os, sys
from apglib_goompa import F, Geom, deg2rad, sin_cos_rad, atan2, clamp_angle, angle_diff, dist2D

A_BTN, B_BTN, Z_BTN = 0x80, 0x40, 0x20
IDLE, WALK, RUN, JUMP, HOP, FALL, LAND, HAMMER = 0, 1, 2, 3, 5, 8, 10, 18
JUMPING, FALLING = 0x2, 0x4
PA_80 = 0x80000000
WALK_SPEED, RUN_SPEED = 2.0, 4.0
M_DIAM, M_HEIGHT = 26, 37
G_JUMP = [F(15.7566404343), F(-7.38624), F(3.44693994522), F(-0.75)]
G_FALL = [F(0.154342994094), F(-0.350080013275), F(-0.182262003422), F(0.0115200001746)]
HAMMER_FRAMES = 10
HAMMER_GEOM = [None]     # colliders without COLLIDER_FLAG_IGNORE_SHELL (PLAYER_COLLISION_HAMMER)


class Mario:
    def __init__(self, snap=None, geom=None, floor=210.0):
        m = snap['m'] if snap else [0, floor, 0, 0x40000001, 0, 0, 180.0, 0.0]
        self.x, self.y, self.z = m[0], m[1], m[2]
        self.flags, self.anim, self.action, self.face, self.tyaw = m[3], m[4], m[5], m[6], m[7]
        self.cur_yaw = self.tyaw
        self.speed = 0.0
        self.air = 0
        self.g = [0.0] * 4
        self.prev_rel = int(clamp_angle(angle_diff(0.0, self.tyaw))) if False else (180 if self.face >= 90 else 0)
        self.prev_dir = 1 if self.prev_rel == 180 else 0
        self.flip = 0.0
        self.prev_mag = 0
        self.prevb = 0
        self.htime = 0
        self.changed = False
        self.back = abs(angle_diff(0.0, self.cur_yaw)) < 60.0     # trueAnimation back-facing (previous sprite update)
        self.hits = []                                            # (frame index, hammer hit?) per swing start
        self.nframe = 0
        self.geom = geom or Geom()
        self.floor = floor

    # ---- input ----
    def move_vector(self):
        sx, sy = self.sx, -self.sy
        mag = dist2D(0.0, 0.0, sx, sy)
        if mag >= 70.0: mag = 70.0
        ang = clamp_angle(F(atan2(0.0, 0.0, sx, sy) + 0.0))
        if mag == 0.0: ang = self.tyaw
        return ang, mag

    def set_action(self, a):
        self.action = a; self.changed = True

    # ---- raycasts (player_raycast_general, mode 0: map colliders not flagged IGNORE_PLAYER) ----
    def ray(self, x, y, z, dx, dz, depth):
        e = self.geom.ray_ent(x, y, z, dx, 0.0, dz, depth)
        if e is not None:
            depth = e[3]
            h = self.geom.ray(x, y, z, dx, 0.0, dz, depth)
            if h is None: h = (-2,) + e
        else:
            h = self.geom.ray(x, y, z, dx, 0.0, dz, depth)
        if h is None: return None
        nz_ = F(180.0 - atan2(0.0, 0.0, h[7] * 100.0, h[6] * 100.0))
        nx_ = F(180.0 - atan2(0.0, 0.0, h[5] * 100.0, h[6] * 100.0))
        if not ((nz_ == 90.0 and nx_ == 90.0) or abs(nz_) >= 30.0 or abs(nx_) >= 30.0): return None
        return h

    def test_move(self, x, y, z, length, yaw):
        height = 0.0 if self.flags & (JUMPING | FALLING) else 10.01
        r = F(M_DIAM * 0.5)
        s, c = sin_cos_rad(deg2rad(yaw)); c = -c
        depth = F(length + r)
        tdx, tdz = F(length * s), F(length * c)
        hit = None
        for hh in (height, F(M_HEIGHT * 0.75)):
            h = self.ray(x, F(y + hh), z, s, c, depth)
            if h is not None and h[4] <= depth:
                dd = F(h[4] - depth)
                proj = F(F(tdx * h[5]) + F(tdz * h[7]))
                sx_ = F(F(tdx - F(proj * h[5])) * 0.5); sz_ = F(F(tdz - F(proj * h[7])) * 0.5)
                x = F(x + F(F(dd * s) + sx_)); z = F(z + F(F(dd * c) + sz_))
                hit = h[0]
                break
        return hit, F(x + tdx), F(z + tdz)

    def lateral_overlap(self, x, y, z, yaw):
        r = F(M_DIAM * 0.5)
        height = F(M_HEIGHT * 0.286) if not (self.flags & (JUMPING | FALLING)) else 1.0
        s, c = sin_cos_rad(deg2rad(yaw)); c = -c
        h = self.ray(x, F(y + height), z, s, c, r)
        if h is not None and h[4] <= r:
            dd = F(h[4] - r)
            x = F(x + F(dd * s)); z = F(z + F(dd * c))
            return h[0], x, z
        return None, x, z

    def intersect_world(self):
        ang = 0.0
        for i in range(4):
            _, self.x, self.z = self.lateral_overlap(self.x, self.y, self.z, ang)
            ang = F(ang + 90.0)

    # ---- action updates ----
    def check_jump(self):
        if self.pressed & A_BTN:
            self.set_action(JUMP); return True
        return False

    def check_hammer(self):
        if self.pressed & B_BTN:
            self.set_action(HAMMER); return True
        return False

    def upd_idle(self):
        first = False
        if self.changed:
            self.changed = False; first = True
            self.air = 0; self.speed = 0.0
        ang, mag = self.move_vector()
        if self.check_jump():
            if mag != 0.0 or self.tyaw != ang: self.tyaw = ang
            return
        if not first and self.check_hammer(): return
        if mag != 0.0:
            self.set_action(WALK); self.tyaw = ang

    def upd_walk(self, run):
        first = False
        if self.changed:
            self.changed = False; first = True
            self.speed = RUN_SPEED if run else WALK_SPEED
        if run: self.speed = RUN_SPEED
        ang, mag = self.move_vector()
        if self.check_jump(): return
        if not first and self.check_hammer(): return
        ang, mag = self.move_vector()
        if mag == 0.0:
            self.set_action(IDLE); return
        if abs(F(self.prev_rel - ang)) <= 90.0 and (run or abs(int(mag) - 0) < 20):   # D_800F7B44 is never written (stays 0)
            if not (self.anim & PA_80):
                if run or mag >= 20.0: self.tyaw = ang
            self.anim &= ~PA_80
        else:
            if self.anim & PA_80: self.tyaw = ang
            else: self.anim |= PA_80
        if run:
            if math.sqrt(self.sx * self.sx + self.sy * self.sy) <= 55.0: self.set_action(WALK)
        else:
            if self.sx * self.sx + self.sy * self.sy > 55 * 55: self.set_action(RUN)

    def upd_jump(self):
        if self.changed:
            self.changed = False
            self.air = 0
            self.flags |= JUMPING
            if self.action == JUMP: self.g = list(G_JUMP)
        self.air += 1

    def upd_fall(self):
        if self.changed:
            self.changed = False
            self.flags = (self.flags & ~JUMPING) | FALLING
        self.air += 1

    def upd_land(self):
        if self.changed:
            self.changed = False
            self.air = 0
        self.speed = F(self.speed * 0.6)
        if self.check_jump(): return
        ang, mag = self.move_vector()
        if mag != 0.0:
            self.set_action(WALK); self.tyaw = ang
        else:
            self.set_action(IDLE)

    def hammer_test(self):
        """hammer.c action_hammer_test_swing_collision at the swing's first frame: True if the swing hits (-> 3-part
        smoke_impact, data 0xD0, at s+2; a miss gives 6 parts, data 0x16C).  Uses curYaw / trueAnimation from the
        previous frame's sprite update and PrevPlayerCamRelativeYaw."""
        hg = HAMMER_GEOM[0] or HAMMER_GEOM.__setitem__(0, Geom(ignore=0x8000)) or HAMMER_GEOM[0]
        def side_angle():
            d = angle_diff(0.0, self.cur_yaw)
            if d < -5.0 and d > -175.0: d = 0.0
            elif d > 5.0 and d < 175.0: d = 180.0
            else: d = float(self.prev_rel)
            return clamp_angle(F(F(d - 90.0) + 0.0))
        height = F(M_HEIGHT * 0.286) if not (self.flags & (JUMPING | FALLING)) else 1.0
        r = F(M_DIAM * 0.5); depth = F(4.0 + r)
        for attempt in (0, 1):
            yaw = side_angle()
            if (attempt == 0) == self.back:
                ang = clamp_angle(F(F(yaw + 90.0) - 0.0))
                if attempt == 0: yaw = F(yaw + (-30.0 if 90.0 <= ang < 270.0 else 30.0))
                else: yaw = F(yaw + (15.0 if 90.0 <= ang < 270.0 else -15.0))
            s, c = sin_cos_rad(deg2rad(yaw))
            ls, lc = sin_cos_rad(deg2rad(yaw)); lc = -lc
            for i in range(1, 16):
                x = F(self.x + F(s * i)); z = F(self.z - F(c * i)); y = F(self.y + height)
                e = hg.ray_ent(x, y, z, ls, 0.0, lc, depth)
                if e is not None:
                    if e[3] <= depth: return True
                    continue
                h = hg.ray(x, y, z, ls, 0.0, lc, depth)
                if h is not None and h[4] <= depth: return True
        return False

    def upd_hammer(self):
        if self.changed:
            self.changed = False; self.htime = 0
            self.hits.append((self.nframe, self.hammer_test()))
            return
        self.htime += 1      # frames since the B press; the swing ends after 10, or at a B re-press from frame 7 on
        if self.htime >= HAMMER_FRAMES or (self.htime >= 7 and self.pressed & B_BTN):
            self.set_action(IDLE)

    def action_loop(self):
        self.changed_any = False
        while True:
            a = self.action
            if a == IDLE: self.upd_idle()
            elif a == WALK: self.upd_walk(False)
            elif a == RUN: self.upd_walk(True)
            elif a in (JUMP, HOP): self.upd_jump()
            elif a == FALL: self.upd_fall()
            elif a == LAND: self.upd_land()
            elif a == HAMMER: self.upd_hammer()
            else: raise NotImplementedError('action %d' % a)
            if not self.changed: break

    # ---- vertical ----
    def integrate(self):
        g = self.g
        g[2] = F(g[2] + g[3]); g[1] = F(g[1] + g[2]); g[0] = F(g[0] + g[1])
        return g[0]

    def phys_jump(self):
        if self.air != 0:
            if self.action == HOP:
                self.g[0] = F(self.g[0] - 4.5)
                self.y = F(self.y + self.g[0])
                if self.g[0] <= 0.0:
                    self.g = list(G_FALL); self.integrate(); self.set_action(FALL)
                return
            if not (self.b & A_BTN):
                self.set_action(HOP); self.integrate()
        self.integrate()
        if self.g[0] <= 0.0:
            self.g = list(G_FALL); self.integrate(); self.set_action(FALL)
        self.y = F(self.y + self.g[0])

    def phys_fall(self):
        v = self.integrate()
        ny = F(self.y + v)
        if ny <= self.floor:
            self.y = self.floor; self.landed = True
            self.flags &= ~(JUMPING | FALLING)
            self.land_air = self.air
            ang, mag = self.move_vector()
            if mag == 0.0:
                self.set_action(LAND)
            else:
                self.tyaw = ang
                self.set_action(RUN if self.sx * self.sx + self.sy * self.sy > 55 * 55 else WALK)
        else:
            self.y = ny

    # ---- lateral (collision_main_lateral, default case) ----
    def lateral(self):
        if self.action in (HAMMER, LAND): return
        ang, mag = self.move_vector()
        sp = F(mag * 0.03125)
        if not (self.flags & (FALLING | JUMPING)): sp = F(sp * 0.25)
        s, c = sin_cos_rad(deg2rad(ang))
        xb, zb = F(sp * s), F(F(-sp) * c)
        s, c = sin_cos_rad(deg2rad(self.tyaw))
        px = F(xb + F(self.speed * s)); pz = F(zb - F(self.speed * c))
        yaw = atan2(0.0, 0.0, px, pz)
        sp = F(math.sqrt(F(F(px * px) + F(pz * pz))))
        if self.flags & (FALLING | JUMPING) and sp > RUN_SPEED: sp = RUN_SPEED
        if sp == 0.0:
            self.intersect_world(); return
        x, z = self.x, self.z
        if sp > 4.0:
            h, x, z = self.test_move(x, self.y, z, 4.0, yaw)
            if h is None: h, x, z = self.test_move(x, self.y, z, F(sp - 4.0), yaw)
        else:
            h, x, z = self.test_move(x, self.y, z, sp, yaw)
        t1, x1, z1 = self.lateral_overlap(x, self.y, z, clamp_angle(F(yaw - 35.0)))
        t2, x2, z2 = self.lateral_overlap(x, self.y, z, clamp_angle(F(yaw + 35.0)))
        if t1 is None:
            if t2 is None: self.x, self.z = x, z
            else: self.x, self.z = x1, z1
        elif t2 is None:
            self.x, self.z = x2, z2
        self.intersect_world()

    def update_sprite(self):
        self.cur_yaw_prev = self.cur_yaw
        self.back = abs(angle_diff(0.0, self.cur_yaw)) < 60.0
        rel = angle_diff(0.0, self.cur_yaw)
        if rel < -5.0 and rel > -175.0: rel, d = 0.0, 0
        elif rel > 5.0 and rel < 175.0: rel, d = 180.0, 1
        else: rel, d = float(self.prev_rel), 2
        if self.prev_dir != d and d != 2:
            self.prev_dir = d
            self.flip = 180.0 if d != 0 else -180.0
            if abs(angle_diff(0.0, self.cur_yaw)) >= 90.0: self.flip = -self.flip
        a = self.flip
        if a != 0.0:
            if a < 0.0:
                a = F(a + 28.0)
                if a > 0.0: a = 0.0
            if a > 0.0:
                a = F(a - 28.0)
                if a < 0.0: a = 0.0
        self.flip = a
        self.prev_rel = int(clamp_angle(rel))
        self.face = clamp_angle(F(self.flip + clamp_angle(rel)))
        self.cur_yaw = self.tyaw

    def frame(self, b, rx, ry):
        """one game frame with the raw input (buttons, stick x, stick y); returns the state tuple"""
        dz = lambda v: (max(v - 4, 0) if v > 0 else (min(v + 4, 0) if v < 0 else 0))
        self.sx, self.sy = dz(rx), dz(ry)
        self.b = b; self.pressed = b & ~self.prevb; self.prevb = b
        self.landed = False
        self.nframe += 1
        self.action_loop()
        if self.flags & JUMPING: self.phys_jump()
        if self.flags & FALLING: self.phys_fall()
        self.lateral()
        self.update_sprite()
        self.prev_mag = int(self.move_vector()[1])
        return self.state()

    def state(self):
        return (self.x, self.y, self.z, self.flags, self.anim, self.action, self.face)


def run_inputs(snap0, inputs, geom=None):
    M = Mario(snap0, geom)
    return [M.state()] + [M.frame(b, x, y) for (b, x, y, n) in inputs]


if __name__ == '__main__' and sys.argv[1:2] == ['validate']:
    D = sys.argv[2] if len(sys.argv) > 2 else '/dev/shm/pmbot/apglib/traces'
    geom = Geom()
    n = ok = 0
    for f in sorted(os.listdir(D)):
        t = json.load(open(os.path.join(D, f))); c = json.load(open(t['src']))
        inputs = c['inputs'] + [[0, 0, 0, 2]] * c['WMAX']
        st = run_inputs(t['steps'][0], inputs, geom)
        n += 1
        first = None
        for i in range(1, len(t['steps'])):
            r = t['steps'][i]['m']; m = st[i]
            if abs(m[0] - r[0]) > 1e-3 or abs(m[1] - r[1]) > 1e-3 or abs(m[2] - r[2]) > 1e-3 or m[5] != r[5] or (m[3] & 6) != (r[3] & 6):
                first = (i, inputs[i - 1], [round(v, 3) for v in m[:3]], m[5], hex(m[3] & 6), '| real', [round(v, 3) for v in r[:3]], r[5], hex(r[3] & 6))
                break
        ok += first is None
        if first and os.environ.get('V'): print(f, c['seq'], first)
    print('%d traces, Mario model matches (pos 1e-3, action, jump/fall flags) every step in %d' % (n, ok))
