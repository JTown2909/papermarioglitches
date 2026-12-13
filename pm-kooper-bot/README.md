# Kooper skip bot (Paper Mario, JP 1.0)

A bot that searches for out-of-bounds routes in **nok_14** (Pleasant Path, "Path to Fortress 1"): get from the left loading zone to the right one without hitting the switch that raises the bridge, using loading zone storage (LZS) jumps.

It runs the real game in a headless mupen64plus, reads Mario's state from RAM using addresses from the [pmret/papermario](https://github.com/pmret/papermario) decomp, and tries jump sequences many times faster than real time.

No ROM or savestates are included. You need your own *Mario Story* (J) ROM. The decomp's JP baserom has SHA-1 `b9cca3ff260b9ff427d981626b82f96de73586d3`.

## The room

![nok_14 collision](nok14_map.png)

Collision read from RAM after the room loads (`dump_collision.py`, `draw_map.py`). The camera looks toward −z, so the top of the image is the back of the room.

| collider | what it is |
|---|---|
| 5 `deili1` | left exit floor (to nok_13), x −970…−870, y 75 |
| 21 `deili2` | right exit floor (to nok_15), x 450…550, y 0 |
| 4, 20 `deilit`, `deilit2` | walls behind each exit, disabled on load (`COLLIDER_FLAGS_UPPER_MASK`) |
| 12 | wall at x=−100 that stops Mario reaching the unbuilt bridge. Kooper's shell passes through it (`IGNORE_SHELL`). |
| 14 | floor across the bridge gap, x −100…100, y 0 |

Every wall in the room is vertical and every floor is flat. So an out-of-bounds route can only use pieces of floor that extend past the walls, which several do.

## How loading zone storage works (from the decomp, confirmed in the emulator)

1. Both exits are `TRIGGER_FLOOR_ABOVE` triggers (`src/trigger.c`). They fire as soon as the floor under Mario's shadow (`gCollisionStatus.floorBelow`) is the exit collider, even in midair. The trigger starts `EVT_EXIT_WALK_NOK`.
2. That script first calls `UseExitHeading` (`src/evt/player_api.c`). It blocks until `can_trigger_loading_zone()` (`src/7BB60.c`) is true, which needs Mario's action state to be idle, walk, run, tweester or spin. Until then the exit is **stored**.
3. Each frame, `step_game_loop` runs scripts *before* the player update. So the exit fires on the first frame that **starts** with Mario grounded.
4. Landing:
   - **Stick held:** `player_handle_floor_collider_type` goes straight to walk/run and the frame ends grounded, so the exit fires on the next frame.
   - **Stick neutral:** the landing frame ends in `ACTION_STATE_LAND`, which doesn't count as grounded.
5. On the next frame, the LAND update falls through to idle. `phys_update_action_state` runs the idle update in the same frame (its `do … while (ACTION_STATE_CHANGED)` loop), and idle checks for a jump. Pressing A on that frame makes Mario jump without ever ending a frame grounded, so the exit stays stored.

So each LZS jump needs a **neutral stick on the landing frame** and **A on the next frame**. The JP game reads input one game frame late, so with the inputs as sent to the emulator, A goes on the frame after the one where Mario is first seen in LAND.

If Mario walks or falls off the collision, the cubic gravity integrator eventually flips sign and launches him upward, and the game puts him back at his last landing spot. The stored exit survives this.

## How the bot works

- **`harness.c` + `emu.py`:** a mupen64plus core driven one rendered frame at a time from Python. Savestates are synchronous and uncompressed, and RDRAM is read directly. The game renders twice per game frame, so the bot always steps two callbacks at a time. `harness.c` doubles as the input plugin.
- **`mupen64plus-core-headless.patch`:** two changes to mupen64plus-core (commit `ba95bab`):
  - raise the RDP "frame done" interrupt itself, since no video plugin runs and the game would otherwise wait forever
  - make savestates synchronous and uncompressed
- **`make_state.py`:** boots, starts a new file, and redirects its first map load to nok_14 entry 0 with story progress set to "arrived at Koopa Village". It then saves `states/nok14_start.st`.
- **`lzs.py`:** the LZS jump primitive. From a "ready" state (Mario just landed with the exit stored), it jumps with a stick direction and an A-hold length. It runs once to find the landing frame, then replays with a neutral stick on that frame. The result is a new ready state, `exit` (the stored exit fired), or `void` (Mario never landed).
- **`explore.py`:** a Go-Explore search over ready states, using 4 worker processes.
  - **Cells:** (floor collider, x/12, z/12, y/30).
  - **Each try:** pick a cell (weighted toward ones tried less often) and try a random jump. There are 32 stick angles, 3 stick strengths and 6 A-hold lengths, plus a jump in place.
  - **Archive:** any landing in a new cell is kept, with the shortest input path that reached it. States are stored as XOR diffs against the first ready state, about 136KB each.
  - **Goal:** the floor below Mario becomes `deili2` (collider 21) while the nok_13 exit is still stored.

## Running it

```sh
# 1. build mupen64plus-core with the patch
git clone https://github.com/mupen64plus/mupen64plus-core && cd mupen64plus-core
git checkout ba95bab && git apply ../mupen64plus-core-headless.patch
make -C projects/unix all NETPLAY=0 OSD=0 NEW_DYNAREC=1 && cd ..
# 2. build the harness (needs mupen64plus-rsp-hle, e.g. from the distro's mupen64plus packages)
gcc -O2 -shared -fPIC -o harness.so harness.c -Imupen64plus-core/src/api -ldl -lpthread
# 3. make the start state and search
export PM_ROM=/path/to/mario-story-jp.z64
python3 make_state.py
python3 explore.py runs/r1 6        # run directory, hours
```

`M64P_CORE`, `M64P_RSP` and `PM_TMP` (scratch directory, default `/dev/shm/pmbot`) override the default paths. A `.n64` (byte-swapped) dump has to be converted to `.z64` first.

## Hammer clip (no LZS): what applies in nok_14

`make_state2.py` makes a start state closer to a real run: boots, hammer and Goombario, entering nok_14 by walking in from nok_13. `walk.py` steers Mario through waypoints and stops if a battle starts.

**Why a push during the hammer clips:** in `ACTION_STATE_HAMMER`, `phys_update_lateral_collision` (`src/7BB60.c`) tests walls only in the direction Mario is facing. `npc_do_player_collision` (`src/npc.c`) moves Mario's position directly, with no wall check. So an NPC pushing Mario backward or sideways while he hammers can move him through a wall.

**Why it doesn't work here:**
- `npc_do_player_collision` skips partners and any NPC with `NPC_FLAG_IGNORE_PLAYER_COLLISION`.
- When enemy NPCs are created (`src/encounter.c`), the game sets that flag on every enemy that isn't `ENEMY_FLAG_PASSIVE`.
- Everything that moves in nok_14 is a non-passive enemy: Koopa Troopa, Spiked Goomba, Paratroopa. The only passive NPC is hidden and also ignores player collision.
- In the emulator, the Spiked Goomba chases Mario (2.5 units/frame) and stops at touching distance without moving him. It then attacks.
- `pushVel` is only set by moving platforms and conveyors in other areas, and `overlapPushAmount` is never set.

**Useful target if Mario can get through the wall at x=−100 some other way:** the floor across the bridge gap (collider 14) is solid while the bridge is down. Placing Mario on it and holding right walks him onto `deili2` and loads nok_15. So a clip anywhere through that wall (x=−100, z −100…−20) is a Kooper skip.

## Clip searches without LZS (results)

- **`explore_clip.py`:** random stick/jump/spin/hammer segments, Go-Explore style. On every frame it checks whether Mario's movement crossed a solid wall taller than a step.
  - First run, whole room: about 38,000 attempts.
  - Second run, spots within 40 units of a solid wall east of x=−480: about 162,000 attempts.
  - No clips.
- **`corner_sweep.py`:** an exhaustive sweep at the two corners of the bridge wall, (−100, −100) and (−100, −20).
  - **Start positions (80):** Mario settled into each corner from several directions, and run-ups from 20, 40 and 80 units at 10° steps across each corner's wedge.
  - **Inputs:** every stick angle (1° steps when settled, 2° for run-ups), at 4 stick strengths, with walk, spin, jump or hammer on the first frame.
  - **Battles:** enemy contact is switched off with the game's own `debugEnemyContact = DEBUG_CONTACT_CANT_TOUCH`. Enemies can't push Mario, so this changes nothing about collision.
  - **Result:** 262,080 attempts with no clip from in bounds. All 109 hits came from two run-up starts, at 80 units and 127°/137°. Those placed Mario on floor that sticks out past the front wall, so he was already out of bounds before any input. From there he walked off the floor and drifted under the map.
- **`probe_start.py`:** replays every input from one sweep start and lists frames where Mario is east of x=−100.

## Rip Cheato's room (tik_15): clipping past the bombable wall

The room behind the blue house pipe in Toad Town (Toad Town Tunnels B3). The bombable wall is collider 11 at x=−250, z −50…50. Behind it is the exit floor to tik_14 (collider 12).

- **Start state** (`make_state_tik15.py`):
  - **Why the detour:** tik_15's code searches for the partner NPC with `get_npc_unsafe`, which loops forever if he doesn't exist, so the room hangs about 4 seconds after loading without a partner.
  - **How:** the script loads the nok_14 Goombario state, rewrites that map's left exit, `GotoMap("nok_13", 2)`, in RAM to `GotoMap("tik_15", 0)`, and walks through it.
- **Rip Cheato** is passive and doesn't ignore player collision, so unlike the enemies in nok_14 he does push Mario. But he never moves and stands 170 units from the bombable wall. A push only moves Mario to 25 units from his center, so it can't carry Mario through any wall.
- **`rooms.py`** holds the per-room settings: start state, goal floors, goal box, goal map and corners. Run the searches with `ROOM=tik15`.
- **`corner_sweep.py`** (`RING_STEP=15 ACT_STEP=3 MAGS=80,40,15`):
  - **Where:** the two seams where the bombable wall meets the rest of the west wall (same plane, separate colliders) at (−250, ±50), and the two outer corners of the low ledges at (−230, ±50).
  - **Size:** 192 in-bounds start positions, 391,680 attempts.
  - **Result:** no hits. 16 run-up starts landed behind the wall on the exit floor and were skipped.
- **`explore_clip.py`:** 99,087 attempts from 5,825 spots next to walls. No clips and no exit to tik_14. The pipe to Toad Town was taken 17 times, which is normal and ignored.
- **Harness fix:** `h_load` now reports when a savestate load didn't happen. The sweep also checks Mario's position after every load, after one load in a worker silently failed and produced a false hit.

## Spin-jump landing at the north corner (nok_14)

**The speed boost.** Jumping out of a spin keeps the spin's `curSpeed` (8.0) while airborne, where Mario only moves 4 units/frame. On the landing frame, run movement uses the stored 8.0 plus the stick's 0.547, so Mario moves **8.547 units in one frame**; normal running is 4.547. Measured in the emulator, the landing frame is 8.547 whichever spin frame the jump starts on.

- **`spin_land_sweep.py`:**
  1. **Landings near the corner:** 15,120 spin-jump setups. Start points across the corner's opening, spin direction toward the corner ±30°, jump on spin frame 1–8, five in-air steering choices. 7,552 landings ended within 22 units of the north corner, 579 of them in distinct spots.
  2. **Landing-frame sweep:** from each, every stick angle (1°) at 3 strengths for the landing frame and 7 frames after.
  - **Result:** 625,320 attempts, no clips.
- **`spin_land_depth.py`:** replays the 120 landings closest to the corner at every angle and records how far east Mario gets beside the bridge wall (−100 < z < −20). The best is exactly **x = −113.000**, Mario's 13-unit radius from the wall, the same as walking into it.
- **Why the speed doesn't help:** moves faster than 4 units are wall-tested in sub-steps of 4 and then the remainder (`speed - 4` = 4.547). Each sub-step is tested over Mario's full radius (13), so even 8.547 never moves him further than the test covers in one go. Afterwards `collision_check_player_intersecting_world` pushes him back out to the radius.

## North corner landing grid (nok_14)

`corner_grid.py` takes one real airborne state from a spin-jump (`curSpeed` 8.0, one frame before landing) and moves only Mario's x and z to every point of a 0.5-unit grid around the north corner: x −122…−104, z −114…−94, 1,517 spots. It skips the first 13 units around the bridge wall. From each spot it plays the landing frame and 5 more frames with every stick direction from straight up (away from the camera) clockwise through right to straight down, in 2° steps, at strengths 80 and 40.

![corner grid](fig7_corner_grid.png)

- **The corner is a thin wedge.** The short lip wall (−110, −102)–(−100, −100) and the diagonal wall to (−52, −118) meet at a point at (−110, −102). Between them is solid.
- **Every landing spot outside that wedge stays in bounds.** The 37 spots that push Mario east onto the gap floor (collider 14) all start *inside* the wedge. So do 3,800+ "crossed wall" hits, which are Mario being pushed back out of a wall he was placed in.
- **No real spin-jump gets there.** Of the 579 real landings from inputs (blue), the closest is 3.46 units from the wedge's walls, outside it. The grid shows that being outside is enough to stay in bounds. To clip here, something would have to put Mario's center inside the wedge first. The landing frame's 8.547 move doesn't, because each 4-unit sub-step is wall-tested.
- `grid_figure.py` draws the figure from `grid.json` and the real landings.

## Why the Jade Jungle log clip works (jan_04), for comparison

`make_state_jan04.py`, `dump_collision_jan04.py`, `t_logclip*.py`, `record_logclip.py` and `make_logclip_video.py` reproduce and explain the known log clip (`log_clip_explained.mp4`).

1. The wall at x = −150 is underground-only for z < 30 and full height for z ≥ 30. Mario's wall rays (feet and feet + 27.75) pass over the low part, so he can stand on the line x ≈ −149 at z just under 30.
2. Landing on the log's sloped side (collider 26) shoves him +2.3 in z, with no wall check. His center is now behind the full-height section.
3. Push-out then sends him to the wrong side: x = −163, then z = 43, out of bounds.

With collider 26 disabled the shove disappears and there is no clip. nok_14 and tik_15 have no sloped floor triangles at all (jan_04 has 51), so this mechanism doesn't exist in either room.

## Blue House Skip (mac_02, Toad Town south)

Getting into the locked blue house (the Odd Key door) by clipping in at its front-right corner. `make_state_mac02.py` makes the start state (same exit-redirect trick as tik_15) and `dump_collision_mac02.py` dumps the collision.

**The house's collision** (collider 45):
- **The walls are two-sided and lean outward.** The east wall goes from x = −397 at the floor (y 20) to x = −389 at y 105. The front wall's right edge leans out the same way.
- **The top band is one-sided.** The band from y 105 to 120 and the roof ceiling (collider 46) face into the house only, so from outside they don't block anything.
- **The exterior has no other walls.** The only other piece is the door.

**Why it works:**
1. **The leaning wall is a floor from the inside.** A two-sided triangle can be hit from either side. A downward ray that starts on the inner side of the leaning east wall's plane, somewhere above the floor, hits the wall's inside face, and the game treats it as floor. Mario's floor check casts five downward rays: one at his center and four 7.28 units away (`player_raycast_below`). In the notch at the corner (just east of the front wall's edge, z > −147), one of those rays reaches z < −147, under the leaning wall. Walking in gives `STEP_UP` (action 34, about +11). Falling in lands him on the wall face at the height where the plane crosses his x (y ≈ 39 at x = −395.2).
2. **Snap up and hover.** Jumping off the wall face, Mario reaches x ≈ −390.2. Each time he falls, the floor check hits the face higher up (y 91.9) and snaps him up to it. This repeats every 5 frames, so he hovers at the corner (y 86–92) for as long as nothing changes.
3. **Over the top.** Holding up and slightly right (world angle 274–278° at full tilt, 279–294° at half tilt) moves him 1–2 units east, so the next snap puts him at y ≈ 101–107. That's above the two-sided part of the front wall. Moving up (−z), he passes the one-sided top band. The front wall now pushes him to the inside (z = −160), and he falls onto the block inside the house (collider 53, y 50).

**Searches:**
- **Walking or spinning into the corner** (`house_probe*.py`): about 160,000 tries, 5,300 step-ups, none inside.
- **Single jumps from a standing spot** (`house_simple.py`, `house_stageA.py`, `house_eastwall.py`): about 380,000 jumps, no wall-face landings. The landing needs the speed of a spin-jump.
- **`house_explore.py`** (Go-Explore at the corner) found the wall-face landing. Spin right along the house front, past the corner. Jump holding down-left lightly; the spin speed carries Mario back into the notch, and he lands on the face at y 39.
- **`house_hover.py` / `house_hold.py`:** from the hover, 121 of 7,200 single held directions get in, at every phase of the 5-frame loop. The hover lasts indefinitely, so this last input has no timing.
- **`house_stageB.py`:** from that wall-face landing, the jump that reaches the hover is narrow. Stick 296–300° at low strength for the first 6 frames, then up-slightly-right.
- **`record_house.py`** renders `blue_house_clip.mp4` and `blue_house_clip_slow.mp4`.

### A setup a human can try (`house_setup_tol.py`, `blue_house_setup.mp4`)

World angles below assume the default camera: 0° = right, 90° = toward the camera (down), 180° = left, 270° = away (up).

1. **Start:** walk up into the house front a few units left of the corner (x = −406, z = −134).
2. **Spin:** spin (Z) holding up-right (world 340°). Mario slides along the house front, round the corner, and out to about (−353, −162).
3. **First jump:** jump on spin frame 9, holding down-left (world 150°). Let go of the stick after 10 frames, before landing; holding it into the corner makes the front wall push him off the notch. The spin speed carries him back round the corner, and he lands on the leaning wall face at about (−394.6, 45, −140.1).
4. **Second jump:** jump again holding a light up-right (world 304° at 30% tilt) for 6 frames. Then hold up, slightly right (276°, full tilt). He snaps up the wall to y 100.7, gets pushed inside, and lands on the block inside and then the house floor (collider 47).

**How forgiving it is:** over 50,400 variations of steps 1–3 (start x −426…−400, spin angle 316–344°, jump on spin frame 6–10, air stick angle and strength, release frame):
- 1,783 (3.5%) land on the wall face.
- 516 (1.0%) end up inside, using one of 5 second jumps.

The best setups still only have about 1 in 6 of their neighbours working (start ±4 units, spin ±4°, jump ±1 frame). The second jump is the narrowest step: from one landing, only about 5° of stick angle at light tilt works. So the clip is reproducible, but it isn't consistent yet. The hover (when the second jump reaches it) removes the timing from the last input.

### Low entry through the bottom of the corner (`blue_house_low.mp4`)

The TAS doesn't go over the top: Mario rises only about 10 at the corner and is inside. This route does the same, and stays below y 32 the whole way.

**Why normal movement can't get in.** The push-out (`collision_check_player_intersecting_world`) casts four rays at Mario's height (y+10.6 on the ground, y+1 in the air). If those hit nothing, it casts them again 27.75 higher. The front wall's edge leans out a little more than the east wall (6 in 61 against 8 in 85). So at that higher pass, the front wall always reaches past the east wall's line. `house_capture.py` shows that once Mario's center is past z −147.25 and west of the east wall's line, the push-out takes him inside. But every move that crosses the front wall line west of the east wall's line is pushed back out first. Searches that only use normal movement and jumps never get closer than 0.26 units:
- `house_explore_low.py`
- `house_low_sweep.py` (86 wall-face landings × 864 inputs)
- `house_hug.py`
- `house_capture_search.py` (about 100,000 tries)

**What does get in: `STEP_UP`.** Step-up skips the movement test: it moves Mario 3 units along the stick direction from the frame it triggered. Its push-out also runs only the low pass. Step-up triggers when one of Mario's five floor rays (cast from 18.5 above his feet, 7.28 units from his center) hits the inside face of the leaning east wall at least 6 units up. That happens in a narrow strip of the corner notch (x about −395.96 to −395.26, z from −139.7 back to the wall line). Mario can't stand in that strip, because the higher push-out pass sees the front wall there; he can only pass through it while moving.

**Where it works.** `house_stepgrid.py` places Mario on every stable spot in front of the corner (0.1 × 0.25 grid) and tries every stick direction:
1. Mario stands at x −395.2 (the last column east of the strip) with z between −141.5 and −140.
2. Holding up, slightly left (raw stick −8, 80), the first frame's run takes him 5.4 units up to (−395.38, −146.44), inside the strip.
3. Step-up triggers facing straight up. Its 3-unit move takes his center past both wall lines, and the push-out puts him at (−408.1, y 29, −160).
4. He drops onto the house floor (collider 47).

Mario's sprite is still drawn in front of the wall on the first frames inside. That's why in the TAS he seems to land next to Kooper and then vanish.

`house_lowwin.py` maps how wide this window is (starting x and z, stick direction). `record_house_low.py` renders the video.

**How forgiving the low entry is:**
- **From a standstill** (`house_lowwin.py`): Mario has to start with x between −395.24 and −395.18, a window 0.06 units wide, and z between −141.5 and −138.5. He also has to hold exactly raw stick (−8, 80). In total, 15 of about 136,000 tries worked.
- **Holding one direction from a rough spot** (`house_lowhold.py`): no successes in about 20,000 tries.
- **Sliding along the house front and then switching the stick** (`house_slide.py`): one combination works, with a 1-frame switch window. That's sliding with raw (12, 80), switching to (−8, 70) at x −395.07.
- **Single-frame stick taps** move Mario at least 2 units, so they can't be used to line him up.

So the low entry is real but TAS-precise. Lining Mario up to within 0.06 units is the hard part.

**Simple held directions, with Speedy Spin equipped** (badge 0x11F written to the first equipped-badge slot; spin speed 10.8):
- **Close to the working spot** (`house_simplehold.py`): x −397…−393 in 0.02 steps, z −146.9…−120.4 in 0.5 steps, every standable spot. Holding full up, up-left or left, plain or with a spin on the first frame, got in 0 times.
- **Long approaches** (`house_simplehold2.py`): 4,004 up-left starts placed on the 45° line through the step-up strip, and 2,204 left starts at every z from −147 to −136. Plain or spinning, 0 got in.

**Why:** step-up only triggers in the strip x −395.96…−395.26. At any x in that strip, the front wall stops Mario at z −134 before he reaches it, so straight up never gets there. He has to start just east of the strip (x ≥ −395.24) and drift about 0.1 left during the final 5.4-unit frame. That's the raw stick (−8, 80), roughly 6° left of up. Left and up-left reach the strip moving too far sideways, so the step-up's 3-unit move doesn't carry him past z −147.25.

**Gentler sticks** (`house_walkwin.py`): 96 stick positions from a light walk (y = 10) to full tilt (y = 80), each with x from 0 to about 35% left. Every standable spot with x −395.30…−394.60 (0.01 steps) and z −146.9…−130.4 (0.5 steps) was tried, 198 hits in all. A walk at (−5, 20) is the most forgiving:

| stick | start x | start z | hits |
|---|---|---|---|
| (−5, 20) walk | −395.25 … −395.13 | −145.4 … −140.9 | 78 |
| (−7, 60) | −395.25 … −395.18 | −142.4 … −138.4 | 48 |
| (−8, 80) | −395.25 … −395.18 | −142.4 … −138.4 | 48 |
| (−6, 40) | −395.25 … −395.22 | −143.9 … −140.9 | 24 |

In every case the clip happens on the first frame. Very small x values don't register. On open ground, (−1, 10), (−3, 10) and (0, 10) all walk the same direction, about 2.8° left of straight up (the camera is turned slightly). That's the same as pure up and too straight. The entry needs Mario moving about 5–7° left of up.

### Looking for an RTA setup with up/down/left/right only (`house_rta.py`, `house_rta_local.py`)

Moves allowed, starting from the left loading zone entrance:
- **Run until stopped:** hold up, down, left or right at full tilt until a wall stops Mario. The result doesn't depend on timing.
- **Spin:** press Z holding one of those four directions, then let go.

From a standstill a spin always travels the same whole number of units: right +41, left −81, up −25, down +48. With Speedy Spin it's +41.4, −84.6, −30.6 and +48.4. After every move the search tries the final inputs: pure up at 3 strengths, and up with a slight left tilt.

**Results:**
- `house_rta.py` reached 903 distinct positions within 6 moves, and 388 with Speedy Spin. 0 setups.
- `house_rta_local.py` continued from the 64 positions near the house. It saturates at 123 positions, so more moves only revisit the same spots. 0 setups.
- **Closest:** (−394.863, −134), 4.4 units from the clip window, reached by spin right, run up, spin right, spin right, spin left, spin left, run up. Its x is 0.27 units too far right, and it sits against the house front instead of about 5 units in front of it.

**Why it fails:** the only walls that stop Mario sideways near the corner are the house's east wall (x −383.004) and a few fixed spots along the front. Adding whole-number spin distances to those never lands in the 0.12-unit-wide x window (−395.25 … −395.13).

## Reverse mirror clip (Crystal Palace entrance, pra_01): first look

`make_state_pra01.py` makes a pra_01 state with Lakilester out. It uses the same exit redirect as before, and before the map load it marks Lakilester as recruited and makes him the current partner. `dump_collision_pra01.py` dumps the collision.

**The room:** x 400…1050, z −225…225. The mirror is a two-sided wall (collider 0) at z = 0, spanning x 500…1000 and y −60…150. The real side is z > 0 and the reflected side is z < 0. The floor steps up from y −60 to −30 to 0 toward the palace doors at x ≈ 1000.

**How mounting Lakilester (C-down) places Mario** (`world/partner/lakilester.c`, RIDE_STATE_MOUNT_1): the target starts at Mario's position. It is then moved four times, in the directions −z, +x, +z, −x. Each move is wall-tested and has length equal to **Lakilester's current speed**. Mario ends up at the result. At normal speed the four moves cancel out. A fast Lakilester next to a wall leaves the target displaced.

**Lakilester's speed** (`partner_flying_follow_player`): when he's 50+ units from Mario and not below him, his speed is a quarter of that distance. Following Mario's move history can add 1/16 of the distance per frame.

**Results so far:**
- **Highest speed reached:** `laki_maxspeed.py` (Go-Explore over walking, spinning and jumping) reached about **17**. That was on the right side of the room, just after Mario turns down with Lakilester trailing.
- **Forced speeds, high** (`laki_speedmap.py`): Lakilester's speed is set to S from the C-down press until the mount starts, from every standable spot on both sides. With S 15…200, the only crossings need very high speeds. From the reflected side at (880, −126), S = 150 puts Mario at (778.6, −19, 18.5) on the real side. At the left end of the mirror, (500, 44), S = 200 crosses but isn't reproducible.
- **Forced speeds, realistic:** with S 8…25 on a 4-unit grid over the whole room, the only crossings start at x 1004. That's behind the palace's front wall, where Mario can't really stand.

## Mirror clip (Crystal Palace entry hall, pra_02): reproduced

`make_state_pra02.py` makes the state (Lakilester out). The hall's mirror is a two-sided wall at z = 0 (colliders 19, 20), split into triangles that meet at x = 266, 500 and 734. Half-octagon pillars stand against it on the south side: the left pillar is collider 1 (x 234–266) and the right pillar is collider 11 (x 734–766).

**Setup** (`t_pra02.py`, saved as `states/pra02_leftpillar.st`): come back left along the mirror from the far right, then hold up-left. Mario stops against the mirror and the left pillar at (275.0, 13). Lakilester ends up on his right, facing left, at (313.8, 13).

**Stop-and-go push:** go 1 frame right, stop 2. Each frame Mario overlaps Lakilester on screen, `partner_do_player_collision` nudges Lakilester away from him. Lakilester stays idle about 19–20 units ahead, still facing left, at z 12.8, while Mario advances 18.2 units per cycle.

**Why it gives speed:** while Lakilester is idle he doesn't advance through Mario's 40-entry move history. When Mario walks away from the pinned Lakilester, he chases a stale history point. His speed is up to a quarter of that distance: 22–122 in practice, peaking for one or two frames.

**Why it clips** (`mirror_corner.py`): with Lakilester's speed forced to S, C-down puts Mario behind the mirror only from just right of the right pillar (x 762–766). That's 26 spots at S = 25 and 239 spots at S = 50, but none at S ≤ 10. The mount moves Mario's position four times, each step S long, and the long steps slide off the pillar's slanted face past the point where it meets the mirror.

**Simple inputs** (`mirror_route.py`, video `mirror_clip.mp4`):
1. Push from the left pillar until Mario x ≥ 712.
2. Walk down 10 frames, then right 4 frames. Mario is now at x 734.3, the line of the right pillar's left corner.
3. Walk up slowly (stick 0, 20 or 0, 40) and press C-down on frame 0–3 or 7–10 of the walk-up. That's 8 working frames, with Lakilester at 23–122 speed.
4. Mario rides Lakilester at z −20, behind the mirror.

Several other routes around the pillar's right side also work (listed by `mirror_route.py`). `mirror_local.py` (random inputs from the push) found 52 hits in 1,024 sequences.

## Reverse mirror clip (behind the mirror → front): search so far

**Outside (pra_01)**, forced-speed maps (`rev_map.py`, `rev_map2.py`; `data/rev_map_pra01.json`):
- Real side: the only crossings are next to the left rock, at x 493–499, z 12–40 (S ≥ 50), and x 506–509, z 51–80 (S ≥ 90).
- The x 493–499 pocket is walled off from the playable area (`rev_grid.py`).
- A long stop-and-go push along the mirror (`rev_push13.py`, `rev_local2.py`) reaches mount-delay speeds of about 97, but in 704 sequences it never hit.

**Inside the palace (pra_02).** `make_state_pra02_back.py` does the normal clip, gets off, and sets up behind the mirror. This mirrors the front setup: Mario is against the back wall (z −212) just right of the back-left pillar (collider 65), with Lakilester on his right facing left (`states/pra02_back_pillar.st`, not committed).
- **The push** (`rev_push_back.py`): the back-wall stop-and-go push works with go 1–3 frames and stop 2. Go 4 loses Lakilester. Lakilester gets stuck at the back-right pillar (collider 66), x ≈ 722, so Mario stops at x 712.
- **Release speed** (`rev_release.py`): when Mario walks away from there, Lakilester peaks at about 70–93 speed, roughly 20 frames later. The stale history point is the push start, about 440 units back, so the cap is about 110.
- **Forced speeds from behind the mirror** (`rev_map_pra02*.py`; `data/rev_map_pra02w.json`, `data/rev_map_pra02r.json`): with S up to 200, x 0–1000, z −110 to −12, the only crossing is against the right wall. It needs x 980–981 at S ≥ 170, or x 940–987 at S ≥ 240. Every hit ends at (865, 12, 121). The back side has no pillar against the mirror, so there's no low-speed spot like the front's x 762–766.
- **Random search** (`rev_local_pra02.py`): random inputs from 6 push-end states, with C-down tried every frame, gave 0 hits in 1,344 sequences (about 120k C-down tries).

### Reverse mirror clip, the legend's route (pra_01 reflected side)

**Follow internals** (`follow_probe.py`; JP addresses = US + 0x1C0):
- `wPartnerFollowState` 0x8010D188, history pointer 0x8010D17C, history index 0x8010D178, `gPlayerMoveHistory` 0x8010CEF8 (40 × 16 bytes, position at +4).
- While Mario is within 40 units, Lakilester stays in follow state 5. His pointer stays on the history point where he stopped, while Mario's moves fill the ring buffer.
- In the front-room clip, the target stays at the push start (311, 13), and the distance to it grows the whole push (`dH` in the probe).
- **Pointer-0 quirk:** the "buffer full" check is `ptr != idx + 1`. With the pointer at 0 it never fires at the 39 → 0 wrap, so entry 0, the stale target, gets overwritten. Setups that leave the pointer at 0 lose the boost. `make_state_pra01_toprock.py` makes a start with the pointer at 2.
- **Speed formula,** once Mario is more than 40 away: if Mario is within 50, speed is 3 + dH/16; otherwise 0.25·dM, then capped to 0.25·dH, or + dH/16 if that's smaller.

**The push** (`rev_aim_explore2.py`): stop-and-go aimed at Lakilester, rotated by a chosen angle, with go 1–2 and stop 2/6/12. It keeps only states where state 5, the pointer and the target are all unchanged.
- From the bottom of the mirror by the left rock, (555, −13), it bends up and right into the top-right corner of the lower floor, (718, −212): the top wall and the 30-unit step at x ≈ 730.
- That is at most 236 units from the frozen target. Further is impossible: pushed straight up, he pins under the north rock (z −178); pushed sideways along the rock face he slips out of the push (the face leans, so he sits 2 units deeper than Mario); and he can't be pushed up the ramp at x 600–720.

**Release** (`rev_corner_release2.py`): running down from the corner gives 17.7 on the first frame (3 + 235/16), with peaks of 18–23. C-down on every frame 0–59 of six run angles gave no crossings.

**Speed needed** (`rev_map2.py`, `rev_map3.py`): from the reflected side, every crossing needs 110–140:
- x 769–823, z −32 at S 110
- x 760–823, z −22 to −19 at S 120
- x 751 at S 130
- x 691 at S 140

S 20–100 crosses nowhere in x 520–800, z −60 to −12, and S ≥ 150 crosses nowhere. A 236-unit push caps speed at about 60–75, so this route can't reach the crossing speeds in this ROM (JP).

**Front clip window** (`mirror_window.py`): the walk-up only clips when the down 10 / right 4 alignment leaves Mario at exactly x 734.3. C-down frames 0, 1 and 5–8 work there (6 frames). Faster pushes (go 2–3) end at other x values and the same alignment misses. Walking straight up from the end of the push never clipped.

**Video** (`reverse_mirror_attempt.mp4`, `_slow`): the closest attempt, rendered by `record_rev.py` and `render_states.py`. It shows the push from the rock into the top-right corner (pointer 2, target (592, −13) intact), then the run down and C-down on run frame 21. That frame gives the highest speed at the mount, 23.4. Mario mounts at (685, −148) with no clip.
- **Rendering gotcha:** loading the video plugin changes the emulation. With video, the same inputs end the push at Lakilester (655, −202) instead of (717, −212), probably from different lag frames. So the attempt runs without video, saves a state every frame, and a separate video-enabled process screenshots each state.

### Legend route, continued: the ledge jump and the stairs

- **Ledge** (`rev_ledge3.py`, `make_state_pra01_topright.py`): from the lower-floor corner, run right 1 frame and jump. That puts Lakilester onto the upper floor, still idle with the target intact. Then stop-and-go right along the top wall until he stops at the palace wall, (987, −212). That is **442.7 from the frozen target** (592, −13).
- **Where crossing is possible from up there** (`rev_map4.py`, `rev_map5.py`): with forced speed **≥ 120**, Mario crosses from a strip on the stairs, **x 872–884, z −145 to −79**. The top corridor itself (z −178 to −214) crosses nowhere, even at speed 260.
- **Getting down:** below the corridor is a wall at z ≈ −170, so a running jump down from the corner is needed to reach the platform and stairs (as the legend says).
  - Laki is capped at speed 6 while he's below Mario, which he is while Mario is up on the platform.
- **Where the speed comes from** (`follow_probe.py` on the fastest frames from `rev_speedspots.py`):
  - Once released, Lakilester flies to the stale target, works through the old history entries, then races back toward Mario's newest positions.
  - On that return he hits 100–131, but only while Mario stays in the corridor, about 400 units away.
- **Best so far** (`rev_jumpdown2.py`, video `reverse_mirror_legend_route.mp4`): running jump down from the corner, run down-left onto the stairs (x ≈ 893, y −10), stand while Lakilester returns, then C-down at the peak. The speed at the mount is **68**; the crossing needs ~120.
  - The strip is only ~300–340 from where the return starts, so the return speed is about 0.25 × dist + dist/16.
- **Video note:** the video plugin changes the emulation, so `record_rev2.py` saves states (every 2nd frame, every 6th along the top wall) and `render_states.py` screenshots them.

### Top step, smooth video, emulator settings

- **Top step** (`rev_topstep.py`): from the palace corner, a running jump down onto the top step by the doors, (987, 5, −165). Standing there while Lakilester returns gives **89 at the mount**, the best so far. The mount carries Mario to about (893, −120), with no crossing.
  - Forced speeds at that spot only slide him further down-left along the mirror: z −20 at speed 200+, never through (`t_force.py`).
  - `rev_map6.py`: nothing on the top step crosses at 150–300.
- **Smooth video:** `reverse_mirror_progress_smooth.mp4`, every frame at 30 fps, made with `record_rev3.py` (chunked per-frame states) and `render_states.py`.
- **Emulator:** the harness is the mupen64plus 2.5.9 core (Debian build) behind my own C frontend, with the rice video plugin used only to render.
- **Settings difference:** when `M64P_DATA` is set, the core finds its ROM database. That sets `CountPerOp=1` for Mario Story (J); without it the default is 2. That changes CPU timing, and with it the lag frames. This, not the video plugin, is why "video" runs drifted. All searches so far ran without the database.

### Running down to the mirror from the top step

- `rev_rundown.py`: running jump onto the top step, wait, then run down toward the mirror, with C-down tried on every frame.
  - Up to **112.7** at the mount on the way down.
  - **107** with Mario right at the mirror, (966, −13). Mario ends pressed on the back of the mirror at (875, 2.7, −20), with no crossing.
- `rev_local_rundown.py` (random sequences from the top step, 1,664 of them): 0 hits.
- `rev_rundown_left.py`, best mount speed with Mario near the mirror, by his x:

  | Mario x | 720 | 760 | 800 | 820 | 930–990 |
  |---|---|---|---|---|---|
  | best speed | 44 | 57 | 65 | 72 | ~107 |

  Laki is racing back toward Mario, so the further left Mario goes, the slower Laki is when he gets there. But the crossing spots near the mirror are x 691–823 and need 110–140, while x 900+ doesn't cross at any speed.
- Video: `reverse_mirror_rundown.mp4` (every frame).
- **Shorter corner wait** (`make_state_pra01_topright.py` now stops once Lakilester reaches x ≥ 984, after 49 push cycles, then waits 30 frames; `rev_rundown_fast.py`):
  - The results are the same: the mount peaks at 107.5, and Mario at the mirror reaches about 102 (x 949), with no crossing.
  - **Best mount speed by how long Mario waits on the top step:**

    | Wait (frames) | 0–12 | 16–24 | 28–60 | 64 | 68–104 | 108 | 112+ |
    |---|---|---|---|---|---|---|---|
    | Best speed | 34–38 | 17–23 | 6 | 71 | 101–108 | 64 | ≤ 20 |

    The 6 is the cap while Lakilester is below Mario. The 101–108 window is his flight to the stale target and back.
- **No stop after the jump down** (`rev_nostop.py`): the running jump flows straight into a continuous run, either one direction or switching angle partway, held up to 150 frames, with C-down on every frame. 22,680 C-downs, 0 hits.
  - Best speed at the mount is 85.4, around frame 124. Mario is against the back of the mirror at (910, −13) and ends at (897, −20).
  - The speed peak comes from Lakilester's round trip to the stale target, about 110–125 frames after Mario leaves the corner. A continuous run gets Mario to the mirror long before that, so he is pressing into it when the peak arrives.

### CountPerOp 1, and the easiest speed/position combination

- **CountPerOp 1:** with `M64P_DATA` set, the core uses its ROM database ("Mario Story (J) [!]", `CountPerOp=1`). The route was rebuilt under that timing in a separate workspace:
  1. Start state: pointer 2, target (592, −13).
  2. Arc push to (717, −212): d 235.
  3. Ledge: the 1-frame-right jump fails under this timing. Instead, jump in place while holding right (pushes Laki up the ledge), then 1 frame right and jump (`PLAN='0,12;1,0'` in `make_state_pra01_topright.py`).
  4. Push along the top wall to (986.5, −212): d 442.2.

  Run-down searches give the same picture as CountPerOp 2: 0 hits, best mount speed 107.8 (wait then run) and 84.6 (no stop).
- **Easiest combination** (`rev_easy.py`: forced speed 90–300 step 5, 1-unit grid; `data/easy_*.json`):
  - **Stair strip, x 872–884, z −144 to −72** (on the stairs, about y −20): **every speed from 120 to 190 crosses**, at all 235 standable spots. That's a 13 × 72 unit area with a 70-wide speed window, by far the easiest target.
  - **Near the mirror, x 680–830, z −45 to −12:** each spot crosses at only one speed step. The rule is roughly z − S between −157 and −138, and x + S between about 879 and 955 (or about 831–881 for S 130–150). So right against the mirror (z −13), S ≈ 125 works for x 753–830, but the speed must be exact.

### Brute force for speed in the strip

- `rev_brute.py` (Go-Explore from the CountPerOp 1 top-right corner state; C-down whenever Mario is in the strip with Laki ≥ 60): 182,400 tries, 45,791 cells, **best mount speed in the strip 70.5**, 0 hits.
- **Why it caps out:** Laki turns around near the oldest history points (the push start by the rock), 280–300 units from the strip. His speed is then about 0.25 × dM + d/16. That's about 95 at best, versus the strip's 120.
- **To reach 120**, the turnaround must be about 380 units from the strip, at the far left of the area. `make_state_pra01_farleft.py` makes far-left push starts (stale targets near (528–546, −59 to −168)). Not yet pushed to the corner.
- **Witness account** (2018 chat): pushed left to right, "a precise turn around at the last moment", and "when you're higher than laki, laki goes back slower". The last part is the code's speed cap of 6 while Laki is below Mario.
- **Facing:** the mount code (`lakilester.c` RIDE_STATE_MOUNT_1) always steps −z, +x, +z, −x (yaw 0/90/180/270), so Mario's facing doesn't matter.
- **Airborne C-down** (`rev_air.py`: C-down on each frame of the jump down from the corner, forced speed 40–250): 0 crossings.

### Is 120 in the strip possible in theory?

`speed_bound.py` plants Lakilester's position, follow state 0 and his history target in RAM, with Mario in the strip (878, −20, −108). It checks the follow formula against the game frame by frame, and the formula matches every case exactly:

`s = 0.25·dM` (if dM ≥ 50 and Laki is not below Mario; otherwise 8, then capped at 6), then against the entry distance d: `s = 0.25·d` if s ≥ 0.25·d, else `s + d/16`.

| Laki at | Next history entry | Speed |
|---|---|---|
| (510, −200), y −10 | (985, −205) | **124.5** |
| (510, −60) | (985, −205) | **123.8** |
| (530, −150) | (985, −205) | 116.3 |
| (560, −40) | (985, −205) | 109.8 |
| (600, −100) | (985, −205) | 94.5 |
| any of these, y −40 (below Mario) | any | 6 |

**Ceiling about 124–125 with Mario in the strip**, so 120 is possible but needs all of these at once:
1. **Laki at the far left**, x ≲ 520–530, so the distance to Mario is ≥ ~360.
2. **His next history entry at the far right** (the corner / top step), ≥ ~450 away. So the ring buffer must hold only far-left old entries followed by far-right new ones.
3. **Laki not below Mario.** Over the low floor he floats near y −40, below the strip (y −20), and is capped at 6. He climbs 1/8 of the way to his target entry's y + 20 each frame, so he must climb for a few frames before the speed applies.

The current route's turnaround is near the rock (x 555–600), and the pre-push walk leaves entries at x 600–740. That caps it at about 95, which is why the brute force plateaued at 70.

**Speed map** (`speed_map.py`, `figures/laki_speed_map.png`): Lakilester's speed by where he is, using the verified game formula. Mario is in the clip strip, Laki's next history point is the top-right corner, and Laki is not below Mario.
- Laki reaches 120 only in a band at the far left, x ≲ 520–535; up to about 136 at x 470–500, z −50 to −150.
- The current push start (592, −13) is in the 95–105 range.

**Minimum speed by Mario's position** (`rev_fullmap.py` → `data/fullmap_reflected.jsonl`; `minspeed_map.py` → `figures/mario_minspeed_map.png`): forced speeds 20–300 in steps of 5 on a 5-unit grid over the whole reflected side.
- 910 spots clip at some speed. The minimum anywhere is **120**.
- **Stair strip**, x 872–884, z −145 to −95 on this grid: 120 and up, for a range of speeds.
- **Against the mirror**, z −15 to −20, x 755–865: 120–125, one exact value per spot.
- **New: a large left region**, x 525–645, z −215 to −15, clips for wide speed ranges, but only at **185–245**. Earlier maps never tested above 100 there. It's far above anything Laki can reach.
- **Reachable in theory** (formula best ≥ minimum): only the strip and the mirror spots at x ~790–865. That bound allows Laki anywhere with floor, including the x 470–500 band; with Laki at x ≥ 505 the strip's best is about 124.

### Push start, history fill, exact threshold, ideal turnaround

- **Exact strip threshold:** `t_force.py` at 1-unit speed steps shows 115 fails and **116** clips, at (884, −144), (880, −120), (878, −100) and (876, −76). The 5-step maps rounded this up to 120.
- **The push can't start further left.**
  - In open floor each push frame moves Laki 1 away from Mario and 2 toward the top wall, so he climbs about 2 for every 1 to the right.
  - The only start that clears the north rock (x 588–648 at the top wall) is from the bottom of the mirror at about x ≥ 590, right of the small rock (x 512–548): the original rock start.
  - From far-left starts (`make_state_pra01_farleft.py`) Laki ends up at the top wall at x ≈ 561, left of the rock, and stays there (`rev_aim_explore2.py`: x ≤ 583).
- **History fill** (`fill_history.py`): wiggle Mario up and down next to the idle Laki (about 32 frames) until the ring is full. Every unconsumed history point then sits at the rock, (555–592, −13), so Laki's turnaround is at x 555 instead of about 600.
- **Route rebuilt from the filled rock start (CountPerOp 1):**
  - Corner: (716, −212).
  - Ledge (`rev_ledge4.py`): 3 frames up to the wall, then the same two jumps.
  - Push to the palace wall, (987, −212), d 442.7; the ring stays intact.
  - State: `states/pra01_topright_full.st` (not committed).
- **Ideal turnaround** (`speed_ideal.py`): Laki planted at (555, −13) with Mario in the strip, stepped frame by frame.
  - The peak lasts **one frame**: 116.1–118.3 at (884, −144), then about 80 the next frame.
  - If Laki starts low (y −40), he spends 1–3 frames capped at 6 while he climbs above Mario. A high next history point (Mario recorded mid-jump) shortens that.
  - Mario at (878, −100) peaks at only 107–113.
  - So the clip is possible only at the far corner of the strip, on one frame, with about 0–2 speed to spare.

**Minimum-speed map with unreachable spots removed** (`minspeed_map.py`):
- A spot is greyed out when its minimum (less 4 for the 5-step grid) is above the most Laki can reach with Mario standing there. That limit uses the verified formula, with Laki's position and his next history point both limited to spots where Mario can stand (history points are Mario's positions). At most 163 anywhere.
- 862 of 910 clipping spots are removed, including the whole 185–245 block on the left.
- **Left:** the stair strip, and the exact-speed band against the mirror at x 770–865.
- The outline marks where the minimum is within reach with the rock-start route (turnaround x 555–592): only the top end of the strip, about x 875–880, z −130 to −145.

**Newest-setup video** (`record_rev5.py`, `reverse_mirror_newest_setup.mp4`, plus `_slow`): CountPerOp 1, every frame. The stages are the rock start, the history fill, the arc push, the ledge (3 up and two jumps), the top-wall push, then the brute force's best release (mount speed 75.2 in the strip, no clip). Each stage replays from the same saved state the searches used.

## Reverse mirror clip: DONE in the emulator (CountPerOp 1)

Video: `reverse_mirror_clip.mp4` (whole setup, every frame) and `reverse_mirror_clip_end_slow.mp4` (the end at 1/3 speed). Recorded by `record_rev6.py` stage by stage from the same saved states. The inputs are in `data/reverse_mirror_clip_hit.json`; replay with `verify_hit.py`.

1. **Rock jump** (`make_state_rockjump.py 180 12 8`):
   - From the rock start (Mario at the bottom of the mirror, (555, −13), Laki idle on his right, pointer 2), jump left onto the small rock, holding left 12 frames.
   - Wait for Laki to follow and go idle at (567, −13), then wiggle on the rock until the history ring is full. Every old history point is now on the rock (x 531–565, y ≈ −37).
   - Hop down to the right (8 frames of right) next to Laki. Stale target (564.5, −13), intact.
2. **Arc push:** stop-and-go aimed at Laki, to the lower corner (719, −212).
3. **Ledge:** 3 frames up, jump holding right 12 frames (Laki goes up the ledge), jump holding right 16 frames (Mario goes up). Then stop-and-go right along the top wall to the palace wall, (987, −212), **467.3** from the stale target. Wait about 1 s.
4. **Release** (`rev_jumpdown4.py`, then `rev_strip_refine.py`):
   - Running jump down onto the top step, then into the stair strip, stepping back and forth while Laki flies to his stale target.
   - Laki turns around at the rock top, x ≈ 531. He's already higher than Mario, so there's no climbing delay.
   - Walk into the strip's up-right corner while moving toward the rock. Mario's newest history point is then slightly farther from Laki than Mario is, so the follow formula adds d/16.
   - **C-down on the spike frame** at (882.7, −20, −144.7): Laki's speed freezes at **115.8**.
   - About 18 frames later Mario rides Laki at **(812.7, −18, +20.2)**: front side of the mirror, same map (21, 0).
- **Why it works:** the rock jump moves Laki's turnaround from x 555 to 531, and puts it higher. The idealized peak in the strip goes from 112–118 to 119–125 (`speed_ideal_rock.py`). Then the C-down has to land on the one-frame spike while Mario walks toward the rock.
- **Not yet known:** how wide the input window is, and whether `CountPerOp` 2 (other emulators, console timing) behaves the same.

## Reverse mirror clip inside the palace (pra_02, red/blue switch room): feasibility

`rev_fullmap_pra02.py` (forced speeds 20–300 in steps of 10, 5-unit grid over the whole back side; `data/fullmap_pra02_back.jsonl`) and `figures/pra02_minspeed_map.png`:
- 7,720 standable spots behind the mirror, 2,318 clip at some speed.
- **Lowest requirement: 170**, only at x = 980 (next to the right wall), z −95 to −15. Everywhere else in x 750–985 needs 240; x 680–750 needs 250–300.
- **Formula ceiling:** the room is 1000 wide, so up to about 309 with Laki and his next history point anywhere.
- **With the back-wall push that already works here** (back-left pillar, x ≈ 275, to the back-right pillar, x ≈ 722; turnaround x ≈ 275–315), only the x = 980 column is within reach: about 219 versus 170 needed, a much bigger margin than outside.
- **Open problem: timing.** The spike comes right after Laki gets back to the left pillar. Mario has to cover about 260 units from the right pillar to x = 980 before that. Laki is capped at 6 while he's lower than Mario, so running jumps should slow him down (the witness's "when you're higher than laki, laki goes back slower").

### Exact standing ranges (`fine_zone.py`: x step 0.25, z step 1; `data/fine_zone_*.json`)

**pra_01 outside, stair strip** (the working clip; floor y −20). The shape is identical for every speed from 116 to 130:
- Triangle with corners (871.5, −72), (871.5, −145), (884.25, −145).
- Left edge x = 871.5 is fixed by the clip; standing further left on the same floor doesn't clip.
- Right edge slants from x 871.5 at z −72 to x 884.25 at z −145: x ≤ 871.5 + 0.175·(−72 − z). This edge is the step up to the y −10 floor.
- The working clip pressed C-down at (882.7, −144.7), in the widest part.

**pra_02 palace room, right end of the back side** (floor y 0):
- **Speed 170:** x 980.00–981.50 for z −13 to −68, plus a small triangle at z −87 to −98 (x 981.50 at z −87, widening to 980.00–981.00 at z −97 and −98). Nothing for z −69 to −86, and nothing below 170 (160 and 165 tested).
- **Speed 175 to 220:** the same, but from x 979.50 for z −13 to −68.
- **Exact speed threshold in the strip:** 110, 112, 114, 115 and 115.5 clip nowhere in the triangle (`fine_zone.py`, all 1,807 spots). 115.9 and 116 clip everywhere. At three spots spread across the strip, 115.7 fails and **115.75** clips, so the cutoff is between 115.7 and 115.75 everywhere in the strip. The working clip had 115.8.
- **Upper limit:** forced speeds clip everywhere in the strip from 115.75 up to **193.75**. From **194** up (tested to 600), nothing clips: Mario lands back behind the mirror (e.g. (738, −188) at 194, (638, −184) at 300). So the window is about 115.75–193.75, and overshooting isn't a risk in practice.
- **Moving vs standing, and near the mirror** (`speed_moving.py`: Laki planted at the rock-top turnaround (531, −17, −13), next history point set relative to Mario, one frame stepped):

  | Mario at | Distance to Laki | Standing still | Walking toward Laki | Walking away |
  |---|---|---|---|---|
  | strip corner (883, −145) | 376 | 93.9 | **117.7** | 92.6 |
  | strip middle (876, −110) | 358 | 89.6 | 112.3 | 88.3 |
  | near mirror (820, −18) | 289 | 72.3 | 90.6 | 71.0 |
  | near mirror (780, −20) | 249 | 62.3 | 78.2 | 61.0 |

  - Standing still gives 0.25 × distance. Walking toward Laki (the rock) adds distance/16: about 25% more.
  - The near-mirror spots are too close to Laki: at most about 91 there.
  - **Only part of the strip reaches 115.75**: it needs a distance ≥ 370 from the turnaround (530.8, −13), i.e. z −132 to −145 with x from about 877 (at z −145) to 882 (at z −132) up to the step edge.
- **Close-up of where to stand** (`strip_map.py` → `figures/strip_closeup.png`, data `data/fine_zone_pra01_{wide,rail}.json`):
  - **The stair rail** (the sloped edge behind the stairs, x 860–918, z −151 to −175, heights −12 to −1): Mario can stand on it (5,006 spots), but nothing on it clips at any speed from 116 to 193 (steps of 7).
  - **The second step (y −20) is the only place that clips.** Its usable corner, where Laki can also reach 115.75, is 212 spots at z −132 to −145.
  - **Mario can't stand** in the strip between the second step and the rail (z −146 to −150), or on the slanted riser between the clip triangle and the third step.
- **The whole slope above the three stairs:** x 860–987, z −151 to −176, rising from y −12 at x 860 to y +5 by about x 945, then flat at +5 to the palace wall. Mario can stand on all 12,725 tested spots, but **none clip** at any speed from 116 to 193.
- **Walking vs running toward the rock** (`speed_walkrun.py`): Mario's recorded point fixed at the strip corner (884.25, −145), and Mario moved D units toward the rock before C-down.

  | D | 0 (standing) | 1 | 2 (1 walk frame) | 4 (2 walk frames) | 4.5 (1 run frame) | 9 (2 run frames) | 18 (4 run frames) |
  |---|---|---|---|---|---|---|---|
  | speed | 94.3 | **117.6** | 117.3 | 116.8 | 116.7 | 115.6 | 113.3 |

  The bonus needs only a nonzero move toward the rock. Every unit Mario covers after his point is recorded costs about 0.25 speed, so the smallest possible nudge (a slow walk) is best. Two running frames already drop below 115.75.
- **Movement direction at the C-down** (`speed_dir.py`: Mario's recorded point at the strip corner (884.25, −145), Mario moved 1 unit before C-down; up = −z):

  | Direction | Speed |
  |---|---|
  | up | 94.3 (blocked by the step edge at z −145, so no movement) |
  | up, 5–20° to the left | **117.8** |
  | up-left 45° | 117.7 |
  | left | 117.6 |
  | down-left (toward Laki) | 117.6 |
  | down | 117.8 |
  | right | 94.3 |

  Laki is at the rock, down-left on screen, so what counts is the component toward him: left or down helps, right or up doesn't. At the strip's top edge (z −145), "up" is blocked, so up-with-a-little-left becomes a small slide left, which is the ideal tiny move toward Laki. Away from that edge, up-slightly-left would move Mario away from Laki (e.g. 10° left of up), lose the bonus and drop to about 94.

### RTA ending with simple inputs (`rta_*.py`, `record_rta.py`)

Start: Mario in the very top-right corner (`states/pra01_topright_rj.st`; hold up 10, right 10). Only cardinal directions and A.

- **Route to the strip:** down 6, A + down 22–34 frames (any length works), release, hold left. The step from the top floor to step 3 is a **forced drop** (4 frames × 4 units). Releasing left at any point during it lands Mario at x 911.89 every time, which gives the x anchor.
- **Funnel** (`rta_xwin.py`): step 3 has a wall at z −145 for x ≤ 890. Holding up from anywhere on step 3 with x 881.0–887.5 slides Mario down the slanted riser into the step-2 corner (877–883.5, −145). From x 887.75–890 he ends at (884.35, −145).
- **Left count after the landing:** 6 frames → x 884.6 → corner (880.5, −145); 5 frames → 889.1 → (884.35, −145).
- **Why the speed is short** (`rta_full.py`): history recording restarts on the frame Laki reaches his stale target. Mario's position on that frame becomes Laki's target about 6 frames later (the spike), so the speed ≈ ¼·|Laki − Mario now| + |Laki − that earlier position|/16. Mario has to be slightly farther away at Laki's arrival and then move toward the rock by the spike.
- **Searches** (cardinal only, C-down on frames 117–124):
  - `rta_end2.py`: wait against the wall, then 1–2 segments. Best 114.0 (left 6) and 115.06 (left 5).
  - `rta_end3.py`: delayed up, so the riser slide happens at Laki's arrival. Best on the ground is **115.25**, which does not clip (the mount reaches only z −38). 115.93 is possible, but only with Mario still mid-drop, where C-down does not mount.
  - `rta_end4.py`: wait on the rail. No clips.
  - **No cardinal-only ending clips.** The working clip (115.8) used analog diagonals.
- **Video** (`record_rta.py`, `SHOT=1` with the video plugin: a continuous replay of the real inputs, screenshotting every frame, so the animations are correct): `reverse_mirror_rta_attempt.mp4` (`_slow` = 10 fps) shows the 115.25 attempt from the corner to the failed mount. Spike frames are held.
- **Wait in the corner and jumps** (`rta_end5.py`, `rta_end6.py`):
  - Waiting 0–40 frames in the top-right corner barely matters: 115.26–115.58, best at W=2 (115.58: stand in the step-2 corner, left 1 frame, then left + C-down).
  - Full jumps on the steps make it worse: best 114.6, and best in the corner 113.3.
- **What actually decides the speed:** Laki does not turn around at the end of the fill. About 6 frames after reaching the stale target (564.5, −13), with Laki near (537, −17), he switches to Mario's newest history point. So the stale target sets the ceiling. Moving the rock points changes nothing.
- **What-if, stale target and fill moved K units left** (`rta_shift.py`, `rta_shift_win.py`, a RAM edit of the start state). The simple ending clips at every K tested:

  | K | Best speed | Clips with |
  |---|---|---|
  | 1 | 115.86 | step-2 corner (left 5), left 1 frame before + C-down |
  | 8 | 116.6 | also down 2–3 frames before |
  | 16 | 119.2 | both corners (left 5 or 6), left 1–2 or down 2–3 frames before |

  The C-down itself stays a 1-frame input, and holding left only on the C-down frame never works. The stale target is set in the rock-jump setup, before the ending.

### Setup with the stale target further left (real, no RAM edits)

- **Why the ending tops out at 115.6:** Laki switches to Mario's newest history point about 6 frames after reaching the stale target. So the stale target's position sets the turnaround point. The spike also needs Laki at least as high as Mario (y ≥ −20); below that his speed stays capped at 6. So the history fill must stay on the rock top (y −37). A fill on the ground (y −60) delays the spike by 5 frames and drops the speed to 109.
- **New start** (`make_setup_left.py`, `pipeline_left.sh pa160 160 10 12 20`):
  1. From `pra01_top_rock.st`, walk at world angle 160° for 10 frames and wait 60 frames.
  2. Jump left, holding the stick for 12 frames. Mario lands on the rock at (522.4, −39.2) and the stale target is (555.4, −13), 9.1 units left of the old one.
  3. Wiggle to fill the history ring, then hop right.
  4. Push arc: a new `rev_aim_explore2.py` search, 20 minutes.
  5. Ledge (`rev_ledge4.py`): 3 frames up, a jump at 340° holding 12 frames, then 2 frames at 340° and a jump.
  6. Top wall: stop-and-go aimed at Laki (`make_topright_from_corner.py`, `AIM=0`). Laki ends at (987.1, −212.3) and Mario at (966, −212), the same spot as the original setup. Pushing straight right instead (`wall_push_aim.py`) leaves Laki at about 968 with Mario past him. Then Laki abandons the stale target as soon as Mario jumps down.
- **Simple ending from that state** (`rta_shift_win.py`, `BASE=states/pra01_topright_pa160.st`). Inputs: up, right, wait 2, down 4, A + down 22, left through the drop, left T, hold up, then the final input + C-down. Clips with:
  - left 5 frames after the landing, then left for 1–2 frames, or down for 2–3 frames, before and on the C-down;
  - left 6 frames, then left for 1 frame.
  The C-down itself is still a 1-frame input.
- **Video:** `reverse_mirror_rta_clip.mp4` (`_slow`): from the top-right corner, C-down speed 116.81, Mario lands on the front side.
- **Earlier attempts:** walking left 7 frames moves the target to 550.8. But Mario then misses the rock (the walk drifts up), so the fill is on the ground. The ledge also needed new plans, and the straight top-wall push failed.

### Hammer version of the ending (`rta_hammer2.py`, `record_rta_hammer.py`)

RTA runners can't swing the stick 90° without passing through diagonals, so each 90° turn is done with the hammer: press B with the new direction already held, then keep holding it. The swing freezes Mario for 10 frames (action 18). Then he moves at full speed in the held direction with no turn frame. Releasing the stick (it snaps to neutral) needs no hammer.

- **Route** (from `states/pra01_topright_pa160.st`):
  1. Up 10, then B+right; hold right 10 frames into the corner.
  2. B+down, down 4, A + down 22.
  3. B+left; hold left through the drop, releasing during the forced drop.
  4. Left 5 frames, then B+up; hold up.
  5. Final: flick the stick from up to down (2 neutral frames, then 1 frame of down), then C-down with down held.
- **Result:** clips with the C-down on frame 137 (115.74) or 138 (117.51), so the final flick has a 2-frame window. With left 6, only frame 138 clips (116.45). Video: `reverse_mirror_rta_clip_hammer.mp4` (`_slow`).
- **Don't hammer right before the C-down** (`rta_hammer.py`). During the swing, Laki rises to Mario's height early, so he turns around about 18 units further right (x 545 instead of 527). Best result: about 115 (no clip). An up→down flick passes through neutral and needs no hammer.
- **Keep holding up while waiting.** Pushing into the wall counts as moving. Standing idle for 4+ frames before the final input also makes the spike early and weak.

### Hold-up ending (no flick) (`rta_holdup.py`, `record_rta_holdup.py`)

From `states/pra01_topright_pa160.st`:
1. Up 10, then right 10 into the corner. No hammer: Laki is idle there.
2. B+down (hammer), down 4, A + down 22.
3. B+left, then hold left; release during the forced drop (lands at x 911.9).
4. Left 5 frames, release, and stand at (889.2, −10, −101).
5. **Press up on frame 114 or 115 and hold it to the end.**
6. Mario walks up step 3 into the z −145 wall and drops off the riser into the step-2 corner (884.35, −20, −145). **C-down on the first frame after he lands, still holding up**: speed 118.17 (up on 114) or 116.24 (up on 115). Both clip.

- **Why it works:** Laki's speed is capped while he's below Mario. Mario landing on step 2 (y −20) lifts the cap right as Laki turns around near (528, −20). Mario was still on step 3, further from the rock, when Laki reached his stale target, so Laki's next history point is far away.
- **Windows:** the up press has 2 frames. The C-down is 1 frame but has a visual cue (Mario landing on step 2), always 14 frames after the up press. No other left count (3, 4, 6) clips this way.
- **Video:** `reverse_mirror_rta_clip_holdup.mp4` (`_slow`).

### One-run hold-up ending (`rta_holdup2.py`, `record_rta_holdup2.py`)

From `states/pra01_topright_pa160.st`:
1. Up 10, right 10 into the corner.
2. B+down (hammer), down 4, A + down N.
3. B+left, then hold left: off the top step onto step 3 and keep running.
4. Press B with up held; the hammer stops Mario. Hold up to the end.
5. C-down (up still held) on the frame after Mario lands on step 2.

- **Clips:**
  - N = 31: B+up on frame 97 (Mario at x 889.16), C-down on frame 132, speed 117.13.
  - N = 32: B+up on frame 98, C-down on frame 132, speed 116.20.
  - No other N from 16 to 45 clips.
- **Windows:** the A + down length has 2 frames. The stopping hammer has 1 frame: it must catch Mario at x 889.16, the 5th frame after he lands on step 3. The C-down keeps its visual cue (Mario landing on step 2).
- **Without the corner hammer** (`HC=0`: release 2 instead): N = 31 or 32 also clip (115.82 and 116.93).
- **Video:** `reverse_mirror_rta_clip_holdup2.mp4` (`_slow`), N = 31.

### Full setup video and input windows

- **Full run** (`record_full_setup.py OUT pa160b`; it reads `states/arc_pa160b.json` and `states/ledge_pa160b.json`, which are copied to `data/`): one continuous run from `states/pra01_top_rock.st`.
  1. Walk at 160° for 10 frames, wait 60, jump left onto the rock (stick held 12 frames), wait 60.
  2. Wiggle until Laki's history is full, wait 10, hop right (stick held 8 frames), wait 21.
  3. Push arc (`arc_pa160b.json`) into the lower corner.
  4. Ledge: 3 frames up, jump at 340° holding 12 frames, then 2 frames at 340° and a jump at 340° holding 12 frames.
  5. Stop-and-go push aimed at Laki along the top wall, until Laki is at (987.0, −212.3); wait 30.
  6. Hold-up ending: A + down 31, stopping hammer, hold up, C-down.
  
  Result: C-down speed 117.33, Mario ends on the front side. The run matches the saved stage states at every step. Video: `reverse_mirror_full_setup.mp4` (`_slow`).
- **Rebuilt arc:** `pipeline_left2.sh` re-runs the arc search, ledge and top-wall push from `states/pra01_rockjump_pa160.st` and keeps the chosen arc and ledge plan on disk. It was needed because the first `pa160` arc was lost with `/dev/shm`. The rebuilt arc gives the same top-right position, and the ending clips with A + down 31 (117.33) or 32 (116.62).
- **Input windows of the ending** (`rta_tol.py`, one input varied at a time):

  | Input | Window |
  |---|---|
  | Right hold into the corner | free (6+ frames) |
  | Down after the corner hammer | free (3+ frames) |
  | A hold | free (6+ frames) |
  | A + down length, ended by B+left | **2 frames** (31 or 32) |
  | Stopping B+up | **1 frame**: the 4th frame after the step-3 landing (x 889.16) |
  | C-down | **1 frame**: 3rd frame after the step-2 landing with A + down 31; the frame after the landing with 32 |

### Fast setup (no standing around, longer pushes)

- **Rock part** (`fast_fill.py`, `fast_setup.py`): 61 frames, was 210. Walk at 160° for 10 frames, 1 neutral frame, jump left (stick 12 frames), wiggle until Laki's history is full, 1 neutral frame, hop right (stick 8 frames). Result is identical: frozen target (555.4, −13), same Mario and Laki positions. The two 1-frame gaps are the only waits that are needed.
- **Arc** (`rev_aim_explore_fast.py`): pushes hold the stick 1–8 frames with stops of 1–4, and the search keeps the arc with the fewest frames. Corner arcs take 146–163 frames; the old arc took 217. Chosen arc: `data/arc_fast.json`.
- **Ledge:** 3 frames up, jump at 0° holding 12 frames, then 2 frames at 340° and a jump at 340° holding 16 frames.
- **Top wall** (`fast_wall.py`): aimed 10° off, 2 frames of stick then 1 neutral frame: 75 frames, with no wait afterwards (`data/wall_fast.json`). The old push used 1 frame of stick and 2 neutral, plus a 30-frame wait.
- **Ending:** unchanged. A + down 31 → 117.32, 32 → 116.34; both clip.
- **Whole run** (`record_fast_setup.py OUT fast`): 530 frames from `pra01_top_rock.st` to the end of the mount (was 850). Video: `reverse_mirror_fast_setup.mp4` (`_slow`).

### Where Laki's frozen target must be (`target_threshold.py`, `figures/laki_target_cutoff.png`)

From the fast top-right state, the stale target and the history points between it and the rock (x < 570) were shifted right in RAM. The full hold-up ending search (A + down 29–34, every stopping-hammer frame, every C-down frame) was run for each shift:

| Frozen target x | Result |
|---|---|
| 555.4 (the real setup) | clips, 117.28 (2 ways) |
| 557.4 – 558.9 | clips, 116.4 – 116.3 (1 way) |
| 559.4 and right | no clip |

So the frozen target must be **left of x ≈ 559**. The old setup (564.5) is 5.5 units on the wrong side. The walk-left setup (555.4) is 3.5 units inside. Walking left only 3 frames gave 559.9, just outside. The figure is a game screenshot with Laki placed at the targets (the faint figures are the mirror's reflections).

### Running left along the top wall (`rta_topleft.py`): doesn't work

The idea: from the very top-right corner, run left along the top wall, jump over the stair railing holding down, then walk back up into the corner.
- **Laki leaves early.** He leaves idle as soon as Mario is about 58 units away along the top wall (x ≈ 928). Mario is at Laki's height there, so Laki's speed isn't capped at 6: he flies at about 30 and his frozen-target trip is ruined. Best speed over 36 combinations (left 20–23, run-up 3–6, jump hold 8–16): about 5.
- **The jump itself:** from a standstill Mario can't clear the railing (a wall at z −181). With a 3–6 frame run-up he clears it and lands on step 3 (x ≥ 891.5) or step 2 (x ≤ 887).

### Frozen target further left: walk past the rock (`fill_left_search.py`, `fast_setup.rock_part2`)

- **Inputs:** walk straight left 12–14 frames, past the rock. Wait 10–20 frames (a 12-frame walk needs 15+), so Laki follows further left. Jump holding down 8–10 frames onto the rock top (520.4, −36, −13). Then the usual wiggle and hop.
- **Result:** frozen target (549.6, −15.9), against 555.4 for the angled walk. That's 9.4 units inside the 559 cutoff. Cardinal inputs only.
  - The best target with Mario jumping onto the rock directly was 554.3.
  - Walking past the rock and jumping right or up doesn't reach the rock top; only a downward jump does.
- **Full setup** (`pipeline_fast.sh v2`; arc and wall inputs in `data/arc_v2.json` and `data/wall_v2.json`): the ending clips with A + down 32 (118.22) or 33 (118.01).
- **The ending windows are unchanged.** A + down: 2 frames. Stopping hammer: 1 frame. C-down: 1 frame, 4 frames after the step-2 landing with A + down 32 (2 frames after with 33).
  - The extra speed doesn't help the hammer. One frame late (x 884.6) lands Mario at (880.78, −140.08). There Laki's spike doesn't line up with any C-down frame: best 6, not a near miss.
  - These windows are set by timing (Mario's slide has to meet Laki's turnaround), not by the speed margin.

### Wider ending search from the top-right corner (`rta_wide.py`, `run_wide.sh`, `wide_report.py`)

From `states/pra01_topright_v2.st`, cardinal stick, A and hammer only:
- up, right into the corner;
- optionally hammer into left and go left 0–9 frames (Laki stays idle that close);
- hammer into down, down for D0 frames, A + down for N frames;
- then one of two tails.

For every run, the C-down was tried at each frame after Mario's step-2 landing.

- **Hammer stop** (B+left, run onto step 3, B+up on the K-th frame after the step-3 landing, hold up), 1,960 runs:
  - Clips with no left-first, or with 1–9 frames of left first (mostly A + down 32 or 36).
  - The stop is always K = 4 (x 889.16), a 1-frame input. No variant widens anything.
- **Release and wait** (release, hold left through the forced drop, release during it, left T frames, release, stand U frames, then hold up), 19,800 runs:
  - **A + down is nearly free:** 21–27 frames with T = 5, or 29–40 with T = 4 (28 fails). Every one stops Mario at x 889.16.
  - **Up press: a 4-frame window** for every N. Each extra frame of A + down moves the window 2 frames earlier:

    | A + down | Stand before up |
    |---|---|
    | 33 | 11–14 |
    | 37 | 3–6 |
    | 38 | 1–4 |
    | 39 | 0–2 |

    With about 38 frames of A + down, pressing up 2–3 frames after letting go of left works for 37, 38 and 39.
  - **C-down:** always frame 136 of the ending (counted from the top-right state), i.e. Laki's turnaround at the rock. 1 frame.
  - **Still exact:** the left count after the step-3 landing (4 or 5 frames, 1 frame) and the C-down.
- **Video:** `reverse_mirror_v2_release_wait.mp4` (`_slow`): full v2 setup with this ending (A + down 38, left 4, release, up 2 frames later). C-down speed 118.18.

## pra_03 (save block + red X room): Lakilester clip to the lower room?

- **State:** `make_state_pra.py` patches the nok_14 exit to `pra_03` (entry 0 = back-left door, 1 = right door) with Lakilester as the partner.
- **Room layout (collision):**
  - Upper room: x −250 to 250, z −150 to 0, floor y 0.
  - Under the right half (x 0–250) is a hidden lower room: floor y −200, ceiling y −50, its own right door alcove (x 250–300) and back door (x 100–150).
  - The right half of the upper floor is a 50-thick slab (collider 23) with a hole at x 100–150, z −100 to −50. The red X floor tile (collider 22) fills that hole.
- **Forced-speed mounts** (`pra03_force_map.py`; `data/pra03_force_map.jsonl`): Mario placed every 20 units over the whole floor; C-down with Laki's speed forced to 40–260 (2,100 runs) and 400–2,000 (455 runs); then ride, dismount, wait.
  - **Every run ends inside the upper room on the floor (y 0).** The four room walls stop each mount step. Example: from (237, −20) at speed 260, Mario stops at the back, right and front walls in turn, then the last step carries him to x −28.
  - The pra_01 clip goes through the mirror. Nothing in this room lets a mount step through.
- **The lower room is directly under the red X**, inside the upper room's own walls. A sideways clip can't drop into it: leaving through any wall puts Mario over empty space, not over the lower room.
- **From on top of the save block** (`BLOCK=1 Y0=85 pra03_force_map.py`; `data/pra03_block_force.jsonl`):
  - The block top is height 85, x −215 to −185, z −90 to −60.
  - 585 mounts started on top of it (5-unit grid, speeds 20–2,000).
  - All of them end inside the room: back on the block, or on the floor near the front wall (z ≈ −20). The walls reach height 150 (the ceiling), so starting 85 up doesn't get a mount step over them.
- **Jumping off the save block** (`pra03_block_jump.py`; `data/pra03_block_jump.jsonl`):
  - Full jumps in 8 directions from 5 spots on the block top peak at height 113.2, 37 short of the walls and ceiling (150).
  - C-down was also tried on every frame of each jump (frames 1–23) with Laki's speed forced to 60–2,000. Mounts only happen once Mario is back on the block or the floor.
  - No run ends outside the room.
- **Dense wall sweep** (`DENSE=1 RIDE=25 pra03_force_map.py`; `data/pra03_dense_force.jsonl.gz`):
  - Every spot within 30 units of a wall on a 5-unit grid; Laki's speed 20–300 in steps of 5. That's 79,344 mounts, dense enough to catch a narrow speed window like pra_01's.
  - None ends outside the room or below the floor.
- **Extreme speeds** (`pra03_probe.py`): 3,000 to 10,000,000 from 7 spots (all four corners, the front and back walls, the middle). Every one ends at (−232, 12, −20). The mount's steps go back, right, front, left; each slides until a wall stops it, so fast mounts pile into the front-left corner instead of passing through.
- **Figure** `figures/pra03_clip_speed_map.png` (`pra03_paths.py`):
  - Top: the "speed needed to clip out" map. It's one colour, because no speed works anywhere on the floor.
  - Bottom: where a mount from (100, −75) ends at speeds 60, 150, 300 and 2,000.

### pra_02 back side again: push search and natural speeds (`pra02_*.py`, `make_state_pra02_mid.py`)

- **What clips from the right side** (`pra02_strip_window.py`, `pra02_strip_fine.py`, forced speeds):
  - Strip x 979.5–981.5 at z −13 to −68: needs 170, and every speed up to 400 still clips (no upper limit).
  - Against the right wall (x 987) at any z from −15 to −205: needs 220. That would be an easy anchor (just hold right).
  - x 970–987 everywhere: needs 230.
- **Push** (`rev_aim_explore_fast.py` with `MAPID=1`, aimed stop-and-go with holds of 1–8 frames, 30 minutes each):
  - From the far-left back-wall fill (`pra02_back_left.st`, frozen target (46.5, −196)): Laki gets no further than x 216, pinned on the back wall at the left pillar (x 234–266).
  - From a far-left mid-depth fill (`make_state_pra02_mid.py`, target (49, −96)): every push drifts Laki toward the back wall, and the left pillar stops him at x 216 again. In open floor he only reaches x 85–117.
  - So the only usable push is the known one along the back wall between the pillars, ending at the right pillar (x ≈ 722), with the frozen target near the left pillar (≈ 312).
- **Laki's return on flat floor** (`pra02_whatif.py`, logs): his height follows Mario's, so he is never "below" Mario and never capped at 6, even with Mario on the 15-high block. He crosses the room at 70–140 per frame and turns around about 6–10 frames after leaving idle. Mario can't get from the push end to x ≈ 980 that fast.
- **Ending search** (`pra02_end_eval.py`: hold one direction for 0–32 frames, then a second to the end, C-down on every frame), with Laki placed in RAM idle at the push end (722, −212) and Mario at (703, −212):
  - Frozen target at the left pillar (reachable): best speed **102**, no clip.
  - Frozen target at the far left (49; no push can get Laki from there to the right pillar): best **193.6** at (767, −156), where 240 is needed. No clip.
- **Conclusion:** with Lakilester pushes, pra_02's back side can't reach the speeds its clip spots need where Mario can actually be.

## Lakilester "stuck and drifting" glitch: why it happens

Sometimes Laki stops next to Mario but never settles: his speed sits around 1.3–2, and his position jitters or creeps
back and forth forever. The cause is in `partner_flying_follow_player` (partners.c in the decomp).

**How the follow code works.** Mario's positions go into a 40-entry ring (`gPlayerMoveHistory`, write index `idx` at
0x8010D178). Laki chases the entry at `ptr` (0x8010D17C).

In follow state 0, each frame Laki flies toward `hist[ptr]` at about 0.25·distance. When he gets within `moveSpeed`
of that entry:
- if `ptr == idx`, his speed is set to 0 and he **stays in state 0**. The tether check is skipped here.
- otherwise, if Mario is within the tether distance, he goes idle (state 5).
- otherwise `ptr++`.

**The stuck state.** The glitch is state 0 with a target entry lying where Mario is standing. Usually that entry is
`ptr == idx`, which is Mario's own spot. Laki can never get within `moveSpeed` (3) of it, because every frame
`partner_do_player_collision` pushes him 1 unit away from Mario plus 2 units along the camera yaw.

So he never reaches the entry and never gets to the tether check. The pull toward the target and the push away balance
5–8 units from Mario. That balance point slides slowly as the two forces trade off frame by frame, which is the drift.
Only a new history entry gets him out, meaning Mario has to move.

**Natural trigger (reproduced, `laki_ptr0.py`).** It needs a full ring followed by an exactly-timed stop:
1. Laki idles with `ptr != 0`.
2. Mario keeps moving inside the tether radius until the ring is full (`idx == ptr - 1`). Recording then stops. This
   is the `D_8010CFBC != idx + 1` check in `partner_flying_update_player_tracking`.
3. Mario walks away and **stops just as he leaves the tether radius**. In pra_03 that is walking left 18–22 frames
   after the wiggle.
4. In state 5, the skip loop discards every entry pointing away from Mario. All the stale entries do, so `ptr` runs
   all the way around the ring to `idx`.
5. That `ptr++` re-enables recording. The ring stores exactly one new entry, Mario's standing spot, because he is no
   longer moving.
6. Laki steps onto that entry, and it is `ptr == idx` → stuck.

Results:

| Run | End state | Laki's movement |
|---|---|---|
| A = 19 | `ptr == idx == 39` | z oscillates between -102.2 and -104.6 over 3600 frames |
| A = 21 | ptr one behind (target is the entry 9 units short of Mario) | frozen in place with speed 1.72 |
| Walking 1–2 frames longer or shorter, or runs where Laki idled with ptr = 0 (K = 37) | normal idle | — |

At A = 21, Laki's target sits inside Mario's push zone, so the same balance happens without `ptr == idx`.

The rare timing explains why the glitch is rare.

`laki_stuck.py` builds the same state directly. It teleports Laki so that `ptr == idx` while Mario stands still, and logs
frame by frame.

`laki_ptr0.py STATE K WIG A [STAND]` runs the natural trigger:
- walks right K frames,
- wiggles WIG frames,
- walks left A frames,
- then stands STAND frames.

For example, `laki_ptr0.py states/pra03_e0.st 36 200 19 3600`.

### Videos, the "flying through the front wall" moment, and whether the glitch is useful

`laki_stuck_glitch.mp4` shows the natural trigger above (A = 19), followed by the A = 24 control.
`laki_stuck_then_move.mp4` shows the glitch, then Mario walking left, up, right and down.
- Laki follows again on the first frame Mario moves, because moving saves a new history entry.
- Made with `record_laki_stuck.py` (SHOT=1, rice video plugin) and `make_stuck_video.py`.

**The front wall.** In the `laki_stuck.py` teleport test, Laki flew through pra_03's front wall. This was a teleport
artifact, not part of the glitch:
- The front wall is a one-sided collision plane at z = 0, facing into the room (normal -z).
- I had placed Laki outside it at z = +30, so he crossed it from the back side.
- Partner wall collision (`npc_do_world_collision`) is five radius-length probes from the current position: yaw,
  yaw ±45 and yaw+180 ±45. A one-sided plane only blocks from its front.

**Can the stuck state be used for speed?** No. `laki_stuck_use.py` runs each action below from the stuck state and
from the normal-idle control, and logs 90 frames.

| Action | Peak Laki speed | After the action |
|---|---|---|
| Pause / C-left menu / C-right menu / hammer | 2.04 | Still stuck, same jitter |
| Jump / spin jump | 4.00 | Unstuck (Mario's y changes, so a new entry is saved); Laki idles |
| Walk any direction / long walk | 4.4–4.55 | Normal follow, the same as the control |
| C-down | 4.00 | Normal mount, the same as the control |

Why it can't work:
- `moveSpeed` is reset to 3 at the start of every follow-state-0 frame. It only grows from the current distances
  (0.25 × Mario distance once that is ≥ 50, then the target terms), so nothing builds up while Laki is stuck.
- The stuck state needs his target inside Mario's collision push zone, which means he is always within about 15 units
  of Mario. He cannot be stuck far away.
- Laki's update doesn't run while the game is paused or in a menu, and any Mario movement ends the state.

The far-away version of the idea, Laki parked on a stale target while Mario moves away, is what the reverse mirror
setup already uses.

## Lakilester ignores Mario after an out-of-bounds fall (the "other" stuck glitch)

`laki_oob_stale_target.mp4` shows the whole sequence in mac_01 (Toad Town plaza with Rowf's shop): Laki stops following
Mario and flies off out of bounds for about 200 frames, then comes back with a large speed spike.

**What happens:**
1. **Mario falls out of bounds.** For this test he was placed off the map with a RAM write. Every frame of the fall
   saves a new history entry. Laki idles or lags behind, so the 40-entry ring fills up and recording stops.
2. **The respawn doesn't clear the history.** `update_player` (77480.c) teleports Mario to `lastGoodPos` once
   `timeInAir > 100` (or y < −2000), but it leaves Laki's history ring untouched. Laki's pointer still points at the
   fall entries, which can be 500–1000 units away and deep below the floor.
3. **Laki chases the stale entries.** He follows those entries (follow state 0) and ignores Mario. Because his target
   is below Mario, his speed is capped at 6, so he crawls away for 100–210 frames while Mario walks around.
4. **Speed spike on the way back.** Once Laki reaches the stale entries, recording restarts and his next target is
   Mario's current spot. He is far from Mario and back above him, so the normal ¼·distance + target/16 rule gives a
   huge one-frame spike.

**Results** from `laki_oob_search.py`: random out-of-bounds points in mac_01, random air steering, then random walking.
Six hits:

| Seed | Laki > 100 from Mario after the respawn | Peak Laki speed |
|---|---|---|
| 9 | 105 frames | 162.5 |
| 100024 | 212 frames | **331.8** (the video) |
| 100028 | 104 frames | 223.4 |
| 200027 | 165 frames | 183.5 |
| 300060 | 99 frames | 170.4 |
| 300027 | 139 frames | 6.3 (no spike in the 600 frames run) |

This is the same stale-target mechanism the reverse mirror setup uses (the speed comes from Laki turning around far
away), but the fall makes the stale target far more distant than any push can. In this search the peaks reached
**332**. For comparison, the pra_01 clip needs about 116.

Scripts and data:
- `laki_oob_search.py STATE COLLISION.json SEED0 NRUNS OUT.jsonl [F]` runs the search. With `REPLAY=1 EVERY=k` it
  prints one seed frame by frame.
- `record_laki_oob.py` (SHOT=1) and `make_oob_video.py` make the video.
- `laki_oob.py` is the single-fall logger.
- `data/mac01_collision.json` comes from `dump_collision_mac01.py`; `make_state_pra.py` now takes `PRA_AREA`, so
  `PRA_MAP=mac_01 PRA_AREA=1` builds the Toad Town start state.
- `data/laki_oob_mac01.jsonl` holds the search hits.

**Ruled out along the way:**
- **Random walking with no fall** (`laki_stuck_search.py`, about 1,500 runs in each of pra_01, pra_02 and pra_03)
  never froze Laki.
- **Corners** (`laki_corner_pin.py`): a diagonal push into a 90° corner still sets the "colliding forward" flag, so
  Laki hops out and goes back to Mario.
- **Pinned against walls** (`laki_pin_scan.py`, pra_01, 3,538 points × 8 directions; `data/laki_pin_scan_pra01.jsonl`):
  Laki can freeze in follow state 0 against a wall, with his pointer stuck. This only happens when his target is
  behind a wall, such as beyond the mirror at z > 0 or behind the palace wall.
- **The hidden-panel flag** that skips the follow code only lasts while a panel is flipping.

## "Early Laki" (LZS) movement: Lakilester with his follow AI switched off

In the user's clip (Flower Fields, after the early-Laki LZS), Lakilester hangs around one spot instead of following.
He only moves when Mario walks into him, then sits still again. On C-down he still flies over and Mario rides him.

This matches follow state 50 (`wPartnerFollowState` = 50, JP RAM 0x8010D188 upper halfword), which means partner AI
is off. `laki_ai_off_reference.mp4` (made with `record_laki_ai_off.py`, mac_01) reproduces it by setting the state
directly:
- In state 50, `partner_flying_follow_player` does nothing.
- `partner_flying_update_motion` still runs every frame. Its player-collision push (1 unit away from Mario plus 2
  along the camera yaw) and height adjustment are the only things that move him.
- The ride ability doesn't depend on this state, so C-down still works.

**How a recruitment leaves him in state 50.** flo_13's Lakilester scene turns the NPC into the partner with
`ChangeNpcToPartner` → `func_800EB2A4` → `PARTNER_CMD_INSTA_TAKE_OUT`:
- That command sets `D_8010CFC4` = 2 (JP 0x8010D184).
- `partner_flying_enable` then puts Laki in state 50.
- Only the script's later `EnablePartnerAI` returns him to state 0.

The same goes for any cutscene's `DisablePartnerAI(0)` (state 50) or `DisablePartnerAI(1)` (state 40, which also
forces the idle animation).

If a skip makes Laki the partner, or interrupts a scene, before `EnablePartnerAI` runs, his AI stays off in that room.

**A room change fixes it.** `laki_ai_off.py` shows this: map loading always sends `PARTNER_CMD_RESET`. In the JP
version that sets `D_8010CFC4` to 1, so partner init goes back to state 0. Even with `D_8010CFC4` forced to 2, the
next room is normal.

The exact early-Laki route still needs testing in the emulator.

### Early Laki: skewed entry into flo_08 (work in progress)

**How the skip works.** Early Laki is an out-of-bounds LZS in the Flower Fields hub (flo_00). Its northwest exit leads
to flo_08 entry 0. On the way in, `UseEntryHeading` places Mario at the entry point plus 0.3 × `gGameStatus.exitTangent`
sideways (JP: game status + 0x94). `EnterWalk` then teleports Laki onto Mario and clears his history.

**Reproducing the skew.** `make_state_skew.py` forces `exitTangent` during the transition. `skew_sweep.sh` and
`skew_probe.py` then classify Laki's behavior in flo_08. Two regimes appear:

| Skew | What happens |
|---|---|
| 0 to 900 | Normal following |
| ≥ 950, or ≤ −400 | Mario enters out of bounds and falls, then respawns at the entrance. Laki ends up "glued" to Mario (see below). |

**The glued state:**
- During the fall Mario's y goes as high as +15,880, and those positions fill the history ring.
- After the respawn, the ring is full and Laki's target is one of those entries.
- Each frame he rises 1/8 of the way toward that height. That is more than 1,000 units, so `partner_flying_update_motion`
  snaps him back to Mario's position.
- The ring therefore stays full, and Laki sits on Mario at floor height for as long as Mario stays in the room.
  `record_skew.py` records this state.

**This doesn't match the user's clip yet.** Tracking Laki and the star piece in the clip (`video_track_ncc.py`) shows:
- Laki's position relative to the star piece varies with the camera pan, which fits a fixed depth (parallax slope about
  0.45–0.49).
- On top of that, Laki gains a steadily growing offset to the right: about 0, +31, +90 and +119 px at frames 0–60,
  100–120, 170–200 and 240.
- He also sinks lower on screen (template y 252 → 312).

So in the clip Laki really is drifting in the world, slowly and steadily, and the cause isn't identified yet.

### Early Laki drift: SOLVED — Laki stuck in the hop state

The user's clip, in which Laki slowly drifts in one direction and ignores Mario, is follow state 2 (the hop) that can
never end.

**The engine mechanism (partners.c):**
1. **A hop starts.** While following (state 0), Laki flies into something and gets the "colliding forward" flag.
   State 1 sets up a hop toward the next history entry and records its landing height, `moveToPos.y` = Laki's current
   height. Then state 2 runs the hop every frame: `jumpVel -= jumpScale`, `y += jumpVel`, `npc_move_heading(moveSpeed,
   yaw)`. It lands, back to state 0, once `jumpVel <= 0` and `y < moveToPos.y`.
2. **The snap zeroes the hop's gravity.** In `partner_flying_update_motion`, if Laki is more than 1,000 units above or
   below Mario, he is teleported onto Mario and `jumpVel = jumpScale = 0`, but the follow state is not reset.
3. **The hop can't end.** With no gravity, Laki can never get back under `moveToPos.y`, which is the height where the
   hop started (deep out of bounds). So every frame he moves `moveSpeed` along the hop's yaw, and the height
   correction in `partner_flying_update_motion` keeps him near Mario's height.
   - `moveSpeed` = horizontal hop distance / duration. When the hop target was far above or below him, the duration
     is long and the speed tiny: 0.31–0.34 units per frame in the natural cases. That is the slow drift.

**Natural trigger** (`laki_oob_search.py` with `STUCKHOP=1`, flo_08; hits in `data/laki_stuck_hop_flo08.jsonl`, seeds
39 and 100036):
- Mario falls out of bounds in flo_08, the same thing a skewed early-Laki entry does. Laki dives after him and
  bumps something below the map, which starts a hop.
- During the hop, Mario's height runs away. Out of bounds it drops to about −1,100, then climbs to +17,900. That
  passes the 1,000-unit limit.
- After Mario's respawn (timeInAir > 100 → lastGoodPos), Laki stays in the hop and drifts at 0.34 units per frame
  for the rest of the run, about 230 units over 800 frames, wherever Mario walks.
- Video: `laki_stuck_hop_flo08.mp4`. The same state set by RAM (`laki_hop_stuck.py`): `laki_stuck_hop_ram.mp4`.

**What ends it** (seed 39 state, frame 300):
- **C-down to mount, then B to dismount:** Laki goes back to idle (state 5).
- **Jumping:** doesn't clear it (he keeps drifting).
- **A room change:** not confirmed here, but map loads always reset the follow state.

**How to cause it on purpose:** with Laki out, have him start a hop (fly into a wall or geometry while following)
while Mario is, or is about to be, more than 1,000 units above or below him. The easiest way is an out-of-bounds
fall: Laki follows Mario down, bumps geometry under the map, and Mario's out-of-bounds height then runs away.

### Can the stuck hop or the glued state give a speed boost?

**The stuck hop: no.** Its speed is the hop's own `moveSpeed`, horizontal hop distance / duration. The distance is
capped at 50 and the duration is at least 10, so it is at most 5. In the natural cases it is 0.34.

**The glued state (the other result of an out-of-bounds fall): yes, and with no timing.** While glued, Laki is snapped
onto Mario every frame and his history target is a stale out-of-bounds entry. His speed is recomputed every frame as
**3 + dT/16**, where dT is the horizontal distance from Mario to that stale entry.

`glue_speed.py` (flo_08, skew-3000 entry state) checks this:
- **The formula matches exactly:** speed 21.81 at dT 301, 24.31 at dT 343, and 35.21 at dT 515.
- **The push uses it:** a C-down at 35.21 moved Mario 37.2 units during the mount, toward the stale entry.

Because the speed is the same on every frame, the C-down has no timing window. For the pra_01 clip (115.75), dT would
need to be about 1,800. That means an out-of-bounds fall in pra_01 itself (room changes reset it), whose fall column
is about 1,800 units behind the C-down spot in the direction of the push. I haven't found an out-of-bounds fall in
pra_01 yet.

## Bowser's Castle jail (kpa_17): Laki mount "teleport" can't escape

**The room.**
- **The cell:** walls at x 750–1200, z −650 to −350.
- **The doorway** on the east wall (x 1200, z −600 to −550) is filled by rubble: face collider 16, block collider 17.
  Only the bomb trigger at (1186, 30, −562) disables it.
- **The exit floor** (collider 14, x 1200–1280) is right behind the rubble.
- **The wall above the doorway**, from y 93 up to y 210, is collider 0.
- Make the state with `PRA_MAP=kpa_17 PRA_AREA=22 PRA_ENTRY=1 make_state_pra.py`. Entry 1 puts Mario inside the cell
  next to the rubble, in control; entry 0 is the fall-in cutscene.

**How the mount moves Mario** (`RIDE_STATE_MOUNT_1`, lakilester.c). The mount target starts at Mario's position and is
moved by Laki's `moveSpeed` four times: yaw 0 (−z), 90 (+x), 180 (+z), 270 (−x). Each move goes through
`npc_test_move_simple_with_slipping`, which is a single horizontal ray at Mario's y + 10.01 and stops at the first wall
it hits. Laki flies to the final point and Mario rides there. So the direction Laki approaches from doesn't matter.
The only way through a wall is for one of the four rays to pass it.

**Results:**
- `kpa17_mount_grid.py` (RAM brute force): Mario anywhere in the east part of the cell (x 1100–1188, z −640 to −510,
  y 30–130, since the mount also works in mid-air), with Laki speeds of 10–400. **54,648 mounts, none past x 1200 or
  onto the exit floor.** Fast mounts only throw Mario west, because the +x ray is blocked and the −x ray isn't.
- Ray scan from the collision data: the +x ray at every height y 30–200 and every z from −640 to −500 (1-unit steps,
  23,800 rays) hits collider 0 or the rubble face (16). **No gap.** The doorway walls are one-sided facing into the
  cell, so even a point placed beyond them would be carried back by the final −x move.
- `kpa17_push_test.py`: the same with Mario standing in the doorway. The end point is always 1187 − speed (west).

## Chapter 8 flood room (kpa_133): Laki clip to the key, no result

- **Goal:** the key ledge (collider 6, y 215) at about (−350, 215, −50), from the left room.
- **Water levels:** water down (`kpa133w0`) and water level 1 with Mario under the surface (`kpa133w1u`, surface
  collider 38 at y 100). Level 2 is skipped because it doesn't happen in a glitched run.
- **Collision:** `dump_collision_kpa133_w{0,1,2}.py` → `data/kpa133_w*_collision.json`.
- **Search:**
  - `kpa133_mount_grid.py`: RAM mounts over the room. 92,430 mounts, none reach the ledge or leave the room.
  - `explore_clip.py` with C-down in the button set. A hit is y ≥ 100 or z < −100.5.
- **Results:**

| state | attempts | clips |
|---|---|---|
| water down | 106,681 | 0 |
| water level 1, under the surface | 83,690 | 0 |

## Outside the castle (kpa_62): dismount → hold down → remount clip into the tower

**The room.**
- **The tower** (collider 1, top y 160) stands beside the Deep Focus platform.
- **The y-60 platform** (collider 20) is below and left of the tower.
- **The ledge below it** (collider 23, y 50) wraps around the tower's south-west side.
- Figure: `figures/kpa62_map.png`. The magenta box is the clip band.

**What the clip is.** The mount moves Mario's target point four times by Laki's `moveSpeed` S: −z, +x, +z, −x. Each move
is `npc_test_move_simple_with_slipping`, which slides along walls. From the ledge in front of the tower's south-west
face, the slides leave the target inside the tower (`kpa62_mount_map.py`, 105,000 RAM mounts in
`data/kpa62_mount_map.jsonl.gz`). The target is inside when:
- x is between about −381 and −376.75 (the band is narrower at its edges, e.g. −379 to −376.75 needs S 18–32);
- z is anywhere from about −4 to 24, plus a second strip along z ≈ 21–25 for x −392 to −377;
- S is about 16–36, depending on x.

On top of that, Laki has to fly to the target in 12 frames. If he starts too far west, the tower's west face stops
him and Mario lands outside. So the full run has to be simulated, and the map only says where to look.

**Where the big S comes from.** After a dismount, Laki runs follow state 15 for 16 frames. He moves to a point
beside where Mario landed, then `partner_clear_player_tracking` fills Mario's move history with Laki's own position.
- On the next frame, follow state 0 sets S = 0.25 × (distance Laki→Mario).
- Each frame after that, Laki moves S closer, so S drops by about 25% per frame.
- S is frozen on the C-down frame.

So the C-down has to land on the frame right after Laki's return ends. **That is frame 34 after the dismount B,
whatever else Mario does.** Stick input during the dismount hop (frames 1–14) is ignored, which is why holding down
from frame 1, 4, 7 or 11 all give the same C-down frame. If Mario stands still, Laki does not freeze: Mario's position
is written to the cleared history, and Laki flies to him.

**Working input sequence** (`kpa62_trace.py states/kpa62_e1.st 90 6 3 30`):
1. From (−460, 60, −60), walk at stick angle 90 for 6 frames, then wait 6 frames. Mario is at (−440.7, −40.7).
2. Press C-down and ride idle for 40 frames.
3. Press B, then hold down.
4. Press C-down on frame 34 after the B. Mario is at (−380.6, 50, 19.3) and Laki at S = 20.5.
5. Mario lands at (−381.7, 60, −29.7), inside the tower.

**Why there's no easy RTA setup yet:**
- **The C-down is frame-perfect:** frame 34 after B. A spin dash after landing (Z, speed 8 for about 13 frames) gets
  Mario about 106 units from Laki, so S is 26.6 then 20.0 then 15.0. The S part could then cover 2 frames, but no
  spin path tested (`kpa62_spin.py`, 1,368 programs) ended inside.
- **The spot is very sensitive:** `kpa62_tol.py` around the working walk start found only x −440.75 to −440.6
  (0.15 units), with z −45.7 to −39.7. Under RTA-like conditions (Laki idle when mounting, so the first mount doesn't
  shift Mario), no spot in a 6×6 area around the working dismount spot works. Laki's motion before the first mount
  matters too.
- **Searches with notch inputs from wall- or corner-fixed dismount spots found no repeatable setup:**

| script | what it tried | hits |
|---|---|---|
| `kpa62_rta.py`, `kpa62_rta3.py` | rides into corners, then one or two notch legs | 0 |
| `kpa62_rta4.py` | dismount timing with Z/A presses | 0 |
| `kpa62_rta5.py` | two-notch programs from 41 dismount spots | one, 1-frame window: ride stick 45 for 20 frames, B, hold down-left 19 frames then down, C-down on frame 34 |
| `kpa62_wallscan.py` | 562 wall-pushed spots × 8 notches × C-down frames 32–36 | 0 |

- **One mechanic that could help:** holding the right notch against the tower's south-west face makes Mario creep
  toward its corner at about 0.18 units per frame. That runs straight through the x band (test: from (−395, 0) he
  reaches (−379.55, −0.24) after 60 frames). It fixes the position part, but Laki's speed still has to be right on
  frame 34.

### Correction: Laki was stuck in the tower in the searches above

The searches above teleported Mario onto the platform from the room-entry savestate. Laki then flew from the entry
(x 276), hit the tower and stayed in follow state 1 with moveSpeed ≈ 29 at (−377, 102, −88), forever. That never
happens in a real run, so the "no RTA setup" results above are not valid. `kpa62_place.py` now moves Laki with Mario,
fills the move history with Laki's position and resets the follow state. Laki then settles beside Mario (state 5,
speed 0), like after following him there.

### The line (matches the in-game position near Deep Focus)

**Screen to world.** In this room's camera:
- screen up-right / down-left = world ∓z;
- holding down = world (+x, +z);
- the down-left notch = pure +z;
- the up-left notch = pure −x;
- the down-right notch = pure +x.

**Results with Laki settled** (`kpa62_line.py`). The sequence is mount, ride idle (20–80 frames all work), B, hold
down, C-down on frame 34 after the B. Mario's standing spot before mounting must be on a north–south line:

| z | working x | width |
|---|---|---|
| −60 | −440.68 … −440.52 | 0.16 |
| −50 | −440.78 … −440.58 | 0.20 |
| −40 | −440.80 … −440.58 | 0.22 |

- Nothing works for z < −60 or z > −40.
- A second, thinner line at x ≈ −445.1 works with C-down on frame 35.
- The C-down frame is exact: 33 and 35 fail on the main line.

### RTA setup (chain A, `kpa62_chain.py`)

**Steps:**
1. On the y-60 platform north of the line (tested from (−440, −85)), hold the **down-right notch** (world +x) into the
   tower's west face. Mario stops against it and creeps along it toward +z, by 0.095 z and 0.0045 x per frame.
   Release when he is between z −78.2 and −74.9: from the test start, any push of **74–108 frames** works (about
   35 frames of slack). Holding longer takes him round the corner of the tower, where x changes fast.
2. Hold the **up-left notch** (world −x) for exactly **3 frames**. Each frame is 4.547 units, and Mario ends at
   x ≈ −440.79 … −440.65.
3. Hold the **down-left notch** (world +z) for **6–7 frames**, so Mario stands at z ≈ −50 … −45.
4. Let Laki settle (15–100 frames all work). Press C-down and ride (20–80 frames all work).
5. Press B, hold down, and press C-down **exactly 34 frames after the B**. Mario lands in the tower.

**Sensitivity** (`kpa62_chain_sens.py`):
- **The down-left walk** in step 3 must be an exact 45° diagonal. Raw (−57, −57), (−60, −60) and (−70, −70) work, but
  (−57, −58) or (−58, −57) moves x by 0.2 and fails.
- **The up-left tap** in step 2 only shifts z when slightly off-angle, which doesn't matter.
- **The timings:** the 3-frame tap and the frame-34 C-down are exact.

### Chain B (`kpa62_chain_b.py`)

1. Push the **up-left notch** into the raised platform's (c21) east face near z −58.
2. Run 9 frames on the **down-right notch**.

This avoids the diagonal walk, but only N = 8 push frames worked, because the line is thinnest near z −60.

### RTA setup with cardinal directions only

Diagonal notches vary between controllers, so RTA setups may only use up, down, left and right.

**Camera mapping:**

| stick | world direction |
|---|---|
| right | (+x, −z) |
| down | (+x, +z) |
| left | (−x, +z) |
| up | (−x, −z) |

A full-tilt cardinal moves Mario 3.215 units per axis per frame, with no acceleration or slide.

**Fixed points:**
- **The up-corner.** Holding **up** from almost anywhere on the y-60 platform ends at (−473.974, −125.650): 68 of the
  start spots in `kpa62_card_check`'s grid landed on that exact point.
- **The right-corner.** Holding **right** into the tower/castle corner is *not* reliable: it settles at more than ten
  slightly different spots depending on the approach.

**Setup** (`kpa62_card_tol.py`):
1. Hold **up** until Mario stops in the north-west corner.
2. Hold **right** for 27–33 frames or more. Any hold of 3–60 frames ends at the same spot, (−475.065, −123.767).
3. Hold **left** for **11–12 frames**. Mario runs into the raised platform's east face, which pins his x.
4. Hold **down** for **exactly 12 frames**. Mario stands at (−440.698, −58.37).
5. Wait (any time), press C-down, ride (any time), press B, hold down, and press C-down **exactly on frame 34** after
   the B.

**Two frame-exact inputs remain:** the 12-frame down hold and the frame-34 C-down. No wall touches the line, so the
last move onto it always needs an exact frame count. `kpa62_card_grid.py` checked every two-segment cardinal program
(1–40 frames each) from both corners, and `kpa62_card3.py` checked three-move programs with walks, spins, jumps and
wall holds. Every other setup they found clips on only one frame count for each of its moves.

**Video:** `kpa62_cardinal_setup.mp4` (`record_kpa62_setup.py` + `make_kpa62_video.py`).
- **Run:** a full run of the setup: up 120, right 30, left 12, down 12, mount, ride 40, B, hold down, C-down on frame
  34. Mario lands inside the tower wall at y 60 and then drops to y ≈ 10 inside it.
- **Overlay:** the current input and frame count, plus a top-down map with the tower and the clip line.
- **Speed:** the long holds and waits play at 3x; the clip is replayed at 1/3 speed.

### Setups starting on the y-35 ledge below (where a run arrives)

**Mario must face left when he mounts.** Mario's facing is set by the last left/right input. At the same spot with
Laki in the same place:
- last horizontal input left → clips;
- last horizontal input right → after the dismount Laki returns to Mario's other side and the clip fails
  (`kpa62_ledge3.py`: 132 on-line programs, all facing right, 0 clips).

Every setup below therefore ends its walks with a left input.

**Ledge fixed point.** Holding **right** on the ledge (collider 22) converges to (−518.77, 35, −18.23). It creeps
slowly, so hold it about 150 frames before the spin in route B.

**Route A** (forgiving; video `kpa62_ledge_routeA.mp4`, check `kpa62_ledge_check.py`):
1. On the ledge, hold **right**.
2. **Full jump** while holding right: any right hold of 17 or more frames works, so just keep holding. A short jump
   (A held 8) also works.
3. Hold **up** into the north-west corner of the y-60 platform (60–120 frames).
4. Hold **right** (5–30 frames all work).
5. Hold **left** for 11–12 frames.
6. Hold **down** for **exactly 12 frames**.
7. Mount, ride, press B, hold down, and press C-down **on frame 34**.

Only the 12-frame down hold and the frame-34 C-down are exact.

**Route B** (short, but every step is exact; video `kpa62_ledge_routeB.mp4`, search `kpa62_ledge4.py` found 1,034
programs):
1. On the pinned ledge spot, **spin with up held exactly 6 frames**, then a full **jump** holding right for 1–11
   frames. Mario always lands at (−495.3, −41.7). With a spin of 1–3 frames he always lands at (−493.3, −43.7), but
   from there walk lengths can't reach the line.
2. Walk **right 10, down 8, left 1** (or right 12, down 6, left 1: right + down must total 18 more than left).
3. Mount, B, hold down, and C-down on frame 34.

### Trying to remove the exact walk (no spins, cardinals only)

All of the following found nothing better than route A:

| script | what it tried | result |
|---|---|---|
| `kpa62_wallpin.py` | 532 wall-pinned standing spots × 4 directions held after the B × C-down frames 28–45 | 0 clips |
| `kpa62_ridepin.py` | 385 spots reached by riding Laki into walls (Laki's larger radius pins him differently) | 0 clips |
| `kpa62_shorttap.py` | wall-pinned spots + one or two 1–4 frame taps | only from a 10-frame hold that hadn't reached a wall yet (not repeatable) |
| `kpa62_ledgejump.py` | 29,120 single jumps from the pinned ledge spot (full or short, one or two cardinal directions in the air) | 6 landings near the line, none on it |
| `kpa62_cycles.py` | wall-pinned spots + 1–25 mount/dismount cycles | 0 spots on the line |

**Mount/dismount cycles.** Each full cycle moves Mario by exactly (−2.729, −2.725): the ride offset of 2 units
toward the camera, then the dismount, always toward −x/−z. It's repeatable and needs no timing (rides of 20 or 40
frames and waits of 25 or 40 gave the same step; a 10-frame wait didn't). But the line is not that step away from any
wall-pinned spot. From route A's left-pin spot the line is +38.6 units along +x/+z, the opposite direction to the
cycle step.

### Forgiving ledge jumps, and riding Laki at walking speed (half tilt; full tilt on Laki is banned)

**Forgiving jumps** (`kpa62_landings.py`). These start from the pinned ledge spot, and the landing doesn't change
across a range of inputs:

| inputs | landing |
|---|---|
| spin (Z, any cardinal held 1–3 frames) + jump with A held ≥ 8, right held 0–11 frames | (−493.33, −43.67) |
| spin (Z, **down** held 1 frame) + jump with A held ≥ 5, right held **29–45** frames (just keep holding right) | (−428.36, −90.91), the tower/castle corner |
| spin (Z, down held 2–3 frames) + jump with right held ≥ 28 frames | about (−427.7, −89.5) |

**Riding step sizes.**
- Half-tilt riding moves 2.123 units per axis per frame. Full-tilt riding moves 4.246.
- The first half-tilt frame from a stop turns Laki and moves him less.
- The ride's end point depends on when you start riding: in the route below it works only if the ride starts **28–36
  frames after the C-down**, probably because Laki is still settling after the mount.

**Route C** (`kpa62_ridewalk.py`, video `kpa62_ledge_ride.mp4`):
1. On the ledge, hold right.
2. Spin with down held 1 frame, then jump holding right (A held 5–25 frames, right held 30–45 frames all work).
   Mario lands at the tower corner.
3. Run **down exactly 7 frames** (full tilt on foot).
4. Mount and wait 28–36 frames.
5. Ride **half-tilt left exactly 5 frames**.
6. Press B, hold down, and press **C-down on frame 34**.

Running down 6 or 8 fails, and so does a ride of 4 or 6.

**Comparison.**
- Route A has one exact count (down 12) but long holds into walls.
- Route C is quicker but has two exact counts plus the mount timing window.
- `kpa62_onexact.py` (forgiving jump → wall holds → 0–8 mount/dismount cycles → a single exact walk or half-tilt ride)
  found no setup with only one exact count.

### Recommended: route A, with its windows and backups

Step image: `figures/kpa62_route_a_steps.png`. Video: `kpa62_ledge_routeA.mp4`.

| step | input | window |
|---|---|---|
| 1 | on the y-35 ledge, hold right | any length |
| 2 | full jump, keep holding right | right held ≥ 17 frames; A held 8–25 |
| 3 | hold up into the north-west corner | ≥ 60 frames |
| 4 | hold right | 3–60 frames (same spot) |
| 5 | hold left | 11–12 frames (the raised platform's face pins x) |
| 6 | run down | **exactly 12 frames** |
| 7 | mount, ride, B | any timing (ride 20–80 frames) |
| 8 | hold down, C-down | **frame 34** after the B |

**Backups** (`kpa62_backup.py`). The recovery is: press B if riding; if Mario is on the y-50 ledge, jump back up
holding up; then redo steps 3–8.

| mistake | first try | after recovery |
|---|---|---|
| C-down on frame 33 or 35 | miss | clips |
| C-down on frame 40 | miss | clips |
| no C-down at all | miss | clips |
| run down 11 or 13 | miss | clips |
| left 10 or 14 | miss | clips |
| C-down on frame 30 | Mario falls off the platform | the recovery fails |

Holding up into the corner resets Mario's position from anywhere on the y-60 platform.

**Backups video:** `kpa62_routeA_backups.mp4`. It shows four mistakes, each followed by the recovery and a clip:
1. C-down one frame late (frame 35).
2. No C-down at all.
3. Run down 13 instead of 12.
4. Left 14 instead of 11–12.

After a late C-down, or after a bad run or left count, the mount carries Mario off the edge riding Laki. Pressing B
there drops him, and the game puts him back on the y-50 ledge. He then jumps back up holding up and redoes the chain.
The emulator recordings show no lava hit, but the fall and respawn cost a few seconds.

**Clipping straight from a corner** (`kpa62_corner_clip.py`) doesn't work. None of these spots clips:
- the up-corner;
- the up-corner + right;
- the left-pin spot;
- the tower corner reached by the spin-jump.

Each was tried with a direct mount holding any cardinal, and with mount → B → hold any cardinal → C-down on frames
20–50. The corners aren't on the clip line (x ≈ −440.7, z −60…−40), so the run down is still needed.

### Lava must be on: use entry 2

The room script runs `EVS_DisableLavaCollision` on entries 0, 1 and 3. It sets collider flags on o1710, o1508 (the lava
floor under the platforms, x −660…−100) and o1705, so with those entries a fall drops into the void. Only
**entry 2** keeps the lava, and `states/kpa62_e2.st` is the state to use. Results with lava on:
- Route A, route C and the clip line are unchanged.
- Misses that carry Laki out over the lava leave him at lava level (y ≈ −35), too low to ride back up.

### Universal backup after a missed remount (`kpa62_universal_backup.py`, video `kpa62_universal_backup.mp4`)

`kpa62_miss_spots.py` tried 17 mistakes with lava on and hands off after the C-down:

| mistake | where Mario ends up |
|---|---|
| C-down on frames 32–38 | still riding Laki at y 61.7 over the y-50 ledge next to the tower |
| run down 10, 11, 13 or 14 | same |
| left 10, 13 or 14 | same |
| C-down on frame 31 | standing on the y-50 ledge |
| C-down on frame 40, or no C-down while holding down | walks into the lava and is reset to x 386, far away |

**Backup from all 13 riding spots:**
1. Stay on Laki and ride at half tilt **up, right, up**, holding each for ≥ 45 frames. Holds of 45–150 frames, or
   up 60 / right 20 / up 60, all end at (−472.4, −120.5) from every spot (`kpa62_ride_converge.py`).
2. Press B.
3. Do route A's tail: hold up, right, left 11–12, run down 12, mount, B, hold down, C-down on frame 34.

This clips from 13 of 13 spots.

**Direct "hole in one" rides** from the miss spot to the riding target (`kpa62_miss_backup.py`) exist from only 2 of
the 13 spots, each with different exact counts. Riding straight from the corner point to the target found none.

## Front Door Exterior (kpa_62), right door to kpa_11: no clip at the door frame's bottom-right corner

**The question.** In kpa_62 (the lava room with the padlocked front door), the upper right door leads to kpa_11, where
the Koopatrol holds the Castle Key. Its collision looks odd: Mario's sprite overlaps the frame. Can Mario clip out of
bounds at the frame's bottom-right corner?

**The corner** (`dump_collision_kpa62_door.py` → `data/kpa62_collision.json`; screenshot `figures/kpa62_door_corner.png`).
In this camera, holding right moves Mario toward (+x, −z), up toward (−x, −z) and down toward (+x, +z). So the frame's
bottom-right corner is its +x jamb, where the room floor meets the lava drop.
- **The doorway:** floor 38 at x 250–301, z −321 to −371. This is the exit trigger to kpa_11 entry 0. The jambs
  (collider 40) are one-sided walls facing into the doorway. The +x jamb leans 1 unit, from (300, −321) to (301, −371).
- **The back wall** (collider 27, one-sided, facing +z) runs from the jamb at (300, −321) to the room corner at
  (330, −320).
- **The ledge to the lava:** a two-sided invisible wall, collider 14 (flag 0x8000). It runs from (330, −320) to
  (325, −250) and on to (350, −150), on the floor's edge.
- **The overlap is only the sprite:** the floor's back edge sits up to 0.55 units in front of the wall, and the
  corner is 88°. Mario's collision keeps his centre about 14 units from both walls, at about (314.6, −307.5). The
  sprite is drawn over the jamb from there.
- **No gaps:** wall 27's lower and upper triangles share their edges, so there is no gap in the wall.
- **What lies behind:** behind wall 27 right of the jamb (x 300–330, z < −321) there is no floor at all. Past
  collider 14 there is lava (y −45). Neither leads anywhere useful, even with a clip.

**Searches** (state `PRA_MAP=kpa_62 PRA_AREA=22 PRA_ENTRY=1 make_state_pra.py`, Lakilester, Speedy Spin equipped,
Laki settled with `kpa62_place`). A hit is any frame where Mario's centre leaves the floor polygon (floors 5 and 38),
or y drops below −5, or the map changes other than through the doorway.

| script | what it tried | hits |
|---|---|---|
| `kpa62_door_search.py` | 166 standing spots on a 3-unit grid (x 270–315, z −319 to −286) × 72 directions × stick 80 and 30 × walk / spin / jump / hammer / Laki mount and ride, 35 frames each (119,520 runs) | 0 |
| `kpa62_door_search2.py` | 70 spots near the corner and along the wall: pin toward the wall, the jamb or the corner for 4/8/14/24 frames, then switch to any of 36 directions with walk / spin / jump / Laki ride (161,280 programs) | 0 (only normal doorway exits) |
| `kpa62_door_mount.py` | RAM Laki mounts with moveSpeed forced to 4–185 at every spot x 296–330, z −321 to −291, y 0 and 30 (12,672 mounts) | 0 from standable spots* |

\*Mounts from x 328–330 throw Mario through collider 14 into the lava (x ≈ 342). Mario can't reach x > 316 there, and the
lava gives nothing. The other mount hits were the normal doorway exit.

**Result: no clip at this corner.**

## Tubba's Castle main hall (dgb_01): Laki speed needed to clip out, at every spot

**State:** `make_state_pra.py` with `PRA_MAP=dgb_01 PRA_AREA=15 PRA_ENTRY=0 GB_SET=0x0=0xE4`.
- Story progress −28 (`STORY_CH3_TUBBA_SMASHED_THE_BRIDGES`) gives the smashed-bridge layout, which lasts until
  Tubba's defeat (−16). After that the room script restores the intact bridges.
- The Sentinels are inert from `STORY_CH3_TUBBA_WOKE_UP` on.
- Tubba only appears for entries 2, 4 and 6.
- With entry 0, Laki is the only NPC.

**Collision:** `dump_collision_dgb01.py` → `data/dgb01_collision.json`.
- The ground floor is an octagon about 1,000 units wide (±500) at y 0, with door alcoves to the west, east and south.
- The bridge remains are at y 210 and 420.

**Map** (`dgb01_mount_map.py`). For each spot, Mario is placed there, Laki's `moveSpeed` is forced to S at the mount,
and Laki's `moveToPos` is read. Out of bounds means |x| or |z| > 500, outside the door alcoves.

| pass | grid | speeds | mounts | out of bounds |
|---|---|---|---|---|
| full ground floor | 10 units, 7,299 standable spots | 4–60 | 211,671 | 0 |
| full ground floor | 20 units | 60–400 | 62,930 | 1,013 |
| north-west region | 10 units | 150–400 | 54,876 | 7,775 |

- Every hit is in the north-west quarter, between the west door alcove and the staircase (x ≈ −380…−260,
  z ≈ −440…80), and exits toward −x.
- The smallest speed that clips is about 230. Spots at x ≈ −320 clip for every speed from 285 to 400.
- Most spots have speed bands rather than "anything above a threshold".
- Figure: `figures/dgb01_clip_speed_map.png` (colour = smallest clipping speed, grey = standable but no tested speed
  clips). Data: `data/dgb01_mount_map.jsonl.gz`.

**Full-mount check** (`dgb01_verify.py`):
- (−320, −300) at speed 250 and 300: Mario ends at x −739 and −794, y −251 (fell out of the level).
- (−270, −350) at speed 250 and 300: x −739 and −839, out of bounds.
- (−320, −200) at speed 350: x −894, out of bounds.
- Spots and speeds that the map says don't clip stay inside.

A speed of 230+ means Laki ≥ about 920 units away horizontally (speed = 0.25 × distance, with Laki at or above Mario's
height), or a stale-target speed spike like the one seen after the mac_01 out-of-bounds fall (speeds of 160–332).

**Speed vs position figures** (`dgb01_speed_panels.py`):
- `figures/dgb01_speed_panels.png`: one top-down map per Laki speed (220–390, every 10), with the spots that clip out
  in green.
- `figures/dgb01_speed_columns.png`: one chart per x column, z against Laki speed. Green means that spot and speed
  clips out, grey means it stays inside, white means no floor.

The widest windows are x −320 and x −310 (speed ≈ 285–400 for z −390…−110), x −350 (310–380) and x −280 (270–380).

### dgb_01 with the floor intact (the normal layout): the clip speeds change completely

**State:** `GB_SET=0x0=0xF0` (story −16, after Tubba's defeat) → `states/dgb01_e0_intact.st`.
- The room script restores the intact bridges (c38, c39).
- It turns off all the smashed pieces, including the ground debris c46 (x −298…−164, z −480…−57), c48 and c49 near
  the west door.
- Sentinels are inert, and Tubba is not present with entry 0.
- Collision: `data/dgb01_intact_collision.json`.

The north-west clip zone of the smashed room came entirely from that debris. With the floor clean:
- **Target map** (`dgb01_mount_map.py`, 20-unit grid, speeds 10–400, 76,960 mounts): no target past ±500.
  `dgb01_floorcheck.py` re-checks targets against the real floor triangles (the room is an octagon) and flags 25 spots,
  almost all next to the south-west diagonal wall.
- **Full-mount map** (`dgb01_full_map.py`, 10-unit grid over x −340…−40, z 340…490, speeds 10–400): 80 spots
  really clip (Mario falls to y −251).

| spot | speeds that clip |
|---|---|
| (−280, 430), (−270, 430) — where the south-west diagonal wall meets the south wall, west of the south door | every speed from 160 to 400 |
| (−260, 440), (−250, 440) | 215–400 |
| (−230, 450) | 270–400 |
| x −210 … −70, near the south wall | narrow bands between 330 and 400 |

Nothing clips below 160 (`dfm2`, speeds 10–155). Figures:
- `figures/dgb01_intact_speed_panels.png`: one map per speed over the whole room.
- `figures/dgb01_intact_speed_columns.png`: z vs speed for each x column in the south-west corner.

Data: `data/dgb01_intact_maps.jsonl.gz`.

**Why far-away geometry matters.**
- At speed S, each of the mount's four slides (−z, +x, +z, −x) is S units long. At 160–400 a slide crosses most of the
  room.
- Example, Mario at (−280, 360), S 270:
  - Smashed room: the +x slide hits the central debris pile (c47) at x ≈ −120. The last slide then ends past the
    south-west diagonal wall at (−372, 380), and Mario clips.
  - Intact room: all four slides run their full length and cancel, so the target is Mario's own spot.
- The smashed room clips in the south-west corner too (137 spots in the same full-mount test, against 80 in the intact
  room). The first smashed map missed this because it only counted targets outside the ±500 square.
- The two rooms disagree on about 6% of spot/speed pairs. Moving Laki's start position doesn't change that (0 of 40
  sampled cases), so the difference comes from the slides.

**Can normal play reach those speeds?** No (`dgb01_max_speed.py`, intact room).
- Setup: dismount at 5 spots, then run or spin-dash in each cardinal direction, with the C-down on every frame 1–70.
- The highest mount speed was **26.3**: running away and pressing C-down on frame 34, the first frame after Laki's
  16-frame post-dismount return.
- The clips need **≥ 160**, about 6× more, which means Laki ≈ 640 units away at Mario's height or above.
- Nothing clips below 160 in the intact room, and nothing clips below 60 even with the debris.
- A clip here would need a speed glitch, like the stale-target spike after an out-of-bounds fall (160–332 in mac_01).
  That needs an out-of-bounds fall first, and this room has none on the normal floor.

Video of the fastest case: `dgb01_fastest_remount.mp4` (`make_speed_video.py`). Mario at the centre: mount, ride, B, run left, C-down on frame 34 after the B. Laki speed peaks at 26.3 on that frame (shown live with a graph), far below the 160 the clips need.

### Pushing Laki across the room (reverse-mirror-clip style)

`dgb01_push.py` uses the reverse mirror clip technique:
1. **Freeze the target:** wiggle in place until the 40-entry history ring is full. Laki idles (follow state 5), the
   pointer stops, and its entry, the target, stays frozen at the start spot.
2. **Push:** stop-and-go (go 1, stop 2) aimed at Laki. A cycle is kept only while state 5, the pointer and the target
   are unchanged.

**Push direction is limited.** Each overlap moves Laki 1 away from Mario plus 2 away from the camera, which is −z
(north) in this hall. So he can be pushed north and sideways, but not south.

| frozen target (start) | where Laki ends | distance d | speed cap (≈ 0.25 × d) |
|---|---|---|---|
| (250, 420) | (−90, −486), north wall | 967.5 | ≈ 242 |
| (0, 455) | (−90, −486) | 945 | ≈ 236 |
| (−100, 470) | (−90, −486) | 956 | ≈ 239 |
| (100, 470), aimed north-east | (−237, −289), mid-room | 830 | ≈ 208 |

Most routes end at the same point on the north wall, whichever goal the push is steered toward.

**Release** (`dgb01_release_map.py`): walk off at every 15° with a C-down on frames 1–90.
- From the north-wall push end, the best mount speed is **205.9**: walking at 180° (−x, west), C-down on frame 20,
  Mario mounting at (−178, −454).
- From the mid-room push end, the best is 180.4: walking at 240°, C-down on frame 20, at (−279, −366).
- Speeds ≥ 160 occur at 55 mount spots, all within about 100 units of the push end (the spike comes about 20 frames
  into the release).

Figure: `figures/dgb01_push_release_speeds.png`.

**So the speed exists, but not where the clip is.** The clean-floor clip spots are in the south-west corner (red
circles in the figure), and the push can only end in the north half.
- Smashed room: its north-west clip zone (x −380…−260) needs ≥ 230 there, slightly more than the 206 found.

Video: `dgb01_push_206.mp4` (`dgb01_record_push.py` + `make_speed_video.py`). Shows the history fill at (250, 420), the 500-cycle push (4x), the release walking west, and the C-down on release frame 20: Laki speed 205.9, with Mario at (−177.9, −454.4).

### Laki push on the 2nd and 3rd floors (intact bridges)

**Bridges** (c38 and c39): walkways at y 210 and y 420, x −500…500, z −74…74, with railings to z ±99 and door landings
at both ends.

**Push** (`dgb01_push.py` with env `Y`): frozen target at the east end (480, 0), stop-and-go push west. The camera push
keeps Laki pressed against the north railing (z −60) while he slides along it to the west end.

| floor | push end distance | best mount speed | release | Mario at mount |
|---|---|---|---|---|
| 2nd (y 210) | 915.7 | **196.2** | walk 180°, C-down on frame 19 | (−487, −54) |
| 3rd (y 420) | 923.2 | **244.5** | walk 165°, C-down on frame 19 | (−487, −46) |

- On the 3rd floor, 244.5 is one standout frame; the next best releases are about 195.
- The push west → east breaks on its first cycle: Laki isn't idle at the west end.

**No clip.** Playing out the 12 fastest remounts on each floor, every one ends back on the same bridge near
(−470, z 54), with the mount target inside the bridge. At the west end, the north railing stops the −z slide and the
other slides cancel, so the target barely moves even at 245.

## Tubba escape: climbing out over the broken 2F bridge without Parakarry (not found yet)

**The route, from the decomp.** Mario walks left on 3F (story `TUBBA_WOKE_UP`, -29). At x < 100 the smash cutscene
starts (`EVS_Scene_TubbaSmashBridges`). Tubba talks, smashes the bridges and Mario lands on 2F. Story becomes
`TUBBA_SMASHED_THE_BRIDGES` (-28) and Tubba's map byte becomes 1. Mario is walked out of the 2F east door into dgb_08 2F
(entry 1). "Going back left" is the dgb_08 door that leads back into dgb_01 2F east (entry 4). Because the map byte is 1,
Tubba is spawned on the broken bridge at (137, 244, 35) and runs at Mario (touching him sends Mario back to dgb_08).
1F has no Tubba from this entry. So escaping means getting over a railing and dropping to 1F, then leaving through the
south door (dgb_00).

`dgb01_escape_states.py` plays all of this for real from `states/dgb01_e6_woke.st`. It saves `states/dgb08_e1_kicked.st`
and `states/dgb01_e4_ctrl.st` (first controllable frame, Mario at (445, 210, 0)). Note: writing Tubba's map byte
directly before loading entry 4 hangs the room load, so the states must come from the real cutscene.

**Geometry of the 2F walkway (smashed collision).**
- Walkway floor: y 210, x 0..500, z -74..74.
- Back railing: z -99..-74, x 0..450, solid from y 210 to 285.
- Front railing: z 74..99, x 238..500, also 210 to 285.
- From x 0 to 238 the front side is a broken railing piece standing up to y 328.
- A leaning plank (c45) crosses the west end of the walkway. Tubba's debris slab (c44, y 234..251) is under it.
- The railing tops are 75 above the walkway. Over either railing there is only air down to the 1F floor.

**Heights measured (Ultra Boots, Goombario/Kooper/Bombette/Laki).** All from `dgb01_escape_try.py`.

| move | peak y |
|---|---|
| jump | 248.0 |
| tornado jump (second A, best timing 2 frames after the apex) | **285.96** |
| Laki mount arc | 237.0 |
| riding Laki | 221 |
| C-down dismount hop | 240.4 |
| switch partner while riding (normal hop, then switch) | 239.7 |
| **C-DOWN + C-RIGHT on the same frame while riding, then pick a partner** | **254.4** |

- The tornado jump just clears the railing top, but it sets Mario's speed to 0, so he only goes straight up.
- C-down in the air does nothing: `check_input_use_partner` needs the idle, walk or run action. So Laki can't be
  mounted mid-air.
- The partner menu can only open while idle, walking, running or riding. It does not open during a jump, a fall or
  the mount.

**Why C-down + C-right is a boost.**
1. C-down starts Laki's dismount hop.
2. C-right opens the partner menu in the same frame, which freezes Mario a few frames into the hop (y ~236).
3. Picking a new partner runs Laki's `PutAway`. That starts a second dismount hop from the frozen height:
   `jumpVel = 6 (+ (moveToPos.y - laki.y)/14 if the target is higher)`, about +18.
4. The menu can't be opened again inside that hop, so it only stacks once.

**The railing snap.** `PutAway` decides where Mario lands with `npc_raycast_down_around`. That casts 3 rays from
Mario's head (y + 37) down 37 units, 14.4 units out from Mario (Laki's diameter / 2.5). If any ray finds a floor,
Mario's y is set to that floor.
- Ride half-tilt UP against the back railing. Riding stops at z -59.5, so the "ahead" ray lands at z ~-74, on the
  railing top.
- Do the C-DOWN + C-RIGHT boost there. Once the boosted hop gets above y 248, Mario is snapped to **y 285**, level
  with the railing top (`dgb01_escape_snap.mp4`).
- It still fails. `PutAway` then puts him in the falling action with speed 0, because mounting zeroes Mario's speed
  and riding never sets it. His own floor rays are only about 7 units out, and the wall rays (feet + 0.1 and + 10.6)
  only pass over the railing while he is above 285. So he drops straight back onto the walkway.

**What's still missing.** Sideways movement while Mario's feet are above y 285. Parakarry provides that in the normal
route. The sideways sources found so far all fall short:
- jump: run speed 4, but it only gets 38 units of height;
- tornado jump: no sideways movement at all;
- dismount hops: drift 2/14 units per frame toward a target 2 units away;
- riding Laki: needs a floor within 12 units, and nothing up here is high enough.

Tubba also reaches Mario within roughly 100-150 frames, which limits trips onto the slab (the slab is the only floor
higher than the walkway).

Scripts:
- `dgb01_escape_states.py` builds the states.
- `dgb01_escape_try.py "tokens"` runs an input sequence and reports the peak.
- `dgb01_escape_video.py` records and captions a sequence.

### Going up the broken stairs (`dgb01_stairs_explore.py`, `dgb01_stairs_corner.py`)

**What the broken stairs are made of (collision).**
- Debris slab (c44): y 234 at the back to 251 at the front, over x 37..195. A lower piece (y 234..243) runs out to x 245.
  - Its east walls (x 187..191 and 241..245) close off the walkway under it.
  - From the walkway the step is 24..33 units, so a plain jump gets onto it. Tubba starts standing on it.
- Leaning plank (c45): its top surface rises from y 295 (back, x 110) to 349 (front, x -25..1).
  - Its east side has a one-sided wall ("plank wall"). That wall cuts across the whole walkway and the slab.
  - The plank's west side is open. Anything west of the plank wall can walk off the walkway end (x < 0) and fall to 1F.
- Standing broken railing chunk: its top is a floor at y 326..328, z 96..132.
- Up on 3F there are floating pieces at y 421. Even from the high end of the plank they're far out of reach.

**Brute force from every reachable spot** (146 spots, 15-unit grid, on the walkway and the slab east of the plank
wall; Tubba parked out of the way). Each spot tried:
- 8 stick directions;
- walk 0/3/6 frames first;
- jump with A held;
- tornado (second A) at 6..9 frames, or none.

None of the 17,520 runs from those spots got Mario off. Every one ended on the walkway or the slab. The highest peak
is a tornado from the slab's front edge: **y 326.1**. That is level with the chunk top (326..328). But the chunk top
starts at z 96, Mario can't get past z 86 because of the wall, and the tornado has no sideways movement.

**The sharp corner** between the plank wall and the front wall (68 degrees, Mario pins at (45.8, 250, 86)):
- every stick angle in 2-degree steps;
- 4 tilt amounts;
- hold / jump / jump + tornado.

All 2,160 runs failed: no clip past the plank wall and nothing below the walkway.

**The PutAway snap from the slab doesn't reach the plank either.** The snap rays are fixed by the camera: one ray
14.4 units toward -z, two at +-120 degrees. Mario (riding) stays about 14.5 units off the plank wall, and the wall
leans about 5 units further out than the plank's top edge. So the nearest snap ray still lands about 11 units outside
the plank top.

**Result: with Ultra Boots, tornado jump, Laki (the C-down + C-right boost and the snap) and no Parakarry, there is
no way up or over the broken stairs from the east side.** The missing piece is the same as on the walkway: sideways
movement once Mario is above about y 300.

### Laki partner-swap upwarp at every spot, including the corners (`dgb01_upwarp_scan.py`)

**What each run does** (130 reachable spots on the walkway and slab, plus the two corners, Tubba parked):
1. Mount Laki in place.
2. Ride in each of 8 directions at half or full tilt for 4, 10 or 20 frames, or don't ride at all.
3. Press C-DOWN + C-RIGHT on the same frame, pick Bombette.
4. Hold none/up/down/left/right after the swap. These post-swap holds were only tried when an upwarp happened.

**Results** (13,354 runs):
- 8,730 runs upwarped.
  - 7,965 of them were set to y 284.6, the railing tops: 7,765 on the front railing, 200 on the back one.
  - The rest were set to lower debris ledges (241..279).
- Highest point in any run: **y 293.9**, from riding on the slab near the plank-wall corner.
- Every run ended on the walkway (y 210..223) or on the slab.
  - None fell to 1F.
  - None stayed on a railing, the plank top or the chunk top.
- In the corner (45.8, 250, 86): 205 of 262 runs upwarped, all to 284.6, with a peak of 293.7.
  - The plank top above that corner is at y ~335, about 30 units west of where Mario can be.
  - So the swap rays never reach it.

## Goomba King's castle grounds (kmr_11), right-side bush corner: no clip found

**State.** `make_state_room.py` with `PRA_MAP=kmr_11 PRA_AREA=0 PRA_ENTRY=0 GB_SET="0x0=0x90" PARTNER=1 BOOTS=0
NOBADGES=1`. That gives story `DEFEATED_GOOMBA_KING`, Goombario, normal boots, no badges (normal spin).
Collision: `data/kmr11_collision.json`. Map: `figures/kmr11_right_map.png`. The spot: `figures/kmr11_bush_fence.png`.

**The fence.** The front fence by the right-side bush (Bush3, search collider 13 at (373..457, z -210)) is a chain of
one-sided walls, colliders 13 + 29:
- polyline (290,-225) (373,-210) (457,-210) (509,-200) (587,-218), all facing north;
- behind it, walls facing the other way;
- the floor (collider 27) sticks out past the fence;
- there is a hole with no floor behind the bush (Mario dropped at (420, -180) falls to y -1011).

The joints at x 373 and 457 are nearly straight (about 170 degrees).

**Searches** (goal: Mario anywhere south of the fence, or falling):
- `kmr11_fence_scan.py`: 40 start points along the fence (20 and 40 units north of it), every 4 degrees of stick from
  120 to 240, walk / spin / jump / spin then A after 1..6 frames. 11,160 runs, 0 hits. Mario never got closer than
  13.0 units to the fence, which is his radius.
- `spin_land_sweep.py` (ROOM=kmr11fence, the spin jump land method) at the six fence points w_end, bush_w, bush_mid,
  bush_e, kink and e_end:
  - phase 1: 8,100 spin-jump setups gave 747 distinct pre-landing states within 22 units of a target point;
  - phase 2: every landing-frame stick angle (2-degree steps, magnitudes 80/50/25) from each state, 403,380 tries;
  - **0 hits**; the biggest one-frame landing move was 11.2 units.

Video: `kmr11_spinland.mp4` (`kmr11_spinland_video.py`) shows the closest spin-jump landing at each bush joint
(bush_w, bush_mid, bush_e), each followed by a 1/4-speed replay of the landing. Mario lands with spin speed 8
but stops 13.0 units from the fence, his radius.

### The actual spot: the trapped arena on the left, Bush2 corner (`ROOM=kmr11bush2`)

Right after the fight Mario is in the arena in front of the fortress. Its east end is a low pocket (y -8) bounded by:
- Bush2's tall wall (collider 12, facing south) on the north;
- the arena's south-east wall (22).

**The corner.** The two walls cross at about **(-227.1, 48.5)** in a sharp ~55 degree corner. Mario pins there at
(-248.4, -8, 53).

**What's behind the bush.**
- A thin strip of the pocket.
- Then an 8-unit step (wall 16) up onto a y-0 strip along the fortress's south face.
- That strip's east edge (-213,38)-(-181,-40) has no wall. Walking off it drops Mario into the void, so it's out of
  bounds. It also touches the fortress's east strip at the corner (-181, -40).

**Why the strip is closed from the west.** At the bush's west tip (-309, 19) the gap between the bush and the
fortress face is about 1.4 units too narrow for Mario's radius. That's the "trap". Map: `figures/kmr11_left_map.png`.

Goal for the searches: anywhere behind the bush east of its tip, or over the void.

**Corner sweep** (`corner_sweep.py`, ACT_STEP 4, MAGS 80/40/20): the corner, the gap at the bush tip, and the
wall_end at (-213, 37.5).
- 65 start states, 96,120 tries.
- All 7,200 reported hits came from 10 invalid start points. 8 were teleported inside the fortress (gap), and 2 landed
  on the strip behind the bush (wall_end, settled at (-221, 0, 30.5)).
- From the 57 valid starts: 87,480 tries, **0 clips**. Mario never got east of x -248.35.

**Spin jump land** (`spin_land_sweep.py`):
- At the bush points, the gap and the wall end: 344 pre-landing states, 185,760 tries, **0 clips**.
- At the acute corner, keeping landings within 40 units: 5,000 setups gave 157 states, 84,780 landing tries,
  **0 clips**. The biggest landing-frame move was 10.3 units.

The closest landing at the corner is in `kmr11_bush2_corner.mp4`, made with `kmr11_corner_video.py`.

**Stick-wiggle search, run to close the corner** (`kmr11_wiggle.py`, 4 cores, 110 minutes). Start states: Mario pinned
in the acute corner after walking in from 12 different approaches, plus 6 pinned against the bush's west tip on the
fortress side.

1. **Systematic:** alternate two stick angles every 1 or 2 game frames for 40 frames. Every angle pair at 6-degree
   steps, with and without a spin first. 127,440 runs.
2. **Random:** per-frame random stick angle and strength, with random spin / jump / hammer presses, 20-60 frames each.
   219,802 runs.

A hit would be: behind the bush, over the void, below the floor, or crossing a wall.

**Result: 347,242 runs, 0 hits.** Mario never got east of x -248.35.

Together with the corner sweep and both spin-jump-land sweeps, this corner can't be clipped with Goombario, normal
boots and normal spin.

## Bombette's post-blast quirks: why they happen (decomp + emulator, `bombette_probe.py`)

State: `states/mac02_e0_bombette.st` (`make_state_room.py PRA_MAP=mac_02 PRA_AREA=1 PRA_ENTRY=0 PARTNER=3`).

### The window

Bombette's ability (`src/world/partner/bombette.c`, `UseAbility`) runs through these states:

| state | what happens | `partnerActionState` |
|---|---|---|
| BEGIN | | USE (1) |
| LIFT | | USE (1) |
| DEPLOY | she walks; Mario's input comes back after 10 frames | USE (1) |
| EXPLODE | | BOMBETTE_2 for 3 frames |
| LIFTOFF | | BOMBETTE_3 |
| FLY | she rises about 430 units | BOMBETTE_3 |
| FALL | she falls at up to 8/frame | BOMBETTE_3 |
| FINISH | she lands | NONE |

FALL ends when `bombette.y + 10 < mario.y + colliderHeight`, so she "lands on Mario". FINISH then teleports her to
Mario's position plus 6.5 units to his side.

Measured in mac_02: BOMBETTE_3 lasts **67 game frames (~2.2 s)**, from frame 87 to 154 after C-down. Mario has full
control the whole time. The fall ends relative to Mario's current height, so jumping or standing higher ends it
sooner, and being lower makes it last longer. If Mario is more than 500 units below, she snaps to the ground instead.

### 1. Opening doors / reading signs "in the air"

`phys_can_player_interact()` (7BB60.c) is the gate for every press-A trigger. It's used by:
- `TRIGGER_WALL_PRESS_A` in trigger.c (doors, signs);
- `should_collider_allow_interact`;
- the entity and inspect checks in 77480.c.

Normally it requires Mario's action to be idle, walk or run. But when a partner is acting it has a special case:

```c
if (partnerActionState != NONE) {
    if (actingPartner == BOMBETTE) { if (partnerActionState <= BOMBETTE_2) ret = false; }  // BOMBETTE_3 -> stays true
    else ret = false;
} else if (!(idle || walk || run)) ret = false;
```

During BOMBETTE_3 it returns true **without checking Mario's action at all**.

The A-press wall test (`phys_update_interact_collider`) still only runs inside these action updates: idle, walk, run,
**spin started from idle**, and **step-down**. Step-down is the airborne state after walking off a ledge without
jumping. So the window adds two new ways to interact:
- **Step-down:** interact while dropping off a ledge. That's the door "in the air".
- **Spin from standing:** interact during the spin.

Jump and fall actions never run the test, so pressing A mid-jump does nothing even in the window. Tested in mac_02.

**Tested in mac_02 on the street sign.** The sign is a box (x -98..-86, z -190..-174, y 20..94) on a 20-unit ledge.
Standing on the ledge touching the sign, then spin + A:
- with the window open, the sign script starts (input gets disabled 4 frames after the spin);
- with no blast, the same inputs do nothing.

Pressing A during a normal jump or fall against the sign did nothing in either case.

### 2. Pushing NPCs

At LIFT the ability clears Bombette's `NPC_FLAG_IGNORE_PLAYER_COLLISION` (0x100), the flag that makes NPCs ignore
partners. The flag is only set again by `partner_walking_enable`, one frame after FINISH (measured: off from frame 13
to 155).

`npc_do_other_npc_collision()` (npc.c) moves each NPC out of anything it overlaps, by 10% of the overlap per frame.
For a partner it counts only when `partnerActionState == NONE`. So during the ability NPCs ignore her, and the push
happens only on the **one frame after she lands**: state is NONE but the flag is still clear. Any NPC her landing
spot overlaps shoves itself away.

That push has **no world-collision check**. It's a raw `pos += 10% of overlap`.

Measured on the stationary Toad at (-26, 0, -220): jumping over it during the window at 22 timings moved it by
0 to 1.05 units per blast. The theoretical maximum is about 2.4 units per blast (10% of a full 24-unit overlap).

### Exploit ideas, ranked by how much they could matter (not tested here)

1. **Step-down interaction.** Doors, signs and A-triggers that sit above a ledge or whose collider starts high can be
   used while dropping off the ledge, without climbing or standing still. Same for chests/blocks that go through the
   entity check. Anything usable "only from a spot you can't stand on" is a candidate.
2. **Interacting out of a spin.** Spin moves Mario at up to 8/frame. A during a spin from standing fires wall
   triggers, so you can buffer a door or sign mid-spin, or trigger one while sliding past.
3. **NPC push without wall checks.** Repeated blasts (about 5 s each) can walk an NPC 1-2 units per blast, and nothing
   stops it at walls. Slow, but it could move a blocking NPC, or push one into or through geometry.
4. **Side effects of "partner in use".** During the whole ability:
   - menus and partner swaps are blocked (`can_open_menus`);
   - `GetPartnerInUse` returns Bombette, so map scripts that branch on it act differently (jan_*, pra_22, mim_07,
     flo_*);
   - `WaitForPlayerToLand` and `SuperBlock_WaitForPlayerToLand` treat her as acting;
   - napping Clubbas wake on BOMBETTE_2.

### Map scripts that check "partner in use"

`GetPartnerInUse` and the two `WaitForPlayerToLand` helpers are called at 69 sites. The full list was read; JP-absent
scripts are noted.

**The real gap: `InterruptUsePartner` does nothing in BOMBETTE_3.** It only sets `PA_FLAG_INTERRUPT_USE_PARTNER`.
Bombette's ability reads that flag only while she's walking (DEPLOY), and the next frame it's cleared. So every
cutscene that does "if partner in use → InterruptUsePartner, Wait(n)" runs with her ability still going: FLY and
FINISH keep writing her position.

| Effect | Scripts |
|---|---|
| **Refuses the action while in use**: harmless, you just can't use it during the window | pipes; flo_00 bean patch; flo_10 water-stone socket; statue/clock pushes (pra_22, kpa_04/111/113/115, dgb_03); star ship (hos_05, kpa_63); kmr_20 bed; every Super Block |
| **Refuses Bombette by name** | ziplines (jan_22, kzn_03, kzn_09); jan_22 basket elevator |
| **Allows Bombette by name** | `shops.c` item purchase (NONE / Kooper / Bombette allowed): you can buy while she's mid-air |
| **Interrupt, then cutscene**: Bombette keeps moving during it | flo_14 big bubble (press A); hos_01/hos_02 star-beam exit; sam_11 roof/chimney falls; mac_03 machine prompt; hos_05; story scenes in jan_01, jan_07, jan_22, mim_07, flo_21, iwa_04, kzn_09, sam_01, sam_12, omo_15 |
| **Waits for Bombette specifically**: safe | kpa_81 toad dialog loops while she's in use (the devs knew Interrupt doesn't stop her); trd_05 trap and kzn SpinyTromp loop until free |
| **Skips the reset for Bombette** | kkj_25 Bowser trap scene (`Goto` past the interrupt) |
| **Checks for one other partner**: Bombette takes the "other" path | jan_23 fall exit (only Lakilester; with Bombette in use she isn't pulled to Mario but lerped from her blast position while FALL also moves her); sam_06 Merle scenes (only Lakilester interrupted); tik_09, kzn_10, mac_03 crank, omo station switches, flo_03 moles: harmless |

Nothing in this list opens an interaction that's normally blocked "while a partner is in use". The candidates for odd
behaviour are:
- the cutscenes where she is still mid-air, most promisingly jan_23, flo_14, hos_01/02 and sam_11;
- buying from a shop mid-window.

### Step-down interactions

`set_action_state(ACTION_STATE_STEP_DOWN)` (7BB60.c) only happens when the floor below is within about 10.6 units
(`outLength <= colliderHeight/2 + 2*colliderHeight/7` from mid-body). Bigger drops become FALLING, which never runs the
interact test. So step-down means walking down stairs or small steps, for a few frames per step. In normal play,
`phys_can_player_interact` forbids interaction there, so no step-down interaction exists without the Bombette window.

With the window, any press-A wall trigger (door, sign, Toad/inspect wall) at the bottom or side of a staircase or small
step can be activated mid-step. Step-down also runs `check_input_jump`, so the same A press fires the trigger and does
the coyote jump.

### Extending the window: Bombette falls forever (`bombette_oob*.py`, `bombette_infinite.py`)

**Setup** (kmr_11 after the Goomba King, Bombette): Mario stands on the strip behind Bush2, whose east edge is open
void. He faces west, C-down, then holds down-right to walk off into the void **25 or 26 game frames after the C-down**.

**Why it works:**
1. At liftoff (frame 87) Mario is about 1,040 units down. Her launch speed `(mario.y - her.y)/20 + 30` is about -24,
   so she flies **downward**.
2. Mario's out-of-bounds respawn rule (`update_player`: timeInAir > 100 or y < -2000 → `lastGoodPos`) puts him back on
   the strip during her flight.
3. FLY ends at y -745, below the strip, at Mario's x/z.
4. FALL's check is `|mario.y - her.y| < 500 → finish, else snap-to-ground → cancel, else keep falling`. She's 745 below
   him with no ground under her, so she **falls forever**.

**Measured:**
- Still in BOMBETTE_3 after **20,000 game frames** (11 minutes). She was at y -362,522, falling 18 units per frame.
- Mario walks and jumps normally the whole time.
- Float precision only stops her moving around |y| ~ 5e8 (about 8 hours); the state itself never ends.
- Only walk frames 25 and 26 work; 23-24 and 27-31 end after 12 frames.

**Odd side effect:** after the first void respawn Mario is launched upward (to y 14,029) and respawns a second time,
because timeInAir passes 100 again, before standing.

**While stuck:**
- the interaction gate stays open, so the spin and step-down interactions work for as long as you like;
- C-right partner menu, Start pause menu and C-down are all dead (no menus, no saving, no partner swap);
- Bombette is invisible far below;
- NPCs ignore her.

**What ends it:**
- a loading zone: in kmr_12 the partner reset and C-down worked again;
- starting a battle: the pre-battle hook resets her;
- in principle, landing on ground under her drop point.

Nothing crashed in any test.

Video: `bombette_infinite.mp4` (`bombette_infinite_video.py`). It shows the setup, the walk-off, the respawn, Mario moving
while the state stays BOMBETTE_3, START and C-right doing nothing, and the same state 2000 game frames later
(Bombette at y -42,000).

### Same glitch in Toad Town (mac_01, Rowf's badge shop room)

The grass ring around Rowf's shop is out of bounds: the street-side wall at z 378 and the shop's octagon walls are
100 units tall. Its south-west edge has no wall, so walking off it drops into the void. Mario was teleported onto it on
the west side (the only poke besides the state builder's warp and partner choice; battles are not disabled).

**Setup:**
1. Teleport Mario to (-480, 20, 368).
2. Wait 180 game frames.
3. Face north-east (world yaw 45), wait 120 frames so Bombette is grounded.
4. C-down.
5. Walk south (world yaw 180) off the edge starting **22 or 23 game frames** after the C-down.

Scans: `bombette_inf_scan2.py` and `bombette_inf_scan3.py`, which also scan the start distance. `nav.py` steers by world
direction, because the plaza camera rotates.

**Result:** Mario is 993 or 1,023 units down at Bombette's liftoff (game frame 86), and respawns at frame 108-109.
Bombette ends up more than 500 below his respawn spot over the void, and BOMBETTE_3 never ends. Still active 2,000+
frames later with Bombette at y -42,000; START and C-right do nothing.

Start z 364 and walk 22 also works. Other start distances (z 340-360) never line up.

Video: `bombette_infinite_mac01.mp4` (`bombette_infinite_video.py OUT STATE X Y Z FACE OFF W TITLE`).

### Can the stuck state push NPCs, and what else does it change?

**No infinite NPC push.** In `npc_do_other_npc_collision` an NPC only shoves itself off the partner when
`partnerActionState == NONE`. While stuck, the state is BOMBETTE_3 forever, so NPCs ignore her. Her ignore-collision
flag is clear, but that only matters together with NONE. She's also thousands of units below the room. The push still
only happens on the single landing frame of a normal blast (0-2.4 units per blast).

**What the stuck state changes in that room**, until a loading zone (`can_trigger_loading_zone` ignores Bombette, so
doors and exits still work) or a battle resets it:

| Engine check | Effect while stuck |
|---|---|
| `phys_can_player_interact` | Press-A triggers (doors, signs, inspect) work from any action. In practice that means step-down (walking down small steps) and spin started from standing. |
| `check_conversation_trigger` (encounter.c) | **Can't talk to NPCs.** It returns early when a partner is acting. |
| `can_open_world_menu` / `can_open_menus` | No pause menu, no item or partner menu, no partner swap, no saving. |
| `partner_use_ability` | C-down does nothing (it only sets her early-detonation flag). |
| Bombette first strike | Unaffected: it only applies during the 3 blast frames. Touching an enemy starts a normal battle, which resets the state. |
| `GetPartnerInUse` scripts | Return Bombette, so these refuse: pipes, beds, Super Blocks, statue/clock pushes, star ship, bean patch. |
| Scripts that loop until the partner is free | They would wait forever: trd_05 trap (Koopa Bros fortress), the kzn SpinyTromp scenes (Mt. Lavalava), and the kpa_81 toad dialog. That's a softlock if triggered while stuck. |
| `InterruptUsePartner` cutscenes | The interrupt is a no-op, so they run with her "in use". Mostly cosmetic. |

**Applications elsewhere.** It needs a ledge with open void, in a room that also has whatever you want to use while
stuck, because a loading zone ends it.
- The only new ability it grants is the step-down / spin interactions, which the normal 2.2 s window already gives.
- What it takes away (menus, talking, pipes, Super Blocks) is mostly harmful, and a few looping scripts can softlock.
- I didn't find a route use. The most interesting side effect is the softlock potential and cutscenes running with
  the partner flagged in use.

A stuck-state test of talking to NPCs in mac_01 was inconclusive: from the out-of-bounds grass, Mario can't reach any
NPC.

### C-down while stepping off an edge: why Mario's momentum stops, then comes back

Test: mac_01 west grass, running south off the edge, C-down on the frame he leaves the ground.

1. **Why the ability starts at all.** `phys_update_standard` (77480.c) calls `check_input_use_partner()` *before*
   `phys_update_action_state()`. On that frame Mario is still RUN, so C-down passes the "action ≤ RUN" check. The same
   frame's movement then carries him off the edge into FALLING.
   - Bombette's BEGIN only refuses when `PS_FLAG_JUMPING` is set or input is already disabled. A fall isn't a jump.
   - GATHER and LIFT only cancel on jumping, getting hit or knockback, so the ability carries on in mid-air.
2. **Why the momentum drops to zero.** BEGIN calls `disable_player_input()`. The air movement code
   (`collision_main_lateral`, default branch) starts with `speed = 0` and only adds the stored `curSpeed` plus stick
   input `if (!(flags & (SCRIPTED_FALL | INPUT_DISABLED)))`. So with input disabled Mario only falls straight down.
   `curSpeed` itself is never cleared.
   - Measured: moved 0.00/frame on game frames 11-33, while `curSpeed` stayed 4.00.
3. **Why it continues once she's thrown.** After LIFT (Mario holds her for 10 frames) she's set down and DEPLOY starts.
   DEPLOY calls `enable_player_input()` 10 frames in. From then on the air code adds `curSpeed` again, so Mario resumes
   the same 4 units/frame with no re-acceleration.
   - Measured: 4.00/frame from frame 34.

**Bonus: why Mario flies upward after a long fall.** Falling uses a third-order integrator (`integrate_gravity`,
start values `GravityParamsStartFall` = {0.154, -0.350, -0.182, +0.01152}). Each frame:
- the constant +0.01152 is added to the third term;
- the third term to the acceleration;
- the acceleration to the velocity.

Nothing caps it. After about 45 falling frames the velocity turns positive and Mario rises with no limit. In this
test he bottomed out at y -1,078 and climbed; in the kmr_11 test he reached y 14,029. A normal fall never lasts that
long, because he lands or the out-of-bounds respawn (timeInAir > 100) catches him first.

## Clippy (Lakilester partner swap into a battle), and Goombario/Bombette

### What clippy is in the code

Lakilester turns Mario's wall collision off while he rides by calling `disable_player_static_collisions()`. He turns
it back on with `enable_player_static_collisions()`. Both edit a counter, `PlayerStatus.enableCollisionOverlapsCheck`
(byte at gPlayerStatus+0x14), plus the flag `PS_FLAG_NO_STATIC_COLLISION` (77480.c):

- **disable:** set the flag, then counter += 1.
- **enable:** counter -= 1, and clear the flag only when the counter reaches 0.

Normally riding goes 0 → 1 → 0. Two separate Laki functions can re-enable while he is mounted:

| Where | Condition | Also resets |
|---|---|---|
| PutAway `FINISH_1` (the swap-out script) | `PlayerCollisionDisabled` is still true | that flag only; `MountState` is cleared one frame later, in `FINISH_2` |
| `pre_battle` (called by `partner_handle_before_battle` when the battle loads) | `MountState != NONE` | nothing: doesn't look at `PlayerCollisionDisabled`, doesn't clear `MountState` |

If the battle hook lands on the exact frame where PutAway has run `FINISH_1` but not yet `FINISH_2`, both re-enable.
The counter goes 1 → 0 → **-1** and the flag stays clear. That's clippy.

**Effect.** With the counter non-zero, the walk/run wall code (7BB60.c, end of the lateral-collision block) skips
`collision_check_player_intersecting_world`, the 4-way push-out that shoves Mario's body back out of any wall it
overlaps. Two things still stop Mario:
- the forward move test (`player_test_move_with_slipping`);
- the two ±35° side probes.

So Mario still stops at walls, but nothing pushes him back out when he ends up partly inside one.
- Sliding into kmr_11 walls at an angle, he usually ends a few units closer to the wall plane than with a counter of 0.
- The kmr_11 Bush2 corner is still not clippable: 0 hits in 1,350 wiggle runs at -1, same as at 0.
  (`clippy_corner_test.py`)

Riding Laki again in this state makes it worse. Mounting goes -1 → 0 and sets the flag. Dismounting goes 0 → -1 and
the flag is **not** cleared (it only clears at exactly 0). With the flag set, `update_player_input` zeroes the stick
and every button, so Mario can't move at all. (Read from the code; not run.)

### Why the swap timing makes it happen

Frame order: `update_workers` (the partner-swap worker), then `update_scripts` (Laki's PutAway), then
`update_encounters` (the battle hook), then `update_player` (menus).

1. **Mario must touch the enemy himself.** If the enemy first-strikes, the action becomes ENEMY_FIRST_STRIKE and the
   menu refuses to open.
2. **Press C-right on the contact frame.** Contact disables input, but Laki's riding input was already copied into
   `gPartnerStatus` earlier that frame by the worker. The menu opens during the battle wind-up.
3. **The battle start time is fixed.** The hook and the switch to battle happen 41 game frames after contact in this
   room, whatever the menu is doing.
4. **The menu adds fixed delays.** Picking a partner closes the menu 15 frames after A. The swap worker starts PutAway
   on the next frame.
5. **PutAway itself takes time.** It needs one setup frame, then moves Mario until a downward raycast from his head
   finds floor. On flat ground that's 13 frames, longer than the window allows.
6. **So the ground has to be higher.** With floor at least ~18 units above Laki's within his radius, `FINISH_1` runs
   on PutAway's second frame. `clippy_dismount_map.py` found such spots on the nok_13 stumps (y 50) next to the y 75
   plateau. (The 18 units come from Mario riding ~12 above the floor, plus the 6 he rises on that frame.)

Putting it together: contact on frame C, C-right on C, cursor move, A on C+23. The menu closes on C+39 and PutAway
starts on C+40. On C+41 PutAway runs `FINISH_1` (counter 0), then the hook kills it and calls Laki's `pre_battle`
(counter -1).

`clippy_verify.py -660 68 -660 50 23 -80` reproduces this. For this check only, Mario/Laki and the Koopa were placed
with RAM writes.
- With A on C+23, the log reads counter **-1**, flag 0, as the battle starts.
- With A on C+16..C+22 the hook kills PutAway before `FINISH_1`, so only `pre_battle` re-enables (counter 0).
- With A on C+25 or later the menu is still open when the battle starts and no swap happens.

**After the battle.** In every run where the new partner came out during the battle load (counter -1 or 0), the field
came back stuck. This was true whether the battle was fled (`clippy_flee.py`) or won (`clippy_win.py`, which forces
the win with RAM writes). The stuck state:
- the encounter sits in post-battle (`gEncounterState` 5);
- time stays partially frozen;
- `inputDisabledCount` stays at 2.

The cause: the swap worker's take-out step had set a partial freeze and disabled input. `partner_handle_after_battle`
then killed the take-out script and reset the command to INIT, so the step that undoes both never ran. The counter was
still -1 in those runs.

I haven't found a battle exit in this setup that avoids the softlock. That's why there's no video of Mario walking
around in clippy.

### Goombario and Bombette

- **Neither can create clippy on their own.** Neither one touches the counter or the flag: no
  `disable/enable_player_static_collisions` call anywhere in goombario.c or bombette.c. The imbalance needs Laki's
  mount state. Goombario or Bombette can only be the partner you swap *to*; the -1 run above swapped to Goombario.
  Picking Bombette (cursor up) goes through the same code.
- **Jump during Goombario's text: works.**
  - Press C-down and A on the same frame. `check_input_use_partner` runs before `phys_update_action_state`, so the
    tattle starts and the jump also starts.
  - The tattle disables input, so Mario's air movement is zeroed. Same rule as the Bombette ledge case: `curSpeed`
    stays 4.00 but x doesn't change.
  - Mario hops in place and lands while the text box opens.
- **Goombario text in battle: not reproduced.** (`goombario_battle_text.py`)
  - C-down 2 or more frames before contact: the tattle sets a partial time freeze, which turns on
    `GLOBAL_OVERRIDES_DISABLE_BATTLES`. No contact can register while the text is up.
  - C-down 1 frame before contact: the contact's input lock makes the tattle cancel itself at the end of its 3-frame
    delay.
  - Closing the text with the Koopa next to Mario: the battle starts only after `TattleEnd`, with no text left.
- **JP-only Goombario quirk (a lead, not tested).** In the JP build, `SelectTattleMsg` returns early when Goombario
  isn't grounded, without setting LVar0 = -1.
  - The script then sees MSG_NONE and runs `TattleEnd`.
  - `TattleEnd` sets time freeze to NONE unconditionally and clears `actingPartner`.
  - So C-down while Goombario is mid-air (following a jump) can drop a time freeze someone else set.

Files:
- **Scripts:** `clippy_scan3.py`, `clippy_dismount_map.py`, `clippy_verify.py`, `clippy_flee.py`, `clippy_win.py`,
  `clippy_corner_test.py`, `goombario_battle_text.py`.
- **Data and figures:** `data/nok13_collision.json`, `figures/nok13_floor_map.png`.
- **Local states (not committed):** the nok_13 states come from `make_state_room.py`
  (`PRA_MAP=nok_13 PRA_AREA=6 PARTNER=8`), then a real partner-menu swap to Lakilester.

### Update: clippy with no position edits, by running away (and why my first attempt softlocked)

The working method: **hold the partner menu open through the battle.**

1. Ride Lakilester into an enemy so that Mario touches it (no first strike).
2. Press C-right on the contact frame. Laki's input is copied into `gPartnerStatus` before the contact locks input,
   so the menu opens during the battle wind-up. Leave it open.
3. When the battle starts, Laki's `pre_battle` runs: counter 1 → 0. It keeps `MountState` and
   `PlayerCollisionDisabled` set.
4. The battle saves the world's time-freeze mode on entry and restores it on exit (`state_battle.c`,
   `SavedWorldFreezeMode`), so the popup menu comes back with the field. Run Away (or win).
5. On the field the partner menu is still open. Pick Goombario or Bombette.
6. Laki's PutAway still sees him mounted, takes the dismount path, and `FINISH_1` re-enables collision because
   `PlayerCollisionDisabled` is still set: counter 0 → **-1**, flag clear.
7. No time freeze or input lock is left over, so Mario walks normally with the counter at -1.

Only C-right on the contact frame is timed. The partner can be picked whenever you like after the battle.

`clippy_natural.py` / `clippy_video.py` do this on nok_13 from the south approach to the Koopa. The only RAM writes
are the Lucky Star flag (`PlayerData.hasActionCommands`, +0x0A) and an equipped Spike Shield (item 229). In that run
the Koopa touches Mario again during the swap; running from that second battle leaves the counter at -1.

**Why the earlier attempts softlocked.** They picked the partner *before* the battle took over (A on C+16..C+25).
The swap worker had then set `TIME_FREEZE_PARTIAL` (put-away / take-out). The battle saved that mode at entry and
restored it on exit. The swap never finished, because `partner_handle_after_battle` kills the running partner script
and resets the command. So the freeze stayed on and suspended the enemy's defeat script, which the
fled/won post-battle code waits for: softlock.

**What clippy does here.** `clippy_wallcross.py` walks to 112 grid points on the nok_13 plateau and stumps with no
teleports. From each it holds 24 directions for 90 frames, with or without spins. Each run is repeated with the
counter written back to 0 as a control.
- Result: 1 wall crossing in 3,552 clippy runs, 0 in 3,408 control runs.
- The hit: from (-520, 50) on the y 35 stump, hold world yaw 285 with a spin every 30 frames.
  - The control is pinned against the y 50 stump's side at (-597.1, 50.6) and stays there.
  - In clippy the skipped push-out lets Mario sit about 13 units further in, at (-603.6, 37.9).
  - The next spin pushes him into the stump, the game starts a step-up, and he falls through the floor (y -2,091 by
    frame 49) until the void respawn.
- Video: `clippy_clip_video.py`.

Scripts: `clippy_natural.py`, `clippy_video.py`, `clippy_clip_video.py`, `clippy_wallcross.py`; `clippy_verify.py`
and `clippy_flee.py` updated.

### Goombario tests (JP)

Tattle timeline (`SelectTattleMsg`, goombario.c). Frame order is scripts, then encounters, then player.

| Frame | What happens |
|---|---|
| C-down frame | The tattle disables input. |
| next 3 frames | Waits. |
| next frame | Commits only if nothing else raised `inputDisabledCount` meanwhile. |
| frame after | Sets `TIME_FREEZE_PARTIAL`, which blocks new contacts, and shows the text. |

**Hold B + C-down: Goombario swaps sides.**
- Mechanism:
  - With B held, each tattle closes as soon as it opens.
  - After every tattle, the follow code's side-step (`partner_walking_follow_player` state 5, `D_8010CFCA` = 2) walks
    him at 2 units/frame to `tetherDistance - 10` units beside Mario, perpendicular to the camera.
  - The side flips with Mario's sprite facing, so he alternates sides.
- That walk checks only for spikes and lava, never for a missing floor.
- Repeated every 100 frames at the mac_01 west out-of-bounds edge (`goomb_ledge.py`, Mario placed ~2 units inside
  the edge), he walks straight off it.

**C-down while Goombario is in the air off that edge** (`goomb_ledge_scan.py`, presses on every other frame of the
fall, 0 to 40):
- The JP build of `SelectTattleMsg` returns early when he isn't grounded, without setting LVar0. Script variables
  start at 0 (`start_script`), so LVar0 is MSG_NONE and the script runs `TattleEnd`.
- No text opens and input is never disabled. `TattleEnd` sets time freeze to NONE and clears `actingPartner`.
- He falls until he is more than 1,000 units below Mario, then the follow code puts him back on Mario
  (~44 frames after leaving the edge).
- Nothing else changed in any of the runs. This early exit only matters if something else has frozen time at that
  moment.

**Goombario's text during a battle start: reproduced** (`goomb_battle_text2.py`, `figures/goombario_text_into_battle.png`).
- Setup: nok_13, Mario walks at the Koopa, which notices him and charges (contact on game frame 145 with no
  C-down).
- With C-down on frame 140 (5 frames before contact) the tattle's check passes on frame 145, before the contact runs
  that same frame. The battle starts and the tattle still opens its text box.
- One frame earlier and the tattle's freeze blocks the contact (no battle). Any later and the contact makes the
  tattle cancel itself.
- The map tattle shows next to the "First Strike!" banner and stays through the battle star-wipe.
- Goombario's `pre_battle` (partner action state ≠ NONE) closes it with `cancel_current_message`, turns the freeze
  off and re-enables input, so the text doesn't stay in the battle scene itself.

**Tattle at a loading zone** (`goomb_lz_tattle.py`, nok_13 west exit):
- Any C-down before the trigger frame stops Mario (the input lock zeroes the stick), so he never reaches the exit.
- On the trigger frame, the map change wins. No overlap was found.

#### Retest with Goombario's battle tutorial already done

**Making the state.** One real battle with Goombario out (nok_13 Koopa): the tutorial text pages through, Goombario
"does nothing", and Mario runs away (Strategies has only "do nothing" and "run away" when Goombario is the only other
partner).
- That sets save byte `+0x1090` bit 1 (`GF_Tutorial_SwapTurnOrder`). The next battle opens straight on Mario's menu.
- New base states (local): `nok13_goomb_tutdone.st`, and `mac01_goomb_tutdone.st` (the mac_01 Goombario state with the
  same bit set).
- Scripts take `GSTATE=` to use them.

| Test | Result |
|---|---|
| Text during a battle start | Same rule: C-down exactly 5 frames before the contact (C-down frame 109, contact 114). The map tattle shows next to "First Strike!" and through the star-wipe. The battle opens on Mario's menu with no text. Running away leaves the same state as a battle without the tattle (input 0, freeze 0, `actingPartner` 1 either way). |
| Hold B + C-down at the mac_01 edge | Same: Goombario side-steps off on frame 107. |
| C-down while he falls | Same: nothing opens, nothing changes, he is put back on Mario. |
| C-down + A same frame | Same: Mario hops in place, speed 4.00 stored, text opens mid-air. |
| Loading zone | Same: any earlier C-down stops Mario. In one run the chasing Koopa touched him exactly 5 frames after C-down, so it was the text-during-battle-start case again, not a loading-zone effect. |

## Ruins Stones Skip (isk_11, Stone Puzzle Room) — work in progress

**Goal:** reach isk_19 (Boss Antechamber, below the room) without solving the stone puzzle.

**Room layout.** Before the puzzle is solved, a −520 floor covers the hidden staircase. The isk_19 exit is a
`TRIGGER_FLOOR_ABOVE` on collider 13: a −910 floor at x 188–252, z 500–564. That trigger fires whenever the floor
directly below Mario is collider 13, even in mid-air.

**Confirmed clip** (Laki's speed forced with a RAM write for this test):
1. Stand on the −575 step (the 2nd from the bottom) at x ≈ 316–328.
2. Mount Laki (C-down) with his move speed in a band:

   | x on the step | Speeds that clip |
   |---|---|
   | 316 | 92–110 |
   | 320 | 96–110 |
   | 324 | 100–110 |
   | 328 | 110 |

   About 130 or more misses again.
3. The mount's landing point (4 test moves of that speed: north, east, south, west) ends south of the front edge, so
   Mario rides Laki off into the void.
4. Hold the stick toward (225, 540) while falling. Once Mario is below the upper floors, the floor under him is
   collider 13 and the game loads isk_19 (map index 16) after about 40 frames.

**Where the speed comes from** (`partner_flying_follow_player`, case 0).
- *Pushing Laki away from a frozen target:*
  - Fill the 40-entry move history while standing still; Laki idles in follow state 5.
  - Then push him with stop-and-go taps. `partner_do_player_collision` moves him 1 unit away from Mario plus 2 units
    along the camera, with no collision test.
  - His follow target stays frozen at the start spot.
- *The speed ramp:* once Mario is more than 40 units away (the tether), Laki leaves state 5 and dashes toward the frozen
  target. If he is above Mario, his speed grows by distance/16 per frame up to distance/4.
- *Why the window is narrow:* the mount uses his speed from the C-down frame, so the input window is the frames where
  that speed is inside the band.

**Natural setup so far:**
- Start against the back wall just left of the leftmost pedestal. A greedy stop-and-go push (`isk11_greedy_push.py`)
  gets Laki across to the north-east corner, (266, 452), 377 units from his frozen target, with no RAM edits.
- The camera part of the push always nets north, so he can't be pushed down toward the steps.
- When Mario walks to the step, Laki leaves idle about 10 frames in. His dash peaks near 49 (still climbing when it was
  cut off) before he collides and switches follow states. He then returns at only about 13. So the clip speed isn't
  reached on the step yet.
- Still missing: the runners' exact route, and the 2-frame-window variant.

Files: `isk11_mount_map.py`, `isk11_push.py`, `isk11_greedy_push.py`, `isk11_release.py`, `data/isk11_collision.json`,
`figures/isk11_map.png`.

### isk_11 clip map: where, at which mount speed

**Method** (`isk11_clip_map.py`, figure `figures/isk11_clip_map.png`, data `data/isk11_clip_map*.jsonl`):
- Every standable spot on an 8-unit grid (1,408 spots).
- Laki mount speeds 4–160 in steps of 4 (RAM-forced).
- Mount landing points over void or a much lower floor were replayed with Mario steering toward the exit floor. A hit
  means isk_19 loaded.
- 110 spots clip, all on the right side: the −550 / −575 steps and the −600 floor by the E2 exit.
- The bands below were then refined in steps of 1 at the key columns.

| Spot | Floor | Speeds that clip |
|---|---|---|
| x 316, z 498–562 (the RTA spot, 2nd step from the bottom) | −575 | 92–122 |
| x 324 | −575 | 99–123 |
| x 360–364, z 458–530 | −600 | 57–61 only |
| x 334 | −600 | 99–115 |
| x 342–358 | −600 | 105–109/114 |
| **x 370, z 458–538** | **−600** | **104–164 (widest band)** |
| x 376 | −600 | 110–136 |
| x 388 | −600 | 140–148 |
| x 406 | −600 | 116–118 and 132–164 |
| x 268–284 | −550 step | 108/116/124–160 |

The −575 step band is about 30 speeds wide. Standing at x ≈ 370 on the −600 floor gives a band about 60 wide
(104–164), so a speed ramp passing through it would stay inside for more frames.

### Lakilester remount speed: plain vs spin + 1-frame jump

Test spot: isk_11 west −520 floor, holding right the whole time, no RAM edits (`laki_remount_speed.py`, video
`laki_remount_video.py`). The C-down frame is counted from the dismount press, which is frame 1.

| Method | Inputs | Speed the mount reads |
|---|---|---|
| A | dismount, keep holding, C-down on frame 35 | **25.82** |
| B | dismount, spin (Z) on the landing frame 17, 1-frame A on frame 25, C-down on frame 35 | **31.62** |

**Delta: +5.80 (about +22%).**

- **Plain remount (A):** Laki's speed is about 1 until he starts chasing. It then peaks on that single frame and
  falls by about a quarter each frame after: 19.4, 14.5, 10.9, …
- **Spin + jump (B):** the best results all keep the C-down on the same frame. Later jumps give more speed, up to
  jumping 8 frames after the spin.

With **Speedy Spin** equipped (RAM, item 287; `SPEEDY=1`), same spot and inputs:

| Method | Speedy Spin | Speed the mount reads |
|---|---|---|
| A (plain remount) | not used | 25.82 |
| B (spin + 1-frame jump, same frames) | yes | **37.20** |

- B vs A with Speedy Spin: **+11.38**.
- B with vs without Speedy Spin: **+5.58** (31.62 → 37.20).

### Detailed clip map (right side) and the speed-60 gap

**Detailed map** (`figures/isk11_clip_map_detail.png`, data `data/isk11_clip_map_detail.jsonl`):
- Coverage: x 240–440, z 370–600 on a 4-unit grid, mount speeds 2–200 in steps of 2. Mario could stand at 1,026
  of those spots, and 541 of them clip.
- **No spot clips below speed 57.** The only low band is the x ≈ 360–364 column on the −600 floor (57–61; this
  step-2 grid only sees 60). The same spots clip again at 106.
- **The most forgiving spots** are the x ≈ 368 column on the −600 floor: anything from 94 to 200 clips.
- The RTA spot (x 316, −575 step) needs about 92 up to the low 120s. Spots further left on that step need about
  150 or more.

**Speed-60 gap** (`isk11_gap.py`, Mario at x 364, z 490):

| Mount speed | Where the mount lands Mario | Result |
|---|---|---|
| 30–59 | back on the −600 floor, 7–14 units from where he stood (about (358, 520) at 37) | no clip |
| 60–61 | about (365, 588), off the floor | falls, isk_19 loads |
| 62–63 | off the floor, but Mario never drops below the floor | no clip |
| 64 | back on the floor | no clip |

There's no gradual gap to close. One of the mount's four test moves only gets past a wall corner once the speed
reaches 60, so a remount speed of 37 (spin + 1-frame jump with Speedy Spin) doesn't come close.

### The RTA ending, brute-forced (`isk11_return_brute.py`, data `data/isk11_return/`)

**What the RTA video does** (frame by frame):
1. Push Laki across the back wall and up to the lock ledge (y −470).
2. Mario drops to the bottom floor (−600), which runs under the ledge. Laki waits up top while Mario stays within
   40 units horizontally. `dist2D` ignores height, so the tether still holds.
3. Mario steps away and Laki leaves: he flies and hops west, back to his frozen target at the push start. On the way
   he can hit a wall and drop into hop states 1/2, but those still follow the stale history, so he keeps going.
4. At the frozen target he turns around. He then comes back in low from the bottom left over the void under the
   stairs.
5. Mario C-downs on the frame Laki's speed is in the clip band. Laki can still be far away: the mount only reads his
   speed.

**Laki's return speed.** It peaks on the turnaround frame at about distance/4 + distance/16. After that it drops
about 30% per frame: for example 124.7 → 85.4 → 59.1 → 41.3. So the input window is however many frames of that
sequence land inside the spot's clip band.

**Method** (exploration):
- The post-push spot is a RAM placement: Laki at (410, −549, 445), Mario at (390, 475) on −600. Everything after
  that is inputs.
- The frozen target is set by where the push starts (`isk11_make_ring.py`, env SX).
- C-down was tried on every frame around the return, then Mario steers toward the isk_19 exit floor.

| Frozen target x (push start) | Spot | Speeds read on consecutive frames (✔ = isk_19) | Frames that clip |
|---|---|---|---|
| −104 (−110) | step −575, (320, 520) | 118.7 ✔, 81.0 | 1 |
| −104 (−110) | step −575, (314, 530) | 117.4, 79.6 | 0 |
| −145 (−150) | step −575, (315, 530) | 124.3 ✔, 89.2 | 1 |
| −145 (−150) | step −575, (320, 521) | 126.1, 90.7 | 0 |
| −186 (−190) | step −575, (315, 530) | 134.6, 96.0 ✔ | 1 |
| −186 (−190) | step −575, (320, 521) | 137.9, 103.4 ✔ | 1 |
| −145 (−150) | floor −600, (367, 520) | 134.1 ✔, 93.7 ✔, 64.5 | **2** |
| −186 (−190) | floor −600, (368, 521) | 144.9 ✔, 102.9 ✔, 70.8 | **2** |
| −104 (−110) | floor −600, (365, 545) | 124.7, 85.4 | 0 (x ≈ 365 is in the narrow x 364 column) |
| −145 (−150) | floor −600, (366, 546) | 131.1 ✔, 91.6 | 1 |

**Conclusions:**
- **The RTA step is a 1-frame trick at best.** Its band is about 92–122, so its top is only about 1.33× its bottom,
  while Laki's speed drops about 1.43× per frame. At most one frame can land in the band, and with a bad turnaround
  distance none does.
- **A 2-frame window exists on the bottom floor at x ≈ 367–368, z ≈ 520.** There, anything from 94 to 200 clips. Two
  consecutive frames both clip once the turnaround peak is about 134 or more: 134 → 94 or 145 → 103. That needs the
  frozen target about 40+ units further left than a push starting at x −110, so start the push about 40–80 units
  further left.
- **The column is narrow.** x 364 only clips at 60 and 106, and x 372 needs 132+. So the 2-frame spot is a
  ~4-unit-wide strip.
- **The release is fragile.** If Laki's hop lands close to Mario, he switches to catch-up (state 15) and loses the
  frozen target, and nothing reaches clip speed. That happened in the runs at (368, 500) and at (368, 520) with the
  −110 target.

### Building the 2-frame setup with real inputs (work in progress)

**Push (works, no RAM edits).** Start the push 40 units further left: Mario idles at (−150, 508) until the history is
full (`SX=-150 isk11_make_ring.py`), so Laki's target freezes at (−145, 523). Then:
- `isk11_greedy_push.py` pushes Laki to (266, 452), 417 units from the target.
- With jump actions added (`JUMPS=1 GOAL=330,400`), it pushes him up onto the lock ledge, (330, −457, 421), 486
  units from the target. That is further than the 472 units the fake placement test had.

**Release (not solved yet).** Every real release so far loses the frozen target (`data/isk11_release2/`, max Laki
speed 42–50):
1. **Mario's direction.** When Mario leaves the 40-unit tether, follow state 5 skips every history entry whose
   direction is more than 90° from Mario's direction. If Mario leaves to the south-east, the far-west target gets
   skipped and Laki just follows Mario. He has to leave roughly south or south-west of Laki (runs `L1–L4` vs `S1–S4`).
2. **The hop.** Leaving south works for the direction, but Laki's dash west clips the back wall corner around x 265.
   He drops into a hop toward the next stale history entry, whose height is −520. From −457 that hop lasts only a
   frame or two, and it ends less than 40 units from where it started. A hop that ends that close switches him to
   catch-up (follow state 15), which clears the history.
3. **Why the fake test worked.** There Laki started low, (410, −549, 445) over the −600 floor east of the lock ledge.
   His hops climbed toward −520, so each lasted about 14 frames (70 units). He kept hopping west until he reached the
   target.

A ledge scan (`isk11_ledge_scan.py`, `data/isk11_release2/ledge_scan.jsonl`, partial) found clean flights only from
the far back corner, around (294–302, 392–400).

Still needed: a real way to put Laki either low on the east side of the lock, or somewhere on the ledge with a clear
straight line west.

### Inputs-only clip (no RAM edits after `isk11_laki_ready.st`)

Replay (`isk11_explain_record.py full580`):
1. Walk to (−150, 580) and wiggle until the history is full, which freezes Laki's target at about (−139, 576).
2. Stop-and-go push: `data/isk11_inputs_only/push_s580.st.json`.
3. Jump push onto the lock ledge (`ledgeA_s580.st.json`), then to its front edge (`ledgeB_s580.st.json`). Mario ends
   on the bottom floor at (370, 470) with Laki still on the ledge.
4. Step to (358, 484), still inside the tether, then walk toward (368, 505). Laki flies back west.
5. C-down on release frame 10: the mount reads 134.5, and holding toward the exit floor loads isk_19.

**Window:** 1 frame. The speeds are 134 on frame 10 and then 92.6 on frame 11. The x ≈ 368 column needs at least 94, so
frame 11 misses by about 1.5. A frozen target slightly further west should lift both frames over 94 (in progress).
Grid of exits, stops and frames: `data/isk11_inputs_only/cdown_grid.jsonl`.

### 2-frame window, inputs only

Same route as the 1-frame clip, with the history filled 30 units further west:
1. Walk to (−180, 580) and wiggle until the history is full. Laki's target freezes at (−167, 572).
2. Push: `data/isk11_inputs_only/push_w180.st.json`.
3. Lock ledge: `ledgeA_w180.st.json`.
4. Ledge edge: replay `ledgeB_s580.st.json` (`isk11_replay_actions.py`). This ends exactly like the 1-frame setup: Mario
   on the bottom floor at (370, 470), Laki on the ledge at (333, −470, 455). Laki is now 513 units from his target
   instead of 487.
5. Step to (358, 484), then walk toward (366, 498).
6. C-down on release frame **10** (mount speed 140.1) or **11** (96.5). Both load isk_19 (verified with full replays,
   `isk11_explain_record.py full` with SX=-180 PUSH=… LA=… S=366,498 CF=10/11).

**Why it works:** Mario stays in the x ≈ 368 column, which clips at 94–200, on both frames. The frame after the
turnaround always reads about 0.69× the peak, so the peak has to be at least about 137. That's what the extra 26
units of distance buy: with the target at x −150 the peak was 134 → 92.6, which is 1 frame.

Also: stopping at (365, 502) gives 2 frames. Grid: `data/isk11_inputs_only/twoframe_grid_w180.jsonl`.

### Why Laki can be pushed "backwards" (facing the opposite way)

**Where the push comes from.** Partners skip the normal NPC push-out (`npc_do_player_collision` returns early for
`NPC_FLAG_PARTNER`). The only thing that moves Laki when Mario touches him is `partner_do_player_collision`
(`partners.c`), which `partner_flying_update_motion` calls every frame:
- It projects Mario and Laki to the screen and checks that they overlap there: horizontally, vertically, and within 4
  units of depth.
- If they do, it moves Laki 1 unit straight away from Mario (`npc_move_heading`), then 2 more units along the camera
  yaw (`add_vec2D_polar`).
- It sets his position directly. There's no wall test, his AI isn't involved, and his `yaw` / `renderYaw` aren't
  touched.

**Why his facing never changes.** In follow state 5 (idle next to Mario) the follow code only adjusts his height. It
never changes his yaw, unless the reposition flag `D_8010CFCA` is set (it stays 0 during the push). So Laki keeps the
facing he had when he came to a stop, and the push slides him without turning him. In the RTA clip he stopped facing
left (he had followed Mario leftwards), so he gets shoved right while still facing left.

**Measured** (`isk11_facing_probe.py` and a 12-direction test, inputs only):
- Laki was brought to a stop from 12 directions, so he idled with yaw 9–278° and both sprite facings (renderYaw 165
  and 345).
- Mario then stood down-left of him and did five up-right taps.
- Every case pushed him 24–38 units at about 31–45°, with no dependence on his facing.
- His yaw was identical before and after.
- `D_8010CFCA` stayed 0, so the side-follow mode isn't involved.

**Practical consequences:**
- The push only happens on frames where the two overlap on screen at the same depth. At the back wall Mario sits about
  7 units nearer the camera than Laki (Laki is wider), so walking along the wall never touches him.
- A tap that stops next to him gives 2–3 push frames of about 2.4 units each. Then he's out of overlap until Mario
  closes in again.
- The 2-unit camera part points slightly right in this room (camera yaw about 13°), so a push always drifts him into
  the back wall and a little to the right.

### Out-of-bounds partner flicker / "stuck inside Mario"

**Mechanism** (`partners.c`, `partner_flying_update_motion` and `partner_flying_follow_player`):
- In follow state 0, Laki moves 1/8 of the way each frame toward his history target's height (`y += (histY + 20 - y)
  * 0.125`).
- After that, if he is more than 1000 units above or below Mario, he is placed exactly on Mario. His target and his
  follow state are not reset.
- An out-of-bounds fall writes extreme heights into the history. After the respawn his target is one of those
  entries, at a height gap H from Mario:
  - **H < 1000:** normal following.
  - **1000 < H < 8000: flicker.** He leaves Mario for n − 1 frames and snaps back on frame n, where n is the first
    integer with (7/8)^n < 1 − 1000/H. That gives n = 9 at H 1500, 6 at 2000 and 3 at 4000.
  - **H > 8000: stuck inside Mario.** H/8 is already more than 1000, so he snaps every frame. This is the "glued"
    state above.
- If a snap lands during a hop, it zeroes the hop's gravity. The hop never lands, and he drifts instead (the stuck
  hop above).

**Mount effect:**
- With the target above Mario, his speed is 3 + D/16 on every frame, where D is the horizontal distance from Mario to
  the stale entry (`glue_speed.py`). So the C-down has no timing window, and the mount teleport uses that speed.
- With the target below Mario, his speed is capped near 6.

**isk_11, inputs only (`isk11_oob_explore.py`, `isk11_oob_scan.py`):**
- **The hidden y −910 floor under the room**, reached by riding Laki after the 2-frame mount and steering to
  (100, 560): Laki follows normally in all 8 directions, walking and jumping. It is real floor, so the history never
  holds extreme heights.
- **Riding into the void**, steering south after the mount: they fall to y −1740, the game respawns them and
  auto-dismounts Mario, and Laki's catch-up state (15) clears his history. No glitch.
- **Not found yet:** an inputs-only way in this room for Mario to fall while Laki is *following*. That is what the
  glitch needs.

### mac_01 reproduction: flicker, snaps and the mount (`mac01_flicker.py`, `mac01_mount_scan.py`, `mac01_record.py`)

**Setup.**
- Mario is teleported once (RAM) onto the out-of-bounds grass by Rowf's shop, at (−480, 20, 368).
- Everything after that is inputs: walk south off the wall-less edge and stand still after the respawn.

**What happens** (game frames counted from the start of the walk):

| Frame | Event |
|---|---|
| 0–110 | Mario falls to y −1073, then the uncapped fall integrator throws him up to y 18,970. Every frame goes into the full history ring. Laki follows him up. |
| 111 | Respawn at (−480, 20, 408). Laki is still about 19,000 units up. |
| 112 | **Snap:** more than 1000 apart, so Laki is placed on Mario. |
| 113–163 | His target is an old entry at y −857, below Mario, so his speed is capped at 4–6. He dives through the ground to y −207 and flies around under the floor (invisible). |
| 164–165 | The next entries are at y 6,298 and 10,047, so he rises about 740 units in one frame. |
| 166 | **Snap** again. |
| 167+ | The ring reaches Mario's spot, and he gets stuck jittering 14–15 units from Mario at speed 1.5–2.25. This is the "stuck and drifting" state above, the "stuck inside Mario" look. |

**Mount, C-down on every frame after the respawn:**
- Most frames read 4–6 (target below Mario), or about 2 (stuck jitter). The mount then moves Mario 2 units.
- **Frame 166 (the second snap) reads 77.96.** That is 0.25 × the 312-unit horizontal gap, because on that frame
  Laki is above Mario and far away.
- That mount teleports Mario 40.6 units and drops him through the floor, to (−520, −231, 406) and still falling.
- So the high speed lasts exactly one frame, the snap frame. The sustained 3 + D/16 case only happens when every
  entry is far above Mario.

Video: `mac01_oob_laki_flicker.mp4` (part 1: the flicker; part 2: the snap-frame C-down).

## Super Block with only Goompa (omo_11): uninitialized partner menu

**The bug** (`world/common/entity/SuperBlock.inc.c`):
- `SuperBlock_CountEligiblePartners` loops over partner slots 1–11, so Goompa (5) counts as eligible.
- `SuperBlock_ShowSelectPartnerMenu` builds entries only from the 8 upgradeable partners.
- With only Goompa, `numEntries = 0`, and the 0x330-byte `heap_malloc`'d PopupMenu keeps whatever was in that
  memory before.

**How the menu reads it** (`8a860_len_3f30.c`):
- The cursor starts at `numEntries − 1 = −1`. Pressing down moves it to 0, and up wraps back to −1.
- Pressing A needs `enabled[cursor]` to be nonzero, and the result is `cursor + 1`:
  - **Cursor −1** checks +0x188. Its result is 0, which the script treats as "still choosing": the softlock.
  - **Cursor 0** checks `enabled[0]` (+0x18C). The partner is `userIndex[0]` (+0x108).
- `SwitchToPartner` runs before the "Upgrade?" yes/no prompt.

**Measured** (`make_state_omo.py`: omo_11 entry 0 with Goompa only; `omo11_superblock_probe.py`: Mario teleported
onto platform 22 under the block, then inputs):
- **Baseline:** the block is at 0x80318D60, with +0x108 = 0x00020000, +0x18C = 0x000F0000 and +0x188 = 0x01000000.
- **World C-left / C-right menus can't seed it.** They use a static PopupMenu at 0x8010CB88, not the heap. Seven
  items left a correct `userIndex[0] = 3, enabled[0] = 1` there, but not in the heap.
- **Just before the malloc**, only two free blocks are at least 0x340 bytes: 0x80318D50 (0x4390) and the tail.
  Best-fit takes the first.
- **Dust-action search** (`omo11_dust_search.py`, 316 runs, `data/omo11/dust_search.jsonl`):
  - Hammer swings, jumps, spin jumps and runs before the hit move the block across 19 addresses
    (0x80318BE0–0x8031C160).
  - 14 distinct values appeared at +0x108, mostly 0. **No 3 yet.**
- **Caveat:** this state enters through a warp from nok_14, so its leftover memory is not what a real run brings in
  from omo_10 or omo_12.

### APG from the real route (omo_10 → omo_11 east entrance, inputs only)

**Route** (`omo10_to_omo11.py` → `omo11_route2.py` → `omo11_route3.py`; collider heights are read only to time
hops):
- omo_10: hold toward the west loading zone.
- omo_11, east half: ledge 14 → bobbing platform 54 → ledge 15 → wheel → ledge 20 → bobbing 57 down → floor.
- **The back lane can't reach the Super Block.**
  - Block 30 (x −430…−360, y 140) spans the whole depth, and block 22 is 210 high.
  - Mario's jump gains only about 38 units.
- **Front lane** instead: step 27 (y 35) → bobbing 60 (58→140) → top of block 30 → bobbing 63 (140→210) → hop
  onto block 22 → under the block.
- **Shy Guy:** it wanders right next to step 27 and chases at speed 5. `omo11_route3.py` leaves when its position
  lets Mario go behind block 22 and come at step 27 from the west. It tries departures 20 steps apart, the way a
  runner would watch it.
- `apg_pipeline.sh` runs the whole thing and prints the menu fields.

**Which option swaps** (one labeled diagnostic with the two fields written by hand):
- With `userIndex[0] = 3, enabled[0] = 1`, pressing **down, A** switched `curPartner` to 3 (Bombette).
- A at the starting cursor (−1) returns result 0 and hangs.
- So the target is +0x108 = 3 and +0x18C ≠ 0. Nothing in the searches below writes RAM.

**Where the menu lands, and what decides the two words:**

| Menu address | What the two words come from | Partner id read |
|---|---|---|
| 0x80318BE0 (most common) | A 0x3270-byte image buffer of 4-bit pixels (pointer at 0x800A1E4C), allocated around the hit and freed just before the menu (`omo11_lastwriter.py`, `data/omo11/route_lastwriter_8be0.jsonl`) | 0 every time |
| 0x80318E40 (hit right on arrival) | +0x108 is the Super Block sparkle (`stars_shimmer`, 5 parts) part 4 counter. The hit lets the current sparkle finish, so it always ends on 7. +0x18C is Mario's walking-dust data, unused bytes, 0 | 7 (Sushie), disabled |
| 0x80318F70 | A 0x170 block made by a hammer swing, whose +0x28 counts 1…12 and is freed at 12 | 0, or 12 at most |
| Others (…8D60, …8DB0, …9FA0, …A080, …) | Allocation headers or float fields | No small ids |

**Searches from the real state, all inputs only:**
- **Approach grid** (`omo11_apg_grid.py`, 468 runs): walk 0–19 steps east or west, come back, wait 0–11 frames,
  jump.
- **Fixed waits** (`omo11_apg_scan.py`, 160 runs): wait, or jump / hammer / spin first.
- **Random in-room sequences** (`omo11_dust_search.py`, 309 runs).
- **Frame-by-frame hole watch** (`omo11_apg_watch.py`, 100 sequences): checks every frame whether any free hole
  ≥ 0x330 has 3 at +0x108.
- **Every hole the menu could have taken** at allocation time (`omo11_apg_holes.py`, `data/omo11/route_holes.jsonl`).

None produced a 3.

**Why in-room dust can't do it:**
- Every effect spawned in the room runs to completion, so it is freed holding its *final* counter: sparkle 7,
  hammer block 12, walking dust −1 with index 15/17.
- Values that are still mid-animation only get left behind when the effects are cut off, which happens at a room
  transition.

**omo_10 leftovers:**
- Diagnostic: omo_10's free heap was filled with an address marker on its last frame, then the route was run.
- The marker survives only in the untouched heap tail (≥ 0x8032161C) and a few small spots. Nothing survives in
  0x80318B00–0x8031A300, where the menu lands.
- The tail is reachable only if every other hole ≥ 0x330 is gone at the hit. In 900+ runs the tail was never the
  best fit.

**Which ids switch** (`omo11_apg_idtest.py`; diagnostic only: id written into the open menu with enabled = 1,
then down, A, then A through the prompts):

| Id written to +0x108 | Result |
|---|---|
| 1–11 | Switch works and the game keeps running. This includes Goombaria (10) and Twink (11). |
| 0 | Hang |
| 12 | Divide by zero, which kills mupen64plus. This is the case the Wii VC is said to tolerate. |
| 13, 255, −1 | Hang |

- **Enabled** (+0x18C): any nonzero value works.
- **The selected entry's other fields** (name, icon, description) are drawn when the cursor moves onto it. With junk
  there, the game froze on the down press (`omo11_apg_select.py`, menu at 0x80318DB0).
- **Reported switches:** Kooper (2) and Sushie (7) both fall in the 0–7 range of the sparkle counter that sits at
  +0x108 when the menu is at 0x80318E40. That makes the sparkle counter the likely source.

### APG after saving at the omo_10 save block (power-on → load the file → rush)

**Setup:**
- `omo10_save.py` saves at the omo_10 save block (150, 60, 55).
- `boot_load.py` powers on with that save file and mashes A through the title and file select. Mario is back at
  the save block about 600 frames after power-on, on a fresh heap.
- `apg_save_brute.sh W…` rushes to the Super Block after idling W steps (2 frames each) and runs an approach grid
  (`data/omo11/save_rush_grid.jsonl`).

**Results** (30 rushes, 4,980 menus):
- **Not consistent across idle times.** Where the sparkle effect ends up depends on timing: its data was seen at
  0x80318CA0, 0x80318DB0, 0x80318DE0, 0x80318E70 and 0x803205E0 (`omo11_find_sparkle.py`).
- **The Sushie spot:** the menu reads 7 exactly when the sparkle data is at 0x80318E70 and the menu lands at
  0x80318E40 (id address 0x80318F48 = the counter of the sparkle's last part). That happened at idle times 130,
  140, 170, 200 and 210.
- **The counter always ends on 7.** It cycles 0–7, restarts when the block is hit, and the effect is freed on 7.
  So this source can only give Sushie.
- **Enabled (0x80318FCC) was 0 in every Sushie-spot menu.**

**Arrival modes from the idle-210 rush** (`omo11_apg_arrive.py`, `data/omo11/save_rush_arrive.jsonl`):

| Arrival | Runs | Menus at 0x80318E40 | Enabled ≠ 0 | Switches |
|---|---|---|---|---|
| Run (walking dust) | 358 | 16, all id 7 with enabled 0 | 65 | 0 |
| Walk slowly (no dust) | 360 | 0 | 72 | 0 |
| Jump in (landing dust) | 360 | 0 | 120 | 0 |
| Spin away, walk back | 240 | 0 | 9 | 0 |
| Stand still, wait 0–79 | 80 | 0 | 22 | 0 |

The spin-in mode isn't in the table: the spin dash went off the platform in all 360 runs.

**Totals across every search:**
- 9,004 menus. Enabled was nonzero in 2,389 of them.
- An id from 1 to 11 appeared 251 times, always 7 and always with enabled 0.
- No switch to any partner yet.

### First working switch: Goombario (inputs only)

`apg_hammer_variant.sh STAGE N` reruns the second half of the idle-210 rush with N hammer swings at one checkpoint,
then runs an 80-attempt approach grid. Results are in `data/omo11/hammer_variants.jsonl`.

**Two swings on top of block 22 work** (checkpoint `u_top22`, right after hopping off platform 63 at x ≈ −216):
- The menu lands at **0x80318C30**.
- The id word **0x80318D38 = 1 (Goombario)**.
- The enabled word **0x80318DBC = 0xBEFAE13F**, nonzero.
- This happens when Mario jumps into the block within 0–2 steps (0–4 frames) of arriving under it, walking
  straight there from block 22's west end.
- Selecting with down, A switched `curPartner` 5 → 1. The game kept running with Goombario out
  (`data/omo11/goombario_switch_verify.txt`). No RAM was written.

**Full sequence:**
1. Load the file at the omo_10 save block and idle 210 steps.
2. Go to omo_10's west exit and do the omo_11 platform route. The Shy Guy dodge left after 80 steps.
3. Hop onto block 22, swing the hammer twice, and walk to (−115, −112).
4. Jump into the Super Block right away.
5. When the menu opens: down, A.

**The other variants** (1–3 swings at step 27, on 60, on top of 30, on 63, under the block): 0 switches. They
either kept the Sushie spot (7, disabled) or moved the menu elsewhere.

**Not yet known:**
- What leaves the 1 at 0x80318D38.
- How much the timing of the two swings can vary.

### Why Goombario, and the search for other partners

**Where the Goombario id comes from:**
- The id word (menu +0x108) landed on offset +0x8 of an **effect instance**, which is the effect's **part count**.
  Here the effect was Mario's walking dust (effect 7, 1 part), so the id read 1.
- The enabled word (+0x18C) landed on a float inside that dust's data.
- So **partner N needs an effect with N parts** 0x100 bytes after the menu:

| Effect Mario makes | Parts | Partner |
|---|---|---|
| Walking/running dust | 1 | Goombario |
| Landing dust (≥10 frames in the air) | 3 | Bombette |
| Hammer hitting a collider | 3 | Bombette |
| Hammer hitting nothing | 6 | Watt |
| Spin particles / sparkle | 5 | Goompa |

**Two more fields must be valid** (found with diagnostic writes that cleared one field at a time):

| Offset | Field | When it matters |
|---|---|---|
| +0x0 | Icon pointer of entry 0 | Read as soon as the menu draws. Junk freezes the game before any input. |
| +0x294 | Description of entry 0 | Read when the cursor moves onto entry 0. Junk freezes the game after pressing down. |

The name (+0x84) doesn't matter. The Goombario menu happened to have 0 and 0x2A there.

**Variants from right after the two swings on block 22** (`omo11_apg_variant.py`,
`states/omo11_apg_after_hammers22.st` from the logged inputs; 1,225 menus, `data/omo11/after_hammers_variants.jsonl`):

| What Mario does on the walk to the block | Result |
|---|---|
| Short hop (A held 2–3 steps) at walk step 16–21 | Menu at 0x80318E50 with id 2 (Kooper) and enabled = 6 in 22 timings |
| Hammer at walk step 1, then a wait of 3–4 | Menu at 0x8031A170, id 1 |

Neither of those is selectable:
- **Kooper:** every time it came with icon 0xFC0C2823 (a display-list command) and description 0x31FFF, and the
  game froze while the menu was displayed. With those two fields cleared by a diagnostic write, selecting it switched
  to Kooper normally.
- **Hammer id 1:** it had the same junk icon (description 0x123455). I didn't run a selection on it, but the junk
  icon alone freezes the menu.
- **Landing dust (3 parts):** never lined up with the menu, so no Bombette yet.

### Sushie switch, and the Bombette search

`omo11_apg_random22.py` runs random runner-style actions on top of block 22: walks, hammer swings facing each side,
hops, jumps and waits. It starts right after hopping onto the block in the save-block rush
(`states/omo11_apg_top22.st`, before the Goombario swings). 1,542 menus are in `data/omo11/random_block22.jsonl`.
`omo11_apg_r22_select.py` replays one sequence and actually selects it.

**Sushie (id 7), verified with no RAM writes:**
1. On block 22, walk to the back wall (−115, −140). No hammer.
2. Walk under the Super Block and jump within 0–1 steps of arriving.
3. In the menu, press down, then A.

| Address | Value |
|---|---|
| Menu | 0x80318F00 |
| Id | 7 |
| Enabled | 0xB |
| Icon | 0 |
| Description | 0x070F3FFF (displays fine) |

`curPartner` went 5 → 7 and the game kept running.

**A second Goombario setup:** walk to (−125, −112), then (−165, −140), hop twice, go under the block, and jump
after 1 step. The menu is at 0x8031BEB0, and selecting gives `curPartner` 5 → 1.

**Kooper:** with a 5-step wait and a walk to (−115, −125), the icon is a real pointer (0x800A1E30). The menu now
displays, but the description 0x31FFF still freezes the game on the down press.

**Bombette (3): not found yet.**
- **Wall swings** (`omo11_apg_bomb.py`, 840 runs, `data/omo11/wall_hammer.jsonl`): swinging into the back wall makes
  a 3-part effect (index 6, 3 parts), but it never landed 0x100 after the menu.
- **Random block-22 search:** no id 3 at all.

**More Bombette searching** (`data/omo11/random_block22_more.jsonl`):
- **Jump-heavy and longer sequences** from the idle-210 rush: 3,497 menus, no id 3. Sushie, Goombario and Kooper
  came up again. Kooper sometimes had a clean icon, but always the description 0x31FFF.
- **The same random actions from all 30 rush states** (`START22=…/save_w*/ub.st`): 3,420 menus, no id 3.
- **Total from block 22: about 8,500 menus.**
  - The id was 0 in about 77% of them and junk in about 22%.
  - The valid ids were only 7, 2 and 1.
  - A 3-part effect (landing dust or a wall swing) never ended up 0x100 bytes after the menu.

### Bombette: where the 3 would come from, and the search so far

**Heap traces** (`omo11_heaptrace.py`, `data/omo11/heaptrace_goombario.txt`):
- **Effect instances (0x20) fill three exact-size slots first:** 0x80316050, 0x80317710 and 0x80317740. They only spill
  into the menu's area when all three are taken.
- **In the Goombario run**, the second walking-dust instance went to 0x80318D30 at step 17. A 0x40 block stayed at
  0x80318BE0, so the menu later started at 0x80318C30 = 0x80318D30 − 0x100.
- **A 3-part effect (`[9 6 3]`, effect index 6) appears after the jump into the Super Block, and after a hammer
  swing into a wall.** Its data block is 0xD0 bytes. Bombette needs one of those instances freed at exactly
  menu + 0x100.

**What decides the offset:**
- The instance goes to the start of the smallest free gap (when the three exact slots are full).
- The menu later takes the start of a gap ≥ 0x330.
- So the offset equals the total size (with 0x10 headers) of short-lived blocks that sit in front of the instance
  and are freed before the menu.
- Pieces seen: walking-dust data 0x80 (+0x10), sparkle instance 0x20 (+0x10), sparkle data 0xE0 (+0x10), dust data
  0xD0 (+0x10), a 0x40 block (+0x10), and the 0x3270 image buffer.

**Offset searches** (`random22` with offset tracking, `omo11_apg_scan22.py` template scans;
`data/omo11/bombette_offset_search.jsonl`):

| Search | Runs | Offsets after the menu | Id 3 |
|---|---|---|---|
| Random, idle-210 rush | 7,013 | +0x90, +0xA0, +0xC0, +0xE0, **+0xF0** | 0 |
| Templates (wait / hop or hammer / wait / jump delay) | 4,200 | +0x70, +0x90, +0xC0, +0xE0, +0xF0, +0x1D0 | 0 |
| Fine scan around the +0x70 setup | 2,925 | +0x40, +0x70, +0x90, +0xC0, +0x1D0 | 0 |
| Random, all 30 rush states | 4,314 | none (all at or before the menu) | 0 |

- **No +0x100 yet.**
- **The closest is +0xF0** (1-step hop, wait 20, jump 3 steps after arriving). The 0xE0 sparkle data sits in front of
  the instance, but sparkle data alone can only give +0xF0.

## Heap simulator (general heap, exact)

**Files:**
- `heapsim.py`: a line-by-line Python port of the allocator in `43F0.c` (`_heap_malloc`, `_heap_malloc_tail`,
  `_heap_free`, `_heap_realloc`). It works on the same linked list of 0x10-byte `HeapNode` headers and keeps the
  malloc ids.
  - Best-fit: the smallest free block that is big enough, the earliest one on a tie.
  - A block is split only if at least size + 0x10 is left over.
  - Freeing merges with the next block, and with the previous one when the list walk finds it.
- `heaplog.py STATE INPUTS.json K0 K1 OUT.json` captures the exact ordered list of heap calls while replaying
  inputs (from `steplog.py`), and checks the simulator against the live heap after every step.
- `heapplan.py`: offline what-ifs on a capture. It edits the event list, replays it, and reports where the APG menu
  (malloc 0x330) lands and which allocation last covered its id word (menu + 0x108).
  - Edited allocations keep their identity, so later frees follow them.
  - Effects are labelled by the data block that follows each 0x14 instance malloc: walking dust 0x78 = 1 part,
    landing dust 0xCC = 3, sparkle 0xDC = 5.
- `pmsyms.py` names caller addresses from the decomp's JP symbol file.

**How the capture works:**
- A debugger build of the core: `make all DEBUGGER=1 DEBUGGER_NO_DISASM=1 OSD=0` in a copy of
  `mupen64plus-core`, loaded by `emu.py` when `M64P_DBG=1`.
- `harness.c` turns on `EnableDebugger`, uses the cached interpreter, and sets the debugger callbacks.
- Execution breakpoints on `_heap_malloc` 0x8002902C, `_heap_malloc_tail` 0x80029124, `_heap_free` 0x800291DC and
  `_heap_realloc` 0x80029284 log pc, a0–a2, ra, sp, the frame, and the wrapper's caller (the word at sp+0x10), then
  resume immediately.
- It runs at almost full speed.

**Check:** on the Goombario run (244 steps, 599 general-heap calls, `data/omo11/heaplog_goombario.json`), the
simulated heap matched the live heap after every step. It puts the menu at 0x80318C30, and its id word on +0x8 of
the 1-part walking-dust instance created at step 17 (0x80318D30).

**First what-if:**
- Turning that one step-17 effect into a 3-part effect (0xCC data) keeps the menu at 0x80318C30 and makes the id
  word read 3 (Bombette). Changing any other effect moves the menu or misses.
- Real hammer swings make an effect with a 0x16C data block, not a 3-part one. In these runs the 3-part effects
  came from landings (step ~30, and the landing after the hit).

## Hammer-block memory leak (kmr_03 and other rooms)

**Setup:** kmr_03 has a Super Hammer stone block (`Entity_Hammer2Block`) at (230, 0, 310). It exists until broken
(flag `GF_KMR03_Hammer1Block`). The tests use `states/kmr03_e0_hammer.st` (a warp to kmr_03 with the basic hammer,
setup only), then `states/kmr03_hammer2_left.st` and `states/kmr03_hammer2_right.st` (Mario at (190, 308) or
(270, 313)). All tests after that use inputs only.

**Hitting it:**
- The hammer checks along Mario's *side angle* (`action_hammer_test_swing_collision`), meaning the left/right
  direction his sprite faces on screen. So the block must be hit from its left or right side. From the front Mario
  touches it but the swing misses.
- An unbreakable hit sets `PA_FLAG_SHIVERING` (`hammer.c`). This also happens for Ultra Hammer blocks without the
  Ultra Hammer, and for wooden crates and bombable rocks with any hammer.

**Why it leaks** (`77480.c` player render, `imgfx.c`):
- The shiver is an imgfx animation. `IMGFX_SET_ANIM` allocates 2 vertex buffers (704 bytes each) and 2 display-list
  buffers (184 bytes each) with `heap_malloc` (the general heap in the world).
- The hit is detected twice per swing, so the animation restarts. One hit allocates 12 buffers.
- `IMGFX_CLEAR` (22 frames later) hands buffers to `imgfx_add_to_cache`, which frees them later. It has only
  8 slots, and when it is full the pointer is simply dropped.
- **Result:** 4 buffers leak per hit, 2 × 704 + 2 × 184 + 4 headers = **1,872 bytes**
  (`kmr03_hammer_leak.py`, debugger core with the pure interpreter: `M64P_DBG=1 M64P_R4300=0`).

**Pausing during the shiver:**
- Opening and closing the pause menu calls `spr_init_sprites` (`state_pause.c`), which calls `imgfx_init()`. That
  resets every imgfx instance and the 8-slot cache without freeing anything.
- So pausing 8–16 steps after a hit leaks **all 12 buffers: about 5.6–6.6 KB per hit** (13 blocks), instead of
  ~1.9 KB.
- Pausing after the shiver ends adds nothing.

**Rates and limits** (warp state; the free memory at the start depends on the room and the situation):

| | Hits only | Hit + pause mid-shiver |
|---|---|---|
| Leak per hit | 1.9–2.4 KB (1.4 KB per press when mashing, ~7 KB/s) | 5.6–6.6 KB |
| Hits until the heap is full | ~108 (`data/kmr03/fill_rows.json`) | about 35, estimated from the rate |

- **When the heap is full**, the hammer's own impact effect gets a null data pointer and the game halts on its
  assert.
- **Room changes reset it:** `load_map_by_IDs` recreates the general heap. After 50 hits kmr_03 had 215,888 bytes
  used; the next room was back to 109,552. The leaked buffers' contents stay in RAM as stale data until reused.
- **Determinism:** the total leaked is exactly the same for the same number of hits and paused hits, even with
  timing jittered by 1–2 frames. Exact block placement shifts slightly with timing for hits only (highest block
  0x80322C40 in 5 of 6 runs), and much more with pauses (0x80334BC0–0x80339170).

**Rooms with objects that cause the shiver:**

| Object | Rooms |
|---|---|
| Super Hammer block, basic hammer only | kmr_03, tik_01/06/23, isk_05/07/09/12/13/14 |
| Ultra Hammer block, without the Ultra Hammer | kmr_20, kzn_03/17, tik_12/24 |
| Bombable rock, any hammer | mac_03, kmr_20, flo_13/15 |
| Wooden crate, any hammer | dgb_07, obk_03–06, kpa_17 |

### Runner's setup from the video (2026-10-24_08-20-08.mp4)

Transcribed from the video's input display and position readout:
1. On the y-35 ledge at (−514.11, −5.25): hold screen-right and jump onto the y-60 platform. Keep running until about
   (−422.7, −57.8), then release.
2. Make small nudges and two jumps in place. Mario ends at (−424.6815, −65.7261).
3. Hammer, then hold screen-left (world −x/+z) for **5 game frames**. Mario stands at (−440.7437, −49.6390), on the
   clip line.
4. C-down to mount, C-down to dismount and hold down, then C-down **34 frames after the dismount**. Mario ends up
   inside the tower.

Checked in the emulator (`kpa62_runner.py`, Laki placed beside Mario as setup only):
- From (−424.6815, −65.7261), 5 frames of left clips, with or without the hammer.
- 4 or 6 frames miss.
- The open question is how repeatable the stop spot in step 2 is.

### Corner setup (full jump, hold right, up-left, down 12)

- **Why the runner's spot is tight:** Mario stops against the tower's west face (x −409 at z −55 to x −414 at z −75),
  so his x follows his z. A 5-frame left walk only reaches the line from z −65.84 to −65.04 on that face.
- **A fixed starting point:** from the y-35 ledge, do a full jump holding screen-right (A held 6+ frames), then keep
  holding right (40+ frames). Mario always stops at **(−429.263, −90.233)**. That held for A holds of 6–20 frames,
  every wait tried and every hold tried. A 3-frame A hold gives (−429.020, −90.477), and 2 frames stays on the ledge.
- **Search** (`kpa62_corner.py`, two-leg walks, 8 notches × 1–25 frames, `data/kpa62_corner_search.jsonl`), with
  these clips:

| Up-left frames | Down frames | Stands at |
|---|---|---|
| 21 | 12 | (−440.669, −58.284) |
| 25 | 12 | (−441.469, −60.684) |

- **The full sequence** (`kpa62_corner_setup.py`): jump holding right, hold right, up-left 21, down exactly 12, mount,
  C-down dismount and hold down, C-down on frame 34. Mario ends inside the tower at (−327.5, 0, −33.0).
- **Exact inputs:** the 12-frame down hold and the frame-34 C-down.
- **Not yet tested:** up-left 22–24 frames (they didn't pass the search filter) and longer up-left holds. Those may make
  the up-left part freely holdable.
- **Video: not made yet.** With the video plugin, the emulator stops right after loading a state in this container.
  `isk11_explain_render.py` now runs a few frames before its first load, but that alone didn't fix it.

## Hammer-block leak (kmr_03 Super Hammer block, basic hammer)

**Setup:**
- Room: kmr_03, the room you fall into from Goomba Village.
- The stone block at (230, 0, 310) is `Entity_Hammer2Block`. It exists until `GF_KMR03_Hammer1Block` is set.
- A state warped into the room (setup only); everything after that is inputs.
- **Hit it from the side.** `action_hammer_test_swing_collision` steps along `player_get_side_angle()`, the
  direction Mario's sprite faces on screen, so a swing from in front of the block (+z) misses even when he touches
  it. It connects from (190, 308) or (270, 313).

**What leaks** (`hammer.c`, `77480.c`, `imgfx.c`):
- An unbreakable hit sets `PA_FLAG_SHIVERING`. The player renderer then starts the shiver imgfx animation
  (`IMGFX_SET_ANIM` / `IMGFX_ANIM_SHIVER`).
- Each start allocates 4 buffers per sprite part with `heap_malloc`: 2 × 0x2C0 vertex and 2 × 0xB8 display-list.
- The swing test flags the hit twice, so one hit allocates 12 buffers.
- When the shiver ends (`IMGFX_CLEAR` after 22 frames), the buffers go to `imgfx_add_to_cache`, an 8-slot cache
  that frees entries 4 frames later. When all slots are taken, extra pointers are silently dropped.
- Result without pausing: 4 buffers (2 × 704 + 2 × 192 bytes) stay allocated per hit, about 1.9 KB.
  Scripts: `kmr03_hammer_leak.py` (debugger capture), `kmr03_leak_scan.py`.

**Rate and limits:**

| Measurement | Result |
|---|---|
| Leak per press, by spacing between presses | 1.4–2.4 KB |
| Fastest leak (mashing) | about 7 KB per second |
| Hits until the heap runs out, from this save (`kmr03_leak_fill.py`) | about 108 |
| What fails | The hammer impact effect's data allocation gets null on hit 109, and the effect code's assert halts the game. **Corrected (2026-12-05, `notes_hammer_predict.md`):** in the debugger the first NULL at hit 109 was the third shiver's imgfx vertex buffers (no null check: a freeze); the impact effect graphics assert is the other possible first failure, by the room's ambient-effect phase. Unpausing or ending a battle freezes from hit ~71-81 (the 42 KB map background load gets NULL) |
| Room change | `load_map_by_IDs` recreates the general heap on every map load, so the leak is gone in the next room (215,888 → 109,552 bytes used after 50 hits) |

**Pausing** (`kmr03_pause_leak.py`; 10 hits, each followed by a pause at +D steps for P steps):
- `imgfx_update_cache()` only runs in `state_drawUI_world`, so the cache is not emptied while paused. The shiver
  countdown keeps running in the player renderer drawn behind the menu.

| Pause after each hit | Leaked over 10 hits |
|---|---|
| None | 18,560 bytes (20 × 704 + 20 × 192) |
| At +6 steps, 30 steps long | 2,416 bytes |
| At +0 / +6 / +10 steps, 10 steps long | about 6 KB |
| **At +10 steps, 30 steps long** | **60,448 bytes (60 × 704 + 60 × 192)** — all 12 buffers lost per hit; the cache never receives them |

### Bombette: landing dust and planner what-ifs

**Neutral jumps** (`omo11_apg_neutraljump.py`, `data/omo11/bombette_landing_dust.jsonl`):
- Landing dust (3 parts, 0xCC data) only appears when Mario lands with the stick neutral. Earlier hops never made
  it, because the stick was held on landing.
- From right after the two block-22 swings: walk J steps, jump straight up, then walk under the block and hit.
- 230 of 315 runs made landing dust. In single frames (243 runs), the 3-part offsets from the menu were only 0,
  +0x90, +0x140 and −0x290. No id 3.
- The +0x90 case (`data/omo11/heaplog_neutraljump.json`): 6 steps of walking, then the jump. A 0x80 walking-dust
  data block sits between the menu start (0x80318BE0) and the jump's landing dust (0x80318C70).

**Planner** (`heapplan.py`):
- Moving any single event of the +0x90 log never gives Bombette.
- On the Goombario log, inserting one extra landing dust (created around step 34, freed about 13 steps later,
  matching its normal lifetime) keeps the menu at 0x80318C30 and puts the 3-part instance at +0x100.
  Realistic creation steps found: 14, 17 and 34.

**Checking that in the emulator:**
- **Jumping into the block 3+ steps later moves the menu** (0x80319060 and later). By then the 0x80 hole at
  0x80318BE0 is free, and best fit puts the landing dust there instead of 0x80318D30.
- **Jogging in place for 0–30 steps before the hit**, to keep that hole filled (`omo11_apg_variant.py jog`, 155 runs):
  the menu moved to 0x80318D60 / 0x80318EB0, and no id 3.
- **What it needs:** the landing has to happen while 0x80318D30 is free and 0x80318BE0 is still occupied, without
  disturbing the blocks that put the menu at 0x80318C30. Getting there needs the planned action library (each input
  modelled as the heap events it causes), not more random scans.

## APG in Tubba Blubba's castle (dgb_04)

**Setup:**
- The castle's Super Block is in dgb_04, at (500, −360, 110), above the bottom floor (y −420).
- Save blocks are in dgb_00 (outside) and dgb_17 (inside).
- The state was warped to dgb_04 entry 1 (bottom floor) with Goompa as the only partner (`make_state_omo.py`,
  `PRA_MAP=dgb_04 PRA_ENTRY=1 PRA_AREA=15 PARTNER=5 ONLY=1`). Everything after that is inputs.

**Approach grid** (`dgb04_apg_grid.py`; 480 runs, `data/omo11/dgb04_grid.jsonl`):
- The menu landed at 0x80314620 (393 runs), 0x803158E0, 0x803159E0, 0x80317A20 or 0x80317920.
- The only valid id was 1, with icon 0x9 (freezes).

**Random actions** (`omo11_apg_random22.py` with `START22=…dgb04 TX=500 TZ=110 WALKBOX=380,620,40,200
FLOORY=-420`; 2,383 menus, `data/omo11/dgb04_random.jsonl`):

| Result | Count | Notes |
|---|---|---|
| Kooper (2), enabled 6, icon 0 | 31 | Menu at 0x80314890, description 0x31FFF |
| Goombario (1) with all fields clean | 2 | Menu at 0x80317920 |
| Bombette (3) | 1 | enabled = 0 |

**Verified with a real selection** (`omo11_apg_r22_select.py`, no RAM writes):
- **Goombario works.** Two setups:
  - swing the hammer (not turned), wait 20 steps, walk to (476, 129), go under the block and jump 2 steps after
    arriving;
  - neutral jump, hammer swing facing back, full jump, go under the block and jump 4 steps after arriving.
  - `curPartner` 5 → 1 and the game keeps running.
- **Kooper does not work yet.** A full jump on the spot, then jumping into the block 3–4 steps after arriving,
  gives id 2 with "enabled" set reliably. The menu draws, but the game freezes on the down press, from the
  description value 0x31FFF (same as omo_11).

## 33rd key item dupe (trd_03), and whether it works without 32 key items

Script: `trd03_keydupe_known.py CHOICE` (env `INV` = the 10 consumable slots). It is a DIAGNOSTIC setup: it writes
32 key items and the consumables, places Mario by Fortress Key A, then uses inputs for the pickup and the menu.

**How the dupe works** (`item_entity.c`, `ITEM_PICKUP_STATE_AWAIT_THROW_AWAY`):
- The throw-away menu lists the new item first, then every *non-empty* consumable slot in order.
- Picking menu entry `n` (n ≥ 2) spawns `menu->userIndex[n-1]` on the floor, which is the right item. But it clears
  `invItems[n-2]`, which is a raw slot index and assumes the consumables start at slot 0.
- `sort_items` packs consumables at the *back* of the array: 3 items sit in slots 7–9 and slots 0–6 are empty.
  So the cleared slot is an empty one. The item you picked is thrown on the floor *and* stays in your bag.
- `add_item(newItem)` then puts the new item (a key) into the consumable bag. `add_item` does not check the type.

**Results:**

| bag before (slots 0–9) | choice | bag after | floor |
|---|---|---|---|
| `0,0,0,0,0,0,0,Mush,Mush,Mush` | 1 (Mushroom) | `…,0,Key,Mush,Mush,Mush` | Mushroom thrown, all 3 still in the bag |
| same | 0 (new key) | unchanged | the key is thrown; it is a TOSS_SPAWN_ALWAYS entity and vanishes after about 400–600 frames |
| `0,…,0,Mush,Mush,Key` | 3 (the Key already in the bag) | `…,Key,Mush,Mush,Key` | a Key copy is thrown, and the bag copy stays |

The last row is a real key dupe: +1 key per pickup.

**Without 32 key items: not possible with this bug.**
- The menu only opens from `ITEM_PICKUP_STATE_SHOW_TOO_MANY`, which is reached in only three ways:
  - a consumable is picked up with all 10 consumable slots full
  - a key is picked up with all 32 `keyItems` slots non-zero
  - a badge is picked up with all 128 `badges` slots full
- No other code opens `POPUP_MENU_THROW_AWAY_ITEM`.
- The wrong-slot clear only dupes when the bag has an empty slot. With a full consumable bag there are no gaps, so the
  index is correct and nothing dupes.
- A full badge list (128) is not reachable in a real game.
- So the requirement is really "32 non-zero `keyItems` entries". Any key items count, duplicates included.
- Keys that only end up in the consumable bag don't help with doors: `ShowKeyChoicePopup` only reads `keyItems`. To
  turn a bag key back into a usable key, throw it out of a later throw-away menu and pick it up again while a
  `keyItems` slot is free.

## Other key dupes (code survey), Happy Flower dupe (flo_09), and 128 badges

**Other ways to dupe keys.** I went through every place that spawns a ch1, ch2 or ch8 key (`trd_*`, `isk_*`,
`kpa_*`). Each key spawn is one of two kinds:
- **Spawned on room load** with `ITEM_SPAWN_MODE_KEY` and its pickup flag. `make_item_entity` returns early if the
  flag is already set.
- **Spawned by a one-shot script** that sets its own guard flag at the same time:
  - guard defeat in `trd_01`, `kpa_11`, `kpa_91`, `kpa_95`
  - the mummy fight in `isk_07`

None of them is like the flo_09 trees, which can run again before the pickup flag is set. So the only key dupe in the
code is the throw-away menu wrong-slot bug, and that needs 32 key items.

**Happy Flower dupe.**
- Scripts:
  - `flo09_happyflower.py STATE ROUNDS OUT.jsonl` (hammer trees 2, 3, 1)
  - `flo09_hf_pickup.py` (collect the pile)
  - `flo09_hf_hangprobe.py` (watchdog)
- Setup: warped into flo_09. DIAGNOSTIC: the two Dayzees and the Bzzap were moved to y −1000 instead of being fought.
- `EVS_OnShakeTree1` only checks `GF_FLO09_Item_HappyFlowerB`, and that flag is set only when you pick a flower up.
  So every 2-3-1 makes another `FALL_NEVER_VANISH` Happy Flower at (−250, 100, 0).
- Picking up 10 of them gave 10 badges.
- The pile must not be touched (tree 1 is hit from the right). The first pickup sets the flag, and after that the
  trees stop spawning flowers.

**Limit: 54 flowers here, and the 55th crashes the game.**
- Each FALL item entity creates a shadow with `create_shadow_type`. The shadow list has `MAX_SHADOWS` = 60 slots.
  When it is full, `create_shadow_from_data` hits `ASSERT(i < 60)`, which is a crash.
- In my state, shadow slots 0–5 were used by Mario, the partner and the 4 room NPCs. The 54 flowers used slots 6–59.
- The game stopped at the hammer hit that spawns flower 55. This reproduced from the round-50 save.
- On real hardware the limit is 60 minus the other shadows in the room:
  - Mario + partner = 2
  - Bzzap_02, which always exists, parked under the floor = 1
  - plus any Dayzee or Bzzap that is still alive
- So it is about 54–57 flowers.
- Because the first pickup ends the dupe, that is also the most Happy Flowers you can get in one go.

**128 badges and keys** (`kpa100_key_badgefull.py BADGES KEYS CHOICE`, ch8 Castle Key in kpa_100, DIAGNOSTIC
badge/key fill):

| badges | keys | result |
|---|---|---|
| 128 | 0 | normal pickup, keys 1, no menu |
| 128 | 31 | normal pickup, keys 32, no menu |
| 128 | 32 | throw-away menu, same as without badges (key goes into the consumable bag, a Mushroom is duped) |

A key pickup only looks at `keyItems`. A full badge list matters only when you pick up a badge. With 128 badges, picking
up another Happy Flower opens the throw-away menu `[Happy Flower, Mush, Mush, Mush]`:
- Choosing a Mushroom keeps all 3 Mushrooms, throws one on the floor, and puts the Happy Flower into the consumable bag.
- Choosing the flower throws it away.

So 128 badges gives a *consumable* dupe, not a key dupe.

## Toad Town Tunnels blocks before the Ultra Boots (tik_23 Super Hammer block, tik_24 Ultra Hammer block)

Setup: rooms warped in with `make_state_room.py` (Lakilester or Parakarry, Super Boots, basic hammer).
DIAGNOSTIC: Spinies and Dark Troopas parked at y −1000 (`tik_clear_enemies.py`, or `CLEARNPC=1` for tik_24, where
they touch Mario on entry). Collision dumps: `tik23_collision.json`, `tik24_collision.json`.

**What actually blocks the path is not the block, it's an invisible wall.**
- **tik_23:** the west tunnel (to tik_24) is x −390…−290, z −50…10, floor −20. Its arch is 50 high at the sides and
  70 in the middle.
  - Collider 9 (`o102`) is a one-sided plane at x = −280 facing east. It covers the opening up to **40 at the sides
    and 60 in the middle**, so it leaves a **10-unit slit** under the arch.
  - The Super Hammer block (50³ at (−280, −20, −20), top y 30) straddles that plane.
  - Smashing the block runs `ModifyColliderFlags(o102)` to turn the wall off.
- **tik_24:** collider 11 (`o44`) at x = −240 fills the tunnel opening **exactly**, up to the arch (sides 50, top 70).
  There is **no slit**. That is why the metal block doesn't work like the stone one.

**Which rays can miss `o102`** (`77480.c`):
- Walking tests two rays, at feet + 10.6 and feet + 27.75. They are 17 apart, so both can never fit in a 10-unit slit.
- In the air (jumping/falling) there is **one ray at feet + 1**. It passes if the feet are at y 39–49 near the sides or
  59–69 in the middle, i.e. **59–89 above the floor**.
- That height is only reachable by jumping from on top of the stone block, which is 50 above the floor.

**Getting on the stone block (needs 50 above the floor): not reachable.**

| method | highest feet height above floor |
|---|---|
| normal / spin jump | 38 |
| Lakilester dismount hop (ride height +12, rise 18) | 30.7 |
| Parakarry lift (≈16.4) then jump off with A (`start_bounce_b`, fixed, holding A doesn't add) | **44.4** |
| Parakarry C-down mid-jump | no lift (partner abilities need the ground) |

- Lakilester's dismount picks a landing spot under Mario (16-unit raycast down), so it can't target the block top.
- Lakilester himself stops 16 units from the block face.
- The yellow and hidden blocks in the room (y 40–65) are too high to stand on, and not next to the stone block.

**Lakilester speed clip: no speed works in either room.**
- Every step of the mount (RIDE_STATE_MOUNT_1) is tested by `npc_test_move_simple_with_slipping` with a ray at
  **y + 10.01**. That is far below the wall's top in both rooms.
- The steps are axis-aligned (−z, +x, +z, −x) against an axis-aligned wall, so slipping adds no sideways offset.
- Riding tests rays at +10, +15, +20 and height − 1, which are all below the wall's top too.
- `tik23_mount_map.py` checked this: forced speeds 10…400 from 55 spots next to the block and wall gave **0 crossings
  in 330 tries**. Mario never got west of x −272.

**Loading zone / out of bounds.**
- The exits are `FLOOR_ABOVE` triggers on the tunnel floors (tik_23 collider 6 at x ≤ −290, tik_24 collider 8 at
  x ≤ −250).
- Mario's center can't pass x −267 (tik_23) or −227 (tik_24), so his floor probes never reach those floors.
- The room walls above the arches go up to y 340 with no gaps.

So, apart from the hammers or Clippy, I found no way through. The only theoretical opening is tik_23's 10-unit slit,
and it needs Mario standing on the stone block.

### Getting on the stone block: Lakilester put-away (partner swap while riding), closest so far

Known: standing on the stone block and jumping up-left clips through the slit, so the goal is the block top (y 30).

**The put-away snap.**
- The partner menu can be opened while riding Lakilester (`world/menus.c` allows ACTION_STATE_RIDE).
  Inputs: C-right, a 2-frame stick press to move the cursor, then A.
- Lakilester's `PutAway` dismount hop casts three rays down from Mario's **head** (feet + 37), each 37 long, using
  `npc_raycast_down_around`. They start 14.4 units out (Lakilester's diameter 36 ÷ 2.5), at his yaw and ±120°.
- If any ray hits a floor, it sets **Mario's y to that floor**. NPC rays include entities, so the block top counts.
- The yaw comes from `can_dismount`: Mario + 2 units in the camera direction (−z here; the camera yaw is exactly 0).
- `tik23_swap_ontop.py`: riding into the block's north face at an angle (stick −60, 60 for 10 steps, Mario at
  (−262.7, 13.6)), then swapping, **snaps Mario to y 29.6**, the block top.

**Why he still falls.**
- On the first hop frame, before the snap, `func_800E4AD8` → `collision_check_player_intersecting_world` pushes Mario
  out of the block with 4 axis rays, to ≈ 12 from the face (z 17).
- He then falls, with input still locked by the swap. His own landing probes (`player_raycast_below`) only reach
  0.28 × diameter ≈ 7.3 out, so they miss by ≈ 4.7 and he drops to the floor.
- Figure: `figures/tik23_putaway_nearmiss.png`.

**Corners don't help.**
- Diagonally off a corner, the axis push-out misses, but so do all of Mario's axis landing probes. The camera yaw is
  exactly 0, so everything is axis-aligned.

**Searches.**
- 168 grid runs (`tik23_swap_ontop.py`) and 1,140 random ride + swap runs (`tik23_swap_random.py`): 0 ended on the
  block.
- Plain C-down dismount (`tik23_laki_ontop.py`): it lands with Mario's own 7.3 probes after the same push-out, so it
  can never reach the top.

### Dismounting at the peak of Lakilester's bob; hammering the stone block many times

**Bob peak** (`tik23_bounce_phase.py`, `data/tik23_bounce.json`):
- While riding, Mario's y is `laki.y + 10 + |PlayerBounceOffset| × 0.34`. The offset counts −8 … 9 and advances once
  per game frame, so it repeats every 18 frames and the peak is +3.06.
- I dismounted at all 20 phases from three spots next to the block (north side at an angle, pressed into the east
  face, the east corner).

| Dismount | Ride y at press | Result |
|---|---|---|
| C-down | −10.0 … −6.94 | hop apex 8.0 … 11.06, exactly +3.06 at the peak; always lands on the floor |
| Partner swap (north spot) | −10.0 … −6.94 | snaps to y 29.63 at every phase; still pushed ~12 out, still falls |

The extra 3 units don't remove the first-frame push-out. That needs feet + 10.6 > 30 on that frame, i.e. feet > 19.4,
and they are about −1.

**Hammering the block** (`tik23_hammer_many.py`, `data/tik23_hm.jsonl`; basic hammer, facing west against the east
face, one hit per 30 steps):
- Every 10 hits I logged the `o102` collider flags, whether the block entity was still there, and the general-heap
  numbers.
- Every 20 hits I ran a walk test: walk west along z = 8, the 5-unit strip between the block and the arch frame,
  where only `o102` stops Mario.

| Hits | `o102` flags | Block | Heap used | Largest free | Walk test min x |
|---|---|---|---|---|---|
| 0 | 0x0 | there | 127,584 | 214,336 | −267.0 (stopped by the wall at −280) |
| 40 | 0x0 | there | 188,704 | 151,616 | −267.0 |
| 100 | 0x0 | there | 300,064 | 38,384 | −267.0 |
| 110 | 0x0 | there | 318,624 | 19,216 | (not run) |
| ~111+ | — | — | — | — | game stops advancing frames (heap exhausted) |

- Each hit leaks ~1.86 KB. It is the same imgfx shiver leak as in kmr_03.
- The leak lives in the general heap. The wall's collider data and the block entity are not affected.
- The wall stays solid until the heap runs out and the game halts, at about the same hit count as kmr_03.
- So hammering never removes the wall.

### What hammering the stone block changes in RAM (`tik23_hammer_ramdiff.py`, `data/tik23_ramdiff.json`)

Method:
- From the same state, branch A hits the block 60 times. Branch B stands still for the same 1,800 steps.
- All 8 MB of RDRAM is diffed (A vs B, and A vs the start). Each changed range is labelled with the nearest JP symbol.
- This is well before the heap runs out (about 110 hits).

| Region | Changed? | What it is |
|---|---|---|
| Save file (`gCurrentSaveFile`, 0x800DACA0: global flags, global bytes, area flags/bytes) | **no** | — |
| Map flags / map vars (`gWorldMapFlags` 0x802DBC70, `gWorldMapVars` 0x802DBCA8) | **no** | — |
| Collision heap (0x80268000–0x80280000: vertices, colliders, triangles, collider flags) | **no** | the wall `o102` and every floor stay identical |
| General heap (0x802FB800–0x8034F800) | yes, ~32k words | the leaked shiver buffers, effect instances |
| 0x802B6480–0x802B6EA8 | yes | the player action code overlay: the hammer action's code is loaded there instead of idle's |
| 0x802B80A0… (after `pulse_stone_icon_gfx`) | yes | effect/graphics buffers holding heap pointers |
| Script counters (`UniqueScriptCounter`, one extra script slot) | yes | the block's hit script |
| `gPlayerData+0x2B8` | yes | `idleFrameCounter` (frames without input) |
| 0x80164000+ and the sprite heap | yes | frame and display-list buffers, sprite animation |

Hammering only allocates memory: about 1.86 KB per hit stays in the general heap. It writes nothing to flags, map
variables, collision or the save file. Nothing in the world changes until the heap runs out and the game halts.

## Input shortcuts built into the game (decomp survey)

All of these are deliberate: a script or action waits for a fixed time, but stops waiting early when it sees a specific
input.

### Battle: Jump approach run cancel (`CancelablePlayerRunToGoal`, `battle/dmg_player.c`)

- **Who uses it:** every jump move goes through `EVS_JumpSupport_Approach` or Earthquake Jump's own copy of it. That
  covers Jump, Power/Super/Mega Jump, Multibounce, Power Bounce, Sleep/Dizzy/Shrink Stomp, D-Down Jump and the auto
  versions. Jump Charge uses the non-cancelable `PlayerRunToGoal`.
- **The run:** speed 5 from x −95 to `min(first target − 40, target − 70)`.
- **The cancel:** after 12 run frames, A must be seen *not held* once, then pressed. The run stops where Mario is.
  The earliest stop is run frame 15.
- **The jump afterwards:** the script ignores the "cancelled" result and jumps from wherever Mario is. Jump frames =
  `int((|target x − Mario x| − 20) / 10.588 + 15)`, so each unit not run costs only 1/10.588 frame of extra jump,
  against 1/5 frame of running.
- **Action command:** the jump's command only punishes A presses after `action_command_jump_start`, so neither the
  cancel press nor the quick-jump press can fail it.

Saved frames (run + jump only; slot x from `StandardActorHomePositions`; targets assumed at slot x):

| Target | Enemy in front | Normal | Cancelled | Saved |
|---|---|---|---|---|
| slot A or B | any | — | can't (run ≤ 14 frames) | 0 |
| slot C (x 85) | none | 41 | 38 | 3 |
| slot C | slot B alive | 40 | 38 | 2 |
| slot D (x 125) | none | 49 | 41 | **8** |
| slot D | slot B alive | 44 | 41 | 3 |
| center / boss (x 105) | none | 45 | 39 | 6 |
| anything | slot A alive | — | can't (run 12 frames) | 0 |

### Battle: other early-start waits

| Move | Code | Shortcut |
|---|---|---|
| Jump crouch | `EVS_CheckForAPress`, `Loop(5)` | press A: up to 5 frames sooner |
| Hammer (basic/super/ultra) | `EVS_HammerSupport_*RaiseDelay`: `Loop(10)` on stick-left, then extra `Wait` 4/3/2/1/0 by how long it waited | hold left already: 4 frames instead of 10 |
| Kooper Shell Toss / Power Shell, Sushie | `Loop(30)` waiting for stick-left | hold left already: up to 30 frames sooner |
| Bombette / Watt body slam | `Loop(60)` waiting for A held | keep holding A from the menu: up to 60 frames sooner |

### Overworld (`world/action/*.c`)

| Shortcut | Code | Effect |
|---|---|---|
| Hammer cancel | `hammer.c`: `animNotifyValue == 1 && timer >= 7 && B` | ends the swing (normally at timer > 10) |
| Spin cancel | `spin.c`: `check_input_hammer() || check_input_jump()` | jump or hammer out of a spin at any point after its first frame |
| Spin buffer | `spin.c`: Z while `spinCountdown < 11` | queues the next spin |
| Landing jump | `land.c` calls `check_input_jump()` | jump on the landing frame; no landing lag |

### Text boxes (`msg.c`)

| Input | Effect |
|---|---|
| Hold A while printing (after releasing the A that opened the box) | 6 characters per frame |
| Press A, or hold B, while printing | `PRINT_QUICKLY`: 12 characters per frame |
| Hold B while a box waits | advances to the next box, no press needed |
| A or B while scrolling | scrolls quickly |
| **Z while a box waits** | **rewinds one line (text backlog)**. Z again goes further back, A goes forward, B jumps back to the current line. |

### Jump run cancel and quick jump vs bosses, measured (`btl_jump_timing.py`, `data/jump_timing/`)

**Method:**
- **What is timed:** game frames from the target-confirm A press until the partner's menu opens (`gBattleState` 14, JP
  0x800DC048). This includes the run, jump, hang time, action command hits, rebound and the run home.
- **Variants:** for each target, the search finds the best run-cancel press (K), the best quick-jump press (Q) and a
  press that succeeds the action command (P).
- **Getting into each fight:** DIAGNOSTIC SETUP. The nok_13 Koopa encounter's battle ID is swapped for the boss
  (`boss_battle_start.py`). Action commands are on after the prologue, and Mario gets 50 HP where a boss would
  otherwise kill him before his turn.
- **Later phases:** reached with real turns (`btl_autopilot.py`). Tutankoopa without the Chomp is Mario's first turn
  with the encounter's first strike forced to none.
- **Lava Piranha without buds:** the buds/Petit Piranhas couldn't be killed with Jump or Lakilester, so they were moved
  off-stage instead. This is an approximation.
- **Boots:** the approach is the same script for Jump, Super Jump and Ultra Jump, so the savings are the same with
  any boots. Checked: Tubba's heart with Super Boots 143/137/134 (−6, −3 more); Jr. Troopa with Ultra Boots
  130/124/121 (−6, −3 more).

Frames to the partner menu (Jump with a successful action command; basic boots):

| Boss | Normal | Quick jump | Run cancel + quick | Cancel adds |
|---|---|---|---|---|
| Trojan Bowser | 122 | 117 | 117 | 0 |
| Tutankoopa (Chomp out) | 126 | 121 | 121 | 0 |
| Tutankoopa (no Chomp yet) | 131 | 125 | **121** | 4 |
| Tubba's heart | 130 | 124 | **121** | 3 |
| Tubba Blubba | 124 | 118 | 118 | 0 |
| General Guy: Shy Squad | 123 | 117 | 117 | 0 |
| General Guy (tank phase) | 129 | 123 | **121** | 2 |
| General Guy's light bulb | 135 | 129 | **123** | 6 |
| Lava Piranha ph. 2, with buds | 121* | 115 | 115 | 0 |
| Lava Piranha ph. 2, without buds | 121* | 115 | 115 | 0 |
| Huff N. Puff | 126 | 120 | **119** | 1 |
| Crystal King | 126 | 120 | **119** | 1 |
| Jr. Troopa (ch. 8) | 129 | 123 | **120** | 3 |
| Hallway Bowser (`0x2302`) | 125 | 119 | 119 | 0 |
| Final Bowser part 1 (`0x2303`) | 122 | 117 | 117 | 0 |

\* Mario is burned on contact, so the action command changes nothing.

**Not measured:** final Bowser part 2 (`0x2304`). He can't be targeted until the Peach Beam, and the setup
doesn't do that. He stands at the same position as part 1, so the expected result is the same: no cancel gain.

**Why it often adds nothing:**
- Mario runs to 70 units short of the target's *target point*, or 40 short of the first target if that is nearer.
- The cancel only works from run frame 15, so if the run is 15 frames or less there is nothing to cut.
- Then the press just acts as the quick jump.
- It only helps when the target point is far right and nothing stands in front.

**The input:**
- Confirm the target with A and release it, then **one** A press on frame 16 (about 0.53 s later).
- That one press both stops the run and starts the jump early.
- Frame 15 or earlier is ignored. Each frame after 16 loses one frame of the gain.
- The quick jump alone is an A press during the crouch (about 0.66 s after confirming, frame 20 for Jr. Troopa).

**Video:** `jrtroopa8_jump_cancel.mp4` (`btl_record_variant.py`, `compose_jump_video.py`). Three panels: normal (129),
quick jump (123), run cancel (120), aligned on the target confirm, ending 2 s after the partner menu.

## Crystal Palace Bridge Mirror Hall (pra_18): map and Lakilester mirror-clip speeds

Map: `figures/pra18_map.png`, from `pra18_collision.json`. State: `make_state_room.py` warp to entry 2, with
Lakilester and Ultra Boots.

**Layout:**
- **Room:** x 0–750, z −150…150.
- **Mirror:** collider 19, a **two-sided** plane at z = 0, covering x 0–250 and x 500–750. The middle (x 250–500) is two
  bridges with no floor between them: north z −100…−50, south z 50…100.
- **Statues:** north side, 100 tall. Statue 1 (o1176) at x 234–300, statue 2 (o1175) at x 434–500, statue 3 (o1174)
  at x 684–750.
- **Statue 3** stands in front of the NE door (`deilittne`, to pra_33), which is only bound once
  `STORY_CH7_DEFEATED_CLUBBAS` is set.
- **Clubbas:** south side at (268, 70), (490, 70) and (717, 70). Each starts its fight when Mario is within 80 units
  (`IsPlayerWithin 80`). From the north walkway (z ≈ −75) they are 145 away, so they never trigger there.
- **What beating each one does** (`EVS_NpcDefeat_Clubba_*`):
  - Clubba 1 removes statue 1.
  - Clubba 2 removes statue 2.
  - **Clubba 3 removes statue 3, binds the pra_33 door and sets the story flag.**
  - So beating only Clubba 3 is enough to leave through the NE door.
- **Mirror pillars:** octagons straddling the mirror at x 134–166 and **584–616**. Their slanted faces let long mount
  steps slide past the mirror plane.

**Lakilester mount clip through the mirror** (`pra18_mount_map.py`, `pra18_mount_fine.py`; DIAGNOSTIC: Mario placed,
Lakilester's speed forced to S until the mount). Only the east pillar (x 584–616) gives crossings. The east wall
corner (x 700–749) gives none, and the west pillar was not tested.

*North → south (to reach Clubba 3):*
- From z −13…−23 just west of the pillar, the needed speed is very nearly **S ≈ 616 − x**, i.e. the distance to
  the pillar's east tip. The window is only one or two even speeds wide.

| x | 556 | 558 | 560 | 562 | 564 | 566 | 568 | 570 | 572 | 574 |
|---|---|---|---|---|---|---|---|---|---|---|
| S | 58–60 | 56–58 | 54–56 | 54 | 52 | 50 | 48 | 46 | 44 | **42** |

- Lowest speed found: **42** (x 574).
- Landing spot: about (624–629, 12–16). That is 108 units from Clubba 3 and 146 from Clubba 2, so neither wakes.
- The coarse map also found S = 300 crossings from x 586. Those land at (541, 37), which is within 80 of Clubba 2.

*South → north (back to the NE door after Clubba 3):*
- From x 613–616 (the pillar's east tip) and z 15–39, **every speed from 22 to 40 crosses**.
- From x 584, speeds 50–300 cross.
- Landing spot: about (625, −25), on the north side between statue 2 and the door. With statue 3 gone, the door is
  reachable.

Not done yet: how to reach those speeds in this room (the pra_01/pra_02 setups reached 22–122 with stop-and-go
pushes against a pillar), and the statue-top / statue-2 part of the route.

## Toad Town Sushie swim on land (mac_00 east dock)

The "swim on land" glitch in Toad Town: Mario ends up riding Sushie on the ground and can swim around town and into
other maps. Tested on the east dock in mac_00 (the one in the clip: the diamond-shaped wooden dock south-west of the
east entrance). All numbers are JP 1.0.

**Two stages.** Both are needed:
1. **C-down at the dock lands Sushie inside the dock** (the "pocket"). Mario ends up standing on the dock top, riding
   Sushie, who is hidden under the planks. In the clip this is the end state (x 268.5946, z 504.3095, y bobbing
   14.1–15.6). The emulator gives the same spot from the clip's standing position. Sushie is now riding "on land" (the
   dock top), but the dock and the low grass strip behind it are boxed in by the 10-unit step up to the town
   (collider 95, y 10–20), so she can't leave.
2. **Dive out under the step.** Hold up-right until Mario stops against the step, then press C-down. Sushie dives under
   the step (there is no floor under the strip, so the dive goes down to about y −60). She surfaces on the y=20 ground
   and keeps riding. From there Mario swims anywhere in mac_00, and through the east exit into mac_01 still riding.

So the clip's end state is not a dead end. It is stage 1 done; the run only needed stage 2.

### Why it works (`world/partner/sushie.c`, `UseAbility`)

- **C-down starts Sushie only while `gCollisionStatus.curWall` is a dock-wall collider** (surface type 4). Standing
  still, `curWall` comes from a short test along Mario's facing (`targetYaw`). Facing straight at the SW dock wall
  (225°), it reaches about 26.0 units.
- **Sushie's direction comes from a ray, not from Mario's facing.** The ray starts at Mario and points away from the
  centre of the dock-wall collider's bounding box (298.5, 517.5). The yaw is the normal of whichever dock-wall triangle
  it hits. Sushie's target is Mario + 40 units along that normal.
- **East dock (collider 102):** the NW side (normal 315°) and the SW side (225°) are two-sided walls, y 0–100.
  - Near the west corner (238, 510), the ray can pass the corner on the NW side while Mario is touching the SW wall.
    Sushie then jumps NW.
  - If Mario is 31.0–33.4 units from the NW wall line, the target lands at most about 9 units outside that wall.
    The NPC wall push-out then puts Sushie 25 units inside, under the dock top. That is the pocket.
  - Hit anything else and the target is plain water: normal boarding.
- **No direct way onto the town ground.** Every dock-wall normal points into water or out of bounds. The shore line
  (x − z = −166) is parallel to the NW normal, so stage 1 can only ever reach the pocket.
- **The centre dock (collider 101) has a pocket 3.6 times bigger, but it is useless.** The pocket spot is
  dw 31.25–35.5 from the west wall and ds 22.75–25.75 from the south wall, facing 170–190° (`grid_centre`). But the
  water floor (y 0) runs under that dock, so the dive stops at y 5 and the 7-unit step still blocks. Checked with a
  RAM-placed pocket (diagnostic).
- **The west dock (103)** is a mirror of the east one and was not tested.

### Stage 1 window (where to stand)

`sushie_grid.py` places Mario with RAM writes (diagnostic only), idles, then presses C-down.

**Grids run:**
- `grid_east_coarse`: 3-unit steps over the dock's NW and SW bands, facing 180–345°. 8,486 C-downs, 1 pocket.
- `grid_east_fine05`: 0.5-unit steps.
- `grid_east_yaw02`: 0.2 units × facing 217–233°.
- `grid_east_hud01`: 0.1 units at facing 225°.

**The pocket region is a thin triangle of 2.2 square units:**
- dnw ≥ 31.0 (the push-in limit)
- dsw ≤ 26.0 (the reach)
- dnw ≤ 1.283·dsw (the ray must pass the corner on the NW side)

Here dnw = (x + z − 748)/√2 and dsw = (x − z + 272)/√2.

On the practice-ROM HUD (`grid_east_hud01`, every 0.1-unit cell):

| z | x range |
|---|---|
| 513.6 | 278.3 |
| 514.0 | 277.9 – 278.7 |
| 514.4 | 277.5 – 279.1 |
| 514.8 | 277.1 – 279.5 (widest) |
| 514.9 | 277.3 – 279.6 |
| 515.0 | 278.1 – 279.7 |
| 515.2 | 279.7 – 279.9 |

The biggest box that fits is **x 277.6–279.0, z 514.3–514.9**. The clip's spot (278.7936, 515.0436) is inside, 0.05
units from the edge.

**Other windows:**
- **Facing:** 213–237° (down-left ±12°). The facing is the direction of the last stick input. The hammer does not turn
  Mario (tested: B with the stick held on the same frame, or during the swing). The hammer is not needed.
- **C-down timing:** any frame while Mario stands still (1–90 frames tested). C-down while walking (mashing on the way
  in) gave 0 pockets in 960 tries (`creep_mash`): Mario takes one more step before Sushie starts.

**What a fail looks like:**
- **Nothing happens:** too far from the SW wall (dsw > 26, x − z above about −235.2), or facing outside 213–237°. Free
  retry.
- **Sushie swims out on the water:** normal boarding. Mario was too close to the NW wall (x + z < 791.8), or too close
  to the SW wall for his distance from the NW wall, so the ray hits the SW wall. Press C-down/B against the dock to get
  off, then set up again.

**Creeping in (`creep_tap`):** start out of reach, then tap down-left (light tilt, one frame), and C-down after each
tap. Each tap keeps x + z constant and moves dsw by at least 1.97. The band is at most 1.84 wide, so a tap can skip
over it.
- Best rate: about 50%, on the line dnw 31.2–31.8 (x + z ≈ 792.1–793.0) at the lightest tilt.
- A skipped band gives water.

### Inputs-only setups from a wall reference (`sushie_recipe_search.py`, `sushie_verify.py`)

**Reference R:** on the dock, hold up-left 3 s into the NW wall, then down-left 2 s into the SW wall. Mario stops at
(256.4711, 510.0869), dnw 13.11, dsw 13.00.

From R, holds at full tilt (stick ≥ 75), with the stick released between holds. Each frame of running moves exactly
4.5469 units. Then a light down-left tap, which sets the facing, then C-down:

| Recipe | Holds after R | Final tap | Stands at (x, z) | Margin to the edge |
|---|---|---|---|---|
| A | down-right 4 f, up-right 3 f | down-left, light, 1 f | 277.5494, 514.7152 | 0.30 |
| B | down-right 2, up-right 3, right 2, down 1 | down-left, full, 1 f | 278.4245, 514.6238 | 0.63 |
| C | down-right 2, up-right 1, right 3 | down-left, light, 1 f | 278.3304, 514.7252 | 0.44 |

All three reach swim on land in a full replay from the east-entrance state (walk to the dock, R, the recipe, stage 2).

**Jitter (`verify_jitter.jsonl`):**
- **Hold lengths:** ±1 or ±2 frames on any hold: 0% for all three (water or nothing). Every hold is frame-exact.
- **Stick angle offset on all holds:**
  - A: works only at −1°.
  - B: works from −3° to +1°.
  - C: works at ±1°. At ±2–3° nothing happens (safe).
- **R's second push:** anything other than exactly 225° shifts R by up to several units (pushing at 222° slides along
  the wall). Every recipe fails. On console, R is not a reliable reference.
- **Timing:** rest frames between holds (1–8), the wait before C-down (1–90 frames) and the stage-2 variants: 100%.

**Bottom line:** stage 1 is a position trick with a 2.2 square-unit target. There is no timing in it, but no
full-tilt / wall-push recipe is reliable without the HUD. With the practice-ROM HUD, line up inside the box above,
make the last input a light down-left tap, then C-down. A miss is either free (nothing happens) or costs a dismount.

### Stage 2 window (`sushie_diveout.py`, `diveout.json`)

From the pocket: hold the stick at **30–60°** (up-right notch ±15°) for **at least 40 frames** (1.3 s; Mario rides to
the step at about (344, 429) and stops). Then press C-down for 3–30 frames while still holding up-right. There is no
late limit (steering up to 180 frames before the press tested). Keep holding up-right for about a second while Sushie
surfaces on the grass.

**Fails:**
- C-down while Sushie still faces the NW dock wall (pressing before turning, or holding straight up early): Mario hops
  back onto the dock (dismount). Cheap to redo.
- Stick at 0–25° or 65–90° with a short steer: Sushie dives but stays inside.

### Files

- `dump_collision_mac00.py` → `data/mac00_collision.json`. Dock-wall colliders: 101 (centre), 102 (east), 103 (west).
- `sushie_mkbase.py`: base states (inputs only after the room state) at the dock, at R, and at the centre dock.
- `sushie_grid.py`: the diagnostic C-down map (RAM placement).
- `sushie_creep.py`: tap and mash creeping (RAM placement of the start point only).
- `sushie_recipe_search.py`: the inputs-only recipes from R.
- `sushie_diveout.py`: the stage-2 sweep.
- `sushie_verify.py`: full inputs-only replays and the jitter test.
- `sushie_record.py`: renders one recipe-A replay (walk in, R, recipe, pocket, dive-out, ride into mac_01) as frames with the glide64 plugin on Xvfb, for a captioned video (not committed).

**Data:** `data/sushie/*.jsonl` (numbers only).

**Start state:** `make_state_room.py PRA_MAP=mac_00 PRA_AREA=1 PRA_ENTRY=1 PARTNER=7` (RAM writes for the warp and for
making Sushie the partner, standing in for a save with Sushie). The story flags are chapter 1, but the dock collision
does not depend on them. Everything after that is controller input, apart from the scripts marked diagnostic.

### Real-time setup with cardinal inputs (`sushie_rta.py`)

#### The runner's method, read off the clip

`sushie_clip_inputs.py` reads the clip's input display; the B, Z and C-down states were read by eye from contact
sheets. Frames below are clip frames at 30 fps.

1. **Travel (frames 23–118):** run from the east entrance at about stick (−51, −67), a 217° diagonal, then
   down-left, with a hop near the dock.
2. **Into the corner (frames 132–147):** light Left, stick x about −4. Mario stops in the dock's west corner at
   (254.0358, 513.0358), with x − z = −259.00. He is resting against the SW (lower-left) edge.
3. **Light Right for 12 frames (frames 160–171):** stick x about 9, about 2.07 units per frame, reaching
   x 278.7936.
4. **A 1-frame light Down tap:** z 513.0358 → 515.0436 (+2.008).
5. **Neutral Z, then down-left, with B pressed (frames 219–233).** Spinning with a neutral stick and then pressing B
   turns Mario to face the stick direction without moving him. This is the "spin and hammer". It sets the 225° facing
   that the C-down needs.
6. **C-down (frame 239).**

#### Two game facts the setups rely on

- **Analog stick:**
  - The deadzone is 4. A magnitude of 5 already walks (2.0078 per frame), and each step of magnitude adds
    0.0078 per frame.
  - Running starts at magnitude 60. Magnitude 75 and up runs at exactly 4.5469 per frame.
  - Off-axis error snaps to an exact cardinal: up to 4 units at full tilt (about 3°), up to about 8° at light
    tilt. A 5° error at full tilt still moves Mario 2.2° off-axis.
  - So **light-tilt cardinal moves are exact**. Full-tilt moves drift: 2.2° over 27 units shifts z by 1.
- **Spin-and-hammer facing (`spinham2`):** press Z with the stick neutral. From the next frame, hold down-left. Press
  B any time from that frame up to 8 frames later. Release the stick during the swing. Every combination tested left
  Mario unmoved and facing 225°. If down-left is already held on the Z frame, Mario spin-dashes instead. Down-left
  only needs to be within 213–237°, so a sloppy diagonal is fine. **This is the only diagonal in the setup, and it
  can't be removed:** a cardinal facing only reaches about 18 units, and the pocket needs 24–26.

#### Why there is no ±3-frame window for the position

- The pocket triangle is at most 2.6 units wide along x and 1.46 along z.
- One frame of the lightest walk is 2.008 units. So any timed move that ends inside the pocket is a 1-frame window.
- The setup gets around this by making a miss on one side harmless:
  - **Too far right** (x − z above −235.2) is out of reach. C-down does nothing.
  - **Too far left** is water.
- So: walk past the pocket on the harmless side, then step back one light Left tap at a time, with a check after
  each tap. At the right height, the pocket is up to 2.5 units wide along x, which is wider than a tap.

**What height means:** z, the height on screen. At z 514.65–514.95 the pocket is at least 2.3 units wide along x.
At z 515.0 it is 1.7, and at 515.1 it is 1.0.

**The corner reset fixes the height:**
- After Down a moment, Left until stopped and light Left, Mario sits exactly on x − z = −259.00.
- z still lands anywhere in 512.56–513.08, depending on where the last step stops (`reset_hist`; full tilt, light
  tilt and repeated settles all give the same 0.5 spread).
- Then one lightest Down tap (+2.008) gives z 514.57–515.09. Only the top 0.1 of that is the bad height, which is
  where the misses below come from.

#### Setup 1 (recommended): walk past and creep back (check-first)

1. **Get onto the dock** any way (keep your own travel).
2. **Corner reset:** Down for a moment (touch the lower-left edge), Left until Mario stops, then light Left for about
   1 s. All three are unlimited holds.
3. **Light Right for at least 12 frames.** 12 is the fastest; there is no upper limit. Every 2 extra frames costs one
   more loop below.
4. **One light Down tap.** Barely past the deadzone, 1 frame.
5. **Loop:**
   1. Z (stick neutral), then down-left, then B.
   2. After the hammer, C-down.
   3. If nothing happens, one light Left tap, then repeat the loop.

   The loop is 1–4 iterations for N = 12–15. Each loop is about 1.1 s as scripted (about 0.7 s if tight).
6. **Stage 2, all cardinal:** hold Right at least 20 frames, then Up at least 20 frames, then C-down while still
   holding Up. Keep holding Up while Sushie dives under the step and surfaces on the grass.
   - 100% for Right 20–90 and Up 20–60 frames, with ±5° on both, from 5 pocket landings.
   - The old Up-then-Right order failed when Right was 5° off: Sushie dove the wrong way, under the SE wall.

**Results:**

| Run | Setup | Trials | Swim on land / pocket | Water | Nothing happens |
|---|---|---|---|---|---|
| Full replay from the entrance (`rta_creep_*.jsonl`) | 1, N = 12–15 | 102 | 96 (94%) | 5 | 1 |
| RAM-placed starts (`rta_placed_walk`) | 1, N = 12–18 | 174 | 168 (97%) | 6 | 0 |
| RAM-placed starts (`rta_placed_walkfirst`) | 1, tap-first, N ≥ 13 | 80 | 78 | 2 | 0 |

- The full replay samples Left 58–72 frames, Down 115–140, ±5° on every full-tilt hold, light magnitudes 5–30,
  hammer timing and stage-2 lengths. Every miss is water, with z ≥ 515.07 (the bad top of the reset spread).
- The 1 "nothing happens" ran out of loop iterations in the script.
- With N = 11, all 26 trials go into the water. N = 12 is the lower bound.

**Cost:** from the corner to the C-down that works:

| N | Frames |
|---|---|
| 12 | about 46 |
| 13 | about 86 |
| 14 | about 113 |
| 15 | about 150 |

The runner's clip took 92 frames from the corner to C-down; the method itself needs about 46.

#### Setup 2 (baseline): the runner's method

Light Right exactly 12, Down tap, face, C-down once.

| N | Result |
|---|---|
| 12 | 36 of 40 trials work (90%); the misses are water |
| 11 | water, 54 of 55 (1 pocket) |
| 13 or more | nothing happens (safe; carry on with setup 1's loop) |

**Correction (Speedy Spin).** The runs above were done without Speedy Spin, and the runner plays with it equipped.
With `SPEEDY=1` (Speedy Spin equipped by a labelled diagnostic RAM write), 80 trials each:

| Setup | Swim on land | Water |
|---|---|---|
| Runner's method (N = 12, any light-tilt strength) | 77 of 80 (96%) | 3 |
| Setup 1, creep (N = 12–14) | 76 of 80 (95%) | 4 |

The earlier "about 31%" figure assumed the runner can't hold exactly 12 frames. It was never a measurement of the runner's
method, and they say it works every time when done right. With Speedy Spin, setup 1 is no better and is slower
(it needed 2–3 checks in 57 of 80 trials). **Use the runner's method.**

#### Setup 3 (not recommended): full-tilt Right 6–7 frames, then creep

56 of 80 work (70%). The ±5° error on a full-tilt hold shifts z, so this is worse than light tilt.

#### Texture cues

- The camera follows Mario.
- From the 640x480 reference shots (not committed), the dock fence moves about 1.8 px per unit of Mario's x.
- So a sprite-to-texture alignment is good to about ±1 unit. That is enough to judge "walked past the spot" in step
  3, but not the 0.1–0.4 unit precision the pocket needs.
- The wall reset is the only exact reference, and it fixes x − z, not z.

**Files:**
- `sushie_rta.py`: the full replays, setups creep and base.
- `sushie_rta_placed.py`: the RAM-placed start variant.
- `sushie_diveout_cardinal.py`: the stage-2 cardinal windows.
- `sushie_clip_inputs.py`: reads the clip's input display.
- `sushie_record_rta.py`: renders frames for the setup-1 video.
- **Data:** `data/sushie/rta_*.jsonl` and `clip_inputs.txt`.

## Mt. Lavalava two-moving-platforms room (kzn_11): avoiding the first Lava Bubble

Setup: Speedy Spin equipped, Lakilester out. `kzn11_make_state.py` makes the entry state: Mario walks in from the left (kzn_10). The route's per-frame inputs are in `data/kzn11_route_k12.json`. Videos: `kzn11_route.mp4` (the whole route) and `kzn11_route_island_slow.mp4` (the island part at 1/3 speed, with the bubble distances on screen). Map with the route drawn on it: `kzn11_map.png`.

**Fire bars: neither the global clock nor RNG.** All three (FireBarAI, centred at x −300, 0 and 325) start at yaw 0 when the room loads. They turn 8°/frame, so one turn is 45 frames. Each time Mario dodges inside a bar's circle it speeds up ×1.12, and it is gone after 10 dodges. So they are fixed by the frame you enter the room and by what you do in it. RNG and the global frame counter don't affect them.

**The Lava Bubbles.** They use FlyingNoAttackAI: alert radius 90, run ×1.3 and walk ×1.15, but spinning, jumping or riding stay at 90. They chase at 3.2/frame and turn 10°/frame. Contact is at distance < 20. Bubble 1 lives at (−150, 10) and bubble 2 at (150, 10). Each wander leg is random (50–100 frames, heading ±30°). Along the island's bottom wall (Mario's centre at z ≈ 65) Mario passes 55 units from bubble 1's home, inside its alert circle. **It notices you and chases on every run.** What saves you is speed and distance from the wall:

| how you cross the island (bars switched off for the last three rows, to isolate the bubbles) | runs | encounters | closest bubble 1 / bubble 2 |
|---|---|---|---|
| Speedy Spin chain, hugging the bottom wall (this route; spin start k 8–17) | 720 | **0** | 42.6 / 30.3 |
| same, slower spins (Z every 26 frames) | 100 | 0 | 45.0 / 32.0 |
| spin chain, 13 units off the wall (lane z 60) | 120 | 0 | 29.9 / 29.7 |
| spin chain, 18 units off the wall (lane z 55) | 120 | 118 | 12.3 |
| spin chain with a 25-frame stop at x −380 | 100 | 77 | 17.0 |
| spin chain with a 15-frame stop at x −200 | 100 | 100 | 16.6 |
| running (no spins) along the wall | 200 | 177 | 17.9 / 8.2 |

The runs vary the bubbles' starting heading, leg timer and position, and the RNG seed (`kzn11_mc.py`). So the ~1% probably isn't luck in the bubble's AI. An unbroken spin chain along the wall is never caught. It takes a slip to get caught: a late Z that breaks the chain, a short stop near bubble 1, or drifting about 15+ units off the wall.

**Route (533 frames ≈ 17.8 s from the first frame in the room to the loading zone):**
1. Walk in and stand just before the edge (x ≈ −770).
2. As the left platform comes toward you, run and jump on. Any time works while its left end is 50–85 units from the edge, a 35-frame window.
3. Stand on its left end. When the gap to the island is under 55–95 units (a 40-frame window), run and jump onto the island. You land at x ≈ −465.
4. **This is the only real timing in the route.** Start spinning right during room frames 229–241 (a 13-frame window). On screen, that's when the first island fire bar (left) has swept round to point at the camera, up until it points down-left. Chain Speedy Spins (Z each time the last spin ends; every 19–26 frames works) with the stick right and a little down, so Mario slides along the bottom wall.
5. Let the last spin carry you onto the island's right tip and stop on it (x ≥ 392; any z 55–70). Stopping short (x 376–388) puts you in the third fire bar.
6. C-down onto Lakilester. Ride down-right into the bottom-right lava (450, 110), right along the bottom (z ≈ 116) to x ≈ 780, then up-right onto the green ledge and into the exit.

The spin start is held back by the fire bars. Landing on the island earlier doesn't help, because the previous gap in the bars (frames 184–196) can't be reached. So 533 is the time for this route shape. I didn't have the time of the current human route to compare.

**Tolerances** (`kzn11_sweep.py` steers by what it sees, like a player; `kzn11_perturb.py` replays the recorded inputs blind with frame errors):
- With visual cues every step has a window: platform jumps 35/40 frames, spin start 13 frames, spin spacing 19–26 frames, lane z 60–73, mount tip x 392–404.
- Replaying the recorded inputs blind, one input moved by ±1 passes 23/24 times. Moved by ±2 it passes 15/24. The misses are both runs (left edge and platform) 2 frames early or late, the island jump 2 late, the 1st spin ±2, the 2nd spin 2 early, and the stop 2 frames late (into the lava). With every input randomly ±1 at once, it passes 17/40. The misses are almost all fire bars or lava; one is a bubble 2 encounter at the mount, after the earlier errors put Mario off his line. So it is a route to play by sight (bar angle, tip of the island), not by fixed frame counts.

Files:
- `kzn11_lib.py`: runner, policies, bubble randomiser, `disable_fire_bars` (test-only).
- `kzn11_make_state.py`.
- `kzn11_dump.py` / `kzn11_map.py`: collision map.
- `kzn11_mc.py`: Monte Carlo.
- `kzn11_sweep.py`.
- `kzn11_perturb.py`.
- `kzn11_video.py`.

### Copying the runner's movement without stalls (follow-up)

The runner sent two clips from the same run with nearly the same inputs: in clip 1 the bubble misses, in clip 2 it touches Mario. The goal was to keep their path and pace, never stand around, and never get touched.

Frames below are room frames, counted from the first world-mode frame after the fade-in:
- Clip 1 video frame = room frame + 9; clip 2 video frame = room frame + 511.
- The runner's clip-1 loading zone is at about room frame 496.

**Why clip 2 got caught: bad RNG, not inputs.**
- In both clips bubble 1 notices Mario at the same moment: the "!" is at room frame ≈ 257 in each. Then it chases at 3.2/frame.
- What differs is where the bubble already is. Its first wander leg (heading 60–120°, 50–100 frames) is drawn from the RNG when the room loads, before Mario moves.
- The runner's lane is mid-island (z ≈ 40–45). In clip 2 that leg had carried the bubble over the lane, and it touched Mario at room frame ≈ 263.
- My copy of their inputs on my state gets caught the same way (frozen at x −140, room frame 258).
- Crossing at z ≈ 42 with this route's other inputs, 110 of 300 runs with random bubble states and human timing errors are encounters (37%). The lane decides it, not small input differences.

**What each obstacle depends on** (emulator test, and checked against the clips):

| obstacle | depends on | evidence |
|---|---|---|
| fire bars | the room-load timer only. Each dodge inside a bar's circle also speeds that bar up ×1.12. | Idling 1, 3 or 7 extra frames in kzn_10, or 5 or 23 frames in nok_14, before entering gives identical bar angles (and platform positions) at room frames 0/30/60/100/160/240. In the runner's video, matching the bars between clip 1 and clip 2 (with the camera pan removed) gives a 501–502 frame offset. That is the same offset as the two fade-ins. A global timer would only line up if the gap between the attempts happened to be a multiple of 45 frames. |
| moving platforms | the room-load timer | Same test as the bars. Riding the left platform with Lakilester while it is past −45 makes it turn back early (EVS_UpdateLeftPlatform). |
| Lava Bubbles | the RNG state when you enter the room (leg 1, then every later draw), and Mario's path | Writing the seed at room frame 0 doesn't change leg 1, because it is drawn at load. Randomising leg 1 changes who gets caught. |

So nothing here runs on a global cycle. Time it from the room's fade-in, or by watching the bars.

**Building the route.** I started from the runner's inputs and changed as little as possible:
1. **Never stand while waiting for a platform.** Speedy Spin in place on the ledge and on the platform instead. About 12 frames on the platform are still standing: no spin fits before the run, and the runner stands there too (room frame ≈ 187). Those frames are set by the platform, so they cost nothing. Walking during them made the island jump less reliable.
2. **Slide on the bottom wall** (stick down-right while mashing Z; Mario's centre at z 65). This removes the lane error, and both bubbles stay far away: closest bubble 1 / bubble 2 = 41 / 28 over 600 runs, with contact at < 20.

   | lane (bars on, 300 random bubble states, exact inputs) | encounters | closest bubble 1 / 2 |
   |---|---|---|
   | z 55 | 0 | 32.5 / 33.3 |
   | z 60 | 0 | 34.1 / 26.4 |
   | z 65 (steered, not pushed into the wall) | 1 | 42.2 / 16.1 |

   With human timing errors, aiming at z 60 still lost 1 of 150 runs to bubble 2: Mario drifted to z 56 near x 110 while bubble 2 was coming at him.
3. **Jump each fire bar by sight**, about 2 frames before the bar reaches Mario.
   - Fixed room frames are too fragile. With every input moved up to ±2, only 270 of 600 runs got through (261 burned): a landing 1–2 frames off moves the spin chain against the bars.
   - The by-sight jump with a lead of 1–3 frames clears every run-start offset tested. A lead of 4 or more gets burned.
4. **Stop mashing Z from x ≈ 220, and don't queue a spin during a spin past x 100.** A queued spin fires after the bar-3 landing and carries Mario off the tip into the lava.
5. **Past x 300, stand and mash C-down once bar 3 has swept past Mario and points right** (65–105° past his direction from its pivot). Mounting at other moments let bar 3 come round and hit the rider: 1–4% of runs. The mount animation itself is about 6 frames of Mario standing.

Simulation note: the bars-off rows in the table above, and my first bars-off sweeps here, are not trustworthy. `disable_fire_bars` changes Mario's movement (in one test the path split at room frame 284). Everything in this follow-up has the bars on.

**Validation** (`kzn11_spread_mc.py`). Every trial replays the whole room with a fresh random bubble state and these human timing errors:
- entry jump −2..+1 (its window is frames 7–10);
- platform jump +0..2;
- run start ±2;
- lane ±4;
- spin every 6–8 frames;
- bar-jump lead 1–3;
- mount 0–3 frames late.

| route | trials | encounters | fire / lava | clears: mean (range) | expected time* |
|---|---|---|---|---|---|
| **winner**: wall slide, by-sight bar jumps, mash C-down once bar 3 points right (`data/kzn11_copy_params.json`) | 600 | **0** | **0 / 0** | **507.6** (503–555; above 512 only when the bar-3 moment is missed and you wait a turn) | **508** |
| same, C-down every 3rd frame | 600 | **0** | 7 / 0 (bar 3 on the ride) | 507.7 (503–511) | 515 |
| wall slide, no bar-3 mount timing | 300 | **0** | 7 / 0 (bar 3 on the ride) | 507.9 (504–511) | 522 |
| fixed-frame bar jumps, z 57 | 600 | 39 | 261 / 30 | 504.5 (498–511) | 835 |
| runner's lane z ≈ 42 (same policy otherwise) | 300 | 110 | 120 / 0 | 538 | — |

\* Expected time = mean clear time + (failure rate × 600 frames). 600 frames (20 s) is my assumed cost of a battle or a burn and recovery.

Compared with the runner's clip 1 (≈ 496), the winner is about 12 frames slower. Most of that comes from the bar-3 mount timing and the slightly longer wall line. Mounting without waiting for bar 3 isn't faster on average: it averages 507.9 because the bar gets the rider 2% of the time. My old route was 533.

**The route for a human:**
1. Run in and jump onto the ledge: A within room frames 7–10, at the end of the entry path. Spin in place at the edge until the left platform arrives.
2. Jump onto the platform as soon as it reaches the ledge (room frame ≈ 84). Spin in place on its right end.
3. At room frame ≈ 193, when the gap is small, run right and jump off the platform's right end. You land on the island at ≈ 214.
4. Hold down-right and mash Z (a spin every 6–8 frames). Mario slides along the bottom wall.
5. Jump each fire bar just before it reaches you:
   - bar 1 at about x −333 (room ≈ 230);
   - bar 2 over its pivot at about x 0 (≈ 272);
   - bar 3 at about x 280 (≈ 313).
6. Stop mashing Z around x 220, before bar 3. Land past x 300, then mash C-down once bar 3 has swept by and points right (toward the exit).
7. Ride Lakilester over the tip, down-right into the lava, right along the bottom (z ≈ 116) to x ≈ 780, then up-right onto the ledge and into the exit.

Video: `kzn11_copy_route.mp4`. The left side is this route, with labels, the room frame and both bubble distances. The right side is the runner's clip 1 at the same room frame.

Files:
- `kzn11_copy.py`: the policy.
- `kzn11_copy_mc.py`: Monte Carlo from the island landing.
- `kzn11_spread_mc.py`: full-room Monte Carlo with human timing errors.
- `kzn11_copy_video.py`: side-by-side video.
- `kzn11_render.py`: screenshots of chosen frames.
- `data/kzn11_copy_params.json`: the winner.
- `kzn11_make_state.py`: VIA=kzn_10 for a real entry.

#### Proof: the lane decides it (same bubble, same inputs, only the lane changed)

**1. Clip 2's bubble state, reproduced.** I replayed the runner's movement on their lane (z 42) and searched bubble 1's first wander leg (heading 60–119°, length 50–100) together with the RNG seed, which drives everything later including the chase.
- In every combination the bubble notices Mario at room frame 255. Clip 2's "!" appears at about 254–257, and clip 1's at about 257.
- Mario is only touched when the first leg heads 108° or more, i.e. drifting toward the camera, into the runner's lane:

  | first-leg heading | 60–105° | 108° | 111° | 114° | 117° |
  |---|---|---|---|---|---|
  | touched on the runner's lane (40 RNG seeds each) | 0 / 640 | 2 / 40 | 9 / 40 | 13 / 40 | 25 / 40 |

- The leg length makes no difference: the bubble is still on its first leg when it notices Mario.
- Heading 117° with seed 249103477 matches clip 2:
  - the bubble sits over Mario's lane at the "!";
  - it touches him at room frame 257–258;
  - the encounter stars appear on the same frame as in the runner's video (263).
- Clip 1's bubble (its "!" is far up and to the right of Mario) is one of the headings at 105° or less. None of those ever touched Mario on the runner's own lane (0 of 640).
- So getting caught took both: the bad RNG draw (heading 108°+, about one room load in five) and the mid-island lane.

**2. Same bubble, same inputs, only the lane changed.** Video: `kzn11_proof_lane.mp4` (0.6 MB, 15 fps, room frames 200–330).
- Left panel: the runner's lane (z 42). Mario is touched at room frame 257–258.
- Middle panel: identical inputs and timing, but Mario slides on the bottom wall (z 65). The same bubble chases but never gets closer than 42; it is 87 away at frame 263.
- Right panel: the runner's real clip 2 at the same room frame.
- Each emulator panel has a top-down inset with bubble 1's alert radius (90) and contact radius (20).

**3. Controlled lane sweep.** Same inputs and timing (the winner's policy), only the target lane changed. 200 random bubble states each (both bubbles' first legs plus the RNG seed), bars on, from the same island landing (`kzn11_copy_mc.py`):

| lane | encounters | other | closest bubble 1 / bubble 2 |
|---|---|---|---|
| z 65, sliding on the bottom wall | **0 / 200** | — | 42.5 / 29.3 |
| z 60 | 0 / 200 | — | 38.7 / 25.4 |
| z 55 | 14 / 200 (7%) | 2 burned | 42.5 / 17.9 |
| z 50 | 51 / 200 (26%) | 147 burned (this lane lines Mario up badly with the bars, so many runs end before a bubble can reach him) | 39.0 / 12.5 |
| z 42, the runner's lane | **120 / 200 (60%)** | — | 18.1 / 12.8 |
| z 42 with a 15-frame stop at x −200 | 120 / 200 | — | 18.1 / 12.8 |
| z 65 with a 15-frame stop at x −200 | 0 / 200 | — | 42.5 / 26.1 |

Which bubble does it, judging by where Mario was caught: on the runner's lane, 14 of the 120 encounters are bubble 1 (x < 0, the clip-2 kind, 7% of room loads) and 106 are bubble 2 (x ≈ 80–120). At z 55, all 14 are bubble 2. Past bar 2 my copy simply holds z 42; the runner may not stay that far up the island there, so 60% overstates their own risk from bubble 2. Bubble 1, the clip-2 one, is 7% on their lane and 0% on the wall.

None of these runs stop except the two rows that say so. The lane alone takes the rate from 0% to 60%. A 15-frame stop changes nothing on either lane, so it was the lane, not stopping. On the wall even a stop is safe. Bubble 2 matters too: away from the wall, Mario also passes close to bubble 2 near x 80–120.

`kzn11_proof_video.py` makes the video. `PROOF_SEED=249103477 kzn11_proof_video.py 117 75 42 70 out.mp4 CLIPDIR 511` reproduces it (CLIPDIR holds clip-2 frames numbered by video frame).

## Bowser's Castle statue rooms with Speedy Spin (kpa_111 Dry Bones room, kpa_115 Hammer Bros room)

Two Chapter 8 rooms where you push a Bowser statue while enemies throw things at you. Both were searched in the emulator
with Speedy Spin equipped. Frames below are game frames (30 per second), counted from the first frame of the room.
Success rates are over random RNG seeds: gRandSeed is overwritten in the test (`c8_sim.py`) only to stand in for the
run's unknown RNG. The route inputs never depend on the seed.

Why both rooms fail the same way: once the 20-frame push is held, the push script locks Mario's input for 100 frames.
During that lock Mario moves with the statue and cannot be hit. The **first frame you have control again** is the
dangerous one. A projectile that was already falling on Mario's spot hits him on that frame, and nothing you press on
that frame can stop it. Spinning only bounces projectiles away with Spin Attack or Dizzy Attack equipped, which this
loadout doesn't have. So consistency comes down to *when* control returns compared with the enemy's throw cycle.

### kpa_111: the Dry Bones room after the 4 cannons (push the left statue to the right)

**Route** (`c8_eval.py` program; stick values out of 80, positive y is up):
1. When Mario can first move (game frame 11 of the room), hold right and slightly up (about 12°) and press **Z**.
2. When the fast part of the spin ends (22 frames, about 0.7 s), press **A** to jump. That cancels the slow tail.
   Hold up-right (about 20°) for about 25 frames.
3. Hold right, slightly up (stick 80,20), into the statue's left face. Contact is at game frame 79 and the push starts.
   Keep holding right through the push.
4. When control returns, mash **Z** while holding **up**. Mario spins up through the opening and the room ends at
   frame **202**.

`[[32,78,17,22],[128,75,27,1],[0,75,27,25],[0,80,20,136]] + [[32,0,80,1],[0,0,80,1]]*8 + [[0,0,80,30]]`, pre 11.

| route | exit frame | success |
|---|---|---|
| naive walk + mash Z/up at control return | 237 | 175/200 (87.5%) |
| naive walk, no mash | 239 | 81/100 |
| **Speedy Spin route** | **202** (−35 frames) | **285/300 (95%)**: pre 11/12/13 = 95/98/92 % |

Timing robustness: the spin route was also tested with the jump 2 frames early or late, the up-right hold 5 frames
shorter or longer, and the start up to 2 frames late (32 seeds each). It succeeded 813/864 (94%) overall:
- Jumping 2 frames **early** costs 4 frames and drops to about 88%.
- Jumping 2 frames late costs 2 frames and still succeeds 93–97%.
- The up-right hold length doesn't matter.

If Z is pressed before Mario can move (pre 9–10), the spin is dropped. Mario then walks into Dry Bones #1's first bone
(thrown at a fixed time from the start of the room) and it fails 100% of the time. So press Z when Mario is able to
move, not before.

**Remaining failure (about 5%)**: Dry Bones #2 (the right one) throws every 27 frames while Mario is in its range. Its
phase depends on when it first notices Mario, which comes from its random wander and facing. If it throws 16–20
frames before control returns, the bone lands on Mario's end spot exactly on the first free frame
(`videos/c8_kpa111_failure_bone_at_control_return.mp4`).

Ideas that were ruled out:
- Waiting at the statue face for a throw first (`c8_cue111.py`): Mario can be hit while standing there, so every seed
  fails.
- Escaping the bone's reach: Mario's end spot is fixed at about (314, 13–33) and stays inside Dry Bones #2's 180-unit
  range.
- Contact heights from z 13 to 39: same rate.

### kpa_115: the Hammer Bros + Bowser statue push room (push the middle statue to the right)

**Route**:
1. Hold up-right (about 20°, stick 74,27) and press **Z** right away.
2. After 18 frames of the spin, press **A** (jump) while holding right, slightly up (stick 79,14), for 5 frames.
3. Hold right into the statue. Contact is at about frame 29, so the 20-frame push is done before the Hammer Bro's
   first hammer arrives (around frame 57).
4. Keep holding right. When control returns (about frame 150), mash **Z** while holding **up**. The room ends at
   frame **154 + your start delay**.

`[[32,74,27,18],[128,79,14,1],[0,79,14,5],[0,80,0,121]] + [[32,0,80,1],[0,0,80,1]]*8 + [[0,0,80,60]]`.

| route | exit frame | success |
|---|---|---|
| naive walk (Hammer Bro walks over and touches you / hammers) | 185 | 16/100 |
| **Speedy Spin route**, start delay 0–9 frames | **154–163** (−31) | 308/400 (77%) |

By start delay (frames from the room's first frame to the spin; 40 seeds each, 16 for 10–17):

| delay | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14–17 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| success % | 90 | 0 | 58 | 100 | 100 | 100 | 100 | 95 | 28 | 100 | 100 | 100 | 63 | 0 | 6–44 |

**Failure cause**: the Hammer Bro stands at about (100,123), more than 70 units from Mario, so it throws instead of
chasing. A new hammer comes every 8 frames, each aimed at Mario's current spot. Its throw schedule is set from the
start of the room (not by Mario), so the start delay alone decides whether a hammer is coming down on Mario on the
first free frame (`videos/c8_kpa115_failure_hammer_at_control_return.mp4`, delay 1).

Practical version: wait a short beat after the room appears (about 3–7 frames, roughly 0.1–0.25 s) before spinning.
That band is 99% (198/200). Spinning on the very first frame is 90%, but 1–2 frames late is the worst case.

Ideas that were ruled out:
- Waiting at the statue face before pushing (0–8 frames): the bro's cycle doesn't follow Mario, so it stays at about
  45%.
- Six approach paths with contact heights from z 13 to 40: 54–77%.
- Other moves on the first free frame:
  - walk up: 44%
  - mash A: no exit
  - spin left: no exit
  - spin up: best

### Long-run ranking without standing still (`c8_rank.py`)

The tables above fix the start frame. A real run doesn't, and the runner never stands still on purpose. So each
strategy was replayed many times. Every replay draws a random gRandSeed (DIAGNOSTIC, as above) and random human
timing:
- a press with nothing to time it against after the room appears comes 0–10 frames late (uniform);
- a press timed by sight (Mario's position, the end of the fast spin) is off by 0 (40%), ±1 (20% each) or
  ±2 frames (10% each);
- no strategy waits: either the first press is that reaction, or the stick is held through the door so Mario runs
  from his first free frame. Holding the stick through the door makes the run start frame-exact
  (kpa_115: Mario moves on frame 1; kpa_111: on frame 12).

Expected time counts a failure (a battle) as 600 frames (20 s); the ranking doesn't change between 300 and 900.

**kpa_115 (Hammer Bros)**: success is set by the frame Mario touches the statue. Touching it on frames 40–43 is
91–100%, 38–39 is 0–1%, 35 is 100% but 34 and 36 are 69–77%. So the best route aims at frames 40–43 and gets there
from a frame-exact start (`c8_rank.py 115 ... 500`):

| strategy | success | mean exit | expected time |
|---|---|---|---|
| **hold up-right (74,27) through the door, run 10 frames, Z; A after 20 frames of spin; then as before** | **95.0%** (475/500) | 166.5 | **197** |
| same, Z after 5 frames of running (spin 18) | 75.6% | 159.5 | 306 |
| old route, Z on reaction (no held stick) | 66.0% (43 of the misses are jumps that miss the statue line) | 159.8 | 364 |
| run then spin with no jump | 0% (the spin misses the statue) | – | – |

Sweep of the run length (spin 18, 80 replays each): run 4–6 frames 75–79%, run 7–8 46–58%, run 11–13 80–84%.
With spin 19–21 (200 each), run 10 frames is best: 87.5 / 94 / 92.5%. Run 9 and 12 are 77–85%.

How to do it (`videos/c8_kpa115_run_spin_route.mp4`):
1. Hold up-right (stick about 74,27) through the door so Mario runs in at once.
2. After about 1/3 s of running (10 frames, about 43 units; see the video for where Mario is), press
   **Z**.
3. Let the fast part of the spin finish (about 20 frames), then press **A** while holding right, slightly up
   (79,14), for 5 frames.
4. Hold right into the statue (touching it on frames 40–43) and mash Z with up when control returns.

It costs about 7 frames over the old fixed-start best, and removes the start-frame gamble.

**Grounded push (no jump)**: the same held-stick start, but with no A. The spin is aimed at 20° (stick 75,27). Its
fast part carries Mario right up to the statue face (z about 25), and he starts the push straight from the spin.
Switch the stick to straight right when the spin ends (about 20 frames after Z).

| strategy | success | mean exit | expected time |
|---|---|---|---|
| jump route (above) | 95.0% (475/500) | 166.5 | 197 |
| **grounded: hold 20° through the door, run 10 frames, Z, right when the spin ends** | 92.2% (461/500) | 167.1 | 214 |
| grounded, Z on reaction (no held stick) | 52.5% (63/120) | 172.0 | – |

Grounded sweeps:
- Run length (120 replays each): run 9–10 frames 92.5%, run 8 or 11 68–86%, run 6–7 or 12–14 26–73%.
- Spin angle: 17° misses the face (0%) and 23° gives 43%.
- When you switch to straight right (12 or 20 frames after Z) doesn't matter.

Why the jump isn't faster: traced on one seed, both routes start the push on the same frame (41) at the same spot
(x 15.2, z 25.7–26.9). The push begins one frame after the spin ends either way. The jump only cancels the spin's
slow tail and lands Mario at the face, and the grounded spin reaches the face on its own. The 3-point gap (about 1.8
standard errors over 500 replays each) is near noise. If anything it comes from how press timing errors move the
push-start frame inside the safe 40–43 band. Pick the grounded route if you prefer it; it is one press fewer.
Video: `videos/c8_kpa115_grounded_push_route.mp4`.

**kpa_111 (Dry Bones)**: the misses come from Dry Bones #2's random wander, not from timing, so no start or press
timing changes the odds (`c8_rank.py 111`):

| strategy | success | mean exit | expected time |
|---|---|---|---|
| **hold right, slightly up (78,17) through the door, Z after 4 frames of running, then as before** | 91.8% (597/650) | **203.5** | 253 |
| old route, Z on reaction | 92.5% (601/650) | 208.3 | 253 |
| held stick, Z after 1 / 2 / 3 / 6 / 8 frames (150 each) | 91 / 89 / 93 / 91 / 79% | 203–206 | – |

The odds are the same within noise; the held-stick start is about 5 frames faster on a success, so it's the pick
(`videos/c8_kpa111_run_spin_route.mp4`). Pressing Z later than about 6 frames into the run starts to cost odds.

### Files

- `c8_make_state.py`: builds the room-entry savestates (boots and hammer 2, Speedy Spin equipped, no other badges).
- `c8_sim.py`: room runner (exit, encounter or timeout).
- `c8_eval.py`: seeds × start-delay evaluation.
- `c8_trace.py`: positions of Mario and every NPC.
- `c8_throws.py`: throw log.
- `c8_fastsearch.py`: spin → jump → walk grid to the statue face, enemies parked (geometry only).
- `c8_cue111.py`: the wait-for-the-throw test.
- `c8_video.py`: renders a route to mp4.
- `c8_rank.py`: long-run ranking of strategies over seeds and human timing.
- Videos: `videos/c8_kpa111_dry_bones_spin_route.mp4`, `videos/c8_kpa115_hammer_bros_spin_route.mp4`, plus the two
  failure clips.

## Dry Dry Ruins Pyramid Stone Room (isk_05): the slit by the exit

**Question:** can the slit in the wall beside the way out be clipped through or climbed?
**Answer: no.** It is sealed by an invisible wall Mario can't get within about 12 units of. There is also nothing
useful behind it except, at most, the exit passage, and nothing realistic reaches that.

**The room** (decomp `isk_05`, "Pyramid Stone Room"): one exit, a walk exit to isk_04 on the passage floor
(collider 0). Breaking the Super Hammer block starts the Stone Chomp ambush: the door (collider 2, (455,−262)–(498,−287),
y 25–85) slams shut and only opens again if you win. Fleeing leaves it shut. So a way through here would skip the Stone
Chomp fight.

**The slit** (figure `figures/isk05_door_slit.png`, collision `data/isk05_collision.json`):
- It is the small wedge between the left room wall, the short wall stub left of the door ((440,−254)–(455,−262)) and
  invisible wall 8 (flag 0x8000, (429,−270)–(455,−262), y 25–174, up to the ceiling). Its sides are about 19, 17 and
  27 units, too small for Mario's collision even if it were open.
- The landing floor (collider 10) pokes out behind the walls there, and the passage side walls (collider 3) are one-sided.
  So a Mario who got behind the back wall at that corner could walk into the passage and out. That is why it looked
  promising.
- The walls go up to the ceiling (y 174), so there's nothing to climb to.

**Searches** (Speedy Spin, Super Hammer, door shut as after the ambush; a hit = Mario behind the back-wall line, on the
exit floor, any map change, y < −5 or > 90). Start spots were only ones Mario really reached (`isk05_reach.py`: 40,320
positions from walking and spinning everywhere). The closest he gets is 12.4 units from wall 8, 13 from the left door
jamb and about 10 from the door:

| Search | What | Hits |
|---|---|---|
| `isk05_slit_search.py`, Kooper | 159 reachable spots within 28 units of the door / wall 8 × 72 directions × stick 80 and 30 × walk / spin / jump / hammer / Kooper C-down (114,480 runs) | 0 |
| same, Parakarry (`PARTNER=4`) | 60 spots × 72 directions × 2 strengths, Parakarry's carry | 0 |
| `isk05_force.py` | 30 spots: jumps into the door / wall 8 with Mario's speed held by RAM at 4–160 | only at speed ≥ 80 near the slit (lands in the void behind the left wall, no floor), or ≥ 26 sliding into the far right room corner; never the passage |

Mario's real top speed here is about 11 (Speedy Spin), and Lakilester isn't available in Chapter 2. So none of the
forced-speed hits can happen in a run, and none of them reaches the exit floor anyway.

Not covered: the room's far right corner at (580,−335). It only leaked at forced speeds of 26 or more, and normal
movement there wasn't searched.

**Videos:**
- `videos/isk05_closest_attempt.mp4`: the closest real approach. From the room entry with the door shut, a Speedy Spin
  chain toward world angle 72° (stick about (−17, 78)) pins Mario 12.4 units from the invisible wall, which is as close
  as any of the searches got. An overlay shows the distance and the inputs.
- `videos/isk05_forced_speed.mp4`: **RAM-forced, not possible in a run.** A jump from the landing at 110° with Mario's
  speed held at 80 by memory writes passes the slit corner and falls into the void behind the left wall, not the exit
  passage.
- Both are rendered by `isk05_video.py` (`MODE=closest|forced`). Its door collision is shut by a RAM write, but the door
  model is still drawn open.

Scripts (run with cwd = the bot working copy): `isk05_make_state.py` (entry state, `PARTNER`), `dump_collision_isk05.py`,
`isk05_reach.py`, `isk05_slit_search.py`, `isk05_force.py`, `isk05_figure.py`. Results: `data/isk05_slit_results.json`.

### The lower part of the door frame (near-camera jamb)

**Question:** can Mario clip through the bottom of the door frame instead, at the jamb nearer the camera?
**Answer: no.** With the door shut as after the ambush, Mario can't get closer than 11.2 units to that corner, and nothing
gets behind the frame into the exit passage.

**The corner** is at (498, −287). Three pieces of collision meet there:
- the shut door (collider 2) on one side;
- the sloped back wall (wall 5), running from (498, 25, −287) down to (580, 0, −335);
- the landing's front side face (collider 10, (477, −317)–(498, −287), y 0–25), the "step" under the doorway.

The passage's right side wall (collider 3, (523, −244)–(498, −287)) is one-sided and faces into the passage. So a Mario who
got past the corner at floor level would not be stopped by it. That is why this corner was worth checking.

**Searches** (door shut, same hit rule as above). Start spots came from a new reach map with starts around the landing
and the floor under it: 50,400 positions. The closest Mario got by walking and spinning was 11.2 units from the corner on
the landing and 15.4 on the floor. He never got behind the back-wall line (best −9.8).

| Search | What | Hits |
|---|---|---|
| `isk05_slit_search.py`, Kooper | the 60 reachable spots nearest the corner (landing and floor, within 40 units) × 36 directions × stick 80 and 30 × walk / spin / jump / hammer / Kooper (21,600 runs) | 0 |
| same, Goombario / Bombette / Parakarry | the 30 nearest spots × 36 directions × 2 strengths, partner ability (2,160 runs each) | 0 |
| `isk05_pin.py` (wall pin) | the 12 nearest spots: stick held into the corner, square into the back wall or into the landing's side face for 4 or 12 frames, then every 15° × walk / spin / jump / tapped stick × 2 strengths (414,720 frames) | 0 |
| `isk05_force.py` | the 10 nearest spots: jumps into the frame with Mario's speed held by RAM at 4–160 | never the exit floor: ≥ 26 slides along wall 5 into the far right room corner, ≥ 100 ends up behind the left wall |

The closest real attempt is 11.24 units. Mario stands on the floor at (502.7, −303.0) under the corner, holds the stick
into the landing for 4 frames, then does a light jump toward world angle 30°. He hops up against the landing's front
corner at (492.3, −296.7) and drops back. Holding the stick straight into the corner doesn't press him in either: the
sloped wall deflects him, and he slides off along it.

**Video:** `videos/isk05_door_jamb_attempt.mp4` replays that attempt from the room entry. An overlay shows the distance
from Mario's centre to the corner and the inputs. It is rendered by `isk05_video.py` (`MODE=jamb JPLAN=502.7,-303.0,106.36,4,30,2,30`).
Results: `data/isk05_door_jamb_results.json`.

## Ultra Shroom: inside the castle or outside by the flames (12-07 16:01 seed watch)

Measured from the gRandSeed watch on a console run (Normal Boots, Ultra Shroom eaten inside the castle):

- The RNG advances **about 1.0 step per frame both outside** (the courtyard with the braziers: 1.00-1.07 per frame over
  2 s bins) **and inside** the castle (0.83-1.07). The flames don't draw extra random numbers.
- Eating the shroom adds a short burst (the 2 s bins around the eat read 2.3-2.8 per frame, a few dozen draws), the same
  wherever it is eaten.
- The Hallway's first Charge is read with a full search (it locked in 1.45 s this run), so where the shroom is eaten
  doesn't change how well the page reads the Hallway, and no menu choice there changes the Time Out odds: those come from
  the Hallway battle's own draws after the lock.
- **Recommendation:** eat it wherever is fastest for the route. Not checked in the emulator.

## Toad Town (mac_02): Bub-ulb Magical Seed dupe with text storage, no result

**Verdict:** it can't work. Every Bub-ulb run in the emulator either set `GF_MAC02_Gift_MagicalSeed1` before Mario got control back, or never gave control back. This held over 12,000+ runs, with Goombario and with Bombette.

**Why it can't work**, from the decomp (ver/jp) and checked in RAM:
- **Every message wait shares one flag.** `SpeakToPlayer` and `ShowMessageAtScreenPos` all wait on one global, `D_802DB264` (0x802DB264). It is an s32, so write the whole word. Any box that finishes closing writes 1 there and releases every waiting script.
- **So a stored box shifts Bub-ulb by one message.** `SpeakToPlayer(0087)` returns as soon as the older box closes, while 0087 is still on screen. Then `Set(GF_MAC02_Gift_MagicalSeed1)` runs, the interact script ends, and the conversation ends.
- **Only then does Mario get control.** The conversation holds +1 on the input-disable counter (`disable_player_input` in encounter.c), and gives it back only when the interact script no longer exists. Every disable in reach is paired with an enable, so `PS_FLAG_INPUT_DISABLED` can't clear while the script waits in 0087.
- **So "walking during 0087" means the flag is already set.** In the emulator, with the stored box's close on the frame 0087 opens:
  - f176: seed added, flag 0, input off, encounter 4 (TALK).
  - f178: flag 1.
  - f179: input on, encounter 2.
  - From f180: Mario walks with the 0087 box up. He reaches the south exit at f220 (map change).
  - Back in mac_02, Bub-ulb is popped up. Talking gives 00A6, and key items hold one seed (0x2B).
  - Video: `videos/seed_bubulb_0087_walk.mp4`, made by `seed_demo_video.py` and `seed_caption.py`.
- **The window does exist, but nothing reaches it.**
  - From the got-item popup to the Set, Mario's action is IDLE: `item_entity.c` sets it when the popup closes. `UseExitHeading` only checks the action state.
  - But nothing can put Mario's `floorBelow` on an exit collider during that time. The input flag stays set, and the exit floors are ≥150 units from Bub-ulb (150, 20, 500); the south exit `deilis` is x −63..63, z 625..725. You can only talk within about 38 units.
  - An exit stored before the talk does NOT fire on the popup-close IDLE: the talk pauses it. Tested with real LZS in the next section.
- **JP also has no easy text storage here.** The two mac_02 signs are far apart:
  - The Signpost entity at (−375, 190) reads 立ち入り禁止.
  - The direction sign, collider 12 at (−92, −182), lists 南 キノコタウン駅. It sits on the y=20 sidewalk.
  - Toad 4 at (−26, −220) is out of talk range from any spot that reads the sign.
- **Goombario's tattle has guards.** It refuses when `inputDisabledCount != 0`, and it aborts if the count rises during its 3-frame delay.

**Searches** (all negative):
- **At the sign:**
  - `seed_storage_scan*.py`: grid and button pairs.
  - `seed_storage_random.py`: 2,400 random 30-frame sequences.
  - `seed_storage_spin.py`: Z spin buffer, C-down held, and A, for Goombario and Bombette (9,216 runs). It never had two boxes open, and never had the input flag clear while a box stayed open.
- **At Bub-ulb:**
  - `seed_bubulb_brute.py`: the stored box's close forced on every frame (1 or 2 closes), A every 4 to 16 frames, plus Z / C-down / Z+C-down held, with the stick toward the south exit. 2,630 runs per partner, 0 bad.
  - `seed_talk_tattle.py`: Z and C-down around the talk press, 1,024 runs per partner, 0 bad.

## Toad Town (mac_02): Bub-ulb Magical Seed dupe with loading zone storage, no result

**Verdict:** it can't work with real inputs. LZS gets the mac_03 exit stored all the way to Bub-ulb, and the talk starts with it stored. But starting the talk **pauses** the stored exit script, and it is only resumed when the conversation ends, after `Set(GF_MAC02_Gift_MagicalSeed1)`. The exit then fires with the flag already set.

**Why** (decomp, confirmed in RAM):
- Every mac_02 walk exit is `EVT_EXIT_WALK`, whose first command is `SetGroup(EVT_GROUP_EXIT_MAP)` = 0x1B. That group includes `EVT_GROUP_FLAG_INTERACT`.
- The conversation start (`ENCOUNTER_TRIGGER_CONVERSATION` in `encounter.c`) calls `suspend_all_group(EVT_GROUP_FLAG_INTERACT)`. This sets `EVT_FLAG_PAUSED` on the stored exit script, which sits in `UseExitHeading`.
- It is cleared only by `resume_all_group(EVT_GROUP_FLAG_INTERACT)`. In this conversation that runs only at `ENCOUNTER_SUBSTATE_CONVERSATION_END`, which waits for the interact script to finish, after the Set. The other callers can't run during the talk:
  - `set_time_freeze_mode(NONE)`: the got-item popup for `GiveItemReward` uses the flag-0x2000000 path that skips it, and ground item pickups are refused while `gEncounterState` is not neutral.
  - `start_battle` / `StartBossBattle`: no battles here.
  - `ResumeGroup`: no mac_02 or common script uses it.
- A fresh, unpaused exit script would need the trigger to fire during the talk. That needs `floorBelow` (a raycast under Mario, `update_player_shadow`) to be an exit collider while Mario stands in talk range of Bub-ulb, 125+ units from `deilis`. Pipes need Down with input enabled.
- So the previous note that "an armed exit fires on the popup-close IDLE before AddKeyItem" was wrong about the cause. The exit never sees that IDLE, because it is paused.

**The LZS route** (`seed_lzs_route.py`, `data/seed_lzs_route.json`, 73 frames from `mac02_e3.st`):
- Jump south from (0, 0, 600) onto `deilis` (collider 3), holding A for 6 frames with the stick at (0, −80). The trigger fires midair, and the script blocks in `UseExitHeading`.
- Land at z 630.6 with a neutral stick.
- Then 4 LZS jumps (A for 6 frames, the stick held in the air, neutral on the landing frame), each starting with A on the frame after the landing frame:
  - (52, 61) to (35.9, 587.7)
  - (53, 60) to (67.5, 551.5), on the planter
  - (53, 60) to (104.3, 509.3)
  - (20, 23) to (129.2, 479.5)
- **A on the next frame talks instead of jumping.** In the same player update, LAND falls to IDLE, idle runs `check_conversation_trigger` before the jump check, and the action becomes TALK. So the conversation starts with the exit stored.

**RAM timeline, real inputs** (frame 0 = the talk A; A every 8 frames; `seed_lzs_video.py real`):

| frame | event |
|---|---|
| 0 | action TALK, encounter still neutral; exit script live in `UseExitHeading` (stateFlags 0x21, group 0x1B) |
| 1 | encounter 4 (conversation), input off; exit script stateFlags 0x23 = **PAUSED** |
| 2–149 | 0085, then 0086 |
| 168 | got-item popup closes: Mario **IDLE**; exit still paused, so it doesn't fire |
| 183 | `AddKeyItem`: seed in key items, flag 0; 0087 opens; exit still paused |
| 237 | 0087 closed |
| 239 | `Set`: flag 1 |
| 240 | conversation ends: `resume_all_group`, exit un-paused, input on |
| 241 | exit fires: `PA_FLAG_CHANGING_MAP`, GotoMap, game mode 5. Flag already 1 |

Back in mac_02, Bub-ulb says 00A6 and key items hold one seed. If A is pressed on frame 240, Mario starts a new talk in the same update and the exit stays stored (paused again), but that doesn't help.

**The window would work if the pause didn't exist** (`seed_lzs_unpause_probe.py`, a RAM poke that clears `EVT_FLAG_PAUSED` on frame T; not a real setup):
- **T ≤ 181:** the exit fires on the popup IDLE (frame 169) or on frame T. Game mode 5 starts before `AddKeyItem`, item entities don't update during CHANGE_MAP, and no seed is added. This part of the old note is right.
- **T = 182…238 (57 frames):** the exit fires on frame T, `AddKeyItem` has run (or runs on 183), and the map load kills Bub-ulb's script before the Set. mac_03 loads with seed 1 and flag 0.
- **Poke on frame 190, followed through** (`seed_lzs_video.py poke`): back in mac_02, Bub-ulb is still buried, says 0085, and gives the seed again. Key items hold **2 × 0x2B**. This shows the only missing piece is the pause.

**Brute force with real inputs** (`seed_lzs_talk_brute.py`): during the talk, each of Start, B, Z, L, R, C-down, C-left, C-right, C-up, D-down and Z+C-down, every 1/2/3/5 frames, with the stick neutral or toward the exit. That is 96 runs, and the exit script never left PAUSED before the Set.

**Videos** (captioned, with game audio; the caption bar shows `GF_Seed1 flag`, seeds held, Mario's action, the exit state and the map):
- `videos/seed_lzs_bubulb_real.mp4`: the real-input LZS talk.
- `videos/seed_lzs_bubulb_rampoke.mp4`: the RAM-poke counterfactual, ending with 2 seeds. It is marked as a poke in the title.
- `videos/seed_bubulb_0087_walk.mp4`: re-rendered with audio and the same caption bar.
- `seed_av.py` renders them: Glide64 frames from Xvfb, paced by the COP0 clock, and `audcap.so` audio through `M64P_AUDIO` / `AUDCAP_FILE`.
- Build `audcap.so` with `gcc -O2 -shared -fPIC -o audcap.so audcap.c -I../mupen64plus-core/src/api`.

## Toad Town (mac_02): Bub-ulb Magical Seed dupe with LZS and text storage combined, no result

The runner asked for "the LZS method with the text as seen in my video": a stored sign box on screen plus a stored exit while talking to Bub-ulb. **Verdict: it does not dupe, in any order.** No sign, box or text storage can un-pause the stored exit during the talk. The talk only ends (and resumes the exit) after `Set(GF_MAC02_Gift_MagicalSeed1)`. Also, the two storages can't be carried together with real inputs: every LZS jump is an A press, and A closes the stored one-page sign box.

**Real text storage in JP:** still not reproduced. In (ii) and (iii) below, the stored box is **forced**, and labelled as such: one RAM write of 1 to `D_802DB264` (0x802DB264) while the sign box is open. That is exactly what a second box finishing its close does. The sign script returns, gives input back, and leaves its box on screen with nothing waiting on it, which is the clip's state. Everything else is real inputs.

**Why nothing can resume the exit mid-talk** (decomp):
- The exit script is paused by `suspend_all_group(EVT_GROUP_FLAG_INTERACT)` at conversation start. Only `resume_all_group` clears the pause.
- The callers that resume INTERACT are:
  - conversation end;
  - `set_time_freeze_mode(NONE)`: menus, pause, item use, partner switch, Goombario's `TattleEnd`, hidden panel, save block, heart block;
  - battle;
  - `ResumeGroup`.
- Sign scripts (`EVS_OnInspect_StreetSign`, `EVS_ReadSign`) only do `DisablePlayerInput` + `ShowMessageAtScreenPos`. They never suspend or resume anything. A stored box only writes `D_802DB264`.
- **JP-only bug found on the way.** In JP, `SelectTattleMsg` returns without setting -1 when Goombario is not grounded. The tattle script then runs `TattleEnd` → `set_time_freeze_mode(NONE)` → `resume_all_group(INTERACT|MENUS)` at once.
  - It still can't be used here. C-down needs `inputDisabledCount == 0`, action ≤ RUN, and `!is_starting_conversation()` (`check_input_use_partner`).
  - The conversation also calls `partner_disable_input`.
  - So it can only run before the talk's suspend, never after it.

### Ordering (i): exit stored first, then read the sign (real inputs)

**Setup:**
- `seed_lzs_text_sign.py route` stores deilis (the south exit) from entry 3. It LZS-jumps 27 times, 398 frames, all the way to the street sign on the sidewalk, (−73, 20, −184), with the exit still stored (`data/seed_lzs_sign_route.json`).
- `test` / `test2`: 24 landing spots × A delays × sticks, plus 1,404 last-jump variants.

**What happens:**
- **A on the frame after landing does not read the sign.** `curInspect` becomes 12 (the sign), but `touchingWallTrigger` is 0 because the landing frame had a neutral stick. So `check_input_jump` jumps (LZS continues), and the sign trigger then fails `phys_can_player_interact` (action JUMP).
- **To read it, Mario must be IDLE, WALK or RUN** (`phys_can_player_interact`), on the frame after the A press. Those are the same states that `can_trigger_loading_zone` accepts, and `update_triggers` / `update_scripts` run in that order every frame. So the sign condition is a subset of the exit condition.
- **The best real case** (9 of 1,404 runs read the sign):
  - **frame −1:** land with the stick into the sign. Mario is WALK.
  - **frame 0:** A. In `update_scripts`, the stored exit sees WALK and fires (GotoMap, game mode 5). The A sets `curInspect` = 12.
  - **frame +1:** the sign script starts and box 0x20018D opens during the fade. The map load then clears it.
- **In all other runs**, the exit fired first and no sign was read. **A sign can never be read with an exit stored.**

**Video:** `videos/seed_lzs_text_exit_then_sign_real.mp4` (real inputs).

### Ordering (ii): text storage first, then LZS to Bub-ulb

**Setup** (`seed_lzs_text_storage.py`; the stored box is forced, see above):
- Read the street sign (A).
- On frame 6, write `D_802DB264` = 1. The sign script ends, input is back, and the box stays up.
- Walk to (0, 595) with no buttons, store deilis with a jump, then greedy LZS to Bub-ulb (4 jumps) and talk (`data/seed_lzs_text_storage_route.json`).

**Timeline:**

| frame | event |
|---|---|
| 0 | A at the sign |
| 1 | sign script, box 0x20018D |
| 6 | forced close write |
| 7 | count 0 |
| 8 | Mario runs with the box up |
| 198 | the store jump's A closes the stored box (no script waits on it) |
| 209 | landed with the exit stored |
| 268 | talk |
| 269 | exit PAUSED |
| 451 | AddKeyItem |
| 507 | Set, flag 1 |
| 508 | conversation ends, exit resumed |
| 509 | exit fires (mac_03, flag 1, one seed) |

The LZS needs at least 6 A presses (store, 4 jumps, talk). B held also advances a waiting box, and Z/spin, walking and running fire the exit. So no input keeps a one-page box alive through an LZS.

**Video:** `videos/seed_lzs_text_storage_forced_box.mp4`.

### Ordering (iii): the sign script still alive during Bub-ulb's talk (forced)

**Can't be done with real inputs:**
- A live sign script holds +1 on the input-disable count, so Mario can't start a talk.
- During the talk, `curInspect` can't be set: `phys_check_interactable_collision` returns nothing while input is disabled.
- The sign is about 700 units from Bub-ulb.

**Forced test:** `seed_lzs_text_talk.py timeline sign:T` writes 12 into `gCollisionStatus.curInspect` on talk frame T. The real `EVS_OnInspect_StreetSign` then starts mid-talk; this works only while Mario is IDLE, after the got-item popup at frame 168. Each row below is one run (T, then any forced close frames):

| run | sign script | sign box | input count | 0087 | Set (flag 1) | talk end, exit resumed | exit fires |
|---|---|---|---|---|---|---|---|
| T = 170 | starts f170, ends f182 | closes on the next A | 2 at f170 → 1 at f181 | opens f183 | f239 | f240 | f241 |
| T = 200 | starts f200 | closes f211 | → 1 at f213 | released f213 | f213 | f214 | f215 |
| T = 200, close at 204 | starts f200 | stays up | | released f205 | f205 | f206 | f207 |

The sign script is not paused (it is created after the suspend). It never touches the exit's PAUSED bit. Its `DisablePlayerInput(false)` lands on the same frame as the Set.

### Brute force: LZS talk + stored-box closes (forced) + sign mid-talk (forced)

`seed_lzs_text_talk.py brute` runs from `lzs_talk_ready.st` and from `lzs_talk_ready_bombette.st` (the same route replayed from `mac02_e3_bombette.st`). The flagged outcomes are:
- the exit un-paused or fired after AddKeyItem but before the Set;
- the conversation ending before the Set.

| | variants | runs per partner | flagged |
|---|---|---|---|
| one stored-box close | every frame 1–259 × A every 4/6/8/12/16 frames × 4–6 phases (no-storage baselines included) | 5,720 | 0 |
| two closes | (c1, c2) on a 6×9-frame grid × A every 6/8/12 | 1,935 | 0 |
| sign mid-talk | T = 150–244 × A periods, ± one close 1/3/8 frames later | 1,900 | 0 |

Totals:
- **9,555 runs per partner (19,110 in all), 0 flagged.**
- 8,723 per partner ended with flag 1 and 1 seed.
- The other 832 were A-every-16 runs cut off at frame 330, still in 0087 with the exit paused. They were rerun with 600 frames (`brute WHO 16`, 1,420 runs per partner): all ended with flag 1 and 1 seed, 0 flagged.

**Baseline timeline** (`timeline base`, real inputs, A every 8 frames):

| frame | event |
|---|---|
| 1 | encounter 4, count 1, exit stateFlags 0x23 (PAUSED) |
| 168 | IDLE |
| 183 | AddKeyItem, 0087 |
| 237 | 0087 closed |
| 239 | Set |
| 240 | conversation end; the paused-script count goes 1 → 0, which is the only resume in the whole talk |
| 241 | GotoMap |

`gTimeFreezeMode` stays 0 throughout.

**With the stored box closing as 0087 opens** (`timeline box0087`, the clip's timing):

| frame | event |
|---|---|
| 183 | AddKeyItem |
| 184 | forced close |
| 185 | Set |
| 186 | conversation end, resume |
| 187 | exit fires, with 0087 still on screen and flag 1 |

This is the closest case: the exit fires 2 frames after the Set.

**Video:** `videos/seed_lzs_text_box0087_forced.mp4`.

**Files:**
- `seed_lzs_text_lib.py`: per-frame watch of the exit stateFlags, the sign script, `gTimeFreezeMode`, the paused-script count and `curInspect`; greedy LZS router.
- `seed_lzs_text_sign.py`, `seed_lzs_text_storage.py`, `seed_lzs_text_talk.py`.
- `seed_lzs_text_video.py`: videos via `seed_av.py`. The caption bar now also shows the encounter state and the stored exit's destination.

## Toad Town (mac_02): Bub-ulb seed with REAL Toad + sign text storage, then LZS (runner's order), no result

The runner's correction: the text storage has to be made the way their clip makes it, from **an NPC and a sign together**, and only then comes the LZS to Bub-ulb. I redid it with real JP text storage made like that. **Verdict: still no dupe.**
- Real Toad + Signpost text storage works in JP.
- The stored box does survive the LZS to Bub-ulb.
- At Bub-ulb it even reproduces the clip's shifted conversation.
- But the stored exit stays PAUSED for the whole talk. It fires 2 frames after `Set(GF_MAC02_Gift_MagicalSeed1)`, with the flag already 1. That held in every run, with Bombette and with Goombario.

**The clip, read frame by frame** (US, 40 s):
- **Partner and position:** the partner is Bombette. Mario is between the wooden **Signpost entity** (the sign at about (−357, 213) is the entity at (−375, 0, 190)) and the **blue Toad, `NPC_Toad_01`**.
- **The A press (~11.5 s):** Mario stands at (−365, 0, 213), pressed into the sign, with his sprite turned toward the Toad (the stick wiggles ±123 left/right, then pushes into the sign). One A press then opens **both**:
  - the sign: `MSG_Menus_016B`, US "Private", JP 立ち入り禁止;
  - the Toad: `MSG_MAC_Bridge_003D`, "Toad Town Station is just south of here. / The train there is the only way to reach Dry Dry Desert."
- **Which box stays:** "Private" is closed with A, and the Toad's box stays on screen. Mario runs and jumps with it up, then talks to Bub-ulb.
- **Correction to my earlier sections:** the clip's sign is the Signpost entity, not the street-sign collider 12. Earlier JP tests used the street sign, which has no NPC next to it.
- **The Toad's position:** in the clip, the Toad is next to the sign and moves along with Mario. In JP at our story (−73), `Toad_01` wanders around (−50, 0) (BasicAI, `Toad_Wander`) and does not follow Mario (tested).

**Setup** (not controller input; everything after it is real input):
- `seed_ts_make_state.py`: sets `GB_StoryProgress` = −73 (`STORY_CH1_RETURNED_TO_TOAD_TOWN`, so `Toad_01` uses its wander AI instead of the ch1 pacing script) and the partner (Bombette, or Goombario as a second case). It then re-enters mac_02.
- `seed_ts_search.make_base`: walks Mario to (−365, 0, 213) and writes `Toad_01`'s position **once** to (−340, 0, 213), next to him as in the clip. Its wander AI does not walk it home.

**1. Real text storage, confirmed in RAM** (`seed_ts_search.py`):
- The sweep is: stick right R frames, stick up N frames into the sign, then A. Of 480 sweeps per partner:
  - 128 open both boxes;
  - 248 open the sign only;
  - 104 open nothing.
- Used input: right (30, 0) for 1 frame, up (0, 80) for 8 frames, A, then A again 20 frames later.

| frame | event |
|---|---|
| A | TALK and encounter 4. In the same frame the Signpost entity's interact check sees the A, so both start. |
| +1 | input count 2: the conversation and `EVS_ReadSign`'s `DisablePlayerInput` |
| +2 | boxes 0x4003D (Toad) and 0x200187 ("Private") |
| +20 | A: "Private" closes (window state 3) |
| +23 | `D_802DB264` = 1. This releases the Toad's `SpeakToPlayer` too, because all message waits share that one flag. |
| +25 | count 1 (the sign script's `DisablePlayerInput(false)`) |
| +26 | the Toad's interact script is gone: conversation end, count 0, encounter 2, the resume runs, Mario IDLE. **Input is on and the Toad's box is still up.** |

**2. Which box stays, and the LZS's A presses:**
- The stored box is the Toad's 3-page `MSG_MAC_Bridge_003D`. No script waits on it any more.
- An A press turns its page only while it is WAITING (window state 5). A presses during its page scroll and printing (states 6 and 4, about 17 frames after each page turn) are ignored. The 3rd A that lands while it is waiting closes it.
- LZS jumps come about 15 frames apart. So along the LZS the A presses alternate between "turns the page" and "ignored".
- With real inputs, the box survives the walk, the exit store and 3 LZS jumps:

| frame | event |
|---|---|
| −58 | store jump onto deilis: page 2 |
| −43, −41 | ignored |
| −28 | page 3 |
| −15, −12 | ignored |
| 0 | Mario lands in talk range with the box still up. In every one of the 260 talk-ready landings found, the box was WAITING there. **So the talk A itself closes it.** |

- `seed_ts_lzs.py` does a beam search over the store jump and the LZS jumps (stick, A hold) toward Bub-ulb, keeping the exit stored and preferring routes that keep the box. Routes are in `data/seed_ts_lzs_{bombette,goombario}_x{0,30}.json`.
- I also tried a hop in place before the store jump (`HOP=3` / `HOP=6`), to shift which A presses get ignored. It is worse: the box closes during the LZS.

**3. Bub-ulb** (`seed_ts_talk.py`, frame 0 = the talk A):

**A every 8 frames:**

| frame | event |
|---|---|
| 1 | encounter 4; exit stateFlags 0x23 (**PAUSED**) |
| 2 | 0085 opens; `D_802DB264` = 0 |
| 5 | the stored Toad box finishes closing; `D_802DB264` = 1, so `SpeakToPlayer(0085)` is released early (the clip's shift) |
| 144 | IDLE |
| 159 | AddKeyItem |
| 215 | Set |
| 216 | conversation end, exit resumed |
| 217 | GotoMap, flag 1, one seed |

**Closest case: A every 4 frames starting at frame 84.** The first A after the talk comes 84 frames later, so the shift carries over from box to box like in the clip:

| frame | event |
|---|---|
| 52 | 0086 opens while 0085 is still up |
| 85–89 | 0085 closes, which releases 0086 early |
| 104 | IDLE |
| 119 | AddKeyItem; 0087 opens while 0086 is still up |
| 121–125 | 0086 closes, which releases `SpeakToPlayer(0087)` |
| 127 | **Set (flag 1) with 0087 still on screen**, the clip's situation |
| 128 | conversation end, exit resumed |
| 129 | exit fires, flag 1 |

**Brute force** (real inputs at Bub-ulb), each run for both partners and both routes:
- `brute`: A every 3–20 frames × every phase × (A only / A+B / A+Z every 5 frames). 621 runs each.
  - 0 flagged.
  - The 189 "no fire" runs are all A+Z: Z rewinds the message (window state 11), so the talk never finishes within the time limit and the exit stays paused.
- `brute2`: A every 4/6/8/10/12/16 frames with the first A delayed 1–159 frames. 954 runs each.
  - 0 flagged.
  - Closest gaps: Set 8 frames after AddKeyItem, exit fire 10 frames after it (the case above).

**Why it can't work, still:** the stored exit is paused by `suspend_all_group(INTERACT)` at the start of Bub-ulb's conversation. Only the end of that conversation resumes it, and that end needs Bub-ulb's interact script to be gone, which means after the Set.
- The Toad's conversation also suspends and resumes. But it ends while Mario is at the sign, long before the exit is stored.
- The stored box only moves `SpeakToPlayer` releases earlier. It can make the Set come earlier, never the resume.

**Videos** (real inputs only after the setup; game audio and the caption bar):
- `videos/seed_ts_toad_sign_storage_lzs_real.mp4`: A every 8 frames.
- `videos/seed_ts_toad_sign_storage_lzs_closest_real.mp4`: A every 4 frames from frame 84; Set with 0087 up, exit fires 2 frames later.

## Forever Forest (mim_04): Bub-ulb seed dupe with Sushie + Fuzzy battles + pause, reproduced in JP

The runner's method (Forever Forest Bub-ulb, which gives Magical Seed 3, item 0x2D, flag `GF_MIM04_Gift_MagicalSeed3`
= GameFlag(0x3A2)): enter the room riding Sushie on land, touch the Fuzzy and run away, touch it again, in that
battle switch partners on the partner's turn and run away with Mario, then at Bub-ulb pause, unpause and press A as
the pause screen closes, so Mario jumps while the talk starts.

**Verdict:** it works in JP, and the reason is an input-lock counter that ends at **−1**.
- The two battles make `PlayerStatus.inputDisabledCount` = −1 (Sushie's stale riding flag pays back an input lock that
  no longer exists).
- With −1, the pause screen's own `enable_player_input()` clears the input-off flag while `PS_FLAG_PAUSED` is still
  set. The A in those 3–4 frames starts the talk without the TALK action (so it is a jump instead), and the
  pause menu's last `enable_player_input()` then cancels the conversation's lock. **Mario has control for the whole
  talk.**
- In the emulator, control alone does not make a second seed (`ff_random_talk.py`: 160 runs of random A/stick input
  for 600 frames after the trick, never more than 1 seed; 159 end with flag 1, 1 was still talking). The second seed comes from **leaving the room while the last message (0010) is still open**:
  the seed is already added, the map load kills the script before `Set(GF_MIM04_Gift_MagicalSeed3)`, and on return
  Bub-ulb gives the seed again. Reproduced end to end with real inputs: **2 Magical Seed 3 held, flag 1**.
- I could not reproduce step 1 as stated (riding Sushie into the ring of mim_04). See "Forced setup" below.

### Why it works (pmret/papermario decomp, checked in RAM)

**1. The counter.** `disable_player_input()` sets `PS_FLAG_INPUT_DISABLED` (0x2000) and does count++.
`enable_player_input()` does count−− and clears the flag **only when the count reaches exactly 0** (77480.c).

**2. Battle 1 (riding).** Riding Sushie holds one input lock (`disable_player_input()` when she is mounted; count 1).
- Encounter start: +1 (count 2). Sushie's `pre_battle` (sushie.c) sees `IsRiding` and calls `enable_player_input()`
  (count 1), sets `shouldResumeAbility`, IDLE.
- After the flee: −1 (count 0). Sushie's `post_battle` calls `partner_use_ability()`, but `UseAbility` needs a dock
  wall to mount, so on land it returns at once.
- Result: Mario walks on foot, `partnerActionState` is still USE (1), `actingPartner` Sushie, and Sushie's
  `IsRiding` is **still true** (only her dismount code and `init` clear it). Enemies can't see Mario (Sushie
  "hiding" in `basic_ai_check_player_dist`), and he can't talk or pause (`check_conversation_trigger` and
  `can_open_world_menu` refuse while `partnerActionState` ≠ NONE).

**3. Battle 2 (on foot, the "encounter again").** Encounter start: +1 (count 1). Sushie's `pre_battle` runs again,
`IsRiding` is still true, so it calls `enable_player_input()` again (count 0, RAM frame 534 below).
- **The partner switch** goes through `partner_init_after_battle()`: `partnerActionState` = NONE,
  `shouldResumeAbility` = false. Without it Mario stays in the "ghost Sushie" state and can't talk
  (`two_battles_no_switch` below).
- After the flee: −1 → **count −1**. The input-off flag stays clear, so Mario plays normally.

**4. The pause.** The pause has two nested locks: `WorldMenuState` DELAY does +1 and sets `PS_FLAG_PAUSED`; the pause
screen (`state_init_pause`) does +1. On the way out, the pause screen does −1 (`state_step_unpause` case 4). Only 10
frames later does `WORLD_MENU_STATE_UNPAUSE` do −1 and clear `PS_FLAG_PAUSED` (world/menus.c).
- Balanced (0): 0 → 1 → 2 → 1 → 0. The flag stays set until the very end, so nothing can happen in between.
- At −1: −1 → 0 → 1 → **0: the flag clears while `PS_FLAG_PAUSED` is still set** → −1.
- An A in that gap: the IDLE update calls `check_conversation_trigger()` (input is on), which sets
  `gCurrentEncounter.hitType` = CONVERSATION. But `set_action_state(TALK)` is skipped because of `PS_FLAG_PAUSED`
  (7E9D0.c), so the IDLE action turns the same A into a **jump**.
- Next frame, `update_encounters_neutral` starts the conversation: +1 (count 1, flag set).
- Two frames later the UNPAUSE wait ends: −1 → **count 0, flag cleared, during the conversation**. Mario can run,
  jump, use gates and exits while Bub-ulb's script runs.

**5. The dupe.** Bub-ulb's script (mim_04/npc.c): `IfEq(flag, false)` → pop-up, `Wait(45)` → `SpeakToPlayer(000F)`
→ `EVT_GIVE_KEY_REWARD` (`ShowGotItem`, then `AddKeyItem`: the seed) → `SpeakToPlayer(0010)` →
`Set(GF_MIM04_Gift_MagicalSeed3)`.
- Mario pages 000F, and A dismisses the popup (AddKeyItem: 1 seed, flag 0, 0010 up).
- He runs to the north gate. In JP, 0010 has at least two pages: the gate's A turns its page (window state 5 → 6)
  instead of closing it.
- `EVS_UseGate` moves him out. The exit (`EVT_EXIT_WALK`, not suspended: it starts after the conversation's
  `suspend_all_group`) loads mim_05.
- `load_map_by_IDs` clears the script list: the interact script dies inside `SpeakToPlayer(0010)`, before the Set.
- mim_05's south exit is in the same corridor, so Mario walks straight back into mim_04 (flag still 0) and talks
  normally: second seed.

**RAM timeline** (`ff_dupe.py`, game frames from the riding start state; `data/ff_seed/ff_dupe_timeline.json`):

| frame | state |
|---|---|
| 86 | battle 1 starts riding: count 2 |
| 127 | in battle: count 1 (Sushie `pre_battle` enable) |
| 447 | fled: count 0, on foot, partner Sushie, `partnerActionState` 1 |
| 493 | battle 2 (on foot): count 1 |
| 534 | in battle: **count 0** (Sushie `pre_battle` again, `IsRiding` stale) |
| 738 | Change Member: partner Goombario |
| 1144–1159 | fled: `partnerActionState` 0, **count −1**, input on |
| 1494 | Start: count 0, PAUSED, input off |
| 1544 | pause screen gone: **count 0, PAUSED, input on** (gap) |
| 1545 | A (held 2 frames): JUMP (action 3), hitType CONVERSATION |
| 1546 | conversation starts: count 1, encounter 4 |
| 1548 | UNPAUSE wait ends: **count 0, input on, encounter 4** |
| 1592 | 000F up (Mario free) |
| 1881 | AddKeyItem: seeds 1, flag 0, box 0010 |
| 2157–2204 | north gate script (count 1 → 0), 0010 still up |
| 2264 | exit → mim_05 with 0010 up, flag 0 |
| 2281 | map load: encounter 0, script gone, flag 0, seeds 1 |
| 2340 | back in mim_04 (count 0, partner state reset by the load) |
| 2696 | normal talk: count 1, input off |
| 2876 | AddKeyItem: **seeds 2** |
| 2928 | Set: flag 1 |

**Timing of the A** (`ff_window.py`, `data/ff_seed/window.json`):
- A held 2 frames gives control during the talk when it starts 3–6 game frames after the button that closes the pause
  screen (Start or B, same result). That is the 3–4 world frames with count 0 and `PS_FLAG_PAUSED`.
- A 1-frame press misses on some of those frames (the press is not read).
- From 7 frames on, the A gives a normal talk (input off). From 9 frames on, the count is back at −1.

### Controls (`ff_variants.py`, `data/ff_seed/variants.json`)

| run | result |
|---|---|
| switch partner in battle 1 only (really riding) | count 0 after the flee: no imbalance. The pause trick then gives a normal talk (no control, 1 seed, flag 1). |
| two battles, no switch | count −1, but `partnerActionState` 1: no conversation prompt, A does nothing (can't talk, can't pause) |
| runner's order | count −1, `partnerActionState` 0 |
| runner's order, plain A at Bub-ulb (no pause) | 1 seed, flag 1, and afterwards count −1 with the input-off flag **set**: Mario frozen (softlock) |
| runner's order, then use a gate first | gate script's `DisablePlayerInput(true/false)`: 0 → −1 with the flag set: frozen in the corridor |
| runner's order, through a loading zone (Mario placed past the gate by RAM write, diagnostic) | count 0 after the map load: `load_map_by_IDs` → `player_reset_data` clears PlayerStatus, so **the −1 never survives a loading zone** |
| after the full dupe: C-right to Sushie, battle with switch, flee | count 0: Sushie's `init` set `IsRiding` = false when her overlay was set up again |

So the order matters: battle 1 must happen while really riding (it leaves `IsRiding` stuck), and battle 2 must
happen on foot with Sushie still the partner, with the switch in it. Between battle 2 and Bub-ulb there must be no
gate, loading zone or other `DisablePlayerInput` pair. The −1 is used up by the dupe talk: the conversation's +1 is
never paid back, because the conversation is killed.

### Forever Forest vs Toad Town

- **The script is not the difference.** Both are "gift, one more `SpeakToPlayer`, `Set`" (mac_02 has an extra
  first message 0085; mim_04 opens with the pop-up). Both are checked only when the talk starts.
- **The difference is the counter.** The Toad Town attempts (text storage, LZS, both together) all ran with the
  count balanced, so the conversation's lock held until the Set. The Forever Forest method makes the count −1 first.
  That takes an enemy you can touch twice in the **same room** as Bub-ulb, with no loading zone in between.
  mim_04 has a Forest Fuzzy (`BTL_MIM_FORMATION_04`) on the ring next to Bub-ulb. mac_02 has no enemies.
- **Can it be carried to mac_02?** No. Every map load clears PlayerStatus (count back to 0). mac_02 has no battle to
  make the −1 in place.
- **Would mac_02 dupe if the −1 were there?** Yes. `ff_mac02_check.py` writes count = −1 in RAM (the only forced
  step), then uses inputs only: pause trick at Bub-ulb (control during the talk), A through 0085/0086 and the popup,
  1 seed with 0087 up, then a walk south into `deilis` (mac_03) and back. Talking again gives a **second Magical
  Seed 1**, flag 1 (`data/ff_seed/mac02_check.json`). So the Toad Town Bub-ulb is only blocked by the missing
  imbalance.

### Double dupe

Leaving and coming back for a third seed does not work with this setup:
- After the dupe the count is 0: the dupe talk used up the −1, and the map loads reset PlayerStatus.
- Mario isn't riding Sushie at that point. He stops riding at battle 1, and Goombario is the partner after battle 2.
- The pause trick with count 0 gives a normal talk, and Bub-ulb's flag is 1 after the second normal talk.
- Switching back to Sushie (C-right) and repeating a battle with a switch gives count 0, because `IsRiding` is reset
  by her `init`.
- Each extra seed needs a fresh −1, so riding Sushie on land again (a dock: Toad Town mac_00), then both battles in
  mim_04. One −1 gives one dupe.

### Forced setup (not controller input), and what is not verified

`ff_make_state.py` (start: `make_state_room.py PRA_MAP=mac_00 PRA_AREA=1 PRA_ENTRY=1 PARTNER=7 GB_SET="0=15"`):
- RAM: warp to mac_00 east entrance with Sushie as partner, `GB_StoryProgress` = 15 (ch5, Sushie joined).
- RAM: Goombario, Kooper and Bombette marked recruited (someone to switch to).
- RAM: `hasActionCommands` = 1 (the Lucky Star; without it the Run Away meter never fills and the flee is random).
- Inputs: the mac_00 east-dock swim on land (recipe A from `sushie_verify.py`).
- RAM: mac_00's east-exit `GotoMap("mac_01")` is rewritten to `GotoMap("mim_04", 3)`, then Mario rides east into
  mim_04 still riding (inputs).
- **RAM: Mario + Sushie are moved from the east corridor (x 460) to just inside the east gate (380, 0), still
  riding, and `AB_MIM_1` = 1** (the gate state a walk through the gate leaves).
  - Forest gates are `TRIGGER_WALL_PRESS_A` doors (`COLLIDER_monn/s/e/w`). While riding, Mario's input is off (count
    1) and `phys_can_player_interact()` is false, so A does nothing at the gate.
  - The gate also blocks Sushie physically: stopped at x 451 (one gate rotation) or x 431 (the other) on every
    heading I tried.
  - The Fuzzy can't come out to the corridor either: it wanders 30 units around (240, −240), and enemies ignore
    Mario while he rides Sushie.
  - **How the runner gets into the ring still riding is not reproduced.** Everything after this placement is
    controller input.

### Files

- `fflib.py`: mim_04 addresses (flag, seed count, encounter/partner/battle state) and helpers. Battle driver (Z,
  Strategies, Change Member, Run Away mash), camera-aware running, ring routes, gates, Bub-ulb approach.
- `ff_make_state.py`: the setup above. Writes `/dev/shm/seedstates/ff_mim04_ride_in.st`.
- `ff_dupe.py`: the full dupe with real inputs, plus the RAM timeline.
- `ff_variants.py`, `ff_window.py`, `ff_mac02_check.py`, `ff_random_talk.py`: the controls, the A window, the mac_02
  check, random input during the talk.
- `ff_av.py`: video with game audio and a caption bar (flag, seeds held, encounter state, input count and on/off,
  partner).
- `data/ff_seed/*.json`: numbers only.

**Video** (real inputs after the setup state, game audio, caption bar):
- `videos/ff_bubulb_seed_dupe_real.mp4`: the whole run, from riding into the Fuzzy to two seeds held.
- `videos/ff_mac02_forced_minus1_diagnostic.mp4` (`ff_av.py --mac02`): Toad Town Bub-ulb with the count set to −1 by RAM write
  (diagnostic; the rest is input): control during the talk, out through `deilis` with 0087 up, back, second Magical Seed 1.

## Forever Forest seed dupe: can it be looped without the mac_00 dock? No

The runner asked whether more seeds can come from repeating the cycle in Forever Forest: switch back to Sushie, fight
the Fuzzy again, keep Sushie the whole time, or leave the room "still riding". **None of it gives a second −1, so the
dupe works once per ride from a dock.** Tests: `ff_loop.py` (`data/ff_seed/loop.json`) and `ff_loop2.py`
(`data/ff_seed/loop2.json`). Both start from the riding-inside state and use controller input only, except the one
marked diagnostic.

**What the cycle needs.** The dupe needs `inputDisabledCount` = −1 with `partnerActionState` NONE at Bub-ulb, and no
gate or loading zone in between. The only source found is Sushie's `pre_battle` releasing the riding lock while her
`IsRiding` is true but no lock is held (the ghost state). That lock is taken only while she is really ridden. So it is
`IsRiding` that has to come back, not riding as such.
- **`IsRiding`** (`world_sushie_IsRiding`, JP 0x802BFE8C, US 0x802BFEEC) is set **only** in Sushie's `UseAbility`,
  in two branches:
  - Mounting at a dock wall: `curWall` must have surface type DOCK_WALL, otherwise it returns at once. No dock wall
    in mim_04, so C-down/B on land does nothing (tested: `IsRiding` 0 → 0).
  - The "resume riding from previous map" branch, taken when `keepUsingPartnerOnMapChange` is set. Only her
    `EnterMap` script sets that, and `ExitWalk`/`EnterWalk` run it only through `CheckUsingRideablePartner`, i.e.
    only while `partnerActionState` ≠ NONE with Sushie as the partner.
- **Cleared by Sushie's `init`**, which runs whenever she becomes the partner (menu or battle switch). Switching to
  Sushie, in the menu or in battle, therefore always gives `IsRiding` 0.
- **`partnerActionState`** USE is cleared only by:
  - `partner_init_after_battle` when the partner at battle end differs from the world partner;
  - Sushie's dismount (needs the ride code, and it also clears `IsRiding`);
  - a map load. But in the ghost state the next map runs her `EnterMap` and she is ridden again.

**Results (RAM):**

| test | result |
|---|---|
| ghost state (after battle 1) at the north gate, A | nothing: `phys_can_player_interact()` is false while `partnerActionState` ≠ NONE. Mario stays in the ring. |
| DIAGNOSTIC: the same ghost Mario placed past the gate by RAM write, north exit | arrives in mim_05 **really riding** (action RIDE, count 1, `IsRiding` 1). So "leave the room still riding" is real. Back in mim_04 he rides into the corridor and stops at the gate (z −465): the same block as the original step 1. |
| keep Sushie: battle 1 riding, battle 2 on foot, never switch | count −1, `partnerActionState` 1, `IsRiding` 1. At Bub-ulb, Start opens no pause (the game stays in world mode: `can_open_world_menu` refuses for acting partner Sushie). A gives no talk: `check_conversation_trigger()` returns at its first test, `partnerActionState` ≠ NONE, so `PS_FLAG_HAS_CONVERSATION_NPC` is never set. |
| keep Sushie, battle 3 (no switch) | count **−2 with the input-off flag set** (`psf` 0x4000a001): battle 3's start lock takes the count from −1 to 0 and sets the flag. Sushie's release then takes it to −1, which doesn't clear the flag, and the flee to −2. **Mario is frozen** (the Fuzzy walked into him). |
| battle 3 with the switch to Goombario | same: count −2, flag set, frozen. −1 is the only usable value, and it only comes from ghost + one battle. |
| battle 2 with a double switch (Sushie → Goombario → Sushie) | partner unchanged at battle end, so nothing is reset: count −1, `partnerActionState` 1, `IsRiding` 1. Same as no switch: can't talk. |
| during the controllable talk: C-right to Sushie | `IsRiding` 0 (her `init`). C-down does nothing. **And the flag is set by the time Mario reaches mim_05** (1 seed): the menu's A pages 0010 too, so the gate's A then closes it and the Set runs. Switching mid-talk loses the dupe. |
| after that, back in the ring with Sushie: battle + flee, battle + switch + flee | count 0 both times |
| after the full dupe (earlier `resushie_after_dupe`) | count 0 |

**Blocking steps:**
1. Keeping Sushie keeps `partnerActionState` USE. That blocks the talk (`check_conversation_trigger`) and the pause
   (`can_open_world_menu`). Nothing in mim_04 clears it except a partner switch at battle end, which reloads a
   different partner. Switching back to Sushie runs her `init` (`IsRiding` = false).
2. More battles never help. Every Sushie `pre_battle` with stale `IsRiding` releases one more lock, but only the
   step that lands exactly on 0 clears the input-off flag. Ghost + 2 battles gives −1 (no talk). The 3rd battle
   gives −2 with the flag stuck: softlock.
3. Getting `IsRiding` back needs riding again: a dock wall, or arriving through a loading zone in the ghost/riding
   state. From inside the ring every loading zone is behind a gate. The gate is a press-A trigger that Mario can't use
   while `partnerActionState` ≠ NONE, and Sushie physically can't pass it while ridden.

So each seed costs one Sushie ride into the ring (the step still forced in this setup) plus the two battles. Even if
the runner has a real way into the ring while riding, a second round can't start without a dock: after the dupe exit
Mario walks (Goombario as partner, Sushie's `IsRiding` reset), so he can't arrive in a corridor riding unless Sushie is
mounted again at water.

## Every way to unbalance `PlayerStatus.inputDisabledCount` (decomp audit + JP emulator search)

The runner asked for every way to get the input-lock counter (PlayerStatus+0x15) to −1 or any value that leaves input
usable, not only Sushie's. **Result: the Sushie stale-`IsRiding` release is the only negative source found.** No
other writer can release a lock it doesn't hold in a way reachable with normal play. Every other imbalance found goes
the other way (a lock that is never released), which freezes Mario.

**Rules that limit everything:**
- `disable_player_input()` sets 0x2000 and does count++. `enable_player_input()` does count−− and clears 0x2000
  only when the count lands exactly on 0 (77480.c).
- **Every map load clears PlayerStatus** (`load_map_by_IDs` → `player_reset_data`: count 0, flags reset). The same
  load also clears what could hold a lock across it: the script list, item entities, `WorldMenuState`
  (`clear_world_menus`), the speech/interact prompts, and the partner state (`partner_reset_data`).
- So **the reset-while-held route does not exist**: nothing that took a lock before a load can release it after.
- A negative count only exists inside one room, and the seed NPC must be in that same room.

### Writers of the counter (C code; `world/area_*` scripts below)

| source (file: function) | take / release | can it release without a take? | verdict |
|---|---|---|---|
| world/partner/sushie.c: `pre_battle` / `post_battle`, `UseAbility` | ride takes 1; `pre_battle` releases if `IsRiding`; `post_battle` resumes | **yes**: a failed resume on land leaves `IsRiding` true with no lock, and the next battle's `pre_battle` releases again | **−1, works** (ghost Sushie + 1 battle + switch). README sections above. |
| world/partner/lakilester.c: `pre_battle` / `post_battle` | `pre_battle` releases if `MountState`; `post_battle` re-takes if `MountState` | no: the resume never fails on land, and `init` clears `MountState` | balanced (decomp only: no Lakilester in this save) |
| world/partner/parakarry.c: `pre_battle` / `post_battle` | release / re-take on the same `LockingPlayerInput` | no; `init` clears it | balanced (decomp only) |
| world/partner/bow.c: Outta Sight, `pre_battle`, cleanup | `IsHiding` always set with the lock held | no; hiding needs count 0, and battles don't start while Bow acts | balanced (decomp only) |
| world/partner/watt.c | never touches the counter | — | n/a |
| world/partner/kooper.c: shell toss, `pre_battle` (clears `LockingPlayerInput`), `post_battle` re-toss | paired | no | balanced (tested) |
| world/partner/bombette.c: blast | unconditional release at 40 frames; `pre_battle` doesn't clear `LockingPlayerInput`, and `init` doesn't either | no: the flag is only stale while `partnerActionState` is NONE, and the next blast sets it again together with its take | balanced (tested) |
| world/partner/goombario.c: tattle, `pre_battle` (releases whenever `partnerActionState` ≠ NONE) | tattle takes, then sets USE 3 frames later; `TattleEnd` releases | negative: no (USE only exists while the tattle holds the lock). A battle in the 3-frame DELAY with no release would leave **+1** (frozen), but the DELAY check cancels on any count rise, and the tattle freezes enemies | balanced (tested) |
| world/partners.c: partner command machine (`RESET`/`SWITCH`/`TAKE_OUT`/`PUT_AWAY`) | each state takes, then releases | no | balanced |
| encounter.c: battle triggers (6 takes), post-battle won/lost/fled/skip/enemy-fled, conversation start/end | one take per trigger, one release per outcome | no | balanced |
| encounter_api.c: `StartBattle`/`StartBossBattle` | take; released by the post-battle | no | balanced |
| world/menus.c: world menu DELAY/CLOSE/UNPAUSE; state_pause.c: pause screen | nested pairs | no, but at count −1 they create the gap (input on while PAUSED) | balanced; **the gap is how the −1 becomes control** |
| 7E9D0.c `set_action_state` (`PS_FLAG_SPECIAL_JUMP`), world/action/spin_jump.c, tornado_jump.c, jump.c landing on switch, 7BB60.c switch hit and landing | spin/tornado take with the SPECIAL flag; the next action change releases; switch landing take/release | no: counted through (spin onto a switch +1 +1 −1 +1 −1 −1 = 0); the flag is cleared with the release | balanced (decomp) |
| world/action: use_tweester.c, use_munchlesia.c, use_spinning_flower.c | take at start, release at end | no | balanced (decomp) |
| item_entity.c pickup; evt/item_api.c `Show*ChoicePopup` / `CloseChoicePopup` | pickup INIT/DONE; popup case 0 / `CloseChoicePopup` | only if a script calls `CloseChoicePopup` with no popup open; no such script found | balanced |
| world/script_api/shops.c; entity/: Chest, HeartBlock, SaveBlock, ItemBlock, SimpleSpring, BlueWarpPipe (take, then map load), Plants1/2 | paired inside one function/state, or ended by a map load | no | balanced |
| SentinelAI.inc.c (Boo's Mansion / Tubba's castle) | grab takes unless Bow acts; release if Bow hid within 3 frames, else jail (map load) | no | balanced |
| state_map_transitions.c, state_file_select.c, state_intro.c, main_loop.c soft reset | take/release around a load or reset | no (the load resets) | balanced |
| evt/player_api.c `DisablePlayerInput(true/false)` (scripts) | see the next table | — | — |

**Scripts.** I parsed every `EvtScript` in `src/` and counted `DisablePlayerInput(true)` against `(false)`.
- 65 scripts have more releases than takes **as written**. Almost all are If/Switch branches that each release
  once, or "defeat" scenes after a boss battle whose lock was taken by the scene that started it (e.g. the Jr. Troopa
  and Goomba King defeats, the isk stairs flips, the kpa_134 water levels).
- None of them is in a seed room. mac_02, mim_04, iwa_02 and jan_03 have no script with more releases than takes.
  So none can make the −1 next to a Bub-ulb, even where a release-twice path might exist.
- The opposite mistake (a script killed between its take and release) leaves +1. It only happens through a map load
  (which resets) or the battle that kills a partner ability script (which `pre_battle` handles).

### Emulator search (JP, mim_04, real inputs from inside the ring)

Two searches started from the end of the dupe (2 seeds, count 0) with Goombario, Kooper, Bombette or Sushie as the
partner:

| search | what it covers | result |
|---|---|---|
| `ff_fuzz.py` (`data/ff_seed/fuzz.jsonl`) | 320 episodes × 1500 frames (~480k frames). Random input segments: run at the Fuzzy (battles run as Run Away, sometimes switching partner), stick, A, B, Z, C-down, C-left/C-right menus closed with B, Start then Start with or without A in the close gap. Flags any frame with count < 0, or count > 0 for 90 calm field frames. | **0 negative, 0 stuck** |
| `ff_targeted.py` (`data/ff_seed/targeted_*.jsonl`) | per partner, C-down / A / B / Z pressed when the Fuzzy is within D = 20–140 units (on that frame or the next), then Run Away. Overlaps the ability or action with the battle start, including Goombario's tattle DELAY, Kooper's toss and Bombette's blast. | **0 negative**: the minimum count over all 416 runs is 0 |

### Where else the Sushie method could work (not tested)

- The −1 must be made in the seed NPC's room.
- **iwa_02 (Mt. Rugged, Magical Seed 2)** has enemies next to its Bub-ulb (Clefts, a Monty Mole) and **no forest
  gates**. A Sushie ridden on land into iwa_02 through a walk exit would not hit the gate problem. Getting her there
  riding is untested: Mt. Rugged is reached by the train, not a walk exit.
- jan_03 (Jade Jungle, Seed 4) and mac_02 have no enemies.

**Video:** none, because no new working source was found.

## Correction: the Mt. Lavalava "2nd spring" also makes −1 (kzn_03), and the relay-script re-audit

The runner was right. My counter audit marked springs as balanced, but it judged each script on its own. **kzn_03
(Mt. Lavalava, ch5) splits one lock across two springs:**
- `EVS_UseSpringA` (ScriptSpring at (160, 30, 350)) does `DisablePlayerInput(true)` and **never releases**. It
  launches Mario (`PlayerJump` to (335, 290, 360)) onto
- `EVS_UseSpringB` (a ScriptSpring floating in mid-air at (335, 265, 360)), which **never takes** a lock but ends
  with `DisablePlayerInput(false)`.

Used as designed, A takes and B pays back. **Fall onto B without using A, and only B's release runs: count −1 with
input on**, the same state the Sushie method makes. The ScriptSpring entity (`entity/SimpleSpring.c`
`entity_ScriptSpring_idle`) starts the bound script on any floor touch, wherever Mario came from. My first audit
listed `kzn_03 EVS_UseSpringB` among the scripts with more releases than takes, but filed it with the "taken by a
preceding scene" cases. That was wrong: here the release side can be reached on its own.

**How to fall onto spring B.** It floats above the y = 20 floor, south of the y = 470 platform (kzn_03 entry 2).
- A wall (y 470–570) runs along the platform's south edge at z = 300 for x ≥ 290. At the platform's west end
  (x ≈ 288, z ≈ 276) Mario can walk off south.
- While falling, hold east (world yaw 90). He drifts onto B, B throws him back onto the platform at (350, 470, 219),
  and its script's release brings the count to −1 (frame 107).
- Of the drop points and stick angles tried (x 276/282/288 × yaw 90/120/135/150), only x 288 + yaw 90 hit the spring.
  The others land on the floor below.

**Verified in JP** (`ff_spring.py`, `data/ff_seed/spring_kzn03.json`).
- Setup by RAM: warp to kzn_03 entry 2, Goombario, `GB_StoryProgress` = 29 (`STORY_CH5_SMASHED_ULTRA_BLOCK`, so
  Kolorado stands on the platform). Everything after that is controller input.

| frame | state |
|---|---|
| 45 | off the edge, falling, count 0 |
| 63 | lands on spring B (action 38 USE_SPRING, y 290), count 0: B takes nothing |
| 106 | B's jump ends on the platform |
| 107 | `DisablePlayerInput(false)`: **count −1, input on** |
| at Kolorado | Start, Start, A (held 2 frames) as the pause screen closes |
| | the talk runs (encounter TALK) with count 0 and input on: Mario runs 238 units during it, off the platform to y 20 |
| talk end | count back to −1 |

So the pause gap gives the same control during a talk as in the Sushie method.

**Video:** `videos/kzn03_spring_minus1_real.mp4` (game audio; caption: input count, input on/off, PAUSED, action,
encounter state). Made with `ff_av.py --spring`.

### Seed rooms

The −1 never survives a map load (`player_reset_data`), so it must be made in the seed NPC's room.

| seed room | spring or relay script in the room? | result |
|---|---|---|
| mac_02 (Toad Town, Seed 1) | none | no −1 possible |
| iwa_02 (Mt. Rugged, Seed 2) | none (the springs are in iwa_03 / iwa_04) | no −1 from scripts. The Sushie method would need Sushie ridden in. |
| mim_04 (Forever Forest, Seed 3) | none | only the Sushie method |
| jan_03 (Yoshi Village, Seed 4) | its spring (`EVS_UseSpring`) takes and releases in the same script: balanced | no −1 |

**Kolorado's Seed 4 (jan_03) can't be duped this way even with control.** His script runs `EVT_GIVE_KEY_REWARD`
(AddKeyItem) and then `Set(GF_JAN03_Gift_MagicalSeed4, true)` straight after, with no `SpeakToPlayer` in between,
so no map load can fall between them. It also needs the Volcano Vase, and the trade sets the story to
`STORY_CH5_TRADED_VASE_FOR_SEED`.

### Re-audit: scripts that take a lock in one script and release it in another (`data/ff_seed/relay_scripts.json`)

I listed, per map, every `EvtScript` with more releases than takes ("release side") next to the scripts in that map
with more takes than releases ("take side"), with what starts each one. 51 map folders have a release-side script.

| class | maps | can the release side run without its take? |
|---|---|---|
| **entity relay** | **kzn_03** SpringA → SpringB | **yes**: fall onto B. **Confirmed −1.** |
| switch → area flag → scene | isk_03/06/12 drain sand, isk_07/09 stairs | no: only the switch scripts (which take) set those area flags. Pressing a switch twice could only give +1 (frozen). |
| scene → scripted boss battle → defeat script | kmr_04, kmr_11, nok_04, nok_11, tik_01/02/08 (Blooper), kgr_02, flo_11, arn_07, sam_03/05/08, kpa_53, pra_13/32, omo_12 | only if the boss could be fought without its opening scene. These battles start from the scene's own script, so no (decomp; not tested). |
| scene → Exec'd sub-script | kpa_134 water levels, nok_04 tree, obk_07 phonograph, hos_00, sam_06, dgb_00 | no: the take side Execs the release side |
| one script with branches (each path releases once) | rooms.c doors, dgb_11 spring (guarded by `AF_DGB_03`), sam_11 roof (guarded by an input check), kmr_20, mac_00/01, flo_00, hos_06, sam_10, kkj_12/18, kpa_81/82, omo_05, mgm_01, iwa_04 Buzzar, jan_01/jan_22 Kolorado (the release answers a lock taken in a defeat script) | balanced by path (reviewed in the decomp, not run) |

Other overlap sources from the brief:
- Springs and spring entities: SimpleSpring takes in its idle callback and releases 5 frames later from its own
  entity script. ScriptSprings only run their scripts. Every other spring script in the game takes and releases
  itself; only kzn_03 splits the pair.
- Blocks, switches, Tweesters, spinning flowers, item pickups, conveyors, Ultra Stone: no extra release (C-code
  table in the previous section).
- Only release-side scripts can push the count negative. A trigger that fires twice on a balanced script just takes
  and releases twice.

**Verdict:** two in-game ways to −1 are now known:
- the Sushie stale-`IsRiding` battle release (mim_04 and any room with enemies);
- **the kzn_03 spring B fall** (kzn_03 only).

Neither can reach a Toad Town, Mt. Rugged or Yoshi Village seed without a map load, and a map load resets the count.
For the seeds, only the Forever Forest Sushie method works.

## Lakilester riding vs. the input counter: no −1 (decomp + 590 JP cases)

The runner suspected that riding Lakilester and opening the item / pause / partner menu (or switching partners)
around a battle's fade-in unbalances the counter the way Sushie does. **It doesn't**, in the decomp or in the
emulator.

**Decomp (`world/partner/lakilester.c`).** Lakilester's lock is tracked by `LockingPlayerInput`, with `MountState`
alongside it (JP BSS: 0x802BFE94 / 0x802BFE9C; US 0x802BFF04 / 0x802BFF0C).
- Every path that sets `MountState` ≠ NONE takes the lock first, or already holds it:
  - mount: `RIDE_STATE_MOUNT_1`;
  - resume after a battle: `post_battle` takes one lock; the resume branch takes another only if
    `LockingPlayerInput` is false;
  - map entry: `EnterMap` takes and releases its own, and `MOUNT_1` takes the ride lock.
- `pre_battle` releases when `MountState` ≠ NONE. Unlike Sushie's, the "riding" flag here always means a lock is
  held, so that release always pays back a real lock.
- `pre_battle` leaves `LockingPlayerInput` true, but that only stops the resume from locking twice.
- A partner switch mid-battle leaves both flags stale in the unloaded overlay. Lakilester's `init` (run whenever he
  becomes the partner again) clears both. Sushie's `IsRiding` is stale while she is still the partner; nothing like
  that happens here.
- Switching away in the C-right menu while riding runs `PutAway`, which dismounts and releases once (only if
  `LockingPlayerInput`).
- During the battle fade-in the counter is already held by the encounter, so no menu can open. A menu opened in the 3
  frames before the touch (world menu DELAY) cancels itself and releases its own lock when the count rises.
- The only imbalance found is the other sign: a battle that starts after `DISMOUNT_3` has set `MountState` = NONE but
  before `FINISH` releases. `pre_battle` then skips the release and the ability script is killed, leaving +1 (Mario
  frozen). Decomp only, not reproduced.

**Emulator (`ff_laki.py`, `data/ff_seed/laki.jsonl`).**
- Setup (forced): from the mim_04 riding-inside state, battle 1 with a switch to Goombario and Run Away (count 0, on
  foot in the ring), then Lakilester marked recruited in PlayerData. Inputs from there: C-right → Lakilester, C-down
  to ride.
- Each case rides at the Forest Fuzzy (the touch starts the encounter at frame 36).

| tested | cases | minimum count seen |
|---|---|---|
| before / at the touch: at every frame offset −14 … +4 from the touch, C-right → Goombario / Kooper / Sushie / Lakilester (stay), C-left (closed with B), Start-Start, B, C-down | 152 + 150 random combinations | 0 |
| in battle: Run Away, with or without a switch to Goombario / Kooper / Bombette first | (all) | 0 |
| after the field is back: 0, 1, 2, 3, 5, 8, 10–12, 20, 30, 40 frames later, C-right → Goombario / Lakilester / Sushie, Start-Start, C-down, B, C-left | 288 | 0 |

The count never went below 0 in any of the 590 cases (579 of them had the battle). The end-of-case counts in the file
include the lock taken by the Fuzzy's next encounter, so they can't be read as "stuck" values. No new −1, so no video.

**Seed rooms.** Lakilester can be ridden on land in any room (including mac_02 and iwa_02, which have no gates), but
riding him does not make a −1, so it can't stand in for Sushie. A Toad Town or Mt. Rugged dupe still needs a −1 made
inside that room, and none of the known sources (Sushie's stale `IsRiding`, the kzn_03 spring B) is available there.

## Lakilester: the "battle with the menu still open" state (reproduced), and what it does to the counter

The runner's state is real. **Riding Lakilester, a C-right, C-left or Start press on the exact frame that the touch
starts the encounter opens the world menu, and the battle starts with it still open.** My previous Lakilester sweep
missed it: the timing was sound, but none of its runs produced the state.

**Why only that frame (decomp, main_loop.c / partners.c / menus.c).**
- Each frame runs `update_workers()` before `step_game_mode()`. The partner worker `_use_partner_ability` copies the
  controller into `gPartnerStatus.pressedButtons` there, early in the frame.
- Then `state_step_world` runs `update_encounters()`: the touch starts the encounter, which calls
  `disable_player_input()` and `partner_disable_input()`.
- Then `update_player()` → `check_input_open_menus()`. While Lakilester (or Sushie/Bow) is the acting partner with
  `partnerActionState` ≠ NONE, the menu code reads **the partner's** buttons, which were copied before the encounter
  locked input.
- `can_open_world_menu()` never looks at the input lock, and Lakilester allows menus while ridden
  (`world_lakilester_can_dismount`). So the menu opens, and `WorldMenuState` enters DELAY with
  `OpenMenuDisableCount` = the count **already including the encounter's lock**.
- The DELAY cancel test (`OpenMenuDisableCount < inputDisabledCount`) therefore never fires. 3 frames later the menu
  is OPEN, then HOLD (popup) or the pause screen, while the encounter fade-in runs.
- A press one frame earlier opens DELAY before the touch, and the encounter's lock then cancels it. One frame later,
  the partner's buttons are already zeroed by `partner_disable_input()`. Sushie (acting) and Bow (hiding) refuse
  menus, so this is Lakilester only.

**Emulator search (`ff_laki_menu.py`, `data/ff_seed/laki_menu.jsonl`).**
- Setup: the Lakilester ride state from `ff_laki.py` (Lakilester forced recruited), plus a Mushroom forced into the
  bag so C-left has a menu.
- Search: C-right / Start / C-left / Z / B, with press start K = −30 … +30 frames from the encounter frame, held 1, 2
  or 4 frames (915 cases).
- A second set, standing still and letting the Fuzzy come in, produced no cases: the Fuzzy never touched Mario.
- **Hits: exactly K = 0 for C-right, Start and C-left (any hold); nothing else.** Z and B never do it.
- State (frame 26, the encounter frame): `WorldMenuState` DELAY → OPEN → HOLD, encounter PRE_BATTLE, count 3 (ride
  + menu + encounter), `PS_FLAG_PAUSED` set.
- In battle the popup isn't drawn, but `WorldMenuState` stays HOLD and PAUSED stays set (`figures/laki_menu_open_battle.png`
  shows the partner popup over the battle fade-in).
- Start instead opens the pause screen during the fade-in. After it closes, the battle continues.

**What it does to the counter (`ff_laki_menu_follow.py`, `data/ff_seed/laki_menu_follow.jsonl`).** From the battle
start with the C-right or C-left popup still in HOLD, I ran every battle choice × every field choice (90 runs):
- battle: Run Away, or switch to Goombario / Kooper / Bombette / Sushie, then Run Away;
- field: B, A, stick down 1–4 + A, wait 300 frames, C-down, Start.

| case | count in / after the battle | result |
|---|---|---|
| no switch, field B (cancel) | battle 2 (menu + encounter; Lakilester's `pre_battle` released the ride lock); field 3 (+ `post_battle` re-lock) → B: menu CLOSE −1, encounter −1, Lakilester remounts on the stale `LockingPlayerInput` (no new lock) | **1 = riding, balanced** |
| no switch, field stick down n + A (pick another partner) | `PutAway` releases the post-battle lock, menu CLOSE, encounter | **balanced** (new partner, count 0, then the Fuzzy's next encounter) |
| no switch, field wait / A on Lakilester / C-down / Start | the popup stays in HOLD; post-battle never finishes (encounter stays POST_BATTLE); count 3, input off | frozen until B / a pick |
| **switch partner in battle**, any field choice | the popup can no longer be answered: `WorldMenuState` stays HOLD forever, encounter stays POST_BATTLE, count 2, input off | **softlock (+2)** |
| Start (pause screen during the fade-in), close it | pause and menu locks paid back; Lakilester released/re-locked through the battle | **balanced** (back to riding, count 1) |

The minimum count over all 90 follow-ups and all 915 search cases is 0. **No −1**: this state only adds locks (and
can softlock), so it gives no pause-gap talk control and no seed dupe. That includes mac_02 and iwa_02, where
Lakilester can ride in but the state makes no −1. Not tested: winning the battle (the Lakilester
`pre_battle`/`post_battle` paths don't depend on the outcome) and C-left item use inside the battle.

**Video:** `videos/laki_menu_open_battle_real.mp4` (game audio; caption: input count, input on/off, PAUSED, action,
encounter state, partner, menu state, Lakilester `MountState` / `LockingPlayerInput`). It shows: the ride, C-right on
the encounter frame (found by a dry run inside the same process), the partner popup over the battle fade-in, the
battle with the menu in HOLD, Run Away, Mario frozen on the field with the popup, B closing it, Lakilester remounting
(count 1), and the Fuzzy's next encounter. Setup before the recording: Lakilester and a Mushroom forced into the save.

## Spike (Lakilester) No-ACE plan feasibility

**The plan (runner's proposal):** T1 Shooting Star + Squirt / T2 Power Bounce ×10 + Squirt / T3 Whacka's Bump + Squirt /
T4 Power Bounce ×9 + Squirt / T5 Jump (both stomps) + Belly Flop. Sushie at normal rank, Normal Boots, Power Bounce.
Analysis only: `spike_plan_odds.js` (uses `rngtool/high_caps/laki_model.js`; the High Caps page is unchanged).

**The fight** (decomp `battle/area/flo2/actor/spike.c`, formation `flo2` 06, stage flo_01, battle 0x1905):
- Lakilester alone, **50 HP, defence 0**, `powerBounceChance` 75, flying, no idle script, no HP-dependent behaviour.
- His only move is **Spiny Toss**: always at Mario (`SetTargetActor ACTOR_PLAYER`), **4 damage** (3 guarded), no status,
  no heal, defend or flee. The "Spiny" is a hidden part of his own actor (`PRT_SPINY_BALL`, no target): no Spiny enemy is ever
  summoned, so targets never change. He never dodges and nothing he does can make Mario's or Sushie's moves miss.
- RNG per enemy turn: the hit test (and `RandInt(100)` only on a miss / lucky), effects and damage shards, about 31–38 draws
  (`rngtool/high_caps/README.md`, `laki_charge.js` carry), plus the background flowers, coin and frame step throughout.

**Damage** (decomp): Shooting Star 6 (`potencyA` 6, ignores defence); Squirt (normal rank, 3 FP) 3 / 4 / 5 by the mash
(≤ 40 / ≤ 75 / more); Belly Flop 3 with the action command (1 without), 0 FP; Jump on Normal Boots 1 + 1 (the second stomp
needs the action command), 0 FP; Power Bounce 1 a hit on Normal Boots (3 FP); Whacka's Bump +25 HP / +25 FP.

| Turn | Mario | Sushie | Lakilester HP after |
|---|---|---|---|
| 1 | Shooting Star 6 | Squirt 5 | 39 |
| 2 | Power Bounce 10 | Squirt 5 | 24 |
| 3 | Whacka's Bump 0 | Squirt 5 | 19 |
| 4 | Power Bounce 9 | Squirt 5 | 5 |
| 5 | Jump 1 + 1 | Belly Flop 3 | **0** |

Exactly 50: it works only with every Squirt at 5 (four full mashes), both Jump stomps, the Belly Flop action command and
19 bounces over T2 + T4 (10 + 9, or any split: T4 can aim at 19 − T2's count). One damage short anywhere means a 6th turn.

**FP and HP (assumed 10 HP / 10 FP, no FP Plus):** FP 10 → T1 Squirt 7 → T2 Power Bounce + Squirt 1 → Whacka 10 (cap) →
Squirt 7 → T4 1 → T5 has 1 FP, so T5 can only be a 0-FP Jump: that is why "Jump x2" is there. Mario must act first on T3
(Squirt needs the Whacka's FP). HP: 10 → 6 → 2 (two tosses) → Whacka 10 → 6 → 2, and Lakilester is dead before a fifth toss.
Guards give 3 a toss (10 → 7 → 4 → 10 → 7 → 4 → 1). A 6th turn survives only with guards (or more max HP). With 12+ max
FP, T5 could be a Power Bounce instead of the Jump (floor 4, about 7 with a plan) and the plan gets 2+ damage of slack.

**Power Bounce odds** (`node spike_plan_odds.js 1500 7`, 1500 random laki_model states; window = the confirm frames the
runner can choose from after the lock; Laki's c_k = 150, 112, 84, 63, 47, 35, 26, 19, … so 10 needs rolls 2–7 to pass):

| Press spread | window | P(T2 ≥ 10) | P(T4 ≥ 9) | both (as written) | T2 + T4 ≥ 19, best T2 frame | route mode today (mean, then cap) |
|---|---|---|---|---|---|---|
| perfect | 5 s / 10 s / 30 s | 48 / 70 / 97% | 96 / 100 / 100% | 46 / 70 / 97% | 70 / 91 / 100% | same |
| page fit (sd 0.96) | 5 s / 10 s / 30 s | 19 / 27 / 38% | 42 / 46 / 55% | 7.8 / 12.6 / 21% | 13 / 19 / 30% | 10 / 16 / 27% |
| uniform ±1 | 5 s / 10 s / 30 s | 17 / 24 / 35% | 40 / 46 / 58% | 6.6 / 11 / 20% | 12 / 18 / 30% | 9 / 15 / 27% |
| normal sd 1.5 | 5 s / 10 s / 30 s | 13 / 20 / 27% | 31 / 35 / 43% | 4.1 / 6.8 / 12% | 7 / 11 / 18% | 5 / 8 / 15% |
| uniform ±2 | 5 s / 10 s / 30 s | 11 / 15 / 22% | 26 / 32 / 41% | 2.8 / 4.9 / 9% | 5 / 8 / 15% | 4 / 6 / 12% |

Why the press error dominates: Lakilester's 10+ frames are isolated. The frame next to a 10+ frame is 10+ only 1.1% of the
time (`caps_tables.json` laki n1; 9+: 3.5%), so the best aimed 10 pays out about P(press lands on that exact frame), 38% with
the page's fitted spread. Blooper (threshold 90) has long runs of high frames, which is why a planned 19+ there gave a 20 on
console; that does not carry over to Lakilester (75). Two exact-frame presses in one fight cap the plan near 0.38² ≈ 15%
(slightly more with long windows, where some 10s have 9+ neighbours).

**Re-reading between T2 and T4:** yes, nothing carries. The flowers keep spawning in every menu, and between the two bounces
come Sushie's Squirt, Lakilester's toss (31–38 draws), the Whacka's Bump, another Squirt and another toss, none of them
modelled. The T4 menu needs a fresh flowers-only lock (5 flowers, about 3–7 s, plus 3–6 s search), the same as every bounce
menu in the current route mode. Each bounce turn therefore costs read + search + the chosen wait on the menu.

**Verdict:** feasible in No-ACE in principle (nothing in the fight breaks it; the FP and HP fit exactly with 10 / 10 and the
T3 Whacka's Bump), but it is low-odds. With the runner's measured spread and 10 s of look-ahead per bounce turn, the
kill by T5 is about 13% as written (10 then 9) and about 19% if T4 aims at 19 − T2's count, before any Squirt / Jump / Belly
Flop / per-bounce A-press misses. A miss usually only costs a 6th turn (Jump + Belly Flop 5, P(T2 + T4 ≥ 14) about 80%
with mean plans), if Mario survives the 5th toss (guard it). Compare the current route `B+BF, B+BF, B+BF, W+SQ, B+SQ`
(31 bounces over 4 bounce turns): 49% at 5 s, 59% at 10 s (`lakiRoutePKill`). The time-optimal Route test DP
(`lakiRouteDP`, 15 s a turn, Best chance 0.4–0.5) does not pick 10 / 9 for this plan at all (it takes ~5 bounces and an
extra turn); it only plans 9 then 10 at Best chance 0.3 (14.5%).

**What the High Caps page would need for this plan** (not implemented):
1. Route text for Mario's non-bounce damage: Shooting Star (6), Jump (2 / 1), items. Today it works only as a hack with the
   Mario damage folded into Sushie's number: `W+11, B+SQ, W+SQ, B+SQ, W+5`.
2. A T2 goal "maximise P(T2 + T4 ≥ need)" (sum over T2's counts of P(count) × P(T4 cap ≥ need − count) for the T4 table at
   the same window and spread) instead of the 'mean' goal; +3–6 points over 'mean' in the table above. T4 is already the
   exact-need cap plan.
3. LAKI_WAIT / Route test tables for 9 above Best chance 0.5 and for 10–11 (today 10 exists only at 0.3, 11+ is empty), or
   a Max-mode-style "soonest frame with K" on each bounce turn, and an option to not give up on the kill when FP or Mario's HP
   forbid the DP's assumed extra turns (its `extra()` assumes a 7-bounce + Squirt turn, which this plan's 1 FP cannot pay).
4. Per-turn actual damage: a field for Sushie's real Squirt (3 / 4 / 5), Jump (1 / 2) and Belly Flop (1 / 3), so "Turn done"
   subtracts what happened instead of the route's nominal value (today the HP field must be corrected by hand).
5. Mario's HP / FP track (10 / 10, toss 4 or 3 guarded, Whacka +25), to flag when a 6th turn would be fatal and when T5
   can afford a Power Bounce.
6. A clear "re-read now" on the T4 menu (a fresh flowers lock after Lakilester's toss), since nothing carries from T2.

## RNG fast-forward map (for high Power Bounce caps on Blooper)

**Question.** Blooper's Power Bounce cap is set by the one global LCG stream (JP `gRandSeed` 0x800743F0). Waiting walks the
stream at the game's base rate, so a rare cap is minutes to days away. Can actions burn draws fast and predictably enough to bring
a >= 25 cap within ~20 s? **Answer: no action does that.** The only big burner is Blooper's own intro message (12 draws a frame,
12.6x the base rate, held as long as you like), and it is before the battle, so it only pays with a pre-battle seed read. With that
read a 20 s budget gives about **21-22** (vs about 19 by waiting); >= 25 would need about 37 minutes of holding. In battle nothing
beats waiting by much. Details, measurements and the planner below; files in `rngtool/ff_map/`.

### 1. How rare the target is (Blooper, Power Bounce chance 90)

Per frame (one target-A frame, any locked state): P(>= K) = prod_{k=0..K-3} min(1, (c_k + 1) / 101), c_0 = 180,
c_{k+1} = floor(c_k * 90 / 100) (`powerbounce/blmodel.py`). `ff_cover rare` (2000 random states x 30 min each, blmodel's rules)
matches the product and gives the waits and the runs:

| K | per frame | P(within 20 s of waiting) | median wait | 90% wait | P(next frame also >= K) |
|---|---|---|---|---|---|
| 18+ | 1 in 268 | 89% | 6 s | 21 s | 1.2% |
| 19+ | 1 in 873 | 50% | 20 s | 67 s | 0.7% |
| 20+ | 1 in 3,151 | 17% | 73 s | 4 min | 0.4% |
| 21+ | 1 in 12,729 | 4.6% | 5 min | 16 min | 0.2% |
| 22+ | 1 in 58,436 | 1.0% | 23 min | 75 min | ~0.1% |
| 23+ | 1 in 310,632 | 0.19% | 2.0 h | 6.6 h | - |
| 24+ | 1 in 1.85 million | 0.03% | 12 h | 39 h | - |
| 25+ | 1 in 12.4 million | 0.005% | 3 days | 11 days | - |
| 26+ | 1 in 97 million | | 26 days | 86 days | |
| 27+ | 1 in 886 million | | 8 months | 2 years | |
| 28+ | 1 in 9.0 billion | | 7 years | 22 years | |
| 30+ | 1 in 1.27 trillion | | 930 years | 3,100 years | |

- **Damage does not change the odds.** First hit 1 / 3 (Charge) / 4 (Super Charge) / 7 / 10 (stacked Super Charges): the same
  per-frame rates within noise (`rare_1/3/4/7/10.txt`). Damage only changes the star draws per hit (6 / 8 / 10 / 11), so it moves
  *which* frames are good, not how many.
- **Damage does cap the count through the kill** (Blooper 30 HP; the chain stops when he dies): first hit 1 dies on bounce 30,
  Charge (3, 2, 1, ...) on 27, **one Super Charge (4, 3, 2, 1, ...) on 24**, two Super Charges (7, 6, ...) on 9. Any partner damage
  first takes one more off. So a 25+ needs no Super Charge.
- **High frames come alone.** A >= 20 frame's neighbour is >= 20 only 0.4% of the time (mean run 1.00 frames), so a high cap is one
  exact frame: the runner's fitted press spread puts the press on it 38% of the time (`high_caps` tables).

So reaching K by choice needs about 1/p(K) *distinct* stream states within reach: 58k for 22, 311k for 23, 12.4M for 25.

### 2. Baseline draws per frame (emulator, debug core, 1800 frames x 3 seeds, `ff_idle.py`)

| Where | LCG advances per frame | per second (30 fps) | What draws |
|---|---|---|---|
| tik_01 (Blooper's room), idle | 1.050 | 31.5 | the step (main_loop `rand_int(1)`, every frame), the status-bar coin (1 per 24 / 48 frames), 4 drips (`RandInt(200)` per drop) |
| tik_06 (sewer entrance), idle | 1.046 | 31.4 | step, coin, 3 drips |
| Blooper battle, Mario's menu | 1.031 | 30.9 | step and coin only (also the target screen; `powerbounce/README.md`) |

The sewer drips (`area_tik/common/DripVolumes.inc.c`) draw once per drop (`RandInt(200)` + 50 frames of wait, then a 60-frame fall):
about 1 draw per 56 frames in tik_01. The flowing water is texture panning: no draws. The pause menu keeps the step and the coin and
adds nothing.

### 3. The action catalogue (`ff_world.py`, `ff_battle.py`, `ff_intro.py`; `ff_actions.json`)

Each action was run at 2-4 seeds and 2-3 start delays; "draws" counts the `rand_int` calls other than the step and the coin (call
sites logged by the debug core), "time" is the confirm to the end of the action. Extra draws per second is what the action adds on
top of the base ~31 / s.

| Rank | Action | Draws | Time | Extra / s | Fixed? | Notes |
|---|---|---|---|---|---|---|
| 1 | **Blooper's intro message, held** (tik_01, before the battle) | **12 per frame** | as long as held | **360** | yes, exactly linear (30 / 90 / 300-frame holds) | 6 shaking characters: `msg_draw.c` jitters each one by `rand_int(10000) % 2` in x and y every frame. Then A -> first menu adds 66 (shake while closing) + 85 (speech) + 5 fixed, plus ~213-216 frames of step / coin / drips with fast mashing (267 at A every 15 frames) |
| 2 | Snowman Doll (battle item) | 914 | 10.9 s | 84 | yes | ends Mario's turn; 6 damage |
| 3 | Charge / Super Charge (Jump badges) | 110-117 / 111-116 | 5.1 s (draws over 1.6 s) | 22 | count varies with the seed (energy_in_out rays), deterministic per seed + frame | ends the turn; +2 / +3 (see the kill caps) |
| 4 | Overworld Mushroom (C-left) | 108 | 5.3 s | 20 | yes | sparkles 72 + stars 36 |
| 5 | Goombario C-down (field tattle) | 40 | 2.1 s | 19 | yes | 1 speech draw (`rand_int(15)`) per printed character |
| 6 | Shooting Star (battle) | 120 | 6.9 s | 17 | yes | ends the turn |
| 7 | Goombario Tattle (battle, partner first: Z) | 95 | 8.8 s | 11 | yes | **same turn** (back to Mario's menu); speech per character |
| 8 | Room loads | tik_06: 31, tik_01: ~38 | ~1 s | - | tik_01 varies by ~2 | drips placed (2 per drop) + their first wait, a few item-entity draws |
| 9 | Mushroom / Honey Syrup / Sleepy Sheep (battle) | 36 / 30 / 49-51 | 5-11 s | 4-7 | Sheep varies | end the turn |
| 10 | Jump, Power Bounce hit, Goombario Headbonk, POW Block, Pebble | 6 each (1-2 damage) | 3-5 s | ~1.7 | yes | stars of one hit (8 for 3-4 damage, 10 for 5-8, 11 for 9+) |
| 11 | Blooper's turn (attack on Mario) | 9 | ~8 s | ~1 | yes | 8 hit stars + 1 AI `RandInt(100)`; frames 357-361 |
| - | Thunder Rage, Dizzy Dial / Fire Flower / Bombette field blast | 1 / 1 / 0 / 2 | | 0 | | |
| - | Jump, landing, hammer (air, wall, after a jump), spin dash (still / x10), walking, running, turning | 0 | | 0 | | no dust or impact effect here draws |
| - | Pause, item / partner menus, partner swap (field or battle Change Member), battle menu browsing, Power Bounce target screen in/out x5, partner Do Nothing | 0 | | 0 | | the step and coin carry on |

Not available on Blooper: Bombette's and Kooper's moves and the hammer (he floats: no target), fleeing (boss). No hazard or
enemy in tik_06 / tik_01 to take damage from (Blooper's attack is row 11). The Save Block in tik_06 was not reached by the script;
the decomp's SavePoint entity has no `rand_int` (its prompt adds 1 speech draw per character).

### 4. What a fast-forward actually buys

A blind fast-forward buys nothing: an unknown jump of the stream leaves you at an equally random place. A fast-forward pays only
after a lock, when a solver picks *how far* to jump so that a known good state lands inside the waiting window. The value is the
number of distinct (stream position, coin phase) states the choices can reach in the time budget:

- `ff_cover cover` (offsets 0..X taken just before the press window, coin phase unchanged): with a 20 s press window, X = 0 (plain
  waiting) gives P(best >= 20) 15%, >= 21 5%; X up to 48 gives 68% / 29%; up to 200: 79% / 40% / 13% (>= 22); up to 1000: 97% / 58% / 13%;
  up to 5000: 100% / 97% / 57% / 20% (>= 23). About 9 distinct states per extra position (the coin phase).
- **Same-turn battle actions are too small.** One partner-first Goombario action timed in any coin interval (`ff_cover act`):
  Headbonk (6 draws) moves P(>= 20 in 20 s) from 14% to 21%; Tattle (95 draws, 265 frames) is worse than waiting (it eats the window).
  Mario's own fast-forwards (items, Charge) end his turn, and the partner's and Blooper's turns before the next menu need a fresh
  lock; the Snowman Doll's 914 draws are worth about 30 s of waiting and cost an item, a turn and 4 damage.
- **The message hold is the one that scales.** Holding the message H extra frames shifts the battle's whole stream by 13.2 H
  (checked at Mario's first menu: `ff_hold_check.py`, 12 holds: 13, 29, 39, 54, ... draws). With a 20 s budget split between holding
  and waiting (`hold_*.txt`): 15 s hold + 5 s wait: P(>= 21) 83%, >= 22 32%, >= 23 13%, >= 24 3%; 10 + 10 s: 88% / 32% / 8%;
  30 + 30 s: >= 22 75%, >= 23 28%, >= 24 8%. Soonest plan per cap with perfect execution (`ff_cover plan`, 40-60 random states,
  hold up to 4 min, wait up to 1 min; time = hold + wait beyond the minimum): **>= 20 median 3.5 s, >= 21 8 s, >= 22 18 s, >= 23
  95 s** (found in 85% of states within 5 min), >= 24 found in 35%, >= 25 in 10% (wait alone: >= 22 in 2 of 40).
- **>= 25 is out of reach in ~20 s.** It needs ~8.6M distinct states = ~860k stream positions = ~37 min of holding the message;
  no other measured action comes within 30x of the message's rate.

### 5. Recommended plan (feasibility, not built)

1. **Read the seed before the battle from the message itself.** Its 6 characters jitter by 1 pixel in x and y every frame from the
   stream (`rand_int(10000) % 2`, 12 bits a frame, in a fixed order: char 1 x, char 1 y, ... char 6 y, then the step; measured).
   Three full frames (36 bits) fix the seed; every later frame checks it and shows any extra draw (a coin or a drip) as a shift, so
   the lock tracks the coin phase and the 4 drip timers live through the hold (all 4 drips have dropped once within ~10 s). Fallback
   read: the drips (each drop shows `RandInt(200)` + 50 and its placement). **Not verified:** whether a 1-pixel jitter survives the
   S-Video capture (the glyphs are large and high-contrast, the shift is 2 capture pixels at 640x480).
2. **Plan while holding** (`ff_cover plan` logic in the page: from the tracked state, every release frame H and target frame d;
   0.1 s natively for 15 s of holds x 20 s of presses): pick the soonest plan with the wanted cap and good chance under the press
   spread, avoiding a Super Charge if K >= 25 (kill on bounce 24).
3. **Beep the release (A).** The jitter keeps going for ~5 frames while the box closes (66 draws), so the tool sees the frame
   actually used and re-plans if it was off.
4. **The battle intro text box** closes on the runner's A: its frame moves everything after it (213 / 215 frames with mashing by
   phase, 267 at one press per half second), so either beep that A too or plan only on targets that stay good for close frames
   +-2. The first menu's coin shines then confirm the exact state in a window of a few hundred draws (estimate: 1-2 shines, a few seconds
   instead of the ~40 s cold coin lock).
5. **Beep the target-screen A** as High Caps does now.

**Estimate.** In a 20 s budget the plan exists for >= 21 in ~85% of fights and >= 22 in ~32% (vs 5% / 1% by waiting); each
planned exact press is on time ~38% (the runner's spread), so a planned 22 lands in roughly 1 in 10-25 attempts and a miss falls
back to the window's own best (~19-20). With a 60 s budget >= 23 has a plan in ~28% of fights. The work: a jitter reader (vision),
a 2^32 seed search on 36 bits (worker / wasm, like the coin search), the planner, and two extra beeps; the Blooper model and the
in-battle coin lock already exist.

**Without a pre-battle read** the best is the current High Caps Max mode: wait on the target screen (19 in ~20 s median, 20 in
~73 s); nothing in the battle is worth doing first.

### Files (`rngtool/ff_map/`) and how they were run

Run from a work dir with the repo's `*.py`, `harness.so`, `pm-jp.z64` and `states/` (here `/tmp/claude-0/pm/ff`, symlinks),
`M64P_DBG=1 PYTHONPATH=.` (debug core: call-site logging). States are made by `ff_mkstate.py` from `states/nok14_start_goombario.st`.

- `fflib.py`: logging stepper (seed before / after, LCG advances, every `rand_int` with its call site named from the decomp's symbol
  lists: JP functions, effect overlays by their US names), the warp and player setup.
- `ff_mkstate.py MAP ENTRY OUT [battle] [PARTNER]`: tik_01 / tik_06 world states and the Blooper first-menu state.
- `ff_idle.py`, `ff_world.py`, `ff_battle.py`, `ff_intro.py`, `ff_intro_text.py`, `ff_pause_load.py`: the measurements above.
- `ff_hold_check.py` (normal core): menu seed vs hold length.
- `ff_cover.c` (`gcc -O2 -pthread`): `rare` (rarity / runs), `cover` (offset ranges), `act` (one same-turn partner action),
  `plan` (the hold planner prototype; drips not modelled, the intro block fixed at 215 frames + 156 draws).
- `ff_data.py` -> `ff_actions.json`: per-action draw counts (min / max over runs, frames, draws per second, fixed or not, call
  sites, notes), the baselines, the message hold data and the simulation outputs.

**Forced RAM writes (setup only, DIAGNOSTIC):** nok_14's exit retargeted to tik_01 / tik_06 (map name + entry), story byte 20,
partners owned (Goombario, Kooper, Bombette) and the current partner, badges owned and equipped (Power Bounce 0xE4, Charge 0x10A,
S. Jump Charge 0x10C), FP 30 / BP 15, 10 items in the inventory (Mushroom, Fire Flower, Snowman Doll, Thunder Rage, POW Block,
Pebble, Honey Syrup, Sleepy Sheep, Dizzy Dial, Shooting Star), action commands on; `gRandSeed` (and its copy) written at the start
of each measured run so actions repeat at chosen seeds. Nothing is written during a measured action.

### First console test of the shake read (12-12 16:38 clip)

**Yes, the shake is readable and it gave the seed** (checked against the clip's on-screen seed overlay), but this clip only had
4 clean frames, which left 2 candidates; a 5th, partly clipped frame picked the right one.

- **The clip:** 1280x720, 60 fps progressive, the game picture at x 310..1280 (~3.0 capture px per game pixel, crisp, no visible
  blur); every game frame is on 2 capture frames. Mario walks into the trigger, the box opens over 7 game frames, is fully up for
  **one** game frame (A pressed at once: the frame draws 20 = 8 other + 12 shake) and closes over 6 more. While closing the text keeps
  shaking (13, 13, 13 draws), then 5 and 4 characters are drawn (11, 9) as the box narrows. A seed overlay at the bottom shows
  `gRandSeed` every game frame: the value under a picture is the seed right after that frame's shake draws.
- **The jitter is plain to see:** each character's shift against the fully-up frame (`shake_measure.py`, NCC per character) sits at
  0 or +-3 capture px (+-0.5), i.e. whole game pixels, NCC 0.8-0.96 on the first three closing frames.
- **Mapping (decomp `msg_draw.c`, confirmed on the overlay):** per drawn character, left to right: `rand_int(10000) % 2` added to x,
  then to y; 12 draws for the 6 characters, then the main-loop step. Aligning the measured shifts to the overlay's stream matched
  27 of 28 (the miss is ゲ on a frame where the box edge cuts it).
- **Blind search** (`shake_search.c`, all 2^32 seeds, 1 min on 3 threads; 27 constraints from frames 63 / 65 / 67 vs 61):
  exact fits **3069c396** and 1d3e81eb (three more with one miss). Frame 69 (characters 2-6 drawn): character 4 moved (0, -1),
  which 3069c396 predicts and 1d3e81eb does not. **3069c396 is the overlay's truth** (8 draws after f7ae695e; its 12 shake draws
  end on d24a90ca, the overlay value on that picture). That is the seed at the message; the battle's seed then follows through
  the battle start (drips, coin and the intro text box timing; not modelled here; the clip ends before the battle).
- **What would make it certain:** hold the message instead of pressing A at once. Each fully-up frame gives 12 bits and the
  relative shifts ~1.4 bits each; 6+ held frames (0.2 s) leave one seed with margin, and the live tool keeps checking every later
  frame. A held box also has no closing motion or clipping. The capture itself needs no change.

Files: `rngtool/ff_map/shake_measure.py` (per-character shifts), `shake_constraints.py` (shifts -> constraints),
`shake_search.c` (`gcc -O3 -fopenmp`), `shake_clip_1638.json` (overlay seeds, shifts, search result). The clip is not committed.

## Every RNG text shake in the game (seed reads without Charge)

**Question (runner):** where else does text shake like Blooper's "ゲッソーッ!", so the seed can be read without a Charge?
**Answer:** 201 JP messages shake (206 use any RNG text effect), plus the First Strike banners. Every shaking glyph on screen
gives 2 bits a frame; most route-relevant lines have 13-27 glyphs, so **1-3 frames of a held line pin the seed** (Blooper's 6
glyphs need 3-6). Files in `rngtool/shake_map/`; the list is `shake_messages.json`.

### 1. Which text effects draw RNG (decomp `msg_draw.c`, same code in JP)

| Effect (markup) | Draws per drawn glyph per frame | What it does | Readable bits |
|---|---|---|---|
| **Shake** `[Shake]` | **2**: `rand_int(10000) % 2` added to x, then y | 0/+1 game px jitter | **2 per glyph** (whole game px, ~3 capture px) |
| SizeJitter `[SizeJitter]` | 1: `rand_int(10000) % 101` -> scale 0.75..1.25 (not under PrintRising/Growing) | glyph size | ~log2(101) in theory, hard to measure; 5 messages, none on the route |
| Blur `[Blur dir]` | 5 copies x (1 for x or y, 2 for xy): `rand_int(10000) % 3 - 1` | 5 faint offset copies | mixed into one blur, not separable; 2 messages (kzn_20 Kolorado, kzn_11 tattle) |
| Wave, GlobalWave, SizeWave, Rainbow, GlobalRainbow, RisePrint, GrowPrint, DropShadow | 0 | cosine of a frame counter / scale steps / colour from `effectFrameCounter / 3` or `gGameStatus.frameCounter / 3` | no seed information |
| NoiseOutline, Static, DitherFade | 0 | RDP combiner noise / alpha dither (hardware noise, not `rand_int`) | none |

Order: glyphs in print order, each x then y; only glyphs inside the window clip draw (scrolled-away pages and clipped edges do
not), and the effect stays on across `[Next]` until `[/Shake]`. The JP return addresses are `8012ffd0` (x) and `8012fff0` (y).
Also checked outside the message system: damage numbers (`damage_indicator`), Nice/Good popups (`attack_result_text`),
`stat_change`, `chapter_change`, battle popups (`popup_messages.c`), menus and HUD numbers: **no RNG**. The only HUD randomness is
the coin / Star Point HUD scripts (`hs_RandomRestart`, the known coin shine) and the star-shimmer colours (`status_star_shimmer.c`);
`msg_play_speech_sound` draws `rand_int(15)` per printed character (volume only, inaudible as a read).

### 2. The list (`shake_messages.json`, `msg_fx_scan.py` + `build_list.py`)

`msg_fx_scan.py` decodes the JP archive (ROM 0x1D40000, 51 sections, 8762 messages) with the decomp's own charset tables
(`tools/splat_ext/pm_msg.py`, splat stubbed) and names (`msg_jp.yaml`), counts per page the glyphs drawn with each effect, and
greps `src/` for where each message is used. Per page the JSON gives shaking glyphs, draws per frame, who ends the page
(player A / script / fixed time), and frames for a unique seed (>= 40 bits): *known layout* (glyph rest positions learnt once,
absolute bits) and *relative* (shifts between frames only, 2N(F - 2^(1-F)) bits). Spread: Koopa Village favours (60, Kolo
Koopa's KootFavors), Toad Town (30), chapter scripts (CH0-CH8: 89), Peach (5), map tattles (8), First Strike (3), Outro (3).

Route-relevant ones (JP text; G = shaking glyphs on the page; F = frames for the seed, known layout / relative):

| Message | Where / when | G | F | Ends | Emulator |
|---|---|---|---|---|---|
| `MSG_MGM_0000` "ゲッソーッ!" | Blooper intro, tik_01 / tik_02 (Electro) / tik_08 (Super), ShowMessageAtScreenPos(160,40) | 6 | 4 / 4 | A (hold) | 12 draws/frame; render read -> exact seed |
| `MSG_Menus_EnemyFirstStrike` "せんせいこうげきを うけた!" | **any encounter the enemy first-strikes** (not with Chill Out), banner during the battle-start fade | 13 | 2 / 3 | fixed ~40 frames | nok_13: 40 frames x 26 draws; render read -> exact seed |
| `MSG_Menus_PlayerFirstStrike` / `PartnerFirstStrike` "せんせいこうげき せいこう!!" | any jump / hammer / partner first strike | 14 | 2 / 2 | fixed ~40 frames | same path (not run) |
| `MSG_CH8_0082` Bowser "おおお...っ! カメックババよ!" | kkj_25, after Kammy turns the machine on, **right before Final Bowser phase 1** | 19 | 2 / 2 | A (hold) | 38 draws/frame |
| `MSG_CH8_0094` Twink "お お おまえなんか こわくないぞ...!" | Peach vs Kammy battle, Peach's first turn (**between FB phase 1 and 2**) | 18 | 2 / 2 | A (hold) | 36/frame; render read from 2 frames -> exact seed |
| `MSG_CH8_005A` Jr. Troopa "うおおお...っ!! / マリオっ 見つけたゼー" | kpa_83, **right before the last Jr. Troopa fight**, fixed screen pos (0,150); both pages shake | 19, 17 | 2 / 2 | A (hold) | 38 / 34 per frame |
| `MSG_CH8_005E` Jr. Troopa "スーパーパワーアーーーップ!!" | the Jr. Troopa battle, his flying transform (mid-fight), page 2 | 15 | 2 / 2 | A (hold) | 30/frame |
| `MSG_CH8_002B` fake Peach "いやぁ~ん! やめて~~っ!! クッパさまぁ~~~っ!!!" | **Duplighost room kpa_53**, hitting the fake Peach the 2nd time (again while x < 270) | 27 | 1 / 2 | A (hold) | 54/frame |
| `MSG_CH8_0007` Bowser "...ガッハッハッハ..." (page 5) | kpa_17 trap-door jail (if the route falls in) | 18 | 2 / 2 | A (hold) | 36/frame |
| `MSG_CH8_0063` guard, page 4 | kpa_83 after the Jr. Troopa fight | 15 | 2 / 2 | A (hold) | 30/frame |
| `MSG_CH8_0018`, `001A` Koopatrols | kpa_16 ambush, before its battle | 11-14 | 2 / 2 | A (hold) | - |
| `MSG_CH8_003F`, `0043` | kpa_82 Bowser-door quiz / Black Shy Guy squad | 17-18 | 2 / 2 | A (hold) | - |
| `MSG_MapTattle_kpa_62` "ううう" | Goombario field tattle (C-down) in kpa_60 / kpa_62, any time | 4 | 5 / 6 | A (hold) | - |
| `MSG_CH6_00A8` Lakilulu "あたしの だいじな人を うばわないで~!!!" | flo_13, **after** the Lakilester battle | 25 | 1 / 2 | script: ~15 frames (EndSpeech) | - |
| `MSG_CH7_016B` Crystal King (3 pages) / `MSG_CH7_0162` | pra_32 before his battle / pra_19 | 25-42 / 5 | 1 / 2 | A (hold) | 50/66/84 per frame |

Nothing shakes in Final Bowser's own battles, Hallway Bowser's battle, the Duplighost battles, the Star Spirits' lines or the
Lakilester battle. **The save prompt's colour text does not draw RNG** (section 5).

### 3. Ranking for the runner's fights

1. **First Strike banners (anywhere).** 26-28 bits a frame for ~40 frames at a fixed screen position; 2 frames are enough. It is
   free whenever the route already gets (or takes) a first strike, and it reads the seed *during the battle-start fade*, so the
   battle then starts from a known seed: only the fixed battle-load draws and the first menu's frame lie between. Not holdable, but
   40 frames is plenty. Best general-purpose read; worth mapping which route encounters first-strike.
2. **Jr. Troopa: `MSG_CH8_005A` before the fight** (19 + 17 glyphs, held as long as wanted, fixed screen position) and
   `MSG_CH8_005E` mid-fight (15 glyphs, held). 005A replaces the Charge-ray lock for the start of the fight; what lies between it
   and the first menu is the rest of the cutscene (text-advance frames, then the battle start), which needs a draw model like the
   Blooper battle start (`ff_map`, 213-216 frames / ~156 fixed draws there). 005E gives a fresh lock in the middle of the fight
   at no cost (he always says it), right before his flying phase.
3. **Final Bowser phase 1: `MSG_CH8_0082`** (19 glyphs, held) is the last text before phase 1. Between it and the battle: page 2
   (A), Wait(40), Bowser's walk, `MSG_CH8_0083` (A), the arena's lightning scripts and the battle start; usable once that stretch
   has a per-frame draw model (`fb_aura` / `fb2_route` already model the lightning in battle). Until then it gives a check, not a
   replacement, for the turn-1 Charge read.
4. **Between phase 1 and 2: `MSG_CH8_0094`** (Twink, 18 glyphs, held) at the start of the Peach vs Kammy battle; then the Kammy
   fight, the Kammy-defeated scene (Star Spirits' lines, no shake) and phase 2's start follow, all long and input-dependent: a
   read here helps the Kammy fight itself; for phase 2 the in-battle reads stay.
5. **Duplighost room kpa_53: `MSG_CH8_002B`** (27 glyphs, 1-2 frames) costs one extra hit on the fake Peach (~2-3 s; the 2nd hit
   says it). Read in the room, then the room's torches / step to the Duplighost fight (the torch rooms are modelled in
   `rngtool/README.md`).
6. **Blooper** (known): 6 glyphs, 4-6 frames held. **Lakilester:** nothing before the battle shakes; Lakilulu's line is after it.
7. Goombario's kpa_60/62 map tattle (4 glyphs) is an on-demand read in those rooms (C-down, ~2 s + holding 5-6 frames), only
   with Goombario out.

Time cost: none for 1 (when a first strike happens anyway), 2, 3, 4 (the lines are always shown; holding 2-3 frames = 0.1 s);
5 costs a hit; 7 costs a tattle.

### 4. Verified in the emulator (JP, `pm-jp.z64`)

- **Draws per frame** (debug core, `msg_probe.py`: the line substituted for Blooper's in tik_01's trigger script, held, A to page):
  every tested page draws exactly 2 x its shaking glyphs a frame while fully printed (`verify_results.json`): MGM_0000 12,
  CH8_0094 36, CH8_005A 38 then 34 (page 2 keeps shaking), CH8_0082 38 (page 2: 0), CH8_005E 30 (page 2), CH8_002B 54, CH8_0007 36
  (page 5), CH8_0063 30, CH1_0109 28, CH7_016B 50/66/84, CH6_00A8 50. While printing the count grows by 2 per printed glyph;
  while the box closes it drops as glyphs leave the clip. In tik_01 the shake block is the first thing drawn in the frame, then
  the step (and drips / coin).
- **First Strike** (`fs_probe.py`, nok_13 Koopa walk-in, enemy first strike): 40 frames with shake draws: 14, 20, then 26 x 38
  (13 glyphs); the frame also has the step and item-entity sparkle draws (6-10) before the shake block.
- **Rendered read -> seed** (glide64 frames -> `synth_capture.py`: 1280x720, picture 960x720 at x 310, 3 capture px per game
  px, Gaussian blur 0.9 px, noise sigma 4 -> `shake_read.py` -> `shake_search2` over all 2^32 seeds, ~25 s on 3 threads):
  - CH8_0094, 16 frames: 18 glyphs found by the reader itself (pieces that move together), 576 absolute bits, **one seed
    979810b9 = gRandSeed right before that frame's shake block**. With the layout learnt from that read, **2 frames** (58
    constraints) and 3 frames also give only 979810b9.
  - Enemy First Strike banner (white text on blue, THR -125), 29 frames: 13 glyphs, **one seed c7d52bea** = the true stream
    (6 sparkle draws into frame 111, then its 26 shake draws; the grab shows the previous frame during the fade).
  - Blooper, 22 frames, no substitution: **one seed bacec0c6** = gRandSeed before the frame's shake block.
- **Forced RAM writes (setup only, DIAGNOSTIC):** `gRandSeed` (+ copy) at the start of a run; the message id argument of
  tik_01's `ShowMessageAtScreenPos(MSG_MGM_0000, 160, 40)` call (0x80242c08) replaced to draw another line in a real bubble.
  Nothing written while measuring. Not tested on console: lines other than Blooper's; the reader assumes the box does not move
  while read (true for held lines; the First Strike banner is still from its 6th frame).

### 5. The save prompt's colour text (runner's clip 12-12 17:04)

The clip shows the Save Block prompt "セーブしますか?" with the choice box "セーブする / しない". The prompt itself has no effect;
the *selected option* gets `GLOBAL_RAINBOW | GLOBAL_WAVE | DROP_SHADOW` from `msg_draw.c` (current option of a choice). Rainbow
colour = `abs(glyph index - gGameStatus.frameCounter / 3) % 10`, the wave = cosine of `gMsgGlobalWaveCounter`: **both are frame
counters, no `rand_int`, so the colours carry no seed information.** At most they show `frameCounter / 3 mod 10` (a clock that
changes every 3 game frames), which could help pair 60 fps capture frames to game frames, nothing more. The seed overlay in the
clip keeps advancing by the normal step / coin draws during the prompt.

**The stars, music notes and fire flowers behind the prompt are preset too.** They are the inspect-window background texture
`ui/msg/background.png` (one 64x64 I4 tile: stars, notes, flowers), drawn by `msg_draw_frame` (MSG_STYLE_INSPECT) as a wrapping
textured rectangle with texture offset (`gMsgBGScrollAmtX`, `gMsgBGScrollAmtY`); `msg.c` adds +12 / -12 (1/32 texel units:
0.375 texel) to them every frame, wrapping at 2048 (64 texels, ~171 frames). Fixed pattern, fixed diagonal drift, no `rand_int`:
no seed information (only another frame clock).

### 6. Per boss (`boss_shake.json`, `build_boss.py`)

Every battle script that names a shaking message was found by the same grep over all of `src/` (battle areas included). Only four
fights have shaking lines *inside* the battle: Goomba Bros, Koopa Bros (fake Bowser), the last Jr. Troopa and Peach vs Kammy.
G = shaking glyphs on the page, F = frames for a unique seed (learnt layout / relative); "held" = the page waits for A.

| Boss | Before the fight | During | After |
|---|---|---|---|
| Goomba Bros | - | `CH0_00C0` (13 G, F 2/3, held) / `CH0_00C1` (12 G): the survivor cries when his brother is beaten | `CH0_00C2` kmr_07 (14 G) |
| Goomba King | `CH0_00D5` overheard scene (6 G, F 4); `CH0_00C6` speech, 3 pages (31/21/37 G, F 1/2); **`CH0_00CA` last line before the battle (16 G, F 2, held)** | - | `CH0_00D8` p3 (19 G), `CH0_00D9` (6 G, auto) |
| Koopa Bros | - | **`CH1_0109`** fake Bowser tower collapses (14 G, F 2, held) | - |
| Jr. Troopa ch5 (jan_00) | `CH5_0008` arrival (19 G, held); `CH5_000C` right before the battle (19 G, closes by itself) | - | - |
| Jr. Troopa final (kpa_83) | **`CH8_005A`** (19 + 17 G, held, fixed screen position) | **`CH8_005E`** flying transform, p2 (15 G, held) | `CH8_0063` p4 (15 G) |
| Tutankoopa | voice warnings `CH2_00DD`/`DE`/`DF`/`E0`/`E1` in isk_01/04/09/11/19 (18-47 G, held); **`CH2_00E3`** p5 right before the battle (16 G, held); `CH2_00E2` laugh is SizeJitter only (11 glyphs, 1 draw each, scale: not a clean read) | - | - |
| Tubba Blubba | only chapter scenes: `CH3_00DE` dgb_00 voice (9 G), `CH3_00FA` Yakkey / `CH3_00FF` Parakarry in the bedroom chase (33 / 41 G) | - | - |
| Big Lantern Ghost | `CH4_004E` laugh (23/20 G), `CH4_004F` (28 G), **`CH4_0050` last line (34 G, F 1/2, held)** | - | - |
| General Guy | **`CH4_0064`** "とつげき~っ!" right before the battle (7 G, F 3/4, held) | - | - |
| Putrid Piranhas (jan_15) | `CH5_00BB` idle laugh (9 G, F 3) | - | - |
| Lava Piranha | `CH5_0102` (18 G), **`CH5_0103` 4 pages, all shake (21/22/37/19 G, held), then StartBossBattle** | - | - |
| Fuzzipede | **`MAC_Port_009B`** (16 G, held) | - | - |
| Lakilester | - | - | `CH6_00A8` Lakilulu (25 G, ~15 frames, not held) |
| Crystal King | **`CH7_016B`** 3 pages (25/33/42 G, held) | - | - |
| Duplighosts (Crystal Palace) | `CH7_0162` pra_19 copy puzzle, hitting the real partner (10 G) | - | - |
| Koopatrol ambush (kpa_16) | `CH8_0018` (24 G), **`CH8_001A`** (23 + 9 G, held) | - | - |
| Anti Guy squad (kpa_82) | `CH8_003F` only if the quiz is answered (no battle) | - | `CH8_0043` p3 (34 G) |
| Duplighosts (kpa_53) | **`CH8_002B`** fake Peach, 2nd hit (27 G, F 1/2, held) | - | - |
| Final Bowser phase 1 | **`CH8_0082`** (19 G, held) | - | - |
| Kammy (Peach), between FB 1 and 2 | - | **`CH8_0094`** Twink, Peach's first turn (18 G, held) | - |
| The Master (dojo) | `MAC_Gate_0017` first meeting p3 / p7 (12 / 9 G) | - | `MAC_Gate_0041`/`42`/`43` (5-7 G) |
| Blooper / Electro / Super Blooper | **`MGM_0000`** (6 G, F 4, held) | - | - |
| Monstar (scene, no battle) | `CH7_00E0`-`00E8` (12-36 G) | | |
| Bowser's jail trap (kpa_17) | `CH8_0007` p5 (18 G) | | |

**No shaking (or other RNG) text at all:** Bowser in the prologue, Jr. Troopa's prologue / ch1-4 fights, Kent C. Koopa, Buzzar,
Tubba Blubba's Heart and Tubba Blubba (both battles), Huff N. Puff, Lakilester (before / during), Gulpits and the other minibosses
not listed, the toy-box Anti Guy, Chan and Lee (and the Master in battle), the Duplighost battles, Hallway Bowser, Final Bowser
phase 1 and 2 in battle, the Bloopers in battle and the Star Spirits' lines. For those, a First Strike banner is the only text
read, and only for fights started by touching a world enemy (StartBossBattle cutscene fights start without one).

Between the read and the fight's RNG: for every "before" line it is the rest of the cutscene (other lines' A presses, scripted
waits) and the battle start, so the read pins the seed at the line and the battle's first menu needs a draw model of that
stretch (as `ff_map` did for Blooper); the bold lines are the last text before the battle, which keeps that stretch shortest.
"During" lines (Goomba Bros, Koopa Bros, Jr. Troopa's transform, Twink) re-lock mid-fight at a known script point.

### 7. Carrying the read to the first menu: Final Bowser phase 1, Jr. Troopa and Duplighosts done

Goal: carry a seed read from the shaking line to the state the Charge Timer starts from at the battle's first Mario menu,
in its own format (`pmrng_core.js`: the seed just before the menu frame's draws + the frame of the next status-bar coin
draw), so the line can replace or shorten the Charge-ray read.

**Final Bowser phase 1, `MSG_CH8_0082` (kkj_25): exact, verified.** `carry_fb1.py` (model), `fb1_spec.json` (fitted
constants), `carry_log.py` (debug-core logs), `carry_render.py` + `fb1_e2e.py` (end-to-end).
- Draws, in game ticks counted from the first shaking frame R (one tick a frame in the field; the battle load packs a few
  ticks into some frames). Every tick: [shake block] [scripts / effects / speech] [coin if due] [step].
  - Shake: 2 per printed shaking glyph while page 1 prints (the growth is in the spec), 38 while it is held, 38 for 4 more
    ticks after the A that closes it (A1), then 0.
  - Speech blips (`rand_int(15)`, one per printed glyph): page 1 from R, page 2 from A1, `MSG_CH8_0083` from A2. All fixed
    *if the page prints by itself* (see the mashing note below).
  - Arena lightning: one `rand(359)` every 5 ticks (phase P5) and bolt + `RandInt(7)` + bolt every 30 (phase P30), until
    TM - 46 ticks.
  - Battle start: Bowser's `RandInt(100)` and 2 bolts at TM - 43, then bolts at TM - 38, TM - 8 and TM - 3.
  - The status-bar coin (`rand_int(100)`) on its 24 / 48-tick schedule, simulated from the seed.
  - The battle loads on a 3-tick grid: TM - A3 is 109, 110 or 111 ticks. TM is 2 ticks more than the menu's frame
    number, because the load packs 2 extra ticks into its frames.
- The page has to know:
  - the seed (from the read);
  - P5, P30 and the next coin tick, from the read's own gaps between shake blocks (`phases_from_gaps`). A bolt adds 1, a
    pair 3, the coin 1. About 30 held frames include a pair, so the phases come out unique; with fewer frames, carry the
    6 P30 candidates and let the first coin shine choose;
  - A1, A2, A3: the A presses that close page 1, page 2 and 0083. They show as the box closing, or on the input display;
  - the menu frame, which picks one of the 3 load lengths.
- **Checks:**
  - **13 of 13** debug-core logs reproduce gRandSeed before the menu frame and the next coin tick exactly. The model was
    fitted on 3 of them. The 13 runs cover 4 seeds, A3 shifted over 9 frames (all 3 load lengths) and A1 / A2 delays of
    5-40 frames.
  - End to end: seed 0badc0de, A 35 / 12 / 6 frames after each page is ready. Rendered frames 66-98 of page 1 went
    through the synthetic 1280x720 capture and `shake_read` (19 glyphs, 1254 absolute bits), then `shake_search2`
    (one seed 86b47fc0, ~29 s), then `phases_from_gaps` (one candidate: P5 4, P30 4, coin at tick 82), then the carry.
    Result: **ef2c1a60 = the emulator's gRandSeed before the first menu frame** (next coin +6).
- **Mashing and B held (the runner's normal play): solved.** `quickprint.py` ports the printer from `msg.c`: the PRINTING,
  WAITING and SCROLLING states and `msg_copy_to_print_buffer` (12 glyphs a tick once print-quickly is on, 6 with A held,
  pauses end a chunk, B held advances a waiting page and keeps print-quickly on, an A or B during a scroll speeds it up to
  12 px a tick). The shaking line stays drawn while it has scrolled less than 15 px: 3 ticks after the advance at 6 px a
  tick, 2 at 12. `carry_fb1.py check --sim` uses the run's presses and is exact on **24 of 24** debug-core runs: 13 with
  one A per finished page, A every 2, 3, 4, 5 and 7 ticks, and **B held from tick 0, 3, 9, 25 and 60 through every box**.
- **The printing is read from the capture (no input display needed):** `print_watch.py`.
  - Ink: the dark pixels in the bubble on each frame; a frame shows the previous tick's printing.
  - Fast printing: more than 2.5 glyphs of new ink in one tick.
  - An advance: the ink dropping while the bubble stays (2 ticks after the advance), or the bubble closing (1 tick).
  - Inputs: an advance followed by fast printing is B held, otherwise an A press.
  - Scroll speed: whether the scroll after an advance ran quickly (an A pressed mid-scroll) comes from the text's measured
    upward offset per frame (`scroll_seen`: 18 capture px a tick = plain, 36 = quick).
  - `--recon` (the presses rebuilt from the simulator's printing) is exact on the 24 runs.
  - `pw_check.py` on rendered captures: the printing rebuilt from the capture equals the true one, tick for tick, for
    B held (seed 5eed0b0b) and A every 3 ticks (seed 7a7a7a7a).
- **End to end with B held or mashing:** `fb1_e2e_cap.py`. The page reads 4-5 frames: B held shows 4 static full frames
  (3-6) before the line scrolls away; the scrolling frames are unreadable.
  - B held: the read gives one seed, acf49b59 (frames 3-6). A every 3 ticks: one seed, e670ecfc (frames 3-7). Both
    were searched with gap range 1..20, because speech blips fall inside the read frames.
  - The lightning phases come out unique (P5 4, P30 4). The next coin tick does not (no coin draw inside 4 frames):
    **44-45 candidates, 30-31 distinct menu states, and the emulator's seed before the menu is among them in both runs**
    (b3a6f9fe, 352d5dd7).
  - The status-bar coin in battle settles it: its icon restarts its spin on each draw, so the next coin tick is visible at
    the first menu. That leaves 1-2 states, and the first shine picks one. A longer read, by holding the page, removes it
    altogether.
- **On screen** (1280x720, picture at x 310, 3 px per game px): page 1's shaking line "おおお...っ!" is the bubble's top
  line, about x 482-1100, y 60-95 (game x 57-262, y 20-31), 19 glyphs. Lines 2-3 do not shake.

**Jr. Troopa (`MSG_CH8_005A`, kpa_83), B held through the text: carried exactly on the normal core.**
- The debug core crawls in kpa_83 / kpa_53, so `nc_log.py` logs on the normal core. Per frame it records:
  - the LCG advances (seed before / after);
  - the status-bar coin draws, from the coin's HUD element leaving the `HES_StatusCoin` RandomRestart op (0x80108780);
  - the main-loop ticks, from the counter at 0x80156390 (+1 per step; it resets once during the battle load);
  - the buttons, the message state and the battle state.
- With B held, every box prints quickly and advances by itself, so the scene from the read to the battle is fixed. The
  draws other than the coin are identical frame for frame over 16 runs: 10 seeds, and 6 pre-read A cadences that move the
  coin's phase.
- `carry_nc.py` (`jr_spec.json`):
  - The field part runs from the read frame R to the game-mode change G (R + 242).
  - The battle part (the load, where some frames run 0-2 ticks) is anchored on the menu frame M. M - G is 68-70 frames
    (the load's grid), read from the capture.
  - The coin is simulated on its 24 / 48-tick schedule.
  - **Exact on 16 of 16 runs** (fitted on 3), for both the seed before the menu frame and the next coin tick.
- **End to end from the capture (B held): done.** `jr_e2e_cap.py` (seed 4a4a4a4a and 13572468, synthetic 1280x720 captures).
  - What is on screen: page 1 ("うおおお...っ!!") prints rising and is full for ~2 frames; page 2 ("マリオっ 見つけたゼーーーーーっっっ",
    17 shaking glyphs, capture x 490-1040, y 68-106) shows glyphs 0-8 (+ the next ones fading in) in frame 6, all 17 in
    frame 7 only, and from frame 8 the closing bubble fades it and clips glyphs from the left (16 in frame 8, 14 in 9...).
    A clipped glyph is not drawn at all (no draws), so each frame draws a contiguous glyph range.
  - Frame numbering: capture frame k shows the shake block drawn at the end of emulator frame k - 1 (the block in frame 7
    ends exactly at the seed after emulator frame 6). R = frame 0 = the frame 005A starts printing.
  - Too short for `shake_read.py`'s relative bits, so `layout_read.py` reads absolute bits against a learnt layout: the
    glyph boxes and the reference frame's bits from a long hold of the same page (`shake_read.py` over 81 held frames of
    a render that waits on page 2: `PREMASH=1 MSGID=13005A carry_render.py states/sm_kpa83.st c:150:40 ...`, frames
    70-150). A glyph counts as drawn when its patch matches (zero-mean NCC >= 0.8, so the fade does not matter).
  - `shake_search2` now takes `F j k0 n` (frame j draws glyphs k0..k0+n-1). Only the first glyph of a range has to be
    right: glyphs missed at the end of a range fall into the gap, so frame 6 is read as 0-8 even if 9-11 are drawn.
  - Frames 6-8 give 84 absolute bits -> **one seed** (gap range 1..40, ~25 s on 4 cores). Its blocks + gaps carry it to
    the seed before emulator frame 8 = the emulator's, then `carry_nc.carry` for every next-coin tick in [8, 56).
  - The battle load packs ticks into frames differently per core: with glide64 (as in the renders) the menu comes one
    frame later than without video (M - G 69-71 instead of 68-70), same ticks and seeds. So there are two templates:
    `jr_spec.json` (no video, 17/17 own logs) and `jr_spec_v.json` (glide64, `jrV_*` logs, exact on 16 of 16, fitted on
    3). The console's packing is unknown, so both are carried.
  - Result, both seeds: 46-51 menu states, 5-7 distinct seeds; **the emulator's seed before the menu and next coin (+2)
    are among them** (true coin tick 27 with the glide64 template). Knowing the next coin tick at the menu (the battle
    coin's spin restart) leaves 1-3 states; the first shine picks.
  - `carry_render.py` has `COINLOG=1` (the coin draws, for the truth).
- Not done for Jr.: the A-mash variant (`quickprint.py` covers the printer; the template would need re-anchoring on the
  advances).
- **Jr.'s mid-fight line `MSG_CH8_005E` (B held): the carry is exact, the read is not practical.**
  - Where: `EVS_TakeTurn` runs `EVS_Transform_Flying` at the start of his turn once his HP is below 65 % of 60; page 1
    ("クソーーーッ!!! / つぎは これで しょうぶだーーーーっ!!", PrintRising) does not shake, page 2 ("スーパーパワーアーーーップ!!") has
    15 shaking glyphs.
  - `jr5e_log.py`: from the first menu of the B-held route (`states/jr_menu1.st`, made by the script), DIAGNOSTIC SETUP
    Jr.'s HP written to 38 (this state's Mario does 0 damage); Mario Jumps, Bombette attacks, then B held through the boxes;
    logged from R (005E printing) to Mario's next menu.
  - The draws other than the coin are fixed frame by frame, except Jr.'s attack: the evt `RandInt(100)` is the first draw
    of frame R + 90; < 50 Swoop (menu at R + 193), else Spike Dive (R + 203). In battle the status-bar coin is the first draw
    of its frame (it matters on R + 12, inside the closing text). No load, so the glide64 core gives the same frames.
  - `carry_5e.py` (`j5_spec.json`, fitted on 2 runs) simulates the RandInt, so the branch and the menu frame come out of the
    seed: **exact on 20 of 20** (12 seeds / coin phases, 4 with A pressed during his attack, 4 on glide64).
  - The read: with B held page 2 is on screen only while its bubble fades out (renders: 1 blank frame, then ~3 faded
    frames over a panning battle camera, the start of the line clipped). With `layout_read.py MOVE=60` (a common offset per
    frame) the first faded frame gives 13 glyphs on the 0/1 grid, but the 52 seeds they allow (glyphs clipped or drawn)
    are none on the emulator's trajectory, and the next frames are too faint (NCC 0.5), so no seed comes out. A read of 005E needs page 2 held
    for a few frames; that moves the timeline after it, so the template would then be anchored on the page-2 advance.
  - The renders show the battle bubble ~9 frames after the printer state in the log (the opening animation); in kpa_83
    the lag was 1. Not explained.
- Two cores disagree on the load: the normal and debug cores put one battle-load tick a frame apart (the same seeds
  before and after), and so do the normal core with and without video. The console's frame grid is the reference, so
  the page should take M from the capture.

**Duplighosts (`MSG_CH8_002B`, kpa_53), B held through the text: carried exactly, end to end from the capture.**
- Logs: `TEXTB=1 [IDLE53=N] nc_log.py states/sm_kpa53m.st kpa53 13002B 0 OUT SEED HITW` (B held while a box is up, B taps for
  the hammer; IDLE53 = idle frames in the room first, which moves the sparkle phase). 002B, 002C, 002D, then battle 0x2402.
  `nc_log.py` now also logs gOverrideFlags (`ov`, 0x8009A630) and can grab frames (`GRAB=DIR:N` with glide64).
- **The "torches" are the Heart Block's sparkle.** kpa_53 has a Heart Block (`entity.c`, -415, 60, -75);
  `entity_HeartBlockContent_anim_idle` calls `fx_stars_shimmer` (12 draws) every 50 frames, but its timer only runs while
  `gOverrideFlags == 0`, and `DisablePlayerInput` sets `GLOBAL_OVERRIDES_40`. That is why the period looked broken: the
  timer stops in the cutscenes. With B held it runs on frames [R + 21, H + 5) and [H + 41, G + 2) (one frame after the flag
  reads 0 in the log: the flag changes after the entity update in that frame; a sparkle at G + 1 confirms it). The phase
  is set by the room load and the time spent in the room before the read: TP = the timer frame of the first sparkle, 1-50.
  The same 12-every-50 in kpa_114 is that room's Heart Block.
- `carry_dup.py` (`dup_spec.json` no video, `dup_spec_v.json` glide64):
  - frames [0, H) from the read frame R; frames [H, G) from H = the third hammer swing's B tap (G = H + 150, the game-mode
    change); the battle load G .. M per M - G value (49-52 frames, read from the capture). Each load has M - G + 2 ticks and
    2 extra draws, but their split into frames depends on the grid and the core, and the glide64 core has two variants for
    51, so the spec keeps every variant per M - G and the carry tries each.
  - The frame where the tick counter resets counts one tick per draw (2 here); frames that end between a tick and its
    step draw (q < k: emulation jitter) are normalised in the fit.
  - The sparkle is placed by TP (after the coin on a shared frame); the coin on its 24 / 48-tick schedule.
  - **Exact:** no video 32 of 32 (fitted on 5: 27 held out), glide64 20 of 20 (fitted on 6: 14 held out). The runs cover
    H 40-65, IDLE53 0-131 (TP 2, 12, 22, 32, 42), all four load lengths, 28 seeds.
- **End to end** (`dup_e2e_cap.py`, glide64 run, seed 5a5a5a5a, H 47, IDLE53 70, synthetic capture):
  - On screen: 3 lines, 27 shaking glyphs (capture x 486-871, y 80-202). Capture frame 2 shows 26 glyphs, 3 all 27, 4 the
    bubble closing (it shrinks around the text and hides the start of each line), 5+ too faint/clipped to read.
  - Here the shake block is the first thing in its emulator frame (in Jr.'s scene it is the last), so the seed found is the
    seed before frame F0.
  - **The hidden glyphs are still drawn** (unlike Jr.'s page 2, whose clipped glyphs take no draws): `layout_read.py
    CLIP=draw`. `shake_search2` also takes `D j k,k,..` (an explicit glyph list per frame) for the other case.
  - Layout from a held page (`GRAB=rdupL:120 nc_log.py states/sm_kpa53m.st kpa53 13002B 90 ...`, frames 40-88, box
    450,76,900,212).
  - Frames 2-4: 154 constraints -> **one seed** = the emulator's seed before frame 2. Carried with every sparkle phase,
    next-coin tick and load variant of both templates: 96 menu states, 13 distinct seeds; **the emulator's seed before
    the menu and its next coin (+17) are among them**. Knowing the next coin tick at the menu leaves 1-5 states. The sparkle
    is also visible (stars around the Heart Block) when the block is on screen, which would fix TP.

### Files (`rngtool/shake_map/`)

| file | what |
|---|---|
| `msg_fx_scan.py ROM OUT [DECOMP]` | decode the JP archive, find every message with Shake / SizeJitter / Blur, count per page, where used |
| `build_list.py SCAN OUT` | -> `shake_messages.json` (+ context notes, who ends each page, frames for a seed) |
| `msg_probe.py OUT HOLD [SEED] [MSG] [PRESSES]` | debug core: per-frame draws of a held line (MSG substituted into tik_01's trigger) |
| `fs_probe.py OUT MODE` | debug core: First Strike banner draws (nok_13 Koopa) |
| `shake_render.py`, `fs_render.py` | glide64 renders + gRandSeed after each frame (truth) |
| `synth_capture.py IN OUT` | emulator frames -> synthetic 1280x720 capture |
| `shake_read.py DIR F0 F1 OUT BOX [PX THR R NS LAYOUT]` | layout-free reader: pieces -> glyphs (common motion), shifts -> absolute bits / constraints |
| `shake_search2.c` (`gcc -O3 -fopenmp`) | 2^32 search for N glyphs, absolute + relative constraints, per-frame gap range, per-frame drawn glyphs (`F j k0 n` range, `D j k,k,..` list) |
| `layout_read.py CAPDIR F0 F1 LAYOUT.json LAYOUTCAP LAYOUTREF` | short reads (1-4 frames) with absolute bits against a learnt layout; partial / clipped pages (`CLIP=draw`), moving boxes (`MOVE=N`) |
| `check_seed.py DIR F0 SEED` | found seed vs the render's gRandSeed trajectory |
| `verify_results.json` | the emulator measurements and search results above |
| `carry_log.py`, `carry_fb1.py` + `fb1_spec.json`, `carry_render.py`, `fb1_e2e.py`, `fb1_e2e_cap.py`, `quickprint.py`, `print_watch.py`, `carry_gen.py`, `sm_mkstate.py`, `nc_log.py`, `carry_nc.py` + `jr_spec.json` / `jr_spec_v.json`, `jr_e2e_cap.py`, `carry_dup.py` + `dup_spec.json` / `dup_spec_v.json`, `dup_e2e_cap.py`, `jr5e_log.py`, `carry_5e.py` + `j5_spec.json` | the carry to the first menu (section 7) |
| `build_boss.py` -> `boss_shake.json` | the per-boss table (before / during / after, pages, frames for a seed, contexts) |
| `layouts/read*.json`, `build_shake_data.py CAPROOT [ROM]`, `shk_fixture.py` | the learnt layouts (Final Bowser `readfbB`, Jr. `readjrL`, Duplighosts `readdupL`) -> `charge_live/shake_data.js` (regions, glyph boxes, templates, specs, message bytes) for ChargeTime's live reader (charge_live/README.md v275-v277); test fixtures `fixtures/shake_*.json.gz` |

Work dir as for `ff_map` (repo `*.py`, `harness.so`, `pm-jp.z64`, `states/ff_tik01.st`, `states/nok13_e0_laki2.st`), `M64P_DBG=1`
for the probes; renders need `DISPLAY`, `M64P_DATA=/usr/share/games/mupen64plus`, `M64P_GFX=...glide64mk2.so`.

## Defeat / Star Point bursts as seed reads

**Question (runner):** when an enemy is defeated a bunch of Star Points fly out of it. Can that pin the seed?
**Answer:** each star is 3 draws in a fixed order (side, angle, speed), one star a frame, so the burst is a clean, fully
modellable stretch of the one LCG stream. On screen the angle and speed only show through the star's sideways speed (well) and
its depth (poorly): about **6 readable bits per star** when it is on its own. A real burst is a clump (14-50 stars), and a
whole-picture match of a 14-star Duplighost burst brings 2^32 seeds down to **~3,800** (true seed ranked first, by a slim
margin), not to one. **So one burst pins the seed only together with a seed window** (a seed known to within ~10^5 steps,
e.g. an earlier lock). It is not worth building as a standalone read. Its only real use would be a mid-fight re-lock in the
Duplighost fight. Files: `rngtool/defeat_burst/`.

### 1. What a defeat draws (decomp, same code in JP)

`EVS_Enemy_Death` (`standard_events.c`; the bosses call the same API themselves) spins the actor for 24 frames, then
`PlayEffect(EFFECT_BIG_SMOKE_PUFF)` + `DropStarPoints` + a 12-frame tilt.

- **Smoke puff:** `big_smoke_puff.c` uses `effect_rand_int` (its own effect PRNG, not `gRandSeed`), so it gives **no seed
  information**. The death spin and tilt draw nothing.
- **How many stars** (`DropStarPoints`, `1A5830.c`): `n = floor(((Le - Lm) * 0.5 * mult + 50) / 100)`. `Le` is the enemy's
  blueprint level, `Lm` is Mario's level, and `mult` is 100 / 100 / 110 / 130 for 1 / 2 / 3 / 4+ enemies at the battle's
  start (`initialEnemyCount`). There are **no stars if `Le < Lm` or Mario is level 27+**. Each star is
  `make_item_entity_delayed(ITEM_STAR_POINT, actor pos, TOSS_FADE1/3, delay i)`, so **star i starts on frame i**.
- **Per star, on its init frame** (`update_item_entity_physics`, battle camera yaw):
  1. `rand_int(10000) < 5000` picks the side, yaw +90 or yaw -90 (JP ra `80139760`). This is 1 bit, and the screen shows it as
     right or left.
  2. `rand_int(60) - 30` sets the angle offset, ±30 deg around that side (ra `801397d4` / `80139774` by side).
  3. `rand_int(2000) / 1000 + 1.5` sets the horizontal speed, 1.5-3.5 units a frame (ra `80139988`).

  Then `vy = 15`, gravity 1.6, a life of 17 frames (20 if the actor was upside down), and the star fades out. The height, the
  timing and the life are fixed. Only the 3 draws above vary.
- **Raw entropy:** 1 + log2 61 + log2 2001 ≈ 17.9 bits a star. What the screen shows of it: `vx = v·cos δ` sideways (1.76
  px/unit in a 640x480 capture) and `vz = v·sin δ` only as a 0.19 px/unit vertical shift with depth. Angle and speed are
  mixed into those two numbers.
- **Other defeat randomness:** world drops after the battle (`spawn_drops`, `enemy_ai.c`: `rand_int(100)` per drop chance /
  count; the positions are fixed angles, not random) give a few bits as counts and only for ordinary enemies. Battle coins
  (`player_events.c`) and Star Pieces tossed with a given angle draw nothing. The **Star Point counter / level-up** (`level_up.c`)
  draws nothing either. The only HUD randomness is the coin shine (`HES_StatusCoin`, ra `80146d54`, every 24 frames), which is
  already modelled.

Star counts at Mario level 1 (the level in every route state here, `PlayerData+9`; recompute with the runner's real level):

| Fight | enemy level | enemies | stars per defeat | Burst reach |
|---|---|---|---|---|
| Duplighosts (kpa_53, battle 2402) | 23 | 4 (x1.3) | 14 each | mid-fight (any ghost but the last) |
| Blooper (tik) | 44 | 1 | 22 | battle end |
| Jr. Troopa (last) | 74 | 1 | 37 | battle end |
| Hallway Bowser | 100 | 1 | 50 | battle end |
| Final Bowser 1 / 2 | - | - | none: no `DropStarPoints` (phase 1 ends in the cutscene) | - |

### 2. Emulator (debug core, `deflog.py`; Duplighost fight `boss_2402_dchg_menu.st`, DIAGNOSTIC: seed, all ghosts HP 1, Jump)

The log is exactly as the decomp says. The Jump's hit stars draw 8 x `rand_int(359)` (ra `e00861ec`) on frame 78. Then frames
143-156 each draw, in order, `rand(10000)`, `rand(60)`, `rand(2000)` for one star, then the per-frame `rand_int(1)` (ra
`800269ac`). The coin shine's `rand(100)` comes before the star on frame 156. That is **14 stars = 14 frames x 4 LCG steps**
(+1 for the coin), with nothing else in between. After the burst only the per-frame draw and the coin run until the enemy
turn. So **a burst seed carries forward exactly**, like any other lock.

**Renders** (`defrender.py`, normal core + glide64, 640x480 = 2x game pixels; frame k is saved after step k):
- **One star** (DIAGNOSTIC Mario level 22, so n = 1), 12 seeds. The star's yellow core, separated from a background made of
  the other seeds' median, fits the decomp physics (1-frame display lag) with an affine-plus-quadratic projection to
  **rms 0.8 px x, 0.7 px y** (`fit1.py`, `fit2.py`).
- What that means for one isolated star tracked for about 12 frames: the side is exact, `|vx|` comes to about ±0.05 (range
  1.3-3.5), and `vz` only to about ±0.4 (range ±1.75). That is **~6 bits a star**.
- A 1280x720 console capture shows the game at 3x (960x720), 1.5x finer than this capture, but with blur and compression. Expect
  about the same.
- **The camera pans when Mario's turn ends** (from about frame 158 here). This cuts the usable track to about 12 frames
  (0.4 s) for the first stars.
- **14-star burst** (seed 5eed1234, background from the same inputs at level 27 = no stars, `mask14.py`):
  - The true seed's 78 predicted star centres (frames 146-157, star age >= 2) land on star pixels 77 times.
  - `solve14.c` searched all 2^32 seeds: each predicted centre must be on a star pixel (<= 2 misses), and each star pixel must
    be within 12 px of a predicted star (<= 45 unexplained). **3,809 seeds pass** (5.7 min, 4 threads).
  - `rank.py` scores them by distance in both directions: the **true seed ranks 1st, 10.12 vs 10.27 for the 2nd**. That margin is
    too thin to trust from a real capture.
  - The clump is the problem. Each star's side is clear, but at 16-20 px a star with 12-25 others in the same 100 px, which star
    is which and its exact speed are mostly lost.
  - About 20 bits survive. 3,809 / 2^32 ≈ 9e-7, so a window of 10^5 steps leaves ~0.09 false seeds. **The burst re-locks
    uniquely inside a known window.**

### 3. Where it would help in the route

- **Battle-end defeats** (Blooper, Jr. Troopa, Hallway Bowser, the last Duplighost) are followed by the victory, the field and
  free movement. That is not frame-exact, so there is **no fixed path from the burst to the next point that matters**. The next
  fight is already read by its own text shake / Charge. **Not useful.**
- **Mid-fight defeats** carry exactly (section 2). In the route that means only the Duplighost fight's non-last ghosts:
  - each gives 14 stars at Mario level 1;
  - ghosts that die together run their death scripts in parallel, so several fountains spawn one star each per frame;
  - the fight already has the fake-Peach shake before it and the Charge reads in it.

  The burst would only help **after a lost carry, with a window**.
- **Mario's level:** a higher level means fewer stars (Duplighosts give none from level 23). Every star count above assumes
  level 1.

**Recommendation:** don't build it now. Text shakes (2 bits a glyph a frame, an exact seed from 1-3 frames) and Charge reads
are strictly better wherever they exist. If a Duplighost-fight re-lock is ever needed, the workable form is a windowed check:
predict the burst for each seed in the window and match it to the picture with `solve14`'s two-way test. A standalone
2^32 burst read would need a per-star template tracker and the frames after the camera pan, and would still be marginal for
14 stars.

| File (`rngtool/defeat_burst/`) | What |
|---|---|
| `deflog.py STATE SEED OUT.json [LVL]` | debug core: every `rand_int` per frame through a defeat (DIAGNOSTIC seed, enemies HP 1) |
| `defrender.py STATE SEED OUTDIR F0 F1` (env `LVL`) | normal core + glide64 renders of the same inputs, seeds per frame |
| `fit1.py`, `fit2.py` | single-star tracks vs the decomp physics; projection fit and residuals |
| `mask14.py [DIL] [core]` | 14-star masks, `coef.h`, `pts.h`, the true seed's hit count |
| `solve14.c` (`gcc -O2 -fopenmp -lm`), `rank.py CANDS` | 2^32 search for a burst, ranking of the survivors |
