// Render specific times to JPEGs for review. Usage: node tools/snap.js 1.5 4 7.2 ...  (env W=960 for width)
const fs = require('fs');
const path = require('path');
const { openStage } = require('./browser');

(async () => {
  const width = parseInt(process.env.W || '1280', 10);
  const outDir = path.resolve(__dirname, '..', 'out', 'snaps');
  fs.mkdirSync(outDir, { recursive: true });
  const stage = await openStage(width);
  for (const arg of process.argv.slice(2)) {
    const t = parseFloat(arg);
    const t0 = Date.now();
    const buf = await stage.grab(t, 'jpeg');
    const file = path.join(outDir, `t${t.toFixed(2)}.jpg`);
    fs.writeFileSync(file, buf);
    console.log(file, `${Date.now() - t0}ms`);
  }
  await stage.close();
})().catch((e) => { console.error(e); process.exit(1); });
