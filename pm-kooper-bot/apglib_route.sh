#!/bin/bash
# Rebuild the real-route omo_11 states from apglib_mkstate.py's omo10_saveload.st (idle 210 -> omo_10 west exit ->
# route2 -> route3 with the Shy Guy dodge). Stage states (u_top22.st, o_under_block.st, ...) go to $W/stages.
# usage: apglib_route.sh W   (cwd-independent; runs in /tmp/claude-0/pm/bot1)
cd /tmp/claude-0/pm/bot1; export M64P_DATA=/usr/share/games/mupen64plus PYTHONPATH=.
W=$1; mkdir -p $W/stages; R=/home/user/papermarioglitches/pm-kooper-bot
[ -f $W/e1.st ] || START10=$W/omo10_saveload.st WAIT10=${WAIT10:-210} timeout 900 python3 $R/omo10_to_omo11.py $W/e1.st 2>&1 | grep -v core: | tail -2
[ -f $W/h.st ] || START=$W/e1.st timeout 900 python3 $R/omo11_route2.py $W/h.st 2>&1 | grep -v core: | tail -3
timeout 1500 python3 $R/apglib_route3.py $W/h.st $W/ub.st $W/stages ${DELAY:-0} 2>&1 | grep -v core: | tail -12
ls $W $W/stages
