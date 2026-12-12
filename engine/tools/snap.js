// Render stills for review: node tools/snap.js <shortDir> [t ...]   (no times = one per board item + hook + finale)
// env W=540 width. Writes <shortDir>/out/snaps/t*.jpg and a contact sheet <shortDir>/out/sheet.jpg.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { openStage } = require('./browser');

(async () => {
  const shortDir = path.resolve(process.argv[2] || '.');
  const width = parseInt(process.env.W || '540', 10);
  const outDir = path.join(shortDir, 'out', 'snaps');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const stage = await openStage(shortDir, width);
  let times = process.argv.slice(3).map(parseFloat);
  if (!times.length) times = await stage.page.evaluate(() => window.reviewTimes());
  const files = [];
  for (const t of times) {
    const file = path.join(outDir, `t${t.toFixed(2)}.jpg`);
    fs.writeFileSync(file, await stage.grab(t, 'jpeg'));
    files.push(file);
  }
  await stage.close();
  const cols = Math.min(files.length, 7);
  const sheet = process.env.SHEET ? path.resolve(process.env.SHEET) : path.join(shortDir, 'out', 'sheet.jpg');   // SHEET=path: own contact sheet (parallel agents)
  const py = `import sys
from PIL import Image
fs=sys.argv[2:];ims=[Image.open(f) for f in fs];w,h=ims[0].size;c=${cols}
` +
    `s=Image.new('RGB',(w*c,h*((len(ims)+c-1)//c)))
for i,im in enumerate(ims): s.paste(im,((i%c)*w,(i//c)*h))
s.save(sys.argv[1],quality=85)`;
  const r = spawnSync('python', ['-c', py, sheet, ...files]);
  if (r.status !== 0) console.error(r.stderr.toString());
  console.log(`${files.length} stills (${times.map((t) => t.toFixed(1)).join(' ')}) -> ${sheet} `);
})().catch((e) => { console.error(e); process.exit(1); });
