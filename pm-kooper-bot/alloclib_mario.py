"""alloclib Mario model: apglib_mario.Mario (validated bit-exact on omo_11) generalised to any room:
  * camera yaw: the room's camera yaw (scenario camyaw) instead of 0 (move vector, sprite facing)
  * world-yaw inputs: a step can carry the intended world yaw (alloclib_scen 'walk'/'jump' actions); the capture
    tool steers with the live camera so that Mario's world direction is the same in the game, which makes the model
    independent of camera drift (kmr_03's camera turns 6 degrees while Mario walks)
  * floor: flat, at the start height (`floor`); walls/lateral collision from the room's collider dump (Geom of
    data/alloclib/rooms/<room>.coll.json) or none.  Slopes, steps, edges and entities are NOT modelled.
  * hammer: the swing's hit test is collision dependent, so it is explicit (scenario: ['hammer', wait, 'hit']);
    default miss.
  * spin (Z, spin.c): substate 0 for 25 frames (spinCountdown), substate 1 until the sprite angle wraps to 0/180,
    substate 2 for 2 frames, then idle; PA_FLAG_SPINNING (0x10000) stays 4 more frames (stopSoundTimer); speed
    runSpeed * speedModifier along targetYaw with no stick bump (collision_main_lateral spinning branch).

Heap-relevant events per frame (surfaces.c surface_standard_behavior, default surface; other surfaces: see
alloclib_events.SURFACE): see events() below; counter D_80109488 (JP 0x80109618, s16)."""
import math
from apglib_goompa import F, Geom, deg2rad, sin_cos_rad, sin_rad, cos_rad, atan2, clamp_angle, angle_diff, dist2D
import apglib_mario as AM
from apglib_mario import IDLE, WALK, RUN, JUMP, HOP, FALL, LAND, HAMMER, JUMPING, FALLING, A_BTN, B_BTN, Z_BTN

SPIN = 26
PA_SPINNING = 0x10000
DUST_COUNTER = 0x80109618


class RoomGeom(Geom):
    """room colliders + entity boxes.  boxes: axis-aligned (x0, x1, y0, y1, z0, z1) (entity rot y a multiple of 90:
    exact float behaviour of test_ray_entities); rboxes: rotated (cx, cz, hx, hz, y0, y1, rot_deg) -- the ray is
    taken into the entity's frame as test_ray_entities does with the inverse transform (x_l = x cos - z sin,
    z_l = x sin + z cos); double precision there (not bit-exact float32 matrices)."""
    def __init__(self, path=None, ignore=0x10000, boxes=(), rboxes=()):
        self._cache = {}
        self.cols = []
        self.BOXES = list(boxes)
        if path:
            Geom.__init__(self, path, ignore)
            self.BOXES = list(boxes)
        self.RBOXES = list(rboxes)

    def ray_ent(self, sx, sy, sz, dx, dy, dz, length):
        best = Geom.ray_ent(self, sx, sy, sz, dx, dy, dz, length)
        for (cx, cz, hx, hz, y0, y1, rot) in self.RBOXES:
            c, s_ = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            lx, lz = (sx - cx) * c - (sz - cz) * s_, (sx - cx) * s_ + (sz - cz) * c
            ldx, ldz = dx * c - dz * s_, dx * s_ + dz * c
            sub = Geom.__new__(Geom); sub.BOXES = [(-hx, hx, y0, y1, -hz, hz)]
            r = Geom.ray_ent(sub, lx, sy, lz, ldx, dy, ldz, length if best is None else min(length if length >= 0 else 1e30, best[3]))
            if r is None: continue
            hxl, hy, hzl, t, nx, ny, nz = r
            wx, wz = hxl * c + hzl * s_ + cx, -hxl * s_ + hzl * c + cz
            wnx, wnz = nx * c + nz * s_, -nx * s_ + nz * c
            if best is None or t < best[3]:
                best = (F(wx), F(hy), F(wz), t, F(wnx), ny, F(wnz))
        return best


