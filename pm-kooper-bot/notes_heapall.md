# heapall: exact history and prediction for every game heap (JP)

Goal: for any savestate + input sequence, get the exact history of every heap, then predict offline what happens to
it: where blocks land, the largest free block over time, which known requests would fail first and what the
game does then, what-if replays of edited event lists, and extrapolation of repeating patterns (leaks).

Status: built and validated on 12 traces from 8 situations (table below). **The simulators matched the live node
lists after every step, on every heap, in every trace: 0 mismatching steps.** The extrapolation reproduced two
real halts to the exact step and the exact failing call.

## Files (all new)
| file | what |
|---|---|
| `heapall_core.py` | the model. One `SimHeap` per heap (heapsim/fbheap_sim allocator + generic cross-heap free + `_heap_create`). `AllHeaps.apply(ev)` routes each call by its head (a0). `CallerTracker` finds the real caller. `walk_live` reads and sanity-checks a live list. `name_e` names code addresses: it finds the containing function's start in RAM, then uses the JP symbol, an alias, `func_XXXXXXXX`, or `fx:<effect>` / `map[a,m]:...`. Also readers for the allocators that are not `_heap_*`. |
| `heapall_trace.py` | capture: state + inputs -> JSON trace. Debug core; breakpoints on the 5 allocator entries, 7 heap.c wrappers, create/remove_effect. All 4 simulators are checked against RAM after every step, with resync + report on a mismatch. A watchdog catches halts. |
| `heapall_predict.py` | offline: report, `--fails`, `--probe`, `--action` (captured request sequences), `--edit`/`--track` (what-if with identity tracking), `--repeat` (template + independent ambient timers, `--phase scan`, `--compare`). |
| `heapall_tables.py` | builds `data/heapall/tables.json` from the ROM and the decomp (read as data; `python3 -I`). Contents: JP function names; effect table and overlay names; asset table (every compressed/decompressed size); per-map shape/hit/bg/tex sizes from gAreas; the **NULL-check scan** (`null_checks`: for each decomp function that allocates, assert / checked / none). |
| `data/heapall/` | `tables.json`; `report_*.json` (offline report of every final trace); `pred_hammer_from12.{txt,json}`, `pred_hitpause_from8.{txt,json}` (extrapolations vs live); `whatif_omo11_*` (what-if example); `traces/*.json.gz` (6 small traces). The large traces are in `/dev/shm/pmbot/heapall/final/` (tmpfs, gone after a reboot; rebuild with `/dev/shm/pmbot/heapall/final.sh`, whose commands are listed below). |

## Heaps and allocators found (decomp src/heap.c, 43F0.c, sprite.c, 101b90, imgfx.c, audio/, entity.c, model.c)
| heap | head (JP) | size | who uses it | simulated |
|---|---|---|---|---|
| general | 0x802FB800 | 0x54000 | `general_heap_*`, `heap_malloc/free` in the world context, effects always (battle too), sprite sheet compressed buffers, asset loads | exact |
| battle | 0x803DA800 | 0x25800 | `heap_malloc/free` + `collision_heap_*` when the context is not WORLD: **battle and the pause menu** (pause calls `battle_heap_create`) | exact |
| collision | 0x80268000 | 0x18000 | `collision_heap_*` in the world (map collision, created per map) | exact |
| sprite | 0x8034F800 | 0x40000 | direct `_heap_*`: sprite rasters/anims/component lists (with shrinking `_heap_realloc`), imgfx vertex buffers, quad cache. Recreated on pause open/close and battle start | exact |

All four use the same allocator. Its JP entry points are:

| function | address |
|---|---|
| `_heap_create` | 0x80028FF0 |
| `_heap_malloc` | 0x8002902C |
| `_heap_malloc_tail` | 0x80029124 |
| `_heap_free` | 0x800291DC |
| `_heap_realloc` | 0x80029284 |

Wrappers: 0x8002ABC0..0x8002ADF8 (`general_heap_malloc` 0x8002ABE8, `heap_malloc` 0x8002ACA4, `heap_free`
0x8002ACEC, `collision_heap_malloc` 0x8002AD70, ...).

