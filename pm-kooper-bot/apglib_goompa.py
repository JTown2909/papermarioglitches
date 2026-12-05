"""Goompa (partner 5, a walking partner) follow model for omo_11: a port of the decomp's walking-partner code
(partners.c partner_walking_update_player_tracking / partner_walking_follow_player / partner_do_player_collision,
npc.c update_npcs world collision + gravity, npc_collision.c raycasts, collision.c ray-triangle tests) driven by
Mario's per-step trace.  One step = one game frame (2 VIs).  Single-precision arithmetic is emulated (F) where the
game stores floats; the trig uses libultra's sins table (data/omo11/apglib_sintable.json) and the game's atan2.

Frame order (main_loop.c / state_world.c): update_scripts (the partner script: player tracking + follow state
machine + partner_do_player_collision, seeing Mario and the camera as they were at the end of the previous frame),
then update_npcs (Goompa's world collision and gravity), then update_player, update_effects, update_cameras.

Heap-relevant outputs (per frame): 'dust' = fx_walking_dust (1-part effect, data 0x78) from spawn_default_surface_
effects in RUN mode (moveSpeed >= 4, every 5th call: global counter D_80077C14, JP 0x80077BE4); 'land' =
fx_landing_dust (3-part, data 0xCC) when he lands from a follow hop.  Both are created during update_scripts, i.e.
before Mario's own effects of that frame.

usage: apglib_goompa.py validate [trace dir]      compare the model with the captured per-step traces
"""
import json, math, os, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'data', 'omo11')
_S = struct.Struct('f')


def F(x):
    return _S.unpack(_S.pack(x))[0]


SIN = json.load(open(os.path.join(DATA, 'apglib_sintable.json')))
TAU = F(6.28318)
K_BIN = F(0x8000 / math.pi)
SHT_MINV = 3.051851e-05
ATAN = [F(v) for v in (
    1.0, 1.273187, 1.27303, 1.272768, 1.272402, 1.271932, 1.271358, 1.270681, 1.269902, 1.269021, 1.268038,
    1.266956, 1.265774, 1.264494, 1.263116, 1.261643, 1.260075, 1.258413, 1.256659, 1.254815, 1.252881,
    1.250859, 1.248752, 1.24656, 1.244285, 1.241929, 1.239494, 1.236981, 1.234393, 1.231731, 1.228997,
    1.226192, 1.22332, 1.220382, 1.217379, 1.214315, 1.211189, 1.208006, 1.204766, 1.201471, 1.198124,
    1.194727, 1.191281, 1.187787, 1.18425, 1.180669, 1.177047, 1.173386, 1.169687, 1.165952, 1.162184,
    1.158384, 1.154553, 1.150693, 1.146806, 1.142893, 1.138957, 1.134998, 1.131018, 1.127019, 1.123002,
    1.118969, 1.11492, 1.110858, 1.106783, 1.102697, 1.098601, 1.094496, 1.090384, 1.086266, 1.082142,
    1.078014, 1.073883, 1.06975, 1.065616, 1.061482, 1.057348, 1.053216, 1.049087, 1.04496, 1.040838,
    1.036721, 1.03261, 1.028504, 1.024406, 1.020316, 1.016234, 1.01216, 1.008097, 1.004043, 1.0)]

# ---------------- math (43F0.c) ----------------

def deg2rad(d):
    return F(F(d * TAU) / 360.0)


def _binang(r):
    t = F(r * K_BIN)
    if t >= 0x100000 or t <= -0x100000:
        q = F(t / 0x100000)
        t = F(t - F(float(int(q)) * 0x100000))
    return int(t) & 0xFFFF


def _sins(x):
    x >>= 4
    v = SIN[0x3FF - (x & 0x3FF)] if x & 0x400 else SIN[x & 0x3FF]
    return -v if x & 0x800 else v


def sin_rad(r):
    return F(_sins(_binang(r)) * SHT_MINV)


def cos_rad(r):
    return F(_sins((_binang(r) + 0x4000) & 0xFFFF) * SHT_MINV)


def sin_cos_rad(r):
    b = _binang(r)
    return F(_sins(b) * SHT_MINV), F(_sins((b + 0x4000) & 0xFFFF) * SHT_MINV)


