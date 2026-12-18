# Glitchless endgame: which risky plays can ChargeTime make reliable? (JP, emulator)

This is analysis only. Nothing on the page changed. Every mechanism below was measured on the debug core, from real battle states
(battles 0x0207, 0x2302, 0x2303, 0x2304, built with `mkend.py`). The odds come from the models those runs checked.

## Setup and assumptions

- **Badges:** Ultra Boots, Power Bounce, Mega Rush, S.Jump Charge (the "Charge" in the route; +3 per use, stacks: 3 after one, 6
  after two), Close Call, Ice Power. P-Up D-Down is on or off; see the conflict below. Watt is Ultra rank (Electro Dash 5), Bow is
  Super rank. FP is not limiting.
- **Mario's max HP: 15**, assumed from "(1/15) HP". Final Bowser phase 2 starts at full HP: `kkj_25/kammy_defeated.c` sets
  `curHP = curMaxHP` after the Peach / Kammy fight.
- **P-Up D-Down conflict (please check with the runner).** The safe route's numbers only work with P-Up D-Down:
  - Hallway ×5 + ×5 = 7+6+5+4+3 twice = 50. Without the badge it is 6..2 twice = 40.
  - Jr. Troopa's "Electro Dash if 5 capped / Bounce ×3 if 4 capped / ×4 + Electro Dash if 3 capped" all add up only with B = 12 on
    T3 and 6 on T4.

  But with P-Up D-Down, Mario's defence is −1, so a guarded 8-damage attack costs 8 (emulator: guarded Body Slam 15 → 7):
  - "Block (2/2)" at Jr. Troopa gives 15 − 8 − 8 < 0.
  - "Butt or Claw (1/15)" in phase 2 gives the same.

  Without the badge, guarded hits cost 7, and 15 − 7 − 7 = 1 works. Both work at once only if Mario has 17 max HP (17 − 8 − 8 = 1).
  The figures below are given for both cases where it matters.
- **Close Call:** `1A5830.c:192`, `curHP < 6`, then `rand_int(100) < 30` (caller 0x80277518). `rand_int(100)` returns 0..100, so the
  chance is 30/101 = 29.7% (measured blind: 29.5-29.7%).
- **Power Bounce:** the cap roll k must be ≤ c_k, where c_0 = 2v and c_k = floor(c_(k−1)·v/100). The hit after a failed roll still
  lands, so P(≥ n hits) is the product of the first n − 2 pass chances.
- **Action-command windows (power_bounce.c difficulty table):** 6, 6, 5, 4, then 3 frames for every later bounce. An 8-bounce chain
  needs four presses in a row inside 3-frame windows. Timing inside a window does not change the rolls.

## 1. Jr. Troopa T3: Bounce after two Charges

| | B (first hit) | kills with | 1 fewer leaves |
|---|---|---|---|
| with P-Up D-Down | 12 (3 + 4 + 6 + 1 − 2) | **×7** (63 ≥ 60) | ×6 = 57, 3 HP |
| without | 11 (emulator) | **×8** (exactly 60) | ×7 = 56, 4 HP |

- **Model:** H0 = 52 (hit 0 on the target A + 52), P = 27, v = 70. `ver_end.py` matched every draw and the hit count on 16 / 16
  runs for B = 12 and 16 / 16 for B = 11.
- **Draw count:** about 1,300 draws from the T1 menu to the T3 menu, so a lock carried from T1 or T2 is well inside v312's
  20,000-draw relock window.
- **Cap chances at v = 70:** c = 140, 98, 68, 47, 32, 22, 15, so the pass chances are 1, .980, .683, .475, .327, .228, .158.
- **Blind odds:** P(≥6) 31.8%, **P(≥7) 10.4%, P(≥8) 2.4%**.

Odds with the v312 lock. Model games (`sim_lock.js`): the coin read for X seconds, `GLB.relock` from an anchor 0..20000 draws
back, the plan (aim 90%, 30 s horizon, press 25/50/25 over −1/0/+1), then the true outcome:

| need | 8 s | 12 s | 16 s | 20 s | 30 s | ceiling (seed known, ±1 spread) | exact press, 20 s |
|---|---|---|---|---|---|---|---|
| ×7 (B 12) | 10% | 24% | 56% | 81% | 92% | 93% | 92% |
| ×8 (B 11) | 3.5% | 11% | 34% | 58% | 64% | 65% | 88% |

The planner rarely reaches its 90% aim (0-2 of 80-100 games for ×7 / ×8 up to 20 s; 43 of 60 for ×7 at 30 s). It then takes the
best frame up to 30 s ahead. The median wait after the read is 7-16 s.

