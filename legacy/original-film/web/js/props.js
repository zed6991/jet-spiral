// Cut-paper props used across scenes.
'use strict';

function paperStar(ctx, x, y, r, opts = {}) {
  const tw = opts.twinkle ?? 1;
  const seed = opts.seed ?? 1;
  const k = Frame.st * 3 + seed * 1.7;
  const sc = 1 + 0.08 * tw * Math.sin(k * 2.3) + 0.05 * tw * noise1(k, seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.rot ?? 0) + 0.06 * tw * Math.sin(k * 1.3));
  ctx.scale(sc * (opts.s ?? 1), sc * (opts.s ?? 1));
  if (opts.glow) {
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.2);
    g.addColorStop(0, `rgba(255, 226, 150, ${0.35 * opts.glow})`);
    g.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * 3.2, 0, TAU); ctx.fill();
  }
  cut(ctx, roughen(starPts(0, 0, r, r * 0.46), r * 0.03, seed, r * 0.25), { paper: opts.paper || 'mustard', depth: opts.depth ?? 0.8, shade: true });
  ctx.restore();
}

// tiny crayon sparkle doodle
function sparkle(ctx, x, y, r, seed = 1, alpha = 1, color = PAL.cream) {
  const k = 0.75 + 0.25 * Math.sin(Frame.st * 4 + seed * 3);
  ink(ctx, [[x - r * k, y], [x + r * k, y]], { w: 2.4, color, seed, alpha: 0.9 * alpha, taper: [0.2, 0.2], perSeg: 2 });
  ink(ctx, [[x, y - r * k], [x, y + r * k]], { w: 2.4, color, seed: seed + 3, alpha: 0.9 * alpha, taper: [0.2, 0.2], perSeg: 2 });
}

function crescentPts(r, n = 90) {
  const ic = [r * 0.42, -r * 0.2], ir = r * 0.88;
  const outer = [], inner = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const ox = Math.cos(a) * r, oy = Math.sin(a) * r;
    if (Math.hypot(ox - ic[0], oy - ic[1]) > ir) outer.push([a, ox, oy]);
    const ix = ic[0] + Math.cos(a) * ir, iy = ic[1] + Math.sin(a) * ir;
    if (Math.hypot(ix, iy) < r) inner.push([a, ix, iy]);
  }
  // order outer arc contiguously (it wraps around angle 0 potentially)
  const sortArc = (arr) => {
    arr.sort((p, q) => p[0] - q[0]);
    let gapI = 0, gap = 0;
    for (let i = 0; i < arr.length; i++) {
      const d = (arr[(i + 1) % arr.length][0] - arr[i][0] + TAU) % TAU;
      if (d > gap) { gap = d; gapI = i; }
    }
    return [...arr.slice(gapI + 1), ...arr.slice(0, gapI + 1)];
  };
  const o = sortArc(outer).map((p) => [p[1], p[2]]);
  const inn = sortArc(inner).map((p) => [p[1], p[2]]).reverse();
  return [...o, ...inn];
}

function paperMoon(ctx, x, y, r, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.4);
  g.addColorStop(0, 'rgba(255, 236, 190, 0.22)');
  g.addColorStop(1, 'rgba(255, 236, 190, 0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, TAU); ctx.fill();
  cut(ctx, roughen(crescentPts(r), 0.9, 31, 10), { paper: 'cream', depth: 1.2, shade: true });
  ink(ctx, circlePts(-r * 0.62, r * 0.18, r * 0.09, r * 0.09, 8).concat([[-r * 0.62 + r * 0.09, r * 0.18]]), { w: 2, alpha: 0.35, seed: 5 });
  ink(ctx, circlePts(-r * 0.45, r * 0.55, r * 0.06, r * 0.06, 8).concat([[-r * 0.45 + r * 0.06, r * 0.55]]), { w: 2, alpha: 0.35, seed: 6 });
  ctx.restore();
}

