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

# Round 2: the runner's 10 HP / P-Up D-Down plans

Setup: Mario at **10 max HP** with **P-Up D-Down**; Damage Dodge is on for plan B. This settles round 1's conflict for these plans.
Parakarry is **Super** rank, Bow Super, Watt Ultra. Battle states: `PUD=1 [DD=1] MAXHP=10 mkend.py`.

## A. Jr. Troopa: "T1: Charge - don't block / T2: Charge - Close Call / T3: Bounce ×7"

### HP path (emulator)
- Jr. Troopa stays in his base form while he has 65% HP or more, which is all of T1 and T2. That form has **only Leap**, with no AI
  draw. Leap does 8, plus 1 for P-Up D-Down = **9**.
- **T1, unguarded:** 10 → **1**. It cannot kill him (9 < 10).
- **T2:** Mario is at 1 HP, under 6, so the Close Call roll is drawn. A dodge leaves him at **exactly 1 HP**; seen on the emulator.
  A miss kills him.
- **T3:** Mega Rush is on, so the first hit is **12** (3 + 4 + 1 + 6 Charge − 2). **×7 = 63 kills 60**, and ×6 leaves 3 HP. The
  chain model matched 12 / 12 runs on this state (H0 52, P 27, v 70; 10.4% blind for 7 hits).
- **If ×7 fails:** Jr. Troopa drops under 65% and turns into Spiked Para-Jr. Troopa. Mario at 1 HP then faces Swoop or Spike Dive
  (`RandInt(100) < 50`), so he needs another Close Call. Not modelled.

### The T2 Close Call
- **Where the roll lands:** with Bow acting last ("do nothing"), the roll `rand_int(100) < 30` lands on **Bow's confirm + 26 frames**.
  Only the coin and the frame step draw in between. `cc_model.py NOAI=1` matched **16 / 16** runs. This is the same +26 as the
  Any% "Do Nothing" profile.
- **Mario last instead:** then Mario's Charge target A is the lever, with the Super Charge sparkles in between. Not measured.
- **Blind:** 29.7%.
- **With the seed known:** 82% within 1 s and 97% within 3 s, pressing ±1 frame. This is the same per-frame structure as the Hallway
  Close Call in `odds.py`.

### Carrying the lock
- **The turns run on a fixed schedule.** With the same inputs, 4 different seeds reached the menus on the same frames (212 / 372 / 584).
- **Draws in between:**
  - the Super Charge rays: `energy_in_out`, `rand_int(360)`, 40 + 40 × `rand_int(10)`, then 133-142 sparkle redraws that depend on
    the seed;
  - Jr. Troopa's 11 hit sparks.
- **An exact carry is possible** with Any%'s Super Charge model (`readouts/charge_model.py`, `jr_chargefit.py`). It is not built
  here.

### Lock odds (`sim_carry.js`, model games)
The lock is made in the T1 menu, then carried. Each read input (both Charges, both Bow confirms) is ±1 frame, which gives 27 or 81
branches. The coin in the target menu then picks the branch. In the table, "T1 lock top" is how often the T1 lock's top state is the
true one.

| T1 menu coin | T1 lock top | T2 Close Call, +2 s / +8 s of T2 coin | T3 ×7, +2 s | +8 s | +20 s of T3 coin |
|---|---|---|---|---|---|
| 20 s | 78-88% | **90% / 91%** | 58% | **82%** | **92%** |
| 2 or 8 s (no lock) | 0% | 27-45% | no carry; the T3 menu's own relock (round 1): 10% at 2 s, 10% at 8 s, 81% at 20 s, 92% at 30 s |  |  |

### Joint and verdict
- **With a T1 lock:** about **0.90 × 0.82-0.92 ≈ 74-83%**. A miss on T2 is a game over.
- **Blind:** 0.297 × 0.104 ≈ **3.1%**.
- **The safe plan** never fails, but it spends time the risky plan skips: the Watt switch, two Electro Dashes, the T3 partner move,
  and (about 68% of the time) Jr. Troopa's T3 turn and a T4.
