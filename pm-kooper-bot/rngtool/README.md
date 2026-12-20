# Time Out Timer (Hallway Bowser RNG manipulation)

`timeout_timer.html` is the tool (single file; open it in a browser). Built from `page_template.html` with
`pmrng_core.js` spliced in at `/*CORE*/`.

- `pmrng_core.js`: RNG model, coin pattern from shine taps, seed search, resync, Time Out planner.
- `timeout_model.py`: the same Time Out model in Python (validated frame by frame against the emulator).
- `tool_cli.js`: Node front end used by `e2e_timeout.py`.
- `e2e_timeout.py SEED`: emulator end-to-end test (watch in the turn-1 menu, find the seed, play turn 1 with random
  waits, resync in the turn-2 menu, plan, confirm on the planned frame). Seeds 2468ace0, 13579bdf, 0f0f1e1e: all WORKED.

Model (JP): seed*0x5D588B65+1, one step per frame. Status-bar coin draws rand_int(100) every 24 frames (48 after a
shine, which happens on 70+). Time Out confirm on frame C: effect draws on C+24, C+73, C+112, roll first on C+386,
works if <= 30. In-frame order: battle script (roll, effect spawns), coin, per-frame step.

## Automatic mode (OBS Virtual Camera)

`timeout_timer_standalone.html` opened from disk in Chrome/Edge reads the OBS Virtual Camera: a box on the
status-bar coin detects every shine (white flash 4-6% of the box on draw+6/+7 vs <=1% for normal spins), segments
break automatically when the coin is hidden or a shine stops fitting the locked seed, the seed search and resyncs run
by themselves, and a saved reference of Time Out's target screen triggers the plan + beeps. Locks need evidence
margins (32+6 bits for the seed, log2(window)+7 bits for a resync).

Tests (headless Chrome with emulator footage as a fake camera, `test_cam.js`, `test_cam2.js`): seed locked from
video alone after 13 shines; full turn-1 -> turn-2 -> target-screen footage: both locks on the true seed trajectory,
plan anchored on the true seed, and the planned confirm (frame 2784+170) made Time Out work in the emulator
(`verify_planned_confirm.py`).

## Power Bounce: does action-command timing change the cap? (No.)
`pb_timing_test.py` (debug core) maps each bounce's action-command window vs Hallway Bowser and replays the chain
pressing on every frame of every window. All 34 variants gave identical cap rolls, end frame and RNG seed. The
cap roll for loop bounce k is the `rand_int(100)` on confirm + 73 + 26(k-1) frames (chance 200 x 0.65^k vs the
roll), so like Time Out the whole Power Bounce outcome is fixed by the frame of the target-confirm A, as long as
every action command is hit. Pressing early (before the window) still drops the bounce.

## OBS notes (after a user report of OBS freezing)
The seed search now runs on 2 threads by default (max half the cores) so OBS keeps its CPU; the camera source only
keeps the OBS Virtual Camera open (never a capture card OBS is using); the default source is an OBS windowed
projector captured with getDisplayMedia; frames are read from the track (MediaStreamTrackProcessor) when Chrome stops
video callbacks for a hidden window; the preview keeps the video's aspect ratio. `test_cam3.js` (MODE=vfc and
MODE=bg, emulator footage): both locked the true seed after 16-17 shines with the 2-thread search.

## Press readout and frame-rate fit
- After each confirm the page measures the frame the press landed on: the クッパ name box (top-left of the target
  screen) disappears from the video 2 game frames after the confirm frame (emulator). The same video path carries the
  shines, so capture lag cancels. It shows early/late per press and suggests a Fine offset after 3 presses.
- The console's frame length is fitted from the shine times (least squares over the longest locked segment) instead
  of assuming 59.94 Hz: a real N64 in 240p runs near 59.83 Hz, worth 1-2 frames by the press.
- `test_press_sim.js` feeds the recorded frames (`rec_video_confirm.py`) to the page with exact timestamps:
  at 33.430 and 33.367 ms per frame the fitted rate matches to 4 decimals and the measured confirm frame is exact (54).
- The strip view no longer jitters: "now" stays fixed while scrolling, and ticks are relative to now (or the press).

## Fight profiles (Fight selector on the page)
`pmrng_core.js` `PROFILES`: each profile lists the rolls one confirm decides (frames after the confirm), extra effect
draws, and how many frames after the confirm the saved target-screen box changes (press check).
- `timeout`: Hallway Bowser, Time Out (as above).
- `dup4`: 4 Duplighosts (battle 0x2402), Bombette out, T1 do nothing / do nothing. The confirm is Bombette's
  "do nothing" (Strategies: up 1, A, down 1, A). Each Duplighost rolls RandInt(1000) < 600 to copy on the enemy turn
  at confirm + 13, 110, 207, 304 (all-copy path; no other draws besides the coin). Model matched the emulator on 13
  seeds (`dup_rolls_log.py`). About 13% of frames work, mostly single frames; runs of 2 are common, so the planner
  takes 2-frame windows. Target screen: Bombette's Strategies panel (it disappears 3 frames after the confirm).
- `e2e_dup.py SEED` (debug core): seed from coin shines in Mario's menu, menu path, resync, planned confirm:
  seeds 2468ace0, 13579bdf, 0f0f1e1e: all 4 copied.
- `../boss_battle_start_setup.py`: battle setup with PARTNER / BRANK / BADGES / BOOTS / HP / FP / ITEMS / STARBEAM (DIAGNOSTIC).
- **After a container restart: `make_states.sh`** (one command) rebuilds the two cores (normal and debug /
  RNG-trace, `M64P_DBG=1`), harness.so, the harness dir `/tmp/claude-0/pm/bot1` and every battle state the v84-v87
  scripts use (Final Bowser phase 2 Ultra `boss_2304_peach_*` + `/dev/shm/fb2r/t1menu.st`, Normal Boots
  `boss_2304_nbg_{start,menu,t2menu}`, Jr. Troopa `boss_0207_{route,nbg}_*`, Hallway `boss_2302_{route,goomba}_*`,
  Duplighosts `boss_2402_dchg_*`), each with the setup written in the script. The Final Bowser route builds come from
  `fb2_route/route_build.py` on `t1menu.st` (e2e: `MARIO_HP=10 ... route_build.py SEED DIR 40 84`). Not rebuilt (no
  v84-v87 script needs them): `boss_2304_nbg_pbtarget.st`, the `jr_t*` and older study states.