// Torn paper landscape layer: top edge follows fbm.
function hillLayer(ctx, opts) {
  const { y, amp, freq, seed, paper, x0 = -400, x1 = W + 400, bottom = H + 400 } = opts;
  const pts = [];
  for (let x = x0; x <= x1; x += 40) {
    const h = y + amp * fbm1(x * freq, seed, 3) + (opts.bump ? opts.bump(x) : 0);
    pts.push([x, h]);
  }
  pts.push([x1, bottom], [x0, bottom]);
  torn(ctx, pts, { paper, seed, amp: 3.2, seg: 9, depth: opts.depth ?? 1.2, coreGrow: 4.5 });
}

function paperTree(ctx, x, y, s, seed = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ink(ctx, [[0, 0], [-2, -60], [3, -120]], { w: 9, seed, taper: [0.9, 0.5] });
  ink(ctx, [[-1, -70], [-26, -98]], { w: 4, seed: seed + 1 });
  cut(ctx, roughen(circlePts(0, -150, 58, 52, 20), 4, seed + 2, 12), { paper: 'forest', depth: 1, smooth: true, shade: true });
  cut(ctx, roughen(circlePts(-30, -120, 36, 32, 16), 3, seed + 3, 10), { paper: 'teal', depth: 0.8, smooth: true, shade: true });
  cut(ctx, roughen(circlePts(28, -128, 30, 28, 16), 3, seed + 4, 10), { paper: 'sage', depth: 0.8, smooth: true, shade: true });
  ctx.restore();
}

