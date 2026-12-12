"""Build shake_messages.json (every message with an RNG text effect, JP) from msg_fx_scan.py's output plus the hand notes below
(context read in the decomp's scripts; emulator checks from msg_probe.py / fs_probe.py / the render reads).
Per page with RNG glyphs: draws per frame (shake 2 / glyph, SizeJitter 1, Blur 5-10), who ends the page (player A, script,
fixed time), and frames for a unique seed: 'known layout' = bits read absolutely (screen-fixed box, layout learnt once),
'relative' = only shifts between frames (2N(F - 2^(1-F)) bits); both need >= 40 bits (32 + 8 margin).
usage: build_list.py SCAN.json OUT.json"""
import sys, json, math
d = json.load(open(sys.argv[1]))
NEED = 40


def frames_needed(bits_per_frame, rel):
    if bits_per_frame <= 0: return None
    for F in range(1, 200):
        info = bits_per_frame * (F - 2 ** (1 - F)) if rel else bits_per_frame * F
        if info >= NEED: return F
    return None


# hand notes: context (decomp scripts), route relevance, emulator status
NOTE = {
    'MSG_MGM_0000': ('Blooper intro "ゲッソーッ!" (tik_01 Blooper, tik_02 Electro Blooper, tik_08 Super Blooper), ShowMessageAtScreenPos(160, 40), held until A',
                     'emulator: 12 draws/frame (msg_probe), rendered read -> exact seed (22 frames, generic reader); console clip 12-12 16:38 (ff_map)'),
    'MSG_Menus_PlayerFirstStrike': ('First Strike banner (Mario jump/hammer first strike, encounter.c show_first_strike_message via draw_msg), every encounter with a first strike', 'same code path as the enemy banner (not run)'),
    'MSG_Menus_PartnerFirstStrike': ('First Strike banner (partner first strike)', 'same code path as the enemy banner (not run)'),
    'MSG_Menus_EnemyFirstStrike': ('Enemy First Strike banner ("せんせいこうげきを うけた!"), every encounter where the enemy strikes first (not with Chill Out)',
                                   'emulator: nok_13 Koopa, 40 frames x 26 draws (14, 20 while sliding in); rendered read of 29 frames -> exact seed'),
    'MSG_CH8_0082': ('Final Bowser arena kkj_25: Bowser after Kammy turns the machine on ("おおお...っ! カメックババよ!"), right BEFORE Final Bowser phase 1; SpeakToPlayer, held until A',
                     'emulator (substituted into Blooper\'s room): 38 draws/frame while page 1 is up (106 frames held)'),
    'MSG_CH8_0094': ('Twink, Peach vs Kammy battle (between Final Bowser phase 1 and 2), Peach\'s first turn (EVS_HandlePhase, turn 0); ActorSpeak, held until A',
                     'emulator (substituted): 36 draws/frame; rendered read: 2 frames with a learnt layout -> exact seed'),
    'MSG_CH8_005A': ('Jr. Troopa appears, Bowser\'s Castle kpa_83 ("うおおお...っ!! / マリオっ 見つけたゼー"), ShowMessageAtScreenPos(0, 150), right before the last Jr. Troopa fight; both pages shake (no [/Shake])',
                     'emulator (substituted): 38 draws/frame page 1, 34 page 2'),
    'MSG_CH8_005E': ('last Jr. Troopa battle, his transform (EVS_Transform_Flying): page 2 "スーパーパワーアーーーップ!!", ActorSpeak, held until A; mid-fight',
                     'emulator (substituted): 30 draws/frame on page 2'),
    'MSG_CH8_002B': ('Duplighost room kpa_53: the fake Peach when Mario hits her the 2nd time (and again while x < 270); SpeakToPlayer, held until A',
                     'emulator (substituted): 54 draws/frame'),
    'MSG_CH8_0007': ('kpa_17: Bowser\'s voice after the trap door (jail) - last page "ガッハッハ..." shakes; ShowMessageAtScreenPos',
                     'emulator (substituted): 36 draws/frame on page 5'),
    'MSG_CH8_0063': ('kpa_83 after the Jr. Troopa fight: guard (Toad-disguised Koopa) page 4 "わからなくなってきたぞ~っ!!"', 'emulator (substituted): 30 draws/frame on page 4'),
    'MSG_CH8_0018': ('kpa_16 Koopatrol ambush (hammer bros room) "ひぃ~~~っ!"', ''),
    'MSG_CH8_001A': ('kpa_16 Koopatrol ambush, before the battle "うおおおおおっ!"', ''),
    'MSG_CH8_003F': ('kpa_82 Bowser-door quiz Anti Guy: all 5 answers right', ''),
    'MSG_CH8_0043': ('kpa_82 after the Black Shy Guy squad battle', ''),
    'MSG_CH6_00A8': ('flo_13 Lakilulu "あたしの だいじな人を うばわないで~!!" (after the Lakilester battle, she throws Spinies); ContinueSpeech + EndSpeech after 15 frames: NOT holdable', ''),
    'MSG_CH1_0109': ('Koopa Bros fortress, fake Bowser battle "わわわわ... くずれる~!!"', 'emulator (substituted): 28 draws/frame'),
    'MSG_CH7_016B': ('Crystal Palace pra_32: Crystal King before his battle (3 pages, all shaking)', 'emulator (substituted): 50 / 66 / 84 draws/frame'),
    'MSG_CH7_0162': ('Crystal Palace pra_19 (hitting the real partner in the Duplighost puzzle): page 2 "ひどいっス~~っ!!"', ''),
    'MSG_CH0_00C6': ('Goomba King before his battle (kmr_11)', ''),
}
out = []
for m in d['messages']:
    ctx, ver = NOTE.get(m['name'], ('', ''))
    pages = []
    for i, p in enumerate(m['pages']):
        bpf = 2 * p['shake'] + p['jitter'] + p['blur_draws']
        if not bpf: continue
        shake_bits = 2 * p['shake']        # the readable bits: 1 per shaking glyph axis (jitter: ~log2(51) per glyph, blur: unreadable mix)
        ctrl = p['ctrl']
        if m['name'] and 'FirstStrike' in m['name']: ends = 'fixed: banner up ~40 frames during the battle-start fade (draw_msg)'
        elif '[InputOff]' in ctrl and '[InputOn]' not in ctrl: ends = 'script (input off)'
        elif p['ends'] == 'End' and '[Wait]' in ctrl[-2:]: ends = 'player A (holdable)'
        elif p['ends'] == 'Next' and '[Wait]' in ctrl[-2:]: ends = 'player A (holdable), then next page'
        elif '[Yield]' in ctrl[-2:]: ends = 'script (Yield)'
        else: ends = 'auto'
        if m['name'] == 'MSG_CH6_00A8': ends = 'script: EndSpeech 15 frames after it starts (not holdable)'
        pages.append(dict(page=i + 1, of=len(m['pages']), shaking_glyphs=p['shake'], size_jitter_glyphs=p['jitter'], blur_glyphs=p['blur'],
                          rng_draws_per_frame=bpf, shake_bits_per_frame=shake_bits, ends=ends,
                          frames_for_seed_known_layout=frames_needed(shake_bits, False), frames_for_seed_relative=frames_needed(shake_bits, True),
                          text=p['text']))
    area = sorted(set(u.split('/')[1] + '/' + u.split('/')[2] if u.startswith('world/area') else u.rsplit('/', 1)[0] for u in m['used_in'] if '/dead/' not in u))
    out.append(dict(id=m['id'], msg_id=m['msg_id'], name=m['name'], style=m['style'], used_in=m['used_in'], where=area,
                    context=ctx, emulator=ver, pages=pages, markup=m['full']))
json.dump(dict(note='JP ROM message archive 0x1D40000, %d messages scanned; %d use an RNG text effect. Shake = 2 draws per drawn glyph per '
                    'frame (rand_int(10000) %% 2, x then y, glyphs in print order); SizeJitter 1 (%%101); Blur 5 copies x 1-2 (%%3). Only glyphs inside '
                    'the window clip draw. Frames for a unique seed: >= %d bits.' % (d['messages_scanned'], len(out), NEED),
               messages=out), open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print(len(out), 'messages;', sum(1 for m in out if any(p['shaking_glyphs'] for p in m['pages'])), 'with shake')