- Jr. Troopa (battle 0x0207; Bombette Super, Ultra Boots, 10 HP/10 FP; badges Super Jump Charge, Power Bounce,
  Close Call, Speedy Spin). Close Call = rand_int(100) < 30 when his attack hits Mario under 6 HP (he only targets
  Mario; base form is Leap only, no attack-choice roll; he stays in base form through T5 on this route).
  - `jrcc_bomb` (T3, Bombette's Bomb confirm): bomb-explosion draws at +73 (8x359, 360), roll at +179. The mash meter
    speed does not matter (same roll with mash every 2/3/5 frames, even when damage changed).
  - `jrcc_syrup` (T4, Maple Syrup confirm): sparkles at +118 ([359,10,10] x10), roll at +163.
  - `jrcc_nothing` (T5, Bombette's do nothing): roll at +26.
  - `jrpb6` (T6, Power Bounce confirm): cap rolls at +78/105/132/159 must be <= 140/98/68/47 (6+ hits); hit-effect
    draws at +52/79/106/133. With three charges, 6 hits kill him (5 leave 4 HP for Bombette's Bomb). AC windows
    46-51, 73-78, 101-105, 129-132, 157-159; any frame in a window gives the same rolls (34 variants).
  Each model matched the emulator on every roll of 7-9 seeds. `e2e_jr.py PROFILE SEED`: 2 seeds x 4 profiles, all worked.
  The page's "Jr. Troopa route" follows every target screen of the route and advances after each confirm.
  Scripts: `jr_*.py` (route building in the emulator, roll logs).
- Route update (two Maple Syrups, no Whacka's Bump): Mario stays at 2 HP from T1, so T2 is also a Close Call turn
  (Bombette Bomb, then Maple Syrup = `jrcc_syrup`, same model: matched 9 seeds; e2e 3/3 worked).
- Guarding does not matter: the Close Call roll was identical with no guard, mashing A, and single presses at 7
  different frames before the hit (T2 and T5 states; `jr_cclog.py` with GUARD=...).
- `dup3` (3+ of 4 Duplighosts copy): branching model (a failed copy = tackle, 8 x rand(359) at +34, next roll +78
  instead of +97). It reproduced every roll of 11 logged seeds (frames and values, including 1- and 2-fail paths);
  `PROFILE=dup3 e2e_dup.py`: 4/4 worked (two with exactly 3 copies, one after a failed second ghost).
  About half of all frames give 3+ copies (vs ~14% for all 4).
- Duplighosts 3+: the beeps aim at a frame where all 4 copy, inside a 3+ window (earliest such window in the next
  minute; the all-4 frame nearest its middle). e2e (PROFILE=dup3): 6/6 got all four copies.
- Test-harness fix: e2e_dup.py / e2e_jr.py pressed one frame after the planned model frame (a "+1" copied from the
  Time Out test, where it meant "one frame into the window"). Mapping is model frame t = the emulator step numbered
  L + t. Found when aiming at single all-4 frames (`e2e_dup_framecheck.py` compares emulator vs model per frame:
  identical once aligned). Re-run with the fix: dup3 6/6, dup4 3/3, Jr. Troopa T2-T6 5/5 worked.
- The all-4 target must have both neighbours giving 3+ (`aim4` in pmrng_core.js). e2e with the press on the target
  and one frame early/late (SHIFT=0/-1/+1, 4 seeds each): exact = 4 copies 4/4; one frame off = 3 or 4 copies 8/8.
- Jr. Troopa T6: the route step uses `jrpb5` (5+ hits: first three cap rolls pass) and aims at a 6+ frame whose
  neighbours both give 5+ (`aimTop`). 5 hits leave him at 4 HP for Bombette's Bomb. e2e_jr.py jrpb5 with
  SHIFT=0/-1/+1 (4 seeds each): exact = 6+ hits (Jr. Troopa at 0 HP) 4/4; one frame off = 5 or 6+ hits 8/8.

## First lock across gaps (coin hidden by room loads)

Before a lock, every stretch of visible coin (3+ shines) is kept instead of thrown away when the coin disappears.
Measured in Bowser's Castle (`kpa_100 -> kpa_03`, `kpa_133 -> kpa_49`, emulator, frame by frame): through a room
transition the RNG keeps stepping once per game frame and the coin keeps drawing on its 24/48-frame schedule; a load
only runs ~5 extra fast frames. So a hidden stretch is the same coin process continuing, and only the exact frame count
is open: the page searches E-30..E+60 frames (E from the tap times), about 2 bits per gap. `searchChain` scans the
strongest stretch over all seeds and checks the others across their gaps (backwards through the coin's branching
history, forwards by simulation); `extendCands` carries candidates into the next stretch. Lock needs 38 bits + the gap
costs. Rooms with their own RNG users (the jail `kpa_17` adds ~25%) break the chain, as they break a single stretch;
the page then drops the older stretches. Tests: `test_chain_core.js` (core, `full` = all 2^32 seeds, ~18 s single
thread), `test_chain_page.js` (page, 15 s on / 10 s off: locks the true seed in the 4th-5th stretch).

The endgame route shows one step per turn: the turn's last input, or the starred press when it comes first.

## Carrying the seed through Jr. Troopa's turns (no shines between Close Calls)

Measured with `jr_turnlog.py` (6 runs from the T3 Bomb target screen to T6, random seeds and confirm delays; DIAGNOSTIC
seed writes before each starred press force the Close Call): from each confirm, the turn's draws land on the same frames
with the same ranges every time (`turns_jr.json`, built by `jr_turnsched.py`): T3 Bomb (8 x rand(359) + rand(360) after
the coin at +73, Close Call roll +179), T4 Bomb (same explosion), T4 Maple Syrup (30 at +118, roll +163), T5 Do Nothing
(roll +26), and T2's Whacka's Bump with Jr. Troopa's T2 turn (66 draws at +118, 10 at +190; `jr_t2log.py`, 6 runs with no
seed writes at all, T2 Bomb -> T3 Bomb target screen). The Super Charge is two `energy_in_out` sparkle effects (created +13/+16, removed +58/+61): each of 10 parts
gets rand(10) speed and a rand(10) start phase, and redraws rand(359) when its 10-frame counter wraps; `jr_chargefit.py`
fits this exactly. The coin keeps its 24/48 schedule throughout (a one-frame skip seen in the logs came from the logger's
own savestate reload). `test_turns.js`: from the seed at the T3 confirm and the confirm frames alone, every frame's seed
matches the game in all 6 runs.

On the page: each planned press (and the turn's other input, seen on its own saved target screen: the Charge's "target
on Mario", the Bomb's "target on Jr. Troopa") is an event on the locked segment; plans start from the first coin draw
after the simulated turns (`R.baseAfter`). New shines are checked against the simulated shines (the coin shines unseen
during attacks). Guards: a planned press on a failing frame, or an unseen earlier input, stops the carry until shines
find the seed again; and every confirm the page sees is logged, so a plan never starts from shines older than an input it
cannot simulate (T1's Bomb and Jr. Troopa's T1 turn, any other fight's inputs). Tests: `test_carry_page.js` (3 seeds x T3/T4/T5: every planned Close Call lands with no shines
after the lock; SHINES=1: menu shines accepted), `test_carry_guard.js`.

## Bowser's Castle rooms (route to the Duplighosts)

`kpa_roomsteps.py` / `kpa_roomrng.py`: per room, any RNG user besides the frame step and the coin breaks a first lock.
Clean: kpa_82 (quiz), kpa_33 (stair hall, Save Block), kpa_52 entrance side, kpa_08, kpa_100 (key), kpa_40/41 (maze).
Not clean: kpa_61 (room script), kpa_52 near its enemies, kpa_102 (fire room), kpa_53 (torches: 12 draws every 50
frames). The Duplighost battle load itself is clean (22 frames, no extra draws).

## Keeping the lock through screens with other random numbers

After a lock, shines that fit nowhere near the expected position (level-up confetti, kpa_61's Magikoopas, the fire room,
the Duplighost torches, a stray C-up) no longer drop the lock: the page keeps only the newest shines of that stretch and
waits for ones that fit. Only after 12+ shines in a row that never fit does it search all seeds with them in the
background: one clean fit means the RNG really was replaced (savestate, reset, retried fight) and the page follows it;
none means the stretch is ignored. Tests: `test_dirty.js`, `test_lost.js`.

## Hallway Bowser T1 carried to Time Out

`hw1_turnlog.py` / `hw1_guardlog.py` (26 runs from the route start state `boss_2302_route_menu.st`: DIAGNOSTIC setup
Lakilester Super rank, Jump Charge + Power Bounce + Close Call, 10 HP / 15 FP; random seeds, delays and aims; 8 runs
guarding): Charge = the Jr. model. Spiny Flip: an aim sparkle (`energy_in_out`, 10 parts, 20-frame cycle, +39..+119),
impact 8 x rand(359) on a frame that depends on where the reticle ended up (+147..+154 here), then Bowser's AI 44 frames
later (`EVS_UseAttack`): RandInt(80) < 20 Body Slam, else RandInt(60) < 20 Claw Swipe, else Fire Breath. Each attack's
draws were measured, guarded (A 1-3 frames before the hit, `hw1_guardtiming.py`) and not; `test_hw_t1.js`: every frame
of all 26 runs matches. On the page the impact frame and the guard are unknown, so 66 candidates (+138..+170, guard or
not) are simulated; candidates in the same RNG state at the current frame are merged, and each shine in T2's menu drops
the ones that did not predict it. `test_hw_carry.js`: 6 cases (all attacks, guarded or not, impact +141..+163): 1-3
shines, then Time Out planned and STOP in the game every time.

## Re-finding a lock from short stretches

While a lock is being re-found (after a gap with other random numbers), each stretch's candidate positions are carried
across the next clean gap (the coin keeps drawing; `R.extendCands`, E-30..+60 frames) instead of being thrown away when
the coin hides, so short stretches (maze rooms, 2-3 shines each) add up. 2-shine stretches now count for a first lock
too. Rooms measured clean before the quiz room: kpa_133 (flood), kpa_134, kpa_130 (cannon), kpa_112; kpa_113 is not.
`test_relock_short.js`: after an enemy room, only 2-3-shine stretches with 8 s gaps: re-locked on the true seed in all
4 cases (14-18 shines over 6-10 stretches).

Early castle (`kpa_roomride.py`, Lakilester ridden over the lava): kpa_12 and kpa_14 (the two lava rides) and kpa_13
between them are clean, about a minute of coin in one block: the place for the first lock. kpa_111 (Dry Bones) is not.
kpa_11 (the lava room next to the jail, Save Block + island Life Shroom; the route rides it on Lakilester) is clean
once its Koopatrol is defeated (GF_KPA11_Defeated_Guard, as in the route); while it is there its wander AI draws random
numbers every few seconds. The ride is the first-lock spot; the flood rooms + cannon room are the backup.
More rooms (`kpa_roomsteps.py`): kpa_63 (Save Block room after door 1), kpa_118 (room before the key) and kpa_119 (key
room) are clean; kpa_114 (Heart Block room: 12 draws every 50 frames, like the Duplighost room's torches) and kpa_115
are not. "Download session log" saves every shine, gap, lock, plan and press with times (JSON) for analysing a run.

## Torch rooms (Duplighost room kpa_53, Heart Block room kpa_114)

`torch_log.py` (12 runs, 1500 frames): exactly 12 draws every 50 frames, after the coin on shared frames, on a phase set
by the room load. `R.matchesTorch` / `R.resyncTorch` search every start position and all 50 phases; phases that put the
torches in the same gaps between coin draws give the same seed and are kept until later shines split them
(`test_torch_core.js`: the true phase matches in all 12 logs). On the page the torch model is tried when the plain one
finds nothing, before old shines are dropped; a lock there keeps every phase that still fits. Carrying candidates across
a gap is trusted only when the coin was hidden for at most 4 s (a room load with C-up held); after a longer gap (C-up
closed through enemies, a battle) the new stretch must rule out a wrong carried candidate on its own (7 bits).
`test_torch_page.js`: re-locks in the torch room on the true seed (8-11 shines) and after a battle (3/3, no wrong lock).

Long C-up-closed gaps (the ~2-minute quiz cutscene): a lock carries across them with the usual wide re-sync; a near-lock
(a chain that found a few candidates but not yet enough evidence) is carried across too (`R.extendWide`, E-300..+range
steps) instead of being dropped. Dropouts under 1.2 s cost little (+-2 frames) and, while locked, no longer start a
re-sync: the next shines just have to land where the locked seed puts its shines. `test_wide.js` (lava ride with
dropouts, 2-minute quiz, short stretches after): locks during the ride in 4/4 and re-finds the true seed after the quiz.

Item pickups: the status-bar coin icon is never disabled (`inventory.c`), and HUD scripts ignore the item-get time
freeze, so the coin keeps drawing while the bar is hidden for a "You got ..." message; an item block gives its item a
fixed direction, so the pickup itself draws nothing. Dropouts up to 3.5 s therefore keep a lock: under 1.2 s the frame
count is exact (+-2), up to 3.5 s it may include a quick room load (-2..+8; the first shine after it shifts the clock
exactly onto the predicted shine). `test_pickup_lock.js`: a 2 s pickup and a 2.5 s load with 5 fast frames keep the lock
(no re-sync, shift measured as 5).
After Jr. Troopa (STORY 95 states, `kpa_roomsteps.py`): kpa_83, kpa_121, osr_02 (outside Peach's castle) and Peach's
castle kkj_10/11/12/14/15/16/17/18/19/22 are all clean.
Library = kkj_16: the Life Shroom and Power Rush pickups (`kkj16_pickup.py`, DIAGNOSTIC teleport onto the item) add no RNG
draws; the coin keeps drawing through the item-get message. After Hallway Bowser (GFLAGS 1FA,1FB; also 1FA only for the
kkj_23 Bowser-flees scene): kkj_13, kkj_22, kkj_23, kkj_24 and kkj_25 (entry 0, the route's door) are all clean.

Run 3 log (Nov 2): the dungeon glances were mostly 1-2 shines each and never connected (`chainscan.js`: no seed fits
even with wide gap windows, so some shines were missed or doubled); one 1.9 s room load measured 7 frames longer than
the game ran (console load time without game frames). Changes: room-load gap windows reach 12-14 frames below the clock
(still under 24 frames wide, so they cost almost nothing), and once the current stretch alone has 30 bits it is searched
by itself (stopping a running chain search). Replaying the Duplighost-room stretch now locks at 655.7 s instead of 665.3 s.
`test_edges_core.js` covers optional m1/m2 gap constraints in the core (draws seen without a shine at a gap's edges); the
page does not feed them yet.
First lock: C-up closed up to 15 s (CHAIN_GAP) keeps the coin chain with the wide gap window instead of restarting it.
A hand-on-Mario step (cat M, e.g. the Whacka) counts from one frame of its target screen (a quick confirm).

## Emulator "speedrun" of the dungeon C-up rooms (`speedrun/`)

`sr_run.py` plays the Bowser's Castle route rooms in one continuous emulator session (real room loads; DIAGNOSTIC:
each exit is redirected to the next route room and Mario is put back at the entry point before walking out; kpa_11
ridden on Lakilester), presses C-up like a runner and records 640x480 video plus the RNG truth. `sr_crops.py` +
`sr_feed.js` feed it to the page frame by frame on a simulated 29.97 fps clock (Chrome's fake camera ran ~3% slow,
which would skew the page's frame counts); `sr_analyze.py` checks every detection and lock against the truth.
Findings (Nov 2): C-up keeps the status bar up only ~220 frames (7.3 s) and a second press while it is up closes it, so
every look is <= 7 s; detection: 35 of 38 steady shines, no false ones; no lock in the dungeon with the planned room
times (about 1 bit of evidence per second of coin, and closed-C-up rooms restart the chain).
Coin-present fix: the quiz door's speech bubble sat over the coin box and its white counted as "coin on screen" for the
whole quiz (run 3: a 2-minute quiz looked like a 20 s gap with 117 s of coin and no shines). Present now needs the
status bar's tan/gold (with g > 0.6 r, so lava glow does not count); `test_present.js` (emulator frames incl. the quiz).

## Maze rooms -> Duplighost room (Nov 2)

Measured (emulator): kpa_102 between the maze and the Duplighost room has 3 wandering enemies (~3.5 extra RNG steps per
second; 29 in a 9 s crossing; running straight in starts a battle). kpa_53 has no entry cutscene (the Duplighost scene
starts when you talk to "Peach"), but standing near the entrance its torches draw (452 extra steps in 62 s, the torch
model). Run 3's Duplighost-room lock matched the plain coin for 53 s, so where the runner waits the torches did not draw.
Standing still keeps the status bar up (1774 of 1853 frames); walking it hides after ~7.3 s.
Page changes:
- Look edges (option 2): draws right after a look's last shine and right before the next look's first shine that were
  on screen without a shine are known non-shines (m1/m2 per gap, 10-frame margin, not past a rejected detection, at
  most 4 each side; `test_edges_page.js`: lock after 56-90 s of short looks instead of 63-120 s). A look with no shine
  now extends the gap (its time and hidden time) instead of being dropped.
- Carry through kpa_102 (option 1): a chain search starts from 20 net bits so the maze leaves candidates; when the
  next stretch does not continue them (enemy steps), they are carried with the wide window (E-300..E+1000 steps) and,
  if those die, with the torch model (all 50 phases, <= 64 candidates). `test_maze_dup_page.js`: Duplighost-room lock
  after 23-28 s when the maze left candidates (4 of 6 seeds; else ~46-50 s, same as fresh). TORCH=1: 28-32 s carried.
- First lock inside a torch room: if no seed fits the plain coin (or the chance fits die) after 30 bits, search every
  seed and torch phase (`searchShineStartTorch`, ~2 min with 2 workers); lock needs 38 + log2(50) bits.
- One single-stretch search per stretch even over carried candidates (a chance carry no longer blocks the lock).
Emulator end to end (`speedrun/`, SR_START=kpa40_e1.st, 7 maze rooms 8 s each, kpa_102 closed 9 s, kpa_53 standing
60 s; Xvfb 800x600): 28 of 29 showable shines detected, no false ones; the maze looks gave only 1-2 shines each (no
candidates), so the lock came from the Duplighost room alone via the torch search: true lock 47 s after the first shine
there (plus ~2 min of search time). The page before these changes did not lock at all there.

## Fight "speedrun": Duplighosts -> Jr. Troopa, closed loop (Nov 2)

`speedrun/sr_fight.py` plays the fights in the emulator with the page in the loop: every game frame's video goes into
the page (`speedrun/sr_live.js`, simulated 29.97 fps clock, settings from the runner's log but vlag 0 / off 0 since the
emulator video has no capture delay), the runner saves each target screen the first time it shows (box on the name box,
or the Strategies panel), waits on the target screen for the beeps and presses A on the frame of the final beep. Truth:
every frame's RNG and rand_int call (debug core), and the game's outcome (Duplighost copy rolls, Mario's HP after Jr.
Troopa's attack, Jr. Troopa's HP after the bounces). DIAGNOSTIC: each fight's starting seed is written (an unknown run);
the overworld between the fights is not played (black frames; with JRX the Jr. Troopa seed continues the Duplighost
fight's RNG by GAP + JRX steps). `speedrun/sr_fight_video.py` overlays the page's view on the run.

Findings and page changes:
- Duplighosts (seed 2468ace0): lock 52 s into the fight (19 shines, waiting on Bombette's Strategies screen); the final
  beep fell on the ideal frame (ideal = the frame the model needs, from the RNG truth), the press read back as -0.01
  frames, all 4 copied. So the page's press readout is exact in the emulator; run 3's -1.68 (all 4 copied, but read as a
  failing frame: the 4-copy frames were 154-156, read 153.3) is the capture chain reading the panel's disappearance
  ~1-2.5 frames early relative to the shines.
- Press readout tolerance: a press read within 2 frames of a working frame counts as worked ("a failing frame by the
  video, but a working one is within 2 frames"), and the readout suggests the Press check correction (run 3: about
  -1.5). For a carried turn every working frame within 2 frames is a candidate (`shifts`), the aimed frame first.
- Confirm frames read off the video (Bomb, Charge, Whacka) carry +-2-frame candidates too; most end in the same seed,
  the read frame's group plans and the shines in the next menu drop the others.
- Fast Whacka (emulator, `explore_whacka`): after A on the item the target state starts 3 frames later and a confirm
  is taken from the next frame; the name box only matches from ~10 frames (score <= 0.83 before), so a fast runner
  never shows the target screen (the user's run 3). The status bar starts hiding a fixed number of frames after every
  action confirm (Mario's actions 3, Bombette's Bomb 4, measured on every confirm of a Jr. Troopa run; Bombette doing
  nothing does not hide it). Steps whose turn inputs are all listed (`hud: true`: Jr. T2-T5, Hallway T1) count a hide
  that no target screen explains as the next input (`hudWatch`). `test_hud_confirm.js`.
- Carry through the bar hiding: v60 started a new segment whenever the bar was gone > 3.5 s while locked, which in a
  fight is every action (5-10 s). The carried turns were thrown away each turn and every Close Call waited 20-40 s for
  a relock (emulator baseline). A lock carrying inputs now stays through the hide; each new shine is checked against the
  simulation (a miss still starts a new segment).
- Results (emulator, closed loop; the runner presses on the final beep):
  - Duplighosts: 2 runs, every press on the ideal frame, 4 of 4 copied both times.
  - Jr. Troopa on v60 (seed 13579bdf): T2 lock after 40 s in T2's menu; the fast Whacka was not seen, so T3's Charge
    was taken as the Whacka; the lock dropped every turn and each Close Call waited 21-37 s for a relock; T3/T4/T5
    Close Calls and the 6-bounce landed only because the runner waited on each target screen.
  - Jr. Troopa with these changes (same seed): the lock carried from T2 through T3 and T4 with no relock (Whacka counted
    from the bar), T3 press 16 s and T4 press 27 s sooner than v60, both Close Calls landed.
  - Full run (Duplighosts, 40 s of black, Jr. Troopa with the RNG continued by 12000 extra steps): T2 relock from the
    Duplighost lock after 25.6 s (768 frames) instead of 40 s fresh; T3 and T4 Close Calls landed on beeps (presses on
    the ideal frame). Not solved: T5 got no plan (the route had already moved to T6; the T5 Close Call landed by chance
    on an unplanned press) and T6 got no plan before the run hit its time limit. The fights are now played without the
    page, so this was not chased further.
- Scripts: `speedrun/sr_fight.py`, `sr_live.js`, `sr_fight_video.py`, `sr_whacka.py` (fast Whacka), `sr_hudcheck.py`
  (bar hide delay per confirm).

## Zero-wait (Nov 2): `zerowait/`
The runner never stands for the page. The hallway scene (kkj_13) draws 55-110 extra RNG steps depending on the text pace
(`zerowait/zw_scene.py`), so a lock carried into it has to be re-found after it. New on the page: when the lock survives
T1 but the Spiny Flip's outcomes (7 on median) still disagree in T2's menu, it beeps the frame that is best over all of
them (best-guess window, default 1 s; "no edge" under 40%) and shows the chance (`test_zw_mix.js`: shown 62%, in the
game 74%, no shines needed). Simulated zero-wait runs (`zerowait/zw_sim.js`): +10 points of Time Out with a 60 s C-up
walk after Jr. Troopa, +19 with 80 s, none with 45 s. Those numbers need a candidate-set re-sync after the hallway
scene that the page does not have yet. Final Bowser phase 2: no edge without standing (about 15-25 bits against 43
needed). Details and the model-error runs: `zerowait/README.md`.

## Shared code with the High Power Bounce Manipulator (Nov 2): `shared/`
The capture (`shared/capture.js`: camera / window capture, background frame reading, frame timestamps, box sampling,
automatic flash threshold), the coin detector (`shared/coin_detect.frag.js`, inlined into each page's `onFrame`) and the
beeps (`shared/beeps.js`) now live in `shared/` and are inlined by `shared/inline.py` into both this page
(`build_page.py`) and `powerbounce/hpbm_template.html` (`powerbounce/build_hpbm.py`). The move alone builds this page
byte for byte identical to before (checked with `cmp` on both built files).

One addition here: Timing settings → **Use calibration**. It reads the calibration the High Power Bounce Manipulator
measures (localStorage key `pm-calibration` when both are opened as files in the same browser, or its Copy calibration
text pasted in the box) and sets Beep offset (`recommendedOffFrames`) and Video lag (`vlagMs`). Nothing changes until
it is clicked.

`run_suite.sh` runs the page tests one at a time plus both user log replays (see the script for the list; `ONLY=...`
runs a subset).

## Zero-wait tracker (Nov 2, B held)

**Where the shines come from:**
- Walking from the end of the Jr. Troopa fight to the Hallway Bowser cutscene, with C-up re-pressed (about 60 s of coin,
  time spent anyway).
- The turn-1 and turn-2 menus.

**What the page does:**
- It carries the walk's seed, or up to 64 candidates, through the B-held hallway scene, which is exact: 346 frames,
  124 x rand_int(15) on fixed frames.
- The lag (0-8 frames) and the Spiny Flip (33 impact frames x guard) stay open together as particles.
- On Time Out's target screen it beeps the best frame or says "no edge".

**Results:**
- `test_zw_hallway.js`: P(Time Out) 60.4% against 27.5% blind (60 runs).
- The real added wait is the lead plus up to the 1 s beep window: a median of 29 game frames at a 0.5 s lead.
- Error cases and units: `zerowait/README.md`.

## Shaking text library (ChargeTime v299)

ChargeTime's Category menu has a last option, **Shaking text library**: every JP line whose letters draw the RNG (206 lines:
43 mandatory, 123 optional, 40 depends for Any% (No ACE)), with the scene, the verdict and its reason, the English gist, the JP
page and a GIF of the line. The component lives in `shake_map/library/` (`library.js`, `library.css`, `library_data.json`,
`media/`, `build_library.py`); `build_page.py` inlines it at `<!--SHK_LIB-->` (CSS, the data and the GIFs as unparsed
`<script type="application/json">` blocks, and `library.js`): about +3.8 MB.

- Nothing of it runs before the option is chosen: the JSON is parsed and the GIFs are decoded the first time it is picked
  (`ShakeLib.mount`), once. Picking it works like the other non-run categories: the watching stops and every panel and the
  route column are hidden; only the library shows. Going straight back to Any% (No ACE) starts the camera it stopped again
  (the same source; a window source needs Start watching). The route step, settings and corrections are untouched.
- "Real clips: X of N mandatory" at the top counts the mandatory lines whose entry has `clip: "real"`; every entry is
  `"stand-in"` for now (the line rendered in Blooper's room, or text only), and each card has a REAL CLIP / STAND-IN badge.
  To add a real clip, put the GIF in `media/`, point the entry's `gif` at it and set `clip` to `"real"`.
- High Caps uses the same template without the bundle, so the option is removed there.
- `SHK_LIB=0 python3 build_page.py` builds without it (for comparisons). `python3 shake_map/library/build_library.py OUT.html`
  writes the library alone.
- Measured (`test_v299_shklib.js`, Playwright, medians of 4 loads, with / without the bundle): domInteractive 284 / 315 ms,
  long tasks in the first 10 s 1 (94 ms) / 1 (86 ms), main-thread task time at 10 s 1062 / 1012 ms, script 257 / 263 ms,
  JS heap after GC 2.3 / 2.3 MB; while Any% (No ACE) watches a synthetic capture: 6.49 / 6.45 ms per frame, 217 / 214 ms of
  main-thread work per second. The only cost is the file (+3.8 MB; the artifact build 10.1 MB) and the browser reading that
  text during the load (about 50 to 90 ms of main-thread time spread over the load, no new long task, no script).

### v300: real clips

69 of the 206 lines have a real clip now (`clip: "real"`, `source`, `clip_note`), **all 43 mandatory** and 26 of the 40 depends;
the 123 optional lines and 14 depends keep their stand-in GIF, with the reason in `clip_note`. Clips are animated WebP
(`media/<id>.webp`, 320 px wide, 15 fps, about 1.5-2.5 s around the line, the game area only); the stand-in GIF a clip
replaces is gone. `media/` is 5.5 MB (4.6 MB of clips, 0.9 MB of stand-ins).

- **Console** (6): the runner's own recordings, cropped to the game without the seed watch or the page overlays:
  CH8_002B (the fake Peach), CH8_005A, CH8_0063, CH8_0082, CH8_0094 from the 12-14 14:42 run (v293), and MGM_0000 (Blooper)
  from the 12-13 10:54 High Caps attempt.
- **Emulator** (63): the real scene on the JP ROM (glide64 render), B held through every box as the runner does. Each was set
  up by warping in from `shake_map/sm_mkstate.py` with the story byte and flags the decomp script checks (and, where the script
  waits for it, Mario placed on the trigger, a choice picked, or a fight won by writing the enemies' HP); `clip_note` says
  what was written. Jr. Troopa's transform (CH8_005E) is an emulator clip: the run's Power Bounce kills him before it.
- The artifact build carries the clips once: its gzipped standalone copy (Save for OBS mode) has `/*SHK_MEDIA*/` in place of
  `#shklib-media`, and the Save button puts the page's own block back (`standaloneHtml`), so the saved file is the standalone
  byte for byte. Artifact 10.4 MB, standalone 9.4 MB (without this the artifact would be 17.7 MB).
- `test_v300_shkclips.js`: every real entry has its animated WebP, no unused file in `media/`, the rebuilt standalone equals
  the built one, and in the page each real card's WebP decodes at its size. `test_v299_shklib.js` reads the expected counts
  from the data now.

### v301: Koopa Koot's favours as one card

The 83 lines of Koopa Koot's favours (nok_02: 78 of his, from the Fuzzies line before Kooper joins and the first meeting through
every favour, the rewards and the Silver / Gold Credits, plus 5 of the blue Bob-ombs in the "make the neighbours quiet" favour;
all optional) are one card now: **Koopa Koot's favours: 83 lines of shaking text (all optional)**, with a short description,
the speaker and area, the trigger (talking to Koopa Koot for favours), the OPTIONAL badge, one real emulator clip (MSG_CH1_00A3,
the first meeting: warped into nok_02 at STORY_CH1_KOOPER_JOINED_PARTY, through his door, B held) and a collapsible
"Show all 83 lines" list (message name, JP text, page and frames; no media). The other two Koopa Village lines (the sprinting
kid, Kolorado) are not favours and keep their own cards.

- Data: those entries have `"group": "koot"` (and no `gif`); `groups.koot` in `library_data.json` holds the card (title, desc,
  speaker, area, room, trigger, verdict, clip / source / clip_note, `gif` `0C00A3.webp`). Any group key works the same way.
- The counts still count lines: "206 lines (83 of them Koopa Koot's favours, shown as one card): 43 mandatory · 123 optional ·
  40 depends"; the area says "85 lines, 83 in one card". The filters and the search work on cards (Optional shows 41 cards; a
  search that matches one of the favour lines shows the card and opens its list on the matching lines). 124 cards in all.
- The five stand-in GIFs of those lines are gone; `media/` is 5.47 MB. Artifact 10.33 MB, standalone 9.37 MB, the library
  alone (`build_library.py`) 7.46 MB.
- `test_v299_shklib.js` / `test_v300_shkclips.js` expect the cards from the data (lines in a group: one card per group, the
  group's clip counted once) and check the group card's list and clip.

### v308: real clips for the depends and optional lines

Every line outside Koopa Koot's card that a script can show has a real clip now: **all 40 depends** (the 14 left in v300 included)
and **36 of the 40 optional lines**, besides the 43 mandatory ones (119 lines with `clip: "real"`, 120 REAL CLIP cards of 124). All
new clips are emulator clips (JP ROM, glide64, B held through every box), made the v300 way: a warp into the scene with the story
byte, flags and partner the decomp script checks, and the scene triggered as the game does it (talking, a tattle with C-down, A at a
wall or door, an item handed over, a choice picked). Each card's `clip_note` says what was set up; the DIAGNOSTIC writes are only
setup (warp, story byte, flags, key items, a teleport within the room, enemy HP in a battle), never the line itself. Some of the
harder ones:

- **Peach** (MSG_Peach_0071 / 0075 / 00AB / 00B3): the Peach flag and Twink are written before the map loads, as the game's own
  Peach intermission does. kkj_16: a teleport past the patrolling guards in the same room, then the overheard talk. kkj_18: the
  finished cake's area flags, out of the door and back in (same area, so they stay), then Gourmet Guy's cake scene and Kammy.
- **The Mayor's house** (MSG_CH7_0006 / 0007 / 0028): in through the front and the office doors, so the walls open as in the game
  (the v300 warp straight into the office left them closed).
- **The Fuzzipede** (MSG_MAC_Port_009B): Watt's light (C-down) is what sets the acting partner; just having Watt out is not enough.
- **The Goomba Bros.** (MSG_CH0_00C0): Blue's HP high, Red's 1, then a Fire Flower, so Red falls while Blue stands.
- **Twink's practice battle** (MSG_HOS_0033): "No" twice to his offer, so the scripted battle that stalled v300's run is skipped.
- **Bowser's door quiz** (MSG_CH8_003F / 0043): answered right (stick + A at each choice), or three wrong and the Anti Guy squad beaten.
- Lines said with ContinueSpeech (MSG_MAC_Gate_0043, MSG_CH7_00E3) keep the box of the line before them, so they were cut by eye.
- Fice T.'s Boo-partner lines for Ch.4-7 (0x04002D / 2F / 31 / 33 / 35) show the same text as Ch.3's (0x04002B) in the same scene,
  frame for frame, so they point at its file (`gif` `04002B.webp`, clip_note "The same clip as 0x04002B").

Still stand-ins (`clip_note` says why): MSG_MAC_Gate_0042 (losing or fleeing a dojo fight: Mario at 1 HP was never knocked out),
MSG_MAC_Gate_0076 (the kid stands behind a house: a warp next to him leaves the wall in the camera), the Enemy First Strike banner
(drawn only when an attacking enemy's hitbox touches Mario; the tries started normal battles) and 0x15003C (no script shows it).

- Clips: animated WebP, 224-256 px wide (the v300 ones stay 320), 15 fps, 1.3-2.4 s, 10-68 KB; the 28 stand-in GIFs they replace
  are gone. `media/` 6.62 MB (6.56 MB WebP, 2 GIFs left). Artifact 12.52 MB (3.49 MB without the library), standalone 11.31 MB,
  the library alone 9.00 MB: under the 14 MB where it would move to a page of its own.
- `test_v300_shkclips.js`: real clips 220-320 px wide, a shared file only with that clip_note, `media/` under 7 MB; the counts in
  `test_v299_shklib.js` come from the data as before.
- Load cost (`test_v299_shklib.js`, medians of 6, with / without the library): domInteractive 354 / 291 ms, script 307 / 304 ms,
  long tasks 2 (max 81 ms) / 1 (max 82 ms), main-thread task time at 10 s 1313 / 1146 ms. The +167 ms is the browser reading the
  +9.0 MB of text (about 18 ms per MB, no script), so that check's bound is now max(60 ms, 10%, 25 ms per MB of library text); if the
  library grows much more, moving it to a page of its own is the way to keep ChargeTime's load as it was.

### v311: story order, the verdicts re-audited, clips without teleports

The runner: "I don't think that the lakilulu clip is mandatory", "for some of these clips you should probably not be teleporting", and
"the feisty text happens in a chapter 3 stage so it should be lumped in before chapter 3 events, but after chapter 2".

**Order.** The library is in story order now, not grouped by area. Each entry has `story` (the GB_StoryProgress value its script runs at,
or first allows it, from the decomp; a fraction orders the lines inside one scene), `story_name` (its STORY_ name) and `chapter`;
`library_data.json` is sorted by `story` and `data.chapters` lists the sections with the first story value of each. A chapter starts at
the previous chapter's STAR_SPRIT_DEPARTED, so the Fice T. / Bootler scene in mac_02 (STORY_CH2_STAR_SPRIT_DEPARTED) opens Chapter 3, after
Tutankoopa and the Ch.2 Peach section. Peach sections sit between their chapters (kkj_16's overheard guards run at
STORY_CH2_BEGAN_PEACH_MISSION: after Ch.2, not Ch.3 as the card said), battles at their fight, optional NPC lines where they first become
available (Fice T.'s Boo-partner lines in each chapter, the "during Ch.3" Toad Town NPCs at the start of Ch.3). `area_order` is gone; the
area is on each card (with the STORY_ name). Sections: Prologue (16 lines) · Chapter 1 (89; 83 in Koopa Koot's card) · Chapter 2 (9) ·
Peach after Ch.2 (2) · Chapter 3 (21) · Chapter 4 (8) · Peach after Ch.4 (2) · Chapter 5 (16) · Chapter 6 (11; the whale home from Lavalava
with Jr. Troopa's beach fight opens it) · Chapter 7 (15) · Chapter 8 (13) · Epilogue (3) · Unused (1). The filters and the search are as
before (the search also matches the area).

**Verdicts** (re-audited against the Any% (No ACE) route, mandatory only when the route cannot avoid it): 43 mandatory -> 39.
- MSG_CH6_00A8 (Lakilulu, flo_13): **optional**. It is the "No" answer to her "please forgive him" (EVS_Scene_LakilesterDefeated:
  ShowChoice, IfNe(LVar0, 0) -> EVS_Lakilulu_SpinyToss, then she asks again); the default "Yes" goes to MSG_CH6_00A9.
- MSG_CH8_005E (Jr. Troopa's transform): **depends**. His turn opens with it below 65% HP; the route keeps him above that and ends the
  fight from there, so it shows only after a weaker turn.
- MSG_MAC_Port_00B4 / 00B7 (Jr. Troopa at the port, mac_05): **depends**. Leaving Lavalava by whale after Sushie joins starts his 4th
  fight on the beach (jan_00: MSG_CH5_0008 / 000C, which stay mandatory: the route rides the whale home); the mac_05 arrival scene runs only
  while GF_MAC01_Defeated_JrTroopa4 is still false (after fleeing the beach fight). The card said "Ch.5 start"; fixed.
- Per-category notes (`cats`, shown on the card) where the runner's other routes differ: Glitchless (the Putrid Piranha laugh is that
  route's read; the Flower Gate seed and the kmr_11 gatehouse switch cannot be skipped without glitches) and Any% English CC (the Player
  First Strike banner is read in both kzn_03 Spike Top fights, US text).

**Clips without teleports** (36 clips, `approach: "natural"`, clip_note "... No teleport (v311)"): warped to the room's real entrance with the
story state, then Mario walked in with stick input (the recording driver, kept outside the repo like v300/v308's: the stick from the real camera yaw, a jump where a step needs
one, the room's floor read from the collision to plan the waypoints), so the camera and the scene are as in a run.
- Mandatory / depends: MSG_MAC_Plaza_002F (mac_01, from the west), the Fice T. / Bootler scene 0022-0029 (mac_02, from the plaza; "Yes" and
  "No" each), Yakkey 00FA / 00FF (dgb_18, along the bedroom to the chest), the Lavalava beach Jr. Troopa 0008 / 000C (jan_00, down the
  beach to the whale), Kolorado's eruption line 010D (kzn_20, up the stone stairs), the Koopatrol ambush 0018 / 001A (kpa_16, up the
  lava-hall stairs), the Goomba Bros. 00C0 / 00C1 / 00C2 (kmr_07), the gatehouse switch 00D8 / 00D9 (kmr_11, jumped on), Kolorado captive
  00BC (jan_22), the Putrid Piranha laugh 00BB (jan_15), Monstar 00E0-00E4 / 00E8 (sam_05, up the ice steps; the room's wandering enemies,
  never in the shot, kept out of the way), and Lakilulu 00A8 (flo_13).
- Optional: the dojo's MSG_MAC_Gate_0017 / 0041 / 0043 and the epilogue's MSG_Outro_0028 (mac_00, up the steps and in through the
  door), the kids MSG_MAC_Housing_0040 (mac_04), the skaters MSG_CH7_00C4 (sam_11).
- Left as they were: the console clips; MSG_Peach_0071 / 0075 (kkj_16: walking Peach in means sneaking past the patrolling guards; the
  teleport stays inside the room, 30 frames before the scene) and the epilogue's Koopa Koot line (optional), with the reason in clip_note.
- Each new clip has the old one's width and frame count and is no larger (2.28 MB -> 2.09 MB for the 36). `media/` 6.43 MB; artifact
  12.32 MB (was 12.52), standalone 11.10 MB, the library alone 8.77 MB.

Tests: `test_v311_shkorder.js` (the data sorted by story, each chapter key from `data.chapters`' ranges, the Fice T. scene opening
Chapter 3, the verdicts, the natural clips; in the page one section per chapter in order, the cards in story order, the area on each card,
the filters and the search), `test_v300_shkclips.js`, `test_v299_shklib.js` (load check as v308 left it; medians of 6, with / without
the library: domInteractive 340 / 247 ms, main-thread task time at 10 s 1204 / 1049 ms (+155, bound 219), script 259 / 270 ms, long
tasks 2 (max 80 ms) / 1 (max 81 ms)), `test_v294_layout.js`: all ok. The library has `overflow-anchor: none` now: with the chapters,
the Mandatory filter and back to All showed cards above the one in view, Chrome's scroll anchoring moved the page, and that scroll
stayed when going back to Any% (No ACE) (v299's "panels as before" check caught it).

## Glitchless: the Putrid Piranha miniboss (ChargeTime v302)

The Category menu's **Glitchless** option has its own route column and capture path (JP only): the Putrid Piranhas' laugh MSG_CH5_00BB
("Gyahohohoho!", jan_15) read off the capture with B held, carried to the battle's first menu, narrowed by Mario's entry animation and the menu
coin's spin phase, then a beep on the final A of T1's Spook (Z to Bow, Spook, all targets) with the plan line "A at +X s: all 4 ~p%, 3 plants ~p%".
Any% (No ACE) is unchanged. Mario's entry read is a shared module (`shared/entry_anim.js`, per-fight references in `shared/entry_anim_data.js`)
for the other fights later. On 15 emulator runs the laugh read, the entry class and the carry were right every time and the planned press gave
the 3 plants or better 15 / 15 (6 all 4) at a 52-53 % mash. Details, files and what is not checked on console: `charge_live/README.md` v302;
test `test_v302_glitchless_putrid.js`.

**v306: Consistent / Fast.** The panel's Spook select: **Consistent** (the default, and 80 / 70 % variants) is v302-v305's plan (the earliest frame
whose 3 plants reach the aim, then up to 3 s on for a likelier all 4); **Fast** is the best frame (the 3 plants' chance, then all 4's) from
39 frames after the menu (the runner's own pace on the 12-17 22:49 clip) through 3 s on. The plan line names the mode and odds
("Fast: A at +1.9 s: 3 plants ~47%, all 4 ~17%" on that clip, "Consistent: A at +17.7 s: 3 plants ~87%, all 4 ~28%"); before a Fast plan
exists it says what it waits on, and a plan too late for the window does not beep. The choice is kept (`tot-gl-aim`) and logged in `glPlan`
(`mode`). `charge_live/README.md` v306; test `test_v305_glitchless_console.js` 1h-1i, 2b-2e.

**v309: Hold the laugh, the mash floor.** New panel row: **Hold the laugh** (on by default, `tot-gl-hold`) - let the laugh print without B,
keep the box open, press A on the page's beep (the clean frame + 52, ~1.7 s). The page reads every open frame (54 on the emulator renders),
so the first coin tick shows as a gap of 2 between two frames' blocks and the menu coin's phase is pinned before the battle; the last open
frame R (the last frame read - 2) moves the close (9 glyphs to R + 2, then 8 / 7 / 6) and the chomps (from R + 9: they start when the
message returns, jan_15 npc.c). A box closed with B held reads as before (R 0). **Mash at least** (50 %, `tot-gl-q`): the runner's "assume
you always hit 50%" - a target flees when its roll is under the floor (no q spread). The coin's spin starts now also weigh by timing
(sd 0.5 frame), which settles the menu tick's +-1 frame (the console's load) in 1-2 starts (12-17 22:49: the true state 54 -> 98 %).
Default Spook: Consistent 80 %. 13 / 13 emulator renders of a held laugh: R, the seed and the coin tick right; the true state on top after
the coin (88-100 %); the press on the page's frame gave the 3 plants every time (6 all 4), every plant roll under 50. Simulated (48 seeds,
the default press spread): held + Consistent 80 % median 10 s from the menu, 3 plants 91 %; + Consistent 90 % 18 s, 92 %; Fast 3.6 s, 63 %;
with a tight press spread (sd 0.6 frame) held + Consistent 95 % 12 s, ~100 %. `charge_live/README.md` v309; test `test_v309_glitchless_hold.js`.

## Glitchless: the Power Bounce fights (ChargeTime v312)

The Glitchless route column now runs in story order: **Big Lantern Ghost** (omo_12) → **General Guy** (omo_15) → the Putrid Piranhas
(jan_15, as before) → **Lava Piranha** (kzn_19) → **Crystal King** (pra_32), each with a row for its shaking line and a row per bounce turn
(the plan line "T1 Bounce ×5 needed: A at +X s, p%"). The route starts on Big Lantern Ghost and moves on by itself when a fight's last bounce
turn is pressed (the Putrid Piranhas 20 s after the Spook); a click on any row puts the route there. New panel (Glitchless: Big Lantern Ghost
etc.): the lock badge, the plan line, the status (Crystal King: the HP left and the "fewest bounces" splits), **Bounce aim** (90 %), **Lava
Piranha partner** (Watt / Bow), **Lava Piranha phase 2** (Ice Power / Fire Shield), **Crystal King: Damage Dodge** (logged only).

How it locks: the fight's line is read off the capture (let it print, keep the box open a second, close it; the v275 generic reader, line
data from held emulator renders: `charge_live/glpb_lines.js`), which gives the seed (the anchor). Every later menu relocks from the
anchor (or from the last lock: a 90 % lock carries the anchor on): every stream position up to 20000 draws on, weighed by the coin's
spin starts of that menu (v309's timing weight). The turns in between (enemy AI, the partner's moves, Mega Shock) are not modelled, so
each bounce turn waits in Mario's menu while the coin is read. Then the plan: P(bounces >= the needed count) for every target-A frame with
your press spread, the earliest frame reaching the aim is beeped (press the target screen's A on the last beep).

The bounce model (`charge_live/gl_bounce.js`, High Caps' cap rule per boss: v 75 Big Lantern Ghost / the tank, 70 Lava Piranha / Crystal
King; the hit and roll frames, the sparks by damage, the lantern's and the Crystal Bits' own draws) matched the emulator on all 151 chains
of the route's own turns. Measured (JP, the route's badges): Big Lantern Ghost first hit 6 (Super Boots 2 + Mega Rush 4), hits on
A + 41 + 39k; the tank 4 (defense 2), A + 52; Lava Piranha 6 / 7 with Turbo Charge, A + 48 after Mega Shock (47 without), phase 2 8 with
Ice Power; Crystal King 9 on T2 (Super Charge +3) and 6 on T3 / T4 (Ultra 3 + Mega Rush 4 + P-Up D-Down 1 - defense 2), A + 49
(+ 46 with the Crystal Bits out), every 27 frames. **The runner's 5 + 4 + 4 does 71** (35 + 18 + 18 >= 70), the fewest-bounces plan.

Emulator end to end (43 runs, every turn: the bounce menu's own coin as spin starts, the anchor 0-20000 draws back, the plan, then the
target A pressed on the planned frame): the needed count 43 / 43 (on -1 / 0 / +1 all 41 / 43). The odds after 20 s of the menu's coin:
Big Lantern Ghost T1 / T2 ×5 95 %, General Guy T5 ×6 89 % (A 5 s later), Lava Piranha T1 / T2 ×4 99 %, T3 ×6 82 %, Crystal King
T2 ×5 91 %, T3 / T4 ×4 ~100 %. The low counts are likely even without a lock (×4 at v 70: 98 %, ×5 at v 75: 85 %); the lock matters for
×6 (blind: ~54 % on the tank, ~33 % on Lava Piranha phase 2).

**Not built:** General Guy's T3 Close Call on the Shy Stack's slingshot (it needs the enemy turn's draw order after Mario's T3 actions;
the T1-T4 turns are shown, not planned). **Open questions for the runner:** Lava Piranha's phase 2 is on fire (jumping on it hurts Mario at
1 HP unless Ice Power or Fire Shield is on): which one does the route use? (Ice Power, the default, makes the first hit 8.) The Bow
route's hit frames (47) and damages are the model's, not emulator-checked. **Untested on console:** everything here - the four line reads
on a real capture, the coin's starts in these battles, the menus counted as separate stretches (the status bar hiding between menus;
General Guy: 8 menus before T5, Crystal King: 2 before T2 - a row click resyncs), the lock carried from menu to menu.
`charge_live/README.md` v312; test `test_v312_glitchless_pb.js`; tools `charge_live/tools/glpb/`.

## Glitchless: Lava Piranha's Bow route checked, T3 ×7 carried from T2 (ChargeTime v313)

The Bow route (Lava Piranha partner: Bow; Super Boots, Mega Rush at 1 HP, Power Bounce, Ice Power) is now emulator-checked on the
route's own turns (`run.py`, 45 / 45 chains, `fixtures/glpb_chains.json` lpb1-3): **T1** A + 47, first hit 6 (×5 = 20); **T2** after Outta
Sight A + 48 (not 47), the kill at the HP T1 left (×5 = 20); **T3** (phase 2, 40 HP) A + 48, **first hit 8** (Ice Power is +2 on the fiery
phase 2: 2 + 4 + 2; the v312 guess was 7), ×7 = 35, Smack ×5 the rest. v312's Watt route T3 is 8 for the same reason (its Turbo Charge
is over by then); Fire Shield would make it 6 (not emulator-checked).

**T3 ×7 is carried from T2.** After T2's kill there is no input until T3's menu (no enemy turn, no partner turn, no text): the chain
goes on one more roll and hit after the kill unless it was already ending, then the phase change draws the same 1346 numbers on the same
frames every time, and the menu opens 613 frames after the last hit. `GLB.lpCarry` gives T3's menu state exactly from T2's (5 / 5
emulator runs, `fixtures/glpb_lp_carry.json`). The page carries every state T2's relock kept × the press spread (T2's own beep) into
T3 and lets T3's coin starts pick among those few hundred (`GLB.carryWeigh`), instead of a 20000-draw window.

Odds for ×7 (blind: 10 % of target-A frames give 7+, 31 % 6+; the runner's "about 2 %" is lower than the cap rule gives):

| T3 coin read | lock | got ×7 (emulator, the plan's frame ±1 by the press spread) | planned p(×7) | p(×6+) |
|---|---|---|---|---|
| 8 s | window relock (v312) | 0 / 6 | ~20 % | ~45 % |
| 20 s | window relock | 8 / 8 | ~59 % | – |
| 2 s, aim 70 % | carried from T2 | 3 / 5 | 61 % | 72 % |
| 8 s, aim 90 % | carried from T2 | 7 / 8 | 93 % | 96 % |
| 20 s, aim 90 % | carried from T2 | 7 / 8 | 85 % | 85 % |

What limits it once locked is the press spread: with T3's state known, the default spread (25 / 50 / 25 %) finds a 70 % frame within
~2 s but a 90 % frame (7+ on A - 1, A and A + 1) only ~14 s in (and in 55 % of states within 30 s); a tight press (10 / 80 / 10 %) finds
90 % in ~1.5 s. So the plan's A comes ~10-30 s after T3's menu at aim 90 % (the Bounce aim select: 70 % beeps sooner). The −/+ on the
panel corrects T1's count (it sets T2's kill). Untested on console: the whole Bow route (the line read, the relocks, the carry's
frame count on real hardware). `charge_live/README.md` v313; test `test_v313_glitchless_bow.js`.

## Glitchless: General Guy's bomb vs lightning (ChargeTime v314)

**The choice** (decomp `battle/area/omo2/actor/general_guy.c` EVS_TakeTurn): only in the tank phase (the waves' turns are the troops');
with the light bulb (ACTOR_ENEMY2, 8 HP) alive and the partner not KO'd, `RandInt(100) < 60` is the lightning, 60+ the bomb (40 %);
no bulb (or the partner KO'd): the bomb, no roll. The tank and the bulb take no turn (no draws), so General Guy's roll is the enemy
phase's first draw. Emulator: on the tank-phase state, a bulb set to 1 HP and bounced on -> no roll, General Guy straight to the bomb;
Mario's Power Bounce does 5 to the bulb on its first hit, so a 2-hit bounce (or Jump ×2) breaks it. **Breaking the bulb makes every
General Guy attack the bomb**, with nothing to time.

**When it is drawn (T5).** After Mario's chain and Watt's Electro Dash, General Guy's first complaint about Electro Dash ("ムキィー!!",
then two pages) waits for A; the roll comes **27 frames after the A that closes his last box**. Nothing between Mario's chain and the roll
draws but the step, the coin and the boxes' printing (79 x rand_int(15)), so the stream on a frame is the same whatever the Watt menu's
wait and the A's (10 emulator runs: Electro Dash's A 10-12 frames apart, the closing A 782-787 and later: the streams join again and the
canonical stream gave the roll on 9 of 11). It parts only when a box's printing moves across a coin draw (a long Watt-menu wait, 75 frames;
unhurried printing, A every 90 frames), because the coin's value then changes. So the bomb **can** be steered by the timing of that last A
alone, from T5's lock - but only if every earlier press of the turn (Electro Dash's target A and the A's through the text) is on the
page's canonical frames; a free press shifts the printing and, about one time in ten to five, the coin. **Not built on the page:** it would
take beeps for Electro Dash's A and all three text boxes; the panel shows the rule and the bulb instead (General Guy's info row). T4
(the tank arriving after the last wave) can also end with a tank-phase attack whose roll follows General Guy's arrival text the same way;
not measured. Odds: 40 % bomb per attack blind; 100 % with the bulb broken; with T5's lock and canonical presses each closing frame is
known (about 4 frames in 10 are bomb frames, so the next one is usually within ~0.1 s; with the 25 / 50 / 25 press spread a frame with
bomb on A - 1, A, A + 1 comes ~6 % of frames, ~0.5 s).

**The T3 Close Call** (rand_int(100) < 30 at HP < 6 on the Shy Stack's slingshot) is still not built: it is drawn in the waves' enemy phase
after Mario's Jump ×2 and Power Shock (their action commands and damage draws, the troops' AI, the camera), with no lock in T3 (no Power
Bounce turn before T5) - not cheap. Untested on console: all of this. `charge_live/tools/glpb/gg_roll.py` (the canonical stream's roll per
frame), `gg_t5_template.json`.

## Glitchless: General Guy's bomb steered by one beep (ChargeTime v315)

The runner: breaking the light bulb costs a turn, so it is not used (the General Guy row says so). New setting **General Guy bomb**
(`tot-gb-ggbomb`): **off** (default), **quick**, **sure**. With quick / sure, after T5's Power Bounce press the page plans **one beep: the A
that closes General Guy's last text box** (his roll comes 27 frames later); every other press - Electro Dash's target A, the A's through
"ムキィー!!" and his two pages - is the runner's own pace.

The model (`GLB.ggSim`): from Mario's chain to the roll only the step, the coin and the text's printing draw: "ムキィー!!" 6 glyphs from
Electro Dash's A + 215; page 1 (38) from the A closing that box + 8, one a frame; page 2 (5 from its A + 13, 30 from + 28); an A while a
page prints prints 12 a frame from then (page 1 from its A + 6, page 2 from + 8 at the earliest), a segment's end ending the frame. It gives
the roll's frame and value on **13 / 13 emulator runs** (`fixtures/glpb_gg_rolls.json`: Electro Dash's A 357-422 incl. the 75-frame Watt
wait, text read slowly, hurried, mashed every 6 frames). The planner (`GLB.ggPlan`) samples the runner's pace (Watt's menu 1.5-7 s, a reader
or a masher, pages hurried or not) for every kept T5 state and Mario's press spread, and picks the closing frame with the best bomb chance
on -1 / 0 / +1 - after page 2's end for nearly every pace (85th percentile), since the page cannot see the text.

Emulator end to end (`tools/glpb/gg_e2e.py`: T5's coin 20 s -> relock, Mario's press, then the sampled pace, the last box closed on the beep
+ the press spread): **quick 8 / 13 bombs (62 %), sure 24 / 30 (80 %)** - incl. the forced 75-frame Watt wait 6 / 8 and slow text 8 / 8;
blind 40 %. **The catch: the beep has to wait for slow paces**, so the runner holds the last box ~4-5 s (quick) to ~9 s (sure) past a
typical pace's end, against the bomb's 2.83 s; the status line shows the expected gain (2.83 x (p - 0.4) - the hold), about -2 to -4 s.
More beeps do not lift the ceiling (~87 %: the closing press's own spread); a beep on Electro Dash's A with mashed text shortens the hold to
~3 s at ~76 %, still a loss. It pays only if the page could see page 2 finish (not built) or the runner's pace were fixed. Hence default off.

**T4:** no roll to steer: the tank's arrival (the last wave beaten during Mario's or the partner's move) ends that turn straight into the
next player turn (emulator, every draw logged: no enemy phase, no General Guy roll). Untested on console: all of this.
Test `test_v315_gg_bomb.js`; tools `charge_live/tools/glpb/gg_e2e.py`, `gg_plan.js`.

## Glitchless: the endgame - Jr. Troopa's Close Call and ×7, Hallway Bowser ×5 + Close Call + ×5 (ChargeTime v316)

The route column goes on after Crystal King in story order: **Duplighosts** (Spook, no plan) → **Jr. Troopa** → **Hallway Bowser** →
**Final Bowser phase 1** → **phase 2** (route notes). The runner's setup: 10 max HP, P-Up D-Down, Parakarry Super (Bow Super, Ultra
Boots, Mega Rush, Super Charge, Power Bounce, Close Call). Built on `charge_live/tools/gl_end/REPORT.md` (rounds 1 and 2), re-checked here.

**Jr. Troopa, plan A** (T1 Charge, Bow Do Nothing, no block: 10 → 1 HP; T2 Charge, Bow Do Nothing → Close Call; T3 Bounce ×7). The lock:
Jr.'s line "マリオっ 見つけたゼーーーーーっっっ" (page 2) read held with Any%'s template (`shake_data.js` 'jr'): off synthetic captures of a
held emulator render it gives one seed on the emulator's stream (the page now reads only the pictures showing every glyph when 8+ do: the
first picture, one glyph still printing, had read a bit wrong); the line is ~700 draws before the first menu with B held (Any%'s carry
spec), ~2000 held - inside the first relock's 20000. Then every menu relocks from the last one: the turns' own draws are known
(emulator, `tools/gl_end/erun.py`, 11 runs: the Super Charge 110-116 draws, Bow's menu on its A + 154; Jr.'s hit sparks 11, Mario's menu on
Bow's A + 110; with a dodge only the roll, Mario's T3 menu on Bow's A + 94), so a menu's window is D frames + the coin + those draws (~30
positions instead of 20000), and a menu short of 90 % carries all its states (up to 400, each weighed) to the next: the menus' starts add
up. **The beep on T2 is Bow's Do Nothing confirm** (the roll `rand_int(100) < 30` on it + 26); no beep under 70 % while the menu is under
45 s old (a miss kills). **T3: Bounce ×7** (first hit 12 with P-Up D-Down and two Charges: 63 ≥ 60) planned from the T2 press, its menu
in a window of ~13 positions.

**Hallway Bowser** (no line): the lock is carried from Jr. Troopa's last press (its states; the first menu's window D - 60 .. D + D / 24 +
6000: the victory, the walk, the hallway text). T1 Bounce ×5 (first hit 7, A + 48, every 27, v 65), then **Bow's Do Nothing on a beep for
the Close Call** (Bowser's AI on it + 13: RandInt(80) / RandInt(60); the roll on the AI + 54 / 70 / 55 for Body Slam / Claw / Fire; T1 has no
recover draw at 1 HP), then T2 Bounce ×5 (the kill at what T1 left: the − / + on the panel corrects T1's count).

**The model** (`GLB.ccRoll / ccRows / ccPlan`): every Close Call logged on the emulator, from the partner menu's state: **21 / 21 rolls
exact** (Jr. 11; Hallway: Body Slam 2, Claw 2, Fire 6). **Emulator end to end** (`tools/glpb/e2e_end.py`: the emulator plays the fight
from its first menu while the page module gets the coin's starts of every visible menu; the runner waits 20 s in the first menu, 3-6 s in
the others, waits on the confirm's screen for the beeps and presses on them ±1 frame):

| | step | got | the page's p | wait in that menu (median) |
|---|---|---|---|---|
| Jr. Troopa (18 runs) | T2 Close Call | **18 / 18** dodged | 0.93 | 13 s |
| | T3 ×7 | **17 / 18** | 0.91 | 25 s |
| Jr. Troopa, 8 s in the first menu (6) | Close Call / ×7 | 6 / 6, 5 / 6 | 0.95 / 0.89 | 21 s / 22 s |
| Hallway Bowser (14 runs) | T1 ×5 | 13 / 14 | 0.93 | 22 s |
| | T1 Close Call | **14 / 14** | 0.95 | 14 s |
| | T2 kill | 14 / 14 | | 10 s |

Blind: the Close Call 29.7 %, Jr.'s ×7 10.4 %. The waits are the cost: the ×7 frames are rare (aim 90 % is reached late), and the Close
Call waits for the menus' starts to settle; a T3 ×7 wait of 25 s against the safe route's 15-25 s saving is close to even (REPORT.md).

**Final Bowser** - route notes only: **phase 1** T1 Close Call (AI + 12, the roll + 52 / 62 / 55) is not built: the relock would need the
lightning's phases (Any% reads them from the fade). **Phase 2, plan B** (T1 Peach Beam, T2-T4 Bounce, Shell Shot each turn): no beeps - there
is no lock source in phase 2 on this route (Any%'s is the T1 Super Charge read; the cutscene before phase 2 does not carry a lock), so the
Fire Breath / Close Call / Star Rod beeps cannot be planned. The panel's **Phase 2 HP** box gives the kill math: the T2-T4 bounces that kill
on T4 with four Shell Shots (4 each; first hit 6): ×4 / ×4 / ×4 = 54 kills up to 70.

**Untested on console:** all of it (Jr.'s line on a real capture, the windows, the carried states, the beeps). Test
`test_v316_glitchless_end.js`; tools `charge_live/tools/glpb/e2e_end.py`, `e2e_page.js`, `e2e_replay.js`, `end_fixture.py`.

## Glitchless: the risky Final Bowser - phase 1 ×5 + Close Call + ×5, phase 2 locked from T2's Charge (ChargeTime v317)

The runner's plan: **phase 1** T1 Bounce ×5; Shell Shot - Close Call · T2 Bounce ×5; Shell Shot · T3 Star Beam; **phase 2** T1 Peach Beam;
Shell Shot - peril · T2 Charge; Shell Shot - Close Call · T3 Bounce ×6; Shell Shot. Setup: 10 max HP, P-Up D-Down, Parakarry Super (Shell
Shot 4), **and Damage Dodge - the HP path needs it**: Bowser's phase 2 T1 Fire Breath does 11, guarded 10 (Mario 10 → 0); with Damage
Dodge guarded 9 → 1 HP (emulator). Everything below is emulator-measured (JP) or the page's own end to end; nothing is tested on console.

**HP and the kill** (emulator): phase 1's bounces and Shell Shots count - ×5 + ×5 (first hit 6 at 1 HP: 20 each) + two Shell Shots leave
Bowser **51** for phase 2. Phase 2: T1's and T2's Shell Shots → 43 at T3; T3's first hit at 1 HP with the Charge is **9** (9, 8, 7, ...),
so **×6 = 39 + T3's Shell Shot 4 = 43: exactly the kill**. Phase 1 short of ×5 + ×5 moves it: ×5 + ×4 needs ×7, ×4 + ×4 ×8 (the panel
works it out from phase 1's counts, or from its Phase 2 HP box). The Star Beam does no damage. Blind: ×5 at v 50 13 %, ×6 at v 60 7.8 %,
×7 1.4 %.

**Phase 2 T1 "peril" - blind, no lock exists yet.** At 51 HP the "まだまだ" box comes on T1 (47 HP, under half): Bowser's AI is on the A
that closes it + 9 (the recover check, then RandInt(80) / RandInt(60)): Fire Breath 50 %, Body Slam 25 %, Claw 25 %. **Guard the Fire
Breath** (→ 1 HP), **take the Body Slam unguarded** (→ 1 HP; it takes away Jump 1 time in 3 - guarded leaves 3 HP: no Mega Rush), a Claw
fails either way (guarded 3 HP; unguarded 1 HP and the poison kills at the turn's end): **67 % blind**. The page asks which T1 attack it
was (Phase 2 T1 attack: the attack he cannot repeat on T2).

**Phase 2 T2 - the Charge's rays lock it.** The route's Charge is the same energy_in_out as Any%'s Super Charge (its A + 13 / + 16, the
stage lightning drawn first in its frames), so the page reads it with **Any%'s Final Bowser reader (profile fb2)**: on an emulator render
of this T2 Charge (Parakarry out, the Peach Beam used) through the capture simulation, fed to the page in the Glitchless category, it
locked with the true state and its lightning phases among its 506 states. Then everything to T3 is modelled (the lightning, Parakarry's
reticle on his target A + 19, the shot's sparks, Bowser's AI on the release + 62 with the Star Rod check, the Close Call + 55 / 62 / 52, the
T3 menu + 134 / 83 / 101): Parakarry's menu's coin narrows the read's states, **the beep is the Shell Shot's release** (pick Shell Shot,
target, hold the stick; let go on the beep), and **T3's Power Bounce** is planned from the carried states (the count that kills with the
Shell Shot after it), the T3 menu's coin narrowing them again.

**Phase 1 - the lock carried from Hallway Bowser, the lightning from the fade-in.** The page watches the battle's fade-in (as Any%'s
fade watch) for the lightning's phases, relocks phase 1's first menu from Hallway Bowser's last press (a ~6000-draw window, every
lightning phase the fade allows, sliced), then carries every menu's states (with their phases) through the turns: **T1 ×5** (no beep
under 60 % for 45 s), **the Close Call beep on Parakarry's release** (AI on the release + 61, the roll + 52 / 62 / 55), **T2 ×5**.

**End to end** (emulator, `charge_live/tools/glpb/e2e_fb.py`: the page module fed the visible coin; Parakarry's stick held from his target
A to the release; presses ±1 frame; waits are the median time in that menu):

| | step | got | page's p | wait |
|---|---|---|---|---|
| phase 1 (23 runs) | T1 ×5 | 18 / 23 | 0.7 | 20 s |
| | T1 Close Call | 19 / 22 | 0.92 | 17 s |
| | T2 ×5 | 17 / 18 (+1 harness timeout) | 0.95 | 23 s |
| phase 2 (24 runs, the read as the reader keeps its true pattern) | T2 Close Call | **23 / 24** | 0.94 | 9 s |
| | T3 kill (×6 + Shell Shot) | **22 / 23** | 0.77 | 22 s |
| phase 2 (12 runs, + 54 read-like decoy seeds: ~2000-3400 states) | T2 Close Call / T3 kill | 11 / 12, 7 / 11 | 0.93 / 0.81 | 11 s / 20 s |

**Joint, rough:** phase 1 ~0.65-0.7 (×5, Close Call, ×5), phase 2 0.67 (T1 blind) × ~0.95 × ~0.65-0.95 ≈ 0.4-0.6, so ~0.3-0.4 for the
whole ending against ~0.01 % blind (13 % × 30 % × 13 % × 67 % × 30 % × 8 %). **Time:** phase 2 saves two of the safe ending's five turns
(Bowser's two attacks, the Life Shroom, the Repel Gel, the Electro Dashes: roughly 25-35 s) but spends ~30 s waiting for the Close Call and
the ×6; phase 1 saves Outta Sight's animation (~5-6 s) and the Watt switch (~2 s) but waits ~60 s over its three steps. **On these
numbers the risky ending is not faster than the safe one;** it only wins if the waits shrink (a lock already in hand: phase 1 needs a
better first lock than the Hallway carry and the fade give).

**Not built / open:** the phase 1 fade-in's offset on console (±4 frames searched), bolt reads (Any%'s fbbolt) to pin the phases, the
"まだまだ" box on T2 instead of T1 (phase 2 HP 54+: its closing A becomes T2's lever; no beep then), Parakarry's 90-frames-untouched
rand_int(100) (hold the stick at once). Tests `test_v317_glitchless_fb.js` (and v316's route check updated); tools `charge_live/tools/glpb/`
`p1_run.py`, `p2_run.py`, `p1_load.py`, `e2e_fb.py`, `fb_cc_check.js`, `gl_fb2_read.js`.

## Any% (English, Crooked Cartridge): the 12-18 18:29 console attempt - the banner was never looked at; Kolorado read (ChargeTime v320)

On the runner's attempt the page never saw either First Strike banner: their region (console capture px) went through the render-px map
(`shkBox`), 26 px left and 9 % too big. Both fights were blind presses (the make had ~80 % odds, the fail ~45 %). Fixed (`ecBox`); fight 2's
banner after fight 1's make (world draws on every frame) now reads too (verify's span 16 a frame, the unread frames' own world draws), and
**Kolorado's "Yaaaah!!!" is read** off the glyphs' bottom edges (one seed, carried to fight 1's banner). Details: charge_live/README.md
"v320". Test `test_v320_encc_1829.js`.

## Any% (English, Crooked Cartridge): the 12-19 08:35 / 08:39 runs - no late beep moves, D after a make, a frame strip (ChargeTime v321)

08:35's fight 1 failed after the coin moved the beeps to 1.8 s ahead (all three beeped; the runner pressed 9 s later, blind); 08:39's fight 2
failed after a late move onto a tick that fails on the true state (the coin weighed at the wrong tick -> picture offset after fight 1's
make, and frame 39's world draws mis-modelled). Now: moves keep 2.5 s+ of lead and only when the old frame fell under the Aim (or an earlier
one reaches it); the coin fits D with its phase (after a make from D 0); frame 39 draws 1 + two frames' world draws; the English panel has a
frame strip; clicking Kolorado's row restarts the attempt. Details: charge_live/README.md "v321". Test `test_v321_encc_runs.js`.

## Glitchless: console reads fixed (Lantern Ghost, Crystal King, Lava Piranha); one panel; Normal / Risky route; the Spook's Quick mode (ChargeTime v323)

The runner's 12-19 console clips: the Lantern Ghost (twice, B held) and Crystal King (mashed through page 3) lines showed whole for one or two
game frames, and the page took only whole pictures, so no seed fit (Crystal King's best picture, 39/42 glyphs at 0.62, also missed the start
gate). Lava Piranha's held line was read, but the game drops frames while a box is up (one game frame on 2-4 captures, read a little
differently), so the pictures' times miscounted the frames. The seed the runner's clips show under the game confirmed it: each picture's bits
were right; only the frame count between them was wrong. Now the watcher keeps the line's printing pictures, merges the copies of one game
frame and tries the reads in order (whole / printing / printing from the first glyph seen / v316's). A line that closes without a whole
picture is read when it closes. Results: Lantern Ghost 2, Lava Piranha 2 and 3 on the overlay's seed; Lantern Ghost 1, Lava Piranha 1 and
Crystal King one seed each (no overlay). General Guy with B held (1.5 game frames) cannot be read: hold his box open. The Glitchless page
shows only the current fight's panel (the Spook panel on the laugh / Putrid rows), both at one fixed height. Tabs at the top of the route:
Normal (Lava Piranha with Watt; the endgame's safe plan as notes) / Risky (Lava Piranha with Bow; the v316 / v317 endgame plans). The Lava
Piranha phase 2 and Damage Dodge controls are gone (Ice Power always). The Spook has a Quick mode: the best frame in 6 s (simulated: ~5 s
from the menu, 3 plants ~76 %, against Consistent 80 %'s ~10 s, 27 s at the 90th percentile, ~91 %). Details: charge_live/README.md "v323".
Test `test_v323_console_reads.js`.

## Glitchless: Lava Piranha's first menu relocks near the line; Huff N. Puff on the route (ChargeTime v324)

Lava Piranha's relocks never settled (top 0.3 %): after the line they scanned 20000 draws x the coin's 5 phases against the 3-8 coin starts
a quick console menu gives. The seed overlay on the runner's clips put the first menu 180-220 draws past the line's frames (+1 a frame), so
the first menu now relocks in that window (~450 candidates): on 09:24's starts the top state lands on the overlay's (44 % after 14 starts;
the old window: 0.9 %, elsewhere). Later menus relock as before (or from a carried lock). Huff N. Puff (flo_21) is on the route after General
Guy, its plan as notes from the route tab (Normal: Parakarry; Risky: Sushie); no lock or beep yet. Test `test_v323_console_reads.js` 1b, 3a-3b.

## Glitchless: Lava Piranha's Triple Close Call (for fun); every beep 1 s after its plan shows (ChargeTime v325)

An opt-in "Triple Close Call (for fun)" on the Lava Piranha fight: T1 Mario bounces first (no Mega Shock / Outta Sight), then the partner's
Do Nothing on the page's beep; Lava Piranha and both Lava Buds attack Mario, and each Close Call roll (K + 72 / 182 / 326 after the Do
Nothing A, emulator-measured, Watt and Bow alike) has to dodge: blind 2.6 %, the beeped frame ~42-75 %. On the emulator end to end 15 of 20
runs got all three (the misses: the press spread). Every planner that beeps now plans a new plan's frame so its first beep comes 1 s after
the plan shows at least (was 0.5 s: Lead time 1.5 s minus two beep gaps). charge_live/README.md "v325"; test `test_v325_lp3cc_lead.js`.

## No freezes on the live paths (ChargeTime v326)

The long searches that froze the page during runs now run in Web Workers (Blob URLs of the page's own code) or got cheaper, with the
same states, seeds and plans: Final Bowser T3's re-lock (08:55: 1883 ms -> under 110 ms of main-thread work), Jr. Troopa's shaking-line
solve (843 ms -> 0), the Glitchless relock + plan per coin start on a later stretch (150-345 ms -> ~60 ms), the Spook's Consistent table
(3-4 s -> ~1.2 s, no long task). charge_live/README.md "v326"; test `test_v326_nofreeze.js`.

## No freezes in Final Bowser (ChargeTime v327)

The rest of Final Bowser's long main-thread tasks on the 08:55 log (150-253 ms: `fb14CatchUp`, `fb14ReaderRearmed`, `boltReadDrop`,
`boltOnset`, `fb14CarryFreshHeld`, `entryWindow`, `fb14T6Cands`, `fb14ChgCands`, `fbStreamHistFirst`, `chargeMaps`, `coinPhaseDraws`) are
gone, with the same states, seeds and plans: every search worker got the Charge's maps (13.4 MB) in one task - now one worker a task, moved
as copies; Mario's match a picture a task; T1's fresh lock and T2's carried check run in slices before the lock, which takes them when
nothing changed, and the confirms seen before a late lock go on in the next task; T6's first plan is a job on the lock's own time; the T6
confirm's T7 states take Bowser's turns made ahead while the beeps count down; the T6 / T7 model 2-4x cheaper; a bolt read's pictures a
task each. The 08:55 phase 2 replay's longest task: 650-930 ms -> under 100. charge_live/README.md "v327"; test `test_v327_nofreeze2.js`.

## Glitchless: Huff N. Puff - every Charge read, the bounce menu relocked, ×5 / ×7 beeped (ChargeTime v328)

Huff N. Puff now plays: the reader reads every Charge of the fight (Normal: T1-T3, Risky: T1-T2) and the bounce turn (Normal T4 ×5, Risky
T3 ×7) gets a plan, beeps and the timeline. The runner's console clip (12-19 16:15) was unreadable with Any%'s reader (the cream cloud floor,
the camera's zoom at the hide, a third of the rays' frames dropped by the console): the Huff profile reads each pixel's darkest channel,
triggers on the bar's hide (frame 3 is 13 frames after it) and keeps a 4x bigger stage 1; both of the clip's Charges lock (404e32d2,
2916e6a0: 458 draws apart, each confirms the other). Huff's own moves and the bounce were measured on the emulator: no AI draws (a fixed
rotation), his attacks' draws, and the Tuff Puffs every hit summons (in the bounce model: 20 chains frame-exact); Mega Rush's +4 checked.
The coin stays on screen through his turns, so the bounce menu (found by the battle menu's wheel) relocks from the last lock in the draws his
turn makes. Simulated: Risky ×7 ~90 % after 8 s of the bounce menu's coin (blind 10 %), Normal ×5 ~100 % (blind 67 %). Not checked on
console beyond the two Charges' locks. charge_live/README.md "v328"; test `test_v328_huff.js`.

## The Charge reader after a late or a false trigger (ChargeTime v327.1, merged into v328; High Caps too)

The runner's HighCaps v37 Final Bowser phase 2 Super Charge log (12-19 16:09) lost four Super Charges. One read triggered 3.5 frames late
(the burst crept up over three frames) and ended "not seen: no Mario" though Mario stood 250 ms before the trigger: the reader now looks
for Mario standing before the trigger and reads again from four frames after it (`chargeTrigLate`). One read triggered on the Jump menu
opening, 1.1 s before the confirm; the confirm's bar hide came inside that capture and the burst after it went unread: a bar hide inside a
capture now gives that capture up and arms the reader from the hide (`chargeHideRestart`). And after a false trigger (a menu's flash) the
reader waits the burst window from that flash, not from the bar hide. Reads that already worked do not change. charge_live/README.md
"v327.1"; test `test_v327_1_charge_retrigger.js`.

## Any% (No ACE, Ultra Boots) Final Bowser: T3 planned when T2 goes wrong (ChargeTime v329)

The runner: "work on the T3 plan when T2 goes wrong". On the 12-19 08:55 run T2's Body Slam hit and T3 had no plan at all. T3 has no
Charge of its own (it is the Jelly turn), so when the states carried into it do not fit, its only lock is a re-lock from T2's lock. T2's lock
was the quick one on T1's states alone: T2's own full read (its fits and the aura pattern over T1's and T2's rays) was stopped 2 s before
the press so as not to stall the beeps, and thrown away. After the hit nothing T1 had carried fit the coin: re-lock doubt 0.997, "No edge",
and T4's Charge matched none of them. Now that stopped read runs again right after T2's press (in the background, done 0.4-2.3 s later; the
Jelly comes ~18 s after it) and its states go into T2's snapshot, which only T3's re-lock reads; T3's re-lock waits for it (8 s at most) and
re-runs if it lands late. On the 08:55 log replayed on its own clock T3 now re-locks (253 states) and plans with 3 beeps (1701 or 1856,
65-68 %, depending on when the plan is made), and T4's Charge matches 500 of the 516 states carried from T3 (before: 0). Of T3's states that
fit what happened next (the runner's press on 1654, the claw's miss, T4's seed), Bowser misses on the planned frame for all; the press the
runner made was a 14-36 % frame on those states (it worked). When T3 still cannot be locked the page says "No T3 plan: ..." with the blind
odds. A T3 whose carried states fit plans exactly as before. charge_live/README.md "v329"; test `test_v329_t3_rescue.js`.

## Any% (English, Crooked Cartridge): Kolorado's jungle shout - read, but not on the route (ChargeTime v333)

The runner's two clips (12-20 09:16) are both pages of Kolorado's shout while the Spear Guys hold him (US MSG 0x1000BC: "Yaaaaaaargh!!",
13 shaking glyphs, then "Yeeeeek! / H---E---L---P... HELP!!", 30). Both shake ([Shake], 2 draws a glyph a frame after the step) and each clip
reads one seed (page 1: 54 frames, page 2: 57, every bit fit). They are not added to the route column: the next read is his "Yaaaah!!!" at
Mt. Lavalava, the rest of the jungle, Raphael and the zip line later, too many unknown draws to carry the seed. The Shaking text library's
card says so. charge_live/README.md "v333"; test `test_v333_kolorado_jungle.js`.

## Any% (English, Crooked Cartridge): Kolorado's jungle shout read and carried to his "Yaaaah!!!" (ChargeTime v337)

The route goes from the shout (US MSG 0x1000BC, "Yaaaaaaargh!!" / "Yeeeeek! / H---E---L---P... HELP!!") out of bounds straight into the
volcano, so its seed carries: on the runner's 09:16-09:18 attempt his "Yaaaah!!!" came 2739 draws after page 2's end (~70 s). The page reads
the shout (row "Kolorado: held by the Spear Guys" above the route column) and finds his line within 65536 draws of it, so his read is
instant instead of a 5 s search. charge_live/README.md "v337"; test `test_v337_jungle_carry.js`.