**Not this allocator: separate regions that cannot touch the four heaps.**
- **Audio heap** `nuAuHeap` (found at 0x800D9228 by its ALHeap signature, len 0x56000). `alHeapAlloc` is a bump
  allocator with no free. Every caller runs at audio init: `au_engine_init`, the syn driver, the reverb, and
  `au_load_BK_headers`. The only runtime bank loader passes a preallocated buffer. Its `cur` pointer did not move in
  any trace (recorded per step as `sep.audio_cur`). It is not ported because it never changes after boot.
- **Entity data**: `gEntityHeapBase/Bottom` is a stack in a fixed region (world 0x80250000..0x80267FF0). It
  `PANIC`s at 0x5FFC words, so it never reaches the collision heap. Usage is recorded per step
  (`sep.entity_world_bytes`, from `wEntityDataLoadedSize` 0x8015669C).
- **TextureHeap**: a bump pointer from 0x8028E000 (`TextureHeapPos` 0x801583A8), reset per map.
  - It has **no bound check**: overflow would run into the general heap at 0x802FB800 (448 KB of room).
  - The largest area texture file is 149 KB (kpa_tex), and at most 148 KB was used in any trace, so it cannot
    happen in practice.
- **Fixed arrays**: `gEffectInstances[96]` and `gEffectSharedData[15]` (full = ASSERT); counts are recorded per step.
  Other arrays (HUD elements, scripts, NPCs, entities) also have fixed counts and are not tracked.

## Exact rules (beyond heapsim.Heap)
1. **Cross-heap free**: a block freed through another heap's head (battle `heap_free` on general blocks, caller
   0x8014A20C) is freed and merged with its *next* node only. The previous-node walk runs over the other list and
   never meets it, whichever heap lies higher. This is generic for any pair of heaps. Seen 9-22 times per battle
   trace, and exact every time.
2. `_heap_realloc` that must move calls `_heap_malloc` + `_heap_free` itself (each logged), so the realloc event
   is a no-op. A shrinking or in-place realloc is simulated exactly; the sprite heap uses it constantly.
3. `_heap_create` resets the heap to one free node. All block identities in it are dropped.
4. **A step can end in the middle of an allocator call**: steps end on a VI, not between game calls, so a call
   logged at its entry can finish its writes after the step returns. This happened 1-2 times per long trace.
   The trace handles it as follows:
   - A mismatch on a heap that had calls in that step is re-checked one step later before it counts.
   - If the heap matches then, the step is logged as `inflight`. Every such step matched one step later.
5. A heap whose region gets reused is marked dead, not counted as a mismatch. Example: the collision heap during
   pause/battle, where its list stops being well-formed. It comes back at its next `_heap_create`.
6. A free of a non-heap pointer is logged `badfree`; the game changed no heap (checked against RAM). Example:
   `init_hud_element_list` freeing 0x80200000 at unpause.
7. Caller attribution:
   - Entry breakpoints on the heap.c wrappers give the outermost wrapper's `ra`, which is the real caller, also
     behind `heap_malloc -> general_heap_malloc -> _heap_malloc`.
   - Names come from the function start found in RAM (the last `jr ra` followed by an `addiu sp,-N`), so offsets
     stay inside the right function.
   - A named JP symbol inside that range wins. Unnamed functions show as `func_XXXXXXXX`
     (`FUNC_ALIASES` in `heapall_core.py` adds known ones).

## Validation: simulator vs live after every step
Inputs are recipes (see `heapall_trace.py`); every step is 2 frames. "calls" counts allocator calls on that heap.
All 12 traces: **0 mismatching steps on every heap**, and the offline replay (`heapall_predict.py`) reproduces the
captured per-step stats exactly (0 differing step/heap pairs).

