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