- **Time:** the risky plan saves roughly 15-25 s of turns. It pays it back in about 20 s of T1 coin, plus the plan waits on T2 and T3
  (median 1-12 s). That is close to break-even unless the lock comes in already made (the Duplighost or Jr. Troopa line read).
  These time figures are rough and not measured.

## B. Final Bowser phase 2: "Peach Beam - Fire or buttstomp / T2: Bounce - Close Call / T3: Bounce - Close Call / T4: Bounce"

### HP path from 10 HP
P-Up D-Down adds 1 to every hit: Body Slam and Claw do 9, Fire Breath does 11. A guard takes 1 off, and Damage Dodge takes 1 more.
Emulator, Bowser's T1:

| attack | unguarded | guarded (−2) |
|---|---|---|
| **Fire Breath** | 11: **dead** | 9: **1 HP** ✔ |
| **Body Slam** | 9: **1 HP**, but it can take away a command | 7: 3 HP |
| **Claw** | 9: 1 HP, then the poison kills him at the turn's end | 7: 3 HP, no poison |

**What disables Jump.**
- Only an **unblocked Body Slam** does it (`!BS_FLAGS1_ATK_BLOCKED` → `CanPlayerLoseAction` → `DisableRandomAbility`).
- It draws two `rand_int(2)` at the AI + 74 (emulator):
  - the first sets the turns lost (2-4);
  - the second picks hammer, jump or items, each 1/3. **Jump is lost 1/3 of the time.**
- A guarded Body Slam never takes anything.

So the T1 requirement is: **Fire Breath, guarded** (always 1 HP), **or an unguarded Body Slam whose pick is not Jump**. A Claw is bad
either way.

**Mega Rush needs exactly 1 HP.** At 1 HP the first bounce hit is 6 (3 + 4 + 1 − 2; emulator 59 → 53). At 3 HP it would be 2.
Close Call works at any HP under 6.

### The draws, and which input decides each
Parakarry's Shell Shot comes after Mario's bounce on every turn.
- **Parakarry's Shell Shot draws:**
  - `rand_int(58)` for the reticle's start angle, on his target A + 19. It is visible on screen, but only about 6 bits, which is too
    weak to lock from;
  - an extra `rand_int(100)` if the stick is not touched for 90 frames;
  - 8 sparks on the stick release + 9;
  - it always hit Bowser for **4** (6 − 2), at any hold of 5-60 frames.
- **T1:** Bowser's AI is on the **Shell Shot stick release + 62**. It draws the recover check `RandInt(100)` (a second one if < 75),
  then `RandInt(80)` / `RandInt(60)`. `shell_check.py` matched **12 / 12** runs, with the lightning. Fire Breath comes up 50.7% of
  frames blind; with the seed known, **99%** within 1 s.
- **T2:** the first time Bowser starts a turn under 50% HP, he says "まだまだ これからなのだ~っ!" (`AVAL_Flag_NotOverYet`). On this
  route that is always T2: about 65 − 4 − 15 − 4 ≈ 42 HP.
  - The box takes an A once its text has printed. That **closing A is the last input and the lever**.
  - AI on the close + 9: the Star Rod check (chance 0 two turns after the beam), then the attack. The Close Call follows on the AI +
    52 / 55 / 62 (Body Slam / Fire / Claw).
  - Checked on 4 frames (`t2_check.py`); presses before about 178 frames into the turn only finish the text.
  - Blind 29.6%; with the seed known, 80% within 1 s and **94%** within 3 s.
- **T3:**
  - AI on the release + 62.
  - **The Star Rod check is live: `RandInt(100) < 15` makes him recast**, and seen on the emulator. That gives defence 99 again, so
    Mario's T4 bounce does no damage (min 1). The roll must be 15 or more **and** the Close Call must dodge.
  - `shell_check.py T3=1` matched **16 / 16**.
  - Blind 25.2%; with the seed known, 77% within 1 s and **91%** within 3 s.
