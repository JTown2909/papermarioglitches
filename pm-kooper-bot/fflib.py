"""Forever Forest (mim_04) Bub-ulb seed helpers, JP 1.0 (pmret/papermario ver/jp).
mim_04 = area 12 (mim), map index 3. Bub-ulb (NPC 0) at (0, 32, 0); Forest Fuzzy (NPC 1) wanders around (240, -240).
Gift script (mim_04/npc.c EVS_NpcInteract_Bubulb):
  IfEq(GF_MIM04_Gift_MagicalSeed3, false) -> PopUp, Wait(45) -> SpeakToPlayer(MSG_CH3_000F)
  -> EVT_GIVE_KEY_REWARD(ITEM_MAGICAL_SEED3) -> SpeakToPlayer(MSG_CH3_0010) -> Set(GF_MIM04_Gift_MagicalSeed3)."""
import math
from seedlib import *

AREA_MIM, MAP_MIM_04 = 12, 3
ITEM_MAGICAL_SEED3 = 0x2D
GF_SEED3 = 0x3A2
GF_SEED3_WORD, GF_SEED3_BIT = SAVE + 0xFB0 + 4 * (GF_SEED3 // 32), GF_SEED3 % 32
PSTAT = 0x8010ED70            # gPartnerStatus: partnerActionState +0, actingPartner +3
BSTATE = 0x800DC048           # gBattleState
ENC_SUBSTATE = 0x8009A5B0     # gEncounterSubState (US 0x8009A5D0 = gEncounterState - 0x30)
CUR_ENCOUNTER = 0x800B0EF0    # gCurrentEncounter (EncounterStatus): hitType +0x05, battleOutcome +0x09, cooldown +0x0A
CUR_PARTNER = PLAYER_DATA + 0x12
PS_FLAG_PAUSED, PS_FLAG_HAS_CONV_NPC = 0x20, 0x02000000
WORLD_MENU_STATE = 0x8010CEC0  # WorldMenuState, s16 (US 0x8010CD00 + 0x1C0; confirmed: 0 -> 1 DELAY -> 2 OPEN -> 3 HOLD on C-right)
PA_FLAG_RIDING_PARTNER = 0x400000
ACT_NAMES = {0: 'IDLE', 1: 'WALK', 2: 'RUN', 3: 'JUMP', 4: 'BOUNCE', 5: 'HOP', 8: 'FALL', 10: 'LAND', 12: 'TALK',
             26: 'SPIN', 33: 'RIDE'}
PARTNERS = {0: 'none', 1: 'Goombario', 2: 'Kooper', 3: 'Bombette', 4: 'Parakarry', 7: 'Sushie', 9: 'Watt'}


def seed3_flag(e):
    return (e.u32(GF_SEED3_WORD) >> GF_SEED3_BIT) & 1


def n_seed3(e):
    return key_items(e).count(ITEM_MAGICAL_SEED3)


def ff_status(e):
    p = player(e)
    return dict(map=where(e)[:2], mode=e.s16(GAME_MODE), x=round(p['x'], 1), y=round(p['y'], 1), z=round(p['z'], 1),
                act=p['action'], cnt=e.s8(PS_INPUT_DISABLED_COUNT), psf=hex(p['flags']),
                anim=hex(e.u32(PLAYER + 4)), enc=e.s32(ENCOUNTER_STATE), sub=e.s32(ENC_SUBSTATE),
                hit=e.s8(CUR_ENCOUNTER + 5), cool=e.s8(CUR_ENCOUNTER + 0xA), wms=e.s16(WORLD_MENU_STATE),
                partner=e.s8(CUR_PARTNER), pact=e.s8(PSTAT), acting=e.s8(PSTAT + 3),
                flag=seed3_flag(e), seeds=n_seed3(e), bst=e.s32(BSTATE), pr=printers(e))


def btl_wait_menu(e, want=13, cap=3000, step=None):
    """advance battle text with A (every 15 frames while a box is open, outside menus) until gBattleState == want"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for f in range(cap):
        s = e.s32(BSTATE)
        if s == want and f > 0:
            break
        step(A if (f % 15 == 0 and printers(e) and s not in (13, 14)) else 0, 0, 0)
    for i in range(20): step(0, 0, 0)
    return f


def btl_tap(e, b, x=0, y=0, hold=4, rest=14, step=None):
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for i in range(hold): step(b, x, y)
    for i in range(rest): step(0, 0, 0)


def ride_to_fuzzy(e, cap=600, step=None):
    """steer toward the Forest Fuzzy (NPC 1) until a battle starts (gEncounterState leaves NEUTRAL)"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for f in range(cap):
        fz = [n for n in npcs(e) if n['id'] == 1]
        if e.s16(GAME_MODE) != 4 or e.s32(ENCOUNTER_STATE) != 2 or not fz:
            return f
        p = player(e)
        dx, dz = fz[0]['x'] - p['x'], fz[0]['z'] - p['z']; d = math.hypot(dx, dz) or 1
        step(0, *stick_world(e, world_yaw_to(p, fz[0]["x"], fz[0]["z"])))
    return None


def battle_flee(e, switch_ups=None, step=None, cap=1500):
    """in battle: optionally Z (partner first) -> Strategies -> Change Member -> partner (switch_ups x stick up from
    the current partner's slot) -> A; then Mario: Strategies -> Run Away, mash A.  Returns when the field is back."""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    btl_wait_menu(e, step=step)
    if switch_ups is not None:
        btl_tap(e, Z, step=step); btl_tap(e, 0, 0, 70, step=step); btl_tap(e, A, step=step); btl_tap(e, A, step=step)
        for i in range(switch_ups): btl_tap(e, 0, 0, 70, rest=8, step=step)
        btl_tap(e, A, step=step)
        btl_wait_menu(e, step=step)
    btl_tap(e, 0, 0, 70, step=step); btl_tap(e, 0, 0, 70, step=step); btl_tap(e, A, step=step)
    btl_tap(e, 0, 0, -70, step=step); btl_tap(e, 0, 0, -70, step=step); btl_tap(e, A, step=step)
    for f in range(cap):
        step(A if f % 2 == 0 else 0, 0, 0)
        if e.s16(GAME_MODE) == 4:
            return f
        if e.s32(BSTATE) == 13 and f > 60:
            return None   # flee failed, back at Mario's menu
    return None


def place_riding(e, x, z):
    """FORCED (setup): move Sushie (partner NPC) and Mario to (x, z) while riding; the ride code then keeps Mario on
    Sushie.  Used to get past the closed Forever Forest gate, which can't be opened while riding (A is disabled)."""
    sus = [n for n in npcs(e) if n['id'] == -4][0]['addr']
    e.wf32(sus + 0x38, x); e.wf32(sus + 0x40, z)
    e.wf32(PLAYER + PS_POS, x); e.wf32(PLAYER + PS_POS + 8, z)


from nav import stick_world, world_yaw_to


def go(e, x, z, tol=10.0, maxf=600, step=None, b=0):
    """camera-aware run toward (x, z) (mim_04's camera zones rotate the view around the ring)"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for f in range(maxf):
        p = player(e)
        if math.hypot(p['x'] - x, p['z'] - z) < tol or e.s16(GAME_MODE) != 4:
            return f
        step(b, *stick_world(e, world_yaw_to(p, x, z)))
    return None


RING_CW = [(330, -130), (340, 0), (250, 250), (0, 335), (-150, 300), (-235, 235), (-180, 180), (-110, 110)]


def short(s):
    return 'm%d %s act%d cnt%d psf=%s anim=%s enc%d/%d hit%d p%d pact%d acting%d flag%d seeds%d bst%d pr%d' % (
        s['mode'], '(%.0f,%.0f,%.0f)' % (s['x'], s['y'], s['z']), s['act'], s['cnt'], s['psf'], s['anim'], s['enc'],
        s['sub'], s['hit'], s['partner'], s['pact'], s['acting'], s['flag'], s['seeds'], s['bst'], len(s['pr']))


def walk_into_fuzzy(e, cap=600, step=None):
    """on foot: run at the Fuzzy until a battle starts"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for f in range(cap):
        fz = [n for n in npcs(e) if n['id'] == 1]
        if e.s16(GAME_MODE) != 4 or e.s32(ENCOUNTER_STATE) != 2 or not fz:
            return f
        p = player(e)
        step(0, *stick_world(e, world_yaw_to(p, fz[0]['x'], fz[0]['z'])))
    return None


def wait_field(e, step=None, cap=300):
    """after a flee: idle until the player update runs with input (gEncounterState NEUTRAL)"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for f in range(cap):
        if e.s16(GAME_MODE) == 4 and e.s32(ENCOUNTER_STATE) == 2:
            return f
        step(0, 0, 0)
    return None


def runner_setup(e, switch_ups=3, step=None, log=None):
    """the runner's steps 2-3 from a riding-inside state: touch the Fuzzy riding -> Run Away -> touch it again on foot
    -> Z, partner Strategies -> Change Member (switch_ups up from Sushie; 3 = Goombario) -> Mario Run Away.
    Then run the ring clockwise to the ramp up to Bub-ulb.  Returns the post-route status."""
    r = {}
    r['touch1'] = ride_to_fuzzy(e, step=step)
    r['flee1'] = battle_flee(e, None, step=step)
    r['field1'] = wait_field(e, step=step)
    r['after1'] = ff_status(e)
    r['touch2'] = walk_into_fuzzy(e, step=step)
    r['flee2'] = battle_flee(e, switch_ups, step=step)
    r['field2'] = wait_field(e, step=step)
    r['after2'] = ff_status(e)
    return r


# Bub-ulb platform -> ramp (SW) -> ring counter-clockwise -> north corridor, in front of the north gate (COLLIDER_monn)
TO_NORTH_GATE = [(-110, 110), (-180, 180), (-235, 235), (-330, 110), (-340, 0), (-300, -130), (-235, -235),
                 (-110, -330), (0, -350), (0, -385)]


def push_gate(e, yaw, step=None, cap=120):
    """walk (camera-aware, half tilt) along world yaw until Mario stops against the gate"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    last = None
    for i in range(cap):
        step(0, *stick_world(e, yaw, 50))
        p = player(e)
        if last is not None and math.hypot(p['x'] - last[0], p['z'] - last[1]) < 0.3:
            break
        last = (p['x'], p['z'])
    for i in range(3): step(0, 0, 0)


def through_gate_and_exit(e, yaw, step=None, cap=400):
    """A at the gate (EVS_UseGate moves Mario through), then hold yaw until the map changes"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    m0 = where(e)[:2]
    step(A, 0, 0)
    for i in range(90): step(0, 0, 0)
    for i in range(cap):
        step(0, *stick_world(e, yaw))
        if e.s16(GAME_MODE) != 4 or where(e)[:2] != m0:
            break
    for i in range(cap):
        step(0, 0, 0)
        if e.s16(GAME_MODE) == 4 and where(e)[:2] != m0 and e.s8(PS_INPUT_DISABLED_COUNT) <= 0:
            break
    return where(e)[:2]


FROM_NORTH_GATE = [(0, -350), (-110, -330), (-235, -235), (-300, -130), (-340, 0), (-330, 110), (-235, 235),
                   (-180, 180), (-110, 110), (-50, 50)]


def enter_gate(e, yaw, step=None):
    """from the entry corridor: push into the gate, A, wait for EVS_UseGate to move Mario in"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    push_gate(e, yaw, step=step)
    step(A, 0, 0)
    for i in range(80):
        step(0, 0, 0)
        if i > 20 and e.s8(PS_INPUT_DISABLED_COUNT) <= 0:
            break


def approach_bubulb(e, step=None):
    """creep at Bub-ulb (0, 0) until the conversation prompt flag is up, then settle"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    for f in range(200):
        if e.u32(PLAYER) & PS_FLAG_HAS_CONV_NPC:
            break
        step(0, *stick_world(e, world_yaw_to(player(e), 0, 0), 30))
    for i in range(15): step(0, 0, 0)


def talk_through(e, step=None, cap=900):
    """A to talk, then A every 10 frames while the conversation runs; returns max seeds seen"""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    step(A, 0, 0)
    mx = 0
    for f in range(cap):
        enc = e.s32(ENCOUNTER_STATE)
        step(A if (f % 10 == 5 and enc == 4) else 0, 0, 0)
        mx = max(mx, n_seed3(e))
        if f > 30 and e.s32(ENCOUNTER_STATE) == 2:
            break
    return mx


# Bub-ulb platform -> ramp -> ring counter-clockwise (west, north) -> toward the Fuzzy's spot in the NE
TO_FUZZY = [(-110, 110), (-180, 180), (-235, 235), (-330, 110), (-340, 0), (-300, -130), (-235, -235),
            (-110, -330), (0, -340), (150, -310)]


SUSHIE_IS_RIDING = 0x802BFE8C   # world_sushie IsRiding (JP; US 0x802BFEEC). Only meaningful while Sushie's world overlay is loaded


def is_riding(e):
    return e.u32(SUSHIE_IS_RIDING) if e.s8(CUR_PARTNER) == 7 else None


def battle_double_switch_flee(e, step=None, cap=1500):
    """battle: Z, partner Strategies -> Change Member -> Goombario (3 up from Sushie); Mario: Strategies -> Change
    Member -> back to Sushie (3 down); next turn Mario Run Away.  Ends with the same partner as the world had."""
    step = step or (lambda b, x, y: e.step(b, x, y, 2))
    btl_wait_menu(e, step=step)
    btl_tap(e, Z, step=step); btl_tap(e, 0, 0, 70, step=step); btl_tap(e, A, step=step); btl_tap(e, A, step=step)
    for i in range(3): btl_tap(e, 0, 0, 70, rest=8, step=step)
    btl_tap(e, A, step=step)
    btl_wait_menu(e, step=step)
    btl_tap(e, 0, 0, 70, step=step); btl_tap(e, 0, 0, 70, step=step); btl_tap(e, A, step=step)
    btl_tap(e, A, step=step)
    for i in range(3): btl_tap(e, 0, 0, -70, rest=8, step=step)
    btl_tap(e, A, step=step)
    return battle_flee(e, None, step=step, cap=cap)
