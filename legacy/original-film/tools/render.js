// Export the animation frame-by-frame through headless Chrome into ffmpeg, then mux the mix.
// Usage: node tools/render.js [width=2560] [out=out/what_will_you_make.mp4]
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { openStage } = require('./browser');

const FPS = 30;
const DURATION = 30;

(async () => {
  const width = parseInt(process.argv[2] || '2560', 10);
  const height = Math.round((width * 9) / 16);
  const root = path.resolve(__dirname, '..');
  const out = path.resolve(root, process.argv[3] || 'out/what_will_you_make.mp4');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const audio = path.join(root, 'web', 'assets', 'audio', 'mix.wav');
  const ff = spawn('ffmpeg', [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-i', audio,
    '-map', '0:v', '-map', '1:a',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-shortest', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));

  const stage = await openStage(width);
  const total = FPS * DURATION;
  const t0 = Date.now();
  for (let i = 0; i < total; i++) {
    const buf = await stage.grab(i / FPS, 'png');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`frame ${i}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await stage.close();
  await done;
  console.log(`done ${width}x${height} -> ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})().catch((e) => { console.error(e); process.exit(1); });
