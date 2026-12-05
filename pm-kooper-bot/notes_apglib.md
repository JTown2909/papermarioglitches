# APG action library for omo_11 (Bombette search) -- notes

Status: library, model, planners and the emulator search are built and checked; no Bombette (id 3) found yet.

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
- `apglib_plan.py SEED N OUT.jsonl`: fully offline planner (no emulator): actions as modelled events, heapsim,
  60 jump times per sequence; ~20 sequences/s. Approximate (no Goompa, goto dust timing estimated).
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

## Files

Scripts: `apglib.py`, `apglib_model.py`, `apglib_mkstate.py`, `apglib_route.sh`, `apglib_route3.py`,
`apglib_mkbase.py`, `apglib_check.py`, `apglib_baseline.py`, `apglib_replay.py`, `apglib_show.py`, `apglib_lib.py`,
`apglib_baseinfo.py`, `apglib_testpred.py`, `apglib_search.py`, `apglib_searchloop.sh`, `apglib_stats.py`,
`apglib_plan.py`, `apglib_eventplan.py`, `apglib_whatif.py`, `apglib_whatif_batch.py`, `apglib_verify.py`.
Data: `data/omo11/apglib_actions.json`, `apglib_actions_offblock.json`, `apglib_actions_wall.json`,
`apglib_ub_info.json`, `apglib_ah22_info.json`.
States and run outputs (RAM, not kept across reboots): `/dev/shm/pmbot/apglib/` (`omo10_saveload.st`, `h.st`,
`stages/u_top22.st`, `stages/o_under_block.st`, `ah22.st`, `ub.st`, `flash/`, `s*.jsonl`, `cap*/`).
