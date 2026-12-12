"""Start states for the Forever Forest (mim_04) Bub-ulb seed dupe, JP 1.0.

Setup (RAM writes, stand-ins for a real save):
  - /dev/shm/seedstates/mac00_e1_ff.st <- make_state_room.py PRA_MAP=mac_00 PRA_AREA=1 PRA_ENTRY=1 PARTNER=7 GB_SET="0=15"
    (warp to Toad Town mac_00 east entrance, Sushie as the partner, GB_StoryProgress = 15 STORY_CH5_SUSHIE_JOINED_PARTY)
  - here: Goombario, Kooper and Bombette marked as recruited (so the battle partner menu has someone to switch to)
    and gPlayerData.hasActionCommands = 1 (the Lucky Star; without it the Run Away meter never fills)
  - here: the mac_00 east exit's GotoMap("mac_01", 0) is rewritten to GotoMap("mim_04", ENTRY) (the forced warp)
Everything else is controller input: the mac_00 east-dock swim-on-land (sushie_verify.py recipe A, inputs only), then
riding Sushie on land east through the exit, which now leads into mim_04 still riding (EnterMap keeps the ride).
Writes /dev/shm/seedstates/ff_mac00_land.st (riding on land in mac_00) and ff_mim04_ride_e<ENTRY>.st."""
import os, sys, math, struct
from emu import *
from pm import *
PSTAT = 0x8010ED70   # gPartnerStatus: partnerActionState +0, actingPartner +3
ENTRY = int(os.environ.get('FF_ENTRY', '3'))
e = Emu('pm-jp.z64', '/dev/shm/pmbot/ffmk')


def st(a, m=80):
    return int(round(m * math.sin(math.radians(a)))), int(round(m * math.cos(math.radians(a))))


def go(tx, tz, tol=4, maxf=400):
    for i in range(maxf):
        p = player(e); dx, dz = tx - p['x'], tz - p['z']; d = math.hypot(dx, dz)
        if d < tol: return
        s = 80 if d > 20 else 40
        e.step(0, int(s * dx / d), int(-s * dz / d), 2)


def part():
    return [n for n in npcs(e) if n['id'] == -4][0]


e.load('/dev/shm/seedstates/mac00_e1_ff.st')
e.step(0, 0, 0, 2)
for pid in (1, 2, 3, 7):
    e.w8(PLAYER_DATA + 0x14 + 8 * pid, 1)
e.w8(PLAYER_DATA + 0xA, 1)   # gPlayerData.hasActionCommands (Lucky Star): the Run Away meter only fills with it
# sushie_verify.py: walk to the east dock, corner reference R, recipe A, C-down (pocket), dive out (swim on land)
go(420, 300); go(320, 480)
for i in range(60): e.step(0, 0, 0, 2)
for a, n in ((315, 90), (225, 60)):
    for i in range(n): e.step(0, *st(a), 2)
for i in range(10): e.step(0, 0, 0, 2)
for a, n in ((135, 4), (45, 3)):
    for i in range(n): e.step(0, *st(a), 2)
    for i in range(2): e.step(0, 0, 0, 2)
e.step(0, *st(225, 8), 2)
for i in range(4): e.step(0, 0, 0, 2)
e.step(D_CBUTTON, 0, 0, 2)
for i in range(45): e.step(0, 0, 0, 2)
ur = st(45)
for i in range(60): e.step(0, *ur, 2)
for i in range(10): e.step(D_CBUTTON, *ur, 2)
for i in range(90): e.step(0, *ur, 2)
q = player(e); s = part()
ok = q['action'] == 33 and e.s8(PSTAT + 3) == 7 and s['y'] > 4 and (q['x'] - q['z']) > -150
print('swim on land:', ok, q, 'sushie y', s['y'])
assert ok
e.save('/dev/shm/seedstates/ff_mac00_land.st')

# forced warp: point the east exit at mim_04
lo, hi = 0x80200000, 0x80400000
raw = b''.join(struct.pack('>I', e.u32(a)) for a in range(lo, hi, 4))
patched = 0
i = raw.find(b'mac_01\x00')
while i >= 0:
    s_addr = lo + i
    for ent in range(4):
        j = raw.find(struct.pack('>II', s_addr, ent))
        while j >= 0:
            print('GotoMap("mac_01", %d) args at %x' % (ent, lo + j))
            e.w32(lo + j + 4, ENTRY); patched += 1
            j = raw.find(struct.pack('>II', s_addr, ent), j + 1)
    for k, ch in enumerate(b'mim_04\x00'): e.w8(s_addr + k, ch)
    i = raw.find(b'mac_01\x00', i + 1)
assert patched
# ride east to the exit (x ~ 600, z ~ 0)
for f in range(900):
    p = player(e)
    dx, dz = 640 - p['x'], 0 - p['z']; d = math.hypot(dx, dz)
    e.step(0, int(80 * dx / d), int(-80 * dz / d), 2)
    if where(e)[:2] == (12, 3) and e.s16(GAME_MODE) == GM_WORLD: break
for i in range(150): e.step(0, 0, 0, 2)
print('now', where(e), player(e), 'pstate', e.s8(PSTAT), 'acting', e.s8(PSTAT + 3), 'partner', e.s8(PLAYER_DATA + 0x12))
print('npcs', [(n['id'], round(n['x']), round(n['y']), round(n['z'])) for n in npcs(e)])
assert where(e)[:2] == (12, 3)
e.save('/dev/shm/seedstates/ff_mim04_ride_e%d.st' % ENTRY)
# The east gate (COLLIDER_mone, x ~ 415-454) is a TRIGGER_WALL_PRESS_A door; riding Sushie, Mario's input is disabled
# (count 1) and phys_can_player_interact() is false, so the gate can't be opened.  FORCED: put Mario + Sushie just
# inside the gate (RAM write of both positions), still riding, and AB_MIM_1 = 1 as a walk through the gate would leave it
# (otherwise the next gate use pushes Mario further in instead of out).
import fflib
for i in range(60): e.step(0, -80, 0, 2)
fflib.place_riding(e, 380.0, 0.0)
e.w8(SAVE + 0x12D1, 1)   # AB_MIM_1 = 1: the gate state a real walk-through leaves (case 2 of EVS_UseGate sets it)
for i in range(30): e.step(0, 0, 0, 2)
print('inside', player(e), fflib.ff_status(e))
e.save('/dev/shm/seedstates/ff_mim04_ride_in.st')
