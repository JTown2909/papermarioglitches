"""Run omo11_route3.py unchanged, but skip omo11_routelib's import-time load of the missing
states/omo11_e1_from_omo10.st (route3 loads its own START right after). usage: same as omo11_route3.py"""
import runpy, sys, emu
_load = emu.Emu.load
def load(self, path, frame=0):
    if path == 'states/omo11_e1_from_omo10.st': return
    return _load(self, path, frame)
emu.Emu.load = load
sys.argv = ['omo11_route3.py'] + sys.argv[1:]
runpy.run_path('/home/user/papermarioglitches/pm-kooper-bot/omo11_route3.py', run_name='__main__')
