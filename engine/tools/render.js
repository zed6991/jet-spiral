// Parallel export: N headless Chrome workers each encode a contiguous frame range, then the
// segments are joined losslessly (concat, stream copy) and the mix is muxed in.
// Usage: node tools/render.js <shortDir> [width=1080] [out=<shortDir>/out/short.mp4]
//   env UPSCALE=1440 (also write a 1440p upload master), WORKERS=n (default min(10, cores-2)), JPEG=1 (lossy frame transfer, old default), CRF=16, FPS=n (else short.json "fps", else 30)
//   Frames go to x264 as lossless PNG: same render time as JPEG, measurably closer to the page (SSIM).
const { spawn, spawnSync } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');
const { openStage } = require('./browser');

// frame rate: env FPS, else short.json "fps", else 60 for the real style and 30 for the rest
let FPS = 30;
const CRF = process.env.CRF || '16';
const X264 = ['-c:v', 'libx264', '-preset', 'medium', '-crf', CRF, '-pix_fmt', 'yuv420p', '-profile:v', 'high',
  '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];

// video frames actually in a file (packet count: fast, no decode)
function frameCount(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file]);
  return parseInt(String(r.stdout).trim(), 10) || 0;
}

function run(args, stdio = ['ignore', 'inherit', 'inherit']) {
  const p = spawn('ffmpeg', args, { stdio });
  const done = new Promise((res, rej) => p.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg exit ' + c)))));
  return { p, done };
}

async function renderRange(shortDir, width, from, to, segFile, onFrame) {
  const png = !process.env.JPEG;
  const ff = run(['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', png ? 'png' : 'mjpeg', '-i', '-',
    ...X264, segFile], ['pipe', 'inherit', 'inherit']);
  let stage;
  try { stage = await openStage(shortDir, width); } catch (e) { console.error('worker failed to open the page:', e.message); ff.p.stdin.end(); throw e; }
  try {
    for (let i = from; i < to; i++) {
      const buf = await stage.grab(i / FPS, png ? 'png' : 'jpeg');
      if (!ff.p.stdin.write(buf)) await new Promise((r) => ff.p.stdin.once('drain', r));
      onFrame();
    }
  } finally {
    ff.p.stdin.end();
    await stage.close();
  }
  await ff.done;
}

async function main() {
  const shortDir = path.resolve(process.argv[2] || '.');
  const spec = JSON.parse(fs.readFileSync(path.join(shortDir, 'short.json'), 'utf8'));
  FPS = parseInt(process.env.FPS || spec.fps || (spec.style === 'real' ? '60' : '30'), 10);
  const width = parseInt(process.argv[3] || '1080', 10);
  const out = path.resolve(process.argv[4] || path.join(shortDir, 'out', 'short.mp4'));
  const workers = parseInt(process.env.WORKERS || String(Math.max(1, Math.min(10, os.cpus().length - 2))), 10);
  const audio = path.join(shortDir, 'audio', 'mix.wav');
  if (!fs.existsSync(audio)) throw new Error('missing ' + audio + ' (run the mix step first)');
  const tmp = path.join(shortDir, 'out', '_segments');
  fs.mkdirSync(tmp, { recursive: true });

  // probe duration from the page itself (spec-driven)
  const probe = await openStage(shortDir, 64);
  const full = Math.round(probe.duration * FPS);
  await probe.close();
  // FROM/TO (seconds) render a clip only, e.g. for trials: FROM=0 TO=27
  const f0 = Math.round(parseFloat(process.env.FROM || '0') * FPS), f1 = Math.min(full, process.env.TO ? Math.round(parseFloat(process.env.TO) * FPS) : full);
  const total = f1 - f0;

  const t0 = Date.now();
  let doneFrames = 0;
  const tick = () => {
    doneFrames++;
    if (doneFrames % 60 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`frame ${doneFrames}/${total}  ${el.toFixed(0)}s  eta ${((el / doneFrames) * (total - doneFrames)).toFixed(0)}s`);
    }
  };
  const per = Math.ceil(total / workers);
  const segs = [];
  const jobs = [];
  for (let w = 0; w < workers; w++) {
    const from = f0 + w * per, to = Math.min(f1, from + per);
    if (from >= to) break;
    const seg = path.join(tmp, `seg${String(w).padStart(2, '0')}.mp4`);
    segs.push(seg);
    jobs.push(renderRange(shortDir, width, from, to, seg, tick));
  }
  await Promise.all(jobs);
  // a worker's encoder can end early without an error; never ship a silently truncated video
  segs.forEach((seg, w) => {
    const want = Math.min(f1, f0 + (w + 1) * per) - (f0 + w * per), got = frameCount(seg);
    if (got !== want) throw new Error(`segment ${path.basename(seg)} has ${got} of ${want} frames (segments kept in ${tmp})`);
  });

  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
  await run(['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-ss', String(f0 / FPS), '-i', audio, '-map', '0:v', '-map', '1:a',
    '-c:v', 'copy', '-af', 'apad', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-t', (total / FPS).toFixed(3), '-movflags', '+faststart', out]).done;  // length from the frames: never trim video to the audio
  const outFrames = frameCount(out);
  if (outFrames !== total) throw new Error(`joined video has ${outFrames} of ${total} frames (segments kept in ${tmp})`);
  fs.rmSync(tmp, { recursive: true, force: true });
  // UPSCALE=1440: also write <out>_1440.mp4. YouTube gives a 1440p upload an extra 1440p stream at about three times the 1080p
  // bitrate (measured 14 Nov 2026: 11.6 Mbps against 3.8 Mbps, VP9, 60 fps). youtube.py uploads this file when it exists.
  if (process.env.UPSCALE && width < +process.env.UPSCALE) {
    const big = out.replace(/\.mp4$/, `_${+process.env.UPSCALE}.mp4`);
    await run(['-y', '-v', 'error', '-i', out, '-vf', `scale=${+process.env.UPSCALE}:-2:flags=lanczos`, ...X264.map((v) => (v === CRF ? '14' : v)),
      '-c:a', 'copy', '-movflags', '+faststart', big]).done;
    console.log(`upscaled master -> ${big}`);
  }
  console.log(`done ${width}px x ${total} frames, ${segs.length} workers -> ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

main().catch((e) => { console.error(e); process.exit(1); });