function paperHouse(ctx, x, y, s, seed, lit = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  cut(ctx, roughen([[-30, 0], [-30, -44], [0, -72], [30, -44], [30, 0]], 0.8, seed, 10), { paper: 'plum', depth: 0.8 });
  cut(ctx, roughen([[-36, -40], [0, -78], [36, -40], [30, -36], [0, -66], [-30, -36]], 0.8, seed + 1, 10), { paper: 'red', depth: 0.6 });
  const g = ctx.createRadialGradient(0, -24, 2, 0, -24, 40);
  g.addColorStop(0, `rgba(255, 210, 110, ${0.45 * lit})`);
  g.addColorStop(1, 'rgba(255, 210, 110, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(-40, -64, 80, 80);
  cut(ctx, rectPts(-9, -34, 18, 18), { paper: 'mustard', depth: 0.3 });
  ink(ctx, [[0, -34], [0, -16]], { w: 2, seed: seed + 2 });
  ink(ctx, [[-9, -25], [9, -25]], { w: 2, seed: seed + 3 });
  ctx.restore();
}

// Hand-drawn question mark doodle (ink), centred on the dot
function inkQuestion(ctx, x, y, s, progress = 1, seed = 2, color) {
  const pts = [[-22, -60], [-14, -84], [10, -90], [26, -72], [22, -52], [4, -38], [0, -20]].map(([a, b]) => [x + a * s, y + b * s]);
  ink(ctx, pts, { w: 6 * s, progress: clamp(progress * 1.25), seed, color });
  if (progress > 0.8) {
    ctx.fillStyle = color || PAL.ink;
    ctx.beginPath(); ctx.arc(x, y, 5 * s, 0, TAU); ctx.fill();
  }
}

// Speech bubble (cut paper) with handwritten text
function bubble(ctx, x, y, w, h, tail, text, opts = {}) {
  const k = opts.pop ?? 1;
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.rotate(opts.rot ?? 0);
  const pts = circlePts(0, 0, w / 2, h / 2, 36);
  const tip = tail;
  const body = roughen(pts, 1, opts.seed ?? 3, 10);
  cut(ctx, [[tip[0] * 0.25 - 14, h * 0.3], tip, [tip[0] * 0.25 + 14, h * 0.28]], { paper: 'white', depth: 0.8 });
  cut(ctx, body, { paper: 'white', depth: 0.8, smooth: true });
  writeText(ctx, text, 0, opts.size ? opts.size * 0.33 : 16, { size: opts.size ?? 48, align: 'center', progress: opts.progress ?? 1, font: opts.font });
  ctx.restore();
}

// Stacked book (spine facing camera)
function book(ctx, x, y, w, h, paper, title, seed, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  cut(ctx, roughen(rectPts(-w / 2, -h, w, h), 0.7, seed, 12), { paper, depth: 1, shade: true });
  // page block edge
  cut(ctx, rectPts(w / 2 - 12, -h + 6, 10, h - 12), { paper: 'cream', depth: 0 });
  ink(ctx, [[w / 2 - 10, -h * 0.66], [w / 2 - 4, -h * 0.66]], { w: 1, alpha: 0.3, seed: seed + 9, boil: 0 });
  // spine bands
  ink(ctx, [[-w / 2 + 16, -h + 6], [-w / 2 + 16, -6]], { w: 2.5, alpha: 0.4, seed: seed + 1 });
  ink(ctx, [[-w / 2 + 26, -h + 6], [-w / 2 + 26, -6]], { w: 2.5, alpha: 0.4, seed: seed + 2 });
  if (title) {
    ctx.save();
    ctx.font = `700 ${Math.min(h * 0.62, 44)}px 'Caveat'`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(251, 246, 234, 0.92)';
    ctx.fillText(title, 6, -h / 2 + 2);
    ctx.restore();
  }
  ctx.restore();
}

function planet(ctx, x, y, r, paper, seed, ring) {
  ctx.save();
  ctx.translate(x, y);
  if (ring) {
    ctx.save(); ctx.rotate(-0.35);
    cut(ctx, roughen(circlePts(0, 0, r * 1.9, r * 0.5, 40), 1, seed + 5, 10), { paper: ring, depth: 0.8 });
    ctx.restore();
  }
  cut(ctx, roughen(circlePts(0, 0, r, r, 36), 1.2, seed, 10), { paper, depth: 1, shade: true });
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  ctx.globalAlpha = 0.25;
  ink(ctx, [[-r, -r * 0.25], [0, -r * 0.35], [r, -r * 0.2]], { w: r * 0.18, color: '#fff', seed: seed + 1, boil: 0.4 });
  ink(ctx, [[-r, r * 0.3], [0, r * 0.2], [r, r * 0.35]], { w: r * 0.12, color: '#000', seed: seed + 2, boil: 0.4 });
  ctx.restore();
  if (ring) { // front half of ring
    ctx.save(); ctx.rotate(-0.35);
    ctx.beginPath(); ctx.rect(-r * 2, 0, r * 4, r); ctx.clip();
    ctx.lineWidth = r * 0.26;
    ctx.strokeStyle = PAPERS[ring];
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.62, r * 0.36, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// Blank note card
function noteCard(ctx, x, y, w, h, rot, seed = 1, depth = 1.2, paper = 'white') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.8, seed, 16), { paper, depth, shade: true });
  ctx.restore();
}

