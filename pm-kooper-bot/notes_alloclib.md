# alloclib: predicting general-heap traffic from player actions

Goal: given a start state (heap, live effects, Mario/partner/camera snapshot) and a list of player actions,
predict every general-heap call (0x802FB800) step by step, without an emulator trace, and hand it to the exact
allocator (heapsim) to get the heap layout over time.  Before this, only omo_11 (Mario, Goompa, a few effects;
apglib) and captured per-room templates for the kmr_03 hammer leak existed.

Everything is in `pm-kooper-bot/alloclib_*.py`; data in `data/alloclib/`.  The decomp (pmret/papermario) was read as
data only (`python3 -I`, sparse clone in the scratchpad).

## Files

| file | role |
|---|---|
| `alloclib_effects.py` | builds `effects.json`: all 135 effect types: ROM gfx size, instance 0x14, data mallocs (count expression, struct, struct size), count adjustments (`arg5++`), removal code, use of rand, world spawners (grep) |
| `alloclib_engine.py` | exact effects.c bookkeeping on heapsim: 96 instance slots, 15 shared gfx slots, LOADED/CAN_FREE, freeDelay 3, removal after N updates, per-step phases |
| `alloclib_mario.py` | `WMario`: apglib Mario plus camera-aware sticks, spin (incl. wall-hit timer), hammer, surface dust/landing rules, entity boxes (axis-aligned and rotated) as floors/walls |
| `alloclib_partner.py` | walking partners (Goombario, Kooper, Bombette, Goompa, Sushie, Goombaria) = the bit-exact Goompa follow model with each partner's collision size; flying partners spawn nothing |
| `alloclib_systems.py` | pause menu, unpause map reload, C-right partner popup, C-left; world freeze windows |
| `alloclib_abilities.py` | C-down abilities: per-partner templates (from kmr_03) replayed on the engine |
| `alloclib_rooms.py` | `rooms_rom.json`: 420 maps: asset-table sizes of shape/hit/bg, collider counts of each hit file (Yay0-decoded), area/map index (`a0_m2` = kmr_03) ; `reload_requests()` |
| `alloclib_ambient.py` | calibrates a start state's own periodic effects (entity sparkles, map scripts) from one idle capture |
| `alloclib_predict.py` | front end: `predict SCEN START`, `compare CAPTURE [-v]`, `batch` |
| `alloclib_scen.py` | scenario actions -> raw inputs (same expansion for emulator and predictor) |
| `alloclib_cap.py` | emulator capture of a scenario (heap calls, effect calls, per-step Mario/partner/camera); `--batch`, `--info` (start info incl. entities and live Evt blocks) |
| `alloclib_mkstate.py` | builds start states: any map/entry/partner from the omo_10 save |
| `alloclib_eval.py`, `alloclib_verify_fx.py` | evaluation of all captures; per-effect statistics vs the table |

Data: `effects.json`, `rooms_rom.json`, `systems.json` (room sprite lists), `abilities.json` (templates),
`rooms/*.coll.json` (collider dumps), `rooms/<state>.info.json`, `rooms/<state>.ambient.json`, `scen/*.json`
(all scenarios used), `verify_fx.json`, `eval_all.json` (per-scenario results), `captures.tar.gz` (all 191 emulator
captures; `alloclib_predict.py compare` reruns any of them).

## What is modelled

