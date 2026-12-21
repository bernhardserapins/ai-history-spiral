// node tools/og.js [site dir] [out png] : the 1200x630 picture that link previews show (og:image), made from the opening view (needs Playwright)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..')), out = path.resolve(process.argv[3] || path.join(root, 'og.png'));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(root, p), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined });
  const ctx = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' }), page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForSelector('#loading', { state: 'detached' });
  await page.addStyleTag({ content: `
    header,#hint,#start,#year,#today,#knob{display:none!important}
    #intro{background:none!important;border:0!important;right:64px!important;bottom:auto!important;top:112px;width:520px!important;max-height:none!important;overflow:visible!important;padding:0!important}
    #intro h2{font-size:92px!important;line-height:.92!important;font-stretch:118%;letter-spacing:-.03em;margin:0 0 26px!important}
    #intro p{font-size:27px!important;line-height:1.25!important;font-weight:600;margin:0!important;text-wrap:balance}
    #intro p b{display:block;margin-top:18px;color:#ff2e7e;font-weight:800}
    footer{padding:26px 64px 30px!important}#bar button span{font-size:13.5px!important;overflow:visible!important}` });
  await page.evaluate(() => { const i = document.getElementById('intro'); i.querySelector('h2').textContent = 'A history of AI'; i.querySelector('p').innerHTML = 'Eighty years of thinking machines, on one spiral.<b>1943 to today, and beyond</b>'; });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1200);
  await page.screenshot({ path: out });
  console.log('wrote', out); await b.close(); srv.close();
});