- **Heal:** Bowser's recover check needs Mario's HP% minus his own to be over 25. That is drawn on T1 (Mario at 100%), but it cannot
  heal yet (TurnsSinceRecover = 1). At 1 / 10 HP after that, it is never drawn. **No heal.**
- **Sharing inputs:** the bounce count is fixed by Mario's target A. Bowser's turn is fixed by the later input (the Shell Shot
  release, or the T2 box close), so each turn needs **two beeps**. With Parakarry acting first instead, one A would decide both, like
  the Hallway in round 1. Not measured here.

### Damage and kill turn (`killmath.py`)
- **Phase 2 HP:** 99 minus phase 1's two bounce turns (first hit 6, v 50), giving 58-69, mean 65. The likely values are 66 (37%),
  69 (25%), 63 (16%) and 64 (11%).
- **Bounce turns** at first hit 6, v 60: ×3 = 15 (×3 is certain at v 60), ×4 = 18, ×5 = 20, ×6 = 21.
  Blind P(≥4) = 72%, P(≥5) = 31%.
- **Shell Shots** do 4 per turn.
- **By T3: impossible.** That would need the two bounces to deal 45 or more; they deal at most about 42.
- **By T4:**
  - The bounces on T2-T4 plus four Shell Shots (T4's comes after Mario's bounce, before Bowser's T4 turn).
  - Blind: **87%**, or 55% if Mario's T4 bounce has to do it alone.
  - Manipulated: ×3/×3/×3 kills up to 61 HP; ×3/×3/×4 up to 63; ×3/×4/×4 up to 67; **×4/×4/×4 kills up to 70**, which is every
    phase-2 HP.
  - With a lock, ×4 is **98% at 20 s** of coin (82% at 2 s, which is mostly the blind 72%). ×5 is 95% at 20 s.
  - These lock odds use `sim_lock.js`, which has no lightning.

### Joint
- **Blind:** T1 good (0.507 + 0.167 for a Body Slam that misses Jump) × T2 Close Call 0.296 × T3 0.252 × kill by T4 0.87 ≈ **4%**.
- **With the seed known on every lever:** 0.99 × 0.94 × 0.91 × 0.98 for the three ×4 bounces ≈ **83%**. The real figure is lower:
  - the page has to hold the lock through phase 2's lightning and the Peach Beam's roughly 18,000 draws;
  - every miss of a Close Call is a game over.
- **Time:** it kills on T4 (Parakarry's shot or Mario's bounce) instead of the safe T5. That saves one full turn plus the Life Shroom
  and Repel Gel turns, about 10-20 s. It costs three beeps (about 1 s each) and the lock. Rough, not measured.

## Round 2, not verified
- Plan A's exact carry model (Super Charge plus Leap) is not built. The odds assume one exists.
- Plan A with Mario acting last on T2.
- Plan B's T2 box lever was checked on 4 frames only.
- In Body Slam's ability pick, only the one Body Slam run was observed. The 2/3 assumes the decomp's uniform pick.
- The lock odds ignore the lightning.
- Time savings are estimates.
- Nothing has been tested on console.

## Round 2: what to build, ranked
1. **Plan B T1 Fire Breath beep:** on the Shell Shot release; 99% with a lock, 50% blind. Then T2's box-close and T3's release Close
   Call beeps (94% / 91%).
2. **Plan A T2 Close Call beep:** Bow's do-nothing confirm + 26. Clean: only the coin and the step draw in between.
3. **Plan B ×4 bounce beeps** on T2-T4. v312's planner with first hit 6, H0 45, P 27, v 60, once the lightning is modelled.
4. **Plan A T3 ×7:** needs the T1 lock carried through the Super Charges. Without it, it reaches only 81% after 20 s in the T3 menu.

Round 2 files: `sim_carry.js` (the carried lock), `killmath.py`, `shell_check.py` (Shell Shot levers, T1 / T3), `t2_check.py` (the
box lever). Also `cc_model.py` (`run_noai`, `sr_chance`), `odds.py` (`p2c_*`), and `erun.py` / `lever_log.py` (stick tokens `HL` /
`KL`).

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
