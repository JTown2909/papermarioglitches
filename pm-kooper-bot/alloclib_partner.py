"""alloclib partners in the world (follow mode).

Walking partners (partner_walking_update_player_tracking + partner_walking_update_motion in their world update:
Goombario 1, Kooper 2, Bombette 3, Goompa 5, Sushie 7 on land, Goombaria 10): the same partners.c follow state
machine as Goompa (apglib_goompa.Goompa, validated bit-exact on omo_11), with the partner's own collision size
(npc collisionDiameter/Height).  Heap events: walking dust (fx_walking_dust 0, 1 part, data 0x78) on every 5th
RUN-mode follow frame (moveSpeed >= 4: the 5 / 7 catch-up speeds; the 4 speed when tether < 20; global counter
D_80077C14 JP 0x80077BE4 shared with every npc_surface_spawn_fx caller), landing dust (fx_landing_dust 0, 3 parts,
data 0xCC) when landing from a follow hop.  Created in update_scripts, before Mario's events of the step.

Flying partners (partner_flying_*: Parakarry 4, Watt 6, Lakilester 8, Bow 9, Twink 11): their follow code spawns no
effects and allocates nothing (checked in partners.c and in the emulator).  Watt keeps one permanent
fx_static_status (5 bolts -> 6 parts, data 0x150) while out (created when she is spawned, i.e. it is in the start
state).

Abilities (C-down, not modelled as events here; see notes_alloclib.md): Goombario tattle (msg + 0x400 buffers),
Kooper shell (fx_damage_stars on hits, dust while sliding: npc_surface_spawn_fx RUN), Bombette blast (fx_explosion
lv-dependent + landing dust), Parakarry (dust when landing), Bow (imgfx alpha on Mario and herself), Watt
(static_status), Sushie (rising_bubble, imgfx wavy), Lakilester (dust while riding)."""
import apglib_goompa as AG

WALKING = {1: 'goombario', 2: 'kooper', 3: 'bombette', 5: 'goompa', 7: 'sushie', 10: 'goombaria'}
FLYING = {4: 'parakarry', 6: 'watt', 8: 'lakilester', 9: 'bow', 11: 'twink'}


class Walker(AG.Goompa):
    def __init__(self, start, geom):
        snap = {'g': start['g'], 'v': start['v']}
        AG.Goompa.__init__(self, snap, start['ring'], geom)
        self.size = start.get('partner_size', [AG.DIAM, AG.HEIGHT])

    def frame(self, M, cam):
        AG.DIAM, AG.HEIGHT = self.size[0], self.size[1]
        try:
            return AG.Goompa.frame(self, M, cam)
        finally:
            AG.DIAM, AG.HEIGHT = 20, 24


def make_partner(start, geom):
    p = start.get('partner', 0)
    if p in WALKING and start.get('g'):
        return Walker(start, geom)
    return None
