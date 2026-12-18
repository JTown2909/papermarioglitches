"""ChargeTime v314 (DIAGNOSTIC analysis): General Guy's tank-phase choice. general_guy.c EVS_TakeTurn: with the light bulb (ACTOR_ENEMY2)
alive and the partner not KO'd, RandInt(100) < 60 -> the lightning, else the bomb; no bulb -> the bomb, no roll. Emulator (gg_t5: the
tank phase's Mario menu, Power Bounce at A 0, Watt's Electro Dash on the tank at A 357, General Guy's first-Electro-Dash complaint):
the roll is drawn 27 frames after the A that closes his last text box, before that frame's step. Between Mario's chain and the roll
only the text boxes' printing draws rand_int(15) (79: "ムキィー!!" and the complaint), so the stream at a frame is the same whatever
the Watt menu's wait and the closing A, unless a box's printing moves across a coin draw (then the coin's own value changes).
gg_t5_template.json: those printing draws (frames after the chain's last hit) of the canonical run (Electro Dash's A on 357, A every
6 frames through the text). usage: gg_roll.py LOG.json (a run.py log of the canonical run) -> the predicted roll per frame vs the logs'"""
import sys, os, json
sys.path.insert(0, os.environ.get('PMBOT', '/tmp/claude-0/pm/bot1'))
from rngsim import rand_int
H = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(H, 'gg_t5_template.json'))); end = T['end']; tpl = {f: m for f, m in T['tpl']}
L = json.load(open(sys.argv[1]))['log']; by = {r['f']: r for r in L}; s0 = by[end + 1]['s0']
coin = [r['f'] for r in L if r['f'] > end and any(ra.endswith('6d54') for ra, m, v in r['c'])][0]
def roll(F):
    s = s0; nc = coin
    for f in range(end + 1, F + 1):
        if f == F: return rand_int(s, 100)[1]
        for m in tpl.get(f - end, []): s, _ = rand_int(s, m)
        if f == nc: s, v = rand_int(s, 100); nc = f + (48 if v >= 70 else 24)
        s, _ = rand_int(s, 1)
for F in range(end + 540, end + 640): print(F, roll(F), 'bomb' if roll(F) >= 60 else 'lightning')