def _round(x):
    return -int(0.5 - x) if not (x >= 0.0) else int(0.5 + x)


def atan2(sx, sz, ex, ez):
    dx = F(ex - sx); dz = F(ez - sz)
    ax, az = abs(dx), abs(dz)
    if az < ax:
        r = F(F(az / ax) * 45.0)
        r = F(r * ATAN[_round(F(2.0 * r))])
        if dx >= 0.0:
            return F(r + 90.0) if dz >= 0.0 else F(90.0 - r)
        return F(270.0 - r) if dz >= 0.0 else F(r + 270.0)
    if az == 0.0:
        return 0.0
    r = F(F(ax / az) * 45.0)
    r = F(r * ATAN[_round(F(2.0 * r))])
    if dz >= 0.0:
        return F(180.0 - r) if dx >= 0.0 else F(r + 180.0)
    if not (dx >= 0.0):
        return F(360.0 - r)
    return r


def clamp_angle(t):
    if abs(t) > 3600.0:
        ti = int(t)
        ti = ti - (ti // 360) * 360 if ti >= 0 else ((-ti) // 360) * 360 + ti
        return float(ti)
    while True:
        if t < 0.0: t = F(t + 360.0)
        if t >= 360.0: t = F(t - 360.0)
        if t >= 0.0 and t < 360.0: return t


def angle_diff(a, b):
    if abs(F(b - a)) >= 180.0:
        b = F(b + 360.0) if b < a else F(b - 360.0)
    return F(b - a)


def dist2D(ax, ay, bx, by):
    dx = F(bx - ax); dy = F(by - ay)
    return F(math.sqrt(F(F(dx * dx) + F(dy * dy))))


def add_polar(x, y, r, theta):
    s, c = sin_cos_rad(deg2rad(theta))
    return F(x + F(r * s)), F(y - F(r * c))


# ---------------- collision (collision.c, npc_collision.c) ----------------

class Geom:
    """the map's colliders as loaded in RAM (data/omo11/apglib_collision.json, dumped by apglib_trace.py DUMPCOLL)"""
    def __init__(self, path=os.path.join(DATA, 'apglib_collision.json'), ignore=0x10000):
        self._cache = {}
        self.cols = []
        for c in json.load(open(path))['colliders']:
            if not c['tris'] or (c['flags'] & ignore) or not c['aabb']: continue
            self.cols.append((c['id'], c['aabb'], [tuple(map(tuple, t[:7])) + (t[7],) for t in c['tris']]))

    # entities with collision: the Super Block (Entity at (-115, 270, -120), aabb 25x25x25, rot y 180; the game halves
    # the s16 aabb with integer division -> +-12).  Box = (x0, x1, y0, y1, z0, z1).
    BOXES = [(-127.0, -103.0, 270.0, 295.0, -132.0, -108.0)]

    def ray_ent(self, sx, sy, sz, dx, dy, dz, length):
        """test_ray_entities for axis-aligned boxes (one-sided faces, edges inclusive) -> (hx, hy, hz, depth, nx, ny, nz)"""
        best = None
        for (x0, x1, y0, y1, z0, z1) in self.BOXES:
            for ax, val, sgn in ((0, x0, -1), (0, x1, 1), (1, y0, -1), (1, y1, 1), (2, z0, -1), (2, z1, 1)):
                p = (sx, sy, sz)[ax]; dv = (dx, dy, dz)[ax]
                d = sgn * (p - val); dn = sgn * dv
                if d < 0 or dn >= 0: continue
                t = F(-d / dn)
                hx, hy, hz = F(sx + dx * t), F(sy + dy * t), F(sz + dz * t)
                if ax != 0 and not (x0 <= hx <= x1): continue
                if ax != 1 and not (y0 <= hy <= y1): continue
                if ax != 2 and not (z0 <= hz <= z1): continue
                if (length < 0 or t < length) and (best is None or t < best[3]):
                    n = [0.0, 0.0, 0.0]; n[ax] = float(sgn)
                    best = (hx, hy, hz, t, n[0], n[1], n[2])
        return best

    def ray(self, sx, sy, sz, dx, dy, dz, length):
        """test_ray_colliders -> (colliderID, hx, hy, hz, depth, nx, ny, nz) or None (memoised: a pure function)"""
        k = (sx, sy, sz, dx, dy, dz, length)
        c = self._cache
        if k in c: return c[k]
        if len(c) > 200000: c.clear()
        r = c[k] = self._ray(sx, sy, sz, dx, dy, dz, length)
        return r

    def _ray(self, sx, sy, sz, dx, dy, dz, length):
        if dx == 0 and dy == 0 and dz == 0: return None
        L = length
        mnx, mxx = (sx + dx * L, sx) if dx < 0 else (sx, sx + dx * L)
        mny, mxy = (sy + dy * L, sy) if dy < 0 else (sy, sy + dy * L)
        mnz, mxz = (sz + dz * L, sz) if dz < 0 else (sz, sz + dz * L)
        hit = None
        mode = 0 if (dx == 0 and dz == 0 and dy == -1.0) else (1 if dy == 0 else 2)
        for cid, ab, tris in self.cols:
            if mxx < ab[0] or mnx > ab[3] or mxz < ab[2] or mnz > ab[5] or mxy < ab[1] or mny > ab[4]: continue
            for (v1, v2, v3, e13, e21, e32, n, one) in tris:
                if n[0] == 0 and n[1] == 0 and n[2] == 0: continue
                d = F(F(F(n[0] * F(sx - v1[0])) + F(n[1] * F(sy - v1[1]))) + F(n[2] * F(sz - v1[2])))
                if mode == 0:
                    if one:
                        if d < 0 or n[1] <= 0: continue
                        if (sz - v1[2]) * e13[0] - (sx - v1[0]) * e13[2] < 0: continue
                        if (sz - v2[2]) * e21[0] - (sx - v2[0]) * e21[2] < 0: continue
                        if (sz - v3[2]) * e32[0] - (sx - v3[0]) * e32[2] < 0: continue
                    else:
                        if n[1] * d <= 0: continue
                        if ((sz - v1[2]) * e13[0] - (sx - v1[0]) * e13[2]) * d < 0: continue
                        if ((sz - v2[2]) * e21[0] - (sx - v2[0]) * e21[2]) * d < 0: continue
                        if ((sz - v3[2]) * e32[0] - (sx - v3[0]) * e32[2]) * d < 0: continue
                    cosA = -n[1]
                elif mode == 1:
                    dn = F(F(n[0] * dx) + F(n[2] * dz))
                    def side(v, e):
                        return (sx - v[0]) * (-e[1] * dz) + (sy - v[1]) * (e[0] * dz - e[2] * dx) + (sz - v[2]) * (e[1] * dx)
                    if one:
                        if d < 0 or dn >= 0: continue
                        if side(v1, e13) < 0 or side(v2, e21) < 0 or side(v3, e32) < 0: continue
                    else:
                        if dn * d >= 0: continue
                        if side(v1, e13) * d < 0 or side(v2, e21) * d < 0 or side(v3, e32) * d < 0: continue
                    cosA = dn
                else:
                    dn = n[0] * dx + n[1] * dy + n[2] * dz
                    def side(v, e):
                        return (sx - v[0]) * (e[2] * dy - e[1] * dz) + (sy - v[1]) * (e[0] * dz - e[2] * dx) + (sz - v[2]) * (e[1] * dx - e[0] * dy)
                    if one:
                        if d < 0 or dn >= 0: continue
                        if side(v1, e13) < 0 or side(v2, e21) < 0 or side(v3, e32) < 0: continue
                    else:
                        if dn * d >= 0: continue
                        if side(v1, e13) * d < 0 or side(v2, e21) * d < 0 or side(v3, e32) * d < 0: continue
                    cosA = dn
                t = F(-d / cosA)
                if L >= 0 and L <= t: continue
                L = t
                if mode == 0: hit = (cid, sx, F(sy - L), sz, L, n[0], n[1], n[2])
                else: hit = (cid, F(sx + dx * L), F(sy + dy * L), F(sz + dz * L), L, n[0], n[1], n[2])
        return hit


class NpcColl:
    """npc_collision.c for the partner (entities ignored: none are near Goompa's paths here)"""
    def __init__(self, geom):
        self.g = geom
        self.hitq = -1          # NpcHitQueryColliderID

    def raycast_down(self, x, y, z, depth):
        h = self.g.ray(x, y, z, 0.0, -1.0, 0.0, abs(depth))
        if h is None: return -1, x, y, z, depth
        return h[0], h[1], h[2], h[3], h[4]

    def raycast_down_around(self, x, y, z, depth, yaw, radius):
        """-> (hit, y, depth)"""
        radius = F(radius / 2.5)
        hy = [-32767.0, -32767.0, -32767.0]
        mind = abs(depth); orig = mind
        has = False
        sy = y
        for k, off in enumerate((0.0, 120.0, -120.0)):
            s, c = sin_rad(deg2rad(clamp_angle(F(yaw + off)))), cos_rad(deg2rad(clamp_angle(F(yaw + off))))
            sx_, sz_ = F(x + F(radius * s)), F(z + F(F(-radius) * c))
            cid, _, sy, _, d = self.raycast_down(sx_, y, sz_, orig)
            if cid > -1 and d <= mind:
                hy[k] = sy; self.hitq = cid; mind = d; has = True
        if has:
            yy = max(hy[1], hy[0])
            if yy < hy[2]: yy = hy[2]
            return True, yy, mind
        return False, sy, depth

    def test_move_with_slipping(self, x, y, z, length, yaw, radius):
        s, c = sin_cos_rad(deg2rad(yaw))
        aX = F(length * s)
        full = F(F(length + radius) + F(radius * 0.5))
        c = -c
        aZ = F(length * c)
        h = self.g.ray(F(x - F(F(radius * s) * 0.5)), y, F(z - F(F(radius * c) * 0.5)), s, 0.0, c, full)
        res = -1; slip = False
        if h is not None and h[4] <= full:
            cid, _, _, _, depth, bX, nY, bZ = h
            a = atan2(0.0, 0.0, F(math.sqrt(F(F(bX * bX) + F(bZ * bZ)))), -nY)
            if a > 60.0 and a < 90.0: slip = True
            t = F(depth - full)
            dot = F(F(aX * bX) + F(aZ * bZ))
            ox = F(F(aX - F(dot * bX)) * 0.5); oz = F(F(aZ - F(dot * bZ)) * 0.5)
            x = F(x + F(F(t * s) + ox)); z = F(z + F(F(t * c) + oz))
            self.hitq = cid; res = cid
        if not slip:
            x = F(x + aX); z = F(z + aZ)
        return res, x, z

    def test_move_taller(self, x, y, z, length, yaw, height, radius):
        radius = F(radius * 0.5)
        r, nx, nz = self.test_move_with_slipping(x, F(F(y + height) - 1.0), z, abs(length), yaw, radius)
        if r <= -1:
            r, nx, nz = self.test_move_with_slipping(x, F(y + 10.01), z, abs(length), yaw, radius)
            return r > -1, nx, nz
        return True, nx, nz

    def test_move_simple(self, x, y, z, length, yaw, height, radius):
        r, nx, nz = self.test_move_with_slipping(x, F(y + 10.01), z, abs(length), yaw, F(radius * 0.5))
        return r > -1, nx, nz

    def test_move_complex(self, x, y, z, length, yaw, height, radius):
        radius = F(radius * 0.5)
        ret = 0
        for yo, code in ((F(height - 1.0), 4), (20.0, 3), (15.01, 2)):
            r, nx, nz = self.test_move_with_slipping(x, F(y + yo) if code != 4 else F(F(y + height) - 1.0), z, abs(length), yaw, radius)
            if r > -1: x, z, ret = nx, nz, code
        r, x, z = self.test_move_with_slipping(x, F(y + 10.01), z, abs(length), yaw, radius)
        if r > -1: ret = 1
        return ret, x, z


# ---------------- Goompa ----------------
GROUNDED, JUMPING, COLL_WORLD, COLL_FWD, DIRTY = 0x1000, 0x800, 0x2000, 0x4000, 0x08000000
PS_JUMPING, PS_FALLING = 0x2, 0x4
PA_SPINNING, PA_HIDDEN_PANEL = 0x10000, 0x800
A_LAND, A_STEP_DOWN = 10, 9
HEIGHT, DIAM = 24, 20
M_DIAM, M_HEIGHT = 26, 38     # Mario's colliderDiameter/Height (checked against RAM in validate)


class Goompa:
    """state = Goompa npc fields + partners.c follow globals + the 40-entry move history"""
    def __init__(self, snap, ring, geom=None, coll_pos=None):
        g, v = snap['g'], snap['v']
        self.x, self.y, self.z, self.yaw, self.speed, self.jv, self.jscale = g[:7]
        self.flags = g[7]; self.floor, self.wall = g[8], g[9]
        self.mtx, self.mty, self.mtz, self.fly, self.dur = g[10], g[11], g[12], g[13], g[14]
        self.idx, self.ptr, self.tether, _, self.state, self.cfca, self.cnt, self.angle = v
        self.ring = [list(r) for r in ring]          # [isJumping, x, y, z]
        self.cpos = tuple(coll_pos) if coll_pos else (self.x, self.y, self.z)
        self.nc = NpcColl(geom or Geom())
        self.ctr3a = 0                                 # D_800F803A (only used with D_8010CFCA != 0)

    # -- partner_walking_update_player_tracking --
    def track(self, M):
        mx, my, mz, mflags, manim, mact = M[:6]
        if mflags & (PS_FALLING | PS_JUMPING):
            jumping = not (mact == A_LAND or mact == A_STEP_DOWN)
        else:
            jumping = False
        cur = self.ring[self.idx]
        if (not cur[0] or not jumping) and (cur[1] != mx or cur[2] != my or cur[3] != mz):
            if self.ptr != self.idx + 1:
                self.idx = (self.idx + 1) % 40
                self.ring[self.idx] = [int(jumping), mx, my, mz]

    def move_heading(self, speed, yaw):
        a = deg2rad(yaw)
        s, c = sin_rad(a), cos_rad(a)
        self.x = F(self.x + F(speed * s)); self.z = F(self.z + F(F(-speed) * c))

    def spawn(self, mode, ev):
        """npc_surface_spawn_fx -> spawn_default_surface_effects (flat default surfaces only here)"""
        if self.speed == 0.0: return
        if mode == 'land':
            ev.append('land'); self.angle = clamp_angle(F(self.angle + 35.0))
        elif mode == 'run':
            c = self.cnt; self.cnt = c + 1
            if c >= 4:
                self.cnt = 0; ev.append('dust')

    def follow(self, M, cam, ev):
        mx, my, mz, mflags, manim, mact, mface = M[:7]
        st = self.state
        if st == 0:
            cur = self.ring[self.ptr]; hx, hz = cur[1], cur[3]
            x, z = self.x, self.z
            self.speed = 3.0
            d = dist2D(self.x, self.z, mx, mz)
            if d >= 50.0:
                self.speed = 7.0 if manim & PA_SPINNING else 5.0
            if self.tether < 20.0: self.speed = 4.0
            while True:
                d = dist2D(x, z, hx, hz)
                yaw = atan2(x, z, hx, hz)
                if self.speed < d:
                    d = dist2D(x, z, mx, mz)
                    if d >= 50.0: break
                    if self.tether < d:
                        self.speed = F(d - self.tether)
                        if self.speed > 3.0:
                            self.speed = 3.0
                            if self.tether < 20.0: self.speed = 4.0
                        else:
                            self.speed = F(self.speed + 1.0)
                        break
                    else:
                        self.speed = 0.0
                        self.yaw = atan2(self.x, self.z, mx, mz)
                if self.ptr == self.idx:
                    yaw = self.yaw; self.speed = 0.0; self.jscale = 0.0; self.state = 5
                    break
                self.ptr = (self.ptr + 1) % 40
                cur = self.ring[self.ptr]; hx, hz = cur[1], cur[3]
                if abs(angle_diff(self.yaw, atan2(self.x, self.z, hx, hz))) > 90.0:
                    self.state = 5; break
                if (self.flags & GROUNDED) and cur[0]:
                    self.state = 1; break
            if not (self.flags & GROUNDED): self.speed = F(self.speed * 0.5)
            self.yaw = yaw
            self.move_heading(self.speed, self.yaw)
            self.spawn('walk' if self.speed < 4.0 else 'run', ev)
            if (self.flags & GROUNDED) and (self.flags & COLL_FWD):
                # func_800EA4B0(curWall) is true for map colliders -> hop
                self.state = 1
                return
            return
        if st == 1:
            if self.ptr == self.idx:
                return       # (spikes/lava case not present here)
            self.ptr = (self.ptr + 1) % 40
            cur = self.ring[self.ptr]
            hx, hy, hz = cur[1], cur[2], cur[3]
            self.mtx, self.mty, self.mtz = hx, hy, hz
            self.dur = 0; self.jscale = 3.0; self.speed = 6.0
            self.fly = dist2D(self.x, self.z, hx, hz)
            self.yaw = atan2(self.x, self.z, hx, hz)
            if self.fly > 50.0: self.fly = 50.0
            d = self.fly
            y = F(hy - self.y)
            if d < self.tether:
                self.jv = 0.0
                self.yaw = atan2(self.x, self.z, mx, mz)
                self.state = 0
                return
            self.dur = int(F(d / self.speed))
            if self.dur < 10: self.dur = 10
            self.speed = F(self.fly / self.dur)
            D = float(self.dur)
            self.jv = F(F(y + F(F(F(self.jscale * D) * D) * 0.5)) / D)
            if self.jv > 20.0: self.jv = 20.0
            if self.jv < 0.0: self.jv = 0.0
            self.mtx, self.mty, self.mtz = self.x, self.y, self.z
            self.flags |= JUMPING
            self.state = st = 2
        if st == 2:
            self.jv = F(self.jv - self.jscale)
            self.y = F(self.y + self.jv)
            if self.y < -2000.0:
                self.flags &= ~JUMPING; self.jv = 0.0
                self.yaw = atan2(self.x, self.z, mx, mz)
                self.x, self.y, self.z = mx, my, mz
                self.state = 5
                return
            if self.jv <= 0.0:
                dd = F(abs(self.jv) + 11.0)
                hit, yy, dd2 = self.nc.raycast_down_around(self.x, F(self.y + dd), self.z, dd, self.yaw, DIAM)
                if hit and dd2 <= F(abs(self.jv) + 22.0):
                    self.flags &= ~JUMPING; self.jv = 0.0
                    self.y = yy
                    self.yaw = atan2(self.x, self.z, mx, mz)
                    self.spawn('land', ev)
                    self.state = 0
                    if dist2D(self.x, self.z, self.mtx, self.mtz) < 5.0:
                        self.x, self.y, self.z = mx, my, mz
                        self.x, self.z = add_polar(self.x, self.z, 5.0, clamp_angle(F(F(cam[0] + 90.0) - mface)))
                        self.state = 5
                    return
            self.move_heading(self.speed, self.yaw)
            return
        if st == 5:
            cur = self.ring[self.ptr]; hx, hz = cur[1], cur[3]
            d = dist2D(self.x, self.z, mx, mz)
            if d <= self.tether:
                if self.cfca == 0:
                    self.speed = 0.0; self.jscale = 0.0
                else:
                    raise NotImplementedError('D_8010CFCA != 0')
            d = dist2D(self.x, self.z, mx, mz)
            if d <= self.tether:
                return
            while True:
                if cur[0]: break
                yaw = atan2(self.x, self.z, hx, hz)
                if abs(angle_diff(yaw, atan2(self.x, self.z, mx, mz))) < 90.0: break
                if self.ptr == self.idx: break
                self.ptr = (self.ptr + 1) % 40
                cur = self.ring[self.ptr]; hx, hz = cur[1], cur[3]
            if not cur[0]:
                self.state = 0
                return
            while True:
                if not cur[0]: break
                yaw = atan2(self.x, self.z, hx, hz)
                if abs(angle_diff(yaw, atan2(self.x, self.z, mx, mz))) < 90.0: break
                if self.ptr == self.idx: break
                self.ptr = (self.ptr + 1) % 40
                cur = self.ring[self.ptr]; hx, hz = cur[1], cur[3]
            self.state = 1
            return
        raise NotImplementedError('follow state %d' % st)

    def player_collision(self, M, cam):
        mx, my, mz = M[:3]
        m = cam[1:]
        def tp(x, y, z):
            return (F(F(F(F(m[0] * x) + F(m[4] * y)) + F(m[8] * z)) + m[12]),
                    F(F(F(F(m[1] * x) + F(m[5] * y)) + F(m[9] * z)) + m[13]),
                    F(F(F(F(m[2] * x) + F(m[6] * y)) + F(m[10] * z)) + m[14]))
        p, q = tp(mx, my, mz), tp(self.x, self.y, self.z)
        dx, dy, dz = abs(F(p[0] - q[0])), abs(F(p[1] - q[1])), abs(F(p[2] - q[2]))
        if dx <= F((DIAM + M_DIAM) * 0.9) and dy <= HEIGHT + M_HEIGHT and dz <= 4.0:
            self.move_heading(1.0, atan2(mx, mz, self.x, self.z))
            self.x, self.z = add_polar(self.x, self.z, 2.0, cam[0])
            return True
        return False

    def world_collision(self):
        nc = self.nc
        if not ((self.x, self.y, self.z) != self.cpos or self.flags & DIRTY): return
        self.flags &= ~DIRTY
        r, x, z = nc.test_move_complex(self.x, self.y, self.z, 0.0, clamp_angle(self.yaw), HEIGHT, DIAM)
        if r:
            self.flags |= COLL_WORLD | COLL_FWD; self.wall = nc.hitq; self.x, self.z = x, z
        else:
            self.flags &= ~(COLL_WORLD | COLL_FWD)
        for off in (45.0, -45.0):
            h, x, z = nc.test_move_taller(self.x, self.y, self.z, 0.0, clamp_angle(F(self.yaw + off)), HEIGHT, DIAM)
            if h: self.flags |= COLL_WORLD; self.x, self.z = x, z
            else: self.flags &= ~COLL_WORLD
        h, x, z = nc.test_move_simple(self.x, self.y, self.z, 0.0, clamp_angle(F(F(self.yaw + 45.0) + 180.0)), HEIGHT, DIAM)
        if h: self.flags |= COLL_WORLD; self.x, self.z = x, z
        else: self.flags &= ~COLL_WORLD
        h, x, z = nc.test_move_simple(self.x, self.y, self.z, 0.0, clamp_angle(F(F(self.yaw - 45.0) + 180.0)), HEIGHT, DIAM)
        if h: self.flags |= COLL_WORLD; self.x, self.z = x, z; return
        self.flags &= ~COLL_WORLD

    def gravity(self):
        if self.flags & JUMPING:
            self.flags &= ~GROUNDED; return
        self.jscale = 1.0
        self.jv = F(self.jv - self.jscale)
        self.y = F(self.y + self.jv)
        L = F(abs(self.jv) + 16.0)
        hit, yy, d = self.nc.raycast_down_around(self.x, F(self.y + 13.0), self.z, L, self.yaw, DIAM)
        if hit and d <= L:
            self.jv = 0.0; self.flags |= GROUNDED; self.y = yy; self.floor = self.nc.hitq
        else:
            self.flags &= ~GROUNDED

    def frame(self, M, cam):
        """one game frame; M = Mario (x, y, z, flags, animFlags, action, spriteFacingAngle) and cam = [curYaw,
        mtxPerspective(16)] as at the end of the previous frame.  Returns the heap-relevant events of the frame."""
        ev = []
        self.track(M)
        if not (M[4] & PA_HIDDEN_PANEL):
            self.follow(M, cam, ev)
        if self.state != 50 and abs(F(self.y - M[1])) > 1000.0:
            self.x, self.y, self.z = M[0], M[1], M[2]; self.jv = 0.0; self.jscale = 0.0
            self.flags &= ~PA_HIDDEN_PANEL
        self.pushed = self.player_collision(M, cam)
        # update_npcs
        self.floor = -1; self.wall = -1
        self.flags &= ~(COLL_FWD | COLL_WORLD)
        self.world_collision()
        self.gravity()
        self.cpos = (self.x, self.y, self.z)
        return ev


def mario_of(snap):
    m = snap['m']
    return (m[0], m[1], m[2], m[3], m[4], m[5], m[6])


def real_events(steps):
    """Goompa's real effect creations from the counters: [(step, 'dust'|'land')]"""
    out = []
    for i in range(1, len(steps)):
        if steps[i]['v'][7] != steps[i - 1]['v'][7]: out.append((i, 'land'))
        a, b = steps[i - 1]['v'][6], steps[i]['v'][6]
        if b == 0 and a >= 4: out.append((i, 'dust'))
    return out


def run_trace(t, geom=None, stop_on_diff=False, tol=1e-3):
    """drive the model with the trace's real Mario; returns (model events, first divergence or None)"""
    st = t['steps']
    G = Goompa(st[0], t['ring0'], geom)
    ev, first = [], None
    for i in range(1, len(st)):
        for e in G.frame(mario_of(st[i - 1]), st[i - 1]['cam']):
            ev.append((i, e))
        if first is None:
            g, v = st[i]['g'], st[i]['v']
            bad = []
            if abs(G.x - g[0]) > tol or abs(G.y - g[1]) > tol or abs(G.z - g[2]) > tol: bad.append('pos')
            if G.state != v[4]: bad.append('state')
            if G.ptr != v[1] or G.idx != v[0]: bad.append('ptr/idx')
            if G.cnt != v[6]: bad.append('cnt')
            if bad:
                first = (i, bad, (G.x, G.y, G.z, G.state, G.ptr, G.idx, G.cnt, G.speed, hex(G.flags)),
                         (g[0], g[1], g[2], v[4], v[1], v[0], v[6], g[4], hex(g[7])))
                if stop_on_diff: break
    return ev, first


if __name__ == '__main__':
    if sys.argv[1] == 'validate':
        D = sys.argv[2] if len(sys.argv) > 2 else '/dev/shm/pmbot/apglib/traces'
        geom = Geom()
        n = ok_ev = ok_all = 0
        for f in sorted(os.listdir(D)):
            t = json.load(open(os.path.join(D, f)))
            if 'cam' not in t['steps'][0]: continue
            n += 1
            ev, first = run_trace(t, geom)
            real = real_events(t['steps'])
            e_ok = ev == real
            ok_ev += e_ok; ok_all += e_ok and first is None
            if not e_ok or first is not None or os.environ.get('V'):
                print(f, 'events', 'OK' if e_ok else 'DIFF model %s real %s' % (ev, real), '| first state divergence', first)
        print('%d traces: Goompa effect events exact in %d; full state (pos/state/ptr/idx/counter) exact in %d' % (n, ok_ev, ok_all))


def capture_fx(events):
    """effect creations in a capture: [(step, data size, free step or None, index of the creation in its step)]"""
    from heapsim import MALLOC, FREE
    out, live, per = [], {}, {}
    for i, e in enumerate(events):
        if e['pc'] == MALLOC and e['a1'] == 0x14 and e.get('caller') == 0x80059FC8:
            for j in range(i + 1, min(i + 4, len(events))):
                if events[j]['pc'] == MALLOC:
                    k = per.get(e['step'], 0); per[e['step']] = k + 1
                    rec = [e['step'], events[j]['a1'], None, k]
                    out.append(rec); live[e.get('sim_ret')] = rec
                    break
        elif e['pc'] == FREE and e.get('caller') == 0x8005A16C and e['a1'] in live:
            live.pop(e['a1'])[2] = e['step']
    return out


def check_heap(t, model_ev):
    """each modelled Goompa effect must be a real effect creation in the capture: same step (trace index i =
    capture step i-1), data size 0x78 (dust) / 0xCC (landing), first creation of its step, freed 14 steps later
    (or still alive at the end of the capture).  -> (n matched, list of problems)"""
    c = json.load(open(t['src']))
    fx = capture_fx(c['events'])
    last = max(e['step'] for e in c['events']) if c['events'] else 0
    bystep = {}
    for r in fx: bystep.setdefault(r[0], []).append(r)
    ok, bad = 0, []
    for i, kind in model_ev:
        s, dsz = i - 1, (0x78 if kind == 'dust' else 0xCC)
        cands = [r for r in bystep.get(s, []) if r[1] == dsz]
        if not cands: bad.append((i, kind, 'no creation')); continue
        r = cands[0]
        life_ok = (r[2] == s + 14) if r[2] is not None else (last < s + 14)
        if r[3] != 0: bad.append((i, kind, 'not first in step', r))
        elif not life_ok: bad.append((i, kind, 'lifetime', r))
        else: ok += 1
    return ok, bad
