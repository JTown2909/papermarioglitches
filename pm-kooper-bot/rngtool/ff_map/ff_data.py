"""Build ff_actions.json (per-action draw counts) from the measurement logs / JSONs in OUT (default /tmp/claude-0/pm/ff/out).
Inputs: idle_*.json (ff_idle.py), w*.log (ff_world.py), b*.log (ff_battle.py), intro.json / intro_text*.json (ff_intro*.py),
pause_load.json, hold_check.json, rare_*.txt / cover_*.txt / hold_*.txt / planstat_long.txt (ff_cover).
usage: ff_data.py [OUT] > ff_actions.json"""
import sys, os, re, json, ast, glob
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/claude-0/pm/ff/out'
FPS = 30.0
LINE = re.compile(r"^(\S+) ([0-9a-f]{8}) pre (\d+) act (\d+) .*?(?:time (\S+) )?span (None|\[[^\]]*\])(?: hp (\S+))?(?: coin \S+)? (\{.*\})$")


def runs_from_logs(pattern):
    d = {}
    for p in sorted(glob.glob(os.path.join(OUT, pattern))):
        for l in open(p):
            m = LINE.match(l.strip())
            if not m: continue
            nm, sd, pre, act, t, span, hp, sites = m.groups()
            r = dict(seed=sd, pre=int(pre), draws=int(act), span=ast.literal_eval(span), sites=ast.literal_eval(sites))
            if t not in (None, 'None'): r['frames'] = int(t)
            if hp: r['blooper_hp_after'] = int(hp)
            key = (nm, sd, int(pre))
            d.setdefault(nm, {})[key] = r           # later logs override earlier partial ones
    jpat = pattern.replace('.log', '.json').replace('*', '*', 1)
    for p in sorted(glob.glob(os.path.join(OUT, jpat))):
        try: j = json.load(open(p))
        except Exception: continue
        if not isinstance(j, dict): continue
        for nm, v in j.items():
            if not isinstance(v, dict) or 'runs' not in v: continue
            for x in v['runs']:
                if 'act' not in x: continue
                r = dict(seed=x['seed'], pre=x['pre'], draws=x['act'], span=x['span'], sites=x['sites'])
                if x.get('time'): r['frames'] = x['time']
                if x.get('hp_after') is not None: r['blooper_hp_after'] = x['hp_after']
                d.setdefault(nm, {}).setdefault((nm, x['seed'], x['pre']), r)
    return {k: list(v.values()) for k, v in d.items()}


def summarize(nm, runs, ctx, note=''):
    dr = [r['draws'] for r in runs]
    fr = [r.get('frames') for r in runs if r.get('frames')]
    span = [r['span'] for r in runs if r['span']]
    dur = max(fr) if fr else (max(s[1] for s in span) + 1 if span else None)
    out = dict(context=ctx, runs=len(runs), draws_min=min(dr), draws_max=max(dr), fixed=min(dr) == max(dr),
               frames=dur, draws_per_s=round(max(dr) / (dur / FPS), 1) if dur else None,
               draw_frames=[min(s[0] for s in span), max(s[1] for s in span)] if span else None,
               sites=runs[0]['sites'], note=note)
    return out


data = {'_about': __doc__.strip().splitlines()[0], 'fps': FPS,
        'model': 'rand_int sites other than the per-frame step (main_loop rand_int(1)) and the status-bar coin (rand_int(100) every '
                 '24 frames, 48 after a value >= 70); draws = those calls; frames = confirm -> end state (battle) or the action span.'}
base = {}
for p in sorted(glob.glob(os.path.join(OUT, 'idle_*.json'))):
    j = json.load(open(p)); nm = os.path.basename(p)[5:-5]
    base[nm] = dict(frames=j[0]['frames'], adv_per_frame=[round(x['per_frame'], 4) for x in j],
                    adv_per_s=round(sum(x['per_frame'] for x in j) / len(j) * FPS, 2), sites=[x['by_site'] for x in j])
