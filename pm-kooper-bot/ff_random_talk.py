"""Does control during Bub-ulb's talk (Forever Forest seed dupe, JP) give a second seed without leaving the room?
From the runner state at Bub-ulb (inputDisabledCount -1; ff_window.py writes it), do the pause trick, then 600 frames
of random input: A with probability p per frame (p in 0.05..0.5), and in 30% of the runs random stick moves too.
Records the most seeds held during the run and the final flag.  usage: ff_random_talk.py SEED N
Appends to data/ff_seed/random_talk.jsonl."""
import sys, os, json, random
from fflib import *
import ff_dupe

seed, N = int(sys.argv[1]), int(sys.argv[2])
e = Emu('pm-jp.z64', '/dev/shm/pmbot/ffrnd%d' % seed)
e.load('/dev/shm/pmbot/ffwin_ready.st')
ff_dupe.pause_trick(e, lambda b, x, y: e.step(b, x, y, 2))
e.save('/dev/shm/pmbot/ffrnd_trick%d.st' % seed)
os.makedirs('data/ff_seed', exist_ok=True)
for t in range(N):
    rng = random.Random(seed * 1000 + t)
    e.load('/dev/shm/pmbot/ffrnd_trick%d.st' % seed)
    p = rng.choice([0.05, 0.1, 0.2, 0.3, 0.5]); mv = rng.random() < 0.3
    mx = 0
    for f in range(600):
        x, y = rng.choice([(0, 0), (60, 0), (-60, 0), (0, 60), (0, -60)]) if mv else (0, 0)
        e.step(A if rng.random() < p else 0, x, y, 2)
        mx = max(mx, n_seed3(e))
    r = dict(seed=seed, t=t, p=p, stick=mv, max_seeds=mx, flag=seed3_flag(e), map=where(e)[:2])
    print(r, flush=True)
    with open('data/ff_seed/random_talk.jsonl', 'a') as f: f.write(json.dumps(r) + '\n')
