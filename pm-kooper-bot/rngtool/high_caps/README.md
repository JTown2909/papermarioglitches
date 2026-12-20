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

The High Caps page (`high_caps/build_hc.py` -> `high_caps*.html`) now runs Lakilester and Blooper end to end. Only the High Caps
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

## Blooper Charge read after the bounce (v258 console 12-09 14:35 and 14:39)

**14:35, what happened** (video + log): Super Charge read `d282496b`, turn 2's re-find locked 336 (4 shines), Max mode beeped
frame 154 for 20 (first hit 4). The bounce did **10 hits (4, 3, 2, then 1 x 7)**; on the locked seed frame 154 gives 20, **153
gives 10** (152 / 155: 12 / 11), and the bar hide (75 frames after the shine at frame 72; the 12-08 cases put the press 1-1.5 frames before
the hide's frame) puts it on 152-153: **pressed one frame early.** The press offset was applied (the beep's target time back-computes to 1.5-1.9 frames earlier
than the plain plan), the bar hide came 282 ms after the beep's target (+0.96 frames: the runner was less late than the 1.55 offset).
The lock was the true seed: the shine after the lock (frame 72) and the two silent draws before the press (120, 144) are as it
predicted, the result is the plan's neighbour, and turn 3's shines fit the same stream (60.5 s on at 1380, 87.0 s on alone at 2193
- the coin-only search of those shines gives `47652aa8`, the Charge's seed 2193 steps on). Afterwards: partner Do Nothing,
Blooper's attack (guarded, 8 -> 6 HP) **with the coin in view** (24 extra draws between the shines at 54.9 and 60.5 s), then turn 3
on the Power Bounce target screen (FP 3) for ~70 s waiting for beeps that never came.
**14:39:** a new fight on the same page session: Super Charge again on turn 1, turn 2 on the target screen for ~30 s, no beeps.

**Root causes.** (1) The Charge read never ended: after the bounce every re-find still used turn 2's window (F + 95..205 from the
Charge's frame 0), which cannot hold a later turn (the bounce and Blooper's turn drew ~110 more), so every shine gave n 0 for
minutes; on the way it locked false places - 1294 from a stale candidate list (`blChQuiet` compared only the tap count) and 1443
from a single shine. (2) A restart kept the silence check from the coin's return (`visFrom`), which treats the earlier seen
shines' draws as silent and so threw the true place out of every later re-find. (3) The Charge reader asked only while no Charge
read was held (`wants: !BLX.ch`) and stayed `locked` after the first read, so 4 min later the new fight's Super Charge was never
read (no `chargeTrigger` at all) and turn 2's shines were searched 7500 steps after the old Charge (false lock 7704 from 2 shines).
(4) The press-offset learning never ran: `hc_ext.js` looked for the page's `V` and `slog` as globals, but they live in the page
script's own scope (no `hcPress` line in any log); it now reads `window.__tot.V` and logs through `__hcPage.slog`.

**Now** (`bl_charge.js`): a lock is the **anchor** (the last tracked shine's place on the stream). The coin hidden after a lock (the
bounce, any action) moves the read to the next turn: re-finds search from the anchor on, bounded by the frames since it (their
steps and 1/48..1/24 coin draws per frame) plus 700 other draws (300 if the coin was not hidden: a shine that fits none of the
locked seeds, e.g. Blooper acting in view). 4 empty re-finds in a row, an anchor more than 60 s old, or turn 2 not found within
90 s of the Charge **end the Charge read** with a status ("use Charge again, or stay on the menu / target screen: the coin alone
finds the seed"); the coin-only read then takes the shines. Locks need 2+ shines, the candidate list is tied to its taps, a
restart drops the silence check. Once turn 2 is locked (and in later turns) the Charge reader is reset and watches again, so a
new Charge - a later turn or a new fight - replaces the read with a fresh turn-2 cycle (not between a fresh read and its turn-2
lock, where the partner's and Blooper's turns could trigger it). The press offset seed adds 14:35's +0.96 (1.35 frames now).
Replayed (`test_high_caps_blnext.js`, fixture `fixtures/console_1209_bl.json`): turn 2 locks 336 as before, turn 3 locks the true
1380 at 72.6 s (12 s after the turn-3 menu, 1 empty re-find instead of 27) and tracks every later shine; in the 14:39 fight the old
read ends at the first shine (stale), no false lock, and the reader watches through the new Super Charge.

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

## Caps panel

(v16: the buttons are now rows of one table, see "The Caps table (v16)" at the end.) `hc_caps.js` (High Caps only; `high_caps/build_hc.py` adds it with `window.HC_CAPS_TABLES` from `caps_tables.json`). One button per cap K for the
boss picked, shown before any lock and kept after:

- **Per frame:** P(>= K) on one exact target-A frame. These are the pure roll odds: roll k is `rand_int(100)`, uniform on 0..100
  (101 values), and passes while it is <= c_k, with c_0 = 200 v / 100 and c_{k+1} = floor(c_k v / 100); bounces = rolls passed + 2.
  So P(>= K) = prod over k = 0..K-3 of min(1, (c_k + 1) / 101). v is the enemy's Power Bounce chance: Blooper 90 (97 with Dodge
  Master), Lakilester 75, Final Bowser 60. It matches the bosses' models frame by frame (`test_high_caps_caps.js` 1) and does not
  depend on damage: damage only changes how many star draws each hit takes, so it moves which frames are good, not how many.
- **Wait:** median and 90th percentile from a lock to the first frame with >= K.
  - Blooper and phase 2: `powerbounce/ladder_tables.txt` (ladder.c, 2000 states, 2 h each).
  - Lakilester: `caps_laki_sim.js` (4 x 150 states, 10 min each), pooled by `caps_gen.js`.
  - Beyond the measured caps: the geometric wait times the last measured ratio (good frames come in small clusters, so waits run a
    little longer than one try per frame).
