# APG action library for omo_11 (Bombette search) -- notes

Status: library, model, planners and the emulator search are built and checked. Goompa and Mario are now modelled
exactly, so `apglib_plan.py` predicts the menu without the emulator (see "Goompa model"). Bombette (id 3) menu FOUND
and emulator-confirmed (`data/omo11/apglib_bombette_hit.json`), but its enabled[0] is 0, so it does not switch.

## Rebuilding the omo_11 states (the README's states are not in this container)

| Step | Script | Output (all in `/dev/shm/pmbot/apglib/`, ~16 MB each) |
|---|---|---|
| nok_14 exit patched to omo_10 entry 0, Goompa the only partner | `apglib_mkstate.py warp DIR` (from `states/nok14_start_goombario.st`) | `omo10_e0_goompa.st` |
| Save at the omo_10 save block (omo10_save.py's inputs) | `apglib_mkstate.py save DIR` | `flash/*.fla` |
| Power on, load the file (boot_load.py) | `apglib_mkstate.py boot DIR` | `omo10_saveload.st` (frame 605, like the README) |
| Idle 210 -> omo_10 west exit -> route2 -> route3 (Shy Guy dodge) | `apglib_route.sh DIR` (DELAY=200 env for route3) | `e1.st`, `h.st`, `stages/u_top22.st`, `stages/o_under_block.st`, `ub.st` |
| Two hammer swings on block 22 | `apglib_mkbase.py stages/u_top22.st DIR [WAIT]` | `ah22.st`, `ub.st` |

- `apglib_route3.py` runs `omo11_route3.py` unchanged; it only skips `omo11_routelib`'s import-time load of the
  missing `states/omo11_e1_from_omo10.st`.
- Replaying `data/omo11/goombario_inputs.json` from the rebuilt `omo10_saveload.st` does NOT reproduce the old run:
  Mario is caught by the Shy Guy at step ~1300 (battle). Up to there the route is the same; the Shy Guy's wander
  differs (RNG/save-file differences). So the route was redone adaptively: route3 found a departure after 200
  steps (the old run left after 80; departure 180 missed platform 60).
- The rebuilt state is very close to the old one: after the two swings at `u_top22`, the general heap matches
  `heaplog_goombario.json`'s `start_nodes` in 251 of 256 nodes; the 5 differences are stale entry ids and one
  0x1290 block (the Super Block sparkle graphics) that the old state still had for one more step.
- The Super Block sparkle runs on a 100-frame (50-step) cycle, so its phase depends on when Mario arrives. Waiting
  47 steps before the swings (`apglib_mkbase.py ... 47`) puts it at the Goombario capture's phase (sparkle at
  step 26 of the walk). Even then the Goombario inputs give menu 0x80319060 (junk id), not Goombario: walking
  dust timing differs by a step and Goompa's own dust comes at different times (his position/phase is part of
  the state).

## Measured rules (the action library)

From heap captures (`apglib_lib.py` -> `data/omo11/apglib_actions.json` (under the block),
`apglib_actions_offblock.json` (jumps at (-165,-112)), `apglib_actions_wall.json` (swings at the back wall)).
Steps are 2 frames. "fx N" = effect instance (malloc 0x14 -> 0x20 block, caller 0x80059FC8) with N parts.

| Action | Heap events (relative step) | Lifetime |
|---|---|---|
| Walk / jog at full stick | walking dust: instance + 0x78 data (fx1) at +0, +5, +10, ... while moving | 14 steps |
| Walk at stick 30-50 | nothing | |
| Goompa following | his own walking dust (fx1), and landing dust (fx3, 0xCC) when he lands after a jump; timing depends on his position (not modelled, captured live) | 14 |
| Short hop (A 1-3 steps) | nothing | |
| Full jump (A 5), neutral landing, not under the block | landing dust 0xCC (fx3) at +13 | 14 |
| Hammer in the air | 0x168 (caller 0x8002ACE0) + swing effect 0x16C (fx6) at +4 (+2 without turning) | 5 / 12 |
| Hammer into the back wall (z -137) | 0x168 + effect with 0xD0 data (3 parts) at +4 | 5 / 12 |
| Super Block sparkle (idle block) | 0x1290 graphics + instance + 0xDC data (fx5), every 50 steps | 21 |
| Effect graphics | first instance of a type loads a buffer (0x3270 for dust/landing/hammer, 0x1290 sparkle, 0x1230 star, caller 0x8005A320); freed 4 steps after the type's last instance goes (caller 0x80059B64) | |
| Jump into the Super Block (first A step = J) | J+9 0x168 (script), J+10 star graphics 0x1230 + star (0x38 data) + one 0x400 temp malloc/free, J+11 landing dust 0xCC, J+92 the menu (0x330) | star and 0x168 outlive the menu |
| 0x400 temp buffers (callers 0x8012B7B4, 0x8012B24C) | malloc+free in the same step; never move anything but overwrite the stale contents of their hole. Before the menu only the one at J+10 | |

