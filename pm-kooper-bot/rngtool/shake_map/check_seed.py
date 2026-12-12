"""Check a searched seed against the render's truth (seeds.json: gRandSeed after each rendered frame): LCG distance from the seed
after frame F0-1 to the found seed (the draws of frame F0 before its shake block) and from the found seed to the seed after
frame F0 (the shake block plus what follows in that frame).  usage: check_seed.py RENDERDIR F0 SEEDHEX"""
import sys, json
d = json.load(open(sys.argv[1] + '/seeds.json')); F0 = int(sys.argv[2]); s = int(sys.argv[3], 16)
S = [int(x, 16) for x in d['seeds']]
adv = lambda x: (x * 0x5D588B65 + 1) & 0xFFFFFFFF


def dist(a, b, cap=100000):
    k = 0
    while a != b and k < cap: a = adv(a); k += 1
    return k if a == b else None


print('seed after frame %d -> found: %s draws; found -> seed after frame %d: %s draws' % (F0 - 1, dist(S[F0 - 1], s), F0, dist(s, S[F0])))
