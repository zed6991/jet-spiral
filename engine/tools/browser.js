// Shared helpers: tiny static server + headless Chrome page ready to render frames of one short.
// The engine's web/ folder is served at /, the short's own folder at /short/ (short.json, audio/words.json, mix).
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const puppeteer = require('puppeteer-core');

const WEB = path.resolve(__dirname, '..', 'web');
const CACHE_DIRS = ['Default/GPUCache', 'ShaderCache', 'GPUPersistentCache', 'GrShaderCache', 'GraphiteDawnCache'];
// Chrome location: env CHROME wins, else the first standard install path that exists on this OS.
const CHROME_PATHS = {
  win32: ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/Application/chrome.exe')],
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    path.join(process.env.HOME || '', 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'),
    '/Applications/Chromium.app/Contents/MacOS/Chromium'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
};
function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const found = (CHROME_PATHS[process.platform] || []).find((p) => fs.existsSync(p));
  if (!found) throw new Error(`Chrome not found in the usual places for ${process.platform}; set CHROME=/path/to/chrome`);
  return found;
}
const CHROME = findChrome();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json', '.mp3': 'audio/mpeg' };

function resolveFile(shortDir, url) {
  const rel = decodeURIComponent(url.split('?')[0]);
  const [base, sub] = rel.startsWith('/short/') ? [shortDir, rel.slice(7)] : [WEB, rel === '/' ? 'index.html' : rel.slice(1)];
  const file = path.resolve(base, sub);
  return file.startsWith(path.resolve(base) + path.sep) ? file : null;
}

function serve(shortDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const file = resolveFile(shortDir, req.url);
      if (!file) { res.writeHead(403); res.end(); return; }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function openStage(shortDir, width = 1080) {
  const server = await serve(path.resolve(shortDir));
  // heavy GPU styles (real: photoreal raymarcher) need the real Metal GPU, not the software fallback
  const gpuStyle = ['real'].includes(JSON.parse(fs.readFileSync(path.join(shortDir, 'short.json'), 'utf8')).style);
  // Shader cache: on D3D11 a big kit takes 3-30 min to compile per Chrome launch, and puppeteer's throwaway profile
  // loses the compiled shaders. Each launch gets its own profile (parallel workers can't share one), seeded from a
  // persistent cache dir (CHROME_PROFILE, default ~/.cache/rl-chrome off macOS; CHROME_PROFILE=0 disables).
  const seed = process.env.CHROME_PROFILE === '0' || (!process.env.CHROME_PROFILE && process.platform === 'darwin') ? null
    : (process.env.CHROME_PROFILE || path.join(os.homedir(), '.cache', 'rl-chrome'));
  let profile = null;
  if (gpuStyle && seed) {
    fs.mkdirSync(seed, { recursive: true });
    profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rl-chrome-'));
    for (const d of CACHE_DIRS) if (fs.existsSync(path.join(seed, d))) fs.cpSync(path.join(seed, d), path.join(profile, d), { recursive: true });
  }
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true, protocolTimeout: 0,
    ...(profile ? { userDataDir: profile } : {}),
    args: ['--disable-gpu-vsync', '--force-color-profile=srgb', '--disable-background-timer-throttling',
      ...(gpuStyle ? [`--use-angle=${process.env.ANGLE || (process.platform === 'darwin' ? 'metal' : 'd3d11')}`, '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] : [])],
  });
  const page = await browser.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') console.log('[page]', m.text()); });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const port = server.address().port;
  const spec = JSON.parse(fs.readFileSync(path.join(shortDir, 'short.json'), 'utf8')), style = spec.style;  // e.g. "blueprint" -> blueprint.html
  const fps = process.env.FPS || spec.fps || (style === 'real' ? 60 : 30);   // real defaults to 60: smoother whips and spins
  await page.goto(`http://127.0.0.1:${port}/${style || 'index'}.html?render=1&w=${width}&fps=${fps}${process.env.DRAFT ? "&draft=1" : ""}${process.env.SPP ? "&spp=" + parseInt(process.env.SPP, 10) : ""}`);
  await page.waitForFunction('window.READY === true || document.body.dataset.error', { timeout: parseInt(process.env.READY_TIMEOUT || '180000', 10) });   // READY_TIMEOUT (ms): heavy kits compile slowly on D3D11
  const err = await page.evaluate(() => document.body.dataset.error);
  if (err) throw new Error(err);
  const duration = await page.evaluate(() => window.DURATION);
  const grab = async (t, type = 'jpeg') => {
    const url = await page.evaluate(async (tt, ty) => {
      await window.renderFrame(tt);   // async styles (reel) load footage frames on demand
      return document.getElementById('stage').toDataURL(ty === 'png' ? 'image/png' : 'image/jpeg', 0.95);
    }, t, type);
    return Buffer.from(url.split(',')[1], 'base64');
  };
  const close = async () => {
    await browser.close(); server.close();
    if (!profile) return;
    try {   // save newly compiled shaders back to the seed (newest cache wins), then drop the private profile
      for (const d of CACHE_DIRS) if (fs.existsSync(path.join(profile, d))) fs.cpSync(path.join(profile, d), path.join(seed, d), { recursive: true, force: true });
      fs.rmSync(profile, { recursive: true, force: true });
    } catch (e) { console.log('[cache]', e.message); }
  };
  return { page, grab, close, duration };
}

module.exports = { openStage };
