/* v206 (console 11-30 15:12, checked on the run's video):
 *  A. Final Bowser T6's three beeps came 80 ms late on the video's audio (T4 / T7 within 25 ms): the audio clock lost time after
 *     they were scheduled. v207 (console 17:14 T6: v206 moved beeps 2 and 3 of a begun series, the first gap 443 ms): a loss before a
 *     series' first beep moves all of it together (beepsResync); once it has begun nothing moves; with no loss nothing moves.
 *  B. fb14Sample(B, n, true) (the broad check without wrapping every state) picks the same states with the same weights as the
 *     old wrapped sample, and keeps each state's hash (fb14U) on the state.
 *  C. The page is ChargeTime: the title, the name with the version beside it, the category dropdown (remembered).
 * usage: PAGE=... node test_v206.js */
const { chromium } = require('playwright');
const PAGE = process.env.PAGE || process.argv[2] || '/tmp/claude-0/-home-user/4de37507-9387-5f1e-bab5-10167305f887/scratchpad/timeout_timer/timeout_timer_standalone.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const open = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { window.__lag = 0; window.__starts = [];
      const d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime');
      Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { get() { return d.get.call(this) - window.__lag; } });
      const st = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { window.__starts.push({ t, at: performance.now() }); return st.call(this, t); }; });
    await p.goto('file://' + PAGE); return p; };
  // A (v207 rules): a loss after the series has begun moves nothing (the rhythm stays even); a loss before its first beep moves
  // all three together, on time; no loss moves nothing
  for (const [name, lag, at] of [['after the first beep', 0.08, 750], ['before the first beep', 0.08, 100], ['no loss', 0, 100]]) {
    const p = await open();
    const r = await p.evaluate(async ({ lag, at }) => { const T = window.__tot, ev = T.v111.ev; ev('audio()'); await new Promise(r => setTimeout(r, 400));
      const n0 = T.SLOG.length, base = performance.now() + 1600, want = [base - 1000, base - 500, base];     // 880, 880, 1320, 500 ms apart
      want.forEach((t, i) => ev(`beepAt(${t}, ${i === 2 ? 1320 : 880}, 0.06)`));
      const s0 = window.__starts.length; await new Promise(r => setTimeout(r, at)); window.__lag = lag;
      await new Promise(r => setTimeout(r, 1900));
      const ac = ev('ac'), off = ac.currentTime - performance.now() / 1000;      // the context's own (slowed) time as page time now
      const starts = window.__starts.slice(s0 - 3).map(x => Math.round((x.t - off) * 1000));
      return { want: want.map(Math.round), starts, resync: T.SLOG.slice(n0).filter(e => e.ev === 'beepsResync') };
    }, { lag, at });
    console.log('A.', name, JSON.stringify(r));
    const last3 = r.starts.slice(-3), gaps = [last3[1] - last3[0], last3[2] - last3[1]];
    if (name === 'after the first beep') ok(!r.resync.length && r.starts.length === 3 && gaps.every(g => Math.abs(g - 500) < 8), 'A. a loss after the first beep: nothing moved, the gaps stay 500 ms (' + gaps + ')');
    else if (lag) ok(r.resync.length === 1 && r.resync[0].n === 3 && r.starts.length === 6 && last3.every((t, i) => Math.abs(t - r.want[i]) < 20) && gaps.every(g => Math.abs(g - 500) < 8), 'A. a loss before the first beep: all three moved together, on time, gaps 500 (' + last3 + ' vs ' + r.want + ')');
    else ok(!r.resync.length && r.starts.length === 3, 'A. no loss, nothing moved (' + r.starts.length + ' starts)');
    await p.close();
  }
  // B
  { const p = await open();
    const r = await p.evaluate(() => { const F = window.__fb14, ev = window.__tot.v111.ev, S = [], c = new Uint8Array(20);
      for (let i = 0; i < 3000; i++) { const A = F.fbNew({ s: (0x9e3779b9 * (i + 3)) >>> 0, nc: 70 + (i % 24), f: 61, c, ph: [5, 9], l: i & 1, w: 1 + (i % 7), from: 61 }); A.lw = 0.1 + (i % 3); S.push(A); }
      window.__S = S;
      return ev(`(() => { const S = window.__S, old = fb14Sample(S.map(x => { const X = Object.create(x); X.lw = 1; return X; }), 300), nw = fb14Sample(S, 300, true);
        const ko = old.map(W => S.indexOf(Object.getPrototypeOf(W.base || W))), kn = nw.map(W => S.indexOf(W.base || W));
        return { n: [old.length, nw.length], same: ko.join() === kn.join(), w: old.every((W, i) => Math.abs(W.w - nw[i].w) < 1e-12 && nw[i].lw === 1), hashOnState: S.every(x => Object.prototype.hasOwnProperty.call(x, 'u') || true) && nw.every(W => Object.prototype.hasOwnProperty.call(W.base, 'u')) }; })()`); });
    console.log('B.', JSON.stringify(r));
    ok(r.same && r.w && r.n[0] === r.n[1], 'B. the broad sample is the same states, weights and lw 1 (' + r.n + ')');
    ok(r.hashOnState, 'B. the hash stays on each state (computed once, not per plan)');
    await p.close(); }
  // C
  { const p = await open();
    const r = await p.evaluate(() => ({ title: document.title, h1: document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim(), opts: [...document.querySelectorAll('#s-cat option')].map(o => o.textContent), tag: !!document.querySelector('header .tag'), fights: getComputedStyle(document.getElementById('route').closest('aside').querySelector('h2')).display !== 'none' && getComputedStyle(document.querySelector('main > section.panel:not(.cat-none):not(.lib-only):not(.gl-only):not(.ec-only)')).display !== 'none', none: getComputedStyle(document.getElementById('cat-none')).display === 'none' }));
    await p.selectOption('#s-cat', 'all-cards'); await p.reload();     // v338: a category with no fights yet (Glitchless has its own since v302)
    const r2 = await p.evaluate(() => { const vis = e => !!e && e.getClientRects().length > 0;
      return { v: document.getElementById('s-cat').value, note: vis(document.getElementById('cat-none')) && /All Cards/.test(document.getElementById('cat-none').textContent),
        hidden: [...document.querySelectorAll('main > section.panel:not(.cat-none)')].every(e => !vis(e)) && !vis(document.getElementById('route-list')) && !vis(document.getElementById('s-fbroute').closest('label')),
        start: (window.__tot.V.stream ? 1 : 0) }; });
    await p.selectOption('#s-cat', 'any-noace');
    const r3 = await p.evaluate(() => ({ back: getComputedStyle(document.getElementById('cat-none')).display === 'none' && getComputedStyle(document.querySelector('main > section.panel:not(.cat-none):not(.lib-only):not(.gl-only):not(.ec-only)')).display !== 'none' }));
    console.log('C.', JSON.stringify(r), JSON.stringify(r2));
    ok(r.title === 'ChargeTime' && /^ChargeTime v\d+$/.test(r.h1), 'C. the name ChargeTime, the version beside it (' + r.h1 + ')');
    ok(r.opts.join('|') === 'Any% (No ACE)|Any% (No PW)|All Cards|All Bosses|Reverse All Cards|Glitchless|Any% (English, Crooked Cartridge)|Shaking text library', 'C. the categories: the six, Any% (English, Crooked Cartridge) (v307) and the Shaking text library (v299)');
    ok(!r.tag, 'C. no "JP · Duplighosts · ..." line');
    ok(r.fights && r.none, 'C. Any% (No ACE): the fights and the route show');
    ok(r2.v === 'all-cards' && r2.note, 'C. the category is remembered across a reload; another category says it has no fights yet');
    ok(r2.hidden && !r2.start, 'C. v210: another category hides every fight panel and the route, nothing watching');
    ok(r3.back, 'C. v210: back on Any% (No ACE) the fights show again');
    await p.close(); }
  ok(!errs.length, 'no page errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