Order inside one step: the hit star (+0x400 temp), graphics frees, other mallocs (hit script, sparkle, dust),
effect expiries.

## Tools

- `apglib.py`: recorder (debugger core, heap breakpoints, live heapsim with malloc return values), primitive
  actions (`wait, goto, walk, jog, hammer, hop, njump, mjump, rjump, spin`), finish (walk under, wait W, jump,
  read the menu).
- `apglib_model.py`: the rules above as code. `predict_from(Replayer(...).advance(J).snapshot(), J, J, sparkle)`
  replays the real captured events before the jump J, then models the jump, the expiries and the sparkle up to
  the menu malloc and returns the menu address, the allocation that last covered menu+0x108 and the offsets of
  stale 3-part instances (`fx3_offs`). `is_bombette()` = a 3-part instance exactly at menu+0x100.
- `apglib_baseinfo.py BASE.st OUT.json`: effects/graphics alive in a base state + sparkle phase (+ heap nodes);
  `data/omo11/apglib_ub_info.json`, `apglib_ah22_info.json`.
- `apglib_search.py BASE SEED N OUT.jsonl` (env MIX=default/wall/run/ah, INIT, WMAX, MAXA, VERIFY): random
  sequences in the emulator, walk under the block, stand WMAX steps (captured, so Goompa's late dust is real data),
  then predict every jump time J in that window (60 finishes per run). Every VERIFY-th run (and every hit) is
  replayed and really jumped to check the prediction.
- `apglib_plan.py`: the exact offline planner (Mario + Goompa models; see "Goompa model"). (It replaced the first,
  approximate version: no Goompa, goto dust timing estimated, 24/35 sequences right.)
- `apglib_verify.py BASE CAND.jsonl LINE [W]` or `--seq JSON W`: replay a candidate, compare model and real menu,
  `SELECT=1` presses down, A, A... and reports curPartner.
- `apglib_stats.py OUT.jsonl...`, `apglib_show.py CAPTURE.json` (event listing), `apglib_testpred.py`,
  `apglib_replay.py`, `apglib_baseline.py`, `apglib_check.py` (state checks).

Run (cwd /tmp/claude-0/pm/bot1, one emulator at a time):
`M64P_DATA=/usr/share/games/mupen64plus PYTHONPATH=. python3 /home/user/papermarioglitches/pm-kooper-bot/apglib_search.py /dev/shm/pmbot/apglib/ub.st 1 200 out.jsonl`

## Results

### Model accuracy (emulator checks)

- `apglib_testpred.py`: from the events before the jump, the model reproduces the real menu address and the
  owner of the id word exactly on the old Goombario capture (menu 0x80318C30, id word on the step-17 walking-dust
  instance) and on the rebuilt phase-aligned replay (menu 0x80319060, id word on the 0x400 temp buffer).
- Search verifications (real jump at a random W, compared with the prediction): 163 runs. With the final model,
  every one with a menu matched (77 of 79 in the later runs; the 2 others got no menu: game froze or no hit).
  The 6 mismatches in the first runs (s2/s3) were each traced to a missing rule (base-state effects, gfx-free
  order, sparkle on the hit step, star before gfx free, Goompa's dust after T) and re-predict correctly now.
- `apglib_plan.py` (pure model, no Goompa) is approximate: on 35 sequences it gave the same set of menu addresses
  over W as the emulator-backed prediction in 24. Its one "hit" (from ah22: njump 20, wait 35, njump 10, njump 20,
  goto (-165,-140), (-155,-100), (-125,-88), jump at once; predicted menu 0x80318C60 with the hit's own landing
  dust at +0x100) is wrong in the emulator: real arrival T=155 (model 136), menu predicted from the real capture
  0x80319FA0, and the real jump froze the game (junk icon, see below).

### Searches (all inputs only, no RAM writes; `/dev/shm/pmbot/apglib/s*.jsonl`)

| Run | Base | Mix | Runs | Jump times scored |
|---|---|---|---|---|
| s2-s4, s11 | ub.st | random (walk/jog/hammer/hop/jump/wait) | ~620 | ~37,000 |
| s5 | ub.st | wall | 16 | ~1,000 |
| s7, s8, s12 | ah22.st | walk east + landing/swing | ~100 | ~6,000 |
| s9 | ah22.st | grid: walk east 0-24, then rjump/njump/hammer | 225 | 13,500 |
| s10 | ah22.st | grid: walk east, run to the back wall, swing at once | 125 | 7,500 |
| s13 | ah22.st | grid realising the event-planner hit below | 72 (36 fell) | 2,200 |

- **No id 3.** Predicted menus are mostly 0x80319FA0, 0x80318BE0, 0x80318D60 (the starts of the big holes).
- Stale 3-part instances inside the menu footprint: almost always at +0 (the instance is the menu's first
  block); also -0x190, -0x10, +0x20, +0x30, +0x40, +0x90 (run-to-wall swings put them closest). Never +0x100.
- In these runs Goompa makes 3-part landing dust of his own (he hops after Mario stops); it is captured live.

### "One effect away" what-ifs (`apglib_whatif.py`, `apglib_whatif_batch.py`)

Insert one extra effect (landing dust 0xCC, wall swing 0xD0, or walking dust 0x78) at any step before or after
the jump, for every jump time, on real captures:
- old Goombario capture: no single extra landing dust or dust gives id 3 in this model (the README's heapplan
  result for steps 14/17/34 is not reproduced; this model orders same-step events as measured: creations before
  expiries, graphics frees before most creations).
- 59 run-to-wall captures (0xCC and 0xD0, every J) and 227 random ub captures (0xCC, every 3rd J): 0 hits.

### Event-level planner (`apglib_eventplan.py`, idealised)

150,000 random schedules of dust bursts / landings / swings on the ah22 heap: 1 hit (dust 27,32,37; dust
51,56,61,66 and 54,59,64,69 (two walkers); landing dust at 66; jump at 69 -> menu 0x80318DB0, landing instance at
0x80318EB0). The s13 grid that tried to realise it found nothing. +0xF0 offsets are common (119), +0x100 is rare.

### Hazard: the game freezes on some menus

When the menu's icon pointer (+0x0) is junk the game stops polling input and `h_step` never returns (seen twice).
`apglib_search.py` and `apglib_verify.py` now run the emulator parts in a thread with a timeout, log the freeze and
exit with code 3; `apglib_searchloop.sh` restarts at the next run (runs are seeded per index).

## What is needed next

- The +0x100 slot needs, at the moment a 3-part effect is created: the 3 exact 0x20 slots and the other small holes
  full (several walking-dust instances alive, so walking at full speed just before), and exactly 0x100 of
  short-lived blocks between the future menu start and the free gap it lands in; then the star's 0x40 (J+10) and
  the other frees must leave that start as the best fit at J+92. The closest real geometry is the Goombario run
  (menu 0x80318C30 behind the star at 0x80318BE0, instance at 0x80318D30).
- Goompa is the uncontrolled part: his dust/landing timing depends on his position history. A model of his follow
  behaviour (or using his landings deliberately: he hops after Mario stops) would let the offline planners be
  exact; until then the emulator-backed search (`apglib_search.py`) is the reliable tool.
- Bases other than ub/ah22 (e.g. earlier stages of the route, other arrival timings) change which holes exist;
  `apglib_baseinfo.py` + `apglib_search.py` work from any state on block 22.

## Goompa model (exact offline planner)

Goompa is a **walking partner** (partner 5), not an NPC script: every frame `update_scripts` runs the partner code
`partner_walking_update_player_tracking` + `partner_walking_follow_player` (+ `partner_do_player_collision`), then
`update_npcs` does his world collision and gravity, then `update_player` (Mario), `update_effects`,
`update_entities`. He reads Mario and the camera as they were at the end of the previous frame. One step = one game
frame (2 VIs).

### What drives him (partners.c; JP addresses = US + 0x1C0 for partners.c BSS)

| Item | Rule | JP address |
|---|---|---|
| Move history | 40 entries of 16 bytes (s8 isJumping, pos at +4). A new entry is written when Mario's pos changed, unless both the current entry and Mario are "jumping" (JUMPING/FALLING flag, not LAND/STEP_DOWN), and only if the write index would not reach the read pointer | `gPlayerMoveHistory` 0x8010CEF8, index 0x8010D178, pointer 0x8010D17C |
| Follow state 0 (walk) | speed 3; 5 if >= 50 from Mario (7 when spinning); 4 if the tether < 20; walks to history points, stops at the tether distance from Mario; a point with isJumping (while grounded) or a forward wall -> state 1 | state 0x8010D188, tether 0x8010D180 |
| State 1/2 (hop) | hop to the next history point: jumpScale 3, duration max(10, dist/6), dist capped at 50; landing on the floor -> state 0 (a landing within 5 of the hop start teleports him beside Mario) | |
| Walking dust (0x78, 1 part) | `spawn_default_surface_effects` in RUN mode (moveSpeed >= 4, i.e. the 5/7 speeds): every 5th call (global counter, Goompa's only) | counter `D_80077C14` 0x80077BE4 |
| Landing dust (0xCC, 3 parts) | on landing from a hop (needs moveSpeed != 0) | angle `D_80077C10` 0x80077BE0 (+35 per landing) |
| Order | his effects are created in update_scripts, before Mario's in the same step | |

Port: `apglib_goompa.py` (f32 emulation, libultra sins table `data/omo11/apglib_sintable.json`, the game's atan2,
`test_ray_colliders` on the RAM collision dump `data/omo11/apglib_collision.json`, npc_collision raycasts, the
follow state machine, partner/player collision, gravity). `Goompa(snapshot, ring).frame(mario_state, cam)` returns
'dust'/'land' per frame.

### Mario model (`apglib_mario.py`) and the other event rules

Raw inputs -> Mario per frame: input deadzone, move vector, idle/walk/run (turn delay, D_800F7B44 is never written),
jump/hop/fall integrators, landing (LAND only with a neutral stick), lateral collision (test_move 4 + rest,
+-35 deg overlaps, 4-way world push, the Super Block's box with the integer-halved aabb), hammer (10 frames, B
re-press from frame 7), player_update_sprite (curYaw, 28 deg/frame flip, PrevPlayerCamRelativeYaw).
- Mario's dust: RUN frames, counter reset to 4 off RUN, dust when c++ >= 4. Landing dust: the frame the action
  becomes LAND if timeInAir >= 10 (a hop resets timeInAir).
- Hammer (swing starts at step s): at s+2 the camera-shake script (0x168 = sizeof(Evt), ends 5 steps later, freed
  at the very start of its step) and fx_smoke_impact: **3 parts / 0xD0 if hammer.c's swing test hits, else 6 parts
  / 0x16C**. The test (ported): side angle from curYaw (0/180 vs the camera, else PrevPlayerCamRelativeYaw) - 90,
  +-30 when the previous frame's trueAnimation is back-facing (|curYaw - camYaw| < 60), 15 points along it, each a
  PLAYER_COLLISION_HAMMER lateral overlap (length 4, entities first, colliders without IGNORE_SHELL), then a second
  pass at +-15. 0xD0 and 0x16C share one effect type (graphics).
- The finish (traced, `apglib_trace_finish.py`): for W >= 1 Mario's y/flags/action from J are always the same
  (`data/omo11/apglib_finish_mario.json`, x/z constant); Goompa keeps following during steps J..J+9 and can still
  make dust then; from J+10 the hit script sets the follow state to 50 (frozen). W = 0 (A on the step after
  arriving) jumps while Mario still moves and can miss the block: excluded.

### Heap-model corrections found on the way (`apglib_model.py`)

- Within one step: [hammer script end] < [star (hit script)] < [Goompa's effects] < [0x400 temp] < [Mario's
  effects, hammer script + smoke] < [effect expiries] < [graphics frees] < [the hit's 0x168 (J+9)] < [sparkle]
  (update_scripts, update_hud, update_player, update_effects, update_entities). Measured on all captures.
- Graphics frees follow update_effects' freeDelay: freed at last-free + 4 **after** that step's creations, so an
  instance created on that step keeps them (the old rule freed them first).
- The emulator-backed predictor had a stale-address bug (a base graphics block's measured free step stuck to a
  later block at the same address); fixed in `Replayer`.

### Validation

| Check | Result |
|---|---|
| Goompa model driven by the real Mario, 389 traced captures (`apglib_goompa.py validate`) | pos/state/pointer/index/counter bit-exact every step in 389/389 |
| Goompa heap events vs captured effect creations | all 749 (574 dust, 175 landings): same step, type, first in its step, lifetime 14 |
| Mario model from raw inputs (`apglib_mario.py validate`) | 389/389 every step (positions bit-exact; sprite facing exact in 358, never mattered) |
| Hammer effect type (swing test port) | 256/256 swings (133 hit -> 0xD0, 123 miss -> 0x16C) |
| Pure chain: action sequence -> inputs -> Mario -> Goompa/Mario/hammer/sparkle events (`apglib_plan.py check`) | inputs identical to the emulator's in 389/389 captures; every effect creation of every capture window identical in 389/389 |
| Goompa through the finish (53 traced finishes) | events exact in 53/53, state exact to J+10 (then frozen) |
| Pure planner menu vs real jumps (`apglib_plan.py verified`): the old search verifications | 160/160 the model supports (1 refused: possible block bump) |
| Pure planner vs real finishes (`apglib_plan.py real`): finish traces + emulator checks | 89/91 (the 2 misses are W = 0, excluded by design) |
| New random sequences never run before (`apglib_pverify.py`, 80 jobs, both bases, 7 mixes, random W) | 70/70 the model supports gave the predicted menu; the 10 it refuses: 9 left the platform or bumped the block in the emulator (no menu / froze), 1 still matched |
| Old emulator-backed predictor vs pure planner on the captures (W >= 1) | agree on 22647/22951 jump times; 74 disagreements run in the emulator (34 + 40 sampled): the pure planner was right in 74/74 |

Sequences the model does not cover are refused (`Unsupported`): a jump whose up-rays could reach the Super Block
(collision_main_above: 4 rays at 7.8 from Mario, from y+18.5, entity depth 10; margins added), Mario's centre more
than 4 beyond block 22's floor (x -220..-10, z -150..-80), unknown actions.

### Exact planner (`apglib_plan.py`)

- `check [capdirs]`, `verified [s*.jsonl]`, `real [traces, pv_*.jsonl]`: the checks above.
- `search SEED N OUT.jsonl` (env BASE=ub|ah22, MIX=default|dense|wall|run|ah|ev, WMAX=60, MAXA): random sequences
  -> 59 jump times each (W = 1..59), about 20-25 sequences/s per process (one forward heap pass per sequence,
  `predict_series`). Hits are logged with their raw inputs (`apglib_pverify.py` job format).
- `one 'JSON seq' [W]`.
- `apglib_pverify.py JOBS OUT [START]`: batch emulator check (inputs only), freeze-safe; `apglib_trace_finish.py`:
  per-step traces through the finish.

### Search with the exact planner (results)

**Found: an id-3 (Bombette) menu, confirmed in the emulator** (`data/omo11/apglib_bombette_hit.json`):
from `ah22.st`, seq `[["wait",34],["walk",90,3,80],["wait",16],["rjump",0,7,24],["wait",10]]` (T = 119 input
steps to the arrival under the block), stand W = 15, 16 or 17 steps, jump. Real menu 0x80318DE0, word at +0x108 = 3.
The +0x100 node is the hit's own J+11 landing-dust instance ([9 6 3] = 3 parts, so numParts lands on userIndex[0]);
the menu starts on stale sparkle data (0xE0 + 0x10 = 0xF0) plus a zero-length/split node. `pv_hit1`: 9/9 planner
predictions for W = 12..20 (hit and non-hit) matched the emulator.

**Caveat: it does not switch the partner.** enabled[0] (+0x18C) is 0 (`apglib_verify.py` SELECT=1: A does nothing,
curPartner stays 5). The model places +0x18C at +0x5C inside the same landing effect's data block (step 146/147),
a field that is 0. Icon pointer 0x80318ED0 (inside the heap; no freeze), description 0.
A neighbourhood search (MIX=nbr, around the hit) found more id-3 sequences, but all of the same family (same menu, the
same landing at +0x100, the same owner of +0x18C), so all have enabled = 0. A switch to Bombette needs a different
layout where +0x18C falls on a nonzero word; none was found.

Search counts (pure model, W = 1..59 per sequence): ah22 MIX=ev ~20,000 sequences (1 hit, the one above, near 10k); ub MIX=dense ~22,000 (0 hits); ah22 MIX=nbr
(neighbourhood of the hit) 6,000 -> 10 hit sequences, all the same family (menu 0x80318DE0, the hit's J+11 landing at
+0x100, enabled[0] on fxdatacc+0x5C = 0); 4 of them re-run in the emulator: 4/4 id 3 (`pv_nbr.jsonl`). Local search
(`climb`, 40 restarts x 150 steps on ah22, 28 on ub): no hit; best ah22 distance 0x10 (fx3 at +0xF0/+0x110) in 20/40
restarts. Without the nbr runs the base rate is ~1 id-3 sequence in 40,000 random sequences (~2.4M jump times).
Owner of the +0x100 word over the nbr run: gfxcc/gfxdc graphics 66 %, the 0x400 temp 15 %, stale effect data
< 1 %, an effect instance (fx3) 167 times.

**Why id 3 is rare (from the model).** The +0x100 word must be the numParts word (+8) of a 3-part effect instance
(0x30 block) that was created **after** the menu address was fixed and lies exactly 0x100 above it. The heap blocks
made in this window have sizes (data + 0x10 header) 0x30 (instance), 0x90 (1-part dust data), 0xE0 (3-part
landing / smoke data), 0xF0 (sparkle), 0x180 (scripts); no combination of the free nodes between them sums to
0x100. The common near miss is +0xF0 (sparkle data 0xE0 at the menu start, then the J+11 landing instance), and that
was confirmed byte-exactly in the emulator. +0x100 needs an extra 0x10, which in practice only a zero-length node
(a 0x10 split left between a freed block and a reused one) supplies. In the planner that needs Mario's landing (or
hop dust) to sit at a specific step relative to Goompa's landings, which
fixes the walk/jump timing to a narrow family. The idealised event schedule (any events at any steps), rerun with the
corrected rules: 1 hit in 60,000 schedules ([land 30, land 56, dust 62, wall 65, land 66, wall 70], J = 71). It is
not physically realisable: the landing at 66 must be Mario's after >= 10 steps in the air, while dust at 62/66 needs him
running then.


## Files

Scripts: `apglib.py`, `apglib_model.py`, `apglib_mkstate.py`, `apglib_route.sh`, `apglib_route3.py`,
`apglib_mkbase.py`, `apglib_check.py`, `apglib_baseline.py`, `apglib_replay.py`, `apglib_show.py`, `apglib_lib.py`,
`apglib_baseinfo.py`, `apglib_testpred.py`, `apglib_search.py`, `apglib_searchloop.sh`, `apglib_stats.py`,
`apglib_plan.py`, `apglib_eventplan.py`, `apglib_whatif.py`, `apglib_whatif_batch.py`, `apglib_verify.py`.
Data: `data/omo11/apglib_actions.json`, `apglib_actions_offblock.json`, `apglib_actions_wall.json`,
`apglib_ub_info.json`, `apglib_ah22_info.json`.
States and run outputs (RAM, not kept across reboots): `/dev/shm/pmbot/apglib/` (`omo10_saveload.st`, `h.st`,
`stages/u_top22.st`, `stages/o_under_block.st`, `ah22.st`, `ub.st`, `flash/`, `s*.jsonl`, `cap*/`).