**Planning issue:** the ×8 ceiling is the press spread. Only about 2.4% of frames give 8+, so three good frames in a row are rare. With
±1 presses the best frame is usually a 50-75% one. ×7 at B 12 is fine after about 30 s of coin.

## 2. Final Bowser phase 2 T3: Bounce ×7 after Peach Beam, Turbo Charge and a Charge

Emulator measurements:
- B = **9** without P-Up D-Down: 3 + Mega Rush 4 + Turbo Charge 1 + Charge 3 − defence 2. It would be 10 with the badge.
- Peach Beam does no damage (66 → 66). Electro Dash (Ultra) does 5 with the action command and 1 without (hold A, release
  78-84 frames after the target A).
- Model: H0 = 45, P = 27, v = 60, plus the arena lightning. `ver_end.py BOLTS=1` matched 12 / 12 runs.

**×7 does not kill.**
- ×7 deals 42 (B 9) or 49 (B 10).
- Bowser starts phase 2 with the HP phase 1 left (GB_FinalBowserHP). Phase 1's two bounce turns do 15 / 18 / 20 / 21 each at B 6
  (P = 50 / 37 / 11 / 1.6%; v = 50 caps them; two turns give 30-42 damage).
- So Bowser has about 57-69 HP in phase 2 and 52-64 at T3 after the Electro Dash.
- Even infinite bounces barely reach that: B 10 gives 10, 19, 27, 34, 40, 45, 49, 52, 54, 55, 56, 57, …, so 52 HP needs ×8 and
  60 needs ×15.
- For ×7 to kill, phase 1 would have to do 45 or more (B 10) or 52 or more (B 9).

Cap chances at v = 60 are 120, 72, 43, 25, 15, 9: P(≥7) = **1.3%** blind, P(≥8) = 0.13%. With the lock, ×7 reaches only 49% at
20 s of coin (ceiling 57% with ±1 presses). This is an approximation: `sim_lock.js` has no lightning, and the page would also need
the bolt phases.

## 3. Close Call on Hallway Bowser T1 and Final Bowser phase 1 T1

The deciding draws:
- **Bowser's AI:** `RandInt(80) < 20` gives Body Slam. Otherwise `RandInt(60) < 20` gives Claw Swipe, else Fire Breath (25 / 25 / 50%
  on T1).
- **The Close Call roll** comes some frames later, depending on the attack.

Lever frames (no other draws in between except the coin, the step and, in phase 1, the lightning):

