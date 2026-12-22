// node tools/og.js [site dir] [out png] : the 1200x630 picture that link previews show (og:image), made from the opening view (needs Playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), out = path.resolve(process.argv[3] || path.join(root, 'og.png'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); p.on('pageerror', e => console.error(String(e)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/?q=3`); await p.waitForFunction(() => window.spiral, null, { timeout: 60000 });
  await p.addStyleTag({ content: 'header,footer,#intro div,#loading{display:none!important}#intro p{font-size:27px!important}' });
  await p.evaluate(() => { spiral.manual(); spiral.run(6, 1 / 20); }); await p.waitForTimeout(800);
  await p.screenshot({ path: out }); console.log('wrote', out, Math.round(fs.statSync(out).size / 1024) + ' KB'); await b.close(); srv.close();
});
