# APG action library for omo_11 (Bombette search) -- notes

Status: work in progress (see "Results" at the end for the latest numbers).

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