// Polaroid-style frame; inner(ctx, w, h) draws the vignette content in local coords (0,0 top-left)
function polaroid(ctx, x, y, w, h, rot, caption, inner, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = opts.s ?? 1;
  ctx.scale(s, s);
  const pad = 22, bottom = 86;
  cut(ctx, roughen(rectPts(-w / 2, -h / 2, w, h), 0.6, opts.seed ?? 3, 20), { paper: 'white', depth: opts.depth ?? 1.4 });
  const iw = w - pad * 2, ih = h - pad - bottom;
  ctx.save();
  ctx.translate(-w / 2 + pad, -h / 2 + pad);
  ctx.beginPath(); ctx.rect(0, 0, iw, ih); ctx.clip();
  inner(ctx, iw, ih);
  // inner shadow
  const g = ctx.createLinearGradient(0, 0, 0, 16);
  g.addColorStop(0, 'rgba(0,0,0,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, iw, 16);
  ctx.restore();
  if (caption) writeText(ctx, caption, 0, h / 2 - 30, { size: opts.capSize ?? 50, align: 'center', progress: opts.capProgress ?? 1 });
  tape(ctx, 0, -h / 2, 110, 34, (opts.seed ?? 3) % 2 ? 0.06 : -0.08, opts.seed ?? 3);
  ctx.restore();
}

function flower(ctx, x, y, grow, seed = 1, petal = 'coral') {
  if (grow <= 0) return;
  const stemH = 150 * ease.out(clamp(grow * 1.4));
  ink(ctx, [[x, y], [x + 6, y - stemH * 0.5], [x - 2, y - stemH]], { w: 6, seed, color: PAL.forest, taper: [1, 0.6] });
  const leaf = clamp((grow - 0.25) * 3);
  if (leaf > 0) {
    ctx.save(); ctx.translate(x + 4, y - stemH * 0.45); ctx.rotate(-0.5); ctx.scale(leaf, leaf);
    cut(ctx, [[0, 0], [26, -18], [52, 0], [26, 12]], { paper: 'sage', depth: 0.6, smooth: true });
    ctx.restore();
    ctx.save(); ctx.translate(x + 2, y - stemH * 0.3); ctx.rotate(Math.PI + 0.5); ctx.scale(leaf * 0.8, -leaf * 0.8);
    cut(ctx, [[0, 0], [26, -18], [52, 0], [26, 12]], { paper: 'teal2', depth: 0.6, smooth: true });
    ctx.restore();
  }
  const bloom = ease.back(clamp((grow - 0.55) * 2.4), 2);
  if (bloom > 0) {
    ctx.save(); ctx.translate(x - 2, y - stemH); ctx.scale(bloom, bloom); ctx.rotate(Frame.st * 0.3);
    for (let i = 0; i < 7; i++) {
      ctx.save(); ctx.rotate((i / 7) * TAU);
      cut(ctx, [[0, 0], [14, -16], [0, -44], [-14, -16]], { paper: petal, depth: 0.5, smooth: true });
      ctx.restore();
    }
    cut(ctx, roughen(circlePts(0, 0, 14, 14, 14), 1.2, seed, 5), { paper: 'mustard', depth: 0.5 });
    ctx.restore();
  }
}

function heartPts(cx, cy, s) {
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    const x = 16 * Math.pow(Math.sin(a), 3);
    const y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
    pts.push([cx + x * s, cy + y * s]);
  }
  return pts;
}

function paperHeart(ctx, x, y, s, paper = 'red', depth = 1, seed = 2) {
  cut(ctx, roughen(heartPts(x, y, s), s * 0.05, seed, s * 1.5), { paper, depth, shade: true });
}

function umbrella(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ink(ctx, [[0, 0], [0, 110], [8, 122], [16, 114]], { w: 5, seed: 41, perSeg: 5 });
  const canopy = [];
  for (let i = 0; i <= 20; i++) { const a = Math.PI + (i / 20) * Math.PI; canopy.push([Math.cos(a) * 96, Math.sin(a) * 64]); }
  for (let i = 6; i >= 0; i--) { const u = i / 6; canopy.push([lerp(-96, 96, u), 8 * Math.abs(Math.sin(u * Math.PI * 3))]); }
  cut(ctx, roughen(canopy, 0.8, 42, 10), { paper: 'red', depth: 1, shade: true });
  for (const u of [-0.5, 0, 0.5]) ink(ctx, [[0, -64], [u * 96, 4]], { w: 2, alpha: 0.35, seed: 43 + u * 10 });
  ctx.restore();
}

function domePts(cx, by, w, h, archH, n = 14) {
  // flat bottom at by, straight sides, semicircular-ish top
  const pts = [[cx - w / 2, by], [cx - w / 2, by - h + archH]];
  for (let i = 1; i < n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    pts.push([cx + Math.cos(a) * w / 2, by - h + archH + Math.sin(a) * archH]);
  }
  pts.push([cx + w / 2, by - h + archH], [cx + w / 2, by]);
  return pts;
}

