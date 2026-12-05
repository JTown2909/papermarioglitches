# Hammer-block leak predictor (kmr_03, JP)

What happens hit by hit when you keep hammering a block you can't break, and what still works at a given hit count.
Model: exact allocator (`heapsim.py`) + per-hit general-heap event templates captured in the emulator.

## Files

| File | What it does |
|---|---|
| `hammer_predict.py` | The predictor (offline). Input: a template, optionally a start heap. Output: a per-hit table (used, free, largest free block, lowest largest free block during the hit, nodes), where the leaked blocks go, the first failure of each kind with its effect, the halt hit, and which follow-up actions still work (`--probe N,...`). `--phase scan` gives the halt hit over every phase of the room's ambient effect. |
| `hammer_predict_capture.py` | Debugger capture of every general-heap call while hammering (`hits` / `mash` / `pause` patterns). Run with `M64P_DBG=1 M64P_R4300=0`: with the default cached interpreter the debugger core hangs here. A watchdog dumps the last calls when the game halts. |
| `hammer_predict_template.py` | Capture → template (`python3 -I`, takes the decomp JP `symbol_addrs.txt` as data). It splits the calls into three parts: hit-locked calls (one hit's timeline in game frames, frees included), an ambient effect on its own timer, and a prologue (the captured hits before the template hit). Env `GROUP=4` for mashing (4 presses = 1 swing). Env `AMBIENT_DATA=0xdc` for hit+pause. |
| `hammer_predict_mkstate.py` | Rebuilds a kmr_03 state without the missing `states/`. It loads an omo_10 world state (`/dev/shm/pmbot/apglib/omo10_e0_goompa.st`), patches every GotoMap (name, entry) pair in RAM to kmr_03 entry 0, sets partner Goombario and the basic hammer, walks out, then goes to (190, 308) facing the block. |
| `hammer_predict_verify.py` | Fast-core checks. `fill` hammers until the game halts and logs the heap per hit. `action` runs pause / tattle / items (C-right partner menu) / room / hammer from a saved state. The halt is detected by a watchdog: a halted game never polls input, so the emulator step never returns. |
| `hammer_predict_heapdump.py` | Dumps the general heap of a state, for `--heap`. |
| `hammer_predict_compare.py` | Compares a prediction with a `fill` run. |
| `data/hammer_predict/` | The three kmr_03 templates, the real runs (`kmr03_real_*.jsonl`), real heaps at hits 60–108, and the action test results. |

Example: `python3 hammer_predict.py data/hammer_predict/kmr03_tmpl_hits.json --probe 80,85,100`. Add
`--heap data/hammer_predict/kmr03_heap_hit100.json --hit0 100` to predict from a real hit-100 heap.

## What one hit allocates (kmr_03, basic hammer, Mario + Goombario; captured)

| Allocation | Size | Fate |
|---|---|---|
| Shiver imgfx buffers (`IMGFX_SET_ANIM`): the shiver is started 3 times per hit, 2 × 0x2C0 + 2 × 0xB8 each | 12 blocks | 8 go into the imgfx cache and are freed. **4 are dropped (leak): 2 × 0x2C0 + 2 × 0xB8 = 1,856 bytes/hit** |
| Shiver keyframes (`heap_malloc(0x210)` each frame) | 29–31 × 0x210 | freed in the same frame |
| Block hit script `Evt` | 0x168 | freed |
| Hammer impact effect: instance 0x14, data 0xD0 (smoke_impact) | | freed |
| **Impact effect graphics (`load_effect`)** | **0x3270 = 12,912** | Freed 3 frames after the effect ends. **Loaded again on every hit** (when hits are ≥ ~1 s apart) |
| Ambient effect in kmr_03, on its own 100-frame timer: graphics 0x1290 (4,752) + instance + data 0xDC | | freed; its phase drifts against the hits (lag frames) |

Hit + pause mid-shiver (Start 10 steps after the hit, 30 steps paused): all 12 shiver buffers leak, **5,568 bytes per hit**. Pausing and unpausing also does this:
- pause open: 20 player sprite sheets (`spr_load_sprite`, up to 9,528 bytes each, freed at once) and the partner portrait twice (`party_kurio`, 12,658)
- unpause: 5 sprite sheets, then the map reload described below

Mashing (B 1 step on / 1 step off): one swing per 4 presses, still 1,856 bytes per swing. The impact graphics stay loaded the whole time (12.9 KB resident).

## Which allocation fails, and what it does (decomp)

General-heap requests in the world, from the largest down (the largest ones fail first, because placement is best fit):

| Request | Size (kmr_03) | When | On NULL |
|---|---|---|---|
| Asset table buffer (`load_asset_by_name` / `get_asset_offset`: `heap_malloc(0x7118)`, general heap because the context is already WORLD) | 28,952 | unpause, battle end | no check: DMA to address 0, then strcmp from NULL: freeze |
| Map background `kmr_bg` (compressed), held together with the table | 42,434 | unpause, battle end (and battle start: the stage bg, table in the battle heap) | no check: freeze (**verified**) |
| Map shape `kmr_03_shape` | 15,468 (tik_23: 8,650) | unpause, battle end | no check |
| Map hit file + decompressed copy | 4,136 + 5,568 | unpause, battle end | no check |
| Partner portrait (pause menu) | 10,860–13,472 | pause open | no check |
| Impact effect graphics | 12,912 | every hit | `ASSERT(graphics)` in `load_effect`: halt |
| Player sprite sheets | ≤ 9,528 | pause open / close | no check |
| Ambient effect graphics | 4,752 | every 100 frames | ASSERT: halt |
| `draw_msg` / `get_msg_properties` text buffer | 0x400 | any menu text, tattle | no check (DMA to 0) |
| Shiver vertex buffer | 0x2C0 | every hit | no check: imgfx writes through NULL; **the game freezes** (verified) |
| Script `Evt` 0x168, HUD element 0x54, effect instance 0x14, effect data | small | | ASSERT: halt |

- Text boxes themselves use static printers and buffers (`gMessageBuffers`). A tattle only needs an `Evt` and a transient 0x400.
- The partner/item popup needs 6 HUD elements (0x54) and transient 0x400 text buffers.
- A room change calls `load_map_by_IDs`, which recreates the general heap **before** loading anything, so it always works and resets everything (verified: 109,552 bytes used in kmr_04).

## Prediction for the kmr_03 start state (116,176 bytes used, largest free 209,024)

**Hits only** (one hit every 30 steps):
- Leak: exactly 1,856 bytes per hit.
- The leaked blocks fill the one big free block from its low end upward: 0x80317F10 → 0x80349EC0, 4 blocks per hit, about 0x1D00 apart, with the transient blocks between them. The holes they leave are reused by later keyframes and effects.
- Largest free block at the end of each hit:

| Hit | 10 | 20 | 40 | 60 | 80 | 90 | 100 |
|---|---|---|---|---|---|---|---|
| Largest free block | 206,720 | 186,784 | 148,768 | 110,752 | 72,736 | ~53,800 | ~34,800 |

What stops working, and when:

| Hit | What stops working |
|---|---|
| ~71–81 | **Leaving the pause menu, and ending a battle, freeze the game.** They need the 28,952-byte table and the 42,434-byte bg at the same time, about 71.4 KB in one block. The bg malloc returns NULL. |
| 86–96 | Starting a kmr battle fails (needs the 42 KB stage background). |
| ~95–100 | The unpause already fails at the 15,468-byte map shape. |
| up to the halt | Opening the pause menu works (its largest request, the 12.7 KB portrait, still fits); only leaving it freezes. |
| **108–110** (most phases: 109) | **The game halts.** The first NULL is either the impact effect graphics 0x3270 (ASSERT → halt) or a shiver vertex buffer 0x2C0 (no check → freeze); which one depends on the ambient effect's phase. |

Text boxes, the partner popup, opening the pause menu and room changes keep working up to the halt.

**Hit + pause mid-shiver**: 5,568 bytes per hit. The game halts at **hit 23–25**, not at the heap's capacity. It freezes while leaving the pause menu (the 42,434-byte bg load gets NULL) once the largest free block at pause time is under ~71 KB.

**Mashing**: 1,856 bytes per swing (4 presses), plus 12.9 KB of resident impact graphics. The game halts at **swing 105–108** (≈ press 420–432, about 57 s).

## Verified in the emulator vs predicted only

**Verified** (fast core; state from `hammer_predict_mkstate.py`; inputs only after it):

Hits only (`kmr03_real_hits.jsonl`):
- The prediction matches the real heap exactly (used, free, largest free, nodes) for hits 1–80.
- After that, the ambient effect drifts a frame (lag frames), so the numbers differ by up to one effect's graphics.
- The real game halted during hit 109. Predicted: 108 at the capture's phase; 108–110 over the phase scan (70% at 109).
- Predicting from the real heap at hit 100 or 105 with the right ambient phase reproduces rows 106–109 exactly, and the halting heap exactly (335,392 used / 7,472 free / largest 3,856).
- Debugger capture of the halt: the third shiver of hit 109 gets NULL for both 0x2C0 vertex buffers and a 0x210 keyframe, then the game stops. This is the no-check freeze, not an assert.
- The README's "impact effect data assert at 109" was not what happened here. The predictor shows the effect-graphics assert as the other possible first failure.

Hit + pause (`kmr03_real_pause.jsonl`):
- Hits 1–6 match exactly, and the 5,568 bytes/hit rate matches.
- Real halt during hit 23, in GAME_MODE 11 (unpause). Predicted 25 at the capture's phase, 23–25 over the scan.

Mashing:
- Swings 1–32 match exactly.
- Real halt at press 426 = swing 107. Predicted 107 (105–108 over the scan).

Pause + unpause from real hit states:

| State | Real | Predicted |
|---|---|---|
| Hit 60 | runs on | runs on |
| Hit 80 | runs on | runs on |
| Hit 85 | freezes in unpause | freezes |
| Hit 90 | freezes in unpause | freezes |
| Hit 100 | freezes in unpause | freezes |

At hit 85 the debugger shows the order: table OK, shape OK, hit OK, table OK, `kmr_bg` 42,434 → NULL, then the freeze.

Other actions:
- Goombario tattle (text box) at hits 105 and 108: works.
- C-right partner popup at hit 108: works.
- Walking into kmr_04 at hit 108: works, and the heap is reset.

**Predicted only**:
- Battle start/end: there are no enemies in kmr_03. The kmr_bt03 stage + kmr_bg sizes are assumed.
- The item menu: the save has no items. The C-right partner menu was tested instead.
- tik_23: the rebuilt state at tik_23 entry 0 has no block in this save.

## Caveats / open questions

- The halt hit is only exact to ±1–2 hits. The room's ambient effect runs on game frames, while hits run on input steps, and lag frames shift its phase. Use `--phase scan`, or a real heap at a later hit (`--heap`) with a known phase.
- Templates are per room, per partner and per hammer timing. To use another room, capture 8 hits there (`hammer_predict_capture.py`), then build a template (`hammer_predict_template.py`).
- The `ROOMS` table holds the per-room unpause sizes (shape/hit/bg compressed sizes from the ROM asset table at 0x1E00020). tik_23 has no bg, so its unpause needs only the table + shape (~37.6 KB), and pausing stays safe longer than in kmr_03.
- COLL/ZONE backup sizes (numColliders × 8) are estimated, not measured. They are small.
- The hit+pause template keeps the ambient effect ambient only via `AMBIENT_DATA=0xdc`. During a pause the effect's timer is frozen, giving an effective period of 177 frames.
