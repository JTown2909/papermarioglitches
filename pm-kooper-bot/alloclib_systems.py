"""alloclib systems: the general-heap requests of the pause menu (open, per-frame text, unpause map reload) and of
the C-right partner popup menu, and how they freeze the world.  Sizes come from the ROM (alloclib_rooms: collider
counts of the hit file, shape/hit/bg asset sizes) and from constants measured once in captures (sprite rasters of
the pause menu, which depend only on the save's partner set; the room's NPC/entity sprite list re-read at unpause,
calibrated once per room).

Pause (state_pause.c, verified on kmr_03 / kmr_04 / mac_02 with 9 partners, 3 open steps, 2 durations):
  Start pressed at step s (world).  Game mode PAUSE from s+5 (state_step_pause case 0: npcs, player and effects still
  update, scripts and entities do not) until the framebuffer check passes and StepPauseDelay runs out: the pause
  init runs at i = s+5+d, d = 2 if s is even else 4 (framebuffer parity; all our states have the same parity).
  i:   backup_map_collision_data: malloc 8*numColliders, malloc 8*numZoneColliders (kept until unpause);
       pause sprite loads, each a temporary malloc+free (spr_load: 0x801126E4/0x8011274C): Mario's 6 rasters,
       the 8 partner rasters (only if the current partner is one of the 8 menu partners, i.e. not Goompa), the
       current partner's portrait twice (pause overlay 0x8024A598/0x8024A620), then 7 more pause rasters.
  i+1.. : draw_msg / get_msg_properties 0x400 buffers, malloc+free in the same step: 3, 1, 0, then 1 per step until
       the closing press (Goompa: 2, 1, 2, 0, then 1).
  Start pressed again at c.  c+2: Mario's 6 rasters (temp), free(0x80200000) (aux HUD cache, not a general-heap
       block: no-op), map reload (alloclib_rooms.reload_requests: shape, hit, the two collider backups freed, bg),
       the partner raster (temp, menu partners only), the room's sprite list (temps).  Then npcs/player/effects
       update in the same step and from then on; scripts and entities (and so map/entity ambient timers and the
       partner follow script) resume at c + 14 - d (TIME_FREEZE_PARTIAL during the fade-in).
  Effects are not updated from i to c+1.
C-right popup (partner menu; not with Goompa: then nothing opens and the later B is a hammer swing):
  s+4: malloc 0xC; s+5: 6 x malloc 0x54 (menu entries); 0x400 text pairs per step: s+5..c: 5, c+1..c+6: 3,
  c+7..c+9: 2 (one step later when s is odd); c+16: free the six 0x54 (allocation order); c+17: free the 0xC.
  Scripts/entities are frozen for c - s + 14 steps (from s+1), effects (and Mario) for c - s + 12 (from s+4).  C-left (item menu) with an empty item list opens nothing (no heap use, no freeze).
NULL behaviour: none of these requests is checked (backup_map_collision_data writes to the result; asset loads DMA
into it): a NULL return crashes or freezes the game."""
import json, os
import alloclib_rooms as R

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'data', 'alloclib', 'systems.json')

MARIO_RASTERS = [0x9E8, 0x4F8, 0x9A0, 0x430, 0x850, 0x3B8]
# the 8 menu partners in menu order (Goombario, Kooper, Bombette, Parakarry, Bow, Watt, Sushie, Lakilester)
MENU_PARTNERS = [1, 2, 3, 4, 9, 6, 7, 8]
PARTNER_RASTER = {1: 0x9C8, 2: 0x2250, 3: 0x17C0, 4: 0x15A8, 9: 0x1850, 6: 0xDE8, 7: 0x1558, 8: 0x1530}
PORTRAIT = {1: 0x3172, 2: 0x34A0, 3: 0x346E, 4: 0x2F34, 6: 0x2DC2, 7: 0x2BFC, 8: 0x2EB2, 9: 0x2A6C}
FOLLOWER_RASTER = {5: 0xD18}     # Goompa's raster (re-read at unpause, not shown in the menu)
TAIL_RASTERS = [0x1150, 0xE40, 0xC08, 0xBD0, 0x2538, 0xC28, 0xAB8]
AUX_CACHE = 0x80200000


def load_data():
    try: return json.load(open(DATA))
    except (OSError, ValueError): return {'room_sprites': {}}


def room_sprites(mp):
    return load_data().get('room_sprites', {}).get(mp)


def calibrate_room_sprites(cap):
    """the sprite temps after the bg free at unpause, minus the partner raster -> data/alloclib/systems.json"""
    from heapsim import MALLOC, FREE
    ev = [e for e in cap['events'] if e['pc'] in (MALLOC, FREE) and e.get('heap') != 'other']
    i = max(k for k, e in enumerate(ev) if e['pc'] == FREE and e.get('caller') == 0x8014AE98)
    sizes = [e['a1'] for e in ev[i + 1:] if e['pc'] == MALLOC and e.get('caller') == 0x801126E4 and
             e['step'] == ev[i]['step']]
    p = cap['start'].get('partner')
    pr = PARTNER_RASTER.get(p, FOLLOWER_RASTER.get(p))
    if pr and sizes and sizes[0] == pr: sizes = sizes[1:]
    mp = R.by_room(cap['start']['room'])
    d = load_data(); d.setdefault('room_sprites', {})[mp] = sizes
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    json.dump(d, open(DATA, 'w'), indent=1)
    return mp, sizes


