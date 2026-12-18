"""dump the JP kzn_02 entry state's save data + player data + location (for the US state's DIAGNOSTIC setup writes)"""
import sys, os, json
from emu import Emu
e = Emu(os.environ.get('JP_ROM', 'pm-jp.z64'), '/dev/shm/pmbot/jpd%d' % os.getpid())
for i in range(60): e.step(0, 0, 0, 2)
e.load(sys.argv[1]); e.step(0, 0, 0, 2)
g = e.u32(0x8007417C)
sv = [e.u8(0x800DACA0 + i) for i in range(0x1380)]
pd = [e.u8(0x8010F450 + i) for i in range(0x428)]
ps = [e.u8(0x8010F188 + i) for i in range(0x288)]
out = dict(where=[e.s16(g + 0x86), e.s16(g + 0x8C), e.s16(g + 0x8E)], save=bytes(sv).hex(), pdata=bytes(pd).hex(), pstat=bytes(ps).hex(),
           pos=[e.f32(0x8010F188 + 0x28 + 4 * i) for i in range(3)], story=e.s8(0x800DACA0 + 0x10B0), partner=e.s8(0x8010F450 + 0x12))
json.dump(out, open(sys.argv[2], 'w'))
print(out['where'], out['pos'], 'story', out['story'], 'partner', out['partner'], 'items', [e.u16(0x8010F450 + 0x1B4 + 2 * i) for i in range(10)])
