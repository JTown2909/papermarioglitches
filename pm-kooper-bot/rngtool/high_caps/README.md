# High Caps: Lakilester and Blooper

## Lakilester (Flower Fields): the background flowers are a seed read

**Yes, the flowers are a usable RNG read**, and a stronger one than the coin.

- **The fight:** battle 0x1905 (area FLO2, formation 6, the actor `spike`, debug name "ジョナサン？"), stage flo_01.
  Lakilester: 50 HP, defence 0, `powerBounceChance` 75, an empty idle script.
- **The flowers:** flo_01's pre-battle script runs `EVS_RandomFlowers_Background` (decomp `battle/common/stage/lib/RandomFlowers.inc.c`)
  for the whole battle. Every spawn draws, from the global RNG (`RandInt` → rand_int):
  `rand_int(250)` x, `rand_int(40)` z, `rand_int(30)` life, `rand_int(20)` wait; the next spawn comes 20 + wait frames later.
  The flower effect (type 0) draws nothing itself; it rises 1.4 units a frame and vanishes after 90 + life frames.
- **Nothing else draws** in the battle menu or the Power Bounce target screen (emulator, `laki_idle_log.py`, 600 frames):
  per frame only the flowers, the HUD coin shine (`rand_int(100)`, next coin +48 if >= 70 else +24) and the frame step `rand_int(1)`.
  Same-frame order: flowers, roll, hit, coin, step.
- **What a flower shows:** its spawn frame (to the frame, from the rise), x (from where it rises: fit sd 4.4 px, about ±3 units),
  z (weakly, ±10–20), life (from when it vanishes), and the wait (the gap to the next spawn). Projection fitted in the emulator
  (glide64, 640x480): sx = 331.1 + 1.544 X + 0.067 Y + 0.226 Z, sy = 321.4 − 1.567 Y + 0.166 Z, with X = x − 125, Y = 10 + 1.4 t, Z = z − 100.
- **Seeds left over all 2^32** (`laki_flower_info.c`, coin schedule known):

  | Read tolerance | after 1 flower | 2 | 3 |
  |---|---|---|---|
  | x ±3, z ±6, life ±1 | 117k–175k | 7–8 | **1** |
  | x ±6, z ±20, life ±2 | 1.5M | 556 | **1** |

  A spawn comes every 20–40 frames, so three flowers take about 2–4 s on the menu. With the coin schedule unknown, three flowers
  leave 11–15 seeds (`laki_flowers.js` search on noisy reads; the true seed was always among them) and a fourth flower or the coin
  shines settle it. The page's coin read works here too, as a second source.
- **Video:** `videos/laki_flowers_3seeds.mp4` (the same 10 s of the menu at three seeds: different flowers each).

### Lakilester's Power Bounce (emulator-verified, 14 of 14)
Target-screen A on frame d; hits on d + 44 + 26k; press A on d + 40..43 + 26k before each landing; cap rolls `rand_int(100)` on
d + 69 + 26k, passing while value <= c_k with c_0 = 150, c_{k+1} = floor(c_k · 75 / 100) (150, 112, 84, 63, 47, 35, 26, 19, ...);
a failing roll still counts the next hit (bounces = k + 2). Each hit draws `rand_int(359)` 6 / 8 / 10 / 11 times for damage < 3 / < 5 / < 9 / >= 9.
`laki_model.js` (`bounces(S, f0, d, dmg0, hp)`) matches the emulator on 14 random seeds and confirm frames (`laki_pb_log.py`, 1 damage, HP set to 127).
Only 1-damage hits were checked; the shard counts for bigger hits are the phase 2 model's.

Odds per frame (20,000 random states, 1 damage): 6+ 54%, 7+ 26%, 8+ 9.2%, 9+ 2.4% (1 in 41 frames), 10+ 0.49% (about 7 s of
frames), 11+ 0.13% (26 s), 12+ 0.01% (about 5.5 min). Two bounces are free (c >= 100), so 4 is the floor.