- **With spread:** P(>= K) aiming at that soonest frame with the learned press spread. On time it is a sure K; one or two frames off
  counts the measured chance that those neighbours also give K (`n1`, `n2`). The frame before the soonest one is below K by
  construction, so high caps sit near the on-time share (about 38% with the runner's fitted spread).
- **Kill:** with Enemy HP left set (0 = no limit, the default), caps past the kill are disabled.
- **Clicking:** Route test sets Bounces needed to K. Max aims at the soonest frame whose cap (for its aim) reaches K; click again or
  "Highest" to go back to the highest cap.
- **Facts box:** the guaranteed caps, per-frame odds and waits, the all-seed search results, and the in-fight HP ceilings.

Defaults: Enemy HP 0 (no limit) for every boss. First-hit damage 1 for Blooper and Lakilester (Normal Boots), 3 for phase 2 (Ultra
Boots); +2 a Charge, +3 a Super Charge.

### Corrected phase 2 facts (value 60)

- Per frame (one exact frame, any seed state): 10+ is 1 in 334,000 (median wait 2 h), 11+ 1 in 17 million (about 4 days),
  **12+ 1 in 1.7 billion (about 14 months)**, 13+ 1 in 170 billion (about 120 years).
  The older step-up table's 12 at 2.3e-9 (about 4 months) came from one hit in 4.3e8 scanned frames; the exact product is 5.9e-10.
- Per seed: the all-seed searches (4.3 billion seeds × confirm delays 0-127, `powerbounce/pb12.c`) found 12 (192a7c5a, delay 3) and
  13 (038c7d04, delay 119), both emulator-verified. That matches the odds: about 2.5 of the 4.3 billion seeds reach 12 at a given
  delay, and a 13 turns up about once in 40 delays. These are seeds you would have to be on; waiting does not reach them.
- In a real fight Bowser starts phase 2 with 99 HP and the chain stops at the kill:

  | First-hit damage | Kill on bounce |
  |---|---|
  | 3 (Ultra Boots, no Charge) | 96 |
  | 6 | 84 |
  | 9 | 63 |
  | 15 (four Super Charges) | 9 |

  Each Charge or Super Charge lowers that ceiling.

### Tables (spread column with the runner's fitted spread −2 7%, −1 23%, 0 38%, +1 27%, +2 5%)

**Blooper (value 90)**

| K | per frame | wait median | wait 90% | with spread* | source |
|---|---|---|---|---|---|
| 8+ | every frame | at once | at once | 98% | measured |
| 9+ | 94% | at once | at once | 93% | measured |
| 10+ | 79% | at once | at once | 81% | measured |
| 11+ | 60% | at once | at once | 67% | measured |
| 12+ | 40% | at once | at once | 56% | measured |
| 13+ | 24% | at once | at once | 48% | measured |
| 14+ | 13% | at once | at once | 43% | measured |
| 15+ | 6% | at once | 1 s | 40% | measured |
| 16+ | 3% | at once | 3 s | 39% | measured |
| 17+ | 1% | 2 s | 9 s | 39% | measured |
| 18+ | 1 in 268 | 7 s | 24 s | 38% | measured |
| 19+ | 1 in 873 | 23 s | 77 s | 38% | measured |
| 20+ | 1 in 3,151 | 73 s | 4 min | 38% | measured |
| 21+ | 1 in 13k | 5 min | 17 min | 38% | measured |
| 22+ | 1 in 58k | 22 min | 72 min | 38% | measured |
| 23+ | 1 in 311k | 2.0 h | 6.3 h | 38% | measured median |
| 24+ | 1 in 1.8 million | 12 h | 38 h | 38% | from the odds |
| 25+ | 1 in 12 million | 3 days | 11 days | 38% | from the odds |
| 26+ | 1 in 97 million | 26 days | 3 months | 38% | from the odds |
| 27+ | 1 in 886 million | 8 months | 2.1 years | 38% | from the odds |
| 28+ | 1 in 9 billion | 6.5 years | 21 years | 38% | from the odds |
| 29+ | 1 in 100 billion | 73 years | 234 years | 38% | from the odds |
| 30+ | 1 in 1,268 billion | 920 years | 2,952 years | 38% | from the odds |

**Blooper, Dodge Master (97)**

| K | per frame | wait median | wait 90% | with spread* | source |
|---|---|---|---|---|---|
| 22+ | every frame | at once | at once | 98% | measured |
| 23+ | 97% | at once | at once | 95% | measured |
| 24+ | 91% | at once | at once | 90% | measured |
| 25+ | 83% | at once | at once | 84% | measured |
| 26+ | 73% | at once | at once | 77% | measured |
| 27+ | 62% | at once | at once | 69% | measured |
| 28+ | 51% | at once | at once | 63% | measured |
| 29+ | 41% | at once | at once | 56% | measured |
| 30+ | 31% | at once | at once | 51% | measured |
| 31+ | 23% | at once | at once | 48% | measured |
| 32+ | 16% | at once | at once | 45% | measured |
| 33+ | 11% | at once | at once | 43% | measured |
| 34+ | 7% | at once | 1 s | 41% | measured |
| 35+ | 4% | at once | 2 s | 40% | measured |
| 36+ | 3% | at once | 3 s | 39% | measured |
| 37+ | 2% | 2 s | 6 s | 39% | measured |
| 38+ | 1 in 117 | 3 s | 11 s | 38% | measured |
| 39+ | 1 in 214 | 5 s | 20 s | 38% | measured |
| 40+ | 1 in 408 | 11 s | 37 s | 38% | measured |

**Lakilester (75)**

| K | per frame | wait median | wait 90% | with spread* | source |
|---|---|---|---|---|---|
| 4+ | every frame | at once | at once | 98% | from the odds |
| 5+ | 84% | at once | at once | 90% | measured |
| 6+ | 53% | at once | at once | 71% | measured |
| 7+ | 25% | at once | at once | 54% | measured |
| 8+ | 9% | at once | at once | 41% | measured |
| 9+ | 2% | at once | 4 s | 39% | measured |
| 10+ | 1 in 209 | 5 s | 17 s | 38% | measured |
| 11+ | 1 in 1,408 | 34 s | 2 min | 38% | measured |
| 12+ | 1 in 13k | 5 min | 17 min | 38% | measured median |
| 13+ | 1 in 163k | 63 min | 3.5 h | 38% | from the odds |
| 14+ | 1 in 2.7 million | 18 h | 2 days | 38% | from the odds |
| 15+ | 1 in 69 million | 18 days | 2 months | 38% | from the odds |
| 16+ | 1 in 2.3 billion | 20 months | 5.7 years | 38% | from the odds |

**Final Bowser phase 2 (60)**

| K | per frame | wait median | wait 90% | with spread* | source |
|---|---|---|---|---|---|
| 3+ | every frame | at once | at once | 98% | measured |
| 4+ | 72% | at once | at once | 76% | measured |
| 5+ | 31% | at once | at once | 51% | measured |
| 6+ | 8% | at once | at once | 41% | measured |
| 7+ | 1% | 2 s | 7 s | 39% | measured |
| 8+ | 1 in 787 | 18 s | 64 s | 38% | measured |
| 9+ | 1 in 13k | 6 min | 17 min | 38% | measured |
| 10+ | 1 in 334k | 2.0 h | 7.4 h | 38% | measured median |
| 11+ | 1 in 17 million | 4 days | 15 days | 38% | from the odds |
| 12+ | 1 in 1.7 billion | 14 months | 4.3 years | 38% | from the odds |
| 13+ | 1 in 172 billion | 117 years | 433 years | 38% | from the odds |

## Its own page and build (apart from ChargeTime)
The runner: "Don't mix ChargeTime and high cap together." High Caps is built on its own: `python3 high_caps/build_hc.py` (from
`rngtool/`; `TOT_OUT` for another output folder) writes `high_caps.html` and `high_caps_standalone.html`. ChargeTime's
`build_page.py` no longer touches High Caps, and `page_template.html` holds no High Caps code. The build takes the page engine
from `page_template.html` (camera / capture, coin detector, Charge reader, lightning reader, press-spread learning, beeps) and
inserts High Caps' own pieces at fixed anchors (each must occur once, or the build stops):
- `hc_panel.html` (the panel), `hc_storage.js` (`HC_PAGE` and the `hc-` storage: High Caps never writes ChargeTime's saved data),
- `hc_core.js` (the boss interface, the Super Charge read's plan through the engine's `window.__fb2Override`), `hc_blcharge.js`
  (Blooper's Charge profile), the three hooks (coin shine, every capture frame, coin back after an action),
- the extra modules (Lakilester's flowers, Blooper, phase 2's coin + lightning lock `hc_fb2.js`, Route test / Max / Caps), plus
  `powerbounce/blmodel.js` and `powerbounce/fb2model.js`.
The engine's route list, category row and "no fights" panel are hidden: High Caps has no route.

### Version (High Caps' own, not ChargeTime's)
High Caps has its own version, `HC_VERSION` in `hc_storage.js` (`'v38'`; v37, v36, v35, v34 ... v31, v30, v29, v28 ... v16 before it, hc14 and hc15 before it, the published page before those
was 13). The header shows it (`#ver`: "v16", the runner: "it should say v15 or whatever version, not 'hc'") and the session log's
`"page"` says `"High Caps v16"`: `build_hc.py` makes the engine's `VERSION` read `'High Caps ' + HC_VERSION` in the High Caps
build only (ChargeTime keeps its own `VERSION` in `page_template.html`, v260 now). **Bump `HC_VERSION` with each High Caps release.**

### Layout (v16)
`build_hc.py` puts the header (High Caps + version) first (the runner, v16: "high caps should be at the top of the page"), then the
engine's Hit Line panel (the timeline strip) with the timer's Download session log / Reset seed / Erase log row under it (Reset seed
also clicks the hidden `#hc-reset`, the High Caps read reset), then the High Caps panel (mode, boss, strat, status), the engine's
panels and the camera. The right column (`#hc-side`, `clamp(420px, 38vw, 760px)` wide, sticky, the window's height, one scroll) holds
a two-line target / plan line (`#hc-max-out`, `hc_max.js`) and ONE table (`#hc-caps`, `hc_caps.js`, see "The Caps table (v16)").
Under 1100 px the column stacks below the page. Since v26 the column starts with the Fight card (see "v26").

## Final Bowser phase 2 without the route (`hc_fb2.js`, boss "coin + lightning (no Charge)", the default)
Stand in any phase 2 menu (or on the Power Bounce target screen) without inputs, Mario not charged, with the coin box and the
lightning box in view. In phase 2's menus only the stage lightning (130- and 220-frame cycles; the 220 one shows as purple bolts),
the HUD coin and the per-frame step draw, so the coin's shine pattern with the bolts (2 or more: the 220 phase; the 130 phase on
the same 5-frame grid, 26 values) identifies the seed: the High Power Bounce Manipulator's coin-chain search over the phase
hypotheses (a trie of step counts), in workers over all 2^32. About 38 bits of coin plus ~5 for the 130 phase: roughly 40-45 s.
Bolts come from the engine's onset detector (`fbbOnset('sky', F)`) on a frame clock of High Caps' own (no ChargeTime clock). The
lock -> `hcxSetLock('fb2c', ...)`; Route test / Max / Caps then plan with fb2model.js (lightning, the roll or the stars, the
coin, the step; emulator-matched 113/113), the kill from Enemy HP left (0 = no limit; Bowser starts phase 2 with 99). Every later
shine re-checks the candidates; an action (the coin hidden) starts over. Max mode has a `fb2c` scanner.
The other phase 2 choice, "Super Charge read, then Do Nothing", keeps the earlier path: a Super Charge's rays lock, then a turn with
Lakilester's Do Nothing (Bowser's attack in between is modelled by the engine's phase 2 tracker), then the Power Bounce; the engine
plans it with High Caps' goal through `window.__fb2Override`. It is started internally and shows no route; other turn sequences
need the coin + lightning read. The coin + lightning model assumes no Charge aura (a charged Mario's aura draws are not in it).
Checks (`test_high_caps_fb2c.js`): 6 synthetic menus: the bolts' hypotheses hold the true phases 6/6, the coin-chain search finds
the true seed with the true phase 6/6, bounces from the lock equal fb2model.js from the true state 19/19, Max mode's scanner equals
the model frame by frame 350/350; in the built page the lock holds the true state and the plan's frame gives its cap on the truth;
ChargeTime's page has none of it. Not done: console use (bolt detection was tuned for ChargeTime's camera boxes; a console run of
this read is the first real test).

## First console captures (12-08 15:29-15:36)

Five attempts, all "no lock" or no bounce plan. What each showed and what changed:

- **Blooper (15:29), Charge read.** The runner used **Super Charge** (4 FP, +3; twice), not the Charge badge. On console its burst is
  the Duplighosts' / Hallway's curve to within ~1.5 levels (frames 3..19: +7.0, 12.5, 20, 29, 36.6, 42, 48 ... peak ~+62), not the
  emulator Charge badge's half-height curve the Blooper profile used: every picture past frame 5 sat 20-30 over its band (shapeBad 4,
  three false triggers, "no burst"). Now a **Charge used** select (Super Charge, the default / Charge): the Super Charge reads with
  the Duplighosts' curve and trigger, first-hit damage 1 + 3. Replayed through the page, both Super Charges of the capture lock
  (25c65d7a, 43e56ce2) and the second is exactly 472 steps on the first's stream. The coin-only read was fine: the runner never stayed
  ~40 s in a menu (4 shines in 25 s of mostly actions).
- **Lakilester (15:30).** The page's `sample()` draws into a 32x32 canvas (`V.small`), so the flower tracker's 160x120 picture was that
  canvas's top-left corner and black elsewhere: no flower was ever seen (the synthetic tests fed the tracker directly). High Caps now
  samples into its own canvas. The tracker's background was the first frame updated 5% every 8th frame: dozens of standing pink blobs
  became fake flowers; now it follows every frame where nothing pink moves, restarts on a camera cut, a track must rise at the flower
  rate (0.5-1.7x), and one flower's two tracks (head and stem) count once. On the capture: 13 flowers (v258: 1). A short coin hide
  (opening the partner's menu, 2.7 s) no longer restarts the read (only > 4 s, an action), and only the latest run of consecutive
  spawns (20-40 frames apart) goes to the search. Not enough for a lock here: the longest quiet stretch had 4-5 consecutive flowers,
  and without z (too rough at 160x120) 5 flowers still leave ~15-120 seeds; stay ~8 s on the menu. **The flower projection (x) is
  still the emulator's fit, unverified on console**: the 5-flower candidates did not match the two coin shines seen, so x may be off
  on this capture; a menu stretch with the seed watch would calibrate it. The Charge reader no longer arms on High Caps unless the
  Blooper Charge read or phase 2's Super Charge read wants it (it triggered on the Super Charge in the Lakilester fight).
- **Phase 2 (15:34-15:36).** 15:34: the Super Charge read gave no lock, live and in replay (best 1340-1452, noise); no bolts were read
  because the boss was the Super Charge read (bolts are read there only after a lock), not "coin + lightning". 15:35 / 15:36: the
  Super Charge locked in 2-3 s, then the engine's T6 Close Call planner beeped Lakilester's Do Nothing (the Charge Timer's turn):
  "locked too fast". Now `window.__fb2Override.noDn()` stands it down on High Caps: no beep before the Power Bounce; the partner's
  Do Nothing is still read (its frame carries the state through Bowser's attack) and the plan comes on the target screen. In both
  captures **Goombario** was the partner: the engine's turn model and confirm read are Lakilester's (no confirm was read at 15:36, so no
  T7 plan); the status now says the Super Charge read needs Lakilester out and to use "coin + lightning" (Mario not charged) otherwise.

Test: `test_high_caps_console.js` (the captures from the uploads; skipped where absent).

## Console captures 12-08 16:13 (Blooper) and 16:15 (Lakilester)

**Blooper, "9 capped": the page was right.** The Super Charge lock (`f7d13516`) and turn 2's coin re-find (321 steps on) are the only
place on the stream within 2000 steps that fits all 9 shines the page saw. On that state the planned confirm frame (164 in the
lock's numbering) gives 20 and the next frame gives 9, the count the runner got; the input display shows the A ~60 ms after the
beep. Damage on the video is 4, 3, 2, 1, 1, ... (Normal Boots 1 + Super Charge 3), as planned. The plan was a single-frame 20
(neighbours 10 and 9: 50% with the spread), so a press one frame off lands on an ordinary count. No code change.

**Lakilester, "no beeps": the search could not find the seed.** The true stream (`e11298a0` at the flower of frame ~565 of the
capture, coin phase 14) was found offline from 21 tracked flowers and confirmed by 10 coin shines whose gaps (144, 48, 48, 48, 120,
72, 216, 48, 96, 48) match the page's logged shines exactly. Against it the page's tracker (its game box is the full 320x240
raster, 1044x797 capture px, which already covers the console's overscan: x within +-4) put spawns +-2 frames off (z hides the first
frames of a low flower) and each petal often became 2-3 flowers 3-6 frames apart. Fixes:
- `laki_flowers.js`: one petal's tracks within 6 frames and 14 x are one flower (was 2 / 8); `LAKI_SCALE` for captures cropped to the
  visible picture (1.09; the page uses 1).
- `laki_search.js`: the chain follows the model's own gaps (20 + its wait draw) and compares each flower's frame, relative to the
  first, within 4 frames (x within 8) instead of reading every gap +-1; the lock's frame 0 is fitted to the flowers and, when seen,
  to the coin's shines (+-4). Eight flowers lock the true stream alone (six left ~200 states); ~9-15 s single-threaded.
- `hc_live.js`: flowers before the search 8 (was 5), runs of spawns 16-44 frames apart, up to 10 used; a locked state is kept while
  a new flower is within 3.5 frames / 10 x (was 1.5 / 8, which pruned the true state: 16:16 log 'from 1 to 0'); every coin shine
  while locked anchors the clock on the nearest shine draw the top state predicts (the flowers' fit runs ~1-2 frames early).
- `test_high_caps_0812.js` replays both: Blooper's lock and frames 163-165 (10 / 20 / 9); the Lakilester capture through the tracker
  and search locks the true stream from 10 flowers with frame 0 within 1 of the coin's.
- The 15:30 Lakilester capture has no run of 8 consecutive spawns (a menu at frames ~250-340), so it does not lock; stay ~10 s on
  the menu without opening other menus.

## The plan on the timeline strip (12-08 console: "nothing visible on the timeline, only beeps")

High Caps' own plans (Route test / Plan & beep for Lakilester, Blooper and phase 2's coin + lightning lock; Max mode for every
boss) schedule their beeps themselves and never set the page's `st.plan`, so the strip stayed on "waiting". `high_caps/hc_strip.js`
adds two hooks that only the High Caps build inserts (`build_hc.py`; the timer's page is unchanged):
- `hcxStripData()` at the start of `stripData()`: the plan's cells (green where the plan's cap is likely: the states' weighted
  chance of the cap, its shading; Max mode: the scanned cap reaches the aimed cap), the gold window bars over the run holding
  the aim, and the clock that puts the aimed frame's centre on the now-line at its beep (`pressT(d - 0.5)`, without the press
  offset).
- `hcxStripOverlay()` after `drawStrip()`: each cell's bounce count (likeliest state; Max: the scanned cap), the aim marker with
  "K+ in N s", and past the right edge a gold arrow with "window in N s" (as the timer's T7 strip, v258).
Phase 2's Super Charge read outside Max mode still plans through the page's own T7 planner (`st.plan`) and its strip.
Test: `test_high_caps_strip.js` (synthetic Blooper and Lakilester locks: the plan on the strip, the arrow while far, the marker on
its cell in range; Max mode aiming at a 19+ frame tens of seconds away: the arrow).

## Boots, strats and the side panel (12-08)

**Boots change the Power Bounce rhythm** (the runner: "the boots bounce at different rates of speed ... the timing does"). Emulator,
Lakilester battle 0x1905, seed 12345678, the same target-A frame, boots written before the battle (the battle copies them at its
start; writing them on the target screen changes nothing), `scratchpad/boots/bt.py` + `lbs.py`:

| Boots | hits (frames after the target A) | between hits | cap rolls | damage |
|---|---|---|---|---|
| Normal | 44, 70, 96, 122, 148, 174, 200 | 26 | 69, 95, 121 | 1, 1, 1, ... |
| Super | 44, 83, 122, 161, 200, 239, 278 | 39 | 82, 121, 160 | 2, 1, 1, ... |
| Ultra | 44, 71, 98, 125, 152, 179, 206 | 27 | 70, 97, 124 | 3, 2, 1, ... |

The first hit stays put and each cap roll stays one frame before the next hit; only the period changes. So the cap odds per frame are
the same, but which frames give a cap move with the boots. The old models were right for the boots they were measured with: Blooper
(Normal Boots, 26) and phase 2 (the route's Ultra Boots, 27); Lakilester 26 (Normal). Phase 2 with Normal Boots was therefore planned
on the wrong rhythm before this.

- **Boots** setting (default Normal Boots): `hc_boots.js` gives `window.hcBootsPer()`; `blmodel.js`, `laki_model.js`, `fb2model.js` and
  the scanners in `hc_max.js` / `hc_fb2.js` take it (hits on first + per·k, roll k on first + per·(k+1) − 1). Without it (the older
  High Power Bounce Manipulator, node tests) they keep their measured defaults (26 / 26 / 27).
- Not measured: the first-hit frame with other boots in the Blooper and phase 2 battles (taken unchanged, as in Lakilester).
- `test_high_caps_boots.js`: the measured frames against the formulas, Blooper's default against the old model (300/300), and the page.

**Strats** (the runner's): Blooper and Lakilester "T1: Charge; Do Nothing / T2: Bounce"; phase 2 "T1: Peach Beam; Do Nothing / T2:
Charge; Do Nothing / T3: Bounce". A Strat box shows them with the current turn highlighted (the Bounce turn once the boss is locked).
First-hit damage follows Boots + the Charge (+2; Blooper's "Charge used" can say Super Charge, +3), so Normal Boots: 3. Blooper's
"Charge used" now defaults to the Charge badge. The timer's endgame route side panel is hidden on this page.

Not done in this pass: a Lakilester Charge-ray read (the flowers read the seed on the T2 menu instead, about 6–8 s of flowers + the
search), and phase 2's Charge-badge flow (T2 Charge read, then the charged Mario's aura carried through Bowser's T2 attack to the T3
menu): coin + lightning assumes Mario is not charged, so with this strat phase 2 has no working read yet.

## Press offset and Lakilester lock keeping (12-08 console 16:13-17:13)

- **Blooper presses landed late.** Both Max-mode Blooper attempts were re-found on the true seed from the recorded coin shines:
  16:13 planned 164 (20) and got 9 = frame 165; 16:56 planned 170 (19) and got 11 = frame 172 (169 / 171 give 8 / 13; the bar
  hide puts the press at 171.5). Bar hide minus the beep's target time was 297 / 306 ms, i.e. about +1.4 / +1.7 frames after a
  250 ms on-time latency. `hc_ext.js` now learns this offset: after each High Caps beep the target-A bar hide gives the press
  error (`hcPress` log line), the mean of the last 8 (each clipped to +-3, store `hc-pressbias-v1`, seeded with these two) moves
  every beep earlier (Blooper and Lakilester clocks). `window.__hcNoPressBias = true` turns it off.
- **Lakilester locks were thrown out by single flowers.** In the 17:00 and 17:13 logs the lock's state matched up to 16 coin shines
  in a row and was then dropped by one flower, 9 times; 4 of those flowers were short tracks (seen < 30 frames, rise not fully
  seen). `hc_live.js` now ignores short tracks, checks every new flower (not just the last), keeps a miss count per state (a hit
  clears it) and drops a state only after 3 misses in a row (4 once 3 coin shines confirm the lock). Tests:
  `test_high_caps_pressbias.js`, `test_high_caps_lakiprune.js`.

## Do Fire Flower or Shooting Star give the seed away? (item reads, emulator)

Scripts in `item_reads/` (run from bot1 with `M64P_DBG=1 M64P_R4300=0`; DIAGNOSTIC setup writes only):
`make_blooper_items.py` (Blooper battle state with Fire Flower 0x80 / Shooting Star 0x83 in the bag; the items must be
in the bag before the battle, the menu is built at its start), `nav_probe.py` (menu path: stick left once = Items, A, A
= first item, A = target), `item_log.py` (every rand_int call per frame from the target confirm to the next menu),
`ss_render.py` (screenshots + each star's draws). Video: `videos/shooting_star_3seeds.mp4` (the same Shooting Star use at
seeds 12345678 / 9abcdef0 / 0badc0de, side by side, half speed).

**Fire Flower: no.** From the target confirm through Blooper's turn the global seed moved only by the per-frame step
(`0x800269ac`, 1 a frame) and the HUD coin (`0x80146d54`); the fire effect's own randomness (`effect_rand_int` in
`effects/fire_flower.c`) never touched gRandSeed (0 unexplained steps over 1501 frames). Nothing to read.

**Shooting Star: yes, a strong read.** `battle/move/item/shooting_star.c` `SpawnShootingStarFX` draws, per star, from the
global RNG: start x = 100 + rand_int(200), z = rand_int(40), then the fall target x - (rand_int(100) + 200),
z + 50 - rand_int(100), and the fall time rand_int(10) + 7 frames. Logged: **20 stars, one every 5 frames, the first 41
frames after the target confirm** (frames 41, 46, … 136), each exactly those 5 draws (100 star draws), plus 10 x
rand_int(359) and a few small effect draws for the damage stars afterwards. Between stars the seed moves only by the
step (1 a frame) and the coin, so the stream is fully modelled once the coin phase is known (as for Lakilester's flowers).
- **What shows:** each star's start x, its fall direction and its fall time are plainly different between seeds (video);
  depth (z) shows only as small changes in height/size.
- **Seed information (estimate, not a brute-force count):** reading a star's start x to about ±3 units (4.8 bits), its
  fall direction to about ±5 (3.2 bits), fall time ±1 (1.7 bits) and depth roughly (about 1-2 bits) gives about 10-12
  bits a star. The unknowns are the 32-bit seed plus the coin phase (about 5-6 bits when no shine is seen), about 38
  bits, so **about 4 stars (the first ~0.6 s of the shower) should leave one seed**; from start x alone (4.8 bits a star)
  about 8 stars (~1.2 s). The shower has 20. Compare: Charge rays, a full lock from one burst; coin, about 1 bit/s;
  Lakilester's flowers, about 12 bits a flower.
- **Side effects for the strats:** it uses Mario's turn and the item (one per read) and does **6 damage** (Fire Flower 3);
  the enemy then takes its turn, so the bounce turn still needs the turn-2 re-find, exactly as after a Charge. Used
  instead of the Charge it loses the Charge's damage bonus (first hit 1 instead of 3 on Normal Boots), which changes the
  star counts per hit but not the bounce odds. Same code in every battle, so it works at Blooper, Lakilester and phase 2
  (phase 2 adds its lightning draws, already modelled).
- **A reader would need:** a star tracker (bright yellow star sprite plus streak, 20 tracks starting 41 + 5k frames after
  the target A), a fit of screen position to world x/z for each arena's camera (the item uses the enemy-view camera), and
  a search over seed x coin phase scoring the five draws per star (like `laki_search.js`). Not built.

## Strat flows still missing: Lakilester T1 Charge read, phase 2 T2 Charge-badge flow (12-08, findings only)

**Lakilester T1 Charge read: not built; it needs the kernel to model the background flowers.** (Built since, for the Super Charge: see "Lakilester Super Charge read" below.) The flower spawner keeps drawing
during Mario's Charge rays: each spawn draws 4 (x, z, life, wait) and the next comes 20 + rand_int(20) = 20–40 frames later
(`laki_model.js`). So every read has at least one spawn inside the rays (the stage-2 frames run ~46 frames, longer than the longest
gap), and in about 73% of reads one falls inside stage 1's frames 0–21 (P(no spawn in a 22-frame window) = E[max(G−22, 0)] / E[G]
= 8.1 / 30 for G uniform on 20–40). Each spawn shifts the rays' later particles by 4 draws, so the Duplighosts / Blooper reader
(which assumes nothing else draws, `hc_blcharge.js`) cannot be reused as is. What a `laki` profile would need: the spawn schedule's
phase (from the flowers the page already tracks on the menu before the Charge, or a scanned 0–40-frame phase, a ~41× stage-1 cost)
and the 4 spawn draws inserted at their frames in both kernel stages, like the aura profile's periodic draws but timed by the seed's
own wait draws. Until then the strat works on the turn-2 menu: the flower read (console-confirmed 16:15) finds the seed after
Lakilester's turn and plans the bounce; T1's Charge only sets first-hit damage 3 (Normal Boots + 2).

**Phase 2 strat (T1 Peach Beam, T2 Charge badge, T3 Bounce): not built** (built with the Super Charge instead: see "Final Bowser phase 2 strat: T2 Super Charge + Do Nothing, T3 Power Bounce" below). What it needed, in order:
1. Read the Charge badge in this arena. The rays are the same effects as the Super Charge (confirm + 13 / + 16), but the burst is
   dimmer (half height at Blooper in the emulator; the Super Charge matched the Duplighosts' curve on console), so the `fb2` profile
   (tuned on Super Charges) needs a Charge-badge curve and trigger cuts measured in the emulator from
   `states/boss_2304_nbg_t2menu.st` (Peach Beam done, Normal Boots, Goombario out) with badge 0x10C swapped for 0x10A
   (same Jump-submenu slot: wheel up 2, submenu down 2, as `fb2_route/nbg_e2e.py` selects the Super Charge). After the Peach Beam
   the Star Rod aura is gone (`hc_core.js` re-reads a no-lock with the aura only as a diagnosis), so no aura model is needed there.
2. Carry through Bowser's turn 2 to the turn 3 menu. Mario is charged afterwards, and his charge aura draws every frame, so the
   coin + lightning read (`hc_fb2.js`, uncharged Mario only) cannot re-lock; the engine's fb2 tracker (as in the Charge Timer's
   Normal Boots Goombario route, which already reads T2's Super Charge with Goombario out) carries states through the partner's turn
   and Bowser's attack. Its Bowser AI uses the route's turn-6 variables; turn 2's would have to be supplied, or the attack it chose
   read from the screen (fire / claw / slam differ in their draws).
3. Plan turn 3's Power Bounce from the carried states with the boots rhythm (`hc_boots.js`) on the target screen.

**Boots first-hit frame at Blooper and phase 2: not measured.** A probe from `boss_2304_nbg_t2menu.st` (wheel up 2 to Jump,
submenu down 1, as `fb2_route/nbg_pb_log.py`) reached the target screen and played the move, but Bowser's HP never dropped in
400 frames with action commands written on, so no hit frames were logged (unresolved; `nbg_pb_log.py` writes Mario's jump charge
and Bowser's HP before the move, which the probe did not). The models keep the Lakilester measurement: first hit unchanged, period
26 / 39 / 27.

## Lakilester Super Charge read (High Caps: Lakilester read = "Super Charge read (T1, fast)", the default)

The runner's strat: T1 Mario's **Super Charge** (badge 0x10C, 4 FP, +3) and the partner's Do Nothing, T2 Power Bounce, Normal Boots
(first hit 4). Emulator (JP; DIAGNOSTIC setup: `laki_charge/lc_make_state.py` with `PARTNER=7` (Sushie, the runner's), Super Charge
and Power Bounce equipped, FP/BP 10, action commands on; gRandSeed written at the state load as the stand-in for an unknown run).
Scripts in `laki_charge/` (run from bot1 with `M64P_R4300=0`, `M64P_DBG=1` for the logs).

**The rays and the flowers.** The Super Charge makes the two `energy_in_out(6)` rays at confirm + 13 / + 16 (every logged run). The
stage's flowers keep spawning through them: each spawn draws its 4 (x, z, life, wait) first on its frame — before the rays' creation,
the coin and the respawns — and the next spawn is 20 + wait frames on. Nothing else draws. `lc_model.py` (the rays + flowers + coin +
step) matches **80 of 80** logged Super Charges to the draw over 60 frames, spawns on every frame 0..47 among them (`lc_log.py`).
The camera and the rays' centre are the Hallway route's (`charge_cams_mario_route.json`, max abs difference 0; centre −85, 18, 0).

**The search (`charge_live/kernel.c` lkfull / lkub / lkend, profile `lk` in `hc_lkcharge.js`).** Stage 1 is unchanged: an effect's
initial rays depend only on its own creation draws. B's base draw is 24 / 25 / 28 / 29 steps after A's (a coin on frames 0–2, a spawn
on frames 1–3). Stage 2 scores every hypothesis (first spawn frame f1 = 0..39, first coin q = 0..47) per candidate: given f1 every
later spawn follows from the stream's own wait draws, so a hypothesis fixes every extra draw, and the respawns' score is the FB2
lightning stage's sum of g_v[n][k] with k = the extra draws so far (own tables, k up to 16). f1 = 0 is a spawn before A's base draw
(its wait is the state just before). Checked: lkend's end state equals the emulator's on all 80 logs, and lkfull's score of the true
(f1, q) equals lkend's exact simulation (max difference 2e-4). Candidates go to stage 2 in decreasing bound order (lkub: each frame's
best k) until the next bound is under 1/1.8 of the best, as FB2's. The page's Charge Timer profiles are untouched (the kernel
additions are new functions; `charge_live.js` takes the new path only for a profile with `flowers`, `P.k` / `P.m2` / `P.min` only
where a profile sets them).

**Reader data (emulator renders, Sushie out).** Mario's patch (`charge_mario_ref_lk.json`): his idle bob changes the frame −1 pose
between seeds, so the reference is a standing frame: NCC 0.87–0.88 at worst over 6 renders with the page's best of frames −2..1.
The burst over this bright arena is ~0.42× the Hallway's (peak +24 vs +58; 6 renders agree within 0.6 a frame); from frame ~34 the
camera pulls back (−14). The ratio to the Hallway is steady (0.40–0.45 on frames 3–30), so the page curve `CHG_BRIGHT_LK` is the Hallway
capture curve × that ratio frame by frame (+ the difference from frame 31; `charge_lk_reader.json`): an additive curve as Blooper's
put the rise ~2 frames late against the capture simulation and no placement locked. Trigger 2.5 over the base, cuts 4.3 / 7.0, `min` 1200 (the reader's 2000 is
above what this dim burst scores through the capture simulation), K 65536 per effect, 3000 joint candidates to stage 2.

**Lock rate, native** (`lc_e2e.py`: renders → the page's maps → `charge_live/tools/harness_laki.c`, blur 1.3 + noise 4, ALL=1 for an
honest runner-up): **14 of 15 renders lock the true seed** (score 3600–5900, 2.7–4.0× the best seed off its stream), stage 1
1.8–6.7 s single-threaded on a loaded machine, stage 2 ~0.5 ms a candidate's bound. The miss (076ce2ef): its true seed scores 5458 in
stage 2 but its initial rays are weak (A 342, B 219: under every stage-1 cut, also with the held-alpha tables), a stage-1 limit
(the Duplighosts / Final Bowser reads have the same failure mode). With K 16384 a second render missed (A's rays past 16384 under the
noise), hence K 65536.

**Lock rate through the page** (`test_high_caps_lkcharge.js` with `CAP=`: each render through the capture simulation
(`jr_charge/jc_capsim.py`: S-Video, the route clips' OBS layout, 60 fps, a dropped logic frame now and then) fed to the built High
Caps page on Lakilester + Super Charge read; `SLOW=4` runs the page's clock 4× slower than the wall clock, because this 4-CPU machine
was shared with another agent's renders and real time dropped up to half the frames): **12 of 15 renders lock the true seed, no wrong
lock**, the lock 2.5–8 s after the rays on the page's clock (re-reads included). Misses: 076ce2ef (the stage-1 limit above), 8e46f29a
and 560f9edc (no placement locked in the 12 s the re-reads get). Two fixes came from this: the page curve (ratio, not difference: see
above) and `CHG_PRESS.lk` (12 s; without an entry the reader never re-read: the profile's lock-by was 0 — Blooper's `bl` profile has
no entry either, so its re-reads do not run; not changed here). **The whole flow** (`laki_charge/lc_render_turn.py`: T1 menu →
Super Charge → popup → partner Do Nothing → Lakilester's turn → 11 s of the T2 menu, 789 game frames, `TURN=1`): the Charge locked
0e7dc645 (the truth) on its second placement, and turn 2's flowers found the stream again 335 steps on from 5 flowers, one state,
a seed the game had (6265f606).

**The carry to turn 2 (`laki_charge.js`).** Logged over 16 turns (`lc_turn.py`: popup A or none, partner Strategies → Do Nothing,
guard or not): the flowers, the coin and the step run all through; Lakilester's turn adds 31–38 draws (an effect at partner confirm
+ 47, the hit's shards) by + 102; Mario's T2 menu opens at + 147. The coin keeps one residue mod 24 the whole way (16 of 16). Turn 2's
first tracked spawn (rays frame F, from the page clock) starts n steps after the rays' end state (frame 48) with n − (F − 48) = 74–96
(~35 + (F − 48) / 6). So with a Super Charge lock the page searches n over that band ± 26 (and down to the no-attack-yet place, for
flowers read before Lakilester's turn) × the coin phases on the rays' residue (± 1), with laki_search.js's check (x ± 8, frames ± 4,
the shines), from **3 flowers** (~3 s on the menu) instead of the flowers-only 8: on the 16 turns with ±2 frames / ±5 x of reading
noise the true seed alone, 1–3 states left by coin phase (test_high_caps_lkcharge.js). The lock is then the flowers-only lock
(`hcxSetLock('laki')`): pruning by later flowers and shines, the plan, beeps and route mode as before. With 7 flowers and nothing found
it falls back to the flowers alone. Hooks: `hc_live.js` maybeSearch asks `__hcLk.need()` / `__hcLk.search()`. The tracker keeps reading flowers while the coin is hidden for the turns, so
the search tries the longest run of the latest flowers that fits (a run that straddles the attack fits neither place), and gives up only
on flowers after the coin came back from an action.

**The bounce.** Super Charge + Power Bounce on Normal Boots (`lc_pb.py`, 14 runs, Lakilester at 127 HP): hits do **4, 3, 2, 1, 1, …**
every 26 frames from d + 44, and `laki_model.bounces` with first-hit damage 4 matched **14 of 14** bounce counts (`lc_pbcheck.js`) —
so the 4- and 3-damage shard counts (8) are confirmed here too.

**Limits.** Emulator only: the burst curve, trigger cuts, `min` and Mario's patch are from renders, not a console capture (the runner's
15:30 Lakilester capture holds a Super Charge; `test_high_caps_console.js` now reads it in Flowers-only mode for its "reader off"
check). The partner was Sushie; another partner beside Mario changes the patch and covers different rays. Lakilester's turn was
modelled only as a band (Mario at 6 HP and above: no Close Call draw; a different attack or a Close Call adds a few draws, inside
the band). The Charge badge (+2) has no curve here (its burst is dimmer still; not measured).

## Final Bowser phase 2 strat: T2 Super Charge + Do Nothing, T3 Power Bounce (`hc_fb2sc.js`, 12-08)

The runner's strat (Super Charge, not the Charge badge: "i used super charge, not charge"): T1 Peach Beam + partner Do Nothing (the
Peach Beam removes Bowser's Star Rod aura), T2 **Super Charge** + partner Do Nothing, T3 Power Bounce. Boss "Final Bowser phase 2",
**Phase 2 read = "Super Charge on T2 (the strat)"**, the default (the other choice, "Coin + lightning", is `hc_fb2.js` with Mario not
charged).

**Emulator facts** (`fb2sc/sc_t3_log.py` from `states/boss_2304_nbg_t2menu.st`: Normal Boots, Goombario, Mario on 2 HP; 13 turns, seeds
logged every frame from the Super Charge to the T3 target A; `fb2sc/sc_t3_check.js`, fixture `fixtures/hc_fb2sc_turns.json`):
- From the seed at the rays' end (frame 61 from the confirm, where the fb2 lock puts its states) the Charge Timer's Normal Boots Goombario
  turn model (`charge_live/nbg_model.js`: Goombario's Do Nothing on G, Bowser's AI on G + 13 with turn 2's vars, the Close Call roll in
  Danger, `after()` to the next menu: dodges, unguarded hits, KOs and the Life Shroom) then the menu's idle frames (lightning, coin, step)
  give **every seed to the T3 target A, 13 / 13** (2 dodges, 3 unguarded hits, 8 KOs + Life Shroom), and the Power Bounce count from there
  (`hc_fb2.js`'s model, Normal Boots: first hit d + 45, a hit every 26 frames, cap roll a frame before each next hit) equals the
  emulator's 13 / 13. No "charge aura" draws: a charged Mario draws nothing in the menus (the same draws as uncharged).
- **First-hit damage is 2**, not 4: Normal Boots 1 + Super Charge 3 − Bowser's defence 2; then 1, 1, ... (all 13 runs, also after a KO and
  the Life Shroom: the charge is kept). `hc_boots.js` now takes the defence off for phase 2 (Normal 2, Super 3, Ultra 4).
- The coin and the HUD stay up through the partner's menu, Bowser's whole turn (also the KO and revive) and the T3 menu; only Mario's
  Super Charge hides them (renders). The partner's Do Nothing has no screen cue High Caps can read (the Strategies close needs the target
  screen saved, which High Caps keeps for the Power Bounce; the bar does not hide).

**The page** (`hc_fb2sc_core.js` in the page scope, `hc_fb2sc.js` the model + tracker, `hc_fb2sc_page.js` the glue):
1. T2's Super Charge is read with the engine's `fb2` profile (no aura after the Peach Beam); the lock goes to High Caps instead of the
   timer's route (`fb2Lock` hooked): its hypotheses (one seed on the renders, 450-1140 lightning-phase combinations) and High Caps' clock
   (t0 from the trigger, frame 16 + d0 with the Normal Boots Goombario bar-hide anchor).
2. The tracker (`HCFB2SC.Tracker`, in a worker: 10-45% of a core in the seconds around Bowser's turn; on the page's thread it dropped
   pictures): every frame G from 100 on is a Do Nothing hypothesis (prior: a hazard of 1/150 a frame). The lock's coin frame is loose (one
   page run of the first render had the true seed with coin frames 64-70, truth 81: nothing after frame 61 shapes the rays), so every lock
   seed and phase is tried with each next-coin frame 61-108 (prior halving every 8 frames from the lock's). The likeliest 12 lock states
   (growing by 2 a call to 48 once the Do Nothing is placed) spawn Bowser's turn for each G (the Body Slam / Claw flags merged when his AI
   takes the same branch; Mario in Danger or on 6+ HP, half each; a hit guarded 70%); the attack to the T3 menu (`after()`) runs only for
   hypotheses still alive at the turn's end. Evidence: every predicted coin draw against the shines (a shine with a tap near it 0.92,
   without 0.08; a plain draw with a tap near 0.04), every shine with no predicted draw near it 0.05, the purple bolts (hc_fb2.js's
   onsets, seen 1-10 frames after the draw; the capture simulation +6.3..+8.2) weigh the 220 phase. Hypotheses on the same seed and coin
   on the same frame merge. After the Do Nothing the lock states are ranked on their evidence before its AI only.
3. Once the T3 menu has come on 50%+ of the weight, the T3 states (with the console lag split 75 / 25 as the timer's) go to the coin +
   lightning lock's slot (`hcxSetLock('fb2c')`), so Route test / Max / Caps / the strip / Plan & beep plan the Power Bounce from them.
   A later Super Charge (90 s after the lock) reads afresh.

**Checks.** `test_high_caps_fb2sc.js`: the 13 emulator turns carried exactly to the target A (seed, bounces, damage 2); the tracker with
the Do Nothing frame unknown, 61 lock states (the true one, 20 other seeds, 40 wrong lightning phases) x 48 coin frames and the bolts: the
true T3 state reaches 80%+ of the weight within 0.3-20 s on the target screen in 12 / 13 (one not in 30 s), and each 5+ plan made then
holds on the truth (12 / 12; default 4 turns, ALL=1 all 13, ~3 min).
**End to end** (`fb2sc/sc_render.py` render → `fb2_route/t6_capsim.py` capture simulation → the built page frame-fed by
`test_high_caps_fb2sc_page.js` (SLOWK=4: the machine was loaded) → the plan pressed in the emulator by `fb2sc/sc_press.py`):

| render (seed, Bowser's turn) | lock states | true T3 state's share at the end | plans beeped (K+, chance) -> emulator bounces on the planned frame |
|---|---|---|---|
| 2b7e1516, Claw, KO + Life Shroom | 1117 | 0.32 (+ lag-1 copies) | 7+ 46% -> 5; 6+ 90% -> 6; 6+ 60% -> 6; 6+ 66% -> 6 |
| c0ffee11, Fire Breath, KO | 5517 | 0.68 | 6+ 53% -> 7; 6+ 65% -> 6; 6+ 66% -> 6 |
| 13579bdf (Mario 10 HP), Fire Breath, KO | 33 | 0.30 | 6+ 52% -> 5; 6+ 59% -> 5; 6+ 92% -> 7 |

7 of 10 plans reached their cap against 6.5 expected from their own chances; the 90%+ plans 2 / 2. On every planned frame and one either
side (39 frames over the three renders, also an earlier run's) the emulator's bounce count equals the model's on the true state. Each run
fed 3049-3080 capture frames at 1/4 speed (SLOWK=4, the machine was loaded); 54-460 pictures still came late.

**Limits.** Emulator and capture simulation only (no console capture of this strat yet). The Do Nothing has no screen cue, so the T3 states
come from the coin alone: about 4-20 s on the T3 menu / target screen before the plan is confident (the unit test: 12 / 13 turns reach
80% on the truth within 20 s; one did not in 30 s). The phase 2 lightning's 130 phase is invisible and partly confusable (states with the
same seed on another 130 phase), and the bolt lag on console is not measured (hc_fb2.js took +2, the simulation +7). Mario's HP before
Bowser's turn is not asked (Danger and 6+ both tried); the Star Rod / the wave on turn 2 are not modelled (turn 2's vars rule them out
after T1's Peach Beam). A second Super Charge reads afresh 90 s after the lock (or Reset the read). The Charge badge (+2) variant was not
built (the runner uses the Super Charge).

## v16 (hc15 console 12-09 15:34, Blooper Max: "no visual on the page. the list that was there is now gone")
Fixture `fixtures/console_1209_1534_bl.json` (the log's page events), test `test_high_caps_hc16.js`. Blooper, Normal Boots, T1 Super
Charge + Do Nothing, T2 Power Bounce, Max mode; Super Charge read seed 3280cfae.

**What disappeared and why.** Replayed in the hc15 page (the log's shines, coin hides and Charge lock at their times) the page did
exactly what the log says: Max's candidate list and the strip's aim come only from a held lock, and every lock was lost again within
1-3 s. The beep for 20+ (frame 229, from the lock at 812) was played at 281.6 s, the lock was lost at 283.5 s (a shine that fit none of
the locked seeds): Max reset to "The lock was lost", the list and the strip's marker vanished, but the beeps already queued played on
(285.9 s) and the runner pressed on them (+0.5 frame) with nothing on the page. Before that the scan, still filling, had already moved
the target to 22+ minutes away while the 20+ beeps were queued, so even when locked the page showed a different frame from the one
being beeped. After the press the Blooper silence check ran on through the 13 s bounce (coin hidden) and "locked" 1246 at 292.8 s, and
Max beeped again (299.0 s) mid-animation.

**The read.** The video: the first two tapped shines (265.1, 266.6 s) came during Blooper's attack (Mario hit for 2 at ~264.5 s; turn 2's
menu from ~267.5 s), so Blooper's own draws came after them and the turn-2 lock 382 (2 shines + the silence) was false; the shine at
269.9 s did not fit it: a real loss, not an anchor bug. The bug was in what came next: the re-find window started at the false lock's
anchor (431 + the frames since), so it left out the true place. The shines from 269.9 s on (`S.........S....SS`) fit the Charge's stream
at **457 only** (0..3000); hc15 locked 812 (false), lost it, then 1246 (false, from the hidden coin's silence). The bounce gave
**13 hits** (4, 3, 2, then 1 x10 = 19 damage; video 31.4-41.8 s); the model on 457 gives 13 on 5 of the 10 frames around the press.

**Fixes.**
- `bl_charge.js`: a lock that is lost before any later shine confirmed it leaves an anchor that may be false: the re-find window also
  reaches back to that lock's own window start (`anchor.lo0`); the resync cap is 512 (64 cut a one-shine window short); the silence
  check stops once the coin has been hidden 8+ frames since the last shine (`blChQuietOff`). Replayed: 382 (lost), then **457**, kept
  through the last two shines; no lock during the bounce; the coin back starts the next turn's re-find from 457's last shine (929).
- `hc_max.js`: the lock lost while beeping cancels the beeps (`hcMaxLost`, the line says so); once the beeps are on, the target stays
  on that frame until it passes (or a click / Skip / the lock lost); an automatic (highest) target beeps only once the whole horizon is
  worked out (a picked cap beeps at once).

### The Caps table (v16)
The grid of differently sized buttons and the separate Max table are one table in `#hc-side`: a row per cap from the boss's first cap
up to the highest whose median wait is a day or less (Blooper 8-24, Dodge Master 22-40, Lakilester 4-14, phase 2 3-10; the far caps are in
Facts), columns **Cap | Per frame | Wait (median · 90%) | Spread | Next**. Next (Max mode with a lock) = the soonest frame with that cap in
what is worked out, as `m:ss · chance with your spread` (the aimed row shows the target's own), "none in 10:00" when the scan has none,
"…" while scanning. The aimed row is highlighted (Route test: Bounces needed; Max: the picked cap or the target's cap); clicking a row
aims (Route test: Bounces needed = K; Max: the soonest frame with K, click again or Highest for the highest). Caps past the kill are
greyed out and not clickable. Fixed column widths, tabular numerals, 24 px rows: the cells update in place, so the table never changes
size and an opened Facts stays open. Above it, two fixed lines (`#hc-max-out`): the target (`Target 21+ in 0:33 · 42% spread · 100%
perfect`, BEEPING when the beeps are on) and the aim / scan state (Route test: the plan, or what to do).


## v17 (12-12 console runs: Blooper 12:44 / 12:48, Lakilester 12:49 / 12:51 / 12:53 / 12:54)
Fixture `fixtures/console_1212_hc17.json` (numbers from the six logs), test `test_high_caps_hc17.js`.

**Countdown** (`hc_count.js`; the runner: "high caps does not have a countdown yet. only the audio beeps"). A big countdown in the Hit
Line, above the strip: seconds to the press, one dot per beep (the last one bigger) lighting as each sounds, "PRESS A" at the press,
the cap and frame. One schedule: `__hcPage.playBeeps` (hc_core.js) records the series it scheduled (`window.__hcBeepSeries`: the press
time with the Beep offset and the boss's press offset already in it, the engine's beep count and gap) and `cancelBeeps` clears it; the
countdown only reads that, so it shows exactly what plays (the test checks it on all 8 beeped plans of the 12-12 logs). No series:
NOT LOCKED (no seed for the boss) or LOCKED with the next target's ETA - never a number of its own. Reset / a boss change clear it;
at phone width it stacks.

**After the press**: the readout under the countdown: frames late / early against the plan (the bar hide's error minus the offset the
beeps were moved by), the frame that is, its count on the lock (Max: its rows; Route test: the boss's model), and the plan's window
(frames around the target that give the cap) - inside or outside. Logged as `hcPressRead`. It stays until the next series.

**Press offset** (`hc_ext.js`). The Lakilester presses read +10.8 / +9.03 / +8.65 and pulled the one shared offset from 1.14 to 1.92
(every later beep earlier). On the 12:51 video the target screen's name tag goes 314 ms before the page's barHide there, 169 ms at
Blooper (12:44 video): over the bright flowers the HUD slides off before the hide is read. Lakilester's latency is now 395 ms (250 at
Blooper): those presses read +6.5 / +4.7 / +4.3 frames after the beep (+3.2 / +1.2 / +0.6 after the bias). Each boss learns its own
offset (`hc-pressbias-v2-<boss>`, seeded from v1 without the clipped +3s); |err| > 4, or > 3 from the boss's median, is an outlier,
logged and not learned, unless the last three outliers agree (same side, within 2 frames). (v18: the press-frame convention is the same for both, see "v18" below.)

**12:48 Blooper 11 (planned 19).** Rebuilt from the log (the read's anchor 6741 on the Charge's stream 29b1262c, the last shine at
298615 ms, the beep): the beeped frame is 89 frames after that shine and gives **19 with first hit 4**, the plan. The bounce did 1, 1,
... (video): the Super Charge was used by the 20-cap bounce, and the page still had first hit 4. With first hit 1 (6 stars a hit, not
8) frame 89 gives **11**, and the press (+0.9 frames, frame 90) also 11. So the 11 was the stale first-hit damage, not the timing. Fix
(`bl_charge.js`): the coin hidden after a lock (the bounce) sets First-hit damage back to the Boots' (`blDmgAfterBounce`); a new
Charge read sets it again. The 12:44 20: frame 77 after the 916 shine gives 20, pressed on time (err 1.13, offset 1.14).
`beepsCancelled n 3` before each new series was the last series' three already-played beeps (shared/beeps.js keeps them listed);
Max now cancels only a series still to come. `pS 0.434` is not stale: with one state the soonest frame of a cap is usually one
where only that frame and one rare neighbour reach it: the press spread's weight of the exact frame (~38%) plus that neighbour's (~5%), 43%. It is the chance with the spread, not a page fault - a 43% target misses more often than not.

**Blooper's attack** (the runner: "blooper has 2 attacks, ink, and body slam. that can pinpoint the seed down further"). Decomp
(pmret/papermario `src/battle/area/tik2/actor/blooper.c` `EVS_TakeTurn`; the JP ROM has the same script at 0x61357C: GetStatusFlags,
IfNotFlag SHRINK, `RandInt(100, LVar0)`, `IfLt(LVar0, 50)` SpinDrop else InkBlast): one draw at the start of its turn, `rand_int(100)`
= `rand_int_internal(1009) / 10` (`src/43F0.c`), body slam when < 50 (the new seed < 2126201500: 49.5%), else ink; shrunk: always body
slam. No other draw before it in its turn; the attacks' own draws (ink effect, the hit's stars) come after. Super Blooper
(`super_blooper.c`) has its own rules; not this fight.
On the page: **Ink (I) / Body slam (B)** buttons under the Blooper settings; each tap is logged (`blAttack`) and checks the places
held (turn 2's or the re-find's): a place stays if any place its choice draw could be at (after the rays and the partner's turn,
at least 40 draws before the place, not after the tap's frame) gives that attack; an attack that fits none of the places is ignored
(warned, nothing dropped). **Measured: no narrowing.** On the 12:44 log (ink, video 14.5 s) it rules out 0 of the 514 places of the 8
logged re-finds (body slam would also have ruled out 0): the choice draw's place is only known to a window of ~100 places (it
depends on the runner's menu time and the partner's turn), and one 50/50 bit over W places rules a wrong place out with chance
0.5^W (W = 1: 50%, 2: 26%, 4: 8%, 8+: 0%). It would need the frame of Blooper's turn start to within a frame or two (not visible to the
page), or per-attack draw counts (emulator) to narrow the turn-2 window. The taps are logged with the places for that.

**Lakilester** (`hc_live.js`, `laki_charge.js`).
- 12:50 and 12:53: the one held state was dropped on flower misses and the next search found the same stream again (257 at F 243 and
  318 at F 294; 444 at F 405 and 944 at F 831 - each 7/6 steps a frame apart): the misses were the reads. The last state is now kept
  (doubtful, `hcxLakiKeepLast`) and the new flowers are searched again (replace if they find states); it goes after 7 misses in a row.
  A coin shine on its predicted frame (within 1.5) clears its misses (`hcxLakiConfirm`).
- 12:54 / 12:55: after the bounce the Super Charge read kept searching turn 2's window (35 + (F - 48) * 7 / 6 +- 26 steps), which
  cannot hold a later turn: ~20 tries over 30 s, 0 every time. Now the last held state is an anchor (seed, frame, page time) and the new
  flowers are searched from it first (`hcxLakiAnchor`): every place from 1 step a frame to the idle model's place + 900 (the bounce,
  Lakilester's attack, the partner), each coin phase, from 4 flowers (Flowers only needed 8). Synthetic (laki_model): 6 of 6 re-found
  after 80-380 extra draws, 20-45 s later, in <= 40 ms.
- 9-11 frame press errors: mostly the bar-hide latency (above); the video puts the presses ~3-5 frames after the beep.
- The battle background of the 12:49 run is not the usual one (the runner); the flower checks there missed as in the other runs.

**12-12 13:06 Final Bowser phase 2 ("no lock, 4 cap, 2 charges").** Log 13:07:14 (the part before was erased) and video. The phase 2
coin + lightning read never searched (no `hcFb2Search`: the coin was hidden by actions before ~43 bits, and it assumes Mario not
charged). The Super Charge read (Charge Time's `fb2` profile) found no seed (`chargeNoLock`, compact redo score 1779); the aura check
(`hcAuraRead`, the phase 1 profile with the Star Rod aura's per-frame draws) **locked** (76a7fb7a, ratio 2.15): Bowser's blue aura was up
(the video: blue flames on his back the whole time). High Caps' phase 2 models have no aura, so there was no plan and no beeps; the
bounce at 1412.6 s was unplanned and the 4 was luck. "2 charges": the bounce's first hit showed 6 (Ultra Boots 3, two Charges, Bowser's
defence 2) - the First-hit damage setting must include both Charges (the star count per hit, 10 at 5+ damage, 8 at 3-4, depends on it);
the page sets it for one Super Charge. Now: the countdown box says NO PLAN while that aura read is fresh, and the aura message says a
bounce then is luck. Not done: a phase 2 bounce model with the aura's draws (needs the emulator).

**What a saved log is.** The log's first key is `"tool": "HighCaps"`, `"page"` is `"HighCaps v17"` (tool name first, no space; logs
before v17 say `"High Caps vNN"`), then `"boss"` (blooper / laki / final-bowser-p2 / final-bowser-p2-sc), `"mode"` and `"bosses"` (every
boss used in the session, the last one last); an `attempt` event at the page start, each boss change and each new lock. The file is
`HighCaps-v17-<boss>-<date>_<time>.json`. `build_hc.py` hooks the engine's log writer on its `events: SLOG` line and `logFileName`
(High Caps build only).

## v18 (v17's open items, then the Spike (Lakilester) No-ACE plan)
Tests `test_high_caps_hc18.js` (fixture `fixtures/console_1212_laki_flowers.json`), analysis `pm-kooper-bot/spike_plan_orders.js`.

**Flower detection on the console videos.** The four 12-12 Lakilester videos through the page's tracker (ffmpeg, the game picture
cropped from the OBS layout, 160x120, 30 fps, `LAKI_SCALE` 1.09 for the visible picture). Ground truth by self-consistency: a seed
`lakiFastSearch` finds from the video's own flowers that then predicts its later flowers. **12:53**: 920ddf3b predicts all 33 flowers of
the 31 s read (spawn frames -2..+4 from the true ones around the fit, x within +-5; 2 were at +4). **12:54**: 94d252fe, 19 of 19
(-2..+4, x +-5). **12:49** (the unusual background) and **12:51**: no 7-flower window gave a seed that predicts the later flowers -
short tracks (seen 13-28 frames) break the runs there; not tuned further. Changes: the prune check's frame tolerance is +-4.5 (it was
+-3.5 and missed the +4s - the 12:50 / 12:53 lost locks), and a flowers-only search starts after **6 flowers** (was 8) and locks up to
128 states (was 64). Thresholds and projection were left as they are (x within +-5 on both videos).

**Time to seed** (flowers-only, measured on the videos; the true seed was always among the results):

| video, start | 4 flowers | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|
| 12:53 f453 | 31265 seeds (3.1 s) | 1542 (4.1 s) | **34 (4.8 s)** | 1 (5.7 s) | 1 (7.0 s) |
| 12:53 f760 | 18469 (2.3 s) | 655 (3.0 s) | **39 (4.0 s)** | 1 (5.2 s) | 1 (6.3 s) |
| 12:53 f1050 | 41084 (3.3 s) | 1437 (4.2 s) | **44 (5.0 s)** | 2 (5.9 s) | 1 (6.6 s) |
| 12:54 f346 | - | 2041 (4.3 s) | **48 (5.0 s)** | 1 (5.7 s) | 1 (6.7 s) |

(time = from the first to the last flower used; the search adds 6-12 s single-threaded in node, about a quarter with the page's
workers.) 3 flowers leave ~500 000 seeds without z and life (the README's "3 leave 1" used exact z and life, which the console picture
does not give). So 6 flowers is the fastest safe point: 34-48 seeds, locked and pruned to one by the 7th flower a second later.

**The anchored re-find on a console capture.** 12:53: the true state before the bounce as the anchor, the first 4 flowers after it
(f1643..1721): one place found (1424, the idle model's 1390 + 34 draws), 25 ms. The video ends 2 flowers later, so it is not
checked further.

**Press-frame convention (Lakilester vs Blooper).** Both models were verified with the same harness convention: the A input on
emulator step d with the seed taken before that step (`blooper_charge/bl_pb.py` + `bl_pbcheck.js`: `blBounces(L[f0].s0, D - f0)`;
`laki_pb_log.py` + `test_laki.js`: A on step d from the seed at step 0). The "+2" in the Blooper Charge notes is not in the committed
check. So the beeps use one convention for both; v17's warning is withdrawn. Not re-run in the emulator here (the debug core and the
battle states are not on this machine).

**Blooper's attack.** Fundamentally one bit over ~100 places of the choice draw (it follows the runner's menu time and the partner's
turn), so it does not narrow the seed; the buttons now say "log only" and the message says so. Measuring the draws from an observable
point to the attack's RandInt needs the emulator's debug core (rand_int caller log) - not done.

**Final Bowser phase 2 with the aura.** Not feasible in this session: it needs the aura's per-frame draws logged in phase 2 (debug
core), a model and its check. The page says NO PLAN with the aura up (v17).

### The Spike (Lakilester) No-ACE plan (`spike_plan.js`, Lakilester route mode)
Analysis (`node spike_plan_orders.js N seed window toss`: every 5-turn plan of Mario SS / W / PB / J and Sushie SQ / BF that can be
paid with 10 HP / 10 FP, 1000 laki_model states, the page's press spread; each bounce turn a fresh lock; the last bounce turn the exact
need, earlier ones the frame that maximises P(kill by T5); a 6th turn when Mario survives):

| plan (10 s look-ahead, tosses guarded 3) | fixed | bounce turns | P(kill by T5) | P(kill by T6) |
|---|---|---|---|---|
| **SS+SQ, PB+SQ, W+SQ, PB+BF, PB+BF** (best; also W+BF / PB+SQ swaps) | 27 | 3 (T2, T4, T5): 23 | **75.9%** | **99.4%** |
| SS+SQ, PB+BF, PB+BF, W+SQ, PB+SQ | 27 | 3 (T2, T3, T5) | 75.9% | 99.4% |
| runner's SS+SQ, PB+SQ, W+SQ, PB+SQ, J+BF (SS on T1) | 31 | 2: 19 | 14.5% | 89.8% |
| ... SS on T2 (PB+SQ, SS+SQ, W+SQ, PB+SQ, J+BF) | 31 | 2 | 14.5% | 89.8% |
| ... SS on T5 (J+SQ, ..., SS+BF) | 31 | 2 | 14.5% | 89.8% |
| ... SS on T3 / T4 | - | - | cannot be paid (FP) | |

5 s look-ahead: 64.9% / 98.9% (best), 8.0% / 87.1% (runner's); 30 s: 88.0% / 99.8%, 25.8% / 92.8%. Unguarded tosses (4): the best plan
76% by T5 and no 6th turn (Mario at -2), the runner's 19%. (The P(kill by T5)-only optimum is a little higher: 76.3% / 19.4% at 10 s.)
Where the Shooting Star goes does not change the odds (the need is the same and nothing carries between turns, so it cannot serve as a
re-read window); it only has to leave the FP for the bounces. The gain is the third Power Bounce: Belly Flops instead of two Squirts
keep the FP for it, and 23 over three bounce turns (~8 each) is far likelier than 19 over two (10 + 9, isolated frames).

On the page (Lakilester, route mode): **Kill by the last turn (Spike plan)** (and **Use the suggested Spike order**, which also sets
Lakilester read = flowers only and first hit 1); the route takes Mario's damage (SS 6, J 2, J1 1); each bounce turn's frame is picked
for P(kill by the last turn) (`spikePick` over the look-ahead with `SPIKE_TABLES`; the last bounce turn the exact need, short of it what
a 6th turn finishes, worth half); the status shows Mario's HP / FP (fields, tosses guarded 3 or 4), P(kill by the last turn), what
cannot be paid, whether a 6th turn is fatal or possible, and when the last turn could afford a Power Bounce; **Turn done** takes what
was actually done (Mario did / Sushie did; a different Mario action swaps with its later place in the route), updates Lakilester's HP
and Mario's HP / FP, drops the lock and shows **RE-READ** on the next bounce turn (status and countdown). Logged: `lakiTurnDone`.

## v19 (14:26 console, the runner: "the beep is not off, but the prompt on screen definitely is")
Video 14:26:06 (the page is in the OBS layout) and log 14:26:31, the 21+ series (tPress 301909 ms, 3 beeps 500 ms apart). The page
clock and the countdown's own PRESS A frame put page time = video time + 293.08 s. The beeps were heard (audio onsets) at 7.936 /
8.434 / ~8.93 s, i.e. 111 / 109 / ~105 ms after their scheduled times; the countdown's dots lit at 7.833 / 8.333 / 8.83 s and PRESS A
at ~8.825 s - exactly the schedule, so **101-110 ms before each beep was heard**. Cause: the countdown drew the beeps' scheduled
times on performance.now; `shared/beeps.js` schedules a beep at context time page/1000 + beepOff, and the speaker plays it the output
latency later. ChargeTime draws its own count number the same way (st.plan.tPress, no audio latency) and its strip with the runner's
Visual offset; on this video High Caps' strip marker crossed the now-line ~150 ms after the scheduled press (pressT(d - 0.5), without
the Beep offset), close to the heard last beep.
**Fix** (`hc_count.js`, `hc_core.js` `__hcPage.audioClock`): the countdown reads the beeps' own audio clock (the engine's `ac` and
`beepOff`, the ones ChargeTime's beeps use): the lag of a beep scheduled at page time t is pT - 1000 cT + 1000 beepOff from the
context's output timestamp (else outputLatency + baseLatency), the median of the last 20 samples (4 a second), clamped to 0..400 ms;
each series is drawn with the lag at its start (dots, number, PRESS A all moved by it; the beeps are unchanged), and `hcCount` logs it.
With the video's lag the dots land -3 / -1 / +3 ms from the heard beeps (`test_high_caps_hc19.js`); on the runner's machine the lag is
what its browser reports - the next log's `hcCount.lag` says what it was.

## v20 (14:37 console Blooper, the runner: "only a 10 cap. are the damage numbers influencing the rng?")
Log 14:41:16, video 14:37:47. **Yes - the damage of each hit changes the random numbers.** Each hit's sparks are drawn by
`show_damage_fx` (decomp `battle/190B20.c`) -> `fx_firework` (`effects/firework.c`): (intensity * 5 + 20) / 3 + 1 parts, one
`rand_int(359)` for every part but the first, intensity by the hit's damage: **6 draws below 3, 8 for 3-4, 10 for 5-8, 11 for 9+**
(blmodel's `nstars`, emulator-matched). So the first hit's damage sets how many numbers every hit draws and moves every later cap
roll. The damage popup itself (`effects/damage_indicator.c`) draws none.
**This run:** Super Charge on turn 1 *and* turn 2 (video; FP stays 15/15), so the bounce went 7, 6, 5, 4, 3, 2, 1, 1, 1, 1. The page
saw only the first Super Charge (its Charge reader rested between a fresh read and its turn-2 lock) and planned with first hit 4.
The lock was right (1147 on the Charge's stream 171bcc26; 40+ later shines over 145 s all fit it; the first turn-2 lock 868 came from
shines during Blooper's second attack and was lost and re-found, as designed). Frame 4495 after the lock's last shine (place 1519)
gives **21 with first hit 4 (the plan) and 10 with first hit 7 - what the game gave**; the press was on 4495 (off -0.36).
**Fix:** the Charge reader watches all the time; a Charge read that locks before a bounce stacks its damage on the earlier ones
(`BLX.plus`: first hit = Boots + every Charge held; the bounce clears them, `blDmgAfterBounce`). The countdown box shows the damage
the plan assumes (first hit, the next hits, the HP limit, the Charges read) with -/+ to correct it in one tap (`hcDmg0Set`), and
`hcMaxBeep` / `hcCount` log `dmg0` (and the HP). Blooper's HP is not seen by the page: Enemy HP left stays a setting (shown there).
**Press reads across a picture gap (as Charge Timer v268).** The bar hide that times a press can fall in a gap between the page's
pictures; the read may then be anywhere within half the gap. High Caps now takes the gap before the hide from its own capture frames
(and the engine's target-close note, `V.closeUnc`): over 45 ms, the press is not learned (`pressBiasSkipped`), and the after-press
readout says "? uncertain: a N ms picture gap" when the counts in that range disagree on the cap, else the verdict ("outside the
planned window" rather than a fail); `hcPress` / `hcPressRead` log `gapMs` and `uncertain`.

## v21 (15:13 console Blooper 20 cap, the runner: "fix any timing thing that might be wrong here")
**The press:** on the beep - the input display lit A at 4.50 s, the last beep heard at 4.502 s; read +0.13 frames, inside the 20+
window (frame 2665 only); the offset update 1.75 -> 1.87 (err 1.89) is an ordinary one.
**Countdown vs heard beeps.** The beeps on the runner's videos are heard 108 (14:26), 113 (14:59) and 119 ms (15:13) after their
scheduled times while the browser reports 45-50 ms; v20's dots lit 63-70 ms early. A **countdown offset** (ms, default 65, the box's
damage row, kept in `hc-countoff`) is added to the browser's lag; `hcCount` logs `lag`, `lagBrowser`, `countOff`. With 65 the three
videos come out -2 / +5 ms. The strip marker already crossed on the heard beep (it is drawn at the target frame, without the Beep
offset).
**Other timing in the log.**
- The first series (d 14557, K 19, first hit 1) was valid: the lock held (the later re-find found the same stream); no press - the
  runner let it pass (the bar stayed up).
- The lock loss at 802.5 s was the coin detector reading nothing for 15 s (`coinNoShine`), then a shine that fit no tap pattern: the
  re-find took 9.6 s for the same stream (22776 = the old anchor + the idle frames). Now a shine after such a dropout (the engine's
  `coinNoShine` since the last tap, or 12+ s without one, coin not hidden) keeps the lock when the locked stream has a shine within 3
  frames of it; the taps start again from it (`blChGapKept`), so Max keeps its scan and target.
- `beepsCancelled n 3` with `hcCapPick` was the last series' played beeps; the Caps table now cancels only a series still to come.
- `chargeNotSeen "no burst"` after the press is the Charge reader checking the bounce's bar hide (it watches all the time since v20):
  a correct "no Charge here", harmless.
- `fb2T5Hp` in a Blooper session: the engine's Final Bowser turn-5 HP watcher followed the timer's hidden route step; on the High Caps
  page it now runs only in High Caps' phase 2 Super Charge mode.

## v22: Blooper's intro message (the shake read, the hold planner, the carry to the battle)

The runner: "HighCaps should track the blooper message too". Blooper's "ゲッソーッ!" box (tik_01, before the battle) shakes its 6
characters by one game pixel every frame with the RNG: 12 draws a frame (`rand_int(10000) % 2` for x, then y, characters left to
right; msg_draw.c), held as long as A is not pressed. High Caps now reads it, finds the seed before the battle, plans how long to hold
it, beeps the release, and hands the battle's seed to the Blooper read so the battle's coin only confirms it.

**What the page does (Blooper picked, "Message read" on - the live row; `bl_msg.js` pure parts, `bl_msg_live.js` page glue):**
1. Every capture frame it samples the text region (game x 44..252, y 14..68, 3 samples a game px; `__hcPage.sample`); a new game
   frame when the picture changed (60 fps capture: each game frame shows twice; a held frame for 3 captures is a console lag frame).
   The box is up when the region matches the stored template (`bl_msg_tmpl.b64`, from the 16:54 clip) with NCC >= 0.6.
2. Each character's shift against the first full frame: NCC at the 9 shifts (-1, 0, +1 game px in x and y), per axis the best when it
   wins by 0.02 at NCC >= 0.6 (the box's offset is taken from the first frame only: a per-frame template fit follows the shake itself).
   An axis seen at both levels gives absolute bits (the lower level is 0): 12 bits a frame.
3. Seed search: 4 consecutive frames with >= 40 known bits, all 2^32 seeds in up to 6 workers on the WebAssembly kernel
   (`shake_kernel/shake_kernel.c`, `build_shake_kernel.sh`; ~4 ns a seed: 17 s on one thread here, 6.7 s in the page test's
   workers); a hit is followed over every frame seen since; one left = locked. A coin / drip draw inside the 4 frames makes the window
   fit nothing; the next window is tried.
4. Tracking: each new frame's place (`trackNext`: the smallest gap whose 12 bits fit; 10+ bits and no miss needed, 12 bits one
   miss); 13 extra draws = a picture the console did not show (16:54 clip: one). The extra draws per row give the world
   (`worldRow`): the status-bar coin (24 / 48 rows by its value) and the 4 sewer drips (RandInt(200) = v, the drop's next draw
   v + 122 rows later; 13 of 13 pairs in the traces). Every split of the extras over the rows is a hypothesis; once one world is
   left with the coin and all 4 drops seen (121-281 rows into a hold in the traces) the hold planner runs.
5. Hold planner (`holdScan`, in slices): every release row A from 4.8 s on to "Hold up to" (default 20 s); for each, the 3 battle
   load phases (below) and the bounces over "Battle look-ahead" (default 10 s, from 3 s after the intro text); the highest cap on all
   3 phases, its soonest release. Only text-safe releases count (below). The countdown says **HOLD / Hold… release (A) in N s for
   K+**, the beeps come ~4.5 s before (the page's one beep engine; the series carries `hold`, the countdown's last line says
   "Release the message (A) on the last beep"). The release beep uses the press offset learned for 'blmsg' (`hcPressLearn` with the
   release rows seen; it starts from Blooper's target-A seed values).
6. The release: rows A..A+3 still shake 12, A+4 draws 10 (characters 2-6), A+5 8 (3-6) as the box closes: the 10-character frame
   gives A. The box gone without it: rows last-3..last are all kept. The battle's stream place after the intro text is worked out
   for each kept release row and load phase and handed to the Blooper read (`bl_charge.js __hcBl.onMessage`: the Charge read's
   re-find with an anchor and a span of a few places, in either Blooper read mode): on Mario's menu the coin's shines lock it
   (3 shines in the page test) instead of the ~40 s cold coin lock.

**The message -> battle model (emulator, debug core, `rngtool/ff_map/msg_trace.py`; 12 traces, Goombario and Lakilester, holds 40-475
rows, text paced 2-45 frames; every row's seed matched by `msgRun` / `holdRow`):** release row A; rows A..A+5 shake 12, 12, 12, 12,
10, 8, then the world goes on (drips, coin, step) until the battle loads on row L = A + 99..101 - the first row >= A + 99 on a fixed
phase mod 3 of the console's frame count (30 of 30 runs), unknown to the page, so plans hold on all 3. Rows L and L + 1 draw the step
twice (a coin on row L before both, on L + 1 between them); the coin's interval over the load is 2 rows short; row L + 5 starts with
Blooper's stage set-up (RandInt 100, 200 x 4 interleaved, 9 draws); from L + 66 the intro text prints 85 characters (rand_int(15) each):
7 on page 1 one a row, then pages 2 and 3 after an A each - so **the runner's text paging moves the coin's draws** unless no coin draw
falls while pages 2-3 print. With A mashed (every 2-5 frames) the text ends by L + 92; a release is text-safe when the coin draws
nothing on rows L + 73..L + 92, and then the battle state is exact whatever the mash (2 traces checked to the seed). Then the menu: only
the coin and the step.

**What the planner reaches** (`ff_map`-style simulation over the model: 30 random held states, release in a 15 s window, 10 s battle
look-ahead): highest cap on all 3 load phases median 21 (>= 20 80%, >= 21 50%, >= 22 7%); the in-battle press spread (38% on time
for a one-frame cap) still applies after.

**Console evidence:** the 16:54 clip (held 2.75 s, seed overlay): the page's measurement reads 984 of 984 bits, 3 frames (36 bits)
already leave one seed over all 2^32 (6334c766), tracked over all 82 frames with 0 misses and 14 of 14 overlay values read by eye
matched (one 13-draw gap: a picture the console skipped). The 16:38 clip (A pressed at once) fits too (3069c396, 4 clean frames).

**Not verified on console (needs a held-message clip with the release, the battle start and the first menu):** the release row
seen from the closing box (10 characters drawn) on a real capture; the release press timing (the beep vs the row actually used:
learned from the first releases); the carry and the 3-shine confirm in battle; that the runner can mash the intro text by L + 92;
the template detection under another capture calibration (+-4 game px searched).

Files: `bl_msg.js` (model, search, world, planner, picture), `bl_msg_live.js` (page), `bl_msg_tmpl.b64`, `shake_kernel/` (C + wasm),
`bl_charge.js` (onMessage, the anchor span), `hc_count.js` (HOLD / release in the countdown), `build_hc.py`; test
`test_high_caps_hc22.js` (fixtures `hc22_msg_traces.json`, `hc22_clip1654.json`, `hc22_clip1638.json`: numbers only).

## v22.1 (12-12 17:36 / 17:38 console: "did it read" - the message read never started; then the no-hold case)

**Why v22 never read:** the text region was sampled through the page's game-raster map (`chgMap`: capture x = 3.2637 x + 272.82,
y = 3.3221 y - 31.09 in its 320 x 240 space) at the coordinates of v22's own clip map (3.031 x + 310, 3 y), so the page looked 27 px
up-left of the text at 8% too large a scale; the template scored 0.52 at the edge of its search, the reader stayed off, and nothing
was logged. The node tests fed the pictures straight in and never went through that map. Now `RG.box` is the same region in the
page's raster space (`test_high_caps_hc221.js` 1 and 3a: a 1280x720 picture with the message where the console clips have it,
through the page's real capture path: NCC 0.996). `blMsgCfg` is logged at load and `blMsgWatch` (the best template score) every 5 s
while Blooper is picked and nothing is read, so a silent miss shows in the log.

**Reading, rebuilt on the 3 console clips (17:36 held, 17:38:08 held, 17:38:49 no hold), numbers in `fixtures/hc221_clips.json`:**
- The frame list starts at the first picture with all 6 characters drawn (each >= 0.85 NCC against the template's): v22 took the
  first picture over 0.8 overall, while ソ-ー were still printing (17:36), and every later frame read those characters wrong.
- A character under 0.6 NCC (fading, cut off by the closing box) is not read on that frame (17:38:49: a faded ゲ read one pixel off).
- The search uses shifts between frames directly (`relCons`: a character that moved gives both bits, one that did not gives an
  equality pair; the kernel takes pairs too) instead of needing both levels seen per character.
- Held: the first 4 full frames give one seed on both held clips (47-48 bits), the overlay's; tracked over every later frame
  (161 / 39) with 0 misses. In the page (headless, 3 workers) 17:36 locked 20 s after the box appeared (the search takes ~14 s
  there; ~4 s a seed-quarter per thread here).
- **No hold** (B held, the box closes at once): the box shakes on 6 rows but only the first 4 are readable (12 draws each; the 10 / 8
  draw rows are too faint). When the box is gone without a lock, every frame read is searched as 12-draw rows: the 17:38:49 clip
  gives **one seed from its 4 frames (33 bits), the overlay's** (3 frames leave 76). Seeds left (up to 64) are all carried: the
  release row is one of the last 4 read, each seed with its own window, and the Blooper read's re-find (bl_charge.js) checks every
  carried seed's window on the battle's first shines; one place left picks the seed. The search takes ~5-16 s after the box closes,
  well inside the battle start (~7 s) and the intro text.

**Max mode:** no new beep series while the status bar is hidden (17:41 console, a 22 cap: Max beeped d 3376 1.5 s into the bounce);
logged as `hcMaxHidden`.

Not verified on console: the carry and the battle confirm (no clip yet runs from the message through the battle's first shines).

## v23 (12-12 Lakilester 17:45 / 17:49 / 17:52, Blooper 17:33 "power rush screwed me over")

**What went wrong in the three Lakilester runs (logs `HighCaps-v22-laki` 17:47:34, 17:50:17, 17:52:43; the 17:52 video):**
1. **Every plan used first hit 4; the hits did 1** (17:52 video: 1, 1, 1, ...). The strat default put a Super Charge into every fight
   (Boots 1 + 3), and picking Lakilester after Blooper set it. Wrong first hit = wrong spark draws on every hit, so the planned frames
   were not the ones the page thought (17:52: K11 on d 1499, the read said 4).
2. **The held state ran on through Lakilester's turns.** His Spiny Toss (and the bounce) hid the coin 3.3-3.5 s, under v17's 4 s
   "an action" line, so the read was not restarted; the next flowers pruned the state to nothing 9 times (misses up to 6 in a row,
   "doubtful"), and the page beeped on those states meanwhile.
3. **Two page errors** ("Cannot read properties of null (reading 'done')"): a flower search finished after the coin hide had reset the
   tracker.
4. **Max beeped a new target every ~4 s all fight** (21 and 44 series), also through actions (v22.1 already stops a new series while
   the status bar is hidden).
5. **Bar hides of other actions read as presses** (+27.7, +24.7 frames): flagged as outliers and not learned, but shown.
6. **Turns were not followed**: Max mode only; the route mode's Turn done was manual.

**Fixes:**
- **First hit = the Boots + the charges read in this fight + the attack badges, less the defence** (hc_boots.js): Blooper adds each
  Charge / Super Charge the reader saw, Lakilester the Super Charge read, phase 2 keeps its strat's Super Charge; set when the page
  loads and on every boss change (the panel default is 1 now). The run's Blooper (no Super Charge) and the Spike route plan on 1.
- **An action is a coin hide of 3 s or more** (was 4 s): the Lakilester read restarts after his turn and after the bounce.
- A flower search that ends after a reset is dropped (`hcxLakiSearchStale`).
- **Route mode follows the turns by itself** ("Follow the turns by itself", on by default): a turn is three actions (Mario, Sushie,
  Lakilester: coin hides >= 3 s); the bounce count is the press read's (the count on the locked state at the frame pressed); after
  the third action Turn done runs (Lakilester's HP, Mario's HP / FP, the next turn, the re-read). Turn done stays as the override.
  Logged: `lakiAutoAct`, `lakiAutoTurn`.

**Attack badges + Mario's HP from the HUD** (hc_badges.js, "Attack badges" in the live row; generic, nothing on by default):
decomp `calc_player_damage_enemy`: the first hit = the Boots + Power Plus (+1 each) + the jump Charge + P-Up D-Down (+1) - P-Down
D-Up (1) + Merlee / Turbo ("other") - HP Drain (1) / Mega HP Drain (2) + a Rush (Power Rush +2 at HP <= 5, Mega Rush +4 at HP 1,
replacing it; set at the turn's start) + All or Nothing (+1), less the defence; each later hit one less, never below 1. **Mario's HP
is read from the HUD** (`HP n/10`; digit templates from the runner's captures: 0 1 2 4 5 6 7 8 and the 1 of 10; 3 and 9 have not
been on a capture: read as unknown, the typed HP is used) while a Rush badge is ticked; 3 equal reads in a row set it, the first hit
follows (`hcHpRead`, `hcAtkBonus`). The plan line says it: "Plan assumes first hit 6 (+2 Power Rush (HP 4)): 6, 5, 4, ...".
- **17:33 Blooper checked:** HP 4 (Danger), Super Charge read, Power Rush: 1 + 3 + 2 = 6, the video's 6, 5, 4, 3, 2, 1, 1, 1, 1.
  Re-simulated from the video's seed overlay (frame 0 = 0x132c2300, coin due 14): the planned frame gave 20 with first hit 4 and 15
  with 6; the press was one frame late (+0.8): 14 with 4, **9 with 6 - what happened**, and Blooper (24 HP left) died on hit 9 anyway.
  Both the damage and the press. The press offset learns from times only (bar hide - beep), so a damage mismatch does not move it.
- HUD read: 12 of 12 console captures (HP 1, 4, 6, 7, 8, 10) right (`fixtures/hc23_hud_hp.json`).

Tests: `test_high_caps_hc23.js`; boots / caps / hc22 / hc221 updated for the first-hit rule and the header.
Not verified on console: the turn following (no route-mode run yet), the HUD read under another capture layout.

## v24: the Blooper plan - the mathematically fastest kill (the runner: "we should do what is mathematically best for blooper")

**Question.** From Blooper's intro message to the kill, on the runner's route (Normal Boots Power Bounce at 1 damage a hit, no Super
Charge, no Power Rush, Goombario, Blooper 30 HP / defence 0 / 3 damage a hit on Mario), what minimises the expected time? The runner's
idea: hold the message for a 22 on T1, then 8 on T2.

**Answer: don't hold, don't wait. Release the message at once, mash the intro text, Power Bounce at once on every turn; Goombario
Do Nothing except where a Headbonk saves a turn.** Expected **57.5 s** (sd 2.4 s) from the message to the kill; the kill comes on T2
7%, **T3 93%**, T4 under 1%. The runner's "hold for 22" averages **131 s** (sd 33 s). Every plan that reads the seed first is slower:

| Strategy (400 random fights, fitted press spread 7/23/38/27/5%) | mean s | sd | p10 / median / p90 | kill T2 / T3 / T4+ | T1 cap |
|---|---|---|---|---|---|
| **No hold, Power Bounce at once every turn (the plan)** | **57.5** | 2.4 | 57.4 / 57.5 / 59.6 | 7 / 93 / 0% | 11.1 |
| No hold, the seed carried to battle, best expected-time frame after the 2-shine confirm | 61.9 | 5.1 | 54.8 / 62.4 / 68.0 | 42 / 58 / 0.5% | 13.5 |
| No hold, aim the soonest exact 16+ | 62.7 | 5.6 | 55.2 / 63.2 / 68.8 | 37 / 63 / 1% | 13.1 |
| No hold, aim 18+ | 71.0 | 11.5 | 57.6 / 69.3 / 86.8 | 43 / 57 / 0% | 14.0 |
| Hold (planned release, expected-time objective), budget 20 / 30 / 60 s | 74.9 / 75.0 / 75.2 | 5.5 | ~68 / 75 / 82 | ~41 / 59 / 0.3% | 13.7 |
| Hold for an exact 16+ / 18+ / 20+ (the v22 hold planner, 60 s budget) | 77.6 / 83.9 / 99.3 | 6-24 | | ~43 / 57% | 13-15 |
| **Hold for an exact 22+ (the runner's idea)**, T2 then optimal | **131.2** | 32.6 | 91 / 126 / 177 | 43 / 56 / 1% | 14.8 |
| No hold, aim 20+ / 22+ in battle | 92.9 / 95.9 | 25 | | ~45 / 55% | 14.6 |

Variants (same fights, `blooper_plan/results.txt`): press spread 45% on time - plan 57.4, best read-first 61.6; a Super rank
Headbonk (4 damage) - plan 51.8 s (T2 kill 63%), read-first 55.8; no Headbonk - plan 58.6; the seed search 5 s instead of 10 s -
holds still 67.7+; **a perfect press** - read-first 58.2 vs the plan 57.3; **an oracle** (the exact state known the moment the menu
opens, no confirm) - 55.7 vs 57.3: the most any read could ever buy here is ~1.6 s. If the plain Charge badge is equipped, T1 Charge
costs ~13.6 s (menu, 154-frame animation, partner, Blooper's turn) and saves 3 bounces (~2.6 s): ~8 s slower. Items (Thunder Rage 5,
Fire Flower, POW Block 2, Snowman Doll) replace a Power Bounce that does 8+: never better, except Thunder Rage at exactly 5 HP (~0.4 s).

**Why.** (1) A Power Bounce gives 8+ on every frame (the first six chances are >= 100%), mean 11.3: three of them kill 30 HP almost
always, so the fight is three turns unless a T1 cap is 19-20+. (2) An extra turn costs only ~11-12 s (last hit -> partner menu 50
frames, Do Nothing 41, Blooper's turn 177-181, Mario's menu 35, first-hit lead). (3) The total bounce time is fixed (30 bounces x 26
frames, whatever the split). (4) Every planned frame needs the read first - the hold planner needs the seed search and the coin and 4
drips seen (~11 s) plus the 4.8 s release lead (no release before ~16 s), the battle confirm 2 coin shines (~6 s after the menu), a
turn-2 re-find 3 shines (~10 s) - and the runner's release and press each land the exact frame only ~38%, so a planned 22 lands about
1 time in 7 (release x press) and a miss falls back to an ordinary count. A 2-turn kill saves one turn (~11 s) but costs more than
that in waiting, on average, at every hold length 0-60 s and every T1 aim 16-22.

**Model** (`blooper_plan/blsim.c`; ported from the repo's models and checked against them with `blsim chk`: 400 / 400 bounces vs
`blmodel.js`, 200 / 200 battle states and `textSafe` vs `bl_msg.js`): random message states (seed, coin phase, 4 drip timers); every
release row 0-60 s and its 3 load phases (`msgRun`, the battle after the mashed intro); the battle's coin and the 2-shine confirm; the
bounce for every press frame (kill at 30); the press error drawn from the spread (release and target A both). Turns 2+ by a dynamic
programme over (HP left, Power Bounces left, Goombario's turn used): blind press / wait for the re-find and plan / Goombario first; FP
for 3 Power Bounces (10 FP), Jump + Headbonk after. Turn timings measured in the emulator (`blooper_plan/tm.py`, 10 + 10 random seeds,
`turn_timing.json`; JP, Goombario Normal rank, the action commands landed): target A -> hit k at 54 + 26 (k - 1) frames (A at 52 + 26k
keeps the chain), last hit -> partner menu 50, Headbonk 131 frames to Blooper's turn (2 damage; its command is A at +51..54), Do
Nothing 11, Blooper's turn 177 / 181 (Spin Drop / Ink Blast, 50/50 on `RandInt(100) < 50`, 3 damage each), release -> first menu
215 frames (ff_map). Human menu times assumed: Mario's menu -> target A 35 frames, partner menu 24 (Headbonk) / 30 (Do Nothing).
**Not on console:** the turn timings are emulator frames; the menu times are guesses (they shift every strategy alike).

**Goombario** (Normal rank Headbonk = 1 + 1 with the command; `blsim pol`): after a T1 bounce of 14-18 Headbonk (it brings T2's need
into one Power Bounce's reach), otherwise Do Nothing (a Headbonk costs ~4 s); on a later turn Headbonk when it kills (1-2 HP left, also
first with Z on a Mario menu at 1-2 HP).

**In the page (`bl_plan.js`, "Blooper plan (fastest kill)" in the live row, on by default for Blooper):**
- The status leads with the plan's line: T1 "don't hold the message - press A at once, mash the text, Power Bounce at once"; after a
  bounce "T1 bounce: 10 -> Blooper 20 HP. Goombario: Do Nothing" (or Headbonk / "Headbonk - it kills"); then "T2 · Blooper 20 HP:
  Power Bounce at once - kills now under 1%", "T3 · 7 HP: kills on any frame", with the expected time left.
- **HP tracking without a lock:** the coin's hide after Mario's bounce gives the count: hidden ms / frame = 73 + 26 (c - 1) (12-09
  console: 10233 ms = 10 hits, 12867 ms = 13, residuals 0.03 / 0.00); a hide of 2.5-6 s is Goombario's Headbonk, a short one Do
  Nothing (Blooper's attack keeps the coin in view). A press read (a planned press on a lock) takes over when the hide sits between
  two counts. One-tap corrections: "Last bounce was 8 ... 22", "Goombario did 0 / 1 / 2", "New fight (30 HP)"; HP and Power Bounces
  left are worked out again from the fight's record. Enemy HP left follows. A new message read starts a new fight.
- **With a lock** (one that happens to be there before the press), Route test's Blooper plan picks the frame with the least expected
  time to the kill under the press spread (the wait counts; e.g. a kill frame 4 frames on is worth it, one 20 s on is not) and beeps it.
- **No hold:** the message read keeps reading but `bl_msg_live.js` makes no release plan and says "press A at once" (`BLPLAN.noHold()`).
  Untick the plan to get v22's hold planner back. Max mode, if picked, still beeps the highest cap (the line says so).
- Logs: `blPlanCfg`, `blPlanFight`, `blPlanHide` (every hide with its ms: calibrates the Headbonk window on the first console run),
  `blPlanBounce`, `blPlanPartner`, `blPlanFix`, `blPlanPick`.
Tests: `test_high_caps_hc24.js` (tables, a Monte Carlo on `blmodel.js` matching the tables within 0.1 s, the console hides, the frame
pick, the page end to end). Not verified on console: the Headbonk's hide length (assumed 2.5-6 s), the turn timings.

## v25: "Farm a high cap (hold the message)" (the runner wants very high Power Bounce caps on Blooper)

v24's plan is the fastest kill; it is not the highest cap. v25 adds the other goal as a mode, and makes the hold planner usable for long
holds (a held message runs ~390 draws a second, 13 a row, against ~31 in battle: the stream is searched ~12x faster while holding).

**How the runner uses it:** Blooper picked, **Blooper mode = "Farm a high cap (hold the message)"** (the select at the front of the
Blooper panel; remembered). Set **Target cap** (e.g. 23) and **Hold up to (s)** (5-600; 0 = no limit, with a target). Walk into Blooper and
**hold his message** (do not press A). The page reads the shake (seed, then the coin and the 4 drips: ~10-15 s), then the status and the
countdown say **"Holding — best so far K at release in N s (target T)"** with the odds; when a release reaching T on all 3 load timings
is found (or, with none before the limit, the best found once scanned to the limit), it becomes **"Hold… release (A) in N s for K+"** and
the release is beeped (~4.5 s of beeps, release on the last). Then as before: mash A through the intro text, stay on Mario's menu with the
coin in view (2-3 shines confirm the carried seed), and press A on the target screen beep. "Fastest kill" switches back (the v24 plan: no
hold, Route test).

**What the mode switch does (`bl_plan.js`):** `BLPLAN.mode` 'fast' | 'farm' (stored in `hc-blplan-cfg`). Farm: the plan stays on (HP /
turn tracking, Goombario's advice) but `noHold()` is false (the hold planner runs), its Route test frame pick is not used, and the page
mode is set to **Max** (the battle beeps the highest cap once the carried seed is confirmed). T1's guidance line says hold. Fast: `noHold()`
true, Route test (v24 unchanged). The "Blooper plan" tick box stays (off = v22's hold planner without the plan).

**The rolling scan (`bl_msg.js` rollNew / rollStep / rollPick / rollPrune, `bl_msg_live.js` plan / pick / slice):** once the world is
known the held rows are fixed, so each release row is scanned **once**, ahead of now, in `setTimeout` slices of <= 10 ms (2 rows a step;
15 ms between slices) and kept compact ({ A, K = the cap on all 3 load phases, text-safe only, hi, d }). It scans from now + 4.8 s up to
the hold limit (counted from the message's first picture; no limit: 120 s ahead of now, moving with it), and stops at the first release
reaching the target. Every tracked row re-picks among the reachable rows (>= now + 4.8 s, <= the limit): the earliest K >= T; else, once
scanned to the limit, the best (highest K, its earliest row). A missed release (the box still up 1 s after it) re-picks from what is left.
Every tracked row the roll walks its own world to that row and checks the seed against the tracked one; a mismatch (the world was wrong)
rebuilds it (`blMsgRollReset`). Logs: `blMsgRoll`, `blMsgPlan` (+ target, hit, scanned, cpuMs), `blMsgCfg` (+ target).

**Battle window in farm mode:** the press frames start **9 s after the intro text** (B0 + 9 s, ~8 s after Mario's first menu: the
2-shine confirm ~6 s plus the beeps' lead), so the planned frame is reachable after the confirm; the look-ahead stays the "Battle
look-ahead" (default 10 s). The fast / off modes keep v22's 3 s.

**Cost:** ~880 release rows a second on one thread (node, 1.1 ms a row: 3 load phases x 568 battle frames); a held second is 30 rows, so
keeping up is ~3-4% of one core and a full 600 s hold (18,000 rows) ~20 s of CPU spread over the hold; the first catch-up runs ~15x
faster than the hold. Workers are not needed (4 cores would give ~3,500 rows/s). In the page test the longest slice was 13 ms and the
longest event-loop gap while scanning 19 ms.

**What is realistic (README "Tables", Blooper; one exact frame, and the hold at ~390 new stream places a second, one load phase - the plan
needs all 3, so slower):** 20+ 1 in 3,151 (~6 s of hold); 21+ 1 in 13k (~23 s); **22+ 1 in 58k (~1.7 min)**; **23+ 1 in 311k (~9 min)**;
24+ 1 in 1.8 M (~53 min); 25+ 1 in 12 M (~6 h). The page prints this line for the target. After the release the runner's press still
lands the exact frame ~38% (the fitted spread), and the release itself must land its row.

Tests: `test_high_caps_hc25.js` (rolling = one scan; the earliest target release = holdPick need 3; the best fallback = holdBest; the
cost; the page: the mode switch remembered, farm target 22 with no limit -> the earliest 22 release, beeped, "Holding — best so far",
no capture stall; target 30 with a 25 s limit -> the best before the limit). Not verified on console: a long hold (the tracker over
minutes of shake), the 9 s battle lead against the real confirm time.

## Spike route study (Lakilester, Flower Fields): does Power Bounce beat the RTA route? (no: document only, no v25)

**Question.** The runner has Power Bounce at Spike. Their RTA route (Spike 50 HP, Mario 10 HP / 10 FP, all 6 tosses guarded at 3):
T1 Power Jump + switch to Sushie, T2 Power Jump + Squirt, T3 Shooting Star + Squirt, T4 Whacka's Bump + Squirt, T5-T7 Power Jump +
Belly Flop. Is any Power Bounce route faster on expected real time to the kill?

**Answer: no. The RTA route is the fastest plan: 94.5 s from Mario's first menu to the kill, deterministic** (all action commands
landed). A dynamic programme over every plan (`spike_route/sp_dp.js`: Spike HP, Mario HP, FP, Shooting Star / Whacka's Bump left; Mario
Power Jump / Jump / Shooting Star / Whacka's Bump / Power Bounce blind or read-then-aim at 5+..12+; Sushie Squirt / Belly Flop; Mario must
survive every guarded toss) returns 94.5 s with no Power Bounce anywhere (its plan is a reordering of the RTA route's actions, same time).

| T1 choice (the rest optimal) | expected s | note |
|---|---|---|
| **Power Jump (the RTA route)** | **94.5** | 7 turns, kill on T7 every time |
| Shooting Star first (same actions reordered) | 94.5 | |
| Jump (1 + 1) | 96.3 | |
| Power Bounce blind (no read) | 97.0 | mean 5.7 bounces (4 16%, 5 31%, 6 28%, 7 15%, 8 7%, 9+ 2%) |
| Power Bounce after the flower read, aim 7+ / 8+ (read 9 s) | 106.3 / 106.6 | aimed caps land ~38%: mean 6.3 / 6.7 |

Variants (`spike_route/results.txt`): read cost 5 s or **0 s**, press spread 45% on time, **a perfect press**: the plan stays the RTA
route at 94.5 s. Only a perfect press with a free instant read finds a Power Bounce plan (PB 8 + switch, PB 9 + Squirt, Whacka + Squirt,
PB 9 + Squirt, Shooting Star + Belly Flop: 5-6 turns) at **94.0 s**, 0.5 s better - unreachable in practice.

**Why.** Power Jump does 4 for 2 FP in one hit (46 frames to the hit, 95 to the partner's menu). A Power Bounce does 1 a bounce, 26
frames each: a blind one averages 5.7 for 3 FP and ~120 frames more; a read costs ~9 s (6-7 flowers + the search) and an aimed 9-10 lands
~38% (Lakilester's high frames are isolated). FP, not turns, is the binding limit: 10 FP + the Whacka refill pay 5 Power Jumps and 3
Squirts exactly; a Power Bounce's extra damage per FP (blind (5.7 - 2) / 3 ≈ 1.2 over a Jump) does not pay its extra time, and the turn
count only drops with high planned bounces (7-turn route -> 5-6 turns), which save ~10-11 s a turn but cost more in reads and misses.

**Timings (emulator, JP, `spike_route/sp_state.py` + `sp_t_*.py`, frames from the confirm):** Power Jump hit 46, partner menu 95;
Power Bounce hit k at 44 + 26 (k - 1), partner menu at the last hit + 49; Jump hits 45 / 71, menu 120; Shooting Star hit 130, menu 205;
Whacka's Bump menu 152 (HP / FP to 10); Change Member -> Spike's turn 56; Squirt (hold A from +70 for 40+ frames: 5) hit 114, Spike's turn
155; Belly Flop (hold the stick left from +5, release at +63: 3) hit 67, Spike's turn 125; Spike's turn guarded (A at +88..90 after it
starts) 124 frames (136 unguarded; the toss lands at +92). Human menu times assumed: Mario 30 (Power Jump / Jump), 35 (Power Bounce),
40 (items); partner 25, switch 40. **State: forced writes (DIAGNOSTIC, before the battle only):** nok_13's encounters -> battle 0x1905,
partners Goombario (current) + Sushie (normal rank), badges Power Jump 0x121 + Power Bounce 0xE4 only, 10/10 HP, 10/10 FP, BP 15, items
Shooting Star 0x83 + Whacka's Bump 0x93, action commands on, no first strike. The runner's starting partner is not known: Goombario stands
in for the switch. Power Bounce tables: `sp_tables.js` (laki_model.js, 1500 states, 60 s windows). Not verified on console.

## v26: the Fight card (the runner: "move the person you're fighting to the top right on the right bar, and whatever else might be appropriate. Maybe the boots selection similar to ChargeTime")

**What moved.** The right column (`#hc-side`) now starts with a compact **Fight** card (`#hc-fight`), the Caps table under it in the
same sticky, one-scroll column (unchanged width). In the card:
- **Boots** as ChargeTime's buttons (`.bootspick`, a check mark on the one in use; here Normal / Super / Ultra in a row, in the card's
  header). They drive the old `#hc-boots` select, now hidden, so `hc_boots.js` still reads and saves it (`hc-boots-v1`).
- **Boss** (`#hc-boss`), and for Final Bowser phase 2 its **Phase 2 read** (`hc_fb2sc_page.js` puts it next to the boss, so it came along).
- **Mode** (`#hc-mode`: Route test / Max; the option labels are shorter, the long description stays in the High Caps panel).
- Blooper only: **Blooper mode** (Fastest kill / Farm a high cap), **Target cap** and **Hold up to** (created by `bl_plan.js` /
  `bl_msg_live.js`; `hc_fight.js` moves their labels in).
- **First-hit damage** (`#hc-dmg0`) with the countdown's **− / +** and its "Plan assumes first hit ..." line (`hc_count.js` creates
  them in the countdown box; moved here; the line shows when the countdown would show it). The countdown offset stays in the countdown.
- The **Strat** line (`#hc-strat`).

Everything was **moved, not copied**: the same elements with their ids, handlers and saved settings (a reload gives back the same
boss, Boots, mode, Blooper mode, Target cap and Hold up to). What stays in the High Caps panel: the mode description, Route test's
Bounces needed / Extra turn costs / Look ahead, Enemy HP left, Max's Look up to / Aim for / Skip, the live row (Plan & beep, Dodge
Master, the Blooper and Lakilester reads, the Blooper plan's corrections, attack badges, flower detection) and the status.

**Narrow screens.** Under 1100 px the right column stacks below the page, so `hc_fight.js` moves the card (a `matchMedia` listener)
right above the High Caps panel, under the Hit Line, as its own panel; back in the right column when the window is wide again. At
390 px nothing scrolls sideways.

Files: `hc_panel.html` (the card), `hc_fight.js` (the Boots buttons, the moves, the narrow placement), `build_hc.py` (the card's CSS,
`hc_fight.js` last in the extra script). Test: `test_high_caps_hc26.js` (the card first in `#hc-side` with every control, each id once;
the Boots buttons; − / +; the Blooper group only for Blooper; the values after a reload; phone width).

## v27 (12-13 09:10 console, the first farm-mode run: "i was waiting for a coin check that never came. also it crashed")

Log `HighCaps-v26-blooper-2026-12-13_09-11-54` and its clip (`fixtures/hc27_console_1213.json`: the log's events, and the message rows
the page tracks when the clip is replayed through it). The message read worked (seed 74ffb6e5 in 4.8 s, tracked to the release on row
1149, the release seen), but:

1. **No hold plan ever: only 3 of the 4 sewer drips ran on that hold** (Bombette out; the 12 emulator traces had 4). The world waited
   for the 4th drip's first draw forever ("coin seen, drips seen 3 of 4" for 860 rows), so the planner never started and nothing was
   beeped. A drip draws again RandInt(200) + 122 <= 321 rows after its last draw, so **a drip not seen in the 322 rows since the world
   started is counted as not running** (`blMsgDripsOff`, then `blMsgWorld`); one that shows up later breaks the world, which starts over
   (`blMsgWorldReset`, now logged for a tracking gap too). On the clip's rows the world is ready on row 323 with 3 drips, and it predicts
   all 576 later rows' seeds; the page replay then scans (best so far 21, then 22) and finds a 23 at a 259 s hold.
   While the world is not ready the status / countdown say so: "Holding — working out the coin and drips (the plan needs them)" with what
   is seen and how long until a missing drip counts as not running.
2. **"The coin check that never came":** it did lock (2 shines, `blChLock` 375.5 s), but with no hold plan Max aimed at its highest cap
   in its 60 min horizon - a 23 on frame 54718, half an hour away - and Max beeps only once the whole horizon is worked out. **Farm mode
   now runs Max 1 min ahead** (the hold plan's frame is 9-19 s after the intro text), so it is worked out in a moment and beeps on the
   target screen. Farm mode also sets Max when the page loads with it remembered (v25 only did on the switch).
3. **The 44.7 s coin hide (the message through the battle start) was read as a 50-hit Power Bounce** (`blPlanBounce c 50`, Blooper "dead"
   on T1). Not a bounce now: a hide that began before the message read's release (`kind 'start'`), or longer than any bounce can be (more
   hits than Blooper's HP + 2, `'long'`).
4. **A release far from the plan taught the press offset** (the replay released on row 903 with a 23 planned on row 8661: err -7758):
   only a release within 8 rows of a beeped plan is learned now.
5. **The rolling scan skips rows already out of reach** (`rollSkip`, `blMsgRollSkip`): on a slow machine the scan could fall behind the
   hold and only ever scan rows under now + 4.8 s. A throw inside a scan slice is logged (`blMsgError`) and the scan restarts.
6. **"it crashed": the game crashed, not the page** - the clip ends on the N64 crash screen ("Load from null pointer ... RA 8027BEC4") a
   few seconds into the battle; the log has no `pageError` (the page logs every uncaught error and rejection).

**Layout** (the runner: "the stuff on the right goes too low to see really so can you move it up slightly"): on desktop (1101 px and
wider) the Fight card is one 3-column grid - Boss | Mode | Blooper mode, then Target cap | Hold up to, then the first hit on one line -
with tighter fields, the column's padding and sticky offset smaller, and 21 px Caps rows: at 1280x720 and 1440x900 the Caps table's
23+ row ends at 683 px (v26: 928 / 907). Labels shortened ("Hold up to (s)", "Target cap"; the 0 meanings are in their tooltips;
Blooper mode "Fastest kill" / "Farm a high cap"). The narrow layout is unchanged.

Tests: `test_high_caps_hc27.js` (the console rows' world and its predictions, rollSkip, the log's hides, Max 1 min ahead in farm, the
press offset, the layout at 1280x720 / 1440x900 light and dark). Not verified on console: a farm run end to end (release on the beep,
the battle lock, the Max beep for the planned frame).

## v28 (12-13 09:40 console, the second farm run: held 52 s, released with no plan and no beep)

Log `HighCaps-v27-blooper-2026-12-13_09-42-36` (`fixtures/hc28_console_1213b.json`). Two short holds first (released before the world
was known: fine). The third: seed 990da62d, the world ready on row 323 with 3 drips (v27's fix working), the roll started with
**target 0 and Hold up to 20 s** (the old defaults), held to row 1897 and released with `planned null` - no `blMsgPlan` at all.

**Why:** the page was in a **background tab** (`pageVisibility hidden` 98.0 s - 121.1 s, the whole time the scan had to run), where the
browser runs timers about once a second. The scan ran only from `setTimeout` slices, so it fell behind; the 20 s limit (row ~598,
counted from the message's first picture) passed before it was scanned to, and once the limit had passed nothing was offered.

**Fixes:**
- **The scan also runs from the capture frames** (3 ms on every tracked row, besides the timer slices), so it keeps up in a
  background tab (the capture keeps running there). In the test the frames are fed with no event-loop turn at all: the 20 s limit's
  best (20+) is planned on row 356, before the limit.
- **After the hold limit passes the page keeps offering the best ahead**, a 30 s window at a time from the soonest reachable release
  (the target's earliest release in it, or its best once scanned): "Hold limit (20 s) passed — best ahead 22 at release in 15.8 s",
  then "Hold limit (20 s) passed — Hold… release (A) in 14.1 s for 22+ (the best in the next 30 s)" (`blMsgOver`, `blMsgPlan` with
  `over`). Never nothing.
- **New defaults: Hold up to 120 s, Target cap 21** (21+ is 1 in 13k frames: ~23 s of hold for one, median). A saved config still on
  the old defaults (20 s, no target) moves to them once (`blMsgCfg why 'v28 defaults'`); one saved after v28, or with its own limit,
  stays.

**The carry in battle:** the carried state (span 4, world known) was not confirmed because the runner acted first - Goombario's
Headbonk (Z first) 3 s after the battle start, one shine in - and a Super Charge; an action draws an unknown number of values, so the
carry is dropped and the Blooper read starts over (the Charge read then locked 8717972d, the coin taps the T2 state). The message line
and the farm guidance now say: stay on Mario's menu for 2-3 shines and **do nothing else first**.
**First hit 6:** right - the video's first hit is 6 (6, 5, 4, 3, ...): Ultra Boots 3 + Super Charge 3; 3 after the bounce. Note the hold
plan counts the caps with the first hit at the time of the hold (no charge): a Charge before the bounce changes every cap (and draws).

Tests: `test_high_caps_hc28.js` (the log; the hold with starved timers: the plan before the limit and the best ahead after it, every
50 rows; the defaults and the one-time move). `test_high_caps_hc22.js` and `hc25` set their own limits.

## v29 (12-13 10:51 and 10:56 console, the first full farm runs: "the visual timing is still very off. i could not select 21+ or higher in the right thing")

Logs `HighCaps-v28-blooper-2026-12-13_10-52-51` and `_10-56-05` and their clips (`fixtures/hc29_console_1213c.json`: both logs,
and the emulator traces below). The farm planner worked both times: 22+ planned after a 17.4 s hold (released 2 rows early, `err -2`),
21+ after 16.9 s (1 row early). The battle went wrong:

1. **The carried seed was right; the clock was not.** 10:56: the slow re-find's place (12023: the bounce did the planned 19) and the
   first shine's true place (11651) are both shine draws of the stream the message carried - but the page put the battle's shines **51
   frames later** than the stream's rows (5 shines: 51.0, 50.7, 50.5, 51.1, 51.3). The console's battle load runs ~1.7 s of real
   time with no game frames, which the emulator's frame count (the model's L = A + 99..101) does not show. The carry's window (a few
   places at the clock's frame) missed the true place, and **2 shines locked a false one**: 10:51 locked 11950 (the bounce did 10
   where the plan said 16 - the coin's hide agrees on 10), 10:56 locked 11816 and lost it at once (12 s to re-find).
   **Now a message carry's window reaches 110 places back and a lock needs 3 shines** (`BL_MSG_LAG`, `BL_MSG_TAPS`, bl_charge.js).
   On the 10:56 shines: v28's window never held the true place; v29's leaves it and one other on 3 shines, it alone on 4.
   10:51 (3 shines S..S..S): v29 leaves one place, 11800 (not checked against the bounce: that press frame came from the false lock).
   After the lock, the lock's own clock (fitted to the shines) is used, so the plans and beeps are on the game's frames.
2. **"Could not select 21+": Enemy HP left was 17 (10:51) and 20 (10:56)** from an earlier fight: Max capped every plan at the kill
   (10:51: Max's 16 at "hp 17") and the Caps rows 21+ were "past kill" (not clickable). A new message read now always starts a new
   fight and sets Enemy HP left to 30 (bl_plan.js `newFight`).
3. **The model at the battle load** (emulator, `ff_map/msg_trace.py` with the release / text buttons, debug core): a drip due 2 rows
   after the load row draws on row L + 1 between its two steps (the drips' timers lose 2 rows over the load, as the coin's); it moved
   one draw in 1 of 4 traces. **B (the runner's button) releases the message on the same row with the same draws as A** (12, 12, 12,
   12, 10, 8), and B through the intro text draws the same: the B release is not the cause of the -1 / -2 rows (those are the press;
   the release offset is learned from them as before, `hcPressLearn('blmsg')`). The release line now says "Release the message (B or
   A) on the last beep" / "RELEASE (B)".
4. **"The visual timing"**: in the 10:51 clip the release beeps are heard at 28.67, 29.04, 29.49, 29.99 s (the last = the planned
   release), with the same audio lag as the bounce beeps (`hcCount lag 112` for both). With a false lock every later beep and the Hit
   Line's frames are off by its error, which is what the runner saw in battle (fix 1).

Not verified on console: the 3-shine carry lock (needs a run), whether the load's lag is the same 51 frames every time (the window
allows 0-110).
Tests: `test_high_caps_hc29.js` (the traces against the model; B = A; the 10:56 stream's shine draws and the 51-frame offset; both
runs' windows, v28 and v29; Enemy HP 30 on a new read; the release line).

## v30: the coin's spin phase (ChargeTime v284)

The page engine reads the coin's picture each frame (shared/coin_phase.js, charge_live/README.md v284): the Coin line shows `phase locked`
and the next draw's countdown, and a shine the pictures show but the flash detector missed (a fade, the first second after an action) is
fed as a shine, so Blooper's and Lakilester's coin reads get it too. Their own models do not use the no-shine draws yet.

## v31 (12-13 14:56, 15:07 and 15:12 console farm runs: "9 cap ... it just says 'past kill'", "it never locked")

Logs `HighCaps-v30-blooper-2026-12-13_14-56-46`, `_15-07-47`, `_15-12-16` (one page session) and the 10:52 / 10:56 v28 runs
(`fixtures/hc31_console_1213d.json`). The runner: "idc if blooper dies early, all im interested in is getting the highest bounce we can"
and "the page should not omit information from me if it takes more than 1 minute. if it knows how long we have to wait, then just say it".

**14:56 (a 9 cap).** Hold plan 21+ (planned with first hit 1: the page was on Normal Boots then, `hcCount dmg0 1`; Ultra by the
Charge), Caps pick 21, released 2 rows early, then a **Super Charge** in battle: the Charge read locked seed 30cab7ed (first hit 6 =
Ultra 3 + 3) and the coin kept it (`blChLock` 121.8 s, 133.6 s). With first hit 6 Blooper (30 HP) dies on bounce 15
(6+5+4+3+2+1 = 21, then 1 a hit), so no frame can give 21: Max said "No 21+ frame" and never beeped; the Caps rows 16+ said "past kill".
The bounce did 9 (video: 6, 5, 4, 3, 2, 1, 1, 1, 1 = 24 damage; v30 booked 9 damage, Blooper "21 HP").

**15:07 / 15:12 ("it never locked").** Released 1 row early; the carry locked 16340 on 3 shines at 758.7 s, and it was right (at
1040.6 s the runner picked 22 by hand: Max beeped frame 9376, the press read 22, the coin's hide counted 22). For the 282 s between,
nothing: the persisted pick 21 had no frame in farm mode's 1-min window, the window never moved on, and the badge by the Hit Line said
NOT LOCKED (it only knows ChargeTime's trackers).

**Changes:**
1. **The kill is a warning, not a wall.** Farm mode sets Enemy HP left to 0 (no limit; v29's 30 on each read is now fastest-kill only);
   Max scans the highest cap the RNG gives. The in-game kill (`hc_max.js killInfo` / `killNow`: Enemy HP left if set, else Blooper's
   tracked HP; first hit by Boots + charges read) caps what a frame can give. Only a pick past it is moved to it, said plainly:
   "Super Charge: first hit 6 → Blooper dies at bounce 15; aiming 15 (the kill), not 21: 21+ can't happen in this fight" (`hcMaxKillAim`).
2. **Caps table**: no "past kill"; rows past the kill stay selectable, Next says "Blooper dies first", the tooltip gives HP, first hit
   and the kill bounce; the hint says "Blooper dies at 15".
3. **Farm + Charge**: farm / Max plan with no Charge (the plan line says "no Charge in this mode"). A Charge read in battle
   (`blFarmCharge`) says that the hold plan assumed no Charge, that the cap is now at most the kill, and that Max re-planned with the new
   first hit. The hold scan starts over when the Boots or first hit change during the hold (`blMsgRollReset why 'boots ...'`); the hold
   line names the Boots and first hit it planned with.
4. **Never silent after a lock.** Farm mode looks as far as Max's "Look up to" (60 min; 60 min of one state scans in ~0.2 s), aims at
   the pick or else the farm's Target cap, and always shows the best it knows with its wait, however long: "best: 30 s 19+ in 0:16,
   1 min 20+ in 0:59, all 22+ in 52:00" (Max line and the countdown box). A pick with no frame in the whole horizon aims at the best
   there and says so (`hcMaxShort`); while scanning: "no 21+ in the first m:ss worked out yet; best so far ...". The window slides on
   once half of it has passed (`hcMaxSlide`). The lock badge shows High Caps' own locks (`hcxLockBadge`, a hook in `build_hc.py`).
5. **Release offset**: v22-v30 learned the release into 'blmsg', seeded with the battle presses (+1.35 rows), from plan-relative
   errors, so the release beeps came 1.35 rows early and the -2s were rejected as outliers (after the four farm runs -2, -1, -2, -1 the
   offset was still +0.41). Now 'blrel' (hc_ext.js): no seed, the error against the beep (err + the offset used), and on those runs
   all four are learned (-0.65, +0.35, -1.24, -0.24: offset -0.44, the beeps move 0.44 rows later). Logged in `blMsgRelease`
   (errBeep, bias, biasNext) and `blMsgBeep` (bias).
6. **HP after a bounce** counts the damage (`bl_plan.js dealt`: c hits from first hit d0), and the hide count uses the Boots' rhythm
   (Ultra 27 frames).
7. **Late shines** (Charge Timer v290: the spin-phase read gives a missed shine ~19 frames late): the Blooper read's taps are shines
   only (an out-of-order one is rejected), but the silence check could rule out the true place before its late shine came; it now
   waits 22 frames more (`BL_QUIET_LATE`). No lock in these logs was lost to a late shine (14:56: the one phase-fed shine came before
   the battle's coin-back and was cleared with it); the 14:56 carry found no place on 4 shines (SSSS) - not explained here.
8. The `coinPhaseDraws` log records (the list in place of the event name) were shared/coin_phase.js logging under `ev`: fixed in
   Charge Timer v290 (`starts`); nothing changed here.

Tests: `test_high_caps_hc31.js`. Not verified on console: the 22-frame silence delay, the release offset from 0.

## v32 (12-13 farm runs 14:56 to 15:36: the coin spin-phase read in Blooper's coin lock, the late shine at the coin's return, boots from the bounce, the Caps table's Next column)

Fixture `fixtures/hc32_console_1213e.json`: the carry events of the farm logs 10:52 / 10:56 (v28), 14:56 / 15:07 (v30), 15:34 / 15:36 (v31,
Normal Boots), and the 10:51 clip (ab775a7a) run through shared/coin_phase.js (test_v284's play(), aligned to the log by its 4 shines). The
10:56 clip is not here; the v28 logs carry no read.

**1. Why 15:34 "did not work" and 14:56's carry found nothing (both: the late shine at the coin's return).** The battle's first shine was seen
only by the spin read (`coinPhaseShine` at 37268, fed 656 ms later at 37924; 14:56: 95271, fed at 95915). The page's coin back
(`hcxCoinBack`, which runs ~1 s after the coin is back) came 100 ms after it and (a) dropped it from the taps and (b) set the "coin visible
since" mark (`visFrom` = now - 900 = 37130) before it. On the next shine the silence check before the first tap (`kq`: every draw from
visFrom to the first tap was not a shine) counted that shine's draw as silence and ruled out the true place: 15:34 S / S.S / S.S.S -> 0 places
(the window had it), then a fresh start locked 6869 7 s later (right: the same stream); 14:56 SSSS -> 0 and no carry lock at all. 15:36 had the
same late shine 523 ms after the coin back: kept, and the lock was right.
Now: the coin back keeps the shines tapped in the last 1.5 s (`BL_BACK_KEEP_MS`, log `blChKeepBack`), and when the silence before the first
shine rules out every place, that is only flagged (`kqAll`): keeping all places then (tried) locked false places on the 12-09 14:35 log
after Blooper acted (`test_high_caps_blnext`), where the window holds no true place.

**2. The spin-phase read in the lock** (bl_charge.js `blCphFit`, `blCphPick`, `blChRead`, `readVeto`). Each spin start the read reports
(draw or not, shine or not, confidence) is checked against each place's own coin: forward from its first tapped shine (draw, then 24 or 48
frames), backward (a start that drew: its draw did not shine; one without: the draw two starts back shone). Soft only: a disagreement is a
miss (x max(0.1, 1 - c)), no place is dropped. The read's ~19-frame lag (Charge Timer v290) needs no hold here: the places are weighed again
on every check from all starts reported so far, so a start not yet reported counts for no place, and a late shine is a tap like any other.
The read starts with the coin's return (or the first shine of a fresh start: the stream may have jumped before it).
- Lock by the read: one place with no sure miss, every other 2+ (one wrong spin read can not lock), 2+ shines, and window x 0.3^shines x
  0.7^(sure no-shine draws) < 0.02 (a window that missed the true place does not lock a false one).
- Check on the shines' lock: a shines-only lock whose place the read disagrees with on 3+ starts waits for one more shine (it then locks as
  before: the read delays, never drops).
- Status line: "coin: phase locked - 14 spin starts read (9 sure draws); 1 of 2 other places ruled unlikely; waiting for shines to confirm",
  or "locked by the spin read (N draws read)". Log `blChRead` (places, starts, misses, bound), `blChLock` `by` 'read' / 'shines', `blChReadVeto`.
- Page scope: hc_core.js exposes the read's state (`window.__hcCph`; CPH lives in the page script's scope).

**Measured** (`test_high_caps_hc32.js`, the carry replayed from hand-over to the first lock with the read's live lag, v31 rules vs v32):

| Run | v31 (live) | v32 | True place |
|---|---|---|---|
| 10:51 (v28; read from the clip) | 11800, 3 shines, 14.6 s (v28 live: 11950, wrong) | same | 11800 fits all 11 reads, 11741 / 11773 miss 2 |
| 10:56 (v28; no read) | 11651, 3 shines, 16.5 s (v28 live: 11816, wrong) | same | 11651 (the 12023 stream) |
| 14:56 | no carry lock | **24682, 4 shines, 13.6 s** | fits all 21 reads; the others miss 4-7 |
| 15:07 / 15:12 | 16340, 3 shines, 20.5 s | same | fits all 94 reads; 16305 misses 39 |
| 15:34 | 6869, 20.7 s | **6647, 13.5 s (7.2 s sooner)**, same stream | fits all 20 reads |
| 15:36 | 8688, 14.1 s | same | fits all 12 reads |

Every true place fits every spin start the read reported (no offset, no miss); no v32 lock is wrong; no veto fired. The read itself did not
lock sooner on these logs: with the coin in view and the flash detector right, its no-shine draws say what the shines' silence already said
(the 15:07 pair 16305 / 16340 agree on every read until the third shine). On 120 synthetic carries (window 135, 3% of spins read wrong): 25
read locks, none wrong, none before the 3-shine lock. So the locks came sooner here from fix 1; the read is the check and the backstop (a shine
the flash misses at c < 0.9, a stretch where the silence check is off).

**3. Max's aim at the lock** (15:34 / 15:36: nothing in the log between the lock and the runner's click). A probe on the page: the target
shows 0.2-0.4 s after a lock (farm, Target cap 21), the beep 4.5 s before its frame. Each new aim is now logged (`hcMaxPlan`: d, K, eta,
from pick / farm / highest, done), so the next log shows what was aimed at. Not explained from the 15:36 log: why no beep came for d268
before the runner's click at 136.3 s (it beeped 50 ms after it); the pick held then is not in the log (now it is).

**4. The Caps table's Next column** (the runner: "doesn't care whether Blooper dies"): always a time. The soonest frame with the cap
(time · odds), past the kill too (Max keeps the uncapped soonest frames, `MX.soonRaw`), with a small grey "kills" note; past the scan: the
expected wait from the Per frame odds ("~2.9 h"). "Blooper dies first" is gone (the tooltip still says where Blooper dies).

**5. Boots from the bounce** (`bl_plan.js bootsCheck`, log `blBootsCheck`). The hits' rhythm is the Boots' (26 / 39 / 27 frames), so the
bounce's hide fits the Boots used to ~0.1 hit: when the selected Boots' count is 0.25+ hit off and another's fits within 0.15 (and no press
read agrees with the selected count), a red line asks "The bounce looked like Ultra Boots ... switch?" with Switch / Keep buttons. Never
switched automatically; Switch books the bounce again on the new Boots (hits and first-hit damage), and Max / the Caps follow. No warning on
the fixtures' bounces (all Normal Boots, 14:56 on Ultra); 14:56 with Normal selected warns "Ultra". Not done: the per-hit spark draw counts
(the page has no per-hit seed fit) and the enemy's damage from the HUD.

**Release offset** (15:34 / 15:36): the v31 learning works: 15:34 -2 against the beep (offset 0 -> -2), 15:36 -1 (offset -2 -> -1.5).

Not verified on console: the read lock (never fired on these logs), the boots warning, the kept late shine (replayed only).
Tests: `test_high_caps_hc32.js`.

## v33 (the runner, live: "this red line is moving the page around. nothing should move the page.")

The v32 boots warning ("The bounce looked like Ultra Boots ... switch?" with Switch / Keep) was a line in the status, so it pushed
everything under it. It is now a red banner in the fixed stack bottom-left (#banners, ChargeTime v278; `bootsBanner` in bl_plan.js),
removed on Switch / Keep or when the boss is not Blooper. The first hit's plan line in the Fight card ("Plan assumes first hit ...",
shown from a lock) keeps two lines' room shown or not (clamped, tooltip), so the Caps table no longer moves 5 px at a lock. The shared
page parts (the strip's state line, the legend, the strip note, the Press check) follow ChargeTime v294 (charge_live/README.md).
Tests: `test_v294_layout.js` (both pages), `test_high_caps_hc32.js` (header v32+).

## v34 (the runner, after v33: "it's probably better to have it communicate that somewhere else, the layout before was better")

The first hit's plan line in the Fight card is one line again (an ellipsis, the whole line in its tooltip), kept with visibility when
hidden: it is no taller than the - / + buttons beside it, so a lock still moves nothing and no room is reserved. The boots warning
stays a banner (v33). The shared page parts follow ChargeTime v297 (charge_live/README.md): the strip's state line overlays the strip
(warnings are banners), the Press check is one line with Details over the page. Idle Hit Line 595 px (v32 603, v33 783).
Tests: `test_v294_layout.js` (both pages, idle within 10 px of v32), `test_high_caps_hc32.js`, `test_high_caps_hc31.js`.

## v35: Mario's battle-entry roll in Blooper's carry (logged only)

Every battle starts with Mario's entry roll, RandInt(100) in EVS_MarioEnterStage (> 50 he runs in, 21-50 he hops in, <= 20 he trips;
ChargeTime v303). In Blooper's message -> battle trace it is **the first draw of the group of 9 at the start of row L + 5** (`BURST` in
`bl_msg.js`: RandInt 100, 200, 100, 200, 100, 200, 100, 200, 100, the "e" group of the traces; logged after row L + 4's step, or, after
a coin on row L + 4, as the first draws of row L + 5). Proven on the debug core: 24 runs with gRandSeed written at the start of row L + 4
(9abcdef0, hold 92): the group's first value's class is Mario's entry on all 24 (hop: he stays at x -89.44, home -95; trip: home on row
20; run: row 25), each other RandInt(100) of the group misses on 12-17 of them, and the menu is 113 rows on whatever the roll. Nothing
draws between row L + 4's step and the roll, and a coin on row L + 4 draws before it; the coin can never fall on row L + 5 itself (24 / 48
rows and the 3-row load grid keep it at L + 1, 4, 7, ... in every trace). `msgRun` to row L + 4 then rint(100) gives the emulator's roll on
all five traces of `test_high_caps_hc22`.

`carryOne` (`bl_msg_live.js`) now computes each carried phase's roll and `blMsgCarry` logs it (phases: [A, phase, L - A, n, roll]).
**It is not used to weigh the read's places.** The places are coin draws found along the stream; the roll belongs to a load phase, and a
place cannot be tied to one: on the console farm runs the true first-shine place sits 1-70 draws before the carry's own battle place
(10:52 11800 vs 11801, 15:36 8688 vs 8725, 15:34 6647 vs 6717; the console's battle and text run with fewer draws than the model counts
from the release), so the draws between the roll and a place are not known to the few needed. A pair of places left after 2-3 shines
cannot be split by the roll until that offset is modelled; the logged rolls and the console clips (15:34: Mario trips) are what that work
needs. Tests: `test_high_caps_hc35.js`.


## v36 (12-17 console, HighCaps v35: Blooper 16:53 / 16:54, Lakilester 16:55-17:00, Final Bowser phase 2 Super Charge read 17:09 / 17:12)

Fixture `fixtures/hc36_console_1217.json`: both Blooper logs, the Lakilester session (five saves of one page session, merged: the presses,
the locks, the coin backs), the phase 2 lock / no-lock events, and the seed watch on the videos (fp's gRandSeed in the corner, read with
`tools/seed_ocr.py`: [video frame, seed, place on the hand-over seed's stream]). The page clock in the capture puts the Blooper videos at
page = video + 17.3 s (16-51-35) and + 116.9 s (16-53-14); the Lakilester and phase 2 videos at page = wall clock - 16:51:18.2.

**Blooper 16:53 ("got 22", the bounce did 10).** The seed watch gives the truth: the coin from place 18303 makes the battle's shines
(48 / 48 / 48 / 240 frames apart: SSSS........S), and in the carry's window 18248..18380 only 18303 does. **The lock 18401 was right**: it is
18303's third shine, the same stream (the restart took its first tap from the third shine). **The press read was wrong**: on the true stream
the plan's 22 is one frame (place 18790 = frame 88), and frames 84 / 86 / 87 / 89 give 10. The read said -0.42 -> frame 88 -> "got 22"; the
bounce's 10 (the hide, HP 30 -> 20) puts the press on 87 or 89. A press read is good to about a frame (16:54: +0.42 on a press that was
exactly on its frame), so a one-frame window can not be told from its neighbours by the bar hide.
- **Why the carry collapsed to 0 places (S -> SS -> SSS -> 0).** The first shine's silence check (`kq`: every coin draw 24 frames apart
  between the coin's return and the first shine was not a shine) went 2 draws back from 18303, to 18253, which would have shone. At the
  battle's start that draw is not the coin's: the coin is back (HUD up) while the battle still draws (the watch shows the stream jumping
  2-3 places on frames 0.4-0.7 s after the HUD returns). So 18303 was out at the first shine, the next two shines ruled out the rest, and
  a fresh start from the third shine locked 18401 by shines (5.2 s later than it could have).
- **The late release** (err 3, 1.5 rows after the beep) is handled: the carry is from the release row read (A 1376, `est` false); the
  true place sits 10 before the carry's 18313, inside its window. The release offset (`blrel`) learned it (-1.5 -> -0.5: the next beeps
  1 row earlier, the right way); 16:54's +2.5 was left out as an outlier (more than 3 rows from the median of the last releases).
- **Frame drops.** The 30 s around the hold had 980 pictures (33 fps, 30.6 ms apart; setupCheck "fail", 504 dropped in 18 s); the 30 s
  from 65.7 s to 95.8 s, which hold the coin's return (77 s), the four shines, the lock (91.6 s) and the press (94.1 s), had 1378 (46 fps,
  21.4 ms apart, spread 8.2 ms): every shine was seen and placed right; the drops cost the press read its last half frame (a picture
  every 0.65 frame), not the lock.

**Blooper 16:54 (21, a success).** 12938 is the only place in the window with SS.S.S.S (the watch agrees); the plan's 21 is one frame
(place 13464 = frame 246; 245 / 247 give 11) and the bounce's 21 puts the press there, as read (+0.42). Its +2.19 against the beep was
learned (offset 1.77 -> 1.71): the right way. The release's +2.5 (3 rows late) was not learned (outlier).

**Lakilester (five presses).** The coin's hide after each Power Bounce is 26 frames a hit less 25 frames: 4367 / 4400 / 7850 / 8717 / 7000
ms = 6 / 6 / 10 / 11 / 9 hits, the counts on the five videos (each within 0.03 of a hit).

| press (plan) | read (v35) | the bounce (video, hide) | failed |
|---|---|---|---|
| d1427 10+ (1 frame) | +3.17 -> 1430: 5 (outlier) | 6 | the press (or the read) |
| d802 10+ (1 frame; a relock "with doubt") | -0.81 -> 801: 5 | 6 | the press |
| d806 10+ (1 frame) | +1.0 -> 807: 5 | **10** | nothing: the read called a hit a miss |
| d233 11+ (2 frames) | +3.48 -> 236: 7 (outlier) | **11** | nothing: the read called a hit a miss |
| d823 11+ (1 frame) | +1.28 -> 824: 7 | 9 | the press |

Over the flowers the bar hide is read 1-3.5 frames late (d806, d233), so Lakilester's reads pushed the press offset the wrong way (1.58 -> 1.97,
the beeps earlier). At 16:57, 1.3 s after the press's read, Max beeped a new series (d981 11+) while Mario was still bouncing (the bar read
as up again over the flowers; the coin came back 8.9 s later). Turn tracking: after each of the five bounces a new lock came (20.5 / 42.8 /
15.9 / 14.5 / 2.8 s after the coin's return); the anchored re-find found no place on its first 2-4 tries after three of them and the cold
search took over (the 42.8 s one spans a 15 s hidden tab). Not changed here.

**Note (the runner, 12-18): the 17:07 / 17:10 phase 2 attempts were played with a cheat that forces Bowser to always use Fire Breath (to avoid his shield).** Their AI draws and turn outcomes after the lock are not vanilla: use them only for the Super Charge read and lock (unaffected, the lock was on the watch), never for AI, turn-model or plan checks. test_high_caps_hc36 uses only the lock.

**Final Bowser phase 2, boss "Super Charge read" (17:07 / 17:10).** 17:07: the Super Charge locked 37f12fc7 (ratio 3.51) and the seed watch
puts the console on that stream (48 / 50 / 52 / 56 steps on, video frames 120-130). No plan came: Lakilester had moved before Mario (greyed
on Mario's menu before the Charge), and the engine's turn model carries the turn only through a Do Nothing after the Super Charge; the runner
waited on the target screen ~60 s. The countdown meanwhile said "NO PLAN: Bowser's aura is up" from the attempt before (its aura note
lived 2 min, past this aura-free lock). 17:10: no lock (25% of pictures late, gaps to 66 ms, Mario's match 0.38), nor with the aura profile.

**Changes:**
1. **Battle start** (`bl_charge.js` `BL_START_SETTLE_MS`, `blVisFrom`, log `blChStartSettle`): the first coin back after the message's
   hand-over counts the silence from the coin back itself (not 0.9 s before): 16:53 keeps 18303 (1 draw back, 18278: no shine) and locks it
   at 15.8 s instead of 21.0 s; 16:54 and the six 12-13 carries lock the same places at the same times.
2. **No count the read can't know** (`hc_count.js` `pressBand`): a count is told only when every frame within the read's error (1 frame;
   Lakilester 3; or half a picture gap) gives the same verdict on K; else "about frame 88 (±1): ? the lock gives 87: 10, 88: 22, 89: 10 -
   the bar hide can't tell these frames apart". `hcPressRead` logs `got` null then (`gotIfExact`, `band`, `bandCounts`, `sure`).
3. **The bounce checks the read** (`hc_count.js` `pressTruth`, `G.hcOnBounce`; Blooper from `bl_plan.js` marioBounce on a hide count,
   Lakilester from the coin's hide in `hc_live.js`, log `hcLakiBounce`): the frames around the plan that give the bounce's count. One frame
   nearest the read (no other within a frame of it): "the bounce did 14 - on the lock that is frame 90, not 91 (learned as the press ...)"
   and that press is learned as the count says (`hc_ext.js` `hcPressRelearn`); two (16:53: 87 or 89): said, not learned; none: "the lock (or
   the first hit) was wrong, not the press". Log `hcPressTruth`. The readout stays one paragraph (the count replaces the read's line).
   `bl_plan.js`'s press count for a hide between two counts read `pr.t`, which never existed (now `pr.at`, and only a sure read).
4. **No series between a press and the coin's return** (`hc_max.js`, log `hcMaxAfterPress`; `hc_live.js` keeps `__hcCoinBackAt`).
5. **Phase 2 countdown** (`hc_core.js`, `hc_count.js`): a Super Charge locked with the fb2 profile clears the aura note (`hcAuraClear`); while
   the engine holds a lock and no T7 plan: "WAIT - Super Charge read: waiting for Lakilester's Do Nothing and Bowser's turn ... Only this
   order is carried: Mario's Super Charge first, then Lakilester's Do Nothing".

Not done: a phase 2 turn with the partner first (the engine's model has no such turn: `charge_live/fb2_live.js`, ChargeTime's); the Laki bar
hide's own latency (the count now corrects the learning; the read stays ±3); the Laki anchored re-find's misses.
Tests: `test_high_caps_hc36.js` (truth from the watch, the carry replayed v35 / v36 incl. the 12-13 fixtures, the press reads and counts,
Lakilester's hides, phase 2's lock, the page).


## v37: Lakilester's press read from the bar's vanish (the 12-17 videos 16:54-17:00, the five presses of v36)

**What the videos show** (`high_caps/laki_vanish_crops.py` -> `fixtures/hc37_laki_vanish_1217.json`: per press the last beep's onset in
the desktop audio, the input display's A, the name tag, and the bar band on every video frame). After the target-screen A the name tag goes
first (A down -> tag 150-183 ms, the console's 4.5-5.5 frames) and **the whole status bar vanishes in one game frame, one frame later, on
all five** (tag +98 / +74 / +125 / +141 / +106 ms after the last beep, the bar +33 after each). Nothing slides. The page's bar hide is the
coin box's gold fraction falling under 0.3 (`shared/coin_detect.frag.js`); in Lakilester's arena the bar uncovers the tan wooden beam,
which counts as gold until the camera's pan has moved it out of the box: 3-9 frames after the vanish, and the fraction hovers around 0.3
for several frames, so the time differs from press to press.

**Against the truth** (the two hits name their frames: d806's 10 is frame 806, d233's 11 is 233 or 234; read from the vanish at Blooper's
250 ms, the page clock of a video instant being the beep target + the video's time from the beep + 137 ms, fitted on those two and
inside the 58-158 ms the 16:57 video's page clock allows):

| plan | bounce | v35 (bar hide, 395 ms) | v37 (vanish, 250 ms) | v35 late by |
|---|---|---|---|---|
| d1427 10+ | 6 | +3.17 -> 1430 | -1.02 -> 1426 | 4.19 |
| d802 10+ | 6 | -0.81 -> 801 | -1.74 -> 800 | 0.93 |
| d806 10+ | **10** | +1.00 -> 807 | -0.11 -> **806** | 1.11 |
| d233 11+ (233..234) | **11** | +3.48 -> 236 | +0.17 -> **233** | 3.31 |
| d823 11+ | 9 | +1.28 -> 824 | -0.89 -> 822 | 2.17 |

The bar hide was 0.9-4.2 frames late (mean 2.35), so it pulled the offset the wrong way; the vanish is the game's own reaction to the press
and puts both hits on their frames and the three misses off their one-frame windows. The fp seed watch at the bottom right is clipped by
the picture's bottom edge over the bright flowers and could not be read, so the misses' own frames are not checked against the lock.

**Changes:**
1. **The vanish read** (`hc_ext.js` `hcBarVanishStep`, `hc_live.js` `lakiVanish`, log `hcLakiVanish`): from 2.5 s before a beep series'
   press to 1.5 s after it, every capture picture's bar band (the game raster's x 20..300, y 6..38, 40x6) against its last steady picture;
   after 6 steady pictures (within 4 / 255) a change of 15+ is the vanish (the videos: 39.7-41.3 at the vanish, never over 2.6 before it).
2. **The press read** (`hcPressCue`, `hcReadPress`, log `hcPress` `cue` / `lat` / `vanishMs`): Lakilester's press is read from the vanish
   seen between the beep's window and the bar hide, with 250 ms (Blooper's: over its dark wall the gold goes with the bar), ±1 frame
   (`u` 1; a picture gap over 45 ms before it: not learned, as before). With no vanish seen, the bar hide with 474 ms (395 + the videos'
   2.35 frames) and ±2 (`PRESS_U_BOSS.laki`: the five fall within 1.83 of the vanish), **never learned from the read**
   (`pressBiasSkipped` why `lakiHide`). Blooper and Bowser read the bar hide as before.
3. **The count wins, the learning takes only clear cases** (`hc_count.js`): `pressTruth` takes the read's own error, so frames giving the
   bounce's count within it of the nearest are a tie (d233's 11 on 233 and 234: neither read can split them, not learned); a single frame
   is learned in the read's place, also for a read that was not learned (`hcPressRelearn` adds it). `hcPressRead` / `hcPressTruth` log `cue`.
4. **The learned offset** (`hc-pressbias-v3-laki`, `hc-pressout-v3-laki`): Lakilester's old entries were the bar hide's, so they are taken
   over moved by -2.35 frames; Blooper's key and offsets are unchanged.

Tests: `test_high_caps_hc37.js` (the vanish on the five presses' crops, the reads against the bounces, the bar-hide fallback, the learning,
the page); `test_high_caps_hc36.js`'s header check is now v36+.

## v38 (12-19 console, HighCaps v37: Lakilester 15:56 / 15:57, Blooper 15:59 / 16:02 / 16:05, Final Bowser phase 2 Super Charge 16:09 / 16:11)
Fixture `fixtures/hc38_console_1219.json` (the six logs' events; the 15:57 Lakilester log holds all of 15:56; the Charge captures without
their pictures), test `test_high_caps_hc38.js`.

**What the Lakilester attempts were** (the lock gate replayed on the log's own flower checks, coin shines and beeps):

| lock | flowers / states | what it was | v37 | v38 |
|---|---|---|---|---|
| 206226 | 7 / 4 -> 1 | true (coin within 1.3, d848's counts on the re-found state) | K9 d848, read 850 (+2.07): 5 | confirmed +18 ms (flowers) |
| 241867 | 6 / 90 -> 0 | false: f 132 x 91 (seen 35) misread; 90 states fit the misread, all missed 384 / 408 / 439 | kept "doubtful", beeped d580: 4, a count no frame of it gives | dropped +1.5 s, before the beep; the anchored re-find without the misread head finds the true stream at 238.7 s |
| 262491 | 7 / 3 -> 0 | false: all three missed 208 / 235 / 306 | kept doubtful, beeped d410 (not pressed) | dropped +0.33 s |
| 281373 | 10 / 1 | true (6 coins, every flower) | K11 d1064 (one frame), read 1064, the bounce 4 | confirmed +30 ms |
| 319264 | 4 anchored / 6 -> 1 | true (15 coins) | K11 d1436, read 1438, 6 | confirmed +2.6 s |
| 383219 | 10 anchored / 1 | true | K10 d944, read 945, 6 | confirmed +0.7 s (coin) |

**1. No beeps on a lock that is not sure** (`hc_ext.js` `hcLockReady`, `hc_live.js`, `hc_max.js`, `hc_count.js`). A new Lakilester lock starts
*unconfirmed*: it is confirmed by two later flowers in a row on one state (flowers after the search's own, not the same flower read twice:
12-17 16:58's 91 / 93) or by a coin shine seen after the lock within 1.5 frames (the shines the search used do not count). One whose states
all miss before that is a false lock: dropped (`hcxLakiFalseLock`), not kept doubtful. A confirmed lock that misses 3 flowers is kept
doubtful as before, but now **never beeps**: a pending series is cancelled (`hcxLakiBeepsCancelled`, `hcMaxNotReady`), the countdown shows
LOCK LOST / CHECKING with the reason, Max's line says NO BEEPS and why; a fitting flower or coin shine brings it back. The 12-17 true locks
confirm in +28 ms .. +1.8 s (the d233 11 by its coin at +1.4 s: its countdown ~1.1 s shorter, still before the press); 12-17 16:56's 56-state
relock (d802, the bounce 6) is dropped as false too.
**A 4-bounce Power Bounce is an action** (`hcxLakiBounceReset`): its coin hide (2.6-2.7 s) is under the 3 s line, so the held state ran on
through the bounce; a hide that counts as a bounce right after a press read resets the read now.
**The anchored re-find drops a misread head flower** (`hcxLakiAnchorDrop`): a window that fits nothing is tried without its first flower(s)
down to 4. The repeated `hcxLakiAnchor n 0` after the resets were not "too few flowers": one misread flower in the window (all must fit).

**2. Lakilester's press clock is 2.1 frames behind the console** (`hc_ext.js` `HC_PRESS_SHIFT.laki`). On the four true locks the read frame
never gives the bounce's count (850 / 1064 / 1438 / 945 against 5 / 4 / 6 / 6), and the frames that do sit 2 after the read on all four:
one shift of **+1.85 .. +2.43 frames** puts every read on a frame with its count (852, 1066, 1440, 947); 0 fits none. Lock 4 re-found from its
10 flowers in node (one state; its counts are the page's to a frame), lock 1 from its 7. Blooper's two reads this session, same shine clock
(-6 frames) and same 250 ms, sit on their counts' frames (333.58 -> 333, 547.69 -> 547 / 548): no shift there. So either Lakilester's shine
latency or the vanish latency differs from Blooper's by ~70 ms; which one is not known without the emulator, and it does not matter for the
beeps: the shift moves the clock the beeps and the press read share (frameNow / pressT), so the reads land on the counts' frames and the
learned offsets keep their meaning (errors against the beeps: the runner's +1.2 here, like Blooper's). The v36 / v37 fits used a page clock
fitted to the video (+137 ms), which absorbs this, so they do not contradict it. The runner did press late (+1.5 against the beeps on 3 of 4),
and the clock added 2 frames on top: 3.5 frames past one-frame windows.

**3. Blooper's offset was stale** (`hc_ext.js` `pbBias`). The bounce reads were right (the counts put them on 333 and 547 / 548, within a
frame of the read); the offset, the mean of the last 8 errors, was +1.41 / +1.19 from earlier sessions (entries of +2.32 and +1.2 left it),
while this session's presses were err 0 and -1.12 against the beeps: the beeps came 1.2-1.4 frames early and the presses landed 2 frames
before the target. Each learned entry now has its time: with 2+ from the last 3 h only those count, with one it shares equally with the older
entries' last 4, else the last 8 (as before). This session: +1.41 -> +0.65 -> -0.56. The sign and units are right (+ = late, the beeps move
earlier). The message release is its own offset (`blrel`, -0.37, on time). The 16:02 press 13.7 s before its beep was never read (outside the
read's window), learned or checked: nothing to undo.

**4. Max plans with the real spread** (`hc_core.js` `hcRealSd` / `hcPD`; `hc_max.js` `chanceWords`, `winAt`). v37's "45%" on a one-frame
window was the press spread alone (sd ~0.9 about a perfectly known offset), renormalised onto +-2. The spread now is sqrt(sd^2 + u^2), u =
sd / sqrt(n) with n presses this session (2+), 0.9 with one, 1.3 with none (the runner's mean moved 1.4-1.6 frames between sessions); the tails
go on +-2, never back onto the middle. With 0 / 1 / 2 / 8 presses this session (sd 1.62 / 1.32 / 1.18 / 1.02): **one-frame window 25 / 30 / 34 /
39%**, two frames 45 / 53 / 58 / 63%, three 66 / 76 / 81 / 88%. Seen: 0 of 6 one-frame windows on 12-19 (2 of 11 since 12-17). So with Best
chance at 40% Max's "with spread" aim no longer picks one-frame windows: a picked K goes to its soonest frame with a 40%+ window (or the best
there, said so); "exact frame" mode still aims at single frames. The line says the chance in words ("34% (about 1 in 3) with your timing (+-1.2
frames) · 1-frame window"); `hcMaxBeep` logs `win`, `sd`, `nRecent`. Recommendation: keep Best chance at 40% or more; the one-frame 20+ Blooper
caps are a 1-in-3 shot at best.
- 16:02's four kill-aim beeps (pick 20, Blooper at 15 HP: the 15th bounce kills) were the rules working (the kill is the highest the fight
  allows), each a one-frame window, none pressed (the page was hidden for most of them).
- `blMsgPlan cpuMs` 6272 / 2035 is the rolling hold scan's total over 76 / 29 s of hold (2.4 ms a row), run in <= 10 ms slices: not a freeze.
  It now logs `sliceMaxMs`. The frame gap (24-28 ms) stayed up 45+ s after that scan had finished (16:02), so it was not the scan.

**5. Final Bowser phase 2 Super Charge: why no beeps** (`hc_max.js` `noPlanWhy`, `hc_count.js`). 16:09: no lock - two Charges not seen (Mario
NCC 0.10 / 0.59: the read's Mario scan peaked at -250 ms, the edge of its range, on the second; the first capture's window was placed on the
menu) and two false triggers with no read after them. 16:11: the Charge locked (35 states), then the engine waits for Lakilester's Do Nothing
and Bowser's turn (no beep for them under High Caps' override) before the T7 plan; the log ends 0.8 s after Bowser's turn, so no plan was due
yet. Max and the countdown now say which: "No beeps: the Super Charge was not read - …", "Charge locked. No beep until Mario's next target
screen: …", or a doubtful turn's doubt. Not changed here: the Charge read itself (`charge_live/charge_live.js`, ChargeTime's: the Mario scan's
range and the refeed after a false trigger) - see the report.

## v39 (12-20 console, HighCaps v38: Lakilester 08:51 / 08:52 with videos, Final Bowser phase 2 Super Charge 08:59 / 09:01 with videos)
Fixture `fixtures/hc39_console_1220.json` (the four logs' events, no pictures; the facts measured on the videos), tests `test_hc39_laki_clock.js`,
`test_hc39_review.js`; `test_high_caps_hc38.js` now checks v38's shift with `window.__hcLakiShift38`; the caps / hc25 / hc27 / hc31 / modes
tests read the new words ("K or more", "N bounces").

**1. Lakilester's press clock: v38 shifted it the wrong way** (`hc_ext.js` `PRESS_SHIFT.laki` 2.1 -> **-1.9**; `window.__hcLakiShift38`: v38).
The page was on Normal Boots (the coin-hide count is only logged then; the videos' action-command A presses are 26.1 frames apart).

| press | v38 read | the count's frames | v39 read |
|---|---|---|---|
| 12-19 d848 (5) | 852 | 844 / 845 / 849 / 851 / 852 | 848 (±1) |
| 12-19 d1064 (4) | 1066 | 1062 / 1063 / 1066 | 1062 |
| 12-19 d1436 (6) | 1440 | 1435 / 1440 | 1436 (±1) |
| 12-19 d944 (6) | 947 | 942 / 943 / 947 / 948 | 943 |
| 12-20 08:51 d3022 (5) | 3024 | 3019 | 3020 (±1) |
| 12-20 08:52 d996 (10) | 995 | 992 | 991 (±1) |

Every 12-19 count has a frame group ~2 before the read and one ~2 after; v38 took the later one. The 12-20 counts each have one frame near
the plan (08:51's lock re-found from its 10 flowers: 5 on 3014 / 3015 / 3019 / 3030; 08:52's 10 on 992 alone), 5 and 3 frames before v38's
reads. The videos agree: the input display's A against a coin shine of the lock, with one constant (the shine seen 8.5 frames after its
draw), puts 08:52's A on 992 and 08:51's on 3018.8 -> 3019; the page's own shine-to-vanish time was the video's to 1 ms, so the reads were
right and the clock's constant was not. Shifts that keep all six reads within a frame of their counts: -2.57 .. -1.17 (+2.1 is far out);
-1.9 is the middle (2 of 6 exact, the rest one frame either side, mean 0). The beeps for frame d now come 4 frames later than in v38.

**2. The post-press review** (ChargeTime's: `pressShow`, page_template.html). After a Lakilester / Blooper / phase 2 press (`hc_count.js`
`reviewOf` / `reviewSet`) High Caps hands the page the same object: the strip freezes on the plan's frames with the aimed frame (gold) and
the frame hit ("you ✓" / "you ✗" / "you ≈ edge" when the read can't tell), each cell's count over it (`hc_strip.js` `reviewOverlay`), the %
box says the hit frame's chance and the aimed one's, the strip line "your last press is in the boxes". The bounce's count (the coin hide
or Blooper's hide) moves the hit to the frame it names. It stays until the next series starts (2 min at most). `window.__hcNoReview`: off.
The % box keeps one height (60 px) and the countdown box one height (v38's 92 px + one 17 px line): neither a lock nor a press moves
anything (`test_v294_layout.js` and `test_hc39_review.js` check it). The status paragraph under the strip is free text, as before.

**3. No "N+"** (the runner: "the page should specify when each bounce should land. it should not say '47+' for anything"). A plan is its
exact count on its frame (Max: the top state's count on the aimed frame, `hc_max.js` `exactAt`, with its own chance next to "K or more";
the strip label, the countdown, the lock badge, the press readout); odds tables and options say "K or more" (the Caps table's first column
is "At least"). One fixed line in the countdown box (`hc-count-rd`: the press readout after a press, else the plan's landings; ellipsis,
the whole of both in its tooltip) says when each bounce lands, from the models' own frames (`hc_max.js` `timesText`: hit k on
d + 44 + per (k - 1) for Lakilester, d + 51 Blooper, d + 45 phase 2; per = the Boots' 26 / 39 / 27; the cap roll before the last bounce
fails), and after a press, from the frame the press (or the count) put it on. `window.__hcNoTimeline`: off.

**4. One Final Bowser phase 2 entry** (the runner: "why are there two final bowser reads"). "Final Bowser phase 2" runs every read: the coin +
lightning read while no Super Charge is locked, the Super Charge read and its carry through the partner's Do Nothing and Bowser's turn
(`hc_fb2sc_page.js`) once one is; both plan from the one 'fb2c' slot, and never hold it together (the Super Charge hides the coin, an
action, which starts the coin read over; the coin read takes no shines while the carry runs). A saved 'fb2' loads as it; the old entry
stays hidden in the select (tests, `window.__hcFb2Split` brings it and the Phase 2 read select back).
**Why 09:01 gave no plan:** the old entry ("Super Charge read (Lakilester out)") is the timer's T6 flow: after the lock (fb2Lock, 53 states)
it waits for Lakilester's Do Nothing read off a *saved Strategies screen* (the T6 step's target screen, cat S) and then Bowser's turn
before its T7 plan (`fb2DnOutside` = High Caps asked it not to beep that Do Nothing). The High Caps page never had that screen saved:
none of its six phase 2 logs (12-17 .. 12-20) has a screen close, so T7 never came (09:01: 36 s on the target screen, then a bounce with no plan). The merged
entry carries the Do Nothing and Bowser's turn on the coin's shines instead (no saved screen).
**Why 08:59 did not read:** read 2 found Mario at NCC 0.89 on the full read, but the early stage (the first pictures while the rays play)
had said "no Mario" and that veto stood; replayed without it the read locks (cdbbea55). On the High Caps page a full read with Mario
where the Charge has him is now searched (`charge_live.js` chgSolve; ChargeTime's reads unchanged; `window.__chgEarlyNoMarioWins`: v38).
Read 1's trigger came ~10 frames early (Mario standing up to +200 ms after it): placed again from the stored pictures it does not lock
(the capture ends before the rays do), so it stays "not seen" - not changed.
