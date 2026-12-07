// node high_caps/test_laki.js: the Lakilester model against the emulator runs (laki_pb_log.py, states/laki_pb.st: next flower
// frame 3, next coin frame 17, 1 damage, HP 127) and the flower model against the rendered menu run (boss_1905_menu.st, seed 12345678).
const L = require('./laki_model.js');
const runs = [['52e6b438',14,5],['6513270e',46,6],['0c5c7fd0',9,6],['d23f0824',39,5],['1818e811',28,7],['9531985d',8,4],['e8e25d94',37,6],
  ['36f675cc',7,6],['1600a35a',32,4],['6b0d549b',9,5],['3d9c1724',10,6],['8d116ece',32,7],['0f21ddb6',57,4],['90c192cf',12,6]];
let ok = 0; for (const [s, d, n] of runs) if (L.bounces({ s: parseInt(s, 16), nf: 3, nc: 17 }, 0, d, 1, Infinity) === n) ok++;
const sp = [[12,88,30,4,9],[41,81,21,7,9],[70,145,8,13,4],[94,43,17,11,9],[123,1,32,3,9],[152,248,39,28,11]];
const S = { s: 0x12345678, nf: 12, nc: 2 }, got = []; for (let f = 0; f < 200; f++) { const fl = L.idle(S, f); if (fl) got.push([fl.f, fl.x, fl.z, fl.life, fl.wait]); }
const fok = sp.every((r, i) => JSON.stringify(r) === JSON.stringify(got[i]));
console.log('bounces', ok + '/' + runs.length, 'flowers', fok ? 'ok' : 'MISMATCH'); if (ok !== runs.length || !fok) process.exit(1); console.log('all ok');
