// node tools/build-minis.js : makes js/minis.js, the small copies of the 30 scenes that stand on the spiral (needs Playwright).
// Run it again after changing the look of a scene. Each copy is one mesh: solid parts merged and simplified.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d || ''); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 400 } }), out = {}; p.on('pageerror', e => { console.error(String(e.stack).slice(0, 600)); process.exitCode = 1; });
  await p.goto(`http://127.0.0.1:${srv.address().port}/?q=2`); await p.waitForFunction(() => window.spiral, null, { timeout: 60000 }); await p.evaluate(() => spiral.manual());
  const keys = await p.evaluate(() => AI_DATA.milestones.map(m => m.v)); let bytes = 0;
  for (let i = 0; i < keys.length; i++) { const m = await p.evaluate(i => WORLD.mini(i), i); console.log(String(m.verts).padStart(6), 'corners', String(m.tris).padStart(6), 'triangles ', keys[i]); delete m.verts; delete m.tris; out[keys[i]] = m; }
  const s = '// Small copies of the scenes for the spiral. Made by tools/build-minis.js; do not edit by hand.\nwindow.AI_MINIS = ' + JSON.stringify(out) + ';\n'; fs.writeFileSync(path.join(root, 'js/minis.js'), s); console.log(Math.round(s.length / 1024), 'KB'); await b.close(); srv.close();
});
