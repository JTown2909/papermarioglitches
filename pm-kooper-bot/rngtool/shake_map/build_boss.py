"""boss_shake.json: every boss / miniboss with its RNG-effect lines (from shake_messages.json; contexts read in the decomp's
map and battle scripts; every battle/area script that names a shaking message is listed: only Goomba Bros, Koopa Bros' fake
Bowser, the last Jr. Troopa and Kammy (Peach) have in-battle shaking lines). usage: build_boss.py shake_messages.json OUT.json"""
import sys, json
L = {m['name']: m for m in json.load(open(sys.argv[1]))['messages'] if m['name']}
FS = 'First Strike banner possible only for fights started by touching a world NPC (not StartBossBattle cutscene fights)'
B = [
 ('Goomba Bros (prologue, kmr_07 / kmr_11)', [
   ('MSG_CH0_00C0', 'during', 'in battle: the blue brother cries when the red one is defeated (red_goomba_1 death)', 'rest of the fight: Goomba King\'s turns'),
   ('MSG_CH0_00C1', 'during', 'in battle: the red brother cries when the blue one is defeated', 'same'),
   ('MSG_CH0_00C2', 'after', 'kmr_07, Red Goomba Bro after the first Goomba Bros fight', 'world walk to kmr_11')]),
 ('Goomba King (prologue, kmr_11)', [
   ('MSG_CH0_00D5', 'before', 'kmr_11 overheard scene (Goomba King scolds his men)', 'walk + MeetGoombaKing scene'),
   ('MSG_CH0_00C6', 'before', 'MeetGoombaKing: his speech (3 pages, all shake, held)', 'Goomba Bros / Goombario lines, MSG_CH0_00CA, battle start'),
   ('MSG_CH0_00CA', 'before', 'MeetGoombaKing: last line before the battle (held)', 'battle start only'),
   ('MSG_CH0_00D8', 'after', 'SelfDestruct scene (page 3)', '-'),
   ('MSG_CH0_00D9', 'after', 'SelfDestruct scene', '-')]),
 ('Koopa Bros (trd_10)', [('MSG_CH1_0109', 'during', 'in battle: the fake Bowser tower collapses (AFLAG_Boss_TowerUnstable)', 'the Koopa Bros\' turns after the collapse')]),
 ('Jr. Troopa ch5 (jan_00, Lavalava beach)', [
   ('MSG_CH5_0008', 'before', 'jan_00 Jr. Troopa arrives', 'cutscene to the battle'),
   ('MSG_CH5_000C', 'before', 'jan_00 Jr. Troopa just before the battle', 'battle start')]),
 ('Jr. Troopa final (kpa_83)', [
   ('MSG_CH8_005A', 'before', 'kpa_83, ShowMessageAtScreenPos(0,150), both pages shake (held)', 'rest of the scene, battle start'),
   ('MSG_CH8_005E', 'during', 'in battle: his flying transform (EVS_Transform_Flying), page 2 (held)', 'EVS_TransformFX, then his flying phase'),
   ('MSG_CH8_0063', 'after', 'kpa_83 guard after the fight (page 4)', '-')]),
 ('Tutankoopa (Dry Dry Ruins)', [
   ('MSG_CH2_00DD', 'before', 'isk_01 voice warning (screen pos)', 'the ruins'),
   ('MSG_CH2_00DE', 'before', 'isk_04 voice warning', 'the ruins'),
   ('MSG_CH2_00DF', 'before', 'isk_09 voice warning (page 3)', 'the ruins'),
   ('MSG_CH2_00E0', 'before', 'isk_11 voice warning', 'the ruins'),
   ('MSG_CH2_00E1', 'before', 'isk_19 voice warning', 'the ruins'),
   ('MSG_CH2_00E2', 'before', 'isk_16 TutankoopaAppears laugh: SizeJitter, NOT shake (1 draw / glyph, scale only)', 'appear scene'),
   ('MSG_CH2_00E3', 'before', 'isk_16 Tutankoopa speech, page 5 shakes (held)', 'battle start')]),
 ('Tubba Blubba (Gusty Gulch / Windy Mill)', [
   ('MSG_CH3_00DE', 'before', 'dgb_00 BoosApproachManor: Tubba\'s voice (chapter start, not his fights)', '-'),
   ('MSG_CH3_00FA', 'before', 'dgb_18 Yakkey (Tubba\'s bedroom, the chase scene)', 'chase, no battle'),
   ('MSG_CH3_00FF', 'before', 'dgb_18 Parakarry (same scene)', 'chase')]),
 ('Big Lantern Ghost (omo_12)', [
   ('MSG_CH4_004E', 'before', 'omo_12 laugh (screen pos)', 'BLG scene'),
   ('MSG_CH4_004F', 'before', 'BLG speech', 'MSG_CH4_0050, battle'),
   ('MSG_CH4_0050', 'before', 'BLG last line before the battle (held)', 'battle start')]),
 ('General Guy (omo_15)', [('MSG_CH4_0064', 'before', 'General Guy "とつげき~っ!" (Size 32) right before the battle (held)', 'battle start')]),
 ('Putrid Piranhas (jan_15, miniboss)', [('MSG_CH5_00BB', 'before', 'idle chomping laugh (screen pos 320,60)', 'approach, StartBossBattle')]),
 ('Lava Piranha (kzn_19)', [
   ('MSG_CH5_0102', 'before', 'Lava Piranha emerges (held)', 'MSG_CH5_0103, battle start'),
   ('MSG_CH5_0103', 'before', 'Lava Piranha speech, 4 pages all shake (held)', 'StartBossBattle (line 362)')]),
 ('Fuzzipede (whale, kgr_02)', [('MSG_MAC_Port_009B', 'before', 'Fuzzipede speech (held)', 'battle start')]),
 ('Lakilester (flo_13)', [('MSG_CH6_00A8', 'after', 'Lakilulu after the battle (~15 frames, not held)', '-')]),
 ('Monstar (sam_05, scare scene, no battle)', [(n, 'scene', 'Monstar / Star Kids voice', '-') for n in ('MSG_CH7_00E0', 'MSG_CH7_00E1', 'MSG_CH7_00E2', 'MSG_CH7_00E3', 'MSG_CH7_00E4', 'MSG_CH7_00E8')]),
 ('Duplighosts (Crystal Palace pra_19)', [('MSG_CH7_0162', 'scene', 'pra_19: hitting the real partner in the copy puzzle (page 2)', '-')]),
 ('Crystal King (pra_32)', [('MSG_CH7_016B', 'before', 'Crystal King speech, 3 pages all shake (held)', 'battle start')]),
 ('Koopatrol ambush (kpa_16, miniboss)', [
   ('MSG_CH8_0018', 'before', 'Koopatrol "ひぃ~~~っ!"', 'MSG_CH8_0019, 001A'),
   ('MSG_CH8_001A', 'before', 'Koopatrol charge, last line before the battle (2 pages)', 'battle start')]),
 ('Anti Guy squad / quiz (kpa_82)', [
   ('MSG_CH8_003F', 'instead', 'all 5 quiz answers right: no battle', '-'),
   ('MSG_CH8_0043', 'after', 'after the Black Shy Guy (Anti Guy) squad battle (page 3)', '-')]),
 ('Duplighosts (Bowser\'s Castle kpa_53)', [('MSG_CH8_002B', 'before', 'the fake Peach on the 2nd hit (and again while x < 270), held', 'room, Duplighost caught -> battle')]),
 ('Bowser jail trap (kpa_17)', [('MSG_CH8_0007', 'scene', 'Bowser\'s voice after the trap door, page 5', '-')]),
 ('Final Bowser phase 1 (kkj_25)', [('MSG_CH8_0082', 'before', 'Bowser after Kammy turns on the machine (held)', 'page 2 (A), Wait 40, MSG_CH8_0083 (A), arena lightning, battle start')]),
 ('Kammy (Peach vs Kammy, between FB phase 1 and 2)', [('MSG_CH8_0094', 'during', 'in battle: Twink, Peach\'s first turn (held)', 'Peach\'s turn 1 menu')]),
 ('The Master / Chan / Lee (dojo, mac_00)', [
   ('MSG_MAC_Gate_0017', 'before', 'The Master, first meeting (pages 3, 7: coughing)', 'menu'),
   ('MSG_MAC_Gate_0041', 'after', 'The Master after a fight', '-'), ('MSG_MAC_Gate_0042', 'after', 'The Master after a lost fight', '-'),
   ('MSG_MAC_Gate_0043', 'after', 'The Master', '-')]),
 ('Bloopers (tik_01 Blooper, tik_02 Electro, tik_08 Super)', [('MSG_MGM_0000', 'before', 'intro, ShowMessageAtScreenPos(160,40), held', 'battle start (ff_map: ~213-216 frames, 156 fixed draws)')]),
]
NONE = ['Bowser (prologue, Peach\'s castle)', 'Jr. Troopa prologue / ch1 / ch2-4 fights', 'Kent C. Koopa', 'Buzzar', 'Tubba Blubba\'s Heart and Tubba Blubba (both battles)',
        'Huff N. Puff', 'Lakilester (before / during)', 'Gulpits, Lava Bubbles, other regular minibosses', 'Anti Guy (toy box)', 'Chan / Lee / Master in battle',
        'Duplighost battles (in battle)', 'Hallway Bowser', 'Final Bowser phase 1 and 2 (in battle)', 'Bloopers (in battle)', 'Star Spirits\' lines', 'Kammy (Twink/Peach) after the fight']
out = []
for boss, rows in B:
    R = []
    for n, when, what, between in rows:
        m = L[n]
        for p in m['pages']:
            R.append(dict(msg=n, msg_id=m['msg_id'], when=when, context=what, page='%d/%d' % (p['page'], p['of']), shaking=p['shaking_glyphs'],
                          size_jitter=p['size_jitter_glyphs'], blur=p['blur_glyphs'], draws_per_frame=p['rng_draws_per_frame'],
                          frames_known_layout=p['frames_for_seed_known_layout'], frames_relative=p['frames_for_seed_relative'], ends=p['ends'],
                          between_read_and_fight=between, text=p['text']))
    out.append(dict(boss=boss, lines=R))
json.dump(dict(note='Shake: 2 bits per glyph per frame; frames for a unique seed (>= 40 bits). ' + FS, bosses=out, none=NONE),
          open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
for b in out:
    print(b['boss']); [print('   %-18s %-7s p%-4s sh%2d sj%2d fr %s/%s %s' % (r['msg'], r['when'], r['page'], r['shaking'], r['size_jitter'], r['frames_known_layout'], r['frames_relative'], r['ends'][:20])) for r in b['lines']]