| | Bowser's AI | Close Call roll (Slam / Claw / Fire) | checked |
|---|---|---|---|
| Hallway, Bow last (Bow's do-nothing confirm K) | K + 13 | AI + 54 / 70 / 55 | `cc_model.py` 24 / 24 |
| Hallway, Mario last (one A; Bow goes first with Z) | last hit + 47 | AI + 54 / 70 / 55 | `joint_model.py` 12 / 12 |
| Phase 1, Bow last (K) | K + 12 | AI + 52 / 62 / 55 | 24 / 24 (with the lightning) |
| Phase 1, Mario last | last hit + 46 | AI + 52 / 62 / 55 | 12 / 12 |

- **Recover check:** no draw on either T1, because Mario is at 1 HP (6%) and below Bowser's HP%. Hallway Bowser's T2 and phase-1
  Bowser's T2 are the forced Star Rod, so there is no second attack.
- **Bounce models:** Hallway B 7 (with P-Up D-Down; 6 without), H0 48, P 27, v 65: 8 / 8. Phase 1 B 6, H0 45, P 27, v 50: 8 / 8.
  Hallway ×5 lock odds (`sim_lock.js`): 46% at 8 s of coin, 95% at 20 s; blind 45.6%.

Can it be timed from the bounce's A?
- **Only if Mario acts last.** Then one A decides both the bounce count and the Close Call (the chain length moves Bowser's turn).
- **Otherwise it is a second input:** Bow's do-nothing confirm, beeped in Bow's menu. The page would carry the lock through the
  chain (the chain model is exact; the ±1 press read would be settled by the coin in Bow's menu; not built).

Odds with the seed known (`odds.py`, 200 states each, press 25/50/25; blind = per frame):

| | blind | 1 s window | 3 s | 10 s |
|---|---|---|---|---|
| Hallway Close Call, Bow's confirm (2nd input) | 29.5% | 82% | 97% | 100% |
| Hallway ×5 **and** Close Call, one A (Mario last) | 13.6% | 61% | 75% | 88% |
| Phase 1 Close Call, Bow's confirm | 29.7% | 81% | 94% | 99.8% |
| Phase 1 Close Call, one A (Mario last; count free) | 29.6% | 83% | 95% | 99.9% |

The joint with two inputs on the Hallway is about 95% × 97% ≈ **92%**: the ×5 lock at 20 s, then the Close Call within 3 s, if
the lock carries.

**Time:** from Bow's Hallway menu to Mario's T2 menu, do-nothing plus a dodge took 252 frames and Outta Sight took 426. So the
Close Call saves about 5-6 s per turn, minus the beep wait (median 0.3-0.9 s). A miss is a game over.

## 4. Final Bowser phase 2: Butt or Claw on T1 and T2

**The draw and the levers:**
- **T1:** the AI on Watt's Turbo Charge target-screen A + 226 frames (`cc_model.py RECOVER=1 STOPAI=1`: 20 / 20).
  - First the recover check: `RandInt(100)`, plus a second `RandInt(100)` when the first is < 75. It is drawn because Mario's HP%
    minus Bowser's is over 25 at full HP. It cannot heal on T1 (TurnsSinceRecover = 1).
  - Then `RandInt(80)` and `RandInt(60)`.
  - Between the A and the AI there are only the lightning, the coin and the step. The three-chances presses (any timing, any result)
    did not move it. A press during the following Turbo Charge message did; not measured as a lever.
- **T2:** the AI is on the **Electro Dash release + 53** (16 / 16).
  - First the Star Rod check `RandInt(100)` (chance 0 two turns after the beam), then the attack draws.
  - The attack used on T1 is barred (TurnsSince < 2). After a Body Slam, T2 gives Claw 1/3, else Fire. After a Claw, it gives Body
    Slam 1/4, else Fire.
  - The release also has to land in the 7-frame action-command window, so the page would beep the release itself.

**What "(1/15) HP" means:** Mario at 1 of 15 HP for Mega Rush on T3. Body Slam and Claw do 8, which is 7 guarded, so 15 → 8 → 1.
Fire Breath does 10 (9 guarded) and kills on the second hit. An unguarded Body Slam also disables a command: Jump was greyed out on
the emulator. So both turns must be Butt or Claw, both guarded, and without P-Up D-Down (with it: 15 → 7 → dead). Close Call does not
help at 15 or 8 HP (it needs under 6).

**Odds:**
- Blind joint: 0.25 × 1/3 + 0.25 × 1/4 = **14.6%**.
- T1 with the seed known: 99.5% within 1 s (blind 49%).
- T2 after a Slam: 86% / 98% in 1 / 3 s (blind 33%). After a Claw: 76% / 91% / 99.9% in 1 / 3 / 10 s (blind 25%).

**Relock:** the Peach Beam turn draws about 18,000 times (539 frames), so Watt's T1 menu is near the edge of v312's 20,000-draw
relock window.

## 5. What is realistic (90% or more with a lock)

| step | verdict |
|---|---|
| Hallway T1 ×5 + T2 ×5 | **yes** (95% at 20 s of coin, each turn) |
| Hallway T1 Close Call instead of Outta Sight | **yes as a 2nd beep** (about 92% joint); 75% in 3 s if it shares the bounce's A |
| Phase 1 T1 Close Call | **yes** (94-95% in 3 s, seed known); needs the lightning phases (as in Any%'s phase-1 code) |
| Jr. Troopa T3 ×7 (with P-Up D-Down) | marginal: 81% at 20 s, 92% at 30 s of coin, plus 7-15 s of plan wait; that probably eats the time saved |
| Jr. Troopa T3 ×8 (without) | **no** (64% ceiling with ±1 presses) |
| Phase 2 T1 / T2 Butt or Claw | the mechanism works (99% / 86-98% with the seed known), but it only matters if T3 kills |
| Phase 2 T3 ×7 | **no**: it cannot kill (Bowser has about 52-64 HP at T3; ×7 deals 42-49), and ×7 itself is 1.3% blind / 49% locked |

## Not verified

- **Bow's moves:** nothing here was measured for Bow doing anything but nothing.
- **Partner switch:** the Jr. Troopa partner-switch time was not measured. The safe-route time comparisons are rough.
- **Lightning:** the lock odds for phases 1 and 2 ignore it (`sim_lock.js` has none). The page needs the bolt phases.
- **Message lever:** the Turbo Charge message-close A was not measured as a lever.
- **T3 with P-Up D-Down:** the phase 2 T3 B with the badge (10) comes from the model, not the emulator.
- **Console:** nothing here has been tested on console.

## Files

- `mkend.py`: battle states.
- `erun.py`: the route driver (guard, hold, HP writes).
- `lever_log.py`: the lever sweeps.
- `cc_model.py`: the AI and Close Call model and its checks.
- `joint_model.py`: Mario-last chains plus the Close Call.
- `ver_end.py`, `cfgs_end.py`: the bounce models.
- `odds.py`: odds with the seed known.
- `sim_lock.js`: the v312 relock and plan on model games.

All emulator writes are DIAGNOSTIC setup (badges, HP, boss HP, the seed).