## Blooper
The Blooper menu and target screen draw nothing but the coin and the step (powerbounce/README), so the coin is its only read. The
High Power Bounce Manipulator page (powerbounce/) already locks it from the coin shines and plans with `blmodel.js` (emulator-matched:
threshold 90, 97 with Dodge Master; hits d + 51 + 26k, rolls d + 76 + 26k; verified 60 of 60 there, up to a 29 cap in the emulator).
High Caps reuses that model: `hc_ext.js` registers `blooper` with `blBounces`. No new on-screen read was found for Blooper.

## Files
- `laki_model.js`: the flower / coin / step model and the Power Bounce predictor.
- `laki_flowers.js`: the flower tracker (picture → spawn frame, x, z, life) and the seed search.
- `hc_ext.js`: `HC_BOSSES.laki` / `HC_BOSSES.blooper` in high_caps.js's interface; the lock pipelines call `hcxSetLock(id, lock)`.
- `test_laki.js`: the model against the emulator runs.
- Emulator (run from /tmp/claude-0/pm/bot1, `PYTHONPATH=.`, `M64P_DBG=1`): `laki_battle_state.py 1905` (AC=1 PB=1: action commands and
  Power Bounce set before the battle — set during it, action commands stay off), `laki_idle_log.py`, `laki_pb_log.py`, `laki_flower_render.py`,
  `laki_flower_info.c`.

**Not done:** the tracker is checked on emulator pictures only, not on a console capture; it is not yet wired to the page's capture
loop (the lock pipeline that feeds `hcxSetLock('laki', ...)`), and the search takes 40–55 s in plain JS (a wasm or worker version
like the Charge kernel would cut that).

## In the High Caps page (live)

The High Caps page (`build_page.py` -> `high_caps*.html`) now runs Lakilester and Blooper end to end. Only the High Caps
build carries these files (an extra `<script id="hc-extra">`); the Time Out Timer is unchanged.

