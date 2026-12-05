#!/bin/bash
# apglib_search.py with restarts after a game freeze (exit code 3). usage: apglib_searchloop.sh BASE SEED N OUT.jsonl
# (env passed through: MIX, GRID, INIT, WMAX, MAXA, VERIFY, SAVECAP)
cd /tmp/claude-0/pm/bot1; export M64P_DATA=/usr/share/games/mupen64plus PYTHONPATH=.
S=0
while :; do
  START_N=$S timeout 7200 python3 /home/user/papermarioglitches/pm-kooper-bot/apglib_search.py "$@" 2>&1 | grep -v core: >> $4.log
  rc=${PIPESTATUS[0]}
  [ $rc -eq 3 ] || break
  S=$(( $(tail -n 1 $4 | python3 -c 'import json,sys; print(json.loads(sys.stdin.read())["n"])') + 1 ))
done