data['baseline_idle'] = base
NOTE_W = {'spin_dash_walk': 'walked into Blooper\'s trigger: the intro message (see blooper_intro_message)',
          'walk_60f': 'walked into Blooper\'s trigger: the intro message (see blooper_intro_message)',
          'run_turns': 'ran out of the east exit: tik_06 map load (3 drips placed: RandInt 173/84/103/182) + 802bb7e8/802bb7fc x12',
          'room_tik06_to_tik01': 'did not leave tik_06 (walked against the west wall): not a room change',
          'save_block_tik06': 'the Save Block was not reached by the script; the decomp SavePoint entity has no rand_int (0 expected, '
                              '+1 speech draw per printed character of the save prompt)',
          'kooper_cdown': 'no shell toss happened in this state (0 draws)',
          'goombario_cdown': 'Goombario\'s field tattle text: 1 msg_play_speech_sound rand_int(15) per printed character'}
w = runs_from_logs('w*.log'); data['world'] = {k: summarize(k, v, 'overworld tik_01/tik_06', NOTE_W.get(k, '')) for k, v in w.items()}
NOTE_B = {'charge': 'energy_in_out rays: count varies with the seed (109-117), deterministic for a seed + frame (the page models it)',
          'super_charge': 'as the Charge (111-116)', 'item_sleepy_sheep': 'varies (49-51)',
          'goombario_headbonk_ac': 'the A mash did not land the command here (1 damage, as no AC)',
          'mario_do_nothing': 'Strategies 2nd entry did not end the turn in this state (no draws)',
          'enemy_turn_after_jump': 'Mario Jump (6) + partner Do Nothing + Blooper\'s turn (8 stars on Mario + 1 evt RandInt(100)); '
                                   'frames vary 357-361',
          'change_member': 'partner Change Member: no draws', 'browse_menus': 'no draws', 'target_screen_in_out_x5': 'no draws'}
b = runs_from_logs('b*.log'); data['battle'] = {k: summarize(k, v, 'Blooper battle, from Mario\'s menu', NOTE_B.get(k, '')) for k, v in b.items()}
try:
    pl = json.load(open(os.path.join(OUT, 'pause_load.json')))
    data['world']['pause_menu'] = dict(context='tik_01, paused 270 frames', draws_min=0, draws_max=0, fixed=True,
                                       note='the step and the coin keep running while paused; nothing else', runs=pl['pause'])
    data['world']['map_load_tik01'] = dict(context='arrival in tik_01 (warped exit)', note='drips placed: RandInt(485), RandInt(140) '
                                           'and the first wait RandInt(200) per drip (4 drips), item entities ~25 (varies by 2)', runs=pl['load_tik01'])
except FileNotFoundError: pass
try:
    it = json.load(open(os.path.join(OUT, 'intro.json')))
    data['blooper_intro_message'] = dict(
        context='tik_01: Blooper\'s message box (6 shaking characters) from Mario crossing x < 200 until A',
        draws_per_frame_full=12, adv_per_frame_full=13, adv_per_s=round(13 * FPS),
        printing_frames=[2, 4, 6, 8, 10, 12], site='msg_draw.c char shake: rand_int(10000) % 2 for x and for y per character',
        holds=[dict(seed=x['seed'], hold=x['hold'], message_adv=x['message_adv'], message_sites=x['message_sites']) for x in it],
        after_A=dict(fixed_draws={'shake while closing (33 frames x 2)': 66, 'speech (85 characters)': 85, 'evt RandInt(100)': 5},
                     note='plus the step every frame and the coin / drips; A -> first menu 213-216 frames with fast mashing, '
                          '267 frames at A every 15, 387 at every 45 (the battle intro text box closes on the runner\'s A)'),
        fixed=True)
    for p in sorted(glob.glob(os.path.join(OUT, 'intro_text*.json'))):
        data['blooper_intro_message'].setdefault('text_cadence', []).extend(
            [dict(cadence=x['cad'], A_to_menu=x['A_to_menu'], adv=x['adv'], sites=x['sites']) for x in json.load(open(p))])
    hc = json.load(open(os.path.join(OUT, 'hold_check.json')))
    data['blooper_intro_message']['hold_check'] = dict(note='seed at Mario\'s first menu vs hold length (normal core, A mashed every 2 '
                                                       'frames): +13.2 draws per hold frame; menu 213 / 215 frames after A by mash phase', rows=hc)
except FileNotFoundError: pass
sims = {}
for p in sorted(glob.glob(os.path.join(OUT, '*.txt'))):
    sims[os.path.basename(p)[:-4]] = open(p).read().strip().splitlines()
data['simulations'] = sims
print(json.dumps(data, indent=1))
