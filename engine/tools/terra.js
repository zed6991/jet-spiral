// Offline renderer for web/terra.html (photoreal procedural landscape, no ComfyUI / Blender).
// Stills:  node engine/tools/terra.js still <out.png> [t=0] [query]     e.g. "w=360&spp=2"
// Video:   node engine/tools/terra.js video <out.mp4> [query]           e.g. "w=1080&spp=12"
// Query params go straight to the page (w, spp, expo, fps, dur, cx, cy, cz, yaw, pitch, fov, sel, saz).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');

const WEB = path.resolve(__dirname, '..', 'web');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function serve() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      const f = path.resolve(WEB, decodeURIComponent(req.url.split('?')[0]).slice(1));
      if (!f.startsWith(WEB + path.sep)) { res.writeHead(403); return res.end(); }
      fs.readFile(f, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(d); });
    });
    s.listen(0, '127.0.0.1', () => resolve(s));
  });
}

async function open(query) {
  const server = await serve();
  const q = new URLSearchParams(query);
  const w = +(q.get('w') || 1080), h = Math.round(w * 16 / 9);
  const browser = await puppeteer.launch({
    executablePath: CHROME, headless: true, protocolTimeout: 0,
    args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog',
      '--disable-background-timer-throttling', '--force-color-profile=srgb', `--window-size=${w},${h}`],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  page.on('console', (m) => console.log('[page]', m.text()));
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/terra.html?${query}`);
  await page.waitForFunction('window.READY === true || document.body.dataset.error', { timeout: 120000 });
  const err = await page.evaluate(() => document.body.dataset.error);
  if (err) throw new Error(err);
  console.log('GPU:', await page.evaluate(() => window.GPU));
  const grab = async (t) => {
    const url = await page.evaluate(async (tt) => { await window.renderFrame(tt); return document.getElementById('stage').toDataURL('image/png'); }, t);
    return Buffer.from(url.split(',')[1], 'base64');
  };
  return { page, grab, close: async () => { await browser.close(); server.close(); } };
}

async function main() {
  const [mode, out] = process.argv.slice(2);
  if (mode === 'still') {
    const times = (process.argv[4] || '0').split(',').map(Number), query = process.argv[5] || 'w=360&spp=2';
    const st = await open(query);
    for (const t of times) {
      const t0 = Date.now(); const buf = await st.grab(t);
      const f = times.length > 1 ? out.replace(/\.png$/, `_${t}.png`) : out;
      fs.writeFileSync(f, buf); console.log(f, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
    await st.close();
  } else if (mode === 'video') {
    const query = process.argv[4] || 'w=1080&spp=12';
    const q = new URLSearchParams(query);
    const fps = +(q.get('fps') || 30), dur = +(q.get('dur') || 3), n = Math.round(fps * dur);
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '12', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error('ffmpeg ' + c)))));
    const st = await open(query);
    const T0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await st.grab(i / fps);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      const el = (Date.now() - T0) / 1000;
      console.log(`frame ${i + 1}/${n}  ${el.toFixed(0)}s  eta ${(el / (i + 1) * (n - i - 1)).toFixed(0)}s`);
    }
    ff.stdin.end(); await done; await st.close();
    console.log('wrote', out);
  } else {
    console.log('usage: terra.js still <out.png> [t,...] [query] | video <out.mp4> [query]');
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
