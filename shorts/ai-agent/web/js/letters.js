// Ransom-note style letters: each glyph cut from a different scrap of paper.
'use strict';

const LETTER_FONTS = [
  ["400", 'Abril Fatface'], ["400", 'Archivo Black'], ["400", 'Special Elite'], ["400", 'DM Serif Display'],
  ["400", 'Bebas Neue'], ["400", 'Rubik Mono One'], ["900", 'Playfair Display'], ["700", 'Caveat'],
];
const LETTER_PAPERS = [
  ['cream', PAL.ink], ['mustardDots', PAL.ink], ['coral', PAL.cream], ['tealDots', PAL.cream],
  ['white', PAL.red], ['kraft', PAL.ink], ['pink', PAL.plum], ['sky', PAL.night], ['ink', PAL.mustard],
  ['whiteSheet', PAL.ink], ['red', PAL.white], ['sage', PAL.ink], ['night2', PAL.mustard], ['lavender', PAL.white],
];

const LETTER_CACHE = new Map();

// Pre-render one letter card (device-resolution offscreen canvas).
function letterCard(ch, seed, size = 110) {
  const key = ch + ':' + seed + ':' + size;
  if (LETTER_CACHE.has(key)) return LETTER_CACHE.get(key);
  const r = rng(seed);
  const [weight, family] = LETTER_FONTS[Math.floor(r() * LETTER_FONTS.length)];
  const [paperName, fg] = LETTER_PAPERS[Math.floor(r() * LETTER_PAPERS.length)];
  const fs = size * (family === 'Bebas Neue' ? 1.25 : family === 'Rubik Mono One' ? 0.78 : family === 'Caveat' ? 1.2 : 1);
  const probe = makeCanvas(8, 8).getContext('2d');
  probe.font = `${weight} ${fs}px '${family}'`;
  const m = probe.measureText(ch);
  const asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
  const gw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
  const padX = 12 + r() * 12, padY = 10 + r() * 12;
  const w = Math.max(gw + padX * 2, size * 0.5), h = asc + desc + padY * 2;
  const margin = 30;
  const c = makeCanvas(Math.ceil((w + margin * 2) * RS), Math.ceil((h + margin * 2) * RS));
  const g = c.getContext('2d');
  g.scale(RS, RS);
  g.translate(margin, margin);
  // scissor-cut polygon with 4-6 corners
  const jit = () => (r() - 0.5) * 12;
  const poly = [[jit(), jit()], [w * (0.4 + r() * 0.2), jit() - 3], [w + jit(), jit()], [w + jit(), h * (0.5 + jit() / 40)], [w + jit(), h + jit()], [jit(), h + jit()]];
  g.shadowColor = 'rgba(28, 16, 10, 0.4)';
  g.shadowBlur = 10 * RS;
  g.shadowOffsetX = 3 * RS;
  g.shadowOffsetY = 6 * RS;
  g.beginPath(); tracePoly(g, roughen(poly, 0.6, seed, 12));
  g.fillStyle = PAPERS[paperName];
  g.fill();
  clearShadow(g);
  g.save(); g.clip();
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
  g.fillStyle = gr; g.fillRect(-20, -20, w + 40, h + 40);
  g.restore();
  g.font = `${weight} ${fs}px '${family}'`;
  g.fillStyle = fg;
  g.textBaseline = 'alphabetic';
  g.fillText(ch, padX + m.actualBoundingBoxLeft, padY + asc);
  const card = { canvas: c, w, h, margin, rot: (r() - 0.5) * 0.24, dy: (r() - 0.5) * 18 };
  LETTER_CACHE.set(key, card);
  return card;
}

function buildWord(word, seedBase, size) {
  return [...word].map((ch, i) => letterCard(ch, seedBase + i * 7919, size));
}

// Draw a word of cards; appear = seconds since the word's cue (<0 hidden)
function drawWord(ctx, cards, x, y, appear, opts = {}) {
  if (appear < 0) return 0;
  const gap = opts.gap ?? -4;
  const total = cards.reduce((a, c) => a + c.w + gap, -gap);
  let cx = opts.align === 'left' ? x : x - total / 2;
  cards.forEach((c, i) => {
    const local = appear - i * (opts.stagger ?? 0.03);
    if (local < 0) { cx += c.w + gap; return; }
    // stop-motion slap: big -> settle, on twos
    const q = stepT(local, 15);
    const p = clamp(q / 0.2);
    const sc = p < 1 ? lerp(1.55, 1, ease.back(p, 3)) : 1;
    const wig = p < 1 ? (1 - p) * 0.25 : 0;
    ctx.save();
    ctx.translate(cx + c.w / 2, y + c.dy + c.h / 2 - c.h);
    ctx.rotate(c.rot + wig * (i % 2 ? 1 : -1));
    ctx.scale(sc, sc);
    ctx.globalAlpha *= clamp(q / 0.05);
    ctx.drawImage(c.canvas, -c.w / 2 - c.margin, -c.h / 2 - c.margin, c.canvas.width / RS, c.canvas.height / RS);
    ctx.restore();
    cx += c.w + gap;
  });
  return total;
}

function wordWidth(cards, gap = -4) { return cards.reduce((a, c) => a + c.w + gap, -gap); }