### 1. Effects (alloclib_effects / alloclib_engine)
* Heap per effect: `load_effect` -> graphics malloc (ROM gfx end-start) if that type is not loaded; instance 0x14;
  data `numParts * sizeof(struct)` (count expressions parsed from each effect's `_main`, with `++`/`+1` fixes).
  Each type loads its own gfx copy even when it shares a gfx file (walking_dust, landing_dust, smoke_impact: 0x3270 each).
* Lifetime: counted in updates; created before update_effects -> removal at s+U-1; created in update_entities ->
  s+U.  Graphics freed at (last update with an instance of the type) + 4.
* Verified in the emulator over 191 captures (`verify_fx.json`); all gfx sizes match the ROM table:

| effect | n | data | parts | life (steps) | gfx free after last removal |
|---|---|---|---|---|---|
| walking_dust (7) | 2291 | 0x78 | 1 | 14 (all) | +4 |
| landing_dust (6) | 147 | 0xCC | 3 | 14 | +4 (3 cases +42 = across a pause) |
| smoke_impact (29) | 89 | 0x16C | 7 (hammer miss) | 12 | +4 |
| stars_shimmer (34) | 397 | 0xDC | 5 | 21 (2 cases 59 = across a pause) | +4 |
| damage_stars (24, Kooper) | 4 | 0x90 | 3 | 24 | +4 |
| explosion (25, Bombette) | 4 | 0xB4 | 3 | 60 | +4 |
| smoke_ring (23) | 4 | 0x1DC | 7 | 16 | +4 |
| confetti (68) | 4 | 0x2A4 | 13 | 50 | +4 |

  The other 127 types have table entries (sizes, counts, removal code, rand use, spawners) but are not verified.
  45 types draw random numbers in main/update (their part count or lifetime may depend on the RNG).

### 2. Partners
* Walking partners: partners.c follow state machine (apglib Goompa model, bit-exact on omo_11) with the partner's
  collision size; dust on every 5th run-mode follow frame (shared npc dust counter), landing dust after follow hops.
  Exact in fixed-camera rooms: Goombario, Kooper (kmr_04, mac_02), Bombette, Goompa (mac_02), all scenarios
  except where Mario's model fails (below).  Sushie was only tested in kmr_03 (rotating camera).
* Flying partners (Parakarry, Watt, Lakilester, Bow): no heap use while following (exact everywhere); Watt keeps
  one permanent static_status effect (6 parts, 0x150) that is part of the start state.
* Abilities: see 4.

### 3. Mario
* Walk/run dust (counter, every 5th RUN frame), spin dust (moving spin, every 3rd frame), spin end (PA_SPINNING is
  cleared when the spin ends; the spin also ends after 10 frames pushing against a wall), landing dust when
  LandedTimeInAir >= 10, hammer: at s+2 an Evt 0x168 (shake camera, freed 5 steps later) and smoke_impact (miss 7
  parts / hit 4 parts, 13 updates; hit/miss is an explicit scenario flag).
* Entity boxes (blocks, signs...) as floors and walls, including rotated ones (test_ray_entities' inverse
  transform), from the start state's entity list.
* Collision-dependent parts are explicit: the floor is the flat start floor plus entity tops; collider slopes,
  steps (STEP_UP) and other surfaces are NOT modelled.

### 4. Systems
* Pause (verified on kmr_03, kmr_04, mac_02, 9 partners, open steps 5/10/47, durations 36/41/61):
  mode change s+5; pause init at s+5+d (d = 2 if s even else 4: framebuffer parity); collider backups
  8*numColliders and 8*numZones (from the ROM hit file); sprite temps (Mario 6, the 8 menu partners, the current
  partner's portrait twice, 7 more; none of the partner ones with Goompa); 0x400 text buffers per frame; at c+2:
  Mario temps, free of the aux HUD cache (not a heap block), map reload (shape, hit with its decompressed copy, the
  two backups freed, bg, all sizes from the ROM asset table), current partner/follower raster, the room's sprite list
  (calibrated once per room, deduplicated against the partner's).  Scripts/entities resume at c+14-d, effects and
  Mario run until i-1 and again from c+2.
* C-right partner popup: 0xC + 6 entries 0x54, text buffers, frees at c+16/c+17; scripts frozen c-s+14 steps,
  effects c-s+12.  Goompa: no menu (the closing B becomes a hammer swing).  C-left with no items: nothing.
* Room loads: `rooms_rom.json` gives every map's shape/hit/bg compressed and decompressed sizes and collider counts;
  the unpause reload order is verified; battle end runs the same reload (not captured).
* NULL behaviour: none of the menu/reload requests is checked (asset DMA to address 0, backup writes to 0); the
  effect gfx malloc ASSERTs; see also hammer_predict.py's FAILURE table.
* Abilities: per-partner templates from one kmr_03 capture each (C-down, A x3, C-down), with the partner's follow
  Evt located through the state's live Evt list (ptrNextLine in the partner overlay) and effects replayed through
  the engine.  Cross-room results below.

### 5. Front end
`alloclib_predict.py predict SCEN.json START.json` -> event list + heap op list + final heap;
`compare CAPTURE.json [-v]` predicts the capture's scenario from its start and compares per step (op lists equal)
and per layout (heapsim layout after every step).  Start = `alloclib_cap.py --info` output or a capture.
Uses: the scenario's actions, the start's static info, the room's collider dump, the state's ambient table (one
idle calibration capture per state), the room sprite list (one pause capture per room) and the ability templates.

## Exactness

171 scenario captures (plus the 254-step t1 scenario, exact) in kmr_03 (rotating camera), kmr_04 and mac_02,
with 9 partners: **143 fully exact** (every heap call in its step), **170 with an exact final layout**;
31672 / 32118 steps with exact op lists, 30909 / 32118 with exact layouts.  Cells: E = fully exact,
L<n> = first per-step difference at step n but final layout exact, x<n> = final layout wrong.

| room | scenario | p1 | p2 | p3 | p4 | p5 | p6 | p7 | p8 | p9 |
|---|---|---|---|---|---|---|---|---|---|---|
| kmr03 | ability (in-sample: templates come from these) | E | E | E | E | E | E | E | E | E |
| kmr03 | hammer | E | E | E | E | E | E | E | E | E |
| kmr03 | jumprun | E | L50 | L50 | E | E | E | L56 | E | E |
| kmr03 | jumps | L50 | L50 | L50 | L50 | L50 | L50 | L50 | L50 | L50 |
| kmr03 | mix |  | E |  | E |  |  |  |  |  |
| kmr03 | runstop | E | E | E | E | E | E | L81 | E | E |
| kmr03 | spin | E | E | E | E | E | E | L76 | E | E |
| kmr03 | sys:cleft | E | E | E | E | E | E | E | E | E |
| kmr03 | sys:cright | E | E | E | E | E | E | E | E | E |
| kmr03 | sys:pause | E | L18 | L18 | E | E | E | E | E | E |
| kmr03 | sys:pause2 |  |  | E |  |  |  |  |  |  |
| kmr03 | zigzag | L33 | L33 | L33 | E | L33 | E | L33 | E | E |
| kmr04 | ability | x186 | L40 |  | E |  | E |  |  | E |
| kmr04 | hammer | E | E |  | E |  | E |  |  | E |
| kmr04 | jumprun | E | E |  | E |  | E |  |  | E |
| kmr04 | jumps | E | E |  | E |  | E |  |  | E |
| kmr04 | mix | E |  |  | E |  |  |  |  | L57 |
| kmr04 | runstop | E | E |  | E |  | E |  |  | E |
| kmr04 | spin | E | E |  | E |  | E |  |  | E |
| kmr04 | sys:cright | E | E |  | E |  | E |  |  | E |
| kmr04 | sys:pause | E |  |  |  |  |  |  |  | E |
| kmr04 | sys:pause2 |  | E |  |  |  |  |  |  |  |
| kmr04 | zigzag | E | E |  | E |  | E |  |  | E |
| mac02 | ability | E |  | E |  | E |  |  | E |  |
| mac02 | hammer | E |  | E |  | E |  |  |  |  |
| mac02 | jumprun | E |  | E |  | E |  |  |  |  |
| mac02 | jumps | E |  | E |  | E |  |  |  |  |
| mac02 | mix | L57 |  |  |  | E |  |  | E |  |
| mac02 | runstop | E |  | E |  | E |  |  |  |  |
| mac02 | spin | E |  | E |  | E |  |  |  |  |
| mac02 | sys:cright | E |  | E |  | E |  |  | E |  |
| mac02 | sys:pause |  |  | E |  |  |  |  |  |  |
| mac02 | sys:pause2 |  |  |  |  | E |  |  |  |  |
| mac02 | zigzag | L35 |  | L35 |  | L35 |  |  |  |  |

Partners: 1 Goombario, 2 Kooper, 3 Bombette, 4 Parakarry, 5 Goompa, 6 Watt, 7 Sushie, 8 Lakilester, 9 Bow.
Scenarios (`scen/move1.json`, `batch2.json`, `batch3.json`): runstop, jumps (standing/moving), hammer (misses),
spin / moving spins, zigzag walk, jump+run, pause, C-right/C-left menus, ability (C-down, A x3, C-down), mix
(walk, hammer, pause, walk, jump, C-right menu, walk back).

Why the non-exact cells differ:
* kmr03 jumps L50, jumprun L50/L56: kmr_03's camera turns while Mario moves (yaw 310-327); the quantised stick then
  points slightly away from the requested world yaw, and Mario's z drifts ~1 unit from the model.  At step 50 he lands
  on the edge of a rotated block (rot 43) in the real game but not in the model.  Walking-partner dust in kmr03
  (zigzag L33, runstop/spin L76-81 with Sushie) shifts by one step for the same reason.  The camera is not modelled.
* mac02 zigzag L35: Mario steps up a 10-unit collider step (STEP_UP); collider floors and steps are not modelled.
* sys:pause L18 (p2, p3), mix L57: the 0x400 text buffers of the pause menu sometimes fall one step later (a
  malloc in one step and its free in the next, or 2+1+2 instead of 3+1+0): frame-to-step jitter of the menu,
  layout-neutral after the step.
* kmr04 ability p1 x186: the Tattle message box closes after the 3rd A in kmr_04 but not in kmr_03 (room tattle
  text length); the template comes from kmr_03.  p2 L40: Kooper's shell path (and its dust) depends on the room.

## Not covered (gaps)

* Camera: rotating cameras (kmr_03 style) are not modelled; float-exact Mario/partner positions are only
  guaranteed with fixed cameras.  Collider floors, slopes, steps (STEP_UP), ladders, water, other surfaces
  (flowers, snow, clouds, hedges) and their effects are not modelled.
* Rooms with random or NPC-driven heap traffic: tik_23 (map scripts start 0x168 Evts at random times), nok_01
  (Koopa NPC landing dust from npc.c); their ambient tables cannot be calibrated as periodic.
* Abilities are templates for one action script, not models; Tattle length depends on the room's text; Kooper's
  shell and Parakarry/Lakilester carrying Mario depend on geometry.  Abilities in water/air, Sushie and Lakilester
  riding, Bow/Sushie imgfx, are not modelled.
* Mario: damage/knockback, items (C-left with items), shiver imgfx leak (see notes_hammer_predict.md: captured
  template only), hammer hits are an input flag rather than computed from targets.
* Message boxes other than the pause/popup text buffers; talking to NPCs; item pickups; entity/NPC spawns after
  the start; battles (start/end sizes predicted from the ROM reload path only, not captured).
* Effects: only 8 types verified in the emulator; lifetimes of RNG-dependent types; effects whose data size
  depends on arguments not seen in captures.
* Goombaria and Twink states were not made (not obtainable from the omo_10 save).

## Reproduce

```
cd /tmp/claude-0/pm/bot1 && M64P_DBG=1 M64P_R4300=0 PYTHONPATH=. python3 .../alloclib_mkstate.py OUT.st MAP ENTRY PARTNER
cd /tmp/claude-0/pm/bot1 && M64P_DBG=1 M64P_R4300=0 PYTHONPATH=. python3 .../alloclib_cap.py --batch SCENS.json OUTDIR
cd pm-kooper-bot && python3 alloclib_eval.py OUTDIR            # calibrates calib_* captures, compares the rest
python3 alloclib_systems.py PAUSE_CAPTURE.json                   # room sprite list for a new room
python3 alloclib_abilities.py build ABILITY_CAPTURE.json...      # ability templates
python3 alloclib_predict.py compare CAPTURE.json -v
```
The start states used (`/dev/shm/pmbot/alloclib/*.st`: kmr03_p1-9, kmr04_p1/2/4/6/9, mac02_p1/3/5/8, nok01_p1,
tik23_p1) were deleted after the runs; `alloclib_mkstate.py OUT.st kmr_03 ENTRY PARTNER` (warp from the omo_10 save
by patching the map/entry, then the partner fields) rebuilds equivalent ones; their start info (heap, effects,
Mario/partner, entities, Evts) is kept in `data/alloclib/rooms/<state>.info.json` and in every capture's `start`.
