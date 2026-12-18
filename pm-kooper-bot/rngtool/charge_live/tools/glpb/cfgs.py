LANTERN = lambda f: [16384]
CFG = {
    'lp1': dict(v=70, H0=48, P=39, B=6),          # Lava Piranha T1 (after Mega Shock: paralysed)
    'lp2': dict(v=70, H0=48, P=39, B=7, hp=22),    # T2 (Turbo Charge), the kill at 22
    'blg': dict(v=75, H0=41, P=39, B=6, post=LANTERN),
    'blg2': dict(v=75, H0=41, P=39, B=6, post=LANTERN, hp=20),
    'blgpost': dict(v=75, H0=41, P=39, B=6, post=LANTERN),
}
def BITS(phs):
    return lambda f: [24, 24, 10, 10] * sum(1 for p in phs if (f - p) % 6 == 0)
CFG['ck2'] = dict(v=70, H0=49, P=27, B=9)
CFG['ck3'] = dict(v=70, H0=46, P=27, B=6, post=BITS([0, 1, 2]))
CFG['ck3pre'] = dict(v=70, H0=46, P=27, B=6, pre=BITS([0, 1, 2]))
CFG['ck4'] = dict(v=70, H0=49, P=27, B=6)
CFG['gg'] = dict(v=75, H0=52, P=39, B=4)                      # General Guy's tank (defense 2)
CFG['lp3i'] = dict(v=70, H0=48, P=39, B=8, hp=40)             # Lava Piranha phase 2 with Ice Power (Turbo Charge still on)
CFG['lpb1'] = dict(v=70, H0=47, P=39, B=6)                    # Lava Piranha, Bow route T1 (no Mega Shock)
CFG['lpb2'] = dict(v=70, H0=48, P=39, B=6, hp=19)             # T2 after Outta Sight (the state's HP 19)
CFG['lpb3'] = dict(v=70, H0=48, P=39, B=8, hp=40)             # T3 phase 2, Ice Power (no Turbo Charge: still 8)