- **Lakilester:** every capture frame the full game picture (the purple frame's 320x240 raster, sampled at 160x120) goes
  to `lakiFlowerTracker`. A tracked flower's spawn frame is the track's first frame when it starts at the spawn height
  (the rise alone cannot separate the spawn frame from z); x comes from all its points at z 20 (within +-3); z is too rough
  at this size and is not used by the search. After 5 flowers (setting) `lakiFastSearch` (`laki_search.js`) runs in
  workers: x and the next spawn's wait (+-1 frame) pick contiguous seed ranges, a 2^16 sorted table of A^3 * lo turns the
  wait constraint into one binary search per 65536 seeds, every later flower's x and wait is chained through affine
  jumps (0-2 coins between), and the few survivors are checked exactly over the coin phases (from the shines when seen).
  Synthetic frames: the true state is found every time, 2-18 states, 3-6 s single-threaded on a loaded machine (split
  over up to 4 workers in the page). A later flower prunes the locked states. Coin hidden (an action) -> read again.
- **Blooper:** the page's coin shines go to the High Power Bounce Manipulator's lock (the core's `searchShineStart` in
  workers once ~36 bits are seen; frame 0 = the last shine's draw frame, coin due). In the page test: 34 shines -> the
  true seed in 11 s.
- **Plan:** Plan & beep (or Space), or by itself while the target screen shows: every state's bounce count on the
  frames from now + lead over the look-ahead, the target cap (or Auto = highest at Best chance) with the learned press
  spread, three beeps on the chosen frame. Enemy HP / first hit default to 50 / 1 (Lakilester) and 30 / 1 (Blooper).
- **Not verified on console:** no console footage of the Lakilester fight exists yet. The flower colour thresholds,
  smallest size and flowers-before-search are settings (Flower detection), every tracked flower is logged
  (`hcxFlower`), and searches (`hcxLakiSearch`) and plans (`hcxPlan`) too, for tuning on the first real capture.
- Tests: `test_high_caps_live.js` (synthetic Lakilester capture -> lock -> plan, 3 seeds; Blooper shines -> lock -> Auto
  plan; both pipelines inside the built page).

## Lakilester route mode (the runner's fight, Normal Boots)

**The fight (decomp `battle/area/flo2/actor/spike.c`; "spike" / ジョナサン is Lakilester):** Lakilester alone, 50 HP, defence 0,
`powerBounceChance` 75. His only attack is Spiny Toss, 4 damage (one less with a guard); his turn draws RNG (the miss roll and
effects), so no seed carries from one Mario menu to the next. Every Mario menu re-reads the flowers (the coin hides during an
action, which restarts the read): 5 flowers is about 3-7 s on the menu plus the search (3-6 s here), less with fewer flowers.

**Damage on the runner's loadout (confirmed: Normal Boots, Power Bounce, Sushie normal rank):** every Power Bounce hit does 1
(`power_bounce.c`: jump power 1, never below 1) and costs 3 FP. Belly Flop does 3 with the action command (1 without), 0 FP.
Squirt (normal rank) does 3 / 4 / 5 by the mash (<= 40 / <= 75 / more), 3 FP. Whacka's Bump restores 25 HP and 25 FP.
The runner's route `B+BF, B+BF, B+BF, W+SQ, B+SQ` (8/8/8 bounces, Whacka, 7) is exactly 50: Sushie 19, bounces 31.

**What the bounces can be (`laki_model`, 800 random states, the learned press spread sd 0.96):**

| Plan | Mean bounces | 8+ | 9+ | 10+ |
|---|---|---|---|---|
| no plan (any frame) | 5.7 | 9% | 2% | 0.4% |
| best frame within 1 s | 7.0 | 36% | 14% | 3% |
| within 2 s | 7.3 | 43% | 20% | 6% |
| within 5 s | 7.6 | 54% | 28% | 10% |
| within 10 s | 7.8 | 59% | 34% | 14% |

With a perfect press the best frame in 5 s averages 9.5; the press spread, not the RNG, is what holds the caps down.

**P(Lakilester down by the route's last turn), by bounce damage still needed over 4 bounce turns** (the route DP with these tables;
no plan / 1 / 2 / 5 / 10 s look-ahead): 31 needed (the runner's route) 0 / 23 / 37 / 57 / 68%; 29 (one Belly Flop -> Squirt)
2 / 49 / 64 / 81 / 88%; 27 (two) 8 / 77 / 86 / 95 / 98%; 25 (three) 26 / 93 / 97 / 100 / 100%.
So the cheapest consistency is FP for Squirts (each Belly Flop -> Squirt is +2 damage for 3 FP), not longer waits. A four-turn
route (one enemy turn less) needs 38 / 34 / 30 bounce damage with 0 / 2 / 4 Squirts: 1% / 17% / 65% at a 5 s look-ahead, and 4
Power Bounces + 4 Squirts is 24 FP, so it is only possible with FP to match (the Whacka turn is also the heal before the 4th toss).

**In the page:** Lakilester route mode (checkbox in the live row). Route text (Mario + Sushie per turn), turn, Lakilester HP (the
HP field). On a bounce turn with more bounce turns to come it plans for the most bounces on average under the press spread; on the
last bounce turn for exactly what the kill needs (HP minus the Sushie damage still to come; the kill ends the chain). The status
shows P(down by the last turn). "Turn done" takes the bounces typed (pre-filled with the plan's count on the planned frame for the
likeliest state) plus Sushie's damage off the HP and moves to the next turn. The HP is not read from the screen.
Files: `laki_route.js` (+ the 'mean' plan in `hc_live.js`), `test_laki_route.js`, `test_high_caps_live.js` check 3 (route mode).
Not measured: how long each turn takes on console (an extra turn is an enemy Spiny Toss plus a Mario and a Sushie turn).

## Blooper Charge read (High Caps: Blooper read = "Charge read (fast)")

The user's plan: turn 1 Mario's **Charge** (the Charge badge, 0x10A: Jump menu, 1 FP, jump attack +2), turn 2 **Power Bounce**,
Normal Boots. Emulator (JP, debug core; DIAGNOSTIC setup only: state `bl_make_state.py` with `CHGB=10a`, Power Bounce, FP 10,
Goombario out; gRandSeed written at the state load as the stand-in for an unknown run).

**The read.** The Charge makes the same two `energy_in_out(6)` effects as the Super Charge (confirm + 13 / + 16; checked:
creation − confirm = 13 in both probe runs). Nothing else draws in this arena while the rays run (2 seeds logged: only the effect,
the coin and the per-frame step). The battle camera is the Hallway's (`charge_cams_mario_route.json`, max abs difference 0), but
Mario's home is 6 units to the right (centre x −79, not −85) — `readouts/data/charge_cams_mario_bl.json`. Mario patch
(`charge_mario_ref_bl.json`, emulator render): NCC 0.91 between seeds; the Hallway capture patch fits here at dx 16 px (0.83).
The burst is about half the Hallway's in this dark arena (max 36.5 levels less; `charge_bl_reader.json` has both curves and the
suggested page curve, `CHG_BRIGHT_BL`: the Hallway capture curve + (emulator Blooper − emulator Hallway), unverified on a capture).
The page profile `bl` (`charge_live/hc_blcharge.js`, High Caps only) is the Duplighosts' reader with this arena's centre, patch and
curve, trigger cuts for this curve (frames 3–5: 8.6 / 13.8 / 17.1) and a wider shape tolerance.
- **Native search** (`jr_charge/jc_e2e.py` with `CAMS=charge_cams_mario_bl.json MARIO=…/charge_mario_ref_bl.json`, blur 1.3 +
  noise 4, the page's maps and kernel, one thread): **14 of 14 renders locked the true seed** (score 6500–8550, 3.0–4.6× the
  runner-up; stage 1 4.5–11.4 s single-threaded), plus 2 of 2 with Mario shifted 12 px (2.7×, 3.7×).
- **Through the page** (`test_high_caps_blcharge.js` with `CAP=`): full renders (menu, Charge, rays) through the capture simulation
  (`jr_charge/jc_capsim.py`: S-Video, the route clips' OBS layout, 60 fps, a dropped logic frame now and then), fed to the High
  Caps page in real time on Blooper + Charge read: **2 of 2 locked the true seed** with the `bl` profile (1 trigger, no false
  trigger), first-hit damage set to 3.

**The carry to turn 2.** The Charge ends Mario's turn, so the partner and Blooper act before the bounce. Logged over 10 turns
(`bl_turn.py`: partner Headbonk or nothing, Mario guarding or not): the status-bar coin keeps drawing on its 24 / 48 schedule all
the way through (also while the HUD is hidden), the per-frame step runs, and the other draws from the rays' frame 0 to turn 2's
menu are the rays' 114 plus 10–20 from the partner's / Blooper's turn (Blooper's attack: `0xe00861ec` stars and one
`0x802d46e0` draw). A turn-2 coin draw sat F + 136..148 steps after frame 0 (F = its frame). So the page does not model the
enemy turn: it searches turn 2's first tapped shine along the stream at F + 95..F + 205 (`PMRNG.resync`, ~110 places), drops
places whose earlier draws since the coin came back would have shone, and those whose coin would have shone in the silence since
the last shine, and with one place left hands it to the coin-only lock (`hc_live.js hcxBlooperLock`), so the plan, beeps and
later pruning are the coin-only mode's. On 5 logged turn 2 menus (fixture `fixtures/bl_charge_turns.json`): **5 of 5 found the
true seed**, from 3–6 shines, i.e. **about 4–16 s on turn 2's menu (median ~10 s)**, against ~40 s for the coin alone.

**The bounce.** Charge + Power Bounce on Normal Boots (`bl_pb.py`, 3 runs): hits do **3, 2, 1, 1, …**; the star counts (8 for 3
damage, 6 below) and every roll value matched `blmodel.js` with first-hit damage 3 — with blmodel's d = the logged A frame + 2,
the convention it was verified with (the coin-only lock and its plans already use it). Blooper has 30 HP, so with 3 + 2 + 1… a
full-HP Blooper dies on bounce 27; set Enemy HP left to Blooper's HP after the partner's turn (Goombario's Headbonk took 1).

**Limits.** Emulator only: the brightness curve, trigger cuts and Mario patch are from renders, not a console capture (the setup
check's learned gain corrects a constant scale per profile after 5 agreeing locks). Turn 2 needs the coin in view from the menu
on; a missed or extra shine restarts the re-find. The enemy turn is not modelled, only bounded (F + 95..F + 205): a turn with many
more draws (e.g. Close Call, a badge that adds effects) would need a wider window.

Files (`blooper_charge/`): `bl_make_state.py` (state), `bl_fastprobe.py` / `bl_render_full.py` (renders), `bl_reader_data.py`
(the three `readouts/data/*bl*` files), `bl_turn.py` (Charge → partner → Blooper → turn 2 logs), `bl_pb.py` + `bl_pbcheck.js`
(Charge → Power Bounce vs blmodel), `bl_fixture.py` (the test fixture); page: `charge_live/hc_blcharge.js` (profile, in the page's
scope), `high_caps/bl_charge.js` (glue, mode select, re-find, status); test `test_high_caps_blcharge.js`.

## Max mode (wait any time for the highest bounce)

`high_caps/hc_max.js`, loaded on the High Caps page after `hc_live.js`; test `test_high_caps_max.js`.

- **What it does:** once a boss holds a lock, every state's bounce count is worked out for every target-A frame from now up to a
  horizon (Settings: 1-60 minutes, default 15), each state walked forward once by an incremental scanner (Blooper `blFrom` from the
  state at the start of the frame, Lakilester `LAKI_MODEL.idle/bounces`, phase 2 `fb2Frame1/fb2PB` on up to 32 of `fb2Prune`'s
  heaviest states). One hour of Blooper frames takes about 0.35 s per state, Lakilester about 0.65 s; the page fills in 18 ms
  slices so the capture keeps running.
- **Two aims:** "Best possible (exact frame)": the highest count half the states reach on the frame (one state: its own count).
  "Best with your press spread": the highest K whose chance over frames d-2..d+2 under the learned spread reaches Best chance.
- **Candidates:** the soonest frame for every cap from now, shown by cap with the ETA and P(>= K) with the spread and perfect. The
  target is the highest cap in the horizon; click a row to aim at another, "Skip to the next candidate" takes the highest cap after
  the current target (also done by itself when a target passes). The beeps play once the target is about 4 s away.
- **Kill caps:** each count stops at the kill (Enemy HP left, first-hit damage). Phase 2 note on the page: with four Super Charges
  (first hit 15) Bowser dies on bounce 7 at 80 HP, so a high cap there needs a low first hit.
- **Waiting:** sit on the Power Bounce target screen without inputs. Blooper's menu and target screen draw only the coin and the
  step (powerbounce/README.md); Lakilester's draw the flowers, the coin and the step (all modelled); phase 2's the lightning, the
  coin and the step (fb2Frame1). The phase 2 timer plan (fb2PlanT7) stands down while Max mode is on; Max mode beeps.
- **Clock over a long wait:** the High Caps locks now run on the console's frame time (`consoleRate`, measured from the session's
  shines; 33.427 ms until then) instead of the 33.367 ms field pair, which drifts about 1.8 frames a minute. Blooper's lock fits
  every shine's time against its frame (least squares once they span 600+ frames, the rate within 0.5%); Lakilester's re-fits its
  clock to every flower the locked states predict (`hcxFitClock`). In the test, 30 minutes of shines on a 33.427 ms console seen
  with the 33.367 ms start rate give rate 33.4270 and frame 0 on the last shine within 0.01 frame. Blooper's frame 0 moves to the
  last shine on every lock update; Max mode keeps the first lock's numbering and matches the scanned states to the new seeds.
- **Lost lock:** the scan restarts once the boss's read locks again.

Expected best caps (simulated, random states; "spread" = the highest K with P >= 50% under the fitted spread -2..+2 frames
7/23/38/27/5%; medians, 10-90% in brackets; 24 states each, phase 2 16):

| Boss | 1 min | 5 min | 15 min | 60 min |
|---|---|---|---|---|
| Blooper, first hit 1, 30 HP: perfect | 20 (19-21) | 21 (20-22) | 21 (21-22) | 22 (21-23) |
| Blooper, first hit 1: with spread | 17 (16-18) | 18 (17-19) | 18 (17-19) | 19 (18-20) |
| Blooper, Charge (3), 30 HP: perfect / spread | 20 / 17 | 21 / 17 | 21 / 18 | 22 / 19 |
| Lakilester, 1 per hit, 50 HP: perfect | 11 (10-11) | 11 (11-12) | 12 (11-13) | 13 (12-13) |
| Lakilester: with spread | 9 (9-10) | 10 (9-10) | 10 (9-10) | 10 (10-11) |
| Phase 2, first hit 15, 80 HP: perfect / spread | 7 / 6 | 7 / 7 | 7 / 7 | 7 / 7 |
| Phase 2, first hit 1, 80 HP: perfect / spread | 8 / 6 | 9 / 7 | 9 / 7 | 9 / 7 |

Not verified: on console (no Max-mode run yet); phase 2's numbers use powerbounce/fb2model.js rules without the route state's
20-frame effect cycle.

## Route test and Max modes

The panel's **Mode** switch picks one of two goals (saved with the High Caps settings; Route test by default):

- **Route test** (`high_caps/hc_route.js`): the shortest time that still gets the bounces the turn needs. The need comes
  from *Bounces needed*: a number, or "From Enemy HP / the route" (default): phase 2 takes the kill from Enemy HP left and
  first-hit damage (6+ with no HP set, as the route), Blooper the kill, Lakilester the route plan below (or the kill).
  The plan is the **soonest** frame (from now + the reaction lead) whose chance of K+ with the learned press spread reaches
  Best chance, looking up to *Look ahead*; if none, the frame with the least `wait + (1 - P) x Extra turn` within 60 s
  (*Extra turn costs*, default 15 s: the enemy's and partner's turn a miss adds). The status says
  "Needs K bounces this turn — soonest good frame in N s (P%)". Phase 2 keeps the timer's T7 planner, aimed at that need.
- **Lakilester route** (laki_route.js's route text, Route test mode): `lakiRouteDP` chooses each bounce turn's K for the
  least expected time to the kill: for each K the mean wait to a Best-chance frame and the bounce counts that come with it
  (`LAKI_WAIT`: 600 random laki_model states, the fitted spread 7/23/38/27/5%, Best chance 0.3-0.8), an extra turn for every
  turn that runs, and extra turns after the route's end if he still stands. It shows this turn's need, the plan for the rest,
  P(down by the last turn) and the expected time. Default route at 50 HP, Best chance 0.5: needs 7 on turn 1 (plan
  7/8/8/-/8), P(down by turn 5) about 19%, about 88 s; the last bounce turn at 12 HP (a Squirt 5 after) needs exactly 7.
- **Max** (`high_caps/hc_max.js`): the highest bounce, whatever the wait: the horizon defaults to 60 minutes; "Best with your
  press spread" takes the highest cap at Best chance over d-2..d+2, "Best possible (exact frame)" the pure highest. The kill
  is the ceiling (shown: "Ceiling: the kill at N bounces"); the line "Highest cap within the horizon: K (P% with spread) in
  mm:ss" sums it up. In Max mode the Lakilester / Blooper Plan button and phase 2's T7 plan stand down; only Max beeps.

Tests: `test_high_caps_modes.js` (routePick, Route test on synthetic Blooper / Lakilester locks against blmodel / laki_model,
lakiRouteDP, the page's switch, phase 2's need, Max's ceiling line).
