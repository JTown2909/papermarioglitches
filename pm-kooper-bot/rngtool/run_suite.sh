#!/bin/bash
# The Time Out Timer test suite (build first: python3 build_page.py; and python3 powerbounce/build_hpbm.py for test_hpbm),
# one test at a time so the CPU stays free (the seed search and the stall checks are timing-sensitive under load).
# Every test_*.js here, in charge_live/ and in high_caps/ (v338) runs except the HARNESS drivers below (each skips, exit 77, when run
# without its inputs since v338). Prints one line per test (PASS / FAIL /
# SKIP and the last output line); full output in $OUT/<test>.txt. Exit code 77 = SKIP: an input that is not on this
# machine (a user log or video upload), named in the output. Ends with the counts; exits 1 if any test failed.
#
# HARNESS drivers (not run here: they take arguments or emulator footage, and are run by these scripts):
#   test_fb14_page, test_fb14_live   fb2_route/fb14_e2e.py (Final Bowser phase 2, emulator -> capture -> page -> presses)
#   test_fb2_page                    a served folder of T6-T7 capture frames (fb2_route renders; see its usage line)
#   test_jr_page                     jr_charge/jc_e2e_page.py
#   test_dup_page                    dup_charge/dc_e2e_press.py
#   test_charge_clips, test_charge_feed   charge_live/ clip and capture-feed tools (a served folder of frames)
#   test_replay_log LOG              a user log replayed (run below for each log that is on this machine)
#   test_cam, test_cam2..4, test_press_sim   footage from rec_video_menu.py / rec_video_confirm.py in /dev/shm/pmbot
export PAGE=${PAGE:-/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html}  # the tests that take PAGE= (no default of their own)
OUT=${OUT:-/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/suite}; mkdir -p "$OUT"; cd "$(dirname "$0")"
HARNESS=" test_fb14_page test_fb14_live test_fb2_page test_jr_page test_dup_page test_charge_clips test_charge_feed test_replay_log test_cam test_cam2 test_cam3 test_cam4 test_press_sim "
T=$(ls test_*.js charge_live/test_*.js high_caps/test_*.js | sed 's/\.js$//' | while read t; do case "$HARNESS" in *" $(basename $t) "*) ;; *) echo $t;; esac; done)
pass=0; fail=0; skip=0; failed=""
for t in ${ONLY:-$T}; do
  mkdir -p "$(dirname "$OUT/$t.txt")"; timeout ${TMAX:-2400} node $t.js > "$OUT/$t.txt" 2>&1; rc=$?
  if [ $rc = 0 ]; then s=PASS; pass=$((pass+1)); elif [ $rc = 77 ]; then s=SKIP; skip=$((skip+1)); else s=FAIL; fail=$((fail+1)); failed="$failed $t"; fi
  echo "$s $t rc=$rc :: $(tail -1 "$OUT/$t.txt" | cut -c1-160)"
done
if [ -z "$ONLY" ]; then
  TORCH=1 timeout ${TMAX:-2400} node test_maze_dup_page.js > "$OUT/test_maze_dup_page_torch.txt" 2>&1; rc=$?
  if [ $rc = 0 ]; then pass=$((pass+1)); s=PASS; else fail=$((fail+1)); failed="$failed test_maze_dup_page(TORCH=1)"; s=FAIL; fi
  echo "$s test_maze_dup_page TORCH=1 rc=$rc :: $(tail -1 "$OUT/test_maze_dup_page_torch.txt" | cut -c1-160)"
  # the two user log replays (run 2 must lock at 1379.7 s, run 3 at 655.7 s on 52467bd0), when the logs are on this machine
  U=/root/.claude/uploads/4de37507-9387-5f1e-bab5-10167305f887
  for L in $U/6de1b44c-timeout-timer-log-1793573065207.json $U/7d9e2092-timeout-timer-log-1793580159724.json; do
    if [ ! -f "$L" ]; then skip=$((skip+1)); echo "SKIP replay $(basename $L) :: the log is not on this machine"; continue; fi
    timeout ${TMAX:-2400} node test_replay_log.js "$L" > "$OUT/replay_$(basename $L).txt" 2>&1; echo "replay $(basename $L) rc=$? :: $(grep -i lock "$OUT/replay_$(basename $L).txt" | head -3 | tr '\n' ' ' | cut -c1-240)"
  done
fi
echo "== $pass passed, $fail failed, $skip skipped${failed:+ ::$failed}"
[ $fail = 0 ]