| trace (situation) | state, recipe | steps | general | battle | collision | sprite | notes |
|---|---|---|---|---|---|---|---|
| omo11_apg (omo_11 APG: Super Block hit, menu) | `apglib/ub.st`, A x6, mash A | 316 | 2025 calls, 0 mism | - | - | - | menu 0x330 at 0x80319FA0 (step 64) |
| kmr03_hammer12 (hammer leak) | kmr03.st, 12 hits | 370 | 1125, 0 | - | - | - | |
| kmr03_hammer115 (hammer to the halt) | 115 hits | 3222 + halt | 10042, 0 | - | - | - | halt in step 3222: 0x210 imgfx NULL |
| kmr03_hitpause30 (hit + pause each hit) | 30x (B, Start, Start) | 1988 + halt | 5046, 0 (2 inflight) | 4608, 0 | 1440, 0 (24 dead periods) | 2491, 0 | 96 heap creates; halt in unpause: kmr_bg NULL |
| kmr03_pause (pause menu open/close) | pause:40 | 192 | 165, 0 | 192, 0 | 60, 0 | 104, 0 | pause allocs go to the battle heap; sprite+battle recreated |
| kmr03_h85pause (pause after 85 hits) | 85 hits + pause | 2603 + halt | 8098, 0 | 192, 0 | 60, 0 | 99, 0 | halt in unpause: `load_asset_by_name` 42434 (kmr_bg) NULL |
| kmr03_exit (room transition kmr_03 -> kmr_04) | goto + exit | 327 | 632, 0 | - | 52, 0 | 19, 0 | general recreated twice; kmr_04 uses 109,552 bytes (as notes_hammer_predict) |
| nok14_walk_battle (world -> battle start) | walk into a Fuzzy | 232 | 145, 0 | 338, 0 (1 inflight) | dead in battle | 18, 0 | battle + sprite creates |
| nok13_npcs (NPCs/enemies walking) | idle 200, walk | 500 | 413, 0 | - | - | - | |
| fbowser_t6 (Final Bowser phase 2, T6 menu) | `states/nbg_t6_1234abcd_w6.st`, A every 20 | 1220 | 10171, 0 | 1329, 0 | - | - | 9 cross frees |
| peach_start (boss battle start) | `states/boss_2304_peach_start.st` | 800 | 1453, 0 | 1061, 0 | - | - | 18 cross frees |
| battle_dchg (boss battle) | `states/boss_2402_dchg_start.st` | 1100 | 2048, 0 | 423, 0 | - | 2, 0 | 22 cross frees |

Captures are deterministic: rerunning gave identical event counts. Speed is ~5 s for 370 steps and ~1 min for
3000 steps (pure interpreter, `M64P_R4300=0`).

## Validation of the predictions
- **Repetition, hammer**:
  - Template from the 12-hit trace (`--repeat 10:30:12`): 1,856 bytes leaked per hit, plus the kmr_03 sparkle as an
    independent 50-step timer.
  - The extrapolation matched the 115-hit live trace **exactly (used/free/largest/nodes) at all 95 compared hit
    boundaries**.
  - It predicts the halt **in step 3222 (hit 108) on a 0x210 `imgfx_mesh_anim_update` malloc**. The live run halted
    in step 3222 with exactly that NULL.
  - This replaces hammer_predict's per-room scripts with the general tool.
- **Repetition, hit + pause** (`--repeat 10:84:8`, 8 observed periods):
  - The leak is 5,568 bytes per period. The four heaps are recreated inside each period (creates are part of the
    template).
  - Halt predicted **in step 1988, unpause, `load_asset_by_name` 42434 (kmr_bg)**. The live run halted in step
    1988 with exactly that NULL.
  - Used/free are exact at every compared period. The largest-free value differs from period 14 on, because the
    sparkle timer runs in game frames (frozen while paused) and drifts against the steps.
  - `--phase scan` gives halt periods 23-25 (hammer notes: 23-25).
- **Probes**: from the 12-hit hammer template, pause+unpause (captured from `kmr03_pause`, steps 10-192) works after
  hits 60 and 80 and fails after hit 85 at kmr_bg 42434. The live run with 85 hits + pause halted in unpause on that
  exact malloc (`kmr03_h85pause`), as did the earlier hammer_predict emulator tests at 80/85. The built-in
  ROM-sized "world reload" action gives the same answer.
- **What-if** (`data/heapall/whatif_omo11_apg.txt`): inserting one 12.9 KB block at step 40 of the APG trace moves
  the menu from 0x80319FA0 to 0x8031D220 and its 6 HUD elements with it. Every free follows its own malloc
  (identity tracking).

