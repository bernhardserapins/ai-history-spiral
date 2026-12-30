// node tools/wheel-test.js [site dir] [rounds] : trackpad, mouse-wheel and arrow-key input against the page (needs Playwright), in a small window so frames are quick
// and the events keep their intended spacing. Each line: what was sent, milestones moved, expected, longest gap between events.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 420, height: 300 }, reducedMotion: 'reduce' }), p = await ctx.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/?q=0#y1986`); await p.waitForFunction(() => window.spiral); await p.evaluate(() => { ENG.draw = () => {}; }); await p.waitForTimeout(800);   // input only: nothing needs drawing
  const idx = () => p.evaluate(() => AI_DATA.milestones.findIndex(m => '#y' + m.y === location.hash));
  // seq: [[deltaY, ms before it], ...]; a trackpad on a Mac reports wheelDelta as -3 x delta, a mouse notch as 100 with wheelDelta -120
  const send = (seq, mouse) => p.evaluate(async ([seq, mouse]) => { const c = document.getElementById('scene'); let last = performance.now(), gap = 0; for (const [d, ms] of seq) { const until = last + ms; while (performance.now() < until) await new Promise(r => setTimeout(r, 1)); const t = performance.now(); gap = Math.max(gap, t - last); last = t; c.dispatchEvent(new WheelEvent('wheel', { deltaY: d, deltaMode: 0, wheelDeltaY: mouse ? -Math.sign(d) * 120 : -d * 3, bubbles: true, cancelable: true })); } return Math.round(gap); }, [seq, !!mouse]);
  const swipe = (peak = 38, n = 70) => Array.from({ length: n }, (_, i) => [Math.sign(peak) * Math.max(1, Math.round(Math.abs(i < 6 ? peak * (i + 1) / 6 : peak * Math.pow(.93, i - 6)))), 16]);
  const flick = (n = 90) => [[30, 16], [80, 16], [120, 16], [100, 16], ...Array.from({ length: n }, (_, i) => [Math.max(1, Math.round(90 * Math.pow(.94, i))), 16])];
  // deltaY above 0 is scrolling down, which goes down the spiral: to earlier milestones
  const cases = [
    ['one swipe, a second of momentum', swipe(), -1],
    ['one hard flick, 1.5s of momentum', flick(), -1],
    ['one swipe up', swipe(-38), 1],
    ['two swipes, the second while the first still coasts', [...swipe(38, 40), ...swipe(38, 60)], -2],
    ['swipe on, then straight back', [...swipe(38, 45), ...swipe(-38, 60)], 0],
    ['one swipe with a jittery tail', [[10, 16], [22, 16], [34, 16], ...Array.from({ length: 80 }, (_, i) => [Math.max(1, Math.round(34 * Math.pow(.95, i) + (i % 3 === 0 ? 2 : -1))), 16])], -1],
    ['slow steady two-finger drag, 120px in 1.2s', Array.from({ length: 40 }, () => [3, 30]), -1],
    ['three swipes with pauses', [...swipe(30, 30), [5, 400], ...swipe(30, 30).slice(1), [5, 400], ...swipe(30, 30).slice(1)], -3],
    ['mouse: 1 notch', [[100, 16]], -1, true],
    ['mouse: 3 notches, 0.25s apart', [[100, 16], [100, 250], [100, 250]], -3, true],
    ['mouse: 3 notches up', [[-100, 16], [-100, 250], [-100, 250]], 3, true],
    ['mouse: free spin, 8 notches in 0.4s', Array.from({ length: 8 }, () => [100, 50]), -3, true],
  ];
  let bad = 0; const rounds = +process.argv[3] || 3;
  for (let round = 1; round <= rounds; round++) for (const [name, seq, want, mouse] of cases) {
    // if the machine stalls and stretches a gap into a pause (over 150ms where none was meant), the run says nothing: repeat it
    let moved, gap, tries = 0; const meant = Math.max(...seq.map(q => q[1]));
    do { await p.evaluate(() => { location.hash = 'y1986'; }); await p.waitForTimeout(500); const a = await idx(); gap = await send(seq, mouse); await p.waitForTimeout(300); moved = await idx() - a; } while (meant < 100 && gap > 150 && ++tries < 4);
    const ok = moved === want;
    if (!ok) bad++; if (round === 1 || !ok) console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(52)} moved ${String(moved).padStart(2)}, expected ${String(want).padStart(2)}, longest gap ${gap}ms${round > 1 ? ' (round ' + round + ')' : ''}`);
    if (moved) { await p.evaluate(() => { location.hash = 'y1986'; }); }
  }
  for (const [key, want] of [['ArrowUp', 1], ['ArrowDown', -1], ['PageUp', 1], ['PageDown', -1], ['ArrowRight', 1], ['ArrowLeft', -1]]) {
    await p.evaluate(() => { location.hash = 'y1986'; }); await p.waitForTimeout(500); const a = await idx(); await p.keyboard.press(key); await p.waitForTimeout(300); const moved = await idx() - a;
    if (moved !== want) bad++; console.log(`${moved === want ? 'ok  ' : 'FAIL'} key ${key.padEnd(48)} moved ${String(moved).padStart(2)}, expected ${String(want).padStart(2)}`);
  }
  console.log(bad ? bad + ' cases failed' : `all cases passed in ${rounds} rounds`);
  await b.close(); srv.close();
});