class Systems:
    """schedules the menu requests on an alloclib_engine.Engine and tells the World which phases are frozen"""

    def __init__(self, W):
        self.W = W
        self.windows = []          # (first, last, kind) kind in 'scripts', 'effects', 'player'
        self.ops = {}              # step -> [callables]
        self.warn = []

    def frozen(self, step, kind):
        return any(a <= step <= b and k == kind for a, b, k in self.windows)

    def at(self, step, fn):
        self.ops.setdefault(step, []).append(fn)

    def run(self, step):
        for fn in self.ops.pop(step, []): fn()

    # ---- helpers on the engine
    def temp(self, size, tag):
        E = self.W.E
        a = E.malloc(size, tag); E.free(a, tag)

    def text(self, n):
        for _ in range(n): self.temp(0x400, 'msg_buf')

    # ---- pause
    def pause(self, s, c):
        W = self.W
        partner = W.start.get('partner', 0)
        d = 2 if s % 2 == 0 else 4
        i = s + 5 + d
        mp = R.by_room(W.room)
        rm = R.load().get(mp, {})
        if 'ncol' not in rm: self.warn.append('pause: no collider counts for %s' % W.room)
        menu = partner in PARTNER_RASTER
        keep = {}

        def init():
            E = W.E
            keep['col'] = E.malloc(8 * rm.get('ncol', 0), 'collider_backup')
            keep['zone'] = E.malloc(8 * rm.get('nzone', 0), 'zone_collider_backup')
            for z in MARIO_RASTERS: self.temp(z, 'pause_raster')
            if menu:
                for p in MENU_PARTNERS: self.temp(PARTNER_RASTER[p], 'pause_partner_raster')
                self.temp(PORTRAIT[partner], 'pause_portrait'); self.temp(PORTRAIT[partner], 'pause_portrait')
            for z in TAIL_RASTERS: self.temp(z, 'pause_raster')
        self.at(i, init)
        pattern = [3, 1, 0] if menu else [2, 1, 2, 0]
        for k in range(1, c - i + 1):
            n = pattern[k - 1] if k - 1 < len(pattern) else 1
            if n: self.at(i + k, lambda n=n: self.text(n))

        def close():
            E = W.E
            for z in MARIO_RASTERS: self.temp(z, 'pause_raster')
            E.free(AUX_CACHE, 'aux_hud_cache')
            tags = {}
            between = [('F', 'col'), ('F', 'zone')]
            for op in R.reload_requests(mp, between):
                if op[0] == 'm': tags[op[2]] = E.malloc(op[1], op[2])
                elif op[0] == 'f': E.free(tags.pop(op[1]), op[1])
                else: E.free(keep[op[1]], 'collider_backup')
            pr = PARTNER_RASTER.get(partner, FOLLOWER_RASTER.get(partner))
            if pr: self.temp(pr, 'partner_raster')
            sp = room_sprites(mp)
            if sp is None: self.warn.append('pause: room sprite list of %s not calibrated' % mp); sp = []
            for z in sp:
                if z != pr: self.temp(z, 'room_sprite')      # a sprite already loaded is not read again
        self.at(c + 2, close)
        self.windows += [(s + 5, c + 13 - d, 'scripts'), (i, c + 1, 'effects'), (i, c + 1, 'player')]

    # ---- C-right partner popup
    def cright(self, s, c):
        W = self.W
        if W.start.get('partner', 0) not in PARTNER_RASTER:
            return False              # Goompa / none: no menu
        keep = []

        def open_():
            keep.append(W.E.malloc(0xC, 'popup'))
        def entries():
            for _ in range(6): keep.append(W.E.malloc(0x54, 'popup_entry'))
            self.text(5)
        sh = s % 2                    # text drawing starts one step later when s is odd (frame parity)
        def entries_only():
            for _ in range(6): keep.append(W.E.malloc(0x54, 'popup_entry'))
        self.at(s + 4, open_); self.at(s + 5, entries if not sh else entries_only)
        for t in range(s + 6, c + 10 + sh):
            k = t - sh
            n = 5 if k <= c else 3 if k <= c + 6 else 2
            self.at(t, lambda n=n: self.text(n))
        def close1():
            for a in keep[1:]: W.E.free(a, 'popup_entry')
        def close2(): W.E.free(keep[0], 'popup')
        self.at(c + 16, close1); self.at(c + 17, close2)
        # measured: scripts/entities lose c-s+14 updates, effects c-s+12 (removals and graphics frees shift)
        self.windows += [(s + 1, c + 14, 'scripts'), (s + 4, c + 15, 'effects'), (s + 4, c + 15, 'player')]
        return True


if __name__ == '__main__':
    import sys
    for f in sys.argv[1:]:
        print(calibrate_room_sprites(json.load(open(f))))
