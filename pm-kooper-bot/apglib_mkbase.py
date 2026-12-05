"""Base states for the library/planner from the rebuilt route's u_top22.st:
  OUTDIR/ah22.st  u_top22 + WAIT idle steps (default 47: puts the Super Block sparkle at the Goombario capture's
                  phase) + the two route3 swings  (= heaplog_goombario.json's start, sparkle-phase aligned)
  OUTDIR/ub.st    ah22 + walk under the Super Block (-115, -112) + 60 idle steps (all walking dust gone)
usage: apglib_mkbase.py U_TOP22.st OUTDIR [WAIT]"""
import sys
from apglib import *
R = Rec(dbg=False); R.load(sys.argv[1])
for i in range(int(sys.argv[3]) if len(sys.argv) > 3 else 47): R.step()
for k in range(2):
    for i in range(2): R.step(B, 0, 0, 2)
    for i in range(22): R.step()
R.e.save(sys.argv[2] + '/ah22.st'); R.step()
do(R, ('goto', TX, TZ))
for i in range(60): R.step()
print('ub at', R.player(), 'steps', R.nstep, flush=True)
R.e.save(sys.argv[2] + '/ub.st'); R.step()
