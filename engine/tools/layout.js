// Text layout audit for the real style: node engine/tools/layout.js <shortDir>   (env STEP=0.2 seconds between samples)
// Asks the page for every piece of text it draws at each sample time (no raymarching, so the whole film takes seconds)
// and writes <shortDir>/out/layout.txt:
//   FAIL  a caption overlaps on-screen text, or text runs off the frame
//   WARN  two on-screen labels overlap, text sits under the Shorts interface, or text is too small to read on a phone
// Exit code 1 when there is a FAIL.
const fs = require('fs');
const path = require('path');
const { openStage } = require('./browser');

const W = 1080, H = 1920;
const EDGE = 24;              // text closer to the frame edge than this is cut off
const UI_BOTTOM = 0.86 * H;   // Shorts title, channel and music rows sit below this
const RAIL = { x: W - 140, y0: 0.52 * H, y1: 0.86 * H };   // like / comment / share buttons
const MIN_PX = 28;            // smaller text is unreadable on a phone
const MIN_HOLD = 0.35;        // ignore overlaps shorter than this (letters crossing during an animation)

const area = (b) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);
const inter = (a, b) => area({ x0: Math.max(a.x0, b.x0), y0: Math.max(a.y0, b.y0), x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1) });

// kinetic() draws one letter at a time and shadowText() may draw twice: join boxes that share a line into one label
function labels(boxes) {
  const out = [];
  for (const b of boxes.slice().sort((p, q) => p.x0 - q.x0)) {
    const h = b.y1 - b.y0;
    const m = out.find((o) => o.px === b.px && Math.abs((o.y0 + o.y1) / 2 - (b.y0 + b.y1) / 2) < 0.45 * Math.max(h, o.y1 - o.y0) &&
      b.x0 - o.x1 < 0.7 * b.px && o.x0 - b.x1 < 0.7 * b.px);
    if (!m) { out.push({ ...b }); continue; }
    if (!(b.x0 >= m.x0 && b.x1 <= m.x1 && m.s.includes(b.s))) m.s = b.x0 >= m.x0 ? m.s + (b.x0 - m.x1 > 0.18 * b.px ? ' ' : '') + b.s : b.s + (m.x0 - b.x1 > 0.18 * b.px ? ' ' : '') + m.s;
    m.x0 = Math.min(m.x0, b.x0); m.x1 = Math.max(m.x1, b.x1); m.y0 = Math.min(m.y0, b.y0); m.y1 = Math.max(m.y1, b.y1);
  }
  return out;
}

(async () => {
  const dir = path.resolve(process.argv[2] || '.');
  const step = parseFloat(process.env.STEP || '0.2');
  const stage = await openStage(dir, 270);
  const found = new Map();   // message -> {level, times: []}
  const hit = (level, msg, t) => { if (!found.has(msg)) found.set(msg, { level, times: [] }); found.get(msg).times.push(t); };
  for (let t = 0.1; t < stage.duration - 0.05; t += step) {
    const boxes = await stage.page.evaluate((tt) => window.auditFrame(tt), t);
    const ui = labels(boxes.filter((b) => b.layer === 'ui')), cap = labels(boxes.filter((b) => b.layer === 'caption'));
    for (const c of cap) for (const u of ui) if (inter(c, u) > 0.08 * Math.min(area(c), area(u))) hit('FAIL', `caption overlaps "${u.s}"`, t);
    for (let i = 0; i < ui.length; i++) for (let j = i + 1; j < ui.length; j++) {
      if (inter(ui[i], ui[j]) > 0.25 * Math.min(area(ui[i]), area(ui[j]))) hit('WARN', `"${ui[i].s}" overlaps "${ui[j].s}"`, t);
    }
    for (const b of [...ui, ...cap]) {
      const name = `${b.layer === 'caption' ? 'caption' : 'text'} "${b.s}"`;
      if (b.x0 < EDGE || b.x1 > W - EDGE || b.y0 < EDGE || b.y1 > H - EDGE) {
        if (b.x1 > 0 && b.x0 < W && b.y1 > 0 && b.y0 < H) hit('FAIL', `${name} runs off the frame`, t);
      } else if (b.y1 > UI_BOTTOM) hit('WARN', `${name} sits under the Shorts title bar (below ${Math.round(UI_BOTTOM)} px)`, t);
      else if (b.x1 > RAIL.x && b.y1 > RAIL.y0 && b.y0 < RAIL.y1) hit('WARN', `${name} sits under the Shorts buttons on the right`, t);
      if (b.layer === 'ui' && b.px > 0 && b.px < MIN_PX) hit('WARN', `text "${b.s}" is ${b.px} px: too small for a phone (min ${MIN_PX})`, t);
    }
  }
  await stage.close();
  const lines = [];
  for (const [msg, f] of found) {
    const span = f.times[f.times.length - 1] - f.times[0] + step;
    if (f.times.length * step < MIN_HOLD) continue;
    lines.push(`${f.level}  ${f.times[0].toFixed(1)}-${(f.times[0] + span).toFixed(1)}s  ${msg}`);
  }
  lines.sort((a, b) => a.slice(0, 4).localeCompare(b.slice(0, 4)) || parseFloat(a.slice(6)) - parseFloat(b.slice(6)));
  const fails = lines.filter((l) => l.startsWith('FAIL')).length;
  lines.push(`${fails} failure(s), ${lines.length - fails} warning(s)`);
  fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'out', 'layout.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
