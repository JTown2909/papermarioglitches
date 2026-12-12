#!/bin/sh
# Rebuild the Forever Forest seed-dupe start states in /dev/shm/seedstates (they live in RAM and are lost on restart).
set -e
cd "$(dirname "$0")"
mkdir -p /dev/shm/seedstates /dev/shm/pmbot
NOK14=states/nok14_start_goombario.st PRA_MAP=mac_00 PRA_AREA=1 PRA_ENTRY=1 PARTNER=7 GB_SET="0=15" STATE_SUFFIX=_ff \
  PM_TMP=/dev/shm/pmbot/ff python3 make_state_room.py > /dev/null 2>&1
mv states/mac00_e1_ff.st /dev/shm/seedstates/mac00_e1_ff.st
python3 ff_make_state.py 2>&1 | grep -v '^core' | tail -1
