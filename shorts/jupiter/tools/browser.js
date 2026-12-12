// Shared helpers: tiny static server + headless Chrome page ready to render frames.
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const WEB = path.resolve(__dirname, '..', 'web');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json' };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]);
      const file = path.join(WEB, rel === '/' ? 'index.html' : rel);
      if (!file.startsWith(WEB)) { res.writeHead(403); res.end(); return; }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function openStage(width = 1920) {
  const server = await serve();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-background-timer-throttling'],
  });
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const port = server.address().port;
  await page.goto(`http://127.0.0.1:${port}/index.html?render=1&w=${width}`);
  await page.waitForFunction('window.READY === true || document.body.dataset.error', { timeout: 120000 });
  const err = await page.evaluate(() => document.body.dataset.error);
  if (err) throw new Error(err);
  const grab = async (t, type = 'png') => {
    const url = await page.evaluate((tt, ty) => {
      window.renderFrame(tt);
      return document.getElementById('stage').toDataURL(ty === 'png' ? 'image/png' : 'image/jpeg', 0.97);
    }, t, type);
    return Buffer.from(url.split(',')[1], 'base64');
  };
  const close = async () => { await browser.close(); server.close(); };
  return { page, grab, close };
}

module.exports = { openStage };