// Mailbox in 3/4 view: body receding to the right, door on the front face flips down.
function mailbox(ctx, x, y, s, lidOpen, flagUp) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  cut(ctx, roughen(rectPts(40, -4, 22, 190), 0.8, 51, 12), { paper: 'kraftDark', depth: 1 });
  // body (side) - offset back and up for depth
  cut(ctx, roughen([[-60, 0], [-60, -75], [-30, -135], [30, -150], [110, -140], [150, -110], [160, -55], [160, -12], [140, 0]], 0.8, 52, 12),
    { paper: 'red', depth: 1.3, shade: true, smooth: false });
  ink(ctx, [[-10, -60], [150, -58]], { w: 2, alpha: 0.3, seed: 54 });
  writeText(ctx, 'THE UNIVERSE', 82, -18, { size: 22, align: 'center', font: 'Special Elite', weight: 400, color: PAL.cream, boil: 0.4 });
  // flag on the side
  ctx.save(); ctx.translate(130, -70); ctx.rotate(flagUp ? -1.5 : 0.15);
  cut(ctx, [[0, -4], [0, 4], [74, 4], [74, -4]], { paper: 'mustard', depth: 0.6 });
  cut(ctx, [[50, -4], [74, -4], [74, -30], [50, -30]], { paper: 'mustard', depth: 0.6 });
  ctx.restore();
  // front face: opening (dark, empty) + door hinged at the bottom
  const front = domePts(-66, 0, 104, 128, 52, 16);
  cut(ctx, roughen(front, 0.6, 55, 10), { paper: 'plum', depth: 0.4 });
  ctx.save();
  ctx.beginPath(); tracePoly(ctx, front); ctx.clip();
  ctx.fillStyle = 'rgba(15, 8, 20, 0.55)'; ctx.fillRect(-130, -160, 140, 170);
  ctx.restore();
  const flip = lerp(1, -0.3, clamp(lidOpen)); // foreshortened as it swings toward us and down
  ctx.save();
  ctx.scale(1, flip === 0 ? 0.001 : flip);
  cut(ctx, roughen(domePts(-66, 0, 108, 132, 54, 16), 0.7, 56, 10), { paper: flip > 0 ? 'coral' : 'pink', depth: 1 });
  if (flip > 0) {
    ctx.fillStyle = PAL.ink; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(-66, -96, 6, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.restore();
}

function magnifier(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ink(ctx, [[48, 48], [120, 120]], { w: 18, seed: 61, color: PAL.brown, taper: [0.9, 0.9] });
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU);
  ctx.fillStyle = 'rgba(200, 230, 240, 0.25)'; ctx.fill();
  ctx.restore();
  inkLoop(ctx, circlePts(0, 0, 66, 66, 24), { w: 10, seed: 62 });
  ink(ctx, [[-36, -24], [-20, -42]], { w: 5, color: '#fff', alpha: 0.7, seed: 63 });
  ctx.restore();
}

function pencil(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  cut(ctx, [[0, 0], [30, -14], [30, 14]], { paper: 'kraft', depth: 0.8 });
  cut(ctx, [[0, 0], [10, -5], [10, 5]], { paper: 'ink', depth: 0 });
  cut(ctx, rectPts(30, -14, 190, 28), { paper: 'mustard', depth: 1, shade: true });
  cut(ctx, rectPts(220, -14, 20, 28), { paper: 'white', depth: 0 });
  cut(ctx, roughen(rectPts(240, -14, 26, 28), 0.5, 71, 8), { paper: 'pink', depth: 0.5 });
  ink(ctx, [[36, -4], [214, -4]], { w: 1.5, alpha: 0.3, seed: 72 });
  ctx.restore();
}

function scissors(ctx, x, y, s, rot, open) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  for (const sgn of [1, -1]) {
    ctx.save(); ctx.rotate(sgn * open * 0.35);
    cut(ctx, [[0, -5 * sgn], [120, -2 * sgn], [124, 2 * sgn], [0, 6 * sgn]], { paper: 'white', depth: 0.8 });
    ctx.restore();
    ctx.save(); ctx.rotate(-sgn * open * 0.35);
    ctx.lineWidth = 10; ctx.strokeStyle = PAPERS.coral;
    ctx.beginPath(); ctx.ellipse(-44, 22 * sgn, 30, 18, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