## How to use
```
# capture (cwd /tmp/claude-0/pm/bot1, one emulator at a time)
cd /tmp/claude-0/pm/bot1 && M64P_DBG=1 M64P_R4300=0 PYTHONPATH=. python3 \
  /home/user/papermarioglitches/pm-kooper-bot/heapall_trace.py STATE 'recipe:idle:10+hammer:12' OUT.json
#   INPUTS can also be a JSON list of [buttons, x, y, frames] (or a steplog db with __last__).
#   recipe tokens: idle:N press:BTN[,N] mash:BTN,N pause[:W] walk:SX,SY,N exit:SX,SY hammer:N[,GAP] mashA:N goto:X,Z
#   HALT_SECS (default 60): no step return for that long = halt; the trace is written up to the halting call.
# offline
python3 heapall_predict.py OUT.json [--every 50]                       # summary, NULLs, per-step table
python3 heapall_predict.py OUT.json --fails                            # first NULL step per known request / action
python3 heapall_predict.py OUT.json --probe 300,end --action 'pause=PAUSETRACE.json:10:192'
python3 heapall_predict.py OUT.json --edit EDITS.json --track SEL.json # what-if
python3 heapall_predict.py OUT.json --repeat S0:P[:K] --periods 400 [--phase scan] [--compare LONG.json] [--probe N,..]
```
- Trace JSON:
  - `start_nodes` per heap; `events` in call order. Each event has: `s` step, `k` (m/t/f/r/c/E+/E-), `h` heap,
    `a1`/`a2`, `who` (real caller), `r` (simulated return), `of` (uid of the malloc a free refers to; uid = event
    index), `x` (cross / badfree / create notes).
  - `steps[]` per step: inputs, frame, game mode, map, context, per-heap `[used, free, largest_free, nodes]`,
    separate allocators (`sep`), mismatches (`mm`) and resync snapshots.
  - `names` (caller address -> name), `validation`.
- NULL behaviour of a request:
  - Effect data / instance / graphics are ASSERTs.
  - For other callers the answer comes from the decomp scan (`tables.json` `null_checks`):
    - `assert`: the crash screen, so the game halts.
    - `none`: writes or DMAs through NULL, so a freeze or corruption.
    - `checked`: the caller skips the work.
  - Callers whose JP function has no name are reported as unknown. Add them to `FUNC_ALIASES`.
- Built-in actions (sized from the ROM for the room):
  - text box;
  - popup menu;
  - world reload after unpause or a battle (shape / hit / bg / tex-table);
  - graphics of common effects;
  - the 8 partner portraits.
- Anything else should be captured once as an `--action NAME=TRACE:S0:S1`. Captured actions include the frees
  inside the window, reallocs and heap creates. Examples: pause open/close, battle start, a cutscene.

States used: `/dev/shm/pmbot/heapall/kmr03.st` (rebuilt with `SRC=states/nok14_start_goombario.st
hammer_predict_mkstate.py`, since omo10_e0_goompa.st is gone); `/dev/shm/pmbot/apglib/ub.st`; `states/*.st` in
bot1. The final traces are in `/dev/shm/pmbot/heapall/final/`; `/dev/shm/pmbot/heapall/final.sh` reruns them all
(~8 min).

## What remains / caveats
- **Repetition needs a clean period.**
  - The action must repeat with a fixed step period, and the trace must hold at least 3 periods; 8+ is better.
  - Calls are put in the template when their count and offset are the same in every observed period.
  - Short-lived calls (freed within 2 steps) stay with their period.
  - Everything else becomes ambient timers: clustered, with a median period. Several timers with different periods
    are clustered together into one stream, so a room with two unrelated ambient effects needs a longer capture or
    a manual split.
  - Timers that run in game frames (paused during pause) drift against step-based periods, so the layout (largest
    free) can drift while used/free stay exact; use `--phase scan`.
- **Captured actions come from where they were captured.** The battle start captured in nok_14 uses nok's stage
  assets. Capture the action in the room you care about, or use the ROM-sized built-ins (world reload only). Battle
  stage sizes per battle area are not tabulated yet (stage table not parsed).
- Caller names: the JP symbol file names 1536 functions. Others show as `func_XXXXXXXX` (null-check unknown).
  Map / battle overlay code shows as `map[area,map]:func_...`.
- `entity_*_bytes` and `texture_heap_bytes` are read from JP symbol addresses and recorded for information only.
  `entity_battle_bytes` stayed 0 in battle; that is unverified.
- Not covered: fixed-count arrays other than the effect slots (scripts, HUD elements, NPCs, entities, triggers, msg
  printers). They fail by ASSERT when full, which is independent of the heaps.
- The battle heap's stale contents in the world are kept as a valid list. Nothing writes there between battles in
  these traces; a write would show as a mismatch.
