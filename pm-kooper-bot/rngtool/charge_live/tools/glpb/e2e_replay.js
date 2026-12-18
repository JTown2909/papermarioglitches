// v316: a trace (fixtures/glpb_end_e2e.json) replayed through e2e_page.js's vm module: the plans it makes. usage: node e2e_replay.js FIXTURE [i]
const { spawn } = require('child_process'), fs = require('fs');
const F = JSON.parse(fs.readFileSync(process.argv[2])), T = F.traces[+process.argv[3] || 0];
const p = spawn('node', [__dirname + '/e2e_page.js']); let buf = '', q = [];
const send = o => new Promise(r => { q.push(r); p.stdin.write(JSON.stringify(o) + '\n'); });
p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); q.shift()(JSON.parse(l)); } });
(async () => { await send(Object.assign({}, T.trace.init, { cmd: 'init' })); const seen = [];
  for (const [now, ev] of T.trace.ticks) { const r = await send({ cmd: 'tick', now, ev }); if (r.err) { console.log(r.err); break; } if (r.plan && (!seen.length || seen[seen.length - 1] !== r.tid + ':' + r.plan.A)) seen.push(r.tid + ':' + r.plan.A); }
  console.log('replay', seen.join(' ')); console.log('trace ', T.trace.plans.map(p => p.tid + ':' + p.A).join(' ')); p.kill(); })();
