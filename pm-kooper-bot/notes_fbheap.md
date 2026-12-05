# Final Bowser phase 2 T6: battle heap, effect slots and the random draws (JP, emulator)

Question: on console the T6 Close Call comes up less often than the model says, and the T6 attack is sometimes wrong.
Hypothesis tested here: some draws between Bowser's T6 AI and the Close Call roll depend on memory or effect state
(effects alive, effect slots full, heap-dependent spawning), and that state differs between the emulator runs and
real runs.

**Answer: no.** Nothing in that window depends on heap or effect state. The draw count between the AI and the roll
did not change in any of the 318 traced runs or the 18 runs with forced draw skips, whatever was varied (details below).

## Files (all new)
| file | what |
|---|---|
| `fbheap_sim.py` | both heaps live in a battle, simulated with `heapsim.Heap`, fed from one ordered breakpoint log. `BHeap` (realloc that moves = no-op, because the inner malloc/free calls log themselves), `Heaps` (routes each call by its head `a0`, cross-heap frees), `effect_slots()` |
| `fbheap_build.py` | T6-menu states like `t6dn_log.py build`, but with **the runner's T5 guard** (one A before Bowser's hit, found by search) and every T5 wait |
| `fbheap_trace.py` | plays T6 (Charge, popup, Do Nothing at P, Bowser's turn) with breakpoints on rand_int, the 4 heap functions, create_effect_instance and remove_effect. Checks both simulated heaps against the live lists after every frame. Variants: seed, HP, menu idle, popup K, P, inputs held during Bowser's turn |
| `fbheap_skip.py` | lag test: forces the game's own "skip this frame's drawing" branch on chosen game frames (a diagnostic code cave at 0x807F0100, entered from 0x80026118; debug core, cached interpreter) |
| `fbheap_phase.py` | sorts every draw, heap call and effect creation into logic or render, and names the live effects |
| `fbheap_compare.py` | replays every draw's value from the frame seed and checks the chain (so no draw goes unlogged). Checks the window against the model (bolt loop phases, coin 24/48 rule, one step per frame, no other sources) and compares variants draw by draw |

States (in /dev/shm, gone after a reboot; the T6 states were deleted when done, rebuild them with the command below): `/dev/shm/fb2r/t1menu.st` (rebuilt with `fb2_route/t1menu_state.py`) ->
`fbheap_build.py` seed 1234abcd, GUARD=1 -> `/dev/shm/pmbot/fbh/g1/t6_1_g.st` (T5 Claw guarded, HP 3),
`t6_4_g.st` (T5 Body Slam guarded, HP 3), `t6_6_g.st` (T5 Fire Breath guarded, HP 1). On all three, Jump is selectable on T6.

## Addresses (JP)
- `heap_battleHead` 0x803DA800 (size 0x25800), `heap_generalHead` 0x802FB800. The battle `heap_malloc` wrapper is
  0x8002ACA4 and `heap_free` is 0x8002ACEC. Both end in `_heap_malloc` / `_heap_free` with a0 = 0x803DA800.
- `gEffectInstances[96]` 0x800B4378 and `gEffectSharedData[15]` 0x800A1E10 (read from the code of `remove_effect`
  0x8005A100). `create_effect_instance` 0x80059F6C.
- `gfxRetrace_Callback`: 0x80026100 `jal step_game_loop`, 0x80026118 `slti v0,s0,3`, 0x8002611C `beq v0,zero` (skips
  drawing). `step_game_loop` 0x80026710, `gfx_task_background` 0x800269C0, `gfx_draw_frame` 0x80026AD4.

## 1. Heap / effect trace and the simulator
- **In battle, effects use the general heap, not the battle heap** (`create_effect_instance` and each `fx_*_main`
  call `general_heap_malloc`). The battle heap holds scripts, actors and battle collision.
- **A full effect slot array or a failed effect malloc is an `ASSERT`**, so the game would crash. Effects are never
  silently skipped. So "effect creation that fails when slots or the heap are full" cannot remove a draw: it can
  only crash.
- **Simulator result: exact.** Over all 318 runs (each runs from the T6 menu load to the T7 menu or Mario's death,
  ~330-450 frames, with ~1080-1450 general-heap and ~460-610 battle-heap calls), and over the 18 lag runs, both simulated heaps matched the live node lists (next, length,
  allocated) after **every frame: 0 mismatching frames.**
  - This needed one extra rule. The battle menu's HUD frees general-heap blocks through the battle `heap_free`
    (caller 0x8014A20C, about 6-9 blocks of 0xF0 when a menu closes). The game frees the node and merges it with the
    next node, but its walk for the previous node starts at the battle head and never finds the node, so there is no
    merge with the previous node. That is `cross_free` in `fbheap_sim.py`. Without it, 2 frames per run mismatched.
- **Load is far from the limits in Bowser's turn.**
  - At most 17 effect instances alive out of 96 (Fire Breath: 11 `fire_breath` instances; Claw / Body Slam: 8-9).
  - The general heap's largest free block never drops below 126 KB, and the battle heap's never below 118 KB.
  - Effects alive through the turn (named from each instance's EffectSharedData update pointer and the effect
    overlay VRAM in `ver/jp/splat.yaml`):
    - 5 long-lived instances: `aura` (ID 59, Bowser's), 3 x `disable_x` (65), `partner_buff` (127).
    - `lightning_bolt` (94), each ~10 frames.
    - `fire_breath` (55), one per frame from AI+45.
    - `walking_dust` (Claw / Body Slam).
    - `attack_result_text` ("Lucky").
    - None of these draws in update or render.

## 2. Draws whose existence or count could depend on state, in the AI -> Close Call window
Every draw in the window (all runs): Bowser's AI `RandInt` x2-3 (`evt`), the target test (`cc`, ra 0x80277518),
`lightning_bolt` (`bolt`, 0-3), the status-bar coin (`coin`, 1-2) and `step` (one per frame). Nothing else, in any
variant. The value chain from each frame's seed through the logged draws reproduced the next frame's seed on every
frame of every run, so no draw went unlogged.

| draw | source | depends on | can it differ between runs with the same seed? |
|---|---|---|---|
| `bolt` rand_int(359) | `lightning_bolt_main` (creation), spawned by the stage `kkj_02` scripts `EVS_RandomBolts` / `EVS_CirculatingBolts` (`Wait` loops of 60/10/90/60 and 5/30/5/90 frames: the 220 / 130 loops) | script frame count only. Drawn iff start != end (fixed positions: always). The effect's update and render make no draws | no: no heap, effect or input dependence. A full heap or slot array would crash. Phase fixed since the battle started |
| `coin` rand_int(100) | `hud_element_update` op `RandomRestart(100,70)` of the status-bar coin (24- or 48-frame loop) | logic-path HUD update. `update_hud_elements` stops the whole pass at an element with flags but a null readPos (none seen) | no (fits the 24/48 rule in every run, all variants) |
| `step` rand_int(1) | end of `step_game_loop` | one per game frame | no: logic loop, once per frame whether or not the frame is drawn |
| `evt` (AI) | `final_bowser_2.c` `EVS_TakeTurn_Inner` | Recover branch only if Mario HP% - Bowser HP% > 25 (impossible at HP 1-3). Star Rod draw only if Bowser is not enchanted (chance 0 two turns after the beam, still drawn). `EVS_UseAttack`: RandInt(80), then RandInt(60) unless a Body Slam was chosen | through the T5 attack (TurnsSinceBodySlam / TurnsSinceClawSwipe) and Bowser's HP / enchantment, not heap or effects. HP 3 after a guarded T5 is ambiguous (Body Slam and Claw both do 8), which the page already handles as a mixture (`fb2T5Flags`) |
| `cc` | `calc_enemy_test_target` | Pretty Lucky / Lucky Day not equipped, Close Call needs HP < 6 | no |
| (none) | `energy_in_out_main` (the Charge, before the window), `firework_main` (Life Shroom, after a hit), `ice_pillar` etc. | creation only | not in the window |

**Phase check** (`fbheap_phase.py`, t6_1_g, Charge to Close Call):
- Every random draw of the T6 run is in `step_game_loop` (logic): `step`, `bolt`, `coin`, `evt`, `cc`, and the Charge's
  `energy_in_out` draws. All effect creations and removals are in logic too.
- The render path (`gfx_task_background` / `gfx_draw_frame`) makes **no draws**. It does make heap calls (928
  general-heap and 6 battle-heap calls in this run, transient per-frame buffers). So the exact heap layout on a console
  that drops renders differs from the emulator's, but no draw depends on it (section 3, set C).

Outside the heap question, two things came up:
- `fb2_route/t6model.py` `DNDELTA['claw'] = 55` is stale. On the Do Nothing route a real Claw's test comes at
  **AI+62**, with walking dust and no fire_breath effects: t6_4_g deadbeef, t6_6_g 9e3779b9 / 00000001, and more in
  sets B and C. The 55 was a Fire Breath picked after RandInt(60) < 20 while Claw was not allowed. The live page already uses
  62 (`FB2_DNDELTA`, fb2_live.js), so only the offline model is affected.
- The original `t6dn_log.py build` state for seed 1234abcd (T5 wait 4, unguarded, HP 2) has **Jump greyed out** on T6
  ("今はえらべないぞ!"), so its `t6` mode logs no Charge. The guarded builds are fine.

## 3. Tests (vary what real runs vary; count the draws between the AI and the roll)
Window = from Bowser's AI frame to the Close Call draw, inclusive.

**Set A: inputs during Bowser's turn** (234 runs). 3 guarded-T5 states x 6 seeds (written at the T6 menu) x 13 input
patterns, from the Do Nothing confirm to the T7 menu: none, A held, B held, A mash, B mash, A/B alternating, stick
up/down, Z held, R held, C buttons, Start x2, a single A at the hit (k=66), A at k=50 and 60.
**Every input pattern gave the identical draw sequence** (every draw, every frame, from the Charge to the roll)
for each state and seed: 18 groups x 13, 0 differences. The heap calls matched too (e.g. 1284 / 577 in each run of a
group). Attacks covered: Fire Breath (AI+55), Claw (AI+62), Body Slam (AI+52). Window sizes 60-72 draws.

**Set B: menu-side and HP variations** (84 runs; 3 states x 2 seeds).
- Mario HP written 1 / 3 / 5 at the T6 menu, and Z held while waiting on Strategies: identical draw sequences
  (6 of 6 groups of 5 runs, `IGN=hp,pre fbheap_compare.py`).
- Extra idle frames at Mario's menu (1, 7, 30, 61), popup K 100 / no press, P +1 / +5 / +17: these move the frames
  and so the seed (expected, and the model takes them as input). Every one of these windows still holds only the
  model's draws: bolts on one fixed pair of loop phases, coins on the 24/48 rule, one step per frame, AI draws, the
  test. The AI -> test delay was 52 / 55 / 62 by attack in every run.
- The HP 1 state (T5 Fire Breath guarded) and the HP 3 states (T5 Claw / Body Slam guarded) behave the same.
- Effects from earlier turns: the T5 guard's block effects are long gone by T6. Only the 3 long-lived effects carry
  over, and they draw nothing.

**Set C: lag** (`fbheap_skip.py`, 18 runs; 3 states, one seed each, so all three attacks).
- **What a slow console does:** when the RDP is behind (gfxTaskNum >= 3), the game runs the frame's logic and skips
  its drawing. The emulator never does this.
- **How it was forced:** a code cave makes chosen game frames skip their drawing. Patterns: every 2nd frame or every
  3rd frame inside the AI -> roll window, every 2nd frame over 220 or 400 frames, every 4th frame from before the
  confirm. That is 19-200 undrawn frames per run. Frames are counted in game frames by the per-frame `step` draw.
- **Draws:** with the same confirm game frame, the draw sequence up to and including the roll is **identical** game
  frame for game frame to the run without skips: 6 of 6 runs.
- **Timing:** in all 18 runs Bowser's AI came on confirm + 13 game frames, and the roll on AI + 52 / 55 / 62
  (Body Slam / Fire Breath / Claw). The window held only the model's sources, with fixed bolt phases and the coin rule.
- **Heaps:** both simulated heaps exact on every frame.
- **What skipped frames do change:** where an input lands in game frames, because the harness delivers inputs per
  displayed frame. Skips before the Do Nothing confirm moved the confirm by +10 / +102 / +108 game frames. On console
  that is the press-timing effect of lag frames (real time vs game frames), not a change in the draw count.
- **Harness note:** a step over an undrawn frame runs on to the next drawn frame. The harness counts the core's frame
  callbacks, so a frame that is never drawn would block `h_step`. That is also why an all-frames skip cannot be used.

## Conclusion
**The hypothesis is rejected for the T6 window.**
- **No draw there depends on heap or effect state.**
  - Effects allocate from the general heap, which keeps over 126 KB free. At most 17 of 96 slots are in use.
  - A full slot array or heap would crash on an `ASSERT`, not drop a draw.
  - Every draw in the window comes from game logic: the stage's fixed-period lightning scripts, the status-bar coin's
    HUD script, the per-frame step, Bowser's AI and the target test.
- **Nothing the runner varies changes the draw count** between Bowser's T6 AI and the Close Call roll. Tested:
  inputs held or mashed during Bowser's turn, Mario's HP 1 / 3 / 5, the T5 guard (all three guarded attacks),
  earlier-turn effects, menu idles and P / K shifts, and dropped renders (lag). The only extra-draw paths found need
  something absent from these runs: the Recover branch needs Mario HP% - Bowser HP% > 25, and Pretty Lucky / Lucky
  Day are not equipped.
- **What remains for the console shortfall:**
  - The confirm's game frame (press timing, and lag frames moving real time against game frames).
  - The locked seed / bolt phase itself (v242's open question).
  - The T5 Body Slam / Claw ambiguity at HP 3, which the page already treats as a mixture.
- If lag is the suspect, the place to look is how many game frames pass between the read and the press. That is not
  in the draws.