class WMario(AM.Mario):
    def __init__(self, m, camyaw, geom=None, floor=None, hits=(), dust_counter=4):
        """m = alloclib_cap snapshot 'm' list [x, y, z, flags, anim, action, substate, speed, timeInAir, targetYaw,
        curYaw, face]"""
        snap = {'m': [m[0], m[1], m[2], m[3], m[4], m[5], m[11] if len(m) > 11 else 0.0, m[9]]}
        AM.Mario.__init__(self, snap, geom or RoomGeom(), floor if floor is not None else m[1])
        self.base_floor = self.floor
        self.camyaw = F(camyaw)
        self.cur_yaw = m[10]
        rel = angle_diff(self.camyaw, self.cur_yaw)
        self.back = abs(rel) < 60.0
        face = snap['m'][6]
        self.prev_rel = 180 if (face % 360.0) >= 90 and (face % 360.0) < 270 else 0
        self.prev_rel = 180 if face >= 90.0 else 0
        self.prev_dir = 1 if self.prev_rel == 180 else 0
        self.hitq = list(hits)
        self.wyaw = None
        self.spin = None
        self.stop_timer = 0
        self.dust_cnt = dust_counter
        self.air_t = m[8]
        self.prev_action = m[5]
        self.prev_state_action = m[5]

    # -- input
    def move_vector(self):
        sx, sy = self.sx, -self.sy
        mag = dist2D(0.0, 0.0, sx, sy)
        if mag >= 70.0: mag = 70.0
        if mag == 0.0: return self.tyaw, mag
        if self.wyaw is not None:
            return F(clamp_angle(F(self.wyaw))), mag
        return clamp_angle(F(atan2(0.0, 0.0, sx, sy) + self.camyaw)), mag

    # -- hammer: explicit hit flag
    def hammer_test(self):
        return self.hitq.pop(0) if self.hitq else False

    # -- spin
    def check_spin(self):
        if self.anim & PA_SPINNING: return False
        if self.pressed & Z_BTN or (self.spin and self.spin.get('buffered_go')):
            self.spin_prev = self.action
            self.set_action(SPIN)
            return True
        return False

    def upd_spin(self):
        first = False
        if self.changed:
            self.changed = False
            self.anim |= PA_SPINNING
            self.spin = {'t': 0, 'sub': 0, 'cd': 25, 'buf': False}
            rate = 40.0 if clamp_angle(F(self.tyaw - self.camyaw)) <= 180.0 else -40.0
            self.spin['rate'] = rate
            ang, mag = self.move_vector()
            self.tyaw = ang
            self.spin['mag'] = mag
            self.spin['prev'] = getattr(self, 'spin_prev', IDLE)
            first = True
        sp = self.spin
        if not first and (self.pressed & (A_BTN | B_BTN)):
            self.anim &= ~PA_SPINNING
            ang, mag = self.move_vector(); self.tyaw = ang
            if self.pressed & A_BTN: self.set_action(JUMP)
            else: self.set_action(HAMMER)
            return
        if sp['cd'] < 11 and self.pressed & Z_BTN: sp['buf'] = True
        if sp['sub'] == 0 and getattr(self, 'push_wall', False):
            # spin.c: pushingAgainstWall (set by the previous frame's lateral collision) for 10 frames -> substate 1
            sp['hw'] = sp.get('hw', 0) + 1
            if sp['hw'] >= 10: sp['sub'] = 1
        if sp['sub'] >= 2:
            sp['t'] -= 1
            if sp['t'] == 0:
                self.stop_timer = 4
                self.anim &= ~PA_SPINNING          # spin.c: cleared at the end (stopSoundTimer is only the sound)
                self.set_action(IDLE)
            self.speed = 0.0
            return
        if sp['t'] <= 15:
            mod = 2.0 if sp['mag'] else 0.0
        else:
            mod = F(2.0 - F((sp['t'] - 15 - 1) * 0.5))
            if mod < 0.1: mod = F(0.1)
            if sp['mag'] == 0.0: mod = 0.0
        sp['t'] += 1
        ang, mag = self.move_vector()
        if sp['prev'] == IDLE:
            self.speed = F(AM.RUN_SPEED * mod) if mag != 0.0 else 0.0
        elif sp['prev'] in (WALK, RUN):
            self.speed = F(AM.RUN_SPEED * mod)
        if sp['sub'] == 0:
            sp['cd'] -= 1
            if sp['cd'] > 0:
                if sp['t'] >= 2: self.face = clamp_angle(F(self.face + sp['rate']))
                return
            sp['sub'] = 1
        if sp['sub'] == 1:
            a = self.face
            self.face = F(a + sp['rate'])
            if sp['buf']:
                sp['t'] = 2; sp['sub'] = 2
            elif a < self.face:
                if self.face >= 180.0 and a < 180.0:
                    self.face = 180.0; sp['t'] = 2; sp['sub'] = 2
            elif self.face <= 0.0 and a < 90.0:
                self.face = 0.0; sp['t'] = 2; sp['sub'] = 2
            self.face = clamp_angle(self.face)

    def action_loop(self):
        while True:
            a = self.action
            if a in (IDLE, WALK, RUN):
                self.check_spin()
                a = self.action
            if a == IDLE: self.upd_idle()
            elif a == WALK: self.upd_walk(False)
            elif a == RUN: self.upd_walk(True)
            elif a in (JUMP, HOP): self.upd_jump()
            elif a == FALL: self.upd_fall()
            elif a == LAND: self.upd_land()
            elif a == HAMMER: self.upd_hammer()
            elif a == SPIN: self.upd_spin()
            else: raise NotImplementedError('action %d' % a)
            if not self.changed: break

    def lateral(self):
        self.push_wall = False
        if self.anim & PA_SPINNING and self.action not in (HAMMER, LAND):
            sp = self.speed
            if sp == 0.0:
                self.intersect_world(); return
            s, c = sin_cos_rad(deg2rad(self.tyaw))
            px, pz = F(sp * s), F(F(-sp) * c)
            yaw = atan2(0.0, 0.0, px, pz)
            sp = F(math.sqrt(F(F(px * px) + F(pz * pz))))
            x, z = self.x, self.z
            if sp > 4.0:
                h, x, z = self.test_move(x, self.y, z, 4.0, yaw)
                if h is None: h, x, z = self.test_move(x, self.y, z, F(sp - 4.0), yaw)
            else:
                h, x, z = self.test_move(x, self.y, z, sp, yaw)
            self.push_wall = h is not None
            self.x, self.z = x, z
            self.intersect_world()
            return
        AM.Mario.lateral(self)

    # ---- floor: the flat base floor, raised by entity box tops under Mario (center or one of the floor rays at
    # 0.28 * diameter); no collider floors/slopes/steps (explicit limitation)
    FLOOR_R = F(26 * 0.28)

    def floor_at(self, x, z, y):
        f = self.base_floor
        r = self.FLOOR_R
        for (x0, x1, y0, y1, z0, z1) in self.geom.BOXES:
            if x0 - r <= x <= x1 + r and z0 - r <= z <= z1 + r and y1 <= y + 0.01 and y1 > f:
                f = y1
        for (cx, cz, hx, hz, y0, y1, rot) in getattr(self.geom, 'RBOXES', ()):
            c, s_ = math.cos(math.radians(rot)), math.sin(math.radians(rot))
            lx, lz = (x - cx) * c - (z - cz) * s_, (x - cx) * s_ + (z - cz) * c
            if abs(lx) <= hx + r and abs(lz) <= hz + r and y1 <= y + 0.01 and y1 > f:
                f = y1
        return f

    def phys_fall(self):
        self.floor = self.floor_at(self.x, self.z, self.y)
        AM.Mario.phys_fall(self)

    def ground_check(self):
        if self.flags & (JUMPING | FALLING): return
        f = self.floor_at(self.x, self.z, self.y)
        if f < self.y - 0.01:
            # walked off a box top: fall (fall.c initialisation; no STEP_DOWN modelling)
            self.g = list(AM.G_FALL)
            self.flags |= FALLING
            self.set_action(FALL); self.changed = False
            self.air = 0

    def update_sprite(self):
        if self.action == SPIN and self.spin and self.spin['sub'] < 2 or (self.action == SPIN):
            # the spin drives spriteFacingAngle itself; player_update_sprite keeps curYaw = targetYaw
            self.cur_yaw = self.tyaw
            return
        cam = self.camyaw
        self.back = abs(angle_diff(cam, self.cur_yaw)) < 60.0
        rel = angle_diff(cam, self.cur_yaw)
        if rel < -5.0 and rel > -175.0: rel, d = 0.0, 0
        elif rel > 5.0 and rel < 175.0: rel, d = 180.0, 1
        else: rel, d = float(self.prev_rel), 2
        if self.prev_dir != d and d != 2:
            self.prev_dir = d
            self.flip = 180.0 if d != 0 else -180.0
            if abs(angle_diff(cam, self.cur_yaw)) >= 90.0: self.flip = -self.flip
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

    def step(self, b, x, y, wyaw=None):
        """one frame; returns (state, events) with events from surface_standard_behavior on a default surface:
        'dust' (walking_dust arg0 0), 'land' (landing_dust type 0), 'hammer' (swing start: hit flag)"""
        self.wyaw = wyaw
        if self.stop_timer:
            self.stop_timer -= 1
            if self.stop_timer == 0: self.anim &= ~PA_SPINNING
        pa = self.action
        nh = len(self.hits)
        st = self.frame(b, x, y)
        self.ground_check()
        st = self.state()
        a = self.action
        ev = []
        # timeInAir (jump.c / fall.c): 1 on the jump's first frame, +1 per airborne frame; LandedTimeInAir = its value
        # before the LAND frame
        landed_air = self.air_t
        if a in (JUMP, HOP) and pa != a: self.air_t = 1        # (a hop resets it)
        elif a in (JUMP, HOP, FALL, 9): self.air_t += 1
        else: self.air_t = 0
        if a == LAND and pa != LAND and landed_air >= 10:
            ev.append(('land',))
        elif a == SPIN and self.speed != 0.0:
            c = self.dust_cnt; self.dust_cnt = c + 1
            if c >= 4: self.dust_cnt = 2; ev.append(('dust',))
        elif a != RUN and not (a == SPIN and self.spin and self.spin['sub'] == 0):
            self.dust_cnt = 4
        else:
            c = self.dust_cnt; self.dust_cnt = c + 1
            if c >= 4: self.dust_cnt = 0; ev.append(('dust',))
        for fr, hit in self.hits[nh:]:
            ev.append(('hammer', hit))
        return st, ev
