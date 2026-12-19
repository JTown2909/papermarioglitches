# Time Out Timer v156: T5's attack read from Mario's HP for T6; the e2e plays the whole fight (Nov 26)

- **T6 from T5's attack.** e2e d4000001 (FULL): the T6 lock was the true seed (44fe7a0e at M + 13), the runner pressed on the plan's
  frame (497, 76%), and Bowser hit there and on both neighbours: his T5 Claw had left Mario at 1 HP, so T6 could not be a Claw, but the
  setting "Bowser's turn-5 attack: not set" weighs the three T5 cases equally. Now Mario's HP number on T6's step before its Charge
  (fb2T5Watch, the backup T7's digit reader, held 15 pictures) sets the T6 flags when the setting is not set: 3 = Body Slam guarded
  (no T6 Body Slam), 2 = Body Slam or Claw guarded (half / half), 1 = Claw (no T6 Claw) or Fire / Lightning guarded (half / half),
  10 = no restriction. The route is on T6's step from the Peach Beam's end (before Lakilester's and Bowser's T5 turns), so the last
  steady number before T6's Charge counts. Logged `fb2T5Hp`.
- **A T5 KO.** e2e b2000002: Bowser KO'd Mario on T5 and the Life Shroom revived him; the carry knows no T5 revive, so T6's narrowed
  candidates (fb14T6Cands) were all off the game and the narrowed read locked one at 3.2x (its seed is nowhere in the true stream): a
  94% plan, a hit. A steady 0 on T6's step before its Charge (`fb2T5Ko`) now skips the narrowed candidates: the full search. `test_v156.js`.
- **The e2e (fb2_route/fb14_e2e.py) plays to Bowser down.** FULL=1: T5 the Peach Beam, T6 Charge + Do Nothing on the page's beep
  (fb2PlanP), then the T7 Power Bounce on its beep (fb2PlanT7, an A before each landing) - or after a T6 hit the backup T7 (Charge +
  Do Nothing) and the T8 Power Bounce; the report's `won` is the turn Bowser went down. A beep before the Strategies screen is up is
  not pressed (the runner waits for the next). SHROOMS=n: the route's Life Shrooms (DIAGNOSTIC inventory write at the T1 menu: the
  Jelly, then n Life Shrooms). LIVE=1 (test_fb14_live.js): one page for the whole fight, fed each turn's pictures as played up to the
  runner's press, then Bowser's turn (the old runner replays the fight from T1 for every turn: ~4x the page time); the first LIVE run
  (c3000004) planned 2-7 s after each Charge, as on console. The old T6 stage (the popup lever, pre-v97) is off with FULL.

# Time Out Timer v155: the backup T7's Fire Breath and Lightning are successes (Nov 26)

- The runner: "fire or lightning are possible turn 7 ... both work, you survive one HP". The backup T7's success (ok7) is now anything
  but the wave and the shield; the carry to T8 still follows Body Slam / Claw only (their draws to the T8 menu are measured, fire's
  and lightning's are not: after them T8 has no modelled states). The step reads "→ Body Slam / Claw / Fire Breath / Lightning (Mario
  survives in Danger); a wave or Bowser's shield fails it". test_v133 / test_v114 updated.

# Time Out Timer v154: the backup T7's shield is a failure (Nov 26)

- The runner: "turn 7 shield is a failure" ("No Wave or Shield" = neither). v133 had counted Bowser's Star Rod recast as a backup T7
  success (ok7); console 11-25 17:09: a 50% backup T7 plan, pressed on its frame, Bowser shielded and the page called it a success.
  Now ok7 is Body Slam / Claw only, the shield's message says it fails the route, and the step reads "→ Body Slam / Claw (Mario in
  Danger); a wave or Bowser's shield fails it". test_v133 / test_v114 updated (the fixture's backup T7 plan now beeps 220, a Claw; v153's
  237 was a shield frame).
- e2e on the published file: d4000001 4 / 4 (T1 75%, T2 95%, T3 76%, T4 wave blocked 100%); b2000002 (forced T1 hit) T2 97%, T3 64%,
  T4 67%: all missed / the wave blocked; c3000004 (forced T1 hit) T2 99% miss, T3 / T4 the build's Jelly after a KO (no Jelly, no T4
  Charge: down). No page or worker error.

# Time Out Timer v153: T4 after a hit plans sooner (Nov 25)

- Console 11-25 17:14 (v152, the runner: "no turn 4 lock. this should be solved by now. i got 17/17 previously"): T1 and T3 were hit
  (revives), so T4 needed a full read: the stream window from T2's lock took 7.3 s, the lock landed 12.7 s after the Charge with 21620
  states (the wave split, uncapped), their catch-up took 3.4 s, four bolt reads on the old carry ~2.3 s; the first plan 17.6 s, after
  the runner's Do Nothing at 16.8 s. The 17 / 17 T4s had no earlier hit: a narrowed read on the carry, a plan in ~5 s.
- After a hit with no fresh lock since (fb14AfterHitFull): no stream or weak window (the full search: ~3 s on console, T1 2.8 s); no
  bolt read while the plan waits for the full read; T4's wave split capped (FB14_MAXH).
- e2e, the exact published file (FADEB0=640, RUNNER=patient DL=25): c3000004 (forced T1 hit) T2 skipped the stream, held, planned 92%:
  miss; b2000002 (forced T1 hit) T2 97%: miss, T3 78%: hit (the build's one Life Shroom was gone: down); d4000001 (no forced hit) T1,
  T2 miss, T4 wave blocked. T3 of c3000004: the build's Jelly after a KO; of d4000001: Chromium "Target crashed". No page or worker
  error in any log. (The e2e's beeps after a hit came 19-21 s after the Charge: its full search 4.7 s, the joint fit 6.5 s on the shared
  CPU; on console the 17:14 log's full read + joint took ~4 s.)
- `test_v153.js`.

# Time Out Timer v152: the share worker had no Life Shroom helpers (v149-v151) (Nov 25)

- Console 11-25 16:55 (v150): "fbShroomLeft is not defined" in the share worker (fbsWorkerError) right after T1's lock. v149 added
  fbShroomLeft / fbShroomUse to the page's model but not to the worker's source (fb14_sharew.js builds it from function texts), so
  every share job that reached a hit died and the plans ran on broken shares: T2 (pressed 0.45 frames off a 75% plan) and T3 (0.31 off a
  62% plan) were both hit. The worker's source now carries FB14_SHROOMS and both helpers.
- `test_v152.js`: every fb* / FB14_* name the worker's source uses is defined in it, and the helpers run there (on the v150 build it
  fails with this exact error). test_v129 (the worker's share = the page's own, the revive model exact) passes.
- Same attempt: T6's Charge did not lock; Bowser's hit was read without it (v146) and the route went to the backup T7.

# Time Out Timer v151: Phase 1 without manipulation (Nov 25)

- The runner: "maybe we just do this instead and forget about manip here": Phase 1 is T1 Charge; Spiny Flip, T2 Bounce; Spiny Flip,
  T3 Star Beam, no beeps (FBP1_MANIP false; fbp1Plan says so). 11-25 16:49: the Phase 1 plan was 38% with a 1-frame window, pressed
  0.3 frames off: a 3 cap; 16:43: the doubt swung 0.68 -> 0.22 on the target screen (v150's WAIT message stays for FBP1_MANIP).
- The Phase 1 steps stay (Charge, Spiny Flip - now a target screen, cat B - and the Power Bounce) so the route follows the fight to
  Phase 2 and Phase 1's Charge is not read as Phase 2's. `test_v151.js`; test_v132 / v146 / v150 set FBP1_MANIP for their plans.

# Time Out Timer v150: Phase 1 says WAIT while the coin decides (Nov 25)

- Console 11-25 16:43 (Phase 1, the runner: "it said no lock and then suddenly tried to lock"): the Charge locked (ad82ca0e, 7455,
  2.88x); after Bowser's Fire Breath the coin put the doubt at 0.68 on the target screen and the page said "No edge ... Power Bounce
  normally"; 4 s later the coin had settled it (0.22, 45 states) and it planned (77%), after the runner had pressed (67 frames early).
  Now, with states kept and a doubt under FBP1_GIVEUP (0.95), the message says to WAIT on the target screen (fbP1NoPlan 'coin-wait');
  "Power Bounce normally" only past it or with no state left (20:54's 0.997 still says so).
- The 16:43 capture does not replay (its webp pictures lose the read: another seed each run); `test_v150.js` checks the rule on the
  page's own plan function.
- (Tests only) fb14Truth's strict search looks at the seed-matching states only.

# Time Out Timer v149: three Life Shrooms; T4 looks 10 s on (Nov 25)

- **Turn 4 is the route's must (the runner).** Of the runner's 78 logs that reach T4 (a log that goes on past T4 = the wave avoided):
  17 / 17 with T1-T3 clean, 44 / 61 after an earlier hit. Every T4 failure came after a hit: a fresh lock, 1-3 frame windows,
  presses 1-2.6 frames off.
- **T4 looks up to FB14_KEY_S4 = 10 s on** (was 3) for a 90% frame with the press spread (zwChoose's key look-ahead), only when the
  first second has none: a wider window for a longer wait on Lakilester's menu.
- **Three Life Shrooms.** The route carries three (console 11-24 20:56: revives on T1, T2 and T6; 21:00 on T2 and T3). v129-v148
  modelled one: a second T1-T3 hit was read as Mario down for good (FB14.hit: "No edge" on every lever until a fresh lock, and the
  HP watch stopped, so T4's wave hit went unread: 21:00), and the states drew no revive for it. Now FB14_SHROOMS = 3: each state counts
  its Life Shrooms (S.shroom, fbShroomLeft / fbShroomUse) and the HP watch reads up to three T1-T3 hits as revives.
- e2e limits: the b10 build carries one Life Shroom and one Jelly; after a forced KO its menu path selects something unusable on T3
  (今はつかえないぞ), so forced-hit runs say nothing of T3 / T4. With RUNNER=patient the page sometimes takes T2's Do Nothing before its
  own T2 lock lands (a slow replay session) and that late carried lock dropped the true state; console T2 locks landed 2.7-7.7 s after
  the Charge, the runner's Do Nothing 6.8-9.3 s: open.
- e2e (T4 look-ahead, RUNNER=patient, no forced hit; each of these four seeds took a T3 hit and the revive): T4's plans 85-92% with
  4-11 frame windows (v145's: 55-80%, 1-3 frames); the wave missed on c3000004, d4000001 and f6000002 (c3000004's T4 hit in v145);
  a1000002's hit followed a T2 lock that landed after the Do Nothing and dropped the true state (above).
- `test_v149.js`.

# Time Out Timer v148: after a hit, the full read at once (no 15-20 s wait) (Nov 25)

- The runner: "we can't afford to wait for 15-20 seconds" (v147's hold: the narrowed read, then the whole fit list, ~14-20 s in the
  e2e). After a hit with no fresh lock since, a T2 / T4 Charge is no longer narrowed on the carry (`fb14NarrowSkipped`): the full
  search starts at the burst, and the plan waits for it (the v147 hold, set there). Console (11-24 logs): a full read locks 4.4-6.3 s
  after the Charge and the plan follows 0.5-1.5 s later; the runner's T2 Do Nothing came 6.8-9.3 s after the Charge: about no wait.
  (The e2e's emulator shares the CPU with the page: its reads take about twice as long.)
- e2e (FORCE_HIT=1.1, before the hold was set on the skip): T2's full read locked with fb14HitFresh / fresh; the carry's plans came
  first (3.3 s), as in v146; now held. With the hold (RUNNER=patient): c3000004 T2 skipped the narrowing, held, planned 1 s after the
  full read's lock (12.9 s in the e2e) and Bowser missed; b2000002 T2's full read (the stream from T1's seed) locked at doubt 0.57:
  "No edge", no confident beep (the runner pressed blind).
- `test_v148.js`.

# Time Out Timer v147: after a hit, no beep until the Charge's full read (Nov 25)

- **e2e FORCE_HIT=1.1 (v146, 4 seeds):** after T1's forced hit, T2's narrowed read matched the carry and went for the whole fit list
  (v146), and the page beeped meanwhile on the carry: the true seed was in none of the 4 carries, doubt 0 (plans of 64-84%), 8-9 s
  before the full read's lock. Console 20:56 T2 (87%, Bowser hit) was the same. Now, after a hit, the plan waits for this Charge's
  full read (`fb14HoldForFull`, at most FB14_HOLD_MS 20 s; the message says to wait on Lakilester's Do Nothing). The full read lands
  ~14 s after the Charge burst, so the runner waits ~10 s longer on that menu after a hit.
- e2e (v147, FORCE_HIT=1.1): d4000001 T2-T4 clean after the forced hit (v146: T4 off); with the e2e's default runner (5.5 s) b2000002
  and f6000002 pressed blind while held; with RUNNER=patient DL=25 (the runner waits for the beep): c3000004 and b2000002 T2 beeped
  14-20 s after the Charge and Bowser missed (b2000002 T3 too). The forced-hit runs' T3 / T4 are not the page's: after the KO the
  build's item menu says 今はつかえないぞ (no Jelly), FP stays 3 and T4 has no Super Charge.
- Diagnostic (tests only): `fb14TruthLost` logs where the strictly true state leaves the true seeds between two checkpoints.
- **Phase 1 (20:54) is not a model gap:** the real final room's Phase 1 (kkj25_battle.st, the real cutscene) and the built battle 2303
  state draw the same kinds per frame (bolts, the coin every 24 frames, the Charge's aura, Bowser's AI): only their phases differ.
  The 20:54 replay fits no state for any Do Nothing frame from P - 40 to P + 40 (doubt >= 0.995), with or without the aura variants;
  earlier console Phase 1 attempts (11-23, v136-v138) planned. Most likely a wrong Charge lock (ratio 1.93); v146 logs it (fbP1NoPlan).

# Time Out Timer v146: the runner's v145 attempts (Nov 24 20:54 / 20:56 / 21:00) (Nov 25)

- **Phase 2 T1 with the fade (first live use):** 20:56 locked with fb14FadeUse 66% inside the fade's window (doubt 0.40, a 67% plan,
  pressed 1.2 frames late inside its window: Bowser hit); 21:00 locked at doubt 0.008 (72%) and Bowser missed.
- **v145's hit-fresh step threw on a narrowed read** (20:56 T2 after T1's hit: the narrowed read matched 446 of 656 carried states and
  buildFresh ran on its light fits, which have no fit list: chargeError, the lock half done; T2 then beeped 87% on the carry alone and
  Bowser hit). Now a carried narrowed read after a hit returns 'light' (logged `fb14HitFreshLight`): the refine fetches the whole fit
  list and locks again, with the fresh fits.
- **T6 without a lock** (20:56: the narrowed and full T6 reads disagreed, no lock; Bowser's Fire Breath took the Life Shroom and the page
  never knew: the HP watch and fb2Outcome need T7's states). The Do Nothing confirm without a lock now sets a stateless T7 (logged
  `fb2NoLockWatch`): the HP watch reads the hit and the route goes to the backup ending, or reads a dodge.
- **Phase 1 (20:54): a lock (95ae4254), Lakilester's Do Nothing read, no Power Bounce plan, no word why.** Replayed from the capture:
  the coin fits none of the kept states (doubt 0.85 by the target screen, 0.997 after its shines; the best states miss 3-6 coin
  facts). The Phase 1 model is emulator-checked only (Body Slam guarded leaves 3 HP, as the clip shows); this is its first console
  check and it fails: open. Each silent no-plan is now logged once (`fbP1NoPlan`: why, the doubt, the shines it weighed).
- The % box's numbers already carry the lock's doubt (the plan's own odds): 20:56 T2's 87% was the carry's (doubt 0), wrong because the
  hit-fresh step had thrown. 21:00 T4: a fresh lock after T3's hit, a 1-frame window at 55%; Bowser's wave hit.
- Tests: `test_v146.js` (T6 no-lock hit -> backup, held -> dodge; the 20:54 Phase 1 replay logs 'coin'; the narrowed-read return).

# Time Out Timer v145: a hit on T1 rebuilds the lock fresh as well (Nov 25)

- **d4000001 (v143): after T1's hit, T2 carried 241 states and none was true.** The lock counted as "carried", so its fresh fits
  were skipped. v145: when a turn's lock is carried and Bowser hit on the turn before, the fresh fits are built too and mixed in
  at half the weight (`FB14_HIT_FRESH` 0.5, logged `fb14HitFresh`).
- **e2e (b10 build, `FADEB0=640`, the six problem seeds):** T1, where v143 took 4 hits in 6, missed on all 6. b2000002, d4000001,
  f6000001 and f6000002 went 4/4. c3000004 took a hit on T4: a 1-frame window that the page itself put at p 0.75, and the frame
  before it missed. a1000002 went 4/4 as well (its T3 is the Jelly turn, no plan, as the route's FP leaves only the Jelly).
  5 of 6 clean (v143 on the same seeds: a T1 hit on 4 of 6). fb14FadeUse put 40-63% of the fresh weight inside the fade's window, as it should.
- **The harness, not the page:** earlier "blind" turns were the test server dying ("Failed to fetch") or Chromium crashing under 3
  emulators at once. Run at most 2 at a time.
- `test_fb14_v92.js`: its narrowed-read time limit went from 2500 to 3000 ms (this machine took 2578-2749 ms from v141 on).

# Time Out Timer v144: Phase 2's fade-in fixes the lightning phases for the T1 lock (v143: p130 = p220 mod 10) (Nov 25)

- **Both lightning loops start with the battle.** Emulator, from a real final-room state (kkj_25, reached by a DIAGNOSTIC
  warp, story 95, flags 1FA/1FB; the real Phase 1 -> Star Beam -> Peach vs Kammy -> Star Spirits cutscene -> Phase 2 plays
  from it): the Star Spirits cutscene played with A every 13 / 20 / 31 frames loads the Phase 2 battle on different frames,
  and its bolts fall on the same battle frames each time (7, 12, 42, 47, 67, 77, 137, 142, ... from the load, within one
  frame). Six battle states (Phase 1 2303, Phase 2 2304 from three ways in: the final room, the nok_13 encounter setup, the
  e2e build) all fit phases (71 + D, 11 + D) for their own battle start D.
- **v143:** so p130 = p220 mod 10 always (the window patterns took mod 5, a guess from Nov 13: half the pairs were
  impossible). fb2Patterns, harness_fb1/fb2.c and t14model.py now pair mod 10 (2860 pairs, 874 patterns).
- **The fade-in fixes D.** The battle's first picture is battle frame 13 (emulator; Phase 1: 15, with its bolts 2 frames later,
  so from the picture the two match). On console the 11-17 16:06 clip's Phase 2 fade-in has a sharp edge (222.817 s: 0.9 -> 4.7
  brightness after 0.93 s of black); of all 2860 phase pairs, the best fit to its 23 Phase 2 sky bolts (22 within 2.5 frames)
  lies one frame from the pair the edge predicts.
- **v144 on the page:** `fb14FadeWatch` keeps the last black -> bright edge (20+ dark pictures, then one above 3.2) from the
  Hallway to Phase 2's T1 Charge; the T1 lock (fb14Lock's fresh fits) and Phase 1's lock (fbp1Build) weigh each fit's phases by
  `fb14FadeW`: 1 when their battle start lies within 2.5 frames of the fade's (FB14_FADE_E 13.5), else 0.03 (not 0: a misread
  fade must not empty the lock). Logged: `fb14Fade`, `fb14FadeUse` (the share of the fresh weight inside), `fbP1States.fadeD`.
  Only within 30 s before the Charge.
- **The Star Spirits' sparkles** are random (two bursts of ~250 x 2 draws, rand_int(10000 / 30000)), but between the last burst
  and the battle's load come the field's lightning, the aura, the coin, a script timer and 7 speech blips over 207-265 frames
  (as fast as the text is cleared), and the console's load black is longer than the emulator's (28 vs 12 frames): a seed read
  there does not carry to T1 without a model of all of that. Not built; the fade gives T1 what it lacked (the phases).
- Tools (`fb2_route/kkj25/`, states and pictures stay in the scratchpad): `mk25.py` (the final-room state), `p1beam.py` (Phase 1
  with Star Beam every turn, through Peach vs Kammy), `cut_log.py` (every draw from the post-Kammy cutscene to Phase 2's menu),
  `fade.py` / `p1start.py` (the screen and the bolts around the battle's load), `ph_of.py` (a battle state's phase pair).
- Tests: `test_v144.js` (the pairs mod 10 and the six measured pairs kept; fb14FadeW; the watcher on the clip's brightness
  numbers around the fade). e2e: `FADEB0=640 fb14_e2e.py` gives the page the fade the build's battle start puts (b10's global
  step 0 is battle frame 640).

# Time Out Timer v142: lightning bolts on the frames before T1's Charge (Nov 24)

- **e2e f6000002 T2 (v141): planned at 0.998, Bowser hit.** The harness pressed the planned frame exactly (page 1118 = global 1226),
  and Bowser also hit one frame either side. PLANCHECK replays: 2 of T2's 7 plans hit (1118 and 1687). The game's AI there draws
  80 -> 73 and 60 -> 45 (fire), and the dodge test on + 68 rolls 89. The page's exactly-true state (replayed offline, fb14TruthSim)
  gives the same fire and the same 89, so the model's prediction was right. The plan just held that state at 0.07% of the weight.
  (The live trace's shS said the true states missed there; it came from the worker's share cache, which returned the plan's
  shares; shS = sh in every row; it now calls fb14ShareSync.)
- **Why:** both states explain every coin shine the same (lw equal); the true one's prior was 290x lower from T1's lock on.
  The T1 lock walks the coin back from the rays (fbBackShinesAll) and found the true history inconsistent (x 1e-3): coins -3,
  -27, -51, then no 24 or 48 gap fit at -75. The game draws a coin there (49, < 70: a 24 gap). The walk was one draw short:
  fbBolts took (f + ph) % 130 / % 220 on T1's menu frames, which are negative (clock 0 = T1's Mario confirm), and JS's % keeps
  them negative, so the bolt on -56 was never counted. fbBolts, fbStep's own bolt test and fb2nb now wrap negative frames.
- **Effect on the same capture (offline):** the true T1 fit rises from rank 1867 (weight 0.05% of the best) to rank 112 (27%),
  and T2's plans move onto it: its 7 plan frames all miss in the game from the saved T2 menu (v141's: 5 of 7).
  This applies to every T1 lock (the walk always runs over negative frames). Whether it also cuts the T1 hits is being measured.
- e2e on v141 after the v141 notes: e5000001-3, f6000003 4/4 clean (f6000003's T1 "no edge": best 0.38 under blind, blind press,
  missed); f6000001 T1 hit, then T2-T4 clean; f6000002 T2 hit (above), then T3-T4 clean.
- Unit tests on v142: test_carry_guard, test_carry_page, test_fb14_chain / model / ai / plan / v86 / v87 / v100-v105,
  test_fb2_v97, test_console_v96 / 1112, test_v126-v130, test_v132-v134, test_v140 pass. Re-run alone on an idle machine:
  test_v131 passes; test_fb14_v92 fails only check 4, the narrowed T2 read taking 2594-2749 ms against its 2500 ms limit.
  The committed v141 build takes 2578-2715 ms on the same machine, so the limit is too tight for this container rather than
  v142 slowing it down (the bolt fix adds two compares per step).
- **e2e on v142 (the runner's loadout, 10 HP, guard), compared with v139-v141:**
  f6000002 4/4 clean (v141: T2 hit). c3000004 4/4 clean (v139/v140: one hit, revived). b2000002 T1-T3 clean, T4 hit
  pressed blind (v139/v140: one hit, then the wave). f6000001 T1 hit, then T2-T3 clean (same as v141). a1000002 T1-T2 clean,
  T3 and T4 pressed blind and hit (v139/v140: one hit, then the wave). d4000001 T1 hit, then T2 the wave (v139/v140: T1 hit,
  T2-T4 missed).
- **d4000001 T2 is not a v142 regression.** The truth trace shows the true state out of the 2 kept states at every T2 plan
  in v139, v140 and v142 alike (nS 0, trueAll 0). The earlier builds' dodges were lucky picks among wrong look-alikes; v142's
  slightly different weights picked another frame (page 1366 against 1358), and Bowser hit it.
- **The blind turns (a1000002 T3/T4, b2000002 T4) follow item turns.** After the harness's jelly turn, the relock reaches
  doubt 0.90 against the 0.5 limit ("no edge") and the carry is dropped, so the page presses blind. This happened before v142
  too; it's next on the list.

# Time Out Timer v141: a carry the coin rules out a little later locks fresh instead of pressing blind (Nov 24)

- **Corrected tally (v139/v140 runs, the runner's loadout).** Earlier I reported 13/14 clean; the reports say otherwise.
  Clean T1-T4: 5eed0001, a1000001, a1000003, b2000003, c3000003, d4000002-06. One hit on T1-T3, revived by the Life Shroom,
  then the wave on T4: a1000002, b2000001, b2000002, c3000001, c3000004, d4000001. Failed: c3000002 (v139: hit on T4; v140:
  T1 hit, T2 pressed blind, T3 hit).
- **c3000002 on v140, T2.** The carried states matched at M+61 (CarryWeak passed), ClockFix moved the clock 3 frames by
  their vote, and the read stopped because the lock said "carried". A few coins later the coin ruled every state out, too
  late for a fresh lock, so T2 was pressed blind. v141 weighs the matched states again at the latest coin when it is more
  than FB14_CARRY_LATE = 24 frames past M+61. If none fits, it logs fb14CarryWeakLate, drops the carry, restores the clock
  from before ClockFix, and locks fresh. The check runs after ClockFix; my first placement ran before it, and ClockFix then
  moved the clock out from under it.
- **e2e on v141:** c3000002, b2000001, d4000003 and c3000001 4/4 clean (final build). On the first placement:
  b2000002 4/4 clean; c3000004 and d4000001 a T1 hit, then T2-T4 clean with the wave. fb14CarryWeakLate did not fire in these runs. On this re-run of c3000002, T1 missed and T2-T3 locked fresh
  (fb14CarryGone), so the new path is not yet exercised end to end.
- **Turn 1 hits (open).** The page's T1 pressed chance is about 0.65-0.70. On the hit seeds the aura is ambiguous on T1: the
  game's split ranks about 635 of 2160 by prior. Raising the kernel's alts cap to 4096 did not stop the T1 hit (d4000001).
  The Life Shroom covers one hit; every run with a T1 hit still cleared T4.
- Unit tests on v141: test_carry_guard, test_carry_page, test_fb14_chain, test_fb14_v87/v101/v102, test_console_v96/1112,
  test_v140 pass.

# Time Out Timer v140: a fresh lock keeps every coin history; the kernel lists its best aura splits (Nov 24)

- **End-to-end batch (the runner's loadout: 10 HP, 15 FP, Power Bounce, Super Jump Charge, Power Rush, Close Call, Super
  Lakilester; guard on; emulator renders through the page, presses on its beeps).** Phase 2 T1-T4 on v139: 5eed0001, a1000001-3,
  b2000001-3 all four turns cleared but b2000001's T4 (a harness fault: after a fresh relock the first-plan runner kept T1's
  clock origin and pressed blind; fb14_e2e.py now maps a plan through the latest fresh lock's origin). Re-run: 4/4 planned.
- **Where carries died (TRUTH trace).** On every seed whose carry held, T1's lock kept ~5 states that follow the game's RNG
  frame by frame; on b2000001 and b2000002 it kept none, and the carry died on T2 ("the coin rules every state out").
- **b2000001: the coin history before the Charge.** fbBackShines walks the coin back from the first coin after the rays,
  24 frames before a value < 70, 48 before one >= 70, and stopped where both fit (about one coin in five). The true fit's walk
  stopped on its first coin: no menu shines, the two the page saw counted ~700x each against it, and the coin cut it (1e-5 of
  the best of 4056). fbBackShinesAll follows both branches (an equal share each, up to FB14_BACK_BR = 8 histories); the lock
  and Phase 1's lock build one fit per history. Re-run: T1 keeps 5 true states (was 0). test_v140.
- **b2000002 (open): the lock never builds the true state.** A search over every lightning phase pair, next coin and lag from
  the true seed after the rays finds one state that follows the game 90 frames (lag 1, next coin frame 79, phases 53 / 113, aura
  10032000011120220010); its lightning phases are in none of the true-seed fits' patterns (those reach the true seed after the
  rays through another aura split), and its aura split scored -21 against a tolerance of 54 but was not listed. Part fixed:
  kernel.c fb1alts listed the first 600 splits its depth-first search met, not the 600 best; it keeps the best now (a full
  list's worst gives way, the bound rises to it) and returns them best first (lock search 7.3 s, was 6.5 s). The seed still
  cleared T1-T4 (fresh locks on T2 and T4).
- Diagnostics (the e2e only, window.__fb14seeds): fb14TruthLock logs the true fit's coin error and why it was cut
  (fb14TruthWhyOf), where fits on the true seed leave the game (div), the game's aura split against the listed ones (trueC,
  cRows), and with V105T's ph whether the true lightning phase is in a true-seed fit's pattern (v140ph).
- test_strip_geometry and test_v108 (4, fb1516 T2) fail the same on v139's build (not v140's); test_v131 passes alone (load).

# Time Out Timer v139: the coin's measured miss rate; wider windows over 1-frame picks (Nov 24)

- **Carries broke on missed coin shines.** The runner's 17:39 recording (400 s, Phase 1 into Phase 2) against its log (7a42652c):
  all 12 bar hides line up (clip = page time - 26.26 s); of 37 coin shines the page logged 30, every logged one real; the 7 missed
  are faint ~4-frame flashes (Phase 2's pictures come every 20-26 ms, as on v132's 20:36). The trackers took a miss as 2% likely
  (ZW_PMISS) and dropped a state after 3 coin errors (ZW_MAXERR): 2-3 misses over a 40-60 s carry dropped the true state, the
  "the coin rules every state out" of 17:15 (after the Jelly), 17:35 (before T4) and 17:45 (T2). The Final Bowser trackers
  (fb14Weigh, fbp1Weigh, fb2's T7 / T8 weigh) now use FB_PMISS 0.2 and FB_MAXERR 6. Replayed on six Phase 2 logs (rplog2.js:
  each turn's chance at the runner's own frame against Bowser's outcome): 17:45 T2 (hit) 0.50 -> 0.15 miss chance (its states
  survive: a plan on 1123 at 69% instead of the blind 1086), 17:35 T2 (miss) 0.52 -> 0.61, 20:36 T2 (miss) 0.79 -> 0.76, the rest
  the same. Still wrong either way: 17:20 T2 (sure hit, a miss) and 20:36 T3.
- **Wider windows** (the runner: "aim for wider windows in situations where it's a 1 frame"; 17:15 T4, 17:23 T4, 17:33 T7 were
  pressed within a frame of 1-frame plans): ppWiden moves a Final Bowser pick on a 1-frame window to the likeliest frame of a 2+
  frame window when its perfect-press chance is within PP_WIDE_TOL (5 points): T1-T4 (zwChoose), T6's Do Nothing, the T7 / T8
  Power Bounce, Phase 1's bounce. Logged widerWindow. test_v134 (9); test_fb2_v97's emulator frame accepted when widened from it.

# Time Out Timer v138: a Phase 1 retry reads its own Charge (Nov 23)

- **Console 17:28 ("it did not lock the charge on turn 1")**: a retry with the route still on Phase 1's Do Nothing step. fbp1ArmOk
  held the Charge reader there whenever FBP1.outcome was set, and that was the earlier attempt's: no trigger, no read; Lakilester's
  confirm then went to the earlier attempt's states (fbP1Confirm locked: true, F 2018). A Phase 1 read now counts as this
  attempt's for FBP1_STALE (60 s) after its lock (fbp1Fresh; Charge -> Power Bounce takes ~25 s): an older one neither holds the
  reader nor takes the confirm. test_v134 (8).
- The "no edge" texts said a blind 5 cap is about 32%; the model's is about 13% (rolls pass at 51%, then 26%).

# Time Out Timer v137: Phase 1 no longer throws after its Do Nothing; no stall over the Strategies box (Nov 23)

- **Console 17:09 ("no lock")**: the read locked (6000 states), then every picture threw in fbp1Advance ("reading 'aiF'"): the
  Do Nothing input cut 42000 states to 6000 and the budgeted advance resumed at a stale FBP1.pfI past the new list's end. It
  now remembers which list the position belongs to (FBP1.pfRef, as fb14Prefetch). test_v134 (7).
- **Console 17:10 ("fail")**: the Strategies box was up ~150 ms (Lakilester's Do Nothing 3.3 s after the burst) and a 233 ms page
  stall covered it: the confirm was never read, no plan. In all three logs a 170-320 ms stall sat at 2.2-3.3 s (the end of the
  Charge search's stage 1: the heaps merged, ~260k candidates built and sorted on the page's thread) and another at the lock
  (fb14Refine's two shifted maps, built in one go). Now stage 1's end yields between its parts (and every 25 ms while it builds
  the candidates), and the re-read's maps are built with chgMapsA: on the 17:07 / 17:10 captures the longest task went from
  137 / 315 ms to about 100 ms.
- Phase 1 note (17:07 "3 cap"): that live read built only 24 states from 6 fits (a replay of the same capture builds 7118), so
  its plan (450: 23%) was weak; replayed, the press frame 451 gives 4+ 36%, 5+ 3% (3 bounces happened); the window's best was
  380 (5+ 51%, 4+ 81%).

# Time Out Timer v136: the backup T7's HP read weighs nothing (Nov 23)

- The runner: a guarded Body Slam and a guarded Claw both leave Mario at 3, a guarded Fire Breath at 1 (he lives). v135's table
  (Body Slam 2 / guarded 3, Claw 1 / guarded 2) came from the damage in FB2B's comment (8 / 9), not from a measurement: after a
  guarded Claw it would have dropped the right states. fb2B7Watch still reads and logs the HP (fb2B7Hp), FB2_B7HP_ON = false
  until the backup T7 is measured in the emulator (the fix, next).

# Time Out Timer v135: no bolt read while the camera moves; the guard read on the backup T7; the guard on every attack checked (Nov 23)

- **The guard on T1-T3, all three attacks** (emulator, phase 2 T2 / T3 off route_build 1234abcd, Mario's HP logged every frame:
  10 -> 0 on the hit's frame): the Body Slam's guard window is the hit - 4 .. - 2 (A on 296-298 for the HP drop on 300; 299 too
  late) and it removes rand_int(2) x 2 and the 3 x 6 sparks (v134); an A on every frame of the Claw's window (289-295, HP on 295)
  and the Fire Breath's (279-288, HP on 288) changes no draw. So v134's model holds for all three: only the slam splits.
- **Where the guard decides a plan**: after a T1-T3 hit the next plan waits for the next Charge, whose exact seed matches only
  the right copy (guarded or not): no read needed. On the backup T7 the T8 Power Bounce is planned with no Charge between, and
  Mario lives: the HP number says it. **fb2B7Watch** reads the HP ones digit (320-space x 68..76, y 27..36, beside JR_TENS; 8 x 9
  white cells against templates from the 20:33 clip's HP countdown 10 -> 0, the closest two digits 13 cells apart) once the
  tens is blank and the digit has held 20 pictures: Body Slam 2 / guarded 3, Claw 1 / guarded 2, the wave 4; each carried
  state whose attack and guard give another number keeps 2% of its weight (log fb2B7Hp). HP 10 held 12 s after the confirm is
  Bowser's shield: v133's shield message hung off the HP watch, which is off on the backup leg, so it never came; it does now.
- **No bolt read while Bowser's turn moves the camera** (fbbolt_live.js fbbCamMoving). The bolt read projects with the menu's
  battle camera and its gate was the HUD bar, which stays up through Bowser's attack. The emulator (t6_render.py with gCameras[1]
  logged every frame, 15 T6 runs off route_build 1234abcd) has the camera off the menu's from his AI + 1 to the next menu, on a path
  that is the attack's own (4 Fire Breath dodges identical, 2 Body Slam dodges identical): back on AI + 188 (Fire Breath dodged),
  + 152 (Body Slam), + 144 (Claw), + 430 or later after a hit and the revive; the front-right bolt is off screen meanwhile, the sky
  bolts shift right by up to 0.4 of the half-width. The 20:36 log read sky bolts on T1 577 (inside the fire breath: AI 443), T3
  1606 / 1674 (the slam, the death) and the backup T7's 318, each weighing the states to their floor with the wrong camera. Now
  no read from each lever input's AI - 2 to + 192 (after a hit read that turn: to the next turn's Charge / Jelly), fb2 from the
  Do Nothing confirm + 13 - 2 to + 192 (backup T7: + 290); log boltReadDrop 'camera moving'. Replayed without any bolt read the
  20:36 T3 plan still gives the miss 85% (the slam hit 0.1%): not what lost T3.
- Not done: reading the bolts with the moving camera (the paths above are measured; the onset box and the scoring need them, and no
  console clip of a T6 dodge with a bolt checks it yet).
- Not done: "ナイス" itself is not read (it moves with the camera, beside the white damage star; the HP number settles the
  only case that needs it).

# Time Out Timer v134: no catch-up stalls; the T4 re-read survives a reset reader (Nov 23)

- **Lag** (console 20:36 T1-T2, log 63b2fac9: page stalls of 300-630 ms after the T1 lock and the T2 Charge's input). The
  states are stepped toward the horizon a few ms a picture (v110 fb14Prefetch), but a lock or a Charge input leaves them ~200
  frames behind (the lock lands 2-5 s after the burst; a held Charge stops them at M + 10), and the next plan / tick stepped
  them all at once: ~1 ms a frame for 12000 states (profiled on the log's T1 replay). Now a live plan or tick that finds them
  more than FB14_CATCH_F (24) frames behind leaves them to the prefetch at FB14_CATCH_MS (10 ms) a picture and plans once they
  are there, when that is more than FB14_CATCH_WORK (300000) frames x states (fb14Behind, fb14CatchUp / fb14CaughtUp in the log); after FB14_CATCH_MAX (700 ms) it steps them itself as before.
  The inputs (confirms) still step their states at once: they cannot wait.
- **The T4 read lost after a T3 death** (same log). What happened:
  1. T3's plan said 82% (98.7% on its states) and Bowser hit: his T3 attack was a Body Slam (claw is impossible after T2's
     claw: sinceClaw), Mario died, the Life Shroom revived him. The states were already off before the hit; not explained yet
     (the emulator's T3 Jelly + Do Nothing + slam death, fb2_route/t14_log.py on a rebuilt route, replays exactly through
     fbStep from the test frame, 479 frames, at 5 and 10 HP).
  2. T4's Charge read on the carried stream (3097 random numbers after T2's seed) matched 2156 held states, but the coin ruled
     all of them out (fb14CarryWeak); replayed, the matches are other histories (mostly T2's claw hitting), the true one
     (fire miss, claw miss, slam hit) is 13-22 numbers off. The shines the bar showed from T3's menu to T4's Charge sit on one
     24-frame lattice (1429, 1477, 1645, 1717, 1765, 1910): no lag frames between.
  3. **The bug**: the fresh re-read (fb14Refine: the placement, one frame early, then the whole fit list) threw on
     CHG.info.placementShift (the reader had been reset for the next Charge meanwhile), returned the light fits, and the lock
     found nothing: no T4 plan. Fixed (test_v134 replays the log's T4 capture with the reader reset: fresh lock, 10160 states).
  4. A T1-T3 hit (the revive) now sets FB14.hitT as a T4 hit does, so a fresh lock's menu coin skips the revive (v108).
- **The guard on Bowser's hit.** The clip (20:33, the same attempt) shows "ナイス" on T3's Body Slam (15, the death) and on T6's
  Claw: the runner guards. The model had only unguarded hits. Emulator (t14_log.py T3 with an A on the hit's frame - 3 .. - 1, the
  hit = the 11 sparks, test + 17): a guarded Body Slam draws no rand_int(2) x 2 (test + 22) and none of the three 6-spark bursts
  (+ 75 / 81 / 87): 20 numbers fewer (the replayed true history was 13-22 off); the revive is the same; claw and fire drew the same
  with the A on any frame tried. Now:
  - a T1-T3 Body Slam that hits splits there (fbStep S.kids, adopted in fb14Advance / fb14Prefetch: fb14SlamGuardSplit):
    FB14_SLAMGUARD (0.7) of the weight guarded (S.gd2 = 1); fixtures/t3_slam_guard.json, both runs 479 frames exact (test_v134);
  - the backup T7's Body Slam / Claw carry (fb2SetP) keeps a guarded copy (FB2B_GUARD 0.7) on Phase 1's guarded tables (only the
    10 sparks; the T8 menu on AI + 144 / 126): Phase 1's unguarded tables are exactly FB2B_HIT, so the same scripts.
  With the split the replayed true history draws T4's seed; the replay's coin still rules it out (its states' coin was off
  before T3 already: the replay has no weighing between inputs, so its cap kept other states than the live page's). The T3
  plan's own miss (82%, Bowser hit) stays unexplained.

# Time Out Timer v133: Phase 1 is battle 2303; the route reaches its bounce; reads after a clock fix; backup T7 (Nov 23)

- **The route stuck on Phase 1's Do Nothing** (console 20:20, log e284a73c + clip): the Phase 1 read locked 1.2 s after
  Lakilester's Do Nothing; the route stayed on the Charge step until the lock (its Mario screen was never seen closing), so the
  Strategies box was not watched and the route never reached the Power Bounce. Now the Charge burst moves the route to the Do
  Nothing step (fbp1Trigger, as fb14Trigger on phase 2 since v76), and its Strategies close counts from 2 frames (closeMinMs).
- **v132 modelled the wrong battle.** states/boss_2304_p1 was phase 2's battle (2304: Bowser 1 / 99, Star Rod enchanted); its
  HP was written to 99, so Mario died to every attack and the bounce did no damage. The clip showed otherwise: Fire Breath 9 through
  a guard (Mario left at 1 HP), the bounce hurting Bowser (6, 5, 4). Phase 1 is **battle 2303** (powerbounce/README.md):
  states/boss_2303_p1r_menu.st = 2303 started with the p1 state's gPlayerData (Bowser 99 / 99, no enchant). On it (p1g_log.py,
  28 logs, p1model.py 28 / 28 exact, fixtures/fbp1_logs.json, test_v132):
  - Bowser's AI on P + 12 (P = Lakilester's Do Nothing confirm). Mario survives every attack but an unguarded Fire Breath (10:
    the Life Shroom, phase 2's revive draws); the guard (an A on hit - 3 .. hit - 1) changes the draws for every attack: fire
    guarded none (menu AI + 160), claw guarded / slam guarded 10 sparks on the hit (menu + 126 / + 144), claw unguarded and slam
    unguarded as the backup T7's FB2B_HIT (menu + 279 / + 211). Every state splits guarded (70%) / not after the AI.
  - The Power Bounce hurts Bowser: hit n on D + 45 + 27n with phase 2's damage stars (first hit 6 with T1's Charge, 4 after the
    KO); continue rolls on D + 71 + 27n against Phase 1's thresholds: his power-bounce chance is 50 (blueprint byte 0x1E; phase
    2's 60 gives 120, 72, 43), so **100, 50, 25, 12**: 5+ bounces needs the 2nd roll <= 50 and the 3rd <= 25 (about 13% blind).
  - No Star Rod aura in 2303 (the aura address draws only the Charge's respawns): Phase 1's states are built with aura 0 (fbEnd48
    lands on the logged seed at M + 61).
  - **Not verified on console:** the 20:20 lock's states do not reproduce the console's guarded Fire Breath and shines (best 3 of 4
    shines within 2 frames, about what random states give). Phase 1's beep is untested; a recorded Phase 1 log + clip is needed.
- **"3 frames off" on T2** (console 20:29): the T2 plan and its beeps were made before T2's lock; the lock's clock fix 0.56 s before
  the press moved FB14.t0 by 2 frames, the beeps (in flight) stayed, the press read +3.03 against the old frame number and fed the
  press bias. Now the press is read against the frame the beeps marked on the new clock (fb14AimF; the log's errBeep).
- **Backup T7 "No Wave or Shield"** (the runner): Bowser's shield (the Star Rod recast) counts as a success in the plan (ok7); after it
  (no HP change on the backup T7) T8 has no modelled states, so no beep.

# Time Out Timer v132: Final Bowser Phase 1 is tracked to its T2 Power Bounce (Nov 22)

- **The runner:** "i can not do phase 1 because the bounce is still not tracked". Before v132 Phase 1's T1 Charge was read
  and shown only.
- **What the emulator shows** (fb2_route/p1g_log.py from states/boss_2304_p1_menu.st, Bowser's HP set to 99; p1model.py):
  Bowser is Star Rod enchanted from Phase 1's start (TurnCount 0, part flag 0x80000), so his T1 attack is boosted (Body
  Slam / Claw 16, Fire Breath 20; a guard takes 1: checked by Mario's HP raised after the AI) and Mario (10 max HP) dies
  to any of them, guarded or not; the Life Shroom revives him. His AI is on Lakilester's Do Nothing confirm P + 13
  (RandInt 80, maybe 60: no recover or Star Rod draws on T1). The hit is on AI + 57 / 64 / 69 (fire / claw / slam), the T2
  menu on the hit + 404. Every draw from the AI to the menu is fixed per attack, the same as phase 2's death and revive
  (fbStep's rvclaw / rvslam / rv205 / rvburst / sparkles), with no Cloud Nine dodge test; a guarded Body Slam has no
  rand_int(2) pair and no star bursts (a guarded Claw / Fire Breath draws as an unguarded one). The T2 Power Bounce does no
  damage (no stars: Bowser is enchanted) but its continue rolls run on D + 71 + 27n as phase 2's.
- **The page's model** (fb14_live.js fbStep 'p1hit', 'pbr'): test_v132 replays 12 emulator logs exactly (every 10th
  frame's seed from Bowser's AI through the revive, the menu and the rolls; all three attacks, a guarded slam).
- **On the page** (fbp1_live.js): three Phase 1 steps. T1 Charge (hand on Mario): its read takes phase 2's placement
  (fb14Refine, no joint fit) and its fits become states (fb14Lock's fresh path). T1 Do Nothing (Lakilester's Strategies
  screen): its close gives P (phase 2's Do Nothing shifts); a Body Slam state splits into guarded (70%) and not. T2 Power
  Bounce (hand on Bowser): on its target screen the plan beeps the target A with the best 5+ share (a 5 cap: Phase 2 T7
  then needs 6+), on Settings > Best chance as every plan; the press is read against it. The coin weighs the states all
  the way. After the press the route goes to Phase 2 T1's Charge step and holds 90 s (Phase 2 locks afresh).
- **Console check** (log 484e3220, 16:12, the Phase 1 Charge): 524 states from the lock, 3668 after a Do Nothing 10.6 s on,
  every one revived by the T2 menu, a plan in 0.7 s (5+ 70% with a perfect press on that run's states). The session's
  Phase 1 shines were not matched by any state at the page's clock (open: the menu shines before a Charge are not
  matched on phase 2's fresh locks of that log either).

# Time Out Timer v127: Final Bowser reads the stage lightning's zigzag (Nov 22)

- **What a bolt gives:** each sky bolt draws one rand_int(359) (u). Its 12 vertices come from u and its lifetime alone
  (checked against the emulator's RAM to 0.03 units on 900 renders), the battle camera in the menus is fixed (read from
  RAM), and the bright violet is the texture's core along the vertex path (fb2_route/bolt_shape/README.md). Scored
  against every u and lifetime, a bolt gives u mod 120 to about +-3 and the frame it was drawn: on 55 emulator bolts
  the page's reader (charge_live/fbbolt_core.js) read 54 within 3, the true value typically one of 3-15 of the 360.
- **On the page** (fbbolt_live.js): in a Final Bowser menu (the HUD up), a sky bolt's onset (new violet in the upper
  sky box, read at the capture's own resolution: on the runner's 1280x720 a bolt is ~3 px wide, lost on a 64 x 21 grid)
  starts a collection of 5 pictures, one per game frame, grabbed at 4x the 320-space and kept as any-violet 2x2 blocks,
  against a base picture from before. Each sky bolt is scored on its own corridor's violet only (Bowser's Star Rod
  colours cycle through violet). Sliced, ~0.8 s. Each state then gets the factor of its own bolt: the sky bolt its
  lightning phase draws on the reading's frames and the value its seed draws there, floor 0.1 (a misread never cuts):
  phase 1 the fb14 states (their last 4 bolt values kept as they step, S.b0-b3; a state not there yet run on a copy),
  phase 2 the T6 seeds (FB2.hyps, both lags) or the T7 states. Logged: boltOnset, boltRead (bolt, u mod 120, lifetime,
  cost, how much weight the states kept), boltReadDrop. The plan is made again unless its beeps are under 1.5 s away.
- test_v127: bolts drawn from the formula read within 2 (12 of 12, lifetime right); in the page one bolt leaves the
  true state ~0.9 of its weight while all but 1-2 of 59 others fall to ~0.1 (phase 1 and the T7 states); the runner's
  20:40 clip played as the camera: the page reads its bolt as sky bolt 4, u mod 120 = 19, as the offline study.
- Not yet: readings from before a fresh lock are not applied to its new states; the front-right circulating bolt (it
  reads well on the emulator) is not read; the old onset log (fb14Bolt) still uses the coarse grid.

# Time Out Timer v126: Charge reads fed by a frame worker; Final Bowser T2/T3 wait for a 90% frame (Nov 21)

- **Dropped pictures in Charge reads**: the Nov 21 Jr. Troopa reads lost 76-91% of their pictures (33 ms gaps) while the 30 s
  frame stats read 18 ms, and Final Bowser's 31-46%. The page has one thread: when it is still busy with a picture, the video
  callbacks skip the next frame. Now a worker (shared/capture.js) reads the camera's frames; while a Charge is armed or read it
  turns each one into the read's 640x480 luma raster and the trigger's coarse brightness on its own thread and closes the frame
  at once (frames held for the page made the camera drop frames: tried first). The page gets every raster in order (chgWkPic ->
  chgPic) stamped on the capture clock (bgPair: the track's stamps against the video callbacks' capture times, median V.bgAdj;
  0.2-0.4 ms in the test). During such a read the video callbacks do nothing and onFrame runs on the worker's pictures, every
  other one, skipping any over 40 ms old: an overloaded page otherwise ran the callbacks back to back and the worker's messages
  waited (2 pictures a second reached the read). Chrome 153 cannot hand the track itself to a worker (DataCloneError), so the
  frames are relayed through the page's thread on their way; a 60 ms stall still loses a few. The hidden-page fallback now gets
  whole pictures (copies) from the worker. No worker (or window.__noBgWorker): the old path. chargeMaps logs `wk` (the share of
  the read's pictures from the worker) and `cost` (what each picture cost the page while armed / reading, by part).
  test_v126 (a Jr. Troopa clip as the fake camera, the page made busy): rasters identical to the page's own grab (mean |dY| 0);
  with stalls 5% dropped vs 10%; overloaded (20 ms a picture) 19% vs 68%, and the worker read locks the clip's seed where the
  old path did not lock.
- **Final Bowser T2 and T3** may wait up to 3 s for a 90% frame, as T4 (the runner: the T2-T7 menus can wait; T1's Lakilester
  menu closes by itself, so not T1).
- **Notes from the Nov 21 logs and the game's code**: Bowser's fire looks different boosted (Star Rod: the large flame) and not
  (the small flame growing, fading by time); its colour is fixed and its jitter a lookup table, not the RNG. The T4 wave tests
  Mario with the same Cloud Nine roll (rand_int(100) < 50) as every attack, then Lakilester: 21 of 21 misses since v121 means
  the T4 plans land, not that the wave cannot hit.

# Time Out Timer v125: T6 / backup T7 narrow locks must agree with the full search; Final Bowser shines logged again (Nov 21)

- **Narrow locks with no runner-up**: the T6 Charge (and the backup T7's) is searched first on the seeds carried from T1-T5. When no
  candidate off the best one's stream survives the bound (all skipped), the lock was taken at a logged ratio of 1.8 - a floor, not a
  measured ratio. In the Nov 20-21 logs those 11 T6 "locks" gave 2 dodges (blind odds, ~30%), the 7 with a measured runner-up 4.
  Replayed, the full search over all seeds agreed with the narrow pick where the run went on to win (c4e50398) and found a different,
  ambiguous best (ratio ~1.05) on 13:23, 11:52 and 11:24. Now such a pick stands only if the full search's best is on its stream
  (`chargeNarrowCheck`: narrow / full seed, agree, scores); else the full search decides (usually no lock: "No lock on T6 ... Do Nothing
  now"). The backup T7's candidates (from the T6 lock by the gap rule) are not checked again (a full search there took 8 s in test_v120).
- **T6 froze the page** (console 13:37, a T6 lock on 2370 hypotheses): each T6 plan took 2.1 s (its own press time passed before it
  was out: "beepsNoFit", "target passed", then a later replan), and the confirm's states (60866) held the page 1.5 s, so the HP watch
  had no picture before the Close Call test and the hit (the Life Shroom) was never read ("fb2OutcomeUnread"). The plans and the
  plans now run on FB2_HMAX (400) hypotheses sampled by weight (fb2TopHyps); the confirm's states keep every hypothesis (a seed dropped
  there would be gone for T7) with each one's idle frames run once and stepped on (fb2SetP); the HP watch takes its reference pictures
  up to 2.1 s after the confirm (the test is on P + 68, 2.3 s). test_v108's fb1548 replay locks on 25 states (the full search, the
  narrow pick not confirmed).
- **Hallway route with T3's 5 cap** (the runner): "T4: Jump x2; Do Nothing", "T5: Jump x2".
- **Final Bowser shines** are logged again (v123 stopped logging them with the walk search; the FB trackers kept getting them), so a
  T7 "no state fits" can be checked against the coin.

# Time Out Timer v124: the key levers look further for a 90% window (Nov 21)

The runner: "we really just need a good jr bounce, time out on hallway, dodged final bowser wave on turn 4, and the high bounce on
final bowser ... we need better numbers, like 90% or above". Today's logs, the plans on those levers (realistic / perfect press):
Jr. Troopa's Power Bounce 78-96% / 98-100% (1-3 frame windows), Time Out 64-94% / 95-100% (mostly 1-frame windows), Final Bowser
T4 54-95% / 61-100% (the wave missed Mario on all 13 attempts), the T7 / T8 bounce 27-69% / 42-74% (13-1000 states). On the first two the
seed is known (perfect press ~100%): the press spread on a 1-frame window is what costs. On Time Out and Jr. Troopa's Power Bounce a
plan under KEY_AIM (90%) with the press spread now looks KEY_LATER_S (3 s) past the base window for the first frame that reaches 90%
(else one KEY_GAIN, 10 points, likelier), logged `keyLater`. Over 40 Time Out seeds (test_v124): 35 plans were already 90%+, the
other 5 moved from 75% to 100% for 1.2-2.4 s more wait. test_zw_wait (its own replan clock) runs without it (window.__noKeyLater).

**Hallway T3 aims at 5+** (the runner: "we should probably change the hallway bounce to 5+ only, but 4 is still technically fine"): the
step (route text "T3: Bounce x5; Spiny Flip", aim5) picks its frame on the 5+ map (as Jr. Troopa's partnerless T7 does on the 6),
the plan's p stays the 4+ chance, and the 3 s look-ahead (hwpb4 in KEY_LATER_S) looks for a 5+ frame at 90% (log 11:20: 4+ 100% on
a 17-frame window, 5+ 87% on 1 frame). test_v117's replays run without the look-ahead (they check the frame live planned on).

**Frame timing** (the runner: "can the software more accurately keep track of which frame we're on?"): the pictures are timed by
requestVideoFrameCallback's captureTime (else expectedDisplayTime) when the page is visible; behind OBS they come from the track
(MediaStreamTrackProcessor) and were stamped when the page got to them, after any wait in the queue. Those now use the frame's own
timestamp, mapped onto performance.now() by the smallest arrival delay seen (bgFrameTime). Every 30 s the log gets `frameStats`: how
many pictures came from each source, the mean and spread of the gaps between them, and how many gaps are off the 16.7 / 33.4 ms grid.

**Final Bowser outcomes against the plans** (every plan with an outcome in the Nov 20-21 logs): T1 skip 11 of 17 against 11.3
expected, T2 12 / 16 against 11.0, T3 9 / 12 against 7.9 (honest); T4 17 / 17 against 13.0 (the wave missed Mario even on 52% plans
and on presses 1.2-2.4 frames off: the turn is more forgiving than the model of it); T6 5 / 16 against 9.5 (most T6 hits came with
presses 0.5-2 frames late, before v123's correction; on v123 the T6 presses average +0.2). **T4, T6 and the backup T7 look further**:
a Do Nothing plan under KEY_AIM looks 3 s more for a 90% frame (else 10 points more): fb2PlanP (FB2_KEY_S, the rows simulated over
the longer reach) and T4's zwChoose (prof.key, FB14_KEY_S, its share computed that far), logged `keyLater`.

**The % box and the page clock** (the runner: "a % for the ideal aim frame and the frame that i actually hit ... in a box near the top
... on the right of" the lock badge; "is being able to see the time on the stream helpful?"): right of the LOCKED badge a large box shows
the beeped plan's chance, and after a press the chance of the frame hit (green / red) with the aimed frame's under it (pctBoxShow; the
press table's one Chance row is now "Aimed" / "You hit" where the plan's per-frame chances are known); beside it the page clock in
seconds (the saved log's t / 1000, 10 Hz, off the strip's animation frames), so a clip lines up with the log.

**T6 no lock** (console 11:38: no carried state was left at the Peach Beam, the full T6 search found nothing, and the headline stayed
"WAIT: reading the seed" for 18 s): a finished no-lock on T6 / the backup T7 now says "No lock on T6 ... Do Nothing now, no beep is
coming"; the empty carry is logged (fb14T6None).

**The final bounce's press readout** (console 11:27, the T7 Power Bounce read -2.78 frames, "works ✗"): v123 read it on the FB2 clock
(fb2Pic, as the Do Nothing), whose frame k picture is 3 frames from where fb2PressT puts the press; it is read now as Time Out's target
screen is (the plan's tLast, the B screen's vanish), -1.6 on that press.

**Jr. Troopa's Close Call reads, looked at and not changed**: today's 1-frame Do Nothing Close Calls read -1.05 / -0.47 / -0.45 / -0.39
dodged and -0.10 / -0.06 / +0.12 / +0.58 were hit (three dead on the planned frame; one +0.09 dodged the night before), as if the
Strategies box's read were ~0.6 frame late. Moving those reads 0.6 frame later broke test_v117's j1729 replay (the clip's 5 bounces:
the T7 6 planned as confident again, p4 0.88), so the reads are left as they are until a fit over the replays settles it.

**T4: Lakilester's block** (the runner: "the wave would not be 'blocked' but it would miss mario, meanwhile blocked by laki, which
does matter for the purpose of tracking the 'do nothing' turns"). The T4 beep is the dodge test (P + 85: the wave misses Mario);
Lakilester blocks it with a single A on P + 86..88 (V87_RECOVERY.md (2), guard_scan.py), which keeps him up for T6's Do Nothing and
puts the draws on the blocked branch the model carries from P + 89. After T4's Do Nothing confirm the page now beeps that A: three
beeps, the last on P + 87 (FB14_BLOCK), timed from the confirm as the lever beeps are (fb14BlockBeeps; the series is made 150 ms
before its first beep, so a plan's cancel on T5's step does not stop it). Not on the backup T7: a guard on a Body Slam / Claw
may change the draws the T8 bounce is carried on (not measured).

# Time Out Timer v123: the learned press correction trusts a steady offset (Nov 21)

- The runner's saved press records (log 08:50, `more.levers`, 8 presses each): Duplighosts -1.57 frames (sd 0.94), Final Bowser Do
  Nothing +1.27 (0.73), its skip +1.58 (1.13), Jr. Troopa -0.68 (0.75), Hallway +0.40 (0.76). The correction was n / (n + 4) of the
  mean (2/3 at 8 presses), which left a third of a steady offset in every press (console 21:01: Duplighosts 1.56 frames early on a
  +0.98 correction). From 6 presses the shrink is now the mean's own uncertainty, 1 - var / (n m^2), never under n / (n + 4), still
  capped at 1.5: Duplighosts +1.05 -> +1.50, Final Bowser -0.85 -> -1.22, its skip -1.06 -> -1.48, Jr. Troopa +0.45 -> +0.58,
  Hallway unchanged (-0.27: small and noisy). The records are presses against the beeps, so the correction does not feed back on itself.
- Duplighosts 08:42 / 08:44 (Mario 16.5 px right of his usual place in the Charge pictures, also on 18:55 and an older run): 08:44
  copied (the route went on to Jr. Troopa), so the position does not break the read; 08:42's perfect press with no copy came with a
  game crash.
- **Backup T8** (console 09:05, "still no lock for the t8 bounce backup"): the backup T7's outcome is not read (no HP watch), so
  the wave / Star Rod share (1 - pLucky, 0.79 there) stayed in the doubt (0.96) and T8 said "No edge" for 13 s. The T8 Power
  Bounce is only the route after a Body Slam / Claw, so v123 first planned T8 on that branch (fb2T8Assume). Withdrawn: on the
  09:26 clip (Bowser's Claw, Mario 1 HP) the T8 plan was 69% at doubt 0.31 on 13 states that all gave 5 bounces on the pressed
  frame (read ~0.4 frame early, inside the 3-frame window), and the bounce stopped at 4 (18, 17, 16, 15): that doubt was the only
  thing between a wrong T8 state set and a ~100% beep. On 09:09 the coins confirmed the branch by themselves (doubt 0.05).
- **The final Power Bounce's press** (console 09:09, "it not showing anything at the end distracted me"): the main T7 / backup T8
  press gets the last-press readout (fb2PbPress: the frame on the FB2 clock against the beeped window).
- **Final Bowser T1 -> T2** (the runner: "on turn 2 the software really takes its time changing from turn 1 to turn 2"; 09:05:
  15 s from the T1 hit to the step): the route moves to T2 at the T1 hit read, or once 10 HP has held through Bowser's turn
  (16 s after Cloud Nine), not at T2's Charge burst (fb14EarlyT2); a burst 60 s after T1's Charge is still a new attempt.
- **Lag** (the runner: "the software still lags a good amount"): every main-thread task over 150 ms is logged (`longTask`, with the
  step and the event before it), so the next logs show where. The "no state fits" T7 line is logged when the doubt moves (09:05: 314
  lines in 5 s).
- **Lag on the last turns** (the runner: "on the last few turns"; 09:05 / 09:09): the walk's shine search (wide and torch-room
  carries, chain searches) ran on Final Bowser's coin on the main thread; Final Bowser's coin goes to its own trackers only now.
- **Final Bowser T1 no lock** (09:14): a 7.3 s stream search failed, the attempt took 9.3 s and the re-read was judged too slow
  for the 13.5 s limit; a re-read runs no stream search, so its time estimate leaves the stream out (replayed: the first re-read
  locks).
- **T7 Power Bounce colours** (09:16: "the timer page did not show any colors" on a 42% plan): no frame reached 50%, so none was
  coloured; the best frames are coloured now (80% of the best, at most 50%) and dimmed by their chance.
- **Display on the last turns** (clip + log 09:30-09:32, a win; "the display was a bit weird"): under the backup T7's countdown
  ("2.1 s to press") the strip was empty and said "Nothing to time on this step: just play it" (the T7 / T8 steps have no
  rolls of their own, and the 34% Do Nothing plan had no frame at 50%); the T8 countdown said the same. The status line
  and the note now follow the FB2 plan, and the Do Nothing strip colours its best frames (as T7's), so an on-time press on the
  aimed frame no longer reads "on time ✗".
- **Main T7 goal from Phase 1** (the runner: "if we get a 5 cap in phase 1, we need a 6 cap in phase 2, if we get a 3/4 cap in
  phase 1, we need a 7 cap"; Bowser 99 HP: 99 - (6+5+4+3+2) - (15+14+13+12+11+10) = 4, then a Bomb; 99 - (6+5+4) - (15+...+9) = 0):
  the route row's "P1 bounce" (5 cap: need 6+, the default / 3-4 cap: need 7, Settings key fbp1cap) sets the T7 plan's goal, its
  edge and the T6 popup's tie-break (FB2_GOAL7). The clip 09:39 run: on the beeped frame 6+ was 40% with normal timing, 7+ 27%.
  The bounce simulation's kill at 80 HP falls on the 7th bounce for every Phase 2 HP these give (79 / 81 / 84).
- test_v123.js; test_console_v96 / test_fb14_v86 pin the new lever rule.

# Time Out Timer v122: the backup T7 beeps against its blind odds; lever records in the saved log; boots change keeps the fight (Nov 20)

- **Backup T7 edge** (console 21:08): the backup T7 Charge locked through the v120 narrow search (141 candidates, 0.36 s), but the
  plan was "no edge" at 28% with a perfect press: the edge rule was zwedge (40%) for every Do Nothing plan, while the backup's blind
  odds are ~8% (README v114: 5 of 90 emulator frames). The runner pressed blind (9%: the wave). `fb2Edge(blind)` = min(zwedge,
  max(blind + 0.15, 2 x blind)): 23% for the backup T7; the main T6 (30% blind) keeps 40%. The realistic chance must beat blind too.
- **Star Rod on T7** (the runner: "bowser also cant shield on turn 7 during the backup"): `final_bowser_2.c` EVS_TakeTurn_Inner
  draws RandInt(100) against 0 / 0 / 15 / 75 for TurnsSinceStarBeam 1 / 2 / 3 / 4+ (the Peach Beam on T5 sets it to 0; Bowser's
  T5 / T6 / T7 turns are 1 / 2 / 3), and the T7 emulator sweep cast it in 13 of 90 runs. Kept as measured until a console run
  shows otherwise.
- **Main T7 Power Bounce froze the page** (console 21:12, "it still didnt lock the bounce turn"; console 19:14 too): after the
  T6 dodge the T7 plan had 8454 states and re-ran each one's idle frames from the T7 menu and ~70 Power Bounce simulations on
  every replan (old page: 2.4 s per replan at 2000 states, ~10 s at 8454). The page froze, the capture restarted twice
  ("no new picture for 7 s"), and the coins that narrow the states were never seen, so the doubt went to 1. Now: each state's
  idle run is kept and stepped on (fb2Prune), its Power Bounce window is computed once 60 frames ahead (fb2PBRow, the same
  numbers as before: bench at 1000 states identical), the heaviest 1500 states are planned on (the rest count as no 7), and the
  windows are worked out 120 ms per replan ("working out the bounces ... %"): 3000 states, the longest replan 161 ms, then
  10-60 ms per replan.
- **Main T6 edge unchanged**: `fb2Edge` is relative only under 15% blind (the backup T7); the main T6 keeps Best chance.
- **Saved log**: `more.levers` holds every lever's press record (console 21:01: Duplighosts 1.56 frames early with a +0.98
  correction; the records were only in the browser).
- **Boots change** (test_nb_route): the fight was read after the menu had switched routes (Ultra index 11 is Hallway T3 since
  v121's extra step), so Final Bowser went to Hallway T1. The fight on screen is kept at applyProfile (`fightName`).
- test_v122.js.

# Time Out Timer v121: Hallway T3 Power Bounce 4+ (aims at 5+) after Time Out; no warps between fights; no blind presses; press reading weighed at frame edges (Nov 20)

## 1. Hallway T3 Power Bounce (pmrng_core.js hw_to / hw_spiny2 / hwpb4 / hwpb5; hw_ub_cc/t3pb_log.py; fixtures/hw_t3pb.json)
The runner: "if we're gonna end jr troopa with 3hp, 7 fp, i need you to give a turn 3 4/5 bounce on hallway, right after time
out. this is so we dont have to eat a maple after jr troopa". JP emulator, the current route with the runner's loadout (Ultra
Boots, Lakilester Super, Power Bounce, S.Jump Charge 0x10C, Power Rush 0x10D, Close Call; state boss_2302_lrun_menu.st), 12 runs
(4 seeds, 3 Power Bounce delays, different Time Out frames):
- **Time Out's turn** (frame 0 = its target-screen confirm): its effects +24 / +73 / +112 and roll +386 (as the timeout profile),
  then Bowser's STOP sparkles +402..+439 after the frame's coin. Each sparkle colour is three draws whose ranges follow their
  values: a = rand(127), b = rand(127 - a), c = rand(127 - a - b) (rand_int(0) returns 0 and does not step). Same in all 12 runs.
- **T2 Spiny Flip** with Bowser STOPped: T1's hw_spiny without Bowser's AI (the sparkles on +39..+119 every 20, the impact's
  8 x rand(359)); the impact frame follows the throw (the page's 33 impact frames, as T1).
- **T3 Power Bounce**: hits 7, 6, 5, 4, 3, 2 (3 + 3 + 2 - 1, one less per bounce); each hit's rand(359)s on +48, +75, +102, ...
  (10 for 5+ damage, 8 for 3-4, 6 for 2); cap rolls rand_int(100) on +74, +101, +128, +155, +182 at <= 130, 84, 54, 35, 23
  (hits = 2 + passes). **4+ hits = the +101 roll passes (blind 84%), 5+ = the +128 one too (blind 46%).**
- The core carried the seed from Time Out's confirm to the Power Bounce confirm exactly in **12 / 12** runs; the 4+ / 5+ tables
  gave the hits of **9 / 9** Power Bounces (one seed's script did not start its Power Bounce).
- Page: the route's T2 has the Spiny Flip step (hw_spiny2, read as T1's), T3 "Bounce x4/5" beeps hwpb4 on the Power Bounce
  target screen (hand on Bowser), aiming at 5+ with 4+ on both sides. Time Out's confirm feeds hw_to; st.hwTO keeps the long
  hides of T2 / T3 from reading as a retry. Keep the C-up bar up in the T2 and T3 menus: their shines narrow the states.
- Damage check for the runner's plan: T3 4 hits = 22 (7+6+5+4) with the Spiny Flips and two Jumps still kills by T5.

## 2. Never warp between fights (hwRetry)
Console 19:04: Final Bowser T1's 10 s hide stepped the route back to Hallway T1 (the st.hwLeft clause: fewer than 3 hides since
the route left the Hallway). The runner: "it should NEVER warp to anything it isnt local to in the moment". Only a Hallway step
steps back now.

## 3. No blind presses (Time Out)
The runner: "the goal is to avoid any blind presses and raise the chances of winning as high as we can while also being fast".
v120's too-soon rule made Time Out a blind press (31%) whenever an earlier frame beat the reachable one; now the reachable plan
beeps unless it is no better than blind (ZW_SOON_BLIND 0.31). The 18:58 / 19:00 / 19:02 logs' "no edge, then a beep 0.5 s
later" cannot happen either (st.tooSoon holds for the screen).

## 4. The press table
- A press near a frame edge is weighed over both frames (PRESS_READ_SD 0.3 frame): console 19:14 Final Bowser T3 647.54 and
  T4 1067.91 were "0%" (the rounded frames) and Bowser missed both.
- The Final Bowser lever's table finds its press record by time (its two labels differ): T1 showed "works 100%" on a 66% plan.
- 19:14's T7 Power Bounce: no edge (7+ for 11% of ~20000 states at best) after a 20 s capture freeze (captureLoopRestart).

## 5. Jr. Troopa's early-plan floor
The runner pressed early on a 6-frame 5+ run the plans skipped ("i pressed early because there was a huge 6 frame + purple
window"): the floor had the beeps' 1.5 s lead in it on top of the menu gap. Now menu gap + 30 frames (JR_FLOOR_PAD).

# Time Out Timer v120: no beeps when the best frame comes too soon for them; the last-press table cut to what matters; T5 "Peach Beam; Do Nothing" (Nov 19)

## 1. Too soon for the beeps (zwPlan, `ZW_SOON_GAIN` 0.05)
Console log 18:32 (Hallway Time Out): the plan came 1.0 s after the shine that narrowed the states, 1.44 s before its press.
The Lead (1.5 s) left no room for 3 beeps before a better window 0.27 s earlier, so v119 beeped a 1-frame frame at 48% (the
runner pressed 1.27 late, failed). The runner: "if there's not enough time for the 3 beeps to fit, i'd better just press it when
i see it then. it's faster that way." zwPlan now also scores the frames from now up to the earliest beepable one; when the best
of them beats the reachable plan by 5 points or more it says *no edge: the best frame comes too soon for 3 beeps* and beeps
nothing. Replay of the 18:32 log: the too-soon frame 57%, the reachable one 43%: no beeps. Time Out only (blind 31%): on
Jr. Troopa's levers the blind odds are high and a better too-soon frame is common (the j1729 T7 replay would have lost a 75%
plan to a 67.5% blind press).
Why the strip showed a "3" there: the strip's window outside the planned frames is the most likely state's; across the
13 tracked states that frame worked for fewer. 18:31's plan (frame 488, 75% with the press spread) had no 3-frame window in
reach under the states: 488 worked for 99.7% of them (replayed).

## 2. The last-press table (pressTable)
"Last press · 1 frame late" (no label, no frame number), green ✓ when the frame hit works, red ✗ when it fails, never "?".
A gridded table with Window and Chance only (Frame and Expected dropped: the badge says whether it worked, the Chance row
the odds); rows with nothing known are left out. The strip line after a press: "works ✓ (works 60% · fails 40%)".

## 3. The backup T7 Charge from the T6 seed (fb2_live.js `fb2T7Cands`)
Console log 18:47: the backup T7 Charge locked 6.7 s after its rays (then no edge, 19%). Its narrow search used the T6
candidates (the Peach Beam carry, FB14.t6), which held no T7 seed; the full search at the pictures' frame failed, the shift
assist found it a frame earlier. The T7 seed was 1344 steps after T6's lock in 21.67 s: 56.9 x 21.67 + 111, the v119 gap rule.
The two earlier console T6 -> T7 pairs fit too (Nov 17: 1329 steps / 21.29 s, +117; 1345 / 21.90 s, +99). The T6 lock's seed
and trigger are now kept (FB2_T6) and the backup T7 searches 56.9 x sec + 40..180 (141 seeds) first. Replays: all three lock
by the narrow search in 0.3-0.5 s of search. T4 -> T6 does not follow the rule (the Peach Beam: 11670 steps in 36.1 s).

## 3. Console log 18:39 (Final Bowser, v119)
T1 fresh lock at doubt 43%, a 62% 1-frame plan, pressed 1.8 late (failing frame); T2 carried, 55% 1-frame, on time, Bowser hit
(the 45%): the carry gone, no T3 plan. **T4 locked by the gap history** (v119's first console lock: 2773 steps in 37.4 s, offset
647, the 634-676 family; d=-1 at 1.82x), an 82% 4-frame plan, on time, worked. T6 1 frame late on a working frame.

# Time Out Timer v119: the Final Bowser gap history; between two Charges the RNG runs 56.9 steps a second plus a fixed amount (Nov 19)

The runner asked whether the page could keep a database of earlier observations instead of relying on the live read alone.
A seed cannot carry from one run to the next: the RNG advances every frame, so a run a few frames different is on another
seed. What carries is the **gap** between two Charges of one attempt.

## 1. The gaps (console logs Nov 9-15, 81 Final Bowser Charge pairs on one stream, trigger to trigger)
- Steps = 56.9 x seconds + an offset (`FBH_RATE`: the stage's one draw a frame). Of the 81: 33 have offset 98..138, 30 have
  634..676 (the two kinds of Bowser turn between the Charges), 3 have 1153..1174, the rest are single ones (long gaps with
  deaths and retries, 2131..11545). The capture times (the reads' `wall`) give the same families: 115..138 and 635..656.
- So for a Charge `sec` seconds after the kept lock's trigger, almost every true gap lies within 40 steps of
  56.9 x sec + a known offset: a few hundred seeds, where the wide window (v89) has 8500.

## 2. The history (`fbHistCands`, `fbHistAdd`; fb14_live.js)
- `FBH_BUILT` holds the 81 gaps ([steps, seconds], numbers only). Each new gap this browser proves (a fresh or carried lock
  after a kept one, or a window lock that also clears the full lock ratio CHG_RATIO) is added to localStorage `tot-fbgaps`
  (newest `FBH_KEEP` 300), logged `fbHistAdd`, and carried in the session log (`more.fbGaps`). A lock made on the history's
  window alone never adds a gap: it would teach itself.
- The window: every offset of gaps up to `FBH_MAXS` (150 s) and 1.5x this one's seconds, at 56.9 x sec, `FBH_PAD` (40) steps
  either side, merged; at most `FBH_MAXC` (1200) seeds, the ranges with the most gaps behind them first.
- `streamTry` (charge_live.js) searches it before the wide window, for a kept lock and for a weak stream (v118). **Every seed
  there is fully scored** (`m2`); the wide window ranks its 8500 by their initial rays, which are the faint part of a Charge
  (v89 / v118), and scores 300. It locks on FBS_MIN (3000) and its own ratio: `FBH_RATIO` 1.5 for a kept lock, CHG_RATIO 1.8
  for a weak one. If it does not lock, the wide window and the full search run as before.
- **The same-stream check.** With every seed scored, one a few steps from the true seed (it shares B's rays and every
  respawn) can score best: on the first replay 3 of 42 history locks were 9, 44 and 52 steps off (a wrong plan). A history lock
  now stands only when its seed's initial-ray score is the best of the 64 seeds either side; otherwise the try is dropped
  (logged `near`) and the wide window runs. After the check: 0 off. The pictures one frame early are tried on the history's
  window only after a miss that scored FBS_MIN (the one shifted history lock of the replays had 4405 / 1.47x as placed).

## 3. Replays (the kept reads of the Nov 9-18 logs, 59 Charges with a known seed after a kept lock, each gap left out of the history)
- Wide window alone: 40 locked, all right. History first: 38 history locks, **all right**; with the wide window after it the
  right seed 42 times (+2: two Charges the wide window misses). Wrong windows (a random kept seed, the same pictures and
  history): **0 locks** of 59 (best wrong ratio 1.38, best wrong score 2185, under FBS_MIN).
- The misses are long gaps (73-267 s, deaths and retries): their offsets are new, so the history has nothing near them yet.
  Each one the page proves from now on is learned.
- A faint Charge (the same 59 replays with the 10 pictures after the trigger dropped, the initial rays): wide window alone 37
  right; history first 39 right (36 of them on the history's window, all right); wrong windows 0 locks. Both runs keep 3
  wide-window locks 7-24 steps off the true seed (same stream) after the drop: the wide window's own weakness, not changed
  here (the same-stream check runs on the history's window only). Dropping pictures also moves the trigger's placement, so
  these may not happen on console; not seen on the 59 as read.
- Time: the history's window (426 seeds, T4 of 6b0ea0f2) takes 2.2 s, as long as the wide window; a miss costs that once.
- Not done: Jr. Troopa, Hallway Bowser and the Phase 2 (fb2) Charges are carried by their own state models, not by a
  window; the history is Final Bowser Phase 1 / practice T1-T4 only.

# Time Out Timer v118: Final Bowser T2 locks on the window after T1's no-lock best (a weak stream); the 17:35 practice's T1 / T2 / T4 seeds found on one stream; why Mario stands 17 px right at some T1s (Nov 19)

From the runner's console log 6b0ea0f2 (page v116, 2026-11-18 17:35, Phase 2 practice from a save, no Phase 1) and its clip
17-34-20 (75.9 s, game in crop 960:540:320:0). Numbers only in the repository; the kept reads are read from the uploads folder by
test_v118 and never copied.

## 1. The seeds of this attempt (one RNG stream)
- Live: T1 no-lock (3 placements, best ratios 1.31 / 1.05 / 1.5), T2 no-lock (1.0 / 1.06 / 1.01), T3 hit, T4 locked 3ecf87c7
  (2.19, prior doubt 0.49). T4's kept read replays to a no-lock on v114 and v116 (the kept pictures are WebP q 0.1, not the live
  ones; the live read's s1 / scores differ from the replay's).
- Every seed 0..12000 steps before T4's 3ecf87c7 scored over T2's kept pictures (fb1score, the read's own placement): **92e644c9,
  2818 steps back, 5949; the best other 2378 (2.50x)**. Every seed 0..12000 before 92e644c9 over T1's: **380824d5, 1212 steps back,
  4305; the best other 2726 (1.58x)**. 380824d5 is also the seed T1's own full search (all 2^32) had best on its third placement
  live (3313, 1.5x). Two reads picking seeds 1212 steps apart on one stream out of 2^32 (and T2 -> T4 2818 on it) is the proof:
  T1 = 380824d5, T2 = 92e644c9, T4 = 3ecf87c7 (the live lock was right).
- Why they did not stand out: **stage 1 dropped them**. The true seeds' initial rays (A's / B's, frames 0..21) were faint: T2 A 414
  / B 263 under the stage-1 K-th 518 / 567 (both effects: never sent to stage 2, so its full score 5949 was never computed; the
  live best was noise at 1.0x); T1 A 355 / B 339 under 403 / 378 on the first placement. Earlier locks had the true A or B over
  the K-th (484e3220 T4 A 472 / B 615, 935fe013 T4 703 / 647, d582b905 T1 687 / 396). On the pictures one frame later (shift -1)
  T2's seed scores 7245 (A 466 / B 297) and T1's 5000: of 47 logged Final Bowser placements (`fb14Placement`) since v89, 29 scored
  best one frame later, as these two. The live -1 re-read (wide stage 1) still had B under its K-th and the joint rank outside
  the 1000 sent on.
- Not the capture: T1 / T2 had 1-3% dropped pictures (T4, which locked, 26%), Mario was read on both, the burst levels follow the
  profile frame for frame. One oddity in T1: two new pictures 17 ms apart at the trigger (the same level, 91.7) and the next game
  frame's capture flagged as a repeat; the placement put the trigger on frame 4 (frame 3 empty). Not changed: the -1 / +1
  re-reads cover it, and T1's best placement was the third.

## 2. The fix: the weak stream (`fbWeakNote`, `chgSolve`)
- A Final Bowser (fb1) read that ends with no lock keeps its best placement's seed (by ratio, from FBW_RATIO 1.3 and CHG_MIN) as a
  weak stream (`FB14.weak`, logged `fbWeakNote`). The next Charge with no kept lock and no carried states searches that seed's
  window first (FBS_LO..fbStreamHi, as placed, then one frame earlier: the v89 window search), and locks there only on FBS_MIN and
  the **full lock ratio CHG_RATIO 1.8** (a strong window needs 1.5). A lock there (`fbWeakProven`) proves the no-lock's best as
  well (two reads on one stream) and becomes the stream for the next Charge; any lock or a new attempt clears the weak one. If the
  window does not lock, the full search runs as before (the window costs 2-4 s).
- This log: T1 replayed ends with 380824d5 kept (1.48x, its third placement); **T2 on that window locks 92e644c9, 5949 / 2.57x,
  1212 steps** (live it would come ~3.5 s after the rays, before T2's Do Nothing); T4 on T2's window locks **3ecf87c7, 6579 /
  3.02x, 2818 steps** (the live seed; its plain replay is a no-lock). T1 itself still has no lock live: nothing before it to
  search (a practice from a save: no Phase 1, no earlier lock).
- Wrong windows (the false-lock check): every kept fb1 read in the uploads (95 reads, v86-v116) searched on 2 random weak
  windows each, as placed and one frame earlier: **380 window searches, 0 locks, best ratio 1.28** (a weak lock needs 1.8, a
  strong one 1.5). test_v118 3: six more over this log's T2 / T4, best 1.1.
- Every no-lock in the uploads whose best placement read 1.3+ had the true seed as that best: 6b0ea0f2 T1 380824d5 (1.5x; its
  first placement's 1ef97264, 1.31x, is 33 steps before it: the same answer a few draws off), 8cc2055f T1 ec60ec34 (1.78x),
  39b88e3a T1 1c403dbf (1.76x) (both stream-proven in v116). Their next Charges on the weak window: 39b88e3a T2 cb89ffbc 5353 /
  2.82x (2465 steps; live and plain replay lock the same seed, 2.22x), 8cc2055f T4 6debf768 6661 / 3.31x (6252 steps; the live
  seed). The other no-locks' bests read 1.01-1.07 (b75b56e2 T1, 4bc65351 T2, 9c35f7c3 T1, 484e3220 T1, 6b0ea0f2 T2): nothing is
  kept, nothing changes.
- Kept reads (stored with each read from now on): `cap.stream` / `cap.weak`, the window searched first (replay with
  `chgReplay(cap, { stream })` / `{ weak }`).

## 3. Mario 17 px right at some T1s (the runner's question)
- The clips: the battle's **entry animation** decides it. In 17-34-20 (this log) Mario **hops in** from the upper left over
  Lakilester and lands to the right of his home spot; in 15-59-28 (log 935fe013, Mario 0.2 px) and at Phase 2 of 16-06-01 (log
  484e3220, after the Star Spirits cutscene, 0.3 px) he **runs in** to his home spot. Phase 1 of 16-06-01 is a hop too (Mario
  16.7-17.1 px). The game leaves him where he landed until his first move: T2 / T4 of the same fights read 0.3 / -2.4 px.
  **Corrected in v303:** which entry a battle gets is not the runner's doing and not "the field start of Phase 1": every battle starts
  with Mario's entry roll, RandInt(100) in EVS_MarioEnterStage (> 50 he runs in, 21-50 he hops in, <= 20 he runs in and trips, gets up
  and dusts himself off). The hop leaves him +5.56 world units right of home (the 17 px here) until his first move (emulator: battle
  actor x -89.44 against home -95). The roll draws on the frame 43 before the menu and changes no later draw. See v303.
- It is not what costs the T1 read: the page centres the rays 0.35 world units per px of Mario's shift (6.0 here), and the true
  seed's score over T1 peaks there (dxWorld 5 / 5.5 / **6** / 6.5 / 7: 1791 / 3230 / **4306** / 3933 / 2460). 17-px T1 reads
  locked on 8 of the 10 earlier logs with it; 0-px T1s no-locked too (484e3220, 39b88e3a). The centre is sharp (half a unit off
  costs a quarter), so a landing that varied would hurt, but on every 17-px read so far it measured 17.0-17.2 px.

## Replays (every kept fb1 read in the uploads, plain replay, v116 vs v118)
Plain replays (no window; `chgReplay(cap)`): the 92 reads of v116's table give the same state and seed on v118 as on v116,
attempt for attempt (86 lock, 6 no-lock; the 3 locks that differ from live are v116's documented ones: b75b56e2 T1 44a7ee8c,
4bc65351 T2 8b09dfe1, 484e3220 T1 9fdf5e3e, all on proven streams). This log's three reads replay the same on v116 and v118
(T1 / T2 / T4 no-lock; the T4 kept pictures are WebP q 0.1, the live lock was on the live pictures). The change is only in the
chain (a Charge after a no-lock), replayed with `{ weak }` / `{ stream }`:

| read | live (v116) | v118, as the page would run it |
|---|---|---|
| 6b0ea0f2 T1 | no-lock, best 380824d5 1.5x | no-lock; keeps 380824d5 (1.48x) as the weak stream |
| 6b0ea0f2 T2 | no-lock (noise, 1.01x) | **92e644c9, 5949 / 2.57x** on T1's window (1212 steps) |
| 6b0ea0f2 T4 | 3ecf87c7 2.19x (full search) | **3ecf87c7, 6579 / 3.02x** on T2's window (2818 steps) |
| 8cc2055f T1 / T4 | no-lock / 6debf768 | no-lock (keeps ec60ec34) / 6debf768 3.31x on its window |
| 39b88e3a T1 / T2 | no-lock / cb89ffbc | no-lock (keeps 1c403dbf) / cb89ffbc 2.82x on its window |

## Not done in v118
- T1 of a practice with no Phase 1 and nothing locked before it still no-locks when its initial rays are as faint as here; a
  stage 1 that ranks by the whole Charge (or both placements together) would be needed.
- The one-frame-late placement (29 of 47 locks) is still found by the re-reads, not tried first.

## Tests
`test_v118.js` (in run_suite.sh after test_v116; reads the kept reads of 6b0ea0f2 from the uploads folder, skipped when absent).
VERSION not bumped (v116). On the v118 build (scratchpad/timeout_timer_v118; PAGE= or the page as argument, as each test takes
it): test_v118, test_v116, test_v114, test_fb14_ai / chain / model / plan / v86 / v87 / v92 / v100-v105, test_lock_badge, test_core,
test_route_texts pass. test_fb14_page is the emulator end-to-end harness (URLBASE + a manifest of emulator states; not in
run_suite.sh): not run.

# Time Out Timer v117: Jr. Troopa partnerless: the Life Shroom revive carry fits the console, the T7 Power Bounce on the first hit 13, "the route ends here" (Nov 18)

From the runner's console logs of Nov 15 / 17 / 18 (pages v110-v116) and the clips j1729 (17-29-43), d1721 (17-21-47) and x1822 / x1420
(Nov 15). Numbers only in the repository: `fixtures/console_1118_revive.json` (11 partnerless fights with a revive),
`fixtures/console_1118_pb.json` (j1729, x1822 to the T7 Power Bounce). `test_v117.js`.

## 1. The revive carry (`jrReviveCarry`)
- Each revive followed by a Charge lock was replayed; the carried pre-death states, stepped to the death frame (the roll + 27), were
  walked forward to the next lock's seed. In all 8 cases a carried dead state reaches it (so the pre-death carry is right), and the
  draws from the death to the lock, counted as the emulator table counts them (death -> death + 399 = D draws, then the menu idle at
  1 a frame + the coin), put D at 941-948: centres 941, 942, 944, 944.5, 944.5, 945, 946, 947.5 by death (T2 x3, T3 x2, T4 x3; no tie
  to the turn, the HP or the frames to the menu). The emulator's table (932-940, one Bombette-route T3 death) is about 9 short: v116
  found the lock only at the cross-check's d = +2 edge (weight ~0) or not at all. Frames and draws trade one for one here, so a late
  menu and extra draws cannot be told apart; the carry needs only their sum.
- Partnerless now uses `JR_REVIVE_D_PL` (938-950, peak 944); the other routes (no console revive followed by a lock) take both
  tables (`JR_REVIVE_D_ANY`, 932-950). The cross-check snapshot holds the heaviest `JR_SNAP_MAX` (2000) states (v116: the first 400
  in list order; a revive carry holds 600-1100).
- After a revive the carry holds every coin phase; an agreeing lock then starts from its own first coin frames that the carry also
  has (else its own), not from the carry's 50+ phases at tiny weights.
- Replayed (v116 table -> v117): r1436 k3 no -> yes, r1547 k7 no -> yes, r1726 k3 no -> yes, r1726 k7 yes (d +2) -> yes, r1908 k7
  no -> yes, r1723 k5 no -> yes, r1422 k3 yes -> yes, r1544 k5 no -> yes: 2 -> 8 of 8 (live: 3 of 8). A T5 death (no Charge after
  it) now carries the same table to T7.

## 2. The partnerless T7 Power Bounce (j1729: planned 6+ at 0.95, doubt 0; 5 bounces on the clip)
- The clips read the hits 13, 12, 11, 10, 9(, 8) (j1729, d1721, x1822). (Not Power Rush: the runner, Nov 19, has none on Jr. Troopa,
  only on Hallway and Final Bowser; the 13 is measured, so the tables stand.) The
  Bombette route's `jrpb5` / `jrpb6` were measured with three Charges (first hit 10: 11, 11, 10, 10 draws of 359), and a hit's draws
  follow its damage (powerbounce/README.md: 11 for 9+, 10 for 5-8). On this route hits 3 and 4 draw 11: `jrpb5p` / `jrpb6p` (same
  frames, chances), used by JR_SEQ_PL's T7 and the route step. Deaths do not reset the charge (d1721, two deaths: 13). x1420 (Nov 15)
  read 11 first (a Charge fewer?); the 5+ table is the same for 11+, the 6+ differs in hit 4.
- j1729 replayed: the T5 lock (66b2f40a, cross-check agreed) -> the dodge (the prune is right: it drops the dying share) -> T6 (the coin
  fits the emulator's Whacka / hit model, no inconsistency) -> T7: at the runner's press (715) v116's table gives every state 6+;
  `jrpb5p` gives 6+ for 76% (the second state 5, and the -2..+1 read spread 4-6). The plan is now p4 0.73, one 6-frame, a coin
  marker (not SOLID). x1822 (6 bounces): p4 0.95, both states 6 at the press, as the clip.
- Not done: the T7 doubt still has no term for the damage being other than 13 (a missed Charge); the page
  cannot see the charge.

## 3. Wording
- `jrEnd` at the route's last confirm logs "Power Bounce confirmed; the route ends here" (was "the fight is over (Power Bounce
  confirmed)": a short cap leaves Jr. Troopa standing; the page does not see the fight end).

## Not done / not verified
- The revive on the Bombette / Normal Boots routes on console (their table is the union, not measured); the cause of the 9 extra
  draws (not seen in the emulator run).
- `test_v112` 1 now expects `jrpb5p` on the partnerless T7.

# Time Out Timer v116: Final Bowser after a real Phase 1: the Phase 2 T1 Charge locks (stage 2 also takes each effect's own best), Phase 1's Charge read with the aura profile and shown, the route held through Phase 1 / the Peach battle (Nov 17)

From the runner's console log 484e3220 (page v114, 2026-11-17 16:12) and its clip 16-06-01 (364 s, game in crop 960:540:320:0), the
15:56 log d582b905 and the earlier fbp2_1451 (9c35f7c3). Numbers only in the repository; the kept reads (they hold pictures) are read
from the session logs in the uploads folder by test_v116 and never copied.

Clip time = log time - 1482.63 s (the Phase 1 Charge's bar hide: log 1488.591, clip 5.96 s / frame 358 when the clip is fed to the
page; Phase 2 T1's bar hide: log 1708.474, clip 225.84 s / frame 13550; its burst is on the 1 fps sheet at 226-227 s).

## What the clip shows (1 fps / 5 fps sheets, scratchpad only)
- clip 4 s: **Final Bowser Phase 1** starts (10/10 HP, 15/15 FP, Bowser in his blue Star Rod aura). The page was on the Hallway: a
  39 s coin hide on the way in (log 1488.0) had stepped the route back to Hallway T1 (`stepBackToHallway`), and that step's own arena
  note then refused the Final Bowser arena 0.6 s later ("fb only 1 s after hw"). So **the read kept as "Hallway Bowser T1" (Mario
  16.7 px right, ncc 0.74, locked 9bb456e7 on the 3rd placement, 2469 / 1.87x) is Phase 1's T1 Super Charge** read with the
  Hallway profile, and the zero-wait Hallway tracker ran on it through Phase 1 (`zwStart` fight hw, `zwInput hw_spiny` on Phase 1's
  next bar hide; no beep was made).
- Phase 1 T1: Super Charge (burst 6.0-7.5 s), Lakilester's Do Nothing, Bowser's attack: 10 -> 3 HP (Danger) by 13 s.
- Phase 1 T2 (16-24 s): Power Bounce, **6, 5, 4, 3, 2 = 20** (5 bounces; the 6th missed), then Do Nothing. v110's formula table
  (README v110 (ff)) had 5, 4, 3, 2, 1 for one Charge: the console's first hit is one more (20 for a 5 cap, not 15). Recorded only;
  the route's T2 line still beeps nothing.
- Phase 1 T3 (25-29 s): Star Beam; Bowser's aura goes, the Star Rod cutscene.
- **clip ~50-170 s: Peach's battle against Kammy** (the runner's own inputs: Peach's turns, Twink, Kammy's blocks and lightning),
  then Peach / Twink / Star Spirits cutscenes; Phase 2 starts at ~223 s (10/10, 15/15 again), its T1 Charge at 226 s.

## 1. Phase 2 T1 after a real Phase 1: why it no-locked, and the fix
- Live (v114): no-lock on 3 placements (best 3422, 1.05x), Mario in place (0.3 px, ncc 0.89, no dx), no capture drops.
- The read itself was fine: searched only on the stream behind the T2 lock (6cfbc1df stepped back 0..12000), it locks **9fdf5e3e at
  6593 / 2.58x, 1401 steps before T2's 6cfbc1df** (T2 -> T4 is 2699 steps on the same stream, live). So the camera, Mario's place
  and the pictures were not the cause.
- The cause is the search's stage 1: A's initial rays of the true seed scored 943 (10th of the 16384 kept for A), B's only 380 (B's
  rays faint on this Charge; no B offset 0..120 does better), so the joint initial-ray score 1323 ranked **479th** and stage 2 only
  takes the best 300 (`CHG_M2`). On fbp2_1451 T1 (Mario 17.1 px, dx 6.0 world units, as live) the true seed, found the same way on
  T2 4e1b8110's stream 1350 steps back (681fb2fe, 4745 / 2.1x), has A 485 and B 481, under both effects' K-th (588 / 584): stage 1
  drops it outright, at any centre (+-0.5 / 1 unit, depth +-2 / 4, height +-2) and frame shift tried; v116 does not fix that one.
- **Fix (`chgSearch`, aura profile only)**: besides the best 300 by the joint score, stage 2 also takes the best `CHG_M2_OWN` = 64
  of each effect's stage-1 list by its own score (A's with B's best offset, B's at its best offset): up to 128 more candidates,
  ~0.1-0.2 s more per attempt. The log's T1 replays to **9fdf5e3e, 6593 / 1.97x on the first placement**; T2 (6cfbc1df) and T4
  (57d7593a) as before.
- False locks: every kept Final Bowser T1-T4 read without carried candidates in the uploads folder (92 reads, v86-v114) replayed on
  v116, 50 of them on v114 too: 86 lock, identical to v114 wherever both ran; every lock is the live seed except 484e3220 T1 (now
  9fdf5e3e, the stream-proven seed). The other 5 differences from the live results are v114's too (b75b56e2 T1 and 4bc65351 T2 lock
  on replay; a87486a0 T2, daf679b6 T4, c6469b35 T4 locked live on the carried stream, which a plain replay does not use). The two earlier no-locks that stay no-locks, 8cc2055f T1 and 39b88e3a T1, have the true seed as their
  best (ec60ec34, 6252 steps before T4's 6debf768; 1c403dbf, 2465 before T2's cb89ffbc) at 1.76x on v114 and v116: a lock there
  would be right, none is made.
- d582b905 (15:56) T1 (Mario 17.1 px, locked 5b0f5e45 2.17x, doubt 0.53, "No edge"): its lock was right (T2's narrowed read found it
  on the carried states, 3447 of 8244 matched); the doubt is the tracker's split of the aura patterns, not the read (not changed).

## 2. Phase 1
- **The seed can be read in Phase 1**: the Phase 1 Charge, replayed with the aura profile (`fbp1`, Bowser's Star Rod aura is up in
  Phase 1 and draws as in Phase 2 T1-T4), locks **9bb456e7 at 6776 / 2.44x on the first placement** (Mario 17.1 px, dx 6.0): the
  seed the Hallway profile found on its 3rd placement at 2469 / 1.87x. Two different draw models on the same pictures agree.
- **It cannot be carried into Phase 2**: between the Phase 1 Charge (clip 6 s) and Phase 2 T1's (226 s) come Phase 1 T2 / T3, the
  Star Beam cutscene, the Peach battle (~110 s of the runner's inputs with their own timing, Kammy's random blocks and lightning, every
  hit's stars) and two more cutscenes. No model of any of it exists and the time varies run to run, so Phase 2 T1 locks afresh.
- **What Phase 1 has to manipulate**: T1 (Charge; Do Nothing: Bowser's attack is meant to hit, 10 -> 3 for Danger) and T2's Power
  Bounce cap (6, 5, 4, 3, 2 here). Planning either needs Phase 1's draws from the Charge to the bounce rolls (Bowser's Phase 1 AI and
  attack, the T2 menu, the Power Bounce against Phase 1 Bowser) measured in the emulator, which still has no state in the real final
  room (README v114). Not built: nothing is planned or beeped in Phase 1.
- **On the page (v116)**: the Ultra Boots Laki route's Phase 1 T1 line has a step (`fbp1`): its Super Charge is read with the aura
  profile, the seed (or "no clear seed") shown on the status line and logged (`fbP1Read`), the read kept, and the route moves to
  Phase 2 T1's Charge step. That step arms no read and ignores screen closes for 90 s after the Phase 1 Charge (`FBP1_HOLD`: Phase 1
  T2 / T3 and the Star Beam's flash; the clip's Phase 2 Charge came 220 s later); a screen close on the Phase 1 step never moves the
  route. A Hallway -> Final Bowser arena move goes to the Phase 1 step. Before v116 a Phase 1 Charge read on Phase 2 T1's step was
  taken as Phase 2 T1's lock (`fb14StepByBurst`, the T1 Cloud Nine plan built on Phase 1's seed) until the real T1 Charge reset it.
- **The step back to the Hallway** (`hwRetry`) keeps the Hallway's last seen time, so the arena gate measures Final Bowser from the
  Hallway's real end, not from the step back (484e3220).
- Caution: a practice attempt from a Phase 2 save started on the Phase 1 step would have its T1 Charge taken as Phase 1's; click the
  Phase 2 T1 line for that.
- Fed the clip (scratchpad frames, 60 fps, the runner's settings) to the page on the Phase 1 step: 9bb456e7 (6695, 2.44x) on the
  first placement, the route on Phase 2 T1's Charge step, no beep. The v114 page fed the same frames on Phase 2 T1's step took the
  Charge as T1's lock (`fb14Lock` turn 1, fresh). Phase 2 T1 fed from clip 220 s (the headless feed drops 18-26% of the pictures, so
  runs differ): v116 locked 9fdf5e3e twice, once more on its 2nd placement, and once no-locked with 9fdf5e3e best at 1.68x; v114 locked
  it once and no-locked once (best 1.0-1.1x, noise). No run locked another seed.

## 3. The Hallway T1 read of this log
Not a Hallway Charge: Phase 1's (section 2). Mario 16.7 px right is where Phase 1 has him (the aura profile places him at 17.1 px,
dx 6.0, ncc 0.85), and the Hallway profile has no aura draws, hence the weak score and the 3 placements.

## Not done in v116
- Phase 1 T1 / T2 plans (needs the emulator's Phase 1 draws; see above). The Phase 1 lock is shown only.
- fbp2_1451 T1 (true seed under both stage-1 K-ths): a stage-1 change (a joint A+B stage 1, or a wider K for the aura) would be
  needed; the T2 lock 22 s later is what Phase 2 runs on there.
- A no-lock T1 is not read again on the back stream of a later T2 lock (it would find T1's seed after the fact, too late for T1's
  lever).

## Tests
`test_v116.js` (in run_suite.sh; no fixture: it reads the kept reads from the session logs in the uploads folder, skipped when they
are absent). VERSION v116 and the version checks moved in a commit of their own (the default build paths left as they were: run the
tests with PAGE= / a copy whose defaults point at the v116 build).
Full `run_suite.sh` on the v116 build (scratchpad/timeout_timer_v116; from a copy of rngtool whose default page paths point there):
fail only the known torch_core, hw_v77, route_replay, session_plans, capture_replay and the TORCH maze timeout. test_fix_proposal and
test_zw_tolerant failed only in the copy (no git) and pass in the worktree; test_strip_geometry failed once under the other session's
load (an animation-frame jump of 0.15 frame) and passes alone. The two old user-log replays at the end are missing from the uploads
folder (rc 0, nothing read).

# Time Out Timer v115: a Charge seed on the best one's own RNG stream is not a rival (the Duplighosts T1 no-locks of 11-17 lock on their first placement); the strip keeps the white tips and dimming after a press, its % is the frame hit's; the Close Call label names no partner (Nov 17)

- **`chgRunnerUp` (charge_live.js)**: the runner's two Duplighosts T1 no-locks (logs 15-42-11 / 15-42-41) had the right seed best in
  every placement; the runner-up was that seed one RNG step back (2aa59bf8 6387 / e25f4a2b 3680 = 1.74x, under CHG_RATIO 1.8; the
  next other seed 2150 = 2.97x). A seed within 48 steps on the best one's stream is the same answer read a draw off (the Final
  Bowser reads already counted it so): the ratio is taken against the best seed off that stream, and the best must still beat its
  stream neighbour by CHG_NEAR_RATIO 1.4. Both reads replay to a lock on the first placement (2aa59bf8 2.97x, 87036f20 3.63x);
  every other kept no-lock in the session's uploads (jr / hw) stays a no-lock. The FB2 and fb1 paths are unchanged.
- **pressShow**: keeps the plan's `tab4` (the white tips: the 6 cap, the all 4) and `chance` (the dimming); the ✓ % over the strip is
  the chance of the frame hit (the press table's), not the plan's.
- **jrcc_nothing**: "Jr. Troopa: Close Call on Do Nothing" (the Partnerless route has no Bombette).
- test_v115 (reads the two kept reads from the uploads; skipped when absent: they hold pictures, never in the repository).

# Time Out Timer v114: Final Bowser T6 Close Call failure read from Mario's HP number (never a dodge), the runner's backup ending (T7 Charge; Do Nothing - No Wave, Danger / T8 Bounce x5) modelled in the emulator, the backup T7 Charge lock (Nov 16)

From the runner's console log and clip fb1810 (logs1115, v112/v113 page) and the emulator (`fb2_route/t6hit_log.py`; numbers only; no clip,
frame, picture or state committed).

- **Jr. Troopa default (v114)**: Ultra Boots Partnerless is the first and default route (16.4 s faster than Bombette on the runner's
  timing). A saved Bombette choice is moved to Partnerless once (`tot-jrpl`); a later choice of Bombette is kept. Tests that pin
  Bombette set `tot-jrpl`.

## 1. fb1810 T6: the failed Close Call was logged as a dodge
- The clip: Mario at 1/10 HP (Danger), Do Nothing (the Strategies box's last picture at clip 94.27 s), Fire Breath's 9: the units digit
  1 -> 0 at 96.85 s (2.6 s after the confirm), the Life Shroom, 10/10 at 109.75 s. v108's watch waited for the "1" of 10 before the
  confirm (a 10 HP premise that no Close Call turn has: Close Call needs Danger, the tens place is blank) and took the revive's 10 for
  the dodge 16 s after the confirm (`fb2Dodged afterMs 16000`); T7 then had no fitting state (`fb2NoEdge` doubt 0.88).
- **`fb2HpWatch` (v114)**: the whole HP number against the pictures before the confirm: the tens place (`JR_TENS`) and three columns
  of the units place (`FB2_HPBOX`, white share). The clip's values: units "1" 0.08 / 0.71 / 0.59, "0" 0.40 / 0.70 / 0.59, the
  revive's "10" lights the tens place (0.48); no other change on the bar from 93 s to 114 s (lightning, the fire). A change by 0.15 on
  8 steady pictures = a hit (`fb2HitSeen`); the same number (within 0.08) on 30 steady pictures from 3.8 s on = a dodge; a change
  within 22 s of the confirm withdraws a dodge (`fb2HitLate` -> hit): a hit is never kept as a dodge.
- Replayed: the clip fed frame by frame through the page (the T6 lock as the console's, the confirm at its logged time, the HP read
  from the pictures): `fb2HitSeen` 2645 ms after the confirm, no `fb2Dodged`. test_v114 1 does the same from the fixture's numbers
  (2745 ms).
- **The T6 read offset** (c 169.96 on the plan's 169, window 168-169): the console's 12 lock states put Fire Breath and a failed roll
  at P 169 (2 states) and at P 170 (2 other states), the rolls lucky elsewhere around them; with console lag 0 / 1 both readings fit
  the outcome equally, so the hit says nothing about a read offset. The press was the window's next frame (+0.96); T2-T4 of the same
  log read -0.09 / -0.89 / -1.13 against their targets. The offset (`fb14Van('S')`) and the learned correction (-0.5) are unchanged.

## 2. The backup ending
- Route (the runner's wording; `test_route_texts` pinned): "T6: Charge; Do Nothing - Close Call failed, Life Shroom", "T7: Charge;
  Do Nothing - No Wave, Danger", "T8: Bounce x5". Hidden until the page reads the T6 hit (`fb2Backup`, `FB2B.on`); then they stand in
  for the main T6 / T7 (route panel), the route moves to the backup T7 step (Super Charge, then Do Nothing on the beep) and the Charge
  reader re-arms (`chgReset`). A step back to T1-T6 or another fight ends it (`fb2BackupOff`).
- **Emulator** (`t6hit_log.py`, JP, debug core; the T6 menu from a t6dn_log-style build whose T5 ended on Fire Breath's 9 at 1 HP, as
  the console; DIAGNOSTIC: its debuff / daze cleared at the T6 menu (t6dn_log's own pick leaves Jump unselectable), gRandSeed at the
  menus):
  - T6 hit (Claw or Fire): Mario 0, the Life Shroom, 10/10 at the T7 menu 473 frames after the Do Nothing; the charges kept (12);
    no Star Rod cast after the revive.
  - T7 (Mario 10 HP, Lakilester up, 15 charges after the Super Charge; 90 Do Nothing frames over 5 seeds): Bowser's AI on P + 13:
    RandInt(100) < 15: the Star Rod's power cast again (no attack: 10 HP, no Danger; 13 cast, 15 not); else RandInt(100) < 75: the
    Draining Shockwave (10 -> 4, the charges gone; the clip's T7); else RandInt(110) < 20: the wave too; < 30: an attack that KOs
    Mario (no Life Shroom left); else RandInt(80) < 20 (allowed): Body Slam, 8 (2 HP, charges kept); else RandInt(60) < 20 (allowed):
    Claw, 9 (1 HP); else Fire Breath, a KO. The aim is Body Slam or Claw: 5 of 90 frames (5.6%) blind. Their draws on to the T8 menu
    are fixed (Claw: AI + 64 the target roll and 10 stars, + 223 6 stars, T8 menu + 279; Body Slam: + 69 10 stars, + 74 two
    RandInt(2), + 127 / 133 / 139 6 stars, menu + 212): `fb2AI7` reproduces every run's outcome and, for Body Slam / Claw, the seed
    after the T8 menu (test_v114 3).
  - T8: the first Power Bounce hit 18 in Danger at 15 charges (18 + 17 + 16 + 15 + 14 = 80: 5 bounces end the fight at the route's 80
    HP); `fb2model.py` dmg0 18 = the emulator's roll sequences 6 / 6, the page's `fb2PB` the same (test_v114 4), and from the true T7
    state through the Claw to the T8 target frames 6 / 6 (test_v114 5).
- **On the page**: the backup T7 is a T6-like step (`fb2PlanP` / `fb2SetP` with `fb2AI7`, aim "a Body Slam / Claw (no wave, Mario in
  Danger)", blind 8%; Bowser's T6 attack on the hit branch forbids the same one on T7, `FB2B.atk6`), T8 is `fb2PlanT7` with first hit
  18 and goal 5 (4+ as the second band); the T7 coin counts from the confirm (the turn is modelled to the T8 menu). The HP watch is off
  on the backup (its attack is meant to hit).
- **The backup T7 Charge lock** (fb1810's T7 Charge, the clip fed to the page; 3 runs): FB2's search locked 5f018a3e once (2.42x) and
  found nothing clear twice (1.03-1.15); the same pictures one frame earlier lock 5f018a3e (3531, 2.73x), and so does T1-T4's fb1 read
  (4826, 1.98x). On the backup T7 a no-lock is searched again on the pictures shifted -1, +1, -2, +2 frames (`chargeShiftAssist`, the
  clock moved with the shift). At the runner's T7 Do Nothing (box gone on clip 120.50 s, c 195.55) the locked states give the wave 93%
  (fire 5%, the cast 2%): the clip shows the wave (10 -> 4). A plan from the earliest frame on those states (46-804 of them on the
  replays) is "No edge" (best 35% with a perfect press): with this many states no Do Nothing frame gives Body Slam / Claw for enough
  of them, so the page says so instead of beeping. On the true emulator state the plan beeps the Claw frame (test_v114 5).
- Not seen on console yet: a backup T7 beep and a T8 press (fb1810's clip ends on the T8 menu). The Life Shroom revive's draws are not
  carried: the T7 Charge locks afresh.

## Not done in v114
- Final Bowser Phase 1 tracker (fbp1_1448): not built. A Phase 1 battle state exists now in the emulator (scratch, not committed:
  `boss_battle_start_setup.py 2304` with STARBEAM=1, the route's badges / items; Bowser in his Star Rod aura, Phase 1 T1 Charge; Do
  Nothing and T2 Power Bounce; Do Nothing play through), but its T3 Star Beam ends the battle and returns to the field the setup
  starts from (nok_13): the Phase 1 -> 2 cutscene lives in the final room's own scripts, which this setup does not enter, so the
  Phase 2 start after a real Phase 1 (and the Power Bounce cap rolls against Phase 1 Bowser, whose HP the setup does not reproduce)
  could not be measured. Needs a state in the real final room (kkj) before the fight.
- Phase 2 reads after a real Phase 1 (fbp2_1451): the T1 read (Mario 17.1 px right, dxWorld 5.98) still does not lock with any Mario
  shift (replayed with dxWorld 0 / 3 / 6 / 9: 1369-2564, ratio 1.01-1.11); T2 locks on its re-read (6594, 2.09x, as live). Needs the
  emulator's Phase 1 -> 2 transition (Mario's position and the camera after the Star Beam cutscene).

## Tests
`test_v114.js` (in run_suite.sh; fixtures/console_1115_fb1810.json, numbers only: the clip's HP numbers by time, the T6 lock's states,
90 emulator T7 runs, 6 T8 runs). VERSION v114; version checks and default build paths moved; test_v108 2 (a T6 hit now goes to the
backup ending), test_route_texts (the backup lines).
Full `run_suite.sh` on the v114 build (scratchpad/timeout_timer_v114; run from a copy of rngtool whose default page paths point there,
the shared timeout_timer folder being another run's): fail only the known torch_core, hw_v77, route_replay, session_plans,
capture_replay (test_core, test_fix_proposal and test_zw_tolerant failed only in the copy, for its missing ../data and git; they pass
in the worktree / with the data). test_press_sim needs /dev/shm/pmbot/vid3_truth.json (absent, as before).

# Time Out Timer v112: the partnerless T6 measured (T7 plans), a Charge relock replans a frozen plan, the T1 lock rearms the reader, Duplighosts' all-4 beep and "hit the 4", one Final Bowser route menu, the strip's chance shading, coin-flip press wording (Nov 15)

From the runner's console logs of Nov 15 on v111 (logs1115: x1420, x1425, x1428, x1434, x1436, x1439, x1441, d1416, d1423; v109/v110 x1027,
x1135, jr1012, jr1019; fb1145, fb1149; fbp1_1448, fbp2_1451) and the emulator (numbers only; no clip, frame, picture or state committed).

## 1. Partnerless Jr. T6 (x1420, x1027: the carry died after T6, T7 never beeped)
- The "partnerless" route has Bombette out (the clips): Mario's action, then her Do Nothing. T6 used the Bombette route's `jr_whacka`,
  whose Jr. Troopa hit on Whacka + 190 belongs to T2 there (Whacka the turn's last action). Here the hit hangs off the Do Nothing
  (`jr_nothing_hit`, +53): the hit was counted twice.
- Emulator (`jr_pl_routelog.py`, state boss_0207_plb: Bombette, Ultra Boots, Power Bounce / Charge 10c / Power Rush / Close Call, 4 seeds):
  T6 = Whacka's 22 x [359, 10, 10] on +118 and the hit's 10 x 359 on Do Nothing + 53, nothing else; the Close Call on Do Nothing + 26 on
  every T2-T5 (Mario at 2 HP); the page core matched every frame from the T1 Charge to the T7 confirm with `nb_whacka`
  (`jr_pl_check.js`), and broke at Whacka + 191 with `jr_whacka`. The bar hides 3 frames after the Whacka A (as every Mario action);
  Bombette's menu opens 153 frames after it. JR_SEQ_PL T6 is `nb_whacka` now.
- Replayed (test_v112 1): x1420, x1027, x1428 carry through T6 (no zwInconsistent) and T7 plans: x1420 p 1.00 (window 2), x1027 0.80
  (1 frame), x1428 0.75 (window 2; console 0.79). At x1420's press (c 817) the states give 5+ for all and 6+ for 0.19: 5 bounces, as the
  clip. (The clip's Jr. Troopa was KO'd by those 5; six6 still aims at the 6.)

## 2. Duplighosts' all-4 frame (d1416)
- (b) On the runner's goal (run2, the default) the beep goes on the all-4 frame (perfect press 4 for half the states or more) whose
  realistic 3+ chance (press spread, seed doubt) is >= 0.90 (`DUP4_AIM`), the likeliest 4 among them; else run2's own pick (a 2+ frame
  all-4 run, else the widest 3+ window). 'free' keeps the widest 3+ window (test_dup_plan; its run2 check now allows the 1-frame 4). The plan's
  aim4 / w4 follow, so the beeps, the strip marker and its white ring follow the chosen frame.
- d1416 replayed from its lock (d34bb989, q 4): 4 frames on 199, 202, 204; 3+ window 203-206. v111 and v112 both beep 204 (the 4 there,
  3+ 0.98, 4 0.47). The runner pressed 202.42 (the 4 on 202: 3+ 0.63 realistic, 4 0.75 perfect) and all 4 copied.
- (a) A press on an all-4 frame says "hit the 4" ("on the 4 (edge)" within PRESS_EDGE of a frame that is not a 4: d1416's 202.42), never
  outside / early. When it is another all-4 run than the beeped frame's, it is left out of the lever's learned correction and the press
  list: it records where the runner chose to press, not their error on the beep; recording it against that 4 would assume they aimed
  there, which the page cannot know. A press on the beeped all-4 frame is an ordinary press on the beeps.

## 3. Final Bowser route menu
"Final Bowser route" (#s-fbroute) follows Boots: Ultra Boots "Ultra Boots Laki"; Normal Boots "Normal Boots Power Bounce cap" / "Normal
Boots Goombario (untested)". The Normal Boots choice stays in the hidden #s-fbnbroute (saved key fbnbroute), so it survives Ultra and back.

## 4. Strip shading, lock badge
Plans carry each cell's realistic chance (zwPlan, fb14, fb2 T6): a red cell with a real chance is shaded green by it, a green cell under
0.8 is paled. The lock badge shows "plan NN%" (the plan's realistic chance) while a plan beeps, the seed confidence otherwise.

## 5. Coin-flip presses (d1423) and better options
- A working frame on a plan under 0.80: "on time · this plan was 53%: a hit is the other 47%", no ✓; after a hit: "on time, hit anyway
  (coin flip: this plan was 53%)"; after a dodge "· dodged". Jr. press verdicts ('works') come from the newest states at the press.
- d1423 T2: from the relock's 4 states the best realistic frame in the next 2.5 s was the beeped one (replay 0.60; nothing above 0.5
  later); pNow 0.749 was the perfect-press re-score of that frame, not another frame. The relock (qs [23, 0], the confirm -1..+1) was not
  narrow: a few shines in the Strategies menu narrow it.

## 6. The T2 Charge never read (x1425, x1436); capture drops (x1425, x1428)
- The T1 lock landed after T1's Do Nothing (x1425: 1.4 s after), whose rearm found the reader still searching; the reader stayed 'locked'
  and the T2 Charge was never read. A lock landing after a rearm confirm arms the reader at once (`jrLateRearm`), unless that next Charge
  has gone by (x1436: its T1 lock came after the T2 Charge).
- "Capture dropping 44% of frames: check OBS." now leads the detail line on every step (the long hint stays on the Charge panel).
- x1428 T5: the lock came 285 ms before the press (search 3.2 s on a read with 44% drops): not made faster in v112.

## 7. Close Call presses that "worked" and were hit (task 7)
- Fit (every Close Call press of x1420, x1428, x1434, x1436, d1423, x1425, x1439, x1135, jr1012, jr1019; 24 presses; each scored from the
  states the replay holds at the press, read c as the page computes it, read noise 0.45 frame): Do Nothing (17 presses, both routes):
  best shift 0, log-likelihood -8.43 (shift +1: -12.37, -1: -12.54; the test inverted: -23.23; blind 0.3: -12.84); expected dodges 9.9,
  seen 8. Partnerless alone (13): roll +26 at shift 0 -6.73 (best +0.25: -6.46; +1: -8.40; roll +25 / +27: -9.87 / -8.40). The emulator
  has the roll on +26 (16 of 16) at the partnerless loadout. No model change. Bomb (4 presses): best shift +1.5 (-1.91 against -9.07 at 0);
  x1441 T3 adds one more (read 172.24: 0 at 172, 1 at 173, dodged), and the v111 clips had the Bomb read 0.7 frame earlier against the A
  than Do Nothing (n 2): a lead on the Bomb's bar-hide read (about +1 frame), not moved in v112 (5 presses; an input-display clip of a few
  T3 Bombs would settle it). Syrup (3): 0 to +0.5.
- The cause of the "works, hit" presses: the plan the press was judged against. x1434 T2 / x1439 T3 / x1441 T3 / x1420 T2: a "Seed
  changed" too late to move the beeps set seedNote; zwTick then ignored the plan for good, so the T2 / T3 Charge relock 2-3 s before the
  press never re-scored it (x1434: the old frame had 0.14 under the relocked states). A relock now clears that mark and re-scores; a
  relock that rules the frame out plans again from the new states (`jrRelockReplan` forced); an early Jr. plan can move on a "Seed changed"
  before its screen shows.
- Final Bowser (fb14 / fb2): no such path; each turn plans after its own lock and fb14 replans on its own. fb1145 / fb1149 T6 (window 0)
  had no later lock to replan them.

## Not done
- Final Bowser Phase 1 tracker (fbp1_1448) and the Phase 2 reads after a real Phase 1 (fbp2_1451): T1's Mario was read 17 px right of
  the camera table (dxWorld 6.35) and no dx scale recovers the read (scores 1600-2700, ratio ~1.05); T2's Mario was in place and the read
  still scored 4716 / 1.62 (fb07xx-fb1145 lock at 5000-6600 / 2+). Needs the emulator's Phase 1 -> 2 transition (Mario's position, the
  camera) before the reads can be fitted.

## Tests
`test_v112.js` (in run_suite.sh; fixtures/console_1115_v112.json, numbers only). VERSION v112; version checks and default build paths moved.
Full `run_suite.sh` on the v112 build (scratchpad/timeout_timer_v112 and timeout_timer): fail only the known torch_core, hw_v77, route_replay,
session_plans, capture_replay (test_dup_plan, which failed on the first all-4 rule, passes after it was limited to run2; rerun with test_v112
and test_lock_badge on the final build). The maze TORCH=1 run and the two log replays rc 0.

# Time Out Timer v111: a Close Call hit is a death on every Jr. route (the carry held through it), the partnerless Charges read again, an unread no-roll Do Nothing taken from Jr. Troopa's hit, the 6 run on the partnerless T7, the strip's star / coin markers, the per-lever timing from the clips, short route labels (Nov 15)

From the runner's console logs of Nov 15 (logs1115: x1024, x1027 on v109; jr1126, jr1128, x1133, x1135, dup1138-dup1143, fb1145,
fb1149 on v110) and their clips (numbers only; no clip, frame or picture committed). Page frames below are zw.rate frames (33.4 ms).

## 1. Hit or death (jr1126 / jr1128 / x1024 / x1133)
- Every Close Call hit of the day was a KO and a Life Shroom revive: the status bar read 3/10 -> 0/10 -> 7..10/10 (jr1126 T2 at
  clip 18-32 s, T4 at 50-64 s; jr1128 T3; x1024 T5) and 2/10 -> 0 on the Bombette route (x1133 T4). A roll happens only in Danger
  (partnerless and Normal Boots 3 HP, Bombette 2 HP) and Jr. Troopa's hit (7) cannot leave Mario standing there; a turn at 10 HP
  has no roll (hp10). So the v110 jrReviveCarry on jr1126 T2 was right in kind; what broke was the carry before it:
- The death's and the revive's shines (read before the "1" of 10 HP, 441-445 frames after the confirm) fit none of the carried
  states, which model a dodge: zwInconsistent emptied the carry (x1024 T5 at 1721, jr1126 T4 at 1385, jr1128 at the revive) and the
  outcome found nothing to revive (jrReviveNone) or 2 states. Now a state whose roll kills Mario on a pending Close Call is held at
  its death frame (roll + 27, `jrHoldTo`, zwUpdate): a dodge drops it, a death revives it (`jrDeathF`). Replayed (test_v111 1):
  jr1126 revives from 12 then 268 states (v110: 2, then jrReviveNone), jr1128 from 3, x1024 from 16 (v110: jrReviveNone).
- Partnerless: the T2 / T4 / T5 Charges were never read (CHG stayed 'locked' from T1: no `rearm` in JR_SEQ_PL), so a lost carry had
  no new lock and T3-T7 planned nothing. The confirm before each later Charge rearms the reader now.
- x1133 (Bombette, T5 at 10 HP after the T4 revive): the Strategies box was up ~0.5 s while the T5 Charge's lock search ran and its
  close was never read; the Power Bounce's hide then took Do Nothing as missed (jrStepGap: the 5 -> 7 "jump" was the bounce itself,
  then the fight's end) and T6 never planned. On an unread no-roll Do Nothing, Jr. Troopa's hit blanks the HP tens place a fixed
  time after it (clips: 53.4 frames, sd 1.3, n 10, from the page's Strategies close to the first blank tens picture): `jrHpDrop`
  puts the Do Nothing in at that time, spread -3..+3 frames for the coin. Replayed: T6 plans 5+ 97% (test_v111 3).
- Not fixed: x1027 T7 "beepsStopped late" on a 13-frame window was the coin fitting no state 1.8 s before the beep (zwInconsistent
  at 1891 after T6's Whacka + Do Nothing at 10 HP): the partnerless T6 draws (Mario's own Do Nothing, Jr. Troopa's hit with no roll)
  are still Bombette's; replayed on v111 the same. Needs the emulator run of that turn.

## 2. Why on-target presses got hit, and the per-lever timing
- The hits are the plans' odds, not a timing bias: the 12 partnerless presses dodged 8 times where the plans' chances sum to 8.7
  (jr1126 T2 p 0.57 on 1 frame and T4 0.69 from unverified revive states; jr1128 T3 0.69 on 1 frame).
- Clips with the input display (jr1012, jr1019, x1024, x1027, dup1010, dup1015; the v110 clips have none): the page's read against
  the A press seen on the display (read - A, a constant display latency included):
  | lever | n | read - A mean | sd |
  |---|---|---|---|
  | Do Nothing (Strategies close: jrcc_nothing) | 10 | -3.53 | 0.30 |
  | Bomb (bar hide) | 2 | -4.21 | 0.83 |
  | Maple Syrup (bar hide) | 2 | -3.12 | 0.36 |
  | Duplighosts Do Nothing (Strategies close) | 2 | -3.34 | 0.17 |
  The reads follow the A within 0.3 frame; the levers sit within one frame of each other (n 2 for the bar levers).
- Raw reads against the target (read - target, no built-in correction; v110 reads less its -0.5), every beeped press of the day:
  | lever | n | mean | sd |
  |---|---|---|---|
  | jrcc_bomb | 6 | -0.57 | 0.68 |
  | jrcc_syrup | 6 | -0.78 | 0.67 |
  | jrcc_nothing (Bombette and partnerless) | 16 | -0.54 | 0.78 |
  | Normal Boots gch / Headbonk | 4 | -0.88 | 0.60 |
  | jrpb5 | 3 | -0.36 | 0.86 |
  | dup3 | 7 | -0.45 | 0.81 |
- The outcome fit (32 Jr. presses with an outcome; P(dodge) = p inside the window, 0.3 outside, read noise 0.45 frame): one s for
  all levers +0.35 (95% -0.15..+0.90); per lever Do Nothing 0.00 (-0.85..+1.45), Bomb +0.50 (-0.45..+1.40), Syrup +0.20
  (-1.10..+1.45), Normal Boots +0.80 (-0.50..+2.35). No lever's own value is supported over the shared one: **every Jr. lever keeps
  the built-in -0.5; Duplighosts keeps 0** (all six v110 / v109 Duplighosts presses gave 3: dup1138, 1139, 1141, 1142, 1143 read 3
  from the clips; the 4s were coin flips, p4 0.17-0.52).
- jr1012 (-1.3..-2.0 raw) against x1135 (-0.3..+0.1 raw): the input display has jr1012's A presses about 0.9 frame earlier against
  the beeps than x1024 / x1027's: the runner pressed early that run; the built-in is applied once, on the read side (`jrFix`, true =
  read + 0.5), and moves no beep. The learned per-lever correction (v110) already moves the Duplighosts' beeps 0.3 frame later from
  the runner's last 5 presses (mean -0.55).
- Press check: "Last press" read the global list, which since v110 no longer gets the Jr. / Duplighosts presses (it showed x1027's
  -1.50 on every later press): it shows the press just made now.

## 3. Partnerless T7: the 6 run; the route's marks
- T7 (`six6` on the step): the plan picks on the 6+ map itself (its widest run, the middle), not the 5+ pick with the 6 run only
  within PP_SIX_TOL (the Bombette route's T6, where a 5 is finished by the Bomb).
- The Settings option is "Ultra Boots Partnerless" (no "untested"); T1's step no longer says untested. Confirmed: the T1 lock in
  this arena, the Do Nothing read each turn, the route moving on by itself. Not confirmed: the Close Call frame (+26, Bombette's)
  and the T6 draws (section 1).

## 4. (ii) The strip markers (the runner's spec)
- At most one marker above the beeped frame on every strip that draws a plan (Jr., Duplighosts, Time Out, fb14, fb2): a gold ★ when
  the realistic chance is >= 0.80 on a 2+ frame window, a gold coin when < 0.60 or 1 frame (or no frame working for every state),
  nothing in between. Duplighosts: ★ ringed white when the 4 is confident too; a white-ringed coin when 3+ is confident and the 4 a
  coin flip (p4 < 0.60, pp4 < 0.75 or a 1-frame all-4 window: dup1139); a plain coin when 3+ is a coin flip (dup1015). The status
  line says the same ("★ SOLID 97%", "3+ SOLID 85% · 4 is a coin flip (41%)", "coin flip (42%, no frame works for every state)").
- fb1145 T6 (win 0, p 0.42) and fb1149 T6 (win 0, p 0.38) now show the coin and "no frame works for every state".
- (oo) part: a press on a working frame of a plan under 0.80 says "a working frame for 60% of the states ✓ (not certain)" and
  "you ✓ 60%" on the strip (fb1149 T3: pressed 1352 of a green 1351-1353 on a 0.60 plan, Bowser hit). Not done: shading each cell by
  its chance (the planners hand the strip only the >= 0.5 map; fb2's win-0 T6 strip is therefore all red), and the lock badge's
  "seed confidence" against the planned chance.

## 5. (3) "it aimed for the first possible frame" (jr1019 T3 / T5)
- Replayed at the plans' times (the replay's targets are not the console's frames: it plans from the same states at the log's time
  but its earliest frame differs): T3's target sat in the middle of a 3-frame green run of the strip (the >= 0.5 map across the
  states) while the plan counted 1 frame (its neighbours are below the best's tolerance); T5's target sat on the second frame of a
  2-frame green run. The green the strip draws (half the weight or more) is wider than the window the plan counts (the gold bars):
  "centred" on the strip and centred in the plan's window differ by design. Not changed; the cell shading above would show it.

## 6. Smaller
- Route pickers: Jr. Troopa "Ultra Boots Bombette" / "Ultra Boots Bombette (old shine lock)" / "Ultra Boots Partnerless";
  Duplighosts "Ultra Boots Spiny Surge (no lock)" / "Ultra Boots Bombette"; Final Bowser (Normal Boots) "Normal Boots Power Bounce
  cap" / "Normal Boots Goombario (untested)". Headings and turn lines unchanged.
- (5) Time Out wording: an edge press says "on the edge of the window: the video cannot tell ..." without "outside the window".
- Not done in v111: (nn) the Ultra Boots Laki Phase 1 tracker (needs Phase 1 clips: its Charge read in that arena, the Phase 1 cap
  damage; Phase 1 stays text lines, so it traps nothing); fb1145 T6's beeps / T7 count from the clip's audio; the Normal Boots
  Hallway carry (aa).

## Tests
`test_v111.js` (in run_suite.sh; fixtures/console_1115_jr.json, numbers only): jr1126 / jr1128 / x1024 / x1027 replayed at their own
clock (confirms on the console's frames within 1, the revives from the held states), x1133's HP drop and T6 plan with its marker,
the partnerless rearm, six6, the markers and their words, the (oo) press text, the labels, the edge wording. Page hook
`window.__tot.v111.ev` (tests). VERSION v111; version checks and default build paths moved.
Changed: test_console_1108 (a hit state is held at its death frame while the outcome is pending: the shifts stay apart that way).

Full `run_suite.sh` on the final v111 build (scratchpad/timeout_timer_v111 and timeout_timer; the maze TORCH=1 run skipped): fail only
the known torch_core, hw_v77, route_replay, session_plans, capture_replay.

# Time Out Timer v110: works straight after opening (the runner's defaults, per-fight corrections, a learned correction per lever); the Final Bowser input path 3-6x lighter; T5 a tracked step; the route list's star column, the Duplighosts' wording, the Normal Boots Goombario Final Bowser route and Ultra Boots Phase 1 (both untested) (Nov 15)

From the runner's console logs of Nov 15 (logs1115) and the emulator harness (numbers only; no clip, frame or picture committed).

## 00. (gg) v109 "it is skipping steps" (log v109a, Ultra Boots Final Bowser)
- 1025744: Jammin' Jelly's flash (base 90, 0.77 s after the Jelly's bar hide) triggered the reader on T3's step; v109's "T3 reads
  T4's Charge" moved the route to T4 on the raw trigger; 229 ms later the reader judged it no Charge (`chargeFalseTrigger`
  shapeBad 4) but the step stayed, and T3's Do Nothing close (1030744) was taken as T4's (T4 skipped too). Now: on T3 the step's
  first bar hide (3 s or more into the step: the Jelly's) blocks any burst within 3 s of it (`fb14BurstJelly`); and a burst that
  moved the route from a lever step and is then judged no Charge moves it back (`fb14BurstRolledBack`, the last burst restored).
  A real T4 Charge after a missed T3 Do Nothing (v109 (o)) still moves the route (its hide is the step's second).
- 981777: the log erased with the route on T1's Cloud Nine step from the attempt before; the new attempt's T1 Charge moved it to
  T2. Now a burst on T1's lever step more than 60 s after T1's Charge (`FB14_NEWATTEMPT1`; T1's Charge -> T2's is about 30 s) is
  the next attempt's T1 Charge: the tracker resets and the route goes to T1 (`fb14NewAttempt`, "a burst on T1's lever long after
  T1's Charge"). The 120 s rule (any step) stays.
- T2 (carried lock, plan 800, p 0.64, a 3-frame window, pressed 801 "works ✓", Bowser hit): a wrong-state case like section 1's;
  the carried states drew the rays but the coin had little to say (no fix; noted for the lock work).
- test_v110 section 4 (the log's T3 timing, the rollback, the stale T1 step, a T2 Charge 30 s after T1's still moving the route).

## 00b. (hh) log v109b ("turn 2 locked perfectly, but failed ... then the bounce never activated")
- T7 (the main bug): T6 dodged (`fb2Dodged`, 2877 states), then about 55 T7 replans at doubt 1 to the T7 confirm. The bar stays
  up through Bowser's T6 turn (24 s) and the 3 shines seen in it fit no state (the turn after the Close Call test is not in the
  model's coin, or its flashes read as shines): `fb2Prune` dropped every state on them. The coin now counts from the T6 outcome
  read (else 15 s after the confirm). Replayed (the log's T6 Charge read, confirm, shines, bar): 1951 states doubt 0.40 at 1265.0 s
  (a T7 plan: 7+ 0.45 with a perfect press, 0.23 with the spread), 93 states doubt 0.02 at 1268.0 s ("No edge": no 7 window in
  reach then); v109: 0 states, doubt 1 throughout (test_v110 5).
- T2: "No edge" (0.48 / 0.40), then a replan beeped 808 (1 frame, pp 0.506 just over blind 0.495, 0.41 with the press spread);
  pressed on 808, Bowser hit. The realistic chance must now clear blind too (`fb14UnderBlind` realistic).
- T3: the Jelly false burst of (gg) again (12 -> 13 on the raw trigger, two false triggers): the (gg) fix covers it.
- T4: "fresh, fits 6134, states 0": T3's close had been taken as T4's Do Nothing before any lock (the false burst above) and was
  replayed onto the new lock at F -507, before its Charge: every state dropped. A pending confirm from before the lock's Charge
  is now dropped (`fb14PendDropped`), and a lock that would end with no state keeps its fits (`fb14LockKeptFits`). (That Charge
  came after the Peach Beam: it was T6's, read on T4's step after the runner clicked back.)

## 00c. (jj) log jr1012 (Ultra Jr., jrfix 0)
- The revive carry did not engage: T5's Do Nothing read -2.00 (src screen), every carried state's roll at the read frames (-2..+1)
  dodged, Mario died (the "1" of 10 445 frames later): `jrReviveNone`, the carry ended, the bounce planned before the outcome
  stood unreplanned. Now when no state dies at the read frames but the death is seen, every state goes through the revive
  (`jrReviveAll`; the menu's coin weighs them) and the bounce plan is dropped for a replan, as with dead states. Not replayed on
  this log (no time left in v110): needs a replay of jr1012's T5 lock, inputs and shines.
- Timing: reads -1.83 (T3 Bomb, dodged though read as a miss), -1.31 (T4 Syrup, worked), -2.00 (T5 Do Nothing, died). Per lever with
  the earlier logs (true = read + s): Bomb jr0706 1-frame dodge s 0.29..1.29, jr0701 -0.25 dodged (3 frames), jr1012 dodged where
  the read said miss (s about +0.3 or more); Syrup jr0706 1-frame dodge s -0.23..0.77, jr0701 -0.71 died on the 60/40 window,
  jr1012 -1.31 worked; Do Nothing jr0706 +0.51 died and jr1012 -2.00 died (s between 0 and 1.5). One s for all Jr. levers still fits
  everything at 0.29..0.77; jr1012 alone leans later (about +1 for the Bomb) but its windows are not in the log. -0.5 kept; per-lever
  values need the clips' input display against the reads (not done in v110).

## 0. No settings to adjust (0a / 0b / 0c)
- (0b) Defaults = the runner's settings in all 11 logs of the day (they were identical): **off -4.5, voff -4, zoom 1.5 s,
  Duplighosts route Charge, Duplighosts goal "4 if 2+ frame window"** (the HTML had 0 / 0 / 3 s / RTA / Auto); every other
  setting already matched. Stored settings still win (the runner's page keeps his own), so nothing is migrated.
- (0a) Built-in press-read corrections per fight (`BUILTIN_FIX`; true frame = read - value, as the Settings corrections, which
  now default to 0 and add on top: the runner's stored jrfix 0 now means "the built-in value"):
  - **Jr. Troopa -0.5** (Ultra, partnerless and Normal Boots Jr.: jr_live's press read and carry, `jrFix()`). Re-fit on every beeped
    Jr. press of the day (read with correction 0, true = read + s): the 1-frame Close Calls bound s: jr0706 T3 -0.79 dodged (s in
    0.29..1.29), T4 -0.27 dodged (-0.23..0.77), T5 +0.51 died (s > -0.01 or < -1.01), jrg0753 T2 -0.40 dodged (-0.10..0.90); together
    s 0.29..0.77, centre +0.53. The rest agree at s = 0.5: jr0701 T4 -0.71 died on the 60/40 alternating window (lands on the 40%
    frame), jrg0753 T4 -1.35 / T5 -1.44 dodged where the neighbour frames work for most states, jr0701 T3 -0.25 dodged (3 frames).
    jrg0744's two Close Calls were wait-mode Charge confirms 112-115 frames before the beep (not presses on the beeps).
  - **Hallway 0**: hwg0759 T1 +0.63 dodged on a frame the read called a miss (s <= -0.13 if 1-frame) and Time Out +0.33 worked:
    two presses, against -0.5 if anything; the Normal Boots Hallway (seq nbhw) uses 0, not the Jr. value.
  - **Final Bowser 0** (v109: 13 presses, mean +0.28, sd 0.96: no bias beyond the spread), **Duplighosts 0** (no presses that day),
    **Time Out 0** (one press, +0.33, worked).
  - The beep side stays one offset (off): the corrections are on the read side because the reads, not the presses, were off
    (true Jr. presses sit at about 0 against the beeps once corrected).
- (0c) Learned corrections per lever: every lever now has its own record (`leverKey`: jr = every Jr. Close Call and Power Bounce,
  hw = Hallway Close Call / Time Out / Spiny Flip, dup = the Duplighosts' Do Nothing, fb14 / fb14sk as before, fb2 T6 on fb14's),
  the last 8 presses on the beeps, -mean x n / (n + 4), at most 1.5 frames, 0 until 4 presses: a fresh page starts at the built-in
  values. The zero-wait plans (Jr., Hallway Normal Boots, Duplighosts), the Ultra Hallway Time Out and the generic planner shift
  their beeps by it; jr_live records its presses in it (with the built-in correction, so the learned part starts near 0). Those
  presses no longer go into the global Calibrate list (the Beep offset's), as Final Bowser's did since v87.

## 1. Final Bowser lock quality
- Live claims against Bowser's outcome on the pressed frame (logs1115, T1-T4, 19 presses): claimed 0.5-0.6: 1 of 5 missed
  (fb0709 T2 pressed +1.86 off a 2-frame window, fb0722 T2 coin-warned, fb0727 T3 6 states, fb0731 T3 1-frame); 0.6-0.7: 5 of 6
  (one unknown); 0.7+: 7 of 7. The v109 rules (fb14UnderBlind, the 1-frame anchor rule) already turn the first group's shapes
  into "No edge" / 2-frame picks; v110 changes no claim.
- The T1 coin split's 1200 cap (`fb14SplitCoinOut kept 1200 of 3104-40396` in every T1 lock of the day): measured, not raised.
  - Offline console replays of all six FB logs (`chgReplay` of the kept Charge reads, the logged inputs, shines and bar
    stretches; the share of the states for which the pressed frame works, against the outcome): combos 1200 / 4800, cap
    12000 / 30000, splits 48 / 200: log-likelihood -27.1 / -27.7 / -25.1 / -25.1 over 19 presses; at T1 (the cleanest replay) the
    pressed frame's share moved by at most 0.05 (fb0718 T1, a hit: 0.79 / 0.75 / 0.78). No consistent gain.
  - Emulator (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 PLANCHECK=1 KEEP=1 MARIO_HP=10, b13, T1, Xvfb :95
    800x600x24): 1234abcd live: the true split was combination 1701 of 29712, cut by the 1200 cap (`fb14TruthLock inFresh false`);
    the same kept frames fed again (paired, `FB14CFG`): the true combination ranked 297 / 3 / 75 / 759 on four runs (1200 / 2400 /
    4800 / 4800 + cap 24000), in the fresh set every time, plan claims 0.74-0.78; 2b7e1516: in the lock (rank 9 of 1296). The read
    itself (which pictures land) moves the rank far more than the budget does; both plans' frames made Bowser miss (PLANCHECK).
  - So the budgets stay 48 / 1200 / 12000; `window.__fb14cfg` (`fb14K`: combos, maxh, maxc, av) and `FB14CFG` (test_fb14_page.js)
    are kept as diagnostics for the next run of the harness.

## 2. Lag
- `fb14Input` (each confirm) cloned every state x every shift (12000 x 5-7) and keyed each with a long string for the cap. Now
  only the (state, shift) pairs the cap can keep are cloned (the threshold is lowered while merges leave the cap short: the same
  states as before, test_v110 1), and the key is a 53-bit hash of the same fields (`fb14Key`). fb0718 T1 replayed (12000 states,
  same machine): Cloud Nine 339 -> 108 ms, the skip 457 -> 90 ms, a Do Nothing 495 -> 74 ms. `fbRi` keeps its divisors.
- `fb14Prefetch`: between ticks the states are stepped toward the same horizon the next tick / confirm uses, at most 4 ms a
  picture, so a plan or confirm finds them there (stepping 200 frames of 12000 states was 220-270 ms inside the plan).
- Not moved off the thread: the plan's share runs (300 sampled states over the window, 140-250 ms per (re)plan). A Worker needs
  the states on its side (structured clone of 12000 objects per input) or an async plan path the tests and the beep series rules
  do not have yet.

## 3. (cc) Final Bowser T5 (Peach Beam) as a step
- T5 has a step ("Peach Beam: nothing to time", no star; the turn text unchanged). The route enters it when T4's screen closes; it
  has no Charge reader (the v109 base-70 guard stays); it goes on to T6 once the bar, after a hide 3 s or more into the step (the
  Peach Beam's confirm: the bar is up from T4's confirm through Bowser's T4 turn into the Peach Beam menu, 16 s in fb0731), has
  been back 30 frames (`fb14T5Watch`, `fb14T5Hide` / `fb14T5Done`). The T6 step index moved by one.
- Bowser's T5 action as evidence: **not usable with the current model.** From the Peach Beam confirm to the T6 Charge's rays the
  page models only how many random numbers are drawn (FB14_T5: 8540-9420 = frames + steps, t5_steps.py: Close Call 8654-8764,
  Bowser's hit 9116-9351), not where his T5 AI draw falls in it, and the draws after it depend on the attack's animation. The T6
  Charge lock then pins the seed exactly (fb0731: 4 hit pairs, 2 states), so his attack could only prune the 1806 pre-lock
  candidates, not raise the T6 / T7 chance. Needed to use it: the T5 turn frame by frame in the emulator (the Peach Beam's draws per
  frame, Bowser's T5 AI frame and each attack's draws: a debug-core log like t14_log.py for T5).

## 4. (dd) The visible random outcomes, by fight
| fight | outcome | used | what it tells | to use it |
|---|---|---|---|---|
| all | the coin's shine (HUD) | yes, every carry | the coin phase and a few bits a shine | - |
| all | Charge / Super Charge rays | yes (the locks) | the seed (32 bits) | - |
| Final Bowser T1-T4 | his attack: fire / claw / slam (`fb14Attack`) | yes (fb14Evidence) | ~1-1.5 bits a turn | - |
| Final Bowser T1-T4 | the lightning bolts (`fb14Bolt`) | yes (soft, v103) | the phase pair | - |
| Final Bowser T1-T4 | Close Call / hit (HP watch) | yes (`fb14Hit`, the missed turns) | 1 bit a turn | - |
| Final Bowser T5 | his attack after the Peach Beam | no | ~1.5 bits, but no frame model of T5 | the T5 emulator log (section 3) |
| Final Bowser T6 | Close Call / hit (`fb2HpWatch`) | yes (v108) | 1 bit | - |
| Final Bowser T7 / Jr. / Hallway | Power Bounce bounces (cap count) | no (the fight is over) | - | - |
| Jr. Troopa | Close Call dodge / death (`jrOutcome`) | yes | 1 bit a turn | - |
| Jr. Troopa | his attack choice | n/a (one attack) | - | - |
| Hallway Bowser | his attack (claw / slam / fire / Spiny) | partly (the Close Call outcome; the HP roll hwHpCheck) | ~1 bit | his attack read from the picture (as fb14Attack); not built |
| Duplighosts | which ones copied (the 4 outcomes) | yes (the Do Nothing's outcome ends the fight's plan) | 4 bits, after the lever only | - |
| all | damage numbers | no | none (damage is fixed, no random part on this route) | - |
| all | sparkle / particle effects (Charge, Syrup, Whacka) | modelled as draws, not read | (their counts are fixed) | - |
| Normal Boots FB | Star Shield choice (fbnbAi) | no (route untested) | ~1 bit a turn | the route's clips (section 6) |
None of the unused ones is cheap and reliable today: the Hallway attack read needs a classifier on Hallway clips (the FB one
reads FB's arena), the T5 attack needs the T5 model. Nothing new was added in v110.

## 5. The route list
- The star column (the runner's screenshot: a long Duplighosts line wrapped and its star sat above the box): each turn is a no-wrap
  flex row, the star (or the same blank spacer) a fixed 1.1em column, the box takes the rest and wraps inside (test_v110 3:
  star.right <= box.left and the star inside the box's height for every row, all boxes on one left edge, at 1280 and 360 px).
- (ee) Duplighosts (Charge route), the runner's wording: "T1: Charge; Do Nothing" (starred) and "T2: Jump x2; Power Bomb" (no
  step). The Normal Boots Duplighosts section differs and is unchanged: "T1: Charge; Bombette Do Nothing on the beep - 3+ Transform
  (4 ideal: 3 costs 2 damage)", "T2: Power Bomb; Jump x2 on the one that did not transform", "T3: Jump x1".

## 6. (bb) Normal Boots Goombario Final Bowser (Settings: Final Bowser route (Normal Boots) -> Goombario; untested)
- The runner's texts verbatim (Phase 1 T1-T3, Phase 2 T1-T8; test_route_texts.js); the timed turns (Phase 2 T2-T8) starred, their
  steps say "untested: not beeped yet" and beep nothing. The v85 cap route stays the default.
- Needed to model it (console clips with the session log, input display and status bar visible): one whole phase 2 of the route,
  ideally two, one with a Close Call missed; at least the T2 Super Charge (the read in this arena with Goombario out), Goombario's
  Charge box A and Bowser's attack after it on 3+ turns, the T4 Headbonk turn, the T5 Jammin' Jelly and the wave, and the T8 Power
  Bounce with its count. Or in the emulator: the route from a phase-2 Normal Boots state with Goombario (fb2_route/nb_p2_state.py).

## 7. (ff) Ultra Boots Laki Final Bowser, Phase 1 (untested)
- Shown as "Ultra Boots Laki Final Bowser", "Phase 1:" T1 / T2 (starred) / T3, then "Phase 2:" over the unchanged T1-T7 (texts
  pinned). Phase 1 is text lines, not steps: steps there would hold the route on Phase 1 with no reader that knows Phase 1's
  Charge, and the Phase 2 T1 Charge (the lock everything hangs on) would be read only after a click. Nothing is beeped.
- Damage (formula of hw_ub_cc: 3 + charge + rush - defence 1, one less a bounce, at least 1; NOT seen on console): Phase 1 T2 with
  one Charge (+3, no Danger): 5,4,3,2,1,1,..; Phase 2 T7 (README fb2_route: a 15 first hit): 15,14,13,...
  | Phase 1 cap | 3 | 4 | 5 | 6 | 7 | 8 |
  |---|---|---|---|---|---|---|
  | Phase 1 damage | 12 | 14 | 15 | 16 | 17 | 18 |
  | T7 damage needed (the runner: 3 + 7 kills exactly, so 96 in all) | 84 | 82 | 81 | 80 | 79 | 78 |
  | T7 cap needed (6 bounces = 75, 7 = 84) | 7 | 7 | 7 | 7 | 7 | 7 |
  By the formula no Phase 1 cap lets T7 need fewer than 7 (a 6 at T7 needs 21 from Phase 1); the T2 step says so ("aim 3+").
  If Phase 1's bounces hit harder than this (another Charge, Power Rush in Danger, a different defence), the table changes: one
  console clip of Phase 1 T2 with the damage numbers settles it. The runner's "aim high" default is not built (nothing is beeped).
- Carrying Phase 1 into Phase 2: not possible now (the Star Beam and the phase change are not modelled; Phase 2 T1's Charge
  locks fresh as before). Needed: Phase 1 renders / clips (its Charge read in that arena, Bowser's Phase 1 turns, the Star Beam).

## 8. Not done
- (ii) strip markers (not built: out of this version's budget). The runner's spec, for the next version: at most one marker, above
  the aimed frame's cell, on every strip (Jr., Duplighosts, Time Out, fb14, fb2): a gold ★ when the plan is confident (realistic
  p >= 0.80 and a window of 2+ frames), a gold coin when it is a coin flip (p < 0.60 or a 1-frame window, likelyText's "coin flip"),
  nothing in between. Duplighosts: ★ if 3+ is confident, ringed white if the 4 is too; a gold coin if 3+ is a coin flip; a
  white-ringed coin instead of the ★ if 3+ is confident but the 4 a coin flip (p4 < 0.60, pp4 < 0.75 or a 1-frame white box), the
  status saying "3+ SOLID 94% · 4 is a coin flip (26%)". dup1015 (1 frame, p 0.53, p4 0.26, pp4 0.48): the gold coin. One test.
- (3) aa, Normal Boots Hallway T3-T5 carry: Time Out's draws and Bowser's stopped turns after it (T3 / T4) are not in the core
  (TURNS has no to_nb), so the carry cannot step through T2's Time Out; needs a debug-core log of T2 Time Out -> T5 Power Bounce
  on boss_2302_goomba (or console clips of T3-T5 with the log). T5 keeps its coin plan.
- (5) the Time Out "outside the window" wording.

## Tests
`test_v110.js` (in run_suite.sh): a fresh page's defaults, built-in and learned corrections (cap, per lever, Normal Boots Jr. vs
Hallway), fb14Input's pre-filter against clone-all-then-cap, the T5 step (order, no reader, the move to T6, no star), the star
column at 1280 / 360 px, the Normal Boots Goombario route, Phase 1, the Duplighosts lines. Changed: test_route_texts (the new
texts), test_v109 (the Duplighosts default and a text-only starred turn), test_v107 (jrfix through jrFix), test_console_1107
(the Duplighosts T1 text), test_fb14_page.js (FB14CFG, diagnostic). VERSION v110; version checks and default builds moved.
Changed for the new defaults / corrections: test_press_lever (every lever keyed), test_plan_keep, test_dup_plan, test_nb_route
(the old defaults set where they test them), test_console_1108b / test_console_1110 (jrfix 0.5 cancels the built-in, their reads
are pinned raw; the press goes to the lever's record), test_nb_cc_page (BUILTIN_FIX.jr 0 for the test), test_console_1112 (T5's
step), test_v108 (the dodge read's time), test_fb14_v101-v105 (version and settings patterns).

Full `run_suite.sh` on the v110 build (scratchpad/timeout_timer_v110 and timeout_timer; the maze TORCH=1 run skipped): fail only the
known torch_core, hw_v77, route_replay, session_plans, capture_replay, plus 13 tests that pinned the old defaults or raw Jr. reads
(listed above), all passing after their updates when rerun on the final build (with test_v106-v110, test_route_texts, test_jr_plan,
test_jr_restart, test_console_1107, test_fb2_v97).

# Time Out Timer v109: Jr. Troopa's missed Do Nothing and the T5 revive carried, solid windows; Final Bowser step tracking (one confirm per screen, T3 -> T4's Charge, no Peach Beam trigger), the press on the strip (Nov 15)

From the runner's console logs of Nov 15 (logs1115: jr0701, jr0706, fb0709, fb0713, fb0718, fb0722, fb0727; clips read for numbers
only, nothing committed but numbers).

## 1. Jr. Troopa T4 (jr0701): "a frame early", on off on off on
- The clip (60 fps; page = clip + 16.184 s from the 9 bar hides, fit error 3 ms in all): the overlay's A lit 111 ms after the plan's
  press time (T3 Bomb 143 ms, Power Bounce 85 ms); the page read the Syrup confirm at -0.71 (Bomb -0.25, bounce -0.97). The
  overlay and the reads agree within the overlay's half-vblank jitter, so the press was read at frame 664 for a target of 665: one
  frame early, as the runner says.
- The plan (665, pp 0.59, p 0.486 with the runner's spread rms 1.23) stood on 2 states, 60 / 40, one frame apart: frames 663 / 665 /
  667 work for the 60% state, 664 / 666 for the 40% one; the strip (share >= 50%) showed on off on off on. 0.486 is the right chance
  for that pattern (0.6 x 0.494 + 0.4 x 0.456; the islands two frames apart catch some of the spread) and the next window, a solid
  2-frame run 29 frames later, was 0.473: by the score the pick was right, and the press landed on the 40% state's frame.
- Fix (`ppPick`, solid): a wider run whose frame is within `PP_SOLID_TOL` (0.02) of the pick with the press spread takes it, up to
  "Wider window up to" (Close Calls, Do Nothing, Time Out; not Final Bowser T1-T4, whose anchor rules stay). jr0701 T4 would have
  aimed at the 2-frame run (0.473). It costs at most 0.02 of the modelled chance and holds when the press is a frame off for a
  reason the symmetric spread does not model (a bias, a reading lattice); an island does not. jr0706's "prefer wider over 2-frame
  windows when p is close" is the same rule.
- The press timing: both logs ran with **Jr. Troopa correction 0 and Press check correction 0** (the logs' settings), not -1. The
  outcomes against the reads (true = read + s): jr0706 T3 -0.79 dodged and T4 -0.27 dodged on 1-frame windows, T5 Do Nothing +0.51
  died; jr0701 T3 -0.25 dodged (3 frames), T4 -0.71 died (the 60 / 40 window). They fit s = +0.29 .. +0.77, i.e. Jr. Troopa
  correction about -0.5 (-1 reads jr0706 T4 at +0.73, just outside, within the reading's half-frame lattice). The beeps themselves
  are centred (the Bomb / Syrup presses sit at about 0 true); the Do Nothing at +1. No default changed.

## 2. Jr. Troopa T5 (jr0701): the route did not move on, a 3 cap
- The clip: the T5 Charge locked at page 94.31 s; Bombette's Strategies box was up **8 frames (133 ms)**, 93.95-94.08 s (at 10 HP
  after the T4 revive there is no roll, so the runner did not wait). A target screen's close counted only after 200 ms up (cat S),
  so the Do Nothing was never read; at 10 HP neither Do Nothing nor Jr. Troopa's turn hides the bar, so nothing else read it. The
  route stayed on T5; the runner stepped to T6 by hand; the tracker had no Do Nothing (and its Jr. Troopa turn draws) and planned
  the bounce at 405, "5+ 98.5%". Then the bounce's target screen closing was taken as the missing Do Nothing (c 407, after the
  bounce at 404). The runner pressed 404 (err -0.97): 3 bounces.
- Fixes: on a Jr. Troopa (and Final Bowser) Strategies step 2 game frames up count (`closeMinMs`); a shorter close is kept
  (`V.shortClose`). A step forward by hand past unread confirms (`jrStepGap`; also a bar hide at 10 HP while Do Nothing is still
  expected, which is the next confirm) puts a kept short close in as the Do Nothing, or marks the carry lost and says which confirm
  was not seen ("No edge: the seed was lost: T5 Do Nothing was not seen (stepped on by hand) ..."): never a plan from states that
  lack an input. A close on a non-Strategies step is never taken as the Do Nothing (`jrCloseNotStrat`).
- Replayed (test_v109 section 3, the T5 lock and shines): stepped on by hand, no plan and the reason; with the Do Nothing at the
  clip's close (c 101) the bounce plans at 420 (5+ 0.94, 6+ 0.61) and **the frame the runner pressed, 403, gives 4 or fewer for 100%
  of the states** (v108 without the Do Nothing: 5+ there): the model agrees with the 3 cap.

## 3. Jr. Troopa after a T5 death (jr0706): the bounce carried through the Life Shroom
- Live: the T5 Do Nothing (+0.51 on a 1-frame window) died; the bounce plan made before the outcome went to doubt 0.99 ("No
  edge"), the HP read (443 frames after the confirm) ended the carry, and the T6 step said nothing more; blind, 4 bounces.
- Now (`jrReviveCarry`, lifeshroom/README.md: death = roll + 27, the menu 399 frames later, 933-939 RNG steps in between, 935 in 11
  of 27): the states whose roll killed Mario are stepped to the death, then each step count 932-940 (weighted as the sweep) x the 48
  coin phases at the menu starts a state; the menu's coin weighs them; background 15%. Only after T5 (T3 / T4 deaths: the next
  Charge locks again). jr0706 replayed (section 4): 752 states, at 0.8 s after the HP read the bounce plans at 715, 5+ 0.95, 6+
  0.64, 2.1 s ahead (the runner pressed 2.5 s after the read; the model gives his frame 4 bounces for 40% of the states, he got 4).
  Not checked on console.

## 4. Final Bowser T2 (fb0709): a reachable target swapped for a worse one
- Live: plan 770 (p 0.63, 2-frame); 0.6 s later the states narrowed (114 -> 32), 770 re-scored 0.994; `fb14Refine` dropped the plan
  to replan, but 770's first beep was 0.15 s away, inside a new plan's own lead (`FB14_PLAN_MS` + the countdown), so the replan
  could not reach it and `fb14Anchor` took 792 (0.51); 770's series was cancelled before it began. The runner pressed 794 (+1.86):
  hit.
- Fix: a refine runs only while a new plan can still aim at the planned frame (`reach`); otherwise the plan, which holds, keeps its
  frame and beeps (`fb14RefineKept`). fb0713's T1-T4 plans (0.64 / 0.81 / 0.80 / 0.97) were all first plans or same-frame refines.

## 5. Final Bowser T4 (fb0709): beeps stopped 0.19 s before the first
- After the post-hit fresh lock (plan 229, 0.77), its first shine "confirmed" it (`fb14FreshConfirmed` takes any shine) while the
  weighing put the doubt at 0.554, just over `FB14_EDGE_OFF`; 229 re-scored 0.626 (drop rule: >= pp - 0.25 = 0.636), 7 ms too late
  to replan: all 3 beeps cancelled (`beepsCancelled n 3` before the first): the runner got no beeps, pressed 229 (+0.29) anyway,
  Bowser missed. Fix: too late to move, a frame still `FB14_KEEP_EDGE` (0.05) over blind and over the edge setting keeps its beeps
  (`fb14KeptLower`).

## 6. Final Bowser T3 / T4 under blind (fb0727)
- T3: Bowser's attack cut the carried states 132 -> 6; for them a 5-frame window (0.82), but every state the coin had not ruled out
  gave 0.435 there (fb14Broad), under blind 0.495; planned anyway (the edge check ran before the broad cap). Pressed 1305 (-0.97),
  hit. Now a plan whose claim is under blind is "No edge" (`fb14UnderBlind`). T4 (fresh after the hit): 200, 1 frame, 0.63, pressed
  199.38: a coin flip, honest.
- 1-frame picks (fb0727, fb0731 T3: `fb14ReplanNear` to a 1-frame 695 at 0.55, pressed on target, hit): in `fb14Anchor` a 1-frame
  pick gives way to the nearest frame of a 2+ run within `FB14_ANCHOR_RTOL` of the best realistic chance (a first plan and the
  anchor rule otherwise as v96-v106).

## 6b. Final Bowser T7 (fb0731): 9 s of "No edge" before the 7 window
- After the T6 dodge (14 states, doubt about 0), every T7 plan from d 452 to 745 had no frame in the next second giving 7 for 40%+
  of them (p7 0, 6+ 0.25-0.5); at d 746 one gave 7 for all (pp7 0.999; with the spread 0.50, 1 frame). The window was real; the
  page now says how long until it ("Waiting for the next 7-bounce window, in about N s: stay on the target screen for its beeps",
  looked for up to `FB2_T7_AHEAD` 600 frames).
- No `fb2Dodged` / `fb2HitSeen` in fb0731: the HP watch (v108) waits for the "1" of 10 HP, and Mario was not at 10 there (two hits
  earlier, T1 and T3); the route went to T7's confirm 20 s after T6's, before its 25 s "unread" log. The watch still assumes 10 HP.
- fb0731 T1: fresh lock, 388-389 (0.68), pressed 389.32 (inside), hit: the lock (or the 32%); the T1 fresh lock's coin split keeps
  1200 of up to 15000 states (see (m)).

## 7. Final Bowser step tracking
- fb0718 (j): T3's Strategies box close read twice, 317 ms apart (the page was ~300 ms behind: `fb14Input` on 12000 states runs on
  the confirm), the second taken as T4's Do Nothing: T4 skipped, never planned ("no wave"). Now a close within `FB_RECLOSE_MS`
  (1.5 s) of the close that moved the route is the same box (`closeTooSoon`). A step back by hand onto a lever whose confirm was
  read plans it again (`fb14ConfirmUndone`; the false input stays in the carry, the coin weighs it).
- fb0722 (o): after the T2 hit no plan, T3's Do Nothing pressed at once: its box was too short (the 200 ms rule, now 2 frames), and
  on T3's step no Charge reader ran (T3 has no Charge), so T4's Charge never moved the route: stuck on T3. T3's lever step now reads
  T4's Charge (`chgProfNow`: fb1), whose burst moves the route (`fb14StepByBurst`).
- fb0722 (p): Peach Beam's flash triggered the T6 reader (base 29.6, m 39.5); 87 frames later a close read as T6's Do Nothing moved
  the route to T7. Every console Final Bowser lock of Nov 9-15 started at base 81-85 (fb1) / 81-96 (fb2), false triggers 30-63:
  `CHG_FB_BASEMIN` 70. Without a T6 lock a close before `FB2_PMIN` - 20 (110) frames is not the Do Nothing (console 149-392).
- fb0722 (q): a step back by hand to T6 re-arms its reader (`fb2Rearmed`, chgReset), so the real T6 Charge locks.
- fb0713: T6 planned 1 frame at 0.49 after the T5 miss, steps 14 -> 15 by hand, then 15 -> 16 on a close: nothing wrong found.

## 8. The press on the strip, T6 / T7 strips
- (h) A Final Bowser lever press (T1 skip, T2-T4 Do Nothing, T6) keeps the plan's frames, its window and the measured frame
  (`pressShow`): the strip shows them after the route moves on, the frame hit green (works for most states) or red, "you ✓ / ✗",
  until the next plan beeps (2 min at most); the Press check row is coloured with ✓ / ✗ as the other fights'.
- (f) fb0709 T6 "no track was shown but it beeped" (and fb1153): fb2's plans carried `tab: []`: nothing to draw, ever. T6 / T7
  plans now carry the per-frame share (>= 50%) on a clock whose frame reaches the now-line at its press.

## 8b. (u) Jr. Troopa: Ultra Boots Partnerless (the runner's route, "it might be faster. bombs are slow")
- Settings → Jr. Troopa route → "Ultra Boots Partnerless" (`jrroute` = `pl`, kept with the other settings). The route list shows
  "Jr. Troopa: Ultra Boots Partnerless" and the runner's 7 turns verbatim (pinned in test_route_texts.js).
- Steps: T1 Charge (the lock) + Do Nothing (no roll), T2-T5 Do Nothing on the beep → Close Call (`jrcc_nothing`), T6 Whacka + Do
  Nothing (nothing to time), T7 Power Bounce → 6 (`jrpb5`, the 6 run). The carry (`JR_SEQ_PL`) reuses measured pieces: Super
  Charge, Maple Syrup (`nb_syrup`, 10 sparkles on +118), Whacka's Bump (`jr_whacka`), Jr. Troopa's hit with no roll
  (`jr_nothing_hit`, +53) and the Close Call on Do Nothing + 26 (`jr_nothing_cc`); a death leaves the next turn at 10 HP (no roll).
  The route moves on the Charges' bar hides and the Strategies boxes' closes as the Bombette route.
- **Not checked (marked "untested" on the option and T1's step):** Mario's own Do Nothing (no partner) was never run in the emulator
  nor seen on console; its Close Call frame is taken as Bombette's (+26), its Strategies box as Bombette's (cat S: the runner saves
  that screen once), and whether Jr. Troopa's turn hides the bar after it is unknown. Also T1's / T6's hit draws at the HP this
  route has there, and Maple Syrup / Whacka's Bump as Mario's first action of a turn (measured as items, not in this order). Needed:
  one console clip (input display + status bar) of the whole partnerless fight with its session log, ideally two (one with a T2-T5
  death), or the emulator run of the route from a T1 state with Bombette left out.
- test_v109 section 7: the option, the 7 turns, T1's Do Nothing moving the route, T2-T5's Close Calls and T7's bounce planned from
  a known seed (unit level, jrPlanAt).

## 8c. (v) Normal Boots Jr. Troopa (jrg0744, wait mode, Jr. Troopa correction 0 in this log too; jrfix applies to every Jr. profile,
the Normal Boots ones included: jr_live's press read and carry)
- T2 / T4: the page read Goombario's Charge confirm at c 111 / 110, 115 / 112 frames before the beeped frame (225 / 222): in wait
  mode that confirm is the lever, and it came 0.3-0.6 s after the plan, 2.5 s before its first beep. The bar hid then (the log's
  reads, two of two); the runner did not wait. The strip now says, on a wait-mode plan, "HOLD on Goombario's Charge target screen:
  confirm it on the 3rd beep, not before".
- `jrCarryEnds why death`: at 3 HP a missed Close Call is a death (the Life Shroom revive; the "1" of 10 HP read 427 / 441 frames
  after the confirm), not a plain hit: the label is right. The carry now goes on through the revive on this route too (wait mode:
  the roll on the confirm + 133 + 29, death 27 later, then the 933-939 steps), so T3 / T5 can plan from it (Maple / Goombario's
  Charge at 10 HP, no roll) - not checked on console.
- T6 -> T7 by hand (Whacka, then Do Nothing unread): the 2-frame Strategies rule and `jrStepGap` (a hide while a no-roll Do Nothing
  is expected is the next confirm; a step by hand puts a kept short close in, or says the carry is lost) as jr0701.

- (x, jrg0753) Wait mode costs time: the beeped press is Goombario's Charge confirm, so the runner holds on its screen until the
  planned frame. A wait-mode Close Call now aims at the earliest frame within `PP_WAIT_TOL` (0.05) of the pick with the press
  spread, and the strip says how long to hold ("... on the 3rd beep, not before (in N s, 3 beeps)"). It saves up to the extra-wait
  window (1 s) per Close Call where an earlier frame is nearly as good; most of the hold (the menu, the beep lead and the 3-beep
  countdown, about 2.5 s) stays. Not measured on the logs (the plans' earliest frames are not logged).
- (y, jrg0753) T6 -> T7 by hand again: covered by the 2-frame rule and `jrStepGap` (test_v109 6c: Normal Boots T6's Do Nothing
  close moves the route to the bounce).
- (z) Jr. Troopa correction applies to every Jr. profile (jrcc_gch / gchw / hb / pb5n too: jr_live's `jrPress` and `jrApply`), and
  "works" is judged on the corrected frame. jrg0753 (correction 0): -0.40 / -0.31 / -1.35 / -1.44, all dodged; the -1.35 was a
  1-frame window at pp 0.96 whose neighbours worked for most states (p 0.82 with the spread), so it does not pin the shift. With
  section 1: true = read + about +0.3 .. +0.8, a correction of -0.5 to -1.

## 8d. (w) After Erase log, nothing (logs 07-48-18, 07-49-56)
- Both logs hold only `logErased` (and hand steps) through whole fights on the clip. `eraseLog` only empties the log's arrays (the
  same arrays: test_v109 6b logs on after it). The jrg0744 log before them ends at jrEnd (2701.2 s) and the next erase counted 2
  events more: the page stopped reading pictures right at that fight's end, before any erase. shared/capture.js's loop called
  `onFrame` and then scheduled the next frame: one exception in `onFrame` ended the loop until a reload. Now the next frame is
  always scheduled and an error is logged once per message (`frameError`, with the first stack lines), so the next log names it.
- A watchdog (`capWatch`): with a capture started (not stopped by hand), no new picture for 3 s, or the track ended / not live:
  a red "Not seeing the game - ..." banner with Restart capture, and `captureStalled` (why, readyState, muted, the last picture's
  age, document.hidden, frame errors). It first starts the picture loop again (`captureLoopRestart`), the banner 3 s after if that
  did not help. Uncaught errors and rejected promises go into the log (`pageError`).
- The exception, found (test_v109 6d): after a fight ended (`jrEnd`, JRT.on false) `JRS()` fell back to the route step's sequence
  while `JRT.out` / `JRT.origin` still held the finished fight's confirm numbers; `jrStatusLine` (the Charge panel, drawn from the
  picture path) read `JR_SEQ[k]` for a Normal Boots k past its end and threw on every picture: the loop died at the Normal Boots
  fight's bounce (13 confirms against the Ultra sequence's 11), for every fight after until a reload. `JRS()` keeps the finished
  fight's sequence until `jrReset`, the panel's reads are guarded, and the loop survives any such error anyway.

## 8e. Normal Boots Hallway (hwg0759)
- The T1 Close Call (+0.63, read "works false", dodged) and T2 Time Out (0.83, +0.33) worked. `jrEnd` after Time Out said "the fight
  is over (Power Bounce confirmed)": the Hallway sequence ends at Time Out (T3-T5 are not tracked). The message now says so.
- (aa) not in v109 (planned for v110): T3 / T4 steps carried (Maple Syrup, Goombario's Charge confirms, Bowser's turns), T4's
  Super Charge rays relocking, T5's Power Bounce 6+ from the carry. Goombario's Charge pins nothing by itself: its sparkles are
  modelled draws (`nb_gch`: energy_in_out on +14 / +17, the same random effect as Mario's Charge but not read from the picture),
  so its confirm frame feeds the carry as an input; only Mario's Super Charge rays are read to find the seed.

## 9. UI
- (r) A star left of every turn the page times (a beeped lever), outside the clickable chip; the turn texts are unchanged.
- (i) Erase log erases at once (no confirm, no undo); (s) Reset seed / Erase log say "Seed reset ✓" / "Log erased ✓" for 1.5 s.

## Measured, not changed
- (g) Final Bowser presses, Nov 15 (13 on the beeps): mean +0.28, median +0.23, sd 0.96 frames; T2 alone +1.86 / +0.89 / -0.65 /
  -0.62 / -0.62. No Final Bowser bias beyond the spread. The repeated -0.62 / +0.38 / +1.88 are the reading's lattice (the 60 fps
  capture against 30 fps game frames: readings fall on half-frame steps with a fixed phase), not an offset: a reading of -0.62 is a
  press anywhere in about -0.87 .. -0.37. pfix stays 0.
- (k) fb0718 T3: 710 (0.57) refined, the replan's 740 refused (its series had begun), 710 kept; 0.2 s later 710 re-scored 0.379
  (no shine or bar event in between: the attack evidence's cut, 3403 -> 2662 states, re-weighed) and the series was stopped
  visibly (`beepsStopVisible`, 619 ms left), then 786 (0.60) beeped and worked (+0.18).
- (l) The lag on T2 / T3 (fb0718): `fb14Input` on 12000 states ~230-330 ms at each confirm, `fb14Plan` 140-160 ms per (re)plan,
  `fb14Lock` build 156 ms, on the main thread (the beeps are audio-scheduled and keep time; the strip and the screen reads stall).
  Not moved off the main thread in v109.
- (m) fb0718 T1: the fresh lock's coin split kept the 1200 cap of 14976 (`fb14SplitCoinOut`): the lock budget (v105 root cause 2)
  can cut the truth; the T1 plan (393, 0.68) was pressed on target and Bowser hit. Not changed.
- (n) fb0722 T2: carried (M 613) but the coin disagreed (doubt 0.652, `fb14CoinWarn`), plan 809 at 0.54, 1 frame: a warned
  coin-flip plan ("WARNING: the coin disagrees ..."), pressed -0.62, hit.

## Tests
`test_v109.js` (in run_suite.sh): the solid rule, the short-close thresholds, jr0701 T5 replayed (gap / short close / the bounce
screen), jr0706's revive carry and plan, the Final Bowser step rules (re-close, T3's Charge reader, base 70, early T6 close, T6
re-arm, step back), pressShow / strip state / Press check colour, the stars, Erase log and the buttons, the log going on after Erase
log, the capture watchdog (loop restart, banner, pageError), a whole Normal Boots fight with no exception in the picture path, the
Normal Boots T6 -> T7 step, the partnerless route, and the refine / stop / T6-T7 tab / wait-mode rules in the source. Changed:
test_v106 (Erase log: one click, no confirm), test_fb14_v92 (a close 1 s after the step's own: lastStepClose cleared),
test_console_1107 (the star before a turn's chip), test_route_texts (the partnerless route). VERSION v109; version checks and the
page tests' default build moved to v109.

Full `run_suite.sh` on the v109 build (scratchpad/timeout_timer_v109 and timeout_timer): fail only the known torch_core, hw_v77,
route_replay, session_plans, capture_replay (and the maze TORCH=1 hang, stopped). It also failed test_zw_mix (the wait-mode rule
had been put into mixPlan, a ReferenceError on every Time Out plan: moved into zwChoose; it was in commits 93bd58e-bdcb141 on
origin for a while), test_console_1107 (the star), test_console_v95 (the T7 text kept "No edge, press normally"), and under load
test_strip_geometry / test_beeps_window; after the fixes these and test_v109, test_v106, test_route_texts pass alone.

# Time Out Timer v108: a beep series keeps its target to the confirm; the T6 outcome read before T7; the post-hit fresh lock's menu coin; the emulator harness back (Nov 14)

From the runner's console logs of Nov 14 (logs1114: fb1157, fb1203, fb1516, fb1542, fb1548; numbers and event names only).

## 1. Beeps: one target per series, nothing new before the confirm (fb1548 T4, 2513.1-2515.0 s)
- Live (v106/v107): the plan for 213 (3-frame window, 0.63) beeped. `fb14Refine` dropped the plan (`st.plan = null`) to replan,
  the replan returned early on a "WAIT, searching" path (the Charge reader re-armed after the lock) and left no plan while 213's
  beeps were scheduled. With no plan the v106 guards (`seriesHold`, `fb14ReplanHeld`: both need `st.plan`) did not hold: a
  replan picked 231 (`fb14ReplanNear`; its beeps refused, `beepsSeriesKept`, `fb14PlanNoBeeps`), then 255 (`fb14ReplanMoved`),
  whose series began 18 ms after 213's last beep, before the confirm was read (F 213, logged against "planned 255", err -42).
  The runner heard 3 beeps, then new ones.
- Now: `playBeeps` binds the series to the plan that made it (`st.series`); while the series plays and for `BEEP_QUIET_MS`
  (0.8 s, the confirm read window) after its last beep, `seriesHold` keeps that plan (one dropped or replaced meanwhile comes back,
  `seriesPlanKept`; the T1-T4 panel's plan too), for fb14, fb2 and the generic planners alike; `playBeeps` starts no new series in
  that window (`beepsQuiet`) unless the route moved on (`setStep`, the confirm). A replan that leaves no plan while the old plan's
  beeps are still scheduled keeps the old plan (`fb14PlanKept`). A visible STOP (v106) still frees the turn.

## 2. T7 after a T6 Close Call that worked (fb1548 2546.8-2563 s)
- Live: the T6 lock (4 states), Do Nothing planned 162 (0.57, 1 frame), confirmed 161.5, `fb2P` pLucky 0.531, the Close Call
  dodged; T7 then "No edge" (7+ 0.15-0.34 with a perfect press, doubt 0.29-0.38), later doubt 0.9.
- How fb2 learned the outcome: it did not. `fb2SetP` already keeps only the dodge states (lucky at the measured confirm, over the
  confirm read spread `FB14_SHIFTS_S` and the console lag), but `fb2Prune` counted the hit branch ((1 - pLucky) / pLucky = 0.88 of
  the prior) as background on every T7 plan: that is most of the doubt, not states that should have been dropped.
- Now `fb2HpWatch` reads the outcome as T1-T4 do (Mario's HP tens place on the steady bar, `jrTens`): the "1" of 10 seen, then
  blank for 10 frames after the confirm = a hit (`fb2HitSeen`: no T7 plan, "Bowser hit Mario on T6"); the "1" steady for 30
  frames from 3.2 s after the confirm (past the Close Call test at P + 68 and the damage) = a dodge (`fb2Dodged`): the hit branch
  leaves the T7 background. The FB2 panel says "Close Call worked (seen)" / "missed: Bowser hit (seen)".
- fb1548 replayed (its T6 Charge capture, confirm and shine; `chgReplay(cap, { fb2: true })` now feeds an FB2 read into the
  tracker): 4 states as live, pLucky 0.47 (live 0.53); at the first T7 plan (d 503) the doubt goes 0.229 -> 0.013 with the dodge
  seen and 7+ with a perfect press 0.358 ("No edge", zwedge 0.4) -> 0.458 (a plan; 0.27 with the press spread). The later rise to
  0.9 is the coin (missed shines in the bar's stretches), which the log does not keep (no bar stretches logged in Bowser's turn).
  Not checked on console (the HP read at T6 assumes Mario at 10 HP there, as on this route).

## 3. The emulator harness
- After this session's restart /dev/shm had lost `fb2r/t1menu.st` and `b13` again. Rebuilt (`t1menu_state.py`, then the T1 menu
  at Mario 10 HP / Bowser 80 as route_build writes it) and run with Xvfb at **800x600x24** (the harness grabs 80,60 .. 720,540:
  the 640x480 window centred on that screen; on another screen size the grab misses the game picture), the page sees the Charge
  again (1234abcd T1: trigger, a fresh lock holding the truth, the skip plan). The v106 runs' display and states were gone, so
  which of the two broke them is not certain; the screen size is the likely one (the pictures reached the page, the reader never
  armed: no bar was ever seen). `make_states.sh` now builds `b13` and says the Xvfb size.

## 4. Final Bowser after a hit (Life Shroom): the post-hit fresh lock
- (ii) done: the menu coin before a post-hit Charge is read back from the Charge on the model; a window that reaches back to
  within `FB14_REVIVE_F` (450 frames) of the hit read (`FB14.hitT`) takes in the hit and the revive, which no menu draw explains
  (logs1114 fb1516 / fb1203: the bar stays up ~14 s after the hit read, with shine-like flashes every 48 frames up to 13 s).
  Such a window is not used (`fb14MenuAfterHit`), and after a hit the fits are built again without it when fewer than
  `FB14_FEWMIN` (200) survive it (v92's fallback only fired at none). Console replays (test_v108 section 4; the Charge capture,
  the bar's hides, the shines, the hit read; weighed 8 s after the trigger, before the confirm): fb1516 T2 doubt 1 (184 states)
  -> 0.40 (7072); fb1548 T4 the same or better (v107 fell back there only when no fit was left); fb1203 T4 unchanged (its menu
  came after the revive). fb1542 T4 (n 134 live, then `fb14AllOut`): the hit was 65 s before, no change.
- (i) not done: the carry still ends at the hit (`fb14CarryGone`); no frame-offset bridge through the hit.
- (iii) not done: the one-Charge lock's budget (48 / 1200 / 12000) unchanged.

## 5. Measured (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 PLANCHECK=1 FORCE_HIT=1.1, b13, T1-T4, 5 seeds)
T1's skip is forced onto a frame where Bowser hits (Life Shroom), so T2 is a post-hit fresh lock (5eed0fb2 is hit again on T3).
Before = this version without section 4 (a9d39a2), after = with it; both runs at once on two Xvfb screens.
| run | plans | >= 95% | >= 95% with Bowser hitting | post-hit locks holding the truth | plans after a hit | of them with the truth |
|---|---|---|---|---|---|---|
| before | 36 | 4 | **0** | 2 of 6 | 22 | 10 |
| after | 56 | 10 | **0** | 3 of 6 (2b7e1516 T2 now) | 22 | 15 |
- 2b7e1516: before, the post-hit T2 lock had no true state (6 plans, the carry then lost: T3 / T4 unplanned); after, it holds it
  and T3 / T4 plan on the carry (every plan's frame makes Bowser miss). 1234abcd / 0badf00d post-hit T2 hold the truth both ways
  (0badf00d before: 2 of its 4 T2 plans on hitting frames, T3 lost; after: T2-T4 carried). 9e3779b9 T2: no truth either way;
  5eed0fb2 T2 / T4: no lock either way. The two runs diverge after T1 (other confirm frames), so this is not a paired count.
- Calibration (claim -> Bowser missed on that frame), after: 0.5-0.6 7 plans 86%, 0.6-0.7 5 60%, 0.7-0.8 9 100%, 0.8-0.9 16
  100%, 0.9+ 8 100%; before: 0.5 7 43%, 0.7 9 89%, 0.8+ 11 100%.

## Tests
`test_v108.js` (in run_suite.sh): the series rules (bound plan, kept through a drop / a replacement, no overlap, the quiet window,
the step lifting it, the orphan keep), the T6 outcome watch (stubbed tens read) and the fb1548 T6 -> T7 replay, the post-hit
lock replays (fb1516 T2, fb1548 T4, fb1203 T4). test_v106's step-cut check waits out the quiet window. VERSION v108; version
checks and the page tests' default build moved to v108. Route texts unchanged.

Full `run_suite.sh` (built to scratchpad/timeout_timer_v108 and timeout_timer): 80 pass; fail only the known torch_core, hw_v77,
route_replay, session_plans, capture_replay, plus test_console_1107: its carry-gone check called the planner right after a plan's
series, which the series now keeps (section 1); the test now cuts the series first and passes (rerun alone: all passed).

# Time Out Timer v107: the chance with the press spread leads every plan display ("LIKELY"); a Jr. Troopa-only press correction; v106.1's beep cut on the route moving on (Nov 14)

## 1. LIKELY first, "1 FRAME – coin flip"
- Console 14-30-16 (Jr.): the T3 Bomb's strip said "Perfect press: works · window 1 frame" (96.5%) where the chance with the
  runner's press spread was 57%, the T5 Do Nothing 73% / 48%; both hit. The runner reads the big number as the odds.
- `likelyText(m, top)`: "LIKELY 57% with your press spread · 1 FRAME – coin flip" (the 6+ / all 4 chance in brackets for the
  Power Bounce / Duplighosts), put in front of the perfect-press text (`ppText`, unchanged) on the strip status and in the Jr.,
  Duplighost, Final Bowser T1-T4 and T6 panels. The plans themselves are unchanged (blind is lower still: Close Call 30%).

## 2. Jr. Troopa press correction (`jrfix`, Settings)
- The 32 beeped Jr. Close Calls of Nov 14 (logs1114, the outcome against the read error and the window): the outcomes fit best
  with the reads moved one frame later (23 of 32 consistent at +1, 19 at 0, 17 at +1.5); the hits read -1.55 on average, the
  dodges -0.84. Press check correction (`pfix`) moves every read, Final Bowser's Cloud Nine box onset too (`fb14Van`, the box `c`),
  so the runner's -1 there moved the T1 skip plan by a frame (15-16-45: T1 hit). `jrfix` (default 0; the runner: -1) is added
  only in jr_live's press read (`jrPress`) and confirm frame (the carry), never in fb14 / fb2.

## 3. Final Bowser presses: early / late shown
- The runner: "the page doesn't tell me if I am early or late on the Final Bowser presses". `leverPressNote` (v102) wrote the
  lever's press to the Press check row, then the generic screen check (checkPress: "No beep plan was running", since Final
  Bowser's plans are FB14 / FB2's, not st.plan) set V.pressNote, which showPresses put first. On a Final Bowser step the lever's
  last press now wins, and the T1-T4 panel shows it in bold ("Last press (Final Bowser T2, Do Nothing): 1.1 frames EARLY").

## Tests
`test_v107.js` (in run_suite.sh): the LIKELY texts (1-frame, 3-frame, Power Bounce, none), the setting, jrfix only in jr_live.
VERSION v107; the version checks and page tests' default build moved to v107.

Full `run_suite.sh`: 81 pass; fail only the known torch_core, hw_v77, route_replay, session_plans, capture_replay and the
maze TORCH=1 timeout, plus test_v107, which ran on a build from before d63452a (on a clean d63452a build test_v107,
test_press_lever, test_fb14_v102, test_status_btns and test_v106 all pass).

# Time Out Timer v106: whole beep series only; a carried Charge lock that the coin then doubts still plans (honestly, with a warning); replans by the realistic chance; the Power Bounce's 6 run; capture-drop warning; Erase log (Nov 14)

From the runner's console logs of Nov 14 (logs1114: fb0715 ... fb1010; numbers and event names only, no clip or frame committed).

## v106.1 (Nov 14, after the first v106 console runs)
- Console 14-33-11 (`beepsKept` at the Jr. T4 Syrup and T6 Bounce confirms): the begun-series guard also kept the beeps after the
  runner had confirmed. `setStep` (the route moving on: the turn's confirm is in) now cuts the series whether or not it has
  begun (`cancelBeeps({ force: true, why: 'step' })`); test_v106 checks it. test_v106's 6-run checks call the Power Bounce's own goal
  (`six`). VERSION stays v106 (published as v106.1).

## 1. Final Bowser T2 (fb1010, 937-943 s): the carry and the Charge agreed, the coin killed the plan
- Live (page v104): T1 a fresh stream lock (72 fits), Cloud Nine F126, the skip read F393 (planned 390, err +2.82); T2's Charge
  locked carried (`fb14Check` 5443 of the 6994 held states drew its rays, M 578), then `fb14NoEdge` doubt 0.82, 478 states:
  "No edge yet", no beeps; the runner confirmed Do Nothing blind on F839 and Bowser hit.
- Replayed offline (`test_v106.js` section 1; the log's two kept Charge captures, its shines and bar stretches, its inputs) through
  v104 and v105, with and without the stream window, and with the skip read moved to 386 / 389 / 393 / 397 / 400: the T2 Charge
  locks carried on M 578 every time, and 62-84 carried states explain **both** shines since T1 (F107, F513) and the empty menu
  stretch (no error), doubt 0.001-0.003, plan 0.56-0.66 (v105: 765, 2 frames, broad 0.60). So **the menu coin was read right**
  (states that draw exactly those shines exist, and agree with the T2 rays) and **the skip's read error does not matter** (the
  skip moves Bowser's AI draw, not the coin; every skip frame 386-400 gives the same coin fit).
- What differs is the T1 fit list: the replay's pictures are the kept webp (q 0.1) copies, and its T1 read gives 52-85 fits
  where the live one gave 72 (another best, 4793-5852 against 5115). The live carried set, built from that list and cut to 12000
  after the Cloud Nine x 7 and skip x 7 shifts (by prior weight), held **no** coin-consistent state: the true state was missing
  from the carry (v105's root cause 2, the one-Charge lock's budget), not misread by the coin. Not reproducible exactly from
  the kept pictures, so not fixed at the source.
- Fix (the requirement: a coin disagreement after an agreeing carry is never silently nothing): when this turn's Charge locked
  carried, the doubt gate no longer removes the plan. The plan is made on the states as weighed, its claim carrying the whole
  doubt ((1 - d) x share + d x blind), logged `fb14CoinWarn`, the plan `coinWarn`, and the page says "WARNING: the coin
  disagrees with the carried seed (82% off): a lower chance, about blind plus the states' edge". Under blind + 3% it is a
  visible "No edge (the coin disagrees) ... no better than blind". fb1010 T2 with the live doubt forced on the replayed states:
  765, claim 0.577 (the kept states 0.88; at doubt 0.82 no claim can pass 0.18 + 0.82 x 0.495 = 0.59). A fresh lock at the same
  doubt stays "No edge" (unchanged). The tick keeps such a plan on its claim (the doubt is already in it).

## 2. Beeps: always the whole series, never cut or swapped mid-way
- fb1006 T3 (698.87 s): the plan's first beep fell before it was scheduled (`beepsCancelled n 2` at the replan: two beeps), then
  the plan loop made the next window's series: "2 beeps then a new series". fb0715 (269.3 s): a Time Out series cut by zwTick
  `stop('late')` 0.16 s before the press (the press still worked).
- Now (`shared/beeps.js`, `page_template.html`): every scheduled beep time is tracked (`beepsInFlight`: a series whose first beep
  has sounded). `playBeeps` plays only when every beep is still ahead and no begun series overlaps (else false, logged
  `beepsNoFit` / `beepsSeriesKept`); `cancelBeeps` keeps a begun series (`beepsKept`); a plan holds while its series plays
  (`seriesHold`: zwPlan, fb14Plan, fb2's three planners; `fb14ReplanHeld`). Only `stopBeeps` cuts a begun series: with 0.4 s
  or more to the last beep, a visible "STOP: do not press on the last beep" (`beepsStopVisible`); inside 0.4 s never: it plays
  out (`beepsLateTurn`) and after the last beep the page says "The coin turned late: the frame you just pressed on was down to
  N% (planned M%)" (`lateTurnShown`). zwTick (Time Out, Jr., Hallway, Duplighosts), fb14Tick and the T6 series use it; Reset
  seed still cuts at once. fb14Plan takes its first frame from now + 250 ms (`FB14_PLAN_MS`: the plan's own time), so its
  first beep is not past when scheduled.

## 3. Replans by the realistic chance
- fb1006 T2: `fb14ReplanNear` moved from a 5-frame window (0.59 with the press spread) to the nearest frame that cleared pp - 0.1,
  a 1-frame window (0.41, broad 0.49). `fb14Anchor` now scores every frame that clears the perfect-press bar by the press
  spread over the kept states' share, capped by the same over every state the coin has not ruled out (fb14Broad's states), and
  takes the best; nearness to the turn's first frame only breaks ties within 0.03 (`FB14_ANCHOR_RTOL`). Synthetic fb1006 shape:
  207 (5-frame, 0.89) over 215 (1-frame, 0.56). test_console_v96's anchor checks still hold (perfect press there).
- ppPick (Time Out, Jr., Hallway): a later frame narrower than the pick needs 0.10 more with the press spread (`PP_SC_GAIN`;
  equal or wider: 0.03 as before): fb0958 Jr. T5 Do Nothing took a later 1-frame window between gaps (0.66 with the spread),
  pressed 2 frames early: hit. ppPick0 keeps the widest run first, unless a frame of a 2+ run is 0.10 likelier with the spread.

## 4. Jr. Troopa: a re-lock replans
- fb0748 T3 (a 0.62 1-frame plan kept at 0.73 after the re-lock while a wide window existed; hit) and fb0958 T5: zwTick only
  re-scored the old plan (kept at >= old - 0.15). Now a plan marked by `jrStartFrom` (`P.relock`) is planned again once, while
  every beep is ahead and none has sounded; the new plan stands when it is 0.10 likelier with the press spread
  (`ZW_RELOCK_GAIN`, logged `jrRelockReplan`), else the old plan and its beeps come back (`jrRelockKept`).

## 5. Jr. Power Bounce aims at the 6 run
- fb0748 (plan window 11, 6+ about 0; "it didn't beep on a window where there were like 8 frames of 6 cap working"): goal
  `free` (jrpb5) sorted by the 5+ run first and never looked past the extra wait when a 6+ profile existed. `ppPick6` now
  searches up to "Wider window up to" (zwlater) for the widest 6+ run among 5+ frames and aims at its middle; the 5+ middle
  only when no 6+ run is in reach. Synthetic fb0748 shape: 5+ for 11 frames now, an 8-frame 6 run 1 s later: aimed at 130.

## 6. Capture-drop warning
- chargeMaps' gaps of 30 ms or more (dropped pictures) were 0-67% of a read in these logs; fb1001's T1 Charges 64% / 64% (no
  lock). Over 30% the Charge panel and the status detail say "Warning: the capture dropped N% of the pictures during this
  Charge read (the rays need every one): try OBS's hardware encoder and keep this page's window visible" for 90 s
  (`captureDrops` logged, `info.drops` in chargeMaps).

## 7. / 8. Log name, buttons
- Download session log saves `pm-rng-log-YYYY-MM-DD_HH-MM-SS.json` in local time (as OBS names its clips).
- "Reset" is now "Reset seed" (same behaviour). "Erase log" (right of it): after a confirm() (a second click within 4 s where the
  page's frame blocks dialogs) it clears the session log and its kept Charge reads (SLOG, CHG_CAPS) so the next saved log holds
  only new attempts; settings, press corrections and the browser's saved Charge reads stay.

## 9. End to end (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 PLANCHECK=1, b13, T1-T4, 5 seeds, page v106)
Not run. The e2e harness (`fb14_e2e.py` on the b13 states) gives the page no Charge trigger at all after the container restart:
every turn blind, `nplans` 0, the page log only `step` / `screenClosed` / `fb14ConfirmBeforeLock`, and the v105 build fails it
the same way (1234abcd T1, both builds), so it is the harness (the emulator picture reaching the page), not v106. The v106 changes
are checked by the suite's console replays and `test_v106.js` instead; the e2e numbers wait for the harness fix.

## Tests
New `test_v106.js` (in `run_suite.sh`): the beep series rules (no partial series, a begun one kept against cancel / replace /
replan, STOP with 0.4 s left, the late-turn note after the press, a plain cancel before the first beep), the anchor and ppPick
picks, the Jr. relock wiring, the 6-run aim and its fallback, the log name, the buttons and Erase log (confirm and the
two-click fallback), and with logs1114 here: fb1010 T2 replayed (carried on M 578, the coin explained, the warned plan's honest
claim, the fresh lock unchanged) and fb1001's 64% drop warning. Version checks and the page tests' default build moved to v106.
Route texts unchanged.

Full `run_suite.sh` (in two parts after the first runner died at test 25, all passed to there): 75 pass; fail only the known
torch_core, hw_v77, route_replay, session_plans, capture_replay (maze TORCH=1 and the two upload-log replays not run). The first
pass also failed test_dup_plan (20), test_pp_plan, test_jr_plan and test_beeps_stop, fixed after the job stopped:
- ppPick's 6-run aim (`ppPick6`) and the realistic-chance override in ppPick0 also fired for the Duplighosts' goal `free` (it has
  an all-4 profile): the Power Bounce now asks for its own goal `six` (zwChoose, jrpb5 only) and the override is for levers with
  one outcome only (no share4). test_dup_plan / test_pp_plan pass again.
- The 6 run cost the fight's 5+ (test_jr_plan carry T6: 5+ 95% -> 88%): the 6 run is taken only within `PP_SIX_TOL` (0.02) of the
  5+ pick's 5+ chance with the press spread (carry T6 now 5+ 96.9%, 6+ 60.0%; coin / own / lock 5+ 98.1%, 6+ 80-87.5%), the
  fb0748 shape still aims at the 8-frame 6 run.
- test_beeps_stop 2468ace0: the seed is lost 0.24 s before the press; v105 cut the beeps there, v106 plays the begun series out
  inside 0.4 s (the rule above) and logs `beepsLateTurn` with "Seed lost" on the strip: the test now asks for a stop before the
  press or a late turn inside the last 0.4 s.

## Not done
- The source of the T2 miss: the one-Charge T1 lock's budget (the coin-consistent states cut from the live carry); v105's
  root cause 2 stands.

# Time Out Timer v105: each aura split of a lock gets its own seed after the rays; why the truth was missing from the locks (Nov 14)

Goal: honest Final Bowser plans as high as possible; first, why v104 found locks with no state that follows the game. Numbers
only in `fixtures/e2e_v105.json`; no clip, frame or picture committed.

## 1. The model is right: the draws per frame (emulator, full RAM truth)
- The truth trace of each e2e run (gRandSeed per step) gives the draws per frame. The page's own model (`fbStep`, run in node
  from the Mario confirm with the aura split, lightning phases and coin fitted from the menu frames before it) meets the game's
  seed on **every frame** from the confirm through Cloud Nine, the skip, Bowser's AI and dodge test and on into T2 (2b7e1516:
  frames 0-1343, to T2's hit; 1234abcd: 0 to the end of the trace). `t14model.py check` on a new debug-core log (b13, 2b7e1516
  T1): exact to the test. No draw source missing, no varying count, no lag or clock drift within a turn, the 30 fps clock right.
- After Bowser's hit the menu's draws are the same aura / lightning / coin pattern on T1's frame numbers (1234abcd T2 menu): the
  fight's pattern survives the hit and the Life Shroom; only the hit itself (about 12 frames) is not modelled (as before).
- The aura pattern of the v104 b13 build had a residue with 4 draws (all three seeds: the build's pattern), prior 0.0061 against
  0.371 for a 1 (`FB14_BIN`): its true states ranked low. The rebuilt b13 (this run's) has no 4.

## 2. Root cause 1 (fixed): every split of a fit got the best split's seed
- The kernel lists every aura split of a fit within the tolerance (`fb1alts`) but computes the seed and next coin after the rays
  (`s48`, `nc48`, `fb1end`) for the fit's **best** split only; `fb14Lock` built every split with those. A split that moves a count
  between a residue seen three times in the window (rays frames 0-7 mod 20) and one seen twice, or across a coin, draws a
  different number of times by frame 61: those states were **not self-consistent** (their seed is not what their own aura makes).
- e2e 1234abcd T1 (`fb14TruthLock`, diagnostic): the true fit 105/17/1 and the true split were both listed (the true split's
  score tied the fit's best, -4.7 of 6485), but built with seed e9db28e1 instead of the game's 1f58a760: **no state could follow
  the game** (0 of 12000; v104's 0 of 12000 on 2b7e1516's old build likewise).
- Fix: `fbEnd48` runs each split's window on the model (from the seed before frame M + 13, the chosen split, the pattern's bolts,
  the fit's first coin) for its own seed, next coin and the window's shines (now in the state's shines). The kernel's `esc` check
  (the fit's second coin not the one the seed draws) is now per split: a split whose first coin shines when the fit says a second
  coin follows (or the other way) is not built (`fb14SplitCoinOut`). The joint path takes its fits after that check.
- Before / after on the same rebuilt b13 (T1 locks holding the truth by the 90-frame check): 2 of 5 -> 3 of 5 (0badf00d's T1
  now holds it; 1234abcd and deadbeef do not, section 3).

## 3. Root cause 2 (not fixed): a one-Charge lock has more plausible states than it keeps
- 1234abcd T1: the true split is the 46th of its fit's 540 splits by the binomial prior; over all fits it is combination 4183 of
  753252 by weight (prior x score), past `FB14_COMBOS` 1200 / `FB14_AV` 48. With `FB14_AV` 600 and `FB14_COMBOS` 4800 it is among the
  72066 fits (rank 7951, weight 0.39 of the best), and the 12000-state cap after the menu coin cuts it. Each kept split also
  carries every lightning phase pair of its pattern (18 here) and both lags. A larger cap costs ~0.7 us per state per frame on the
  page (12000 states: 8 ms a frame); not taken. The budgets stay 48 / 1200 / 12000.
- deadbeef: no lock held the truth before or after (not analysed further).
- Post-hit fresh lock (9e3779b9 after run): the truth was among the fits (combination 98, weight 1.0 of the best) and the menu
  coin before the Charge, whose 15 s window took in Bowser's hit and the revive, left 48 states and dropped it; the lock then lost
  every state on the next shine (`fb14AllOut`) and T2-T4 went unplanned. v92's fallback only triggers when no state survives.
- 2b7e1516's carried T2 (v104: no truth) now keeps it (strict 7, T2 plans with the truth): on the rebuilt b13 the T1 truth ranks
  high and survives the skip's shift copies; on the old build its prior (the 4) made it the first cut there.

## 4. Measured (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 PLANCHECK=1, T1-T4, 5 seeds, rebuilt b13)
| run | plans | >= 95% | >= 95% with Bowser hitting | locks holding the truth | T1 locks holding it |
|---|---|---|---|---|---|
| before (v104 page) | 61 | 14 | **0** | 8 of 15 | 2 of 5 |
| after (v105, before the joint-path fix) | 43 | 6 | **0** | 7 of 11 | 3 of 5 |
- The two runs of a seed diverge from T1 on (other skip frames: in the after run 1234abcd's and 9e3779b9's T1 skips were hit,
  claimed 0.499 and 0.540), so the counts are not a paired comparison; the after run planned fewer turns (two post-hit T2s gave
  no plan, section 3).
- Calibration (plans, Bowser missed / claimed): after 0.5-0.7: 10 of 11 (claimed 0.60), 0.7-0.8: 7 of 8 (0.76), 0.8-0.9: 10 of 10
  (0.84), 0.9-0.95: 7 of 7 (0.93), >= 0.95: 6 of 6 (0.97). Before: 15 / 15, 7 / 10, 10 / 10, 7 / 7, 14 / 14. Claims under 0.9
  run low (actual ~0.9 against claimed 0.6-0.8): the broad claim and the T3 floor; nothing claimed >= 0.9 failed in either run.
- No `FORCE_HIT` run this time: the after run's two natural T1 hits are the post-hit case (section 3).

## 5. v104's conservative rules: kept
The truth is still missing from 4 of 11 locks (1234abcd T1, deadbeef T1 / T2 / T4); `fb14Broad` is what keeps those locks' claims
honest (v104's confident wrong claims all came from such locks), so its tolerance and the fresh-lock cap are not relaxed: the data
does not support it. With the truth in the set (2b7e1516, 0badf00d) the broad claim costs 0.02-0.25 (T3 0.81 -> 0.59, T4 0.99 ->
0.90) on plans that were all right.

## 6. T6 / T7, console logs
- `fb2_live.js` (T6 / T7) has no aura (gone after the Peach Beam): its fits (`hyps` pairs) have one seed each; not affected. It
  gains only through the carried T4 states.
- Console: the logs have no truth; the `test_console_*` replays (logs1109 / 1110 / 1112 in the suite) lock as before (the seed
  search is unchanged; only the states built from a lock changed). logs1113 (fb0443 / fb0447 / fb0449) have no Charge-capture
  replay test (they are used for the skip box and T6 numbers in `test_fb14_v102`); not added.

## Tests
New `test_fb14_v105.js` (in `run_suite.sh`): `fbEnd48` on the e2e's true 1234abcd T1 state (the game's seed and coin, not the
kernel's), a split moving a count between a twice- and a thrice-seen residue ends elsewhere, `fb14Lock` (node, stubbed page) builds
each split with its own seed and coin and drops a split whose coins contradict its fit, the window's shine in the states, the e2e
fixture (no >= 95% plan with Bowser hitting, before or after; T1 truth 3 of 5 against 2; every plan claimed >= 0.9 right). Version
checks and the page tests' default build moved to v105. Diagnostics (e2e only, `window.__fb14seeds`): `fb14TruthLock`, the truth
count after each input and before T2 / T4's held check, the carried check's end-seed misses; `V105T` (test_fb14_page.js env: a
known true aura scored by the kernel, `fb14V105Score`). Route texts unchanged.

Full `run_suite.sh`: 78 pass (test_fb14_v105, every test_console_* replay, test_route_texts among them); fail only the known
torch_core, hw_v77, route_replay, session_plans, capture_replay; test_maze_dup_page TORCH=1 hung (killed by PID: the known hang);
the two upload-log replays found no file (`/root/.claude/uploads/...` gone after the container restart).

## Not done
- Root cause 2: the one-Charge lock's budget (the true split past `FB14_COMBOS` / the 12000 cap on 1234abcd T1): needs a cheaper
  state (phase pairs or splits merged until they diverge) or evidence that ranks splits (Cloud Nine's puffs, the bolts).
- The menu coin across Bowser's hit for a post-hit fresh lock (drop the window's part before the revive, or fall back when it
  leaves few states, not only none).
- deadbeef's locks; relaxing `fb14Broad` (only once the truth is reliably in the set).

# Time Out Timer v104: a plan claims no more than every state still possible supports; v103's truth check took aliases (Nov 13)

Goal (the user's top rule: never beep a confident wrong answer): v103's e2e found 3 of 25 plans at >= 95% whose kept states held
no true state (2b7e1516 T2 1242; 9e3779b9 T2 after the hit 497 and 564). Numbers only in `fixtures/e2e_v104.json`.

## 1. Artifact or real: both
- **The truth check was weak (artifact).** `fb14IsTrue` compares a state's seed with the true seed on one frame. The seed only counts
  the draws, so states with another coin timer or lightning phase share it on most frames: 1095 of 2b7e1516's carried states at once,
  and the count of "true" kept states jumped 19 -> 3 -> 39 -> 0 -> 57 between re-plans of one turn. The new per-frame check
  (`fb14IsTrueS`: the true seed on every frame of the next 90; `fb14TruthScore`, `fb14TruthWhy`, `fb14TruthDiv`, diagnostic, the
  e2e only) finds **no state that follows the truth** in 2b7e1516's T1 lock (12000 states, best 66% of frames, off after 0-6
  frames, at any clock shift -3 .. +3), its carried T2, or 9e3779b9's post-hit T2 lock (22 states, best 94% then <= 78%); only
  9e3779b9's and 1234abcd's T1 / later locks held it (1-60 states). Of v103-logic's 19 plans >= 95% (before run below) the
  one-frame check put the truth in 16, the per-frame one in 10. So "truth in / not in the kept states" said little either way.
- **The confident wrong claims are real.** A new e2e mode (`fb14_e2e.py PLANCHECK=1`, diagnostic) presses *every* plan on its own
  frame in the emulator from the turn's lever-screen state: what Bowser does there is the truth a claim is about. Before (v103
  claims, `NOBROAD=1`): 40 plans, 19 >= 95%, 16 checkable, **2 had Bowser hit** (2b7e1516 T2 1034 at 0.995, carried, pressed by the
  runner: hit; 9e3779b9 T2 564 at 1.0, the post-hit fresh lock).

## 2. Root cause
- The lock's states often do not contain the truth (above). The coin's soft weighting (a shine matched x15 against the background,
  one read outside a state's -2 .. +4.5 window x0.02) then picks among states a frame or a coin check apart, and near-variant
  wrong states match the coin's 24 / 48-frame cadence as well as the truth would. The kept set narrows (2b7e1516 T2: 1405 states
  with <= 3 errors, 54 kept; 117 -> 48 -> 18 and back to 151 in v103's run) and the claim rises to 99-100% on whichever wrong
  states the last shines favoured.
- The doubt only counts "off the model" (the background, decaying with every quiet coin frame); states the coin merely
  out-weighed (under `ZW_CUT` of the best) leave both the claim and the doubt, so a narrowed set reads doubt 0. Not the 300-state
  sample (these sets were under 300), not a stale subset (each re-plan weighs `FB14.states` afresh), not the bolts (inert).
- A fresh lock (one Charge read) lifted v102's cap on its first coin shine; 9e3779b9's post-hit lock (no true state) was
  "confirmed" so and planned at 100% on frames Bowser hit (564; 469 in an after run without the next fix).

## 3. Fix
- `fb14Broad`: every plan's claim is also scored on all states the coin has not ruled out (`ZW_MAXERR` errors or fewer, by their
  prior weight, the soft factors left out; the same doubt), and the plan claims the lower of the two (`broad` and `ppKept` are
  logged in each plan). Narrowing never raises a claim above what every still-possible state supports; the frame is still the
  kept states' (and the anchor's). A capped claim under the edge is no plan ("broad").
- A fresh lock after T1 keeps `FB14_FRESH_D` until a later Charge locks carried (two reads on one stream); `FB14_FRESH_D` 0.12
  (was 0.1: T2's cap 0.9495 showed as "95%"; now 0.939, T4 0.927). T1 as before (capped until its coin, under 95% anyway).

## 4. Measured (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 PLANCHECK=1, T1-T4; miss = Bowser missed on the plan's frame)
| run | plans | >= 95% | >= 95% with Bowser hitting | pressed >= 95% that failed | truth (per-frame) in >= 95% |
|---|---|---|---|---|---|
| before, first b13 (v103 claims, 3 seeds) | 40 | 19 | **2** (2b7e1516 T2 1034 0.995; 9e3779b9 T2 564 1.0) | **1** (2b7e1516 T2 1034) | 10 of 19 (v103's check: 16) |
| after (broad only, first b13, run lost to a restart) | 41 | 8 | 1 (9e3779b9 T2 469, post-hit fresh lock: why the fresh floor) | 0 | - |
| before, rebuilt b13 (v103 claims) | 14 | 4 | **2** (1234abcd T2 939 0.98, 1246 0.967) | **1** (1234abcd T2 939) | 0 of 4 |
| after, rebuilt b13 (v104) + FORCE_HIT=1.1 (2b7e1516, first b13) | 11 | 1 (1234abcd T2 1310, past the render) | **0** | 0 | 0 of 1 |
- After, the kept states alone claimed >= 95% on 1234abcd T2 993 (0.975 and 1.0) and 1246 (0.964); Bowser hit on all three; the
  broad claim made them 0.55 / 0.48 / 0.52. The first-build after run (numbers in this README only): 2b7e1516's T2 1034 (0.995,
  hit) became 0.51, 1262 (kept 1.0, hit) 0.86.
- Legit >= 95% claims lost: before (first b13) 14 of the 16 checked >= 95% plans were right; their broad claims keep 5 of them
  at >= 95% (2b7e1516 T2 1242 0.977, 1234abcd T4 1428 / 1496 / 1562 / 1634), the post-hit 9e3779b9 T2 ones (298-427, right by
  luck: no true state) go under 95% with the fresh floor. A real drop, taken for the rule; see Not done.
- The rebuilt b13 (the container restart lost the first) locks differently: 9e3779b9's T1 reads "No edge" (doubt 0.73) and its
  post-hit T2 lock is dropped (no plans either way); 2b7e1516's T2 carry plans once (0.81, hit) in both runs.
- FORCE_HIT=1.1 (2b7e1516, T1's skip moved to a hit): the post-hit fresh T2 lock planned 0.83 (prior doubt 0.34), pressed: Bowser missed.
- T1 claims drop with the broad claim (2b7e1516 0.86 -> 0.60-0.66, the lock held no true state; 9e3779b9 0.67 -> 0.54).

## Tests
New `test_fb14_v104.js` (in `run_suite.sh`): the per-frame truth check against an alias; `fb14Broad` (falls to every possible
state's share, with the doubt, left alone with nothing dropped, errors over `ZW_MAXERR` out, NOBROAD logs only, under the edge no
plan); the e2e fixture (before / after, no after plan >= 95% with Bowser hitting, claims at most broad, no pressed >= 95% failed).
`test_fb14_v103.js`: its e2e line now says the one-frame check takes aliases. Version checks and page tests' default build moved
to v104. `test_fb14_page.js` takes `noBroad` from the manifest. Route texts unchanged.
Full `run_suite.sh`: all pass but the known torch_core, hw_v77, route_replay, session_plans, capture_replay; test_maze_dup_page
TORCH=1 hit its timeout (the known hang).

## Not done
- Why the locks so often hold no state that follows the truth frame by frame (2b7e1516's T1: 0 of 12000; the `FB14_MAXH` cap at
  14892 fits, the lag / phase grid or the clock?): the per-frame check (`fb14TruthScore`) is there to look with.
- The broad claim also drops correct claims (before: 1234abcd T4 1363 0.997 -> broad 0.859, 9e3779b9 T4 524 1.0 -> 0.822):
  the coin's weighting was right there (true states kept). Separating the two needs more checked plans than three seeds give.
- Plans under 95% still beep (the edge is the user's setting): after the fix 2b7e1516 T2 1071 (0.81) and 1234abcd T2 993
  (0.55) were pressed and Bowser hit.

# Time Out Timer v103: the stage lightning decided (no random number moves a bolt); the bolt delay not pinned, so the bolts stay logged only (Nov 13)

Goal: stronger T1 (Cloud Nine skip) plans from what shows between the T1 lock and the skip. Numbers only in
`fixtures/bolt_v103.json` and `fixtures/e2e_v103.json`; no clip, frame or picture committed.

## 1. What decides a bolt (pmdecomp `battle/common/stage/area_kkj/kkj_02.inc.c`, `effects/lightning_bolt.c`)
- The arena runs two looping scripts: `EVS_CirculatingBolts` (waits 5 / 30 / 5 / 90: the 130 loop, `fbBolts` slots 78, 83, 113,
  118) and `EVS_RandomBolts` (60 / 10 / 90 / 60: the 220 loop, slots 18, 78, 88, 178). Each slot is a bolt at a **fixed place**
  (the "random" ones fall from y 190 behind the arena, the circulating ones run across at y ~0-40, back and front).
- The one draw per bolt (caller 0xE00BC194, `rand_int(359)` into `unk_110`) only sets the zigzag's phase. **No random number
  decides when or where a bolt shows**; an onset tells the states' phases and their lag after the rays (`S.l`), not the seed.
- Emulator (`fb2_route/bolt_render.py`, debug core, Glide64, b13): 78 bolt draws over 1581 steps (T1 menu, Charge, Cloud Nine,
  its message, Bowser's turn, T2's menu) fit one phase pair, the same frames on 2b7e1516 and 9e3779b9.

## 2. The delay (`FB14_BOLT_D`): not pinned, so not enabled
- Raw renders, a port of `fbBoltFrame` on the screenshots: 10 clean onsets, every one **3 shots after its draw** (menus, P + 27,
  P + 127). Cloud Nine's own camera (from P + 133) gives false onsets (P + 203, 26 points: the camera pans over the arena's
  violet frame; the action-command icons are blue) and its bolts mostly show above the sky box.
- Through the capture simulation and the page (e2e T1 runs, onset picture -> capture json -> shot): 8 onsets **3-15 shots after
  the latest draw** (5, 9, 8, 3, 8, 15, 5, 3; the S-Video blur hides a bolt's thin first frames), and the page clock itself sits
  -1.9 .. +0.3 frames off the game between runs. Page D (onset frame - true draw frame): 1.3 .. 13.4.
- What the T1 plans need is the lag after the rays: the true states split by lag 0 / 1 on the planned frame (9e3779b9 v102:
  1.0 vs 0; 2b7e1516: 1.0 / 0.61 vs 0.83 / 0.55), a 1-frame question, against a reading spread of several frames, and 1-2
  onsets per T1 between the rays and the skip. **The bolt evidence stays off** (`FB14_BOLT_D` null).
- Console (fb0443 / fb0447 / fb0449, one session's growing log): 6 onsets, 2 with a clock frame (T6, 1170.5 / 1188.4), no truth:
  nothing to measure the delay with.
- Written for when it is pinned (inert now): T1 in skip mode reads bolts on from Cloud Nine's confirm to P + 120 (the battle
  camera; `FB14_BOLT.c9`), onsets of 6+ points kept for evidence (`FB14_BOLT.ev`), and a **soft** factor per onset instead of
  v100's cut (`fb14BoltLik`: floor 0.15 + 0.85 x a Gaussian of the distance to the state's nearest draw, sigma 0.4 frame; the
  background doubt x (0.15 + 0.85 x 0.05) per onset): a picture that was not a bolt can never cut a state below the floor.

## 3. The fresh-lock cap (v102 `FB14_FRESH_D`) is kept
Bolts do not test the seed (section 1), and their reading is not pinned: they cannot confirm a fresh lock as a coin shine does.

## 4. Other evidence between the T1 lock and the skip
- Cloud Nine's puffs (pmdecomp `battle/partner/lakilester.c`): 10 `EFFECT_FLOATING_CLOUD_PUFF`, one a frame on P + 200 .. 209,
  each at Mario + (RandInt(40) - 20, RandInt(30) - 15) world units: **their places depend on the seed** (a real seed check), but
  reading them needs Cloud Nine's camera projection and a puff finder on the capture (white puffs on Lakilester's cloud): not
  built, not used.
- The message box and the HUD are not random.

## 5. End to end (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1, b13, T1-T4, page v103: bolts logged only)
| seed | T1 skip plans (pp; true share on the frame) | T1 | T2 | T3 | T4 |
|---|---|---|---|---|---|
| 2b7e1516 | 0.859-0.864 (0.62-0.98) | 0.86 missed | carried 0.804 (re-planned after passed frames) hit | blind hit | blind hit |
| 9e3779b9 | 0.663-0.671 (0.24-0.99) | 0.666 hit | after the hit 1.0 missed | 0.734 missed | 1.0 missed |
| 1234abcd | lock with the truth (1578 / 12000) but doubt 0.947: "No edge", blind skip | hit | after the hit 0.983 missed | 0.786 missed | carried 1.0 missed |
T1 before (v102, same build): 0.602-0.711; v103 0.663-0.864 (no evidence change: run-to-run lock and skip-read spread).
Truth in every T1 plan; no T1 plan >= 95% (fresh cap). **No pressed plan >= 95% failed** (4 pressed: all missed).
**Found, not fixed:** 3 of the 25 plans >= 95% (58 plans in all) had no true state in their kept states (2b7e1516 T2 carried 1242: 1.0; 9e3779b9
post-hit T2 497: 0.964, 564: 1.0, pressed, Bowser missed). All are re-plans after a passed frame (`fb14ReplanNear`): the kept
set narrowed (2b7e1516: 117 -> 48 -> 18 states) and the next re-plan had the truth again (57 states): the true states fall
under `ZW_CUT` for a while (coin / visibility windows) while the carried lock's doubt is 0. Not a bolt effect (the bolts are
inert); a v102-era behaviour of the re-plan loop to look at next.
- 1234abcd's T1: the rebuilt b13 locks with the truth in the states, but the prior doubt 0.296 (ratio 2.68) and the weigh leave
  doubt 0.947 over 0.5, so "No edge" (no beep: safe). Not a page bug found; why the weigh drops most weight was not isolated.

## Tests
New `test_fb14_v103.js` (in `run_suite.sh`): the schedule (waits = `fbBolts` slots), the emulator fit, the delay spread (not
pinned; `FB14_BOLT_D` null), the T1 lag split, the soft factor (1 on a draw, floor per onset), T1's Cloud Nine read window
(skip mode only, to P + 120), the e2e fixture (the >= 95% plans without the truth listed, no pressed >= 95% plan failed, T1
under the cap). Version checks moved to v103 (test_fb14_v102 accepts v102+). Route texts unchanged (`test_route_texts.js`).

## Not done
- `FB14_BOLT_D` (needs a reader that sees a bolt's first frame through S-Video, or many onsets with the console truth).
- The puffs as a seed check; the >= 95% re-plans without the truth (section 5); 1234abcd's T1 doubt.

# Time Out Timer v102: post-hit fresh locks do hold the truth (the trace was wrong); fresh locks capped until the coin confirms; T6's countdown; the skip box read as the panel (Nov 13)

The user's top rule: "never beep a confident wrong answer". v101's e2e showed the fresh locks after a hit (1234abcd T1 hit, T2-T4)
with no true state in the truth trace while they planned up to 1.0. Numbers only in `fixtures/e2e_v102.json` and
`fixtures/console_v102.json`; no clip, frame or picture committed.

## 1. Root cause: the truth trace, not the lock
- `fb14IsTrue` (diagnostic) checks a state's seed against the game's at global step `S.f + S.l - off`, with `off` = -(T1's Mario
  confirm step) for the whole run. After a hit the carry is dropped (`fb14CarryGone`: `t0` null) and the next lock is `first`:
  **its clock restarts at frame 0 = its own turn's Mario confirm** (`fb14Lock` M 0). The trace kept T1's offset, so every post-hit
  state was compared with the game's seed ~1000 frames away: "no true state" whatever the lock held. The harness's press side
  already followed the new origin (`runner_press` GMS); the truth seeds did not.
- **Fix (diagnostic only):** the harness passes each turn's Mario confirm (capture index, global step: `truthSeeds.zeros`), the
  page test puts them on the page's time (`zt`) and a `first` lock takes the nearest (`fb14TruthZero`, logged). Measured on the
  same kind of run: post-hit T2 locks hold 1590 / 3591 (1234abcd, full search) and 51 / 173 (2b7e1516, stream lock 2649 steps)
  true states at the lock, and every post-hit plan had true states in its states (table).
- The other suspects checked: the stream window starts at the last lock's seed + 500 (the hit / death / revive draws come after
  that, inside the 500..9000+ window: the 2b7e1516 lock sat 2649 steps on); the ±1 shift re-reads and the "too few
  observations" ideas are moot once the truth is in the set; a "none of these" mass already exists (the background doubt
  `FB14.bg`: a full-search lock starts at its ratio-based prior, 0.38-0.42 here, a stream lock at ZW_BG0 0.05, both decaying only
  with coin evidence).
- Console (log fb0443, page v101): after T1's hit the T2 stream lock (d3adfb09, 2370 steps, doubt 0.05) planned 0.742 and Bowser
  missed; **T4's Charge then matched 7910 of 8824 states carried from that lock**: the post-hit stream lock held the truth.

## 2. A fresh lock's claim stays under 95% until the coin confirms it (`FB14_FRESH_D`, `fb14FreshOpen`)
A fresh lock (no carried state drew its rays: T1, a lock after a hit, a dropped carry) rests on one Charge read. Until a coin
shine after its rays (frame > M + 61) is seen, the plan's doubt is at least 0.1 (`fb14DoubtFloor`), so its claim is at most
1 - 0.1 (1 - blind) = 0.9495 (T1 / T2), 0.939 (T4). Once a shine comes (`fb14FreshConfirmed`) the floor is lifted and a capped
plan is made again by the tick (`fb14Refine`, `P.freshCap`). Carried locks are not touched (two reads on one stream). The
console fb0443 T2 plan (made 0.3 s after its lock, before any coin) would have claimed 0.663 instead of 0.742. T1 skip plans
(the HUD hidden through Cloud Nine: no coin before the message) claim ~0.03 less (2b7e1516: 0.656 at floor 0.1, doubt 0.036).

## 3. Measured (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 FORCE_HIT=1.1, b13 rebuilt, page v102)
FORCE_HIT now also moves T1's skip to the nearest skip frame where Bowser hits (`find_hit_skip`). Every plan of every page run
(each turn's page run replays the attempt from the start, so a turn's plans are made again in the later runs):
| plans | n | truth in the states | claimed pp | >= 95% | true states' share on the planned frame (mean, vs mean claim) |
|---|---|---|---|---|---|
| post-hit T2 fresh locks (1234abcd full search; 2b7e1516, 9e3779b9 stream locks) | 14 | **14 / 14** | 0.754-0.991 | 6 (all with truth) | 0.927 vs 0.878 (11 scored) |
| T1 fresh locks (skip plans) | 9 | 9 / 9 | 0.602-0.711 | 0 | 0.803 vs 0.657 |
| all plans >= 95% | 6 | **6 / 6** | 0.955-0.991 | 6 | 0.992 vs 0.972 (4 scored) |

Turns pressed (T1 forced to a hit on all three seeds): post-hit T2 planned and pressed on 1234abcd (0.848, frame 360) and
9e3779b9 (0.78, frame 203): **Bowser missed both**; 2b7e1516's T2 plan came 15 s after the hide (the patient runner had pressed
blind at 12 s: missed). T3 / T4: the page runs that replay the attempt for T3 / T4 often did not re-lock T2 under load (the
reads differ run to run), so T3 was blind (2 missed, 1 hit) and T4 unplanned (Mario down after the second hit). No pressed plan
>= 95% failed; no plan >= 95% without the truth in its states. Calibration is conservative (true share above the claim): the
claims hold the background doubt and the press spread.
v101 (old trace): the same post-hit locks read "0 true states" on every plan.

## 4. T6's countdown (console log fb0449, "the beeps seemed to glitch by speeding up on turn 6, then there was no display")
- `fb2PlanP` beeped its own 3 beeps 300 ms apart and took the first frame ~0.8 s ahead: planned at 489.33 s for 490.94 s, the
  countdown squeezed against the runner's 500 ms / lead 1.5 s. Now it uses the runner's countdown (`playBeeps`, the first frame
  whose press leaves `earliestPress` ahead), as T1-T4 (fb14Plan) and T7 (fb2PlanT7) already did.
- The frame passed with no Do Nothing read (he confirmed 8.6 s later, c 391.8): nothing was planned or shown again. Now a T6 plan
  0.6 s past its press time with no confirm is made again (`fb2Replan` 'target passed': beeps on a later frame or "No edge").
- fb0449's turns (numbers only): T1 skip pp 0.57, err +1.04, Bowser missed; T2 carried 0.99 missed; T3 0.82, err +2.06, hit;
  T4 fresh lock after the hit pp 0.94, err -1.2, missed. (The popup lever `fb2PlanK`, off the route since v97, keeps its own beeps.)

## 5. The skip box read as the panel (console skip clips fb0443 / fb0447 / fb0449)
- The page sees the message box and the Strategies panel with the same delay (to 1 ms), and on console the box goes 2 game frames
  after the in-game A icon, the panel 1 (VAN.K 3 - VAN.S 2): the emulator's "box 2.0 early against the panel's 0.72" does not carry
  over. **`FB14_READX.K` 3.4** (v101 4.7), VAN.K 3 / Kon 0 kept. The skips' errors become +2.3 / +1.3 / -0.3 (the third inside its
  420-422 window: Bowser missed, as planned); the page's k values were right. Box onset - bar hide 251-252.5 game frames (model 253).
- A box onset read after dropped pictures (fb0449: ~1.5 frames late) brings the skip window's top end in by the frames of the gap
  (`FB14.box.gap`, `fb14SkipWin`).
- Not changed: on console the HUD bar hides ~7-8 game frames after the Cloud Nine menu A (the model's 2); the skip re-anchors on
  the box, but it may matter for "Confirm Cloud Nine on the beep" (P + 332).

## 6. The Press check row (the runner: "last frame seems to be stuck on 1.1")
The Final Bowser confirms (T1-T4, the T1 skip, T6) never reached the Press check row, which kept an older fight's generic press.
Each one on the beeps now shows there (`leverPressNote`: "Last press (Final Bowser T2, Do Nothing): 0.8 frames late", with that
lever's own correction), and is not added to the generic presses (Calibrate / Beep offset).

## Tests
New `test_fb14_v102.js` (in `run_suite.sh`): the truth offset (`fb14TruthZero`), the fresh floor and its lifting, T3's floor kept,
the harness / page hooks, K 3.4 and the onset gap, the e2e fixture (no >= 95% plan without true states; post-hit plans with the
truth; calibration; no pressed >= 95% plan failed), the Press check row on the page, fb0449's T6 countdown and the replan after a
passed frame. Version checks to v102 (test_fb14_v101 accepts v101+).
Suite on this build (page built to both the default folder and `timeout_timer_v102`): all pass but the tests whose inputs are
not in this container (test_torch_core, test_route_replay, test_session_plans, test_capture_replay) and test_hw_v77 (its pinned
old builds), as before.

## Not done
- The b13 build rebuilt after the restarts does not lock 1234abcd's T1 (best 2604 / 1.0; v99-v101 locked it on the earlier b13):
  not analysed. Page runs re-lock differently under load (1234abcd's T2 lock in its T2 run, none in its T3 run), so the T3 / T4
  post-hit plans were rarely reached; FORCE_HIT=1.2 (a T4 fresh lock after a T2 hit) was started and lost to a container restart.
- The cap's 0.1 is a policy floor, not fitted: with the truth in every measured fresh lock the data cannot fit a false-lock rate.
- Not on console: K 3.4, the T6 countdown / replan, the fresh cap.

# Time Out Timer v101: Final Bowser T1's lever is the A that skips Cloud Nine's message (Nov 13)

The runner: skip Cloud Nine's message with A (faster) and make that A the T1 lever, beeped. Route texts unchanged (T1 stays
"Charge; Cloud Nine"). Numbers only in `fixtures/cn_skip_v101.json` and `fixtures/e2e_v101.json`; no clip, frame or picture
committed.

## 1. The skip is a lever (emulator, `fb2_route/cn_skip.py`, debug core, b13 T1)
- Cloud Nine's message ("てきのこうげきが はずれやすくなったぞ!", an opaque beige box 200,191,164 across the top, 320-space
  x 47..272, y 82..105) shows from the Cloud Nine confirm P + 255 (the first render with it) and closes itself on P + 315
  (last render + 317). It prints whole: no speech blip.
- **One A on P + k, k = 255 .. 314, closes it and Bowser's AI draws on the A's frame + 17** (else on P + 332). Nothing else
  draws between (aura, bolts, coin, step only); the one A adds no blip draw. An A on + 254 or earlier, or + 315 or later,
  changes nothing. The box is gone from the render A + 3.
- Same window on 9e3779b9 with Cloud Nine 30 frames later (W 60), without the three-chances presses, and with them moved
  (120 / 140 / 160): the window is the confirm's.
- Every skip frame gives another AI seed (LCG steps confirm -> AI 531 .. 639, about 1.8 a frame): the dodge test
  value over the 60 frames: 1234abcd 43 values, misses on 30 / 60 frames; 9e3779b9 41 values, 35 / 60; miss / hit edges every
  2-3 frames (no skip: claw 56 / fire 67). **A usable lever, window 60 frames (2.0 s), edges per frame.**
- Draws between the skip and the AI: the frames' own (aura 16 per 20 frames, coin, bolts, step): 17 frames.

## 2. The page (`fb14_live.js`)
- **Settings > "Final Bowser T1: Confirm Cloud Nine on the beep"** (`s-fbc9`): "no" (default) = the skip is T1's lever; "yes"
  = v100 exactly (Cloud Nine's press on the beep, read from the bar / screen, its message plays out). Kept with the settings.
- **The model:** Cloud Nine's input keeps its puffs on P + 200 .. 209 and the AI on P + 332, and now records P (`S.p1`). A skip
  input on F moves the turn's AI event to F + 17 when F is inside the message (`fbSkipEv`: P + 255 .. P + 314, P the box's own
  onset once read, else the state's P); outside it nothing moves. `fb14Share(…, 'skip')` scores each skip frame from a state
  stepped to F + 16; the plan's share averages the reading's -1 / 0 / +1 (0.2 / 0.6 / 0.2, `FB14_SKUNC`, as Cloud Nine's).
- **The flow:** on T1's lever step in skip mode the page says "Cloud Nine now, no beep for it ... the beep says when to press A
  to skip its message" and beeps nothing. Once Cloud Nine's confirm is in the states (read live, or applied when the lock lands
  after it) the T1 plan is the skip (`fb14SkipTick`, whatever step the route shows: the screen's close moves it to T2's
  Charge), over the message's frames P + 258 .. P + 311 (`FB14_SKIP_M` 3 in from each end; before the box shows the top end
  another 6 in, `FB14_SKIP_LATE`). Everything else is the Do Nothing plan's: the edge rule (zwChoose, Best chance), the
  hysteresis (`FB14_EDGE_ON / OFF`), the anchor (`fb14Anchor`), the tick's re-score / refine / stop, the beep times
  (`fbPressT`). The skip plan is exempt from the step-screen-lost cancel (`planScreenLost`: its screen is the message).
- **The press correction per lever:** the skip has its own store (`LEVER_STORE.fb14sk` = `tot-fb14skip-v101`, learned like the
  Do Nothing lever: 4 presses, shrunk n / (n + 4), at most 1.5 frames); a skip plan's beeps use it (`fb14Bias('fb14sk')`), the
  Do Nothing levers keep `tot-fb14press-v93`. The status shows both.
- **Reading the message** (`fb14BoxFrame`): a 22 x 4 grid inside the box (320-space x 50..270, y 84..103); up when 55% of the
  cells are its beige (R > 140, G > 128, B > 95, R - B 8..85, |R - G| < 35: a cell with ~30% text still counts). Watched only
  in T1's skip phase, P + 200 .. P + 400. Two pictures up = the onset (`fb14BoxOn`, its P: the box's first picture is P + 255);
  then two pictures gone = the skip (`fb14SkipConfirm`: `fb14Confirm` lever 'skip', err against the plan, the press into the
  skip store, the skip into the states on the panel's -3 .. +3; a box that closed on its own reads + 315: nothing skipped).
- **The reading offset** (`FB14_VAN.K` 3 / `Kon` 0, `FB14_READX.K` 4.7): through the e2e renders, the capture simulation and the
  page, the box's onset / gone read 1.44 / 1.46 / 2.0 frames before the truth raw (three readings, two seeds) where the panel's
  read 0.72 before; the console's panel needs +3.4 (v94 / v96), so the box gets 3.4 + 2.0 - 0.72 = 4.7, the transfer v96 made
  for the bar (one press chain, one clock). Not borne out on console; the 3-frame window margin covers a transfer off by ~2.7.
  In the emulator the skip therefore reads ~+2.7 late, as the e2e's Do Nothing does (+2.6 .. +2.7).
- **Cloud Nine's own reading under load:** the runner now confirms Cloud Nine during the T1 search; the e2e read it 3-7 frames
  late on two runs (pictures dropped by the busy page), -1 on the others. A screen-read Cloud Nine seen after a gap between
  pictures spreads its shifts over the gap (`fb14GapShifts`, as the bar's hide); the box onset gives P again for the window.
  P matters to the AI seed only through a coin draw near the puffs (the draw count is the same), so the true-seed states kept
  their predictions with P off by 6 (9e3779b9: 0.99 at the planned frame, Bowser missed).

## 3. End to end (`fb14_e2e.py` SKIP=1 RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1, b13, T1-T4, page v101)
The harness's runner confirms Cloud Nine 15-45 frames after its target shows (no beep), then skips the message on the page's
skip plan (or blind on + 267); T2-T4 as before (the patient runner). Bowser missed = "miss".
| seed | T1 (skip) | T2 | T3 | T4 |
|---|---|---|---|---|
| 1234abcd | 0.772, skip + 270: **hit** (+269 / +271 miss) | fresh stream lock after the hit: 0.913 miss | 0.823 miss | 1.0, the wave missed |
| 2b7e1516 | 0.722, + 306 (planned again on the box onset): miss | 0.977 (carried) miss | 0.817 miss | 1.0, the wave missed |
| 9e3779b9 | lock doubt 0.83: "No edge", blind skip + 267: hit | 0.866 miss | blind: miss | 0.962, the wave missed |
Earlier v101 builds on the same seeds (T1 only): 1234abcd 0.784 + 270 hit, 0.812 + 291 miss; 9e3779b9 0.818 + 304 miss,
0.768 + 271 miss (its true-seed states read 1.0 on the planned frame both times). **v100** (bar lever): T1 0.815 / 0.894 /
0.949, all missed; T2-T4 as in the v100 table.
- **Safety:** 4 plans claimed >= 95% (2b7e1516 T2, T4; 1234abcd T4; 9e3779b9 T4): Bowser missed on all; no beep without an
  edge (9e3779b9 T1's weak lock said "No edge"). Over all v101 runs the T1 skip plans pressed claimed 0.72-0.82 and Bowser missed on
  4 of 6 (expected ~4.7).
- **T1's claims are lower than v100's** (0.72-0.82 against 0.82-0.95): the skip is planned right at the lock (the runner
  confirms Cloud Nine during the search; the HUD and its coin are hidden through Cloud Nine's animation, so no evidence comes
  in before the message), on the fresh lock's doubt (0.005-0.27), averaged over the reading's -1 .. +1. The window is a 60-frame
  message, so the plan usually has a run of 1-2 frames; it is honest (true-seed share at the planned frame 0.68-1.0).
- **Found by the e2e and fixed in v101:** zwChoose's "later" reach picked + 315 (past the message, a skip that does nothing:
  now `lim` holds a skip plan inside the window); Cloud Nine read 3-7 frames late under the search (gap shifts); a T2 carried
  lock in 3.5 s planned Do Nothing 3 frames before the runner could be on it (M + 166; Bowser hit): **a Charge turn's Do Nothing
  is not planned before M + 176** (`FB14_DNMIN`; the e2e's earliest confirms M + 157 .. + 174, console 5.2-5.9 s after the hide).
- In the emulator the box readings come ~+3 late (the console transfer above), so the box onset moves the window 3 frames late
  and a plan near its low end is made again (2b7e1516: 475 -> 522); on console that is the intended correction.

## Tests
New `test_fb14_v101.js` (in `run_suite.sh`): the emulator scan (the window, AI = skip + 17, the values and edges per frame,
the invariance), the model (the AI event moved, a skip outside the window ignored, the share flat outside and moving inside,
equal to each state's own skipped outcome, the -1 .. +1 average), the lever ids and per-lever beep correction, the setting
restoring v100, the box cells and the onset / gone reading into the states, the page's setting / store / screen-lost exemption /
route text / version, the e2e fixture (no >= 95% plan failed, every skip inside the window). Version checks to v101.
`test_console_1110b.js` 7 runs with "Confirm Cloud Nine on the beep" (its log's lever; in skip mode a plan after Cloud Nine
is the skip, by design); `test_jr_restart.js`'s version check accepts v1xx. Suite on this build: all pass but the tests whose
inputs are not in this container (test_torch_core: bot1/data; test_route_replay / test_session_plans / test_capture_replay:
uploads) and test_hw_v77 (its pinned v77 / v90 builds).

## Not done
- **Not on console:** the skip's reading offset (`FB14_READX.K` 4.7) is transferred from the panel through the emulator; the
  first console session should compare the skip's `fb14Confirm` err with the plans (the skip store learns the runner's own lag)
  and check the box colour rule on the capture (`fb14BoxOn` frac). The message box's text / colour may differ on console
  capture (only Glide64 renders were measured).
- The T1 lock's quality (9e3779b9: doubt 0.83 on one run, 0.27 on another, 0.15 on the first) and T1's claim at the lock are
  unchanged; waiting for coin evidence is not possible (the HUD is hidden through Cloud Nine).
- After a hit (1234abcd T1) the T2-T4 fresh stream locks held no true state (truth trace) and still planned up to 1.0 (the
  outcomes were misses): a v100 behaviour, not changed here.

# Time Out Timer v100: Final Bowser reads Bowser's attack each turn; the lightning onsets logged; the plan refined as states narrow (Nov 13)

The runner: "observe the coin after the charge to further lock the seed, or use Bowser's previous attack to help pinpoint
it". Numbers only in `fixtures/console_v100.json`; no clip, frame or picture committed.

## 1. Bowser's attack, every turn (`fbAtkFrame`, `fbAtkDecide`, `fb14V100`)
- **Fire breath:** the share of saturated orange (R > 190, R-G > 90, B < 90) on the page's 32x24 game box. On the Nov 12
  console clips (23 Bowser turns, windows from each lever confirm to the next turn) every fire turn reads 0.34-0.69 for
  2-3 s, every other turn at most 0.016; the emulator's T1 fire 0.335. Rule: 20 pictures at >= 0.08 = fire; >= 240
  pictures watched under 0.05 = not fire; else unread. **24 / 24 right.**
- **Claw or body slam** (a turn with no fire and no hit): the min of an 8-picture mean x-centroid of Bowser's warm colours.
  The slam lands on Mario (17-47 T2 0.20, 17-33 T1 0.21), the claw stays a step off (15-33 T2 0.33, 17-33 T2 0.34, 04-35 T2
  0.32); slam <= 0.24, claw >= 0.30, between unread. Not read on a hit turn (the death and the revive move the camera).
  5 / 5 on console by eye; the emulator runs read 2 claws (2b7e1516 T1, 1234abcd T3) whose next plans held at 1.0 and missed.
- **The wave / Lightning Blast / Star Rod / Recover** are not told apart from each other: at T4 "not fire" is what is read
  (the 4 console T4 waves: 0.005-0.010).
- **The cut:** in `fb14Weigh` a state whose AI picked another attack that turn keeps `FB14_ATKW` 0.003 (fire / not) or
  `FB14_CLSW` 0.15 (claw / slam); off the model the attack is as likely as Bowser's odds (the background doubt x 0.5 each).
  It applies to every carried state with that turn's attack (T1-T4; T4's is decided at the Peach Beam's hide, before the T6
  bases are taken). After a hit the carry is dropped as before and the next lock is fresh (its states start after that
  attack), so a hit turn's attack has nothing to cut; T5 / T6 attacks are not modelled.
- **Logging:** `fb14Attack` per turn (fire, cls, pictures, fire run, minC); per plan `fb14Evidence`: the states each
  evidence cut, the states kept and the doubt without / with the evidence, and the plan's chance without (`pp0`) / with it.

## 2. The lightning: onsets read, not used
`fbBoltFrame` reads violet points on the sky under the bar in the menus (no Bowser stretch, no Charge burst) and logs an onset
(`fb14Bolt`) after 6 quiet pictures. The evidence (`fb14V100`: a state with no draw of its phases within 2 frames of a bolt
keeps 0.05) is written and tested but **off**: `FB14_BOLT_D` (the onset's delay after the draw) is not calibrated. The e2e's
truth trace (`fb14TruthPh`, diagnostic) shows the true seed carried by several phase pairs at the lock (9e3779b9: 8+), and the
menus showed only 1-4 onsets per turn (Mario's menu camera shows little sky; on console the bolts land anywhere along a 359
draw, many off screen). Calibrating needs the phases at a later truth point and more onsets; until then a wrong delay could
only cut true states, so it stays logged only. **"Lightning phases from the picture: still not used."**

## 3. The plan refined as the states narrow (`fb14Tick`, `fb14Refine`)
A running plan under `FB14_UP` 0.95 whose states narrowed (10% fewer, or the doubt 0.02 lower) is made again before its first
beep (at most every 0.7 s): `fb14Anchor` keeps the anchored frame unless a frame `FB14_ANCHOR_TOL` better is in reach, so
the beeps do not jump. The bounded "wait for more evidence" option was not built.

## 4. Other observables
The popup close, Lakilester's menu timing, Mario's HP and the Peach Beam are already inputs (v86-v99); nothing new was added
for them.

## 5. The effect
**Console replays** (`test_console_v100.js`: the Nov 12 logs' fb1 captures at their own page times, the log's coin and
inputs, each turn's first plan made again without / with the clips' attacks): 22 plans, 12 with a frame. pp >= 0.95: 7 / 12
before, 7 / 12 after (median 0.984 -> 0.985). The attacks cut many states (7483f3b1 T3 57 -> 27, 1509e942 T3 34 -> 19, T4 8
-> 6, 7483f3b1 T2 114 -> 89) but those plans were already ~1.0 (T2 / T4 carried) or under the T3 floor; 7483f3b1 T2 0.94 ->
0.935. Stream locks (T2 / T4 fresh) are not re-made by the replay (they show "edge" at frame 0).
**Emulator** (`fb14_e2e.py` RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1, b13, T1-T4, three seeds, page v100):
| seed | T1 | T2 (pp0 -> pp, states) | T3 | T4 |
|---|---|---|---|---|
| 9e3779b9 | 0.949 miss | 1.0 (0.978 -> 0.978, 73 -> 63; T1 fire) miss | 0.823 (339 -> 281) miss | 1.0 (368 -> 194) wave missed |
| 2b7e1516 | 0.894 miss | 1.0 (0.97 -> 0.986, 312 -> 300; T1 claw) miss | 0.823 (1656 -> 1442) miss | fresh lock 0.641 (no cut) miss |
| 1234abcd | 0.815 miss | 1.0 (0.976, 72 -> 64) miss | 0.823 (200 -> 84) miss | 1.0 (68 -> 30) wave missed |
v99 on the same build: T1 0.74 / 1.0 / 0.93 (planned after the patient runner's 12 s: blind), T2 0.997 / 1.0 / 0.957, T3 0.823 x 3,
T4 1.0 x 3. Turns >= 95%: v99 T2 3/3, T4 3/3; v100 T1 0/3 (0.949), T2 3/3, T3 0/3 (the floor), T4 2/3. T1 has no earlier attack
to use; its plans came in time on these runs (not a v100 change: the machine load differed).
**Safety:** all 12 e2e turns were pressed on the planned frame and Bowser missed every one (5 claims >= 95%); in the console
replays no claim >= 95% falls on a frame Bowser hit. **T3 keeps `FB14_T3_FLOOR`** (the console T3 coin offset is still
unexplained; nothing here makes T3 exact).

## Tests
New `test_fb14_v100.js` (the classifier on synthetic grids, the console calibration from the fixture, the cut counted per
evidence with the doubt before / after, a fully contradicted carry over the edge, the bolt onsets and the bolt factor, the
e2e fixture) and `test_console_v100.js` (the replays above), both in `run_suite.sh`. Version checks to v100.

## Not done
- The lightning evidence (calibration of `FB14_BOLT_D`); the wave / Lightning Blast told apart at T4; T5's attack for T6.
- The bounded wait before the first beep; T6 end to end.

# Time Out Timer v99: Final Bowser T6's beeps kept, T6's Charge armed without a carry, the emulator check through T4, T3's lag measured (Nov 13)

Console attempts 441170cf (page v98, clip 18-41-14: "almost had it, but it lost the seed on turn 6"; T1-T4 worked, T2 / T4
carried at 100%, T3 82%) and 7483f3b1 (page v97). Numbers only in `fixtures/console_v99.json`; no picture committed.

## 1. T6: the beeps cancelled 0.02 s after the plan (441170cf)
- The T6 Charge locked on the 882 carried candidates (171.18 s, 3 states); `fb2PlanP` 171.20 s: Do Nothing on k 132, pp 0.60
  (over Best chance 0.4: the edge rule passed), window 1, tPress 172.54; `beepsCancelled` (3) at 171.22; no plan or "No edge"
  after it; Do Nothing confirmed 53 s later, unplanned.
- **Cause: the page's screen-lost rule** (the step's target screen off for over 1 s with a plan whose press is ahead:
  `cancelPlan`, silent). T6's step screen is Lakilester's Strategies screen; its plan is made on the Charge's lock, before
  that screen opens, and the screen had been "lost" since the Charge: the next picture cancelled it. v82 exempts an early plan
  (made before its screen showed) until the screen has been seen and gone; the fb2 plan was not marked early. Not the fb14
  tick (it only touches fb14 plans), not v98's sample rescoring, not the edge rule, not the popup watch.
- Then nothing replanned: `autoPlan` never reached `makePlan` on the T6 step, and `fb2PlanP`'s own "No edge" text was left to
  `makePlan`.
- **Fix:** the T6 plan is early (`st.plan.early`); the rule is `planScreenLost` and logs `planScreenLost`; a T6 plan lost all the
  same is made again (`fb2Replan`: beeps, or "No edge" with its reason); `fb2PlanP` under the edge shows "No edge: …" at once;
  `autoPlan` runs the T6 step (twice a second, as the other steps).
- **The timing:** the popup closed on k 76, Lakilester's menu opens 17 frames later (k 93); k 132 is 56 frames (1.87 s) after the
  popup and 39 after the menu. Its earliest frame 130 is `FB2_PMIN` (not the beep lead), so all three beeps (from k ~105) fall with
  the Strategies screen up: consistent.

## 2. T6's Charge not triggered (7483f3b1)
T4's carry was gone (196.9 s, `fb14CarryGone`); T4 confirmed 201.3 s (before a lock, `FB14.p4t` set). The Peach Beam's hide
(207.65 s) set **no T5 mark**: `fb14HideWatch` returned without a carry (`FB14.t0` null), and on T6's step with no carry
`fb14Frame` returned before it. So `fb14ArmOk` held the FB2 reader to T4's confirm + 45 s (246.3 s) and the T6 Charge's hide at
229.29 s (28 s after T4) armed nothing. **Fix:** the Peach Beam's hide marks T5 with or without a carry (`fb14Peach` logs
`F: null, why: 'no carry'`); the T6 hide 21.6 s after it arms. (The clip was not decoded: the log's hides and the code path
explain it.)

## 3. The emulator harness: T1 locks; T1-T4 on three seeds
- After the container restart the states were rebuilt (`make_states.sh`, BUILD=0) and a new T1 build (`b13`: Mario 10 HP,
  Bowser 80, written as route_build does). On it **v98 and v99 both lock 1234abcd's T1** (ratio 2.64; v98's runs on `b12` read
  best 1.02-1.08). The page did not regress; the `b12` build (gone with /dev/shm) cannot be compared. Mario stands 16.6 px /
  5.8 units off the camera table on both builds (the page's centring handles it).
- T1's plan still came just after the patient runner's 12 s: the search takes 6 s on this 4-core machine and the fresh lock's
  placement check (-1 / +1 re-reads) ran its two workers one after the other (2.7-4.3 s). They run in parallel now (1.6 s).
- `fb14_e2e.py` (RUNNER=patient GUARD=1 TRUTH=1, T1-T4), `fb14_t3check.py`: **PASS** on all three.
| seed | T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| 1234abcd | locked, plan after 12 s, blind: miss | 1204 (0.997): miss | 1771 (0.823): miss | 2327 (1.0): wave missed |
| 9e3779b9 | locked, plan after 12 s, blind: miss | 1257 (1.0): miss | 1818 (0.823): miss | 2346 (1.0): wave missed |
| 2b7e1516 | locked, plan after 12 s, blind: hit | fresh lock, 0.957: miss | 0.823: miss | 1.0: wave missed |
  T3 was planned on carried states every time (no drop, no re-lock needed). T6 was not run.

## 4. T3: console lag across the Jelly? Not found
- Console: the bar hidden across the Jelly, as the page read the clips live (barHide -> coinBack): 4667 / 4633 / 4650 ms
  (c6469b35 / 7483f3b1 / 441170cf) = 139.6 / 138.6 / 139.1 frames.
- Emulator (`fb2_route/jelly_hud.py` on b13, the top HUD strip per game frame from the Jelly confirm): changes on +4, gone +8, back +144
  (Lakilester's menu, battle state 14, on +154): hidden 136-140 frames.
- So lag frames during the Jelly animation are at most ~3.6 and at least ~-1.4 frames, the same on all three attempts within a
  frame: they cannot give v98's 3.4-6.5 frames, which also varied (and c6469b35's T1 shines were already 3.4-5.1 late before any
  Jelly). The difference is not lag in the Jelly; not modelled. **The T3 floor stays** (`FB14_T3_FLOOR` 0.35).
- 441170cf T3: planned 1463 (window 1462-1464, 82%), pressed 1461.09, Bowser missed (and T4's carried lock matched): one more
  outcome outside the planned window that the floor's honesty covers.
- Seen on the way: the emulator's HUD leaves on +4..+8 while `FB14_HIDE.jelly` is 2; not changed (the e2e T3 plans read the Jelly
  from the same hide and missed every time).

## Tests
New `test_console_v99.js` (in `run_suite.sh`): 441170cf's T6 replayed on the page (the plan kept on the picture 23 ms after it;
a lost T6 plan logged and made again; after its screen was seen and gone the rule acts; a lost plan under the edge says "No
edge"); 7483f3b1's T5 mark and the T6 arming; the e2e numbers and the parallel placement; the Jelly HUD numbers and the floor.
Version checks to v99; the page tests' default page paths to `timeout_timer_v99`.

## Not done
- T6 end to end in the emulator; the T6 read with no carry (a full FB2 search) on 7483f3b1's clip.
- The clips were not decoded frame by frame for item 4 (the page's live bar readings were used); the page's coin-box detector on
  the emulator's Jelly was not run (the HUD strip stands in for it).
# Time Out Timer v98: Final Bowser T4's beeps hold, T3 never claims 100% and re-locks on the stream (Nov 12)

Console attempts c6469b35 (page v96, clip 17-33-59: "turn 3 and 4 fail") and 7483f3b1 (page v97, clip 17-47-17: "mostly
fails"). Numbers only in `fixtures/console_v98.json`; no picture committed.

## 1. T4: the moving beep (both logs) — the sample, not the coin
- c6469b35 T4: fresh stream lock 2.39, plan 207 (pp 0.81, doubt 0.003); 1.2 s later `beepsStopped` at 0.46, doubt 0.002; the
  next plan 273, 66 frames later (the anchor could not hold 207: it was already behind the earliest beepable frame).
- 7483f3b1 T4: lock 1.91, then 212, 318, 385, 394, 466, 537, 616, 687 in 16 s (three stopped by the tick at p 0.56 / 0.44 /
  0.14 with doubt 0.01-0.04, the rest replaced before they played): no beep ever played, confirmed unplanned.
- **Cause.** The plan and the tick scored on a 150-state sample taken as every k-th state by list position, unweighted, with
  k from the list's length. One state cut by the coin moved k and swapped the whole sample; the plan's best-of-the-next-second
  frame (picked on one sample's noise) then read 0.15-0.5 lower on the tick's sample. Replayed (7483f3b1's T4 capture through
  the page): frame 212 reads 0.42-0.71 on such samples of one list, 0.50 on all 24000 states. Not the PlanHeld bar rule, not
  the edge: the doubt never moved.
- **Fix** (`fb14Sample`, `fb14Resample`): each state is in the sample by its own fixed draw (hashed once from its content)
  with a chance proportional to its weight, and stands for weight / chance (Horvitz-Thompson): the heavy states are always in,
  the sample is nested as states are cut, 300 states. The plan keeps its sample; the tick re-scores that sample with the
  states' weights now (the ones the coin cut drop out), so only the coin can stop the beeps. On the replay frame 212 reads 0.495
  on the plan's sample and 0.495 after 10% of the states are cut (v97's samples: 0.526 -> 0.487).

## 2. T3
- **c6469b35:** T1 planned 63%, pressed +1.69, missed; T2 carried, 96% (window 6), pressed +2.46, missed. After the Jelly the
  first T3 weigh found no state (`fb14AllOut`, `fb14CarryGone`): the shines after T2's confirm (978.8, 1072.0, 1120.8 on the
  clock) against the states' 1019 / 1091 / 1139. A replay of T1's capture carried onto T2's seed (118469 combinations of T1's
  confirm, T2's Charge frame and the nuisance) has no state within the coin window for all three: the T1 shines already sit
  3.4-5.1 frames after the states' (the window allows 4.5), 978.8 is 6.5 after the nearest.
- **7483f3b1:** T1 64% (+0.32), T2 carried 94% (-0.55), both missed. T3 planned **1434 at 100%** (window 4, doubt 0) after
  the Jelly; pressed -0.37 inside the window; **Bowser hit**.
- **The emulator.** The page's model is exact from T2's confirm to T3's lever on every chain log (7 in the fixture), and on a
  new one with the Jelly at the first Mario menu as on console (1234abcd, `chain_log.py` with the turn ended at the menu: T2's
  Do Nothing -> Mario's menu 166 frames, the Jelly 275; exact over 2567 frames, tests 4 / 4). (A first try with 3-8 menu
  frames had the game eat the menu inputs: Mario used another item on T2, not a model error.) On console the menu came ~140
  frames after T2's Do Nothing and the Jelly 186-197. So the console difference between T2's confirm and T3's lever is **not
  found**: the model replays the emulator, and the console shines sit later than the states by more than the window.
- **What v98 does instead:** T3 is not trusted until that is pinned.
  - `FB14_T3_FLOOR` 0.35: T3's plan and tick keep at least that share of the blind chance, so a T3 claim is at most ~82%
    (never 100%; `test_fb14_plan.js` T3 claimed 0.816 against the model's 1.0).
  - `fb14Relock3`: when the carry is gone or contradicted (doubt over the edge) on T3, the states of T2's lock (`FB14.snap2`,
    the 1500 heaviest, on the stream from that lock) are taken again with T2's Do Nothing confirm at -4 .. +4 and the Jelly at
    -2 .. +2, and the coin matched in a wider window (-3 .. +7 frames, `FB14_WIDE`): a coin-based re-lock on the stream,
    planned under `FB14_T3_RELOCK` 0.45 (at most ~77%), logged `fb14Relock` / `fb14RelockNone`. Once per T2 lock; without it
    the carry is dropped as before (the blind text, never silence).

## 3. T6 (7483f3b1)
The route went to T6's step at T4's unplanned confirm (201.3 s, `fb2WaitShown`). The Peach Beam's hide (207.65 s) set the
T5 mark; the T6 Charge's bar hide at 229.29 s (21.6 s later, past the 20 s arming gate) logged **no trigger**, and the Do
Nothing confirm at 239.6 s came with none (`fb2ConfirmNoTrig`): the T6 lever logic never ran. Why the reader did not trigger
is not found in this version (the clip was not decoded; the carry had been dropped at T4, so the T6 read would have been a
full search).

## 4. The emulator check through T3 (`fb2_route/fb14_t3check.py`): not passed
`fb14_t3check.py` reads `fb14_e2e.py` reports (RUNNER=patient GUARD=1 TRUTH=1, 3 turns) and passes when T3 is planned on
carried or re-locked states with no claim over 0.83. Run on 1234abcd (build: the T1 menu at 10 HP, Bowser 80, written as
route_build does):
- v97 page: T1 did not lock (a no-lock read), T2 locked fresh 8.8 s after the hide, T3 planned at 1.0 on states the truth
  trace does not contain, and replanned every ~2.4 s (the v97 sample loop of section 1); Bowser missed: **FAIL** (claim 1.0).
- v98 page: T1 again no lock, T2's fresh lock came 8.2 s after the hide, its plan 12.2 s (after the patient runner's 12 s),
  the unplanned press hit: the carry was off before T3: **FAIL** (T3 not reached with a carry).
The T1 read failing on both runs is new on this machine's harness and is not analysed; 9e3779b9 / 2b7e1516 were not run.
So the T1-T4 carry through T3 on three seeds is **not shown**.

## Tests
New `test_console_v98.js` (in `run_suite.sh`): the two logs' T3 / T4 numbers; the sample (weighted, the heavy states always
in, nested, the weights' sum, the tick's re-score); the T3 floor and the re-lock on a synthetic carry whose shines come 5.5
frames late; with the page and the log, 7483f3b1's T4 replayed (the plan's sample before and after the coin cuts states).
Changed: `test_fb14_plan.js` (T3 claimed under 0.83), version checks to v98.

# Time Out Timer v97: the runner's route texts, pinned; Final Bowser T6's lever is Lakilester's Do Nothing (Nov 12)

The runner: "stop changing what the route says … all turns should resemble what I put there", and on T6 he "didn't identify
the right turn": the page told him to hold the +3 popup, while his lever is Lakilester's Do Nothing.

## Rule: the route texts are the runner's
Every turn text is pinned by `test_route_texts.js` (in `run_suite.sh`). A turn text never carries an instruction, a note or
parentheses of the page's own: those go in the step label or the status / headline. A change to a pinned line needs the
runner's new wording, quoted here.

## 1. The route texts
- **Final Bowser (Ultra Boots)**, now: T1 `Charge; Cloud Nine`, T2 `Charge; Do Nothing`, T3 `Jammin' Jelly; Do Nothing`,
  T4 `Charge; Do Nothing - Block Wave`, T5 `Peach Beam - Danger`, T6 `Charge; Do Nothing - Close Call`, T7 `Bounce x7`.
  T3-T6 are the runner's verbatim; T1, T2 and T7 follow the same style (to be confirmed with him). Removed from the turn texts:
  "(equip Close Call before the fight: T6 needs it)" (now in T1's Charge step label), "(Close Call equipped)", the popup
  wording and v96's "HOLD the +3 popup — WAIT for the beep".
- **The other fights**, checked against git history since the specs: Duplighosts, Jr. Troopa (RTA and ENDGAME_JR) and the
  Hallway are as the runner wrote them, with v87's removals on his request (Life Shroom, the Spiny Flip numbers) kept;
  nothing else had been reworded. The Normal Boots route is v84's spec text (the spec file named in the task was not on disk;
  the v84 commit is the record), with Final Bowser's phase 2 as v85 rerouted it on his "we can route around it, we just need
  a high cap" (a route change, not a rewording: kept).

## 2. T6: the measurement (`fb2_route/t6dn_log.py`, emulator, JP, debug core)
Build: T1-T4 each on the first lever frame that makes Bowser miss, T4 guarded (A on P + 87: Lakilester blocks the wave and
is not KO'd), T5 Peach Beam + Do Nothing, T6 menu at Danger. DIAGNOSTIC writes (setup only, labelled in the script): Mario
HP 10 / Bowser HP 80 / gRandSeed at T1, gRandSeed at the T6 menu per seed, and (CURE=1) Mario's poison cleared at the T6 menu
(build 1234abcd's T5 left Mario at 1 HP and poisoned, so a dodge died at the T7 turn start whatever T6 did).
- **The popup plays no part.** The popup A (confirm + K) opens Lakilester's menu on K + 17; between the end of the rays (61)
  and the Do Nothing confirm P the only draws are the bolts, the coin and the step, and the seed at a fixed P is the same for
  K = 77, 100, 130 and no press (P 220: e260fa51, P 240: cd60d8f8). The Strategies inputs draw nothing.
- **Bowser's AI on P + 13** on all 51 runs (as T2-T4): RandInt 100, 80, maybe 60 (the T6 attack choice as before).
- **The Close Call test** (rand_int(100) < 30) 52 frames after the AI for Body Slam, **55 for Claw** (62 with Lakilester KO'd)
  and 55 for Fire Breath; after a Close Call the T7 menu 101 (Body Slam) / 134 (Claw, Fire Breath) after the test, with only
  bolts and the coin between (9 runs), so the T7 Power Bounce model (`fb2PB`) runs from the test as before.
- `t6model.py` with the AI frame given (`E=`, `DNDELTA` / `DNMENU`) is exact on all runs (attack and roll, `t6_check.py`).
  Numbers in `fixtures/fb2_t6dn.json`.

## 3. T6 on the page (`fb2_live.js`)
- The T6 Charge still locks (the fb2 profile, the stream prior / the carried candidates from T4 as before).
- **`fb2PlanP`**: for every kept state, the Close Call on each Do Nothing frame P (AI on P + 13), over the next
  max(1, Settings window) s from the earliest beepable frame (and not before confirm + 130); the perfect-press pick
  (`ppPick`, safe3) with the console lag 0 / 1 and the press spread as the popup plan had; **the edge rule** (zwedge): under it
  no beep ("No edge: … Do Nothing whenever you like"). The beeps are fb2's press time **plus T2-T4's learned per-lever
  correction** (`fb14Bias`, the same store `tot-fb14press-v93`).
- **`fb2Confirm`** (the Strategies box closing on T6's step, `checkPress`): read as T2-T4's Do Nothing, `fb14Van('S')`
  (vanish 2 minus v94's +3.4); the press goes into the learned store; the frame into the states on `FB14_SHIFTS_S`
  (`fb2SetP`); the route moves to T7. A lock that lands after the confirm applies it then.
- **T7** is planned from the post-T6 states by `fb2PlanT7` as before: the edge rule, and Close Call assumed equipped (v95:
  the hit share 1 - pLucky is background until the coin shows the dodge branch).
- **Demoted:** the popup plan (`fb2PlanK` / `fb2SetK`) is not called live (kept for the old tests); the popup closing is
  logged (`fb2Seen`) and starts the coin watch, and no longer moves the route. The HOLD headline and its texts are gone.
- **The T6 step**: Lakilester's Strategies screen (cat S) with the T6 Charge as its pre; label "Super Charge (its rays lock
  the seed; close its +3 popup whenever you like), then Lakilester: Do Nothing on the beep → Close Call". From the step
  arming the headline is WAIT: "WAIT on Lakilester's Strategies screen (Do Nothing) for the beep …" (`fb2WaitArm`).

## 4. The emulator check
The page planned the Do Nothing from frame 157 on each seed's true state (seed after the rays, the next coin, the lightning
phases from the log); the emulator then pressed Do Nothing on that frame:
| seed | planned | Bowser | roll | |
|---|---|---|---|---|
| 0badc0de | +159 | Body Slam | 22 | Close Call |
| 13579bdf | +163 | Fire Breath | 13 | Close Call |
| deadbeef | +179 | Claw | 0 | Close Call |
| 5eed0fb2 | +173 | Fire Breath | 19 | Close Call |
(deadbeef and 5eed0fb2: their truth from a run on P 156, where Bowser hit.) The windows were one frame each on these seeds
(the frame either side failed on 0badc0de's 160), so the shown "with your press spread" chance is the honest one.

## Tests
New `test_fb2_v97.js` (the model on the 51 runs, the popup independence, the plans, the learned correction, the reading,
the edge rule, the confirm into the store / states / T7, the step and headline, no HOLD left, the four emulator checks) and
`test_route_texts.js`. Changed: `test_console_1112.js` 5 (the WAIT message; the popup keeps T6), `test_console_v96.js` 5
(the WAIT headline), `test_console_v95.js` 2/3 (the route text), the page paths of v94-v96 to `timeout_timer_v97`, version
checks to v97.

## Not done
- The T7 Power Bounce was not re-run in the emulator with Lakilester up (the harness's menu inputs did not reach the move
  after this T6); its model is v74's (48/48) from the test on, and the stretch test -> T7 menu was checked (bolts and coin only).
- Not on console. The Do Nothing reading and offset are T2-T4's; whether the fb2 clock reads the T6 Do Nothing as fb1's
  clock reads T2-T4's is not measured.
- If the T4 wave is not blocked, Lakilester is KO'd on T6 and the popup is the lever again; v97 does not beep that case.
# Time Out Timer v96: the Final Bowser lever timing pinned (Cloud Nine +2.5, Do Nothing +3.4), the runner late, no chasing replans, T6's HOLD (Nov 12)

Every console Final Bowser attempt so far: 00700c7e / a87486a0 (v92), 906bfb29 / 1509e942 (v94), the new 0dfd444d (v95, clip
16-05-14, "complete fail"), plus the 11-09 / 11-10 logs. Numbers only in `fixtures/console_v96.json`; the clips were decoded
for the overlay A and the HUD bar only (no picture committed). The emulator was not run.

## 1. The carry and stream method does not pin a lever
`tools/fb14_carry_pin.js` replays a lock's capture through the page, puts each candidate lever frame into the states and keeps
those that reach a later lock's seed (and, with that Charge replayed fresh, its rays' end seed).
- **Cloud Nine, 906bfb29 T1** (the only Cloud Nine Bowser missed with a carried T2 lock; 54c12cf2 / 1de38253 are on v89 / v90
  with no Cloud Nine read): T1's lock 7173067f -> T2's narrowed lock 8f17f0b0, 1677 steps. **All 21 frames 260-280** (Bowser
  missing) reach both seeds from some T1 fit (86 states; T2's Charge at M +0 .. +2); 2 coin shines between T1 and T2 tell
  nothing apart.
- **Do Nothing, 906bfb29 T2 / T3 -> T4's lock 1576edf0:** T2 on 19 of 19 frames, T3 on 18 of 19, every Jelly frame.
- **Why:** a Charge seed fixes only how many draws came before it. Cloud Nine's puffs and Bowser's AI / test draw the same number
  of times on any frame (the frame changes their values, not their count), so a lever frame changes the T2 seed only where it
  moves a draw across a coin draw or flips a branch, and some fit covers that. The other attempts had Bowser hit (not modelled)
  or a fresh lock between (00700c7e T2 / T3 -> T4: the same count argument). So the carry gives no offset; the offsets below come
  from the clips and the outcomes.

## 2. The overlay A against the beeps (every Nov 12 clip)
Each clip synced to its log by every bar hide (00700c7e 57013.0, a87486a0 250295.7, 906bfb29 117542.8, 1509e942 412891.7,
0dfd444d 293297.3 ms). For each planned press: the overlay A's rise after the plan's tPress (vblanks) and the page's reading of
the same press (v92 reading - target). The reading minus the lag (K, frames) does not depend on the clock (beep and reading use
the same t0):
| lever | presses | K (v92 reading err - lag / 2) |
|---|---|---|
| Do Nothing | 11 (00700c7e T2 / T3, a87486a0 T2 / T4, 906bfb29 T2-T4, 1509e942 T2 / T4, 0dfd444d T2 / T4) | -4.71 .. -5.74 on 10, -6.71 on one; mean -5.22 |
| Cloud Nine (bar) | 3 with full beeps (00700c7e, 1509e942, 0dfd444d T1; 906bfb29's beeps were stopped 1 s before) | -4.70, -4.21, -4.21; mean -4.37 |

The reading follows the press within a game frame (the panel closes on a game frame, the A is seen on a 60 Hz vblank). After
the same press Cloud Nine's bar reads **0.85 frame later** than the panel. Both levers go through the same press chain (the same
beep formula), so **x(Cloud Nine) = 3.4 - 0.85 = 2.55**.

## 3. The pinned offsets
- **Do Nothing +3.4 stays.** The 10 outcomes (8 of v95, then 0dfd444d T2 hit at +1.79 on a one-frame 227, and T4 at +1.37 on 198,
  where the Peach Beam followed: the wave missed) give best 2.2-2.5, with 3.4 within 0.16 and nothing above 3.5 within 0.7.
- **Cloud Nine by the bar: +2.5** (`FB14_READX.bar`; v94 +1.15). The six Cloud Nine outcomes (0dfd444d T1 added: 259.29, window
  260-261, hit) leave nothing in -1.2 .. +2.15 and are best from +2.25 (v94's +1.15 is 100:1 against). With the Do Nothing offset
  at most 3.55 the transfer above gives at most 2.7; Cloud Nine's floor 2.25 needs the Do Nothing offset 3.12 or more. So
  **2.25 .. 2.65**, 2.5 inside. At +2.5 every planned Cloud Nine so far was pressed after its window (Bowser 5 hits, 1 miss: as
  blind), which is the runner pressing late (below).
- **T1 plans:** the share is averaged over -1 .. +1 (0.2 / 0.6 / 0.2; v95 -2 .. +3 even), so a 2-3 frame window plans with
  confidence again; the confirm goes into the carry on -3 .. +3. The edge rule (zwedge) is unchanged: no beep under it.

## 4. Is the runner late? Yes
- His Do Nothing errors on the v94 / v95 readings: +1.94, +0.73, +1.48, +2.41, +1.79, +1.37 (mean +1.62). The overlay A came
  6.7 vblanks (3.35 frames) after the beep on these attempts against 5.15 (2.58) on 00700c7e, the attempt that won: ~0.8 frame
  later at the controller. The rest is the reading's one-frame grain (K).
- If the offset were short instead (a runner on the beep: 3.4 - 1.6 = 1.8), 0dfd444d T2 (+1.79) would have been in its window
  at 96%; the 10 outcomes put 1.8 at **14:1 against** 3.4's neighbourhood.
- **The learned correction is on again** (`LEVER_LEARN.fb14`, the v93 store `tot-fb14press-v93`, which holds exactly these six
  presses): shrunk n / (n + 4), at most 1.5 frames: **the beeps come 0.97 frame earlier** on his browser. If the true offset is
  at the low end (2.3) that leaves him ~0.4 early, at 3.4 ~0.65 late; either is inside a frame.

## 5. The T2 replans of 0dfd444d (205 -> 214 -> 227 in 0.7 s)
The stream lock (2.7) planned 205 (pp 0.805). The coin then moved the weights: the tick re-scored 205 at 0.487 and replanned;
a replan takes zwChoose's best of the next second from the earliest beepable frame, which had moved later (198), so 214
(0.989). The next tick read 214 at 0.775, under the plan's pp - 0.15, and replanned again: 227 (0.964). The runner pressed 229.
Fixes (`fb14_live.js`):
- **The anchor** (`fb14Anchor`, `FB14.anchor`): the first plan after a lock sets the turn's frame. A replan keeps it while it works
  (perfect press at the edge and within 0.1 of the best in reach); otherwise it takes the workable frame nearest to it (ties: the
  earlier), not the best of the next second; with none near, it moves (`fb14ReplanMoved`). Logged `fb14ReplanNear`. A new lock
  clears it.
- **The tick** replans at a drop of 0.25 (`FB14_TICK_DROP`; was 0.15) or under the edge / doubt as before.
On 0dfd444d's numbers the second replan does not happen (0.775 >= 0.989 - 0.25); the first one would take the workable frame
nearest 205 (the live states were not replayed; the test checks the rule on that shape).

## 6. T6
- 0dfd444d: the T6 step armed at T4's confirm (380.7 s); trigger 409.53; candidates 411.30; the popup closed on **k 77** (its
  earliest) at 411.62; the narrow (886 candidates) 580 ms, `fb2Lock` 411.88 (k ~87). The same as 906bfb29.
- **The HOLD is the headline from the step arming** (`fb2HoldArm` on the step change, before the Charge): "HOLD THE +3 POPUP — WAIT
  FOR THE BEEP", red, 1.9em, blinking (`.hold-blink`); the detail "do NOT press A until the beep …"; logged `fb2HoldShown`. The plan
  loop keeps it until the popup beep is planned or the page says to close the popup.
- **Faster lock: not done.** Of the narrow's 580 ms, stage 2 is 269, the joint 2, the hyps 11: ~300 ms are the workers starting
  (WASM instantiate and the maps per worker). A pool started at the trigger would land the lock ~0.3 s sooner (k ~76-80): still
  not before an A on k 77, so the runner holding the popup is what matters.

## Tests
New `test_console_v96.js` (in `run_suite.sh`): the carry counts, K per lever and the transfer (2.55), the Cloud Nine and the 10 Do
Nothing likelihoods, the band 2.25 .. 2.7 with the page's 2.5, the runner (stored presses, overlay lag), the page's READX / C9UNC /
C9SHIFTS, the learned correction on the six presses (-0.97), the replan anchor (212 not 227; kept while it works; moves when
nothing is near), the tick's 0.25, the T6 HOLD headline at the step arming, the T6 timing. Changed: `test_console_v94.js` 3 (bar
+2.5), `test_console_v95.js` 1 (C9UNC / C9SHIFTS), `test_console_1112.js` 2, `test_press_lever.js` 3, `test_fb14_v86.js` 5 (the
lever learns again), version checks to v96.

## Not done
- The Cloud Nine pin rests on 3 overlay presses with full beeps and the shared press chain; a session on v96 checks it (Cloud Nine
  `fb14Confirm` err should sit with the Do Nothing ones after the correction).
- The T6 worker pool (above); the emulator was not run on a console-like capture.
# Time Out Timer v95: Cloud Nine's offset is not borne out (1509e942 T1), the edge rule on every plan, Close Call at T6 (Nov 12)

Console logs of 2026-11-12 afternoon on v94: 906bfb29 (T1-T4 all missed, T6 / T7; clip 15-33-14) and 1509e942 (the next
attempt, "total fail"; clip 15-38-09). Numbers only in `fixtures/console_v95.json` (the T1 capture is read from the log at
test time). The clips show no in-game input display (overlay only); the emulator was not run.

## 1509e942 T1: a 97.6% plan, pressed inside, Bowser hit
- **Not a wrong seed.** T1's fresh lock (436c26d0, ratio 1.94) lies **21792 LCG steps** on the stream of 906bfb29's T4 lock
  (1576edf0, 240 s before: 91 steps/s, the console rate); a wrong seed lands within 30000 by chance ~1e-5. T2's stream lock
  (7323ca31, 3.38) is 2657 after it, T4's 3014 after that.
- **The doubt 0.041 was the stream prior**, not 0.42: `fb14Prior` finds the seed on the kept stream (`fbStreamSteps`, up to
  30048 steps, no age limit) and starts at 0.05. Justified here (above). The replay of the capture gives the same seed and prior.
- **The clock:** the capture's burst fits +0.2 (frame 3, no shift). But **v94's anchor never ran live**: `fb14TrigPhase`
  read `CHG.frames`, which is emptied after the maps (and `CHG.F0` dropped before the lock): n 0 on every lock of both logs.
  906bfb29 T4's capture fits -1.0 (its clock stayed a frame off; Bowser missed anyway). Fixed: the levels are kept (`CHG.Fm`).
- **So it is the Cloud Nine offset.** Of the 5 planned Cloud Nines on console 4 were hit, where the plans (pp 0.73-0.98)
  expected 0.93. On their windows the outcomes leave Cloud Nine's offset (true = v92 reading + x) anywhere **outside
  -0.85 .. +2.15**; v94's +1.15 (= 3.4 - 2.25, from the display, not from Cloud Nine outcomes) is inside, ~20:1 against on
  1509e942 T1 alone. x >= 2.15 fits all five as outside-window presses (4 hits, 1 miss at ~50% each); x < -1.2 too. Not
  pinnable from these outcomes; it needs the T1 -> T2 carry on a Bowser-missed T1 (906bfb29: which Cloud Nine frame gives
  T2's narrowed lock 8f17f0b0, 1677 steps on) - not done.
- **v95 is conservative on T1** (`FB14_C9UNC`, `fb14ShareU`): the Cloud Nine share a plan sees is the mean over the reading's
  -2 .. +3 frames (in the plan and in its re-score), so a plan needs a long run of frames to claim much; on the replayed lock
  the best T1 plan reads 60% (window 6), not 97.6%. The Cloud Nine confirm goes into the carried states on -3 .. +4.
- **T2:** 82%, window 188, read +2.41 late (190.41), Bowser hit: an outside-window press, consistent with 3.4.
- **T4:** after two hits (Life Shroom), stream lock 2.47 at doubt 0.05: plan 249 (95.7%), the coin moved it (replan at 0.70) to
  251, stopped at 0.28; a new plan 339 (91%, doubt 0.14), stopped as the doubt reached 0.68 (`carryDied`), the runner pressed
  341. The replan / stop rules behaved as designed; the stream lock itself was probably off the hit path.

## The Do Nothing offset (v94 +3.4) with 906bfb29's outcomes
906bfb29 T2 / T3 / T4 missed with v94 readings +1.94 / +0.73 / +1.48 (v92 readings 992.54 / 1417.33 / 1816.08 on windows
993-994 / 1420 / 1817-1820, pp 0.99+), 1509e942 T2 was hit (187.01, window 188). At +3.4 T2 and T3 fall outside their windows
(misses at ~50% each: possible); T4 (phase -1) inside. Likelihood over all 8 Do Nothing outcomes (in the window the plan's
share, outside the blind one): best 3.05 .. 3.55 (3.4 within 0.04 of the best); no refinement is supported (a band 1.55-2.2
is ~0.6 lower). Kept at 3.4.

## The edge rule on every plan (906bfb29 T7: p7 0, win 0, doubt 0.44, and the countdown played; the runner got 3)
- `fb2PlanT7`: beeps only when the perfect-press 7 share (background as no 7) reaches Settings > Best chance (zwedge);
  else "No edge, press normally", no countdown, a running fb2 plan dropped.
- `fb2PlanK` (the T6 popup): the same on the Close Call share; else no popup beep ("close the +3 popup now").
- `zwChoose` (Time Out, Duplighosts, Jr. Troopa, Hallway, Final Bowser T1-T4): the rule on a chosen window kind too
  (it was on "best" only). fb14 / dup / jr / hw go through `zwChoose`; `hwHpCheck` and `mixPlan` already had it; the
  single-seed coin plan is a known seed (no shares).

## Close Call at T6 (the runner: not equipped on 906bfb29)
- `1A5830.c:192`: `player_team_is_ability_active(target, ABILITY_CLOSE_CALL) && curHP < 6` is tested before
  `rand_int(100) < 30`, so **without the badge there is no draw** (and no dodge).
- The outcomes cannot tell "no badge" from "badge, roll 30+": both are a hit, and the hit branch after the test (animation,
  T7 menu frames) is not modelled; the page reads only the HP tens digit (blank at Danger). So: the T7 states stay the dodge
  branch, and **the other 1 - pLucky is background** in `fb2Prune` (906bfb29: 87%): the coin must show the dodge branch
  before a T7 beep. And the route says it: T1 "(equip Close Call before the fight: T6 needs it)", T6 "(Close Call equipped)".

## T6 timing (906bfb29)
Trigger 209.123 s (confirm + 16); the rays end at +60 (210.594); maps 210.907 (313 ms); `fb14T6Cands` 882; the popup closed
on k 77 (211.211, the earliest); the narrow took 608 ms (211.513), `fb2Lock` 211.526 = **k ~88**. The popup window is
k 77-136 (to 213.13 s); with the 3 beeps (0.6 s) and lead the first beepable k is ~112: **24 frames of window left** when the
runner holds the popup. The step now says "HOLD the +3 popup — WAIT for the beep". The narrow was not made faster.

## Tests
New `test_console_v95.js` (in `run_suite.sh`): the streams, the Cloud Nine outcomes and the excluded band, the Do Nothing
likelihood, the T1 replay (seed, stream prior, the v95 plan not 97.6%, the anchor read after the maps), the T7 / popup edge
rule (live: "No edge, press normally", no plan), the dodge-branch background, the route texts, zwChoose. Version checks to v95.

## Not done
- Cloud Nine's offset not pinned (above); the T1 plans stay conservative until it is.
- The T6 narrow (608 ms on 882 candidates) not sped up; the hit branch of T6 -> T7 not modelled.
# Time Out Timer v94: the true press timing from the in-game input display, the Final Bowser lever readings, the fb1 clock anchor (Nov 12)

Method: every clip of 11-09, 11-10 and 11-12 decoded frame by frame (60 fps): the overlay's A (top left), the practice ROM's
own A (bottom, drawn by the game), the HUD bar and the Strategies panel, synced to the logs by the bar hides (every hide at
one offset: b75b56e2 page = clip(19-28-16) + 1688355.5 ms, 4bc65351 = clip(20-17-50) + 1831550.3, 4080354f = clip(19-57-21)
+ 601938.3, the v90 / v93 offsets for the rest). No picture is committed (`fixtures/console_v94.json` holds numbers only).
The emulator was not run.

## 1. Which clips show both displays
| clips | displays |
|---|---|
| 11-09 19-14-36, 19-17-03, 19-25-22, 19-28-16, 19-50-01, 19-57-21, 19-59-56, 20-11-18, 20-17-50 | **both** (practice ROM) |
| 11-10 15-40-48 (8cc2055f) | in-game only (practice ROM) |
| 11-12 04-35-03, 04-38-17 | overlay only |
| the other 16 | neither |

**The display offset:** the in-game A shows **8 vblanks after the overlay's** (67 isolated presses: median 8, mean 8.1, sd
1.6, range 5-13); the release the same. The overlay is the earlier one (USB adapter straight to the capture; the game's
picture goes through the N64's frame pipeline). The in-game A moves in whole game frames (even vblank steps).

## 2. The true press against each reading (in-game display, vblanks)
| from the in-game A to | vblanks | n |
|---|---|---|
| the Strategies panel close (the page's grey read), Final Bowser T2 / T3 / T4, Duplighosts, Jr. Troopa T5 | **2** | 8 of 8 |
| a Charge's bar hide (every fight) | 4 | 29 |
| Cloud Nine's bar hide | 6, 7, 6 | 3 |
| Jr. Troopa's target-screen closes (Bomb / Syrup) | 8 | 5 |
So the panel read is the same game frame on Final Bowser as on Jr. Troopa / Duplighosts, where v90's STRAT_VAN 2.2 fits the
outcomes; Cloud Nine's bar comes **2.25 frames later** after the same press than the panel does (the page took both as
"confirm + 2"). The Jr. Troopa / Bomb / Syrup / Hallway readings are not touched.
**The practice ROM:** the 11-09 clips are on it (its display), 11-10 15-40-48 too; the Nov 12 clips show no in-game display.
Overlay -> event on Nov 12 against the 11-09 Final Bowser clips: Charge hide 12.6 vs 13.4, panel close 9.8 vs 9.0, Cloud
Nine hide 13 vs 14 vblanks (within the overlay's own spread); the frame time from the coin shines on 11-09 33.4286 ms against
the page's 33.427. No extra lag measured from the ROM.

## 3. Clock vs reading (Nov 12, both attempts)
The page's frame 0 against the burst in the clip (the first vblank at the burst's 61 level): 17.0 frames on 00700c7e T2,
a87486a0 T1 and T2, **18.0 on a87486a0 T4**. The page's own capture says the same: T4's trigger picture reads +6.2 above the
base where frame 3 reads +9.8 (median of 26 console fb1 captures), and its level curve is the others' one picture later.
**T4's clock was a frame early** (its trigger picture was the burst's frame 2, taken as frame 3; `trigN` only catches late
ones). Fitted on all 31 console fb1 captures (the new pictures -1.5 .. +3.5 frames around the trigger, against that median
curve): a87486a0 T4 -0.65 and 1de38253 T2 -0.9; the other 29 within -0.45 .. +0.45.
With T4's frame moved, **one offset fits all four Do Nothing outcomes**: true = v92 reading + **3.26 .. 3.51** (00700c7e T2
3.04-4.03, T3 3.26-4.25, a87486a0 T2 not 0.53-1.53, T4 now 1.52-3.51). On the trigger picture's clock nothing fits (v93).
Which part is clock and which reading the outcomes cannot split (the in-game display says the panel is read on the same
frame as Jr. Troopa's, so the Final Bowser constant is the clock / model side of the fb1 anchor), but the beeps settle what
matters: the runner's overlay A came 2.2 / 2.9 / 3.7 / 3.7 frames after the beep's press time on 00700c7e T2 / T3 and
a87486a0 T2 / T4, and on the beep he landed on the planned frame (attempt 1, both won); attempt 2 he pressed ~1 frame later
(T2 read +2.4 on the new reading: Bowser hit; T4 +1.4 in a 2-frame window: Bowser missed). **The beeps are right; the
reading was 3.4 frames short.** Cloud Nine: 3.4 - 2.25 = +1.15 (00700c7e T1 then reads 344.70 on a 345 window, an 80% plan
that Bowser hit; a87486a0 T1 210.09 outside 207-208). 54c12cf2 T2 (897.86, window 896, hit) fits too.

## Fixes
1. **The Final Bowser lever readings** (`fb14_live.js` `FB14_READX`): a Do Nothing confirm reads 3.4 frames later, Cloud Nine
   by its bar 1.15 (a Mario target screen as before), in the confirm, the late (pending) confirm and the replay onto a later
   lock (`fb14Van`). The Do Nothing shifts are recentred, -3 .. +3 peaking at 0 (v93: -2 .. +5 peaking at +3 / +4).
2. **The fb1 clock on the burst's frame 3** (`fb14TrigPhase`, `fb14TrigT`; `fb14Refine1` and the narrowed read): the capture's
   new pictures are fitted against the console curve; at -0.5 or below the anchor moves a frame later (+0.5 and up: earlier).
   Logged as `fb14TrigPhase`. The Charge read's own placement is not changed.
3. The beeps (`fbPressT`), STRAT_VAN 2.2 (Jr. Troopa / Duplighosts), the Hallway and the fb2 (T6) clock are unchanged.

## Tests
New `test_console_v94.js` (in `run_suite.sh`): the display offset, the in-game delays, the practice-ROM comparison, the outcome
table with and without T4's frame (3.26 .. 3.51, none on v93's clock), the four Do Nothing and two Cloud Nine readings on the
page, the beeps unmoved, the phase fit on all 31 fb1 captures and the live anchor on a87486a0 T4's, Jr. Troopa / Duplighosts
vanish 2.2. Changed: `test_console_1112.js` 3 (7 shifts), version checks to v94. Run on v94: test_console_v94, _1107, _1108,
_1108b, _1109_fb, _1110, _1110b, _1112, test_fb14_model / _ai / _v86 / _chain / _v87 / _v92 / _plan, test_press_lever,
test_jr_v87 / _plan / _restart, test_dup_plan, test_hw_hp, test_lock_badge, test_nb_route, test_nb_cc_page: all pass.

## Not done
- The offset is fitted on four Final Bowser outcomes (2 wins, 1 hit, 1 guard) and the fit is 0.25 frame wide; a session on
  v94 checks it (the `fb14Confirm` err against the beeps should now sit near the runner's own -0.6 .. +1).
- Why the fb1 clock is 3.4 frames off the model while Jr. Troopa's is not (the same Charge, the same trigger frame) is not
  found: the emulator was not run on a console-like capture. The T6 popup seen at k 75 (emulator's earliest 77) points the
  same way on the fb2 clock, which v94 does not touch.
- The 11-10 evening clips (no display) were not read; their logs' plans were replans (err -43 .. -91), no constraint.
# Time Out Timer v93: the Final Bowser Do Nothing reading on console, the T4 carry, T6's own step (Nov 12)

Console logs of 2026-11-12 (page v92): 00700c7e (attempt 1, clip 04-35-03, page = clip + 57.013 s) and a87486a0 (holds it, then
attempt 2 with T6; clip 04-38-17, page = clip + 250.296 s), synced by every HUD bar showing. No picture is committed
(`fixtures/console_1112.json` holds numbers only). The emulator was not run for this version (see "Not done").

## What happened
| attempt / turn | plan | read (err) | outcome |
|---|---|---|---|
| 1 T1 Cloud Nine | 345, 1 frame, pp 0.805, doubt 0.29 | 343.55 (-1.45), bar | hit |
| 1 T2 Do Nothing | 206, 1 frame, pp 0.90 (stream lock 2.5) | 202.46 (-3.54) | **missed** |
| 1 T3 Do Nothing | 632, 1 frame, pp 0.96 (carried) | 628.24 (-3.76) | **missed** |
| 1 T4 | none: carried check 16 of 1388, all 16 ruled out by the coin (`fb14AllOut` h 930), `fb14CarryGone` | - | runner confirmed blind |
| 2 T1 Cloud Nine | 207-208, pp 0.77, doubt 0.05 (stream lock 2.27) | 208.94 (+0.94), bar: outside the window | hit |
| 2 T2 Do Nothing | 200, 1 frame, pp 0.95 (stream lock 2.6) | 198.97 (-1.03) | hit |
| 2 T4 Do Nothing | 197-198, pp 0.92 (stream lock 3.04) | 195.98 (-1.02) | the wave came, Mario guarded ("Nice"), HP 10/10: missed |
| 2 T6 | the T6 Charge locked on the carried candidates (1768, ratio 4.15) 2.17 s after the trigger | popup closed on k 75, 0.14 s **before** the lock | no popup beep |

- **The locks are true.** 755a3f96 (1 T1, fresh 2.46) -> cf2a8425 (1 T2) 2747 steps -> b3d77d29 (1 T4, narrowed) 1772 ->
  8c117f00 (2 T1) 12807; every later lock of attempt 2 on the stream. So **T1's hit (attempt 1) was not a wrong seed**: an 80%
  plan on a one-frame window, the press read 1.45 early (and see below: the console reading is not in step with the model).
- **The Do Nothing readings.** The clip: the A on the input display -> the Strategies panel faint 7, grey 9, gone 11 vblanks
  later on both T2 and T3 (Jr. Troopa's clips: the same 7 / 9 / 11), and the page closes the panel on the grey picture as in
  Jr. Troopa, where STRAT_VAN 2.2 fits the outcomes. Cloud Nine's bar hides 11 vblanks after its A. In the emulator (v87 e2e
  9e3779b9) the page read the harness's confirms 0.03 / 0.25 / 0.2 frame late. So the panel reading itself is the same as
  Jr. Troopa's; what is off is the reading against the frames the model planned (the console Charge clock, or the model).
  The offsets x (true = reading + x) each outcome allows on the plans' windows: 1 T2 3.04..4.03, 1 T3 3.26..4.25, 2 T2 not
  0.53..1.53, 2 T4 0.52..2.51. **No constant x fits all four** (attempt 1 says ~3.6, attempt 2 says 0.5-2.5), so the offset is
  not pinned and v93 does not move the reading or the beeps. The runner's errors against the beeps (-3.5, -3.8, -1.0, -1.0) do
  not tell which side is off either (on Jr. Troopa he is -0.6). Also the T6 popup was seen on k 75 where the emulator's
  earliest is 77: the console Charge clocks may run ~2 frames late, the same sign as attempt 1's x.
- **The learned lever correction was live:** the runner's browser held the four presses -3.54, -3.76, -1.03, -1.02 (v90 store),
  n = 4, so from 2 T4's press on the beeps came **1.17 frames later**, away from the presses that won.
- **T4 (attempt 1): why the carry died (most likely; not replayed).** The T2 and T3 Do Nothings went into the states on -2..+2 of the readings; the frames
  the outcomes need (+3..+4) were not there, so the true state carried only the 1% "missed while the model says hit" weight
  twice and was cut by the cap (12000). The T4 rays then matched 16 wrong states, the coin ruled them all out at once, and
  `fb14CarryGone` ended it with no fresh lock: the narrowed read had locked (the T4 seed is on the T2 lock's stream, 1772 steps).
- **Attempt 2 T1's second plan** (target 273 at 259.67 s): the plan's beeps had played; the page's plan loop asked again 0.34 s
  after the bar hid on Cloud Nine's confirm and 0.03 s before that hide was taken as the confirm.
- **T6: no beep.** v92's route went from T4's Do Nothing to the T7 Power Bounce step, whose pre held the T6 Charge; nothing
  told the runner to hold the +3 popup, and he closed it at once (k 75). The read itself worked (the carried T6 candidates).

## Fixes
1. **No learned Final Bowser correction** (`page_template.html` `LEVER_LEARN`): the presses are kept in a new store
   (`tot-fb14press-v93`; the v90 store with its +1.17 is not read) and the correction is 0 until the readings are verified
   against outcomes. The beeps are on v85's frame again.
2. **The Do Nothing confirm goes into the carried states on -2 .. +5** of the reading (`FB14_SHIFTS_S`, weights peaking at
   +3 / +4; Cloud Nine and the Charges as before), so the true state stays in the carry whichever offset holds; the coin and
   the outcome (`fb14Missed`) pick it.
3. **A carry the coin already rules out is no carry** (`fb14CarryWeak`): the lock goes on as a fresh one on the same rays (the
   narrowed read's refine fetches the whole fit list on the last lock's stream; the menu coin dropped if no fit survives it,
   v92), with the turn's inputs replayed. T4 always ends in a plan or a logged "No edge" (the v91 watchdog).
4. **No plan while the bar is gone on a lever step** (`fb14PlanHeld`, 1.2 s): a confirm being read.
5. **T6 has its own route step** (`turn: 'fb2_k'`, the T6 Charge as its pre, read with the fb2 profile): after T4's Do Nothing
   the route is on "Super Charge, then HOLD its +3 popup: close it on the beep"; the popup closing moves it to T7's Power Bounce
   (`fb2StepByPopup`). The new-attempt and arena rules take the T6 step like the T7 one.

## Tests
New `test_console_1112.js` (in `run_suite.sh`): the outcome table (no constant offset; every outcome inside -2..+5; v92's
-2..+2 left out attempt 1's wins), the streams, the v90 store not read and new presses moving nothing, the 8 Do Nothing shifts
(Cloud Nine still 5), the plan held after the hide, T6's step (order, fb2 profile, the hold message, the popup -> T7).
Changed: `test_press_lever.js` 3 and `test_fb14_v86.js` 5 (the Final Bowser lever learns nothing), version checks to v93.

## Not done
- **The offset is not pinned.** It needs the model's per-frame shares around each press (replaying the T2 / T3 / T4 locks
  into states) and an emulator run that reads a console-like capture (fb14_e2e.py with the runner pressing off the planned
  frame by known amounts). Until then the beeps are where v92 put them without the learned correction.
- The FB2 read fixes asked for (v88 / v89's vblank placement, centre, +-1 whole-shift re-reads and the stream prior on the fb2
  profile) are not made: the T6 read of a87486a0 locked on the carried candidates (ratio 4.15); the noise reads of a53781d5 /
  4bc65351 were not replayed. The stream window after the T4 lock would need ~10000+ steps for T5 alone (FB14_T5).
- The T6 -> T7 flow was not run end to end in the emulator; whether the lock comes early enough for a beep inside the popup
  window (k 77-136) when the runner holds the popup is untested on console (a87486a0: lock at about k 83).
# Time Out Timer v92: Final Bowser end to end with the runner's timing, retries, the carried read made fast (Nov 11)

The page tested end to end in the emulator (JP, Ultra Final Bowser phase 2 T1-T4, Mario at 10 HP with the Jelly and a Life
Shroom, GUARD=1, VCLOCK=1, one job at a time on an idle machine) as a stand-in for the runner. `fb2_route/fb14_e2e.py`
gained the runner's timing, retries and forced hits; every bug found is fixed with a test (`test_fb14_v92.js`, in
`run_suite.sh`). No picture is committed.

## The harness (`fb2_route/fb14_e2e.py`)
- **RUNNER=runner**: the confirm on the beeps when the plan is up within DL = 5.5 s of the Charge's bar hide (or before
  the partner's screen is up at all: T3's Jelly), else at 5.5 s unplanned (the console clips: 5.2-5.9 s with no beep).
  **RUNNER=patient**: up to 12 s for the beeps, or 0.5 s after a "No edge". A plan made before the turn's Charge, or
  cancelled by a "No edge" before its target, is not followed. FAST=1: the "+3" popup closed at 78-86 so the partner's
  screen is up ~5.5 s after the hide (faster menu inputs were eaten by the game: the hand stayed on the first move).
- **ATTEMPTS / ATT_TURNS / GAP**: an attempt abandoned after its turns, a gap of 40-80 s with no HUD bar on the screen
  while the game runs on in the battle, then the phase-2 start state with the seed the game had at the gap's end
  (DIAGNOSTIC write). **FORCE_HIT=a.t**: that turn's confirm on the nearest frame where Bowser hits. **FINAL=1**: one
  more page run over everything (the last turn's Bowser turn). Per-attempt render names.
- Screens grabbed in-process (PIL, 0.02 s a picture, the same pixels as ImageMagick's 0.23 s `import`).

## What the console retry is
The clips (fb1844, fb1851, fb1856, fb1905, fb1907) each start at the phase-2 T1 menu (HP 10/10, FP 15/15, the Life
Shroom and Jelly back) and end inside the fight; the retry itself is never on a clip. The logs show what happens between:
Mario's death (B: after T3's Jelly, no Life Shroom left), then 44-76 s with no HUD bar and no coin shine at all, then the
phase-2 menu again. A savestate would put the RNG back; the stream runs on across every retry at 75-89 LCG steps a second
(v91), the in-battle rate. So the battle is restarted in game (the runner's practice setup), not loaded: the harness keeps
the emulator running through the gap and writes the seed it reached into the reloaded phase-2 state.

## Bugs found and fixed (each with a check in `test_fb14_v92.js` unless named)
1. **T1 mis-tracked by the action wheel** (5eed0fb2): the saved Mario screen matched Mario's and Lakilester's action wheels
   (score 0.915 against 0.92 with the hysteresis), its "close" (a submenu opening) moved the route to Cloud Nine before the
   Charge; the Charge's own screen then closed 0.06 s after the burst and was taken as Cloud Nine's confirm; the route went
   to T2 and T1's lock was read as T2's (the v91 "the runner moved the route" rule took the page's own move). Now a cat M
   Final Bowser close counts only with the status bar hiding (`fb14CloseNoHide`; Do Nothing leaves the bar up, so cat S
   is exempt: a first version dropped T2's Do Nothing confirm), a lever close within 2.5 s of its turn's burst is the
   Charge's own (`fb14OwnClose`), and a lock takes the route's turn only after the runner's own click (`userStep`).
2. **No T2 plan after T1's hit** (5eed0fb2): the stream lock's fresh fits took the Life Shroom revive's shines into the
   menu-coin window (the bar up 18 s) and all died (`fb14AllOut`). Rebuilt without the menu coin (`fb14MenuCoinDropped`).
3. **Beeps before the turn's Charge** (5eed0fb2: T2's Do Nothing at 95% during Bowser's T1 attack; T3 before its Jelly):
   no plan until the turn's Charge / Jelly is seen (`fb14WaitCharge`), the watchdog counts that wait as a decision (it
   logged false `fb14NoDecision` on T3).
4. **T4's wave hit never read** (5eed0fb2 attempt 2): the T4 lock landed after T4's confirm and cleared T3's hit with a new
   HP watch that never saw the 10 HP before an open turn: no "Route off", the Peach Beam taken. The watch keeps what it saw.
5. Harness: renders of a retry overwrote the earlier attempt's (the page could not decode its reference screen); stdin of
   the queue eaten by the jobs; the runner's press frame (see "Not done").

## Speed (the carried T2 / T4 read)
v91 (log D T2, console): trigger -> maps 1.76 s, carried candidates 0.37 s, narrowed read 3.0 s (replayed here 4.3-4.8 s,
the structured fits 4.0-4.7 s of it), `fb14Held` + `fb14Check` 1.6 s, plan 0.1 s: 6.6 s. v92:
- the narrowed read sends only the fits' end seeds (fb1h `light`; the full list is fetched by the refine when no carried
  state matches): D T2 replayed 1.1-1.2 s (fits 0.6-0.8 s), adce13ad as before;
- the carried candidates are built in slices during the burst (`fb14PreCands`), the held states are only those whose
  stream drew the locked rays (D-like T2: 4594 of 52950; `fb14HeldVerify` found the same matches as on all of them);
- a stream lock skips the +-1 placement re-read (T2 after a hit, replay: trigger -> plan 9.1 s -> 6.1 s).
In the emulator runs (loaded page, the feed running): carried T2 / T4 trigger -> candidates 1.8-2.4 s, -> lock 3.9-4.7 s,
-> plan 4.2-5.1 s, i.e. 4.7-5.6 s after the bar hide (the narrowed read 2.8 s there, its worker start 0.9 s of it). Not yet
the 3-4 s asked; the stream path (T1 of a retry, T2 after a hit) plans 6-7 s after the hide, after the runner's 5.5 s.

## End to end (RUNNER=runner, DL 5.5 s; GUARD=1, MARIO_HP=10)
Lock / plan times from the bar hide. "miss" = Bowser missed (T4: the wave came and missed) with the confirm one frame
early / on the press / one late.
| run | seed | turn | lock s | plan s | planned | beep < 5.5 s | press s | miss -1 / 0 / +1 |
|---|---|---|---|---|---|---|---|---|
| r_9e | 9e3779b9 | a1 T1 | 10.13 | 13.61 | no | no | 5.87 | n / n / Y |
| r_9e | 9e3779b9 | a1 T2 | 7.58 | 7.73 | no | no | 5.51 | Y / Y / n |
| r_9e | 9e3779b9 | a1 T3 | None | - | yes | no | 8.31 | n / Y / Y |
| r_9e | 9e3779b9 | a1 T4 | 5.21 | 5.63 | no | no | 5.51 | n / n / n |
| r_12 | 1234abcd | a1 T1 | 6.98 | 9.86 | no | no | 5.74 | n / n / Y |
| r_12 | 1234abcd | a1 T2 | 7.16 | 7.55 | no | no | 5.51 | Y / n / n |
| r_12 | 1234abcd | a1 T3 | None | - | no | no | 22.02 | n / n / n |
| r_2b | 2b7e1516 | a1 T1 | 10.56 | 14.63 | no | no | 5.84 | Y / Y / n |
| r_2b | 2b7e1516 | a1 T2 | 5.66 | 10.81 | no | no | 5.51 | n / n / n |
| r_2b | 2b7e1516 | a1 T3 | None | - | no | no | 7.14 | Y / Y / n |
| r_2b | 2b7e1516 | a1 T4 | None | - | no | no | 5.51 | n / Y / Y |
| r_0b | 0badc0de | a1 T1 | 8.1 | 11.13 | no | no | 5.94 | n / n / n |
| r_0b | 0badc0de | a1 T2 | None | - | no | no | 22.02 | Y / Y / Y |
| r_0b | 0badc0de | a1 T3 | None | - | no | no | 5.97 | Y / Y / n |
| r_0b | 0badc0de | a1 T4 | None | - | no | no | 22.02 | n / n / n |
| retry2 | 5eed0fb2 | a1 T1 (forced hit) | 8.91 | 12.3 | no | no | 5.67 | Y / n / Y |
| retry2 | 5eed0fb2 | a1 T2 | 7.58 | 7.65 | no | no | 5.51 | Y / n / n |
| retry2 | 5eed0fb2 | a2 T1 | 6.18 | 6.53 | no | no | 5.77 | Y / Y / n |
| retry2 | 5eed0fb2 | a2 T2 | 5.18 | 5.26 | yes | no | 6.84 | n / n / Y |
| retry2 | 5eed0fb2 | a2 T3 | None | - | no | no | 7.14 | Y / Y / Y |
| retry2 | 5eed0fb2 | a2 T4 (forced hit) | 7.65 | - | no | no | 5.51 | n / n / n |

Patient runner (12 s), 1234abcd (run alongside another job, timing loaded): T1 lock 6.7 s, plan 9.4 s, planned, missed (+-1
hit); T2 carried, plan 5.6 s, planned, missed +-1; T3 / T4 had no plan (the part-2 rule dropped T2's Do Nothing confirm,
since fixed).

Retries (5eed0fb2, attempt 1 T1 forced hit, gap 75 s, attempt 2): the new attempt was found ("bar gone"), the route went to
T1, attempt 2's T1 locked on the stream window after attempt 1's T2 lock, T2 locked carried and planned at 5.3 s.

## Not done
- **13579bdf and the patient runs were not completed** (time); the patient model ran once, before the Do Nothing fix.
- The press frame of the runner runs: r_9e, r_12, r_2b, r_0b and retry2 pressed planned beeps on the beep's time
  (`tPress`), which is ~2 frames ahead of the frame the page plans (retry2 a2 T2: planned 99.9%, pressed 2 frames
  early, hit; +1 missed). The harness now presses on the planned frame from the right clock origin; those rows' planned
  outcomes are not the page's. Unplanned rows are unaffected.
- 2b7e1516 T2 (carried lock 5.7 s, plan 10.8 s) and T3 / T4 (no lock), 0badc0de T2 / T4 (no lock after T1's hit) are not
  analysed. The carried read at 3-4 s from the hide is not reached in the emulator.
# Time Out Timer v91: Final Bowser retries, the silent "hit", the stream across attempts, the replan race (Nov 10 evening)

Console logs of 2026-11-10 evening (page v90): A 032af46e (clip 18-42-33), B a53781d5 (18-44-28; holds A), C 28b4ae32
(18-51-42), D 8576a774 (18-56-41), E fbf04824 (19-05-11), F 1de38253 (19-07-52). Each log holds the ones before it. Clips
synced by the HUD bar's showings (A page = clip + 141.94 s, B + 257.009, C + 690.77, every showing within 10 ms). No picture
is committed (`fixtures/console_1110b.json` holds numbers only). The emulator was not run for this version.

## What happened (the clips)
- **The runner retried phase 2 again and again, and the page never saw a new attempt.** FP tells the turns apart on the
  HUD (Super Charge and Cloud Nine 4 FP each: 15 -> 11 -> 7 -> 3). A: attempt 1 (T1 Charge 70.3 s, Cloud Nine 77.6, hit) ended
  with the bar gone 45 s; attempt 2's T1 Charge (144.6 s, FP 15) was taken as T2 (the route was on T1's Cloud Nine; v90's
  new-attempt rule needs 120 s between Charges), the runner clicked T1 (153.4 s), Cloud Nine 150.0, Bowser's claw for 15:
  Mario died, Life Shroom. T2: Charge 176.1 s (taken as **T4**: the burst rule jumped from T2's step), Do Nothing 184.2,
  fire breath, Mario at 0 again; T3 Jelly 214.1. B: attempt 3 starts at 258.1 s (FP 15/15, bar gone 44 s): T1 Charge 259.8,
  Cloud Nine 265.06 (clip 8.05 s; the page saw the hide at 266.13), hit, Life Shroom; T2 Charge 291.4, Do Nothing 298.9; T3
  Jelly; T4 Charge ~320, Do Nothing 326.3, **the wave hit Mario (HP 6)**, then a second Charge (332.1, taken as the Peach
  Beam), death, Life Shroom, the Peach Beam: "got hit by wave and continued anyways". C: T1 Charge at 693.0 read with the T6
  profile (the route was still on T7 from the last attempt; bar gone 75.7 s before), Cloud Nine 698.2, claw, death; the
  runner clicked T1 (701.0); the T2 Charge (724.6, FP 7 -> 3) was taken as T1, the runner clicked T2 after the lock (729.4).
  D: the runner confirms Cloud Nine 5.2-5.9 s after the Charge's bar hide in every clip (A 5.9, B 5.7, C 5.7, D 5.25).
- **The locks are true.** One RNG stream: d381a138 -> 3452fd2f 2443 steps (A, T1 -> T2), -> 7a74319c 7409 (across the retry
  to attempt 3), -> d51d0cda 2442; 53fdf26f -> 80dbfc2c 3745 (C), -> ac4bf7b0 15516 (across the retry to D), -> adce13ad 1365,
  -> c1e8c368 3315. The game's RNG runs on across a retry at 75-89 steps a second. **5aad8f13 -> d381a138 is not on one stream**
  (2.1e9 steps); 5aad8f13 (A attempt 1, 6782 / 2.37 at the -1 shift, placement 6782 against 4216 / 4834) has no second read
  in its attempt to confirm it, so which side broke (a wrong lock, or a stream reset between attempts 1 and 2) is not
  decided; d381a138 is confirmed by four later locks.

## Root causes and fixes (`charge_live/fb14_live.js` unless named)
1. **No plan after a lock (B T2, E T2, F T2 / T3 / T4, D T4): an earlier hit, never cleared.** `fb14HpWatch` sets FB14.hit on
   a hit, and every later fb14Plan returned "hit" without a log line; only `fb14Reset` cleared it, and no attempt reset ran
   (cause 2). Stream and carried locks were hit alike (the common gate). Now any lock clears a T1-T3 hit (`fb14HitCleared`:
   a lock after the Life Shroom revive is this fight's seed), the "hit" no-edge is logged once, and a watchdog logs
   `fb14NoDecision` and plans when a lock has neither a plan nor a logged no-edge 0.5 s after the partner's menu can be up.
2. **Attempts.** The bar comes back after FB14_GAPNEW 35 s gone on a Final Bowser step (between attempts 44-76 s; in a fight
   at most 9.4 s in these clips, ~25 s with a revive) = a new attempt (`fb14NewAttempt` why "bar gone"): the route to T1's
   Charge (the reader arms with the T1 profile, C's 693 s read), the attempt's confirms, hit and clock dropped. The runner
   setting T1's Charge from a later turn is a new attempt too (B 249.3 s); a read in flight then is T1's (A 153.4 s), and a T1
   lock on the Charge step moves to Cloud Nine's step. The RNG stream is kept across attempts (only a boots change drops it).
3. **Turn tracking.** A Charge on T2's step with no T2 confirm and no Jelly since T2's burst stays T2 (`fb14BurstSameTurn`;
   A 176.1 s went to T4). The lock takes the turn the runner set while the rays were read. After T4: the HP watch covers T4;
   a hit there puts the route off ("Route off: T4's wave hit Mario ... no Final Bowser lever from this attempt"), no Peach
   Beam is taken from a later bar hide and no T1-T4 lever is planned. The turns are not tracked further (the route is off);
   the next attempt's T1 Charge starts again.
4. **The Cloud Nine confirm lost to the lock (B 266.1 s).** The stale pT[1] of the old attempt blocked `fb14CloudNineByBar`
   (cause 2). And the lock's work held the thread 1.5 s, so the hide was seen 1.07 s late: a hide seen after a gap between
   pictures now spreads its confirm shifts back over the gap (`fb14GapShifts`, at most 40 frames). Confirms seen before the
   lock were already queued (`fb14ConfirmBeforeLock`, applied by `fb14Lock`).
5. **The stream window scales** (`fbStreamHi`): 1.3 x 100 steps a second since the kept lock + 2500, at least 9000, at most
   30000 (beyond, ~3.5 min: the full search). It reaches every pair above (C -> D 15516 in 207.8 s: window 29776; v90's 9000
   missed it and the runner's click had dropped the stream, so D's T1 waited 8.1 s on the full search; on the window it locks
   in 3.2 s). The window tries as placed and -1 only (none of 14 console fb1 reads was +1): 2 s less when it misses.
   **False locks on the widest window:** 14 wrong windows of 30000 seeds over the session's 7 fb1 reads (each as placed and
   -1): 0 locks, best ratio 1.16 (the lock needs 1.5). A's attempt-2 T1 on the window after 5aad8f13: no lock (1.04).
6. **Hysteresis (C T2: 13 s at doubt 0.47-0.78, three plans and three cancels).** After "No edge" a plan needs the doubt
   under 0.40; a running plan holds to 0.55; one steady "No edge yet" message (no percentage), logged on change.
   C's lock was true (80dbfc2c on its stream 3745 steps later), so the doubt came from the weighting, not a wrong seed:
   the fresh T2 states (the runner's click came after the lock, which built them as T1's) carry no T1 attack history
   (`fbVars`: Bowser's claw on T1 unknown), and T1's real Cloud Nine and death are not in them. Not fixed (below).
7. **The replan race (E 1510.8 s, F 1671.8 s).** A press is measured against the plan that was up at the press
   (`FB14.plans`; F's Cloud Nine landed on the first plan's 237, logged -63 against the 300 replan); no replan or cancel while
   the bar has been gone under 0.6 s (a confirm being read); no plan once the turn's confirm is in (`fb14PlanAfterConfirm`).
8. **The wait.** The Final Bowser "WAIT, searching…" was headed "Check your taps": now the headline reads "WAIT: reading the
   seed, no beeps yet" on red. The stream lock's status says "locked on the RNG stream, n steps after the last lock".
9. **Speed (D T2, carried: trigger -> plan 6.6 s).** Measured: maps 1.76 s after the trigger, carried candidates 0.37 s, the
   narrowed read 3.0 s (20 candidates; replayed here 4.5-4.8 s), `fb14Held` + `fb14Check` 1.6 s, plan 0.1 s. v91 stops cloning
   the 60000 held states a second time in the check and logs the lock's own ms (`fb14Lock` ms.check / ms.build). The
   narrowed read itself is not faster (below).

## Tests
New `test_console_1110b.js` (in `run_suite.sh`): the streams and the window; the gap shifts; attempts by the bar gap
(three retries, the T7 step) and not by in-fight gaps; the clicks; A's T2 burst; the hit logged, route off after T4, the
hysteresis, the WAIT headline; E / F's press against the plan up at the press, no plan after the confirm, the watchdog;
with the logs, the stream replays (B attempt 3 T1, D T1 across the retry, D T2), A's wrong window, 14 wrong 30000-seed
windows, D T2's narrowed read. Version checks to v91.

## Not done
- C's T2 doubt: the fresh states of a turn after an unread one lack its attack history and inputs; a fresh lock on T2-T4
  should marginalise over Bowser's earlier attacks. Not built: the hysteresis only keeps the message steady.
- The narrowed carried read (3 s for 20 candidates) and `fb14Check` (1.6 s) are not restructured: building the candidates
  during the burst and a lighter check would bring D's T2 under 3 s; only the double clone is gone.
- E T1's beep timing (the press 1-3 frames after a 243-245 window) was not checked on the clip's audio.
- Whether 5aad8f13 or the stream broke between A's attempts 1 and 2.

# Time Out Timer v90: the console session of Nov 10 (Jr. Troopa T3 / T5, the Strategies reading, Final Bowser's lever and T2 Charge, the arena back-move)

Console logs of 2026-11-10 (page v89): 86e76da9 (Duplighosts, clip 15-20-24), 1c4d37ef and f485687d (Ultra Jr. Troopa, clips
15-21-42, 15-24-19), 6f44cbbd (Hallway win), 54c12cf2 and 8cc2055f (Final Bowser, clips 15-28-30, 15-40-48). Method: the clips
frame by frame (60 fps), synced to the logs by the HUD bar's hides (every hide of a clip at one offset to the millisecond:
1c4d37ef page = clip + 1570188.5 ms, 86e76da9 + 1492455, 8cc2055f + 51380, 11-09's 4080354f + 757222); every Jr. Troopa /
Duplighost / Hallway Charge read of 11-09 and 11-10 (27) replayed through the v86.1, v87, v88 and v89 pages; the console
Strategies presses with known outcomes against the page's own model. No picture is committed (`fixtures/console_1110.json`
holds numbers only). The emulator was not run for this version (see "Not done").

## What happened (the clips)
- **1c4d37ef T3** (Bomb Close Call, plan pp 0.999, window 2): Mario died (0/10, the Life Shroom, 10/10; clip 52-60 s). The
  press read -1.55 from the bar hide, outside the window. **The runner pressed early**: the reading and the model agree
  with the death. f485687d's T3 is the same (-1.33 on a one-frame window, death). v86's two T3 Bombs read -0.25 / -0.3 and
  dodged: the same reading, the same model, a later press.
- **1c4d37ef T5** (Do Nothing, plan pp 0.965, **one-frame window 213**): Mario at 3/10 on the Strategies screen, hit for 7, the
  second Life Shroom (clip 87-96 s): a real death (the HP read was right; T4's Syrup at 10 HP had no roll, as the tracker
  assumed, and the T5 Charge locked afresh at 4.37, so neither the death nor the carry is in the T5 states). The page read
  the press at 212.6: "works" by 0.1 frame. The clip: the Strategies panel changes faintly at 85.483 s and is gone at
  85.517 s (no grey picture in between); the page closed it at 85.517. 11-09's T5 (clip 19-59-56): faint change 69.667,
  grey 69.700, gone 69.733, page close 69.699. **The page reads the same game frame on both** (2 vblanks after the faint
  change), so v87's vanish 2 is right in its frame; what is off is the fraction (below).
- **f485687d T5** (window 183-184): read 182.13, outside; death. Consistent.
- **T6** (1c4d37ef): the Power Bounce plan (pp 0.991) came 1.5 s after the T5 press, on states that had Mario dodge; its
  beeps (1660.4-1661.4 s) went out before the hit showed, and the coin went inconsistent 0.6 s after the last one (doubt
  0.61, then 1). It followed from the T5 reading (fix 1): on v90 the same press reads outside the window, on the edge.
- **The clock-shift hypothesis (v88 / v89 moving the Jr. Troopa clock) is ruled out**: all 14 Jr. Troopa reads of 11-09 /
  11-10 place the trigger picture as frame 3 (n0 3, no shift) and lock the same seed on v86.1, v87, v88 and v89 (ratios equal
  or up by 0.02-0.25 on v88); the whole-Charge shift re-reads are Final Bowser's only (fb1 `shiftWide`). The Duplighost and
  Hallway reads the same (Hallway 6f44cbbd's Time Out: +0.28 in its 5-frame window, a win).

## Root causes and fixes
1. **The Strategies-screen reading is 0.1-0.3 frame late** (`pmrng_core.js` `STRAT_VAN` 2.2 for dup3 / dup4 /
   jrcc_nothing; v87-v89: 2). Every console Do Nothing with a known outcome, against the model's window, as a function of a
   constant x added to the v89 reading:

   | press | read (v89 reading) | window | outcome | x that fits |
   |---|---|---|---|---|
   | 4080354f T5 (11-09) | 1117.77 | 1118-1119 | dodged | -0.27 .. +1.73 |
   | 1c4d37ef T5 (11-10) | 212.60 | 213 | died | below -0.10 (or +0.90 and up) |
   | f485687d T5 (11-10) | 182.13 | 183-184 | died | below +0.37 |
   | 9 Duplighost Do Nothings (11-07 / 11-09, copies counted) | | | | likelihood 4.9e-3 at -0.55..-0.15, 2.2e-3 at -0.1..+0.2, 0 below -0.6 or above +0.85 |

   Only **x = -0.27 .. -0.15** fits all of them: the reading moves 0.2 frame earlier (the grey picture shows on the vblank
   after its game frame starts). v89's reading fits all but 1c4d37ef's T5, which is exactly the press it called "works".
   The bar-read levers (Bomb, Syrup, Power Bounce, Time Out) are unchanged: their known outcomes fit as read.
2. **"works" on a fraction of a frame.** A press read within `PRESS_EDGE` (0.3 frame) of a window edge is logged and shown
   as `edge` ("on the edge of the window: the video cannot tell"), not ✓ / ✗ (`jrPress`, `measurePress`).
3. **Final Bowser's lever correction double-counted** (54c12cf2 T2: target 896, one-frame window, the beep +2.37 frames
   late from v86's two seed presses; the runner pressed 0.51 before the beep, read +1.86, Bowser hit). The seed presses
   (-2.54, -2.2) were never matched by an outcome, and the runner's presses on the same Strategies screen in Jr. Troopa /
   Duplighosts are about -0.6 against the beeps. The correction now starts at 0 in a new store (`tot-fb14press-v90`: the
   browsers holding the old presses start over), needs 4 presses on the beeps, is shrunk to n / (n + 4) of the mean and
   moves the beeps at most 1.5 frames (`leverBias`). Final Bowser's own panel reading (FB14_VAN S 2) is left as it is
   (no Final Bowser outcome yet pins its fraction).
4. **Final Bowser T2 Charge never read** (8cc2055f; the clip: a Super Charge burst at T1 33.6 s, none at T3 (the Jelly),
   one at T4). T1's read gave no lock (4984 / 1.78; the -1 / +1 wide re-reads 2506 / 2511, noise), the Cloud Nine was read
   from the bar before any lock (pending), and the reader stayed 'nolock' on the Cloud Nine step: only a lock re-armed it
   (`fb14AfterLock`). T2's Charge hide (84.7 s, bar up 17 s) found nothing armed and the route stayed on T1 until the
   runner clicked (86.4 s and 126.3 s are clicks: no event before them). Now once a read has given up (no re-read pending)
   the reader arms again on a Final Bowser step (`fb14Frame`, `fb14ReaderRearmed` why "after a no-lock"); the burst then
   moves the route (`fb14StepByBurst`). The two `rejected` events (100.3 / 103.5 s, -4.2 / -5.3) are coin shines off the
   48 + 24k grid (Bowser's attack flashes): the shine filter working, nothing to fix. T4 locked fresh (6862 / 2.39) with
   no stream prior: there was no earlier lock to search after. **Not fixed:** why T1 read 1.78 (Mario +0.3 px, 47 frames).
5. **Duplighost back-move after a won fight** (1c4d37ef: a bar hide in the Duplighost room 15 s after their Do Nothing,
   route on Jr. Troopa T1, moved it back to Duplighosts T1; no Charge followed, the runner clicked forward). A move back
   to the Duplighosts from a later fight now waits for a whole Charge burst captured in that arena (`CHG.backTo`,
   `chgBackResolve` at the end of the capture); no burst (`chargeNotSeen`), the route stays. A click always goes.

## Not a page bug
- T3 (both logs): the runner's presses, -1.55 and -1.33 against the beeps, outside 2- and 1-frame windows. v87's "wider
  window up to 1.5 s later" made both plans (`later`), with the beeps on the chosen frame as usual.
- T5 of 1c4d37ef was a 62% plan (p 0.62 with the runner's spread; pp 0.965 is the perfect press) on a one-frame window.

## Tests
New `test_console_1110.js` (in `run_suite.sh`): the T5 outcome table on the v90 reading (and that v89's does not fit
1c4d37ef), the page reading 1c4d37ef's T5 press as 212.4 outside and on the edge, the edge rule, the held Duplighost
back-move (no burst: stays; a burst: goes), the Final Bowser correction from 0 with the old store ignored, the reader
re-armed after a no-lock (not while a re-read is pending). Changed: `test_press_lever.js` (vanish 2.2; the correction
rules), `test_fb14_v86.js` 5 (no seeded correction), `test_console_1107.js` (the back-move waits for the burst); version
checks to v90.

## Not done
- No emulator run: the post-death model was checked from the logs (the T5 lock is fresh, T4 at 10 HP has no roll), and the
  Strategies offset from the console outcomes only (3 Jr. Troopa presses and 9 Duplighost attempts; the window of fits is
  -0.27 .. -0.15).
- Final Bowser T1's 1.78 read (8cc2055f) is not analysed.
- f485687d's clip was not read frame by frame (its T3 and T5 follow from the log).

# Time Out Timer v89: the two Final Bowser noise reads, the stream prior, missing pictures (Nov 10)

Console logs of 2026-11-09 (b75b56e2, c565d268, 4bc65351), the reads v88 left as noise: b75b56e2 T1 (2829 / 1.01) and
c565d268's T2 (in log 4bc65351, 2427 / 1.02). Method: the page's own maps of each read dumped and scored natively with
`kernel.c` (the true T2 seed 8b09dfe1 from v88's stream check; per frame, per effect, per placement shift; stage 1's K-th
best), then the fixes replayed through the page. No picture is committed.

## Root cause: the whole Charge one game frame off, and stage 1 too narrow to survive it
Both reads are placed one game frame early from the trigger picture on (the picture placed on frame n is game frame
n + 1): c565d268 T2's true seed scores 4509 as placed and 5273 with every picture moved one frame (frame n gets the picture
placed on n - 1); its initial rays alone 775 -> 883. The three console locks score best as placed (2bcf1649 5161 vs 4840,
bda9033b 6235 vs 5940, d836ca08 5882 vs 5624). The pictures themselves are clean: side by side with c565d268 T1 (same
Mario offset, locks) there is no occlusion, flash or blend that differs; what both noise reads share is a capture frame
missing right after the trigger picture (none at +33 ms; 4bc65351 T1 has one at +17 / +33 too and reads on time, so it is
not a sure sign), and the trigger's level does not tell frame 3 from 4 (d0 8.7 / 9.1 against the locks' 8.7-9.3).
v88 did retry the read one frame off, but stage 1 keeps a seed only if its *initial* rays (frames 0-21, faint under the
alpha ramp) rank in the top 16384 of 2^32 for one of the two effects, and the true seed's did not even at the right shift
(A 396 against the K-th 403, B 487 against 589). At K 65536 (K-th 376 / 558) it passes and ranks within the first 700 of
the joint list; stage 2 then scores it 5273 against 2668 off its stream.
**Fix** (fb1 profile `shiftWide`, `CHG_K_WIDE` / `CHG_M2_WIDE`): Final Bowser's re-reads try the whole-Charge shifts
first, -1 before +1 (both off reads were -1), each with stage 1 four times wider (K 65536) and 1000 candidates to stage 2,
then v88's centre alternatives and the placement re-reads. A wide re-read takes 6-7 s; the lock comes 9-11 s after the
replay starts (the fb1 re-reads may run to 13.5 s after the rays).

## The stream prior (`fb14_live.js` fbStream*, `chgSolve`)
Every Final Bowser Charge lock of an attempt is kept (`FB14.stream`: the seed its rays start from); `fb14CarryGone` keeps
it, a new attempt / boots change resets it, and it expires after 8 minutes. A later Charge's seed must lie on the RNG
stream after it: the page searches the window FBS_LO..FBS_HI = 500..9000 LCG steps after the kept seed first (whenever
there is no carried stream, or the carried search did not lock, i.e. Bowser hit and the carry is off), as placed and then
one frame either side, its candidates ranked by their initial rays (in c565d268's T2 window the true seed ranks 1st of
8500) and the best 300 scored over the whole Charge (stage 2: every part's rays, respawns and the aura draws on every
frame 3-47). A window lock needs score >= FBS_MIN 3000 and FBS_RATIO 1.5 x the best seed off its own stream (+-48 steps).
The window: T1 -> T2 was 2369 and 2376 steps in the two locked fights; a turn of the model draws ~1100-1250 per 100 frames,
and FBS_HI leaves room for T1 -> T4 when T2 / T3 were not read; Bowser's hit path (not modelled) is inside it on both fights.
A stream lock (or a full-search lock found on the window) starts at the background doubt (ZW_BG0) instead of v82's
ratio-based prior doubt: it is confirmed by an independent read. Without a kept lock nothing changes (full search, v88
thresholds). If the window does not lock, the full search runs as before.

**Trajectories.** The scorer already uses every picture and the motion between them: stage 2 scores a seed's predicted
rays on every placed picture (positions moving with each part's speed, its respawns at new angles, the aura's draws per
frame by dynamic programming), and stage 1 / the window's ranking scores each part's initial ray over the frames it flies
(v..v+8). What v89 adds is the whole-trajectory shift (a read one frame off) and the earlier lock's stream.

**The learned capture model.** From the console locks: the whole-Charge offset (2 of 5 console fb1 reads one frame
late, none early: tried first), the window (the two locked T1 -> T2 pairs) and the thresholds (wrong windows, below). The
brightness / blur model is not refitted: v88 found the console Final Bowser levels and pictures match the emulator through
the S-Video path, and the Jr. Troopa / Duplighost / Hallway locks use other profiles.

## Numbers (replays; maxAlts 3)
| read | v88 | v89 full search | v89 on the stream window |
|---|---|---|---|
| c565d268 T1 (Mario +17.1 px) | 5161 / 2.14 2bcf1649 | 5161 / 2.14 2bcf1649 (first read) | (first Charge: no window) |
| 4bc65351 T1 (2nd fight) | 6235 / 2.48 bda9033b | 6235 / 2.48 (first read) | (no window) |
| 4bc65351 T2 (2nd fight) | 5882 / 2.40 d836ca08 | 5882 / 2.40 (first read) | 5882 / 2.98, 2369 steps after bda9033b |
| 4bc65351 T2 (c565d268's fight) | 2427 / 1.02 noise | **5293 / 2.00 8b09dfe1** (re-read 1: -1, wide; 10.6 s) | **4509 / 2.13 8b09dfe1**, 2376 steps after 2bcf1649 (2.5 s) |
| b75b56e2 T1 (Mario +17.2 px) | 2829 / 1.01 noise | **6928 / 2.21 44a7ee8c** (re-read 1: -1, wide; 9.1 s) | (first Charge: no window) |
b75b56e2 T1's 44a7ee8c is not confirmed by a second read (the fight has none, and the clip ends before T2); it scores 2.3x
the best noise any other Final Bowser read reaches, at the same one-frame shift as the confirmed 8b09dfe1.
The 19 other reads of these logs (5 Duplighosts, 12 Jr. Troopa, 2 Hallway; 4bc65351 repeats c565d268's) replay to the same
seed, score and ratio on v88 and v89, attempt for attempt.

## False locks
- Stream prior, wrong windows: 125 random windows over the 5 console fb1 reads, each as placed and one frame either side
  (375 window searches): **0 locks**; best score 2851, best ratio 1.39 (never both 3000 and 1.5). The true windows: 4509 /
  2.13 and 5882 / 2.98. A window after another fight's lock (4 cases, in the test): no lock.
- Full search with the wide re-reads, negatives (each fb1 read with its pictures shuffled / reversed: the same pictures,
  levels and clock, no seed's motion): 10 searched (5 not seen: Mario not found), **0 locks** (best 948-1554 / 1.01-1.10).
- Missing data (below): 0 wrong locks in 102.
- Emulator negatives were not rerun (v88's renders were gone with the container).

## Missing pictures (the runner: "even with missing data")
Missing pictures were already unknown, not mismatches (a game frame with no picture adds nothing to any seed's score;
a covered region has no ridge). v89 fixes the placement across a gap: a run of dropped capture frames (100 ms and more)
was placed as at most 3 game frames plus frames that "ran long" (capped cost), so every picture after it sat 3+ frames
early; the placement now steps as many game frames as the vblanks say (up to 16). Measured on the console locks (4 full
search reads, 2 stream reads; random drops, contiguous gaps, an early stop; a dropped picture takes its repeats with it;
a box 200 x 150 at level 250 (flash, aura) or 60 (a shadow) on 30% of the pictures):
| missing | full search (4 reads) | stream window (2 reads) | wrong locks |
|---|---|---|---|
| 10% of the pictures, random | 12 / 12 | 6 / 6 | 0 |
| 25%, random | 8 / 12 | 6 / 6 | 0 |
| 50%, random | 9 / 12 (v88 placement: 3) | 1 / 6 | 0 |
| a gap of 6 pictures (100 ms) | 7 / 8 (v88 placement: 3) | 4 / 4 | 0 |
| a gap of 12 pictures (200 ms) | 2 / 8 (1) | 4 / 4 (2) | 0 |
| the last 25% / 40% missing | 4 / 4, 4 / 4 | 2 / 2, 2 / 2 | 0 |
| 30% of the pictures half covered (level 250 / 60) | 4 / 4, 4 / 4 | 2 / 2, 2 / 2 | 0 |
Never a wrong lock: with too little left, no lock.

## The clock anchor (not changed)
v88 noted that a late trigger picture leaves the page's frame clock half a frame late. Not changed: the Final Bowser lever
correction (v86, kept per lever) was learned from two presses (logs C, F: -2.54, -2.2) whose reads are not in these logs,
so it cannot be re-derived on a new anchor; moving the anchor alone would shift every Final Bowser press reading by up to
half a frame against it. The whole-frame part is fixed: a shift re-read or a shifted window lock moves the trigger's
frame and the clock with it (`trig.n`, `trig.t`), as the carried-stream shifts did.

## End to end (emulator, VCLOCK=1, GUARD=1, MARIO_HP=10; `fb14_e2e.py`, idle machine)
Planned frame, the claim, and whether Bowser missed with the confirm on the planned frame / one early / one late (T4: the
wave came). The build is the T1 menu at 10 HP rebuilt after the restart (`/dev/shm/fb2r/b10_test`, Bowser HP 80).
| seed | T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| 9e3779b9 | 481, 0.78: yes / yes / yes | 1396, 0.97: yes / yes / yes | 1939, 0.75: yes / yes / yes | 2523, 0.98: yes / yes / yes (the wave missed) |
| 1234abcd | 445, 0.65: yes / yes / yes | 1299, 0.75: yes / yes / yes | no plan | no plan (+1: hit) |
Every Charge locked (T2 / T4 on the carried stream). 1234abcd: right after T2's plan the coin put the carried states at
doubt 0.97 ("No edge", the carry dropped: `fb14NoEdge`, `fb14CarryGone`), so T3 had none; T4's Charge locked fresh but its
fits held no true state (`fb14Truth` 0). That is the carry's coin weighting, which v89 does not touch (the stream window
is only searched when the carried search does not lock); not compared with v88 on this rebuilt build. The harness logs
`chargeStream` / `fbStreamNote` now (`test_fb14_page.js`). Xvfb must be 800x600 (a 1280x1024 screen put the game in a
corner of every grabbed picture and the page never saw a Charge).

## Tests
`test_console_1109_fb.js`: v88's checks, plus the two former noise reads lock (44a7ee8c, 8b09dfe1), the T2 reads lock on
the window after their fight's T1 lock at 2376 / 2369 steps, four windows after another fight's lock do not, and a quarter
of c565d268 T1's pictures dropped never locks another seed. Version checks moved to v89. Run: the Final Bowser tests
(test_fb14_model / _ai / _v86 / _chain / _v87 / _plan, test_fbnb_turn / _ai), test_console_1107 / 1108 / 1108b / 1109_fb, the
charge tests (test_fix_proposal, test_zw_tolerant), test_arena_gate, test_press_lever, test_lock_badge, test_carry_page and the
version-checked tests: all pass; charge_live/test_capture_replay fails as before (a clip file it needs is not here).

## Not done
- b75b56e2 T1's lock 44a7ee8c has no second read to confirm it (its fight has no other Charge read; the clip ends before T2).
- The emulator negatives for the wide re-reads and the stream window (v88's renders are gone): the false-lock numbers are
  from the console reads (wrong windows, shuffled pictures).
- The clock anchor's half frame (above).
- A gap of 200 ms in the full search still mostly fails (2 / 8, never wrong): the initial rays are needed by stage 1.

# Time Out Timer v88: the Final Bowser Charge read on console (Nov 10)

Console logs of 2026-11-09 (b75b56e2, c565d268, 4bc65351; clips 19-28-16, 20-11-18, "fbfull/20-17-50"), five Final Bowser
fb1 reads (4bc65351 repeats c565d268's T1). Method: emulator renders of the same Charge (Final Bowser phase-2 T1 state, Mario
at 10 HP, Lakilester out, the aura, the stage lightning; `fb2_route/t14_log.py` SHOTS, seed 1234abcd) turned into page
captures with the S-Video path and fed through `chgReplay`, alone and with each console read's capture times; then the
console reads swept over the read's settings. No picture is committed (`fixtures/console_1109_fb.json` holds capture times,
levels and new-picture flags only).

## Root cause
Not the arena's levels, the aura, Lakilester, the scaling or the ray template: on console the Final Bowser pictures look
like the emulator's through the S-Video path, the burst levels match (base 83 / plateau +56 against 77 / +49), and the console
Jr. Troopa rays look the same as Final Bowser's. Two things in the read itself, both made worse by Final Bowser's looser
profile:
1. **The placement misread the console's picture clock.** In a busy scene the N64 shows a game frame one vblank late and the
   next one on time (new pictures 3 then 1 vblanks apart), and now and then a game frame runs 3 vblanks. Every console read
   of these sessions has it (Jr. Troopa's too: 17 odd gaps in 40), but Jr. Troopa's tight brightness curve (tol 1.5) holds the
   placement, while Final Bowser's (tol 4 + 0.3 x level, flat at 50-55 over frames 12-20) let the time cost take a
   late-then-on-time pair for a skipped frame: 4bc65351 T2 was placed one frame off from frame 13 on (picture 350 ms as frame
   14, 367 ms as 15; frame 13 is due at 334 ms, so 350 ms is frame 13 one vblank late). Shown with the emulator: its own
   pictures on 4bc65351 T2's capture clock (each picture the game frame due by then) read noise (2425 / 1.04 against
   6582 / 2.43 on an even clock), on c565d268 T1's 5031 / 1.97.
   **Fix** (`chgGameFrames`, `chgVbGrid`): on a clean 16.7 ms grid the placement counts vblanks, each picture on time or one
   late (a state of the DP), 2 vblanks a game frame plus one for a frame that ran long (cost 2.5), never fewer. Off the grid
   (a jittery browser) the old time cost. The emulator on 4bc65351 T2's clock then locks (5233 / 2.19).
2. **The read only finds the seed within ~0.5 world units of the rays' centre**, and the centre came from Mario's patch
   with 0.37 world units per raster px of his shift. Swept on the console reads: 4bc65351 T1 locks at dx 0 (6235 / 2.48) and
   -0.5 (4162 / 2.16), noise at +0.5; c565d268 T1 (Mario 17.1 px right) locks only at dx 6 (5162 / 2.14; 5 and 7 noise, dy +-2
   noise). The emulator shifted 17 px reads noise at the page's 6.22 and locks at 5.5-6. It is stage 1 that drops the seed:
   4bc65351 T1's true seed still scores 5255 at +0.5 when searched on its own. The projection says 17 raster px = 5.7 units.
   **Fix** (fb1 profile): `dxK: 0.35` and `cenAlts`: the re-reads try the centre 0.5 units to either side before the frame
   shifts.

## Numbers (replays of the kept reads; maxAlts 3)
| read | live (v86 / v86.1) | v87 replay | v88 |
|---|---|---|---|
| c565d268 T1 (Mario +17.1 px) | 4901 / 1.98 2bcf1649 | 4800 / 1.90 | **5161 / 2.14** 2bcf1649 |
| 4bc65351 T1 (2nd fight) | 5825 / 1.98 bda9033b | 5616 / 1.97 | **6235 / 2.48** bda9033b |
| 4bc65351 T2 (2nd fight) | 6201 / 2.45 d836ca08 | 6128 / 2.51 | 5882 / 2.40 d836ca08 |
| 4bc65351 T2 (c565d268's fight) | 2738 / 1.03 noise | 2530 / 1.03 | 2427 / 1.02 noise (see below) |
| b75b56e2 T1 (Mario +17.2 px) | 3094 / 1.05 noise | 3133 / 1.03 | 2829 / 1.01 noise |
Emulator T1 render (1234abcd): 6582 / 2.43 (an fb1 lock's ratio is 2-3: the aura's relaxed path score lifts the runner-up).
The control reads of the same logs (4 Duplighosts, 7 Jr. Troopa, 2 Hallway) replay to their live seeds at 3.5-5.8 (one Jr.
read at 1.93 as live); the placement keeps every frame they locked with (the Hallway read: 31 of 33, same lock).

**The locks are true.** 4bc65351's T1 lock bda9033b and T2 lock d836ca08 are 2369 LCG steps apart (one stream; a chance
match ~1e-6). c565d268's T2 read, searched only on the 7500 seeds after its fight's T1 lock 2bcf1649, finds 8b09dfe1 at 2376
steps (4509, 2.08 x the next; with 1500-4000 steps the same stream 19 steps earlier): 2bcf1649 is true too. The clips: on
both fights the runner confirmed Cloud Nine with no beep (F 138 / 128) and Bowser hit Mario; the locks' states give 0.50 /
0.59 miss at those frames, no prediction either way (the T1 fits keep the coin and the aura pattern open), so the outcome
neither confirms nor contradicts them. The stream check does.

## Not done
- **b75b56e2 T1 and c565d268's T2 still read noise** in the full search, at every centre (dx 4.5-7.5 / -2..2, dy -2..2), with
  the frames +-1..3, with stage 1 kept 4x wider (K 65536, 3000 to stage 2) and with the aura search relaxed (offsets to 64,
  per-frame draws to 10). The T2 seed is right there on the stream, so its initial rays rank too low for stage 1; b75b56e2's
  fight has no other Charge read to check against. Suggested next step (not built): when the carry is gone (Bowser's T1 hit
  is not modelled), search T2 on the stream 1500-4000 steps after the T1 lock first (the two fights: 2369, 2376).
- The clock anchor still takes the trigger picture as on time; on the new placement a late trigger picture puts frame 3
  half a frame late on the page's clock (not changed: the lever corrections were learned on this anchor).

## Tests
New `test_console_1109_fb.js` (in `run_suite.sh`): the placement on the five console fb1 reads and five control reads
(fixture only), the stream steps, and with the logs present the replays above. Version checks moved to v88.

# Time Out Timer v87: the Final Bowser carry rebuilt, the Strategies-screen press reading, the arena gate, Jr. Troopa's replan (Nov 10)

v87 was first written on 2026-11-09 and lost uncommitted when the cloud container restarted (`V87_RECOVERY.md` keeps that
report). This version re-applies it from those notes and re-tests it on a rebuilt emulator, plus the console sessions of
2026-11-09 (logs 1794269090764 .. 1794273591960, clips not committed). Repository: JTown2909/papermarioglitches.

## 0. The emulator after a restart
`make_states.sh` (one command) builds the normal and the debug (RNG-trace) core, harness.so, the harness dir
`/tmp/claude-0/pm/bot1` and every battle state the v84-v87 scripts use (Final Bowser phase 2 Ultra / Normal Boots, Jr.
Troopa Ultra / Normal Boots, Hallway Ultra / Normal Boots, Duplighosts), each from `../boss_battle_start_setup.py` with its
DIAGNOSTIC setup written in the script (BOOTS / FP / ITEMS / STARBEAM restored). Check: 4 new T1-T4 debug-core logs on a
rebuilt MARIO_HP=10 route build are exact against `fb14_live.js` and `t14model.py`; test_fb14_model / _ai / test_fbnb_turn pass.

## 1. Final Bowser T1 -> T4: the carry (Task A, `fb14_live.js`, `charge_live.js`)
The model was right (continuous T1 -> T4 logs: `fb2_route/chain_log.py`, 7 logs, 2 guarded, `test_fb14_chain.js`: 18643
frames checked, 28 / 28 dodge tests). The page lost the game's state:
| # | what broke | fix |
|---|---|---|
| 1 | a T2 lock landing after the Do Nothing confirm skipped every carried state ("matched 0 of 8000") | each state keeps its seed after the rays (`ca`); a late lock checks that |
| 2 | the end check also asked for the coin's phase (the true fit had it 11 frames off: the first v87 build planned T2 at 99.85% on a frame Bowser hit) | the seed only |
| 3 | the cap cut the true state (ranked 3000-7000 by prior) | cap by w x lw, 12000 |
| 4 | the T2 / T4 full search took 4-9 s | searched on the carried stream (Charge frame -2..+2, 14-24 candidates), its input held until that lock, the lock applied directly (no placement / joint, 5-7 s) |
| 5 | the T2 Charge read 2 frames off | shifts -2..+2; matched states keep their coin history; the clock follows the matched states' vote only at 60%+ |
| 6 | T4's wave particles in another order (1 of 13 waves, lost log) | a second hypothesis (8%) from T4's Charge |
| 7 | harness | `fb14_e2e.py`: capture indices by the real 60 / 29.97 cadence, a miss keeps the Life Shroom (at 10 HP a hit kills and the Shroom revives to 10: v86's 1234abcd "misses" were hits), T4 needs the wave, GUARD=1; `test_fb14_page.js` VCLOCK=1 |
New in the rebuilt logs: 1 of 7 T4 waves (5eed0fb2) ran its particles in a third order after T4's test; the stream is the
model's again after the wave, so the T4 beep and the carry are unaffected. A guarded T4 (A on P + 87) makes Lakilester
block the wave (not KO'd): checked to its test only. `test_fb14_v87.js`: fixes 1-4 and 6 on the page.

## 2. The Strategies-screen press reading (console 2026-11-09)
The runner's presses on the Strategies screen read about 2 frames early (Duplighosts -2.36, -1.34, -3.33, -1.82, -2.99; Jr.
Troopa T5 -1.23 while it dodged). Two clips have the input display (19-50-01 Duplighosts, 19-59-56 Jr. Troopa): the
Strategies box greys 10-11 capture frames after the A shows and is gone 12-13 after it, while a Mario action's bar hides
11-14 after its A (HUD_HIDE 3): grey = confirm + 2, gone = confirm + 3, as the emulator. The page closes the screen on the
grey frame (all 5 Duplighost clips of the session), and dup3 / dup4 / jrcc_nothing assumed the gone frame: **vanish 3 -> 2**.
On the clip with the input display the Do Nothing A is 256.2 game frames after the Charge's A where the page read 254.0:
the other ~1.2 frames are the Charge clock's own placement. The copies of 9 Duplighost clips fit only the v87 reading
(likelihood 0 at the v86 reading and at a 2-frame misread; `test_press_lever.js`). bf4fbf04 (logged -2.99, "works false",
3 copies): the press was at 243 on the model's clock, inside the 5-frame window; the lock and the model were right.
| lever (screen) | presses as logged | as v87 reads them | |
|---|---|---|---|
| Duplighosts Do Nothing (Strategies) | -2.36, -1.34, -3.33, -1.82, -2.99 (11-09); -2.34, -1.77, -1.31, -0.81 (11-07) | +1 each: mean -1.0 | the clock's placement is part of it (input display: -0.76 on bf4fbf04) |
| Jr. Troopa T5 Do Nothing (Strategies) | -1.23 (dodged) | -0.23 | |
| Jr. Troopa T3 Bomb (target on him) | -0.25, -0.3 | unchanged | |
| Jr. Troopa T4 Maple Syrup (target on Mario) | -2.26 (died), -1.92, +0.22 | unchanged | mixed: no correction |
| Jr. Troopa T6 Power Bounce | +0.26 | unchanged | |
| Final Bowser Do Nothing / Cloud Nine (logs C, F) | -2.54, -2.2 | unchanged (FB reads the grey frame already, VAN.S 2) | v86 correction kept |
So **no Duplighost correction** (it would have made the presses late). Final Bowser keeps v86's learned correction, now kept
per lever (`leverBias`) and stored against the beep, so it no longer decays to 0 as the presses come in on time.

## 3. Arena moves gated (log bf4fbf04)
A near-white picture on the Duplighosts' step (L 245) read as Final Bowser's arena and moved the route there. Now an arena is
L < 170, and an automatic move goes forward one fight at a time, only after that fight's minimum time since the fight before
it was last active (Duplighosts -> Jr. Troopa 90 s, -> Hallway 60 s, -> Final Bowser 80 s and 5 min after the Duplighosts;
the session's gaps were 190-440, ~140, 173 s); a skipped fight is never automatic; a move back (a retry) and a manual step
always go. Refused moves log `arenaRejected`. `test_arena_gate.js`.

## 4. Jr. Troopa: the 30-second beep (log 2f22d4dc) and the window choice
- After the T3 Charge's own lock (a new clock) v86.1 left the Ultra Boots Charge confirm in the old clock: the Bomb's earliest
  frame came out ~1050 and the replan beeped 30 s later. The Charge is frame -13 of its own clock on both boots; a plan whose
  early floor puts the press more than 10 s past the frames the page is at is no edge (`zwTooFar`). `test_jr_v87.js`.
- A frame up to "Wider window up to" s (Settings, default 1.5) past the lead is beeped when its chance with the runner's press
  spread is 3 points higher; the plan text shows the next wider window. Levers with one outcome. `test_pp_later.js`.

## 5. Final Bowser on console: the Charge read is weak (open)
Six console fb1 reads (logs b75b56e2, c565d268, 4bc65351): 4901 / 1.98, 5825 / 1.98, 6201 / 2.45 (weak: the prior doubt keeps
them off the beeps) and three noise reads (best ~2700-3100 at 1.03-1.07); every Jr. Troopa / Duplighost / Hallway read of the
same sessions scores 6200-8700 at 3.5-5.5, and the emulator renders lock at 6736-7364 / 2.7-2.8. Replayed through v86 and v87:
the same. Ruled out: Mario's position (17 px right on half of them; the Hallway shows the same and locks; any shift tried
reads noise on b75b56e2), the trigger frame (the brightness curve matches CHG_BRIGHT_FB1 frame 3; the ±1 retries ran), the
profile (fb2 reads noise too). Not found yet. The page now says "WAIT, searching…" on the Cloud Nine step while a read runs
(the runner confirms Cloud Nine about 4 s after the Charge).

## 6. End to end (emulator, VCLOCK=1, GUARD=1, MARIO_HP=10)
Both seeds on the v87 Task A code (the two runs overlapped with each other and the tests: VCLOCK keeps the page's clock on
the pictures, nothing was dropped). Planned frame and the perfect-press claim; whether Bowser missed (T4: the wave came and
missed Mario) with the confirm on the planned frame / one early / one late.
| seed | T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| 1234abcd | 367, 0.956: yes / yes / no | 1279, 0.999: yes / yes / yes | 1796, 0.996: yes / yes / yes | 2315, 1.0: yes / yes / yes (guarded: Lakilester blocked the wave) |
| 9e3779b9 | 381, 0.935: yes / yes / no | 1259, 1.0: yes / yes / yes | **no plan** (blind; hit) | no plan (blind; the wave, hit) |
9e3779b9 T3: the page read the T2 Do Nothing 3 frames early (1256 for the pressed 1259; 1234abcd read its T2 confirm exact),
outside the -2..+2 shifts, and made no T3 plan or "No edge" at all after the Jelly: a bug left open (section "Not done").
Only 2 of the 8 seeds asked for were run: the session went to the console logs of 2026-11-09 (sections 2-5).

## Tests
New: `test_fb14_chain.js`, `test_fb14_v87.js`, `test_press_lever.js`, `test_arena_gate.js`, `test_jr_v87.js`, `test_pp_later.js`
(all in `run_suite.sh`); fixtures `fb14_chain_logs.json`, `console_1109_press.json`. Version checks moved to v87. Full
`run_suite.sh` on this code: every test rc 0 except the four that read files the restart removed (the uploaded logs and
clips of earlier sessions, `/tmp/claude-0/pm/bot1/data`): test_torch_core, charge_live/test_route_replay, test_session_plans,
test_capture_replay, and the two log replays.

## Not done
Task B (the Do Nothing Ultra Jr. Troopa route, ub2) and Task C; the e2e seeds beyond those above; the Final Bowser console
read (section 5); the e2e T2 confirm misread on 9e3779b9 (section 6).

# Time Out Timer v86.1: Jr. Troopa after a restart (hotfix, Nov 10)

Console 2026-11-09 (page v86; logs 1794269702752 and 1794269850246, the second holds the first; clips 19-14-36 and
19-17-03). Fight 1 died on T4 (Maple Syrup Close Call); after its T5 Charge the runner **reset, walked back in and started
over from T1** (the clips: Jr. Troopa's speech, 10/10 HP, Super Charge, Bomb, his hit to 3 HP, T2 Bomb), clicked T1 on the
route, and did the same again at ~1015 s after a 104 s idle. The page jumped to T3/T4 while the fight was on T1/T2:
| # | Bug | Fix | Test |
|---|---|---|---|
| 1 | **The restart started a fight from the previous Charge.** `jrReset` cleared the Charge already seen, so the next frame's `jrTick` took the old burst as T1 (jrFight at the old Charge's time, k0 used up) | `jrReset` keeps the burst it has seen; a step back by hand also re-arms the Charge watcher; a lock that lands after a restart is ignored | `test_jr_restart.js` |
| 2 | **The battle entry counted as the T1 Bomb.** On entry the bar shows 380-400 ms before Jr. Troopa's speech hides it; v86 counted hides after 300 ms of bar up | a confirm needs 600+ ms of bar up (as hudWatch's barHide and the Charge's arming; the fastest console confirm in every log: 1133 ms); a bar flash under 600 ms after the bar was gone 12 s+ is the **battle entry**: back to T1, waiting for its Charge | `test_jr_restart.js` |
| 3 | **A hide after a long idle counted** (104883 ms of bar up, then a reset) | a hide after 30 s+ of bar up counts once the bar is back within 12 s; gone longer (a reset) it never counts. A Charge's own held hide counts at its burst (fight 1's T5 Charge after 84 s) | `test_jr_restart.js` |
| 4 | **The resync only went forward** (the real T1 Charge read as T3: "jrResync from 4 to 4"; the T1 Bomb then planned and read as T3's Close Call, a full bar's "10" read as a death) | `jrResyncK`: from the last Charge burst (k, t) and the n confirms counted since, the later Charge c with the fewest off (abs(c - k - 1 - n)); T1 (a new fight) when the bar was gone 12 s+ since, off by the confirms after that gap; no later Charge on the route: T1 | `test_jr_restart.js` (also with no clicks and no entry flashes) |

`test_jr_restart.js` replays the log's bar (each bar-up from its hide and upMs), the runner's clicks and the Charge bursts
through the page (`fixtures/console_1109.json`: the events from t=680000, no pictures): through both restarted fights the
page is on the clips' turn, with no Close Call outcome; v86 fails 23 of its checks.

# Time Out Timer v86: Ultra Boots Final Bowser T1-T4 end to end, the Lightning Blast, the Normal Boots phase-2 turn measured (Nov 9)

The runner has never reached Ultra Boots phase-2 T4 on console. Logs C (1794169517521, clip 15-24-14) and F
(1794170840652, clip 15-46-32; F holds C's fight too) were replayed through the v85/v86 page code, the clips were fed frame
by frame to the page's live readers (`test_fb14_page.js`, the clips' 60 fps pictures), and the route was played end to end
in the emulator with the page's beeps (`fb2_route/fb14_e2e.py`). No video, frames or states committed.

## 1. What stopped the Ultra Boots runs (each fixed, with a test)
| # | Bug | Seen in | Fix | Test |
|---|---|---|---|---|
| 1 | **The hit watch watched the wrong turn.** The route moves to the next turn's step at the lever confirm, and v82's HP watch followed the step, so a hit on the turn just played (read 2-25 s after the confirm) was never seen | code read, then simulated | the watch follows the last lever confirmed (T1-T3), not the step | `test_fb14_v86.js` 1 |
| 2 | **Bowser's misses were not used.** Only a hit was read; a miss (10 HP steady on the bar through his turn) told the tracker nothing. On log C's T1 (his fire breath missed) only 37% of the lock's weight had him miss; with the miss read 99%, and T2's per-frame shares go from 18% to 68% of frames decided (90%+ either way) | log C fight 1 | `fb14TurnOver`: at the next turn's own action (its Charge burst, the Jelly) a turn with 10 HP steady and no hit is a miss; states that had him hit are weighed by 0.01, the doubt's background by the blind miss chance | `test_fb14_v86.js` 2, 3 |
| 3 | **T1 killed by Mario's own Charge.** With Mario's target screen saved (cat M: Cloud Nine's is the same screen) the T1 Super Charge's confirm closes it and moves the route to the Cloud Nine step before the Charge's bar hide; v82's "Cloud Nine from the bar hide" then took the Charge's hide as Cloud Nine (frame 0, before the rays): every state dropped, "No edge" for all of T1 | end-to-end run 1234abcd | Cloud Nine's bar hide only after the T1 Charge's burst (+2.5 s) | `test_fb14_v86.js` 6, `test_console_1108b.js` 4 |
| 4 | **Wrong turn after early screen matches.** Fed clip 15-24-14, the saved screens matched twice in T1's menus before the Charge: the route ran to T2's step, the T1 lock was taken as T2's and T2's Charge as T4's (the wave rule on T2) | clip C through the live readers | the first Charge burst of an attempt with no lock is T1's: back to Cloud Nine's step, confirms read before it dropped | `test_fb14_v86.js` 7 |
| 5 | **The lever beeps came early for the runner.** Both console lever presses (T2 Do Nothing, logs C and F) read 2.54 and 2.2 frames before the beeped frame; the T2 states (with T1's miss) are single-frame on/off there (log C: 895 miss 93%, 896 4%, 897 99%, 898 2%), so a 2-frame early press is a coin flip | logs C, F | the lever beeps move by minus the mean of the last 8 Final Bowser lever presses (starting from these two: +2.37 frames), kept in this browser; shown in the FB panel | `test_fb14_v86.js` 5 |
| 6 | **T4's Lightning Blast** (RandInt(110) 20-29, known since v84) taken as a normal attack; no Recover check | decomp | section 2 | `test_fb14_ai.js` |
| 7 | **A plan before the Charge was in.** The T2 Charge's input waits for its rays' capture; a plan made meanwhile ran the states past the Charge's frame, which then found none ("No edge" for T2) | e2e 1234abcd T2 | no state runs past a pending Charge, no plan until it is in ("reading") | `test_fb14_v86.js` 8 |
**The read itself is right** (checked on the clips' input display): the A shows on the input display 9-11 video frames
before the picture of its frame (the capture's delay); after it the Super Charge's bar goes 13 video frames later, Cloud
Nine's ability list 10-11, the Strategies panel 11 (C and F alike): the same game frame offsets as the emulator's (bar
A + 2, list / panel P + 2). So the Strategies-panel read (VAN 2) and the Cloud Nine bar read (A + 2) are not off on console.
**Not a bug, measured:** Mario is at 10 HP on T1-T4 on console (the v74 model was built at 5 HP). 16 new emulator logs at
10 HP (`fixtures/fb14_logs_hp10.json`) are exact to every test and through the next menu after every miss. Bowser's HP
matters at 10 HP: at 74 or less (Mario's 100% more than 25 over Bowser's) he rolls for Recover first each turn; log C's
coin and outcomes favour no Recover roll about 146:1 (both hypotheses carried: T2's observed hit has 0.4% of the weight
with it against 49% without), so the default is "75 or more" (Settings: Bowser's HP entering phase 2; "not sure" carries
both).

## 2. The T1-T4 AI against the decomp
`fb14_live.js fbStep 'ai'` is now the whole `EVS_TakeTurn_Inner` (as `pmrng_core.js fbnbAi`, emulator-checked v84):
counters from the state's own attack history (`fbVars`), the Recover check (Settings), the Star Rod (skipped while the aura
is up: T1-T4), the wave / Lightning Blast branches (T4: RandInt(100) < 75 with a charge = the wave, else RandInt(110) < 20
the wave, < 30 **the Lightning Blast**, else the normal attacks), Body Slam / Claw by TurnsSince >= 2. `test_fb14_ai.js`:
20000 random histories x Recover on / off: the tracker's AI draws exactly what fbnbAi draws and picks the same attack.
**The Lightning Blast, measured** (`fb2_route/lb_log.py`, `lb_model.py`; T4 from the MARIO_HP=10 build, seeds screened
on the plain core for RandInt(100) >= 75 and RandInt(110) 20-29, logged on the debug core; `fixtures/fb14_lb_logs.json`):
AI + 19 its energy effect (1 x rand_int(360), 10 x (10, 20); each part respawns on + 19 + p, then every 20 frames while
under + 50), AI + 69 rand_int(7), **AI + 99 the dodge test** (Cloud Nine < 50), right after it 3 x rand_int(359) (its bolt),
then nothing but the arena to the next menu (miss: test + 132). 32 / 32 runs exact frame by frame (11 misses to the next
menu + 30, 21 hits to the test). A Lightning Blast that misses is not T4's goal (the wave must come on T4): `ok` false; the
carry goes on right.

## 3. Normal Boots, Final Bowser phase 2: measured, still not beeped
New states (setup only): `boss_2304_nbg_menu.st` (`AC=1 PARTNER=1 BRANK=1 BADGES=10c,e4,112,11f BOOTS=0 FP=10 HP=10
ITEMS=93,95,95,a3 NOFS=1 STARBEAM=2 SUF=_nbg boss_battle_start_setup.py 2304`), `boss_2304_nbg_t2menu.st`
(`fb2_route/nb_p2_state.py`: T1 Peach Beam + Goombario Charge, Bowser 89 HP, a T1 that was not the Claw Swipe: it
poisons Mario, 1 HP a turn, and kills him at 1 HP on the turn end), `boss_2304_nbg_pbtarget.st`. Measured
(`nb_cc/gch_log.py` x 20 at Mario 1 HP, `pb_nb_log.py` x 8; `fixtures/fbnb_p2_logs.json`, `test_fbnb_turn.js`):
- Goombario's Charge: his energy_in_out creations on G + 14 / G + 17 (as at Jr. Troopa);
- **Bowser's AI on P + 16** (P = his box A, or G + 133 with the box left to run out); its RandInt calls = fbnbAi with the T2
  vars in 20 / 20; the Close Call roll on AI + 52 / 55 / 62 (Body Slam / Fire Breath / Claw), < 30 = Mario lives (20 / 20);
  after a Close Call nothing but the arena to the next menu, on roll + 101 / 134 / 83 (9 / 9): Ultra Boots' T6 -> T7
  structure (`fb2_live.js`) with Goombario's box in place of the "+3" popup;
- **Power Bounce (Normal Boots) on Final Bowser:** first hit on d + 45, cap rolls on d + 70 + 26 k, each passing roll's hit
  one frame after it, chance 60 (8 / 8).
- With a lock and a perfect press, the best target-A frame in a window (model, 1500 random states; the hits' draws as at
  charge 6): 1 frame (blind) 4+ 73%, 5+ 33%, 6+ 8.3%, 7+ 0.9%; **1 s window 6+ 92%, 7+ 32%, 8+ 3.0%**; 2 s 6+ 99%, 7+ 53%,
  8+ 7.6%.
**Why still not beeped:** the lock would be the Super Charge read in this arena (the FB2 profile; with Goombario out it has
not been run on renders), carried through Goombario's turn and Bowser's, whose choice from T3 / T4 on adds the Star Rod
(75% at 4 turns after the Peach Beam; it re-enchants him) and the wave / Lightning Blast branches, which the page would have
to carry without knowing the turn number; and the hits' draw counts follow the jump charge (unmeasured for the route's
charge). Each part is a model the page already has for Ultra Boots (fb2_live.js, fbnbAi); joining them and checking the read
on renders is the next step. The page's step says this with the measured numbers and the locked odds; blind odds as v85.

## 4. End to end in the emulator (Ultra Boots T1-T4)
`fb14_e2e.py` (Glide64 renders -> `t6_capsim.py` -> the built page fed in real time, `test_fb14_page.js`; the page's first
plan of each turn pressed on its frame in the emulator, and one frame either side from the same state) on a new route build
at **Mario 10 HP, Bowser 84 HP** (`route_build.py`, `MARIO_HP=10`; `fb14_e2e.py` takes MARIO_HP too). The machine was
shared with the suite and a second run, so the page dropped hundreds of late pictures (LATEMS 2000) and the locks took
10-20 s; WAIT raised to 900 frames on the lever screens so that a slow lock still plans.
| run | T1 | T2 | T3 | T4 |
|---|---|---|---|---|
| 1234abcd | blind (bug 3: every state dropped); missed | planned (perfect press 99.9%): **missed**, -1 / +1 missed too | carry gone (T2's read matched none of the carried states; the fresh T2 lock died on T3's coin): blind, missed | not reached in time |
| 9e3779b9 | planned (100%): **missed**, -1 / +1 too | planned (88%): **missed**, -1 / +1 too | (see below) | |
| 2b7e1516 | the T1 lock came 20 s after the rays (load): blind, missed | stopped (load) | | |
**Every planned turn missed (4 / 4, and every neighbour frame).** What breaks is the carry from T1 into T3, as v75 found:
the T1 lock is the true seed (1234abcd: adv(true rays seed) = the lock's 12b5870c) but the carried states do not draw T2's
rays (`fb14Check` matched 0 of 8000), and in 9e3779b9 the T2 Charge read failed under the load ("no Mario": its burst
pictures dropped) and the carried states died on T2's coin (`fb14AllOut`). So **T1-T4 end to end is not reached in the
emulator either; T1 and T2 are**. The end-to-end success rate measured here: T1 2 / 2 planned, T2 2 / 2, T3 0 / 1 planned
(the carry), T4 not reached. Bugs 3 and 7 were found by these runs, bug 4 by the clip feed; all fixed.
**The clips through the live readers** (`test_fb14_page.js` on clip 15-24-14's 3886 pictures, under the same load): the T1
lock is log C's (31fe2969, as live), the early-screen bug (4) showed there; the run was too loaded (951 late pictures) to say
more. Not repeated on an idle machine.

## Tests
New: `test_fb14_ai.js` (the AI = fbnbAi in 20000 cases; the Lightning Blast against 32 emulator runs frame by frame),
`test_fb14_v86.js` (bugs 1-5, 7 and the early-screen / bar-hide cases on the page; log C fight 1 replayed),
`test_fbnb_turn.js` (Normal Boots Final Bowser: Goombario's Charge, Bowser's turn, the Power Bounce, 20 + 8 emulator runs).
`test_fb14_model.js` + 16 logs at 10 HP (48 / 48 exact). `test_console_1108b.js`: the Cloud Nine bar-hide case after the
burst. `test_nb_route.js`: the v86 step text. All in `run_suite.sh`. Version checks moved to v86.
New scripts: `fb2_route/lb_log.py`, `lb_model.py` (Lightning Blast), `nb_p2_state.py`, `nb_p2_fixture.py` (Normal Boots
phase 2); `route_build.py` / `fb14_e2e.py` take MARIO_HP. States (not committed): `boss_2304_nbg_{start,menu,t2menu,pbtarget}.st`.

Full `run_suite.sh` on this code (run beside the end-to-end emulator runs): every test rc 0 and both log replays lock as
before (1379.7 s on 83ebd9e1, 655.7 s on 52467bd0), except `test_dup_plan.js` (its version check, moved to v86 during the
run) and `charge_live/test_capture_replay.js` C (a re-read's timing under that load); both pass rerun on the idle machine,
with test_nb_route, test_fb14_v86 and test_console_1108b on the final build.

## Not done
The runner's second Ultra Boots Jr. Troopa route (T1 Charge / Do Nothing ... T7 Power Bounce x6, Bombette's Do Nothing
beeped on T2, T4, T5, T6) is not in v86: none of its turns were measured. On paper it holds (decomp
`final_jr_troopa.c`: his attacks do 8, 60 HP): T1 at 10 HP is hit to 2 (no Close Call roll above 5 HP), T2 at 2 rolls,
T3's Whacka's Bump heals to 10 and his hit leaves 2 (no roll, as written), T4-T6 at 2 roll (Maple Syrup is FP only).

## Not verified
On console: everything since v85 (the miss read on the bar at 10 HP is the Hallway's HP read; the lever bias from two
presses). In the emulator: the T1 -> T3 carry (open, above), T4's wave beep end to end, the Normal Boots phase-2 Super
Charge read with Goombario, Bowser's Recover branch on console (the default assumes 75+ HP).

# Time Out Timer v85: the Normal Boots Close Calls beep (Nov 9)

v84's Normal Boots route did not beep Jr. Troopa T2-T5 or Hallway T1: Goombario's Charge (T5: his Headbonk) and the enemy
turn after it were not measured. They are now (emulator + decomp), and every one of those Close Calls is beeped from the
turn's own Super Charge lock (T3: the T2 lock carried). Final Bowser is routed around (section 5).

## 1. Measurements (emulator, JP, debug core; `nb_cc/gch_log.py`, `nb_cc/jr_route_log.py`; `fixtures/nb_cc_logs.json`)
New state (setup only, never committed): `boss_0207_nbg_menu.st` = `AC=1 PARTNER=1 BRANK=1 BADGES=10c,e4,112,11f BOOTS=0
FP=10 ITEMS=93,95,95,a3 NOFS=1 SUF=_nbg boss_battle_start_setup.py 0207` (Goombario Super, Normal Boots); the Hallway's
`boss_2302_goomba_menu.st` (v84). Goombario's Charge has a target screen (hand on Goombario): its A is the confirm, G.
- **His Charge** (`goombario.c` EVS_Move_Charge): energy_in_out on G+14 and G+17 (Mario's Charge: +13 / +16), each part
  redrawing rand(359) until +59 / +62; nothing else is drawn. Then `ShowMessageBox(attack up, 60)`: in
  `popup_messages.c` A or B sets the box's duration to 0 on any frame of its delay state.
- **The cancel window:** A on **G+73 .. G+132** ends his turn on A+5 (gBattleState 23, the status bar back the same frame);
  A before +73 does nothing; no A = the box runs out = A on +133 (turn over on +138). 47 runs (K scan, every 2nd K and both
  edges). The status bar goes off on G+3 (Mario's Super Charge: A+2, the picture one later: the page's hide 3), so the
  Charge confirm reads as **hide 4** (as Bombette's Bomb), and the box A as the bar's **return on P+5** (picture P+6).
- **Jr. Troopa's attack** (no AI draw, as Ultra): the **Close Call rand_int(100) on P+29** (caller 0x80277518, Mario under
  6 HP); a dodge draws nothing more to the next menu (P+97); a hit: 10 x rand(359) on P+56 (10 HP: no roll, the hit on
  P+56). 16 + 20 runs.
- **Hallway Bowser:** his AI (RandInt 80, maybe 60) on P+16, then the Close Call as v78's model (AI+54 / 70 / 55). 20 runs.
- **Headbonk x2** (T5, glow 8 after four Charges, 8 damage a hit): the hits' 10 x rand(359) on H+54 and H+80, the Close
  Call on H+143 (menu +210). The action command pressed 0-2 frames into each window: the same frames (4 runs); 3 frames
  late it fails, only one bonk, and the model breaks right after +80 (2 runs: the route needs both bonks).
- **Maple Syrup** at 2 HP (FP 0): 10 sparkles on +118 (as Ultra's). **Whacka's Bump**: 22 sparkles on +118; Goombario's
  Do Nothing at 10 HP: Jr. Troopa's hit on +53 (Ultra's jr_nothing_hit). **T7 Power Bounce**: v84's jrpb5n frames.
- **Check** (`test_nb_cc_model.js`): from each Super Charge's seed and first coin frame (what a lock gives) and the logged
  frames alone, **92 segments, 122,164 frames, every 8th frame's gRandSeed equal**; Close Calls 128/128 (24 Hallway), the
  wait mode 8/8, Headbonk 40/40, T7 5+ 40/40. 10 whole fights T1-T7 (plan mode: each deciding press tried from a saved
  state until it dodged) + 36 single turns + 8 wait-mode turns.
Model (`pmrng_core.js`): TURNS `nb_gch`, `nb_jrcc`, `nb_jrhit`, `nb_hwcc` (`aiAt`: Bowser's AI with the 3-HP roll),
`nb_syrup`, `nb_hb`, `nb_hb_hit`, `nb_whacka`; profiles `jrcc_gch` / `hwcc_gch` (the box A), `jrcc_gchw` / `hwcc_gchw`
(the Charge confirm, box left to run out), `jrcc_hb`; `NB_K`.

## 2. What beeps now (Normal Boots)
| Turn | Beep | Seed |
|---|---|---|
| Jr. T2, T4 | Goombario's Charge confirm (wait it out, default) or his box A (Settings) → Close Call | that turn's Super Charge lock |
| Jr. T3 | the same | the T2 lock carried (Maple Syrup, the dodge, the coin) |
| Jr. T5 | Headbonk target A → Close Call | the T5 lock |
| Jr. T7 | Power Bounce 5+ (6 ideal) | the carry (T6 Whacka, Do Nothing); else v84's shine lock |
| Hallway T1 | as Jr. T2 (Bowser's attack choice in the model) | its Super Charge lock (`CHG_PROF.nbhw`) |
| Hallway T2 | Time Out | the T1 carry; else v84's shine lock |
| Hallway T5, Duplighosts | as v84 | |
**The tracker** is Jr. Troopa's (`jr_live.js`, now one machine for three sequences: `JR_SEQ` Ultra, `JR_SEQ_NB`,
`HW_SEQ_NB`, `JRS()`): the bar hides count the confirms, each Super Charge locks or checks the carry (`jrLock`), the
outcome watch (HP tens: a Life Shroom revive) drops the states that would have died, a death makes the next turn "no
roll" (10 HP), the doubt / no-edge / reconstruction rules are v82's. **Press A mode** (`nbCancelPlan`): the plan is made as
soon as the Charge confirm is read (bar hide), over the states stepped to the box, in the box window (never earlier than
the beep lead allows), with v83's perfect-press rule; "Locked: confirm Goombario's Charge whenever you like ..." before it.
The box A is read from the bar's return (`nbCancelSeen`, -2..+1), or taken as the beeped frame with the press spread, or as
+133 when nothing was planned. **Wait mode** (default): the Charge confirm is planned from the tracker (`jrEarlyPlan`, floor
150 frames after Mario's confirm) and both inputs go in at the confirm. The Goombario Charge steps use cat 'S' so that
Mario's target screens never start a plan.

## 3. Which default, and the odds (`test_nb_cc_page.js`, the built page, model games, 40 per row)
| | perfect press: lands / claimed | ±1-frame presses 25/50/25: actual / claimed | window |
|---|---|---|---|
| Jr. T2 box A | 97.5% / 88.8% | 78.1% / 75.7% | 1.5 |
| Jr. T3 box A (carry) | 100% / 93.1% | 76.9% / 76.2% | 1.4 |
| Jr. T4 box A | 97.4% / 81.7% | 76.9% / 70.6% | 1.1 |
| Jr. T5 Headbonk | 100% / 84.9% | 76.4% / 71.6% | 1.4 |
| Hallway T1 box A | 100% / 90.9% | 75.6% / 76.4% | 1.4 |
| Jr. T2 / T3 / T4 wait | 100 / 100 / 97.5% ; 92.5 / 97.1 / 90.7% | 82.5 / 85.6 / 81.3% ; 78.0 / 84.4 / 75.4% | 1.9 / 2.3 / 1.6 |
**Wait it out is the default**: it gives the higher perfect-press chance. In wait mode the beeped press is the Charge confirm
itself; with the box A the page must plan around the confirm as read from the status bar (-2..+1 frames, a dropped picture
reads it late), which splits the states before the plan (6 groups with the lag), so fewer frames work for all of them.
Press A is the better choice when the lock lands late (it can plan until the box closes, ~4.4 s after the Charge confirm).
Every planned press landed on the model or the miss was claimed under 95% (no confident wrong beep), T7 5+ from the carry
37/37, Hallway T2 Time Out from the carry 40/40. Whole Jr. Troopa fight (four Close Calls): about 45-55% with ±1-frame
presses, 70-80% with perfect ones (model); blind 0.8%.

## 4. Not verified on console
Everything above is emulator + model: Goombario's Charge picture (the bar hide 4 and the return P+6 on the capture), the
Super Charge reads with Goombario out (Jr. Troopa's arena and the Hallway), Headbonk's damage on the runner's file (its
draws follow the damage: 8 a hit here, four Charges, Goombario Super), the runner's Life Shrooms, Jr. Troopa staying
above 39 HP (no transformation) after the Headbonk.

## 5. Final Bowser (Normal Boots): routed around
The runner: "if that Final Bowser fight is not realistic, we can route around it, we just need a high cap". The phase-2
every-turn Close Call / no Star Shield / no wave route is gone; the route has one Final Bowser step, the phase-2 Power
Bounce on whichever turn. **It is not beeped**, and the step says why: a lock for it needs (1) the preceding Super Charge
read in this arena with Goombario out (the FB2 reader handles the lightning on Ultra Boots with Lakilester), (2)
Goombario's turn with the lightning, (3) every draw of Bowser's turn up to the next menu for each attack he can pick (only
his choice is modelled: `fbnbAi`, v84), (4) Normal Boots Power Bounce's frames against him. None is measured, so beeping
would be a guess. Shown: the blind cap odds (chance 60, the first two bounces free): 4+ 72%, 5+ 31%, 6+ 8.1%, 7+ 1.3%.

## Tests
`test_nb_cc_model.js` (new: the emulator ground truth above), `test_nb_cc_page.js` (new: the page's plans, beeps, texts,
both modes, both fights, the carries to T7 and Hallway T2), `test_nb_route.js` (v85 route: the Charge readers, the beeped
steps, Final Bowser's one step and its cap odds; Jr. T7's shine lock still plans). Version checks moved to v85. Ultra Boots:
the Jr. Troopa machine runs its v84 sequence (`JR_SEQ` flags `rearm` / `revive` replace the hard-coded indices).
Full `run_suite.sh` (final pass, the committed code): every test rc 0 and both log replays lock as before (1379.7 s on 83ebd9e1,
655.7 s on 52467bd0), except `test_strip_geometry.js` once (the displayed now 0.126 frames off between two animation frames:
the timing flake of v72 / v77, same message in an older suite run); it passed 10 of 12 further runs on v85 (one of the two failures with the suite running beside it) and 10 of 10 on v84.

# Time Out Timer v84: the Normal Boots route (Nov 8)

The runner's second route (spec of 2026-11-08): Normal Boots, Goombario instead of Kooper (every partner "Charge" is
Goombario's), Mario at 3 HP through Jr. Troopa and the Hallway and at 1 HP in Final Bowser's phase 2.

## 1. The setting
**Boots: Ultra Boots / Normal Boots** in the route panel's top row (beside Restart route), saved with the other settings
(`tot-settings`, try/catch). Switching it switches all four fights' route tables, beeps and odds, keeps the fight the
route is on, and drops the trackers of the other route. Ultra Boots is v83 exactly (`test_nb_route.js`: the step list
round-trips unchanged). **Odds per fight** (the last line in the route panel's Details, so the v81 order stays: buttons,
the four fights, Details) lists each fight's overall odds on both routes, the current one in bold.

## 2. What Normal Boots beeps, and what it does not (never a guessed beep)
| Fight / turn | Beep | How |
|---|---|---|
| Duplighosts T1 Do Nothing | yes | the same Charge lock and model as Ultra Boots; the Duplighosts goal **Auto** (new default) = "4 first" on Normal Boots (3 copies cost 2 damage here), "4 when it's free" on Ultra |
| Jr. Troopa T2-T5 Close Call | no | the last confirm before the attack is Goombario's Charge (T5: his Headbonk): its effects' random draws and Jr. Troopa's turn after it are not measured; "No beeps this turn (Normal Boots): ... Play it blind: Close Call about 30%" |
| Jr. Troopa T7 Power Bounce 5+ (6 ideal) | yes, from a shine lock in its menu | profile `jrpb5n` / `jrpb6n` (below) |
| Hallway T1 Close Call | no | as Jr. Troopa (Goombario's Charge is the lever; no Spiny Flip on this route) |
| Hallway T2 Time Out | yes, from a shine lock in its menu | the Time Out profile (no Charge carry: T1's Goombario Charge and Bowser's attack are not modelled) |
| Hallway T5 Power Bounce 6+ | yes, from a shine lock in its menu | profile `hwpb6n` |
| Final Bowser phase 1 | not tracked | |
| Final Bowser T2-T8 (Close Call, no Star Shield, no wave) | no | Bowser's attack choice is modelled (section 3), but Goombario's Charge, the Super Charge rays at this arena on Normal Boots and the frames from the confirm to Bowser's AI are not measured; the odds use the model |
| Final Bowser T8 Power Bounce 5+ | no | not measured; the arena's lightning breaks a plain shine lock |

A Normal Boots step reads no Charge but the Duplighosts' (`chgProfNow`, `chgStartTracker`: `nbNoTracker`), so none of the
Ultra Boots trackers (Jr. Troopa's bar count, the Hallway Spiny Flip carry, Final Bowser T1-T4) can start on it. After the
Hallway the route goes into Final Bowser by ▶ or a click (the arena read that moves it on Ultra Boots is a Charge read).

## 3. Bowser's phase-2 attack choice (decomp, emulator-checked)
`pmrng_core.js fbnbAi` ports `final_bowser_2.c` EVS_TakeTurn_Inner: the counters (TurnCount, TurnsSince Shockwave /
StarBeam / ClawSwipe / BodySlam / Recover) go up by one; Recover (`RandInt(100) < 75` when Mario's HP % is more than 25
over Bowser's and recovers are left); the **Star Rod** (TurnCount > 1, not enchanted: `RandInt(100)` under 0 / 0 / 15 / 75
for TurnsSinceStarBeam 1 / 2 / 3 / 4+); then a normal attack while TurnsSinceShockwave < 3 or TurnCount <= 3; else
TurnsSinceShockwave >= 6: `RandInt(30) < 20` the **Draining Shockwave** (the wave), else Lightning Blast; else
`RandInt(100) < 75` with a jump or hammer charge: the wave; else `RandInt(110)`: < 20 the wave, < 30 Lightning Blast;
else the normal attacks (`RandInt(80) < 20` Body Slam if 2+ turns since, `RandInt(60) < 20` Claw Swipe likewise, else
Fire Breath). Only the wave resets TurnsSinceShockwave (Lightning Blast does not).
On the route (Peach Beam on T1 resets TurnsSinceStarBeam, Super Charges from T2), with Close Call (`rand_int(100) < 30`,
1A5830.c, Mario under 6 HP) and the Lightning Blast allowed (it tests Mario like the normal attacks), the blind chance per
Bowser turn is T2 29.7%, T3 25.3%, T4 / T5 1.6% (the Star Rod at 75%, the wave at 75% with a charge, then 20/111), T6-T8
2.7% (TurnsSinceShockwave 6+: the wave 20 in 31, and the Star Rod): **3.9e-10 for T2-T8** blind. If every turn could be
beeped with a 1 s window (30 frames, each an independent try: an estimate) about 2.6%; 2 s about 20%.
**Emulator** (`fb2_route/p2ai_log.py`, `fixtures/p2ai_logs.json`, `test_fbnb_ai.js`): from `boss_2304_peach_start.st`,
random vars / Star Rod flag / charges / HP written at Lakilester's menu (DIAGNOSTIC, setup only), Bowser's turn logged:
60 cases (seeds from 2402), **every RandInt of Bowser's AI equal to the model's (max and value) in
60 / 60**, the attack the game used equal to the model's in 54 / 54 that can be read (15 Star Rod, 8 wave, 6 Recover, 6 Body
Slam, 7 Claw Swipe, 10 Fire Breath, 2 Lightning Blast; 6 Fire Breath / Lightning Blast at full HP have no Close Call roll
to tell them apart), the vars after the turn 60 / 60. The Close Call roll comes at AI + 55 after Fire Breath (as FB2) and
AI + 99 after Lightning Blast.
Found on the way: the Ultra Boots T4 model (`fb14_live.js fbStep`, `e.t4`) treats `RandInt(110)` 20-29 as a normal
attack; the game uses Lightning Blast there (no `RandInt(80)` follows). It only matters on the T4 wave miss path the route
does not want (the T4 goal is the wave); not changed in v84 (Ultra Boots stays as it was), noted for a later fix.

## 4. Normal Boots jump timing (decomp, emulator-checked)
`power_bounce.c`: the menu stores the boots level as the move's argument; level 0 runs `EVS_UseMove_Basic`, whose bounces
after the first are `PlayerBasicJumpToGoal 24` (Ultra: `PlayerUltraJumpToGoal 25`), and the cap check is `IfGe(LVarF,
LVar0)` (Ultra `IfGt`: the same outcome, the first roll's chance is 130-140). The emulator (`pb_nb_log.py`, the menu's
boots level written to 0, action commands pressed on each window's first frame; `fixtures/pb_nb_logs.json`,
`test_pb_nb.js`): **cap rolls every 26 frames** (Ultra 27): Jr. Troopa +77, +103, +129, +155 (Ultra +78, +105, +132,
+159), Hallway Bowser +73, +99, +125, +151; each hit's 359-draws one frame after its roll, their count by the damage.
10 / 10 Jr. Troopa runs and 10 / 10 Hallway runs match roll for roll and draw for draw; the Ultra control (4 runs) keeps
the 27-frame period. The draw counts assume the route's jump charge (Jr. T7: 12 = four Super Charges; Hallway T5: 6 = two):
another charge changes them (unverified on console). The plain Jump and the Duplighosts' / phase 1's jumps are not beeped
(nothing is decided by their frame on this route).

## 5. Not verified on console
Everything on Normal Boots: the shine locks in the Jr. T7 / Hallway T2 / T5 menus with Goombario out, the jump charge on
T7 / T5, the Duplighosts goal "4 first" with the runner's presses (it costs 3+ robustness: with the runner's spread 3+
about 71% against 80% for "4 when it's free").

## Tests
`test_nb_route.js` (the setting, both route tables, every Normal Boots step's beep or "No beeps", the shine-lock plans on
Jr. T7 and Hallway T5, the odds, persistence), `test_fbnb_ai.js` (the attack choice against the emulator, the blind chance
against a Monte Carlo), `test_pb_nb.js` (Normal Boots Power Bounce timing against the emulator); all in `run_suite.sh`.
`test_dup_plan.js`: the goal setting has 5 options, default Auto (Ultra Boots: "4 when it's free"). Version checks moved to
v84.

# Time Out Timer v83: the perfect press (Nov 8)

Asked by the runner: Close Call, the Duplighosts' copies, Time Out and Power Bounce are decided by the seed and the exact
confirm frame, so the page now plans for a **perfect press**. v82 scored each frame by the press spread (25/50/25, or the
runner's measured spread) and could aim at a failing frame between working ones (Jr. T4 with working frames at -2, -1, +2
around a failing 0).

**The rule** (`ppPick`, used by `zwChoose`, so the Duplighosts, Jr. Troopa, the Hallway's Time Out on the tracker and
Final Bowser T1-T4; also `mixPlan`, `fb2PlanK` and `fb2PlanT7`):
- a frame **works** when the states that agree on it carry at least half the weight and at least the best share in reach
  minus `PP_TOL` (0.05);
- the beep is always a working frame: the centre of the **widest run** of working frames (the most centred reachable frame
  when the run starts before the earliest beepable frame), then the spread-weighted score, then the earliest;
- with an all-4-like top outcome (Duplighosts 4 copies, Jr. 6+ bounces) the goal picks:
  - `safe3`: the widest 3+ window, its centre (all 4 only where it costs no 3+ margin);
  - `free` (Duplighosts default, and Jr. Power Bounce: "6, 5+ either side"): in the widest 3+ window, an all-4 frame with a
    3+ frame either side (`PP_FREE_M` 1), else the centre;
  - `run2`: the centre of the widest all-4 window if it is 2+ frames, else `free`;
  - `four` (new option "4 first (widest all-4 window)"): the centre of the widest all-4 window, else `free`.
- **No edge** is decided on the perfect press's chance: (1 - doubt) x the working share + doubt x blind, below "beep only
  from" (0.4). The doubt rules (50%+: no beeps), the HP fallback, the re-score on the coin (`zwTick`, `fb14Tick`: now on the
  planned frame itself) and the blind texts are unchanged. Nothing is beeped for outcomes not decided by the press.
- **Shown:** "Perfect press: works · window N frames · seed confidence NN%" (the strip's headline, the Charge / Jr. / FB
  panels); "works for NN% of the states" when they disagree on the frame. The spread-weighted chance is kept in the detail
  line ("Counting your press spread: NN%"), the panels' "with your press spread" and the log (`mix.p`; `mix.pp`, `mix.win`).

**Measured** (`test_dup_plan.js`, 300 random Charge-locked seeds, lag-0 truth; perfect press | 25/50/25 | runner rms 1.77, 3+ /
all 4): 3+ safe 100 / 37 | 96.3 / 28.9 | 79.5 / 21.6; 4 when it's free 100 / 43 | 96.3 / 31.4 | 79.2 / 22.1; 4 if 2+
100 / 46 | 96.3 / 33.9 | 78.5 / 23.5; 4 first 100 / 83 | 89.9 / 52.6 | 71.4 / 31.5. Jr. Troopa (`test_jr_plan.js`): Close
Call 72-87% actual with 25/50/25 presses (as v82), T6 5+ 97.5-100%, 6+ 51-62%. Hallway (`test_hw_v77.js`): the tracker is
v77's; 2 of 12 plans moved to the perfect-press frame.

**Tests:** `test_pp_plan.js` (new: the Jr. T4 case, widest run, clamp, tolerance, no edge, the four goals, the texts);
`test_dup_plan.js` section 6 rewritten for the perfect press (every goal's frame gives 3+ for most states, "4 when it's
free" keeps the widest 3+ window and never less all 4, "4 first" the widest all-4 window); `test_hw_v77.js`: the tracker
must be v77's and every v77 plan a plan on a working frame. Version checks moved to v83.

# Time Out Timer v82: the console logs of Nov 8 evening (Jr. Troopa, Hallway, Final Bowser), the status card (Nov 8)

Logs (v81, N64 -> S-Video -> GV-USB2 -> OBS 1280x720 60 fps): A 1794169121337 (three Jr. Troopa fights, a Hallway lock),
B 1794168471055 (A's first fight), C 1794169517521, D 1794170011547, E 1794170254406, F 1794170840652 (each a superset of
the one before: Hallway + Final Bowser, another Jr. Troopa fight, another Hallway, another Final Bowser); clips 15-24-14
and 15-46-32 (the two Final Bowser fights). Numbers in `../fixtures/console_1108b.json`; checks in `../test_console_1108b.js`
(the Charge reads are pictures: read from the uploads at run time, skipped when absent). No video or frames committed.

## 1. Jr. Troopa: the first Charge read failed on 5 of 12 Charges (the re-read cost 1.3-1.9 s)
Live: A's middle T3 (c36a7fac), A's third fight T1 / T3 / T5 (11b14e27, 395bbf95, 7030ac47), D's T5 (cb46fac3): best
1.0-1.2x on the first placement, a lock on the re-read (2.8-3.5 s after the rays). Replayed through the page
(`chgReplay`) they fail the same way. **Cause: the brightness curve.** `CHG_BRIGHT_JR` was the emulator's (Hallway curve +
the emulator's Jr. - Hallway difference, "unverified on a capture"); the console reads 2-4 levels brighter on frames 7-26
(plateau 64 vs 60). The placement (dynamic programming over brightness and picture times) then preferred a skipped frame
in the rise (frame 8) and a doubled one at ~21: 13 frames one off. The pictures themselves show one picture per game frame
(the same 30 values as a first-read lock, picture for picture), and the re-read's lock was a placement 8 frames off that
still scored. **Fix:** the curve measured on the console (A's 9 Jr. Charges, one picture per game frame from the trigger,
the median; the two Charges with a real frame of no picture cut there). Replayed: all 12 Jr. reads of A and D (and the
two of 1794154120837, out of sample) lock on the first placement on the live seed; 4 of those 12 had needed a re-read live.

## 2. Jr. Troopa T3 (A, middle fight): no beeps
The tracker carried the T1 seed (the T3 lock later agreed: jrCrossCheck). v81 planned only once the target screen had
matched for 0.3 s; the runner confirmed the Bomb 0.4 s after the menu opened, and the plan came 175 ms after that bar hide
(after the press: no beeps; the Close Call missed). In the perfect third fight the runner waited 3.5 s on the menu.
**Now** (`jrEarlyPlan`): on a Jr. Troopa roll step the plan is made from the tracker as soon as its states settle (the
Charge's rays end +61), without the target screen; its frame is never earlier than a plan made on the screen: previous
confirm + frames to the menu (bar back: Charge 110, the T4 Bomb 160 on every fight of A; after a Close Call the menu after a
dodge, `JR_SEQ.next`) + the lead + 10. Logged `plan ... early: true`. An early plan is not cancelled by "target screen
lost" until its screen has been seen. The doubt / edge rules are zwPlan's; a later lock re-scores it ("Seed changed").
On the middle fight that gives a plan ~1 s before the menu opened.
- The double jrInput k5 (c 990, then c 111): the first in the T1 tracker's clock, the second the same confirm re-applied
  in the T3 lock's clock (`jrStartFrom`, "since [5]"). Checked: Charge confirm -> Bomb confirm is 124 frames in the old clock
  and 125 in the new (the third fight: 215 / 215): the right frame. Now logged with `re: true`.
- zwInconsistent at 696951: the Bomb at c 111 was a hit (all states said so); Mario died at ~+420 frames and the Life
  Shroom's draws broke the coin before the "10 HP" read confirmed the death at +595 (jrCarryEnds). Harmless.

## 3. Presses (issues 2 and 3)
v81 measured a Jr. Troopa press only when a target screen closed, and before the route moved: none for the T3 Bomb (its
screen not watched) or T5 Do Nothing (the step had moved). **Now** every beeped Jr. confirm is measured at the confirm the
tracker reads (`jrPress`: the bar hide, or the Strategies screen closing), against the plan's frame in the tracker's clock.
The screen read ran ~3 frames late on those screens: A T4 +2.03 vs the tracker's -1, T6 +2.04 vs -1; D T4 +5.03 (counted
"off the beeps") vs +2 (the Close Call happened), T6 +2.63 vs 0. A press more than 5 frames off (A t=872115: -44, the
runner pressed 1.3 s after the first plan's last beep) or after the beeps stopped is logged but kept out of the press
spread, and an off-beep press on a tracker plan no longer goes into the shine-lock carry. (Presses already in a browser's
list from v81 Jr. screens carry that +3.)

## 4. Hallway: the step back after Time Out (C t=1152710, E t=2011596)
After Time Out (hallwayDone) the battle goes on: the coin hid 13.6 s, `hwRetry` stepped back to T1 and every later bar
hide was read as a Hallway Charge. A new attempt always starts with T1's Charge, whose burst sets T1: so after Time Out
the long hide is held (`stepBackHeld`) while the Charge reader is on.

## 5. Final Bowser (C and F; both fights failed)
- **T1's Cloud Nine confirm was never read** (no target screen matched on T1 in either log; the runner confirmed ~1 s before
  the T1 lock). The carry had no Cloud Nine (its puffs, Bowser's AI). C's T1 lock replayed with C's coin: T2's doubt 63%
  without it (as logged), 1.5% with it at the bar hide (17% with the new prior below). **Now** the bar hiding on T1's lever
  step is the Cloud Nine confirm when no screen was read (`fb14CloudNineByBar`; bar = A + 2 as Lakilester's Spiny Flip,
  -2..+2 carried: not measured for Cloud Nine).
- **Bowser hit Mario** (clips): C on T2 (fire, HP 10 -> 0, Life Shroom), F on T1. Neither is modelled; C's carry then died
  at T3 (fb14AllOut: correct), F's T2 Charge matched none of the carried states and v81 planned T2 from the fresh T2 lock at
  doubt 0.7% (70%, a 10-frame window): Bowser hit again. With Cloud Nine, C's T2 states agree no frame near 897 makes Bowser
  miss (best 1-12%): T2 would have said no edge. **Now:** Mario's HP tens place (the Hallway's console-checked read): "1" on
  the steady bar before the lever, blank for 10 frames after it (T1-T3) = a hit: no edge for the rest of the attempt, red
  badge "Mario hit". A lock's prior doubt (`fb14Prior`): ratio under 3.5 (these locks: 2.3-2.6; Jr. / Hallway 3-5) up to
  42%, a placement one frame off within 10% +10%, a fresh lock that contradicts the carry (none of its states drew the rays)
  50%: no beeps until the coin confirms it. F's T2: doubt 50%, no plan.
- **T2 Charge not read in C** (chargeFalseTrigger): the burst peaked at +58, over the emulator `CHG_BRIGHT_FB1` + 10 (56.6) on
  4 pictures. The console reads the same shape ~1.2x as bright: the curve is now C's T1 read (as placed by its lock); the
  shape bound gets +20% upward room for this profile (lightning), trigger cuts 12.5 / 20.0, trigHi 27. Not verified end to
  end: the T2 pictures were not kept.
- **T1: nothing for 21 s** (F): no plan, no message (the plan waited for the target screen). **Now** `fb14EarlyPlan`: on a
  lever step the plan is made as soon as the turn's lock is in (and the partner's menu can be up), else "No beeps yet: the
  rays are being read ... wait on Cloud Nine's target", "No edge ...", or "Cloud Nine was confirmed before the seed was read".
- `fb14Input chg` (613 / 883): the T2 Charge from its trigger (M = trigger - 16, -1..+1): with Cloud Nine, C's carried states
  stay consistent with the coin through T2: right.
- Lock badge on Final Bowser: green only below 50% doubt, the read not weak-and-unconfirmed (prior raised and doubt still
  20%+), and the set not at the state cap; FB14.doubt is the prior until the coin weighs it.

## 6. The page
- The badge's second line and the Charge / FB status lines say **seed confidence NN%** = 100 x (1 - the tracker's doubt), the
  number that decides the beeps (50%+); the raw score / ratio stays in Details and the log.
- The status card: Download session log and Reset sit above the chips, headline and detail (they never move);
  tabular figures in the detail line. `test_status_btns.js`: 8 texts x phone / desktop, identical button boxes.
- The name: "Paper Mario Any% (No ACE) (RNG Manipulation)" (title and header). `<meta charset="utf-8">` added.
- "Partner’s Strategies" for the S screens (Lakilester's Strategies at Final Bowser matched the saved template in C and F:
  T2's plan and confirm came from it).

## Judged harmless
Duplighost lock 3.0 s (search 2.9 s, alt 0; replays the same; in time: re-reads until 7.5 s). The Hallway locks
(1.5-1.7 s). A's / B's first fight, T5 (the miss the runner reported): planned frame 181 at 58.5% (doubt 5%), confirmed on
180 (one frame early by the tracker's read): a 41% miss the plan stated, not a wrong seed (the T5 lock agreed with the
carry).

## Tests
`test_console_1108b.js` (new), `test_status_btns.js` (new), both in `run_suite.sh`. Version checks moved to v82
(test_dup_plan, test_jr_plan, test_console_1107 (+ the new name), test_hw_hp, test_hw_v77, test_lock_badge).

# Time Out Timer v81: the Jr. Troopa fixes merged, the lock badge, the route panel reordered (Nov 8)

Three things: branch `wt-jr` (the Jr. Troopa fixes from the console session of Nov 8, built on v79) merged into v80 (A);
the lock badge beside the strip (B); the route panel reordered (C). Both B and C were asked for by the runner.

## A. Jr. Troopa: the T3 Close Call that killed the seed, the T5 Charge "no Mario", the seed from the coin

(Built on v79 in branch `wt-jr` and merged into v80; the page code's own comments say "v80" for the test hooks.)

Console session 2026-11-08 (logs 1794153816860 and 1794154120837, clips 11-02-38 and 11-08-04; no video committed;
numbers in `../fixtures/console_1108.json`, checks in `../test_console_1108.js`, in `run_suite.sh`).

### 1. T3: "close call into turn 4, seed lost"
T3's Charge locked 5cde8fa6 q32 (the T1 carry agreed), the plan aimed at 189 (71%), the bar hide read the Bomb confirm
at 188, the runner got the Close Call, and at the next confirm the page dropped every state ("dropped 18.19, left 0").
- **Not the confirm frame**: on the clip the name box goes 2 game frames before the bar (confirm +2 / +4, as modelled),
  and the Bomb confirm is 200 +-1 game frames after the T3 Charge confirm (clock ~187): inside the -2..+1 read.
- **Not the HP read**: HP 3/10 before and after Jr. Troopa's attack (a dodge; Mario at 3 HP, not 2: the roll is the same).
- **Not the model**: from the lock, the Bomb confirms that dodge are 180-182, 187-189, 191, 192, 194, 202, ... (lag 0) and
  181-183, 188-190, ... (lag 1): 188 dodges in both, and 6 of the 8 states the page made (shifts -2..+1 x lag) dodge.
- **The cause: the state merge.** `zwUpdate` merges states with the same RNG state. The shifts -2..+1 meet in one RNG
  state after the roll (the roll and a coin draw swap places, the count of steps is the same) although their rolls differ;
  merged, each kept the first shift's outcome (-2: 186, a hit), so every state said hit. The outcome (`p.cc`) is now part
  of the merge key. (test_jr_plan never stepped the tracker between a Close Call confirm and its outcome, so it missed it.)
- **Recovery** (`jrRecover`): if a dodge still fits no state, the confirm is read again -4..+4 from the states before it
  (kept at the confirm) and the ones that dodge are kept, with the confirms since. Those are a reconstruction: half the
  weight goes to the background and no beep goes out until the heaviest state has matched 2 shines with none missed
  (`jrReconOk`; the page says "No edge yet"). Nothing dodges: no edge for the rest of the fight until a Charge locks.

### 2. T5: the Charge read said "no Mario" (NCC 0.47), never searched, was not kept
- Fed to the page from the clip (VP9, real time, the T5 step): 4 of 4 runs "no Mario" on v79 (NCC 0.40-0.48). The Mario
  check matches the reference (Mario standing, frame -1 of a Hallway clip) on frames -2..1 placed by time from the
  trigger picture. On this Charge Mario stood (0.93) until 183 ms before the trigger picture and was in the Charge pose
  (0.40-0.48) from 167 ms, i.e. on frames -2 and -1 as placed (T1 / T3 of the same fight: frame -1 standing, 0.94).
  The burst rises a frame or so later relative to Mario's pose here than the placement assumes; the rays still read.
- Now: when frames -2..1 miss him, every new picture from 9 frames before the trigger picture to 1 after it is tried
  (`chgMarioWide`); a faint Mario (0.3..0.5) after a burst that kept the Charge's shape is searched anyway (logged
  `chargeMarioWeak`; same score and ratio thresholds). Clip-fed with this: 2 of 3 runs locked **89f7812e** (q 9 / 10),
  1 placement no-lock whose retry this loaded machine had no time for (search 5 s here, 1.5 s live). The T3 carry (with
  both dodges) agrees with 89f7812e at the T5 Charge confirm (8816..8821, the log's 8819).
- A "no Mario" read is now kept like any other (session log and browser store, with its pictures, outcome `notseen`;
  the pictures the wider check reads are kept too) and replays as it ran. "No burst" (no Charge seen at all within 1 s
  of the bar hiding) still keeps nothing: there is no Charge to rewatch, only the last 16 pictures.

### 3. The seed found again from the coin (`jrShineSearch`)
With the tracker dead and a good Charge lock earlier in the fight, every RNG position since that lock (bounded: frames
since its frame 0, a coin draw every 24-48 frames, 1.5 x the modelled inputs' draws, +300) x the first shine's coin frame
x the confirm shifts in the stretch is simulated over the shines seen since (with the inputs' events); a position must
explain every shine and show none where the coin was watched. Positions a few steps apart explain the same shines: one
cluster of them (at most 12 states) restarts the tracker, when the expected number of wrong clusters (positions tried x
0.18^shines, the rate measured on this log) is under 0.5; that share is the tracker's doubt (at least 10%), and zwPlan's
doubt and edge rules decide the beeps. Otherwise no edge. On this log (the tracker killed as v79 did):
- T4's menu (252 s, 78 shines): found on its 5th shine (1566144, 11 s into the menu); the carry from there agrees with
  the clip-fed T5 lock 89f7812e. T4's Syrup would have been planned.
- T5 / T6 menus only: two clusters at 5 shines (no edge), one from the 6th, restarted on the 7th (1848542; 5 states,
  doubt 15%); the true states (carried with every shine: c5a92300 / d6573893 at frame 9467) are among them; T6 Power
  Bounce plans frame 9500 (5+ 74%, 6+ 47%) against the runner's press at 9520: in time if the runner waits for the beep.
- A lock from another seed finds nothing.

### Tests
`test_console_1108.js` (new, in `run_suite.sh`): the dodge frames, the merge, the recovery and its gate, no edge, the
coin search (both stretches, the wrong seed), the wider / faint Mario check and the kept "not seen" read on pictures made
in the test. `test_jr_plan.js`, `test_console_1107.js`: unchanged results. `test_jr_page.js` needs emulator renders: not run.

## B. The lock badge (the runner: "an obvious indication if the seed is locked or not ... near the input timing window")
`#lock-badge` sits in the strip's header row, between the countdown and Zoom. It is always present, with a fixed
184 x 54 px box (`.lockb`). A state change only recolours it and changes its text, so the strip never moves
(`test_strip_steady`, `test_strip_geometry`). The countdown's reserved width went from 5em to 4.6em so that the header row
still fits on one line at the main column's 880 px ("12.3 s" still fits). It has a large display font and solid colours
with light text (amber has dark text), using its own tokens (`--lock-ok/no/doubt`), which are brighter in dark mode. A
second line under the word says why. `lockBadgeState()` reads the existing state, in this order:
- **Final Bowser T1-T4 step** (FB14): green **LOCKED** while FB14 carries states; amber **DOUBTFUL** at `FB14.doubt` >= 50%;
  red **NOT LOCKED** without a lock.
- **Final Bowser T7 step** (FB2, the T6 Charge): green while FB2 holds hypotheses, else red.
- **The Charge-lock / walk tracker** (`zw`, on): red if dead (no state left: "seed lost"); amber when `zwDoubt()` >= 50%
  (the same doubt at which zwPlan stops beeping), or on Jr. Troopa when the states were rebuilt by the -4..+4 re-read and
  are not yet confirmed (`JRT.recon` and not `jrReconOk()`), or were found again from the coin and the heaviest has not yet
  matched 2 shines since the restart (`jrShineRecOk()`, new, badge only: the beeps keep zwPlan's rules); else green.
- **Jr. Troopa carry broken** (the Life Shroom revive) on a Jr. Troopa step: red.
- **The shine lock** (`st.lock` with a clock): green; a lost shine lock that is resyncing: red.
- Otherwise red ("no seed", "no Charge lock", "Charge not seen").
`JRT.shineRec` is now cleared when a new Charge locks. Nothing is logged for the badge.

## C. The route panel (the runner: "reset route at the top, directly below it the four fights, then everything else")
The right-hand panel now runs, from the top:
1. the heading;
2. ◀ ▶ **Restart route**;
3. the route list (one "Tn:" line per turn, the current step highlighted);
4. a **Details** `<details>` holding the Zero-wait route instructions, `chg-status`, `fb14-status`, `fb2-status`,
   `walk-counter`, `walk-last` and `carry-note`, in that order. It is closed by default and its open / closed state is
   remembered in localStorage (`tot-route-details`, try/catch).
The step hint line and the Duplighosts / Jr. Troopa route choices come after it. Everything was moved, nothing removed;
ids, texts and logging are unchanged.

## Tests
- `test_lock_badge.js` (new, in `run_suite.sh`) checks, 35 checks in all:
  - every badge state: fresh, shine lock, Charge lock, doubt 55%, dead, Jr. rebuilt, Jr. found again, tracker off, FB14
    without a lock / locked / doubt, FB2 without a lock / locked;
  - that neither the badge's box nor the strip's moves across them;
  - size, colours, and contrast of 4.5 or more;
  - the panel's order, Details' contents, and the open / closed state across reloads.
- `test_dup_plan` and `test_jr_plan` read `chg-status` by `textContent` (it is inside the closed Details now).
- Version checks moved to v81: test_dup_plan, test_jr_plan, test_console_1107, test_hw_hp, test_hw_v77.

# Time Out Timer v80: the Duplighosts goal, 3+ safe or all 4 (Nov 8)

**Console (log v79, 3427d390):** Charge lock 90cc08aa, q8, ~2.9 s after the rays; plan `dup3` (best) 3+ 0.88, all 4 0.21;
the press 0.38 frames early, inside the window: **3 of 4 copies**. The runner's press errors in Settings: -2.34, -2.98,
-1.77, -1.31, -0.81, +1.94, +0.40, -1.07 (rms 1.77, mean -0.99). The runner: *"If there is ever a 2 frame window for 4
transform it should probably try to lock onto that. But the 3 transform safety window is tempting as well."*

**Measured** (`scratchpad/v80/gen.js` + `an.js`, not committed: 2000 random Charge-locked seeds, q 0..47, the tracker's two
states lag 0 / 1 at 0.75 / 0.25 exactly as `test_dup_plan` starts them, Strategies on clock 150, lead 1.5 s, max extra
wait 1 s = 30 frames; truth "mix" = lag 0 75% / lag 1 25%, "lag 0" = test_dup_plan's truth; the plan uses the spread it
is scored with; "runner" = the page's `pressDist()` for rms 1.77, a normal over -4..+4):
- a **2+ frame all-4 window** is in reach on **36.0%** of seeds (lag-0 truth). Of those only **15.9%** have 3+ on both
  frames either side of the run (3.5% two frames either side): all-4 runs mostly sit in 2-copy surroundings, so aiming at
  one costs the 3+ safety around it.

| P(3+) / P(4), truth mix | 25/50/25 | runner rms 1.77 | runner's 8 presses as measured (bias -1) |
|---|---|---|---|
| 3+ first (v79 = lexicographic, tol 0.02) | 95.6 / 34.9 | 78.7 / 22.1 | 75.8 / 20.3 |
| lexicographic tol 0 | 95.6 / 34.9 | 79.0 / 20.1 | 75.6 / 18.8 |
| lexicographic tol 0.03 | 95.6 / 34.9 | 78.5 / 22.9 | 75.4 / 20.8 |
| lexicographic tol 0.05 | 95.6 / 34.9 | 77.6 / 24.7 | 74.3 / 21.7 |
| lexicographic tol 0.08 | 93.8 / 43.0 | 76.3 / 26.6 | 72.8 / 23.0 |
| lexicographic tol 0.15 | 92.8 / 44.5 | 73.1 / 30.2 | 69.2 / 25.5 |
| 4 if 2+ frame window (the runner's rule) | 91.4 / 44.8 | 73.5 / 29.1 | 70.0 / 25.6 |
| 4 first | 81.1 / 57.4 | 62.7 / 37.1 | 59.7 / 31.9 |

(Lag-0 truth: 97.1 / 36.1, 79.2 / 22.3 for 3+ first; 92.7 / 45.9, 74.0 / 29.4 for the 2+ rule; 82.7 / 60.5, 63.0 / 37.6
for 4 first. With 25/50/25 the claimed 3+ moves in steps of 0.0625, so every tolerance under that is the same plan; the
0.08 step "costs nothing" on lag-0 truth only because it gives up the lag-1 state.) The 2+ rule moves the target on 26% /
31% of plans; on those it gives 3+ 82.7 / 66.8% and all 4 76.0 / 48.5% against 98.7 / 83.6% and 37.8 / 26.0% for 3+ first
(25/50/25 / runner).

**Choice.** v79's rule already was lexicographic (the best 3+ frame, all 4 within 2 points). With the runner's spread each
step of tolerance trades 3+ for all 4 at about 1 : 4 up to 0.03 (vs v79), 1 : 2 to 0.05, 1 : 1.5 to 0.08; with the runner's real
presses (bias -1) beyond 0.03 it loses more 3+ than it gains all 4. 3 and 4 copies both end the fight on T2, so **the
default tolerance is 0.03** (at most 3 points of claimed 3+ per plan; on average -0.2 / +0.8 points).

**Settings → Advanced → Duplighosts goal** (`s-dupgoal`, `dupGoal()`, `DUP_TOL` in `zwChoose`; Duplighosts only, the
Jr. Troopa Power Bounce 5+ / 6+ keeps 0.02):
- **4 when it's free** (default): the lexicographic rule, tolerance 0.03.
- **3+ safe**: v79 (tolerance 0.02).
- **4 if 2+ frame window**: the best frame of a 2+ frame all-4 run that most states agree on, if one is in reach and its
  3+ chance clears "beep only from"; else 3+ safe.
The strip, the headline and the Charge panel show the beeped frame's 3+ and all-4 chances as before (no new line); the
plan log's `mix.goal` says which goal chose it. Doubt, no edge (on the target's 3+), the HP fallback, the re-score
("Seed changed") and the blind texts are unchanged.

**Tests.** `test_dup_plan.js` section 6: the setting (default, three options, the plan follows it); on the 40 fixture
cases and 300 random seeds with 25/50/25 and the runner's spread: "4 when it's free" never gives up more than 3 claimed
points of 3+ nor any all 4 against 3+ safe; "4 if 2+" moves only onto a 2+ run; on the random seeds 3+ safe >= free
(within 1 point) >= 2+ for 3+, and 2+ > free >= safe for all 4 (300 seeds: 81.1 / 22.6, 80.8 / 23.3, 75.2 / 29.9 with the
runner's spread). Version checks moved to v80 (test_dup_plan, test_jr_plan, test_console_1107, test_hw_hp, test_hw_v77).
Not verified on console: whether the runner's presses tighten when aimed at a 2-frame window.

# Time Out Timer v79: the Close Call lever removed; Mario's HP kept in the Hallway model (Nov 8)

**Removed at the runner's request.** v78's beeped Lakilester Spiny Flip throw on Hallway Bowser T1 (to make Bowser's Close
Call land at 3 HP) is gone: the Close Call must be 100% or nothing, and one timed throw cannot promise that (v78's model gave
72%). Removed: the throw beep and its plan, the aim popup as target screen "A", the optional throw route step, the throw's
status line and strip text, `TURNS.hw_throw`, the `hwcc` profile, `hw3_popupcap.py`, `test_hw_cc_plan.js`,
`test_hw_cc_page.js`. The Hallway T1 route step is v77's again: one "T1:" line, Spiny Flip impact frames 138..170 open.
The runner has since confirmed that Mario is **above 5 HP** on Hallway T1 on the route, so normally there is no roll.

**Kept: the HP-aware model** (`pmrng_core.js` `bowserT1(..., danger)`, `test_hw_cc_model.js` 7/7 against the emulator; the
impact is now given as `hw_spiny imp`). At 5 HP or less every Bowser T1 attack rolls Close Call (rand_int(100) at
0x80277518) at AI + 54 / 70 / 55; a miss draws nothing more to T2's menu; a hit kills Mario. `charge_live/hwcc_live.js` is
now only this model's page side:
- **The route's states are v77's.** The tracker's states (`zw.parts`) are split exactly as v77 split them, and Time Out on T2
  is planned from them exactly as v77 did (`test_hw_v77.js`: v77 built from git with test hooks only, the same games through
  both pages, every plan identical at 10 HP).
- **The roll is a fallback**, carried beside them (`zw.shadow`: same lock, impact frames, confirm shifts; guard irrelevant;
  the states whose roll hits are dropped, since Mario alive on T2 means the miss). It is weighed by the same coin but never
  enters the strip, the doubt or the merges.
- **Mario's HP** (status bar tens place in T1, `jrTens`; the units are not read, so 5 HP or less is never known for sure):
  - a "1" = 10 HP: no fallback at all.
  - not read, or mixed reads: the route's HP (above 5) is assumed; the roll states at prior odds 0.1.
  - blank = 1-9 HP: the route's 6-9 (no roll) or 5 or less off the route (roll): prior odds 0.3.
  - a "1" on a steady bar in Bowser's turn (before a revive could show) drops the fallback.
- **No confident beep on a guessed HP.** While the roll states hold under 5% of the weight the v77 plan stands. From 5% the
  beeped frame must work under both (`zwedge`), else "no edge"; from 50% (the coin fits the roll better than the route) it is
  no edge whatever the frame.
- **Life Shroom**: a "1" on the bar after the last possible roll or hit (confirm + 360) = Mario died and was revived; the
  tracker stops and Time Out says no edge (as v78).

Tests: `test_hw_hp.js` (the read, both hypotheses carried, no hit kept, no beep that fails under one hypothesis while both
carry weight, "no edge" on disagreement, the late 10 HP read, the revive), `test_hw_v77.js` (v79 = v77 at 10 HP; HP not read:
v77's plan or, rarely, no edge for the HP), `test_hw_carry.js` now fails when a case does not plan. Step / route tests are
v77's again; version checks moved to v79. Not verified on console: the tens read in the Hallway.

# Time Out Timer v78: Hallway T1 at 3 HP, the Spiny Flip throw beeped for Close Call (Nov 8)

The runner comes into the Hallway at **3 HP**. Every attack of Bowser's first turn then rolls Close Call first
(`rand_int(100) < 30`, caller 0x80277518, `1A5830.c`: only under 6 HP), and a hit kills Mario (Bowser does 5+ damage).
So the attempt goes on only on a Close Call. v78 adds a beep that makes the Close Call happen, using the T1 Charge lock.

## 1. The model at 3 HP (emulator, `bot1/_hw3log.py`; `fixtures/hw3_logs.json`; `test_hw_cc_model.js`)
- 17 runs from `boss_2302_route_menu.st`, with Mario's HP written to 3 and chosen seeds (both DIAGNOSTIC RAM writes),
  random menu delays, and the Spiny Flip thrown with A on a chosen frame. In 7 runs the Spiny hit Bowser (the route). In the
  other 10 the reticle was off Bowser: there is no impact, and Bowser's AI comes at throw + 72. Those runs are off the
  route and are only listed.
- **Nothing else changes at 3 HP.** From the Charge confirm to the roll, every frame matches the 10-HP model: the Charge,
  the aim sparkle, and the impact's 8 x rand(359). There are no Danger idle draws.
- **The throw is the impact.** `lakilester.c` SpinyFlipActionCommand: A ends the aim; otherwise the 80-frame timer does.
  The impact comes at throw + 24 (Wait 3 + JumpPartTo 20), and Bowser's AI (RandInt 80 / 60) at throw + 68.
- **The roll** comes at AI + 54 (Body Slam), + 70 (Claw Swipe) or + 55 (Fire Breath). The guard comes after the roll and
  changes nothing.
  - Lucky: the attack misses, and nothing more is drawn up to T2's menu. Measured on Claw Swipe x1 and Fire Breath x2.
    Body Slam's miss branch has no random call in the script.
  - Hit: Mario dies (Game Over in this state, or a Life Shroom revive). The revive is not modelled.
- Core (`pmrng_core.js`): `bowserT1(..., danger)` schedules the roll (`S.ccAt`, then `S.cc = {f, v, lucky}`; on a hit,
  `S.ccHit` and `S.unknown`). New turn `hw_throw` (impact + 24, AI + 44 after it). `hw_spiny` without `imp` is now the aim
  sparkle alone. `test_hw_cc_model.js`: **7 / 7 route runs match on every frame.** That covers 3 Lucky runs (to T2's menu)
  and 4 hits (to the roll), with each roll value equal to the game's. From one state, throws at +55..+114 give 15 / 60
  Lucky in scattered runs of 1-3 frames, so the throw frame decides the roll.

## 2. Q1, the lever: the throw (A), not the Spiny Flip menu confirm
- With the throw unknown, the roll moves with the impact frame: 33 frames held, 136 thrown with A. Any confirm frame
  would then give about the blind 30%.
- The runner presses the throw, and the page can read it: Lakilester's aim popup ("stick で … をねらおう!") vanishes on
  the throw's own frame. On Glide64 it vanishes 2 frames before the target menus' name box does after their confirm
  (`HWCC_VAN` 0). It is a static banner from confirm + ~4 until the throw: target screen **A**, its box on the right half
  of the text (the stick icon at its left is animated).
- A new route step after the Spiny Flip: "Throw (A) on the beep → Close Call" (cat A, prof `hwcc`, turn `hw_throw`,
  optional). It shares the one "T1:" route line with the Spiny Flip step, like Final Bowser T1.

**The page** (`charge_live/hwcc_live.js`):
- **At the Spiny Flip confirm** the tracker's particles take the aim sparkle and wait (`hold`) before the earliest A-throw
  impact (confirm + 58).
- **On the aim popup**, `hwccPlan` simulates the roll of the 64 heaviest states for every throw frame. It uses the
  window confirm + 55..+114, the lead and the max extra wait. +55: the reticle needs ~12-15 frames to reach Bowser from the
  aim's start, which is confirm + 39 at the earliest. +114: the timer ends at + 119 at the earliest. It then picks with
  `zwChoose` (press spread, doubt, blind 30 / 101) and beeps.
- **The popup closing is the throw**, read to +-2 frames (`HWCC_SHIFTS`). The impact and Bowser's turn go in at that
  frame. The guard is not split at 3 HP.
- **When nothing is beeped**, the page says no edge or play it blind ("throw whenever you like, Close Call about 30%").
  This covers no lock, doubt of 50% or more, a lock too late for the window, and a plan under `zwedge`.
  - **10 HP:** the status bar's tens place shows a "1" (`jrTens`, read on the T1 menu). There is no roll, so the 10-HP
    model is used and nothing is beeped. A blank tens place, or no HP read, means Danger (the route's 3 HP).
  - **A throw seen before the lock** goes in when the lock lands (`hwccAfterLock`).
  - **No throw read** (the popup not saved, or missed): the step is left when the status bar comes back in Bowser's turn,
    or on Time Out's screen. The impact frames stay open (`CHG_IMPS` from + 60), as before.

## 3. Q2, the odds
**Model with the exact lock** (`test_hw_cc_plan.js`, built page, 60 games). The games use console lag 0 / 1, the confirm
read with `CHG_SHIFTS` and the throw read +-2. The plan uses lead 1.5 s, max extra wait 1 s and presses 25/50/25 over
-1/0/+1, as in the Jr. Troopa and Final Bowser plans.

| Measure | Close Call |
|---|---|
| Blind | 30.1% |
| Beeped, claimed by the page | 76.3% |
| Beeped, actual (model) | **72.1%** |

- 43 of 45 Danger games beeped. The other 2 showed no edge.
- Offline (`pmrng_core` only, the true state x confirm shifts), a 31-frame window: 79% with 25/50/25 presses, 55% with the
  runner's measured spread (rms 2.3 frames, `pressDist`).
- A 60-frame window: 87% / 61%.

## 4. Q3, timing
- On the 14 console clips, the Spiny Flip confirm comes 3.30-3.52 s after the rays.
- The throw window then runs from confirm + 55 (≈ 5.2 s after the rays) to + 114 (≈ 7.2 s).
- With the 1.5 s lead:
  - a lock up to ≈ 4.75 s after the rays keeps the whole 1 s window;
  - a lock up to ≈ 6.2 s still leaves part of it;
  - a later lock gets "too late for the beeps".
- Measured locks: Hallway locks in v77 come about 3-4 s after the rays, and the v72-era clip runs locked 4.2-6.3 s after.
  So most attempts fit.
- If the lock is late, the runner can wait on Lakilester's menu until "Locked". A throw on the beep costs at most the max
  extra wait plus ~0.3 s over the runner's own throw (on the clip, ~confirm + 45-50).

## 5. Q4, Time Out on T2
- A Close Call changes the draws (the roll itself, then nothing more drawn), so the tracker models the miss branch:
  - The states whose roll hits are dropped as they roll (`zwStep` returns 'hit').
  - Once all have rolled, the background is weighed once by a blind Close Call (`zw.ccPend`), so the survivors do not
    look doubtful.
  - The throw read also removes the impact frames that v77 kept open.
- **Death watch.** After the throw, a "1" in the tens place on a steady bar for 6 frames means a Life Shroom revive at
  10 HP. The tracker stops, and Time Out says no edge.
- `test_hw_cc_plan.js`. The T2 menu's coin is watched for 1.5 s from roll + 135 (its shines tapped), then Time Out's
  screen. Each case runs the same game through the v77 tracker as well (the route switched off at the confirm: the old
  impact split, no Close Call draw in the model):

| Case | v78 | v77 tracker |
|---|---|---|
| Miss path, 3 HP, 30 games | **80.0% actual (81.2% claimed)**, planned every time | 60.0% (its model lacks the roll's draw) |
| 10 HP, 15 games | 58.3% actual (68.4% claimed) | 53.3% |

Blind Time Out is 31%. So Time Out reliability does not drop: at 3 HP v77 was planning on the wrong draw count.

## 6. Q5, other effects of 3 HP
None before the roll: the 7 runs match from the Charge on, including the Danger animation. The guard does not matter on
either branch at 3 HP.

## Tests
- `test_hw_cc_model.js` (emulator logs, 7 / 7).
- `test_hw_cc_plan.js` (the odds and the Time Out tables above, including Time Out on the Close Call miss path).
- `test_hw_cc_page.js` (route glue):
  - the one T1 line, the throw step, the plan inside the window, and the popup closing read as the throw;
  - only Close Call states after the roll;
  - the Life Shroom death watch, the popup-never-seen fallback, 10 HP, and no lock.
- Updated for the throw step: `test_hw_steps.js`, `test_turn_backout.js`, `charge_live/test_route_replay.js` (Time Out's
  step by `prof === 'timeout'`).
- Version checks moved to v78: `test_dup_plan`, `test_jr_plan`, `test_console_1107`.

## Not verified on console
- The aim popup's vanish delay on the capture chain (emulator 0 frames; the read is carried +-2).
- The popup as a target screen, while the stick icon animates beside the box.
- The runner reaching Bowser by confirm + 55, and holding the reticle on him until the beep. A throw with the reticle off
  Bowser is not the route: no impact, and the AI at + 72.
- The HP tens read in the Hallway at 3 HP and after a revive.
- A Body Slam Close Call: no draws in the script, but not observed.
- Whether the runner carries a Life Shroom here. Without one, a hit is Game Over.

# Time Out Timer v77: every Charge read kept, compact; the re-read goes on while there is time (Nov 8)

## 1. Every read kept (`charge_reads.js`)
v76 kept a Charge's pictures only on a no-lock (the last 2, 640x480 JPEG q0.92 of the placed frames, ~2.9 MB in the log
each: log 54e25740) and the re-reads were not kept at all. v77 keeps **every read the page searched** (lock, no-lock,
and every re-read of the same pictures), one record per read, made when the read ends:
- the capture pictures from the ring before the trigger to the end of the rays: each picture's time (from the trigger
  picture), brightness and new-game-frame flag; the trigger (picture, frame, level, menu level, the frame cuts), the
  bar hide, the menu coin stretch, the arena reading and the profile, the route step;
- every placement tried: its game frame -> picture table, shift / bans / forced skip, time after the rays, the search
  time, best seed / q / score / ratio and the stage-1 bests; the result (lock or not, seed, q kept) and `info` as logged;
- the FB2 T6 narrowed search's candidate seeds when it ran (base64 uint32).

**Compact.** Stored pictures: only those a placement can use (the new game frames from the trigger on, and those that
can be frames -2..2 by time for any trigger frame 3-5), each the 640x480 game raster cropped to the battle viewport plus
the ridge filter's reach (raster x 22..617, y 38..441: every ray sample of `chgMaps` and Mario's patch), greyscale WebP
quality 0.1 (JPEG 0.85 where the browser cannot write WebP). The new-frame flags are stored, so the placement replays as
it ran whatever the compression did. Measured on the frame-fed 15-15-06 Hallway read, all from one lossless copy:

| form | KB per read | replayed lock (seed q, score, ratio) |
|---|---|---|
| lossless PNG 640x480 | 13062 | cf5894f0 q19, 5843, 3.81x (= live) |
| WebP q 0.8 / 0.6 / 0.4 (crop) | 972 / 711 / 584 | 5815 / 5858 / 5802 |
| **WebP q 0.1 (crop): v77** | **370** | **cf5894f0 q19, 5621, 3.90x** |
| WebP q 0.05 / 0 | 328 / 207 | 5526 / 4673 |
| 320x240 (2x2 mean) WebP q 0.95 / 0.5 | 916 / 316 | 4854 / 4786 (-17% at any quality) |
| VP9 video (WebCodecs) q 40 / 30 | 270 / 469 | 5660 / 5769 |

Half resolution costs a sixth of the score at any quality; video coding gains little (the capture noise, not the
static background, is what costs). The 54e25740 capture: 2862 KB -> 345 KB (45 pictures); its no-lock replays to the
same outcome (best 2a508e80 1602 1.11x as logged live 1590; compact 2a508e80 1454 1.06x). A no-lock's best is at the
noise level: any change to the pictures can move it (WebP q 0.6 moved it to another seed), so the outcome is what is
compared there.

**Where.** This session's last 20 reads in memory, in Download session log (`chargeCaptures`; the button's tooltip says
how many and the size, ~0.35 MB each, ~7 MB at 20). Every read also goes to IndexedDB (database `tot-charge-reads`,
stores `reads` + `meta`; all calls in try/catch), rolling: the last 50 reads, at most 100 MB, so a refresh or a crash
keeps them. Settings > Advanced: **Download saved Charge reads** (one JSON, `chargeCaptures` as in a session log) and
**Clear saved Charge reads** (two clicks; clears the store and the session's list), with the count and size shown.
Nothing is sent anywhere. The encoding runs after the read ends (a picture per task) so it never delays the lock.

**Replay.** `chgReplay(cap, opts)` (page, `window.__tot.chgReplay`) decodes the pictures, rebuilds the capture and runs
the page's own placement, search and re-reads (no clock unless `opts.clock`); v76 captures replay with their placed
frames fixed (`chgCapFromV1` converts one). `tools/capture_u8.py` reads both forms (v2: the placement of a chosen
attempt) for the offline harnesses.

## 2. The re-read: until a lock or until the beep lead would be missed
v76 gave up after 2-4 re-reads / 6-9 s (`CHG_ALTS`, `altMs`). v77 has no count (40 at most): another placement is
searched while it would end (as long as the last search took) before `chgLockBy` = `CHG_PRESS` - the beep lead
(`earliestPress`: lead, or the beeps' span + margin). `CHG_PRESS`, ms after the rays, the latest press the lock serves:
Hallway 11800 + lead + max extra wait (Time Out's target screen shows 11.8-12.6 s after the rays on every clip), so a
lock up to 12.8 s after the rays at the defaults (v76 stopped starting re-reads at 9 s); Duplighosts 9000, Jr. Troopa
12000, Final Bowser T1-T4 15000 (the v76 limits plus a search and the default lead): 7.5 / 10.5 / 13.5 s. The
placements, each new (one already searched is skipped at no cost): the profile's shift alternatives (Final Bowser
T1-T4), the last placement's skips banned, a skip forced at frames 13, 9, 17, 21, 11, 15, 7, 19, 23, 25, 5, 27-35, then
every picture one frame earlier / later. Each runs in a task of its own (the search in workers as before). Logged:
`chargeRetry` (alt, shift / bans / forced, at ms after the rays, lockByMs), `chargeNoLock` per attempt,
`chargeRetryStop` (why: time or no other placement), `chargeReadKept` (kb, pictures, attempts). FB2 T6 (the full
search) still has no re-read.

## Tests
`test_capture_replay.js` (in `run_suite.sh`): A. the 54e25740 capture replays as logged, and compact (345 KB) to the same
outcome; B. the 15-15-06 clip fed frame by frame locks cf5894f0 live, the read is kept (compact 370 KB, lossless 13 MB),
both replay to the same lock and q, it is in IndexedDB and still there after a reload (and replays from there), the
log button's tooltip says it; C. the read replayed with its first placement forced wrong no-locks, the re-read locks
cf5894f0; with beeps no lock could meet, it stops after the first ("time"); Clear empties the store.

# Time Out Timer v76: the first console session of the Charge-lock routes, analysed (Nov 7)

Data: the runner's v73 OBS file, 2026-11-07, S-Video -> GV-USB2 -> OBS 1280x720 60 fps; 4 Duplighost clips, 2 Jr. Troopa
clips (one fight), 2 Hallway clips, 1 Final Bowser clip, and the session logs. Frames were read off the clips in /dev/shm
(no video committed); the numbers are in `../fixtures/console_1107.json`, the checks in `../test_console_1107.js`
(in `run_suite.sh`). **The recordings have no input display** (the OBS recording does not carry it), so no A press is
seen directly; confirm frames come from the picture and from the copies / outcomes run through the emulator-checked models.

## 1. Duplighosts: the locks were right, the presses really were early
| clip | lock (q) | aimed (clock) | press read | copies seen | model at the frame read (q) |
|---|---|---|---|---|---|
| 11-24-29 | 55ee0a3f (5, 6) | 197 | -2.34 | F F C C (2) | F F C C at the frame read (q 5): **failed, 2 frames early** |
| 11-29-59 | b72e7914 (8-10) | 178 | -1.77 | C C C F (3) | C C C F at the frame read (q 8) or +1 (q 9) |
| 11-30-55 | 46f90976 (1, 2) | 193 | -1.31 | C C C C (4) | C C C C at the frame read (q 1) or +1 (q 2) |
| 11-31-51 | f0045c35 (18) | 192 | -0.81 | C C C F (3) | C C C F one frame after the frame read |
Every outcome is the model's within one frame of the frame the page read: the locks (seed and first coin) were right.
3 of 4 attempts succeeded (3+ copies); the page said "works: false" for two of them (one frame off its read).
**The Strategies box offset is 3 frames on console too**: every clip shows one highlighted frame (the box redrawn, the
help text gone), then the box gone on the next game frame, as the emulator does on confirm + 2 / + 3 (glide64 run here);
the page's screenClosed is that frame in all four. The residual (true frame minus the frame read) is +0.3, -0.2 / +0.8,
+0.3 / +1.3 and +0.8: the Charge clock's own placement (the burst places it to about a frame; the Jr. Troopa T5 lock in
the same session is off the other way, -0.9, on two independent presses). No change to VAN.S / dup3 vanish: shifting it
would mis-read Jr. Troopa's T5 Do Nothing (same screen). The presses on Bombette's screen averaged about -1.5 frames
(Hallway about 0): the runner's, on this screen.

## 2. Route and plan fixes
- A Duplighost Charge on a Jr. Troopa step (a retry after Do Nothing moved the route on) now moves the route back to the
  Duplighosts (`chgArenaProf`); Jr. Troopa's arena on console reads B - R -1.5 .. -2.8 low, never the Duplighost rule (> +2).
- On the Charge-lock route the Duplighosts are planned only from their Charge tracker: a walk coin lock (t=579423, three
  plans and a beeped press) no longer plans Do Nothing.
- No new plan once the runner may have pressed: an expired plan is not replaced while the bar is hidden since it was made
  (Jr. Troopa T3: a jrcc_bomb plan with new beeps went out 272 ms after the confirm's bar hide, before the hide was counted).
- Final Bowser T1-T4: a Charge burst moves the route (T1's Charge step -> Cloud Nine; a later burst on a lever step, 8 s+
  after that turn's, -> the next Charge's turn; a burst on T3 -> T4), and the reader arms again after each lock. The clip:
  the route sat on T1's Charge step for the whole fight (the Mario target screen was never saved), the T1 lock came
  5.4 s after the rays (after Cloud Nine), and T2's Charge was never read (reader still 'locked'): no plan at all.
- The fb1 shift retries start on the side of the frame cut the trigger level is near (+15.8 under the 4/5 cut 16.5 is
  tried as frame 5 first: the console lock was the -1 shift, on the 2nd retry).
- The page's version string was stale (v74 / v75 logs said "v73"): one VERSION, shown in the header.
- Layout: the status panel is below the strip and the countdown always takes its space, so nothing above the strip changes
  height (desktop and 390 px checked); the route list shows one "N. Tn: actions" line per turn (labels in the tooltip).

## 3. Jr. Troopa (clips 11-33-12 + 11-34-33, log t=881-978 s)
T1 Charge (retry 1), T2 Bomb + Whacka (the route's T2; Whacka's Bump healed 25), T3 Charge + Bomb: Jr. Troopa hit, death,
Life Shroom (as logged). T4 is between the clips. T5 Do Nothing: Lucky. T6 Power Bounce: 6 bounces (fight over).
- T3: the plan (from the T1 carry, 50%) aimed at about frame 214 from the T3 Charge; the bar hide puts the press 0.7
  frames before the aimed one. The T3 lock (fefafd47, 1.8 s before the beep) gives no Close Call at 214 / 215 and Lucky at
  213: the press landed on 214 (death), as planned. The late plan (918758) came after the press and changed nothing; it
  is now held (section 2).
- T5 / T6 from the T5 lock: Lucky needs 302 or 304 (read 302.9), 6 bounces needs 486 or 488 (read 486.9): both agree on
  a clock about 1 frame off, the outcomes fit.
- The route list steps (2->3 Whacka, 3->4 T3 Bomb, 4->5 T4 Syrup, 5->6 Do Nothing, 6->7 Power Bounce) match the turns.

## 5. Final Bowser logs 1794070564756 and 1794071163309 (v74/v75 builds; their "page" said v73: fixed)
- 11:55 clip: T1 Charge read on the 2nd retry (shift -1, 5.4 s after the rays, after Cloud Nine); Cloud Nine pressed
  with no plan; Bowser's fire breath hit (death, Life Shroom); T2 Charge burst never read (route stuck on T1's Charge step,
  reader 'locked'). Fixed by the burst-driven steps and the re-arm (section 2).
- 1794071163309 attempt A (t 2546-2620 s): **no lock in that attempt.** The runner was off-route (Life Shroom on T1, no
  block on T2, Life Shroom on T3) and no Charge was read: the reader was still 'locked' from the 11:55 attempt, whose T1
  states (5 minutes old) the page still carried, so the coin ruled out all of them at T2 (fb14AllOut) and the page said
  no edge, doubt 1, to the end. Now: the reader re-arms after each lock, a Charge 120 s+ after the last one starts a new
  attempt (fb14Reset), and when every state is ruled out the page says the carried seed is gone because the turn did not
  fit the route and drops the carry, so the next Charge locks afresh. The T6 Charge (fb2, chargeEarly) did not lock: not
  investigated.
- Attempt B (t 2801-2842 s): the replan storm. fb14Tick re-scored a plan over press offsets -1..+1 only while fb14Plan
  used the runner's pressDist() (-4..+4, sd ~1.5): every re-score read ~0.6 x the plan's chance and replanned the same frame
  every 250 ms (37 plans; the runner still confirmed at -0.5). Now the tick uses the plan's press spread and states sample,
  and a replan that lands on the same frame keeps the scheduled beeps. The Hallway / Jr. Troopa / Duplighost re-score
  (zwPlanChance) already used the full spread and the same state list. In attempt B the step was also one ahead of the
  fight (set by hand to the Cloud Nine step before the T1 Charge), so T2's plan was for Cloud Nine's press: the
  burst-driven steps make the hand setting unnecessary.
- The page is renamed "Paper Mario (Any% No ACE) (RNG Manipulation)" (title, header, tag line; the OBS file saves as
  pm-rng-manipulation.html, the log as pm-rng-log-*.json; build paths unchanged).

## 4. Not settled
- Charge read retries: Duplighosts 4/6 first try, Jr. Troopa 0/3, Hallway 1/2, Final Bowser 0/1. No link to the raw
  picture count (73-100) or the trigger level (all within the frame-3 band but Final Bowser); the retries are skip-ban
  placements (dup / jr) and the shift (fb1). Needs the session's chargeCaptures (the log keeps none) to replay.
- An input display in the recording would measure the A-to-screen delays directly.

# Time Out Timer v75: Final Bowser T1-T4 carry and the T6 narrowed lock, fixed and run end to end (Nov 7)

The two known problems of v74, reproduced first on the end-to-end renders (`fb2_route/fb14_e2e.py`, seed 1234abcd from
T1 and 5eed0fb2 from T4; Glide64 -> `t6_capsim.py` -> the page, **fed in real time: a picture more than 25 ms late is
dropped**, 3 workers on this 4-core machine), then fixed and run again.

## 1. The T1 -> T2 carry
**Reproduced.** The T1 lock found the true seed and first coin, but none of the states held the true aura pattern. Three
causes, measured with the emulator's own seed on every frame (`truth.json` of the run):
- **The burst's level puts the trigger picture a frame off.** Over this arena frame 2 read +6.5 above the menu (the curve
  says 3.4), so the trigger (6.1) was taken as frame 3: every picture a frame late. The seed still locked (7101 at
  2.7x) while the aura fit bent to absorb the frame, and the clock ran a frame off.
- **One Charge's rays do not pin the pattern.** With the frames right, the true pattern scores 7316 against the best
  fit's 7354 (0.5% below; one frame's respawn noise is ~200), outside v74's 0.2% and outside every split `fb1alts` gave.
- **The T2 Charge's confirm is placed to +-1 frame** (1155 for the true 1156), and the T2 Charge's pictures were dropped
  while thousands of states were tripled at its trigger (24 of 48 frames: no lock).
**Fixed:**
- the first retries of a no-lock place every picture one frame earlier / later (`shiftAlts`), and after a lock the
  placements one frame either side are scored with the locked seed (`fb14Refine`; the better one is kept with its trigger
  time). End-to-end T1: the shift retry locked the true seed at 7358 / 2.85x.
- the fits are kept within 0.8% and weighed by their score (exp((score - best) / 0.4% of best)) and by a binomial prior on
  the counts, the top 1200 fit x split combinations.
- **the pattern from several Charges** (`fb14Joint`, kernel `fb1cscore`): at T2 (and T4) every candidate pattern (the
  carried states', the new fits' splits at M - 1 / M / M + 1, and patterns one or two moved counts from those) is scored
  on the earlier Charge's rays and this one's together; the frame offset of this Charge that fits best fixes the clock.
  End-to-end T2 (replayed feed with the emulator's truth): **the true pattern is the joint best** (17 and 49 points below
  each Charge's own best fit), and the new states hold it with the true seed.
- inputs seen before a slow lock (T2's Do Nothing confirm, T3's Jelly) are replayed onto the fresh states; the Charge's
  creations are added to the carried states after the rays are captured, not at the trigger; at most 8000 states.
**After:** on the same T1 -> T3 feed T3 is now planned (Do Nothing +2237, 97%, doubt 1%) where v74 played it blind
(every state ruled out by the coin). **Still open:** T1 itself (one Charge) and the stretch to T2's lock run on the T1 fits
without the true pattern; in the full end-to-end run the T2 beep (claimed 62%) was a hit, which ends the route (Peach's
heal is not modelled), so T3-T6 of that run were not usable. T2's carry check (exact match of the carried states) still
finds no match; the joint pattern makes the fresh T2 states right instead.

## 2. T4 -> T6 -> T7 end to end
**Reproduced:** v74's T4 feed died (debug dumps of 20000 states per lock). Removed: the test now asks the page only for
the states that hold a given true seed. From T4 (`START=4`, seed 5eed0fb2): T4 locked (a077ab8e, 2.3x, 3.4 s after the
rays), its beep made the wave come and miss (and +-1 too); the Peach Beam was read; at T6 the narrowed search **had the
true seed among its 883 candidates but did not lock**, and the full search did not either.
**Causes and fixes:**
- the narrowed candidates were ranked by the stage-2 upper bound alone (any lightning, any insertion count): now by their
  initial rays first, as the full search ranks its stage-1 bests;
- the narrowed candidates are runs of consecutive seeds, so the runner-up was the true seed's neighbour (same B rays and
  respawns): the ratio is now taken against the best candidate off the best one's stream (+-48 steps);
- the FB2 profile reused a raster when two pictures had the same coarse brightness; two game frames in a row did, the
  second became a copy of the first and a skipped frame: now only right after a fresh grab;
- one-frame placement retries for the narrowed search (a second each).
**After** (the same T6 feed, real time): **the narrowed search locks the true seed (25a60913) 1.5-1.6 s after the rays**
(search 1.1 s, 3-6 states instead of hundreds), at 3, 4 and 5 workers alike. That is still past the popup window here:
the plan's first frame came out as +138 (the window closes at +136, with 3 beeps 0.3 s apart ahead of the press), so no
popup beep; K was read from the popup (137, closed by itself). **T7:** in the run with the popup pressed on K = 100 the
page read the popup as 137 ("to the end"), so the T7 states were wrong and the T7 plan said no edge (doubt 100%, no
beeps; pressed blind: 4 bounces). The popup reading at that point is not fixed.

## 3. Lock times (this 4-core machine, real-time feed, the page's own load ~2-3)
| workers | T1 (aura) lock after the rays | one search (stage 1) | T6 narrowed lock after the rays |
|---|---|---|---|
| 3 | 5.3 s no lock, 9.2 s on the shift retry | 3.7-5.0 s (2.2-3.6) | 1.58 s |
| 4 | 4.7 s | 4.2 s (2.9) | 1.47 s |
| 5 | 5.5 s | 5.0 s (3.3) | 1.47 s |
5 workers on 4 cores is oversubscribed here; on the runner's 6-core PC (5 workers if it has 6 logical cores, 11 with 12
logical) stage 1 should split further: ~4 CPU-s / workers, so ~1-1.5 s a search on free cores (projection). The T6
narrowed lock barely depends on the worker count (884 candidates).

## Tests
`test_fb14_model.js` (32 / 32 logs exact) and `test_fb14_plan.js` (exact-lock odds unchanged) in `run_suite.sh`; the
end-to-end runs as above.

# Time Out Timer v74: Final Bowser phase 2, T1 -> T4 manipulated from the T1 Charge (Nov 6)

The route (the runner's): T1 Super Charge, Cloud Nine; T2 Super Charge; T3 Jammin' Jelly; T4 Super Charge (block the
wave, Lakilester may take it); T5 Peach Beam at Danger; T6 Super Charge (Close Call); T7 Power Bounce x7. Lakilester
does nothing on T2-T4 (Strategies -> なにもしない). New: `fb14_live.js`, the Charge profile `fb1` (`charge_live.js`),
`kernel.c` (fb1score / fb1struct / fb1end), the route steps, `fb2_route/t14_log.py`, `t14model.py`, `t14_fixture.py`,
`t5_steps.py`, `fb14_e2e.py`; tests `test_fb14_model.js`, `test_fb14_plan.js` (both in `run_suite.sh`) and the
frame-fed `test_fb14_page.js` (emulator renders, not in the suite).

## 1. The model (emulator, `fb2_route/t14model.py`; the page's port `fb14_live.js` fbStep)
From a seed in Mario's menu every gRandSeed draw of a turn is fixed by the inputs (`t14_log.py`, 64 logs: T1-T4 x 16,
8 seeds, different menu waits, popup presses at 80 or none, partner confirm delays 0-36):
- per frame: bolts; script draws (the Charge rays' two creations on Mario's confirm M + 13 / + 16; the Jelly's sparkles
  10 x (359, 10, 10) on M + 118; Cloud Nine's puffs RandInt(40), RandInt(30) on P + 200 .. 209; Bowser's AI on P + 13
  after Do Nothing, P + 332 after Cloud Nine; the dodge test on AI + 52 / 62 / 55 by attack, + 72 for the wave); the
  coin; **Bowser's star aura** (c[f mod 20] rand_int(359): 16 per 20 frames, the pattern fixed for the fight); the rays'
  respawns (the aura's effect slot is before the rays': RAM gEffectInstances, T1 / T2 / T4); the wave's particles; the step;
- the popup A only moves the partner menu (K + 17); the AI's Body Slam / Claw are off after the same attack the turn
  before; T4: RandInt(100) < 75, else RandInt(110) < 20 -> the Draining Shockwave (15 of 16 logs);
- the dodge (Cloud Nine) is the test < 50; after a miss nothing else draws to the next menu, the wave included (its
  draws are a fixed schedule, the same in all 6 wave-miss logs). After a hit Mario's HP drops and Peach's wish heals him
  (other effects, not modelled: the route has failed there).
**Python model vs emulator: 64 / 64 logs exact on every frame to the test, and on every frame of the log after a miss.
Page model vs emulator (`test_fb14_model.js`, 32 of the logs in `fixtures/fb14_logs.json`): 32 / 32 exact over 18421
frames, every attack and test value equal.**

## 2. The lock: the Charge rays with the aura (`fb1` profile, `kernel.c`)
The aura's draws come between the rays' respawns on every frame, so the Hallway / T6 stage 2 does not fit (the old FB2
profile on the console clip 14-47-09 with the aura: no lock). Stage 1 is unchanged (each effect's creation draws are
contiguous), with both effects (A alone ranked the true seed below 65536 on the T1 render: Lakilester and the stars
cover part of its rays); the joint stage takes B's base draw 24..38 steps after A's (the aura's draws on frames 0-2).
Stage 2, `fb1score`: all draws are single LCG steps, so the score is a sum of g_v[n][k_n] over frames, k_n = the extra
draws before frame n's respawns; the best monotone path (0..6 extra draws a frame) over every v. A candidate a few
steps along the best one's stream shares B's rays and every respawn and scores all but A's initial rays: it is the same
seed, not the runner-up (T1 render: true 5853, one step off 4645).
Then `fb1struct` fits the structure of the best: per lightning pattern x first coin q x second coin, the aura pattern by
dynamic programming over the 20 residues (frames j, j+20, j+40 share c_j; P_19 = 16). Every fit within 0.2% of the best
is a hypothesis; each, with every lightning phase pair behind its pattern and console lag 0 / 1, is a tracker state.
| render (capture simulation) | lock | score, ratio | fits within 0.2% |
|---|---|---|---|
| T1, 1234abcd (r1, native, clean maps) | true | 7274 vs 2968, 2.45x | 35 |
| T1 (rt1, page, live) | true | 4605-5680, 2.25-2.41x | 73-343 |
| T2, 9e3779b9 (rt2, native) | true | 7908, 2.77x | 1605 |
| T2 (rt2, page, live) | true | 5877-5907, 2.29-2.86x | 261-1680 |
The rays do not tell the aura's split between neighbouring frames, the first coin's frame and the lightning apart where
no ray respawns (rt2: the true fit among 1605; at 0.2%, the true structured score 7907.9 against a best of 7908.0). So
the page also walks every fit back through Mario's menu before the Charge (`fbBackShines`: the coin's 24 / 48 rule with
the fit's aura and bolts, as chgQBack does on the Hallway) and weighs it with that menu's shines before keeping at most
16000 states: on rt2 the menu's one shine (frame -32) puts the true coin frame on top (16 of the top 400 states, all
the others one error behind).

## 3. The tracker and the levers (`fb14_live.js`)
The states are carried with the v72 weights (zwLR constants; match window -2 .. +4.5 frames; the background's share is
the doubt: 50%+ = no beeps). The clock: logic frame 0 = T1's Mario confirm, from the burst (re-anchored at every later
Charge). The inputs the page reads: Mario's Charge from the burst (T2 / T4: M - 1 / M / M + 1, the burst places it to
about a frame), the Jelly from the bar hiding (first picture without it = M + 2; +-1), the partner's confirm from its
screen closing (Cloud Nine's target, the マリオ name box: P + 1; Lakilester's Strategies panel: P + 2; read to +-2 frames,
weights 10/25/40/20/5%). The lever is the partner's confirm: the runner waits on that screen; the page plans the frame
with the shared machinery (zwChoose with the share of states for which a confirm there makes Bowser miss; window type,
beeps, beep / visual offsets, lead, max extra wait), re-scores it 4 times a second and stops the beeps when the coin
rules it out. T4's goal is the wave and the miss (the wave must come on T4: on T5/T6 there is no Cloud Nine).
Each later Charge (T2, T4) is locked again; the carried states that drew those very rays (same seed after A's base draw
and the same state at the rays' end) are kept, else the fresh fit replaces them; a fresh fit keeps only the aura
patterns the carried states still hold. With no lock: "play it blind" (Cloud Nine / Do Nothing whenever you like:
Bowser misses about 50% a turn, 39% on T4; all four about 5%).

**Odds the page shows**: 60-97% on the T1 plans of the renders (a mixture of hundreds to thousands of states), 75-99.8%
on T2's; no edge / play it blind when the coin rules the states out. **Odds the page claims and gets with an exact lock** (`test_fb14_plan.js`: the true state and its lag-1 twin, the
page's own plan, presses 25/50/25 over -1/0/+1, 60 random games): T1 94.8% claimed / 98.3% model, T2 96.3 / 98.3,
T3 95.6 / 96.6, T4 90.3 / 87.5; **all four 81.7%** (the study's 87% assumed 0.39 / frame on T4 with 1 s windows; blind ~5%).
With the real T1 fits (hundreds to thousands of states) the T1 plan is a mixture: the page showed 60-87% on the
renders before the partner menu's coin had pruned them (section 5).

## 4. T5 -> T6: the carried seed narrows the T6 Charge's search
The Peach Beam is not modelled, but from its confirm to the T6 Charge's rays frame 0 the game draws a nearly fixed
number of random numbers beyond the frames (`fb2_route/t5_steps.py`, 120 emulator runs, 40 seeds x 3 text policies):
Close Call 8654-8764, Bowser's hit 9116-9351 (+ 8776 with Mario at 3 HP in an end-to-end run). The page takes the
carried states at the Peach Beam confirm (the bar hiding after T4's confirm + 5 s), and at the T6 Charge searches only
the seeds frames + 8540 .. 9420 steps after them (bases on the same stream merged): about 900 candidates per base,
straight into the FB2 stage 2 (`chgSearch` opts.cands; no stage 1 over 2^32). If that does not lock, the full search
runs as before. The FB2 profile does not arm during T4's Bowser turn and the beam (they flash the arena).

## 5. End to end, and lock times
**Lock times** (`test_fb14_page.js` on the end-to-end T1 render, fed in real time; Settings > Charge CPUs; 4-core
machine shared with the page's own thread and another agent's tests, load 1.7-2.6, so pessimistic):
| workers | one search (stage 1 / joint / stage 2 / fit) | lock after the rays |
|---|---|---|
| 1 | 4.4-5.2 s (3.2-4.1 / 0.2 / 0.6 / 0.3-0.4) | 15.4 s (2 placement retries before the lock) |
| 2 | 3.4-3.8 s (2.5-2.9 / 0.3 / 0.3-0.4 / 0.3) | 11.3 s (2 retries) |
| 3 (the default here: hardwareConcurrency - 1) | 3.3 s (2.4 / 0.3 / 0.3 / 0.3) | 3.7 s |
| 4 | 3.6 s (2.6 / 0.3 / 0.3 / 0.4) | 3.9 s |
Stage 1 is ~4 CPU-s of WebAssembly and splits over the workers; on this machine it stops gaining after 2-3 (the cores
are shared). With 7+ free cores a search should take ~1-1.5 s. The T1 lever is the Cloud Nine confirm, which the runner
can hold: the cost of a slow lock is waiting on that screen, not a missed window. The worker count follows
navigator.hardwareConcurrency - 1 (1..16) unless Settings fixes it.
**T6, narrowed by the carry:** about 900 candidates per carried base go to the FB2 stage 2: 0.37 CPU-s for their upper
bounds and 0.03 s for the full scoring of the best few (native, one thread; the WebAssembly is ~1.5x that, split over the
workers), instead of the 2^32 stage 1 (~1.4 CPU-s) whose late start made the v68-v72 T6 lock land 1.6-2.6 s after the
rays on 3 workers. **Not measured end to end** (below).

**End to end** (`fb2_route/fb14_e2e.py`, seed 1234abcd, Glide64 -> `t6_capsim.py` -> the page, pictures delivered late
rather than dropped: LATEMS 2000; 3 workers; the beeped frames pressed in the emulator):
- T1: the lock is the true seed (c49d0092, 7101 at 2.7x), but only on the third placement (the burst over this arena
  varies run to run: lightning, the stars; the first placements put a skipped frame at 12-17). The plan came after the
  test's 400-frame wait, so T1 was pressed blind (Bowser missed; -1 and +1 would have been hit).
- **The carry from T1 is not right yet.** The fit of the T1 rays left the true seed and first coin among the states, but
  not the true aura pattern: '...1021010201310...' against the fits' '...0040 / 0131 / 0311...' on residues whose
  frames do have respawns, so a misplaced frame in the rays (above) bends the aura fit itself. The alternative splits
  (`fb1alts`) do not contain it either. With a wrong aura every carried state drifts on some frames: the T2 Charge's
  check against them found no match in the earlier runs, and in this one the T3 menu's coin ruled out every state
  ("fb14AllOut"; T3 pressed blind, Bowser missed).
- T2: the T1-carried plan beeped clock frame +1169, claiming 99.8%; pressed in the emulator: Bowser missed (-1 also,
  +1 hit). T2's own Charge was not read in that run (the T1 search was still running when the step changed; fixed since:
  the reader is armed again once it finishes, not re-run).
- T4 -> T6: the T4 feed's headless page died (the debug dumps of 20000 states per lock); T5 / T6 were not reached in any
  run of this session, so **the narrowed T6 lock has not run end to end**. Its window is from 120 emulator runs.
- Found and fixed on the way: the end-to-end harness dropped one frame at every savestate load (the page's clock then
  ran a frame early after each confirm); T2 / T4's Charge on the clock is +-1 (carried as -1 / 0 / +1); the coin from
  before a lock is kept (in page time); the FB2 reader is re-armed after T4 and after the Peach Beam; the joint stage no
  longer sorts ~260k items on the page's thread (it stalled the capture for ~1 s).

## Suite
`run_suite.sh` on the rebased v74 build (after Jr. Troopa's v73): every test rc 0, the torch maze rc 0, both log replays
lock as before (1379.7 s on 83ebd9e1, 655.7 s on 52467bd0). Run in two parts (the first runner was stopped by a
session time limit after test_route_replay; the rest rerun with ONLY=). Another agent's tests ran at the same time.

## Not verified on console
Everything here is emulator (Glide64) and the capture simulation: the aura profile's burst curve (one T1 render), the
screens' vanish frames (Glide64: the name box P + 1, the Strategies panel P + 2; the page's VAN from other fights' console
clips says 2 / 3), the bar hide after the Jelly / Peach Beam (M + 2), the coin flash delay with the aura up, console lag
frames during Cloud Nine / the wave / the beam (the tracker carries lag 0 / 1 after the rays only; a console lag frame
elsewhere moves its frames by one), the T5 step window on console, whether the runner's text presses in the beam turn
stay inside it, and the A presses during Cloud Nine's message (speech blips; the route says not to).

# Time Out Timer v73: the Jr. Troopa Charge-lock route (Nov 6)

The endgame route now plays Jr. Troopa with the page (route panel: *Jr. Troopa route*, Charge lock by default; the old
shine carry of v72 stays as the other choice, and the tests of that machinery select it). The study is
`../jr_charge/README.md`; the code is `jr_live.js`.

**The route.** T1: Mario's Super Charge first (its rays lock the seed), Bomb. T2: Bomb; Whacka. T3: Charge; **Bomb on the
beep** (Close Call). T4: Bomb; **Maple Syrup on the beep** (Close Call). T5: Charge; **Do Nothing on the beep** (Close
Call). T6: **Power Bounce on the beep** (6+ bounces; Bomb if 5). The run goes Duplighosts → Jr. Troopa → Hallway → Final
Bowser with no manual step: the page moves the route by itself.

**What the page does.**
- Profile **jr** (`CHG_PROF.jr`, steps with `chg: 'jr'`): the Hallway camera table (bit-identical in this arena), the
  Hallway capture Mario patch, the study's burst curve `CHG_BRIGHT_JR`, the Hallway trigger, placement, retries and q
  check. The first jr Charge whose capture shows Mario starts the fight (T1); its lock starts the zero-wait tracker
  (`jrLock` → `jrStartFrom`, fight `jr`).
- **Turn tracking** (`jrFrame`, `JR_SEQ`): every confirm on this route but Do Nothing hides the status bar 3 (Mario) or 4
  (Bomb) frames after the A; the page counts the hides after a menu (bar up 0.3 s+, gaps under 8 frames are flickers) in
  route order, each an input to the tracker with its frame -2..+1 (as the Spiny Flip's: a dropped picture only ever reads
  late; the coin settles them). Do Nothing is read from Bombette's Strategies screen closing (save that screen once: on
  this route the bar stays up through Do Nothing and Jr. Troopa's turn). The Charge bursts (T3, T5) anchor the count; a
  burst where the count does not expect one resyncs it and ends the carry.
- **The levers**: on each lever's target screen `zwPlan` plans and beeps with the Hallway's machinery (window types,
  beeps, offsets, the v72 weighting and doubt, the beeps stopped on a bad plan): T3 Bomb (`jrcc_bomb`), T4 Syrup
  (`jrcc_syrup`), T5 Do Nothing (`jrcc_nothing`), T6 Power Bounce (`jrpb5`: the best 5+ chance and, within 2 points of
  it, the best 6+, as the Duplighosts' 3+ / 4). The headline, the strip line and the Charge panel show Close Call or
  5+ / 6+, the shown chance mixed with blind by the doubt (`ZW_BLIND` has the Jr. levers; the top band's blind is the
  top profile's, not always the Duplighosts' all-4).
- **Deaths**: the status bar is up through Jr. Troopa's turn (emulator: back ~134 frames after the Bomb, up through the hit,
  the death and the revive), so the page reads Mario's HP: the tens place is blank at 2 HP and shows the "1" of 10 after
  a Life Shroom revive (`jrTens`). 10 HP after a Close Call = a hit: the carry ends (the revive's 933-939 RNG steps are not
  modelled), the next turn says "No roll this turn" (at 10 HP: `jr_syrup_hit` / `jr_nothing_hit` go in once the next
  Charge locks) and that Charge locks again. No 10 HP by the next confirm = a dodge: the states whose roll hit are dropped
  and the background is weighed by a blind dodge (0.30). (The next menu comes 246 / 230 / 93 frames after the Bomb /
  Syrup / Do Nothing confirm on a dodge, 359 later on a death, in every emulator run.)
- **Later Charges** (T3, T5): their locks are checked against the carry (the carried states simulated to the Charge's frame
  0, -2..+2; the seed is the evidence, the first coin frame the carry's, since the rays barely tell late coins apart).
  Agreed: the page goes on from the new lock (its frame 0 is exact; the carry's Charge confirm is only known to -2..+1)
  with the carry's first coin, and a running plan is moved onto the new clock. Not agreed: it starts again from the new
  lock and the confirms since its Charge. No carry (no T1 lock, or a death): the Charge's own lock starts it.
- **No lock**: "play it blind" with the blind odds (Close Call 30%; Power Bounce 5+ 67.5%, 6+ 32%) in the headline, the
  strip and the Charge panel.
- **Arena**: `chgArena` says `jr` for this arena (floor luma 55-75, top B - R 8..17, floor B - R -7..-0.8; tested after
  the other three). Over every 6th frame of the 28 console clips of the other fights and walks it never fires; on the two
  console clips of this arena it does. On a Jr. step a Hallway picture is the Hallway, a Final Bowser one at a real hide
  that fight. The Jr. arena does not move the route from another fight's step (the castle corridors walked after the
  fight are grey stone too); the page only logs it.
- On the Jr. steps the old shine search does not run (it only took CPU from the Charge search); the walk tracker does
  not start during the fight (a death's long text looked like the walk's gap).
- Core: `pmrng_core.js` TURNS `jr_bomb_t1` (the T1 Bomb with Jr. Troopa's hit at 10 HP), `jr_syrup_hit`, `jr_nothing_hit`.

## Checks
**The page's core against the emulator** (`../jr_charge/jc_check_core.js`, the dc_check.py way; 24 new `jc_turns.py` runs:
14 from T1, 4 from T3, 4 from T5 blind, 2 planned): from each Charge confirm's seed and first coin and the confirm frames
alone, **64 of 64 segments match every frame (68,343 frames)**, including the T1 Bomb with Jr. Troopa's hit (15), Whacka
(15), the 10-HP Syrup after a T3 death (9, from the T4 Bomb's seed) and Do Nothing at 10 HP after a T4 death (4); every
Close Call and Power Bounce outcome the page's profiles predict from the state at the confirm: **110 of 110** (81 Close
Calls, 29 Power Bounces).

**Model vs page** (`../test_jr_plan.js`, in `run_suite.sh`; 40 cases from `../jr_charge/jc_fixture.py`; the page's plan with
lead 1.5 s, 1 s max extra wait, best chance, scored with presses 25/50/25 over -1/0/+1). In every mode the true state is
among the page's states and its outcome equals the model's on every frame of each 190-frame window (7600 / 7600 per
lever). Real chance of the planned frame (the page's own claim in brackets):

| Mode | T3 Bomb: Close Call | T4 Syrup: Close Call | T5 Do Nothing: Close Call | T6 Power Bounce: 5+, 6+ |
|---|---|---|---|---|
| carry | 78.1% (65.5%) | 75.6% (67.1%) | 75.0% (63.7%) | 5+ 98.8%, 6+ 68.8% (93.3% / 60.3%) |
| coin | 77.5% (72.5%) | 83.1% (83.4%) | 79.4% (74.3%) | 5+ 98.1%, 6+ 82.5% (99.6% / 84.0%) |
| own | 85.0% (82.8%) | 83.1% (78.4%) | 86.9% (84.2%) | 5+ 98.1%, 6+ 76.3% (98.3% / 74.2%) |
| lock | 83.1% (81.7%) | 82.5% (77.8%) | 86.9% (84.0%) | 5+ 98.1%, 6+ 76.3% (98.3% / 73.2%) |

(carry: the T1 lock carried through every turn with no coin seen; coin: the same with the menus' coin; own: each later
Charge's own lock; lock: the carry with the T3 / T5 locks landing on it, 80 of 80 agreeing; blind: Close Call 30%, 5+
67.5%, 6+ 32.2%.) Also tested: a wrong T3 lock does not agree and the page starts again from it; the right seed with a
wrong kept q agrees and keeps the carry's q; a death stops the tracker and the next turn says no roll; after a T4 death
the T5 lock plans T6 through Do Nothing at 10 HP; no lock: play it blind with the blind odds; the arena on console clips.

**Frame-fed end to end** (`../test_jr_page.js` + `../jr_charge/jc_e2e_page.py`, seed 0badf00d): Glide64 renders of the
whole fight (`jc_render.py`) through the capture simulation (`jc_capsim.py`), fed to the page in real time; the page saves
the target screens, reads the Charges, counts the confirms and plans on each target screen by itself; its first beeped
frame is then pressed in the emulator, and the frames next to it. This machine was loaded (another agent's renders):
470-2500 of 3500-6800 pictures dropped per feed, more than a live session.

| Lever | run 2 (before the later-lock handover): plan, emulator -1 / 0 / +1 | run 3: tracker, plan, emulator -1 / 0 / +1 |
|---|---|---|
| T3 Bomb | T1 carry, 94.6%: dodge / **dodge** / dodge | T3 lock (agreed with the carry), 90.2%: dodge / **dodge** / dodge |
| T4 Syrup | T1 carry, 94.5%: dodge / **dodge** / dodge | T3 lock, 93.7%: dodge / **dodge** / dodge |
| T5 Do Nothing | T1 carry, 67.5%: dodge / **hit** / hit | T5 lock (the carry did not fit), 73.1%: hit / **dodge** / dodge |
| T6 Power Bounce | the page read 10 HP 466 frames after the T5 confirm: carry ended, no beeps (blind) | seed lost (doubt 96%): no beeps (blind) |

Every Charge lock in these runs was the true seed (T1 6e878514, T3 b582731b, T5 0cbf505c, checked against the emulator
log), every confirm was counted in order (bars and the Strategies screen), the dodges were read as dodges and the death
as a death. The misses: under the drops each confirm read 2 frames late (hence the -2..+1 shifts now) and the simulated
capture shows the coin flash ~3 frames late (v72 section 3), so in run 3 the carry lost its state before T5; the T5 lock
then kept q 31-42 when the true first coin was 44, so T6 had no right state and said so. The cross-check now takes the
seed alone and the carry's q: not re-run end to end (a run takes ~1 h here).

**Console**: two short clips of this arena exist (`8526dcdd` 2026-11-02 14:16:56, a T1 Super Charge with Bombette, 30 fps;
`c5537165` 14:24:35, with Goombario). Fed to the page on the Jr. T1 step (each picture twice, as a 60 fps capture): clip 1
locks d260c382 in both runs (5568 at 3.39x and 6079 at 3.76x, after one placement retry; Mario NCC 0.94), clip 2
df7d78b1 (6196, 3.69x, first try, 2.8 s after the rays; NCC 0.92). True locks on the Hallway clips score 2900-8300 at
2.1-5.4x, no-locks 750-1500 at 1.0-1.2x. Neither seed can be checked by later rolls: neither clip goes on with this route
(clip 2's next turn is Goombario's, which the page does not model; its one shine afterwards fit no state: DOUBTFUL, no
beeps). The HP tens place reads 0.47 at 10 HP on clip 1 (0 with the bar hidden; the death read needs 0.12).

## Suite
`run_suite.sh` (with `test_jr_plan.js` added): every test rc 0 and both log replays lock as before (1379.7 s on 83ebd9e1,
655.7 s on 52467bd0); the torch maze rc 0. In the first pass under load `test_strip_geometry` failed once (as in v72) and
`test_switch` needed the old Jr. route (fixed); both passed when rerun (a container restart cut the first pass short: the
tests from `test_beeps_window` on, the torch maze and the replays ran in a second pass). The old shine-carry tests
(`test_carry_page`, `test_hud_confirm`, `test_carry_guard`, `test_early_press`, `test_switch`) select the old Jr. route.
Not in the suite (they need renders or uploads): `test_jr_page.js`, `jr_charge/jc_check_core.js`.

## Not verified on console
The Close Calls and the bounces themselves (no console turn after T1 exists), the bar-hide delays in this fight (emulator
3 / 4 frames, as the HUD comment had them), Do Nothing read from the Strategies screen, the HP read at 2 HP and after a
revive, the coin-flash timing in this fight, the burst curve beyond these two clips, the whole fight's timing in a live
browser. Recordings that would: 4-6 attempts of the whole fight from the T1 menu (bar up), capture chain and input
display as for the Hallway clips, at least one with a Close Call hit (the Life Shroom) and one with every Close Call
dodged, ideally with the page's session log.

# Time Out Timer v72: reliability (Nov 6)

What changed, why, and the before/after numbers. Tests: `charge_live/test_zw_tolerant.js` (node, in `run_suite.sh`),
`test_beeps_stop.js` (in `run_suite.sh`), `test_zw_wait.js`, `test_dup_plan.js`, the frame-fed `test_charge_feed.js` on
the 14 Hallway clips and `test_dup_page.js` on three Duplighost renders (not in the suite: video / renders in /dev/shm).

## 1. The tracker weighs its states instead of dropping them on one missed or false shine
**Before (v71):** a state was dropped on any predicted shine the coin did not show while steady, and on any seen shine it
did not have. One missed shine (a busy browser, the v70 T2 run of 20-54-59) lost the true seed.

**Now** (`zwStep`, `zwUpdate`, `zwDoubt` in page_template.html): every state carries a weight = prior x the likelihood
ratio of what the coin did, against a background "the coin is unrelated to every tracked state" (a random coin):
a seen shine it has x(1 - pMiss) / (W (rho + lambda)) (~20; W = the match window, -1.5 .. +tapLate frames), a missed shine
x pMiss, a seen shine it does not have x lambda / (rho + lambda) (~0.02); the background is weighed by exp(-rho) per frame
of steady coin (rho = 0.3 / 31.2, a random coin's shine draws per frame). A state is dropped only when it is 10^4 times
less likely than the best one, or has more than 3 errors. The background keeps the prior mass that the lock or the model
is wrong (5% at the lock, 3% more at the Spiny Flip confirm); its posterior share is the **doubt**:
- the chance shown and used for the edge is (1 - doubt) x the states' chance + doubt x blind (Time Out 31%, Duplighosts 3+ 47% / 4 13%);
- doubt 50%+: no beeps; the sidebar says "Charge lock: DOUBTFUL", the strip "Lock doubtful";
- the sidebar shows the fit ("fit 98%", and how many shines the best state did not fit).

**The detector's rates**, measured (rule-of-three upper bounds used):
- the runner's logs: every shine-locked stretch with a clean coin model (seeds c4d16d21, 489 s; 9e314ac1, 66 s): 161
  predicted shines, **0 missed**; 556 s of steady coin, **0 false** (`tools/detector_rates.py`: the detections incl. rejected ones vs the
  seed's coin; two other locked stretches, 7f1e2578 and 52467bd0, leave the plain coin model after their lock (a carried turn / the walk) and are left out: the script's totals include them);
- the 14 clips, frame-fed (v72 T1 runs): the best state at Time Out matches all 31 shines seen after the lock (0 missed,
  0 false; 15-30-15 excluded, see 2); the v70 T2 run of 20-54-59: 1 missed of 5 (frames dropped);
- pMiss = 0.02 (3 / ~190 shines), lambda = 1.8e-4 per frame of steady coin (3 / 16,700 frames).

**Before / after** (`test_zw_tolerant.js`, the 14 clips' coin timelines as the page read them, `charge_live/clip_events.json`;
the lock 0.3 s after the rays and 1 s after the Spiny Flip confirm):

| | v71 | v72 |
|---|---|---|
| no error: states / Time Out share at the real confirm | e.g. 20-53-09 4 / 0.916, 15-20-15 2 / 0.737 | 4 / 0.916, 3 / 0.737 (every clip within 0.015 of v71) |
| one shine after the lock removed (33 shines x 2 lock times) | **seed lost in 34 of 66** | **0 of 66** (all the clean run's states kept, at least 28% of the weight; 15-30-15: doubtful, see 2) |
| one false shine in a quiet visible stretch (4 x 2) | lost in 2 of 8 | kept in 8 of 8; doubt 50%+ (no beep) in 2 (15-18-30) |
| 20-54-59 (the v70 miss): each of its 5 shines removed | lost in 5 of 5 | 0 of 5, share 0.98-1.0 |

**Honesty** (same test, simulated: 120 random games through the same tracker, the Spiny Flip impact / guard / confirm read
error / console lag drawn, the detector missing 2%, false shines at lambda, flashes read -1 .. +3 late; 1 game in 12 with a
wrong lock; 39 skipped where Bowser's attack was still drawing at the screen): v72 beeped 78 of 81, shown 69.4% against
72.1% in the game; mean outcome with a blind press when no beep: v71 69.4%, v72 70.6%. On the 7 wrong locks both versions
beep on states that fit the T2 coin by chance (v71 4, shown 69% / game 38%; v72 5, 75% / 55%): with ~10^4 hypotheses and
2-3 shines, chance fits are common; the background's 5% prior is what the shown chance assumes.
`test_zw_wait.js` (v69's seed loss while waiting) passes: the state survives 25 s of replans, 3 beeps each.

## 2. Clip 15-30-15: the seed dies 6 s after the turn-2 shines
Reproduced (v71, node and frame-fed): the states left after the two T2 shines (clock 304, 376) are **Claw Swipe** states
(Bowser's AI on clock 234); they predict a shine at 472/473, which the clip does not show, and die at 477-481.
**The clip shows a Body Slam** (Bowser jumps on Mario; HP 10 -> 5, "Nice"), with the Spiny Flip's hit picture at
5.76 s after the trigger, i.e. Bowser's AI on clock ~219-221. So the states that fit the two T2 shines were a chance
fit, and the true state had already been dropped. Under the model **no** state with a Body Slam with its AI on clock
205-235 fits the coin with fewer than 2 errors, for any q (0..47), the Spiny Flip confirm read anywhere from 8 frames
early to 3 late, guard or not, or extra draws (1-12) in the Body Slam. Ruled out in the emulator: the Spiny Flip's aim
sparkle ending at an early A throw (`_spk_throw.py`, throw at +56: the sparkle still redraws until +118, impact +80,
AI +124, as modelled). **Not found**: the true state leaves the model between the rays and Bowser's AI (an unmodelled
draw or a wrong q/seed); it needs an emulator replay of this clip's inputs, which the clip does not give exactly.
v72 on it: the states' chance at the real confirm is 5% (No edge) with doubt 12%; with one T2 shine missed doubt rises to 76% (no beeps).

## 3. Duplighosts 1234abcd: the true q not among the candidates
Reproduced with a new render (seed 1234abcd, Charge confirm 25 frames after the target screen opens: bfdda85d at the rays,
true q 42): v71 kept q 35-41 (0.5% / 6 at most; 42 not offered), the menu check fit none ("kept all").
**Now:** q within 2% of the best, up to 10 (v71: 0.5%, 6), and the menu check (`chgQBack`) is a likelihood with the
tracker's constants, not a filter, on the console frame time, with a -1.5 .. +4 frame window. v72 on the same render:
q 38-47 from the rays, the menu weights 39/42/45/46 0.25 each (true 42 kept), 6 states at Strategies, plan +264: 3+ 99.98%,
4 31%; emulator at +263/+264/+265: 4 / 3 / 3 copies (the page's top state: 4 3 3). The other two renders (D = 25):
9e3779b9 (fc590fa8, q 18): q 18, plan +252 3+ 75%, emulator 3/3/2 (page 3 3 2); 5eed0071 (2dfcc393, q 18): the rays
put q 17 best (15-18 within 2%), the menu gives 18 0.997: plan +279 3+ 100%, emulator 3/3/3.
**The 2.5-3 frame late flash**: measured on the raw Glide64 renders, the coin's main flash (white pixels in the coin
box) is on render frames draw +6 and +7, and the burst on render frame 3 reads +7.4 / 13.1 / 19.1 above the menu, the
console curve's 7.2 / 12.5 / 19.4: the burst sits where the console puts it, the coin flash ~2 frames later. On console
(20-54-59, its 5 shines) the flash is a single 2-frame burst with no early part, read at draw + 4.8 on the burst clock
(v70: offsets -0.3 .. +0.4). So the late flash is the emulator's rendering of the HUD coin (the same display list on the
console shows it earlier), a **simulation artifact**, not a model error; the page tolerates both: the menu check and the
Duplighost tracker take flashes up to 4 frames late (tapLate 4; the Hallway's stays 3.5).
`test_dup_page.js` now sets Settings > Console frame time to 33.367 (the renders' rate; `CRATE`), as does `test_fb2_page.js`.

## 4. Final Bowser on the console's frame time
`fb2_live.js` used 33.367 ms frames for the popup frame, the press times and the T7 plan: on a real N64 (33.427) the
picture 500 frames on read as frame 516.9 (true 516) and the press for +516 came 0.9 frame early. It now uses the measured
console frame time (`consoleRate`, default 33.427), fixed per fight at the trigger (`FB2.rate`): 516.00 and 0.00
(`test_zw_tolerant.js` section 4; with the setting at 33.367 the old numbers come back). The FB2 coin check is weighed as
in 1 (`fb2Prune`), and its T7 chance counts the background's share as no 7.

## 5. Silent wrong beeps
- **Beeps after the seed was lost.** v71 kept a running plan's beeps going after "Seed lost" (the strip said "showing old
  prediction" while it beeped) and after a late "Seed changed". Now, whenever the coin changes the states' weights, the
  planned frame is scored again (`zwPlanChance`): still good, keep; not good and the beeps can move, replan; else stop
  the beeps and say so ("Beeps stopped" / "Seed lost – beeps stopped"). `test_beeps_stop.js`: shines the tracked state
  does not have, read before the press: v71 kept beeping in 3 of 3, v72 stopped them 0.5-0.9 s before the press in 3 of
  3; a control with the state's own shines keeps its plan.
- The q filter (3) and the hard drop (1) could leave only wrong states that looked certain; both are weights now, and the
  doubt sends the shown chance back to blind when the coin fits badly.
- The plan log carries the states' chance, the doubt and the shown chance (`mix.pStates`, `mix.doubt`, `mix.p`).

## Frame-fed (v72, `test_charge_feed.js`, real time)
| Clip | Lock (seed, score, ratio) | q kept | States at Time Out | At confirm -1/0/+1 | v71 same day: q / states / at confirm |
|---|---|---|---|---|---|
| 15-14-09 | b400fca5 (6171, 3.54) | 3/4/5/6/7/8/9 | 22 | 0.22 / 0.32 / 0.16 | 3/4/5/6/7 / 31 / 0.22 / 0.31 / 0.15 |
| 15-15-06 | cf5894f0 (5374, 3.47) | 19 | 23 | 0 / 0 / 0 | 19 / 20 / 0 / 0 / 0 |
| 15-16-08 | 6d3b7b2b (5992, 4.48) | 30/31/32/33/34/41/42/43/44/45 | 238 | 0.34 / 0.33 / 0.1 | 40/41/42/44/45/46 / 39 / 0.3 / 0.12 / 0.51 |
| 15-17-02 | b3fb9c3b (5810, 2.4) | 18 | 39 | 0.89 / 0 / 0.86 | 18 / 14 / 0.23 / 0.63 / 0.85 |
| 15-18-30 | 2d5dd210 (6688, 4.02) | 34/36/37/41/42/43/44/45/46/47 | 282 | 0.23 / 0.06 / 0.05 | 40/41/42/45/46/47 / 36 / 0.1 / 0.02 / 0.04 |
| 15-19-21 | ea113ee3 (6338, 4.17) | 18/19 | 330 | 0.44 / 0.3 / 0.39 | 19 / 155 / 0.46 / 0.1 / 0.33 |
| 15-20-15 | 306686e9 (5893, 4.32) | 16 | 3 | 0.74 / 0.26 / 0 | 16 / 2 / 0.74 / 0.26 / 0 |
| 15-18-39 | dedb3e53 (7989, 3.89) | 5/6/7/8/9 | 1613 | 0.47 / 0.35 / 0.16 | 6/7/8 / 509 / 0.62 / 0.26 / 0.05 |
| 15-19-56 | 517b7c30 (5956, 2.77) | 4 | 3 | 0.7 / 1 / 0.3 | 4 / 2 / 0.8 / 1 / 0.2 |
| 15-22-53 | d066fdbd (5842, 3.07) | 4/6/8/9/10/11/12/13/14/15 | 7 | 0.02 / 0 / 0.02 | 4/6/11/12/14/15 / 3 / 0 / 0 / 0 |
| 15-25-30 | 180f546b (5715, 4) | 11 | 4 | 0 / 0 / 0 | 11 / 2 / 0 / 0 / 0 |
| 15-30-15 | ce0959dc (5917, 3.59) | 16 | 10 | 0.19 / 0.03 / 0 | 16 / 0 / dead at [480] |
| 20-53-09 | 7dc894b3 (5985, 3.65) | 12/13/14 | 6 | 0.89 / 0.65 / 0.59 | 13 / 4 / 1 / 0.85 / 0.83 |
| 20-54-59 | b59bef18 (6592, 4.07) | 15/16/17 | - | (no Time Out in the clip) | 15 / None / (no Time Out in the clip) |

All 14 lock their known seeds from T1 (one no-lock first on 15-18-39 and 15-19-21 in some runs, then the retry). From T2 the
runner's 7 clips lock the same seeds and set T1 (one T2 run of 15-25-30 said "Charge not seen: no Mario" (NCC 0.15) with 74
pictures dropped; two reruns locked it; the capture side is unchanged in v72). From the FB2 step both new clips take the
Hallway profile and lock; the FB2 clip itself stays no-lock (the aura). 20-54-59 with its target screen saved and a shine
search running (BUSY): 4 plans in the 8 s wait (96/88/69/100%), the seed kept. BAN0 (a forced wrong placement): the retry
locks b59bef18. The share at the real confirm moves between runs with the dropped pictures (as in v70/v71); the known
outcomes: 20-53-09 and 15-19-56 work (v72 T2: 0.92 and 1.0 at the confirm), 15-17-02 fails (0). More q kept means more
states (15-18-39: 1613 at Time Out, v71 509); the plan reads at most 64 of them.
Duplighost renders (`test_dup_page.js`, Settings console frame time 33.367 = the renders): 1234abcd q 35-45 from the rays,
menu weights 39/42/45 1/3 each, plan +264 (3+ 99.98%, 4 31%); 9e3779b9 +252 (75%); 5eed0071 q 17/18 (0.003/0.997), +279 (100%):
the same plans the emulator checked above.

## Route note
The route panel's note no longer asks for 60 s of coin on the walk after Jr. Troopa or for B held through the text: the
Hallway T1 Charge locks the seed by itself, and the T1/T2 menus' coin only confirms it. On the Charge-lock Duplighost
route: Charge first, then keep the C-up bar up in Bombette's menu (its shines decide between the possible first coin frames).

## Suite
`run_suite.sh` (with `charge_live/test_zw_tolerant.js` and `test_beeps_stop.js` added): every test rc 0 and both log replays
lock as before (1379.7 s on 83ebd9e1, 655.7 s on 52467bd0), except `test_strip_geometry.js` once in the second full run
(the now-line 0.075 frames off at the cue under load); it passed in the first full run (stopped at a 30 min limit after test_strip_geometry) and in 3 of 3 runs alone.
`charge_live/test_session_plans.js` reproduces the v68 log's plans, so it now uses the tracker as it was until v71
(git 2d69af1; `TRACKER=disk` for v72's).

**Still open:** 15-30-15's cause (2); the wrong-lock case (a chance fit of the T2 coin still beeps; only more shines
or a read of Bowser's attack from the picture would tell); pMiss and lambda are upper bounds from few events; the
Duplighost coin-flash timing on console (no console Duplighost Charge clip); test_fb2_page.js not rerun (its renders are gone).

# Time Out Timer v71: the Duplighost Charge-lock route (Nov 6)

The Duplighosts can now be played with the **Charge lock** as an alternative to the RTA turn (route panel: *Duplighosts
route*, RTA by default). The study is `../dup_charge/README.md` (14b2938).

**The route (Charge lock).** T1: Mario's Super Charge first (no Z), Bombette Do Nothing on the beep; aim 3+ copies, 4 ideal.
T2: Power Bomb, then Jump x2 on the one that did not transform (3 and 4 copies both end the fight with Ultra Boots).

**What the page does.**
- Profile **dup** (`CHG_PROF.dup`, step key `chg: 'dup'`): the Hallway's camera table (bit-identical in this room), the
  Hallway capture Mario patch (NCC 0.90 on this room's render), the study's suggested burst curve `CHG_BRIGHT_DUP`
  (unverified on console), the Hallway's trigger (a real bar hide, 250-1000 ms), placement, retries (up to 6 s after the
  rays) and q check. The lock starts the zero-wait tracker (seed x q x console lag 0/1), with no Spiny Flip events.
- **Arena**: the floor band's B - R (purple floor +5..+20 here, the Hallway's bushes -25..-50, Final Bowser's lit floor
  luma > 95), tested first. Over every 6th frame of 4 Hallway clips and the FB2 clip it never says Duplighosts (0 / 1610);
  on the console clip of the Duplighost fight (aad978a3, Surge route) it does on 167 / 252. A Hallway picture on the
  Duplighost step is a Hallway retry; the Duplighost room on a Hallway / Final Bowser step moves the route to the
  Duplighost step (Charge-lock route only).
- **Plan** on Bombette's Strategies screen (saved screen S): `zwChoose` with profile dup3 (3+ copies): on best chance the
  frame with the best 3+ chance and, within 2 points of it, the best all-4 chance; the window types (green / yellow / red),
  the beeps (default 3), beep and visual offsets are the Hallway's. The headline, the strip line and the Charge panel show
  **3+ and all-4 chances** for the planned frame; the strip's top band marks the all-4 frames.
- **No lock** (no clear seed, Charge not seen, seed lost, or no Charge on T1): "play it blind: Do Nothing whenever you
  like, 3+ about 47%, all 4 about 13%" (study blind 47.2% / 12.9%; the Surge route without a lock is the same draw).
- **Confirm / turns**: the Strategies screen closing is the Do Nothing confirm (press check against the plan); the route
  moves on and the tracker is turned off, so the Hallway's walk tracker can start later.

**Odds with the page's defaults** (1.5 s lead, 1 s max extra wait = 30 frames, presses 25/50/25 over -1/0/+1, the
console-lag-1 state at 25%): 3+ about 96%, all 4 about 35% (400 model cases; 2 s: 99% / 42%). The study's table header
says "1 s" for its 60-frame column; a 30-frame window there is 97.3% / 44.6% (no lag state).

**Tests.** `test_dup_plan.js` (in `run_suite.sh`): the route option; the page's predicted copies equal `dc_model.py` on
every frame (15200 / 15200: 40 cases x 2 lags x 190 frames; `dup_charge/plan_cases.json` from `dc_fixture.py`); 40 plans
scored by the model with +-1 presses: 3+ 96.3%, 4 30.6% (claimed 95.2% / 29.7%); no-lock texts; the tracker off after the
step; the arena on 12 console frames (Duplighost, 2 Hallway clips, FB2). `test_dup_page.js` (not in the suite: it needs
emulator renders in /dev/shm): renders of T1 (`jr_charge/jc_probe.py`, Glide64) through `fb2_route/t6_capsim.py`, fed to the
page at 60 fps, then `dup_charge/dc_e2e_press.py` plays the planned frame in the emulator:

| seed | lock (score, ratio, after the rays) | q (truth) | plan (Strategies on clock 203) | page: lag-0 copies -1/0/+1 | emulator -1/0/+1 |
|---|---|---|---|---|---|
| 1234abcd | bfdda85d right (5744, 4.06x, 2.8-3.7 s) | 45/46 kept (42): wrong | seed lost at clock 172, play blind | - | - |
| 9e3779b9 | 77f79aca right (5689, 3.56x, 2.5 s) | 12 (12) | +252: 3+ 75%, 4 0% | 3 3 2 | 3 3 2 |
| 5eed0071 | f7118e6f right (8270, 3.81x, 2.2 s) | 23 (23) | +259: 3+ 100%, 4 0% | 3 3 3 | 3 3 3 |

In the simulated capture the coin's flash reads about 2.5-3 frames later against the burst than the console calibration
(4.8 frames) assumes (menu shines read at -99.7 / -129.7 / -56.7 for true -102 / -132 / -60). With the true first coin
late in the rays (42), the rays left 41/43-47 and the menu check kept 45/46; the tracker then lost the seed. Whether that
offset is the simulation (Glide64 screenshot timing) or real is not known: no console Duplighost Charge clip exists yet.

**Not verified on console:** the burst curve in this room, the trigger and placement on a real capture, the arena rule at
a real Charge hide (only the Surge clip's hides), the coin-flash delay in this fight, the timing of the Do Nothing press
(the Strategies box vanishing 3 frames after the confirm, the dup3 profile's value), and the 2-hit Jump kill on the
runner's boots. Recordings that would: 4-6 attempts with the capture chain of the Hallway clips and the input display on,
from the T1 menu (bar up for 2 s+) through the Charge, Bombette's menu (bar up, the coin visible for a few seconds), the
Do Nothing confirm and all 4 copy rolls, at least one with the T2 Power Bomb + Jump; ideally with the page's session log
of the same attempt.

# Time Out Timer v70: the runner's feedback on v69 (Nov 6)

What the runner reported, what it was, and what changed. Tests: `test_strip_geometry.js`, `test_beeps_window.js`,
`test_calibrate.js`, `test_zw_wait.js`, `test_turn_backout.js` (all in `run_suite.sh`), and `test_charge_feed.js` on the 14
Hallway clips.

1. **"The white bar sits between frames."** In dark mode the white bar is the now-line (`--cursor`); the gold line is the
   aimed frame. Geometry is now explicit and tested: frame f is the cell [f, f+1); the now-line is at nowF + 1 - voff,
   i.e. inside cell f exactly while a press now (with the visual offset) lands on f; the aim marker is at target + 0.5 and
   meets the now-line at tLast + (target - 0.5 + voff) * rate (measured: within 0.012 frames, voff 0 / -6 / -4.5 / +2.3;
   the gold column on the canvas is within 0.5 px of the cell centre). What could put a marker between frames in v69:
   - the zero-wait plan drew the top state's frames but chose the frame by the mixture of all states, so the aimed frame
     could be a failing cell between two runs (two yellow 2-runs); the strip now shows the frames most states agree on, and
     "best chance" only aims at such a frame;
   - the run-length label "2" was drawn on the boundary between the two yellow cells; it is now in the middle of a cell;
   - the cells were drawn left-aligned (the gap after each cell), now centred on the boundaries;
   - v69 applied the shine-clock's display correction (up to 100 ms) to the tracker's plans too.
   With different beep and visual offsets, at the last beep the now-line is at target + 0.5 + (beep offset - visual offset):
   a half-frame difference puts it on a boundary at the beep, by design (the beeps and the strip are separate cues).
2. **"It stopped beeping after ~20 s of waiting."** Found and fixed:
   - **The cause:** `zwPlan` stepped every tracker state to "now" at each plan. A shine drawn in the last ~10 frames is read
     only ~6 + tapLate frames later, so the state was passed over that frame before the flash was seen, and the next
     update (the next plan, ~2 s later while waiting) dropped every state that had the shine: the true one with it, about
     a 25% chance per replan. `test_zw_wait.js` reproduces it: v69 loses the seed after 9-10 s of replans, v70 keeps it
     for 25 s. The tracker is now stepped only to the frames whose shines have had time to be read (`zwHorizon`), and the
     coin's watched stretch only to what was watched on a steady coin (`zwSeen`; v69 set it to now - 4 even with the coin
     hidden).
   - **The clock:** the Charge tracker ran on 33.367 ms frames; a real N64 runs 240p at 33.43 ms (the runner's logs:
     33.414-33.445 ms over 60+ shine runs). The clock fell a frame behind every ~18 s, shifting the beeps (~0.9 frame at
     the usual Time Out frame) and pushing the menu shines out of tolerance on long waits. The page now measures the
     console's frame time from every run of shines (`consoleRate`, kept in the browser; default 33.427; Settings >
     Advanced can fix it). The tracker's shine offsets on 20-53-09 went from a drift of +0.4..+1.2 frames to -0.3..+0.4,
     and the share of states for which Time Out works at the real confirm on the two clips that worked rose from
     0.67 to 0.85 (20-53-09) and 0.8 to 1.0 (15-19-56).
   - **Backing out:** B on Time Out's target screen counted as the Time Out confirm, so the attempt was marked done and
     nothing more was planned. A hand-on-Bowser screen closing with the status bar still up is now a back-out (a confirm
     hides the bar 2-3 frames later): not a press, the route stays, the beeps restart on return.
   - When the tracker is really contradicted, the sidebar says "Charge lock: LOST" with why, and the strip says "Seed lost".
3. **"It failed to capture the Charge once (31%)."** A no-lock leaves a blind press (31%). Hardened:
   - a dropped frame-3 picture made the trigger picture frame 4 (+12.5) or 5 (+19.4); v69 took it as frame 3 (every frame
     after it off by one, no lock) or, at +19.4, did not trigger at all. The trigger now accepts up to +25 and the
     placement chooses the trigger picture's frame (3, 4 or 5), and the clock anchor follows it;
   - the retry with other placements: up to 4 alternatives while there is time (9 s after the rays), and also when the
     first placement had no skip (a skip forced at frames 13, 9, 17, 21);
   - frame-fed (below): all 14 clips lock their known seeds from T1, the 7 runner clips from T2, both new clips from the
     FB2 step; the forced wrong placement (BAN0) is recovered by the first retry.
4. **Low-opacity frames** are now explained on the strip in words: "Seed lost – showing old prediction", "Waiting for
   lock", "Reading the Charge…", "Tracking N possible states", "Window passed – planning the next one", "Seed changed".
5. **The strip jumped.** The now-line stays at 25% of the width in every state (v69: 10% without a plan, 25% with one);
   clock changes are eased (50 ms/s, 200 ms/s during a plan so the aim still meets the line at the cue); between plans on
   the tracker the strip shows the tracker's own frames (v69 showed the example seed until the plan); a plan's window
   stays fixed in game frames, and when a shine rules its state out the page replans and says "Seed changed".
6. **Window type** (Settings): best chance (automatic), green 3+, yellow 2, red 1 (calibration). The first run of that
   kind that starts no earlier than the earliest frame and is aimed within the max extra wait; otherwise the page says
   there is none. The aim is the run's middle frame (for even runs, the middle frame more states agree on).
7. **3 or 4 beeps.** v69 planned from now + lead + 1 frame and ignored the beep offset: with -5 and 4 beeps 500 ms apart
   over a 1.5 s lead the first beep was ~150 ms in the past (and dropped) unless the chosen frame came 5+ frames later.
   Beeps is a dropdown (default 3, once moved from a saved 4); every plan takes the earliest frame for which the press
   and every beep are still ahead, so it always plays exactly that many (tested: beeps 1-5 x offsets -5/-3.5/0/+2).
8. **Manual controls** (Shine, Find seed, New segment, Plan press, Undo tap, the spin list, reaction / TV lag / shine
   beeps) are in a collapsed "Manual mode (tapping)" section; keyboard shortcuts still work. Download session log is
   next to Reset in the status panel.
9. **Calibrate from last press** is in a "Calibrate…" menu next to Press check: last press or the average of the last
   3 / 5, beep and/or visual offset, shows the change, applies on "Yes, change them", then clears the measured presses.
   The one-click Move beeps / Move visual buttons are gone.
10. **Settings:** Basic (window type, beeps, lead, beep and visual offsets, Charge area) always shown; Advanced (with a
   line each) collapsed.
11. **Turn identification:** Spiny Flip (T1) and Time Out (T2) share the hand-on-Bowser screen. A Bowser screen 9+ s
   after the Charge burst and after Bowser's attack (a 3 s+ bar hide) is Time Out (T1 -> T2); one 1-8 s after the burst
   with no attack is the Spiny Flip (T2 -> T1). With the back-out fix, B on either screen no longer moves the route.

Frame-fed on v70 (`test_charge_feed.js`, real time; "at confirm" = share of states for which Time Out works at the
real confirm, -1/0/+1). With the console's frame time the prediction at the real confirm agrees with every known outcome
(15-17-02 now 0.24, it failed; 15-20-15, 15-19-56 and 20-53-09 worked):

| Clip | Seed (score, ratio) | Spiny c | States | At confirm | Earlier builds (README; the clip's actual outcome) |
|---|---|---|---|---|---|
| 15-14-09 | b400fca5 (7075, 3.94) | 105 | 30 | 0.27 / 0.39 / 0.09 | 0.39 / 0.09 / 0.08 (fails) |
| 15-15-06 | cf5894f0 (5702, 3.74) | 105 | 20 | 0 / 0 / 0 | 0 / 0 / 0.02 |
| 15-16-08 | 6d3b7b2b (6572, 5.11) | 106 | 27 | 0.59 / 0.04 / 0.31 | 0.62 / 0.01 / 0.31 |
| 15-17-02 | b3fb9c3b (6197, 2.27) | 103 | 8 | 0.67 / 0.24 / 0.65 | 0.24 / 0.65 / 0.87 (actual: fails) |
| 15-18-30 | 2d5dd210 (7420, 4.37) | 102 | 36 | 0.11 / 0.02 / 0.01 | 0.18 / 0.04 / 0.17 |
| 15-19-21 | ea113ee3 (7772, 4.73) | 102 | 24 | 0.3 / 0 / 0.16 | 0 / 0 / 0.78 (fails) |
| 15-20-15 | 306686e9 (6894, 4.45) | 106 | 2 | 0 / 0.76 / 0.24 | 1.00 (works) |
| 15-18-39 | dedb3e53 (8366, 3.95) | 105 | 501 | 0.26 / 0.05 / 0.18 | 0.44 / 0.10 / 0.13 (fails) |
| 15-19-56 | 517b7c30 (7004, 3.59) | 104 | 2 | 0.8 / **1** / 0.2 | 0.2 / 0.8 / 0.2 (works) |
| 15-22-53 | d066fdbd (5967, 3.06) | 102 | 3 | 0 / 0 / 0 | 0 / 0 / 0 |
| 15-25-30 | 180f546b (5913, 4.10) | 103 | 2 | 0 / 0 / 0 | 0 / 0 / 0 |
| 15-30-15 | ce0959dc (6189, 3.75) | 103 | 0 | No edge (dies at 481, as before) | No edge |
| 20-53-09 | 7dc894b3 (7476, 4.54) | 107 | 4 | 1 / **0.85** / 0.83 | 0.75 / 0.67 / 0.27 (works) |
| 20-54-59 | b59bef18 (6671, 3.94) | 101 | alive | (not pressed) | |

From T2 the runner's 7 clips lock the same seeds and set T1; from the FB2 step both new clips take the Hallway profile
and lock; the FB2 clip from T2 moves the route to FB2. 20-54-59 with its target screen saved (REF=1300, a shine search
running): 4 plans in the 8 s wait, the seed kept through 5 shines (v69 also kept it in this clip: no shine fell in the
last 10 frames before a plan). BAN0 (a forced wrong placement): no lock (1714, 1.04x), the first retry locks b59bef18.
One T2 run of 20-54-59 lost the seed at frame 405 after the coin detector missed a shine (a busy frame feed); the tracker
still drops a state on a missed shine.

Not changed: the Final Bowser tracker still runs on 33.367 ms frames (its tests are emulator renders); the shine-lock
clock keeps its own fit.

# Final Bowser phase 2, T6: the Charge lock -> the popup A (Close Call) -> T7 Power Bounce (Nov 3)

**Bottom line.**
- The page now has per-fight Charge profiles (`CHG_PROF` in `charge_live.js`): **hw** (Hallway T1, unchanged in what it
  computes) and **fb2** (the Final Bowser route's T7 step, whose pre is the T6 Super Charge). The FB2 profile reads the
  T6 Charge rays with the stage lightning as nuisance, keeps every RNG state the rays cannot tell apart, beeps the A
  that closes the "+3" popup (the Close Call lever, `fb2_live.js`), reads the frame that A happened on from the popup
  closing, follows the coin through Bowser's turn and beeps the T7 Power Bounce target A.
- **Emulator renders through the capture simulation, fed to the page in headless Chromium:** 8 of 8 T6 Charges locked
  the true seed (none wrong); pressing the beeped popup frame in the emulator gave **Close Call in 5 of 8** (the page
  said 41-63% each; a press without a plan is about 30%).
- **Time budget: not met on this machine.** The lock lands **1.6-2.6 s after the rays end** here (4 cores, 3 search
  workers, the page and the frame feeder on the same cores), against ~1.0-1.3 s for the lock, the plan and a 0.6 s
  countdown to fit before the window closes (+136). The plans above are therefore made "as if in time" (from frame
  +100 on). What it costs and what fixes it: below.
- **T7:** the page read the popup frame right in one of two phase-2 runs (off by 2 in the other); the coin during
  Bowser's turn left 337 and 853 states, so the T7 plan is near blind (7+ bounces planned at 6-7%; the emulator gave 3
  and 4 bounces). T7 needs the lightning phases pinned (see "Not done").
- **Real FB2 footage (14-47-09, Mario's Super Charge with the aura up):** trigger, frames, Mario (17 px right, NCC 0.85)
  and maps work; **no lock** (best 1871 at 1.05x the next), as expected: the aura's 16 draws per 20 frames sit between
  the ray draws and the aura profile (T1/T2/T4) is not built.

## The FB2 profile
| | Hallway (hw) | Final Bowser T6 (fb2) |
|---|---|---|
| route step | `hw_spiny` (pre: the T1 Charge) | `fb2_pb` (pre: the T6 Super Charge) |
| camera table | `readouts/data/charge_cams_mario_route.json` | `readouts/data/charge_cams_mario_fb2.json` (`fb2_route/t6_cams.py`, same method from an emulator T6 run; it equals the Hallway table to 0.000: same battle camera presets, Mario at (-85, 18, 0)) |
| Mario patch | `mario_ref.json` (route clip 15-15-06) | `mario_ref_fb2.json` (`fb2_route/t6_marioref.py`: emulator frame -1 through the capture simulation) |
| burst curve, trigger | `CHG_BRIGHT`, 5 above the menu | `CHG_BRIGHT_FB2` (capture simulation; frames 0-2 read 1.6/3.5/6.0, so the trigger is 7.5 above the menu, wider DP tolerance); the real FB2 clip's curve has the same shape (5.2, 9.4, 15.8 on frames 2-4) |
| nuisance | none | the lightning: one rand_int(359) per bolt, **before everything else on its frame** (then the effect creation, the coin, the ray redraws, the step); `fb2_route/t6_raycheck.py`: 3 emulator runs, 48/48 frames exact each, including bolts on frames 0 and 3 |
| stage 1 | effects A and B, K = 16384 | effect A only, K = 65536, started on frames 0..22 while the rays go on |
| stage 2 | `qscores` over q | `fb2full`: every lightning window pattern (1281 patterns from the phase pairs with p130 = p220 mod 5) x q |
| after the lock | the zero-wait tracker | the FB2 tracker / planner (`fb2_live.js`) |

Kernel changes (`kernel.c`, both profiles):
- **`stage1g`**: stage 1 by strides. For the part with the largest bound, both of its draws move by small constants
  along s = lo + r + g t (g up to 2^18 chosen per part), so its (speed, phase) cell is constant over runs of ~40 seeds;
  each run is scored once for that part and skipped whole when it cannot beat the threshold. **Same heaps as `stage1`**
  (checked: identical top-16384 sets, both effects, on 15-15-06 and 15-20-15), 1.5-2x faster.
- **Static dealing**: each worker gets its share of the bases (round-robin in bound order) in one message and runs
  them with no round trips (a worker's heap is the exact top K of its bases, so the union's top K is exact). Before,
  each chunk waited for the main thread, which stalls when the page is busy.
- The joint stage does its LCG jumps in the workers (same numbers).
- **FB2 stage 2** (`fb2variant`, `fb2full`, `fb2ub`, `fb2end`): all draws are single LCG steps, so a lightning pattern
  only shifts the stream; the score is a sum over frames of g[n][k] (frame n's redrawn rays with k extra draws before
  them), so each (pattern, q) costs one prefix-sum lookup per insertion. Effect B's creation moves with the bolts on
  frames 1-3 and a coin on 0-2 (4 variants). With no bolts it equals `full()` to 0.001 (all q, Hallway clip).
  Candidates are scored in decreasing upper bound until the next bound is below 1/1.8 of the best.

Hallway after these changes (deterministic feed, `test_charge_feed.js`): 15-15-06 locks cf5894f0 q19 in 3.8 s (was
5.5 s), at the Time Out confirm 0/0/0.02, beep +66 (61%), as before; 15-20-15 locks 306686e9 q16 in 3.6 s (was 5.2 s),
beep +46 (75%). `run_suite.sh` (full, after these changes): all 24 tests and the torch maze rc 0, both log replays lock as before (1379.7 s, 655.7 s on 52467bd0).

## After the lock (fb2_live.js)
1. **States.** The rays pin the stream only where the bolt draws shifted it: insertions in the first ~9 frames (no
   redraws yet) and the last ~7 (faded rays) barely change the score, so several end states fit (in the emulator run
   r1 the true pattern scored 8216 against a best of 8218). The page keeps every (pattern, q) within 0.2% of the best,
   each with every phase pair behind that pattern (and console lag 0 / 1 frame after the rays, 0.75 / 0.25): 85-4000
   states in the runs below (an even sample of 4000 when more).
2. **Popup plan.** For every state and every K in the rest of the window, Bowser's AI on K + 40 and the Close Call
   roll (t6model.py, ported; Bowser's T5 attack from the new setting rules out Body Slam / Claw on T6). The beeped
   frame maximises P(Close Call) over the states with presses 25/50/25 over -1/0/+1; among frames within 3 points of
   the best, the one with the best P(Close Call and 7 bounces with the best T7 window) wins (sampled states). Three
   beeps 0.3 s apart, the last on the press, timed as Time Out's.
3. **K seen.** The popup (a bright box across the top middle) is up on frames 76..K+1; the first picture without it
   shows frame K + 2 (emulator: K = 100 -> 102, 120 -> 122; no press: K = 137). Dropped pictures around the closing
   widen it to a range of K, all carried. Fallback: the status bar comes back on K + 5.
4. **Coin.** The status bar is up through Bowser's turn and the T7 menu: every shine seen must be a predicted one
   (+-2, up to 3.5 late) and every predicted shine while the coin was steady must have been seen.
5. **T7.** On the Power Bounce target screen (the step's B screen): the target-A frame in the beep window with the best
   P(7 bounces) (the kill at 80 HP: 15 + 14 + ... + 9), 0.1 x P(6+) as tie-break; the page's usual lead, window, beeps.

## Results (emulator T6 renders -> `fb2_route/t6_capsim.py` -> the page, `test_fb2_page.js`)
Build b1 (`route_build.py 1234abcd`, T5 Fire Breath, so Body Slam and Claw allowed on T6), the page told "Fire Breath".
Plans made as if the lock had landed by +100 (`KAT=100`); the emulator then pressed the beeped frame and its
neighbours (`fb2_route/t6_press.py`).

| seed (PRE) | bolts in the rays | lock | after the rays | states | beep K, P(CC) shown | CC at K-1 / K / K+1 |
|---|---|---|---|---|---|---|
| 0badc0de (60) | - | true | 1.6 s | 2382 | 136, 53% | no / **yes** / no |
| a5a5f00d (60) | - | true | 2.3 s | 4000 | 104, 61% | yes / **yes** / no |
| 13579bdf (60) | - | true | 2.0 s | 1137 | 133, 58% | yes / **yes** / no |
| deadbeef (60) | - | true | 2.0 s | 1092 | 101, 56% | no / **yes** / no |
| 5eed0fb2 (60) | - | true | 2.5-2.9 s | 4000 | 135, 56-59% | no / no / no |
| 00000001 (60) | - | true (K = 65536; at 16384 its A score ranked below the cut: no lock) | 2.0 s | 1530 | 121, 63% | no / no / yes |
| c0ffee11 (90) | 18 | true | 2.3-2.6 s | 85-169 | 127, 41% | no / no / no (true state kept, outvoted) |
| feedf00d (100) | 8, 38, 43 | true | 2.0 s | 383 | 100, 58% | yes / **yes** / no |

Close Call at the beeped frame: 5/8; with the 25/50/25 press error 0.44 on average (the page said 0.56). Lock scores
5900-7800 at 3.4-5.1x the next (wrong ones ~1700); 8/8 right, 0 wrong.

T7 (phase-2 renders with the popup pressed on a Close Call frame, through Bowser's turn to the target screen):
| seed | K true / seen | states after the coin | beep d, P(7) / P(6+) shown | emulator d-1 / d / d+1 |
|---|---|---|---|---|
| a5a5f00d | 104 / 104 | 337 | 468, 7% / 25% | 4 / 3 / 3 bounces |
| 13579bdf | 133 / 135 | 853 | 441, 7% / 27% | 4 / 4 / 3 bounces |

**Time** (page in headless Chromium, 3 search workers, 4 cores shared with the page's own frame work and the feeder):
stage 1 (A only, K = 65536) 1.5-2.2 s of wall time, of which only 0.1-0.3 s ran before the rays ended (the main thread,
busy with the pictures, starts it late), the joint stage 0.1-0.4 s, stage 2 0.1-0.2 s, the plan 0.04-0.4 s. The search
alone is ~1.4 CPU-s of WebAssembly (`node`, one thread), so with 7+ free cores and the early start on time it would
end at about the rays' end and the lock would land ~0.4-0.6 s after them; on this machine it does not. The popup
window closes 2.5 s after the rays and the plan needs ~0.8 s of it for the beeps.

## Not done / not verified (FB2)
- **The time budget** (above). Ways to fix it, in order of payoff: more cores (the search parallelises); the lightning
  phases pinned before the Charge (the purple bolt onsets in the T6 menu: `fb_aura/clip_bolts.py` saw them on console)
  so stage 2 and the plan have 1-4 states instead of hundreds; the ray maps in a worker (the main thread computes them,
  ~0.2 s twice). Narrowing stage 1 with the T6 menu's coin does not work without the phases: the draws between the
  menu's coin and the Charge depend on them.
- **Lightning phases from the picture**: not read. That is also what limits the popup plan (5/8, the states outvote
  the true one) and T7 (hundreds of states left).
- The menu coin before the Charge (q, as chgQBack for Hallway): not used for FB2.
- `CHG_BRIGHT_FB2` and the popup box are from glide64 renders through the simulation, not console T6 footage.
- The beep timing for the popup and the T7 A is Time Out's relation (zwPlan), not measured on FB2.
- The aura profile (T1/T2/T4: aura + lightning) is not built.

# Charge lock: the seed from the Charge rays, live on the page (Nov 2)

On Hallway Bowser turn 1 the page reads gRandSeed from Mario's (Super) Charge rays while the run goes on, carries it
through Lakilester's Spiny Flip and Bowser's attack with the zero-wait tracker, and on turn 2 beeps the best Time Out
confirm frame (or says No edge). Nothing here makes the runner wait: the only added time is the beep window.

## The first live session on v68 (2026-11-03 evening) and what changed
Log timeout-timer-log-1793757328924 (the same session as -1793757228704, extended to 986 s), clips 2026-11-03_20-53-09
(the Charge at 856 s, Time Out worked) and 20-54-59 (the Charge at 966 s, "the thing doesn't load"). Clip times map to
the log by the bar's hides: 20-53-09 = log - 849.35 s, 20-54-59 = log - 959.63 s. Real N64, OBS 1280x720 60 fps.

| Charge (bar hide, s) | Lock | Seed, score, ratio | Time Out press err (frames) | Page: works | Actual |
|---|---|---|---|---|---|
| 218.9 | yes | f70bd8ab, 6948, 4.12x | +1.69 | no | ? |
| 282.6 | no | best 1766, 1.04x | (no plan) | - | ? |
| 348.1 | yes | de795e8e, 6776, 4.16x (Mario +16.5 px) | -3.27 | no | ? |
| 447.2 | no | best 1812, 1.07x | (no plan) | - | ? |
| 540.4 | yes | d815b1fa, 7518, 3.87x | -3.28 | no | ? |
| 612.1 | no | best 1499, 1.02x | (no plan) | - | ? |
| 659.3 | no | best 1988, 1.03x | (no plan) | - | ? |
| 749.5 | yes | 7424190f, 7355, 4.70x | -1.27 | yes | ? |
| 808.3 | no | best 1868, 1.13x | (no plan) | - | ? |
| 856.5 | yes | 7dc894b3, 7698, 4.44x | +0.71 | yes | **works** (clip 20-53-09) |
| 966.3 | yes | b59bef18, 7403, 4.13x | no beeps: target screen up 8 s | - | not pressed (clip 20-54-59) |

The runner reset after every Time Out, so only the clipped outcome is known. Frame-fed, both clips lock the live seeds
(7dc894b3 q 13, b59bef18 q 15); 20-53-09 gives 0.75 / 0.67 / 0.27 at the confirm (-1/0/+1).

- **No beeps on the last attempt (20-54-59): a shine search blocked the plan.** The page plans when the target screen has
  been seen for 300 ms (`autoPlan`), but `autoPlan` returned while any shine seed search ran. The turn-2 menu's coin
  (one stretch already in the chain since 966.1 s) started a chain search on its 2nd shine (980.2 s, reproduced by
  replaying the log's shines and coin returns through the page); the earlier one in this session took 11.5 s. The target
  screen came up at ~980.6 s and stayed until the log was saved at ~988.7 s: no plan, and no zwInconsistent (the tracker
  was never asked). Fed frame by frame with the target screen saved and a search running from the first turn-2 shine,
  v68 makes no plan; this build makes them (0.94 at 22.5 s). The zero-wait plan needs no search: `autoPlan` now only waits
  for a search when there is no tracker.
- **The route went into Final Bowser after every Time Out.** On Time Out's screen closing the route moved to the next
  step, which is now the Final Bowser step (FB2). A retry without a 10 s gap stayed there, and the next Charge was read
  with the FB2 profile: at 478-489 s and 704-708 s (Mario NCC 0.11 against the FB2 patch; the FB2 profile arms on any hide
  and triggered on the Time Out animation and later turns). The runner fixed the step by hand 7 times; replayed without
  those, v68 would have read 13 of the session's triggers with the FB2 profile (charge_live/test_route_replay.js). Now:
  - a target screen closing never moves the route from the Hallway into Final Bowser: after Time Out the route stays on
    Hallway T2 and plans nothing more there (`st.hwDone`, "Time Out is done for this attempt");
  - the arena is read at every arming of the Charge capture (`chgArena`): the band under the battle floor (320-space y
    165-190) and the top of the picture (y 40-100). Hallway: luma 45-67, blue excess B - R +27..+64 at all 43 bar hides
    of the 14 Hallway clips; Final Bowser: 114-116 and +4..+11 (clip 14-47-09). A black or faded picture is neither.
    Mario's patch cannot tell them apart at the hide (NCC 0.08 with either). On the FB2 step a Hallway picture arms the
    Hallway profile, and the burst sets the route to Hallway T1 (`chargeStepSet`). On a Hallway step a Final Bowser
    picture sets the route to the FB2 step and arms the FB2 profile, so FB2 is entered when its battle shows.
- **No lock on 5 of the 11 real Charges.** Mario 0.99 and 45-48 frames in all of them, and 612/659/808 had a clean
  capture (one 33 ms gap). The best seed was 1.5-2.0k at 1.0-1.1x: nothing fit at all, so it was not q (stage 2 covers
  q 0-47), Mario's position (dx 0) or the trigger (+7.4..+7.8 = frame 3 in all of them), and the move was the same (the
  Charge's rays are the same two energy_in_out effects for every Jump Charge level in the decomp; the FP used is 4 in
  both clips). What the clips show: the N64 sometimes runs a game frame with no picture of its own inside the rays (the
  capture shows 2 pictures per game frame throughout, but the burst and the rays are one frame ahead after it). On
  20-54-59 the brightness placement puts that skip at frame 17-18 and scores 7.2k; one picture per game frame scores 6.0k.
  Where the burst is flat (frames 9-17) the placement can put the skip a few frames early, and then everything after it
  is one frame off: a frame-fed run of 20-54-59 put it at frame 10 and gave "best 1684, 1.01x", the live no-lock's
  signature (an earlier session's T1 run on 15-18-39 did the same, 2094 at 1.01x). Not proven to be the live cause: the
  live pictures are not in the log. Two changes:
  - **retry**: a real Charge with no clear seed is searched again with the next-best placement (the assignments around
    each skip of the last one banned), at most twice (`chgRetry`, `CHG_ALTS`; 1.2-3.5 s per search live, Time Out's target
    screen comes ~12 s after the rays). With the first placement forced to the early skip, 20-54-59 gives the live
    signature (1713, 1.04x), and the retry locks b59bef18 (6987, 4.27x);
  - **the evidence**: a no-lock with Mario seen keeps its game frames (the last 2, greyscale JPEG, about 2 MB each) and
    Save log writes them (`chargeCaptures`); `tools/capture_u8.py` turns one into the rasters `tools/harness.c` reads. The
    no-lock log line also carries each effect's stage-1 best and K-th score (`s1`): one effect clear and the other at
    noise means its rays were read right and the draws between were not; both at noise means the pictures were placed
    wrong. Tried and dropped: weighting the placement by the capture's clock (2 pictures per game frame) put the skip
    late or nowhere and lowered every score (6.0-6.2k on 20-54-59).
- **"Charge not seen" (264, 390, 396, 595, 788, 794, 836, 841, 932, 940 s) are harmless.** None was followed by a Spiny
  Flip hide 3.8-4.0 s later, and each attempt's real Charge came 15-30 s after. Four (264, 595, 836, 932) are the battle
  intro after a long bar-up (14-44 s while walking): a trigger 980-1010 ms after the hide at +6..7, then +29 within
  0.3 s, which is the intro's brightening on both new clips (59 -> 88 in 0.3 s). Every real Charge of the session
  triggered 439-514 ms after its hide. The others had no burst at all. test_fix_proposal.js section 4 runs both clips'
  pictures after that prefix: the intro is rejected and the Charge still triggers 483 / 500 ms after its hide.
- **Press timing.** Every plan was one frame (`w: 1`); Time Out's working frames come in runs of 0-2 for all states
  left, so no window takes +-2-3 frames. The runner's presses on the beeps: +1.69, -3.27, -3.28, -1.27, +0.71 (mean -1.1,
  rms 2.3); the page's own calibration dropped the two -3.3 ones (it only took |err| <= 3; now 5). zwPlan scored frames
  with +-1 (25/50/25); it now uses the runner's own spread (a normal with the rms of the Press check presses, 0.7-3
  frames, once 3 are in: `pressDist`). Replaying the 5 planned attempts through the tracker (test_session_plans.js; every
  logged Spiny Flip frame and plan target reproduced), the chance Time Out works under the runner's spread goes from 0.50
  to 0.54 on average (0.34 -> 0.45 on the 348 s attempt). The pressed frames that worked by the page (749, 856) are
  the ones that worked in the replay; the three -3.3/+1.7 presses fell on failing frames.

Settings for the runner: **Beep offset -5 -> -4** (the presses averaged 1.1 frames early; 5 presses, so recheck after
10), Press check correction stays 0 (the one verified outcome, +0.71 at 856 s, read as working and worked).

Frame-fed on this build (`test_charge_feed.js`, real time; the full suite passes): all 14 Hallway clips lock their
known seeds from T1 (7 route clips b400fca5 ... 306686e9, the 5 earlier runner clips dedb3e53, 517b7c30, d066fdbd,
180f546b, ce0959dc, and 7dc894b3 / b59bef18 for the two new ones), with the same Time Out shares at the confirm as
before (e.g. 15-19-56 0.2 / 0.8 / 0.2, 20-53-09 0.75 / 0.67 / 0.27); the runner's 7 clips from T2 lock the same seeds
and set T1; 20-53-09 and 20-54-59 from the FB2 step take the Hallway profile, lock and set T1 (v68: FB2 profile, Mario
0.11-0.14, no lock); the FB2 clip from Hallway T2 moves the route to FB2 at its first bar hide and reads as from the
FB2 step.

Tests: `charge_live/test_route_replay.js` (log replay of the route: every trigger on a Hallway step, never the FB2 step;
v68 reproduces the FB2 reads), `charge_live/test_session_plans.js`, `charge_live/test_fix_proposal.js` section 4,
`test_charge_feed.js` with `STEP=fb2` (both new clips lock from the FB2 step and set Hallway T1; the FB2 clip from
Hallway T2 moves the route to FB2 and reads as from the FB2 step), `REF=1300 BUSY=1` (the plan with a search running)
and `BAN0` (a forced wrong first placement, for the retry).

## The runner's first live attempts (2026-11-03) and what changed
Logs timeout-timer-log-1793735643131 / -1793736599276 / -1793737154078 / -1793737237152 / -1793737413564 /
-1793737579773 and clips 2026-11-03_15-18-39, 15-19-56, 15-22-53, 15-25-30. Test: `node charge_live/test_fix_proposal.js`
(node only, against git afeaa5f as "before"); `test_charge_feed.js` on the clips; `test_hw_steps.js`.

- **Attempt 1: a correct lock and a dead carry.** The lock was ed937d1f q 21 (score 6835, 3.41x). It landed after the
  Spiny Flip confirm, so `chgStartTracker` rebuilt the menu's visible stretch from `CHG.pres` and ended it 4 frames
  before the bar hid. A shine drawn on frame f flashes at about f + 6 on this clock, and the true seed shines on frame
  117 (lag 0) / 118 (lag 1) with the bar hiding at ~122. So both particles died at 120 (reproduced exactly). The stretch
  now ends 6 frames before, as `zwInput` does (c - 4, c = hide - 2). With that, the seed survives all five turn-2 shines
  (about 6% of random seeds do too). `zwCoinBack` had the same 4-frame end, and it also ignored a `visTo` that a confirm
  had already set, so a coin box flickering after a confirm made hidden frames look visible. It now ends at
  min(visTo, hide - 6).
- **Attempts 2-6: the trigger fired on the wrong thing.** The cases were:
  - a hallway / battle-entry bar hide taken as the Charge confirm (bar up 2-67 s while walking);
  - a fade from black (base 2.4);
  - the battle intro's brightening while the bar was still hidden;
  - a coin-box flicker re-arming the capture 10 s later.

  In each case the page captured something that was not the Charge (Mario NCC 0.06-0.09) and searched it, while the
  real Charge went by. The real Charge's bar hide was then read as the Spiny Flip confirm, which shifted the route by
  one ("skips the Spiny Flip turn"). Now (hw profile; FB2 keeps its old rules):
  - arming needs a bar hide that ended a real bar-up of 600+ ms;
  - the trigger only counts 250-1000 ms after that hide (the burst's frame 3 comes 433-484 ms after it on all 11
    clips), and needs base >= 30;
  - every picture of game frames 5-27 must sit on `CHG_BRIGHT` (within +-1.5 frames and 10 levels, at most 3 misses);
  - a capture whose frame 0 has no Mario (NCC < 0.5) is not searched: "Charge not seen", and the page waits for the
    next real hide;
  - no burst in the window gives the same "Charge not seen".
- **The confirm is anchored on the burst.** The bar hide that would count as the hw_charge pre is held (`chgPend`) until
  the capture shows a real Charge. Otherwise it is dropped and the pre stays open, so a battle-entry hide never shifts
  the route.
- **Any Hallway step arms the Hallway Charge.** A Charge seen on T2 sets the route to T1 (`chargeStepSet`). A long gap
  (10 s+, a reload) on Hallway T2, or on the next step right after the route left the Hallway by itself (fewer than 3
  real bar hides since), sets the route back to T1 (`stepBackToHallway`).

Frame-fed (`test_charge_feed.js`; the patched build; real time, 60-170 pictures dropped per clip). "At confirm" is the
share of states for which Time Out works at the confirm (bar hide - 3 frames; -1 / 0 / +1):

| Clip | Lock (seed, score/ratio) | Spiny c | States | At confirm | Runner's result |
|---|---|---|---|---|---|
| 15-14-09 .. 15-20-15 (7 route clips) | all 7 lock their known seeds | 103-107 | 6-72 | as before (e.g. 15-17-02 0.24/0.65/0.87) | - |
| 15-18-39 (attempt 3) | dedb3e53 (7998, 3.98x); one T1 run said "no clear seed" (2094, 1.01x) | 105 | 595 | 0.44 / **0.10** / 0.13 | fails |
| 15-19-56 (worked) | 517b7c30 | 104 | 2-3 | 0.74 / **0.58** / 0.42; from T2: 0.2 / **0.8** / 0.2 | **works** |
| 15-22-53 (savestate fade) | d066fdbd | 102-103 | 3 | 0 / 0 / 0 (T2 was Focus) | - |
| 15-25-30 (battle intro) | 180f546b (5042, 3.86x) | 104 | 2 | 0 / 0 / 0 | - |
| 15-30-15 | ce0959dc (6169, 3.72x) | 103 | 0: No edge | - | - |

Started on Hallway T2 (STEP=t2), the 5 runner clips lock the same seeds and set the route to T1. In 15-30-15 the
tracker keeps 5 states through both turn-2 shines and loses them in the 6 s after, which show no flash. That is not
explained (a missed draw in T1 or Bowser's turn, or a coin that did not show).

## What the page does

1. **Arming.** On the route's Hallway T1 step, when the status bar hides (the Charge confirm hides it 3 frames after
   the confirm), the page starts keeping capture frames, each drawn into the 640x480 game raster (2 px per 320-space
   unit, the capture map fitted for this OBS setup: 1280x720, `CHG_MAP`) as luma.
2. **Trigger.** The burst (`radial_shimmer`) brightens the game area. The first frame 5 levels above the median of the
   frames before it is game frame 3 (frame 0 = Charge confirm + 13). Calibrated on all 7 route clips (the true frame 0
   from the seed's score). A trigger that does not keep rising (+15 by 0.35 s) is dropped.
3. **Game frames.** The browser drops pictures and its frame times jitter by +-17 ms, so each new picture is placed by
   dynamic programming on the burst's brightness curve (`CHG_BRIGHT`, the same in every Charge: sd < 0.7 levels over 7
   clips) and the time between pictures. Frames 0-2 and -2/-1 are taken by time.
4. **Mario's position.** In 2 of the 7 clips (15-14-09, 15-19-21) Mario stood 16.5 raster px (6.1 world units) to the
   right of the reference. That, not the burst, is why those two failed offline: the rays are centred on him. The page
   finds him by normalised cross-correlation of a high-passed patch (`mario_ref.json`, frame -1 of 15-15-06) on frames
   -2..1 and moves the ray centre by 0.37 units per px.
5. **Ray maps.** For each of the 48 frames, every integer angle and every 4-unit step from the centre: luma on the
   projected ray minus beside it (+-2 px in 320 space), through the per-frame camera table
   (`readouts/data/charge_cams_mario_route.json`). **The burst is removed per angle:** each angle's median over
   distance is subtracted (the burst's streaks run the whole radius, a ray is a 128-unit segment). No emulator render
   is needed. Tested against the old emulator-render subtraction on the 5 clips it handled: the same lock margins.
6. **Search** (`kernel.c`, WebAssembly in workers, all cores but one by default):
   - Stage 1, per effect (A: scale 1.2, frame 0; B: scale 0.8, frame 3, whose base draw is the 25th or 26th LCG step
     after the seed): an effect's 10 initial rays depend only on the state s1 after its base-angle draw, and s1 lies in
     that base's interval of 2^32/361 states. Each base has an upper bound (the best ray score at each part's angle).
     Bases are searched in decreasing bound with branch and bound against the running K-th best (K = 16384, parts in
     decreasing bound order, each part's two draws by LCG jump constants). A base whose bound is at or below the K-th
     best is skipped, so the top K of all 2^32 per effect is exact. 20-50 bases of 361 are searched.
   - Joint: each candidate's other effect's initial rays are scored exactly; the top 300 go to stage 2.
   - Stage 2: the full simulation of both effects over 48 frames for every first-coin frame q (0..47, then 24/48).
   - **Lock** if the best score is at least 3000 and 1.8 times the next (true seeds 3300-8300 at 2.3-5.4 times the
     runner-up on the route clips; wrong ones 750-1500 at 1.0-1.2).
7. **Tracker.** The lock starts the zero-wait tracker (`zw*` in page_template.html) at frame 0 with particles
   seed x q (every q within 0.5% of the best; late first coins barely move the rays) x console lag 0/1/2 frames after
   the rays (weights 0.7/0.2/0.1). The coin's shines and visible stretches seen while the search ran are added. The
   Spiny Flip confirm (read from the status bar hiding, `HUD_HIDE.hw_spiny = 2` frames, carried at -2..+1: a dropped
   picture only reads it late) splits each particle over impact +40..+175 (thrown with A) x guard. At most 6 q are
   kept (best first) and lag 0/1, so a split stays under the tracker's 40000. Shines may read up to 3.5 frames late. Particles merge once Bowser's AI has run and his attack's
   draws are done. The turn-2 menu's coin prunes them; Time Out's target screen beeps the best frame in the window
   (or No edge, as before).
8. **q from the turn-1 menu** (`chgQBack`): for each q the coins before frame 0 follow from the seed stepped back; the
   menu's seen shines must match. Not exercised by the route clips (they start ~1 s before the menu, so no menu stretch
   was long enough), so **unverified**.

Sidebar: "Charge lock: yes/no", time to lock after the rays end, the hypotheses left, the seed and q.

## Files
- `kernel.c`: the search (stage 1, joint, stage 2); `build_kernel.sh` compiles it to `kernel.wasm.b64` (clang wasm32),
  which `build_page.py` inlines.
- `charge_live.js`: the page side (capture, trigger, frames, Mario, maps, workers, lock, tracker start, sidebar).
- `mario_ref.json`: Mario's reference patch.
- `tools/gameframes.py` (clip -> game-frame rasters with the page's rule), `tools/jsmaps.js` (the page's own maps code
  in node), `tools/harness.c` (the kernel natively, single thread).
- `../test_charge_clips.js`: the 7 route clips through the page in headless Chromium in real time.
- `../test_charge_feed.js`: the same with the frames fed one by one at their real times (no video decoding).
- `fb2_live.js`, `mario_ref_fb2.json`, `tools/harness_fb2.c`, `../test_fb2_page.js`: the Final Bowser profile (top section).

## Results

### Offline, the page's maps code + kernel (tools/, native, 1 thread)
| Clip | Seed | q | Score | x runner-up | Stage 1 |
|---|---|---|---|---|---|
| 15-14-09 | b400fca5 | 7 | 7088 | 3.92 | 3.8 s |
| 15-15-06 | cf5894f0 | 19 | 5878 | 3.79 | 5.8 s |
| 15-16-08 | 6d3b7b2b | 41 | 7045 | 5.18 | 4.7 s |
| 15-17-02 | b3fb9c3b | 18 | 6397 | 2.30 | 7.7 s |
| 15-18-30 | 2d5dd210 | 42 | 7467 | 4.38 | 5.3 s |
| 15-19-21 | ea113ee3 | 19 | 8235 | 4.94 | 5.4 s |
| 15-20-15 | 306686e9 | 16 | 7400 | 4.65 | 5.7 s |

All 7 lock, including the two that failed before (Mario's position). The 5 earlier seeds are reproduced.

### Live, in headless Chromium (test_charge_clips.js)
Each clip played in real time by a `<video>` and handed to the page as its capture (VP9 re-encode, crf 8). The page
starts on the Hallway T1 step with no walk lock: the rays are the only seed source. "Lock" is after the rays end;
Time Out's bar hides 11.8-12.6 s after the rays end in every clip, so that is the deadline. "At confirm" is the share
of the tracker's states for which Time Out works at the real confirm (bar hiding - 3 frames; -1 / 0 / +1). "Beep" is
the frame the page would have beeped had the runner waited on the target screen (lead 1.5 s, window 1 s), relative to
the real confirm, with the chance it showed.

**This machine was shared with another session running 4 CPU-bound threads for most of the testing (load 5-9 on 4
cores)**, so the browser dropped pictures and the search ran on what was left. Final build, run with the lowest load
(load 1.8 rising to 6):

| Clip | Lock | Seed, q | Time to lock (search, 3 workers) | States at plan | At confirm (-1/0/+1) | Predicted | Actual | Beep (shown) |
|---|---|---|---|---|---|---|---|---|
| 15-14-09 | yes | b400fca5, 3-9 | 4.0 s (3.7) | 11 | 0.39 / **0.09** / 0.08 | fails | fails | +50 (61%) |
| 15-15-06 | yes | cf5894f0, 19 | 5.5 s (5.3) | 8 | 0 / **0** / 0.02 | fails | fails | +66 (61%) |
| 15-16-08 | yes | 6d3b7b2b, 41-47 | 4.2 s (4.0) | 8 | 0.62 / **0.01** / 0.31 | fails | fails | +71 (91%) |
| 15-17-02 | yes | b3fb9c3b, 18 | 6.0 s (5.7) | 9 | 0.23 / **0.63** / 0.85 | works (wrong) | fails | +49 (90%) |
| 15-18-30 | yes | 2d5dd210, 35-42 | 5.1 s (4.9) | 20 | 0.18 / **0.04** / 0.17 | fails | fails | No edge (34% < 40%) |
| 15-19-21 | yes | ea113ee3, 19 | 10.0 s (9.7), load 6-8 | 3 | 0 / **0** / 0.78 | fails | fails | +47 (73%) |
| 15-20-15 | yes | 306686e9, 16 | 13.5 s (13.2), load 6-8 | 0 | - | No edge | works | No edge |

An earlier build (before the q cap and the -2..+1 Spiny shifts, at load ~3) gave all 7 with the tracker alive:
15-20-15 locked 5.2 s after the rays, **1.00 at the confirm (works, actual works)**, beep +46 (75%); 15-17-02 0.00
(fails, actual fails); the other five as above. Over 11 full runs of the 7 clips during development (several builds) the rays
locked the right seed in 68 of 77 clip runs and never locked a wrong one. The misses: 15-16-08 eight times (its true
seed is the weakest offline, ranked ~40th after the joint stage; every miss was at load 5-9) and 15-18-30 once (an
early build's frame placement).

Under heavy load the carry after the lock is what breaks: the bar-hiding read of the Spiny Flip confirm came 5-10
frames late twice, and a lock that lands after the turn-2 menu has nothing to prune with; both end as "No edge" (the
page never beeps on states that do not fit). 15-17-02's 0.63 at the confirm is the one wrong prediction; that clip had an
unexplained coin before the Charge in the offline fit too.

Lock time on this machine: 3.7-5.7 s of search with 3 workers at moderate load (single thread, native: 3.8-7.7 s).
Maps: 0.15-0.3 s. Capture: 3-4 ms per picture while armed (about 2 s).

## Not verified
- Only this capture: 1280x720 OBS of a GV-USB2, with this crop (`CHG_MAP`). Another crop or capture card needs the map
  refitted; the Mario check (NCC) and the trigger levels would show it (the sidebar says why there is no lock).
- Only Mario's Super Charge with Lakilester, at the route's camera. Goombario's Charge and other fights are not built.
- `HUD_HIDE.hw_spiny = 2` is from the A icon on the clips (bar hides 0-2 capture frames after the A); the tracker
  carries -2..+1 around it. The Time Out confirm in the table is the bar hiding - 3 frames (as Mario's actions), so the
  "predicted at the real confirm" column is read at that frame (+-1 shown).
- Bowser's attack is not read from the video (the coin on the turn-2 menu does the pruning).
- The q check against the turn-1 menu (unexercised, see above).
- The input display is not read: the press correction is not auto-calibrated.
- WebGPU is not used: the browser here has none; the WebAssembly search alone fits in the time available.

## Missing pictures (the aura finding, fb_aura/README.md section 8)
Some logic frames never get their own picture in the capture, and x264 sometimes re-encodes a duplicate so it looks
new. What that means here:
- **The rays window.** Frames are not counted: each new picture is placed on the burst's brightness curve (dynamic
  programming over n, steps of 0-3 frames), so a missing picture shows as a jump on the curve and a re-encoded
  duplicate as a step of 0. On the 7 source clips the curve, indexed by distinct pictures from the trigger, has sd < 0.7
  levels at every one of frames 3-45, so none of the 7 has a missing logic frame inside the rays (a skipped one would
  shift every later index by a whole step, 2-9 levels). That includes 15-17-02 and 15-18-30.
- **After the rays** the tracker's clock is time (the capture's frame times), not a picture count, so a logic frame with
  no picture costs nothing. What it cannot see is a lag frame (time passes, the game does not step); those are carried
  as 0/1 frame hypotheses after the rays and as the Spiny Flip confirm shifts.
- So a hidden missing picture does not explain the coin mismatches of 15-17-02 (a flash 24 frames before the Charge)
  and 15-18-30 (q before vs after the Charge): the offline check (readouts/charge_qback.py) also clocked by time. Not
  resolved; both are before the Charge, which the live page does not need.

## v157 (console 11-26 10:13 and 10:15)
- 10:15 T1 and T2 no lock: the full search's best was at noise on every read, while the stream window from the last lock (10:13's T6,
  26764 steps) held T1's seed (29b7ee50, 10217 steps on; 1335 before T2's). That window was skipped as "past the in-fight window: the
  full search is sooner". It is now searched right after a full search that does not lock (fbStreamLate): the 10:15 T1 replay locks in 4.0 s.
- 10:13 backup T7 no lock: its seed was 1451 steps after T6's at 24.92 s, 7 under the window (56.9/s + 40..180). 21 console T6 -> T7
  pairs (Nov 20-26) fit 655 + 31.9 s within +-9.4: the window is that fit +-80 with the old one (229 seeds at 24.92 s); the replay locks.
- test_v157.js (fixtures/console_v157.json: the two captures).

## v158 (console 11-26 10:39)
- T3: keyLater moved the plan to 1761 (51 frames past the window); the replan's broad share stopped at the window's end, scored 1761 at
  0.17 and moved the beep to a 1-frame 1710 1.9 s before the press. fb14Anchor's window now reaches the target.
- T4: T1's hit came before T1's late fresh lock, yet every later carried lock was treated as "after a hit" and refined in full; T4's
  3.91 narrowed lock became a doubt-0.75 relock, no beep. A hit before the last fresh lock no longer counts.
- T1: v157's late window ran after a full search whose best (the true seed) was at 1.8, taking 8.7 s before the re-read that locked it.
  It runs now only when the full search's best ratio is under 1.5, once (no gap-history pass, no shift, ~2 s).
- test_v158.js. (test_v108 4. fb1516 fails on v157 too: not this change.)

## v159 (console 11-26 10:43 T2)
- keyLater moved T2's beep to 1324 (window 1316..1341), past the plan's from + W + 30 (1309): the strip went blank before the beep
  and the press at 1321.8, inside the window, was read "2.2 frames early" with a chance of 0. The plan's tables (tab, chance, frameP)
  and its strip range now reach the target and its window.

## v160 (console 11-26 10:52, the first win on the page)
- T3: 2.2 s before the press a replan left the runner's 3-frame 1486 for a 1-frame 1464 (0.67 against ~0.62 for the best 2+ run);
  pressed 1 late, hit (the Life Shroom). fb14Anchor keeps the anchor's wider window over a narrower pick unless the pick gains
  FB14_NARROW_GAIN (0.1) in the realistic chance (fb14ReplanKeptWide). test_v160.js.

## v161 (the runner's new route, 11-26)
- Phase 1: T1 Charge; Spiny Flip. T2 Power Bounce x4 (4+); Spiny Flip. T3 Star Beam: 99 - 2 - 6 - 5 - 4 - 3 - 2 = 77. Phase 2 T7:
  Power Bounce x6 (15..10 = 75), then Spiny Flip (2) = 0. Route texts and the P1 bounce select (4 / 5 cap: need 6+, 3 cap: need 7;
  FB2_GOAL7 as before) follow it. The Phase 1 T2 beep stays off: fbp1_live.js models T1 with Do Nothing (Bowser's AI on the
  Strategies screen's close + 12); T1's Spiny Flip has to be measured in the emulator first.

## v162 (console 11-26 11:07)
- T6: Mario was at 3 after T5's guarded Body Slam (the video), but the HP read logged 10 at the step's start and never the change; v156's
  "no Danger" rule then gave no T6 beep (the runner's unbeeped Close Call worked). A 10 is no longer trusted (FB2_T5_TRUST10 false):
  no veto and the three T5 cases; 3 / 2 / 1 as before.
- T4: no block beeps after the Do Nothing confirm (FB14_BLOCK_BEEPS false; the runner twice).

## v163 (console 11-26 11:13, on v159)
- T4: a 95% plan on 2199; 1.8 s before its press a replan's window began past it (a new plan's lead) and the beep moved a second later to
  2229. A replan keeps the anchor's frame in reach while its beeps can all still play (fb14AnchorInReach).
- T7's step says "6 or more" (a 6 cap or higher).

## v164 (console 11-26 11:16, on v159)
- Backup T7 gave Fire Breath (guarded, Mario at 1: a success since v155), but the carry to T8 followed Body Slam / Claw only: every state
  fell off and T8 had no beep (4 cap). A guarded Fire Breath now carries too: Phase 1's guarded table (p1_extra.json fire_g: no draw of its
  own, the next menu on the AI + 160), split by FB2B_GUARD like the others; unguarded it KOs Mario (no Life Shroom left). The HP read
  expects 1 (FB2_B7HP_EXP.fire). Phase 1's timing, not yet re-measured in phase 2's battle.

## v165 (console 11-26 11:22, on v163: a win through the backup ending)
- Backup T7 "did not lock but beeped" (the clip: LOCKED, "Nothing to time on this step", no % box): a bolt read 2.3 s after the Do Nothing
  plan set st.plan to null and called makePlan, which never remakes a T6 / T7 Do Nothing plan; the beeps played on with no strip, % box or
  press read. fbbolt_live.js leaves the plan alone on the Do Nothing step.
- T4 "jumped in and out": a 92% plan on 2061 (keyLater, 4.4 s on) moved to 2082 2 s before its press by a replan with its first beep ~0.3 s
  off (past v163's reach). Within FB14_FREEZE_MS (1.2 s) of a plan's first beep no plan call moves it (fb14PlanFrozen); the refine / replan
  on a worse frame still can.

## v166 (console 11-26 11:57, on v164)
- T6's step HP read: Mario at 3/10 for 3 s after T5's guarded Body Slam (the clip), the read logged only 10 (also 11:07). The page's own
  reader on the clip's frames: the 3 is 9-10 pixels off the stored 3 (the next digit 19 off), past the cut of 8. FB2_ONES_ALT holds the
  console's 3; the cut is 10 with a margin of 6. test_v166.js.
- T7 after the dodge (1-state T6 lock, 28 states after): the bolt reads kept 10% each and the doubt went to 0.999: no T7 beep. Open.

## v167 (console 11-26 12:09 and 11:57)
- T7 after the dodge: 20318 states (12:09), T7 at 32% on 1 frame. Bowser's T6 attack is now read on the main T7 step as T1-T4's
  (fb2AtkWatch: Fire Breath's orange third of the game box for ~2.5 s, or none through a watched stretch) and the T7 states whose own
  T6 attack differs keep FB2_ATKW (0.01); a replan follows. test_v167.js. (12:09's T6 mix: fire 0.66 / slam 0.25 / claw 0.09.)
- test_v110 5. / 3. and test_v108 4. fail on v166 too (not this change).

## v168 (console 11-26 12:25)
- Phase 2 T1 no lock: the full search's best at noise on all three reads (a 4x wider stage 1 misses it too, on this and 10:16's capture),
  and no kept seed within reach (the last attempt 13 min back). Phase 1's T1 lock (fbp1Done) is now kept as the stream window
  (fbStreamNote 'p1'): Phase 2 T1 searches it (first under FBS_HI, else after a full search with no near-lock). Needs the route on
  Phase 1 when it starts (the logs begin at Phase 2). test_v168.js.
- T2 / T4 fresh locks after T1's hit had the true seeds (2177 steps apart) but states the coin ruled out (doubt 1 by T3; T4 0.98): open.

## v169 (console 11-26 12:28, on v167)
- T1 (81%) and T3 (79%, a 4-frame window) hit on presses 0.3 / 0.1 frames off. Today's 44 T1-T3 beeps: the stated chance held (75-85%
  plans: Bowser missed 73%; presses within a frame: 75% for a stated 73%). The plans are honest; they are only 80%. T4, with its 10 s
  look-ahead, gave 92-100%. T2 / T3 now look 6 s on (FB14_KEY_S, was 3) for a 90% frame (or 10 points more).

## v170 (console 11-26 12:57)
- Phase 1's Charge locked (c5aa1ab4, 2.33, kept as Phase 2 T1's window since v168) but the badge said NOT LOCKED "no seed": lockBadgeState
  had no Phase 1 branch. The Phase 1 steps now show "Phase 1 lock · seed …", or why not. test_v170.js.
- (v170, 12:59) The route stayed on Phase 1's T2 Power Bounce step (its screen close unread) through T3's Star Beam; Phase 2's T1 Charge is
  read only on its own step. The fade into Phase 2 (fb14FadeWatch), 15-150 s after this attempt's Phase 1 Charge and past its Charge step,
  moves the route to Phase 2's T1 Charge (fbP1ToPhase2). test_v170.js.

## v171 (console 11-26 13:09)
- The Phase 1 badge showed the lock (v170). The route still stayed on Phase 1's T2 Power Bounce step through the Power Bounce (its target
  screen's close unread again). On that step the bar's first hide after Mario's T2 menu (13:09: 5.7 s after the Spiny Flip confirm, the bar
  up 1.5 s) moves the route to Phase 2's T1 Charge, as the close would (fbp1BarHide). The Phase 2 fade (v170) stays as a later fallback.

## v172 (console 11-26 13:14)
- Phase 1 T1's Spiny Flip is picked from the abilities menu, not the Strategies box: the "Do Nothing" close was never read, the route stayed
  a step behind and took T2's Power Bounce close for T1's. On the Spiny Flip step the bar's first hide 1.5 s past the Charge's burst
  (Lakilester's action: 3.25-3.35 s on in all four Phase 1 logs) moves the route to T2; on T2 the next hide (the Power Bounce, 14-18 s on)
  to Phase 2's T1 Charge (v171). test_v170.js with 13:14's times.

## v173 (console 11-26 13:24)
- Lakilester's Spiny Flip began 3.3 s after the Phase 1 Charge, 3 s before its lock; v172 timed from FBP1.t, which a lock does not set (it
  was the last attempt's), so the hide was ignored. The Charge burst now stamps FBP1.burstT and the bar-hide steps and the Phase 2 fade time
  from it. test_v170.js (the burst then the hide, no lock yet).

## v174 (console 11-26 13:33)
- The Phase 1 steps followed (Spiny Flip 3.3 s on -> T2; T2's Power Bounce -> Phase 2 T1), then the Power Bounce screen's close moved Phase 2
  T1's Charge step on to Cloud Nine's: fbp1Hold timed from FBP1.t (the last attempt's). It holds from this attempt's burst / Power Bounce now.

## v175 (the Phase 1 T2 beep, the runner's route)
- Lakilester's Spiny Flip in Phase 1 (the runner: recycle Hallway Bowser's T1): fb2_route/p1spiny_log.py, 13 emulator runs on battle 2303:
  the energy effect on the confirm + 39 (1 x 360, 10 x (10, 20), respawns every 20 frames to + 119) as Hallway's; the impact's 6 x rand(359)
  (2 damage; A throws: impact = the A + 25; the runner's ~ + 60..72 in the 13:33 clip); Bowser's AI on the impact + 43 in all 8 hits. fbStep
  'spin' / 'spinb'; every emulator run replayed through fbStep to Mario's T2 menu exactly (up to 648 frames; unguarded Fire Breath + revive too).
- fbp1SpinyInput on the Spiny Flip's bar hide (or the lock after it): the 150 heaviest states x 4 confirm shifts x impacts + 58..86.
  FBP1_MANIP on, FBP1_GOAL 4, no coin wait (FBP1_GIVEUP 0.5). On the 13:33 console Phase 1: the lock (4492 states) -> 17400, the coin to the
  T2 target screen fits (doubt 0, 8439 kept), the clip's guarded Body Slam leads (0.62), a 4+ plan (pp 0.93, 0.57 with the press spread,
  1 frame). The bar's hide at the Power Bounce reads the press as the target screen's close. test_v175.js (fixtures/console_v175.json).

## v176 (console 11-26 18:59)
- T1 "gave up": the lock came on the re-read 8 s in and planned 441 (window 437-442); Cloud Nine's message box then put the skip window's end
  at 440 and the replan, starting a new plan's lead (1.5 s) on, found no room ("skip window over") with 440 still ~1.85 s off. A T1 skip
  replan may now start as soon as a whole beep series fits (fb14SkipReach), as v163 did for the other turns.
- (18:59's T2 after T1's hit: matched 70 + the hit's fresh fits, 88%, missed; T4 93%. 18:49 / 18:53's T2 carries with no hit before them
  matched 373 / 177 and the coin ruled them out: open.)

## v198: uncertain press reads stay out of the corrections (console 11-29 18:04, checked on the clip's input display)

The clip's input display (the blue A under the game) and the Strategies box: the A came 214 / 224 / 213 ms after the planned beep on T2 / T3 /
T4 and the box went 2 video frames after it every time; the page stamped the closes 84 ms late (T2: "3 frames late") and 84 ms early (T3:
"2 early"), T4 within a video frame. Long tasks of 161 / 342 ms sat at T2's / T3's presses; frames then come from the backup feed, timed on its
own clock, whose 30 s rebase took the delay of the picture at hand (a stall's). Now: a target screen's close seen across a gap of more than
45 ms or on a backup-feed picture is uncertain (pressReadUncertain; closeTimingNote) and stays out of the press corrections (leverAdd, the
global presses: pressBiasSkipped); the backup feed rebases on its window's smallest delay. test_v198.
Same run, T4: the carry was lost again (fb14CarryWeakLate: 4104 states drew the rays, the coin had ruled them out); the plan stood on 40
states at doubt 0.42, rose to 0.72 before the press (fb14KeptLower, p 0.56 > blind 0.39): Bowser's Body Slam. Open (the T2 -> T4 carry).

## v197: a refine keeps the refined plan's frame (console 11-29 18:04 T2: 1302 -> 1278 -> 1302 in 1.1 s)

v196 run: Phase 2 beeped on every turn. T2's plan moved 1302 -> 1278 -> 1302 within 1.1 s: fb14Tick's refine sets st.plan to null before
fb14Plan, so v185's keep-the-beeping-frame rule (fb14Anchor's K from st.plan) saw no frame. FB14.prevPlan (the plan being refined) now
counts as the beeping frame. test_v185 (v197 check). The press readouts of that run (T2 +2.86, T3 -2.01 frames; the menu close 331 / 174 ms
after the planned beep, 223-264 ms on every earlier run) are checked against the clip separately.

## v196: the Hallway's tracker leaves Final Bowser alone (console 11-29 17:37, a whole run: "phase 2 ... didnt beep even once")

Phase 1 beeped (599 at 0.88, pressed 600), Phase 2 T1-T4 planned and beeped; T6 planned 234 (0.68) and the backup T7 167 (0.71), and each
plan's beeps were stopped 0.1-0.2 s later (beepsStopped 'late'). The Hallway's seed tracker (zw, fight 'hw') stays on after the Hallway;
zwTick re-scores whatever plan is running on its own states, and Final Bowser's plans carry mix.zw, so it judged T6 / T7 by Hallway states
and stopped them. Earlier full runs had the step moved by hand (or the page reloaded) before Final Bowser, which turned the tracker off;
v189 / v192 move the route by themselves. Now zwTick skips Final Bowser's plans (fb14 / fb2 / fbp1) and any tick of the Hallway's tracker
on a Final Bowser step, and hallwayToPhase1 turns the Hallway's tracker off. test_v196.

## v195: Phase 2 T1's Phase 1 stream: history window, full search, whole window (console 11-29 17:08)

The runner (v194: the route moved into Phase 1 and its T2 beeped, 519 at 0.70 / 0.63, pressed 518.3, a 3 cap: the odds' third; Time Out
0.66 was that seed's best reach): after a teleport to Phase 2, T1 locked only 10 s after its Charge: the gap-history window had no fitting
gap (116 s, the day's gaps 230-246 s) and v188 then searched the whole 17308-step window first (7.8 s). Now on Phase 2 T1 a Phase 1
stream's history window goes first (fast), then the full search, then the whole window (SWlate, as v157). The history window's pad grows
0.6 step a second (FBH_PADS; 40 missed the 14:39 run's true seed by 52 steps at 227 s). Replayed: 14:39's T1 locks in the history window
(273 seeds, 1.5 s); 17:08's by the full search (4.4 s). chgReplay takes streamHow. test_v195.
"Did not go to T2": the log was saved 13 s after T1's Charge (it ends 4 s after the lock): not seen.

## v194: the reader is free for Phase 1's Charge after the early move (console 11-29 16:59, on v193)

The runner: "it worked, but it broke on turn 1 phase 1 so that the bounce could not be locked". v192 moved the route to Phase 1's step at the
Hallway's last press (hallwayToPhase1: worked), but the Hallway's lock stayed in the Charge reader ('locked': frames to the coin tracker only),
and v189's reset ran only on Hallway steps: no Phase 1 Charge trigger was logged at all, so no lock and no beep. Now hallwayToPhase1 resets the
reader, and chgFrame resets a Hallway lock found on Phase 1's step. test_v192 checks both.

## v193: "Start the countdown at the menu" (setting, off by default)

The runner: "the countdown timer only starts after i click and it notices the hand over some enemies. can this time be started earlier".
The status bar is no menu signal (it is up through Bowser's attack in the Hallway, ~10 s before the menu), so the battle menu is a saved
picture per fight, as the target screens: Draw menu box, Save menu screen (localStorage tot-menus). With the setting on and that picture
seen on a target-screen lever step (Time Out, the Hallway / Phase 1 Power Bounces, the Duplighosts; not Final Bowser's Do Nothing turns,
which plan from their lock, nor Jr. Troopa, which has its own early plan), the plan is made at once (menuPlan, plan.early: not cancelled
before its target screen shows); its earliest press is the lead + what is left of the menu allowance (setting, 3 s) since the menu was
seen, none once the target screen shows (menuLeftMs). Time Out's "too soon" check waits while the allowance runs. test_v193.

## v192: a thin fit list is widened; the route moves to Phase 1 at the Hallway's last press (console 11-29 16:27: "no phase 1 turn 2 bounce lock")

The route moved from the Hallway into Phase 1 by itself (v189's arena read, chargeArena phase1). Phase 1's Charge locked 82caa6e1 (6734,
2.24x) but the fits within FB14_TOL (0.8%) of the best were 7 (other Phase 1 locks: 120-200), 14 states; the coin ruled them out (doubt
0.59 live, 1 replayed): no plan. Replayed with the fits 4% wide: 1242 states, doubt 0.004, guarded Body Slam / Claw leading, a 4+ plan at
0.96. Now a fit list under FB14_HY_MIN (60) is taken again at FB14_TOL_WIDE (0.04) (fb14FitsWidened; window.__noWideFit: off). test_v132's
emulator Phase 1 starts at the 6000-state cap now (its check allows it; plan 0.605, was 0.582).
The runner: "why not do it right after the hallway fight is done so that we know for a long time that we're good": with a Phase 1 step on
the route, the Hallway's last press (hallwayDone) moves the route there at once (hallwayToPhase1); a retry's Hallway Charge, read in the
Hallway's arena, still sets Hallway T1 (chgPendResolve). test_v192.

## v191: the page says when the coin reads go blind (console 11-29 16:13, on v190: "beeps stopped glitch")

Hallway T3's Power Bounce planned 0.91, waited for a later frame, and 3.1 s later stopped its beeps (zwDoubt 0.84, beepsStopped "no new
plan"). Not one shine was read all session (v187's 14:54 run on the same settings: 58), though the clip shows them every ~4.8 s (the coin
box's white share 0.05-0.07 at each): every predicted shine counted as missed. The code reading them is unchanged since v126 and the
settings are identical; the coin box (localStorage tot-boxes) is not in the log, so where it sat cannot be checked - most likely off the
coin's sparkle (gold still read: the bar's hides and the coin's returns were). Now: coinNoShine and an orange banner when the coin has been
steady 15 s with no shine read (about 4 expected; none by chance ~1%), cleared by the next shine; the session log's "more" carries the
boxes and the shine threshold. test_v191.

## v190: a strong carried pick locks without a runner-up (console 11-29 14:54 T2: 8.4 s to lock, then a 100% plan)

T2's narrowed read over 64 carried candidates topped 82573f0d on every placement (+1: 5690, -1: 5189), but the candidates are one stream, so
no seed off it was there to be the runner-up: no lock; the stream window found the same seed 1.7 s later (lock 8.4 s after the Charge).
The 100% after it was honest: the coin and Bowser's T1 Claw / fires left 16 states, and the ~11500 the coin had not ruled out agreed on
1007-1009 (0.97 with the press spread; pressed 1008.35). Now on the fb1 profile a lone pick at CHG_LONE_FB1 (4500; full searches' best on
noise 2500-2900) stands (window.__noLoneFb1: the old rule); fb14Check still checks it against the carry. Replayed: the same seed unshifted
(6925) in 0.77 s (the old path: the full-search check, 9.2 s); with 64 wrong candidates (three random streams) the narrow read does not lock
and the full search finds the true seed.

## v189: from the Hallway into Phase 1 by itself (console 11-29 14:54, a run from the Duplighosts)

The runner left the route alone after the Hallway on purpose: after Hallway T3's Power Bounce (hallwayDone) it stayed on Hallway T3 through
all of Phase 1 (no Phase 1 Charge read, no beep), and was moved by hand to Phase 2 T1 during the Twink fight. The Hallway T1 lock kept the
Charge reader 'locked' (its frames go to the coin tracker only), so no bar hide reached chgArenaProf, whose Final Bowser arena read moves
the route to Phase 1's Charge step (v116); every earlier Phase 1 had the step set by hand. chgFrame now resets a locked / no-lock reader on
a Hallway step once hallwayDone (chargeRearmAfterHallway): the next real bar hide reads the arena (Final Bowser: Phase 1's step; the
Hallway: a retry's Charge as before). test_v189 (the arena read stubbed; the real Phase 1 arena read is v116's, not yet seen live).
The same run's Duplighosts: goal run2 (3+), 97% for 3+ and 19% for 4 at the beeped frame, pressed +0.45: as planned.

## v188: Phase 2 T1 on Phase 1's stream; no coin read in fire stretches (console 11-29 14:39 and 14:45: two perfect Phase 2s; T1 no lock, T4 wave hit)

- T1 (14:39): three full searches, best at noise (ratio 1.01-1.06), no lock. The stream from Phase 1's lock (854dba64) was never searched:
  246 s on, its window (1.3 x 100 x s + 2500 = 34480 steps) was past FBS_HIMAX (30000), so fbStreamWin gave none, not even after the
  failed full search (v157). Replayed with the window: 7835293f at 22279 steps, 5497 / 2.46x (T2's seed 1201 steps on: true), ~3 s.
  FBS_HIMAX 40000; a Phase 1 stream ('p1') is searched before the full search on Phase 2 T1; the gap history counts gaps to 300 s
  (FBH_MAXS, was 150: Phase 1 -> Phase 2 is 230-246 s) and has the day's two built in (22381 / 230.4 s, 23480 / 246.0 s).
- T4 (14:39): the carry was lost again (5354 states drew the rays, the coin had ruled all out), the fresh lock planned 242-245 at 0.78
  (doubt 0.002) and the wave hit on 242. Replayed (T2 lock to T4), the states on the true RNG path to T4 (A2 -> A4 2170 steps) all miss
  the coin by 9-15 shines and no constant offset fits them: not settled. One cause seen: T2's dodged Fire Breath (clip 264.4-266.9 s)
  covers where they put two shines; fbAtkFrame now keeps the fire stretches (FB14.fireIv) and fb14Weigh reads no coin there (taps or
  missed shines, FB14_FIRE_PAD 8 frames). It does not make the true-path states fit in the replay: open.

## v187: no coin read over fire; the T6 narrow lock on the proven seed's best pictures (console 11-29 14:00, the first full win)

The runner: "turn 4 seed lost the lock and it took 10+ seconds to relock it at a low %, and then turn 7 bounce did not lock either"
(v186; Phase 1 beeped: 521 planned, pressed 522.7).
- T4: the T4 Charge's narrowed read locked on the carried stream and 2776 carried states drew its rays, but the coin had already ruled
  them all out (fb14CarryWeak, fb14AllOut): a fresh lock, its plan 11.5 s after the Charge at 0.72. The clip: one "shine" (page 327783)
  sits at the height of T3's dodged Fire Breath (fire 25-27% of the picture from 281.0 to 283.5 s of the clip; the shines before and
  after are outside it). addShine now drops a Final Bowser shine onset with FB_SHINE_FIRE (8%, fbAtkFrame's own fire level) of the
  game picture in Fire Breath colours (shineFire); the Phase 1 guard's star (v186) was the same thing.
- T6 -> T7: the narrowed T6 read found a62e5405 unshifted at 5189 (no runner-up off its stream: not proven), at +1 at 4413 (likewise),
  at -1 at 3670 with a runner-up (proven): v186 kept the -1 pictures, so its states sat a frame early; the plan dodged (Close Call) but
  called Bowser's attack Fire Breath 97% and it was a Body Slam / Claw (clip), every state then fell and the backup T7 had no plan
  (a 6 cap by luck). Now the runner-up test proves the seed and the placement is the one where that seed scores best
  (chargeNarrowBestShift; window.__noNarrowBest: the old pick). test_v187.
Not replayed end to end (the T4 carry with the fire shine dropped, T7 on the unshifted T6 states): the next console fights will tell.

## v186: Phase 1 after a guarded Fire Breath (console 11-29 11:24, on v185: "still doesnt work turn 2")

The Phase 1 Charge locked 9f2636f4 (388 states); Lakilester's Spiny Flip; Bowser's Fire Breath guarded (Mario 10 -> 1). The coin to the T2
target screen ruled out every state (doubt 1, fbP1AllOut), so no rows were asked for and no beep came. Two causes, found by replaying the log
(fixtures/console_v185b.json) and the clip:
- fbp1SpinyInput split only the 150 heaviest lock states (x 4 confirm shifts x 29 impacts); with all of them, a guarded Fire Breath family
  matches 5 of the 6 shines it is scored on (best before: 3 of 6). Now FBP1_SPIN_IN 500, FBP1_SPIN_MAX 40000 (2000 / 80000 tried: a 0.28 s
  plan call on the 11-26 fixture's 80000 states).
- The extra "shine" at F 282.8 is the guard's star / the fire on the hit (clip). fbp1Weigh reads no coin while Bowser's T1 attack lands
  (FBP1_HITMASK: AI + 30 .. + 100), taps or missed shines.
The one left (a shine expected at F 471 with none read) the clip cannot settle at its size. Replayed: doubt 0.26, guarded Fire Breath
79%, a 4+ plan at 0.74 (test_v185b). test_v175 (11-26: Body Slam / Claw guarded) still plans (0.77, was 0.93 on fewer states).
The earlier console guarded Fire Breath (20:20, above: "best 3 of 4 shines") was likely the same two causes.

### v184 / v185 test fights (T6 / T7 read shifts, fb2ReadShifts)
The 4 end-to-end fights: a7 won on T7 (lost at T8 on v183), c7 won on T7, b7 won on T7 (rerun on v185; the v184 run hit the 2 h limit at
T6), d7 lost at T8 (Power Bounce short, after a revive). 3 of 4, as v182; kept.

## v185: Phase 1's T2 Power Bounce rows from workers (the beep came on no console run since v170)

Console 11-29 10:48 (log ab576000, the runner: "the bounce timer never started"): the Phase 1 Charge locked 6a0da666, the Spiny Flip
split the states (11014 kept, doubt 0.011), and the page said "working out the bounces" for 10 s until the Power Bounce. No console
Phase 1 since v170 made a plan (logs v170-v183: fbP1Plan 0 every time). The cause: the rows (each state's bounce count per target-A
frame) were worked out on the page's thread, 60 ms per 300 ms tick, ~6 us a state-frame, and a row reached only 40 frames past the
plan's first frame. With 1500 states (the weight is flat: on the 11-26 13:33 fixture the heaviest 1500 of 8439 hold 71%, the
heaviest 300 24%, so fewer states is no fix) the first rows went stale before the last were done.

v185 (fbp1_live.js FBP1W): the rows come from up to 4 workers built from the model's own functions (fbsSrc + fbp1Row), for the
heaviest 1.25 x FBP1_PLANS states over a span that starts FBP1W.lead ahead (1.5 x the last answer's time + 0.4 s; 1.5 s at
first) and runs FBP1W_PAD (120 frames) past the plan's window. The plan waits for the answer (makePlan on it), then beeps inside the
span on the states that have rows (90% of the weight or a new job); an answer for another read is dropped. window.__fbsSync or no
Worker: the old way. test_v185: the 13:33 fixture with the page's clock at the target screen, the live plan beeps 0.86 s in (3
workers, 1875 states, 583 ms), its press 2.9 s ahead, no call over 92 ms, the workers' rows equal to the page's.
(test_v134's 4th check fails on v183 too: not this change.)

### v185 also: Phase 2 T2's replans keep the beeping frame (console 11-29 10:55)

T2 planned 1281 -> 1439 -> 1352 -> 1482 -> 1439 -> 1448 in 9 s, each new pick within ~0.09 of the last's realistic chance (the anchor,
the turn's first frame 1281, only broke ties), so the runner's countdown jumped between ~2 s and ~5 s. fb14Anchor now keeps the frame
st.plan is beeping while it clears the bar, unless another gains FB14_KEEP_GAIN (0.06); the window reaches it while the shares do
(keyLater's frames lie past W). test_v185 (2): 1439 at 0.75 stays against 0.79, gives way at 0.90.

Same log, Phase 2 T1 (not fixed yet): the fresh lock was the true seed (c50cac56, 22381 steps on the stream from Phase 1's lock: prior
5%; T2's stream lock 2423 steps on confirms it), but the one shine in Lakilester's menu (F 113.9) fit almost none of its states
(lw 0.018 each; the few that fit carry B.ok-false weights), doubt 0.68-0.72 replayed, no plan, the runner hit. T2's check matched
0 of 12000 carried states, so the states really were off, not the coin. Open: which T1 assumption (the pre-Charge menu coin's
back history, the fade, the placement) dropped the true timing.

## v183 (published Nov 29): T6's clock after a shifted lock; lightning reads cut less

- **T6's clock is not moved by a shifted lock** (charge_live.js, the narrow search's pictures one frame off): the lock moved
  CHG.trig.t by the shift, so fb2Pic ran a frame ahead. The harness pressed every T6 Do Nothing on its planned frame; the page read
  the 8 shifted locks 1-2 frames late on 7 of them (b7000002: 199 read 200.52), the unshifted ones -0.5 +- 0.3. The T7 states were
  made on the wrong frame: the true seed 81 % at the T6 lock, 10 % at T7's plan; b7000002 lost T7 on all 4 runs of that lock. Fixed:
  read 199.52, the true seed 21 % at T7's plan, Bowser down on T7. On console the moved clock also put the T7 beeps a frame early.
- **One bolt read cuts less** (v182, fbbolt_core.js FBB_T 0.8, FBB_FLOOR 0.25; was 0.4 / 0.1); bolt reads while a Charge cannot come
  (fbbChargeDue); a jump in the sky box starts an onset (FBB_JUMP).
- **Measured, with / without bolt reads** (4 full fights each, the same seeds, the harness's true seeds: fb14Truth / fb2Truth after
  every read): 3 / 4 down either way. With reads T7's odds were higher (72 / 42 / 75 % against 27 / 30 / 47 %) and T6 never hit; one
  T1 read (d7000004, 71 % -> 25 %) lost T2. Reads off between the T1 and T2 locks was tried (2 / 4) and not kept: a7000001's T6 lock
  came out worse without them. ~140 reads: ~80 % move the true seed's share little, ~12 % raise it (d7 T3 0.5 % -> 100 %), ~5 % cut it.
- Open: the backup T7's Do Nothing read -1.57 on a7000001 (twice, no shift): its T8 planned on the true seed at 11 %.
- Tests: the harness takes NOBOLT=1 (no bolt reads) and logs fb2TruthWhy (the true seed's weight by lag, shift and T6 attack).

## v181 (published Nov 28): the backup T7's guarded Lightning carries to T8; T5's hit frame reads Body Slam vs Claw

- **Guarded Lightning Blast on the backup T7** (Mario lives at 1): its draws were the effect's 10 particles' respawns, named "aura"
  in the log (fb2_route/lb_model.py's rule): made on AI + 19 (360, 10 x (10, 20 = p)), each respawned (359, after the coin) on
  +38 + p and every 20 frames before +69; rand_int(7) on +69; the strike's 3 x 359 on +99 and no dodge test when guarded; the T8
  menu on +172. det/b7rows.py: every seed from the Do Nothing to the T8 menu matched; fixtures/fb2_b7_lightning.json, test_v181.
  The T8 Power Bounce now beeps after it (it had no states).
- **3 HP after T5: Body Slam or Claw from the hit's frame** (fb2T5Hit): after T5's Do Nothing the first picture under 10 HP is
  the hit (emulator: Body Slam +82, Claw +77, Fire Breath +70). Two live fights (a7000001, b7000002, both guarded Fire Breath on
  +70) read 72.7: FB2_T5HIT.lag 2.7. The flags at 3 HP are weighed N(dt; 82 / 77 + 2.7, 2.5), held to 20 / 80 (two samples, one
  attack); unread: half / half as before.
- **Live full fights on v181** (Bowser at 77): a7000001 T1-T5, T6 hit (61 %), the backup T7 (74 %), **T8 Bowser down**;
  b7000002 T1-T6 (85 %), T7 5 bounces on the page's 27 % (short). The harness tab crashes: the renderer reaches 1.1 GB while
  T2's carried lock and its background read run together (a 1 s memory log); two fights at a time.

## v180 (published Nov 28): T6's lightning pairs as on console; T2 / T4 Charge frames -4 .. +5

- **T6 / backup T7 locks take the mod-5 lightning pairs again** (FB2_PH5_W 0.5 for those off mod 10). test_v110 5 (console log
  v109b, T6 -> T7: with the dodge seen, Bowser's coin) had failed since v143: only states on the pair 58 / 73 (58 = 73 mod 5, not
  mod 10) fit it (v118: doubt 0.02); v143's mod-10 rule, right in every emulator fixture, dropped them (doubt 0.73). Bisected over
  builds of v134 / v140 / v141 / v142 / v143-145. Now 0.488 / 0.042 at the log's two times. T1-T4 and Phase 1 keep mod 10.
- **T2 / T4 Charge frames -4 .. +5** (FB14_CHGD): d7000004 T2's Charge read on 826, the true Mario confirm 830 (fb14Truth: 31 %
  true before the hold, none after; then the coin said no edge, T2 / T3 blind). Both such misses so far (v178's 757 for 754) were late.
- **Live full fights on v180** (c7000003, d7000004, d7 again after a full disk): T1-T6 every turn of all three (d7's T2 / T3 now
  planned and missed), T6 Close Call dodged at the page's 76 % / 62 % / 62 %, and **T7 6 bounces in both that reached it** (Bowser 80 -> 5; the first
  d7 stopped at T7 on a full disk).
- **The harness scored those T7s as short**: the b10 build has Bowser at 80, but on the runner's route (v161) Phase 1 leaves 77
  and T7 is Power Bounce x6 (75) then Spiny Flip (2). BOWSER_HP=77 now, and the main T7 counts Bowser at 2 or less after the
  bounces as down. Re-scored: T7 3 of 4 since v179 (d7 v179, c7 / d7 v180; b7000002 v179: 5 bounces on the page's 45 %).
- **The backup ending, live on v180** (d7000004, FORCE_HIT=1.6: Bowser made to hit on T6, Bowser at 77): the Life Shroom, the
  backup T7 Charge + Do Nothing on the page's beep (88 %: Bowser's attack left Mario at 1, guarded), then **T8's Power Bounce on the
  page's beep (65 %): Bowser down**. T8 beeped this time (v179's harness fix: the target-screen reference).
- test_v110 3 (the route's Phase 1 lines as they are now) and test_fb14_v87 4 (the candidate cap per Charge frame) updated; the
  whole suite passes (test_v131's timing passes with the machine idle).

## v179 (published Nov 27): T6's Claw timing; T5's HP read for a guarding runner; the guarded backup T7 measured

Found in the guarded live full fights on v178 (a7000001 - d7000004, the harness guarding every hit from T5 on as the runner does).

- **T6 Claw** (c7000003: a 91% Do Nothing beep, Bowser clawed on the beep frame, the frame before dodged): a real T6 Claw tests
  Close Call **62** frames after Bowser's AI and opens the T7 menu **83** after the test (the page had 55 / 134: Fire Breath's).
  v97's emulator "Claw" runs (fixtures/fb2_t6dn.json) all followed a T5 Claw, so Bowser could not Claw on T6 and its RandInt(60) < 20
  gave a Fire Breath. Emulator, the c7 / d7 T5 states: T5 Body Slam or Fire Breath -> T6 Claw 62 / 83 (26 runs); T5 Claw -> no T6
  Claw. The same timing is fb2_route/t6model.py's Claw (Lakilester KO'd). The T7 carry after a T6 Claw dodge was 44 frames off too (the menu at 145 after the AI, not 189).
- **T5's HP for T6** (fb2T5Flags): guarded (as the runner plays) a Body Slam and a Claw both leave 3, a Fire Breath 1 (no poison);
  unguarded a Body Slam leaves 2, a Claw 1 and poisoned (a lost fight), a Fire Breath KOs (the Life Shroom: 10). v156 read 3 as a
  Body Slam only (after a guarded Claw it allowed the T6 Claw and forbade the Body Slam: the reverse of the game); now 3 = Body Slam or Claw half / half, 2 = Body
  Slam, 1 = Fire Breath.
- **"carry fresh: Cannot set properties of null (setting 'trigT')"** on every T4 carried lock: the background read took CHG.res after
  the lock had reset it. It takes it before the lock.
- **Harness** (fb2_route/fb14_e2e.py): the live page had no Power Bounce target-screen reference (jr_B; on console Time Out's own
  screen), so it never saw T7 / T8's target screen and the backup T8 never planned (b7000002: no beep, a blind press). Added.
  These renders read the Strategies box closing 2.3 frames after the console clips that set FB14_READX.S (every fight, the exact
  press: T2 +2.4, T4 +2.3, T6 +1.3 .. +3.2): T2-T4's +-3 hedge held it, T6's carry into T7 did not (a7: P read 231 for 228,
  pLucky 0.13, T7 5 HP short). READXS=1.1 in the harness only. The report keeps the page's headline and T7 carry.
- The harness guard works on all three T5 attacks (A two frames before the HP drop): T6 at 1 HP + poison was v178's harness.
- **The guarded backup T7, measured** (det/b7meas.py: the T6 hit, the Life Shroom, T7 Charge to 15, Do Nothing on 120-140 frames
  each from three T6 states, the runner's guard): Body Slam 10 sparks on +69, the T8 menu on +145, Mario at 3; Claw 10 sparks on +64,
  +127, Mario at 3; Fire Breath no draw, +161, Mario at 1. FB2B_MENU_G was Phase 1's 144 / 126 / 160, a frame early each. Unguarded
  the Body Slam's 212 and every draw matched FB2B_HIT. A guarded Lightning also leaves 1 (+172) but its draws vary: not carried.
- **Carry fresh, second fault** (d7000004 T2: the carried lock kept none of the true states, then "the coin disagrees", T2 / T3
  blind): the background read set res.trigT from the reader after it re-armed (null), and fb14Lock read CHG.trig.t of null. It
  keeps the lock's time.
- **Live full fights on v179** (b7000002, d7000004; c7000003's tab crashed at T2): T1-T4 2 of 2 (d7 blind on T2 / T3 before the
  carry fix), T6 Close Call 2 of 2 (the Strategies read within 0.5 frame), T7 Power Bounce 0 of 2 on the page's own 6-bounce odds
  (37 %, 45 %; 5 bounces both, Bowser at 5 / 15).
- test_v110's 3 and 5 fail on v178 too (not this change).

## v178 (published Nov 27): T2 / T4 Charge frames held +-3; T1's skip on each state's own Cloud Nine frame

Found with true seeds sent to the live e2e page (fb14TruthPlan, fb14TruthSkipCheck; diagnostics only under window.__fb14seeds).

- **The cause of v177's "1-frame holes"** (a7000001 T2: a 94% beep, the beep frame hit, the next frame dodged): the page's states
  held no true state. T2's Charge was read at 754; the true frame (replayed from the true state kept at Cloud Nine's confirm)
  is 757, outside FB14_CHGD's +-2. **FB14_CHGD is now +-3** (weights .04/.08/.2/.36/.2/.08/.04): the same fight's T2 lock holds
  3 strict true states, fb14ClockFix lands on 757, the plan's 99.8% is the true state's 5 of 5 frames.
- **The skip** (FB14_SKIP_REL): placed on each state's own Cloud Nine frame + the box's k (its onset and end are read on one
  chain), its own spread +-2. In the same fight the true k is 266 from the true Cloud Nine frame 202 (read k 265).
- The model with the true state is exact: non-live scans T2 / T4 (`SCANALL=1`) matched the true state's frames 5 of 5.
- **Harness fixes:** a Cloud Nine skip stretch was fed to the page twice (265 frames late from T2 on: 13 plans, a 46 s press);
  the b segment now starts at its own step kS picture. `SAVERES=1`, `SCANALL=1`, true seeds in live fights.
- **Live full fights on v178** (a7000001, b7000002): T1-T4 8 of 8 (v177 6 of 8). Not fixed: T6 at 1 HP (both fights: every
  frame d-12..d+12 hits, the page said 0.68); the backup T7 (0.94 / 0.95 claimed, 1-3 frames of 25 dodge in the scans); T8
  Power Bounce not planned.

## v177 (published Nov 27; emulator full fights: T1-T4 6 of 8 survived, both losses on 1-frame holes inside the planned window)
- Every carried lock takes the Charge's fresh fits too (FB14_CARRY_FRESH; console 18:49 / 18:53 T2, 19:08 / 19:14 T4: the true seeds, the
  carried matches ruled out by the coin; 18:59's T2 after a hit, carried + fresh, worked). A narrowed carried lock runs the whole read in the
  background (no beep hold) and locks again with the fresh fits when it is in (fb14CarryFreshIn).
- T4 does not beep on a disputed lock (coin warning; console 19:14: 0.80 doubt, the beep, no wave).

## v199: the gap-history window keeps the gaps like this one (console 11-30 18:57 Phase 2 T1)

Phase 2 T1 came 228.8 s after Phase 1's lock (true seed 3256b962, 22318 steps on). The gap-history window is capped at
FBH_MAXC (1200) seeds; over it, fbHistCands kept the ranges with the most gaps behind them, so the many short Phase 2 gaps
pushed out the one range the two built-in Phase 1 -> Phase 2 gaps (230.4 s, 246.0 s) point at. The window held 95fe97a1
(ratio 1.12), the full search went next and T1 locked 9 s after its Charge (planned 65%). Each gap now weighs
exp(-|its seconds - this gap's| / max(5, 0.1 x seconds)) and the ranges keep by summed weight: the built-in list alone locks
3256b962 in the window (1043 seeds, 3 ranges). test_v199, fixtures/console_v199.json.

tools/turn_report.py: a per-turn table of a session log (result, the plan's claimed chance, the wait from the Charge to the
press, the plan's age at the press, lock time, plans, the press reading, main-thread stalls). `python3 -I tools/turn_report.py LOG.json --md`.

## v200: Phase 2 T4 after a lost carry (console 11-30 18:57, checked on the clip's input display)

T4's carried lock held the right seed (9920fdda), but the coin ruled its states out (doubt 0.99): the carry checks the seed only, as
v87 chose (the rays do not pin the coin's phase). The background refine's fresh fits came in 2.5 s later, as designed, but with
12000 states each worker job took 2.7-2.8 s (165 frames) against a 60-frame pad: every answer came back short of the plan's window,
which had moved on meanwhile, so the plan asked again and waited again - no plan from +6.9 s to +14.4 s after the Charge, the press
26 s after it. Now:
- fb14_sharew.js fbsPad: the pad covers the last job's time (1.4x, + 30 frames), FBS_PAD (60) at least, FBS_PADMAX (180) at most.
- fbsLookup: an answer of the same lock / turn / kind covering the window's start and FBS_PART (half) of it stands in (zeros past its
  end; a fresh one is asked for soft), so a plan comes from the frames there are.
- fb14Confirm: a Do Nothing close seen across a gap between pictures (the panel last seen 45-600 ms before) is carried over the whole
  gap (fb14GapShifts, as the skip and the bar already were); a backup-feed picture widens it 2 frames either way (fb14Widen). The
  clip: the A on T2 / T3 / T4 came 543 and 1042 frames apart, the planned frames' spacing exactly, while the page read +3.05 / -3 /
  -1.87: T2's read (133 ms gap, flagged by v198) was ~4.6 frames late, outside the carry's -3 .. +3. T3 / T4 agree with each other
  (both ~2-3 frames early: the runner, not the read).
test_v200.

### v200 (cont.): fewer Final Bowser stalls

- fbCoinCount: fb14Weigh / fbp1Weigh count the coin in one pass over sorted shines and taps (was filters per state). The 18:57 T4
  states (12000): 23 ms -> 6 ms, the same states kept and the same doubt. Phase 1's 40000-state weigh stalled 440 ms on a shine.
- fbsLookup: off a live plan (the anchor, the broad check, the evidence log) a share of this lock's of any age stands in; the page
  thread's own share (150-300 ms after fb14Plan, 8 of the run's 44 stalls) runs only when there is no answer at all. fb14EvLog's
  share without the picture's evidence is taken only from the worker's answers.

## v201: the fight-to-fight gaps (Jr. Troopa -> Hallway T1, Hallway T1 -> Phase 1)

Every fight's last Charge lock is a waypoint on one RNG stream (gaps measured with scratchpad gaps/gaps.js over all logs):
- Jr. Troopa's last lock -> Hallway T1: 3276-10150 steps over 77-304 s (9 runs), ~37 a second but spread -1080 .. +690 off that.
- Hallway T1 -> Phase 1: 7217-7397 steps over 166-172 s (5 full runs v191-v198), ~43 a second, within ~70 of it.

charge_live.js gapf*: each Jr. Troopa / Hallway T1 / Phase 1 lock is kept (GAPF; a later Hallway Charge within 60 s does not replace
T1's). Hallway T1's Charge then searches the wide window after Jr. Troopa's seed first (GAPF_WIDE 20-55 steps a second, ~7000 seeds,
0.2-0.4 s on the Hallway reader; CHG_MIN and CHG_RATIO within it), then the full search. Phase 1's searches the gaps' window first
(each past gap moved to this one's seconds at 43 a second, padded 120 + 10 x the seconds apart, ~360 seeds, ~1.8 s; FBS_MIN and 1.5x),
then the full search, then the wide window. Each lock with a previous fight logs gapfCheck (on its stream or not) and adds its gap
to localStorage 'tot-fightgaps'.

Replayed (scratchpad gaps/batch.js, every log with both fights, first read only): Hallway T1 4 of 4 true locks in ~1.1 s (the full
search: 2 of 4, ~3 s; 18:57 and v187's 20:08 were no-locks on their first read); Phase 1 5 of 5 as the full search, 0.8-1.5 s sooner
(v195's 17:08 read locks in neither). From a wrong seed (the controls) the windows' best is 1.01-1.12x: no false lock. test_v201.

## v202: more fight-to-fight waypoints

- Duplighosts -> Jr. Troopa T1 (kind dj): the Partnerless route's 8 runs (v120-v198) sit within 15 steps of 36.6 a second + 1076. Jr.
  Troopa T1 searches the gaps' window (~330 seeds, ~0.3 s) first: 5 of 5 replays lock the true seed in ~1.1 s (the full search ~3.4 s).
- The waypoints survive a reload (localStorage 'tot-gapf-last', on the wall clock; at most 10 minutes old).
- A re-read of a Charge with a waypoint searches the window on its new placement first.
- Phase 1's window locks at GAPF_RATIO_FB 1.35 (its runner-up is a near seed of the stream: v195 17:08's true seed read 1.38 / 1.42 there;
  wrong-seed controls 1.01-1.12): that read now locks on its first placement in 2.7 s (the re-reads: 8.9 s).
- The wide window after a full no-lock runs only when the gaps' window found nothing strong (the seed is then outside it).
Replays (gaps/batch.js): 14 of 14 first reads lock the true seed with the windows; wrong-seed controls never lock (windows' best: Jr. Troopa /
Hallway 733-1109 against CHG_MIN 2000, true 5822+; Phase 1 1437-1815, true 4300+). test_v202.
- Phase 1's seed for Phase 2 T1 survives a reload too (localStorage 'tot-p1-stream', within FBS_MAXMS; fb14_live.js fbStreamRestore).

## v203: a check on each lock, the plans' track record, a shorter stall after a press

- A lock off the previous fight's RNG stream (gapfCheck: not within the wide window's steps of Duplighosts' / Jr. Troopa's / Hallway T1's lock)
  says "Check this lock" on the Charge panel: unless the game was reset or a save reloaded, it is probably a false lock. The beeps are kept.
- The % box shows the plans' track record beside the claim ("your runs: 71% of 31 at 80-89%"): CAL_BUILT from 53 logs (v150-v198,
  tools/turn_report.py), then every beeped Final Bowser T1-T4, T6 / backup T7 and Jr. Troopa Close Call with its outcome (localStorage
  'tot-calib'). Shown once a band has 8 plans; the plans' own numbers are unchanged (80-89% is the band that claims too much: 71%).
- fb14Input: a round of the press's shifts that left the cap short no longer clones everything again (up to 3 rounds); it adds the pairs
  the last round did not take, keys computed once (fb14CapK). The same states and weights (18:57 T2 / T3 replayed: identical), T3's
  inputs 177 -> 125 ms and 114 -> 78 ms here (the 500 ms stall after 18:57 T3's press).
- Tried and dropped: a ~270-seed core of Phase 1's window searched first. The window's time is mostly fixed (1.5-2.6 s either way).
test_v203.

## v204: the first Final Bowser plan with many states sooner, and the whole test suite run again

- Catch-up (states behind the clock, e.g. 24000 states 140 frames back after a fresh lock): the page now steps them itself in
  12 ms slices with a yield between (fb14CatchLoop), and plans the moment they are there. Before, a stretch with no pictures only
  caught up in the plan loop's 2-a-second tries, then stepped the rest at once after 1.2 s. test_v131's case: the first plan
  2.5 s -> 1.1-1.3 s, the longest page stall 322 -> 89-115 ms.
- The share worker's job is split across up to 4 workers (one per spare core) when it has 2000+ states; each slice is scaled by its
  share of the weight and the slices are added (the same answer as one worker; small jobs stay on one).
- The strip publishes the now-line and the aim line (V.stripNow, V.stripAim). test_visual_offset now checks them (the offset
  between them at the beep is the beep offset minus the visual offset, within a frame) instead of printing pixel guesses.
- Tests: run_suite.sh runs every test_*.js (the ~40 added since v140 were missing), PASS / FAIL / SKIP per test and a count. Tests
  whose user log or video is not on the machine exit 77 (SKIP) and name the file. test_route.js removed (its "jr" route is gone;
  test_route_endgame covers the endgame route). test_hpbm reads HPBM_PAGE (PAGE is the timer's page).

## v205: Hallway T2's Spiny Flip thrown with A (console 11-30 14:55: T3 Power Bounce 96%, capped at 3)

The T3 Power Bounce beeped frame 1237 at 96% (window 3, the press read +0.14, on the video too: the target screen closed at 306.45 s,
the first hit 1.65 s later) and capped at 3. The Jr. Troopa -> Hallway stream check put the Hallway lock (45abfeda) on the stream.
Cause: the route's T2 Spiny Flip step (hw_spiny2) still carried the impact frames +138..+170, the aim timer running out; the runner
throws with A (+40..+175, CHG_IMPS, as T1 since the 3 HP work: "the throw is the impact"). On the video both throws hit ~2.45 s
after their confirm. A brute force over T1's impact / guard / shifts, Time Out's shift and T2's impact (scratchpad hw1455/brute.js):
with the guarded Body Slam the video shows, T3's shine fits only T2 impacts +60..+102, and those give 3 hits on every press frame
1236-1238. Now hw_spiny2 takes zw.imps (CHG_IMPS) like T1, and both route steps list +40..+175. Rebuilt from the log (test_v205):
Time Out's plan is live's (485); the leading state gives 3 on 1237 and the plan moves to 1260 (window 5, every leading state 5+).

### v205 also: a carried Final Bowser lock's fresh read is held near a confident press (console 11-30 15:12 Phase 2 T2 / T4)
T2: the carry-fresh read (FB14_CARRY_FRESH) came in 1.7 s before the press with the carry at doubt 0.002: 12000 states rebuilt and
caught up (stalls 155-178 ms in the countdown), and the clock moved a frame under the beeps (beeped 889, read against 890: +1.24).
T4: the same 1.9 s before the press (doubt 0), with its joint fit's 886 ms stall before it. fb14FreshQuiet: while a plan of this turn
is due within FB14_FRESH_QUIET_MS (3 s) and the doubt is under 0.1, the read stops at its next step (placement / joint) and its fits
are not added (fb14CarryFreshHeld). A doubtful carry still takes them (v200's T4). test_v205 B.

## v206: ChargeTime
The page is called ChargeTime (title and header). Under the name, a Category dropdown: Any% (No ACE), Any% (No PW), All Cards,
All Bosses, Reverse All Cards, Glitchless (remembered per browser, localStorage 'chargetime-category'; logged as 'category'). Only
Any% (No ACE) has a route so far: another choice shows a note that the route below is Any% (No ACE)'s. The "JP · Duplighosts · ..."
line is gone; the version sits small beside the name.

### v206 also: cleaner Final Bowser plans, beeps that keep time, the title's colours (console 11-30 15:12 and its video)
- **Phase 2 T3's 169-284 ms plans.** Profiled (scratchpad prof/p3.js: a lever turn with 12000 / 24000 states, the page's own plan loop
  and re-score for 6 s, the kept states a fifth of them as in the run's broad check): a plan 208 ms, of it fb14Sample 76 ms (the broad
  check wrapped every state in Object.create on every plan, so fb14U hashed each again: its cache sat on the wrapper), the broad share
  57 ms, stepping to the clock up to 78 ms. Now: the broad check samples the real states (fb14Sample(L, n, noLw)); states behind by more
  than FB14_CATCH_WORK (80000) state-frames go to the catch-up loop's slices whatever the frames behind (FB14_CATCH_MINF 2); the
  re-score starts the catch-up loop as the plan does (with a plan up nothing stepped them until FB14_CATCH_MAX, then all at once).
  12000 states with the broad check: plan 208 -> ~55 ms, the longest stall in 6 s 214 -> 53 ms (24000: 104).
- **Beeps late by the audio clock.** The video's audio (Desktop Audio / Twitch Stream tracks; the page's 880 / 880 / 1320 Hz squares,
  every series 3.05 s before the log's time) puts every last beep within 25 ms of its plan, except T6: all three 80 ms late. The
  input display: the runner's A lights 50-100 ms before the planned press on every turn (their usual), on T6 at +0 (followed the late
  beeps): the page's "+2.28 frames" was the beeps. The page thread being busy does not move currentTime (checked); the audio clock
  losing time while beeps wait (the audio thread starved) does. shared/beeps.js: the audio-to-page offset is sampled (median of 5) and
  a watchdog moves beeps not yet sounding when it drifts over 15 ms (beepsResync). Share workers: at most 2, 2 cores left free.
  test_v206 A: an 80 ms loss mid-series moves beeps 2 and 3 back on time.
- **Title:** Charge in Super Charge's menu-icon pink (#e87090), Time in the Time Out Star Spirit's yellow (#f0e010) with its brown outline.

## v207 (console 11-30 17:14, v206, checked on its video)
- **Beeps never move once a series has begun.** On the video's audio every series is within ~10 ms of its plan except T6: the first beep
  58 ms late, then v206's watchdog pulled beeps 2 and 3 in by 65 ms (the first gap 443 ms, not 500); the runner pressed on the quicker
  rhythm (the input display: A 133 ms before the press, their usual 50-100) and the read said 1.7 early. It had also moved series by
  15-21 ms on clock jitter. Now: the audio-to-page offset is sampled every 50 ms (the median of the last 300 ms, not a few samples
  minutes old); a drift over 25 ms moves a series only before its first beep, all of it together; a begun series is never touched
  (each beep carries its series, so one already sounded keeps the rest in place). test_v206 A.
- **"On the edge" instead of "failed".** The backup T7 read +1.71 on a 2-frame window and was shown failed; Bowser missed. Against
  the input display the reads scatter ~0.9 frame (T7: A at the runner's usual timing, read 1.2 later). A press whose chance of being
  read within PRESS_EDGE_BAND (0.25 frame) of where the table turns is shown "on the edge · either way" (a probability band first used made every 1-frame window edge; test_v121 caught it) (amber on the strip, ≈ in the
  panel), not ✓ / ✗.
- **T8's Power Bounce plan in short slices.** 'Working out the bounces' ran 120 ms per replan (166-236 ms stalls, ten in the 2 s before
  the beeps). Now FB2_T7_BUDGET 25 ms per pass, the passes chained with a yield (fb2T7Work), each on the window as it is then:
  test_v122's 3000 states plan in 30 passes of ~30 ms (was 15 of ~125 ms), sooner overall.
- Header: the category beside the name (one line); the strip's heading is "Hit Line".
- Lock badge: orange READING SEED while a Charge is read and searched (capture / maps / search), whatever the last seed was (the runner).

## v208: Normal Boots Goombario Final Bowser, phase 2 T2 / T3 / T6 / T7 beeped (emulator; the runner: "make the normal boots route with goombario work")
- **The Super Charge read with Goombario out.** fb2_route/nbg_probe.py renders phase 2's Super Charge from states/boss_2304_nbg_t2menu.st
  (nb_p2_state.py: Normal Boots, Goombario Super, Peach Beam on T1) and feeds it to the page's Charge reader: the true seed on the clean
  runs (1234abcd dd76bb70, 2b7e1516 aa82c4e3, 9e3779b9 b460935e on its rerun); the two misses ran beside an emulator batch (18 % of the
  rays' pictures dropped).
- **The turn model** (charge_live/nbg_model.js, frame 0 = Mario's Super Charge confirm): the arena's bolts (fb2's lightning phases), the
  coin, Mario's Super Charge sparkles (+13 / +16, alive to +58 / +61), Goombario's lever on frame G: Do Nothing (Bowser's AI on G + 13,
  as Lakilester's on the Ultra Boots T6) or his Charge (his own sparkles on G + 14 / G + 17, alive to G + 59 / G + 62; his box left to
  run out: the AI on G + 149; closed with A on P: P + 16), Bowser's AI = pmrng_core.js fbnbAi with the turn's vars (a Close Call needs an
  attack: the Star Rod's shield and the wave fail it), the roll on AI + 52 / 55 / 62. fb2_route/nbg_log.py logged 10 turns (every draw,
  caller and frame; 5 Do Nothing, 3 Charges run out, 2 closed with A): from the seed before frame 13 every frame's seed matches to the
  Close Call roll, and the roll gives Mario's fate (the two rolls under 30, 22 and 27, are the two runs where he lived). The emulator
  state's Bowser had Body Slammed on T1, so T2 could not be a Body Slam (the first fit missed exactly those three runs).
  test_nbg_model.js (fixtures/nbg_turns.json).
- **On the page** (fb2_live.js, route steps with nbg = the turn, nbgMove = the lever): T2 / T3 "Charge; Charge - Close Call" and T6 / T7
  "Charge; Do Nothing - Close Call, No Star Shield" are T6-like steps (turn fb2_k, the T6 reader, chg fb2): the Super Charge locks the seed,
  fb2PlanP plans Goombario's confirm on the model (fb2AInbg) with the T6 countdown, edge rule and strip; Do Nothing is read off the
  Strategies box as Lakilester's, his Charge off the status bar hiding (fb2NbgHide: G + 4, as the Jr. Troopa route's nb_gch; his target
  screen is not the saved Strategies screen, so that close is ignored there). The confirm keeps the dodge states' attack for the next
  turn's Body Slam / Claw flags (FB2.nbgLast; T6 after T5's wave allows both, T2 after the unmodelled T1 weighs the three cases) and moves
  the route on, where the next Super Charge is read fresh (fb2NbgEnter). Blind odds by the turn's vars (fbnbTurnBlind): T2 / T3 30 %,
  T6 / T7 about 8 % (the Star Rod check is 75 % from T4 on). test_v208.js: the page's own frames and Bowser's turn give the emulator's
  outcome on the 8 run-out turns, its plan on the true state aims at a miss, the confirms move the route.
- **End to end** (fb2_route/nbg_e2e.py: renders -> capture -> the built page at 3x time dilation -> its last plan pressed in the emulator,
  and one frame either side; the state's own vars told to the page): T6-type Do Nothing 1234abcd 89% (lived on -1 / 0 / +1), 2b7e1516 50%
  (all three), 0badc0de 77% (all three); T2-type Charge 9e3779b9 52% (all three), c0ffee11 60% (hit on 0 / +1, lived on -1; a
  1.15 s plan under load, 403 pictures late). 4 of 5 beeped presses dodged. A sixth, a5a5a5a5 Charge 55 %, planned 0.01 s before its press: hit.
  The Charge plans took ~2 s each (400 hypotheses x 3 flags, each frame re-running his 149-frame Charge): now one run per frame for every
  flag (NBG.turnMulti), kept across replans, 150 hypotheses: 495 ms on 900, replans 123 ms (test_v208 D). Rerun (Charge only): 9e3779b9
  66 % lead 2.7 s hit (lived on -1), c0ffee11 63 % 5.3 s lived (-1 / 0; hit on +1), a5a5a5a5 50 % 1.6 s hit, 5eed0fb2 91 % 4.5 s lived:
  2 of 4, against 2.7 the plans claimed. Do Nothing 3 / 3, Charge 3 / 7 over both runs.
- **T4, T5, T8 too** (the runner: "continue on everything"; "it does survive dodges wave"):
  - T4 "Charge; Headbonk x2" (fb2_route/nbg_log.py headbonk, Goombario's charge written to 6: three Charges, +2 each, measured): his two
    hits' 10 sparks on G + 47 / + 73, Bowser's AI on G + 125; 4 turns exact to the roll (fixtures/nbg_turns.json). Its target A is read off
    the bar (G + 4) as his Charge. Bowser's T4 choice: the Star Rod (75) and the wave (75, charged) fail it.
  - T5 "Jammin' Jelly - Close Call Wave" (fb2_route/nbg_t5_log.py; Mario charged by a real Super Charge: a charge written to RAM has no
    "charged" flag and the game clears it, which first looked like the Jelly clearing the charges - it does not, 3 before and after): the
    Jelly's 10 sparkles of (359, 10, 10) on J + 118, Goombario's Do Nothing (G), Bowser's AI on G + 13; the wave: 1 draw on AI + 29, its
    particles from AI + 66 (5, 10, 15 draws), the Close Call roll on AI + 72. 8 turns with T5's vars (all Star Rod) and 8 with the wave
    likely (Star Rod aura and TurnsSinceShockwave 6 written: 5 waves exact to the roll, the two under 30 the two dodges; 3 Lightning Blasts,
    roll on AI + 99) (fixtures/nbg_t5.json). No Super Charge on T5: T4's dodge states are carried (fb2NbgJelly: the Jelly read off the bar,
    FB14_HIDE.jelly), each with its own lag, and the Do Nothing beeped for a dodged wave only (a dodged normal attack would leave T6 / T7
    a wave chance). Blind about 6%.
  - T8 "Bounce x6" from T7's dodge states (fb2PBnb): Normal Boots Power Bounce, first hit d + 45, cap rolls d + 70 + 26 k (120, 72, 43, 25,
    15 ...), each passing roll's hit on the next frame, 11 sparks a hit at damage 9+ (Mario's charge 15: five Super Charges, kept through the
    Jelly and the dodged wave); fb2_route/nbg_pb_log.py (charge 15 written in the attack's own turn): 3 Power Bounces exact through the last
    roll, hits 5 / 3 / 3 as the model. Goal 6.
    End to end T7 -> T8 (fb2_route/nbg_e2e8.py: the T7 Do Nothing beep pressed, Bowser's turn, the T8 target screen, the page fed it all from
    the T7 Charge, its T8 plan pressed, the action command on every bounce; Mario's charge 15 written at the T8 menu): 1234abcd T7 92% dodged,
    T8 51% -> 6 hits (4 / 5 a frame either side); 2b7e1516 T7 55% dodged, T8 77% -> 7 (5 / 5); 0badc0de T7 77% dodged, T8 93% -> 5 (6 on the
    frame before). With the Charge reruns (two misses that lived a frame early) this may be a 1-frame offset between these renders and the
    page's clock; console logs will tell.
- Phase 1 stays untracked (not manipulated on the route).

### v208 also: Normal Boots Hallway T3-T5 carried, T5's Power Bounce from the carry (the runner: "do jr troopa and hallway Bowser with normal boots as well")
- Jr. Troopa on Normal Boots was already carried and beeped T1-T7 (v85-v112: JR_SEQ_NB); unchanged.
- The Hallway's tracker ended at T2's Time Out (v109: "T3-T5 untracked"), so T5's Power Bounce needed a shine lock in its menu. A new
  state with the route's loadout (states/boss_2302_nbhw_menu.st: boss_battle_start_setup.py 2302, AC=1 PARTNER=1 BRANK=1
  BADGES=10c,e4,112,11f BOOTS=0 FP=10 HP=10 ITEMS=93,a3,95,95 NOFS=1 STARBEAM=2 SUF=_nbhw; the old boss_2302_goomba state has no Star
  Spirits) and nb_cc/hw_route_log.py (the route played with every draw logged: T1 Close Call, T2 Time Out landing, T3 Maple Syrup, T4
  Super Charge, Goombario's Charge every turn, T5 Power Bounce): Bowser STOPped on T2-T4 draws nothing after Goombario's box A (his
  next menu 28-63 frames later), and the page's existing pieces give every frame's seed from the Time Out confirm to the T5 target A
  (2004 frames: Time Out = hw_to, Goombario's Charge nb_gch, Maple Syrup nb_syrup, T4's Super Charge hw_charge), then hwpb6n gives
  the 5 hits the emulator got. test_hw_nb_route.js (fixtures/hw_nb_route.json).
- HW_SEQ_NB goes on past Time Out: T2 Goombario's Charge (nb_hwstop), T3 Maple Syrup and Charge, T4 Super Charge (counted from the bar,
  not read: a step with a Charge reader takes no shine lock) and Charge, T5 Power Bounce (hwpb6n). The T5 step plans from the carry
  (jr 8, seq nbhw); with no carry its shine lock is there as before (test_nb_route).

## v209: Goombario's Charge rays, a second seed read (the runner: "if this could help pin the seed further ... it would seem worth having")
Goombario's Charge is the same effect as Mario's Super Charge: the debug core's rand_int log (fb2_route/nbg_log.py) shows the
same callers in the same order, two energy_in_out effects (one rand_int(360) and 10 x (10, 10) each) on his confirm G + 14 and
G + 17 (Mario's: + 13 / + 16), centred on him (-95, 15, 0) instead of Mario (-85, 18, 0). `fb2_route/gch_render.py` renders a turn
with both and logs the camera: his Charge has a camera of its own that zooms in on him (steady G + 20 .. G + 47, then it swings
back), the same on every run and the same in Final Bowser and Jr. Troopa (`readouts/data/charge_cams_goombario.json`, frame 0 =
G + 14; the Hallway's too: gch_render.py on states/boss_2302_nbhw_menu.st, all 48 cameras equal to the table, centre (-95, 15, 0)).
- Searched alone over all 2^32 seeds (charge_live/tools/harness.c on the page's own maps), his rays put the true seed first: Final
  Bowser 1.41x and 2.36x (Mario's on the same turns 3.59x / 2.72x), through the capture simulation 2.17x, Jr. Troopa 3.30x.
- His burst barely lights the screen (+5.7 at most against Mario's +50), so the reader cannot trigger on it; it does not take his
  burst for the next turn's Super Charge either (the camera's swing back gives one picture at +9.5, which the false-trigger check
  drops 0.4 s later). The pictures are placed by the page's clock from the confirm it already reads off the status bar: frame n of
  his rays shows on the picture of clock frame G + 14 + n + 1.
- **The read** (`charge_live/gch_live.js`): from the confirm read on, every picture to the rays' end is kept; for each confirm frame P
  the page still holds (weight >= 2 %), the pictures placed for P, the ray maps (the page's chgMapsGen with his camera) and each
  state's seed before his rays scored (the kernel's q scores, one worker). A wrong P misplaces every frame: the true seed scores
  17-50 % less one or two frames off, so the read gives the confirm frame, not only the seed. Each (P, seed) gets the likelihood
  exp(10 (score / best - 1)); a read whose best is under 1500 (the true seeds 4254-8745, wrong ones ~400) changes nothing.
- **Final Bowser** (fb2_live.js fb2GchStart, Goombario Charge turns T2 / T3): each state's seed from the model to G + 14 and that
  frame's bolts; the dodge states (FB2.t7) are reweighed; `fb2Gch` logs the rays' confirm frame against the status bar's and the
  plan's. In wait mode the beeped press is his confirm, before his rays: the read cannot change that turn; the next turn starts
  with a new Super Charge lock.
- **Jr. Troopa / Hallway** (jr_live.js jrGchStart, every nb_gch confirm: Jr. T1-T4, Hallway T1-T4): each state split on his confirm
  is tagged with its seed at the start of G + 14 (his effects are that frame's first draws; the core matches the emulator's every
  frame through three of his Charges, test_hw_nb_route.js) and the tag goes with its later splits; the read reweighs the tracker's
  states. This is where it counts: Jr. T3 (Maple Syrup, no Super Charge) plans from T2's carry, and the Hallway's Time Out and T5
  Power Bounce from T1's through his T2-T4 Charges. `jrGch` logs the same comparison.
- The press correction still learns from the status bar's read; the logs now carry the rays' frame beside it, so console runs can
  show whether the bar's read is off before anything changes.
- test_v209.js (fixtures/gch: the capture-simulated pictures of one Final Bowser turn): the true (P, seed) among P - 2 .. P + 2 and
  seeds 3 steps either side (next seed x1.49, next P x1.16); no true seed reads at 0.08 of it; a clock one frame on moves the read
  one frame; the page wiring.
- **Not verified**: no page run end to end (this machine has 4 CPUs: the page fell 13 s behind the capture replay, so its reads were
  not real time); nothing on console. A console log of a Normal Boots run shows `gchRead` / `fb2Gch` / `jrGch` with the rays' frame.

## v210: categories, Normal Boots Hallway T3 / T4 steps, Duplighosts wording, a wider page
- **Category** (the runner: "all of the current fights should only show up when the any% no ace tab is selected, the other
  categories will have other fights"): any category but Any% (No ACE) hides every fight panel and the route (body.cat-other) and
  shows "No fights for <category> yet"; a switch away stops watching, Start watching does nothing there. Settings and press
  corrections stay (localStorage). test_v206 C.
- **Normal Boots Hallway T3 / T4** (the runner: "turn 3 and turn 4 should be tracked since they both have charges that could be read"):
  they were carried since v208 but had no steps (the route sat on T2 until T5). Now steps of their own (jr 5 / jr 7: each turn's
  Goombario Charge confirm), no roll (Bowser STOPped); T4's step reads the Super Charge (chg nbhw, rearmed by T3's Goombario Charge):
  jrLock relocks / cross-checks the carry as Jr. Troopa's T2 / T4 Super Charges do. Goombario's Charges on T2-T4 are read by his rays
  (v209; the Hallway's camera for them rendered: equal to the table). T5 keeps no reader (its shine-lock fallback). test_v210.
- **Normal Boots Duplighosts** (the runner: "the same as the ultra boots one with an added turn 3 that just says jump x1"): the
  Ultra Boots Charge route's turns word for word, then "T3: Jump x1".
- **Normal Boots Jr. Troopa / Hallway turn texts**: the "[3HP, 5FP]" brackets removed (the runner).
- **Layout** (the runner: "more room on the right"): main up to 1040 px (at least 860 beside the route), the route sidebar up to
  500 px, the route list larger, the camera preview's column wider. The preview's size does not change the Charge read: chgGrab
  draws the video itself into its own 640 x 480 raster; the preview is a fixed 640 x 480 canvas scaled by CSS.

## v211: Normal Boots Duplighosts aim at all 4; Press A closes Goombario's box (console 2026-12-01 16:06)
- The run: Duplighosts locked (3+ plan 77%, all 4 28%), 3+ copied. Jr. Troopa: every Super Charge locked or cross-checked, and
  Goombario's rays (v209) read on all four of his Charges: confident (scores 5784-6828, next seed x1.74-2.25, next frame x1.12-1.42),
  the rays' confirm frame equal to the status bar's every time (no offset on Jr. Troopa). Hallway T1's Super Charge did not lock.
- **Duplighosts on Normal Boots** (the runner: "it is super important to get the 4 transform ... in a multiple frame window"): the
  Do Nothing aims at the likeliest all-4 frame with the press spread up to 3 s past the base window (DUP_NB_LATER_S, the earliest
  within DUP_NB_TOL 0.03 of the best; any goal but "3+ safe"). 400 Charge-locked seeds, the runner's spread (rms 1.77): all 4
  22.7% -> 48.6%, 3+ 76.9% -> 68.3%, the wait into the window 0.5 -> 1.8 s. Ultra Boots unchanged.
- **Press A on the beep is the Normal Boots Close Call default** (the runner: "waiting around for that long for it to close on its own
  like 4+ times will be too slow"): confirm Goombario's Charge whenever, then A on the beep closes his box (as Cloud Nine's skip on
  Final Bowser T1). Saved "Wait it out" settings move to Press A once (tot-nbccA). About 4.4 s saved a Close Call turn, about 5
  points lower with +-1-frame presses (README v85 table). The no-roll turns (Jr. T1, Hallway T2-T4) say to close his box right away.

## v212: Final Bowser (Normal Boots Goombario) T4 -> T6 skip fixed (console 2026-12-01 16:17)
- The run: T2's first Super Charge no lock (the Mario check failed: NCC 0.10), a retry locked (3.09x), but Goombario's Charge was
  confirmed on +127 before the beeps (plan +191, 82%): Bowser hit. T3 locked (2.94x), plan +240 (56%, a 2-frame window), confirmed
  2.15 frames early by the bar (the rays: 3 early, 1.23x): hit. T4's Super Charge no lock (best 1.07x). Then T4's Headbonk target A
  (off the bar) moved the route to T5 and that target screen's close, 4 frames later, was taken for T5's Do Nothing: the route
  skipped T5. Now a Goombario step ignores a confirm within FB2_NBG_SAME_MS (1.5 s) of the one that moved the route onto it.
  test_v211.

## v213: re-reads for Normal Boots Hallway T1 and the Goombario Final Bowser turns
- Console 16:06 Hallway T1 (nbhw): no lock (best 1.02x) and no re-read: CHG_PRESS had no nbhw entry, so chgLockBy was 0 and
  chgRetryTime refused every re-read. Replayed (chgReplay, the kept pictures), the first re-read locks: 9a2f4ab4, 6687, 3.92x. Now
  nbhw has Jr. Troopa's 12 s (the same turn shape: Super Charge, then Goombario).
- Console 16:17 Final Bowser T4 (fb2, Normal Boots Goombario): no lock (best 1.07x), no re-read (fb2 had no entry either). Replayed,
  the first read itself locks (52727cfb, 5116, 3.47x): live, the search began on the early maps while pictures were still coming in
  and the end of the capture had late frames (gaps to 46 ms). Now the Goombario turns get 12 s (Ultra Boots T6: still none), and a
  first search begun on the early maps is re-read once on the same placement with every picture (chgNextG, info.full).
- Final Bowser T2's first capture (Mario check NCC 0.10) does not lock replayed either, with or without re-reads.
- test_v211 4.

## v214: Press A on Final Bowser T2 / T3 (Normal Boots Goombario) (the runner: "yes add press A to final bowser too")
- With Press A (the Normal Boots Close Call setting, the default since v211), T2 / T3 work as Jr. Troopa's: after the Super Charge lock
  nothing is beeped ("confirm Goombario's Charge whenever"); the bar hiding gives his confirm G (fb2BoxOpen: the read's shifts x the
  lag, as fb2SetP's); his box A is planned on G + 73 .. G + 132 (an A before does nothing, after it the box ran out) and beeped
  (lever boxA); the bar coming back for 3 frames reads the A (NB_BACK_H = 6, as Jr. Troopa's; not seen by the box's end + 60: the
  plan's frame) and the turn goes on as before (fb2Confirm -> fb2SetP with the box A, -1..+1, in every state; the route to T3 / T4).
- The model: Bowser's AI on the A + 16 (nbg_model.js; fb2_route/nbg_log.py: 2 emulator turns closed with A, exact to the roll).
  fb2BoxLucky runs his Charge once per (hypothesis, G), then a frame at a time (the A only moves the AI): equal to the model's own
  turn on all 81 box A frames of the 5 fixture turns, and to the emulator's outcome at each real A / run-out. The runs are made
  between pictures (fb2BoxPrep, 6 ms slices, 40 hypotheses: the page holds under 30 ms at a time while his rays are captured; the
  plan about 1.4 s after his confirm), the plan then from cache (~10 ms).
- His rays' read (v209) starts at his confirm (fb2GchStart on the held states x confirm frames), its reweighing applies to the
  turn's states made at the box A (FB2.t7.gchC).
- Wait it out keeps v208's flow (the bar hiding is the confirm). test_v214 (test_v208 sets Wait it out).
- Not verified: the bar's return after his box A in Final Bowser (Jr. Troopa's NB_BACK_H taken; console 16:06 Jr. Troopa read it
  off the bar: nbBoxA how bar), nothing on console.
  Verified later (emulator, 2026-12-03, fb2_route/nbg_log.py 'dis', boss_2304_nbg_t2menu, A on the box at G + 75 / 80 / 100 / 125):
  gStatusBar.disabled goes on at G + 3 and off at **P + 5** every time, as Jr. Troopa's: NB_BACK_H = 6 holds for Final Bowser.

## v215: console 2026-12-01 16:51 (v214): the Press A switch saved, Hallway T3 / T4 counted, Duplighosts all 4 under doubt
- **The run was on Wait it out** (the log's settings: nbcc wait): v211-v214's one-time switch to Press A set the menu but never saved
  it, so the next load read "wait" back with the switch marked done. The runner confirmed Goombario's Charge right away (as Press A
  asks) 70-83 frames before the wait-mode beeps: every Close Call failed. Now a second one-time switch (tot-nbccA2) moves "wait" to
  Press A and saves it (saveSettings after loadSettings). test_v215 1.
- **Hallway T3 / T4 not identified**: Time Out's hide was held (the bar up 40 s on its screen after T1's death) and then dropped
  as a reset: the bar stayed gone 13.6 s (Time Out, Bowser stopped) against JR_ENTRY_GAP 12 s. Every later confirm was counted one
  behind (the video: 417.1 was Goombario's T2 Charge, read as Time Out). Now a held hide counts whatever the gap when a target screen
  closed with it (V.lastClose within 400 ms) or when the expected confirm is Time Out. And a no-roll Goombario Charge (Jr. T1,
  Hallway T2-T4) moves the route at his confirm (his box A still read). test_v215 2-3.
- **Duplighosts (Normal Boots)**: the read held 10 first-coin frames (16 groups): no frame gave all 4 for most states, so v211's
  rule (an all-4 frame for most states) fell back to 3+ (all 4 3%). Now the likeliest all-4 frame with the spread over all states,
  when 10%+ (DUP_NB_MIN4). 400 seeds with 10 first-coin frames held, truth one of them: all 4 39.1% (Ultra Boots 19.7%), 3+ 64.0%,
  1.7 s wait. test_v215 4.
- Time Out "worked on a fluke": no lock on Hallway T1 this time was not the cause; T1's Super Charge locked on its re-read (v213),
  T1's Close Call failed (wait mode), the carry ended at Mario's death, so T2's Time Out had no seed to plan from.

## v216: Final Bowser T7 Power Bounce plan on many states (console 2026-12-01 17:01, Ultra Boots, page v214)
- The run: Duplighosts 3 (the plan's 3+ goal, all 4 0.03%), Jr. Troopa T2 pressed 2.45 frames early (the relock kept the planned frame;
  its press time on the new clock was 8 ms from the old: the beeps were right), Hallway and Phase 1 on the beeps, phase 2 T1's lock
  came 9.1 s after the rays (the gap history's window from Phase 1, 31966 steps, as placed then a frame early: the second locked) after
  Cloud Nine's skip window; T2-T4 dodged; T6 dodged; **T7 never planned**: 1321 seeds at the T6 lock x the read's shifts x the lag =
  19953 states, 6734 after the dodge; 'working' from 816.7 s to 845.0 s; the runner pressed unbeeped at 836.7 and got 3. The page lagged.
- Why: each state's Power Bounce row covered FB2_PB_AHEAD (60) frames past the window and was rebuilt from Bowser's T6 turn (~1000
  idle frames, then a bounce chain per frame) once the clock passed it; on a busy page the first rows ran out before the last were made.
  And the coin check (fb2Prune) on 6734 states took ~100 ms a replan, four replans a second.
- Now: the dodge states are drawn by weight down to FB2_T7_KEEP 1500 at the T6 confirm (fb2Resample: each an equal share); the T7
  plan runs on FB2_T7_MAXS 400 drawn by weight (was the heaviest 1500: of 19953 near-equal states that left most of the weight out);
  each row keeps its state at its end and grows a frame at a time as the window moves, under the replan budget. test_v216: 6734
  states on a busy page (8 ms of work every 16 ms), the plan in ~1.1 s, the drawn 7 share 0.102 against all states' 0.096, a grown
  row = one made at once, a 1321-seed T6 lock -> 1500 states.
- Phase 2 T1's frame-early retry first: 140 console stream locks, 136 as placed, 4 a frame early (all with the trigger fit <= -1.35, but
  most fits that low locked as placed): no reorder.

## v217: console 2026-12-01 17:20 (Normal Boots, v215; the times between fights accurate: a baseline)
- The run: Duplighosts all 4 (v215's all-4 aim, 47.5%); Jr. Troopa perfect (89.96 s; Ultra Boots partnerless 75.36 s) and the Hallway to
  T5 with no beeps, the runner following the faded timeline; T5 5 bounces (6 needed); Final Bowser's route ran ahead through Phase 1.
- **Press A gave no beeps**: every box-A plan (Jr. T2 / T4, Hallway T1) was cancelled the moment it was made by planScreenLost (the
  step's target screen "lost" for over 1 s: the runner is in Goombario's box, not on a target screen). Box-A plans (nbK, lever cancel,
  the FB box plan) are exempt now.
- **Hallway T5 never planned live**: hwpb6n was not in makePlan's carried-seed list (Time Out, hwpb4, the Duplighosts', Jr.'s), so the
  step fell through to the shine-lock path; v208's tests planned it through zwPlan directly. Added (and KEY_LATER_S 3 s as hwpb4).
- **Jr. T7 (Normal Boots)**: jrpb5n aimed at a 6 with 5+ beside it (the 'free' goal's six); the runner: only 5 is needed. It aims at the
  widest 5+ window now (safe3); the step says 5+.
- **Final Bowser (Normal Boots Goombario)**: no Phase 1 step, so after the Hallway the route sat on phase 2 T2 through Phase 1: Phase
  1's Super Charge reads and Goombario's bar hides moved it on (438, 552, 578, 769, 794 s), the runner stepped back by hand again and
  again. Now Phase 1 is a holding step (fbnbP1, the fb2 reader on): a read with Mario where Phase 1 has him (Mario check under
  FBNB_P2_NCC 0.6; console 0.15 / 0.17) is dropped and the step held; the first with Mario where phase 2 has him (0.89) moves the route
  to phase 2 T2 with that read (no reset on the way in); bar hides on the holding step move nothing. test_v217.

## v218: console 2026-12-01 18:09 (Normal Boots Hallway, v217)
- T1 Press A Close Call 52% (the box A, 0.53 late, dodged), Time Out 95% on the beep, T5's Power Bounce planned (82%, 3 frames) and
  pressed 0.03 frames off it, yet the bounce was bad: the carry was already wrong by T2. Goombario's rays on T2 / T3 read confidently
  (5941 / 7407, confirm a frame after the bar) but the (frame, seed) they picked was in none of the states the page still held
  (jrGch bestShare 0 / 0; every earlier run: 0.6-0.99 after the reweighting). Not found yet where the carry broke (T1's box A, or Time
  Out and Bowser's stopped turns).
- The first event: a held hide from the attempt before (120 s back) kept as Time Out by v215's rule; the battle entry put the route
  back. Now the Time Out exception only holds for gaps under JR_TO_GAP_MAX (30 s; Time Out's own ~14 s).
- jrGch / fb2Gch logged the turn under "t", overwriting the event's time: now "turn".
- Press A against Wait it out on the Close Calls, console plans so far: Press A 45-61% (mostly 1-frame windows), wait 65-92%. The box
  A has to be planned around the confirm as the bar read it (-2..+1 frames), splitting the states; his rays pin the confirm (v209) but
  their read ends ~G + 110, too late for the box's G + 132 with the 1.5 s beep lead.

## v219: Hallway T1's Close Call odds at the runner's pace; wait-mode Close Calls look 3 s ahead
- fb2_route/hw_t1_odds.js: the page's own plans on model games at the console logs' pace (the T1 lock on its re-read, 157 frames after
  Mario's confirm, or a first read, 108; 3 first-coin frames held; the coin from frame 100; Goombario confirmed on 112 for Press A, the
  box A no earlier than the lock + 1.5 s; the press 25/50/25 over -1/0/+1). Real chance (page's claim):
  | | lock at 157 (300 games) | lock at 108 (150 games) |
  | Wait it out, 1 s ahead | 85.4% (78.9%) | 79.2% (71.4%) |
  | Wait it out, 3 s ahead | 94.1% (87.5%) | 90.7% (81.8%) |
  | Wait it out, 5 s ahead | 89.5% (91.4%) | 87.3% (85.1%) |
  | Press A | 70.8% (61.8%) | 71.8% (64.3%) |
  (5 s is under 3 s here because the simulation stops feeding coin at the lock; live, the coin keeps narrowing the states.) With the
  seed known exactly the ceiling is 96.5% (the console's 0 / 1 frame lag stays unknown).
- KEY_LATER_S: hwcc_gchw and jrcc_gchw (the wait-mode Close Calls) look up to 3 s past the base window when the first pick is under 90%.

## v220: Normal Boots Hallway T1 without the Close Call (the runner: "just heal and take a hit ... T1: Super Charge; Charge")
- The runner's call: healing and taking the hit costs 7 s at most and never fails, against the Close Call's waits for 91-94% at best
  (v219). T1 is "Super Charge; Charge" now: no beep; Goombario's box closed with A right away; Bowser hits Mario (out of Danger: no
  Close Call roll).
- The carry goes on through the hit with the Ultra Boots T1's model (the runner: "copy a lot from the ultra boots route"): pmrng_core.js
  nb_hwhit = Bowser's AI on the box A + 16 (nb_hwcc's measured frame) and bowserT1 without Danger (Body Slam / Claw Swipe / Fire Breath
  draws, measured on the Ultra Boots T1 at 10 HP, 18 emulator runs; unguarded). The two pieces were measured apart, not as one turn.
  test_v220: 30 model games, Time Out planned from the carry in 29, works in 28 of them. A guarded hit draws less (Body Slam / Claw):
  the coin would then not fit; not modelled.
- test_nb_cc_page / test_nb_route: the Hallway T1 Close Call checks retired (test_v220 has the new T1).

## v221: Hallway T1's hit guarded; Final Bowser Press A freeze / crash / leftover step (console 2026-12-01 18:29, page v219)
- The runner: "you have to guard the butt and claw attacks because butt takes your abilities away, and claw has poison animation that wastes
  time". nb_hwhit is guarded now (bowserT1's guarded branch: Body Slam / Claw Swipe only their 10 x rand(359); Fire Breath draws nothing).
  test_v220: Time Out planned from the carry and works in 30 / 30 model games. The step says to guard.
- Final Bowser T2 Press A (the run): the box A plan 58% (1 frame), read off the bar 2.18 frames early (not known yet whether the press or
  the bar's return offset, NB_BACK_H taken from Jr. Troopa). (Later: the offset is right, emulator P + 5 as Jr. Troopa's, v214's note; the early
  read was the press or the capture.) Then fb2SetP built 75302 states (1182 seeds x 13 confirm frames x the box A's
  3 x flags) and held the page 6.5 s; the capture restarted; on the route move the reader was reset and fb2Frame read the clock it had just
  lost (frameError). Now the box-A turn builds its states on FB2_BOX_HMAX seeds drawn by weight and the box plan's confirm frames (test_v214 E:
  a 1182-seed lock, 211 ms), and fb2Frame stops when the box A has reset the reader.
- The route was on T2 from the attempt before: a bar hide 543 frames after a Super Charge moved it to T3. His confirm comes ~120-350 frames
  after the turn's Super Charge: a hide past FB2_NBG_CMAX (450) is not counted.

## v222-v223: Normal Boots: no P1 bounce menu; the runner's new Goombario phase 2
- v222: the "P1 bounce" menu is hidden on Normal Boots (the runner: "we're too weak for that to matter").
- v223 (the runner: "having to peach beam twice is really slow, so that should be a higher priority than the close calls happening"):
  phase 2 is T1 Peach Beam; Charge / ★T2, ★T3 Charge; Charge - Close Call / ★T4 Charge; Headbonk x2 - Close Call, No Star Shield /
  ★T5 Repel Gel; Do Nothing - Wave? No Star Shield / ★T6 Jammin' Jelly; Do Nothing - Wave? No Star Shield / ★T7 Charge; Do Nothing - No
  Star Shield / T8 Charge; Do Nothing - No Star Shield, No Wave / ★T9 Bounce x6 (Mario on 1 or 3 HP from blocked attacks). The wave on
  T5 or T6 (T6 better: no wave on T8); Life Shrooms on the later turns as needed.
- T2-T4 stay beeped (v208 / v214). T5-T8 are not modelled (Repel Gel, the Jelly turn here, Bowser's blocked hits in this fight, the
  branches): no steps, nothing beeped; T9's step says it has no carried seed. The old T5 Jelly / T6-T7 Do Nothing / T8 models stay in
  fb2_live.js (test_nbg_model). Turn-level stars (timed / star) for turns with no beeped step. test_v110 / test_v208 / test_v211 /
  test_route_texts follow the new route.

## v224: Normal Boots Goombario phase 2: T7 / T8 beeped (emulator, 2026-12-03)
- fb2_route/nbg_route_log.py plays the runner's v223 route in the emulator from the T2 menu (MODE=make: T2 / T3 Super Charge +
  Goombario Charge, T4 Super Charge + Headbonk, T5 Repel Gel, T6 Jammin' Jelly, Bowser's wave on T5, T6 or not yet) and logs T7-type
  turns (MODE=turn). nbg_turn_check.js checks each against charge_live/nbg_model.js: 29 / 29 popup turns and 5 / 5 Do Nothing turns
  exact, seed by seed, to Bowser's choice and the Close Call roll (4 seeds, the wave on T6 and on T5). fixtures/nbg_t7.json.
- Bowser's wave KOs Goombario for 3 turns, so with it behind him (T5 or T6) there is no Goombario move on T7 / T8. The lever is
  Mario's Super Charge "+3" popup: an A on popup frame K (from the Super Charge confirm) in 77..136 runs Bowser's AI on K + 40; a
  press earlier or later does nothing and the popup runs out at 137 (AI on 177). The same window as the Ultra Boots route's.
  With no wave yet, Goombario is up and his Do Nothing is the lever (as T2-T4).
- T7 goal: no Star Shield (and not Recover); T8: no Star Shield and no wave. Blind odds: T7 about 24 %, T8 about 24 % with the
  wave on T6, about 5 % with it on T5 (a wave possible again).
- Settings "Bowser's wave" (Normal Boots Goombario only): T6 (default) / T5 / not yet. It sets Bowser's wave counter for T7 / T8
  and whether the beep is the popup A or Goombario's Do Nothing.
- The popup close read (fb2SeenK -> fb2NbgSeenK) moves the route T7 -> T8 -> T9; a popup not seen is taken as run out.
- T5 / T6 and T9 are still not beeped: T9 needs Bowser's T8 attack (guarded, a Close Call or a KO + Life Shroom) carried to it.
- test_v224 (model exact on the fixture, the page's AI at the real popup A, fb2PlanK aims at a no-Star-Shield frame, the route
  moves, the setting); test_v110 follows the starred T8.

## v225: Normal Boots Goombario phase 2 complete: T5, T6 and T9 beeped (emulator, 2026-12-03)
The runner: "Complete phase 2 with normal boots". Every phase 2 turn from T2 to T9 now has a beep.
- **T9 (Bounce x6)**: T8's states are carried through Bowser's T8 attack to T9's menu (nbg_model.js after()). fb2_route/nbg_after_check.js
  checks 21 / 21 turns to the menu: Close Call dodges (no draws, the menu at the roll + 101 / 134 / 83), guarded hits (10 sparks on AI + 64 /
  69, Mario at 3 or 1, the menu at AI + 126 / 144 / 160), unguarded hits, KOs and the Life Shroom's revive (r0 = AI + 58 / 63 / 51, energy
  on r0 + 205, bursts on + 265 / + 305, sparkles on + 360..395, the menu at r0 + 406). T7's close gives T8 Mario's HP shares (FB2.nbgHp).
  The Normal Boots Power Bounce (fb2PBnb) is exact on 16 emulator bounces from T9 menu states (fixtures/nbg_t9pb.json). fb2PlanT7 plans T9's
  target A from those states. Blind: 6+ bounces about 8 %.
- **T5 (Repel Gel; Do Nothing)**: there is no Super Charge to read on T5, so T4's dodge states are carried to the Repel Gel's A, read off the
  bar hiding (FB14_HIDE.jelly, as the Jelly). nbg_route_log.py ITEM=97 logged 18 T5 turns: Repel Gel draws nothing of its own, Goombario's
  Do Nothing puts Bowser's AI on G + 13, all 18 exact to his choice. Repel Gel makes Mario transparent through Bowser's T5 and T6 turns, so
  there is no Close Call roll and his Claw / Body Slam / Fire Breath miss with no draws: T6's menu comes at AI + 146 / 154 / 190. His wave KOs
  Goombario alone: 1 draw on AI + 29, 9 particles (one every 2 frames from AI + 66, 5 draws on every even frame for 30 frames), 8 sparks on
  AI + 76, the menu at AI + 202. 14 / 14 carried turns are exact to T6's menu (NBG.after with repel). The Star Rod is not carried.
  Goal: no Star Shield (the wave is fine). At T5 the Star Rod is about 75 % of frames and the wave about 20 %.
- **T6 (Jammin' Jelly; Do Nothing)**: T5's states go on from T6's menu. With Goombario up, the Jelly's A is read off the bar, its 10
  sparkles (359, 10, 10) land on J + 118 and his Do Nothing is the lever, as T5's. With Goombario KO'd by T5's wave there is no partner turn:
  Bowser's AI comes on J + 177 (5 / 5 logged turns), so the Jelly's own A is the lever. It is planned on T5's wave states the same way T9's
  bounce is (fb2PlanT7 with fb2NbgJGoal), and the Jelly read moves the route to T7. 9 T6 turns are exact (nbg_item_check.js).
- Settings "Bowser's wave" now follows the carry. T5's carried states 80 %+ the wave → on T5 (T6 beeps the Jelly's A), 80 %+ a miss → back to
  T6. T6's Do Nothing 80 %+ the wave → on T6, 80 %+ not → not yet. In between, the setting is left alone (fb2NbgWaveUnsure in the log): the
  read's shifts can disagree, and test_v225b had a 0.53 share that turned out to be a Body Slam. The runner sees the wave and can set it.
- States that differ only in when Bowser's choice fell (the read's ±1 shifts, the same attack) reach the same seed later on (one
  sequence, the same number of draws), so the Jelly carry merges them.
- Tests: test_v225 (T8 → T9 carry, the T9 bounce); test_v225b (the item fixture, fixtures/nbg_items.json; the page's T5 carry, plan and
  close carrying the true state to T6's menu; T6's two levers; the logged T6 states); test_v110 counts 8 beeped steps (T2-T9).

## v226: Phase 1 / phase 2 T2 reader re-armed after the Hallway (Normal Boots); the Boots setting as two rows (2026-12-03)

- Console 2026-12-03 15:15 (v225, Normal Boots Goombario, from the Duplighosts): the Hallway T4 Charge lock left the reader `locked`
  (frames go only to the coin tracker) through the Hallway's T5 Power Bounce, Phase 1's holding step (`fbnbP1`) and phase 2 T2. No
  Super Charge was triggered from 408 s to 821 s, not even Phase 1's own. The runner stepped to T2 and then to T3 by hand, and only T3's
  step change reset the reader. The v188 / v194 re-arm covered Hallway steps once the Hallway was done and `fbp1` steps with the `hw`
  profile, but not the Normal Boots Final Bowser steps (`nbhw` profile). `chgNbFbStale()` now resets a Duplighosts / Jr. Troopa /
  Hallway lock on any Normal Boots `chg: 'fb2'` step. A Final Bowser lock there stays.
- Same log, checked against the video (the page's beeps are on audio track 1 of the recording; tPress − last beep = 56.38 ± 0.01 s on
  every plan, so the beeps played on time despite the stalls):
  - Jr. Troopa T4: the HUD came back 200 ms after the last beep, against 167 ms on T2 (read −0.54). That is one game frame later, so about
    +1.5 frames (±1), against the page's +2.45. Jr. Troopa hit Mario either way.
  - Phase 2 T3's box A went in on the first beep (planned 244, read 196.95).
  - Hallway T5's 5 cap: T5 was planned from a fresh T4 lock (q 30, cross-check agreed). T4's Goombario rays read (P 114, ratio 1.92)
    matched only a carried state of near-zero weight (`bestShare [0, 0]`). The rays most likely saw the true state, one frame further
    on than the page's. Open: Jr. T3 had `bestShare [0, 0]` too, and its press worked.
- The Boots setting: two rows with a check (Normal Boots on top, Ultra Boots the default) instead of a dropdown. The hidden `s-boots`
  select still holds the value (settings, tests).
- Test: test_v226 (the re-arm on Phase 1's holding step and phase 2 T2; a Final Bowser lock and a Hallway lock stay; the next bar
  hide arms with the fb2 profile; the Boots rows).
- Console 2026-12-03 15:42 (v225, Ultra Boots, Final Bowser from Phase 1). In the video, Lakilester's Do Nothing box closed the same
  time after the last beep on T2, T3, T4 and T6 (267 / 283 / 250 / 250 ms; the page's beeps are not readable over phase 2's music, so
  the presses are compared with each other and the clock is the Charge captures).
  - T2 (+1.07) and T4 (+0.34) read right; T3 (+2.57) read about one frame high: its close was seen ~30 ms late, with pictures coming
    at ~38 a second.
  - T6 read −4.01 ("missed") and Bowser's fire breath was dodged. Its close was taken 107 ms after the beep (the page's own fb2
    conversion: c 158.99 for k 163 at +107 ms, 163.4 at +255 ms). That is 4 game frames before the box went: the stage lightning was
    running through the box then, and the target match dipped under the cutoff.
  - Fix: on the Final Bowser Do Nothing steps (fb14 S steps, fbp1dn, fb2_k) a close counts only once the screen has stayed off
    `CLOSE_HOLD_MS` (120 ms). Back on sooner is a dip (`closeDip`), and the time it was up still counts toward the next close. A close
    keeps its first frame's time (`closeStart` / `closeHoldTick`).
  - T7's Power Bounce (−0.66, "on the edge") hit 7 times and ended the fight: the edge call was right to say the read could not tell.
- The plan's % tile: its caption wraps inside the tile (it was nowrap, and "on the edge · either way · aimed 61%" ran out of it); the
  edge caption is now "on the edge".
- test_v226 also covers the close hold (a dip that comes back is no close; the real close counts once at its own time; a Hallway close
  is not held).

## v227 (console 2026-12-03 16:11, Ultra Boots Final Bowser)

- T3 "flipping around": four replans on new bolts each picked the beeping frame at the same press time, yet cut and restarted the
  beeps (the same-frame check looked only at a refine's `FB14.prevPlan`). A replan now compares with the plan beeping (`st.plan`).
- T3 also went 1943 -> 1817 -> 1943: a beeping frame whose perfect-press share fell under the cut now stays while its realistic
  chance is within `FB14_KEEP_SLACK` (0.02) of the pick's (`fb14ReplanKeptCurrent` with `cut: true`).
- T4 waited 9.3 s on the Charge menu (keyLater): `FB14_KEY_S4` 10 -> 6 s, as T2 / T3.
- The Phase 1 bounce cap (4 / 5 vs 3) is two rows with a check in the route list under the Phase 1 turns (Ultra Boots only);
  the header dropdown is gone (`s-fbp1cap` stays as the hidden setting).
- Open: T2 was a real hit with an on-time press on a 99.7% plan, and T4's wave never came: the states were off (T1's fresh lock
  doubt 0.395; T4's lock matched 325 of 12000 carried). Needs an emulator replay.

## v228 (console 2026-12-03 16:22, Normal Boots Goombario Final Bowser phase 2)

- Phase 2 T2's Super Charge did not lock live (best 1317, 1.0x), yet its saved read locks 2be9a1f3 (5518, 3.7x) on replay. The
  Final Bowser search starts stage 1 about 0.7 s into the rays (`chgEarly`) on the pictures in by then; placed before the rest came,
  its 14 hypotheses missed the seed. An early search that does not lock is now searched again on the full maps (~2 s,
  `chargeEarlyRedo`). `__chgEarlyCut` (replays only) gives stage 1 the live cut; fixtures/console_1622_nbp2t2.json, test_v228.js.
- Seen, not fixed: the first T3 read at 16:2x had a trigger 150 ms after the bar hid that failed the 330 ms rise check
  (`chargeFalseTrigger`), and no real burst triggered after it. The video did not settle it (a save-slot load to skip the Twink
  interlude made the log-to-video mapping unclear).

## v229 (console 2026-12-03 18:49, Normal Boots Hallway T1: "didnt lock turn 1?")

- The lock came 6.8 s after the rays: the maps took 3.8 s (0.17 s on every other read) and the search 3.0 s (1.5 s). The reader's
  yields were `setTimeout(0)`, which Chrome stretches to about 1 s while the page is hidden or its window is covered by another
  window. They are MessageChannel messages now (`chgYield` / `chgYieldP`, also in charge_reads, fb2 box prep and gch).
- `pageVisibility` is logged on each visibility change, and a read taken while hidden carries `hidden: true` in `chargeMaps`.

## v230

- Normal Boots Hallway T5 Power Bounce (`hwpb6n`): Mario is in Danger there with Power Rush on, so the hits do 8, 7, 6, 5 and draw ten
  effect values each. The profile gave hits 3 and 4 eight draws (6, 5, 4, 3 damage, no Power Rush), which moved cap rolls 3 and 4 onto
  the wrong values. That is why the console runs of 12-03 15:15, 16:28 and 18:59 all capped at 5 on frames the page called 6+. The
  emulator replay is in the scratchpad (emuhw: pr0_hp3.json / pr1_hp3.json). With the old profile, a frame called 6+ was 6+ about
  19% of the time, no better than blind (~16%). `hwpb6n_nopr` keeps the old draws for the emulator fixtures, which have no Power Rush
  (test_pb_nb, test_hw_nb_route); the fixture state should be rebuilt with badge 0x10D some day.
- The OBS Virtual Camera starts by itself on load when Chrome already allows the camera for the page (`cam-auto`, remembered in
  `tot-camauto`; logged as `camAuto`). The first click or key turns the beeps on (the browser's autoplay rule).

## v231: the OBS Virtual Camera auto-start asks Chrome itself
Console 12-03: "the page didnt automatically read the capture". v230 only started when `permissions.query` said `granted`;
in the claude.ai frame Chrome's saved grant is not seen there (state `prompt`, empty device labels), so it never started.
Now the page asks for the camera itself (Chrome's prompt once, or straight through), then opens the OBS Virtual Camera; a
busy default camera counts as allowed. With no OBS camera yet it starts as soon as one appears (devicechange, and every 3 s
for 2 minutes). The outcome is kept in `V.camAutoWhy` and saved in the log as `more.camAuto`, so a Clear log does not lose it.
test_v231.js; test_v230.js now expects the start on `prompt` and none on `denied`.

## v232: Normal Boots Goombario: phase 1 no longer passes for phase 2; Mario's menu is not Goombario's confirm; Hallway T2 step
Console 2026-12-03 19:30 (v230, video 19-24-32; the page's own clock on the OBS layout gives video = (t - 391200) / 1000 s).
1. Phase 1 T1's Charge (fight start, 10/10 HP) had Mario on the spot phase 2 has him (NCC 0.89; v217's 0.15 / 0.17 came from another
   camera), so `fbnbHold` moved the route to phase 2 T2 at the start of phase 1: every "phase 2" read after it was phase 1 (the video shows
   phase 1's Bounce x3 and Goombario's Do Nothing where the page read T2's box A, 15 frames "late"). Now the battle's shape decides:
   `fbnbBar` counts status-bar hides since the last break of 20 s+ with no bar (the arena intro, the phase change cutscene, a save loaded
   into it); a Super Charge is phase 2 T2's only with 3+ menus since the break (Peach Beam, Goombario's T1 Charge, Mario's T2 menu) — phase
   1 T1's comes after one. With no break seen (the page opened mid-fight) the NCC rule alone, as before. The holding step says what it saw.
2. Phase 2 with no lock (attempt 2, T2): a false trigger (Bowser's attack) left `CHG.trig`, and Mario's own menu closing for the Super
   Charge was taken for Goombario's confirm (fb2NbgHide -> fb2Confirm): the route went to T3 before the Super Charge, whose read was then
   lost. Now, with no Charge read on the turn yet, the turn's first bar hide is Mario's menu (`fb2NbgMenuHide`); a second one is taken as
   Goombario's (a Super Charge the reader missed).
3. Hallway: Goombario's T2 Charge is a T2 step of its own (jr 3), so the route shows T3 only after it ("after time out is used it
   immediately jumps to turn 3 before goombario uses charge").
4. The box A read off the bar matched the video (box gone ~v325.55, bar back v325.65, the page's A just before): T3's 34-frame error was
   the press itself, ~1.2 s after the planned frame.
test_v232.js; test_v210 / test_v215 expect the new T2 step; test_fix_proposal shadows MessageChannel (v229's chgYield bypassed its
synchronous setTimeout stub: 14 false failures).

## v233: the Do Nothing carry keeps presses 2-4 frames before the reading
Emulator replay of console 2026-12-03 16:11 (Ultra Boots phase 2, page v226; scripts in the session scratchpad emu1611/): the locked seeds
were right (T2 rays 2240aada, T4 rays a56aa8da 4608 draws on) and the page's T2 / T3 model, Life Shroom revive included, matched the
emulator to the frame (0 mismatches in 1786; a surviving lineage played: T2 claw hit test 50, T3 fire hit test 64, as on console). The
presses were the miss: the true Do Nothing frames 938 / 1940 against readings 940.58 / 1941.67 (-2.6 / -1.7), where Bowser's tables
give the hits seen; FB14_SHIFTS_S carried -3 at 0.03 and -2 at 0.06, so the true lineage was crowded out and the next turns were planned
on wrong states. FB14_SHIFTS_S now runs -4 .. +3 with 0.22 on -2 .. -4 (the reading itself is not moved: v94's input-display clips
said the other way; one log's evidence, at the loose shine tolerance). test_v233.js; test_v200 expects -7 .. +3 for a 133 ms gap.

## v234: a Final Bowser Charge that does not lock is searched again on its kept-copy pictures; a lock after the turn applies its confirm

Console 2026-12-03 19:30, Normal Boots Goombario phase 2: T3's Fire Breath KO'd Mario, the Life Shroom revived him, and T4's Super Charge
read did not lock live (early search 1394, then the full maps 1688, 1.18x). Its kept copy replays to a clean lock, ff8f02e0 at 5291, 4.1x,
1603 RNG steps after T3's seed: the same game-frame placement as live, the same centre, so the difference is the pictures themselves
(the kept copy's are WebP q 0.1, cropped). The cause on the raw pictures is not found. Two changes:
1. An fb2 read whose searches all miss is searched once more on its game frames passed through the kept copy's format (chgCompactG:
   encoded and decoded back with CHG_CAP_FMT, centred again on them): ~3-5 s more, logged as chargeCompactRedo. Replayed with the first
   search forced to miss (window.__fb2ForceMiss), the T4 read locks ff8f02e0.
2. Goombario's confirm came 1 s into that read and moved the route to T5 with no states. A Normal Boots Goombario confirm while the read
   is still capturing / searching is kept (FB2.lateC, fb2ConfirmBeforeLock); a lock that comes after the route has left that turn applies
   the confirm as that turn's (fb2SetP with that step) and enters the carry step again on its states (fb2LateLock).
On this run T4's outcome is all misses (Star Shield 0.80, wave 0.20): Mario at 10 HP after the Life Shroom is not in Danger, so no T4
frame could give its Close Call. test_v234.js (needs the 19:30 log for the replay parts).

## v245: T4 hit read on T5's step, fire on T4 ends the carry, fresh fits on the fixed clock, T7 waits for a better window

Console 12-05 10:21 / 10:26 (v243 / v244, with the clips).
- **T4's hit was never read.** 10:21: T3's guarded Fire Breath KO'd Mario (Life Shroom), then T4 planned 100% on 11 states that all chose
  the wave; Bowser breathed fire again (guarded, KO, the second Life Shroom). The log had no hit: the HP watch stopped when the route moved
  to T5's step (fb5) at T4's confirm. Now it goes on there while T4 is open (fb14HpWatch).
- **Fire on T4 ends the carry.** The wave shows no fire (75 logged T4 waves: fireMax <= 0.04; the 3 fire T4s were all off-route turns), and
  the 10:21 T6 bases were the 11 wrong states at doubt 0. Now fire on T4 logs fb14T4NotWave (the states' wave share), sets the route off
  and drops the carry (fbAtkDecide).
- **Fresh fits on the fixed clock.** 10:21 T4 (and 10:26 T4): the carried states moved the clock (fb14ClockFix 1903 -> 1904) and the fresh
  fits added to them (v177) were still built on 1903, a frame off the clock their plans are timed on (lags 0 / 1 then cover -1 / 0). Now
  they are built on the fixed frame (fb14FreshOnFix).
- Checked and ruled out: T3's KO clears Mario's T1 charge, so T4's Super Charge starts from 0 instead of stacking; emulator (t14_log.py
  T4 on b10, jump charge zeroed at the menu, 2 seeds): the same draws frame for frame and the same choice. Still open: the true T4
  seed (the fresh fits alone pick the wave ~95% on every labelling; fire is in a few percent).
- **T7: a later, wider window.** 10:26 T7 beeped a 1-frame window, 70% with a perfect press, 39% with the press spread; read 0.93 early,
  3 bounces. The edge rule took the perfect-press share. Now, when no frame of the next zwwin seconds gives FB2_T7_GOOD (0.8) with the
  spread and a window would beep (pp7 >= zwedge), FB2_T7_LATER (600) frames more are worked out and ppPick's look-ahead takes a later, better window (fb2T7Later); the runner
  waits on the target screen as for T4's 10 s key.
- **10:26 T1: no lock.** Two attempts (best 2865, ratio ~1.0), then the 13.5 s limit; T1 and T2 went unplanned (T2: fresh states, no edge
  until a plan at the press). Replayed: the measured ray centre was half a world unit off; the centre +0.5 locks 71c9bd58, and T2's fresh
  seed 4a0735da is 1318 numbers on it (the true one). It was the 4th re-read (shift -1, shift +1, centre -0.5, centre +0.5). In the
  uploaded logs ~35 T1 re-reads locked on shift -1, none on shift +1, one (this) on a centre. Now (fb1): shift -1, centre +0.5, centre
  -0.5 (at the unshifted frames: CHG.shNet), shift +1; and once Cloud Nine is confirmed (a late T1 lock still carries into T2,
  fb14LateConfirm) the re-reads go on to CHG_FB1_LATE (16 s) after the rays (T2's bar hides 18.5-19 s after T1's trigger). The 10:26 read
  replayed: locked 71c9bd58 on the 2nd re-read. The other 10 T1 reads that failed every shift fail the centres too (another cause).
- test_v245.js: the T4 hit on T5's step; fire on T4 drops the carry, no fire leaves it.

## v244: no camera prompt until Start watching

The runner (12-05): "it keeps saying the file wants to see the camera even after i press yes; it should not appear until after i press
start watching". v231's automatic start asked Chrome for the camera on load, and again on every retry while no OBS camera was listed
(every 3 s for 2 minutes, and on each device change); a page opened from a file whose grant Chrome does not keep prompted each time.

- The automatic start (cam-auto) no longer asks Chrome. With camera access already granted for the page it opens the OBS Virtual Camera
  by itself as before (and when OBS starts it later); otherwise it waits and says to press Start watching (logged: camAuto
  {waits: 'Start watching'}).
- Start watching asks Chrome. If Chrome's default camera is busy (a capture card OBS holds), it opens the OBS Virtual Camera by its id
  (what v231's automatic start did).
- test_v230 / test_v231 changed to this rule (no prompt on load; Start watching asks, then watches the OBS camera; a refusal does not
  start).

## v243: the OBS Virtual Camera is the default video source

The Video source list started on "A window (OBS projector)", so before Chrome's camera grant (or a Start watching pressed before
the automatic start) the page asked to share a window. The OBS Virtual Camera is now listed first and is the default; the window
source is used only when chosen. The automatic start (v230 / v231: ask Chrome for the camera on load, open the OBS camera, retry
when OBS starts it) is unchanged. Chrome's camera prompt cannot be answered by the page itself; "Allow while visiting the site"
keeps the grant.

## v242: T6's attack logged after a hit too (to tell a wrong locked state from a missed press)

What is left of T6's shortfall after v240: at the press the odds said 0.58 and 0.47 came (47 Ultra Boots presses with the outcome read,
~2 sd). Two causes would look alike in the outcome alone: the press (the read press frame is off) or the state (the true seed / bolt
phase is not what the lock kept, and the roll falls back to ~30%). Bowser's T6 attack separates them: it is drawn just before the roll
from the same state. The logs cannot settle it yet: the page read the T6 attack only after a dodge (fb2T6Attack, on the main T7 step),
10 of the presses; in 4 of those most of the dodge states had called another attack (kept 0.006, 0.12, 0.34, ~0.6), so a wrong state
is likely part of it.

fb2AtkDiag now reads the T6 attack after a hit too (the same Fire Breath picture test as fb2AtkWatch / fb14, from the T6 confirm, on
the backup steps) and logs `fb2T6AtkDiag` {fire, pFireHit (the hit states' Fire Breath odds), pFireAll, agree, pLucky}. It changes
no state. With fb2T6Attack (dodges) every T6 press now logs predicted against seen, so the next console session shows whether the
states are right when the Close Call misses. test_v242.

## v241: an HP read of 2 after T5 is a misread (the runner always guards T5)

The runner guards T5 every run, so T6 starts on 3 (Body Slam or Claw guarded) or 1 (Fire Breath guarded); 2 (an unguarded Body Slam)
does not happen in a run. fb2T5Flags(2) returned Body Slam only; it is now null as a 4 (a misread: T6 plans on any attack). On the
46 Ultra Boots T6 presses with an HP read the page held 1 or 3 in 43 (the others: a 10 on v164, a 4 on v196), so no past plan read
a 2. test_v241.

## v240: T6's Do Nothing plans use the runner's real press spread (Ultra Boots T6: plans 70%, 47% came over 74 presses)

1. **Why T6's Close Call came less often than planned.** The T1-T4 plans spread the press over the runner's own presses
   (pressDist, sd ~1.15 on console); T6's plans (fb2PlanP, the box plan and fb2ReadShifts) spread it over PRESS_ERR, +-1 frame
   (sd 0.71). T6's Close Call windows are narrow (Close Call is the only dodge, 30% per working frame, and the working frames
   come in runs of 1-3), so the narrow spread overstated the odds and picked 1-2 frame windows that a 1.15-frame press misses
   half the time. On the 74 Ultra Boots T6 presses the plan said 0.70, the odds at the press frame were 0.58 and 0.47 came;
   the plans' 0.40 bucket came 0.24 (n 25), 0.59 came 0.58 (19), 0.71 came 0.62 (26).
2. **Fix:** fb2PressErr() builds a -4..+4 Gaussian from the runner's Do Nothing presses (leverList('fb14') net of the learned
   correction, sd clamped 0.7-3) once there are FB2_PRESS_MINN (4) of them, else the page's pressDist / PRESS_ERR. T6's main
   and box plans and the confirm-shift read use it, so the % shown is what the runner's presses get and the frame search
   (KEY_AIM, up to 3 s later) prefers wider runs. The plan logs the spread (`sd`). The T7 / T8 Power Bounce plans keep their
   +-1 bounce spread (bounce presses sd ~0.67).
3. The 17:29 T6 capture (9cdc1089 capture 3, f6898b41): 64% on 142 with +-1 becomes 59% on 142 with sd 1.11 (test_v240).
4. Mario's HP and poison do not move the roll (emulator, t6dn_log t6 from one T5 outcome at Danger, 4 seeds x 6 confirm
   frames): HP 2 and the same state set to HP 1 give the same draws and the same Close Calls on all 24 runs (8 dodges); a
   poisoned HP 1 state draws the same as it cured up to the dodge (18 / 24 runs identical, the other 6 dodge and then die to
   the poison at T7's start: Life Shroom fireworks). The page reads the dodge during Bowser's attack, before the poison, so
   the live counts stand. Still open: the at-press odds (0.58) over the outcomes (0.47) leave ~0.1; HP 1's worse rate
   (n 13) is within noise. The next console T6 presses check v240's odds.

## v239: T1's re-read 2 s faster, the final Power Bounce takes the press correction; why T6's Close Call misses (console 12-04)

1. **T1 lock speed** (17:27: the first search failed in 3.4 s, the shift -1 re-read took 6.6 s, the lock came 12 s after the
   burst, after Cloud Nine, and T1 had no plan). A shift re-read is searched wide (stage 1 65536 per effect, 1000 + 64 + 64
   candidates into stage 2), and stage 2 was 3.4-3.6 s of it. On 9 of the kept T1 re-reads that locked on shift -1 the true seed
   ranked 0-486 in the joint order (stage 1 itself needs the wide lists: 404d80e8's B rays ranked ~22900). fb1Stage2 now scores
   the first FB1_S2_FIRST (320) by joint rank plus the per-effect picks first, and stops when the best is >= FB1_EARLY_MIN
   (3500) and >= FB1_EARLY_RATIO (2.0) times the best off its stream; else it scores the rest as before. Replayed on 36 kept
   T1 captures (the 22 re-reads and 14 that never locked): every lock is the same seed as before, no new lock that the full
   search does not make too, and 18 of the 20 wide re-reads stop early (stage 2 1.3-1.6 s instead of 3.4-3.7 s). The 17:27
   capture: stage 2 3.42 -> 1.34 s, 404d80e8 (test_v239).
2. **The T7 / backup T8 Power Bounce beeps take the runner's learned press correction** ('fb2pb', its own record, as T1-T6's
   levers). They never did: the five bounce presses since v225 read 0.08-1.32 frames early (mean 0.87; 17:33's 1.32 early
   missed a 1-frame window). The record starts from those five (correction +0.48 frame) and each bounce press on the beeps
   goes in net of the correction shown. The press is still read against the unmoved beeps (tLast), as T6's.
3. **Why T6's Close Call is rare** (no page change): the T1-T4 plans on the same fight are calibrated on console (70 T1 skip
   presses: 0.67 planned / 0.67 got; 76 T2: 0.71 / 0.68; 50 T4: 0.72 / 0.70), and the T6 model matches the emulator exactly
   (fb2_route README: 229/229 runs, attack and Close Call value). On console the attack the T6 states predict comes up about
   as predicted (17 seen: 0.42 -> 0.40, 0.69 -> 0.86, 0.97 -> 0.75), but the Close Call roll does not follow the states at any
   frame offset (v238). The roll is drawn 52-62 frames after Bowser's AI; T1-T4's dodge is mostly Cloud Nine's 50% test on the
   same timing, T6 is the only planned dodge that is Close Call alone. Not settled; candidates: draws on console in Bowser's
   T6 wind-up that the emulator runs do not make (only lightning, coin and step are logged there), or a T6 state (Mario's HP,
   the T5 attack flags) the emulator builds did not cover.

## v238: phase 2 Do Nothing odds measured on console (12-04 trials)

All 43 T6 Do Nothing presses that hit their beep (logs v114-v236) were replayed on this page (fb2SetP at the confirm read,
shifted by d frames). 17 Close Calls worked (40%); the plans had said 70-80%, blind is 30%.

- No fixed shift of the confirm frame from -24 to +24 fits the outcomes better than a flat 40% (best -28.6 at d = -4 against
  flat -28.9; d = 0 gives -30.4). Neither does a spread of shifts (Gaussian, mean -20..+20, sd 1-8).
- The hit rate does not change with how late the confirm came (c 137-337), so it is not drift that builds up with time.
- The predicted attack type misses too (fire at 93% came 67%). The RNG state at Bowser's AI is off on console, not only
  the press frame. The emulator end-to-end runs matched the model, so the difference is something the console does
  (lag frames are the leading suspect, unproven: the capture's interlaced fields hide which pictures are repeats).
- The plan line now says this (FB2_DN_REAL): the % shown is the model's, console has given about 40%.

## v237: Normal Boots Goombario phase 2 (console 12-04 17:11): the box A's window drawn whole, "Bowser mostly does not attack", abandoned reads logged

1. T3 out of Danger (Mario on 10 after T2's KO and the Life Shroom): the plan aimed 256 and every frame 246-261 worked (any frame where
   Bowser attacks; he used Fire Breath, 95% predicted, Mario guarded to 3), but the window drawn was ppPick's 6 frames 253-258 and the box
   A on 252.79 showed outside it. The box plan's window is now the whole run of working frames around the target (fb2TabRun), and the box A
   goes to the Press check row (leverPressNote; it kept an older press).
2. T4 (Mario on 3): no frame over ~18% at any earliest frame (60-600), because the locked states (true: the full search agrees) give the Star
   Rod power-up 71% at the runner's press - the video shows it. The no-plan message leads with "Bowser mostly does not attack this turn (his
   Star Rod power-up N%)" when no-attack moves (Star Rod, heal) are FB2_NOATK_MIN of the window (fb2NoAtkNote; NBG turns, fb2NbgLucky keeps
   each state's move).
3. T7's read was still searching at Goombario's confirm; T8's entry (fb2NbgEnter -> chgReset) ended it with no line. chgReset now logs
   `chargeAbandoned` when it ends a capture / maps / search.
Also found (no change): T2's 40% (49 states; Goombario's rays narrow the seed, 74% of the weight agrees, not the bolt phase: 41% replanned);
T4's live early search missed (2282; 7224 on the kept copy) and its redo locked 6 s after the trigger. test_v237.js.

## v236: Any% (No ACE) speed pass: the page 1.2 MB lighter, no Charge read stalls the page over ~80 ms, Final Bowser's false Super Charge reads skipped

1. The claude.ai page carries its Save for OBS copy gzipped (build_page.py, `data-enc="gzip"`; standaloneHtml inflates it with
   DecompressionStream on Save): 3.13 MB -> 1.94 MB to load. The saved file is byte for byte the standalone page.
2. Long tasks (38 console logs since Nov 29: ~190 ms stalls after every chargeEarly, chargeMaps and chargeRetry, 200-275 ms on the
   CPU profile of a replay):
   - stage 1's merge of the workers' heaps (and the joint items) is typed arrays (chgTopK: a histogram finds the K-th best's bucket,
     one native sort of (score bits, index) keys; same order and ties as the old stable sort of [s, d] pairs, checked on random lists)
     instead of one JS array per candidate (196608 x workers for FB2 since v235); the workers send their heaps typed and transferred;
   - the early FB2 maps (chgEarly) and a retry's maps (chgRetry) are made in slices (chgMapsA) as the full maps were; chgSolve waits
     for the early ones (CHG.early.pending).
   Replays of 19:30's Hallway and FB2 reads: longest task 236 -> 0 ms (Hallway, besides the replay's own picture decoding) and
   275 -> 78 ms (FB2), same seeds.
3. Final Bowser reads with no Mario (chgFb2NoMario, NCC under CHG_FB2_NCC_MIN 0.25) are "Charge not seen", not searched: 8 of the 16
   live FB2 no-locks since Nov 29 had Mario at 0.10-0.17 on 19-36 pictures, all on the Normal Boots Goombario turns after T1, each a
   2.4-8.6 s all-worker search beside Goombario's own read; no full FB2 search under 0.37 ever locked. Only the full search (the early
   stage) is skipped: T6's narrowed search on carried seeds locked 19:08's read at NCC 0.11 (Mario 22 px off). Replays of all 213 kept
   FB2 reads: 42 no-locks become not seen, every lock stays. (__chgFb2AnyMario: the old search.)
4. Unused code removed (lostTrack, zwAdvance, fb14TruthScoreD, fb2NbgAI, fbbReset, applyF).
5. A re-read whose placement is shifted onto a picture-less frame (a kept read's repeated frame, e.g. alt 31 of the 1112 a87486a0 T1
   replay) leaves that frame out of the maps instead of throwing (chgMapsGen); a replay that errors sets the state to failed, so the
   next replay can start (test_console_v100: before v236 the error came before the state went to search, so it went unnoticed).

## v235: Normal Boots Goombario Close Call turns out of Danger play for Bowser's attack; stage-1 diagnostics; two stack overflows

1. Out of Danger (console 2026-12-03 19:30: T3's Fire Breath KO'd Mario, the Life Shroom put him on 10 HP, T4's Close Call could not
   roll). A Close Call turn (T2-T4) with Mario on 6+ HP read since the route came onto it (FB2HP5: a steady 0 then the Life Shroom's 10,
   or 6-9; FB2HP5.koT / vT and FB2NBG_IN, the step's entry time, so a late lock reads it from T5 too) plays for his attack (Body Slam /
   Claw / Fire Breath, guarded: 7 / 7 / 9 from 10 leaves 3 or 1, back in Danger): fb2NbgOutOk, NBG.turn with danger false, the planners'
   caches keyed by it. T4's states carry through the hit to T5's menu (NBG.after; FB2_NBG_GD guarded / not), so T5's Repel Gel plans on
   them. The step text says so (fb2NbgTxt: "Bowser's attack, guard it"). On the 19:30 T4 read: blind ~5% (Star Shield ~80%), the plan
   beeps frame 342 at 0.61 (0.69 with a perfect press); in Danger the same lock gave 0.25 for a Close Call no roll could give. A confirm
   on 342 carries 1500 states to T5 (Mario 1 / 3 mostly). test_v235.js.
2. fb14Joint's Math.max(...S) overflowed the stack on a big key set (console 12-03 19:21: fb14JointError "Maximum call stack size
   exceeded", the joint fit lost for that turn): a loop. fb2's hypothesis dedup push(...) likewise.
3. The fb14 bolt read keeps each state's run (S._bb) between reads instead of cloning and running every state from its own frame on every
   read (the 19:08 log's 1.7 s stall after T2's Do Nothing was not this: nothing was logged during it).
4. Diagnostics: window.__chgTrue (hex) puts the known seed's rank at each search stage in the read's info (truth: stage-1 A list, joint
   pool, the M2 sent on); window.__chgKfb2 / __chgM2fb2 override the fb2 stage-1 keep / stage-2 count. On the 19:30 T4 kept copy the true
   seed is 26085th of stage 1's 65536 and 1st after the joint stage: stage 1 is a loose filter, and small picture differences (the raw
   pictures against the WebP copy) move a seed that deep across the cut - the likeliest reason the live read missed.
5. test_v126's hidden-page check wants > 60 frames in 2 s (a throttled page gets ~1; the full suite's load gave 88).
6. Final Bowser's search keeps 196608 stage-1 seeds (was 65536) and sends 1000 on to stage 2 (was 300): on the 30 kept reads that locked
   live on a full search, replayed from the kept copies with the true seed's rank logged, the true seed was past 65536 once and past the
   300 once (f0b4baf8 T6: 27572nd, then 463rd); the larger search gives 28 / 30 true locks (27), no wrong lock, median 3.3 -> 3.7 s.
   (Survey of all 213 kept fb2 reads replayed: 129 lock both live and replayed, 19 locked live only - some on carried candidates the
   replay does not have - and 3 replayed only, the 19:30 T4 among them: neither picture form is the better one.)

## v246: the panel reading 2.4 frames earlier, a fresh press bias, T4 scored over a wider press spread, T1 locks that were missed

Console 12-05 10:21 T4, worked out from the seed: T4's rays seed 8a0d9b38 is exactly 3182 steps on the stream from T2's lock 99a74247.
The page's fbStep matches an emulator run through T3's guarded fire hit, the KO and the Life Shroom revive, frame for frame to Bowser's
T4 decision. The true state (M 1903, coin q 9, lag 0) breathes fire only on 2360 near the plan; 2362-2364 give the wave. The press
landed on 2360 (lag 1: 2361) and was read 2363.12.
- **The Strategies panel reading sat ~2.4 frames late** (FB14_READX.S 3.4 -> 1.0). The true presses where the seed is exact: 12-03 16:11
  T2 / T3 (emulator) -2.6 / -1.7 against the reading; 12-05 10:21 T4 -3.1 (lag 1: -2.1). The 10:21 clip agrees: the panel is gone
  24 frames after the coin flash before it, where the page read 27. The beeps were never timed off the reading (fbPressT), but the
  learned press bias was: the stored errors ran +0.6 .. +2.7, the bias sat at its -1.5 cap and moved every beep 1.5 frames early (the
  10:21 T4 press: 4 frames early). The store starts over (LEVER_STORE.fb14 'tot-fb14press-v246'). The Normal Boots Goombario / no-ACE
  phase 2 (fb2) and Phase 1 (fbp1) read the same panel through fb14Van('S') and feed the same store, so they move too (task: fb2's
  Do Nothing plans hit 35% against 70% predicted). Cloud Nine's bar (2.5) and message box (K 3.4) keep their own fits.
  The v94 fit (Nov 12, true = reading + 3.26 .. 3.51) does not hold on today's clock: its four one-frame windows came from the v94
  model, before the T4 burst anchor ran live (v95) and the clock fixes (v245).
- **The Do Nothing carry spread is centred again** (FB14_SHIFTS_S -4 .. +4, peak 0.26 on the reading): v233's lean to early frames
  made up for the same late reading.
- **T4 scores each frame over a press spread of sd 1.5 or more** (FB14_T4_SD, fb14PD; the runner's own spread when wider). The 10:21
  plan claimed +2364 at 100% with fire 4 frames before it; on that state it is now 99.2%, and +2365 is chosen over it. T2 / T3 and
  the skip keep pressDist.
- **T1 locks that were missed** (the 8 uploaded Final Bowser T1 reads that no placement locked; each one's true seed found back from
  its next lock, every one 4600-7100 in stage 2 where no wrong seed of the 404 kept fb1 reads passed 3546):
  - A's own picks for the aura profile's stage 2: 256 (CHG_M2_OWN_A, was 64). Two reads (10:26's, ee4290fe) had A's initial rays
    51st-135th by their own score. About 0.2-0.5 s more per search.
  - A full Final Bowser phase 2 search whose best clears 4000 locks at 1.5x (CHG_FB1_STRONG / _Q; 1.8x below 4000). Over the 404
    reads all 25 bests of 4000+ under 1.8x were that read's true seed. 139f2ff2 (4194, 1.76x) and 8cc2055f (4743, 1.76x) now lock.
  - Its runner-up is the best seed off the best one's stream (chgFb1Rival), and the stream is 64 steps either way (CHG_NEAR_STEPS,
    was 48). It can only raise a ratio; on the 12 T1 reads that never locked live it changed none.
  Replayed: 10:26's T1, ee4290fe, 8cc2055f and c4503620 lock their true seeds on the first read, 139f2ff2 on the shift -1 re-read; on
  48 reads that locked live no lock was lost or changed seed. Still not locked: 6b0ea0f2, 9c35f7c3, a39b0c04 (A's initial rays at the
  noise level in every placement; on two thirds of locked reads the true seed scores higher on the pictures one frame earlier).
test_v246.js.

## v247 (T4): after a hit, states built on the Charge's own seed with the fight's aura pattern
- Console 12-05 10:21 T4 after T3's KO and Life Shroom revive: the rays' seed 8a0d9b38 was 3182 steps on from T2's lock and the carry
  drew it, but none of the 12000 fresh fits had the fight's aura pattern (the closest 8 draws off), and the carried states' coin offsets
  had not followed the KO / revive. The true state (T1's pattern 20002021102112110000, bolt phases [36, 106], M 1903 q 9 or M 1904 q 8,
  lag 0) was in neither set.
- fb14Lock `buildStream`: after a hit, a Charge whose rays the carry drew (streamHit) also takes states built on its own seed with each
  carried aura pattern x lightning phase (FB14_STREAM_PATS 6 likeliest by carried weight), every coin offset 0..47 x branch (each fit's
  (q, br) at its own ray score, the rest at the weakest fit's) and both lags, through the same back-shine / pre-lock bolt weighting as the
  fresh fits. The rays' fits on other patterns keep FB14_STREAM_FOREIGN 0.25 of the pool (all of them kept as before when any fit is on a
  carried pattern: fb14AuraKeep already narrowed them). Used on the carried + fresh lock, a fresh lock after the carry was ruled out
  (fb14CarryWeak / Late) and the menu-coin rebuild; slog fb14StreamStates. No hit: unchanged.
- Replay (test_v247_t4.js): the 10:21 T4 capture with a carry on the true seed / pattern but coin offset 30: 86 stream states, the true
  state rank 15 at 0.7% before any coin after the lock (no hit: no stream states, the same 12000 fits as v246). The shine window's early
  edge (nlo -2) is left as is: the stream states do not need it.

## v247: Goombario's read and the Normal Boots box-A plans (Jr. Troopa, Hallway)

Console 12-05 10:38. Jr. T2/T3 in Press-A mode had their beeps stopped as "late". The Hallway T4 Power Bounce was planned at doubt 0.39 after 3 s at 0.93-0.96, and its 52% one-frame window was missed.

- **The doubt jump.** Goombario's read (`jrGchStart`) reweighed the tracked states by its likelihood (1 for the read's own (P, seed), less for the others). It left the background ("none of the states is the game's", `zwDoubt`) as it was. So a confident read that found its state among the tracked ones raised the doubt by the weight it took off the rest:
  - Jr. T2: 0.08 → 0.67 (the read's state held 2.5% of the weight before, 61% after).
  - Jr. T3: 0.32 → 0.99.
  - Hallway T4: 0.96. The same seed 4127a8dd showed at confirm 113 and at 114 (×1.22). These are two game states one frame apart, and the read correctly favours 113.
  
  A game outside the tracked states would show its rays at the noise of the seeds read. So the background now takes the likelihood of the best seed other than the read's (`exp(GCH_KAPPA (1/ratio - 1))`). On Jr. T2's numbers that is a doubt of 0.009.
- **The read came after the beeps.** On all 10 Jr. box-A plans in the uploaded logs, Goombario's read landed after the plan's first beep. It needed all 48 frames of his rays plus about 0.7-0.95 s of scoring, about 2.7 s after his confirm. Most of what separates seeds is in the rays' first second: on fixtures/gch the first 28 frames give 0.89 of the score, the next seed is 2.6× behind and the next confirm frame 1.13× (the full read: 1.49× and 1.16×).
  - A read that a box-A plan waits on (Press-A mode with a roll) now uses `GCH_NR` = 28 frames. It lands about 0.9 s earlier.
  - `nbCancelPlan` takes only the box frames that a plan made on the read's answer could still beep: `gchEta()` (the last picture + `GCH_CPU_F` 16) plus the lead. That leaves roughly +106..+132; when fewer than `JR_GCH_MINW` (12) frames would be left, it uses the whole box as before.
  - When the read lands, the box A is planned again on its states (`jrGchReplan`) while all of the old plan's beeps are still ahead.
  - Hallway reads with no box plan (Bowser STOPped: no roll) keep the full 48 frames.

Test: `test_v247_zw.js`.

### v247: Goombario read follow-up (merged states, the Hallway's T1, the short read)

- **Merged states lost the read's answer.** On the uploaded logs, 16 of 46 Goombario reads found their answer at `bestShare 0`. In e.g. 12-01 18:10 T2 / T3, the next Charge lock still agreed with the carry. Two states with his confirm a frame apart (or a seed a step apart) draw the same numbers a frame apart. Once his effects are over they are one RNG state (the same s, nc, g), and `zwUpdate` merges them, keeping the first one's tag (in shift order: the lower confirm frame). In most of those 16 reads, the answer was the higher confirm frame of a seed that also showed at the lower ones. A merge now keeps every tag it joins, weighted by its share (`jrGchMerge`, called from `zwUpdate`; at most `JR_GCH_LIST` 8 tags). The read weighs a state by its tags' likelihoods and counts the share of it on the answer (`jrGchLike`).
- **Background only when the answer was held.** The background is lowered (the v247 change above) only when the read's answer held `JR_GCH_BGSHARE` (1%) of the states' weight before the read. An answer that the tracker had all but ruled out means the coin or the outcomes disagree with the read: the states lose weight and the doubt goes up (`jrGch` logs `held`).
- **No read on the Hallway's T1** (12-01 17:34, 18:06, 18:10). Goombario's Charge confirm came 0.6–1.2 s before the Charge lock that starts the Hallway's states. It went in only when the lock replayed it (`jrApply` re), and a replay started no read. In 12-01 18:10 T4 the read began on the Jr. clock, and the lock 0.13 s later moved it ("the clock moved"). Every Goombario Charge confirm now arms `GCH_KEEP` (`gchArm`): the pictures of his rays' time window (confirm +7 .. +74 frames), kept by time alone. A read started later (or again, by a lock's replay on its own clock and states) takes them (`gchStart` `pre`). When all of the rays are there already, it reads at once (`gchStart` logs `pre`, `now`). One grab feeds both.
- **The short read.** I checked the 28-frame read against the full one on 4 emulator renders × 3 capture-simulation noise seeds (`fb2_route/gch_render.py` on boss_2304_nbg_t2menu, `t6_capsim.py`). The candidates were the true seed ±3 steps and 20 random seeds, at the confirm frames −2..+1 or −1..+2 around the truth. Both reads picked the same (P, seed) on all 24 runs, the true one. Next-seed ratio: 1.26–2.2 short, 1.12–1.45 full. Next-P ratio: 1.07–1.56 short, 1.16–1.56 full. The live logs keep no Goombario pictures, so these renders are the check. A short read whose best score is under `GCH_MINSC`, or whose next seed is within 1/`GCH_SHORT_MIN` (1.1) of it, reads again on all 48 frames (`gchShortWeak`) from the kept pictures.

Test: `test_v247_gch.js`.

## v247 (T1): a held stage-1 pass for the Final Bowser phase 2 reads

The runner's demand: every Final Bowser T1 Charge read must lock. 8 uploaded T1 reads never locked live on any placement (139f2ff2, 6b0ea0f2, 8cc2055f, 9c35f7c3, a39b0c04, ee4290fe, feaebc22, the 12-05 10:26 read 9715bd93). v246 fixed 4 of them (two by A's 256 own picks, two by the strong-score rule). The other 4 never got their true seed into stage 2.

**Why.** Each true seed (found back from that attempt's next lock) scores 3700–7100 in stage 2 at every placement. No wrong seed in the 404 kept fb1 reads reached 3546. Stage 2 is not the problem; stage 1 is. Stage 1 ranks each effect's initial rays alone over all 2^32 seeds and keeps the top 16384. The true A rays scored 213–588, around the noise maxima (best of 2^32: 400–800; the 16384th: 325–600). B's initial rays never rank (best over the offsets 130–560). kernel.c's stage-1 table (`alpha0_at`) sets the master alpha to 0 on t 16..19. The game holds it at 255 there (stage 2's `alpha0h` does), so the brightest frames of A's initial rays (frames 15..18) were never scored in stage 1.

**The held tables.** `setHold(h)` (kernel.c) scores those frames at h/255. At h = 192 (`CHG_FB1_HOLD`), the true A rays of the 4 rank 49–3434 and their joint ranks 0–58 at the placement that fits (255: one read falls to 1563 / 2379; 128: one to 723 / 916). But on their own the held tables lose other reads: 1f95a61f T2 (16169th → past 16384) and the three re-reads that lock only on the wide search (358fd48b, 4bc65351, b75b56e2: 15924–58482th of 65536 → gone). So they are a second pass, not a replacement.

**The second pass** (`chgSearch`, `rank`, worker `rehold`): the same maps, the held tables, `CHG_K_HOLD` (4096) per effect, its best 300 by the joint score and A's best `CHG_HOLD_OWN_A` (256) by its own score (no B picks). It runs:
- on a re-read (`chgRetry` passes `hold`), only when that re-read's first pass did not lock. Its new candidates are scored alone (`fb1Stage2`); both passes' bests make one list for the lock. 24 of 134 sampled fb1 reads lock on the first shifted re-read's first pass, and run on the first read too, the pass put them 2.5–10 s later; this way a read that locked before keeps its time.
- once more after the first shift (`chgNextG` `hold0`): the first read's own placement and centre with the held pass alone (`holdOnly`: 3.5 s). 6b0ea0f2 locks only there.

**Results** (replays, this machine's 3 workers, no clock; the live re-read limits not applied):

| read | true seed | locks on | ms after the rays |
|---|---|---|---|
| 139f2ff2 | 1c403dbf | shift −1 re-read | 11618 |
| 6b0ea0f2 | 380824d5 | the held pass on the first placement (3rd read) | 20603 |
| 8cc2055f | ec60ec34 | first read | 7120 |
| 9c35f7c3 | 681fb2fe | shift −1 re-read, held pass | 12796 |
| a39b0c04 | 5007d584 | shift −1 re-read, held pass | 12131 |
| ee4290fe | 29b7ee50 | first read | 4216 |
| feaebc22 | 7835293f | shift −1 re-read, held pass | 14917 |
| 9715bd93 | 71c9bd58 | first read | 4200 |

Old against new on 134 fb1 reads (120 random locked live: 40 T1, 43 T2, 37 T4; and all 14 that never locked live), up to 2 re-reads each: no lock lost, no lock on another seed, 6 gained (the 4 above, 6b0ea0f2's T2 92e644c9, 1212 steps on from its T1, and 79b4c812). Mean time of the 127 locked by both: 6679 ms old, 6657 new. The one wrong lock (d10f30dc T2) and the one live lock no replay finds (c5179c41) are the same both ways.

Still open: 6b0ea0f2's lock comes on the third read, about 20 s after the rays. Live, the re-reads stop at the lock-by time (13.5 s, 16 s once Cloud Nine is confirmed), so it would still miss there. The held pass at the first read would catch it at ~7.5 s, but would put the 18% of reads that lock on the shifted re-read 2.5 s later.

Test: `test_v247.js` (the 8 reads, from the uploads; skipped where the logs are not on the machine).

## v248 (T1): the held tables in the first scan

v247 left 6b0ea0f2's T1 locking only on the third read, ~20 s after the rays (past the live re-reads: 13.5 s, 16 s once Cloud Nine is confirmed), because the held stage-1 pass ran only after a re-read's plain pass failed, and then on a second scan of its own.

**Fused scan** (kernel.c `setHold2`, `stage1g`): `prepare` builds the held tables (`CHG_FB1_HOLD` 192) beside the plain ones, and stage 1 scores effect A on both in one scan of the seeds: one pair of jump draws per part, two sums, a run or seed dropped once neither can reach its heap's threshold. Heap 2 is held A (`CHG_K_HOLD` 4096); held B is gone (B's held rays never found a seed in v247, and they doubled the held stage-2 list). A base is skipped when both bounds are under their thresholds; the bases go in the order of the better of their two bound ranks. Checked exact: the fused heaps are the separate scans' heaps seed for seed (`test_v248.js`, random maps).

**Every Final Bowser phase 2 full search** (`chgSearch` `fuse`: aura profile, not narrowed, not `holdOnly`) now has the held candidates from its own scan; when the plain pass's stage 2 does not lock, they are ranked (`rank(..., held)`, worker `joint` with `held`: `s1scoreH`) and scored (`fb1Stage2`), as v247's second pass but with no second scan. The structured fit (`fb1Hyps`, split out of `fb1Stage2`) now runs once on the winner of both passes (v247 also fitted the losing plain best first: 2.4 s on 6b0ea0f2, 7.4 s on a39b0c04's held best). The `hold0` re-read (the held pass alone on the first placement) is off while the scan fuses. `window.__chgFuse = false` restores the v247 order.

**The 8 reads** (replays, 3 workers, unloaded machine; v247 on the same machine the same hour):

| read | locks on (v248) | ms v248 | ms v247 |
|---|---|---|---|
| 139f2ff2 | shift −1 re-read | 13502 | 11548 |
| 6b0ea0f2 | **first read** (held best) | 6113 | 20361 (third read) |
| 8cc2055f | first read | 7601 | 7006 |
| 9c35f7c3 | shift −1 re-read, held best | 12139 | 12857 |
| a39b0c04 | shift −1 re-read, held best | 11564 | 11904 |
| ee4290fe | first read | 3986 | 3787 |
| feaebc22 | shift −1 re-read, held best | 11007 | 13547 |
| 9715bd93 | first read | 3686 | 3754 |

All 8 lock their true seeds within 13.5 s of the rays (139f2ff2 at the edge). The fused scan costs stage 1 +0.4–1.2 s per search (plain ~1.0–2.2 s); the held stage 2 when the plain pass fails is now ~0.2 s (v247 ~0.7–1.1 s plus a 0.8–1.4 s second scan).

**Regression** (the v247 sample: 134 fb1 reads, up to 2 re-reads): no lock lost, none on another seed (d10f30dc T2 locks the same wrong seed in both, c5179c41 locks in neither, as in v247); 6b0ea0f2's T2 and d489a2d7 now lock a read earlier. Time on the 45 first reads run old / new interleaved (the machine was loaded by another job, old mean 9.2 s): +1.2 s mean on the reads that lock on the first read (+13%), +7.4 s on the shifted re-reads at that load; unloaded, the first-read difference on the 8 above is −0.1 to +0.6 s.

Test: `test_v248.js`; `test_v247.js` now expects 6b0ea0f2 on the first read.

Phase 1 (fbp1 copies the fb1 profile, so it fuses too): the 29 kept Phase 1 captures, old / new interleaved (up to 2 re-reads): no lock lost or changed; 7fab5bb8 now locks its live seed 43c03ca3 (v247: no lock) and 3d751e7c locks on the first read (v247: the third, 40 s); feaebc22 (live 854dba64) locks in neither. Under the same load, ~+2 s per read.

## v249: Final Bowser T7's Power Bounce (console 12-05 17:38 and 10:26, both 3 bounces)

17:38 replayed from the log (the T6 Charge capture, the Do Nothing confirm 258.3, the dodge, the shines): the T6 lock leaves one seed
(5b4c8a09) and the T7 states differ only in the bolt phases. They fall into two outcome families: the phases Phase 1's bolts and clock
imply (fb14's [36, 106] + M6 2825 = [1, 71], and its neighbours [0, 70], [4, 69], [5, 70], [125, 70], [129, 69]) give 913:5 914:4
915:6 916:3, the others ([102, 67], [103, 68], [105, 65]) 913:3 914:6 915:4. The fb2 bolt onsets (552, 607, fr 763, 827, 888, 1108)
all have a slot of their kind 0-5 frames before them on [1, 71]; [102, 67] / [105, 65] on 1 / 0 of them. So the true family was
[1, 71]'s: 915 was right but a 1-frame window (50% with the press spread), and the press read 913.6 (uncertain read, gap 100 ms); 912
and 916 give 3 there.

Root causes and fixes:
- **T7 look-ahead never ran** (fb2_live.js fb2PlanT7): `ppPick` returns before its later-frames scan when it is given the 6-bounce
  shares (`share4`), which T7 always passes, so v245's look-ahead never moved a pick (`fb2T7Later` always `later: false`). Now the
  likeliest frame with the spread in the FB2_T7_LATER frames is taken when it beats the pick by PP_SC_GAIN (the earliest within 0.01),
  logged `fb2T7LaterPick`. 17:38: 915 at 47% -> 1075 (4.6 s later) at 75%, 6+ for every state; 10:26: 578 at 38% -> 809 at 57-68%.
- **Bolt reads dropped on a capture that drops frames** (fbbolt_live.js fbbRead; 17:38 frame gaps 22-31 ms, 5 of 6 Phase 2 onsets
  dropped as 'frames'): the pictures within the kind's first nf frames are scored at their own frame (`obs[k].dk`, fbbolt_core.js
  fbbScore), gaps or not, when that gives 3+ pictures (`boltRead pics`). With fewer, a T6 / T7 onset still weighs the states by its
  timing (`fbbTiming`, `boltTiming`): a slot of that kind in fbbFactor's window keeps a state, none gives FBB_TFLOOR 0.4 (only the fb2
  clock: fb14's is re-fixed at locks). 17:38: [1, 71]'s share 0.15 -> 0.65.
- **Weak plans beeped while the states disagreed**: a T7 plan with the perfect-press share under FB2_T7_SURE 0.85 and the spread's
  under FB2_T7_GOOD is held ('Wait on the target screen ...', `fb2T7Unsure`) for up to FB2_T7_WAITMS 35 s after T6's outcome was seen,
  then the edge rule as before. 10:26 without the onsets: held (76% perfect press).

Not done: carrying the bolt phases from fb14 into the T6 lock as a prior (the scan of 34 logged fights: the implied phases fit the fb2
onsets in ~25, but in 9 the fb14 clock had drifted 7-40 frames by T6, so it would need the drift modelled).

Test: `test_v249_t7.js` (`window.__noT7Later`, `__noBoltGaps`, `__noBoltTiming`, `__noT7Wait` turn each off).

## v249 (NBG): Normal Boots Goombario phase 2 reads on the carried stream, the no-lock words, the turn count (console 12-05 17:56)

The runner skipped the Twink fight and stepped to phase 2 T2 by hand while phase 2 T1 was still on. After that:
- **The route ran a turn ahead.** T1's Peach Beam menu was taken as Mario's T2 menu (the v232 rule: the first bar hide of a turn with no read is
  Mario's). Goombario's T1 Charge hide came late on a false trigger and was ignored. Then Mario's real T2 menu hide, with his Super Charge's rays 0.5 s
  later, was taken for Goombario's confirm. The T2 read locked (55930523) under T3's label.
- **T3's read was dropped.** The runner stepped back by hand 2.7 s into the real T3 read, and the step back re-armed the reader.
- **T4 and T7 did not lock.** The full searches' bests were 1754 and 1762, at the noise level.
- **The headline stayed "WAIT: reading the seed" for 40 s.** makePlan put up the no-lock words, its next pass put the wait back, and both named
  Lakilester and T6.

**True seeds** (scored on the stream from the last lock): T4 3a641227, 1484 steps after T2's (31.8 s between the rays), at 6137; T7 55091615, 5090
steps after T4's (82.3 s), at 2341. Every seed off their streams scores under 1150.

**Fixes**
- **Carried window (`fb2_nbg_carry.js`).** A Super Charge read on a Goombario turn searches the window after the last fb2 lock (`FB2_T6`) first:
  40-68 steps a second, −150/+250, between 5 and 120 s. It uses the narrowed search, as T6 after a carried seed does, and skips the early stage 1.
  The full search runs after it if that doesn't lock.
  - Ten console lock-to-lock pairs of this route (12.4-91.1 s, 46-64 steps a second) all fall inside. Phase 1 to phase 2 (~21.7k steps in
    131-134 s) is past 120 s.
  - A pick with no scored runner-up off its stream stands at `FB2_NBG_LONE` = 3500. The narrowed search scores only what its bounds keep, and the
    fb2 full searches' noise bests are 1700-1900.
- **No-lock words.** The no-lock message stays over makePlan's passes and names the Goombario turn and his move (`fb2NoLockMsg`). The wait names
  Goombario's menu (`fb2WaitNbg`).
- **Turn count.** A Goombario hide that isn't this turn's (`fb2NbgHideLate`, no lock) starts the turn's menu count over, so the next hide is
  Mario's menu.
- **Step back.** A step back by hand between Goombario Super Charge turns while a read is under way keeps the read (`fb2ReadKept`, `FB2.keepRead`).

**Replay of the 22 kept NBG reads with a lock 5-150 s before** (the window from the live last lock):
- All 12 live locks lock the same seed.
- 7 live no-locks now lock: the 17:56 T4/T7, 12-03 18:59 #3, 12-01 18:31 ×2, 12-01 16:19 #2, and 12-03 19:30 T5's ff8f02e0 (1603 steps, the v234
  note's true seed).
- The 5 that still fail fail on the full search as well.
- A failed window costs 5-7.5 s before the full search (the window ±1 frame). A window that locks takes 0.4-1.8 s.

**Twink skipped:** phase 2 detection after the break (`fbnbHold`: Mario's position 0.6+ and 3 hides after the break) covers it. The 60.8 s break
was seen. The turn slip came from the step by hand during T1, which the turn-count fix above covers.

**Video** (17:45 recording): the Peach Beam on phase 2 T1 and Goombario's T1 Charge, then Bowser's hit (10 → 3 HP), Mario's T2 Super Charge (+3 popup, FP 14 → 10) and Goombario's T2 menu and Charge. So the lock the page called T3 was T2's: the route was a turn ahead, as the log shows.

Test: `test_v249_nbg.js` (`window.__noNbgCarry` turns the window off; `__nbgCarryReplay` lets a replay's candidates use its lone rule).

## v251 (log 12-06 13:59: Phase 2 T1 after a skipped Twink; the T7 look-ahead's wait)

- **Phase 2 T1 locked too late for a beep.** Phase 1 T2 failed and the runner skipped the Twink fight, so Phase 1's lock was only
  127.6 s (13114 steps) before Phase 2's T1 Charge. The gap-history window (v195) only knows Phase 1 -> Phase 2 gaps with Twink fought
  (198-300 s), so it missed (5.5 s, best 1903 at 1.03x), and the full search then locked the true seed 8321c4af 4.9 s later, 12.3 s after
  the Charge: no T1 plan. Now, when the time since Phase 1's lock is under `FBH_TWINK_S` (180 s; Twink skipped, a teleport) or unknown,
  the full search goes first, and the history window, then the whole window, only after it if it does not lock (`fbStreamSkipped` logs
  the gap). With Twink fought the v195 order is kept. Replays (`test_v251.js`, the five Phase 2 T1 reads on Phase 1's stream since v195):

  | read | gap | v195 order | v251 |
  |---|---|---|---|
  | 12-06 13:59 (Twink skipped) | 115 s | 8.2-8.9 s (history misses first) | **4.5-4.7 s**, full search |
  | 11-29 18:17 | 220 s | 9.6-9.9 s (history misses first) | same (history first) |
  | 11-30 15:12 | 225 s | 2.0-2.3 s | same |
  | 12-01 17:14 | 229 s | 8.7-9.2 s | same |
  | 12-03 15:49 | 229 s | 4.5-4.6 s | same |

  Putting the full search first for every gap was tried and rejected: it cost 3.4 s and 6.4 s on two of the Twink-fought reads.
- **T7's "13 s load" was the look-ahead waiting for a better window, not computation.** Timeline: T7 menu at 988.1 s with 1434 states
  (doubt 0.35, the T6 attack still unknown); Fire Breath seen at 990.4 s; the T7 plans held (no edge, best 14%) until a bolt's start
  time cut the states to 124 at 997.3 s (`boltTiming`, v249); then the look-ahead picked frame 940, 11.8 s on, at 91% (the next few
  seconds gave at most 41%); it rose to 99% and the press landed 0.03 frames off. The header now says so while it waits:
  "Stay on the target screen: a better window about N s on (the next few seconds give X%), press A on its last beep", N counting down.
  Battle menus have no time limit, so the wait cannot time out.
- **Phase 1 T2** (the runner's miss): the plan was frame 746 at 91% (3-frame window, 98 states, doubt 0.08) after a coin shine ruled
  the first plan (542) out; the press read 747.09, at the window's late edge. The video parts covering it did not arrive (the disk was
  full), so the outcome could not be checked against the picture. The recovery after it (waiting out Phase 1, the 81 s break, the step
  to Phase 2 T1 by the burst) behaved.
- No other faults in the log: all four Jr. Close Calls dodged, the Hallway, Phase 2 T2-T4 and T6 locked on the first read.

## v252 (console 12-06 14:20, Normal Boots Goombario run on v250)

- **Hallway Charge reads placed the burst a frame late.** Hallway T1's read locked only on its 5th placement, 7.5 s after the rays
  (the lock-by limit is 10.5 s); T4's needed a re-read. Over the 24 uploaded Normal Boots Hallway reads (`nbhw`), 15 first
  placements failed, 14 of them the same way: the DP put a skip at game frame 8 and the locking placement had none. With Goombario
  out, the burst runs 2-3 levels above `CHG_BRIGHT` on frames 7-19 (the 24 locked placements: sd 0.4-1.4 there), so the DP met the
  brighter pictures by moving them a frame later. `nbhw` now has its own curve, `CHG_BRIGHT_NBHW`, the mean of those 24 locked
  placements (frames 3..45). Replayed (6 re-reads allowed): all 25 kept `nbhw` captures lock on the **first** placement with the
  same seed as before (old: 15 on a re-read, up to the 5th; 14:20 T1 9.1 s -> 2.1 s). The curve is fitted on the same reads it is
  checked on. `window.__nbhwOldBright` restores the old curve (tests). Ultra Boots Hallway (`hw`) keeps `CHG_BRIGHT`.
- **Not page faults** (log + video):
  - Jr. T2 box A: the plan made on Goombario's read was a 1-frame window, 41% with the press spread (96% on a perfect press);
    no wider window was left in the box after the read. The press was +2.02: hit. It beeped because "Best chance" is 0.4.
  - Hallway Time Out: plan 95% (3 frames), press +1.79: missed.
  - Phase 1: three Super Charge reads dropped ("Phase 1 Super Charge") is the holding step working as designed (v217/v232).
  - Phase 2: the step by hand to T2 came before the page would have moved on its own (at T2's Super Charge, 3 hides after the break).
  - Phase 2 T2 box A: 62% plan (65% on a perfect press, 54 states right after the lock), press +0.43: Bowser's Fire Breath, KO,
    Life Shroom.
  - Phase 2 T3 box A read at +73.3, 10 frames before the plan: the video shows the box closed about 0.2 s after it opened, so the
    press was early (Bowser powered up with the Star Rod; no attack).
  - The log and video end at phase 2 T4's menu.
- `test_v252.js`; `test_v251.js` accepts VERSION v251 or later.

## v253 (ground-truth end-to-end fights: the game's true seed on every frame)

The page (v252) played full Ultra Boots Final Bowser phase 2 fights in the emulator (`fb2_route/fb14_e2e.py` FULL=1 LIVE=1
RUNNER=patient GUARD=1 TRUTH=1 VCLOCK=1 MARIO_HP=10 SHROOMS=3 FADEB0=640, b10 states), its beeps driving the presses, with
gRandSeed read on every frame. `tools/e2e_truth_report.py` sums each fight: per turn the read, the plan, whether the true state was
among the plan's states (the page's own fb14Truth / fb2Truth diagnostics), Bowser's outcome on the pressed frame and one frame either
side. `tools/e2e_overlay_video.py` draws the true seed and the page's reading on a kept turn (`videos/e2e_true_seed_t1.mp4`).

**15 fights on 10 seeds** (5 reruns): Bowser down 10 times (8 on T7, 2 on the backup T8), 4 lost, 1 harness crash (a1000002:
Chromium "Target crashed" at T3). The losses: 9e3779b9 (first run, T7 doubt jump, below), b2000002 and c3000004 first runs (T7
pressed a frame late by the harness, fault 1; c3000004's neighbours also failed), c3000004's rerun (fault 3). T1-T4: 58 turns, 54
planned and every one dodged; the other 4 are 51ed270b's T2 (no read, fault 4: hit) and T3 (no states, blind: dodged), both runs. Every plan's
state set held the true seed on the frame; in b2000002 and d4000001 the T1 fresh lock held it only as "aliases" (the true seed on
the frame, another coin timer or lightning phase: no state matched the next 90 frames), and every turn still dodged.

**Faults found and fixed:**
1. **The harness pressed the FB2 turns one frame late** (`fb14_e2e.py`, not the page). With the press on the plan's own frame the page
   read every T6 confirm 0.91-1.18 frames late (T2 / T4 0.02-0.13); b2000002's T7 bounce, pressed on the plan's frame, was short while
   the frame before (the page's own frame) took Bowser down. The page's FB2 clock runs one frame ahead of the harness's Mario-confirm
   origin; `FB2ORG` (default 1) moves the origin onto the page's clock. After it: T6 reads -0.17..+0.24. On console the beeps come
   from the page's own clock, so the runner was never affected.
2. **Weak T6 Do Nothing plans beeped at once** (d4000001 55%, b2000002 60%: both hit, the backup ending). The T6 plan was made once,
   at the lock, on 380-400 hypotheses still disagreeing. Now a plan under `FB2_DN_SURE` (0.85) with a perfect press and under
   `FB2_DN_GOOD` (0.8) with the spread is held - "wait on Lakilester's Strategies screen" - and made again every 0.7 s as the
   lightning comes in, up to `FB2_DN_WAITMS` (12 s) after the lock, and only while it improves (the best perfect-press share up by
   0.05 within `FB2_DN_STALLMS`, 5 s); then the edge rule as before. 51ed270b's rerun: held 4 s, then 81% (v252 there: 60%), dodged.
   e5000001: 400 hypotheses the bolts never narrowed (16 s at 60-78% with the old 25 s cap), hence the stall stop. A held plan never
   feeds the press correction (fb2Confirm) or centres the read (fb2SetP). `window.__noDnWait` turns it off (tests). The patient
   e2e runner now waits 30 s for beeps (was 12).
3. **The backup T8 beeped on states its HP read ruled out** (c3000004 rerun): after the backup T7 Mario was at 5 HP, which no kept
   state's attack leaves; the true state was in none of the 1311 states and T8 beeped 74-76% at doubt 0 - the bounce stopped short.
   The HP read still weighs nothing (`FB2_B7HP_ON` off since v136), but a read that fits none of the states now stops T8's beep
   ("No edge: Mario's HP after Bowser's T7 attack fits none of the page's states", `fb2B7OffModel`).
4. **Not fixed: a Super Charge trigger set off just before the burst** (51ed270b T2, both runs and a replay): the trigger fired
   ~0.5 s after the bar hid (base 80, +9), the shape check rejected it 0.5 s later at +40, and by then the real burst was past the
   trigger band: "Charge not seen: no burst", no T2 lock, a blind press, a hit. `chgRefeedAfterFalse` now feeds the held pictures
   again from the first one where a flash has faded back under the band (a synthetic bolt then burst triggers on the burst's first
   frame, `test_v253.js` 4), but here the brightness never fell back before the burst, so the replay still ended "no burst". The
   kept capture is the case to work from.

**Seen, not changed:**
- T7 after T6: the true states often carry 1-2 coin errors after the T6 outcome (taps sparse in the stretch the bar is up through
  Bowser's turn), and 9e3779b9's first run lost its T7 plan to a doubt jump (0.07 -> 0.99, "No edge"); its rerun won. Logged now:
  `fb2TruthPrune` (the true states kept, their coin errors, the true shines against the taps) and `fb2TruthRows` (the bounces true
  and false states give around the planned frame) - diagnostics, e2e only.
- T3's read (the Jelly turn) sits 0.8-1.25 frames early in every fight; T1's skip 0.54-0.65 late.

**Tools** (all diagnostic): `tools/e2e_truth_report.py`, `tools/e2e_overlay_video.py`, and `tools/seed_ocr.py`, which reads an
fp practice-ROM memory watch of `800743F0` (u32, hex) off a console recording: pass the 8 digits' box; with one seed read by eye
(`--calib FRAME=HEX`) it follows the RNG stream frame by frame (only seeds a whole number of steps on are candidates) and learns the
font as it goes; `--selftest` reads back 120 of 120 synthetic frames.

- `test_v253.js` (the T6 hold on the 17:38 T6 lock, the beep after the wait, the refeed on a synthetic bolt). The suite passes
  (test_v156 (1) fails as on v252). test_v106 / v108 / v110 skip their cases whose logs were in the deleted logs1114 / logs1115.

## Setup check (capture quality, per-setup Charge brightness, late-frame warning)

The runner asked what would help the page read the seed accurately and consistently. `charge_live/setup_check.js` adds three things,
all quiet unless something is off:

- **Setup check** (button under Start watching, and once by itself a minute after watching starts, showing only what is off). It
  reports pass / warn / fail with what to do: the frame timing over the last 20 s (mean and spread of the gaps between pictures, the
  share over 20 ms, pictures dropped), the tab hidden, main-thread stalls in the last 2 minutes, the capture size (under 640×480 =
  scaled down) and the source's frame rate, the coin box placed / no shine seen, and the Charge burst brightness against the page's
  curves. Logged as `setupCheck`.
- **Per-setup Charge brightness gain.** After each locked Charge read on an unshifted, unbanned placement (not a stream lock), the
  burst's levels as placed (`CHG.placeD`) are fitted to the profile's curve on its plateau (levels 40+, least squares through 0).
  The last 12 gains per profile are kept in `localStorage` `tot-capgain-v1` (button "Reset brightness calibration"). Once 5+ reads
  agree (MAD-sd <= 0.03) on a gain 2% or more off 1 (clamped 0.85–1.15), later reads place the pictures on the curve scaled by it
  (`chgBrightUse` in `chgGameFrames` and the shape check). Logged as `capGain`. Replays (`CHG.replay`) learn nothing unless
  `window.__scLearnReplay`; `window.__scNoGain` turns the gain off.
- **Late-frame warning.** While watching, frames arriving more than 20 ms apart on average for 6 s (3 polls of 2 s) show an amber
  banner: a Charge or lightning read may fail; close other tabs / lower the OBS encoder load / keep the tab visible. It clears after
  4 s back under 18.5 ms. Logged as `frameGapWarn`.

**Replays of the runner's kept reads** (167 sampled over the uploaded logs; gain learned from these same reads, gain off vs on):

| Profile | Reads | Learned gain (median, MAD-sd) | Used | Locked off → on | First placement off → on |
|---|---|---|---|---|---|
| hw (Ultra Boots Hallway) | 30 | 1.034, 0.012 | yes | 29 → 29 | **14 → 28** |
| dup | 25 | 1.028, 0.009 | yes | 25 → 25 | 24 → 24 |
| fb2 (phase 2 T6) | 25 | 1.105, 0.012 | yes | 19 → 19 | 19 → 19 |
| nbhw | 25 | 1.014, 0.008 | no (< 2%) | 25 | 25 |
| jr | 30 | 0.999, 0.005 | no | 29 | 29 |
| fbp1 | 12 | 1.008, 0.006 | no | 12 | 9 |
| fb1 | 20 | 0.998, 0.011 | no | 20 | 18 |

No lock was lost and no locked seed changed with the gain on. As with `CHG_BRIGHT_NBHW` (v252) the gain was fitted on the reads it was
checked on; on console it is learned from the runner's own reads as they lock.

- `test_setup_check.js`: the read gain, use only from the 5th agreeing read, disagreeing / shifted reads not used, the report, the
  late-frame warning on and off. The suite passes.

## v254 (more ground-truth emulator fights, with a console-like press spread)

`fb14_e2e.py SPREAD=1`: every beeped press is moved by a press error drawn once per press from its own stream (-2 3%, -1 20%, 0 54%,
+1 20%, +2 3%; the report's `jitter`). Ultra Boots phase 2, the same settings as v253, page v253 then v254's fixes as they landed:
**10 fight runs on 9 new seeds** (7beafe22 twice; plus T1-T2 replays of 51ed270b). Bowser down 3 times (2 on T7, 1 on the backup T8),
6 lost, 1 harness crash (80135771: Chromium "Target crashed" at T6). The losses: 7beafe22's first run (fault 2), b7d72365 and 94789f59
(T7, below), ad041d99, 5ff32385 and 403e9a99 (press spread, below). The machine ran 4 fights at once (load 10-15 on 4 cores) for most of it, so the
capture lost pictures and the press reads scatter about +-1 frame more than v253's idle runs; 11 more seeds were not run.

**Faults found and fixed:**
1. **A real Super Charge burst thrown out as a false trigger** (51ed270b T2, every run on v252/v253: no T2 read, a blind press, a hit).
   The page's brightness trace (`window.__chgTrace`, dumped by `test_fb14_live.js CHGTRACE=`) shows the camera brightening 75 -> 84 in
   the quarter second before the burst; the median of the menu's last 12 levels read 80, so the burst sat 10-14 under `CHG_BRIGHT_FB1`
   on frames 17-19 and the shape check counted 4 bad pictures. The shape is now measured from the lower quartile of those levels
   (`CHG.trig.baseShape`; the trigger's own base, its frame number and the false-trigger floor are unchanged): 2 bad pictures, kept.
   Replayed T1-T2 in the emulator: T2 locks (carried, 3.0 s), the true state in the plan, Bowser misses. T1 unchanged.
   v253's `chgRefeedAfterFalse` stays (it only acts when a flash fades back under the band; it did not apply here).
2. **The carried T6 window's pick lost to a full search that found nothing** (7beafe22 T6: the window's lone pick de8f16a0 at 7007 -
   the true seed, exactly on the stream at game step 3540 - and the full search's best 12cc871a at 1518, noise; they disagreed, so no
   lock: no T6 or T7 plan, lost). A lone pick of 2 CHG_MIN or more and 3x the full search's best stands when that best is under CHG_MIN
   (`chargeNarrowWeakFull`). Rerun: won on T7.
3. **T3's Strategies close read a frame early.** The 14 v253 fights (press exactly on the plan's frame): T2 / T4 +0.02 .. +0.13, T3
   -0.83 .. -1.25 every time (the same panel, after the Jammin' Jelly); v233's emulator check had T3 0.9 frames earlier than T2 too. T3's
   reading is moved a frame later (`FB14_T3_READ`, `fb14VanT`); T2 / T4 / the bar unchanged.

**Seen, not fixed:**
- **T7 and the capture lag.** In every T7 whose true family could be told apart (2b7e1516, ad041d99, b7d72365) the game matched the
  lag-1 family; the page weighs lag 0 at 0.75 (`FB2_LAGS`, fitted on console). b7d72365's T7 was planned on the lag-0 family's window
  and pressed on its own frame: short. Whether the console's lag is the emulator's capture simulation's is the open question - the fp
  seed watch (`tools/seed_ocr.py`) on a console recording would settle it.
- **94789f59 T7:** six states, every one with the true seed, gave 6+ bounces on 1448-1450; the game fell short on all three (Bowser at
  12). Not traced.
- **Press-spread losses** (the realistic kind): ad041d99 T7 (the true window one frame, the press a frame early), 403e9a99 T4 (a 1-frame
  hole beside the planned frame, the press a frame late), 5ff32385 T7.
- **T1 fresh-lock "aliases"** (94789f59, 00e84ce0 T4): the true seed with another coin timer; the true state's own early-T1 shines are
  predicted ~5 frames before the taps (falseTaps -46 / 147 / 194 against shines -51 / 141 / 189) while later ones match within 1.4, so it
  collects 7 coin errors and is cut. The early stretch is the build's battle start (FADEB0), which the console does not have; every turn
  still dodged.
- **"T7 coin drift" was the diagnostic's own doing:** fb2's truth test matches the seed on one frame, so it counts aliases with other
  coin timers; the exact true state (51ed270b) predicts the taps to within 0.6.
- **Normal Boots Goombario single-turn harnesses** (`nbg_e2e.py`, `nbg_e2e8.py`, v208-era): on an idle machine the T2 Charge locked
  (769ed89f 6992 at 4.0x; cce75c6e 5261 at 3.3x) but made no box-A plan, and T7 gave no plan, with 400-750 late pictures - the
  harnesses predate the Press-A box flow (v214) and need updating before their results mean anything. T6 Do Nothing: 100% plan, pressed,
  Mario lived.
- The backup branch after a T4 hit: the harness logged T6 "blind" while the page planned 94% and the press read -0.54 off it (a harness
  labelling issue).

- `test_v254.js` (the 51ed270b T2 brightness trace kept / T1 unchanged, T3's reading, the narrow check), `fixtures/v254_charge_trace.json`.

## Learned press spread, wider windows, weak-window notice (charge_live/press_spread.js)

The runner: "if there is more that can be added to make consistent higher let's run it". Most losses left are the press on narrow
windows, and the plans scored windows over PRESS_ERR (25/50/25 over -1/0/+1, sd 0.71) unless a session had 3+ non-lever presses.

- **The runner's spread.** 683 beeped presses in the uploaded logs (12-01..12-06), each lever's error about its own mean (the bias
  the lever stores remove): sd 0.957 (MAD 0.984); rounded -2 7%, -1 23%, 0 38%, +1 27%, +2 5%. Per lever 0.42-1.34 (jrcc_nothing
  0.95 n 183, timeout 0.93 n 93, dup3 1.23 n 81, jrpb5 0.88 n 51, fb2 0.91 n 38, hwpb4 0.65 n 20).
- **psPD()**: a normal over -4..+4 with sd from a pooled store of the runner's residuals (localStorage `tot-pspread-v1`, the last 80,
  fed by leverAdd and the non-lever presses, each lever's own mean removed), shrunk toward the fitted 0.96 (20 pseudo-presses),
  clamped 0.7-1.6. pressDist() falls back to it on a fresh page and blends the session's presses into it. The planners that used
  PRESS_ERR directly now use it: Jr. (jr_live zwChoose), the mix plan, Final Bowser T7 (kept to +-2 frames: the rows reach one frame
  past the window), Phase 1 T2. The state weighting by a beeped press (fb2 T6 luck rows) and fb14's anchored replans keep PRESS_ERR.
  `window.__psOff = true` restores PRESS_ERR everywhere.
- **Wider windows.** With the wider spread a 1-frame window scores 41% instead of 50% and a 2-frame one 66% instead of 75%, so every
  pick leans to the wider window. The 3 s look-ahead for a likelier window (KEY_LATER_S) now also covers the Jr. menu Close Calls
  (jrcc_nothing / bomb / syrup / hb: pressed on a battle menu, no time limit). Goombario's box (jrcc_gch) keeps its box limit.
- **Weak window.** A plan under 60% with the learned spread still beeps when it clears "Best chance" (the runner's setting is not
  overridden), but the display leads with "WEAK WINDOW (X% with your press spread): about a coin flip." and logs `weakWindow` once.
- **Calibration** (645 beeped plans with a logged window width and a known outcome; prediction = perfect-press share x the best
  placement of a window that wide under the spread): observed 63.3% works. PRESS_ERR predicts 69.3% (Brier 0.2445); the learned
  spread 61.9% (Brier 0.2407). By window width (observed / PRESS_ERR / learned): 1 frame 54% / 50% / 42% (n 261), 2 frames 54% / 75%
  / 66% (n 168), 3 frames 90% / 100% / 90% (n 111). The page's own logged p averaged 74.5% against the same 63.3%.
- Test: `test_press_spread.js`.

## v255 (Normal Boots Goombario in the emulator harness, the kept T6 reads, more fights)

**Fixed:**
- **Goombario's Charge confirmed during the Super Charge search threw the read away** (Press-A mode, the default since v214). With no lock
  yet the bar hide was taken for the turn's lever confirm, the route went to the next turn and its entry reset the reader: no lock, no box
  beep. In Press-A mode that confirm is not the lever: it is held (`FB2.boxPend`, `fb2BoxPend`) until the read ends - a lock opens his
  box on it (`fb2BoxPendOpen`), a no-lock passes it on as a confirm (`fb2BoxPendFail`, the route moves on as before); later hides wait
  while it is held. Found with the updated harness (below); `test_v255.js`.
- **The Normal Boots Goombario harness** (`fb2_route/nbg_e2e.py`) follows the Press-A flow: on the Charge turn it confirms Goombario's
  Charge on his target screen (CONF frames on, random 15-45) and the press is the page's box-A plan (`BOXA=0`: the old wait mode). Its
  late pictures (400-750 per run in v254) came from running without `VCLOCK`; with `VCLOCK=1 LATEMS=600000` none are late.
  Three seeds, T2 Charge: locked 6.2-7.2 s after the rays (769ed89f 7225 at 4.1x, cce75c6e 6111 at 3.3x, 6ef664cd 7180 at 3.6x), box-A
  plans 53% / 44% / 63% (beeped at the default "Best chance" 0.4), pressed on the plan: Mario lived 2 of 3 (the 44% plan was hit).
- `fb14_e2e.py SCAN7=1`: the main T7's Power Bounce replayed on d-12..d+12 (Bowser's HP after each), the truth for a T7 window.

**Investigated, not changed:**
- **The kept T6 (fb2) reads that do not lock in replay:** 112 kept T6 captures over the uploaded logs, 98 lock in replay, 14 (10
  distinct) do not - 9 of the 10 did not lock live either. 8 of the 10 are degraded captures from v97-v124 pages (before the frame
  worker): a trigger base of 30-58 (a false trigger on a fade, the menu reads ~81) or stalls of 180-630 ms in the pictures. The other two
  (yql27p, v145, clean; o3lm8k, v215) score nothing over noise even against the RNG stream window after the last lock before them
  (`scratchpad/v255/t6stream.js`: 2569 / - seeds, best 2652 at 1.06x), so their true seed is not on that stream (a retry or revive in
  between) or the pictures are off; jn76dj locked live on its narrowed candidates and does not replay (52 dropped frames). No fix.
- **The T7 lag question:** the 3 distinguishable T7s of v254 matched lag 1; no new distinguishable case this round (94789f59's rerun
  diverged at T2 and never reached a T7 plan). The console logs do not record a T7 outcome the page can check frame by frame, so the
  0.75 lag-0 weight stays until the fp seed watch gives a console truth.
- **94789f59's T7** (v254: six true-seed states gave 6+ on 1448-1450, the game fell short): the rerun took another path (its T2 read
  -2.92 off a press on the plan's frame, then a hit and a retry), so the case did not recur; its T7 scan with SCAN7 is in place for the
  next time.

**Fights** (Ultra Boots phase 2, SPREAD=1, 2 at a time plus one NBG / rerun slot): 5 runs - 68fad047 Bowser down on T7; 5706bfa5 lost (T4
hit with a +1 press on a 100% plan, T6 hit on a 79% plan, T7 59% pressed +2); 94789f59 rerun lost (above); a978c7a8 and 37a3d989
Chromium "Target crashed" at T3 / T6. 10 queued seeds not run. The crash rate (2 in 5, 3 in 23 over v253-v254) is the harness's
limit now.

- `test_v255.js` (the held confirm, the no-lock pass-on).

## v256 (pre-phase-2): 12-07 16:01 Normal Boots run with the fp seed watch

The run showed gRandSeed (0x800743F0) on screen. `tools/seedwatch_follow.py` + `tools/seedwatch_decode.py` read it off
the recording: 50182 of 56086 video frames decoded, every one chained to the previous on the RNG stream.

- **Every Charge lock was the true seed** (Duplighosts, Jr. T1/T2/T4/T5, Hallway T1/T4: 0-22 steps from the decoded stream).
  The Duplighosts -> Jr. gap search found 3513 steps; the truth is 3512 (the 1 is the 60 fps frame pairing).
  Goombario's ray reads' top seeds were on the true stream every turn.
- **Jr. T3 (the Life Shroom):** not a page fault. Press-A box plan, a 1-frame window at 48% (72% even on a perfect press:
  the states disagreed), beeped as a weak window; the press read +0.68 frames late. Wait mode models 81-86% there.
- **Hallway Time Out (73% planned, 54% by the press):** a 1-frame window and no keyLater move within 3 s. Half of the 97
  logged Time Out plans were 1-frame windows, and logged keyLater moves reached the 3 s edge (up to 105 frames), so
  Time Out and the Hallway Power Bounces (battle menus, no time limit) now look **6 s** ahead (`KEY_LATER_S`). On 120
  single-state seeds (test_v124's harness) the odds and plan times are unchanged (mean 0.929, plan <= 60 ms); the gain is
  for live plans with several state groups, not yet measured on console.
- **RNG steps measured (true seed):** Duplighosts lock -> Jr. T1 3512 steps / 67.3 s (1.74 per frame); Jr. -> Hallway T1
  5406 / 141.2 s (1.28); Hallway -> phase 2 T1 37108 / 375 s (3.3). The overworld runs ~1.0 step per frame inside the
  castle and outside by the braziers alike.

Test: `test_v256_hw.js`.

## v257 (phase 2 NBG): 12-07 16:01 Normal Boots Goombario phase 2, checked against the fp seed watch

The video (2026-12-07 15-46-24) shows gRandSeed every frame; read off it by following the LCG (`tools/fp_seedtrack.py`:
glyph templates from 13 labelled frames, each frame's candidates the stream from the last read, best vs next ~0.06 vs 0.13+; fp drops
leading zeros, left-aligned). 9062 seed changes read from 10:00 to the end. The input display (A button) gives the presses.

- **Every phase 2 lock was the true seed** (T2 c1238733, T3 0759ee03, T4 e29fc7fe, T7 22362cbc, T8 c35e7075 all on the stream). T8's
  is the seed before the *second* sparkle creation (confirm + 16), not the first: the read came off the re-trigger after a false trigger.
- **The fb2 clock was 3-4 frames late on every turn.** True confirm frames from the seeds (the Super Charge's two creations, 22 draws on
  + 13 / + 16) and the input display (its A 3-4 frames ahead of the game's confirm): the trigger fired on confirm + 18.7 / 18.7 / 20.3 /
  19.7 (T2 / T3 / T4 / T7), taken as + 16. So every read was early and every beep late against the model by the same amount:

  | Turn | Planned | Page read (err) | True press | vs plan |
  |---|---|---|---|---|
  | T2 box A | 249 | 247.31 (-1.69) | 251.2 | +2.2 |
  | T3 box A | 233 | 232.36 (-0.64) | 235.2 | +2.2 |
  | T4 Headbonk | 145 | 141.63 (-3.37) | 145.75 | +0.75 |
  | T7 Do Nothing | 253 | 253.81 (+0.81) | 256.75 | +3.75 |

  T4's "early" press (the runner: "good by a fluke? i think i was early") was on the model's frame; T7's press "on the beep" was 3.75
  late and Bowser's AI (true seed 68049d42 on confirm + 269.5) drew the Star Rod; on the planned frame (seed f31f021f) it was a Lightning
  Blast. T4's carry to T5 / T6 was conditioned on the misread press (+4 frames off, at the edge of the read's shifts), so the item turns
  planned on mostly wrong states. The trigger came 15.3-16.4 frames after the bar hide on all 5 phase 2 locks here and 15.5 / 16.1 on
  the Ultra Boots T6 locks of 12-05 17:38 / 12-06 13:59 (same capture), so the Ultra Boots T6 / T7 clock is most likely late too (task:
  T6 Do Nothing plans 35% vs 70%).
  **Fix:** `fb2D0()` anchors the clock on the bar hide that armed the trigger (`CHG.trig.hideT`): frame 16 = hide + `FB2_HIDE16`
  (12.3, fitted on the four presses; residuals -0.8 / +0.1 / -0.5 / +1.1 frames, against 2.8-4.1 on the trigger alone), clamped
  -1..6; no bar hide or a gap off 9-21 frames: the trigger as before (tests, replays). `fb2Pic`, `fb2PressT` and Goombario's ray read
  clock use it; `fb2Lock` logs `d0`. `window.__fb2NoHideAnchor` turns it off. **Normal Boots Goombario only:** re-scoring the 79
  logged Ultra Boots T6 Do Nothing presses with a seen dodge / hit, the trigger's clock told them apart (inside the planned window 60%
  dodged, outside 32%) and the bar-hide clock did not (29% / 57%), so the Ultra Boots T6 / T7 clock stays on the trigger until a
  seed-watch run checks it (`window.__fb2HideAnchorAll`). Only 2 logged NBG Do Nothing outcomes exist (both through Repel Gel), too
  few to re-score; the NBG evidence is the frame-by-frame check above.
- **Item turns beeped too early:** T5 / T6 planned Goombario's Do Nothing from 74 / 70 frames after the item's A, while his menu was not
  up (both targets passed, re-planned 2-4 s later). True: after the Repel Gel's A his menu's first input at + 104 and the Do Nothing at
  + 211; after the Jelly's + 170 / + 262. Now no frame before A + 110 (Repel Gel) / + 165 (Jelly) (`FB2_NBG_JMIN`, `fb2ItemKMin`).
- **T6 now aims for the wave** when it is still to come (Settings "Bowser's wave" on T6, set by a T5 miss): goal `wave6` (his choice
  the wave, so no Star Shield). With no edge for it, the plain "no Star Shield" goal (`fb2NbgWaveGoalOff`). The route wants the wave on
  T5 / T6 (none on T8 then); here T6 drew Fire / Claw, T7 the Star Rod, T8 the wave.
- **Phase 2 entry:** the runner stepped to T2 by hand again. The move needs 2 hides since the break now (was 3: one missed hide would
  have dropped the T2 read as phase 1's), and the holding step says "no need to step".
- **Bowser's vars chained from T7 on** (`FB2N.vc`, `fb2NbgChain`, `fb2NbgApplyAtk`): the route's plan vars (no Star Rod since T1, the
  wave on T5 / T6) were used for every turn, so after T7's Star Rod (enchanted: no Star Rod again) and T8's wave (its counter reset)
  every later plan was on the wrong vars. Now each T7 / T8-type close applies its states' likeliest attack, and the next turn starts
  there. On the chained T9 / T10 vars (enchanted, the wave 1 / 2 turns back) Bowser's AI has no Star Rod draw and no wave path, only
  Body Slam / Claw / Fire (the route's vars gave a 75% Star Rod); the user saw a KO on T9 and a dodge on T10. The exact AI frames
  of T9 / T10 could not be pinned from the seeds alone (a 2-draw attack matches many frames without the turn's press).
- **Extra turns before the bounce** (the runner did Super Charges on T9 and T10 - the seed watch shows both pairs of sparkle creations -
  but the bounce step never read them): the bounce step now arms the Super Charge reader, and a Super Charge read there runs T8's step
  again (`fb2TrigHook`, the read kept, `fb2NbgExtraTurn`) on the chained vars and the last turn's HP; its Do Nothing close carries to
  the bounce (Close Call dodge, guarded hit, KO and the Life Shroom: NBG.after), so every bounce turn after however many extra turns
  gets its plan. Not checked against this run's T9-T11: the page never captured those two Super Charges, so there is no read to replay.
- **Not fixed:** a turn whose goal failed (the wave, the Star Rod) carries nothing to the next menu (no model for their effects on to
  it): fine when the next turn is a Super Charge (it locks again), not when the runner bounces straight after. T8's lock was the seed
  before the *second* sparkle creation (confirm + 16): from it the true + 13 seed is 24 steps back (9d769f6d, found by running Mario's
  two creations back from it), but making the lock test both placements needs the lock pairs (pattern, coin offset) rebuilt on the
  shifted rays frames - not done. The Repel Gel itself is modelled (v225); the cheated-in item changed nothing else.

Test: `test_v257_nbg.js`.

## v258 (phase 2 Ultra Boots): 12-07 17:09 fight checked against the fp seed watch; the T7 strip

The runner's clean Ultra Boots phase 2 (page v255, Bowser at 80 HP so he lived through the 6 bounces) with the gRandSeed watch on
screen. `tools/seed_ocr.py --box 925,694,208,24` with six seeds read by eye: 7781 of 7881 video frames on the stream.

- **Locks:** T1 a6e84194, T2 81055a89 (carried), T4 1b34ac2e (carried), T6 cb984ebb (q 17, the setup check's fb2 gain 1.119 in use):
  each is the seed the watch shows on the frame before the Super Charge's first 22-draw sparkle creation. No offset, gain or not.
- **T6 Do Nothing, exact from the stream:** the true family (8405a1c9, phases 29/189 - 30/190) runs the idle model from frame 61; the
  AI's 4 draws start on the seed that begins frame 224, so P = 211 (Fire Breath, dodged). Planned 210, read 209.93: the trigger's clock
  is ~1.07 frames late here. The four coin shines of T6-T7 (pic - 4.8) are 0.13 / 1.32 / 0.94 / 0.36 frames early against the true coin
  draws (mean 0.69): the same direction.
- **T7 target A, exact from the stream:** the idle model from the T6 test matches the watch frame for frame to the bounce; the first hit's
  11 draws start on the step that begins frame 643, so d = 598 (6 hits). Planned 597 (window 597-598), read 595.53 (2.47 early).
- **Which clock for Ultra Boots:** trigger clock reads -1.07 / -2.47; the bar-hide anchor (12.3; the trigger came 13.97 frames after the
  hide here) would read +0.60 / -0.80; a fixed +1 frame -0.07 / -1.47. The anchor is closer on this fight, but it moves the older Ultra
  Boots logs 3.2-3.8 frames (their trigger came 15.5-16.1 after the hide) and the 80 logged T6 outcomes reject that (in-window dodges
  60% -> 29%); a fixed +1 keeps them (62%; +1.5 66%; -1 46%). So Ultra Boots takes `FB2_UB_D0 = 1` (fb2D0, live triggers with a bar
  hide; `window.__fb2UbD0`). Medium confidence: one seed-watch fight (two presses, four coins) and the 80 re-scored outcomes, on the
  practice ROM.
- **T7 lag:** the true d is 2.5 frames after the press read (1.5 with the +1 clock), never before it, so nothing here favours lag 1
  (logic = clock - 1); one press cannot fit the weight. FB14_LAGS / the T7 lag-0 weight 0.75 unchanged.
- **T1-T4:** reads against the input display's A (the same lead each turn): T2 / T3 sit 156.3 / 156.2 game frames after it, T4 158.1
  (a video frame slip between T3 and T4 can account for part); no absolute check (no fb14 frame-by-frame replay here).
- **RNG steps per game frame:** T1-T4 menus 2.0 (the aura), T6 / T7 menus and the T6 Fire Breath 1.06, the Power Bounce 1.5, T4's
  attack to the T6 menu 13.7.
- **The T7 strip ("the timeline did not show anything on t7"):** the plan's frames began at `from`, the beeps' lead (~1.7 s) ahead of
  now, while the strip shows now to now + its zoom (1.5 s here), so it stayed empty while the runner waited on the target screen (the
  look-ahead's window was 9 s on). The plan now also works out the frames from just before now (`fromD = now - FB2_T7_PAST (12)`; shown,
  never beeped), and an aim past the strip's right edge is pointed at from the edge with the time to it ("window in 2.4 s").

Test: `test_v258_ub.js`.

## v258 (aura siblings): a split's score against its fit's best split weighs at FB14_SIG_ALT x FB14_SIG

12-07 15:39 console (fp seed watch): T4's wave hit on a 93% plan. The true aura split 21120000021010130110 was in T1's fresh
fits, but its sibling ...21111... (one aura draw a frame later, the same coin shines and T1-T3 outcomes) carried 7.6x its weight:
the binomial prior x2.14 and the rays' score x3.6 (the sibling 33.4 ahead, 1.3 FB14_SIG). The two splits differ only in the respawns
of one residue class. Over the 71 kept e2e truth locks (exact emulator pictures) the true split scored up to 23 below its fit's best
split (34 of 71 at 0; 9 below -5); the binomial share alone (wRel 0.467 = 1 / 2.14) is the commonest reason the truth was not top.
So `fbAuraVariants` weighs a fit by its own score at FB14_SIG and each split against the fit's best split at FB14_SIG_ALT (4) x that.
15:39 T1: sibling / true 7.67 -> 2.95; rescoring T4 from those states (the 12 that reach both true Charge seeds with the true T1-T3
outcomes, no later coins): frame 2419's risk 23% -> 35%, the best target stays 2420 (0.905 -> 0.875 with the learned spread), so
this run's pressed frame would not have changed; the planner already sums state weights, so siblings now hedge in proportion.
The binomial prior is kept: the four true patterns known (emulator, 10:21, 15:39, the e2e build) count 0/1/2/3 like Binomial(16, 1/20).
`window.__fb14SigAlt = 1` restores v257. Test: test_v256_t4wave.js (sibling / true under 3.5x).

## v260 (phase 2 timer and press judge): 12-09 14:45 Ultra Boots and 14:52 Normal Boots Goombario, checked against their videos

The runner (14:45, a first-try win): "the timer didnt show for some of them, and it was certainly off on the post-input judge for some of
them". Both recordings show the page itself and the controller's input display, so each turn's A press, the game's reaction and what the
page showed are on video (no fp seed on screen this time). The video and the log line up on the status bar's hides (page `barHide.at` =
video frame x 16.667 ms + 144230 ms for 14:45, + 552491 ms for 14:52, within a video frame over all hides).

14:45 Ultra Boots, phase 2 (true error = the page's reading moved to the video's own close of the screen it reads):

| Turn | Plan | Timer / strip | A (video frame) -> close read | Judged | True |
|---|---|---|---|---|---|
| T1 skip A | 418 (417-418), 60% | countdown; strip empty until 1.5 s before | A 1214, box gone 1226; the page's first picture without it 6.4 frames later (no pictures in between) | +7.23 (no check: over 5) | about +0.9 |
| T2 Do Nothing | 991 -> 1090 (1087-1096), 87% | no countdown, no strip for 0.9 s after a bolt read; strip empty until 1.5 s before | A 2563, box dims 2573; read at 2568.7 | -2.2 | about -0.1 |
| T3 Do Nothing | 1632 (1630-1633), 81% | strip empty until 1.5 s before | A 3650, gone 3661; read 3660.7 | +1.24 | +1.24 |
| T4 Do Nothing | 2209 -> 2236 (2236-2237), 88% | no countdown, no strip for 2.2 s (6 s before the press); then empty until 1.5 s before | A 4860, dims 4869; read 4868.7 | -1.01 | -1.01 |
| T5 Peach Beam | (nothing timed) | | | | |
| T6 Do Nothing | lock; held 5.4 s ("wait on the Strategies screen"); then 441 (win 9), 84% | the held 5.4 s showed T4's press from 33 s before; the plan's strip empty until 1.5 s before | A 7476, dims 7485 | +0.29 | +0.29 (A -> dim 9 frames, as T4) |
| T7 Power Bounce | 834 (2 frames), 64% | shown (v258) | A 8262, close 8270; read 8270.7 | -0.64 | -0.64 |

Causes and fixes:
- **T2's judge (stale picture):** the T2 close sat inside a 171 ms long task (a bolt read) that ran in the frame callback between the
  picture's capture time and the target screen's sample further down `onFrame0`; the sample then drew the video as it was ~200 ms later
  (the box already dimming) under the old time, so the close read 4.3 video frames (2.1 game frames) early. The target box is now sampled
  at the top of the callback, before the Charge / Final Bowser / bolt readers (the coin and the status bar already were).
  `window.__targetSampleLate` restores the old order (tests).
- **T1's judge (picture gap):** the Cloud Nine message box's "gone" was the first picture without it after ~213 ms of no pictures, so it
  read 6.4 frames late. A gone across a gap (last picture up more than FB14_CLOSE_GAP before) went anywhere in it: the carry takes the skip
  on the gap's frames (fb14GapShifts, as v200's Strategies read) and the press check reads the gap's middle, labelled with the range and kept
  out of the learned press bias (`fb14SkipGap`; `window.__noSkipGap`). Here that would have shown +4.5 (range +1.9 .. +7.2, uncertain): the
  true +0.9 sits at the gap's early end, so the label, not the number, is the point.
- **T2 / T4's missing countdown:** each bolt read with new states dropped the plan and asked for a new one; on T1-T4 that plan waited on the
  share worker (1.2 / 2.2 s), so the page said "no press" while the old plan's beeps were still scheduled. The plan whose beeps are still
  scheduled now stays up until the new one replaces it (`fbbReplan`, as fb14KeepIfOrphan after a refine; `planKeptBolt`; `window.__noBoltKeep`).
- **The empty strip (T1-T4, T6; Normal Boots T5 / T6 / T8):** a plan's frames began at its first beepable frame, the beeps' lead (and on a
  key-later frame several seconds) past now, while the strip shows now to now + its zoom; so it stayed empty, or a few cells at its right
  edge, until the window was 1.5 s off - v258's T7 complaint on every other turn. As v258's T7: `fb14Plan` works the shares out from just
  before now (`a0`: not before the states' horizon, the turn's Do Nothing minimum or the skip's message window; FB14_PAST 12 frames) and
  `fb2PlanP` its rows from `Pd` (FB2_T7_PAST; not before FB2_PMIN, the states' start or Goombario's menu); shown only, never beeped (the
  choice still starts at the first beepable frame: the aims are unchanged). `window.__noStripPast` restores the old range. Costs ~25% more
  share frames per plan.
- **T6's hold:** while the T6 plan is held (v253: the states still disagree), the held plan's frames are shown dimmed on the strip
  (`st.planHold`, its own step, at most 20 s; no countdown, no beeps) instead of the last turn's press.

14:52 Normal Boots Goombario (no comment from the runner): T2 Super Charge no lock; T3 box A 99% (-0.51), T4 Headbonk 43% on a 1-frame
window (-0.72, "fails, at the edge"), T5 +0.24, T6 -1.26, T7 Do Nothing 55% on 2 frames (-0.70, "fails, at the edge"), T8 +1.99.
- **The judges are the video's:** T4 is read off the status bar's hide, on its exact video frame (8890). T7's box dims 9 video frames after
  the A, as every Do Nothing here; a bolt crossed the box 4 video frames before the dim, but the read sits on the dim (0-2 video frames after it, from
  the trigger's clock; the bolt would have read 2+ game frames early), not on the bolt. No stale-picture or gap case on this fight.
- **Did they fail?** T7 yes: Bowser used the Star Rod (the page's read gave it 48%). T4 no: Bowser breathed fire and missed Mario (Close Call,
  Mario stayed on 3 HP) - at the read frame the states gave that 40%, so "fails" there means "outside the window", not "the turn failed".
- **Were 1-2 frame windows the best?** By the model, yes: the look-ahead (W + FB2_KEY_S) found no wider or likelier frame (no keyLater /
  widerWindow logged); T4's best was 43% against 1.6% blind, T7's 55% against 24%.
- The strip was empty before the window on T5 / T6 / T8 (plans 5 s ahead): fixed above.

Not checked: the T1 gap's cause (no pictures for ~213 ms; a bolt read's work is the likely one) and whether other readers that sample later
in the callback (the HP watch, the Cloud Nine box, the attack reads) also took stale pictures - they read changes that last many frames.

Test: `test_v260_ub.js [UB log] [NBG log]` (both 12-09 uploads by default).

## v261 (Normal Boots Goombario): phase 1 and phase 2 T1 followed off the status bar; the move to phase 2 T2 with no click

The runner (12-09 14:52): "we might have to track every turn in phase 1 and phase 2 for normal boots since it doesnt work unless i click it".
The log: the route sat on the holding step (14) through all of phase 1 and phase 2 T1, then `userStep` 14 -> 15 at t 655607; phase 2 T2-T9
moved by themselves after it (fb2StepByConfirm 15 -> 22). Every Normal Boots Goombario log since v232 shows the same: 12-05 17:56, 12-06
14:20, 12-07 16:01 and 12-09 14:52 stepped by hand; 12-04 17:18 moved on a one-off 'hand on Mario' screen close 1.5 s before T2's menu (the
step's generic close; no other log has one on that step). None moved by the T2 read.

**Why it needed the click.** Nothing on the holding step was waiting for an event Normal Boots lacks: its only move was T2's own Super Charge
read (fbnbHold, from v217 / v232), which starts ~1.5 s *after* T2's menu closes (the early maps). So through phase 1, the phase change and
phase 2 T1 the page said "Phase 1" and the runner, about to Super Charge, stepped by hand every time (2 s before T2's menu on 14:52). Phase 1's
T1 Charge read was taken and dropped as designed (`fbnbPhase1Charge`, `chargeAbandoned` "Phase 1 Super Charge").

**The many chargeFalseTriggers:** the holding step arms the Super Charge reader (chg fb2) for the whole of phase 1 and phase 2 T1, so the
reader's brightness trigger fires on the other flashes there: Mario's T2 Jump (566059, 567939), right after Goombario's T2 Do Nothing (570542,
570894), the Star Beam (580490 - 601204), and Goombario's T1 Charge glow in phase 2 (647204 - 649270). Each was dropped by the burst's shape
(`chargeFalseTrigger` / `chargeRefeed`); none moved the route or reached a read. Left as they are: the reader must stay armed for phase 1 T1's
read (it marks phase 1) and as the fallback for T2's.

**The turns, off the bar's hides** (the same on all 5 logs; checked frame by frame on the 14:52 video, page t = video frame x 16.667 + 552491):

| | Hide | bar up before it | 14:52 (video s) |
|---|---|---|---|
| phase 1 T1 | Mario's Charge menu, the 1st hide after the arena's break; its Charge read there (n = 1) marks phase 1 | 1.6-9.7 s | 554524 (2.0) |
| phase 1 T2 | Mario's Jump menu (Goombario's T1 Do Nothing gives no hide) | 6.8-7.8 s (Bowser's T1 turn) | 564524 (12.0) |
| | Goombario's Do Nothing | ~2 s | 570407 (17.9) |
| phase 1 T3 | the Star Beam menu | 9.3-9.5 s (Bowser's T2 turn) | 580340 (27.8) |
| phase change | a break of 60-189 s (41 s here: the practice ROM's warp to phase 2) | | 621240 |
| phase 2 T1 | Peach Beam's menu, then Goombario's Charge | ~1.7 / ~2.5 s (9.7 s here after the practice menu) | 630923, 646990 |
| phase 2 T2 | Mario's Super Charge menu | 6-10 s (Bowser's T1 turn) | 657557 (105.1) |

`fbnbTrack` (fb2_live.js, from `fbnbBar`): phase 1 T1 when the holding step's Charge read is the 1st hide after a break (`FBNB.t1At`); a hide
with the bar up `FBNB_TURN_UP_MS` (5 s) or more starts Mario's next turn (T2, T3); a break after T1's read is the phase change (phase 2 T1,
`FBNB.p2At`); on its 2nd hide (Goombario's T1 Charge, 8-12 s before T2's menu) the route moves to phase 2 T2 by itself (`fbnbPhase2Move`).
That hide is not T2's (`FBNB.moveT`: fb2NbgHide skips it), so T2's own menu hide is read as Mario's T2 menu (`fb2NbgMenuHide`) exactly as
after the click, and the turns after T2 move as before (their confirms). Each turn is logged (`fbnbTurn`) and shown on the holding step
("Phase 1 T2: Bounce x3; Do Nothing ... no need to step"). The 2nd-hide move does not wait on T2's Super Charge (the v249 trap - stepping to
T2 *during* phase 2 T1, its Peach Beam menu taken as T2's - is avoided because the move comes after both T1 hides).

Fallbacks and overrides: a click moves the route either way (the move fires only from the holding step, once per phase change); with T1's
read missed the old move on T2's read stays, and after the phase change T2's read now moves the route at any hide count (both T1 hides
missed). A Peach Beam hide missed: the move comes on T2's own menu hide, that hide skipped; Goombario's T2 confirm still reads (a real trigger
is up then). `window.__fbnbNoAuto` turns the move off (the turns still followed).

Not changed: phase 2 T2-T9 (they already moved by themselves). Not checked live: the move on console (all evidence is the 5 logs' replays).

Test: `test_v261_nbg.js [14:52 log] [more logs]` (the 14:52 replay with its userStep stripped: the move at 646990, 8.6 s before the click, T2's
menu at 657557 read as Mario's; the 4 older logs: phase 1 T1-T3, the move on the 2nd hide after the phase change, the next hide read as T2's
menu). test_v232 checks the fallback with `__fbnbNoAuto` and takes the v261 words.

## v262 (Normal Boots Goombario): every Final Bowser turn counted, phase 1 and phase 2; the route re-synchronised off the bar and the Super Charge reads

The runner (12-09 16:00, page **v260**, not v261): "it is completely broken. TRACK EVERY TURN" (then: "track every turn in phase 1 and phase 2 so
no mistakes happen"). The log (201 events, erased at t 713187) and the video 2026-12-09 15-57-59 (the page and the input display beside the
game; page t = video s x 1000 + ~712000, lined up on the bar's hides within ~0.2 s).

**The fight, turn by turn (video) against the page's step (log):**

| t (video s) | the game | the page (v260) |
|---|---|---|
| 715202 (3.2) | **phase 1 T1**: Mario's Super Charge menu (10/10 HP, 15 -> 11 FP) | its read (715748) moved the route to **phase 2 T2** (`fbnbPhase2` hides 6, gap true) - wrong |
| ~717-725 (5-13) | Goombario's Do Nothing (no hide), Bowser's Fire Breath 10 -> 1 HP | T2 read locked; T2 waits for "Goombario's confirm" |
| 725752 (13.8) | **phase 1 T2**: Mario's Multibounce menu (3 FP; bounces 4, 3, 2) | taken for Goombario's T2 Charge confirm: his box opened, box-A plan 412 |
| 729698 (17.7) | the bar back after Mario's bounces | read as Goombario's box A: "15.47 frames late, works false" - it was no press of his |
| 731669 (19.7) | Goombario's Do Nothing (the Strategies box) | taken for Mario's T3 menu |
| 741619 (29.6) | **phase 1 T3**: the Star Beam menu (Bowser used the Star Rod before it) | taken for Goombario's T3 confirm: route on **T4** |
| 741-763 | Star Beam, the phase change cutscene (Peach); ~47 s a save loaded (phase 2 start) | 5 Star Beam bursts dropped as false triggers |
| 763402 (51.4) | bar back after a 21.8 s break: **phase 2 (try B) T1** | the runner clicked T4 -> T2 (764938) |
| 767435 (55.4) | Peach Beam menu | taken for Mario's T2 menu |
| 777999 (66.0) | the Peach Beam's flash | read as T2's Super Charge (10.6 s after the menu): no lock (792616) - the reader then stayed `nolock` |
| 779118 (67.1) | a save loaded again (the bar hides as the screen goes black) | "too early" |
| 807935 (95.9) | bar back after 28.8 s: **phase 2 (try C) T1** | (still on T2, reader stuck) |
| 810102 / 826102 | Peach Beam menu / Goombario's Charge | "late" hides, ignored |
| 835768 (123.8) | **T2**: Super Charge menu (14 -> 10 FP) | **never read** (no trigger: the reader was stuck since 792616) |
| 840785 (128.8) | Goombario's Charge | "late", ignored; Bowser's Fire Breath KO's Mario, the Life Shroom (10 HP) |
| 862468 (150.5) | **T3**: Super Charge menu | the runner clicked T2 -> T3 (860697); read locked |
| 866785 / 869964 | Goombario's Charge, his box A (judged -1.94, the plan 220 at 60% on 2 frames) | route T4 at the box A; Bowser's T3 Fire Breath, guarded, 10 -> 1 (the 10 HP goal: his attack guarded) |
| 876618 (164.6) | **T4**: Super Charge menu | locked; Headbonk plan 162 at 9% |
| 882118 (170.1) | Goombario's Headbonk target A (judged +2.23) | route T5; Bowser then used the Star Rod (the video ends 179.8 s) |

**Root causes**
1. **Phase 1 T1 taken for phase 2 T2** (717399): the holding step decided by the count of hides since the last 20 s break, and that count was
   stale (6): the save was loaded into phase 1 with no break. Nothing checked the next turns against it.
2. **Each later turn one off**: the T2 step took Mario's Multibounce menu for Goombario's confirm (a Charge read was on the turn), the bar back
   after the bounces for his box A (the "15 frames late" press - no press of his; the Multibounce on video), Goombario's Do Nothing for Mario's
   menu and the Star Beam for Goombario's T3 confirm. A confirm moved the route one step whatever the hides around it said.
3. **A Peach Beam flash read as a Super Charge** (777999, 10.6 s after the menu: the fb2 reader arms on any hide, here a short flicker), and its
   no-lock left the reader `nolock` on the T2 step: no later hide re-armed it, so try C's real T2 Super Charge was never read, and every hide
   after it was "late" (its clock ran from the flash).
4. **No re-sync on a save load**: the 21.8 s and 28.8 s breaks (saves loaded) changed nothing on a phase 2 step.
5. The runner's click back (T4 -> T2) during try B landed on T2 while the game was on T1 (the v249 trap).

**Fixes (fb2_live.js `fbnbTrack` / `fbnbSC` / `fbnbTrigOk` / `fbnbGo`, charge_live.js trigger gate)**
- **Super Charge gate:** on a Normal Boots Goombario Final Bowser step a burst counts as a Super Charge only FBNB_SC_MS (1.5 s) or less after a
  bar hide (Mario's menu closing: 0.14-0.55 s on every logged Super Charge, 16 of them across the six logs); a later burst (the Star / Peach
  Beam, 10-60 s after their menus) does not start a read (`fbnbNotSC`). This log: 715748 / 862926 / 877122 pass, the 5 Star Beam bursts and
  the Peach Beam flash do not. 12-04 / 12-05 / 12-06's phase 1 Star Beam glow "Super Charges" (ncc 0.12, 45-50 s after the menu) are gone too.
- **Breaks:** a break after phase 1's turns is the phase change (phase 2 T1); any other break (a save loaded, the fight's start) sends the route
  back to the holding step as "T1 after a break" (`fbnbResync`), the reader and plans dropped; a Super Charge right after the 1st hide makes it
  phase 1 T1, none phase 2 T1 (the Peach Beam). The move to T2 on the 2nd hide (v261) is once per break and now clears the reader for T2's own
  Super Charge (it was left armed with whatever the holding step held).
- **Phase 1 turns:** a hide with the bar up 5 s+ (Bowser's turn before it) starts Mario's next turn, extra turns included ("Phase 1 T4 (an extra
  turn)"); shorter is Goombario's. A Super Charge in phase 1 after T1 (a save loaded into phase 2 with no break) is taken as phase 2 T2,
  tentatively.
- **Tentative T2:** a Super Charge that moves the route to T2 with no phase 2 seen first (no break since the page opened, a stale count, or phase 1
  after T1) is marked tentative; if the next hide comes after Bowser's turn (up 5 s+, no beep due) with no Goombario hide between, it was phase 1 T1:
  the route goes back, phase 1 T2 (`fbnbResync` "phase 1 after all"). A Goombario hide confirms it (`fbnbTentOk`).
- **Phase 2 T2-T4 counted read or not:** Mario's menu then Goombario's hide is the turn: with no read on it the route moves on Goombario's hide
  (`fbnbTurnNoRead`, that hide not taken again as the next menu); a hide past his confirm window (FB2_NBG_CMAX) after the turn's read (lock or no
  lock) ends the turn (`fbnbTurnLate`: his very late input, or the next menu - a Super Charge right after it marks it as the next turn's menu, the
  reader re-armed). T7 / T8 (no Goombario hide: Do Nothing / the popup) the same for a hide after Bowser's turn. T5 / T6 (items) and T9 keep their
  own moves (plus the break re-sync).
- **Shown:** a line above the route, "Final Bowser now: Phase 1 T2: Bounce x3; Do Nothing." (an extra turn named; "?" on a tentative T2; the last
  re-sync's reason for 20 s), and that turn's line highlighted "◀ now" in the route list (phase 1 T1-T3, phase 2 T1 have no step of their own; the
  holding step's chip is lit only on T1).
- **Clicks** still move the route; the count takes the clicked turn (`fbnbClick`) and later evidence goes on from there. `window.__fbnbNoResync`
  turns the re-synchronising moves off, `__fbnbNoGate` the gate.

**This log replayed (userStep stripped):** phase 1 T1 715202 (the read tentatively T2) -> back to the holding step at 725752 as phase 1 T2, T3 741619,
the phase change at 763402, Peach Beam 767435, the try-B save load at 779118 taken for Goombario's T1 Charge (the route on T2 for 29 s while the runner
was in the practice menu) and put right by the break at 807935, Peach Beam 810102, T2 826102, T3 840785, T4 866785, T5 882118 - every hide as the video
has it, from a fresh count and from a stale one, with the reads left out or put in. Live, the gate would also have kept the reader armed for try C's
T2 Super Charge (835768).

**The T2 "press 15 frames late":** not a press: the bar's return after Mario's phase 1 Multibounce (video 17.6 s), read as Goombario's box A because
the route was on phase 2 T2 (root cause 1). The fix is the tracking above; the judge itself was right about what it saw.

**T4's 9% plan with a 0-frame window:** `win: 0` means no frame where most of the 24 states give the goal (Close Call and no Star Shield); the best
frame was 19% with a perfect press, 9% with the press spread, against 1.6% blind (Goombario's Headbonk, Mario on 1 HP, Bowser's Star Rod likely).
That clears the edge rule (19% >= max(blind + 15, 2 x blind)) and is ~6x blind, so beeping it was right; "no edge / play blind" would have thrown
away that factor. What was wrong was the wording: "WEAK WINDOW ... about a coin flip". A plan with no majority frame now says "LONG SHOT (9% with your
press spread, blind about 2%): no frame works for most of the states" (press_spread.js `psWeakText`, `mix.win`, logged `longShot`). The press read
+2.23 and Bowser used the Star Rod (43% by the states after the press).

Not checked live (all evidence is this log, its video and the five older logs' replays). The save-load hide right after a Peach Beam (779118) cannot be
told from Goombario's T1 Charge hide by the bar alone; the next break corrects it.

Test: `test_v262_nbg.js [16:00 log]` (this log against the video's turns, fresh and stale counts, reads off and on; the gate; the five older logs with a
full phase 1 - 12-04 17:18, 12-05 17:56, 12-06 14:20, 12-07 16:01, 12-09 14:52 - every phase 1 turn and phase 2 T1-T5 at its hides; the turn line and
route highlight; a phase 1 extra turn; the click override; T4's long-shot words). test_v261 / test_v257 / test_v232 / test_v217 updated for the gate's
clock (their bursts now on the hides' clock), the break re-sync and a fresh count per read. test_v235 #1 is flaky on v261 as well (2 of 8 runs fail on the
unchanged page).

## v263 (Ultra Boots Final Bowser): 12-09 17:22-17:29, four attempts on v262 checked against their videos

The runner (settings boots ultra, `fbnbroute` goomba left set from the Normal Boots route): "why did these not lock", then "the bounce turn
did not lock. why not". Page t = video s x 1000 + offset, lined up on the status bar's hides within ~15 ms (17:22 +202713, 17:24 +276732,
17:25 +380281, the 17:26 recording of the 17:29 log +458935).

| Attempt | The video | Why it went wrong | Fix |
|---|---|---|---|
| 17:22 phase 1 | Super Charge (locked 5041f150), Spiny Flip, the Power Bounce: target-screen A at video frame 1148, box gone 1159 (11 frames, the same as 17:26's T7), 3 bounces (6 Nice, 5 Good, 4), the 3rd A on the rhythm (54 video frames apart) | none on the page: the read 525.75 (box gone at 222015, the video's 222030) on the window 524-525 is a quarter frame past its edge; the cap came at 3 | none |
| 17:24 phase 2 (a save, 59 s after the Power Bounce) | T1 Super Charge (menu closes 5.9 s, the burst ~6.5 s), Cloud Nine, Bowser's turn, **T2** Super Charge (26.4 s), then waiting on Lakilester's Strategies box | `FBP1_HOLD`: Phase 2 T1's Charge step arms no read for 90 s from the Power Bounce (v116: Phase 1's T2 / T3 and the Star Beam's flash). Both Super Charges (61 / 81 s after it) were inside; no chargeTrigger at all. The same on 11-29 17:13 (v194): a save 69 s after the Power Bounce, the T1 / T2 hides ignored, the T3 Charge (99 s) taken as T1's | the hold ends on a status-bar break (below) |
| 17:25 phase 2 (another save) | T1 Super Charge (7.3 s), Cloud Nine (4 bounces), its message box skipped (20.5 s), Bowser's Fire Breath, Mario 10 -> 0 | the T1 lock came 11.5 s after the Charge: Phase 1's stream (183 s old, just past FBH_TWINK_S 180) went first as the history window - Phase 1 -> Phase 2 gaps with Twink fought, offsets ~9300 - and missed in 4.7 s (the true gap 14883 steps, offset 4493: two saves loaded); the full search then locked 4897bfaf in 5.0 s. The skip window was over ("skip window over"), no beep | two or more breaks since Phase 1's lock: the full search first |
| 17:26 (17:29 log) T1-T7 | T1-T4 as planned; **T4**: Bowser's wave, blocked ("Nice"), 10/10 HP; T6 Super Charge, Do Nothing, Bowser's Body Slam / Claw missed ("Lucky"); **T7**: ~17 s on the target screen, A at frame 7924, box gone 7935, **4 bounces** (15 Nice, 14 Good, 13 Great, 12), the 4th A on the rhythm: capped at 4 | see below | none (not settled) |

**The bar's breaks (fbp1_live.js `fbBarBreak` / `FBBRK` / `fbBreaksSince`):** every hide (the page's barHide, all routes) records a break when
the bar comes back after FBB_GAP_MS (20 s) or more without it. Over the 21 Ultra Boots logs with a phase 1 Power Bounce, the bar was never gone
more than 6 s between the Power Bounce and the Star Beam; the phase change is one break of 81-190 s (or the save's 44-52 s). So a break after the
hold began is phase 2: `fbp1Hold` is false from it (`fbP1HoldEnd`); both 17:24 Super Charges and the v194 log's T1 now arm. `window.__fbp1NoBrk`
restores the plain 90 s.

**Phase 1's stream after saves (charge_live.js, v195 / v251 order):** with Twink fought the history window goes first (v251). A real phase change
is one break; two or more breaks since Phase 1's lock mean saves were loaded, so the gap is no Phase 1 -> Phase 2 one and the full search goes
first, as with Twink skipped (`fbStreamSkipped` with `brks`; then the history window, then the whole window if it does not lock). The 17:25 T1
capture replayed: 4897bfaf in ~7 s here (the full search only) against ~12 s for the v262 order. `window.__fbsNoBrk` restores v262; replays take
`brks`. (The RNG ran on across both loads on this console: 4897bfaf is 14883 steps after 5041f150, ~81 steps a second.)

**The Normal Boots Goombario tracker on Ultra Boots:** v262's `fbnbBar` logged fbnbBreak / fbnbTurn on these Ultra Boots runs (the hides count on
every route), but nothing acted: its moves and the Super Charge gate (`fbnbTrigOk`) only act on the NBG steps, which the Ultra Boots route has
not (no fbnbNotSC, no fbnbResync in the logs). It did not block or disturb any read. Now `fbnbBar` and `fbnbTrigOk` return at once unless
Settings say boots normal and the Final Bowser route goomba (`fbnbRouteOn`).

**T7 (17:26), not settled.** The page's read 896.18 is right against the video (the box gone at 591185 on video, 591197 read; A to gone 11 video
frames as at 17:22). The last plan: 16 states, all 6+ on 895-896 (pp7 0.999; p7 0.72 is the press spread alone), after fb2T7Later moved the aim
820 -> 896 as the bolts narrowed the states. 4 bounces means the true state or the true frame was not what the page had. A replay of the T6
capture (the dodge, no Fire Breath, no bolt reads) keeps 21 of 1500 states that give 6+ on both 895 and 896; on them 4 bounces needs frame 894
(82%), 897 (19%) or 898 (34%): a clock 1-2 frames off at 30 s past the T6 trigger, or a carry outside the kept states. v258's seed-watch fight
had T7's true frame 1.5 after the read (with FB2_UB_D0); one capped bounce without a seed watch cannot say which, so nothing is changed. A seed
watch on the next Ultra Boots T7 (as 12-07 17:09) would. T6 itself went as planned (read 190.5, plan 191, Lucky dodge, pLucky 0.78).

**T4's "works false" (17:26) was no failure:** the read 1984.89 was 0.39 outside the 2-frame window, but the plan's states gave the wave there
too; on video the wave came and Mario blocked it (10/10 HP; `fb14Attack` hit false). "works false" means "outside the window", not "the turn failed".

Test: `test_v263_ub.js [17:22 log] [17:24 log] [17:25 log] [17:29 log] [11-29 17:13 log]` (the hold over the logs' hides, a real phase change
kept; the 17:25 T1 capture replayed with 2 breaks and with none; the tracker off on Ultra Boots and the NB cap route, on for NBG; the T7 / T4 numbers).

## v264 (Ultra Boots Final Bowser): 12-10 16:15, phase 2 from a save on v263, checked against its video

The runner: "t1, t6, t7 bad. Fix this based on the logs and clips". The recording (no fp seed on screen) shows the page and the input
display. Page t = video s x 1000 + 77505: 5 of the 8 status-bar hides line up to the ms; the other 3 the page saw 50-117 ms late, each across
one of its own picture gaps (frameGapWarn on).

| Turn | The video | Why it went wrong | Fix |
|---|---|---|---|
| T1 | Super Charge (trigger 84403), Cloud Nine, the message box skipped blind (A at 98222); Bowser's Fire Breath, Mario 10/10 | The lock came 13.9 s after the Charge, past the skip window ("skip window over", no beep). No stream window (a fresh page): the full search took 11.3 s - stage 1 4.5 s (2.4 s on T2's search: the CPU busy), stage 2 2.3 s, and **the fit 4.3 s**: 29 fits within FB14_TOL, so the v192 wide fit (7033 at 0.04, cut to 4000) ran on one worker while the others sat idle, each fit with up to 600 aura alternatives - 2.28 M arrays of 20, cloned out of the worker and back in (~1 s each side). The placement then kept -1 and re-fitted narrow anyway | the fit split over all the search's workers; the alternatives moved as flat bytes |
| T6 | Mario's Super Charge, Do Nothing on the beeps (A 8070, the Strategies box gone at video frame 8081 = page 212188, the page's own frame), Bowser's Fire Breath, **"Lucky"**: 3/10 HP kept (the 7 damage was T5's Body Slam, guarded; Settings T5 "any") | Nothing on T6 itself: read 501.12 on 500 (window 4, dEdge 0.38), the dodge it planned (pLucky 0.66). The wait was long (the lock 198.4 s, the plan only at 207.0 after 8.5 s of "unsure" while the bolts narrowed 104 states), and what followed T6 went wrong (T7) | (T7's) |
| T7 | Power Bounce: ~9 s on the target screen, A at 9037, the screen gone at 9050 (page 228338), **4 bounces** (15 / 14 / 13 / 12) | (1) The plan asked at T6's confirm (before Bowser's turn ended) **froze the page 7.0 s** through Bowser's Fire Breath: no T6 attack read (Fire Breath would have cut the 18% Claw / Body Slam states), no bolts, its own press 5.9 s past when it came out. (2) The close came across a 167 ms gap: judged +1.96 "fails" off the gap's end and **learned into the T7 press record** (fb2pb +0.92) before the gap was noted. The video's close: 984.46. (3) On the 2-frame window 983-984 that press is on its late edge: the T6 capture replayed, the states with 6+ on 983 and 984 give 4 bounces on 985 (all) and 986 (86%), on 981-982 too, never on 983-984 | rows, the close's gap, FB2_UB_PB (below) |

**T1: the fit on every worker (fb14_live.js `fb1hSplit` / `fb1hViews`, the worker's `fb1h`).** Each worker builds every K-th fit of the
same sorted list (`parts` / `part`), the page merges them back in order: the same list. The alternatives come back as one flat byte / float
run per message (moved, not cloned) and each `h.alts[i]` is a 20-byte view of it. The T1 capture replayed: the fit 4.4 s -> 0.9 s, the
search 9.6 -> 5.2 s, the lock's 5588 states identical (one worker or split). `fb14FitsWidened` logs each worker's ms (struct, fits,
alternatives). `window.__fb1hOne`: one worker. Stage 1's 4.5 s on console against T2's 2.4 is the machine's load, not the search.

**T7: rows from before Bowser's turn ended (fb2_live.js `fb2PBHas` / `fb2PBRow`).** A row that starts before T + 2 (Bowser's T6 turn not over
for that state) was taken as cheap by fb2PBHas - so the replan budget never counted it - and fb2PBRow then ran each of its frames from T + 1
(quadratic: v245's 600 later frames x 378 states = 7 s). Now only the frames before T + 2 go one by one and the rest is the kept, growing
row (the same bounces: 8 states x 700 frames checked), under FB2_T7_BUDGET as before: the replay's plan call 32 ms ("working", then in
slices) against 6961 ms. `window.__fb2RowOld` restores v263.

**T6's attack watch across a gap (`fb2AtkWatch`).** A watch with a gap of FB2_ATK_GAP_MS (1 s) or more between the page's pictures since the
confirm may have missed the fire, so it never decides "no Fire Breath" (which keeps FB2_ATKW of the Fire Breath states); a Fire Breath seen
still counts. `fb2T6AttackGap` logs it.

**The close across a gap, before the judge (page_template.html `onFrame`, `fb2PbPress`).** closeTimingNote ran at the end of the frame
callback, after closeStart / closeTick had judged the close: a target screen (the Power Bounce) was judged and learned before its gap was
known (a Do Nothing's CLOSE_HOLD_MS hid the order: T6's gap of 50 ms was noted first). The gap is now noted on the first picture without the
screen, before the close is judged; the Power Bounce's read over a gap is taken at the gap's middle (as T1's skip, v260), shown "about", and
kept out of the press record (leverAdd). On this press: 983.46 (the video 984.46; the gap's end 985.96). `window.__closeNoteLate`: v263.

**FB2_UB_PB = 1 (`fb2PbD`).** The Ultra Boots Power Bounce lands later in the game than the page's clock says: v258's seed-watch fight
measured T7 exactly (true d 598, read 595.53 + FB2_UB_D0 = 596.53: +1.47) while T6 there was exact with FB2_UB_D0; 12-09 17:26's capped T7
(896.18 on 895-896, 4 bounces) fits 897 / 898 (v263: 19% / 34%) and this one 985 / 986. So the T7 / backup T8 target A is planned and read
one frame later on the page's clock: its beeps a frame sooner, a press on them read as the planned frame (`plan.pbD`, `press.pbD`).
Ultra Boots, live (a trigger with its bar hide, as FB2_UB_D0), not under an override (High Caps unchanged). `window.__fb2UbPb` sets it
(0 = v263). Medium confidence: one exact seed-watch T7 and two capped ones that fit it; a seed watch on the next T7 would settle it.

**The beeps did not move under the runner:** the first T7 plan (581) came out of the freeze with its press 5.9 s past (no beeps,
beepsNoFit), then "wait on the target screen" (960 / 961 / 983 / 984, 65% at most) until the plan 984 at 225965, 2.1 s before its press, kept
to the press. The T6 -> T7 carry fits what the video shows (Fire Breath, Lucky; the plan's own table has 4 at 985).

Test: `test_v264_ub.js [12-10 16:17 log]` (the log's numbers; the T1 capture replayed split and on one worker; the T6 capture replayed and
confirmed on 501.12: the plan call old / new, the rows; the attack watch across a gap; the close across a 167 ms gap in the frame callback,
both orders; FB2_UB_PB and the replayed states' bounces around 983-984).

## v265 (Ultra Boots Final Bowser): 12-12 12:34 and 12:39, phase 2 on v264, checked against their videos

The runner: 12:34 "it seems like the beginning got worse but the end got better?"; 12:39 "t2 and t4 were not acceptable. way to slow. turns 6
and 7 seems to be working amazing now though. the 95% life shroom was odd too." Both recordings show the page and the input display; page t =
video s x 1000 + 254165 (12:34) / + 525630 (12:39), lined up on the status bar's first hide / return. Neither log has phase 1: 12:34's was erased
at 248.6 s with 23 events and no capture (the page did not follow phase 1), 12:39's at 527.4 s, 2 s before phase 2's bar came back.

| Run | Turn | The page (log) | The game (video) | Result |
|---|---|---|---|---|
| 12:34 | T1 | Super Charge menu hide 262398 (8.2 s) taken for **Cloud Nine's confirm**, its burst (262907) for **T2's Charge**: route T1 -> T2; the lock (98b0f571) 11.9 s after the Charge, as T2's; no skip plan; "T2" beeps (611, 69%) at 282.5 s, during Bowser's T1 turn | Super Charge, Cloud Nine, message box (20.8 s) skipped blind; Bowser's Claw missed | no T1 beep |
| | T2 | its Charge (283791) "the same turn": the stream lock 4.0 s after it; 848 -> 969 (90%, window 966-971); close 294798 read +0.55 | Do Nothing; Fire Breath, 10 -> 0, Life Shroom | fail (p 0.81) |
| | T3 | Jelly; 1768 (79%, 3 frames) 2.1 s before the press; +1.78 | Do Nothing; Fire Breath missed | ok |
| | T4 | Charge 329911 (75.7 s): window skipped (after a hit), full search 5.1 s + 2.4 s: lock **9.2 s** after the Charge; 2539 -> 2520 (68%); -0.42 | Do Nothing; no hit, 10 HP into T5 | ok |
| | T6 | narrow lock 3.8 s; 267 (89%); -0.21; pLucky 0.78 | Fire Breath dodged ("Lucky") | ok |
| | T7 | 807 (pbD 1, pp7 0.90) 3.8 s before the press; +1.45 ("fails", 0.95 off the edge) | 6 bounces (15 -> 10) | ok |
| 12:39 | T1 | Charge 531097; window past FBS_HI, full search 4.5 s; lock 6.9 s after; skip 397; +0.32 | skip on the beep; Fire Breath missed | ok |
| | T2 | Charge 552418 (26.8 s): narrowed carried lock **3.2 s** after; coin doubt 0.886 -> 54%, "No edge (coin)" 560.3-565.4 s, DOUBTFUL; 94% at 565.9 (13.5 s after the Charge), 96% (1178) at 567.3; +0.5 | ~15 s on the Strategies box (28-44 s); Fire Breath, KO, **Life Shroom** | fail (p 0.90): the "95%" |
| | T3 | Jelly; 1931 (82%) 1.8 s before; +1.36 (edge) | Fire Breath, KO, Life Shroom | fail (p 0.80) |
| | T4 | Charge 612787 (87.2 s): window past FBS_HI and after a hit: full search 5.1 s + 2.5 s: lock **9.4 s** after; 2902 (100%); +1.23 | Do Nothing; no hit | ok |
| | T6 | narrow lock 3.5 s; 200 (97%); -0.02; pLucky 0.73 | Fire Breath dodged | ok |
| | T7 | 553 (pbD 1, pp7 0.99) 2.2 s before; +0.19 across a 166 ms gap ("about", not learned) | 6 bounces | ok |

**The end got better (kept as is):** T6 / T7 on both runs: reads exact, the T7 plan 2-4 s before the press (no freeze: v264's fb2PBRow), FB2_UB_PB's
frame later gave 6 bounces twice (12:34's +1.45 "fails" judged against the planned frame still bounced 6: the judge's "fails" means outside the
window). Nothing in fb2 is changed.

**12:34 T1 (the beginning): a stale T1 burst survived the phase change.** The Star Beam's flash, 0.25-1 s after its menu closed, had been read as
Phase 2 T1's Super Charge (no phase 1 on the page, so no FBP1_HOLD) and the route sat on Cloud Nine's step with that burst kept. The phase change
hid the bar 45.4 s (barBreak), but fb14GapCheck (v91, the "bar gone" new attempt at 35 s) watches the coin box frame by frame and a flicker inside
the cutscene (one at 260.4 s, fb14PlanHeld goneMs 315) cut the gap short: no new attempt. So the real T1 Super Charge's menu hide passed
fb14CloudNineByBar (on T1's lever, a T1 burst > 2.5 s back) and its burst the lever's "next Charge" move (more than 8 s, under 60 s after the stale
one). Not a v263 / v264 change: the fit split worked (the fit 0.9 s; v264's T1 4.3 s), the break rule for the full search did not apply (no Phase 1
lock) and fbnbRouteOn is Normal Boots only. T1's search was still 9.0 s, 5.6 of them stage 1 (replayed here 3.4-3.6 s, T4's capture 2.4-2.6 s: the
console's load). **Fix:** the status bar's own break (fbBarBreak, v263; a hide counts only after the bar was up 600 ms, so flickers do not cut it)
of FB14_GAPNEW (35 s) or more is a new attempt too (`fb14BreakNew` -> `fb14GapNew`, the same checks as fb14GapCheck): the route goes to T1's Charge
step with the attempt dropped, on the hide that ends the break - T1's Charge menu's, before its burst - so the burst is T1's. `window.__fb14NoBrkNew`:
v264.

**T4 (both runs): the stream window skipped after a hit.** After T2's (12:34) / T3's (12:39) KO the window from T2's lock was skipped (v153: "after
a hit the full search is sooner"; 12:39 also past FBS_HI, T2 -> T4 57 s), so the full search (5.1 s) and then the placement / fit / joint (2.4 s).
A hit breaks the carry, not the RNG stream, and the window's gap-history pass (v119, ~1000 seeds) is cheap: replayed with each log's own gap
history, it locks both T4 reads (19a866ac in ~4.1 s, 22c0b73b in ~2.1 s) against 5.4 / 7.0 s for the v264 order on this machine, and a stream lock
skips the placement re-read. **Fix:** an in-fight window (T2 / T4) that would be skipped after a hit or past FBS_HI has its history pass first
(`histOnly`, as Phase 1's v195), then the full search, then the whole window (SWlate) as before (`fbStreamHistFirst`; `window.__fbsNoHist265`: v264).

**12:39 T2 (too slow, then "95%" and a Life Shroom).** The narrowed carried lock was quick (3.2 s), but the coin disagreed with most of the carried
states (doubt 0.886, fb14CoinWarn): 54%, then "No edge (coin)" and DOUBTFUL for 5 s while the bolts cut the states down. Its background fresh read
(FB14_CARRY_FRESH, v177: this Charge's fresh fits beside the carry) ran its 20000-fit list on ONE worker - v264's fit split covered the search's
fit, not fb14Refine's - and took 13.2 s under the plans' load, so it reached its joint 0.9 s before the press and was held (fb14FreshQuiet). The
94-96% plan was made only on the surviving carried states (119); Bowser breathed fire and KO'd Mario: the Life Shroom. **The 95% is the T2 Do
Nothing plan's own number** (pp 0.943-0.959 shown as 94% / 90% on video at 41.5 / 43 s), not a Life Shroom estimate: no page number is a Life
Shroom chance. It was optimistic because the carry it stood on had been coin-doubtful for 10 s and its fresh check never arrived. (This session's
T2 / T3 Do Nothing plans by calRecord: 0.81 fail, 0.75 ok, 0.90 fail, 0.80 fail; with the three older logs on this machine 6 of 10 against a mean
0.81 - suggestive, not settled; the model is not changed.) **Fixes:** fb14Refine1 splits its fit messages over `fb14RefineW()` (3) workers as v264's
fb1hSplit (`fb1hMerge`; the same list: the 12:39 T2 replay's 20000 fits identical, 10.6 s -> 4.5 s here; `window.__fb14RefineOne`: one worker), and
fb14Joint scores the earlier Charges and this one's three frames in parallel workers (the same sums in the same order: 12:34's T1 + T4 joint
identical, 0.94 -> 0.56 s; `window.__fb14JointSeq`). The fresh fits now land ~5 s after a carried lock, well before the quiet window.

Not changed: T6 / T7, the T1 search's stage 1 (load), the Do Nothing model (no seed watch to say whether T2 / T3's misses are the model's).
test_v264 #4 ("the T7 plan on the same frame ... 1.000 frame sooner") is timing-flaky on v264 itself (12 / 31 frames on 2 of 3 runs here): the two
plans are made at different moments.

**The log says the tool first (the runner, v265):** the saved session log's first key is `"tool": "ChargeTime"`, its `"page"` is
`"ChargeTime v265"` (was `"v264"`) and the file is `ChargeTime-v265-<date>_<time>.json` (was `pm-rng-log-...`). `TOOL` is a build-time constant
in page_template.html and the writer's `tool` a literal, so a build from the same template (High Caps' build_hc.py) sets its own; a build
whose `VERSION` already names its tool keeps `"page"` as `VERSION` and its own file name hook. Readers take every form: `logPageVersion`
("v264", "ChargeTime v265", "High Caps v16", "HighCaps v17" -> the "vNN"); the tests' log checks compare old logs' own "page" values only.
test_v106 #7 takes the new name. (A v264 comment in fb2_live.js named the other tool and failed test_high_caps_fb2 #1: reworded.)

Test: `test_v265_ub.js [12:34 log] [12:39 log]` (both logs' numbers; 6. the log's tool / page / file name; the 12:34 T1 sequence with a coin flicker, v265 and v264; a 28 s break moves
nothing; the T4 history pass on both captures against v264; the T2 background fit split / one worker; the joint parallel / one by one; FB2_UB_PB).

## v266 (Ultra Boots Final Bowser): 12-12 13:33 on v265 - T6 and T7 "soooo slow"; the T7 look-ahead no longer slides

The runner: "turns 1-5 were amazing. but what happened on t6 and t7? they were soooo slow". The log (ChargeTime v265, erased at 253.3 s, phase 2
from the phase change) and the video (page t = video s x 1000 + 252300, the page clock on screen).

| Turn | Charge -> lock | lock -> plan shown | press | result |
|---|---|---|---|---|
| T1 | 9.2 s (full search) | skip planned 417 | +4.74 (across a 183 ms gap: +2.5 at its middle) | Bowser missed |
| T2 | 3.0 s (narrowed, carried) | 0.6 s (96%) | -0.58 | ok |
| T3 | - | 82% | +1.66 | ok |
| T4 | 3.4 s (narrowed, carried) | 0.4 s (95%) | -0.07 | ok |
| T6 | **8.6 s** (narrow pick with no runner-up, checked by the full search) | **5.2 s** (held: "wait on the Strategies screen") | -0.64 | Fire Breath dodged |
| T7 | - | first 4.3 s after T6's confirm (789, 25%), 1445 (65-68%) at 8.3 s, **1781 (92%) at 16.8 s** | -0.32, **39.8 s** after T6's confirm | 6 bounces (video) |

On v264 (12:34 / 12:39) T6 locked 3.8 / 3.5 s after its Charge with its plan at once, and T7 was pressed 17.9 / 11.7 s after T6's confirm.

**No v265 rule was involved.** No status-bar break (so no new attempt), no history pass (no T2 / T4 window skipped), and the T2 / T4 background
fresh reads ended at 283.9 / 314.1 s (held near their presses, their workers closed), 30 s before T6. The T6 narrow took 1.97 s, as on v264.

**T6 (not changed).** The carried narrow pick f67afd78 scored 6125 / 4296 / 5767 on the three placements with no seed off its stream to
compare: v125's rule (lone T6 picks gave blind odds on Nov 20-21) sends it to the full search, 4.8 s, whose best 1747 is noise, so v254's
chargeNarrowWeakFull took the pick. Then v253's Strategies-screen hold: 24 states at 60-79% (perfect press) until the bolts pushed the best to
87% (5.2 s, under FB2_DN_WAITMS 12 s). Both are this read's data on the rules as they were; taking a lone pick at once would bring back v125's
failure.

**T7: the look-ahead slid with the clock.** The first T7 plan (789) was weak; the look-ahead (v245 / v249, FB2_T7_LATER 600 frames, ~20 s) found
1445 (65-68% with the press spread, 2-frame window) and showed it 20 s ahead. Every replan's look-ahead started from the new now, so its end
moved later too: at 380.5 s a bolt read's replan had nothing in the near second and - the look-ahead only engages when a weak near window would
beep - dropped the plan ("No edge", the beeps cancelled, the strip empty); the next replan took 1781 (92%, 3 frames), past 1445's horizon, 11 s
later. 31.5 s on the target screen. **Fixes (fb2_live.js fb2PlanT7):**
- the first later pick fixes the look-ahead's end (`FB2.t7.laterH` = from + W + L then; `fb2T7Horizon`): later picks stay inside it unless
  nothing inside (the near second included) reaches FB2_T7_HMIN (0.5) with the spread, or a frame past it beats the best inside by
  FB2_T7_HGAIN (0.3) (`fb2T7HorizonOff`); a frame past it that is better by less is logged, not taken (`fb2T7HorizonKept`). A passed horizon
  is cleared, the next later pick sets a new one.
- while that horizon is ahead, a near window with nothing in it still looks ahead (the plan is not dropped).
- **The trade, on this read:** 1445 at 68% pressed 11.2 s sooner instead of 1781 at 92% (+0.24 < 0.3). The runner asked for speed; a gain of 0.3
  or more still moves the target. `window.__fb2T7Slide`: v265.

T1-T5 and the T6 rules are unchanged; FB2_UB_PB and the rows unchanged.

Test: `test_v266_ub.js [13:36 log]` (the log's numbers; T6's capture replayed and confirmed on 590.36 with the states that give 6+ on 1445 and
1781, planned along the clock: v265 switches to 1781 at frame 1106 as live, v266 keeps 1445 to its press; a near second emptied at 1043 keeps
1445 where v265 said "No edge").

## v267 (Ultra Boots Final Bowser): 12-12 14:17 on v266 - the T1 fail, and T4's frozen plan dropped by a bolt read

The runner: "this worked with 1 rng fail but felt a lot slower too" (the fail: T1, he confirmed). Page t = video s x 1000 + 69700 (the
page clock on screen). The log was erased at 70.9 s with one event (a fresh page: no phase 1, no stream).

| Turn | Charge -> lock | lock -> plan | press | result |
|---|---|---|---|---|
| T1 | 10.0 s (full search 7.2 s: stage 1 4.3, stage 2 2.3, fit 0.5) | 0.5 s; skip 427 at **56%** (doubt 0.48) | +0.23 (-0.76 at a 100 ms gap's middle: -1.8 .. +0.2) | **Fire Breath, KO, Life Shroom: the fail** |
| T2 | 5.0 s (v265's history pass after the hit, 2.2 s) | 1.2 s, 75% | -0.26 | ok |
| T3 | - | 70% | -0.14 | ok |
| T4 | 3.3 s (narrowed, carried) | 0.3 s, 2224 at 85%; **moved to 2418 (92%) 1 s before its beeps** | -0.34, **15.9 s** after the Charge | ok |
| T6 | 2.4 s (narrowed) | 4.6 s held on the Strategies screen (v253) | +0.22 | dodged (pLucky 0.70) |
| T7 | - | 2.6 s look-ahead (667, 71%) | +1.35 ("fails", 0.15 past the edge) 12.5 s after T6's confirm | **7 bounces** (video) |

**The fail (T1) was the plan's odds, not a misread or a wrong seed.** The route followed T1 correctly this time: the T1 Charge on T1's
Charge step (no stale burst, no bar break before it), Cloud Nine's confirm from its own bar hide (79172), the lock 23ad3fdc at 2.01x
(fresh, the coin's prior "close"). The seed was right: T2's history pass found T2's seed 921ca377 on 23ad3fdc's stream (2.61x), and 109
of the carried states - through the Fire Breath KO and the Life Shroom - drew T2's rays (fb14HitFresh). The skip plan gave 56% (57%
with a perfect press, a 2-frame window), the coin doubting 48% of the states' weight; the read press sat in the window (a 100 ms picture
gap makes it -1.8 .. +0.2; the page's setup check flagged 42% of frames late, 353 dropped in 20 s). Bowser's Fire Breath hit: the
44% side.

**Slower: T4.** The 85% plan on 2224 was frozen 1.06 s before its first beep (v165 fb14PlanFrozen); 0.44 s later a bolt read's replan
(fbbReplan) cleared st.plan before planning, so fb14Plan's freeze saw no plan, and the replan - its earliest beepable frame 2228 already
past 2224 - took 2418: the press 6.5 s later (15.9 s after the Charge). Since v265 the carried lock's background fresh read lands in time
(here 145.3 s), and the bolt read that followed (147.4 s) cut the states. **Fix (fbbolt_live.js `fbbFrozen`):** within FB14_FREEZE_MS
(1.2 s) of a Final Bowser T1-T4 plan's first beep a bolt read keeps its states but does not remake the plan (`boltReplanFrozen`); fb14Tick's
stop rule can still stop it. `window.__boltReplanFree`: v266.

**Also slower, unchanged:** T1's lock 10.0 s after its Charge (a fresh page: no stream, the full search; the console's stage 1 4.3 s);
T6's 4.6 s Strategies-screen hold (v253: 48 states at 73-81% until 87%). **The v266 T7 horizon** was set (667) and never in play
(no fb2T7HorizonKept / Off): T7 took 12.5 s from T6's confirm. The 30-point bar question stays open.

Test: `test_v267_ub.js [14:20 log]` (the log's numbers; the bolt replan inside the freeze kept, v266's move with __boltReplanFree, a
replan 4 s off unchanged).

## v268 (Ultra Boots Final Bowser): 12-12 14:31's 3 cap; the page's lag at presses; presses read across picture gaps

**14:31 on v267 ("insane to lose it to a 3 cap lol").** Page t = video s x 1000 + 57730 (the T6 Charge menu's bar hide, 159563, on video
frame 101.833 s; the page clock on screen agrees).

| Turn | Charge -> lock | lock -> plan | press | result |
|---|---|---|---|---|
| T1 | 10.3 s (full search 7.9 s) | skip 413 | -0.73 | Bowser missed |
| T2 | 3.0 s (narrowed, carried) | | -1.67 | ok |
| T3 | - | | -0.16 (plan kept through a bolt read: v267's freeze) | ok |
| T4 | 3.3 s (narrowed, carried) | | +0.24 (v267's freeze again) | ok |
| T6 | 3.2 s (narrowed) | 5.2 s held (v253) | -0.06 | dodged (pLucky 0.75) |
| T7 | - | look-ahead 988 at 181.0 s (v266 horizon set there) | read -0.57 across a 200 ms gap; the video's close 83 ms before the page saw it: **about -0.06** | **3 bounces** |

**The 3 cap was T7, and the page's own numbers said it should not happen.** The plan: 988 with the one-frame-later Power Bounce (pbD 1,
FB2_UB_PB), a 2-frame window, 69% with the press spread, 99.99% with a perfect press, on 16 states. The press: on the beeps, A on video at
134.583 s, the target screen gone 12 video frames later (as every earlier T7, 11-13), so about -0.06 on the planned frame - inside the window.
The v266 horizon was set at 988 and never in play (no fb2T7HorizonKept / Off): the 30-point bar did not matter. The T7 bolt reads matched the
states (five of six reads had matching states, one none). So either T6's lock or the frame the game drew the bounces on was not what the page had:
T6's narrow pick 0a027d37 (3864) passed the runner-up test only on its +1 placement, at 2252 (just over CHG_MIN), and v187 then moved it back
to the 0 placement where it had none (the logged ratio 1.8 is the floor); and FB2_UB_PB (v264, medium confidence) has since been followed by
6 / 6 / 6 / 7 / 3 bounces on reads of +1.45 / +0.19 / -0.32 / +1.35 / -0.06. The stored T6 capture does not lock when replayed (its WebP
pictures: best 1515), so neither can be settled from this log. Not changed: a seed watch on a T7 would settle FB2_UB_PB, and stricter T6
checks would bring back 13:33's 4.8 s full-search check.

**The lag (the runner: "the page still lags too much").** Over the five logs (12:34, 12:39, 13:33, 14:17, 14:31): 12-14 long tasks (150 ms+)
each, 2.1-3.2 s in all, the longest 208-977 ms. The top cause on four of five: a bolt read finishing ("longTask after boltOnset", 105-571 ms:
its pictures scored and the states weighed on the page's thread). The setup check's late pictures were there before any search on 14:31 (18% over
20 ms, 170 dropped in 18 s, checked 0.3 s before T1's Charge): that part is the browser / capture, not the page's work. Searches run in workers
(chgcpu 0: cores - 1; the T2 / T4 refine 3, the share workers 2); Settings "cpu 2" is the capture's own. **The presses:** six of the judged
presses were read across a picture gap (13:33 T1 183 ms, 14:17 T1 100 ms, 12:39 T7 166 ms, 14:31 T7 200 ms, three Do Nothings 67-83 ms), and
three of the four big ones had a bolt read finish right before the close. **Fix (fbbolt_live.js):** a bolt read completed from 1.5 s before a
plan's press to 1.2 s after it is held (`boltReadHeld`) and read after that on the same step (`boltReadResumed`); if the press moved the route on,
it is dropped (no replan could use it there: fbbReplan needs 1.5 s). Synthetic load (test_v268 3: a 300 ms read 0.5 s before a press): the
longest frame gap in the press window 309-313 ms on v267, 17-19 ms on v268 (the read runs after the press). `window.__boltNoQuiet`: v267.

**The judge (the runner: "incorrect when evaluating my input, at times").** Against the videos: 14:31 T7 read -0.57 "works" (video about -0.06,
in the window); 12:34 T7 +1.45 and 14:17 T7 +1.35 shown ✗ "fails" with 6 and 7 bounces (outside the planned 2-frame window, not a miss);
13:33 T1's skip +4.74 across 183 ms (the label already said uncertain, 0.3-4.7); v264's 12-10 T7 +1.96 "fails" (the video 984.46). The page's
timestamps are right where the pictures are steady (the bar hides line up with the videos to a video frame); the wrong verdicts are the gap
reads and the window wording. **Fixes (page_template.html pressShow / the % tile):** a press read across a picture gap (closeTimingNote, over
45 ms) can be anywhere within half the gap: when the window's table turns inside that range the press is "uncertain: a N ms picture gap"
(neither hit nor missed, `pressShow.unc`), not a verdict (`window.__pressGapFirm`: v267); a press outside the window with no frame chance to
show says "outside the planned window" instead of "you hit" with a ✗.

**High Caps** builds from this template and charge_live: its next build picks up the held bolt reads (Final Bowser phase 2) and the gap-aware
press tile (its press readout uses pressShow / the % tile only where it shows the engine's plan; its own hc press readout - hcPressErr - is
separate and may want the same "uncertain across a gap" rule).

Test: `test_v268_ub.js [14:34 log]` (the log's numbers; the judge across a gap, firm (v267), no gap, a small gap inside a wide window; a bolt
read held and resumed, dropped over a step change; the synthetic load).

## After v268: 12-12 14:49 (4 bounces on a 99.9% T7) - checked, no page change

The runner: "turn 4 analysis must have been off. it was more than 2 frames and still a 100% wave miss worked. turn 6 was off by 0.6s but
worked? a 100% plan on t7 failed and i 4 capped when i needed 6." Page t = video s x 1000 + 65662 (the T6 Charge's bar hide, 168262, on
video 102.600 s). The A presses from the input display: T4 74.883 s, T6 107.917 s, T7 118.100 s.

| Turn | Charge -> lock | plan | read | A on video - the plan's press time | result |
|---|---|---|---|---|---|
| T1 | 8.7 s | skip 415 | +0.27 | | Bowser's slam missed |
| T2 | 3.1 s (carried) | 1024 (96%) | +0.36 | | ok |
| T3 | - | 1563 | +1.34 | | ok |
| T4 | 3.4 s (carried) | 1973, a 5-frame window 1971-1975, 95% | -1.06 | +116 ms | the wave missed |
| T6 | 3.1 s (one state) | 166, 2 frames, 77% (100% perfect) | +0.57, "on the edge" (0.07 from where the table turns) | +135 ms | Fire Breath dodged |
| T7 | - | 473, 2 frames, 86% (99.9% perfect), 1.7 s ahead | +0.40, no picture gap | +88 ms | hits 15, 14, 13, 12: **4 bounces** |

- **T4 was judged right:** -1.06 frames on a 5-frame window; the "100%" after the press is that frame's own chance (every kept state: the wave
  misses there), and it did. The video's A sits 19 ms earlier relative to the beeps than T6's (+116 against +135 ms): not 2+ frames off.
- **T6 "0.6 s" is 0.6 frame** (+0.57, 19 ms), on the edge of the window: the tile said "on the edge" and 53% (the two frames' chances).
- **T7, the second ~100% plan in a row with an on-time press and too few bounces (14:31 3, here 4):**
  - the press: in the window, no gap, A on video +88 ms against the plan's press time (T6's +135): on time;
  - the hits on video: 15, 14, 13, 12 - the model's first-hit damage (FB2_DMG0 15, one less a hit) and its spark draws (11 for 9+, the
    decomp's fx_firework mapping, High Caps v20's lead) match: not the damage;
  - the T6 seed: its capture searched in full without the carried candidates locks the same e2dd064d (q 37) at 4.03x: the seed was right;
  - the frame convention: the six T7s re-simulated on their replayed T6 states (seed + confirm) at the read frame + k, k -3..4
    (`test_t7_cases.js`): no single k makes the outcomes likely (12:34 6, 12:39 6, 13:33 6, 14:17 7, 14:49 4, 12-10 4; 14:31's capture does
    not replay); 14:49's 4 needs k +3 / +4, which makes 13:33's 6 and 14:17's 7 unlikely. So FB2_UB_PB (one frame) is not the cause either.
  - What is left: the T6 -> T7 carry (Bowser's dodged Fire Breath and the frames to T7's menu) or the bolt reads that cut 45 replayed lucky
    Fire Breath states (79% 6+ on 473) to the live 10 (99.9%). An emulator run from e2dd064d (q 37) with T6's Do Nothing on 166 / 167 would
    settle which; until then a T7 "99%" has given 6+ on 4 of the last 6 console runs.

Nothing changed in the page. `test_t7_cases.js` (diagnostic, ~3 min) keeps the six cases.

## After v268, emulator: the T6 -> T7 model on the runner's route checked in the emulator (no page change)

The two short T7s in a row (14:31 3, 14:49 4, both on ~100% plans with on-time presses) asked whether the page's T6 -> T7 model is wrong on
the runner's route. Before this it had been checked in the emulator only with Lakilester KO'd (fb2_route README section 2, 48/48 Power
Bounce rolls); on the runner's route (T4's wave blocked, Lakilester alive, his Do Nothing the T6 lever) v97's Power Bounce inputs never
reached the move, so that part had never been run.

**The state.** `make_states.sh` (BUILD=0; the debug core built separately: `mupen64plus-core-dbg`, DEBUGGER=1, from a clean `_obj`) gives
the phase 2 T1 menu; `fb2_route/t6dn_log.py build` plays T1-T5 (each lever on the first wait that makes Bowser miss, T4's wave guarded,
T5 Peach Beam) to T6's menu. DIAGNOSTIC writes, setup only: Mario 10 HP and Bowser 80 HP and gRandSeed at the T1 menu (t6dn_log.py),
gRandSeed at the T6 menu (t7trace.py). On builds 1234abcd, 2345bcde and 5eed0fb2 Bowser's T5 left the Jump menu unselectable at T6
("今はえらべないぞ"); a1b2c3d4's did not (Mario 2 HP at T6, Lakilester up, 12 jump charges after the T6 Super Charge, the build's first
Power Bounce hit 13 - the console's is 15).

**The runs (`fb2_route/t7trace.py`, debug core: every rand_int by caller).** T6 Super Charge, the popup left alone, Lakilester's Do
Nothing on the first frame the Strategies menu allows (confirm + 214), Bowser's turn to the T7 menu, then the Power Bounce with the
target A 0 / 13 / 27 / 300 / 700 frames after the menu (the bounces' A on each rhythm frame). Seeds written at the T6 menu: e2dd064d,
0a027d37, 13572468 (the console seeds are the rays' seeds, not T6 menu seeds: these only make three different T6 turns).

- **Every draw is a kind the model has.** Between the rays (frame 60) and the T7 menu: the bolts, the coin, the step, Bowser's AI
  (4 draws on P + 13), the Close Call test; on the target screen (up to 700 frames, ~23 s) only the bolts, the coin and the step; in the
  Power Bounce the hits' sparks (11 for 9+ damage, 10 for 5-8: the decomp's fx_firework counts) on A + 45 + 27k and the cap rolls on
  A + 71 + 27k. Lakilester alive adds nothing; nothing appears with a long target-screen wait.
- **`fb2_route/t7check.py` (t6model.sim, the python model the page was ported from):** Bowser's AI frame, the Close Call value and the
  T7 menu frame exact on all three runs once Body Slam is ruled out after T5's Body Slam (as the page's slamOk does), and every cap roll
  exact on all 9 Power Bounces (one after a hit and the Life Shroom).
- **The page's own `fb2PB` (`fb2_route/t7js_prep.py` + `test_t7_emu_pb.js`):** from the T7 base frame's seed, the next coin and the
  lightning phases fitted to the logged bolts, it gives the emulator's bounce count on all 12 Power Bounces (3 to 6 bounces).

**So the model is right; the failures are in what the page feeds it.** On console the state the page carries from T6 is placed on its
clock by the T6 trigger picture (FB2_UB_D0, v258) and the presses by the screens' closes (FB2_UB_PB, v264): a 1-2 frame error there
from run to run would leave every number on the page self-consistent ("99.9%", "+0.4 in the window") and still miss the game's 6-bounce
frames on a 2-frame window - which is what the six console T7s look like (no single offset fits them all: test_t7_cases.js). The
emulator cannot measure that (it has no capture); a console T7 with the fp seed watch on screen (tools/seed_ocr.py, as on 12-07 17:09)
gives the true T6 seed frame and the true target A frame, and settles it.

Not changed: the page. Kept: `fb2_route/t7trace.py`, `t7check.py`, `t7js_prep.py`, `fixtures/t7_emu_pb.json`, `test_t7_emu_pb.js`.

## v269 (Ultra Boots Final Bowser): 12-12 15:43 on v268 with the seed watch - T7's frame back to the T6 clock (FB2_UB_PB 0)

The runner's v268 fight with fp's gRandSeed watch on screen: "the rng address may be skipping frames when bowser uses his fire attack.
everything was good except for any extra waiting time ... t7 had a 5 cap into a fluke win by a random close call into a 5 cap".
The watch read with `tools/seedwatch_follow.py` (crop 270x28 at 866,691, x0 5, pitch 26; frame 3600 read by eye b1f13ad4), from
video frame 3600 to the end; the truth in `fixtures/v269_watch.json`.

- **No skipped RNG.** Every seed on the watch is one LCG stream. The few big jumps after T6 are single misread frames: the seeds on
  either side bridge in 3 steps. During Bowser's Fire Breath (T6, game frames ~327-396) the display trails the stream by up to 5 steps
  and then matches the model exactly again at 397: fp's display is late while the Fire Breath draws, and the RNG itself is not.
- **T6:** the lock 0e7966d9 (q 8, 5.48x) is the seed before the first sparkle creation. The watch follows s48 4b33cb05 (nc 69, phases 81 /
  111) from frame 61. Bowser acts at E 271 (Fire Breath, dodged), so true P = 258. The page planned 258 and read 257.81: -0.19 with
  FB2_UB_D0 1 (v258's watch: +0.07). The T6 clock is right.
- **T7 (first Power Bounce):** the watch jumps 11 draws at video 7488 = frame 853, so target A was d = 808. The page planned 810 with
  FB2_UB_PB 1 (beeps one frame sooner) and read 810.45, which is 809.45 on the T6 clock alone. True - read: -1.45 here and +1.47 on
  v258's watch. The true state gives 6 on 806, 3 on 807, 5 on 808, 6 on 809 / 810 and 4 on 811. The press sat on the beeps (dEdge 0.05),
  one frame before the plan's frame. Without v264's frame the same press would have landed on 809 (6).
- **All the T7s since v264** (`test_t7_cases.js`, now with this run): the outcomes weigh k = -1 against the read (= no FB2_UB_PB:
  log-likelihood -11.39) over k = 0 (FB2_UB_PB 1: -15.13); k = -2 scores -11.12. No single k makes every outcome likely: the T7 offset
  moves about +-1.5 frames from fight to fight around 0, while T6 stays within 0.2 in both watch fights. So the variation builds up
  between T6 and T7 (~550 frames, ~18 s). It is not explained here: the video's frame line (2.0102 video frames per game frame) would put
  this console at 33.50 ms only if the capture clock is the browser's.
- **Fix:** `FB2_UB_PB = 0` (`window.__fb2UbPb = 1` brings v264-v268 back). FB2_UB_D0 stays 1.
- **The extra waiting:** T7's menu was at frame 460 (page ~145.0 s), and the true state had 6+ from 519 / 520. On the T7 menu, the lucky
  Fire Breath states (832 of 1024) give the best plan only ~15-19% (`fb2PlanT7` from 470-700: 526, 558, 595, ...). Until the states
  narrow, nothing is worth beeping. The three bolt reads in the wait all failed ("frames": too few pictures; states 1181), so the first
  plan came at 150.1 s: the look-ahead's 688 (39%) -> 810 (69%, 4.7 s on). The press came ~11 s after the menu. The wait comes from the
  states not narrowing, not from the clock.

Test: `test_v269_ub.js` (the stream and its Fire Breath lag; T6 / T7 truth against the log; FB2_UB_PB 0).

## v270 (Normal Boots Goombario Final Bowser): 12-12 16:01 on v268 - the turns lost at phase 2 T1; phase 1 T2 / T3 and phase 2 T1 can be picked

The runner: "why doesnt it know how to track normal boots turns yet? why can i not select t2, t3 of phase 1, and t1 of phase 2?" The log
(`ChargeTime-v268-2026-12-12_16-04-02`, erased at 50231; its hides, bursts and reads in `fixtures/v270_nb.json`) and the video
2026-12-12 16-01-34 (page t = video s x 1000 + 51550, the page clock on screen: 61.5 at 10 s, 111.6 at 60 s). Settings: boots normal,
fbnbroute goomba, nbgwave 5, fbp1cap 5. The practice ROM: the phase change is its warp, and the runner set HP / FP in its menu.

| t (video s) | the game | v268 (route step, "Final Bowser now:") | followed? |
|---|---|---|---|
| 53464 (1.9) | phase 1 T1 Super Charge menu (FP 15 -> 11) | its read (55565) moved the route to phase 2 T2, "Phase 2 T2: Charge; Charge ?" (tentative: 3 hides counted before the erase, no break seen) | no (tentative) |
| ~56-63 | Goombario's Do Nothing (no hide), Fire Breath 10 -> 1 | phase 2 T2 ?, the read locked 6aec66b4 (as T2's) | no |
| 64064 (12.5) | phase 1 T2 Multibounce menu (bar up 7.9 s) | `fbnbResync` "phase 1 after all": holding step, "Phase 1 T2: Bounce x3; Do Nothing" | yes, from here |
| 69814 (18.3) | Goombario's Do Nothing (up 1.95 s) | phase 1 T2 | yes |
| 79880 (28.3) | phase 1 T3 Star Beam menu (up 9.5 s); the Star Beam's bursts 91-101 s gated (fbnbNotSC) | "Phase 1 T3: Star Beam" | yes |
| 100681 (49.1) | phase 2 starts (the warp; bar back after 20.8 s) | | |
| 101314 (49.8) | the practice menu opened 0.63 s later (HP / FP set; bar hidden 13.8 s) | the break: "Phase 2 T1: Peach Beam; Charge", this hide counted as T1's 1st | yes (miscounted) |
| 118297 (66.7) | **phase 2 T1 Peach Beam menu** | taken for Goombario's T1 Charge (the 2nd hide): route on **T2** | **lost here** |
| 134297 (82.7) | Goombario's T1 Charge | taken for Mario's T2 menu (fb2NbgMenuHide) | no |
| 144230 (92.7) | **T2 Super Charge menu** (after Bowser's turn, up 7.4 s; burst 144743) | taken for Goombario's T2 hide (fbnbTurnNoRead): route on **T3**; the burst read as T3's (no lock) | no (one ahead) |
| 148464 (96.9) | Goombario's T2 Charge | taken for his T3 confirm (held, then 158148: route on **T4**) | no |
| 169497 (118.0) | T3 Super Charge menu (burst 170059) | read as T4's (no lock) | no |
| 173813 (122.3) | Goombario's T3 Charge | taken for his T4 Headbonk: route on **T5** (Repel Gel) | no |
| 186563 (135.0) | T4 Super Charge menu | taken for the Repel Gel's A ("no T4 states"); no reader on the item step, so no read | no |
| 190897 (139.3) | Goombario's T4 Headbonk | taken for an item A | no |

**Why it lost track.** Phase 2 T1 has no Super Charge, so v261 / v262 move to T2 on the 2nd hide after the phase change (the Peach Beam's
menu, then Goombario's Charge). Here the runner opened the practice menu 0.63 s after the bar came back. That hide was counted as the
Peach Beam's, so the move came one hide early. From then on each turn was one ahead: Goombario's T1 hide read as Mario's T2 menu, Mario's
T2 menu after Bowser's turn read as Goombario's, T2's Super Charge read as T3's, and so on. No v265-v268 Ultra Boots change was involved.
fb14BreakNew needs an fb14 step, which this route does not have. The break was 20.8 s, under FB14_GAPNEW. fbnbRouteOn was on. The cause is
the hide count alone.
**Phase 1 T1** went to phase 2 T2 tentatively because the page had counted 3 hides with no break before the erase. That is the v262 design,
and it put itself right at T2's menu.

**Why phase 1 T2 / T3 and phase 2 T1 could not be selected.** These turns have no step of their own (`steps: []` in ENDGAME_NB_FBG). They
share the holding step with T1, so their route lines were plain text, with "nothing to click here" in the highlight's title. Only the T1
line (the holding step's chip) and phase 2 T2+ were clickable. This depends on the boots only in that ENDGAME_NB_FBG is the Normal Boots
Goombario route (boots normal, fbnbroute goomba).

**Fixes**
- **A hide under FBNB_MENU_MIN_MS (1 s) of bar while phase 2 T1 is counted is no turn's menu** (fb2_live.js fbnbBar, `fbnbShortHide`).
  This covers the 1st hide after a break, and the holding step waiting for its 2nd. Every logged menu after a break had the bar up 1.6 s
  or more. The break itself still counts (the phase change / T1 again). If a real menu is that quick, the move comes on T2's own menu
  hide instead (the v261 fallback). `window.__fbnbNoShortHide`: v269.
- **A hide after Bowser's turn is Mario's menu** (fbnbTrack, `fbnbMenuAgain`). Goombario acts right after Mario, before Bowser. So on a
  T2-T4 step with "Mario's menu" seen and no read on the turn, a hide with the bar up FBNB_TURN_UP_MS (5 s) or more is that turn's menu,
  and the route stays. It no longer moves on (fbnbTurnNoRead). This alone puts this log right at T2's menu. `window.__fbnbNoMenuAgain`:
  v269. `window.__fbnbV268` turns both off.
- **The turn picker** (page_template.html route list, fb2_live.js `fbnbPick`). On the Normal Boots Goombario route, phase 1 T1 / T2 / T3
  and phase 2 T1 are chips (`data-fbnbt`). A pick puts the route on the holding step (a userStep), sets the count on that turn, drops the
  read and plans left from another turn, and logs `fbnbPick`. Picked with the status bar up (a menu open, or Bowser's turn before it), the
  next hide is still the picked turn's: its menu, or Goombario's hide after it (FBNB.pend; phase 2 T1: 2 hides to come). Picked with the
  bar hidden (the turn's action playing), the next menu is the next turn's (phase 2 T1: Goombario's hide moves to T2). The current turn's
  chip shows "◀ now". Clicks on phase 2 T2+ are unchanged (fbnbClick).
- **Phase 2's first Super Charge read after a status-bar break skips the carried window** (fb2_nbg_carry.js `fb2NbgBrk`,
  `fb2NbgCandsBreak`). T2's read here searched the window after phase 1 T1's lock first: 90.8 s back, across the warp. It missed (2.5 s),
  and so did the full search and the compact redo live. A save or a warp leaves the stream, so the full search goes first.
  `window.__nbgCarryBrk`: v269. The kept T2 read (`001797109389058`) locks c7515b2a (5587, 3.71x) when replayed on the full search here.
  The live full search's best was 2068 under the page's load (setup check: 20% of frames late). That miss is not explained.

Not changed: Ultra Boots (fbnbRouteOn off: no chips, no tracker), fb2 / T6 / T7, phase 2 T5+ moves.

Test: `test_v270_nb.js`. It covers: 1. this log replayed from its stale count and a fresh one, with reads off and on (every hide's turn
as the video has it, the practice-menu hide, the move on Goombario's T1 Charge, T2 / T3's Super Charges on their own steps); 2. v268
with `__fbnbV268`, and the menu-after-Bowser rule alone; 3. the picker; 5. the carried window across a break; 6. the 12-09 14:52 shape
(README v261's table); 4. Ultra Boots. test_v261 / test_v262 skip: their logs are no longer on this machine.

## After v270: 12-12 16:35 (Ultra Boots T4 hit on a 70% plan) - checked against the seed watch, no page change

T4 locked the right seed (17bc07d0, carried, 3.5 s after the Charge) and then planned four times: 1855 (58%), 2081 (71%), 2206 (63%), 2360
(70%). The first three were stopped: 1855 when the doubt jumped to 0.91 (fresh states added after the joint), 2081 when a re-score fell
to 0% 0.67 s before its press, and 2206 at 29%. The runner pressed 2360's beeps (read 2359.91, -0.09) and Bowser's wave hit, 21 s after
the lock. The watch (decoded from video frame 1500) follows one stream. The T4 capture replayed as a lock holds the lineage the watch
follows (phases 34 / 114, coin 1715, at prior rank ~3600-4100 of 11664). On it, 1854-1858, 2078 / 2079 / 2081, 2204 / 2206 / 2207 and 2359-2361
are wave misses; 2355 / 2356 / 2358 are wave hits. So the first three plans were real misses, and the press landed 2-5 frames before its
reading (the v233 / v246 direction). The live state list was not in the log, so which evidence took the true lineage out could not be
pinned. v271 logs it.

## v271 (Final Bowser T1-T4): the state list in the log at every lock, plan and plan stop (logging only)

No behaviour change. `charge_live/fb14_dump.js` writes `fb14Dump` events:
- **Lineage ids.** Each state gets an id when its lock builds it: `fb14LineId`, FNV-1a over (s, nc, f, l, ph[0], ph[1], rg, st) at the
  lock (f = M + 61). The id is kept by every copy (`fbClone`), so Do Nothing shifts and a slam's guarded copy share it. An analysis
  that knows the true tuple (a replay of the lock's capture, as `test_v271_ub.js` does for 16:35's T4) gets the id with
  `window.__fb14.dump.lineId(tuple)`.
- **When.** On fb14Lock, fb14Plan, beepsStopped, beepsCancelled, fb14Replan / Refine / ReplanMoved / ReplanNear, fb14HitFresh,
  fb14CarryFreshIn, fb14CoinWarn, fb14NoEdge (every 2 s at most) and fb14 boltRead (every 1.5 s at most). At most 24 records a turn.
- **What.** For each lineage alive after the weigh's cut: its id and its share of the total (`ids`: ascending LEB128 deltas, base64;
  `q`: a byte each, round(-4 log2 share)); at most 3000 ids, with the rest counted in `nMore` / `wMore`. Also `rm`: the lineages alive in
  the turn's previous record that are gone or fell 10x, whatever their share (the true one sat at 1e-5). Each has a reason (`rr`, `rmWhy`):
  gone, err (too many coin errors), coin, missHit, attack, bolt, prior (an input's shift weights) or others. The reason is the factor
  that fell most since that record. `fb14Weigh` now keeps each state's factors (S.pc coin log, S.pm, S.pv, S.pb) and multiplies them
  in the same order as before.
- **Cost.** At the event only typed-array copies are made (3-4 ms on 11664 states). The encoding runs on a timer outside a live plan's
  press window (1.5 s before to 1.2 s after its press). Inside that window nothing is copied either, except for a stop, which has no
  press left (skipped events are counted in `FB14D.skipped`). The 16:35 T4 replay's records came to ~14 KB.
  `window.__fb14Dump = false` turns it all off.
- `window.__fb14.dump.decode(rec)` reads a record back: { ids, share, rm: [[id, why]] }.

Test: `test_v271_ub.js`.

## v272 (Ultra Boots Final Bowser): 12-12 17:18 on v271 - T7 after a Claw's Close Call plans without the coin from Bowser's turn

The runner: "great except for turn 6 which was slow and a 50/50, then turn 7 never triggered, but i got a lucky 6 cap anyway". The fp
seed watch was on screen. `tools/seedwatch_follow.py` now reads seeds that fp prints shorter (leading zeros: "0xd7a091"). Without that,
the follower lost the chain at the first one and locked onto a wrong stream; it now follows 9564 frames with 2 lost.

| Turn | What happened |
|---|---|
| T1 | skip 392 (51%), read 392.32; Fire Breath missed |
| T2 | carried lock 3.0 s after the Charge; 839 (76%), read 837.93; Fire Breath missed |
| T3 | 1370 (82%), read 1370.91; Fire Breath missed |
| T4 | carried lock; 1947 (91%, 5 frames), read 1947.07; Peach Beam |
| T5 | Bowser hit Mario: 10 -> 3 HP (Danger) |
| T6 | lock 1e21b649 3.0 s after the Charge (the watch shows it right before the sparkles); held 5.5 s, then 342 at 55%, read 341.07; Claw, Close Call ("ラッキー") |
| T7 | "No edge" for 32 s (doubt 0.795 -> 0.995); the runner's own Power Bounce gave 6 |

- **T6, slow and ~50%.** Mario on 3 HP (after T5's hit) put a Claw and a Body Slam among Bowser's moves (the T5 flags: no Slam 70%, no Claw
  30%). The 5 locked hypotheses opened to 108 states that disagreed. The v253 hold waited on the Strategies screen for the lightning, but
  every fb2 bolt read there came back empty (kept 0.25, no top phase), so nothing narrowed. After 5.5 s the hold stalled. Frame 189
  (74%) had passed by then, and 342 at 55% was the best left. The Close Call dodged Bowser's Claw: the watch follows the Claw lineage of
  the true seed (2a5dec27 at frame 61, Claw on the AI frame 352: P 339, 2 frames before the read).
- **T7 never planned.** The attack read said "not a Fire Breath" (kept 0.117). After that, the coin shone every 48 frames in Bowser's
  turn and on the target screen (page frames 511, 559, 607, 655; on video too). None of the 1002 T7 states has a shine within the match
  window of any of the four, the watch's Claw lineage included. That lineage's draws follow the watch through Bowser's turn to the T7 hit
  (d 1474 lands on the watch's first 11-draw jump), but its coin frames do not. So the coin in a Claw / Body Slam turn is not modelled to
  the frame (v110 noted the same for the turn after the Close Call test). The four misses took the doubt to 0.995, and T7 said "No edge"
  until the runner pressed.
- **Fix.** After a dodge with the attack seen not to be a Fire Breath, a coin that no state fits (doubt >= FB2_COINOFF_D 0.5, while the
  same states weighed without the coin since the cut sit under 0.5) is left out of T7's weighing. It is logged once a turn as
  `fb2T7CoinOff`, and the plan's message says so. The Fire Breath branch (emulator-exact) keeps the coin. Replayed on this log, the
  doubt is 0.05 and T7 plans (63% at 919, 16 s after the confirm). `window.__fb2CoinOffNo = true` gives v271's behaviour.
- **The fb14Dump records (v271)** came to 19 records (26 KB) over T1-T4. T1-T4 went to plan, so there is nothing to follow there.

Test: `test_v272_ub.js`.

## v273 (Ultra Boots Final Bowser): 12-12 17:57 / 18:04 on v272 - the T7 countdown, T6's hold, T1's placement

The runner: "it seems like it got worse at reading charge", "this version very clearly has issues", "t7 does not show a timer countdown
still". Both videos have the seed watch on screen; every lock of both runs (T1, T2, T4, T6) is the seed the watch shows.

| | 17:57 | 18:04 |
|---|---|---|
| T1 | first placement no lock (1.02); retry one frame earlier d0312ce6 at 14.4 s; Cloud Nine confirmed 3.9 s after the Charge, so the skip window had passed: blind, hit, revive | same: no lock (1.00), retry c269d626 at 11.5 s; "skip window over"; hit, revive |
| T2 | history-first 4.0 s (after the hit) | history-first 5.8 s; 1397 (88%), read 1397.76 |
| T3 | 1752, read 1751.75 | 1905 (77%), read 1905.8 |
| T4 | narrow 3.2 s; 2373, read 2372.34 | narrow 3.1 s; 2442 (93%), read 2441.58 |
| T6 | narrow 3.8 s; 369, read 368.49 | narrow 2.2 s; held 5.4 s (213 at 77%), then 397 at 64%, read 396.91; Claw, dodged |
| T7 | 871, read 871.75 (outside the window) | "No edge" 4 s (p7 20-26%), then 995 / 996 at 67-90%, read 995.90 |

- **T7 never showed a countdown (since v253).** v253 added a diagnostic call at the end of `fb2PlanT7` with its comment on the same
  line, and the comment took in the line's last three calls: `fb2Show(); if (cScr == null) render(); return true;`. A T7 / T8 plan
  set its beeps and `st.plan` but never re-rendered the page. The countdown (`#count`, unhidden only in `render()`) stayed hidden, and
  the function returned nothing. Split back onto their own line; replayed, the plan now shows its countdown.
- **T6's hold lost its best frame (17:18 and 18:04).** v253's hold waits on the Strategies screen while the states disagree. Both runs'
  first frame (74% / 77%) passed during the wait. The bolt reads there told nothing apart, and the plan came 5.5 s later at 55% / 64%.
  The rechecks came 1-1.5 s apart, not 0.7 s. Now a held frame that may be out of reach by the next recheck (its press within the
  beep lead + FB2_DN_RECHECK + FB2_DN_LASTMS of now) is planned instead of held (`fb2DnHoldLast`). `window.__fb2DnHoldOld` gives v272.
- **T1's placement: not new and not a version change; no page change.** Both runs' first T1 placement was one game frame late. The
  one-frame-earlier retry locked, but 5 s later, after Cloud Nine's skip window. The other 34 fb1 reads with captures logged since 12-10 placed right
  the first time, and v245 counted 35 T1 re-reads that all locked on this same shift. The burst's levels sit halfway between two
  frames of the curve: each picture blends two game frames. 18:04's T1 levels (10 15 23 31 38 43) are 16:35's (10 16 24 32 39 44),
  where the same first placement was right. So no picture tells the two placements apart, and the capture gain doesn't either: the
  T1 captures replayed with the learned gain set to 0.93 place the same.
  - The picture gaps around the bursts are a steady 16-17 ms. The setup check's "frames fail" is in every run since 13:33.
  - The stored factors (v271) are only used in the T1-T4 weighing, not in the Charge search. v265 / v268 / v272 don't touch the read.
  - Searching both placements at once would double every T1 search: the search already uses all cores but one (`chgWorkerCount`).
    That would cost more than the one retry it saves.
- **The 14 beep cancels (18:04) were all harmless.**
  - 6 were a plan re-made on the same frame 2.4-5.9 s before its press, before the first beep.
  - 5 cleared a plan whose press had just been read.
  - 3 were T7's: the same frame re-made, and one plan withdrawn to wait for a better window ("unsure"), 7.6 s before its press.
  - No beep that had started was cut.
- **The 5 fb2NoEdge (18:04)** were T7's "edge" lines: windows at 20-26% while the states narrowed, then the 67-90% plan. No state set
  was empty, and the v272 coin-off path was not involved (the coin fit).
- **v272's number corrected.** Its test placed the replay's confirm and shines on the time the replay ended, so they drifted a few
  frames with the machine's load. On the replay's own clock (the trigger picture's time plus the live trigger-to-confirm time) the
  four 48-frame shines still fit no state, and the coin-off still applies (doubt 0.05). But T7's best window over 12-32 s is 33%, not
  63%: it says "no edge" for its frames instead of "no state fits". `test_v272_ub.js` now uses that clock.
- `tools/seedwatch_follow.py` (v272) read both videos with 2 lost frames.

Test: `test_v273_ub.js` (both logs).

## v274 (Final Bowser T1-T4 Charge reads): both frame placements in one stage-1 scan

v273 left T1's placement alone. In both 12-12 17:57 and 18:04 the first placement of the burst's pictures was one game frame late. The
one-frame re-read locked 5 s later, after Cloud Nine's skip window, so T1 was played blind and Mario was hit. A first full search of the
aura profile (fb1) now also places every picture one frame over (the shift the re-read would try first, `chgShiftOrder`) and scores
both placements in the same scan.

- **Kernel (`kernel.c`).** The second placement's maps (S2 / C2) sit beside the first. `seg()` reads one or the other (`setMapSel`, which
  drops every per-candidate cache built from the maps). `prepare` builds that placement's stage-1 tables (TA) when `setAlt` is on.
  `stage1g` scores the plain, held (effect A) and second-placement tables in one pass over the seeds: heaps 0 / 2 / 4 for A, 1 / 5 for B,
  and the second placement's heaps hold `setKA` (CHG_K_ALT 1024) each. `s1scoreA` gives the joint scores.
  - The scan is written out per combination (`stage1g3`, `stage1g2a`). A loop over the table sets ran 2-3x slower.
  - Memory is 64 MB a worker (was 32).
  - With ALT off, the scan is v273's code.
- **Page (`chgSearch`).**
  - `chgAltOk` decides when it applies: a first fb1 full search (not narrowed, not a stream window, not a re-read).
  - It makes the second placement's maps (~0.2 s) and hands them to the workers, which rank both heap sets.
  - Stage 2 runs on the placement as read first. When that does not lock, it runs on the second placement's own best (`fb1Stage2` on its
    maps).
  - A lock there takes that placement (`chgAltAdopt`: the trigger frame, `CHG.G`, the attempt's shift, as the re-read would).
  - `window.__chgNoAlt274` gives v273's search.
- **Replayed (this sandbox: 4 cores, 3 workers):**

| T1 capture | v273 | v274 |
|---|---|---|
| 17:57 | no lock, then the re-read: d0312ce6, ~24-30 s in replay | d0312ce6 on the first search, ~9.7-12.6 s |
| 18:04 | no lock, then the re-read: c269d626, ~24 s | c269d626 on the first search, ~10-12 s |
| 16:35 | ee04009c as placed, 5.8-9.5 s | ee04009c as placed, 6.4-8.0 s |
| 15:43 / 17:18 | as placed | as placed, stage 1 +1.2-1.5 s (2.3-3.0 s -> 3.4-4.5 s) |

  The 17:57 and 18:04 locks are the seeds the seed watch shows.
- **Cost.**
  - A read whose first placement was right pays the extra stage-1 work: ~+45% of stage 1, +1.2-1.5 s here, plus ~0.2 s of maps.
    On the runner's machine (stage 1 1.4-3.3 s live) that is about +0.6-1.5 s.
  - A read whose first placement was late saves the ~5 s re-read and its second stage 1.
  - It is not free. A fused scan of the second placement costs about half a scan; the second placement's true seed ranks below 65536
    on the first placement's stage 1, so it cannot be rescored from that scan's own candidates.
  - CHG_K_ALT 512 lost 17:57 (back to the re-read), 1024 keeps both; effect A alone also lost 17:57.
- Narrowed reads (carried candidates, stream windows), re-reads, the Normal Boots / Hallway / Jr. Troopa profiles and High Caps'
  Lakilester read (`test_high_caps_lkcharge.js`: 80 / 80) are unchanged.

Test: `test_v274_ub.js`.

## v275 (Final Bowser phase 1): the shaking line "おおお…っ!" read off the capture and carried to the first menu

Bowser's MSG_CH8_0082 before phase 1 (kkj_25) shakes with the RNG: each of its 19 glyphs draws `rand_int(10000) % 2` for x, then y, every
frame (README "Every RNG text shake in the game", rngtool/shake_map section 7). The page now reads it while the runner holds B through the
text and carries the seed to the battle's first menu. The T1 Charge is searched on that carried stream first. When nothing fits there,
the Charge is read exactly as before.

- **Files.**
  - `shared/shake_core.js`: the reader (pure; node + page).
  - `shared/shake_search.js`: the 2^32 worker search. It moved from High Caps' `bl_msg_live.js`, which now calls it too.
  - `shared/shake_kernel/`: the High Caps WebAssembly kernel, moved here from `high_caps/`.
  - `charge_live/shake_carry.js`: ports of `carry_fb1.py`, `quickprint.py` and `print_watch.py` (plus `carry_nc.py` and `carry_dup.py` for v276 / v277).
  - `charge_live/shake_data.js`: line regions, glyph boxes and gray templates, the carry specs and the message bytes. It is generated by
    `shake_map/build_shake_data.py` from the layouts in `shake_map/layouts/` (the learnt layouts, now committed).
  - `charge_live/shake_live.js`: the page glue.
- **The read.**
  - Each capture frame, the line's region is sampled at 1 sample per capture px. The region is the synthetic 1280x720 placement (game
    picture at x 310, 3 px per game px), mapped through the runner's Charge area map (`chgMap`). It is matched against the line's template
    (`detect`: +-5 game px, then +-2 px).
  - Each glyph is matched against its own template patch (`presence`). The line is "seen" on 3+ glyphs at NCC >= 0.6.
  - Every frame where it is seen is kept. Frames are indexed by time at the console's rate.
  - Once the line is gone, every glyph's shift is measured against the frame with the most glyphs (`measure`; +-5 px, snapped to whole
    game px).
  - An axis seen at both positions gives absolute bits; an axis seen at one position only gives "equal to the reference".
  - The frame with the most absolute bits is the anchor. Its bits are the kernel's constraints over all 2^32 seeds.
  - Every hit is followed frame to frame (`verify`), trying 1-20 draws between frames (speech blips, lightning, coin, step). Every
    absolute bit and pair must hold.
  - Partial frames (printing) draw glyphs 0..k: the extra draws of glyphs printed but not yet visible fall into the gap.
- **The carry.** It runs once the text has ended:
  - The bubble's ink (print_watch's box at half resolution) gives the printing and the three page advances A1, A2, A3. With B held from
    the start these are 5, 12 and 124.
  - The printer simulator gives each tick's shake and speech draws.
  - R, the frame page 1 starts printing, is -3 .. +1 frames from the first frame read. Each R is kept only if a lightning phase and coin
    fit the read's own seeds (`phasesFb1`).
  - `carryFb1` then runs for each fit, on TM - A3 = 109 / 110 / 111 ticks (the 3 load lengths; the menu frame is TM - 2).
  - The result is the carried states (seed before the menu frame, next coin), each with its steps from the read. All of them lie on the
    stream from the read's seed.
- **At the T1 Charge** (`chgSolve`, profile `fbp1`):
  - With carried states, the Charge is first searched on a window: each state's steps + (Charge time - its menu time) x 1.4 .. 2.6
    steps a frame (aura, lightning, coin, step), -100 / +200.
  - It locks there on the same test as the fight-gap windows (`gapfTryM`): FBS_MIN and GAPF_RATIO_FB, runner-up off the best seed's
    stream.
  - No lock there: the existing order runs unchanged (gap window, full search, ...).
  - After the search, a lock on the window's stream logs `shakeConfirm`. A lock off it, or no lock, logs `shakeFallback`.
- **Logs.** `shakeSeen`, `shakeFrames` (the chain: frame, glyphs drawn, glyphs seen; anchor bits), `shakePrint` (the ink events),
  `shakeSearch` (hits, seeds, ms, gaps), `shakeCands` (states, seeds, step span, menu frames, R, A), `shakeBar` (the status bar's
  first frame against the model's menu frame), `shakeCharge`, `shakeConfirm` / `shakeFallback`, `shakeSetting`.
  - The Charge panel has a "Shaking line:" status line for each stage.
- **Off.** Settings "Read the shaking line before Final Bowser phase 1" (`s-shk`, default on, kept in localStorage `tot-shkread`), or
  `window.__shakeOff = true`. High Caps pages never run it (`window.__hcPage`).
- **CPU.**
  - While the route is before a fight with a line, each changed picture costs one region sample (~31 k px) and a 1/3-resolution template
    match. The glyph matching only runs while the line is up.
  - Nothing runs while a Charge read is captured or searched, or within 4 s of a beep. The search (workers, ~15 s of one core here; ~5 s
    on 3 workers) waits if a beep is near.
- **Test** (`test_v275_shake_fb1.js`, fixture `fixtures/shake_fb1_B.json.gz` from the cfbB capture of the rfbB render, seed0 5eed0b0b,
  B held):
  - pure: one seed, frame 3's block at acf49b59 (the emulator's). The carry holds b3a6f9fe on frame 233 (the emulator's seed before
    the menu frame).
  - page: the same pictures through `V.src` -> 93 states, 7 seeds, the true one among them.
  - The Charge window, 150 frames after the menu, is 488 seeds and holds the true stream. A stubbed scorer that finds it there locks
    on the carried stream (`shakeConfirm`); one that does not falls back (`shakeFallback`).
  - The setting off reads nothing.
- **Not checked on console yet.**
  1. The template and glyph boxes come from glide64 renders; the console's text is at x = 3.031 gx + 310 (Blooper clips), not 3.0. The
     per-glyph search (+-4 px) should absorb that. `shakeSeen`'s score and `shakeFrames`' glyph counts show it.
  2. The bubble's ink thresholds (110 / 180, 67.5 dark px a glyph at half resolution) are print_watch's on synthetic frames.
     `shakePrint` should show 5, 12, 124 with B held from the first glyph.
  3. Whether the console runs this cutscene at a steady 30 fps (the frame index is time / rate).
  4. The status bar's first frame against the menu frame: 20 frames before it in the render. `shakeBar` logs it.
  5. The menu -> T1 Charge rate (1.4 .. 2.6 steps a frame). `shakeCharge` / `shakeConfirm` show whether the lock fell in the window.
  On the runner's clips, with the gRandSeed watch (0x800743F0): read gRandSeed on the frames the line is fully up (B held: ~4 frames).
  `shakeSearch`'s first seed should be the watch value one frame before the first read frame's shake block. Check that the first menu's
  watch value is among `shakeCands`, and that the T1 Charge's lock is on its stream (`shakeConfirm`).

Test: `test_v275_shake_fb1.js`.

## v276 (Jr. Troopa): MSG_CH8_005A page 2 read off the capture (B held), carried on both load packings, the menu's shines weigh it

Jr. Troopa's "マリオっ 見つけたゼーーーーーっっっ" (kpa_83, page 2, 17 shaking glyphs) is read with v275's reader. With B held it is on
screen for ~3 frames: printing (glyphs 0-8), complete (one frame), then clipped from the left by the closing bubble. Clipped glyphs take
no draws (`clip: 'skip'`).

- **Printing frames.** A frame before the reference (still printing) counts a glyph as drawn only at template NCC >= 0.9.
  - Glyphs fading in (0.68-0.85 on the 13572468 render) are not drawn yet. Counting them gave no seed.
  - The closing frames keep 0.6: the fade does not change what is drawn.
- **The carry** (`carryNc`, `jr_spec.json` no video and `jr_spec_v.json` glide64):
  - R is the complete frame - 7, and the seed is the one after the last read block (= before emulator frame F1).
  - It runs for every next-coin tick in [F1, F1 + 48) and every menu frame from G + 66 to G + 72 (the load's grid on both cores, +-1).
  - A line up longer than the B-held timing (frames R + 5 .. R + 10) is not carried (`shakeFallback`).
- **The menu's shines** (`shkCoin`, at the T1 Charge). Each carried state's coin on the menu (coin + step a frame, as `pmrng_core`)
  is compared with the shines the page saw from that state's menu frame to the Charge.
  - A state is dropped when it has a shine where the status bar was up and none was seen, or when a shine was seen that it lacks
    (-2.5 .. +5.5 frames, the shine read 6 frames after its draw).
  - A shine's time is good to about +-2 frames, so the same stream one or two frames off fits too. The coin confirms the carry
    (`shakeCoinConfirm`) when every state kept lies within 8 steps of the best-timed one.
  - When no state is kept, all of them stay (never worse). The Charge window is built from the states kept.
- **The window.** 0.9 .. 1.4 steps a frame (coin + step on the menu, the Charge's own draws), -80 / +200. The lock test and the
  fallback are v275's.
- **Test** (`test_v276_shake_jr.js`, fixtures `shake_jr_4a.json.gz`: cjr / rjr2, 4a4a4a4a; `shake_jr_13.json.gz`: cjr4 / rjr4, 13572468):
  - pure: one seed each, the emulator's seed before frame 8. The carry holds the emulator's state on frame 311 (next coin +2,
    the glide64 packing).
  - page: 327 states, 15 seeds, the true one among them.
  - The true state's 4 shines over 300 menu frames keep 36 states (one stream family) -> `shakeCoinConfirm` e725c28c, the true seed.
  - The window is 438 seeds and holds the true Charge seed; a stubbed scorer locks it there (`shakeConfirm`).
  - The line shown 3 frames longer is not carried.
- **Not checked on console yet:** items 1-3 and 5 of v275 hold here too.
  - Which packing the console uses (both are carried).
  - The status bar's frames before the menu (`shakeBar` against `menuModel`).
  - On the clips with the gRandSeed watch: read the watch on the frame page 2 is complete and on the next one. `shakeSearch`'s
    seed is the watch value before the first read frame (the shake block is the last thing in Jr.'s frames, so the watch on that
    frame shows the seed after it). The first menu's watch value should be among `shakeCands`, and `shakeCoinConfirm`'s seed should
    be on its stream.

Test: `test_v276_shake_jr.js`.

## v277 (Duplighosts): the fake Peach's MSG_CH8_002B read off the capture (B held), carried at the battle's status bar

The fake Peach's "いやぁ~ん! / やめて~~っ!! / クッパさまぁ~~~っ!!!" (kpa_53, said on the 2nd hammer hit, 27 shaking glyphs on 3 lines)
is read with v275's reader. With B held it is up ~4 frames: printing, then complete on one frame, then the bubble closes around it.
Glyphs hidden by the closing bubble are still drawn (`clip: 'draw'`).

- **The carry** (`carryDup`, `dup_spec.json` no video and `dup_spec_v.json` glide64):
  - R is the complete frame - 3. The read's seed is the one before its first frame (the shake block is first in kpa_53's frames).
  - The third hammer swing H is not read. The menu frame M comes from the battle's status bar: its first frame, SHK_BAR.dup (20)
    frames before the menu, +-SHK_DUPM (3) frames.
  - The bar only counts SHK_BARMIN (200) frames or more after R: an earlier bar is the field's, not the battle's.
  - From M, H is M - 150 - (M - G) for each M - G the spec knows (49-52).
  - It then runs every Heart Block sparkle phase (1-50), next coin and load variant of both packings: ~150 k carries, in 12 ms slices
    (about 1 s of this machine's time).
  - A line up longer than the B-held timing is not carried.
- **At the T1 Charge** it works as v276: the menu's shines (`shkCoin`, `shakeCoinConfirm`), then the window (0.9 .. 1.4 steps a frame).
- **Test** (`test_v277_shake_dup.js`, fixture `shake_dup_E.json.gz`: cdupB / dupE, glide64, 5a5a5a5a, H 47, IDLE53 70, menu 249, next coin
  +17):
  - pure: one seed = the emulator's before frame 1. The carry over menus 247-251 holds the emulator's state (dup_v, H 47).
  - page: the bar fed 20 frames before the menu -> 952 states, 25 seeds, the true one among them.
  - The true state's 2 shines over 300 menu frames keep 35 states (one stream family). `shakeCoinConfirm` gives 9961cc68+18 on frame
    248, which is the true state a frame earlier.
  - The window is 438 seeds and holds the true Charge seed; the stubbed scorer locks it there.
  - The line held 4 frames longer is not carried.
- **Not checked on console yet:** items 1-3 and 5 of v275 hold here too, and:
  - The status bar's lead over the Duplighost battle's first menu is assumed to be Final Bowser phase 1's 20 frames; the renders stop
    before the battle. `shakeBar` logs the bar's frame and `shakeCands` the menu frames tried. If the lead is off by more than 3 frames,
    the carried states are off by a few frames. The window's pads should still hold the Charge, but the coin would rule them all out
    (logged; all are then kept).
  - Whether the field's status bar shows between the line and the battle.
  - On the clips with the gRandSeed watch: the watch on the frame before the line's first full frame should equal `shakeSearch`'s seed
    (this room draws the shake first in its frame). The watch on the battle's first menu should be among `shakeCands`; read its frame
    against the bar's first frame for SHK_BAR.dup.

Test: `test_v277_shake_dup.js`.

**v277 also: the first console clips** (12-13 09:16 Duplighosts, 09:21:58 Final Bowser phase 1, both with B held on v274).
- **The sampling map.** v275 / v276 sampled the renders' placement (game picture at x 310, 3 px a game px). On console the text sits on
  the page's own raster map (`chgMap`: 3.2637 x + 272.82, 3.3221 y - 31.09, the Charge reads' map). The renders' placement put the
  Duplighost line 24 px right, 24 px low and 9-11% too small, and the detector missed it at the edge of its search.
  - `shkBox` now maps the renders' px to game px, then through `chgMap`, with the runner's Charge area adjustment.
  - The sample keeps the renders' scale (3 samples a game px).
  - The tests now paint their synthetic pictures in this console geometry.
- **Printing frames.** A glyph counts as drawn at NCC >= 0.92 x the reference frame's median. Console glyphs match the renders' template
  at ~0.93, the renders' own at ~0.99.
- **The Duplighost clip (09:16).** Which line shakes, and which hit shows it:
  - 1st hammer hit: 002A, "いやん! / ひどいわ マリオ! / なに するのよ!!", then "...なことすると、クッパさまに つけてやるわよ".
  - 2nd hit: **002B, "いやぁ~ん! / やめて~~っ!! / クッパさまぁ~~~っ!!!" (3 lines, 27 glyphs: the shaking one)**. It prints line
    by line, so an early picture shows 2 lines.
  - 3rd hit: 002C, "やめろって いってるだろっ" (then the battle).
  - On the reader: up 4 game frames (14 / 26 / 27 / 24 glyphs seen). 42 anchor bits -> one seed, f033b786, with gaps 13, 2, 1, the
    same gaps as the emulator run dupE. No seed watch in the clip. Fixture `fixtures/shake_dup_console0916.json.gz`; test_v277 1c.
- **The Final Bowser clip (09:21:58).**
  - MSG_CH8_0082 is up 6 game frames (11 glyphs, then 19 x 5), 37 anchor bits -> one seed, c26c1819, gaps 8, 12, 13, 4, 4.
  - **The page's own phase 1 T1 Charge lock in that run (log a80a8ca2: 0be4aaed) is 668 steps after it on the stream.**
  - The bubble's ink gives advances 4, 12, 126 (R = the first frame read). The carry gives 43 phase / coin fits and 129 states,
    626-633 steps after the read.
  - So the Charge's frame-0 seed is ~38 steps past the carried menu. The rays start ~53 frames after the model's menu frame
    (the menu wheel shows ~10 frames after it; the bar ~22 frames before it).
  - That is 0.7 steps a frame, so every fight's window now runs from 0.5 steps a frame (was 1.4 for Final Bowser, 0.9 for the others).
  - Fixture `fixtures/shake_fb1_console0921.json.gz`; test_v275 1c checks the lock is in the window for a Charge 20 / 53 / 150 / 250
    frames after the menu.
  - The gRandSeed watch is not on screen in this clip.
- **More clips, after v277's first commit.**
  - 09:27:45 Duplighosts, with the gRandSeed watch: 1st hit 002A "いやん!", 2nd hit 002B (the shaking one), 3rd hit 002C, then the
    Duplighost. The read gives one seed, 72810ba4. The watch on each read frame is exactly the seed after that frame's shake block
    (28 / 93 / 149 steps on). test_v277 1w.
  - 09:28:18 Koopa Bros then Jr. Troopa, with the watch: 005A page 2 is in the clip (video frames ~474-478). The read gives one seed,
    da71dc4c. The watch is the seed after each read frame's draws (24 / 64 / 99 steps on). test_v276 1w.
    - Every watch value on the frames around the battle's first menu is among the carried states (they are one stream family; the
      clip has no marker for the menu frame itself).
    - The Koopa Bros' lines were not checked for shake.
  - 09:30:42 Final Bowser, lagging (slow motion), with a RAM view of 0x800743f0 over the bubble. The line's first row is readable,
    and the anchor frame's one kernel hit is on the watch's stream. But no frame-to-frame chain fits.
    - The watch shows updates only one step apart: ticks with no picture.
    - In a lagging game, ticks run without drawing the text (no shake block), and pictures no longer match ticks. Both the read's
      chain and the carry's tick model break, and the page falls back (`shakeFallback` "no seed fits").
  - 09:33:25 Final Bowser at normal speed: one seed, 07a65b61, gaps 8, 12, 13, 4, 4 (as 09:21). The carry gives advances 4, 12, 125
    and 129 states, 625-631 steps on.
    - The phase 1 Charge lock of the continuation (09:34:45, log 64a952a1: 5cb80a80) is 3935 steps after the read.
    - That Charge came about 40 s or more after the menu (the next video). The window holds it for a Charge 1230-6700 frames after
      the menu (rates 0.5-2.6 steps a frame), within the 180 s the carried states are kept.
- **Normal Boots** (the runner: "integrate this to the normal boots no ace as well"). The Duplighost and Jr. Troopa lines arm on the Normal
  Boots routes' own T1 steps (`chg: 'dup'`; `chg: 'jr', jr: 1`) and feed their T1 Charge as on Ultra Boots.
  - Final Bowser's line arms before the first Final Bowser step of any route: Ultra Boots `fbp1`, the Normal Boots Goombario phase 1
    holding step `fbnbP1`, the Normal Boots cap route's `fbcap`.
  - Normal Boots has no phase 1 Charge read to feed: Goombario's route drops phase 1's Super Charge (`fbnbHold`), and the cap route
    has no phase 1 step. So the carried states are logged only (`shakeNoConsumer`), for the clip checks. A v270-style replay has
    nothing to feed on phase 1.
  - test_v275 2e: Normal Boots Goombario -> carried and logged only; Jr. / Duplighosts / phase 1 arm on the NB steps.

**v277 also: the route column fits the screen.** The runner said "the right thing in chargetime ... just doesnt fit in the screen".
- The cause: the sticky column's `max-height: calc(100vh - 24px)` left out its 32 px of padding. At 1440x900 and 1280x720 its bottom ran
  past the viewport, so the end of its own scroll could not be reached.
- Now, on two-column screens (>= 1241 px; the narrow layout is unchanged):
  - `box-sizing: border-box`, top 12 px, max-height 100vh - 40 px;
  - tighter spacing (12 px padding, 1 px between turns, smaller route font);
  - its own scroll (`overscroll-behavior: contain`).
- `routeScrollCur` scrolls the column only (never the page) to bring the current turn's chip to the middle when the step changes and the
  chip is near an edge.
- Playwright, deviceScaleFactor 1, light and dark:
  - 1440x900: 28..888 px; every route turn through Phase 2 T7 visible.
  - 1280x720: 28..708 px.
  - Phase 2 T3 with the page scrolled: the column stuck at 12..692 px, the current chip at 343 px.

## High Caps (page of its own, built from this one)
*Superseded by "High Caps split off" below: High Caps now has its own build (`high_caps/build_hc.py`) and none of its code is in
this page.*
`build_page.py` now also writes `high_caps_standalone.html` and `high_caps.html` (same folder as the timer): this page with
`HC_PAGE` true (`charge_live/high_caps.js`). Same capture, Charge reader, phase 2 tracker, beeps and settings; the Time Out
Timer itself is unchanged (`HC_PAGE` false; `test_high_caps_fb2.js` 1 checks both).

**How the Power Bounce cap is decided** (powerbounce/README.md section 1, emulator-matched, and fb2PB):
- The whole outcome is fixed by the frame `d` of the target-screen A, as long as every action command is hit (press timing
  inside each window changes no draw: rngtool README, "does action-command timing change the cap? (No.)").
- Final Bowser phase 2: hit k lands on `d + 45 + 27(k-1)` and draws its firework stars (`rand_int(359)` x 11 for damage >= 9,
  10 for 5-8, 8 for 3-4, 6 for 1-2); roll k is `rand_int(100)` on `d + 71 + 27(k-1)` and the bounce goes on while it is
  <= 120, 72, 43, 25, 15, 9, 5, 3, 1, 0, 0 ... (thresholds 200 x 0.6^k, floored: the 2nd bounce always comes, then each
  next one 73%, 44%, 26%, 16%, 10%, 6%, 4%, 2%, then about 1% a bounce for good, since a roll of 0 always passes). Bounces = rolls
  passed + 2. Same-frame order: lightning (period 130 and 220 bolts), the roll or the stars, the coin, the step.
- No hard cap in the model (the page counts to 60); the try ends at the hit that kills: damage first hit (1 + Boots + Charges
  - defence: 15 on the route after four Super Charges), one less a bounce, at least 1. Phase 2 Bowser has 80 HP at T7 on the
  route, so 7 bounces (15 + ... + 9 = 84) kill him: High Caps' Enemy HP left (0 = no limit) sets this.
- Blooper (powerbounce/blmodel.js): the same rolls with value 90 (Dodge Master 97), hits at d + 51 + 26k, rolls at d + 76 + 26k,
  1 damage a hit, 30 HP (the 30th kills). Ultra / Super Boots change the damage (so the stars per hit and where the kill falls),
  not the roll chances; the Power Bounce badge count does not enter the model.

**Final Bowser phase 2 in High Caps:** the route's T6 turn as on the timer (Super Charge lock, Lakilester's Do Nothing on the
beep), then the Power Bounce target screen: fb2PlanT7 with the goal from High Caps (Target cap; Auto = the highest cap whose
best frame reaches Best chance with the learned press spread), its own look-ahead (default 10 s; the target screen has no time
limit), first-hit damage and Enemy HP from the panel. Each plan carries `hc`: P(>= K) on its frame with the spread and with a
perfect press, the mean and the highest bounce count over the states; the panel shows them.

**Blooper / Lakilester:** not supported yet (the panel says so). The interface a boss model fills is in `high_caps.js`
(`HC_BOSSES[id]`: `states(now)`, `bounces(o, d)`, `frameNow(now)`, `pressT(d)`), with `hcPlanGeneric` planning any boss that
fills it. Blooper is done today by the older High Power Bounce Manipulator page (powerbounce/, coin lock, emulator closed loop
12 / 16 / 20 caps as planned).

**Checks** (`test_high_caps_fb2.js`): the page's fb2PB with no HP limit gives the two emulator-verified caps on the
`fb2_t7like_pb` state (lightning phases 90/90 reproduce its measured bolt frames exactly, coin from frame 3, first hit 13):
192a7c5a confirm 3 -> 12, 038c7d04 confirm 119 -> 13; it agrees with a port of fb2model.py (113/113 emulator-matched) on 300 of
300 random (seed, confirm, phases, coin) cases; Enemy HP 40 ends the 12 at hit 4. On the 12-05 17:38 console T6 capture, target
8: frame 954, 8+ 77% perfect / 32% with the spread (held "unsure"); Auto: 6+ on frame 1758 (93% perfect, 87% with the spread).
Not done: a fresh emulator run of planned frames (the `fb2_t7like_pb.st` state is no longer in bot1/states), console use.

**Storage:** High Caps keeps its own localStorage namespace. Every key it writes gets `hc-` (the route step, settings, presses,
learned data), so opening both pages from disk (one origin) never changes the timer's saved step or settings. Learned data about
the runner and the capture (press spread, capture brightness gain, calibration, boxes, lever press records: `HC_SHARED_READ`) is
read from the timer's keys until High Caps has written its own copy; it never writes them. `test_high_caps_fb2.js` 4 checks it.
The older High Power Bounce Manipulator (Blooper today) is `powerbounce/hpbm_template.html`, built by `powerbounce/build_hpbm.py`
into `high_power_bounce_manipulator.html` / `_standalone.html`; the High Caps panel points to it for Blooper.

## High Caps split off (ChargeTime has no High Caps code)
The runner: "Don't mix ChargeTime and high cap together." ChargeTime's build (`build_page.py`) is timer-only again:
`page_template.html` has no `HC_PAGE`, no High Caps panel, no High Caps includes and no High Caps hooks, and `build_page.py` writes
only `timeout_timer*.html` (`test_high_caps_fb2.js` 1 checks the built page holds no `HC_PAGE`, `hcx` or "High Caps" at all).
The one engine hook High Caps used in `fb2_live.js` is now a neutral override (`window.__fb2Override`: dmg0 / goal / hp / win /
active / standDown / auto / dist / shown; the plan's distribution field is `capDist`); ChargeTime never sets it, so its T7 plan is
unchanged. High Caps is built by `high_caps/build_hc.py` (see high_caps/README.md, "Its own page and build"), which reuses this
template's engine and inserts High Caps' pieces at fixed anchors; `charge_live/high_caps.js` and `charge_live/hc_blcharge.js` moved
to `high_caps/hc_core.js` and `high_caps/hc_blcharge.js`. `shared/inline.py` also resolves `high_caps/` includes.

## v278: warnings float in the corner instead of pushing the page down

The runner: "this stuff should not appear at the top and move everything else down". The three warning banners (frames
arriving late `#sc-warn`, the coin box not catching sparkles `#coin-banner`, capture stopped `#cap-banner`) were sticky blocks
at the top of `main`, so each one pushed the Hit Line and everything under it down while it showed. They now sit in a fixed
`#banners` stack in the bottom-left corner (over the lower part of the main column, clear of the route column) (width min(440 px, viewport − 32 px), a shadow, smaller text) that takes no space
in the layout. Same ids, same show/hide logic and wording; the category rule that hides the cap / coin banners outside
Any% (No ACE) now targets `#banners > …`. The High Caps build uses the same template, so it gets the same change.

## v279: two console runs of 12-13 on v274 (Jr. Troopa 09:18, Final Bowser phase 1 09:34)

Neither run had the shaking-text read (it came in v275-v277). `test_v279_jr_fbp1.js` replays both logs (fixtures `console_1213_jr_pl.json`,
`console_1213_fbp1.json.gz`).

### Jr. Troopa, Ultra Boots partnerless (09:18): Mario died on T2's Close Call; T7 bounced 4 times

| Turn | Lock / read | Plan (odds) | Press read | Clip | Verdict |
|---|---|---|---|---|---|
| T1 | Charge lock bc270a08 (q 12/13); Do Nothing read at 105 | none (no roll) | - | hit for 7, 10 -> 3 HP | as modelled |
| T2 | Charge lock f9e79776 (q 2, two placements a frame apart, 0.75 / 0.25); cross-check agrees | re-lock replan 223 -> 270, window 269-272, p 0.88 | 269.72 (-0.28) | Jr. hits, Mario dies, Life Shroom | **page: beeped the edge frame** |
| T3 | revive carry (938-950 draws) | none (10 HP, no roll) | - | Syrup, Do Nothing, hit | as modelled |
| T4 | lock 8e1487e6 (q 20); agrees with the revive carry | 170, p 0.84 | 170.02 | dodge | ok |
| T5 | lock 19528e8d (q 4); agrees | 192, p 0.95 | 191.46 | dodge | ok |
| T6 | Whacka, Do Nothing | - | - | hit | ok |
| T7 | carry | Power Bounce 739 (6+ on 738-740 / 739-741), p 0.88 | 738.1 (-0.9) across a 67 ms picture gap (`pressReadUncertain`) | 4 bounces (13, 12, 11, 10) | the press: 1-2 frames early (every state gives 4 on 737) |

- The T2 seed was right: the revive carry from T2's dying states reaches the T4 lock (cross-check agreed), so the lineage holds.
- T2's two placements dodge on 269-272 (0.75) and 270-273 (0.25): 270-272 for both. `keyLater` beeped **270**, the first frame whose
  chance with the press spread reached `KEY_AIM` (0.902), which is the first frame of that run; 271 scored 0.949. Mario died with the
  press read on 270, so the true press was 1-2 frames before the read (the carry's own read spread, `JR_SHIFTS`, puts 15% on -2 and 25%
  on -1): at a 270 read that model gives a dodge 79%, at a 271 read 96%.
- **Fix:** on Jr. Troopa's levers (`JR_KEY_BEST`, profile ids `jr*`), once `keyLater` finds the first `KEY_AIM` frame it moves to the
  likeliest frame of that run within the look-ahead. Replayed: T2 beeps 271 (p 0.92), T4 / T5 keep 170 / 192. The Hallway's and the
  Time Out's key levers keep the first-frame rule (the same weakness; not changed here).

### Final Bowser phase 1 (09:34): T2 Power Bounce planned 4+ at 0.91; Bowser capped it at 3

- The seed watch (0x800743F0) is on the clip: the T1 lock 5cb80a80 is the seed it shows at the Charge's burst, so the lock was right
  (not the two-placement read: `fb14Placement` kept placement 0).
- Plan: target A 669, 2-frame window, p5 0.91, doubt 0.051; press read 669.83 (+0.83, inside). The clip: 3 bounces (6, 5, 4).
- The doubt was not the coin's. `fbP1NoPlan` at h 406 (shines 1, 120.8, 338.1): doubt **0.60** over 47982 kept states. After the shine at
  553.5 only 963 states were left (fbp1Frame prunes the misfits each tick), and the doubt read **0.05**. `fbp1Weigh` gives the
  background a mass of `tot0`, the prior of the states still in the list; every prune took the dropped states' prior out of it, so a
  prune lowered the doubt by itself. Phase 2's `fb14Weigh` never prunes per tick and keeps that mass. A capped bounce at 0.91 fits a
  plan on a carry the coin had mostly ruled out.
- **Fix:** the pruned states' prior stays in the background (`FBP1.wGone`, added at fbp1Frame's prune and at the Spiny Flip's 500-state
  cut, reset at the lock). With nothing new seen a prune no longer moves the doubt down (test: 0.73 stays >= 0.73; v274's arithmetic
  0.64). On this log the doubt would have stayed near or over `FBP1_GIVEUP` (0.5), so no confident beep.
- Not settled: whether the true state was among the 963 (the replay's lock builds other hypotheses than live: 3716 fits vs 80, as the
  replayed pictures are the kept webp captures), so whether the true row at 669-670 was 3.

## v280: console 12-13 09:48, a full run on v278 (no win)

Log 3e6ac0f8 (v278), clip 09-48-00 with the seed watch. `test_v280_fb_t4.js` (fixture `console_1213_0948.json.gz`: the events and the T4 capture).

- **Shaking lines (v275-v277).**
  - Duplighosts: no read. The fake Peach's line played while the route still sat on Jr. T2 from the previous attempt; the runner moved
    the step to the Duplighosts 2 s after it. The Charge locked as before (486da8fe, 1.8 s search).
  - Jr. Troopa: read (11 / 17 glyphs, 3 frames). `shakeSearch` found the one seed in 4.5 s, before the battle, and `shakeCands` carried
    365 states to the first menu. T1's Charge then searched only their 346 seeds: locked 807a0522 0.5 s after the rays, against 1.3-1.7 s
    for this fight's other Charges (about 1 s saved). There was no `shakeConfirm`: the lock came from the narrowed Charge read (`shakeCharge`).
  - Phase 1: fell back twice. At 330 s (during the Hallway) only 4 frames with no glyph reads. At 593 s 5 frames, and the search found no
    seed that fits them. The Charge locked off the gap history (c5d67211, 3.4 s), nothing saved.
- **Hallway.** The page plans T3's bounce for 5+ already (`hwpb4` with `aim5`: "Power Bounce → 5+ on the beep (4 still works)"). This run:
  5+ at 0.96 (4+ 0.99) on a 6-frame window, the press +0.21. The game gave 4. The carry was doubtful before it: after Bowser's T1 attack
  (the missed block), Time Out planned at doubt 0.47 (`zwDoubt` 0.50, a weak 59% window). Not resolved.
- **Phase 1 (3 cap).** Not v279's doubt bug: the states never got pruned (80000 to the end; fbp1Frame's weigh never finished in its
  budget), and the doubt 0.004 came from the plan's own weigh. The plan was 4+ at 0.56 (a coin flip), the press +1.35, near the edge.
- **Phase 2.**
  - T3: planned 1477, 0.80, window 1476-1479. The press read 1479.21 (+2.21, 0.29 from the window's end) and Mario was hit. A late press.
  - T4 (the runner: "took 17 years to lock"): the Charge at 895.8 s, the lock 15.3 s later (13.7 s after the rays). T3's KO set
    `fb14NarrowSkipped` (v148: no narrowed read after a hit). The history window (1050 seeds, 37.96 s since T2's lock) missed in 5.6 s:
    the true gap, 3163 steps (`fbHistAdd` off 1003), lies between the history's no-hit gaps (offsets ~600-650) and its revive gaps
    (~1150). Then the full search took 7.9 s. The seed watch shows 41813e6a: the lock was right, just slow. 149 carried states held that
    seed (`fb14CarryWeakLate`); the hit is modelled since v129, so the carry held it.
    **Fix:** after a hit (not a carry the coin ruled out) `fb14ChgCands` narrows on the carry when it gives at most `FB14_HIT_NARROW` (4000)
    candidates; a miss goes on to the history window and the full search as before. On the T4 capture: a 3000-seed window holding the
    seed locks it in 1.2 s; the full search takes 5-7 s; a window without it costs about 3 s more before the full search.
    `window.__fb14NoHitNarrow` gives v148-v279.
  - T6 Close Call: 176 at 0.57 (`weakWindow`; blind 0.30), the press 175.04 (-0.96). Hit: the odds and a press 1 frame early.
  - T7 backup: 150 at 0.51 (blind 0.08), the press 150.61. `fb2P` at the press: wave 0.52, fire 0.45, recast 0.03, so the wave (Bowser's
    Star Rod wave) is modelled and was his likeliest choice; the plan's 0.51 is over both. He waved and Mario was left at 4 HP, which none
    of the 318 states predicted (`fb2B7OffModel`: the wave's outcome is off the model). Odds, plus a model gap: open.

## After v280: Final Bowser phase 1 drift (console 12-13 10:08, seed watch) - investigated, not fixed, no page change

Log `ChargeTime-v279-2026-12-13_10-16-30` (fbp1 capture = chargeCaptures[6]), clip 10-08-46 (video s = log s - 20.0; the seed watch decoded
for video 412-472 s). The T1 lock eff17da7 is right; its true state (replay rank 281 of 1644: ph [118, 8], next coin 126, lag 0) follows
the watch to logic frame ~128, then every phase 1 state the page keeps misses the coin (fbP1AllOut at 939, no plan).

- **What the watch shows (frames on the page's phase 1 clock, frame 0 = Mario's Charge confirm):** from frame 108 to 138 the RNG advances
  31 steps in 30 frames (one extra draw). The model (true state) has three extra draws there: the 130-period lightning source's bolts on
  125 and 130 and the coin on 126. Two of them did not happen. Before 108 every modelled bolt (70, 80, 90, 95) and coin (78, 102) is on
  the watch. The Spiny Flip itself fits: its energy effect (1 + 20 draws) is on the watch at ~156 (confirm 115-117 + 39). After it the
  watch has one extra draw near 140 and one near 148, which no single shift of the lightning or the coin reproduces exactly: a scan of
  lightning shifts (0-24 per source), coin shifts (0-24) and the Spiny Flip's shift / impact / guard tops out at 72 of 80 watch samples
  (best: coin +22, 130-source +6; v280's model 63 of 80). The video has one lag picture (3 VIs) at the Spiny Flip confirm and one at the
  energy effect; a lag only moves the clock by half a frame and does not explain missing draws.
- **The emulator does not do this.** `fb2_route/p1coin_probe.py` (battle 2303, `states/boss_2303_p1r_menu.st`, rebuilt by make_states.sh):
  Charge with A mashed through it as the runner does (MASH=2: Mario's turn ends 82 frames after the confirm, the partner menu on 93, as on
  the clip's bar), Spiny Flip confirmed 115-125 frames after the Charge. Every run: the coin draws every 24 / 48 frames with no pause, and
  the lightning fits the two periodic sources (130: 78 / 83 / 113 / 118, 220: 18 / 78 / 88 / 178) with 0 errors over 600 frames. The
  coin is the status bar's HES_StatusCoin (hs_RandomRestart 100 / 70 every 24 frames); hud elements update every game step
  (update_hud_elements), so nothing in the menus pauses it.
- **Open:** what on console skipped the two draws around 125-130 (practice-ROM code? an input the emulator runs lack: the clip's frames show
  the Spiny Flip's aim prompt from the confirm on, as in the emulator). Next step: an emulator run put on the true state (C = 2590 idle frames before
  the Charge confirm in p1coin_probe.py puts the lightning on ph [118, 8], write gRandSeed at the confirm) and stepped with the clip's inputs, to
  see whether the 125 / 130 bolts happen; if they do, the console differs from the emulator there and the page needs a "background
  skipped" split at the Spiny Flip; if not, the lock's lightning phase is wrong and fbp1Build's phases need widening. Scratch tools:
  truth11-14.js (replay chargeCaptures[6] through chgReplay and score states against the watch).

## v282: Final Bowser phase 1 - the 10:08 drift was the lock's coin phase, not the console (wider Phase 1 fits, a re-split on the first shine)

Follows "After v280: Final Bowser phase 1 drift". `test_v282_fbp1_phase.js` (fixture `console_1213_1008_fbp1.json.gz`, the run's phase 1 capture).

- **The emulator on the lock's state does what the page models.** `fb2_route/p1coin_probe.py`'s run with C = 2590 (lightning on ph [118, 8]), the
  Charge mashed as the runner (Mario's turn ends 82 after the confirm, the partner menu on 93), the Spiny Flip confirmed on 116 and thrown on 118
  (W1 10, W2 8, W3 0, TA 1: its energy on 157, as the clip's ~156): bolts on 70 / 80 / 90 / 95 / 125 / 130 / 170, as the model. So the lock's
  lightning and coin phases were what was wrong, not a draw the console skipped (lag pictures play no part).
- **What the watch shows** (frame k = (video - 263) / 2 from the rays, one lag picture between video 478 and 500): extra draws at 67-70 (2),
  81-82, 91, 92, 94-98, 99-103, 108-118, 139-141, 146-151 and none in 119-137. The page's model run from the lock's seed on 61 (index 166 on the
  watch) with the coin on 66-68 (q 29-30: draws on 43, 67, 91, 115, 139 ...) fits 29 of 33 watch samples to 152 (the lock's ph [118, 8] with
  q 17: 16). Every shine of the run (240.4, 481.2, 601.8, 674.1, 769.3, 936.9, each - 4.8) is on that phase (draw = 19 mod 24); q 17's
  states draw on 6 mod 24, so the coin ruled them all out (`fbP1AllOut` at 939).
- **Why the lock missed it.** Its fits within FB14_TOL (22 points of 2751) were 167, q 17 for 123 of them (also 28, 33-47); the q 30 fits start
  at -23.5 (rank 180: pattern 805, bolts on 30 and 60 where q 17's fits have the coin; the same draw count in the window). The best q 30 state
  (ph [18, 148], coin on 67) also has the 220 source's bolt on 150 that the watch shows near 148 (the "extra draw" of the After-v280 notes).
- **Fix.** Phase 1's fits are taken `FBP1_FIT_TOL` (0.02) wide (`fbp1FitTol` in fb1Hyps; phase 2 keeps FB14_TOL; `window.__fbp1NarrowFit`
  restores v280). The states of the fits past FB14_TOL are tagged `wide` and are not split at the Spiny Flip (its 500 stay the core fits', so
  09:34 / 11:24 / v175 split as before); every state left unsplit waits in `FBP1.pre`. `fbp1Resplit` (each fbp1Frame tick): on the first shine
  after the Spiny Flip, if fewer than `FBP1_RESPLIT_MIN` (200) split states are on its phase (the coin draws every 24 frames from its phase
  whatever it rolls: a shine fixes the phase mod 24), the waiting states on that phase (best 500) are split with the same shifts / impacts and
  join the list (once; `window.__fbp1NoResplit` turns it off). On 10:08: 2942 states (1298 wide, 26 of them on the clip's phase, none of the
  core), the 240 shine re-splits 206 of them (23896 states).
- **Not fixed: 10:08 still does not plan.** After the re-split the on-phase states lose the shines from 476 on (best err 3 at 939, doubt
  0.86-0.95, so no beep, as before). Against the watch the best on-phase states stay on it through the Spiny Flip's energy (~157) and then drift
  by 2-4 draws around frames 210-250 (Bowser's T1 AI / attack, aiF 226-241), coming back by ~260: the model's timing of Bowser's T1 turn (after
  the runner's early throw: confirm 116, throw 118) is off by a few frames there. Next step: the emulator on the corrected state (coin q 30,
  lightning ~[18, 148]) with the clip's timings through Bowser's turn, against the watch (scratch: `p1c/t24.js` scores the split states of
  the q 30 roots against the watch).
- **The coin spin-phase read (being built separately):** the coin is on screen before the Charge (bar visible 434.96-436.64 s and 439.32-440.47 s
  of the log), so reading where it is in its 24-frame spin would have given the draw phase (19 mod 24 on the page's clock, i.e. q 6 or 30) and
  ruled out every fit within FB14_TOL; with this change's wider fits it would pick the q 30 fits directly instead of waiting for the 240 shine.
- Tests: test_v282_fbp1_phase, test_v279_jr_fbp1 (09:34), test_v175, test_v185, test_v185b (11:24), test_v132, test_v280_fb_t4: all ok.

### After v282: 10:08 past the Spiny Flip (investigated, no page change)

Frames on the page's clock; the watch read with k = (video - 263 - lag pictures) / 2 (lag pictures after video 490 and 581), the model's index after
frame k - 1 against the watch at k. Scratch scripts in `scratchpad/p1c/` (t26-t31.js: a lock state, its Spiny Flip children, scored against the watch).

- **The emulator run with TA 1 does not throw.** Its second A (one frame after the target confirm) is ignored: the energy comes on 157, the
  spin's sparkles 176-236, but no impact and no Bowser turn before 335 (Lakilester still in state 19). An emulator replay of Bowser's turn needs
  the throw's A on the aim prompt as in `p1spiny_log.py` (impact ~+60-72), not right after the confirm.
- **The watch after the energy:** sparkles to ~237, then no extra draw from 238 to 279 (the 235 coin shone: tap 235.6, next coin 283), a burst
  of ~8-11 draws on 292-297 (Bowser's attack: the model's Claw / Body Slam children have it there, its Fire Breath children do not), coins on
  283 / 307.
- **Where the q 30 states still miss.** For the root ph [18, 148] (coin on 67): through 219 the children follow the watch within 1-2 draws, then the
  watch gains 2-3 draws on 219-229 (around the model's AI, aiF 222-232) that the model lacks, so its 235 coin rolls under 70 (the clip's
  shone) and every coin after is off. The model also has a bolt on 250 (220 source) and a 6-draw event with the 451 coin (`per[451] = 7`) that the
  watch does not show (454 -> 463: +2). A scan of every lightning pair (from the lock state on 61, coin 67, Spiny Flip shifts -2..1, impacts
  58-86, guarded or not) against the watch on 62-460 tops out at 107-108 of 134 samples within 1 draw: ph about [13-15, 73-75] (p130 = p220
  mod 10), a guarded Body Slam (impact 68) or Claw (shift -2, impact 72 / 76); with the coin on 66 or 68 no better (100). No single
  lightning / impact / guard choice fits the whole stretch, so a piece of the turn's model is off: candidates are the AI's draw count or frame
  in battle 2303 after an early throw (the 2-3 draws at 219-229) and the 6-draw event near 451.
- Next step: an emulator run thrown as the runner (A on the aim prompt; energy on ~156), seed written so its index matches the watch
  (`scratchpad/p1b/kt.json`: video frame -> index from eff17da7), lightning set near [14, 74] (C in p1coin_probe.py: 2590 + n with
  n = 26 mod 130 and 66 mod 220, i.e. n = 286, if the phase grows with C - check with the probe's `fit` line), and its per-frame draws from 150 to 470 against the watch; the coin's
  phase there differs from the console's (it can't be moved with C alone: 2860 = 4 mod 24), so strip the emulator's coin and add the console's
  (67 + 24k, shine as rolled).

## v283: the shaking lines on console (09:48 on v278, 10:08 on v279): every line watched at once, told by its own glyphs; frame faults; phase 1's carry with B held; the route's status lines

`test_v283_shake_console.js`, fixture `fixtures/shake_console_1213.json.gz` (the six console reads of the two runs, the Bowser door's (the stone Bowser face's) line,
frames of the three US English clips 10:20-10:22; truth = each fight's own T1 Charge lock in the run's log, and the seed watch where on screen).

**What went wrong.** Both runs' logs and clips (09-48-00.mkv, log 3e6ac0f8; 10-08-46.mkv, log 5b93d781):

| Line | Live | Cause |
|---|---|---|
| Duplighosts 09:48 | not read | the route sat on Jr. T2 from the attempt before; the watcher only looked for the route's next line |
| Jr. 09:48 | read, 365 states, T1 locked 0.5 s after the rays | (kept) |
| phase 1 09:48 at 330 s, 10:08 at 185 s | false start: "4 frames, no characters" | the Bowser door's (the stone Bowser face's) "うおおおおおおおおおおおおおおおぉっ! わからなくなってきたぞ~っ!!" in the same bubble: 16 of 19 "お" glyphs match Bowser's at 0.9 (its first glyph "う" 0.27). No shake, nAbs 0 |
| phase 1 09:48 at 593 s | "no seed fits" (chain 0, 1, 2, 3, 5) | frame labels from the capture's time: a lagging game frame (3 video frames) and a copy of a picture put a frame at the wrong place in the chain |
| Duplighosts 10:08 | read and confirmed (0369fd06, 0.38 s) | (kept) |
| Jr. 10:08 | never watched | the Duplighost read was confirmed 47 s before Jr.'s line; the panel kept a judged read on for 90 s, so the watcher stayed on the Duplighosts |
| phase 1 10:08 at 428 s | "no seed fits" (chain 0, 1, 1, 2, 3, 4) | the same picture taken as two game frames; also the printing frame's glyph 9 (next to the glyph being printed) measured -1 x: both its bits wrong |

Offline, each of the six real lines reads to one seed (Duplighosts 09:48: two, a gap apart on the printing frame) and the fight's own T1 Charge lock
is on that stream: phase 1 669 steps on in both runs (0921: 668), Jr. 666 in both, Duplighosts 723 / 743. On 10:08 the seed watch on screen is
exactly the seed after each read frame's shake block (0d2bfa72 0241a1bc 27b24912 b6c32d59 5849234f f2226115).

**Phase 1's carry.** With the read right, 10:08's carry still put every state at 775-781 steps, past the T1 Charge's 669. The ink's
advances came a frame earlier than 09:48's (3, 12, 124 against 4, 13, 125), `refine` took the advance as a lone B tick, and the printer model shook
the line 4 frames longer (152 draws). The runner holds B through the text: with B held on every tick (the ink giving only the advances) both runs
carry to 623-632 steps, the Charge ~40 steps on, as 09:21 and 09:33.

**Changes.**
- **Watching** (`shake_live.js` `shkFrame`). In Any% (No ACE) on the route, all three lines are watched whatever the route's step (the route's own
  fight first). Each line is looked at on a 1/3-scale sample (`SHK.detectSmall`, ~6 k px); the full sample and the glyph match only run when it
  finds the line. Watching goes on in every state but a read in progress (reading / search / carrying): a new start supersedes a carried read
  that was not used (`shakeSuperseded`), a failed one, or a confirmed one.
- **The line by its own glyphs** (`SHK.gate`). A start needs the line's first glyph and an unbroken run from it (1 hole in 10), median NCC 0.8+.
  Rejected looks are logged (`shakeReject`: line, why, score, glyphs, run, median, every glyph's NCC; once per 2 s a line). On the clips: the
  Bowser door 0 of 5 pictures (first glyph 0.24-0.28), the Jr. / Duplighost lines under the phase 1 template and the other way round 0, the US clips 0;
  every real line starts on its first or second picture. A read whose frames do not move (nAbs < 12) is a false start: logged
  (`shakeFallback` falseStart) and the watcher is back at once (no 5 s wait, the route line as it was).
- **Binding to the fight.** The line names its fight. Once its seed is found, a route on a later fight (the attempt before) moves to that fight's T1
  (`shakeRouteMove`); a route still before it is left to move on (`shakeRouteBehind`). The carried states feed that fight's T1 Charge as before.
- **The chain** (`shake_core.js`). `plan` drops a picture whose every measured shift equals the one before (16+ axes, same glyph count: the same game
  frame) (`dups`), and labels the frames by order, a jump only from 1.75 frames of time. `SHK.solve` runs `verify` strict on the labels, then a
  partial frame (printing / closing) may miss 2 bits, then spans one hidden frame wider either way; the labels are then set from the gaps found
  (`relabel`). The run of frames holding the reference allows gaps of 3.
- **Phase 1's carry** (`shkFb1Carry`): both input models, the ink's and B held; the states of both kept (`shakeCands` `stepsInk`, `stepsB`).
- **Logs.** `shakeSeen` (route step / fight, armed or not, run, median), `shakeFrames` (`pf`: every picture's ms, score, glyphs, median, glyph
  mask; `dups`), `shakeSearch` (`hit0`, `pass`, `relabel`, chain), `shakeReject`, `shakeRouteMove` / `shakeRouteBehind`, `shakeSuperseded`,
  `shakeNoRead` (a fight's T1 Charge with no read of its line: why).

**The route's status lines and the badge** (the runner: "a line between the fights that acknowledges if the page has read the shaking text, and
have the red bar go orange while trying to read the clip of the shaking text"; "name those boxes after what they say in the english text, but keep
it short on the ghosts side").
- One line just above the Duplighosts, Jr. Troopa and Final Bowser (both boots routes), titled with the US text: "No!! Ow! Stop it!",
  "I found you, Mario!!!!!", "Uuuuaaaaahhhhh!!!!!! Yes!!!" (read off the runner's US clips 10:20-10:22). Grey "watching…", orange
  "reading…" / "searching the seed…" / "seed read (…), carrying…", green "read ✓ (1 seed, N states)" / "confirmed ✓ at T1 (seed)", red
  "not read (why): Charge read instead" / "not seen: Charge read instead" / "off the carried stream: Charge read used". A final state goes back to
  watching when the route is before that fight again a minute later.
- The lock badge: while it would say NOT LOCKED and a line is read or searched it says READING LINE (orange, the READING SEED style), then LINE
  READ "waiting for the Charge" until the T1 Charge. Screenshots at 1280x720, light and dark: the rows fit the route column (275 px wide).

**The US clips** (10:20 Duplighosts "No!! Ow! Stop it! / Please don't!!! / Help me, King Bowser!!!!", 10:21 Jr. "Uaaaaaaghhhh!!! / I found you,
Mario!!!!!", 10:22 Bowser "Uuuuaaaaahhhhh!!!!!! Yes!!! / Oh, Kammy Koopa! ..."): English text, no seed watch. The reader's templates and carry specs
are the Japanese game's, so these lines are not read; they are kept as clips that must never start a read (none does).

**Tests.** test_v283_shake_console (1a six reads + the watch, 1b four capture faults and the old reader's failure, 1c phase 1's carry both models, 1d the gate;
2a-2d the page). test_v275 / v276 / v277 unchanged and passing.
## v284: the coin's spin phase (every coin draw's frame, not only the shines)

The runner: "it would only help since once it's locked in, it will know that the next loop is 24 frames". HES_StatusCoin (decomp
src/global_hud_scripts.c): a normal spin shows pictures 0,1,4,5,6,7,8,9 for 3 frames each and ends on `hs_RandomRestart(100, 70)`
(rand_int(100): < 70 another normal spin, >= 70 a shine spin: 0x3, 1x2, 2x1, 3x1, 4x2, 5-9 x3, then `hs_Restart`, no draw). So a spin
starts on a draw exactly when the spin before it was normal, and every spin start, draw or not, is on the coin's 24-frame grid.

- **`shared/coin_phase.js`** (both pages, from the coin detector's 32x32 coin box sample each picture, ~0.1 ms):
  - the picture (0-9): NCC on a 12x12 grid of the box (colour mean and gain removed) against 10 templates learned from the console clips
    (`charge_live/tools/coin_phase_train.py`, 4.3 kB); the alignment and size inside the box are searched on the pictures themselves
    (sizes 0.8-1.25x, shifts +-4 of 32), so another box works; NCC under 0.85 = no coin (a menu or a message over it).
  - the phase: each picture votes for the spin-start offsets (0.25-frame bins) it fits, decayed over 4 s, reset after 1.5 s without the
    coin; locked when the best leads every offset 2+ frames away by 12 nats (about 20 pictures).
  - each spin start, once its frames 5-6 are seen: `draw` (the spin before was normal) / no draw (it shone) / unread, `shine` (the flash, or
    pictures 2 / 3 with some white), `c` (the lock's confidence, at most 0.95). Its `t` is on the shine taps' clock (start + 5.2 frames),
    so each model maps it as it maps a tap. A shine the pictures show and the flash detector missed (a fade, the first second after the
    coin is back) is fed as a shine (`coinPhaseShine`). Log: `coinPhaseLock` / `coinPhaseLost` / `coinPhaseShift`, `coinPhaseDraws`
    (16 starts a line: [t, draw 1/0/-1, shine 1/0/-1]), `coinPhaseKeep`.
  - the status card's Coin line: `visible · phase locked · next draw 0.4 s`.
- **The reads** (soft factors only against states, never for: a state whose coin fits keeps its weight; a wrong read costs a true state at
  most x0.1 a draw, `CPH_MIS`; with no phase lock everything is as before):
  - the zero-wait tracker (`zwStep`: Hallway, Jr. Troopa, the Duplighosts, the plans' re-scores): a state's draw off the measured grid, on
    a start that did not draw, or a measured draw it does not have: x max(0.1, 1 - c).
  - the turn-1 menu's q weights (`chgQBack`): each q's backward chain against the measured draws (`chargeLock` info `qPhase`).
  - Final Bowser phase 2 / phase 1 coin weighs (`fb14Weigh`, `fbp1Weigh`): measured draws off the grid each state's shines imply
    (`cphShineGridLog`).
  - the lock itself (`cphPhaseKeep`, the 10:08 phase 1: the menu coin drew on 19 mod 24, q 6 or 30; every fit within FB14_TOL drew on q
    17): `fbp1Build` and fb14's fresh fits weigh each state by the last 8 spin starts before the Charge (x max(0.1, 1 - c) per start off
    the grid, -1 .. +2 frames); a wide fit (v282) on the grid joins the kept ones, so the Spiny Flip splits it at once. Nothing changes
    with fewer than 2 starts or no state on the grid.
  - not wired: the shaking-line carry (shake_live.js, v281 in progress), FB2 T6-T7 (fb2Tap) and High Caps' Blooper / Laki reads, which
    get only the missed shines.
- **Measured** (`test_v284_coin_phase.js`):
  - the 15:13 clip's 97 hand-labelled pictures: 97 right. On 8 console clips (the 09:27 / 09:28 seed watch included) every flash the
    detector read on a locked phase (48) fell on a start the phase read as a shine, 0.13 frames after it on average (worst clip 0.33);
    the same with 15% of the pictures dropped and 6 ms jitter, and with a 20% bigger shifted box. 145 draws placed, 95+ of them no-shine
    draws the flashes alone could not place.
  - the menu q weights, 30 synthetic seeds, 3.3 s of menu: q's left 11.3 -> 5.7 of 48, the true q always kept and on top.
  - the tracker after a lock (10 q x 2 lags): the true q holds 99% of the weight after 1.4 s of menu coin (median) against 2.5 s
    flash-only (flash-only not at all in 1 of 20 within 36 s); never later; the true q on top at the end every time.
  - the 10:08 phase 1 lock with the menu's starts on 19: 99 kept states on the grid (2 without), the heaviest on it, 11484 split at the
    Spiny Flip at once (0 without: they waited for the 240 shine). Logs carry no coin pictures, so an older log replays as before.

### After v284: 10:08 phase 1 on the emulator - the model is right, the lock's lightning / coin pairing is not (investigated, no page change)

Follows "After v282: 10:08 past the Spiny Flip". Frames on the page's clock (0 = the Charge confirm); "watch" = the seed watch (Wk2 / Wk3 tables, k as there).

- **Emulator** (`fb2_route/p1watch_log.py`; battle 2303 state; setup-only RAM write: gRandSeed set on frame 62 to eff17da7 + 168, the watch's index).
  C = 8596 idle frames before the Charge confirm puts the lightning on ph [14, 74] (probe `fit` 0 errors) and the coin on 19 mod 24 (67 + 24k)
  as on console (each + 2860 in C keeps the lightning and moves the coin 4 frames earlier mod 24; C = 2876: [14, 74], coin on 3 mod 24).
  The target screen ignores its first A (frame 116): the confirm lands on 118 (W3 = 2) or 117 (W3 = 1); the energy on confirm + 39. The throw
  needs the stick held right (R = T - 1: aim on Bowser) and A at confirm + 44..54; with no stick or A earlier than + 44 / later than + 54 the
  throw misses or times out (AI on 339). Impact = A + 24, AI = impact + 43, as fbStep. Confirm 118, A + 44 (impact 186, AI 229), guard A on
  AI + 66: a guarded Body Slam; the per-frame index stays within 1-2.5 frames of the watch from 62 to 480 (97 of 106 samples within 1 draw).
- **fbStep replays that emulator run exactly** (same root state, ph [14, 74], confirm 118, impact 186, guarded: index equal every frame 62-480).
  The Spiny Flip / Bowser T1 model (spin, impact draws, AI + 43, p1hit, the lightning through Bowser's turn) is not what is wrong. The
  "bolt on 250" was the lock's lightning ([18, 148]); the "6 draws at 451" were an unguarded Claw's second swipe (the console guarded).
- **What the watch and the shines pick** (scratch `p1d/t42.js`: the q 30 root's seed on 61, index 167, every lightning pair x confirm x
  impact x guard, run to 945): the six shines of the run (235, 475, 595, 667, 763, 931 after the Spiny Flip) and 131 of 137 watch samples
  within 1 draw: **ph [18, 88]**, coin on 67 (q 30), confirm 114 (F - 1), impact 185 (+ 71), AI 228, **guarded Claw** (10 sparks on 292,
  the watch's burst). The same lineage comes out of the lock's own **best** fit (pattern "one bolt on 60", ph [18, 88], q 17, seed index
  167 on 61) with only its coin moved from 78 to 67 on frame 61 (`root [18, 88, 78]`, `reph {f: 61, nc: 67}`). Moving it on 112 instead
  (after the wrong coin rolled on 78 / 102) does not. The q 30 fits the page keeps ([18, 148] etc.: a bolt on 30 where q 17 has the coin)
  have the wrong 220-source lightning; [18, 148]'s best lineage fits 2 of the 6 shines. The menu coin (v284's read) was on 19 mod 24 before
  the Charge, so the window's draw near 30 the q 17 fit gives to the coin is something else (not found: no bolt, coin or Charge draw on the
  emulator explains it); the residual 2-3 draws the watch has on 219-229 that no emulator run or model has are also still open.
- **Tried, not shipped** (reverted): re-phasing the heaviest core fits' coin onto the read / shine phase at the lock (v284 read) or at the
  first shine. [18, 88] q 17 is the 536th state by weight (1073rd after the read's weights), past any root count the Spiny Flip split can
  take (FBP1_SPIN_MAX 40000 = ~345 parents x 4 shifts x 29 impacts), so the true lineage never got split; and the extra states let wrong
  lineages fit all six shines.
- **Risk found on v284 (no change made):** on this fixture with the menu coin read injected as `test_v284_coin_phase.js` does (8 starts on
  19), the phase 1 doubt falls to 0.025 by 300 and 0.002 by 500-939 while no state of the true lineage is in the list (the heaviest are
  [8, 148] / [28, 148] / [128, 208] states). Without the read it stays 0.67-0.95 as v282. A plan there would be on wrong states: the doubt's
  background (fbp1Weigh, ZW_BG0 x exp(-rho x visible frames)) does not account for ~40000 split states matching 6 shines by chance.
- Next step: (1) bound the phase 1 doubt by the number of split states (or require the leading states to agree on the plan) before a
  beep, check 10:08 with the read stays over FBP1_GIVEUP; (2) give fbp1Build a coin-phase-free variant of the best fits (the lock's seed and
  lightning with the coin on the read's phase from 61) weighted with the fit, not after it, and a split budget that reaches it
  (e.g. split variants with the impacts the bar hide allows only); verify the [18, 88] / 114 / 185 / guarded Claw lineage leads on 10:08.
  Scratch (session scratchpad `p1d/`): t40.js (model vs an emulator run), t41.js (the v282 test flow tracking one lineage, CPH=1 injects
  the v284 read), t42.js (the lightning / input scan against the watch and the shines), t43.js (the lock's fit scores per pattern).

## v285 (hotfix): phase 1 does not use v284's coin spin-phase read

The risk in "After v284" was live: on the 10:08 fixture with the menu coin read (8 spin starts on 19 mod 24, injected as
`test_v284_coin_phase.js` does), phase 1's doubt fell to 0.025 at 300 and 0.002 from 500 to 939 with no state of the true lineage left, so a
beep would have been planned on wrong states. `FBP1_CPH` (false; `window.__fbp1Cph = true` turns it on) now gates the read's two phase 1
uses: `cphPhaseKeep` in fbp1Build and `cphShineGridLog` in fbp1Weigh. The read's missed shines still reach the taps (addShine), and phase 2
and the other pages keep the read. With the read injected, 10:08 now runs as v282 did: doubt 0.665 / 0.946 / 0.891 / 0.891 at 300 / 500 / 700 /
939 (over FBP1_GIVEUP, no beep). `test_v284_coin_phase` C runs its lock checks with the flag on and adds a check that the default ignores the read.
Tests on v285: test_v279_jr_fbp1 (09:34), test_v280_fb_t4 (09:48), test_v185b (11:24), test_v175, test_v185, test_v132,
test_v282_fbp1_phase, test_v284_coin_phase: all ok. The doubt bound (step 1 of "After v284") is still to do before the read can be turned
back on for phase 1.


## v286: the Duplighost carry when the third hammer hit comes early; the shaking lines as route steps (watched in route order only)

Console 12-13 11:30 on v283 (log 33bb613f, clip 11-30-01.mkv, no seed watch on screen). `test_v286_shake_dup_early.js`; the fixture
`fixtures/shake_console_1213.json.gz` gains `dup_1130`, `door_1130`, `jrp1_1130` and the log's shake events (`log1141`).

- **Jr. Troopa:** read, 362 states, T1 locked c0740a56 0.32 s into the carried window, `shakeConfirm`. Kept.
- **Final Bowser phase 1:** read (5 pictures, labels 0, 1, 2, 3, 5 after the wide pass), 17 states, T1 locked e987258e on the carried window
  (`shakeConfirm`). Its ratio there, 1.36, is just over GAPF_RATIO_FB (1.35): the runner-up is another seed of the same window, not a wrong
  stream (v202: true seeds 1.38-1.42, wrong ones 1.01-1.12). The lock is 671 steps after the read's first block, against 669 / 669 / 668 in the three
  earlier console runs (the runner's inputs from the line to the Charge are the same each time), and `fbP1Read` locked the same seed. No change.
- **The two rejected "うおおお…" lines** (`shakeReject`, first glyph 0.27 / 0.25): at 265.5 s Jr. Troopa's own page 1 of 005A,
  "うおおおおおおおおおおおおおおおっ!!" in a tailless bubble (off screen) 0.2 s before page 2; at 368.3 s the Bowser door (the stone Bowser face) with its
  "うおおお…ぉっ! わからなくなってきたぞ~っ!!", the same line as the 09:48 / 10:08 false starts (v283 called it the Koopa statue: it is the Bowser door).
- **Duplighosts: read, then 0 states.** The read was right (063b31b4; offline from the clip's 4 later pictures 46478741, 21 draws on, and the
  Duplighosts' T1 Charge lock ec3b7c31 is 741 steps after the live seed). The status bar came 211.4 frames after R (10:08: 220.4), so the menu
  M 228-234 and the third hammer hit H = M - 150 - (49..52) = 26-35. `carryDup` and the page's jobs took H only from the renders' earliest,
  Hmin 40 (`r_q` is the line's own frames, then idle), so every job was skipped and `shakeCands` logged 0 states with no fallback.
  - **Fix:** H from the end of the line's own frames (`SHKC.hLoDup`: 10); the frames before H are the line's and then idle, whatever H. The 11:30
    read now carries (H 26-35, steps 679-704 from 46478741) and the T1 Charge lock (720, 44 frames after the menu) is in the window; the page
    gives 1140 states and a 352-seed window holding it. The 10:08 read's carries are unchanged (all among the new ones).
  - An empty carry is now a `shakeFallback` ("the carry fits no state"); `shakeBar` logs the Duplighost menu frame from the bar; `shakeCands`
    logs F0, H and the job count.
- **Route order** (the runner: "it's not possible to encounter these lines out of order, which is why i suggested they be their own tabs so it
  wouldnt attempt to read something that's still minutes away"). Replaces v283's watching of all three lines at once:
  - Each line's row above its fight (both boots routes) is a clickable step: click (or Enter) puts the route on that fight's T1 and arms the line
    again (`shakeArm` clicked). Only the line of the fight whose T1 the route is on is watched; the route reaches it when the fight before ends,
    and the line plays before that T1 Charge. The current row is bold with an orange tint; the others say "next when the route gets here".
  - Each new visit of a fight's T1 sets its row back to watching (`shakeArm` route). The glyph check (`SHK.gate`) and the shake test stay.
  - A line played with the route elsewhere (09:48's stale route) is not read; the runner clicks its row. `shakeRouteMove` can no longer happen.
  - The route steps themselves are unchanged (no new step indices: saved steps, logs and the tests' step numbers stay valid).
- **Tests:** test_v286 (the read, the old and new carry bounds, 10:08 unchanged, the two rejected lines, the page carry and window, the rows,
  Jr.'s line not read on the Duplighosts' T1). test_v283 2a now checks the route-order behaviour (not read on Jr. T2, read after a click);
  test_v275 sets the route on phase 1's T1.

## v287: Final Bowser phase 1 - the lock's coin moved onto the read's / shine's phase (10:08 plans), a floor on the doubt; the coin read back on

Follows "After v284" and "v285". `test_v287_fbp1_qalt.js` (fixture `console_1213_1008_fbp1.json.gz`); scratch harness `scratchpad/p1e/a1.js` (the
v282 test flow with the true lineage tracked and a simplified plan: the frame in h + 30 .. h + 180 most of the 300 heaviest states give 4+ on,
checked on the true state built from the lock's [18, 88] root with the coin on 67, confirm 114, impact 185, guarded).

- **Coin-phase alternatives (`fbp1QAlts`).** fbp1Build keeps every core fit's roots (`FBP1.qsrc`, up to `FBP1_QALT_SRC` 4000: seed, lightning,
  fit weight at frame 61) and makes copies with the coin moved to another phase (same seed and lightning; the back walk redone for the new
  phase; weight = the fit's x `FBP1_QALT_W` 0.05, so not the parent's: [18, 88]'s own q 17 back walk failed, x 1e-3, which is why it ranked
  536th). With the coin spin-phase read: at the lock, onto the read's phase (the starts' circular mean, `FBP1_QALT_R` -0.2 .. +0.95 frames:
  one phase per root and lag), weighed with the rest before cphPhaseKeep. Without it: at the first shine after the Spiny Flip (fbp1Resplit),
  onto the shine's phase (`FBP1_QALT_TAP` 0 .. 2.5 frames before the tap). Alternatives are split over the emulator's impacts only
  (`FBP1_QALT_IMPS` 68-78: A on confirm + 44..54, impact A + 24, fb2_route/p1watch_log.py), 44 children each, so ~900 roots fit
  `FBP1_SPIN_MAX` (core states keep 58-86); `fbp1Take` takes up to `FBP1_SPIN_IN` core parents and `FBP1_QALT_IN` (1200) alternatives in weight
  order. On 10:08 the true root's alternative ranks 363rd (read) / 727th (shine) of the alternatives; it is split in both.
- **The doubt's floor (`fbp1Cap`).** After the split ~100-130 lineages still fit all six 10:08 shines at 939 (the true one among them, tied at
  the top; the near ones are lightning [21, 91], [22, 92], [24, 94] with similar impacts), so a fit does not prove the page has the true kind of
  state. Floor = eps / (eps + r), `FBP1_MODEL_EPS` 0.01, r = the lock's prior (all states + every alternative not made, x 23 phases) still on the
  taps' phase (and the read's: off-grid states keep the read's x1e-6). When the evidence leaves only a corner of the prior (v284's risk:
  the read with no alternatives leaves the q 30 wide fits, r 3e-5) the doubt stays at 0.997 / 0.994. Logged as `FBP1.cap` {U, T: prior of the
  left-out / split states on the phase, E: lineages kept beyond one, left: U / (U + T) x E / (E + 1), r, cap}. The "left" bound was tried as the
  floor itself and dropped: it blocked 13:33 (test_v175: 0.74, U 408 / T 137) and v185's plans, which were right - the states left out are
  the same kind as the split ones and plan alike.
- **The coin read is on for phase 1 again** (`FBP1_CPH` true; `window.__fbp1Cph = false` turns it off).
- **10:08** (doubt at 300 / 500 / 700 / 939; true lineage's rank at 939; plan): no read 0.132 throughout, rank 4 (share 0.040, top 0.041), the
  plan frame 982 at e5 1.00 gives 4+ on the true state; with the read 0.234, rank 4, the same. Without the alternatives (`window.__fbp1NoQAlt`):
  no true state kept, doubt 0.994 (no read) / 0.997 (read), where v284 / v285 had 0.002 / 0.89. The plan frames picked from wrong sets also gave
  4+ on the true state here (near lineages agree on the consensus frames), but the floor does not rely on it.
- Not checked: CPU on the runner's machine. The no-read resplit now adds 40040 states (v282: 23896), 120373 states at 300 (v282: 82212);
  live 10:08 on v279 kept up with 76815.
- Tests on v287: test_v279_jr_fbp1 (09:34), test_v280_fb_t4 (09:48), test_v185b (11:24), test_v175, test_v185, test_v132, test_v282_fbp1_phase
  (its check 3 now expects the doubt under FBP1_GIVEUP by 939), test_v284_coin_phase (C's off case now sets `__fbp1Cph = false`),
  test_v287_fbp1_qalt: all ok.

## v288: Jr. Troopa's item turns take any healing item (console 12-13 12:58 and 13:02 on v287, Ultra Boots partnerless)

The runner (12:58): "in this attempt i used a maple instead of a whacka due to my hp being full. that threw it off it seems".
`test_v288_jr_item.js` replays 12:58 (fixture `console_1213_jr_maple.json`, the log's events).

### 12:58 (log f9511490, clip 12-55-32; no seed watch on this clip)

| Turn | Page | Press | Game | Verdict |
|---|---|---|---|---|
| T1 | shaking line read (11 / 17 glyphs), 1 seed in 4.8 s, 352 states; `shakeCharge` locked 6f218ec8 in 325 ms | Do Nothing (no roll) | hit, 3 HP | ok (T2's lock agreed) |
| T2 | lock, cross-check agrees; plan 252, p 0.89 | +0.77, in | dodge | ok |
| T3 | Syrup; plan 38, p 0.71 (doubt 0.40) | -0.30, in | dodge | ok |
| T4 | lock agrees; plan 29, p 0.94 | +0.52, in | dodge | ok |
| T5 | lock agrees (qs 31-33); plan 90, p 0.61 (doubt 0.48) | -0.82, in | **hit, Life Shroom** | odds (a 61% plan) |
| T6 | revive carry (672 states); the route's **Whacka** put in (22 sparkles) | Maple Syrup (FP +10 on the clip), Do Nothing | hit | **the swap: 36 draws fewer than modelled** |
| T7 | doubt 1 from the T6 menu on (58 -> 7 states), no plan | blind, 1318 | 4 bounces | no edge |

Replayed from the T5 lock: v287 ends T7 at doubt 0.997 (live 1). With T6 told "Syrup" the carry fits (doubt 0.47) and T7 plans
1385, 5+ 0.75, 6+ 0.58. Untapped (the split below) the doubt is 0.52: just over the 0.5 gate.

### 13:02 (log 603482e5, clip 12-59-57: the seed watch, read with `tools/seed_ocr.py --box 923,691,208,28`, 7 frames read by eye; 10070 of 10171 frames on the stream)

| Turn | Page | Game (watch) | Verdict |
|---|---|---|---|
| Duplighosts | shaking line locked 710ef68b | on the stream | ok |
| T1 | shaking line, `shakeCharge` c39d705e | on the stream | ok |
| T2 | lock 075aef94 (qs 20-22, tracker q 20; the replay: q 21 / 22 do not survive the dodge); plan p 0.97, press -0.57 | dodge | ok |
| T3 | Syrup (the clip: Maple, FP +10). The carry's RNG count equals the watch's through the Syrup (603 steps after the lock, both). Live doubt 0.80 before any shine, 0.995 at the first (`coinPhaseShine` 447878): no plan | blind Do Nothing, the roll 68: **hit** | no edge: the coin weighed the right state out |
| T4 | revive carry (624); the Do Nothing closed before the T4 lock finished (`jrLateRearm`) | 10 HP, no roll | ok |
| T5 | lock ecb82093 on the stream; two placements one draw apart, 0.75 / 0.25 (cross-check d -2 / -1); plan p 0.71 | the watch: the 0.25 one; at the read frame the roll is 63 (hit), 7 / 12 a frame either side | **odds**: the true state was the 25% placement |
| T6 | the route's Whacka (log ends here) | 30 draws on +118: **a Syrup again** (after the T5 death) | the swap |

- T3 (13:02): a replay from the T2 lock without the coin's spin-phase read keeps doubt 0.03 until the second shine (450322), then 0.63,
  and plans T3 (804, p 0.84). Live, with the phase read, the doubt was 0.80 before any shine. The watch puts the coin's draws after the
  Syrup about a frame from the carried state's, too coarse (the capture doubles frames) to tell which is off. **Not fixed**: the coin
  phase read's weight on the Jr. carry (v284 `zwPhDraw`) is the lead.

### Emulator: Mario's healing items (`jr_item_log.py`)

JP ROM, debug core, state `boss_0207_route_menu` (Bombette out, Ultra Boots; the partnerless route's loadout). Setup-only RAM writes
right after the load: gRandSeed (both copies), Mario's HP and FP, the item in inventory slot 0. Item ids (by their effect): 0x93 Whacka's
Bump (HP and FP), 0xA3 Maple Syrup (10 FP), 0x9E / 0xA4 5 FP (Honey Syrup), 0x8A Mushroom, 0x8C Super Shroom, 0x8E Ultra Shroom,
0x95 Life Shroom. 2 seeds x HP / FP 10/2, 2/0, 10/10, 5/5, 3 delays: each item draws only its sparkles, N x [359, 10, 10] on +118 (frame 0
= its target-screen A), the same at full HP / FP; Bombette's menu opens on +154 for all; the Do Nothing after it is unchanged (Close Call
on +26 under 6 HP, the hit on +53).

| Item | Sparkles (N) | TURNS |
|---|---|---|
| Whacka's Bump | 22 | `nb_whacka` |
| Maple Syrup, Honey Syrup | 10 | `nb_syrup` |
| Mushroom | 12 | `item_mush` |
| Super Shroom, Life Shroom (used as an item) | 15 | `item_super` |
| Ultra Shroom | 35 | `item_ultra` |

### The fix (`jr_live.js`: `jrItemPrior`, `jrItemAlts`, `jrItemPick`, `jrItemLine`)

- **Every item on an item step.** On a Jr. route's item step (T3 Syrup, T6 Whacka; not the Hallway's Maple) `jrSplit` makes one state per
  item. Weights: the route's item 0.95, the others 0.05; Whacka after a death on the turn before (full HP): Syrup 0.8, Whacka 0.15, the
  rest 0.05. The coin weighs them as any state. The items differ only in their number of draws, and after a death the revive's own spread
  (`JR_REVIVE_D_PL`, 13 steps) covers the same: there the coin cannot tell a Syrup from a Mushroom (12:58: its states put 98% on the
  Mushroom tag, the same RNG states as a Syrup with a revive 6 steps longer). So the panel shows no item odds.
- **One tap.** The Charge panel (Jr. Troopa line) shows the item step's five buttons (Whacka, Syrup, Mushroom, Super / Life, Ultra)
  from that step until three confirms later, and names the likeliest. A tap before the confirm makes the split that item only; after it,
  the other items' states go (`jrItemPick`, logged), and a carried plan is dropped to be made again.
- `window.__jrItemOff = true` gives v287 (the route's item only).
- Not done: reading the item from the capture (the green FP number of a Syrup, Whacka's two numbers); the tap does that job.

Tests: `test_v288_jr_item.js` (the core's sparkle counts; 12:58 replayed: v287 doubt 0.997 and no T7 plan, the Syrup tap 0.47 and a T7
plan, untapped 0.52 with every item split in; the tap after the confirm; the panel's buttons). Jr. tests: test_jr_v87, test_jr_restart,
test_v112, test_nb_cc_page, test_v276_shake_jr, test_v279_jr_fbp1 (with a 0.8 / 0.15 split on every item step its A. T7 check failed:
the route's item now keeps 0.95), test_v284_coin_phase pass; test_v109 #6 and test_jr_plan (T4 Syrup / T5 Nothing chance claims) fail as
on v287.

## v289: the Jr. carry without the coin spin-phase read (console 12-13 13:02, T3)

- 13:02 T3 (v288 above): the T2 lock and the carry's RNG count were right through T3's Syrup (the seed watch). Live the doubt was
  0.80 before any shine and 0.995 at the first phase shine (`coinPhaseShine` 447878), so no plan, a blind Do Nothing, the roll 68, a death.
  The log holds no phase reads, so a replay is the flash-only carry: doubt 0.03 until the 450322 shine, then 0.63, and a T3 plan (804,
  p 0.85). The phase read alone weighed the true state out.
- Which side is a frame off was not settled. The watch's per-frame draws after the Syrup put the coin's draws about a frame from the
  carried state's (+36.5 vs +38 game frames after the Syrup). The capture repeats frames (pairs and 3-frame gaps), so the watch reads
  them only to about half a frame. The phase read's frames for the Jr. carry (the battle clock, `zwF(t, 6)`) were not checked against it.
- **Fix (as v285 for phase 1):** `zwPh()` returns null on the Jr. carry unless `window.__jrCph` is set. Shines read by the phase code
  still count as shines; the other fights keep the read.
- Note: the replayed T3 plan sits at zwDoubt 0.63, over the 0.5 beep gate. Without the phase read the live carry would have been weighed
  as in the replay, but whether it would have beeped is not shown.
- `test_v289_jr_cph.js` (fixture `console_1213_jr_1302.json`, the log's events): the gate, and 13:02 planning T3 from the T2 lock.
  Re-run on v289: test_v288_jr_item (12:58), test_jr_v87, test_jr_restart, test_v112, test_nb_cc_page, test_v276_shake_jr,
  test_v279_jr_fbp1, test_v284_coin_phase pass; test_v109 #6 and test_jr_plan (T4 Syrup / T5 Nothing) fail as on v287.

## v290: Hallway Time Out (console 12-13 14:19 on v289): the coin phase read charged every state for each spin start it read late; the Hallway T3 bounce on FP 10

The runner: "what happened on time out? this hasnt failed in ages". Log d9947d03 (v289, Ultra Boots, partnerless Jr.), clip 14-19-24 with the
seed watch (`tools/seedwatch_follow.py`, crop 871,691 260x28, x0 3, pitch 26, cell 23, from frame 15900 = 90583125: 0 lost frames to the end).
`test_v290_hw_cph.js`, fixture `fixtures/console_1213_hw_1419.json` (the log's Hallway events; the watch seeds of the lineage).

### The Hallway, turn by turn

| Turn | Page (live) | Press | Game (watch) | Verdict |
|---|---|---|---|---|
| T1 Charge | lock e6266e57, qs 5 / 6 / 10, ratio 5.81, on the stream (5790 steps); 6 states | - | the lineage the replay carries is on the watch from the first state after the Spiny Flip on | ok |
| T1 Spiny Flip | confirm 276030 (c 103), 10 HP (no roll); 6528 states. One shine of the T1 menu came only from the phase read (`coinPhaseShine` 275295, fed at 275936) | not timed | - | the late shine cost the true state x0.02 x 0.0018 (below) |
| T2 menu | coin back 280.2 s, phase locked 279.5 s, shines 283.3 / 286.6 / 289.8 / 294.5 / 297.8 / 304.2 s | - | - | - |
| T2 Time Out | `zwDoubt` 1.000 from the first plan try on the target screen (286.8 s) to the press, 11 -> 2 states, **no plan** | blind, 306163 (c 1004) | no STOP; both states left fail on the press frame | **the phase read weighed out every state** (not the odds, the press or the lock) |

### Why: the phase read reaches the tracker ~19 frames after each spin start

- `cphTick` reads spin k once spin k + 1 has started (`k < kNow`), so a spin start (its `t` = start + 5.2 frames) is in `CPH.ev` about 18.8
  frames (630 ms) after its `t`: the log's `coinPhaseDraws` lines come 635-658 ms after their last start. The tracker (`zwTick`, every
  250 ms) steps every state up to `zwHorizon` (now - 8 frames), i.e. past a draw about 2 frames after the draw's start time.
- So `zwPhDraw` saw no spin start near the state's draw (and `cphCovered` said no, 22-frame rule), and when the start came in, the loop
  "a measured draw it does not have" (`p.pm` never got the index) charged **every** state x0.1 (c 0.95) for every drawing spin start:
  the true state as much as the others, the background (`zw.bg`) not at all, so the doubt went to 1 within ~2 s of the T2 menu coin and
  stayed there (each shine's x20 is less than the ~x0.1 per 24-48 frames).
- v284's tests fed the read without that lag. A replay that feeds the log's starts with the live lag (`LAG_F` 18.8, ticks 250 ms)
  reproduces the live run (doubt 1 from 282 s to the press, 89 -> 3 -> 2 states); fed at +5 frames it plans (doubt ~0).
- The T1 shine: `cphMissedShine` feeds a shine the flash missed at the same lag (here 641 ms). The tracker had passed it with the coin
  visible: a miss (x0.02), and then, when the tap came, "a seen shine it does not have" (x0.0018): doubt 0.74 (read off) / 0.89 (on) right
  after the Spiny Flip; fed on time 0.037, not fed at all 0.077. This is likely also the 13:02 Jr. T3 "0.80 before any shine" (v289).
- The phase itself was right: the starts sit at 5.5-5.8 mod 24 on the tracker's clock, the two states the watch confirms draw on 5 / 6 mod 24.

### The fix (page_template.html `zwStep`, `zwCphOn`; shared/coin_phase.js `cphFlushLog`)

- **Held draws:** each state's coin draws wait in `p.dq` until a spin start within `ZW_CPH_HOLD` (12) frames after them is read, then go
  through `zwPhDraw`; "a measured draw it does not have" only looks at starts before the first held draw. Cloned with the state.
- **Late shines:** a shine draw a state passed with no tap is kept (`p.mq`, the last 8, with whether a miss was charged); a tap that comes
  later inside its window takes it (x match, the miss taken back) instead of being charged as a false shine.
- **One flag:** `zwCphOn()`: `window.__zwCph = true / false` for every zwStep fight; unset, the read is on for the Hallway (checked here
  against the watch) and off for the Duplighosts, Jr. Troopa (`window.__jrCph` still turns it on, v289) and the walk, until a log with the
  seed watch checks each. Missed shines from the phase code still count everywhere (now without the double charge).
- `coinPhaseDraws` logs its starts under `starts` (v284-v289 wrote them under `ev`, which replaced the event's name in the log).
- **14:19 replayed with the live lag** (read on, default / `__zwCph = false`): doubt 0.037 after the Spiny Flip, < 0.06 from 288 s, Time Out
  plans every half second on the target screen (621 / 835 / 896 / 923 / 1121, p 0.90-0.98; at the press 1121 at 0.95); the two states
  left (368be140 / 35b1b9d3, one frame apart in the coin's phase) are both on the watch stream.
- **This run's other fights:** the Duplighosts' plan (p 0.93, doubt 0.09) was made 0.1 s after the lock, before the read could charge
  anything, and pressed in window; Jr. Troopa had the read off (v289): plans at doubt 0.03-0.10, outcomes as planned except T5 (p 0.72, hit).

### The Hallway T3 bounce on FP 10 (the runner: the Whacka's Bump in the field after Jr. Troopa, FP 7 -> 10, "a 3 would work")

- Route rows above Hallway T3 (Ultra Boots; `s-hwfp`, saved with the settings): "FP 7, needs 4+ (aims at 5+)" (the default, v124) and
  "FP 10 (Whacka heal), needs 3+". FP 10 puts the step on `hwpb3` (pmrng_core.js): 3+ hits = the +74 cap roll passing at <= 130 of
  rand_int(100), i.e. every frame; its top band is 4+ (`R.TOP.hwpb3 = 'hwpb4'`, ~84% of frames), so the beep goes on a 4+ frame with
  3+ (certain) around it. Turn text "T3: Bounce x3+; Spiny Flip", the step's label, the legend and the plan line name the target
  ("3+ bounces ..., 4+ ..."; hwpb4's line now says "4+ bounces, 5+" where it said "3+ copies, all 4").
- FP: T4 / T5 stay "Jump x2; Do Nothing" / "Jump x2" (no FP). Not changed: whether a 3 cap changes what T4 / T5 must do (the runner's call).
- Not done: setting FP 10 from the screen (the FP number); the row is the tap.

Tests on v290: test_v290_hw_cph (new) ok. Same result on v290 as on v289: test_v284_coin_phase, test_v289_jr_cph, test_v288_jr_item, test_v287_fbp1_qalt,
test_hw_cc_model, test_hw_t1, test_hw_steps, test_hw_hp, test_hw_nb_route, test_v256_hw, test_v121, test_v205, test_v226, test_v189, test_v247_zw,
test_zw_mix (ok); test_hw_carry (5/6 planned, both), test_zw_hallway (no plan in 20 synthetic runs, both), test_zw_wait (seed 1badb002, both) fail as
on v289; test_hw_v77, test_zw_tolerant, test_fix_proposal, test_session_plans need old commits not in this clone (both). The three tests with a fixed
page path were run on copies pointed at each build.

## v291: the Hallway on FP 10 - T4 Power Bounce x3, the kill on T5 at exactly 0 HP

The runner (FP 10 after the Whacka heal): "we would bounce again x3. do the math it would kill exactly". `test_v291_hw_fp10.js`.

**The math** (decomp `battle/area/kpa2/actor/hallway_bowser.c`, `battle/move/jump/power_bounce.c`, `attack.c`, `dmg_player.c`,
`partner/lakilester.c`; emulator measurements in `hw_ub_cc/README.md`):
- Bowser 50 HP, defence 1 (5 only after his Star Rod, which needs turn 2+; he is STOPped by Time Out through T2-T4's enemy phases and took
  no action on T5 either, so no Star Rod and no Recover). Mario at 10 HP takes Bowser's T1 hit (6 / 7 / 8, guard -1): 2-5 HP, Danger, so
  Power Rush (+2) is on every Mario jump hit from T2 (`dmg_player.c`: rush and charge apply to every DAMAGE_TYPE_JUMP hit).
- Lakilester Super Spiny Flip 4 - 1 = **3** a turn (0 if its action command fails). Partner hits get no Power Rush.
- Power Bounce (Ultra Boots, jump power 3): hit k = max(1, 3 + charge + 2 - 1 - (k - 1)); with the T1 S.Jump Charge (+3): **7, 6, 5, 4, 3, 2, 1**;
  without (T4): **4, 3, 2, 1, 1**. Hits = 2 + cap rolls passed; the first roll (+74) passes at <= 130 of rand_int(100), so **3 hits is the
  minimum on every frame** (T3 and T4 alike). Ultra Jump: 3 + 2 - 1 = 4 for both hits.
- FP: 10 - 4 (S.Jump Charge) = 6 - 3 (T3 Power Bounce) = 3 - 3 (T4 Power Bounce) = **0**. On FP 7 the T4 bounce is not affordable (0 after T3).
- **3 / 3 caps**: T1-T2 Spiny 6 -> 44; T3 7+6+5 = 18 and Spiny -> 23; T4 4+3+2 = 9 and Spiny -> 11; T5 Jump 4+4 -> 3, Spiny 3 -> **0 exactly**.
  So the kill is on T5's last action, not on T4 (Bowser has 11 HP left after T4 at 3 / 3, 7 at T3 4, 4 at T3 5). Every cap pair from 3 / 3
  kills by T5. T4 kills only when the two bounces make 38+ (T3 5 / T4 7+, 6 / 5+, 7+ / 4+), so T5 stays on the route.
- A T3 4+ only adds margin (+4 for the 4th hit). The kill needs every Spiny Flip's action command (a missed one leaves 3 HP at 3 / 3 caps)
  and the Time Out STOP (if Time Out fails, Bowser acts from T2).

**The page:** on the FP 10 row (v290), T3 "Bounce x3+; Spiny Flip" (hwpb3, the beep aims at 4+), **T4 "Bounce x3; Spiny Flip"** (no beep:
3 hits on every frame, and the carry does not model T3's bounce and Spiny Flip), T5 "Jump x2; Spiny Flip (kills at exactly 0 with 3 / 3
caps)". FP 7 keeps v125's T4 "Jump x2; Do Nothing" / T5 "Jump x2". The FP row shows once, above T3.

Tests on v291: test_v291_hw_fp10 (the damage model, the route text, a synthetic FP 10 T3 plan on 12 seeds: every beeped frame 3+ for every
state, 4+ on most), test_v290_hw_cph (14:19), test_v284_coin_phase, test_v289_jr_cph, test_v121, test_v205, test_v256_hw, test_hw_t1,
test_hw_steps, test_hw_nb_route, test_v226, test_v189: all ok.

## v292: Hallway - an unguarded Claw poisons Mario (the poison's turn-start damage modelled, the status line says so), Time Out's confirm split; Final Bowser phase 1's doubt floor on the prior the coin read leaves

Console 12-13 15:27, a full run on v290 (log 9b38104f, clip 15-17-06.mkv with the seed watch: video = log - 52.6 s; `tools/seed_ocr.py`, crop
871,691 260x28, box 55,0,208,28, calibration frames read by eye). The runner: "i messed up hallway again but got lucky with the 5 cap. can this
recognize when things are not right? (when claw poison is hitting mario). phase 1 never locked, phase 2 also didnt lock".
`test_v292_hw_poison.js` (fixture `console_1213_hw_1527.json`), `test_v292_fbp1_floor.js` (fixture `console_1213_1527_fbp1.json.gz`).

### The run, fight by fight

| Fight | Page (live) | Game (video / watch) | Verdict |
|---|---|---|---|
| Duplighosts | shaking line read, carried lock a58bbf7d (`shakeConfirm`), plan p 0.95, pressed in window | 3+ copies | ok |
| Jr. Troopa | shaking line, carried lock a92f41cc; Close Calls T2-T5 planned and dodged; PB 5+ planned (p 0.94) | as planned | ok |
| Hallway T1 | lock aa91a28d, Spiny Flip (10 HP, no roll) | Bowser's **Claw not guarded**: 10 -> 4 HP, **poisoned** (Mario green) | the model had the T2 damage only |
| Hallway T2 Time Out | plan p 0.95 (doubt 0.0001), pressed in window | STOP | ok |
| Hallway T2 Spiny Flip -> T3 | doubt 1 from 351.6 s, `zwInconsistent` at 353.9 s: **no T3 plan** | poison damage at T3's start (watch: 6 draws 53 frames after the impact; HP 3 -> 2); T3 bounce 5 caps blind | **the poison's T3 damage was not modelled** (and Time Out's confirm was read 1 frame late) |
| Phase 1 | shaking line, carried lock 7b49d877 (ratio 1.51; on the watch at video 434.37), 352 states, the coin read's 5 spin starts left 48 on its grid; `fbP1NoPlan` doubt 0.886, no plan to the PB | the lock right; replayed, the states the coin keeps are on the watch | **the v287 floor** (0.886 = 0.01 / (0.01 + r), r 0.0013) |
| Phase 2 T1-T3 | T1 locked 4.6 s after the Cloud Nine confirm (Phase 1 -> 2 in 65 s: full search first), skip A planned; T2 / T3 Do Nothing planned (p 0.90 / 0.80), pressed in window | Fire Breath on T1, T2, T3 (video), all missed | ok ("didn't lock": T1's lock came after the confirm) |
| Phase 2 T4 | Charge lock 0fe2d5ed (on the watch at video 559.3, +23 steps), but the states that fit the coin (doubt0 0.018, pp 0.99) are cut by the Fire Breath evidence; the ones left: pp 0.39-0.44, doubt 0.92-1; 53 `fb14NoEdge`, `fb14AllOut` at h 2602: **no T4 plan** | Fire Breath T1-T3 is right | not fixed (below) |

### Hallway: the poison (emulator, `hw_ub_cc/pois_log.py`; setup-only RAM writes: gRandSeed, Mario's HP 10, POIS=1 Mario's debuff, T2=1 Bowser's STOP)

- An unguarded **Claw Swipe poisons Mario every time** (4 of 4 seeds: debuff 9 for 3 turns; the rand(100) on AI + 72 is its status roll).
  A guarded Claw has no status roll and does not poison. Unguarded Claw 10 -> 4 HP here (6).
- A poisoned Mario takes **1 HP at every turn start** (T2, T3, and by the duration T4: 4 -> 3 -> 2 -> 1; the console showed 2 at T3), with
  **6 x rand(359)** (the damage stars). Nothing else in the RNG changes (no frame shift of the coin, no other draw).
- **T2's damage** (the old model's "+231" 6 draws of an unguarded Claw were this) comes after the "poisoned" message: AI + 231 with no A, **AI + 172
  with A mashed** through it (emulator; the console's at AI + 171), so the two are now both tracked (guard variant `'skip'`).
- **T3's damage** after T2's Spiny Flip with Bowser STOPped: **impact + 53** (emulator 53, console 53.4). Not in the model before: the poisoned
  state's index ran 6 behind from T3's start, so every state died on T3's menu.
- Mario's HP does not change any Hallway draw (Bowser is STOPped T2-T4 and takes no action on T5; Power Rush is damage only).

### Hallway: the page

- `pmrng_core.js`: `bowserT1` marks an unguarded Claw's state poisoned (`S.pois`; T2 damage on AI + 172 for guard `'skip'`, + 231 otherwise);
  `TURNS.hw_spiny2.pois = 53`: a poisoned state draws the 6 on impact + 53. `zwClone` / `zwMerge` carry it.
- `zwInput('hw_spiny')`: guarded 0.5, not guarded 0.25, not guarded with A mashed 0.25 (the two unguarded ones differ only after a Claw, so the
  guard's 1 : 1 is as before).
- **Time Out's confirm** (`ZW_SHIFTS.hw_to`): split over 0 / -1 / -2 frames (0.55 / 0.3 / 0.15). Its STOP sparkles (+402..439) and effects swap
  with the coin's draws by the frame; 15:27's confirm was 1 frame before the read and both states left at the Time Out press lost T2's Spiny Flip
  menu shine (doubt 0.03 -> 0.62). +1 is left out: it made a wrong lineage lead 11-30 14:55 (test_v205).
- **The status line** (`hwPoisonText`, the Charge panel): "Mario is poisoned: Bowser's Claw hit without the guard. The poison takes 1 HP at each
  turn start (T2, T3, T4: 4 -> 3 -> 2 -> 1 HP) ... the tracker models them" once 80% of the tracker's weight is on poisoned states ("may be
  poisoned (x%)" from 20%); one `hwPoison` log event. The "Seed lost" line on the Hallway names what the model does not cover (a missed Spiny Flip
  action command, Time Out failing, an item or a turn off the route). No buttons: the poisoned states are told apart by the coin.
- 15:27 replayed (live lag for the spin starts): T3 menu doubt 0.09-0.25, then 0.02 -> 0.000, a plan every half second (p 0.90-1.00), the state left
  on the watch's stream and poisoned. Without the T3 damage (the shift split alone): doubt 0.9-1 from 350.7 s, 0 states by 356 s; without the split (the damage
  alone): doubt 0.62-0.97, a plan only from 354 s.
- Not modelled: a missed Spiny Flip action command (another damage path), Danger-HP Hallway routes with a Claw (Close Call), poison in Final Bowser.

### Final Bowser phase 1: the floor (`fbp1Cap`)

- v287's floor is eps / (eps + r), r = the share of the lock's prior on the coin's phase. With the coin spin-phase read at the lock, the read puts the
  phase in a small corner of the fits' prior whenever the fits' coin phase is wrong (10:08 and here), and the alternatives made on the read's phase
  carry only FBP1_QALT_W of their roots' weight: live r 0.0013, floor 0.886 for the whole phase 1, while the coin's own doubt was ~0.01.
- **Fix:** when fbp1Build made the alternatives on the read's phase and the read kept states on its grid, the floor's prior is the one the read leaves
  (`FBP1.priorRead`, the states' weight after `cphPhaseKeep`). Without the read, or without alternatives (v284's risk: test_v287 C), it is v287's.
  `window.__fbp1FloorAll = true` restores v287.
- 15:27 replayed (the capture with the 600 seeds from 300 before the lock as cands; live had the shaking line's 692): with the read, doubt 0.01 at
  h 420 / 543 / 692 / 902, the heaviest state on the watch's stream every time, the frame most states give 4+ gives 4+ on the states on the stream;
  v287's floor 0.448 here (live 0.886). 10:08 (test_v287 B, the read): doubt 0.01 (v287: 0.234); the plan frame gives 4+ on the true state at
  300 / 500 / 700 / 939 (checked, not in the test); B's "never under 0.05" now holds for A only.
- Coin read lag (v290's double charge): fbp1Weigh and fb14Weigh weigh the spin starts from the whole list on every tick (`cphShineGridLog`), so a late
  start counts once when it arrives; only zwStep's running product had the double charge.
- CPU: 24 longTasks, 2 in the walk before phase 1 (583 / 949 ms), 1 in phase 1 (183 ms after the Charge maps), the rest phase 2 (150-450 ms around
  fb14NoEdge / fb14Lock / bolt reads). Not what stopped either phase.

### Phase 2 T4 (not fixed)

T4's lock is right (watch), T1-T3 were Fire Breaths (video) and every T1-T3 plan worked, yet at T4 the states that fit the coin assume other attacks
and the fire-consistent ones (62-70) fit badly (pp 0.39-0.44, doubt 0.92-1) until none was left (`fb14AllOut`, h 2602; sample shines 1956 / 2004 / 2052
against taps 1935 / 2030 / 2102). Next step: replay T4 (fb1 capture 001797193587596-h5z5t9, the T3 carry) against the watch (video 548-598 s decodes
with calibration 0=6905aabe, 400=895adb04, 800=79513a83, 1200=8a8d1440, 1600=6eebd5bb, 2000=15745c50, 2400=11c94c2d, 2800=75d92273 from 548 s) and find
which part of the three missed Fire Breaths / Cloud Nine turns drifts.

### The shaking lines (3 confirms)

Duplighosts (a58bbf7d, ratio 7163), Jr. Troopa (a92f41cc, 7683) and phase 1 (7b49d877, 1.51: the runner-up another seed of the same window, as
11:30's 1.36) all locked by the carry; phase 1's seed is on the seed watch. All three right.

Tests on v292: test_v292_hw_poison, test_v292_fbp1_floor (new); test_v290_hw_cph, test_v291_hw_fp10, test_hw_cc_model, test_hw_hp, test_hw_nb_route,
test_hw_steps, test_hw_t1, test_hw_carry, test_v121, test_v205, test_v256_hw, test_v279_jr_fbp1, test_v280_fb_t4, test_v185b, test_v175, test_v185,
test_v132, test_v282_fbp1_phase, test_v284_coin_phase, test_v287_fbp1_qalt (B's check as above): ok (test_v185's 150 ms check and test_hw_carry are
timing-sensitive: run alone; test_v291_hw_fp10's version check is now v291+). test_fb14_plan fails as on v291 (T3 / T4
claimed 0.816 / 0.783 vs model 1 / 0.966); test_fb14_page / test_fb2_page need a served build and manifest (not run).

## v293: Final Bowser phase 2 T1-T4 (console 12-13 15:27 on v290, the seed watch): the turns are exact; the aura split and the coin reads' clock were off

v292's open item: T4's lock 0fe2d5ed was right, T1-T3 were three missed Fire Breaths, yet the T4 states that fit the coin assumed other
attacks and the fire ones fit badly (doubt 0.92-1, `fb14AllOut` h 2602, no T4 plan). `test_v293_fb14_aura.js` (fixture
`console_1213_1527_fb14.json.gz`, built by `tools/fixture_1527_fb14.py`: the T1 / T2 / T4 captures, the replay's events, the watch's reads).

### The watch (video 490-600 s, log 542.6-652.6 s)

`tools/seed_ocr.py` on the 260x28 crop at 871,691 (box 55,0,208,28), calibration frames from 490 s read by eye: 0=4f5e46c3 400=2141d9ab
800=7c5fe290 1200=b639f964 1600=201083f2 2000=b6f4b749 2400=b6bea60c 2800=8468aa9c 3200=f440e238 3500=9eee8427, and v292's from 548 s
(+3480): 6384 of 6600 frames on one stream. A value held 2 video frames is one game frame; a 4-frame hold holds two (the capture dropped a
picture: the 20-frame aura pattern goes on), so frames were counted by the model, not the video.

### The model against the watch (`fb14_live.js` fbStep, page frames: T1's Charge M = 0)

From T1's lock seed 315809d9 on frame 13 every one of the watch's 5005 reads to video 585 s (T4's menu) is on the model's stream, frame by
frame, with: the aura split 20001110202100201030 (by f mod 20) the whole fight, lightning phases 86 / 196, the first coin on 14, and

| Turn | Console (from the watch) | Page (live read) |
|---|---|---|
| T1 Cloud Nine confirm | P 123 (puffs 323-332) | bar 126 (box 124) |
| T1 skip A | AI on 420 (A 403) | 404.29 |
| T2 Charge | M 639 | 640, clock fix 639 |
| T2 Do Nothing | AI on 1058 (P + 13: P 1045) | 1042.39 |
| T3 Jelly | M 1283 (sparkles 1401) | 1282 |
| T3 Do Nothing | AI on 1579 (P 1566) | 1564.88 |
| T4 Charge | M 1803 | 1802, clock fix 1803 |

T1-T3 come out Fire Breath and missed (tests 21 / 7 / 43). **The turn model holds: count and frame of every draw** (a missed Fire Breath:
rand_int(80), rand_int(60) on the AI, the test on AI + 55, nothing more to the next menu; Cloud Nine's puffs on P + 200 .. 209; the Jelly's 30
on M + 118; the Charges' rays and respawns). Several confirm frames give the same T4 state (T2's AI on 1051 / 1053 / 1058, T3's on 1579 /
1580: fire, missed, the same coin after), so the Do Nothing shifts were not the problem either.

### What drifted

1. **The aura split.** T1's rays left it open (as in v140 / v258): its two best fits (p 295 / 702, q 1 / 2) listed the true split among
   their 600 `fb1alts`, 49th / 141st by score (6-10 under the fit's best split), but `fbAuraVariants` (binomial prior x score: the true
   split has a residue with 3 stars, 0.036) put it 180th-194th, so none of the FB14_AV (48) kept had it. No T1 state had it, so the later
   joints never had it as a candidate either (from the carried patterns and one / two moves of 4 of them; given it, T2's joint ranks it
   3rd, 3 under the best of 9503). Every T2-T4 state ran one draw off in two residues; the coin then favoured whatever made up for that,
   including other attacks than the Fire Breaths.
2. **The coin reads' clock.** On T1's clock every coin read came 1.8-2.4 frames before the true coin draw (taps 107.9 / 420.1 / 564.1 for
   draws 110 / 422 / 566, spin starts 11.8 / 468.2 / 563.6 for 14 / 470 / 566); T2's clock fix took a frame of it (1020.8 for 1022). The
   tap window started at -2 and a spin start counted on the grid within 1.5 (1 at the lock): even the true lineage lost a shine and paid an
   unexplained tap at 110, and was cut at the locks (`cphPhaseKeep`). The confirms read early by about as much (table). The trigger's
   phase fit (-1.3: the anchor a frame later) went the wrong way here; without it the replay also kept the true state to T4 (not
   changed: one log).

### The fix

- `fb14Lock` (the first lock only): the FB14_AVS_FITS (4) best fits' FB14_AVS (160) best splits by score that the prior cut are added,
  each at the weight of the prior's FB14_AVS_REF-th (48th) combo, past the FB14_COMBOS cut (15:27: +604 combos, 3582 -> 5394 fits, the
  build ~200 ms). The coin picks among them. `window.__fb14NoAvs`: v292.
- A Final Bowser phase 2 coin read may come FB14_EARLY (2.5) frames before the draw: taps from -3 (was -2), the spin starts 2.5 on the
  grid (`cphShineGridLog` / `cphPhaseKeep` take an `early`; their defaults, Phase 1's and High Caps', are unchanged). The late side as
  before. `window.__fb14Early92`: v292.
- Both are needed (each alone: no true state at T4, doubt 0.99-1). Tried and left out (no gain here): the earlier Charges' fit splits as
  joint candidates, a carried state on a joint split passing the ends check, rebuilding T1's fits on the joint's patterns at T2 (0.9-3 s).

### The replay (the page's own tracker fed the log: the three captures, the confirms as fb14Input with the live shifts, shines, bar
hides, spin starts, attacks / misses, `fb14ChgCands` at T2 / T4's triggers)

v292 reproduces the live run (T2 / T4 carried, 4152 / 4448 matched; T4 doubt 1, no plan). v293: the true state (`fb14IsTrueS` on the model's
seeds) is in the states from T1's menu to T4's; plans checked frame by frame on it (`fb14Plan(cAt)` at the horizon): T2 1064 (1063-1065)
and 1079 (1078-1081), T3 1524 (1523-1525) and 1577 (1575-1579), T4 at h 2604 2652 (2650-2653, the wave and a miss on every frame; p 0.53-0.60,
doubt 0). v292's T3 windows had frames that do not work on it (1563, 1581).

### test_fb14_plan (fails since v291, not this)

Its T4 check compares the page's claim with presses 25 / 50 / 25 on -1 / 0 / +1; every T4 plan it gets has pp 1 (the perfect press) on 2-6
frame windows, and the claim is the page's own press spread (wider) over them (0.53-0.98): 0.78-0.82 claimed against the test's 0.97-1. Not
the model and not v293 (the same numbers on v292). Left as it is.

Tests on v293: test_v293_fb14_aura (new, ~1 min); test_v280_fb_t4, test_fb14_ai / chain / model / v86 / v87 / v92 / v100-v105, test_v287_fbp1_qalt,
test_v292_fbp1_floor, test_v292_hw_poison: ok. test_fb14_plan as above; test_fb14_page / test_fb14_live need a served build (not run). All
96 tests that touch fb14, 4 at a time: 75 ok; test_v185 and test_v273_ub failed and pass alone (timing); 19 fail the same on v292
(test_console_1112 / v94 / v96, test_lock_badge, test_v109, test_v123, test_v156, test_v157, test_v192, test_v240, test_v247_t4,
test_v260 / 263 / 264 / 265 / 266 / 267 / 268 / 271_ub: older checks, not this change).

## v294: nothing moves the page (the runner, live: "this red line is moving the page around. nothing should move the page.")

The red line was the strip's state line under the Hit Line (`#strip-state`, e.g. the Duplighosts "No Charge lock – play it blind: Do
Nothing whenever you like (3+ copies about 47%, all 4 about 13%). Example frames."): `hidden` when empty and wrapping to two lines, so
the legend, the strip note, the Press check and every panel below jumped about 53 px each time it came, went or wrapped. The rule now:
a line that comes and goes or changes length keeps a fixed, always reserved box (shown or blanked with `visibility`, never `display`),
or sits in the fixed #banners stack (v278).

- `#strip-state`: two lines' room always (clamped, the whole line in its tooltip), blank when there is nothing to say.
- `#legend4` (the top-band key): kept in the legend with `visibility`, a fixed width (its texts differ in width).
- `#stripnote`: three lines' room. `#press-row` (the Press check): 150 px always, shown from the start; a longer check scrolls inside.
- The shaking-line rows in the route list (`.shkrow`, red / orange / green): two lines high whatever they say (clamped, tooltip).
- `#fbnb-turn` (the Final Bowser turn line above the route): its room is kept while the Normal Boots Goombario route is the one in use
  (a Settings choice), blank before Final Bowser; it no longer pushes the route list down when it comes or re-syncs.
- `#headline` / `#detail`: two / three lines' room (most changes stay inside it; the status panel is under the Hit Line).
Already fixed boxes: the countdown (`.count[hidden]`), the banners (`#banners`: capture, coin, late frames).
High Caps v33 (high_caps/README.md): its boots warning is a banner in #banners; the first hit's plan line keeps its room.

Tests on v294: test_v294_layout (new: at 1280x720 and 1440x900 each line toggled, every panel / legend / note / route row keeps its box).

## v295: the shaking lines on console 12-14 14:42 on v293 (the seed watch on screen): phase 1's printing-frame misread, the Duplighost line never watched again, the badge after a confirm

`test_v295_shake_1214.js`, fixture `fixtures/shake_console_1214.json.gz` (the clip's line pictures sampled as `shkBox` does, phase 1's bubble ink, the seed watch
0x800743F0 read off the video, the run's shake events). The page clock is the video's time + 367.7 s (the page shows its clock in the clip's corner).

| Line | Live | Cause |
|---|---|---|
| Duplighosts | `shakeNoRead` "the read gave no states", st `confirmed` | the line (video 3.0-3.2 s, page 371 s, 5 s after Erase log) was never looked at. The route stayed on the Duplighosts' T1 from the attempt before, whose read had been confirmed at its T1 Charge, and `shkFrame` returned on "this line's T1 Charge is done". Offline it reads to one seed, 95e11cda (gaps 9, 13, 2, 1), every read frame's block ending on the watch; their T1 lock d71a305d is 743 steps on (10:08: 743). |
| Jr. Troopa | read, `shakeConfirm` f233a03d (carried) | it worked, and the page showed it: the clip's corner has READING LINE (434.8-437.6 s), LINE READ "waiting for the Charge" (441.7-445.7), READING SEED (448.1), then LOCKED "seed confidence 98%" (449.2). The LOCKED badge looked the same as a lock off the Charge alone, and the route's line rows were not in the captured part of the page. |
| Phase 1 | `shakeSearch` 0 hits, "no seed fits the frames read" | a glyph misread on the printing frame. The watch shows glyph 9's x never moved over the 6 frames; the printing frame (12 glyphs) measured it -1 x. `bits()` made the axis absolute, so all five complete frames' bits for it were wrong (the anchor's too) and the kernel found nothing. Not the labels (0-5, all right), the pairing, the print model or a frame drop. With the axis right: one seed 46fd26b1, gaps 8, 12, 13, 4, 4, each read frame's block ending on the watch (25d1ea39 d3635f1b cc5e6a59 9ff9e2a4 26f46e02 d8b1c7f0); phase 1's T1 lock e5c9af05 is 668 steps on (669 / 669 / 668 / 671 before). The ink (advances 4, 12, 125 live; 3, 12, 124 off the clip) and the B-held carry are fine: 623-629 steps, the lock in the window 20 / 48 / 150 frames after the menu. |

**Changes.**
- `shared/shake_core.js` `plan` (`partFix`): a partial frame's shift (printing / closing: fewer glyphs measured than the most any frame has) outside
  the range that 3+ different complete pictures measured on that axis is that frame's misread: dropped (that frame's one axis; `P.part`, logged in
  `shakeFrames` `part`). A truly constant axis loses nothing; an axis the complete frames happen to agree on loses only the partial frame's bit. A
  picture of one game frame shown twice counts once (test_v276 2c). `opt.noPart` gives the v293 reader.
- `shake_live.js`: a judged read (confirmed / fallback) holds the watcher only `SHK_REARM` (5 s) after its Charge; the same line after that is a new
  attempt of the fight and is read (`shakeRearm`). A new visit of the fight's T1 clears a judged read too. `shakeNoRead` says "the line's last read
  was used at an earlier Charge; the line was not seen again" in that case (it said "the read gave no states").
- The lock badge: for 30 s after a `shakeConfirm` its small text reads "shaking line ✓ · seed confidence …" (`shkLockNote`).

Tests on v295: test_v295_shake_1214 (new: 1a the v293 reader 0 hits, v295 one seed on the watch; 1b the carry; 1c the Duplighost line; 1d the log;
2a the line again after a confirm a minute ago read, 1 s after not, a new visit clears it; 2b phase 1 through the page; 2c the badge).

## v297: the v293 layout again, and still nothing moves the page (the runner, after v294: "it's probably better to have it communicate that somewhere else, the layout before was better")

v294 kept every changing line a reserved box (the strip state 2 lines, the strip note 3, the Press check 150 px, the shaking-line rows
2, the Final Bowser turn line 4, the headline 2 / the detail 3): the Hit Line panel was 179 px taller than v293's when idle and the
status 55 px. v297 puts each line where it takes no layout room, or keeps v293's one line with an ellipsis and its tooltip:
- the strip's state line (`#strip-state`): a one-line overlay inside the strip's own box, along its bottom edge under the time labels
  (plan / live / wait lines), the whole line in its tooltip. A warning (`stale`: No Charge lock – play it blind…, Seed lost, Beeps
  stopped, Lock doubtful, Seed changed) is an amber banner in the fixed stack bottom-left (`#strip-banner` in #banners) instead; the
  strip's centre overlay ("No lock – play it blind") as before. `#strip-state` keeps the text (tests, tooltip).
- the strip note: v293's two lines, clamped (tooltip). The legend's top-band key keeps its width (v294; no height).
- the Press check (`#press-row`): one fixed 32 px line - the last press's coloured chip, the Window / Result rows and the advice, an
  ellipsis; the whole check in its tooltip, and Details ▾ opens v293's table and advice in a panel over the page (`#press-pop`,
  absolute; click outside or Escape closes it). The text is the same as before (tests read `#press-msg`).
- the status: the headline one line (tooltip); WAIT keeps its red bar in that line; HOLD (1.9em, blinking) is drawn taller up over
  the phase chips (`#headline.hold`: negative margin, same box). The detail two lines across the panel (no 62ch), clamped (tooltip).
- the shaking-line rows (`.shkrow`): one line, ellipsis, the whole line in the tooltip (v294's title).
- the Final Bowser turn line (`#fbnb-turn`, NB Goombario route): beside the route's title ("Endgame route  Now: Phase 1 T2: …"), one
  line, the full "Final Bowser now: … Re-synced: …" in its tooltip; no room kept before Final Bowser.
- High Caps v34 (high_caps/README.md): the first hit's plan line is one line.
Idle heights (1280x720 and 1440x900): Hit Line 399 px (v293 407, v294/v295 586), status 201 (v293 201, v295 256), the route column
the same; High Caps' Hit Line 595 (v293 build 603, v295 783).
Tests on v297: test_v294_layout (extended: the toggles above plus the headline / detail / HOLD, Details over the page, the rows one
line, and each idle panel within 10 px of a v293 build, V293_OUT = a build of 9be1318). test_v295_shake_1214, test_v292_fbp1_floor,
test_v292_hw_poison, test_v293_fb14_aura, test_high_caps_hc32 / hc31, test_setup_check, test_v107 / 111 / 112 / 121 / 237,
test_beeps_stop, test_v262_nbg, test_v283 / v286 shake, test_lock_badge, test_early_press, test_fb14_v102: ok. test_v109 (6. fb0709
T6), test_zw_wait (1badb002), test_calibrate (the menu click), test_strip_geometry (frame jumps, timing): fail the same on v295.

## v298: Final Bowser phase 1 - the T2 Power Bounce rows made ahead (console 12-14: the bounce plan came 4.5 s after the target screen)

`test_v298_fbp1_precompute.js`, fixture `fixtures/console_1214_fbp1.json.gz` (the fbp1 Charge capture, the log's coin spin starts / shines / bar, the
run's settings, the seed watch's seeds; log time = video + 367.7 s). Only `charge_live/fbp1_live.js` changes; the model and the plan's rule are v297's.

**Live (v294).** The Charge locked at 796.8 s (the shaking line's read had failed: ~5900 states, 40000 after the Spiny Flip split, 80000 after
the guard split); the target screen opened at 804.3 s, the plan's first try was at 805.6 s. The tick never weighed: each tick stepped 80000 states
toward a horizon that moved on before the last state was there, so nothing was pruned and the first try advanced and weighed all 80000 on the page's
thread (longTask 1.1 s). The workers' rows took 1.0 s, then a second job (0.6 s) started 3.4 s ahead (1.5 s lead + 1.9 s compute allowance): nothing
before frame 597 could beep. The plan: 605 (p 0.70) at 808.8 s, pressed 811.2 s. A 487-496 window (4+ at 0.84-0.87) went by.

**Changes.**
- `fbp1Pump` (each picture, from `fbp1Frame`): a sweep advances every state to one horizon over as many pictures as it takes (`FBP1_PF_MS` a
  picture, 3x on the `FBP1_TICK` tick; `fbp1Advance` with a budget now ends once every state was seen at the horizon, `FBP1.pfOk`), then weighs
  them in parts (`fbp1WeighCtx` / `fbp1WeighOne` / `fbp1WeighEnd`; `fbp1Weigh` is the three in one call), then ends the weigh, then prunes (as
  v279), each step its own slice. The result is `FBP1.lastWt`. More than `FBP1_LAG` (20) frames behind the pictures: `FBP1_PF_LAG_MS` (10 ms) a
  picture and the same in `setTimeout` slices between pictures (`fbp1Bg`) until it is back. `window.__fbp1OldTick` gives v295's tick.
- `fbp1Pre` (after each weigh, on the Spiny Flip / Power Bounce steps, doubt under FBP1_GIVEUP, no plan yet): the heaviest 1.25 x FBP1_PLANS
  states that are past the guard split and have no row go to the workers, `FBP1_PRE_CHUNK` (300) a job, for frames horizon + `FBP1_PRE_AHEAD`
  (45) .. + `FBP1_PRE_SPAN` (360) (a new span when the horizon gets within 105 frames of its end). The rows are `fbp1Row` in the workers, kept
  on the state as `S._pp` (the plan's own job keeps `S._pb`); when the coin moves the weights the rows stay, and only states new to the heaviest
  are sent. A job made ahead does not touch `FBP1W.lead`, and calls `makePlan` only when a plan try waits on the target screen.
- `fbp1Plan` (no screen frame): the weights are the pump's last weigh when it is at most `FBP1_WT_LAG` (15) frames behind and no shine came
  since; a list of `FBP1_SYNC_N` (6000) states or fewer is advanced and weighed there as before; otherwise the pump runs `FBP1_PLAN_MS` (30 ms)
  and the page says "catching up with the coin". When the rows made ahead cover the plan's window and 90% of its states' weight, it plans on them
  from the clock's frame + the lead (no compute allowance; logged once as `fbP1PreUse`); a few missing states (up to 4 jobs) are sent ahead
  and waited for; otherwise v185's job. `window.__fbp1NoPre` turns the rows made ahead off.
- CPU: the plan's heaviest states by a quickselect (`fbp1TopN`, the same states and order as the full sort), the prune by a mark instead of a Set,
  the press spread made once a plan instead of 1500 x W times (~30-50 ms of each plan).

**12-14 replayed** (real time from the Spiny Flip, `fbp1Frame` every 16 ms, autoPlan from the first try's 805.6 s; this machine, with other
tests running): the rows made ahead start at 799.6-800.6 s (frame ~220, after the guard split), ~6000 states' rows by the screen in ~25 jobs
(workers 2.4-2.9 s in all, 40-60 ms of the page's thread to send them); the plan **493 (p5 0.81, pp5 0.84, window 492-493)** made 805.65 s,
50 ms after the first try, pressed 807.48 s: **3.7 s before live's press** (605 at 0.70). Main thread: no task over 50 ms (CPU throttled 2x:
one of 89 ms, the plan's); v295 replayed the same way: 617-647 ms, then 130-210 ms tasks, plan 534-557 at 807.2 s. Of the seed watch's states
with a row 77% give 4+ on 493.

**The later look (`fbp1Later`, follow-up).** With the first try at the screen's 804.3 s the rows were ready at once and the plan took 444 at
p5 0.65, the best frame of the next `zwwin` second, below the 0.70 that live beeped with the rows late. Rows ready sooner must not buy a worse
frame: a plan made from the rows made ahead looks `FBP1_KEY_S` (3 s) past its second, as the key levers do (zwChoose's keyLater, v210's
Normal Boots look). When the base pick is more than `FBP1_KEY_TOL` (0.03) under the likeliest frame in reach (press spread, 4+ windows only),
the beep goes on the earliest frame within 0.03 of it (logged `keyLater` prof fbp1; its window as ppPick's: within PP_TOL of the best 4+
share). The plan's rows reach that far, so the coverage check is over the longer span; the strip shows the base second or up to the frame.
`window.__fbp1NoLater` turns it off. Replayed: first try 804.3 s -> 493 (p5 0.77-0.79) made 804.4-804.6 s; 805.0 s -> 494 (0.79); 805.6 s ->
493 (0.81). Each pressed 807.48-807.51 s.

Tests on v298: test_v298_fbp1_precompute (new: 1 the plan within 0.6 s of the first try from the rows made ahead, before 520 at p5 >= 0.70, 3 s
before live; 2 no task over 150 ms against v295's 300+; 3 the rows are fbp1Row's; 4 the seed watch's states; 5 `__fbp1NoPre`: v185's job plans;
6 the first try at 804.3 / 805.0 / 805.6 s: 487-500 or p5 >= 0.80, never under 0.70).
Also on v298: test_v279_jr_fbp1 (its source check now reads `const tot0 = FBP1.wGone || 0` in fbp1WeighCtx), test_v282_fbp1_phase, test_v287_fbp1_qalt,
test_v292_fbp1_floor, test_v185, test_v185b, test_v132, test_v175, test_v284_coin_phase: all ok.

## v302: Glitchless - the Putrid Piranha miniboss (JP, Ch.5, jan_15): the laugh read, the carry, Mario's entry, the menu coin, the Spook beep

The Category menu's **Glitchless** option now runs its own capture path and route column; Any% (No ACE) is unchanged (see "Any% untouched").
The JP version only (the English laugh is other text: not read).

**The route column** (`#gl-side`, `charge_live/gl_live.js`): two steps, each with a status row (the v283 rows' look, one line, the whole text in
the panel): 1. **Putrid Piranha laugh (jan_15)** *"Gyahohohoho!"* (watching / reading / searching / read ✓ (seed) / not read); 2. **Putrid
Piranhas: T1 Z → Bow, Spook** (waiting / entry: class, states / the plan line **"A at +X s: all 4 ~p%, 3 plants ~p%"**). Clicking the laugh row
watches for it again. The panel (`#gl-panel`): its own lock badge (orange READING LINE / LINE READ, amber NARROWING, green LOCKED at one
trajectory 90%+), the plan line, the status lines, the Aim select (3 plants 90 / 80 / 70 %+, `tot-gl-aim`) and the result buttons (All 4 fled /
3 plants fled / Failed: logged `glResult` with the plan and the top state's rolls). Fixed heights: nothing moves the page (v294 / v297); the camera
panel and Settings show as in Any%.

**The model** (`charge_live/gl_putrid.js`, pure, node + page; the research's carry15.py / spookmodel.py, exact on all their logs and on 15
new runs). Frame 0 is the *clean* frame, the first with all 9 glyphs of "ギャホホホホォーッ" (MSG_CH5_00BB): with B held from before the box it is the
box's first frame; with B pressed as the box opens it is the frame after the one-glyph frame. From it on both cases draw the same: shake glyphs
9, 9, 9, 8, 7, 6 (frames 3-5 skip glyphs 0-2), the box closed on frame 6; a frame is [3 chomp RandInt(5) on 9 + 15 i while <= A + 2, 0-3 of them
on the kill frame A + 2] [coin] [step] [shake]; the battle load G = M - 48 - k: k single-step frames (1-3), two double-step frames, Mario's entry
roll on E = M - 43 (step, roll, step), the menu M. The Spook: the four rand_int(99) < q on A + 159 + 5 i (actor order), the two
EFFECT_ENERGY_IN_OUT on A + 144, coin + step otherwise.

**1. The laugh read.** The line's layout `shake_map/layouts/readputH.json` (a held render: the box left open, 52 frames, 936 bits, 0 wrong) is
the fourth line in `shake_data.js` (`lines.put`, with the template frame's own bits `tb`). With B held the line is up 3 pictures: frame 0 clean,
frames 1-2 fading (frame 1's glyph 0 already clipped; frame 3 is gone). Three frames do not move every axis, so v275's relative bits give 8-14
anchor bits and the kernel's hit cap loses the seed. New: **absolute bits off the template** (`GLP.absBits`): each glyph's best offset against
its template patch (`SHK.presence`, +-6 px) plus 3 x the template's bit is 3 x bit + the frame's common offset, two clusters 3 px apart. 18
anchor bits on frame 0 (~16 k hits of 2^32), every hit followed with gaps 1..2 (the step, the coin) and 1 misread bit allowed a frame. The glyph
lists are the model's, not the visibility's (the clipped glyph 0 still draws on frames 1-2). The search runs on the workers (`SHKSEARCH`, ~5-10 s);
Mario's entry is read meanwhile.

**2. Mario's entry: `shared/entry_anim.js` (shared, for every fight).** `EntryAnim.make(cfg)`, `frame(t, gray)`, `result(rate)` -> `{ cls:
run | hop | trip, conf, score, tE }`; `EntryAnim.rollRange(cls)` ([51, 99] / [21, 50] / [0, 20]), `rollOk(cls, v)`, `classOf(v)`. A fight's
config (region in game px, sample size, the references, the fade's crossing) lives in `shared/entry_anim_data.js`, built by
`shared/entry_anim/build_refs.py` from one emulator render of each class (jan15: region 16,96 128x144, 24x27 samples, E + 6 .. E + 36). The
battle's fade-in starts on E: a dark stretch, a linear rise to a plateau; its 50 % crossing gives E's time (per class `halfBy`, measured through
the page's own sampling: `HALF=` in the tool), so **M = E + 43 to +-0.35 frame**. The class: the mean NCC of each class's frames against the
pictures at tE + o (best of -1 / 0 / +1). Another agent wires it into the Any% / High Caps fights; it has no page globals.

**3. The carry** (`GLP.seedsOf` / `GLP.carryAll`): per seed read, the seed after the last read block and the coin's tick (a coin seen in a gap
fixes it from its own roll; else every tick the gaps allow), x M (+-3 about the fade's estimate, weight a Gaussian of sd 0.6 frame, at least
0.03) x k 1-3 x the kill frame's 0-3 chomps -> ~3900 carries, 250-380 states (seed, next coin, M); a state whose entry roll is off the class:
x max(0.005, 1 - conf). States under 2 % of the heaviest are left out (`glKeep`: 99.9 %+ of the weight kept). Each state's coin draws from G on
are kept (`cd`).

**4. The menu coin** (`GLP.weigh`, from the v284 coin spin-phase read `CPH.ev`, not a copy): every spin start the phase read from M - 60 on,
at its picture + 5.2 frames (`GL_CPH_LAT`), against each state's draws (G on, then coin + step a frame): a start that drew with no draw of the
state within 1.5 frames, a start that did not draw with one, or a draw of the state between the first and last start read with no start near
it: x max(0.1, 1 - c) each. The same game state labelled with two menu frames is one *trajectory* (`key`: walked to the latest M).

**5. The plan** (`GLP.outcomes` / `chances` / `spookPlan`). Once the states are in: each state's max roll of the 3 plants / of all 4 for every
A from its menu + 90 frames (the menus: Z, the ability list, Spook, the target) to + 1800 (60 s), sliced 10 ms at a time (~0.5-1.5 s for
50-120 states). q weights: 1 on 50-60 %, down to 0.2 at 40 and at 78 (the runner: "I can hit 50-60%, the max is 78%"); P = the weighted share
of states whose max roll < q, then the press spread (`psPD()`, the runner's learned spread). The beep: the earliest frame (from the lead / menu
allowance, `earliestFrame`) whose 3-plants chance reaches the Aim (0.9); then, as Any%'s keyLater, up to 3 s on, a frame whose all-4 chance is
0.1 better (the likeliest; ties to the one more states pass at q 45). No frame reaches the Aim in 60 s: the best 3-plants frame (then all 4),
said so on the plan line. Beeped with `playBeeps` on `pressTime(t0, rate, A)`, t0 = the clean picture's time - the video lag - 1 frame (the
picture shows the frame before: grab k = frame k - 1), so the beep offset and the video lag act as in Any%. Every new coin start replans until
1.5 s before the press; a series that has begun is kept (v106).

**Logs** (category `glitchless` on every event, and the log's top-level `category`): `glOn`, `glSeen`, `glReject`, `glFrames` (chain, bits,
pictures), `glSearch` (hits, seeds, gaps, ms), `glEntry` (class, conf, scores, E, M), `glCands`, `glKeep`, `glTable`, `glCoin`, `glPlan` (A,
from the menu, p3 / p4 / r3, aimed, wait, states, top trajectory, coin starts), `glBeep`, `glPressed`, `glResult`, `glAim`, `glRoute`, `glFallback`.

**Any% untouched.** `catOther()` stays true for Glitchless; `GL_ON` (set with the category; never on High Caps) makes `onFrame0` hand the
picture to `glFrame` right after the coin detector (the coin's spin phase keeps reading) and return; `addShine`, `coinBack` and `hudWatch`
return at once in Glitchless. In Any% the only new work a picture is the `GL_ON` test. The camera may run in Glitchless (`cam-start`, the
auto start, the category change).

**End to end (emulator, `test_v302_glitchless_putrid.js`).** Renders on the JP ROM (debug core, glide64 on Xvfb, Bow as partner:
`jan15_p9.st`), B held from before the box, the walk with 0 / 7 / 15 frames' pause (menus 283 / 289 / 298), 15 seeds; the page fed the full
pictures through its raster map (laugh, the walk's end, the battle to E + 45), then the menu coin's spin starts as the coin read gives them
(from M - 10, 4 s; the emulator's coin pictures do not match the console-trained coin templates, so the events come from the run's own coin
draws), then a second run of each seed pressing the final A on the page's planned frame with mash period 3 (a final meter of 52-53 %):

| | result |
|---|---|
| laugh read | 15 / 15 one seed, the true one (3 pictures: 9, 8, 8 glyphs; 18 anchor bits) |
| entry class | 15 / 15 (6 run, 5 hop, 4 trip; conf 0.99+), M to +-0.35 frame |
| carry | the true menu state among the states 15 / 15 |
| menu coin, 4 s | the true trajectory on top 13 / 15; top trajectory 45-86 % (never one at 90 %: the +-1-frame twins of the same stream and seeds with the same coin grid stay; the coin's 1.5-frame tolerance cannot split a frame) |
| plan | A 7-58 s after the menu (median ~29 s); 3 plants ~85-94 %, all 4 ~3-90 % |
| emulator press on the planned A | **15 / 15 the 3 plants or better: 6 all 4, 9 the 3 plants**, 0 fails (the plans' all-4 chances add to 7.5); the model's four rolls = the emulator's 15 / 15 |

Tools: `charge_live/tools/gl_render.py` (the renders; HOLD=N the layout's held render, SPOOKA / MP the second run, PAUSE the walk), `gl_e2e_page.js`
(the page run over a render's pictures), `gl_fixture.py` (the fixtures). The mash periods measured there (the outcomes bracket q): 2 -> 75-84, 3 -> 52-53, 4 -> 36-44.

`test_v302_glitchless_putrid.js` (fixtures `fixtures/gl_putrid_{11223344,13572468,a5a5a5a5,0badf00d}.json.gz`, `charge_live/tools/gl_fixture.py`):
1a-1f per fixture (the read, the entry and M, the carry, the coin, spookPlan's frame works for the true state at q 55, the second run's rolls and
outcome = the model's), 1g spookPlan; 2a-2i the page (the read, entry, plan line and beeps through `glFrame`; the route rows; the log's category;
the panel's height; the laugh row click; Any% (No ACE) leaves it off; the category switch).

**Not checked on console yet.**
1. The laugh's template is a glide64 render (as v275's); console text sits at 3.031 x. The fade after frame 0 on console (frames 1-2 read on the
   emulator at template scores 0.80 / 0.57). `glFrames` logs every picture's score and glyph count.
2. The fade's crossing (`halfBy`) was measured through the page's sampling of emulator pictures; the console's capture (levels, blur, 60 fps
   pictures of a 30 fps game) may move it a fraction of a frame. `glEntry` logs E and M; check M against the menu on the clip.
3. The coin's spin-start events' offset from the laugh's clock (`GL_CPH_LAT` 5.2 frames, the v284 convention) and the coin read itself in
   this room's battle (fed synthetically here). A wrong offset of a frame or more would weigh the true state down (x 0.1 a start, never to 0).
4. The beep's time base (the clean picture - the video lag - 1 frame) with the runner's beep offset; MENU_MIN (90 frames from the menu to the
   earliest Spook A) and the runner's real path; the q weights (50-60 %).
5. The plans wait long (median ~29 s here) for 90 % on the 3 plants; the Aim select trades odds for time. The result is marked by hand.

## v303: Mario's battle-entry roll on Final Bowser phase 1's shaking-line carry

Every battle starts with Mario's entry roll, RandInt(100) in EVS_MarioEnterStage: **> 50 he runs in, 21-50 he hops in, <= 20 he runs in
and trips** (runs 20 frames, trips with a camera shake, gets up, dusts himself off). The hop leaves him +5.56 world units (~17 capture px)
right of home until his first move; that is the "jump-in" of v118 section 3 (corrected there). The roll changes no later draw, and on
phase 1 the menu comes 43 frames after it.

**The slot.** On phase 1 it is the first draw of the frame 43 before the menu, [roll, bolt, bolt, step] (the fb1 spec's `evt_RandInt` on
TM - 43, what `carry_fb1.py` called "Bowser's RandInt(100)"). The four debug-core carries (`/tmp/claude-0/pm/sm/fb_r*.json`) draw exactly
that, and `carryFb1` from frame M - 45 lands on each logged menu seed with each logged roll (13, 62, 94, 4). Console 12-13 09:48: roll 12,
Mario tripped. `SHKC.carryFb1` now returns the roll as r[3], and every phase 1 carried state keeps it (`roll`; the dedupe keeps states with
different rolls apart; `shakeCands` logs the rolls by class).

**The read** (`shared/entry_anim.js`, `EntryAnim.FIGHTS.fbp1`). The fbp1 references come from the console clips, not renders: 8 JP
phase 1 entries found by their arena (09:21, 09:34, 11:30, 15:17 run; 09:33, 09:48 trip; 10:08, 14:42 hop), sampled as the page samples
them (`shared/entry_anim/clip_samp.py`: game px 0,24,144,168 at 24x28) and built by `shared/entry_anim/build_clip_refs.js` (each clip
aligned on its own fade as the page aligns it, E = t50 - 9.38 frames, measured from the menus 43 frames after the roll; a class's
reference is its clips' mean, E + 0..36). Phase 1's fade pauses for 2 frames half way when Mario trips, so the config asks for a
12-picture plateau (`plateau`, new; jan15 keeps 4), and a buffer that starts in the dark now counts its dark stretch forward too.
All 8 read right at 97-98 %, 8 / 8 leave-one-out, and the US 10:22 clip (Bombette, a hop) reads hop at 84 %. The trip is read from the
get-up and dust-off, the hop from the arc and where he lands; run is its own reference. Mario's shift at the T1 Charge (`CHG.info.mario`,
v118) is the second hop cue: 17.1 px on the 10:08 and 14:42 phase 1 T1 locks (hops), 0.3 px on 09:48's (the trip).

**The page** (`shake_live.js`). After phase 1's line is read and its text has ended (the third advance A3), the region is sampled on
every picture from A3 + 30 to A3 + 260 frames (nothing outside that window: the watching cost per Any% picture is unchanged, ~0.09 ms
a `shkFrame` call on v302 and v303), until the read: `entryRead` { cls, conf, score, E }. At the T1 Charge, `shkChargeWin` weighs the
carried states (`SHKC.entryWeigh`): a state whose roll's class the read says against x max(0.02, 1 - conf), one the T1 shift says against
(hop: 10-24 px, not hop: within 5 px, NCC 0.6+) x 0.1; kept: weight >= 0.25 x the heaviest, so the set is never empty and two cues that
disagree keep both classes (`entryPrune`). The kept states' window is searched first, the others' next (`entryWindow`, `SKW.rest` in
`chgSolve`), then the searches as before. With no line read nothing runs; with no fade read and no shift, nothing is weighed.

**Replays** (the console reads of 12-13 09:48 / 10:08 and 12-14 14:42, carried as `shkFb1Carry`; the clip's read and the T1 lock's shift):

| run | entry (clip) | read | T1 shift | states | kept | rolls kept | T1 window (53 frames on) |
|---|---|---|---|---|---|---|---|
| 09:48 | trip | trip 98 % | 0.3 px | 99 | 26 | 12 | 420 -> 414 seeds first |
| 10:08 | hop | hop 98 % | 17.1 px | 188 | 40 | 25, 29, 39, 43 | 571 -> 418 |
| 14:42 | hop | hop 98 % | 17.1 px | 198 | 36 | 23, 33, 35, 50 | 572 -> 419 |

No state of the true class is weighed down. The states lie a few steps apart on one stream, so the window narrows mostly where a whole
input model (B held / the ink's) has no state of the read's class (10:08, 14:42: the ink model's 775-782 states). Phase 1's FBP1 states
(made at the T1 lock from the rays, after the menu) are not weighed: the roll is not on their part of the stream.

Tests: `test_v303_entry_roll.js` (fixture `fixtures/entry_roll_v303.json.gz`: the emulator carries' last 50 frames, the 9 clips' entry
samples, the T1 shifts, the Blooper emulator runs of High Caps v35); High Caps' side is `test_high_caps_hc35.js`.


## v304: three console runs on v303 (12-17 16:35 with the seed watch, 17:15, 17:16 Normal Boots Goombario): the Duplighost carry, the entry read's confidence, a flipping T2 beep, the Normal Boots phase 1 count

Logs fbd98edc (16:35, Ultra Boots, won; clip 16-35-19.mkv, page clock = video + 819.0 s, seed watch 0x800743F0 at 923,680,208,26 read with
`tools/seed_ocr.py`, calibration frames 12000=4f5f12b7 12002=d993bf34 30000=8cc92352 30002=4cd12add 40000=1a5e33ca 40002=bcb91cb3: 14934 of
49860 frames on the stream), 308a0900 (17:15, a Duplighost attempt) and 0a41db02 (17:16, Normal Boots Goombario, page clock = video + 169.8 s).
Every lock of 16:35 is on the watch's stream: Jr. d3ea6dd8 (49 steps before a read at 895.7 s), Hallway a3cc77b3 (exact, 1075.0), phase 1
ea68d397 (24 steps before 1243.1, the Charge's own frame), phase 2 T1 667e4336, T2 35611cc2, T4 ff6ea3ca, T6 07e56aae.

### The Duplighost carry never reached its T1 Charge (3 of 3 runs)

| run | line read | bar (frames after R) | T1 Charge maps | carry done | why |
|---|---|---|---|---|---|
| 16:35 | before the log erase (~803 s) | 1441.8 | 831.5 s | 850.9 s (23.4 s) | the read was from the attempt before; the line at 820 s (video 1.2 s) was never looked at |
| 17:15 | 106.7 s | 211.9 | 117.7 s | 122.2 s (8.5 s) | the carry: ~1.6 s of work, run as 12 ms slices with 200 ms rests while the Charge is busy |
| 17:16 | 172.5 s | 222.9 | 183.8 s | 186.9 s (7.0 s) | the same |

1. **A stale read blocked the line.** A Duplighost read waits in `carrying` for its battle's status bar, and `shkFrame` looked at no line in
   that state. On 16:35 the read came from the attempt before the log erase; the line played again 16 s later and was ignored, and the next
   bar (1442 frames after the old line) carried the wrong read with H 1257-1266 (1440-frame carries: 23 s). Now a Duplighost read still
   waiting for its bar keeps watching, and the line again supersedes it (`shakeRearm` was `carrying`); a bar more than SHK_BARMAX (900)
   frames after the line fails the read ("not this line's battle").
2. **The carry itself** (`SHKC.dupUnit`, the same states as carryDup's 151200 jobs, checked carry for carry): for one packing, seed, sparkle
   phase and next coin, the frames before the third hammer hit do not depend on H, and the hammer's 150 frames do not depend on M or the load,
   so each frame is stepped once for all the jobs that share it: 1.55 s -> 0.57 s (17:15's read, node), 6.9 s -> 0.8 s at 16:35's M 1462.
3. **The T1 Charge waits for it** (`shkDupWait`, SHK_DUPWAIT 2.5 s, `chgSolve` before the carried window): a carry still running then runs
   at full speed (the 200 ms rests were for the capture; the Charge's own search waits on it anyway), and `shakeCands` logs `rushMs`.
   On the page with 17:15's read: 0.6-0.9 s, 1005 states (live: 1005).

### Final Bowser phase 1: Mario's entry (16:35 trip, 17:16 run)

The video shows Mario trip at 16:35 (video 422.5 s, lying on the floor), so the read's class was right and the lock (ea68d397, on the watch)
came from the kept states. But the read was a near-tie between poor fits: run 0.75, hop 0.748, trip 0.769 (the console clips score their
own class 0.997-0.9995 and the others 0.93-0.95). v303's conf, 1 - exp(-77 x lead), made a 0.019 lead 78 % and cut 112 states to 20. 17:16:
0.734 / 0.692 / 0.724, 54 %.

- `EntryAnim.confOf`: the lead over the second class as a share of what the second lacks of a perfect fit, lead / (1 - second), conf = 1 -
  exp(-4 x that). The clips stay 97-98 % (0.94-1.0 of the gap), the US hop 55 %; 16:35 is 27 %, 17:16 13 %.
- `SHKC.entryWeigh`: a read under ENT.PRUNE (0.9) weighs the other classes down to KEEP at the least: it orders them, it never cuts by itself
  (the soft penalty stays; the T1 shift cue as before). 16:35 with Mario 0.3 px from home: the hops go, run and trip both stay.

The bounce after the plan (593, pressed 594.03) capped at 5 hits (6, 5, 4, 3, 2 on the video).

### Final Bowser T2 (16:35): 1365 -> 1475 -> "No edge" -> 1365

A refine 2.7 s before 1365's first beep moved the plan to 1475 (0.90 against 0.81 realistic, over FB14_KEEP_GAIN 0.06); a bolt read 0.8 s
later put every frame at 0.059 ("No edge", beeps cancelled) and the next plan, 1.8 s before the press, was 1365 again (3 frames, 1364-1366).
Pressed on 1366.79 (frame 1367, "works: false, +1.79"): Bowser's Fire Breath missed (`fb14Missed`), so the planned window was a frame narrow
or the read a frame late; T2's lock 35611cc2 is on the watch (22 steps before a read at 1502.5 s), the watch has no reads 1511.4-1516.8 s.
**Fix:** a frame whose beeps are scheduled and whose realistic chance is still FB14_KEEP_SOLID (0.75) or more gives way only to a gain of
FB14_KEEP_GAIN_SOLID (0.15) (`fb14Anchor`, `fb14ReplanKeptCurrent` solid); a frame that is now clearly bad (under the cut or under 0.75) moves
as before. The 0.059 "No edge" from one bolt read is left as it is (not resolved without a model replay). T3 (2.46 late, dEdge 0.04),
T6 (p 0.638, the best frame of the window) and T7 (718, 0.97) worked as planned.

### Between the fights (16:35)

The `chargeNotSeen` "no burst" / `coinPhaseLost` events between Jr. Troopa and the Hallway are the field: door and room loads, the Ultra
Shroom block, the partner swap (video 162-220 s). After the Hallway's Power Bounce (step 12, phase 1 armed) they are Mario's three Jump
turns that finished the Hallway (video 307-321 s) and the level-up: no Charge was due. Harmless.

### 17:16 Normal Boots Goombario

- **Jr. Troopa's box-A Close Calls** (`jrcc_gch`): there is no key-later for them (Goombario's box closes by itself; the plan is held inside
  the box). T2's plan after the read was a 1-frame window at 0.65 realistic (0.97 on a perfect press), T3's (k 5) a 1-frame window at 0.48
  (0.998 perfect, blind 0.30; `weakWindow`). The beeps were on those frames; `pNow` 0.25 is the pressed frame's own share (pressed 1.25
  frames early), not the plan's. Not changed.
- **Phase 1** (video 476-490 s: Mario's T1 Super Charge, Goombario, Bowser's Fire Breath): this route reads no phase 1 Charge by design
  (`shakeNoConsumer`; the 180 s `shakeFallback` follows from it). The runner had picked phase 1 T1 in the field before the fight
  (`fbnbPick` 1.1); the fight's own start (a break) was then taken for the phase change (phase 2 T1) and phase 1's T1 Super Charge for phase 2
  T2's (`fbnbPhase2`, step 15). **Fix:** Bowser's shaking line (it plays right before phase 1) puts the count before the fight
  (`fbnbLineSeen`): the break is the fight's start and the Charge stays phase 1's.
- **Steps 17 -> 18 -> 19 in 9 ms (812.98 s):** a late hide moved the route to T5 (`fbnbTurnLate`) and the same hide, read as a confirm,
  moved it to T6. The late hide now marks the step move (`FB2.nbgStepT`), so fb2Confirm's FB2_NBG_SAME_MS guard drops its own confirm. The
  other step changes (16 -> 14, 15 -> 14, 20 -> 18, 18 -> 19, 19 -> 20) were the runner's clicks (`userStep`).
- **Phase 2 T2 box A:** planned 223 at 0.45 (`longShot`, a 0-frame window, blind 0.35), pressed 221.06: no frame worked for most states.

Tests: `test_v304_dup_carry.js` (1: the tree against carryDup on 17:15's, 12-14's and 16:35's reads; 2: the confidence on the clips and the
live near-ties, entryWeigh; 3: the page - a waiting read superseded, the 1442-frame bar, the Charge waiting for the carry, the T2 keep,
the Normal Boots count and the late hide).


## v305: Glitchless on console - the Putrid Piranha laugh on the runner's clip 12-17 22:49 (JP, B held, the fp seed watch on screen)

The clip (32 s, 1280x720 at 60 fps, the OBS layout `chgMap` was fitted on) holds the laugh, the walk, the battle, the menu and the Spook.
The seed watch (0x800743F0, box 923,692,208,26, `tools/seed_ocr.py` with 8 calibration frames read by eye) reads 1893 of 1935 pictures
on one stream. v302's points 1-4 ("not checked on console yet"):

| | console | v302 as is | v305 |
|---|---|---|---|
| 1. the laugh | 3 frames up (pictures 260 / 262 / 264: 9, 9, 8 glyphs at 0.81 / 0.80 / 0.60, the box's fade as on the emulator; picture 266 is gone, 0.10) | 18 anchor bits, 16 k hits, **one seed 0b48a7c7**; each frame's block ends on the watch (b3a12fc5, 0bdd7700, e77df76f) | unchanged |
| 2. the menu's time (M) | the battle's load: 16 frames of picture for 3 ticks, then 3 ticks in 1.5 frames; the menu (tick 254) shows ~10 frames after its tick count | the fade put M at 264: the true state 10 frames outside the +-3 window, **not carried** | `LOAD` / `FADE` |
| Mario's entry | a run (no jump; the clip and the read) | run at 49 % (0.853 / 0.822 / 0.807) | run at 85 % (shift -2: 0.921 / 0.849 / 0.814) |
| the entry roll | the model's slot gives 38 (hop); the draw before it 64 (run) | the true state would be weighed as off-class | `alt` |
| 3. the coin | 3 spin starts before the Spook (drew, drew, did not), 1.1 / 2.7 / 4.3 s after the menu | on v302's clock 10 frames off every state that matters | within 0.3 frame of the true draws; the true stream (with its +-1-frame twin) 89 %, the true state 39-40 % |
| 4. the beep's clock | the menu's ticks show 0.84 frame before the fade's estimate (at `consoleRate`) | - | -0.03 frame mean, 0.65 worst over ticks 254-292 |

**The Spook** the runner pressed on tick 293, 39 frames after the menu (Z, Spook, all targets in 1.3 s): the model's rolls 5, 60, 34, 64
(all 4 fled with the meter at 65 %+: the clip shows all 4 gone) and the effects' 44 draws on A + 144 are the watch's jump at picture 1157.

**Changes.**
- `gl_live.js`: `GL_FR.FADE` -0.8 (the console's correction to the menu's real time from the fade; halfBy is the emulator's) and `GL_FR.LOAD`
  9.3 (the real time the load adds without a tick). The menu's tick prior is `Mreal - LOAD` (`M_SD` 1.0, `M_DM` +-4). After the menu every state
  runs on the fade's clock: `carryAll(..., { Mr: Mreal })` puts each state's menu at g = Mr0 = round(Mreal), `x.sh = Mr0 - M`; the coin's
  starts, the table, spookPlan and the press (`pressTime(t0 + frac x rate, ...)`) are on g, so the load's length only sets the prior. Logged:
  `glEntry` Mreal / fade / load, `glCands` Mr0.
- `gl_putrid.js`: `carry` returns `e2` (the roll one draw before the model's slot); `carryAll` opts `dM`, `alt` (the class passes on e or e2),
  `Mr`; `weigh` / `outcomes` use `x.sh`; the trajectory key is the state itself with `Mr`. Without the new opts it is v302's.
- `shared/entry_anim.js`: a fight's `shifts` (default -1..+1, fbp1 / Blooper unchanged); jan15 `[-3..1]` (`shared/entry_anim/jan15.json`,
  `entry_anim_data.js` regenerated): after the load the console's first frames race, so its animation sits 2 frames before the fade's E.
- Not changed: the laugh's template and gate, `GL_CPH_LAT` (5.2: the starts land 0.3 frame early, inside the 1.5-frame tolerance), MENU_MIN.

**The roll's slot (one clip).** The watch fits the tick-254 carry with no miss over the whole clip; a carry that rolls 64 in the model's slot
(tick 253) misses picture 704. So on console the roll is one draw earlier than the emulator's 15 runs put it (or the console's step order
differs there); `alt` keeps both until more console entries are checked (the read's class is logged with e and e2 in each state).

**Fast Spook (the runner: "is there enough time to pin the seed, and then Spook immediately after entering the fight?").** On this clip the
laugh's pictures end 4.5 s into the video and the menu is at 13.1 s: 8.6 s, against the search's 8-11 s on the workers here plus 1.5-3 s for
the carry and the table, so the plan is ready about 0-4 s after the menu. From the clip's states (the q weights 50-60 %, at most 78; the
press spread), the best frame within a wait from the earliest A:

| from the menu + 39 frames (the runner's pace) | at once | best in 1 s | 3 s | 10 s | 20 s | 60 s |
|---|---|---|---|---|---|---|
| blind | 3 plants 21 %, all 4 13 % | | | | | |
| laugh only | 31 / 21 | 43 / 19 | 43 / 19 | 43 / 19 | 57 / 29 | 57 / 29 |
| laugh + entry | 27 / 15 | 47 / 17 | 47 / 17 | 47 / 17 | 58 / 31 | 58 / 31 |
| + the coin's 3 starts (only from 4.3 s after the menu) | - | - | - | 65 / 15 | 87 / 28 | 87 / 28 |

(3 plants / all 4, %, at the best 3-plants frame; the best all-4 frame within 60 s with the coin: 81 %.) The read alone doubles the blind
odds at once; the coin needs ~4.3 s of menu to show its third start, and the 85-90 % frames come after ~16 s of waiting.

Tools: `charge_live/tools/gl_clip_feed.js` (a clip's pictures through the built page's Glitchless path), `gl_console_fixture.js` (the
fixture). Tests: `test_v305_glitchless_console.js` (fixture `fixtures/gl_console_1217_2249.json.gz`: the page's own samples of the laugh
and the entry, the coin box, the watch; 1a-1h pure, 2a-2b the page); `test_v302_glitchless_putrid.js` 2a-2i now feed the battle's pictures
LOAD - FADE frames later, as on console.

## v306: Glitchless - the Spook's Consistent and Fast modes (the runner: "add the fast aim but have a setting for consistent as well")

- The Spook select (`#gl-aim`, still stored as `tot-gl-aim`, so a stored 0.9 / 0.8 / 0.7 keeps working): **Consistent** 90 % (default), 80 %, 70 %
  is v305's spookPlan unchanged; **Fast** (`fast`) picks the best frame from the menu + `GL_FAST.A0` (39 frames: the runner pressed the Spook's
  final A 39 frames after the menu on 12-17 22:49) through `GL_FAST.S` (3) seconds on, ranked by the 3 plants' chance, then all 4's, with the
  q weights and the press spread as before (`spookPlan(..., { last })`; null when the earliest reachable frame is past the window).
- Fast's outcome table holds only its window (~100 frames: built in a fraction of Consistent's 1800-frame table); switching the mode in the
  menu rebuilds the table and replans unless a beep series is under way.
- The plan line (fixed box, one line) names the mode first: "Fast: A at +1.9 s: 3 plants ~47%, all 4 ~17%" (the 22:49 clip before the coin;
  README v305's table: 47 / 17), "Consistent: A at +17.7 s: 3 plants ~87%, all 4 ~28%" (after the coin's 3 starts). Before a Fast plan:
  "Fast: no plan yet (searching the seed / waiting for the battle / reading Mario's entry / working out the odds): beeps if ready by +4.3 s";
  once the window is gone: "Fast: plan too late for the window (A by +4.3 s): no beep, press as usual" (logged `glPlan { mode: 'fast', late }`).
- Logs: `glPlan` gains `mode`, `aim3`, `last`; `glAim` `{ mode, aim3 }`; `glTable` `fast`.
- Tests: `test_v305_glitchless_console.js` 1h (Consistent is still +17.7 s, 87 / 28), 1i (Fast in its window, 47 / 17; none past it), 2b-2e
  (the page: Consistent's line; Fast stored and restored, the waiting line, the plan and beep inside the window, mode fast logged; the line's
  box never changes); `test_v302_glitchless_putrid.js` 2b's line pattern.

## v307: Any% (English, Crooked Cartridge) - the US version's two kzn_03 Spike Top fights: the First Strike banner read, the carry to the Fright Jar, the beep for "all flee"

A new Category option, **Any% (English, Crooked Cartridge)** (`s-cat any-en-cc`), for the **US** version. It runs on the Glitchless capture path
(v302) and touches nothing of Any% (No ACE) or Glitchless (see "Isolation").

**The route column** (`#ec-side`, `charge_live/encc_live.js`), each step with a one-line status row (the v283 rows' look):
1. **Kolorado: Yeowch (kzn_02)** - the optional pre-lock. Not read on US (below); the row says so. Nothing depends on it.
2. **Fight 1: top-left Spike Top: jump First Strike → T1 Fright Jar** (NPC_SpikeTop_02, BTL_KZN_FORMATION_09: Spike Top + Lava Bubble).
3. **Fight 2: top-right Spike Top: hammer First Strike → T1 Fright Jar** (NPC_SpikeTop_01, FORMATION_08: 2 Spike Tops).

The panel (`#ec-panel`): its own lock badge (orange READING LINE, amber NARROWING: coin phases left, green LOCKED: one state 90%+), the plan line
**"A at +X s after the banner: all flee ~p% (n-frame window)"**, the status, the Aim select (all flee 99 / **95** / 90 %+, `tot-ec-aim`) and the result
buttons (All fled / Not all fled: logged `ecResult`; fight 1's result moves the route to fight 2, so does a banner after fight 1's press).
Clicking a fight watches for its banner again. Fixed heights: nothing moves the page (v294 / v297).

### US differences (the US ROM, sha1 3837f44c, the decomp's ver/us; `charge_live/tools/encc_us/msg_us.py` decodes the English markup with
pm_msg.py's CHARSET_STANDARD from the US message archive at ROM 0x1B83000)

| | JP (the earlier research) | US |
|---|---|---|
| Kolorado's line in kzn_02 | MSG_CH5_00EF "Yeowch" | 0x1000EF page 1 `[Style right][Size 48,48][Shake][PrintRising]Yaaaah!!!`: 9 shaking glyphs, 18 draws a frame |
| the Player First Strike banner | 14 shaking glyphs; 14, 22, then 28 draws | MSG_Menus_PlayerFirstStrike 0x1D00AC `[Color 0x0][Shake][DropShadow]You made the First Strike!!`: **23** shaking glyphs; **26, 34, 42, then 46** draws (13 / 17 / 21 glyphs while it slides in: msg_draw's clip, charPosX + width > 0) |
| banner frames | 40 (hammer hit+5..+44, jump hit+6..+45) | 40: frames 0-2 slide in, frame 3 has all 23 drawn 40 game px left, frames 4-39 at rest (36). Emulator: jump hit+9..+48, hammer hit+4..+43 |
| the battle (emulator) | menu 74-75 (hammer) / 101-102 (jump) after the mode change | the mode change on L + 1; menu + 74 (hammer) / + 102 (jump); the jump's 6 x rand_int(359) hit stars on frame L + 28; the Fright Jar's two rand_int(99) on **A + 122**, target order (Spike Top, then Lava Bubble), before that tick's coin and step |
| addresses | gRandSeed 0x800743F0 | gRandSeed 0x80074410, rand_int 0x800299FC, the step's return step_game_loop+0x298, the coin's hud_element_update+0x5A0, the shake's appendGfx_message+0x30C8 / +0x30E8, gMessagePrinters 0x80154C30 (windowState +0x4F8, 0x558 a printer), gBattleState 0x800DC068, CurGameMode 0x800A08F0 (`encc_us/us.py`) |

With B held the US line prints on one frame (9 blips + its first shake) and shakes on 4 more (console 22:55: advances 28, 19, 19, 19, 19), but
PrintRising raises it into a box that clips it: 2-4 glyphs are whole on any picture (clip 22:55 v1502-1513). Too few for a read (its x bits
only, ~16 over the line); the row is the pre-lock the task allows, unread.

### Console (the runner's US clips 12-17 22:55 = fight 1, 22:57 = fight 2, Goombario; the fp seed watch 0x80074410 read with `tools/seed_ocr.py --box 922,690,210,30`)
- The banner is 40 frames on both. On console other world draws come and go during it (+1 now and then: 22:57 seven over its 40 frames with the
  coin, 22:55 three); after it, none. The last frame can be drawn under the load's black (22:57: frame 39's shake drawn, the picture black).
- From the banner's last frame L on, one tick a frame (no double ticks on console: the emulator runs two in the load), the coin on its
  24 / 48 **tick** schedule, the jump's stars on tick **28** (the emulator's frame L + 28 is its tick 30). Tick T shows on picture
  L + T + **D**: D = 2 after the jump (22:55), 3 after the hammer (22:57), steady to the rolls (+-0.5).
- The rolls are the first draws of their tick (scripts, then the HUD coin, then the step): 22:55 the runner's A on tick 137 -> 80 (Spike Top
  stays), 40 (Lava Bubble flees): the clip ends with the Spike Top alone; 22:57 tick 108 -> 89, 4: one Spike Top stays, as on the clip.
  (A scare shows "NICE": dmg_item.c's BS_FLAGS1_NICE_HIT.)
- The watch's bits fit the glyph shifts on every banner picture at rest (0-2 of 46 off on the 4-bit-free frames, `encc_us/ban_lay.py`).

### The read (`charge_live/encc_model.js` ECM, `encc_data.js` ECD)
- The line: the banner's 23 glyph boxes and gray template from clip 22:57 v2134, with that picture's own shake bits from the watch (`tb`);
  region 452, 222, 680 x 52 (1280x720, game picture at x 310, the clips' placement), built by `charge_live/tools/encc_build.py`.
- Absolute bits off the template (v302's rule) with a confidence; the anchor is the frame with the most **sure** bits (within a capture px of
  its cluster: one misread bit on 22:57's first frame gave no hit), searched over 2^32 on the workers.
- Frames are **counted, not timed**: the console's frames are uneven (3-VI frames; 22:55's banner spans 83 video frames for 39 frames) and its
  capture blends two frames now and then. Pictures equal to the last one are one frame; pictures whose bits agree (85 %+) with the one before
  are one frame. verify() runs wide (a frame label off by one) with 2 bad bits a frame, and a gap of a whole frame's draws is a frame never
  seen (`fixFrames`). The first picture at rest is frame 4 (frame 3, 40 game px left, does not match the template).
- The carry from the last frame read F: its frames up to 39 (pre: [world draws 0 / 1 / 2, weights 1 / 0.3 / 0.1] [coin] [step] [46]), then
  ticks. The coin's next tick: each gap of 2+ may be the coin (its roll gives the next one, weight 1) or a world draw; every other tick the
  gaps do not rule out keeps 0.15. The battle coin's spin starts (v284 CPH, the picture = tick + D + 5.2) weigh the phases (v302's rule).

| clip | pictures at rest | frames | anchor | seed (first frame) | last frame | the watch | coin phases |
|---|---|---|---|---|---|---|---|
| 22:55 fight 1 | 37 | 36 (4-39) | 46 sure bits | 4e00c92e | 39 | seed after L eee51a68 = the read's | the true one a "coin gap" (weight 1) |
| 22:57 fight 2 | 36 | 34 + 1 never seen (4-38) | 46 | ef73707e | 38 (+1 under the black) | after frame 38 f6067e07 = the read's (the page's read too) | the true one (and a world draw in frame 39) among 126 |
| 17:21 full run, fight 1 (30 fps, no watch) | 38 | 34 (4-38) | 46 | 2ceb0d1d, one hit, gaps 1-2 a frame | 38 | - | |
| 17:21 full run, fight 2 (a save box still up) | 39 | 36 (4-39) | 46 | 075906ec, one hit | 39 | - | |

The 17:21 run fought both Spike Tops with attacks (Thunder Rage, hammer; no Fright Jar), so its rolls say nothing; both banners read to one
seed each with every frame's bits on the chain, on a 30 fps capture.

### The plan (ECM.table / chances / plan)
For each state and each final-A tick a from the fight's menu + 30 ticks (the runner's own clips: A on menu + 31 / 32) for 60 s: both rolls on
a + 122 under the thresholds (fight 1: Spike Top < 60 and Lava Bubble < 50; fight 2: both < 60). The chance is the states' weighted share,
spread by the runner's press spread (`psPD()`) and +-1 frame of doubt on D (0.15 each side). The beep: the earliest tick reaching the Aim
(0.95: with the spread that is a 5+ tick window; 0.99 a 7+ one), then up to 3 s on one 0.05 better (ties to the wider window); none in 60 s: the best, said so. Beeped with `playBeeps` on
`pressTime(t0, rate, a + D)`, t0 = L's picture time - the video lag - 1 frame (the Glitchless convention). Every new coin start replans until
1.5 s before the press; a series under way is kept. Logs (category `any-en-cc` on every event and the log's top-level `category`): `ecOn`,
`ecSeen`, `ecFrames`, `ecSearch`, `ecCands`, `ecTable`, `ecPlan` (A, p, raw, window, wait, states, top, coin starts, the top state's rolls),
`ecBeep`, `ecCoin`, `ecPressed`, `ecResult`, `ecRoute`, `ecAim`, `ecFallback`.

**Pinning the state.** The Fright Jar has no mash: with the state exact the only risk left is the press. What the carry does not know:
(1) the coin's tick - the banner's gaps fix it when the coin fell in a gap with no world draw beside it (22:55: the true one is the only
"coin gap"), else the battle coin's spin starts (v284) pin it within a few starts (1h: 22:55 the true phase at 100 % of the weight); (2) on
console, world draws in banner frames not read (0-2, only when the last frame is under the black: 22:57); (3) D, the tick -> picture
offset (+-1 in the spread; one clip per fight). Nothing else: the console's load adds no tick after L (unlike Glitchless' battle load the
tick count after L is the picture count - D, measured on both clips), and the script slot is fixed (the rolls are their tick's first draws:
both clips' outcomes and the emulator's 16 runs).

On the clips' true states (pinned) the plan at Aim 0.95 is A tick 790 on 22:55 (fight 1: 21.8 s after the runner's press; at Aim 0.9 tick
156, 0.6 s after, window 155-158, p 0.91: the Lava Bubble's < 50 makes wide windows rare on this seed) and 172 on 22:57 (fight 2: 2.1 s after
the runner's, window 170-174, p 0.98).

The US emulator's 16 seeds (from the target screen's first possible A; median / max wait, the plan's p, the true state's own p with the
press spread, the raw window):

| fight | states | Aim | wait median (max) | plan p | true state's p median (min) | window median |
|---|---|---|---|---|---|---|
| 1 (jump) | every coin phase | 0.95 | 2.7 s (15.2) | 0.963 | 0.991 (0.920) | 8 |
| 1 | pinned | 0.95 | 1.5 s (7.5) | 0.990 | 0.990 (0.980) | 6 |
| 1 | pinned | 0.99 | 3.0 s (15.2) | 0.990 | 0.990 (0.990) | 7 |
| 2 (hammer) | every coin phase | 0.95 | 2.2 s (3.3) | 0.970 | 0.990 (0.921) | 9 |
| 2 | pinned | 0.95 | 1.9 s (2.7) | 0.990 | 0.990 (0.990) | 7 |
| 2 | pinned | 0.99 | 2.2 s (3.5) | 0.990 | 0.990 (0.990) | 8 |

(0.99 is the ceiling with +-1 tick of doubt on D in the spread.) The full run 17:21 has no seed watch, so its odds are not known; its two
banners read to one seed each (above).

### The US emulator end to end (`charge_live/tools/encc_us/`: us.py, mk_us.py, fj_run_us.py, encc_e2e.py; ../encc_plan_cli.js)
The US states are made from a boot (`mk_us.py`: a new file, and on the game's entry to the world the JP research state's save data, PlayerData
and location written in: DIAGNOSTIC setup writes; Kooper as partner - with Goombario the US state's first battle prints his tutorial). Per seed:
run 1 to the target screen logs the banner off the debug core, the model plans (env `emu`: stars on tick 30, D -2), run 2 presses the final A on
L + A - 2. **16 / 16 every enemy fled** (8 seeds a fight; plans 0.7-15 s after the target screen, p 0.92-0.997), the rolls on A + 122 every
time and among the model's states every time (`fixtures/encc_e2e.json`).

### Isolation
`EC_ON` (set with the category; never on High Caps) and `GL_ON` (now on for it too): onFrame0 hands the picture to `ecFrame` instead of
`glFrame`; `addShine`, `coinBack`, `hudWatch` return as for Glitchless. In Any% and Glitchless the only new work a picture is the `EC_ON` test
inside the existing `GL_ON` branch (Glitchless only). Body class `cat-ec` shows `#ec-panel`, `#ec-side`, the camera panel and Settings.

### Not checked on console yet
1. The page live: the beep's time base (D 2 / 3 from one clip each, +-1 in the spread) with the runner's beep offset; the coin read
   (CPH, LAT 5.2) in this battle; the menu minimum (30 ticks).
2. The frame count's start: the first picture at rest is taken as frame 4. A missed frame-4 picture moves L by one (the carry is then
   wrong by a frame's draws); the read logs the frames (`ecFrames`) and the pictures.
3. The console's world draws in the banner frames not read (0-2 assumed). The Kolorado line is not read.
4. Templates come from one console clip's capture (22:57); another capture's scaling or levels may move the scores (`ecSeen`, `ecFrames`).

Tests: `test_v307_en_cc.js` (fixtures `fixtures/encc_ban_a.json.gz` / `encc_ban_b.json.gz`: each clip's banner region on every distinct
picture and the watch's truth; `fixtures/encc_e2e.json`: the emulator runs. 1a-1i pure: the US constants, both reads, the carry to the
watch's rolls at the runner's A, the runner's presses failing as on the clips, the plans, the coin read, the window rule; 2 the emulator
16 / 16; 3a-3i the page: the read, the carry, the plan line and beeps, the route column, the log's category, the panel's height, the row
click, Any% (No ACE) and Glitchless leave it off, the category switch).
Also run on v307: test_v305_glitchless_console, test_v304_dup_carry, test_v303_entry_roll, test_v302_glitchless_putrid, test_v294_layout,
test_setup_check, test_high_caps_hc36 / hc35: ok; test_v299_shklib: ok with its own SHK_LIB=0 build of this tree (NOLIB_OUT) and RUNS=6 (with
4 runs its 10 s task-time check failed once here, 1115 / 910 ms, the one build's own samples spreading 900-1240 ms).

## v309: Glitchless - hold the laugh (the coin pinned before the battle), the mash floor, the coin's timing

The runner: "is there enough time to pin the seed, and then Spook immediately after entering the fight?", "the consistent plan should request a
longer shaking text observation", and "for the mash meter, we can assume that you always hit 50%".

**Hold the laugh** (`#gl-hold`, `tot-gl-hold`, on by default). The laugh prints without B and stays open until A. The page starts on the
first picture showing the last glyph (the clean frame; the printing frames before it hold fewer glyphs), reads every open frame
(`GL_HOLD.MAXF` 240), and once the box has stayed open 8 frames beeps the A that closes it on the clean frame + 52 (`GL_HOLD.F`; `playBeeps` on
`pressTime`, so the beep offset and the video lag apply; logged `glHoldBeep`). The status line says what to do ("keep the box open: press A on
the last beep (1.2 s)"). A box closed with B held never beeps and reads as before. Nothing moves the page (one fixed row under the Spook select).
- **The model** (`gl_putrid.js` `nShk(f, R)`, `drawList`, `carry(..., R)`): R = the last open frame. Frames 0 .. R + 2 draw 9 glyphs, R + 3 ..
  R + 5 draw 8 / 7 / 6, the box is closed on R + 6, and the chomps start on R + 9 (jan_15 npc.c: `EVS_PutridPiranhas_IdleChomping` is started
  when `ShowMessageAtScreenPos` returns, so no chomp draws while the box is up). R 0 is v302's B-held 9, 9, 9, 8, 7, 6. The emulator's held
  render (A on clean + 50): 9 glyphs on 0-51, 8 / 7 / 6 on 52-54, closed 55, chomps 58, 73, ...
- **The read** (`chainOf(..., 'held')`): every picture's frame; R = the last frame read - 2 (the two closing frames still show, as with B held).
  The search is v302's (18 anchor bits, gaps 1..2). **The coin** (`seedsOf`): the first gap of 2 between adjacent frames fixes the tick from its
  own roll; from it the field is walked frame by frame to the last frame read (coin on its tick, the step, the frame's shake draws; it must land
  on the read's own seed), so later coins in frames with a missing picture are followed too. The first tick is at most 48 frames after the clean
  frame, so a box open to frame 46+ always pins it (`glHoldRead` { R, pin, ncs }, the laugh row "read ✓ (seed) · coin ✓"). Carried with R and,
  at x 0.3, R + 1 (a closing frame not seen).
- **k and b**: on all 13 held renders every load length k and every kill-frame chomp count b reach the same menu state for a given menu tick
  (the draws add up the same), so neither is learnt; each plan logs the top trajectory's carries (`glPlan` / `glResult` `kb`). The stop-frame
  read was not added: the menu tick's +-1 frame is the console load's own lag, which reading the field's last tick would not remove.

**The coin's timing** (`coinFactor(D, E, tol, sd)`, `weigh(S, E, sd)`, `GL_CPH_SD` 0.5). What is left after the pin is the menu tick (+-1 frame
on the fade's clock, the console's load): the same stream a frame early or late, whose coin draws all sit a frame off. A start that drew now
also weighs each state x max(0.1, exp(-d^2 / 2 sd^2)) by its nearest draw's distance d. On 12-17 22:49 (the console clip, B held) the true
state goes 54 -> 85 / 97 / 98 % over the 3 starts with the coin pinned (42 -> 84 % unpinned), where the 1.5-frame window alone stays at 54 %.
`gl_e2e_page.js` (and `test_v302` 2c) now put the synthetic starts LOAD frames late (the real clock), not LOAD - FADE (the fade's own
correction): 0.8 frame off, which the timing weight would read as the wrong tick.

**The mash floor** (`#gl-q`, `tot-gl-q`, 45 / 50 / 55 / 60, default 50; `GLP.qFloor`): the meter is assumed to reach the floor every time, so a
target flees when its roll is under it and the plan's chance is the press spread's alone (v302's 50-60 % weights are no longer used by the
page). Logged in `glPlan` / `glResult` (`qmin`). The meter is not read off the capture.

**Defaults**: Spook Consistent 80 % (new option 95 % for tight presses); the select names each mode's held-laugh wait.

**Emulator, 13 held renders** (`tools/gl_hold_render.py`, the state from `tools/gl_mk_state.py` (nok14 + the setup writes: story 18, Bow at Super
rank), A on clean + 47..56, pauses 0 / 7 / 15; the page via `gl_e2e_page.js` with the console load; a second run pressing the planned A, mash
period 3 = 52-53 %):

| | result |
|---|---|
| model (carry with R) | the menu seed from the read 13 / 13 |
| R, seed, coin pin | 13 / 13 (54-58 frames read, 1 seed each, the next tick right) |
| at the menu | 4-20 states (the menu tick +-1), the top trajectory 17-59 % |
| after the coin (12 s of starts) | the true state on top 13 / 13 (88-100 %) |
| press on the planned frame | **13 / 13 the 3 plants or better (6 all 4)**; the model's rolls = the emulator's 13 / 13; every plant roll < 50 |

(The e2e feeds pictures slower than real time, so its plans come later than live; the waits below are from the simulation.)

**Simulated** (`scratchpad/glh2/sim2.js`, 48 seeds, the page's carry with the console's menu prior (sd 1.0 frame, the fade's error 0.4), the
coin's starts with the timing weight, the mash at the 50 % floor; wait = from the menu, median / 90th percentile; 3 plants / all 4 true odds):

| press spread | | Fast (3 s) | Consistent 80 % | 90 % | 95 % |
|---|---|---|---|---|---|
| sd 0.96 (default) | B held | 3.4 s: 53 / 30 | 10 s / 28 s: 90 / 49 | 22 s / 38 s: 91 / 53 | 37 s: 92 / 53 (rarely reached) |
| | **held** | 3.6 s: 63 / 25 | **10 s / 25 s: 91 / 48** | 18 s / 42 s: 92 / 59 | 42 s: 94 / 56 (rarely reached) |
| sd 0.6 | B held | 3.2 s: 71 / 39 | 6.5 s / 11 s: 85 / 73 | 10 s / 28 s: 98 / 54 | 10 s / 29 s: 98 / 54 |
| | **held** | 3.6 s: 80 / 33 | 5.4 s / 9 s: 84 / 67 | 10 s / 25 s: ~100 / 54 | **12 s / 25 s: ~100 / 54** |

With the floor at 50 % the plan's odds are the press spread's: a frame whose 3 plants all roll under 50 is 1 in 8, and 90 % needs about three
such frames in a row. The hold mostly buys the first seconds (Fast 53 -> 63 %, 71 -> 80 % with tight presses); after 1-2 coin starts the coin
and the menu tick are known either way.

Tests: `test_v309_glitchless_hold.js` (fixture `fixtures/gl_hold_13572468.json.gz`: the held render's laugh pictures 0..A + 4, the entry, the
truth R / shake counts / chomp and coin frames, the second run): 1a-1g pure (the held chain and R, the seed, the coin pin and the walk, the
model's held frames against the render's draws, the carry, the coin's timing weight, the floor, the second run's rolls), 2a-2g the page
(defaults, the status line and the release beep, R and the pin, the plan line and `glPlan`'s fields, the true state on top after the coin,
the settings kept, the panel's height). `test_v302` 2b-2c and `test_v305` 2b / 2d: the new default (80 %) and the floor's odds.

## v310: Final Bowser phase 2 T2 on 12-17 16:35 (v304's open items): the window was right, the press read late; the 0.059 "No edge" was the share worker, not the bolt read

`test_v310_fb14_t2.js` (fixture `console_1217_1635_fb14t2.json.gz`, built by `tools/fixture_1635_fb14t2.py`: the T2 events, the T2 Charge
capture, the watch's reads with their scores, video frames 40800-42700).

### The true state (the watch, the model, the page's own lock)

`tools/seed_ocr.py` on the whole clip with v304's calibration (14934 reads on the stream, as v304). Only reads scoring 0.88 or more are
used: the decoder snaps a blurred read to a stream value near the last one, and some under 0.7 sit a few steps off (the rays' reads at
41030 / 41051 do). A search of the aura split from the lock's seed alone found nothing: it tried 0-3 per residue, and this split has a 4.
The page found it: the T2 capture replayed through `chgReplay` locks with the same `a` 269dae8b (3209 states), and scoring every state
on the watch picks one state outright. On the live page's frames (M 930): seed 6e8e941d on 991 (M + 61), aura split
`01003101021000014020` (f mod 20), lightning phases 37 / 107, coin on 1000. Every confident read from the rays' end to the AI is on its
stream, across the watch's gap (1511.4-1516.8 s: reads on 1371 and 1373 after it). The coin shines on 1168 / 1216 / 1336, where the
page read 1167.5 / 1215.4 / 1336.0, so the page's frames are the game's (lag 0).

Per Do Nothing press frame (AI = press + 13; T1's attack was a claw or a slam, not a Fire Breath, `fb14Attack`; both are shown):

| press | 1360 | 1361 | 1362 | 1363 | 1364 | 1365 | 1366 | 1367 | 1368 | 1369 | 1370 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T1 claw | fire miss | fire miss | slam HIT | fire miss | slam miss | fire miss | fire miss | fire HIT (90) | fire HIT | fire miss | fire miss |
| T1 slam | fire miss | claw HIT | fire HIT | fire miss | fire miss | fire miss | fire miss | claw HIT | fire HIT | fire miss | fire miss |

On the final plan (1365, window 1364-1366, 3 frames), every frame misses. 1363 works too, and 1367 / 1368 are hits. The 11-frame
window of the plans before it (1364-1374) held 1367, 1368 and 1371: the narrowing to 3 frames on the last 94 states was right. Bowser
missed, so the press was on 1366 or earlier, while the read said 1366.79: **the read was late (0.3-1.3 frames). The window was not a frame
narrow.** The watch cannot pin the AI frame itself: a Fire Breath's two draws and the test's one leave the same stream after them, and the
test frames (1433-1436) fall in a stretch of 4-picture holds with no read.

**Other logs (a systematic off-by-one?):** every Final Bowser Do Nothing press in the uploads and fixtures, with the plan's window and the
outcome. Inside the window at the late edge: 3e6ac0f8 (12-13 10:08) T3 1479.21 on 1476-1479, hit; c522a49f T3 1932.36 on 1929-1932, hit;
16:35 T3 2003.46 on 2000-2003, missed. Past the late edge: 16:35 T2, missed. Before the early edge: 33bb613f T2 882.89 on 884-885, hit. The
two hits at a late edge point the other way from 16:35, if anything (read early, or the window a frame wide). Where a seed watch gives the
true press, the reads are off both ways: 12-13 15:27 T2 2.6 and T3 1.1 early (v293), 16:35 T2 0.3-1.3 late, and v246's three were 1.7-3.1
late before its fix. So there is no off-by-one in the window or the read. The read scatters by about a frame either way. **Fix:**
`pressShow` on the Final Bowser levers (prof fb14) calls a press within PRESS_EDGE_BAND_FB14 (0.5 frame) of where the table turns "on the
edge" (the other levers keep 0.25): 1366.79 on 1364-1366 is the edge, not "works: false". `window.__pressBand25`: v309.

### The 0.059 "No edge" (1.8 s before the press)

- **The bolt read** (F1 1230, type 1, 1513.1 s) was right about the bolt and wrong about its frame. The true state draws a type 1 sky bolt
  on 1231. The read's first picture was stamped 1230 (onset 1229), and a state's bolt is looked for 1-9 frames before the first picture
  (FBB_WIN). The 1292 read sits at back 1 on the same phases, so this read's pictures were stamped about 2 frames early. No state had
  a bolt in the window, so every state got the floor (kept 0.25). That is flat: it changes no state's share. The 1155 and 1265 reads
  match no bolt of the true state (misreads). The page's top states were split between phases 37 / 17 and 37 / 107; the 1230 and 1292
  reads favour 107, the truth. FBB_WIN is not changed on one log.
- **The 0.059 was the share worker.** pp 0.0594 = the fresh lock's doubt floor 0.12 x blind 0.495 on every frame, so every share was 0.
  `fbsEnd` queues a plan's round (FBS.next) while a job runs, keeping the live state objects, and `fbsDone` sends it when that job
  answers. Here it was sent at 1512.101 s (4 ms after the 1512.097 answer), 0.9 s after it was asked. The states had stepped ~27 frames
  past the round's first frame by then, and `fb14ShareSync` cannot run a state back. Each frame's AI fell before the state's own frame,
  and the round came back 0 everywhere (1513.025 s). `fbsLookup` then served it as the stale share for any plan of the lock and turn
  over those frames. The bolt read's replan (1513.12 s) and every plan after it got zeros: "No edge", beeps cancelled. That
  lasted until a fresh round asked at 1513.73 s answered at 1514.62 s and the plan came back on 1365 (0.939).
- **Fix** (`fb14_sharew.js`): a queued round keeps copies of its states as they were when asked (`fbsSnap`). `fbsSend` does not send a
  share whose states are already past its first frame (`fbsPast`, logged `fbsPastStates`): it would only come back 0 and stand in.
  `window.__fbsNoSnap`: v309. And (`fbbolt_live.js` `fbbApply` / `fbbRead`) a Final Bowser T1-T4 bolt read that gives every state the
  same factor is `flat` (logged on `boltRead`). It moves no plan. `window.__boltFlatReplan`: v309.

Tests: `test_v310_fb14_t2.js` (1: the lock's seed on the watch, the true state on every confident read through the gap, its shines, the
per-frame table, the window against it; 2: the bolt read against the true bolt, the 0.059 as floor x blind from a queued round; 3: the page
- the replayed T2 lock holds the true state, a queued round's answer is the share as asked (v309: 0 on every frame), a flat read is
flagged and returns before the replan, the press judge's edge).
Also run on v310: test_v304_dup_carry, test_v293_fb14_aura, test_v280_fb_t4, test_fb14_ai / chain / model / v86 / v87 / v92 / v100-v105,
test_v294_layout (with high_caps/build_hc.py in the same TOT_OUT), test_setup_check: ok. test_fb14_plan fails as since v291 (v293); test_fb14_page /
test_fb14_live need a served build (not run).

## v312: Glitchless - the Power Bounce fights: Big Lantern Ghost, General Guy, Lava Piranha, Crystal King (JP)

**Files.** `gl_bounce.js` (GLB, pure: the model, the relock, the plan, the Crystal King splits, the short line's two-frame anchor),
`glpb_lines.js` (GLB_LINES: the four lines' region / boxes / template, built by `tools/glpb_lines.py`), `glpb_live.js` (the page: the
route in story order, the line reads, the stretches of coin starts, the relock, the plan and beeps; `glRouteFrame` sends each picture to
the route's fight, the Putrid Piranhas' `glFrame` as before). Tools (emulator, DIAGNOSTIC setup writes): `tools/glpb/` - `mk.py` (a fight
from nok_13 with the route's boots / badges / partner, Mario at 1 HP), `run.py` (menu macros: the route's turns, saves, screenshots),
`ver.py` (the model against every draw of N chains), `e2e.py` + `e2e_plan.js` (coin -> relock -> plan -> the press on the planned frame),
`scene_log.py` (a story scene held or B held, every draw, the clean frame, the battle's menu, the stream distance; GRAB=1 glide64),
`gbm.py` (the python twin), `relsim.js` (lock times on simulated starts).

**The model** (frame 0 = the state's frame; A = the target-screen A). Per frame: the roll k (rand_int(100), 0x802A1168) on A + H0 + P(k+1) - 1;
hit k's sparks (rand_int(359) x 6 / 8 / 10 / 11 for damage < 3 / 3-4 / 5-8 / 9+, 0xE00861EC) on A + H0 + Pk; the boss's own draws; the coin
(0x80146D54); the step. A roll > c_(k) (c_0 = 2v, c_k = floor(c_(k-1) v / 100), power_bounce.c) lets the next hit land and ends the chain;
the kill too. Damage max(1, B - k) (dmg_player.c: the charge, Turbo Charge, Mega Rush, P-Up D-Down all before the defense; the -1 a bounce
after). The boss's draws: Big Lantern Ghost's lantern rand_int(16384) every frame (0x802182EC); each Crystal Bit rand_int(24) x 2 +
rand_int(10) x 2 every 6 frames at its own phase (0xE00E4478..4584; three after a summon, none once they attacked: the relock tries no bits,
then all 56 phase sets when 8+ starts fit badly). H0 / B per turn (the route's own turns, `run.py`): Big Lantern Ghost 41 / 6 (P 39, v 75,
Goombario's Headbonk ×2 first relights the lantern: the ghost is the target); the tank 52 / 4 (v 75); Lava Piranha 48 / 6, 48 / 7 (Turbo
Charge; the kill at 22), phase 2 48 / 8 (Ice Power; the kill at 40; type 180 is FIREY: without Ice Power / Fire Shield Mario takes the
burn at 1 HP); Crystal King 49 / 9 (T2, Super Charge), 46 / 6 (T3, bits out), 49 / 6 (T4), P 27. H0 does not drift with the wait (d 10-900).
`ver.py` on the saved target screens (seed written at frame 0, A on 0-60): Big Lantern Ghost T1 20 / 20, T2 20 / 20 (the kill); the tank
16 / 16; Lava Piranha T1 15 / 16 (the 16th: a savestate-load fluke, the same seed and A replayed match), T2 16 / 16, phase 2 16 / 16;
Crystal King T2 / T3 / T4 16 / 16 each: every draw's frame and range and the hit count (`fixtures/glpb_chains.json`, test 1a).

**The lines** (held: no B, the box left open; `scene_log.py HOLD=40`, story states by warp + story byte as the Shaking text library's
clips): MSG_CH4_0050 (34 glyphs; 3527 draws from the clean frame to the battle's first coin start with the 40-frame hold), MSG_CH4_0064
(7 big glyphs: 1 game px shakes like the others; the first ~5 frames pop in, so the template is from a later one; 14 bits a frame: the
anchor is two frames in a row, GLB.linePairs), MSG_CH5_0103 page 4 (19 glyphs; pages 1-3 shake too: 21 / 22 / 37 glyphs; 2012 draws to
the coin), MSG_CH7_016B page 3 (42 glyphs; pages 1-2 shake: 25 / 33; 4247 draws). Held frames draw only the shake pairs, the step and the
coin (no field draws in the four scenes), so SHK.solve's 1-2 draw gaps hold. Off synthetic captures of the renders: one seed each, on the
emulator's stream (test 1c). The page: pictures with 90 %+ of the glyphs, the last 2 dropped, every glyph drawn every frame (the template
may miss a weak glyph: "ぁ", "!").

**The relock** (GLB.relock / rescore): the stretch's first drawing start pins the coin's tick (+-1.5 frames); every stream position n in
[0, 20000] from the anchor (x 3-4 ticks, x 57 bit sets on Crystal King with bits: in slices) scored on the first 3 starts, the survivors
(within 4 nats) on every start; candidates merged by the state 8 frames on. Simulated (relsim.js): the true state reaches 90 % after ~23
starts (~18 s), whatever the window (300 or 3000 draws). The plan does not wait for it: P(hits >= need) over the kept states with the press
spread. Emulator end to end (`e2e.py`, fixtures/glpb_e2e.json, test 1d): 43 / 43 got the needed count on the planned frame (41 / 43 on
-1, 0 and +1). Odds by seconds of coin (the fixture's starts cut): 8 s - Big Lantern Ghost 91 %, Lava Piranha T1 / T2 98 %, phase 2 44 %,
the tank 67 %, Crystal King T2 79 %; 16 s - 92 / 98 / 59 / 79 / 88 %; 20 s - 95 / 99 / 82 / 89 / 91 %.

**The page.** Stretches: the coin's starts with no gap of 1.8 s; a turn whose partner acts first (Big Lantern Ghost T1 / T2, Lava Piranha T1
/ T2, Crystal King T2) bounces in its 2nd stretch, else in its 1st; General Guy's T1-T4 (8 menus) and Crystal King's T1 (2) are lead
stretches (relocked, not planned; a lock carries the anchor). After the beeped press (+12 s) the anchor is the top state on the planned
frame and the next turn relocks from it. Crystal King: each turn's need from the HP left (GLB.ckNeed: the later turns at 4 bounces each),
the −/+ on the panel corrects the last turn's count. Logged: gbSeen, gbFrames, gbSearch, gbStretch, gbRelock, gbCarry, gbBits, gbPlan,
gbBeep, gbPressed, gbRoute, gbGot, gbSetting (category glitchless). Any% (No ACE) unchanged (the per-picture handler 0.18 ms either way).

**Not built / not checked.** General Guy's T3 Close Call (rand_int(100) < 30 at HP < 6) on the Shy Stack's slingshot: it needs the enemy
turn's draws after Mario's T3 Jump ×2 and the partner's move, and which roll is the slingshot's; not modelled. The Bow route (H0 47, no
Turbo Charge) is the model's guess. On console: the four line reads, the coin read in these battles, the stretch counting, the carried
lock - none tested yet.

## v313: Glitchless - Lava Piranha's Bow route on the emulator; T3 ×7 carried exactly from T2's kill

**The turns** (`tools/glpb/run.py` from `mk.py 1700 lpb0 1 pb,mr,ss,cc,ip 9 1`: Bow, Super rank): T1 Mario first, A + 47, B 6; Bow's Outta
Sight; T2 A + 48, B 6, the kill at T1's leftover (the state: 19 after 6 hits); no partner turn after the kill; T3 (phase 2, type 180,
FIREY) A + 48, B 8 with Ice Power; Smack. `ver.py`: 15 / 16 each (the 16th: a missed action command in the harness, the chain ends without
its roll). End to end (`e2e.py`, the press now the best of three schemes: the action command's window, not the RNG, failed some): T1 ×5
5 / 5, T2 ×5 5 / 5.

**The carry** (`GLB.lpCarry`): from T2's state and target A, the chain with the phase 1 kill (the kill does not end a chain still going:
the next roll and one more hit, no damage), then per frame after the chain's last hit: the coin, the phase change's draws (`LPT`, 54 frames
holding 1346 draws: 0xE0xx0328..0464 lava particles x 160, 0x8012976x / 97d4 / 9988 smoke; after the coin), the step; the menu 613 frames
after the last hit (seeds 1111.. / 5555.. / 6666.. / 1234abcd / 2222..: menu frame and seed exact; the kill on the last hit and before it).
No message, no enemy turn: nothing the runner does between moves it. Page: at T2's press (+12 s) every state T2's relock kept (merged, not
only the 48 planned with) x the press spread -> carried candidates with their menu frame on T2's clock (`gbCarry`); T3's stretch weighs them
(`GLB.carryWeigh`: coin starts from each one's own menu frame, then all brought to the latest menu frame); a fit worse than -4.6 nats after
6 starts drops back to the window relock (`gbCarryLost`).

**End to end** (`tools/glpb/e2e_bow.py`: T2 20 s of coin -> relock, plan, the press on plan + e (e by the spread) -> the emulator runs the
phase change -> T3's coin for 2 / 8 / 20 s -> carried relock, ×7 plan -> the target screen, the press on plan + e): the truth among the
carried 21 / 22; ×7 got 7 / 8 (8 s), 7 / 8 (20 s), 3 / 5 (2 s at aim 70 %); 3 harness runs never reached the target screen (navigation).
Without the carry (v312's window relock from T2's press): ×7 0 / 6 after 8 s (p ~0.2). Press-limited once locked (test 1c).

## v316: Glitchless - the endgame: Jr. Troopa plan A, Hallway Bowser, Final Bowser notes

**Files.** `gl_bounce.js`: `ccRoll` (from a state at frame 0: Mario's chain if any, then the coin and the step to the lever K, then
Jr.'s roll on K + T0, or Bowser's AI on K + AI - [recover] [Star Rod] RandInt(80) / RandInt(60) - and the roll on the AI + T[attack]; each
draw first in its frame, as `tools/gl_end/cc_model.py`), `ccRows` (the outcome per lever frame, incremental), `ccPlan` (P(dodge) per frame
with the press spread). `glpb_live.js`: the fights `dup` / `fb1` / `fb2` (notes), `jr` (line 'jr' from `shake_data.js`, lead 3, turns T2
Close Call, T3 ×7), `hw` (from 'jr'); `gbWin`, the weighed anchors, `gbCcPlan`, `gbFrom`, `gbFb2Text`, `gbNow` / `setNow` (a replay's clock).

**The window** (`gbWin`): an anchor with a frame (`anchorF`: a stretch's last start, or a planned press) and the turns' draws since
(`ax`: `GBF.jr.xs` per stretch, `T.xNext` after a press) give [D + floor(D / 48) - 1 + x0 - 4, D + ceil(D / 24) + 1 + x1 + 4], D the frames
from the anchor to the new stretch's g0 on the page's clock; a carried fight's first menu (`wide`) [D - 60, D + ceil(D / 24) + 6000] over
its top 8 anchors; a line's anchor [0, 20000] as before. **The carry:** a stretch short of 90 % hands on all its merged states (up to
400, each weight the prior of its own relock; the pools within 8 nats of the best) when they hold 50 %+ (Jr., Hallway); a press hands on
the same, stepped to the planned frame. Why: a 20 s menu's starts are ~15 bits against 2^16.6 candidates (100005: 20000 x 5 ticks); on the
emulator the true state was the best fit but one of hundreds (top 0.19-0.26), so a fresh relock per menu never locked by the Close Call
(v316's first runs: 4 of 11 hit); with the carry 24 / 24 dodged.

**After a press** the stretch filter starts 0.5 s after the planned press (the old menu's last starts, between the beep and the real A,
made a stretch of their own and the next menu became the turn's 2nd: no plan, 6 of 14 runs). **The Close Call beep** is held (no beep,
"reading the coin") while its best frame is under 70 % and the menu under 45 s old.

**Measured** (`tools/gl_end/erun.py`, NOHP99=1, states `PUD=1 MAXHP=10 mkend.py 0207 jr0 10 9` / `2302 hw0 1 9`; fixture
`fixtures/glpb_end_turns.json` by `tools/glpb/end_fixture.py`): Jr. - Mario's Charge (jump menu, 2 down, the target A on Mario): Bow's
menu on the A + 154, 110-116 draws (2 x 21 on + 13 / + 16, the sparkles' redraws); Bow's Do Nothing (Strategies) with Jr.'s Leap (9:
10 → 1): Mario's menu on its A + 110, 11 sparks on + 53; with the Close Call dodged: the roll on + 26, Mario's menu on + 94. Hallway - T1
×3-6: Bow's menu on the target A + 153-288, 32-71 draws; Bow's Do Nothing: the AI on + 13, the roll on + 67 / 83 / 68 (Slam / Claw /
Fire); a dodged Fire Breath: Mario's T2 menu on + 202, 3 draws. Jr.'s line: `scene_log.py HOLD=40 PAGE=2` from `sm_kpa83.st` (clean frame
440): in this scene the frame's step comes before the shake pairs (the fixture's `truth.s0` is one draw early on the frames without other
draws; the read is checked by the stream distance).

**End to end** (`tools/glpb/e2e_end.py` + `e2e_page.js`: the page module in a vm, fed the emulator's visible coin starts with +-0.3
frame jitter on a page clock; the runner presses the final A on the page's frame + a spread of -1 / 0 / 0 / +1; the bounce turns the best
of 3 action-command press schemes): see README.md "v316". `TRACE=` writes every tick; two traces are `fixtures/glpb_end_e2e.json` (test
2b replays them into the built page: the same pressed plans).

## v317: Glitchless - the risky Final Bowser: phase 1 with the lightning, phase 2 from Any%'s Charge reader

**Files.** `gl_bounce.js`: the stage lightning in every model (`o.ph` = [p130, p220] at the state's frame 0; `nbolts`, `bolt`: one
rand_int(359) per bolt first in its frame, as `fb2_live.js` fb2nb; `shift` moves the phases; the relock's kind 'bolts' with `opt.phs`, a
kind's own prior `ppr`); `ccRoll`: `spec.ev` (the turn's own draws on the lever + rel: Parakarry's reticle rand_int(58) on his target A + 19,
the shot's 8 sparks on the release + 9), `spec.menu` (a dodge carried to the next menu: + 101 / 83 / 134 after the roll, the state at its
start); `ccRows` / `ccPlan`: `spec.holds` (the target A that many frames before the release, each alike). `glpb_live.js`: `fb1` (from 'hw',
kind 'bolts', `gbFade`, `gbPhs`, `gbRelockBolts`), `fb2` (`gbChgProf`, `gbChgLock`, `gbFb2Set` / `Weigh` / `Plan` / `Next` / `Frame`,
`gbFb2Hp`, `gbFb2T1`); `charge_live.js`: `chgProfNow` / `chgArenaProf` ask `gbChgProf` (Glitchless: profile fb2 while phase 2 waits for its
T2 Charge, else none; undefined outside Glitchless: Any% as before), a Glitchless lock goes to `gbChgLock` (not `fb2Lock`), a no-lock to
`gbChgNoLock`, Any%'s Final Bowser trackers (`fb2Frame`, `fb2T5Watch`, `fb2AtkWatch`, the Hallway rearm) are skipped while it reads.

**Measured** (emulator JP; `tools/glpb/p1_run.py`, `p2_run.py`, `p1_load.py`; states `gl_end/mkend.py 2303 fp1 1 4 1`, `DD=1 BOSSHP=51 mkend.py
2304 fp2 10 4 2` with PUD=1 MAXHP=10): phase 1's bounces and Shell Shots count (99 → 84 after ×3 + 4); Parakarry's Shell Shot (abilities, 1
down) does 4; Bowser's phase 1 AI on the release + 61 (RandInt(80) / RandInt(60), no recover draw at 1 HP), the Close Call + 52 / 62 / 55,
the T2 menu + 101 / 83 after it (Body Slam / Claw: 214 / 206 from the release); his phase 1 T2: the Star Rod (no attack). Phase 2 from 51
HP: the "まだまだ" box on T1 (47 HP after the Shell Shot, under 50 %): its closing A + 9 is T1's AI (the recover check, RandInt(80) / (60));
Fire Breath hits on the AI + 57, Claw on + 64 (unguarded: 1 HP, the poison kills at the turn's end), so with Damage Dodge a guarded Fire
Breath leaves 1 HP (without it: 10, dead); T2's AI on the release + 62 (the Star Rod check RandInt(100), then the attack with T1's barred),
the Close Call + 55 / 62 / 52, Mario's T3 menu + 134 / 83 / 101 after it (fire: release + 251); T3 at 1 HP after the T2 Charge: 9, 8, 7, ...
on A + 45 + 27k, the cap rolls one frame before (v 60). The Charge: energy_in_out on its A + 13 / + 16 as Any%'s, with the bolts. Phase 1's
bolts: phases (70, 10) at the battle's load. `fixtures/glpb_fb_cc.json`: 20 / 20 Close Calls exact (phase 1: 8, phase 2: 12; releases on
the menu + 133..183).

**The read** (`tools/glpb/gl_fb2_read.js`): `fb2_route/t6_render.py` from the Glitchless T2 menu (b2/t6_menu.st: Mario 1 HP after a
guarded T1 Fire Breath, Parakarry, the Peach Beam used), seed 5a5a1234, through `t6_capsim.py`, fed to the built page in the Glitchless
category on Final Bowser phase 2: the reader triggered and locked (profile fb2), 55 pairs, 506 states with their phases - the true state
at the confirm + 61, its first coin and its phases among them (`fixtures/glpb_fb2_read.json`, test 2b).

**End to end** (`tools/glpb/e2e_fb.py` + `e2e_page.js`; Parakarry's stick held through every frame from his target A + 3 to the release; the
runner waits on the target screen): see README.md "v317". Bugs it found on the way: a carried anchor's window has to move on by its own
bolts (T2's truth was 8 draws past the window: T2 ×5 missed in about half the runs before, 17 / 18 after); the phase triples a frame apart (the fade, the clock's
rounding) are weighed by the unrounded count and, after a bounce, by the count it got.

## v320: Any% (English, Crooked Cartridge) on the runner's console attempt 12-18 18:29 - the banner was never looked at; fight 2's read; Kolorado read

The runner's clip (89 s, 60 fps; the page's panel overlaid top-left; an fp watch of gRandSeed 0x80074410 under the game picture, read with
`tools/seed_ocr.py --box 925,693,210,26` and 7 `--calib` frames: 5326 / 5351 pictures on the RNG stream). The runner: "one fight was a make
and one a fail, and Kolorado's tracker doesn't seem to work". No session log (the log buttons came in v319). The clip's four audio tracks
are one and the same game mix: no page beeps on it (no 880 / 1320 Hz square-wave series anywhere).

**What the page did:** nothing. The overlay reads "NOT LOCKED · watching for the banner", plan "–", from the first picture to the last,
through both banners. **Why:** `ECD.ban.region` (452, 222, 680 x 52) was measured on the runner's console capture, but the reads sampled it
through `shkBox`, which takes *render* px (game picture at x 310, 3 px a game px) and maps them onto the capture with `chgMap`: the box
landed 26 px left, 9 px up and 9 % too big. Sampled there, no picture of either banner scores over 0.30 (the gate is 0.3 with 12 glyphs;
where the banner is, they score 0.50-0.73 with all 23). test_v307 3a never saw it: it painted the clip through the same `shkBox`, so the
page read back exactly what was painted. **Fix:** `ecBox` maps console px through the runner's own area adjustment only (chgMap against its
default CHG_MAP0): the identity at the defaults, and it still follows the Charge area's dx / dy / scale. test_v307 now paints the pictures
at the capture px the clip has them.

| | fight 1 (top-left, jump): the **make** | fight 2 (top-right, hammer): the **fail** |
|---|---|---|
| the banner off the clip (the page's code path, its region where the capture has it) | 37 pictures at rest -> 35 frames (4-38), 1 hit, seed after frame 38 **11cb5053 = the watch**; frame 39 under the load (48 draws: 1 world draw) | 38 pictures -> 34 frames (frame 22 never seen), 1 hit, **no seed fits** with v319's verify; with GMAX 16 **17acfc90 = the watch** |
| the watch after the banner | the coin 19 ticks after L (then 67, 115, ...), the jump's stars on 28, the rolls on tick **424** | two readings fit every watched seed: coin 23 ticks after L, rolls on tick 317 (frame 39: 10 world draws), or the coin in frame 39 (9), rolls on 318 |
| the runner's final A (rolls - 122) | tick **302**: rolls **25, 3** (Spike Top < 60, Lava Bubble < 50): all fled ("NICE NICE") | tick **195** / 196: rolls **3, 63**: the second Spike Top stayed ("NICE" once) |
| beep | none (no read) | none (no read) |
| what the fixed page plans (no coin read) | Aim 95 %: tick 1263 (37.6 s, p 0.96); Aim 80 %: tick 313 (p 0.83); the true state flees on both. The runner's 302 had p 0.80 on these states: a blind press that came in | Aim 95 %: tick 336 (7.6 s, p 0.97); both readings flee there (50, 34 / 47, 50). The runner's 195 had p 0.45 |
| tick -> picture offset D (the README v307 convention, (R1 - L) // 2 + 1 - TR) | 3 (v307's clip: 2) | 1 or 0 (v307's clip: 3) |

So the make was a blind press with ~80 % odds and the fail one with ~45 %; neither press had a beep behind it, because the page never got
a banner. Nothing in the read or the carry was wrong once the page looks where the banner is (the live page on the clip's own frames:
`ecSeen` 0.64 / 0.55, both seeds, the plans above).

**Fight 2's banner after fight 1's make:** from fight 1's battle on, the room draws 4-11 times a frame on top of the step (the watch:
5-12 a frame through fight 2's walk and banner; 1 a frame before fight 1). verify()'s span with 3 a frame is 1..52 draws between two
frames read; fight 2's banner had a frame never seen (58 draws): no seed. `EC_FR.GMAX` 16 (1..78; the chain still reads to one seed on both
fights, and on v307's clips). The carry follows: `seedsOf` takes the chain's least gap as its floor (a gap is a coin only above it; with a
floor of 2+ no tick is ruled out), and the frames not read draw the chain's own spread of world draws (`wx`: frame 39 here 4..11, weighted
by how often the read frames drew each; 384 states) instead of 0-2 (which never held the true state: test 1g).

**Fight 1's coin:** its true battle-coin phase is one the banner's gaps rule out (no coin draw 24 or 48 ticks before it: the gaps there are
1). A ruled-out tick now keeps `WR` 0.03 instead of nothing, so the true state is on the list; the coin read cannot part phases a tick apart
(its tolerance is 1.5 pictures), and the rolls of a phase a tick off are the same until a coin's 24 / 48 turns differently.

**D moves:** on this clip D (the tick -> picture offset after the banner's last frame) is 3 after the jump and 1 or 0 after the hammer;
v307's clips gave 2 and 3. The plan keeps +-1 of doubt on D; a D 2-3 off puts the press 2-3 frames off the planned tick. Not fixed here
(4 measurements, no pattern); the battle coin's spin starts would be the place to measure it per fight.

### Kolorado (row 1): read now
MSG 0x1000EF page 1 (US) `[Style right][Size 48,48][Shake][PrintRising]Yaaaah!!!`: 9 shaking glyphs, 18 draws a frame, 5 frames with B held
(28 19 19 19 19 draws on this clip as on 22:55). PrintRising raises the line through the bubble's top: on this clip all 9 glyphs are whole
on one picture (v1524) and the rest are clipped (bottoms on v1520 / 1522, tops on v1526 / 1528), but **every glyph's bottom edge is inside
the bubble on all 5 frames**, two levels 3 capture px apart: the glyph's y bit (45 / 45 right against the watch; the level frame, all 9 the
same, gives none). x is not read (a clipped glyph's centroid moves with the clip). `ECM.kolLook` (the bubble's rows, dark px inside the 9
glyph columns 97 %+, 7+ glyphs, two bottom levels 2-4 px apart), `kolFrames`, `kolCons` (frame j's glyph k: draw 19 j + 2 k + 2), the
2^32 search on the workers, `kolCheck` -> **one seed: a826873d after his line = the watch**. The next page's text ("What's wrong with this
rock?") and the empty bubble are refused.

It carries to **fight 1's banner** (888 draws on this clip; the window `KOL.WIN` 8000): the banner's seeds within the window are kept (the
rest dropped), and when the banner alone gives none or too many, every seed in the window is tried at the banner's anchor (17 ms). The row:
"watching for his "Yaaaah!!!" (optional: the banners read without it)" -> "read ✓ (seed) · carries to fight 1's banner" -> "read ✓ (seed)
· fight 1's banner N draws on ✓". Click row 1 to watch again. Logs `ecKolSeen`, `ecKolFrames`, `ecKolSearch`, `ecKolRead`, `ecKolCarry`,
`ecKolFallback`. On v307's 22:55 clip only 2-4 glyphs were whole; whether their bottoms were all in the bubble there is not known (that clip
is not kept), so a run whose line rises faster may read fewer bits (27 needed; the row then says "not read", which costs nothing).

### Tests
`test_v320_encc_1829.js` (fixtures `fixtures/encc_ban_c.json.gz` fight 1, `encc_ban_d.json.gz` fight 2: the banner region at console px,
4-bit, every distinct picture, and the watch's truth; `encc_kol_c.json.gz`: Kolorado's region at the page's sample size; built by
`charge_live/tools/encc_fixture_1829.py`): 1a-1g the banners (fight 2 none with v319's span, one with 16; the true states; the runner's rolls;
the plans; the old 0-2 world draws), 2a-2e Kolorado (the bits vs the watch, the seed, 888 draws to the banner, the banner from the window
alone), 3a-3e the page (ecBox at the default map and with dx; Kolorado's row; fight 1 read and carried; fight 2 read and planned; the log).
Also run: test_v307_en_cc (3a now paints at capture px), test_v294_layout, test_setup_check, test_v302 / v312 / v316 / v317 Glitchless: ok.

### Not checked on console yet
1. The page live with `ecBox` (the clip's own frames through the built page read both banners and Kolorado; the runner's capture may differ).
2. The battle coin's spin read (CPH) in these fights: the clip's frames fed through the page gave no spin starts (a fresh page has no coin
   box set), so the plans above are without it (fight 1 at Aim 95 % then waits ~38 s; with the true coin ticks fed in as spin starts the plan moves to tick 316, p 0.98, where the true state flees).
3. D (above), the beep's time base.
4. Kolorado on other runs (how fast the line rises with B held).

## v321: Any% (English, Crooked Cartridge) - the runner's v320 runs 12-19 08:35 and 08:39: late moves, D after a make, frame 39, the strip, Kolorado's click

Two v320 runs with their session logs. 08:35's video has no seed watch; 08:39's does (`tools/seed_ocr.py --box 925,693,210,26`, 7 `--calib`
frames, 5213 / 5241 on the stream). On both clips one audio mix (tracks 0 / 3) carries the page's beeps (880 Hz, 880 Hz, 1320 Hz, 500 ms apart).
`ecPressed` is logged 400 ms after the planned press by a fixed rule (`tPress + 400`), not by reading a press: the "~405 ms" means nothing.

| | Kolorado | fight 1 | fight 2 |
|---|---|---|---|
| 08:35 | e453d6e0, 45 bits; 738 draws to the banner | **fail.** Banner re-read off the clip = the log (b20da966 -> 9355a9c6, frame 39 read). The coin's spin starts fit **phase 44 only** (D 2; its last fit 1.82). Planned 290 (21, 34), then at 2 coin starts **moved to 226 (30, 11), 1.8 s ahead**: both flee on the true state. All three beeps of the move are on the audio (50.74 / 51.25 / 51.74 s), but the runner stayed on the target screen and pressed **9.1 s later** (the box closes on picture 3654): ticks 494 / 496 give 66, 43 / 91, 0 - **the Spike Top stayed, the Lava Bubble fled**, as on the clip. | make (A 188, beeps 1.5 s ahead) |
| 08:39 | ced03c4c, 45 bits; 744 draws | **make.** Watch: coin phase 21, frame 39 one world draw, the rolls on tick 476: the runner's A **354 = the plan**, rolls 9, 29. Plans 355 -> 288 -> 354 (4.5 s ahead). | **fail.** Watch: A **259 / 260**, rolls **61, 22** (the first Spike Top stayed). Read = the log = the watch (1cc27606 after frame 38; the clip shows every banner frame, the page missed three: 52 dropped frames in the setup check). The true states (coin 16 or 40, frame 39 **9** world draws) give **68, 43 at the planned 256**: a fail even on time. Plans 512 -> 511 -> 525 -> 351 -> **256 at coin start 6, 1.5 s ahead**; 351 (48, 31) and 512 (6, 43) flee on them. |

**Why 256:** the coin's spin starts sit at coin tick + D. In 08:39's fight 1 they sat at the true ticks + 2.3-2.6 (model D 2); in fight 2 at
the true ticks **- 1.2 to - 1.5** (model D 3). Weighed at D 3, the coin favoured the phases ~4 ticks off, and moved the plan late onto a
tick that fails on the truth. 18:29's fight 2 (also after a make) was low too (v320: 2-3 under v307's 3); 08:35's fight 2 (after a fail, no
world draws) made it on D 3. The other half: frame 39 (under the load's black, not read) draws **1 + two frames' world draws** on console
(v307 b, 18:29 f1, 08:39 f1: 1 with no world draws; 18:29 f2: 9-10, 08:39 f2: 8-9 with 4 a frame), which v307 (0-2) and v320 (one
frame's) did not hold; with them in, the true state was ~0 % of 08:39 fight 2's weight.

**Fixes** (`encc_model.js`, `encc_live.js`):
- `seedsOf`: frame 39 not read (pre 1) draws 1 + the read frames' world draws twice (gap - 1, counted + 0.5, convolved; the values beside
  keep 0.1).
- `ECM.weighD`: the coin's starts fit D with the phase (D0 - 5 .. D0 + 3, a prior falling from D0; DFIT.MIN 3 read starts), and the
  beep's time base uses the fitted states' own offset (`EC.Dt`, a quarter frame). Fight 2 after a make (the banner's gap floor 2+) starts
  from **`ENV.f2make` D 0 with 2 frames of doubt** (`DSP2`). On 08:39 fight 2 the true states then hold 29-45 % from 3 coin starts on and
  every plan flees on them (v320's weighing: 1189 / 556 at the same starts, 556 a fail). The fits are logged (`ecDfit`).
- **No late moves:** a plan's first beep is `FIRST_LEAD_MS` (1.5 s) ahead at least, a move's `MOVE_LEAD_MS` (2.5 s); a plan moves only when
  its own frame has fallen under the Aim on the new weights and the new one is `MOVE_GAIN` (0.05) better, or to an earlier frame that
  still reaches the Aim; else it is kept (`ecPlanKept`, with why) and, before its first beep, re-timed when the fitted D moves its picture
  (`ecRetime`). A move says **MOVED** on the plan line for 3 s. Replayed on the page with 08:35's logged coin starts: 290 -> 289 (4.4 s
  ahead) instead of 226 (1.8 s).
- **The strip** (`#ec-strip`, fixed 56 px, `ecStrip`): the planned fight's ticks 75 before to 45 after the beeped one, coloured by the
  all-flee chance with the press spread (green: the Aim, amber: half of it, red: under), the beeped tick boxed in gold, a white line for
  now (on the beep's clock): press when it reaches the gold box, on the last beep.
- **Kolorado's row:** the click was taken (08:39's log: `ecRoute` row 0) but showed nothing while his row already watched, and with the
  route on fight 2 his line was never looked at. A click now clears his read and carry, puts the route back on fight 1 (its banner
  watched), says so on the row and lights its head; the route rows show a pointer.

Tests: `test_v321_encc_runs.js` (fixtures `fixtures/encc_ban_e/f/g.json.gz`, built by `charge_live/tools/encc_fixture_0835_0839.py`: the
banner region, the truth, the log's coin starts and plans): 1e-1g the reads, 2a-2b 08:35 (phase 44 only; the video's press and outcome),
3a-3b 08:39 (v320 vs v321 weighing), 4e / 4g the page replaying each run's banner and coin starts on the clip's clock (leads, moves, the last
plan on the truth), 4es / 4gs the strip and the panel's height, 4k Kolorado's click. test_v320 1c / 1e follow the new frame-39 model (1c's
Aim 80 % no-coin plan now lands where the true state, whose coin phase the gaps rule out, fails: reported, not asserted). Also run:
test_v307, v320, v294 layout, setup_check, v302 / v312 / v316 / v317: ok.

**Not checked on console yet:** D after a make (two fights, one coin-measured); the frame-39 model on more banners; the move rules live; the
strip's now line against the console (it uses the beep's clock); the runner's 52 dropped frames (the setup check's warning) cost three
banner frames on 08:39 fight 2 - the read held.

## v322: Any% (No ACE) Ultra Boots on console 12-19 08:55 (v320, won): T2's plan stood on T1's aura split alone; T6's fast beeps get a warning; the T7 wait measured

The runner: "won again but phase 2 was messy. the bounce wait was long, and turn 2 and 3 did not work as planned. the turn 6 close call
happened very fast which i like, but it caught me off gaurd since im used to waiting for a while". Log e1253440 (994 events), clip
2026-12-19 08-42-18.mkv (no seed watch; the input display's A gives the presses: video = log - 1.39 s). `test_v322_fb_0855.js`, fixture
`fixtures/console_1219_0855_fb.json.gz` (`tools/fixture_1219_0855.py`: 170 events, the Charges' lock seeds, the clip's readings).

### Phase 2, turn by turn (log seconds)

| Turn | Planned | Happened (log, clip) | Cause |
|---|---|---|---|
| T1 Cloud Nine skip | 396 (fresh stream lock, 85%) | 396.31; Bowser's claw missed | as planned |
| T2 Charge, Do Nothing | carried lock 670.3 (5758 of 6828 matched, doubt 0.06); plan 671.4 on 808 (808-809, 88%, pp 0.91) | read 807.39 (works on the table, 806-809); the A on the clip sits with T1 / T4 / T6 / T7's against their plans (offsets -1.38 / -1.378 / -1.345 / -1.398 / -1.426 s); Bowser's Body Slam hit (guarded "Nice", 15, Mario 0 HP), the Life Shroom | the states, not the press: the lock's own full read (this Charge's fits and the aura pattern over T1's and T2's rays, fb14Joint) was stopped at the joint 2.0 s before the press (`fb14CarryFreshHeld`, v205's quiet rule: doubt 0.08 < 0.1, press within 3 s), so the plan stood on T1's splits alone |
| T3 Jelly, Do Nothing | no plan: T3's re-lock from T2's Charge with the hit fitted nothing (`fb14Relock` doubt 0.997, `fb14NoEdge`; a 1.9 s long task there) | pressed unplanned on 1654; Bowser's claw missed (blind ~50%) | downstream of T2: the carried states were off |
| T4 Charge, Do Nothing | T4's Charge matched 0 of 526 carried (`fb14Check`), fresh lock 102fc6e6, plan 372 (85%, doubt 0) | 370.98; Peach next | as planned (fresh lock) |
| T6 Charge, Do Nothing | trigger 750.34, lock 752.80 (25 states), plan 752.93 on k 144 (68%, pp 0.86) as `fb2DnHoldLast` (1520 ms to the press) | 144.13; Fire Breath, Close Call | as planned; its first beep came 0.4-0.5 s after the plan |
| T7 Power Bounce | see below | 1191.31 (edge, works); the fight won | as planned, after 27 s on the target screen |

The seeds were right all along: T1 -> T2 1235, T2 -> T4 3058, T4 -> T6 11906 steps on one RNG stream. So the T2 states' other parts
(aura split, lightning phases, coin) did not hold the game's: T3's re-lock and T4's carry both found nothing. Without a seed watch the
true split is not known; the page tracker replayed on the log's captures and coin (T1 fresh, T2 carried, with / without the joint, T1 on its
stream) gives 808 only 22-47% (a Body Slam hit the commonest outcome there) where live claimed 88%, and different T2 plans (779-851): the
88% rested on the particular states of the narrowed carry. Earlier runs pressed T2 13-14 s after its Charge, so its full read was in by
the press; this one pressed 6.7 s after it.

**Fix (fb14_live.js).** `fb14Refine` with `carryFresh` sets `FB14.freshPend` (cleared, logged `fb14FreshPendEnd`, when the read ends);
`fb14Plan` on T2 / T4 waits for it ("WAIT on Lakilester's Do Nothing: T2's Charge is being checked against T1's"; `fb14HoldForFresh`) up to
`FB14_FRESH_WAIT_MS` (4 s) after it began (`fb14FreshWaitOver`), then plans as before (v205's quiet rule still guards a read that comes in
later). On 08:55 the read was at the joint 1.5 s after the lock: about a second more on the Strategies screen. `window.__fb14NoFreshWait`: v320.

### T6: fast, with a warning (fb2_live.js, page_template.html)

The fast plan stays (v273's "plan the held frame before it passes"). The warning comes first:
- On the T6 (or backup T7) Super Charge's trigger the page plays the lead-in cue (`FB2_LEAD_CUE`: two short 494 Hz tones 140 ms apart, unlike
  the 880 / 1320 Hz countdown; not a tracked series, so no beep guard or STOP sees it), logged `fb2LeadIn` why trigger.
- The strip banner (the existing `stripState` banner) says "GET READY on Do Nothing: beeps in about 3 s (as soon as the Charge locks) · press
  A on the 3rd", counting down from the trigger (`FB2_LEAD_EST_MS` 3.2 s: trigger -> lock 2.5 s, lock -> first beep 0.5-0.6 s), "the beeps wait for
  the lightning (up to N s)" while a plan is held, and nothing once the plan's own countdown shows (`fb2LeadBanner`).
- The T6 wait words (`FB2_WAIT`) say the beeps can start as soon as it locks.
- A plan whose first beep is under `FB2_LEAD_SOON_MS` (1.5 s) away is `fast`: the headline reads "NOW: Press A on the last beep", and the
  cue plays again (why plan) when the trigger's is over `FB2_LEAD_REPEAT_MS` (6 s) old. `window.__fb2NoLead` turns all of it off.

### T7: the bounce wait

Dodge seen 759.2 s; the target screen opened ~762.4 s (clip 761); the press 789.64 s: 27 s on the target screen, 30.5 s after the dodge.
The T7 states came from T6's read-shift spread (17826 -> 1500 drawn); 758.6-767.0 s "No edge": the next second's frames gave 6+ to
15-50% (`fb2NoEdge`, pp7 0.17-0.37). 767.7 s: the look-ahead found 1058 (63%, horizon 1233; held as unsure, pp7 0.81). 770.9 s: 1058 planned
(67%, pp 0.90), 1059 at 772.7 s; the bolt read at 775.65 s left 1190 best (unsure 76%), planned 776.3 s at 86%, then 91-94% (24 -> 4 states)
as the lightning came in, pressed on it. The wait is the information's, not the page's speed: every T7 plan pass took 1-17 ms, the rows
were worked out once (`fb2T7Working` at 757.3 s). The trade it made: 1058 at 67% (press 784.9 s) or 1190 at 86-94% (789.3 s), 4.4 s for
~0.2. A smaller aim is not there: 6 is the route's minimum after a 5 cap in phase 1 (Settings: fbp1cap). Not changed on one log; with a
seed watch the 1059 -> 1190 move after the bolt read could be checked.

### Also in the log

Long tasks: 1883 ms at T3's re-lock (`fb14NoEdge`, no plan then), 843 ms at Jr. Troopa's shaking-line search, 150-250 ms elsewhere
(T7's bolt reads 154-160 ms). `chargeNotSeen` 14 (Duplighost / Jr. / Hallway arena re-arms and the T3 Jelly burst, `fb14BurstJelly`: by
design), `chargeFalseTrigger` 3 (two at the start, one on the Jelly). `boltReadDrop` 8 (frames / held over a press / camera / menu). Frame gaps
warned 5 times early in the run (22-27 ms), none in Final Bowser. The page's T2 attack read said no class for the Body Slam (`fb14Attack` cls
null); the hit itself was read (`fb14Hit`).

### Not done / untested on console

- The T2 / T4 wait for the carried lock's read: replayed only as logic (test 2c); whether the joint fit would have planned a working frame
  on 08:55 is not known (the replays do not reproduce the live narrow carry).
- The lead-in cue's sound and the banner's wording on the runner's setup (only the page's own events and text are tested).
- T3's 1.9 s re-lock task (not sliced).

Tests on v322: test_v322_fb_0855 (new: 1 the log - one stream, T2's plan / read / hit and the held read, the clip's A offsets, T3 / T4 after the
hit, T6's timing, T7's wait; 2 the page - T6's trigger cue and banner, a fast plan's NOW, T2's wait for the carried lock's read; 3 T6's capture
replayed: a plan, the cue only when fast).

## v323: Glitchless - console line reads (B held, mashed, dropped frames), one panel, the Normal / Risky route tabs, the Spook's Quick mode

**The reads** (12-19 clips; truth = the seed the runner's clips show under the game picture at (860,690)-(1140,722), read by template OCR):

| clip | v320 live | why | v323 read | truth |
|---|---|---|---|---|
| Lantern Ghost 1 (B held) | pictures 2, no seed fits | whole for 1-2 game frames, then the fade | 'print': ab898608 | no overlay |
| Lantern Ghost 2 (B held) | pictures 2, no seed fits | same | 'print': 3f44d03 | overlay 24 draws on |
| General Guy (B held) | pictures 1 | 1.5 game frames shown (9 abs bits) | none (correct: none fits) | 9fb6998a |
| Lava Piranha 1 | 1 seed (wide) | the dropped frames | 'whole': 68540e10 | no overlay |
| Lava Piranha 2 | 2 hits, 0 seeds | same | 'whole': 1e508b20 | overlay 395 on |
| Lava Piranha 3 | 1 seed (wide) | same | 'whole': e7ab5c69 | overlay 372 on |
| Crystal King (mashed) | never started | best picture 39/42 at 0.62 (the gate 38 at 0.6) | 'print': 6f892063 | no overlay |

The region and the capture mapping were checked (synthetic x 486 -> capture 464, as on the clips): not the cause. The watcher keeps a ring
of the line's last 1.5 s of pictures with 3+ glyphs (GB_RING). A read starts on 80 % of the glyphs at score 0.5 (was 90 % / 0.6), or when a line
that printed 70 %+ of its glyphs closes without passing that gate. gbReadPlans orders the reads: 'whole' (8+ whole pictures, all glyphs
every frame), 'print' (the drawn glyphs 0..k, SHK.plan's own lists), 'print skip', 'whole by time' (v316's). Each read is deduplicated
(gbDedup: consecutive pictures whose absolute bits agree on 90 %+ of 8+ shared bits are one game frame) and relabelled a frame apart. The
next read is tried when the solve gives none or more than 4. The page's anchor is on the last picture used, so on the v312 held render it is
0-3 frames past the old read's (which dropped the last two pictures).

**The panels**: `body.cat-gl main > section.gl-only { display: block !important }` beat the hidden attribute, so the Spook panel always
showed. Now only the current fight's panel shows, at a fixed 470 px (600 px under 620 px wide); the bounce panel's status is a fixed 9 em box.

**The route tabs** (#gb-route, 'tot-gb-route'; v312's 'tot-gb-lp' = bow opens on Risky): Normal = Lava Piranha with Watt, Jr. Troopa /
Hallway Bowser / Final Bowser as the runner's safe RTA plan (notes, no beeps); Risky = Lava Piranha with Bow, the v316 / v317 plans. Huff N.
Puff (Normal = Parakarry, Risky = Sushie) is not on the route yet.

**The Spook's speed** (logs 09:14 / 09:17): laugh -> the search 4.3 s (under the walk); the battle's menu -> the table 3.1-4.2 s; the
first plan on 2-3 coin starts (top 26-51 %) 23 / 46 s out, moved to 2.4 / 6.4 s once the coin settled; the press 10.7 s after the menu.
Simulated (glh2/simq.js, 72 seeds, the default press spread, mash 50 %; wait from the menu median / 90th pct, 3 plants / all 4):

| | B held | held laugh |
|---|---|---|
| Fast 3 s | 3.5 / 4.1 s, 58 / 29 % | 3.5 / 4.2 s, 65 / 36 % |
| **Quick 6 s** (new) | 4.8 / 6.8 s, 74 / 39 % | 4.9 / 7.1 s, 77 / 40 % |
| Quick 8 s | 6.4 / 8.1 s, 79 / 43 % | 4.9 / 7.8 s, 79 / 39 % |
| 80 % in 8 s, else the best | 6.4 / 7.9 s, 78 / 45 % | 4.9 / 7.6 s, 78 / 45 % |
| Consistent 80 % | 10 / 27 s, 89 / 49 % | 11 / 27 s, 91 / 54 % |

The limit is the Spook itself: with the meter at 50 % a frame works for all 3 plants 1 in 8, and a +-1 frame press needs a run of such
frames, which come about 10 s apart. Quick uses Fast's small table (its window only), so the table no longer costs 3-4 s.

**Lava Piranha's relocks** (09:20 / 09:24 logs; the overlay on lp3): the T1 menus sit ~550-1700 draws after the line, inside the relock
window, but the window is the whole [0, 20000] (no measured line -> menu draws for these fights), 100k candidates with the coin's phases,
against 3-7 starts a console menu gives (the coin's phase detector emits starts only once locked, ~3 s into a menu). top stays 0.3 %. The
fix is a measured line -> first menu window (as Jr. Troopa's xs), not yet done.

**Research (not built)**:
- General Guy's Star Storm (battle/move/star_power/star_storm.c): 20 shooting stars, one every 5 frames, each from 4 gRandSeed draws in a
  row: x = -50 - rand_int(200), z = rand_int(40), the landing x + rand_int(50) + 200, the speed rand_int(10) + 7 (~22 bits a star). It is
  readable in principle (two stars over-determine a seed), but it needs the enemies-view camera calibrated on renders, star tracking
  through ShakeCam's shakes every 7 frames and Skolar's flashes, and the draws between stars counted. Holding General Guy's box open is
  the cheap fix: the held line reads (v312's renders).
- Chapter 7's snow: fx_snowfall (effects/snowfall.c, pra_32 and the sam maps) draws only when it is made, and from effect_rand_int, a separate
  PRNG (effect_prng_seed), never gRandSeed. The Shiver Snowfield battle stages' hanging snowflakes spin after RandInt(30) + 30 frames
  (gRandSeed, ~5 bits a spin, 4 flakes), but no route fight is on those stages; Crystal King's stage (pra) and pra_32's scene draw none.
- Huff N. Puff's Charge (emulator render: battle 0x1900 with Super Boots, Power Bounce, Mega Rush, S.Jump Charge; T1 Charge from the Jump
  list): the battle camera frames Mario as in Any%'s fights. The rays are yellow-white against blue sky above and a yellow-cream cloud
  floor below, so they read well only on the sky half. No Tuff Puffs at T1. Any%'s reader has not been tried on these renders yet.

## v324: Glitchless - Lava Piranha's line -> first menu window; Huff N. Puff's notes on the route

**The window**: GBF.lp.lineX = [165, 240] extra draws; after a line read the first stretch relocks in gbWin's window from the anchor
picture's time (anchorF = the last chain picture's time, ax = lineX), later stretches as before (xs none: [0, 20000], or a carried lock).
Measured with the overlay (anchor + 38 on the anchor frame's end; E(t) = draws since the anchor - frames since, steady through the menu):
lp2 E 220-227, lp3 182-189 (a few coin draws in each). The 09:24 log's starts replayed (`fixtures/console_v323/lp3_starts.json`: the starts,
the v323 anchor 7eb42387, its time; the truth 340 +-6 from the clip-to-log time map): the line window [321, 410] (450 candidates) - top 344 at
44 % after 14 starts (19 % after 8; 73-79 % with LAT 2-7: the timing is not the limit); [0, 20000] (100005) - 0.9 % at 306. 09:21's first
menu gave one start that drew (the coin's phase detector locks ~3 s into a menu), so it cannot lock either way: short console menus remain
the limit; a carried lock (90 %+) still narrows the next menus.

**Huff N. Puff** (GB_ORDER after General Guy; flo_21): notes only (infoN: the Parakarry plan; infoR: the Sushie plan, 31.8 %), from the route
tab. Not built: the T1 Charge read (the rays on Flower Fields' sky / cloud floor: v323 research), the HP / block / Tuff Puff model.
