// Blueprint style: 16:9 long-form explainer. Every scene is a 1920x1080 drawing panel on one big blueprint
// sheet; lines draw themselves on, and the camera glides from panel to panel (pulling back mid-move).
// Spec: short.json { style: "blueprint", width: 1920, scenes: [scene...], captions?: true, tail?: 4 }
// Scene types: title, bars, diagram, stat, timeline (see engine/README.md "Blueprint style").
'use strict';

const BP = {
  paper: '#123f73', paperDeep: '#0b2a52', line: '#eaf4ff', glow: 'rgba(170, 215, 255, 0.16)',
  thin: 'rgba(234, 244, 255, 0.55)', accent: '#ffd166', red: '#ff7a66', water: 'rgba(120, 200, 255, 0.2)',
  hull: 'rgba(18, 63, 115, 0.92)',
};
const PW = 1920, PH = 1080, PGAP = 420, PCOLS = 3;
const SCN = { scenes: [], moves: [], cam: [], chunks: [], start: 0, finaleAt: 0, sheet: null };
const FONT = { label: 'Bebas Neue', note: 'Patrick Hand', mono: 'Special Elite' };

// ---------- drawing primitives ----------

function pathLen(pts, closed) {
  let L = 0;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return L;
}

// first p (0-1) of a polyline, by length
function partial(pts, p, closed = false) {
  const all = closed ? [...pts, pts[0]] : pts;
  if (p >= 1) return all;
  let left = pathLen(all, false) * p;
  const out = [all[0]];
  for (let i = 1; i < all.length && left > 0; i++) {
    const a = all[i - 1], b = all[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= left) { out.push(b); left -= d; } else { const f = left / d; out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); left = 0; }
  }
  return out;
}

const STYLES = {
  main: { w: 3.2, color: BP.line, glow: true },
  thin: { w: 2, color: BP.thin },
  dash: { w: 2, color: BP.thin, dash: [14, 10] },
  accent: { w: 3.2, color: BP.accent, glow: true },
  red: { w: 3.5, color: BP.red, glow: true },
  flow: { w: 5, color: '#9fdcff', dash: [18, 14], flow: true },
};

function strokePts(ctx, pts, style = 'main', t = 0) {
  if (pts.length < 2) return;
  const s = STYLES[style] || STYLES.main;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (s.glow) { ctx.setLineDash([]); ctx.strokeStyle = BP.glow; ctx.lineWidth = s.w * 3.5; ctx.stroke(); }
  ctx.setLineDash(s.dash || []);
  ctx.lineDashOffset = s.flow ? -t * 90 : 0;
  ctx.strokeStyle = s.color; ctx.lineWidth = s.w; ctx.stroke();
  ctx.setLineDash([]);
}

function arrowHead(ctx, a, b, style = 'main', size = 22) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const s = STYLES[style] || STYLES.main;
  ctx.beginPath();
  ctx.moveTo(b[0] - size * Math.cos(ang - 0.42), b[1] - size * Math.sin(ang - 0.42));
  ctx.lineTo(b[0], b[1]);
  ctx.lineTo(b[0] - size * Math.cos(ang + 0.42), b[1] - size * Math.sin(ang + 0.42));
  ctx.strokeStyle = s.color; ctx.lineWidth = s.w; ctx.setLineDash([]); ctx.stroke();
}

function circlePath(x, y, r, n = 64) { return Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * TAU - Math.PI / 2), y + r * Math.sin((i / n) * TAU - Math.PI / 2)]); }

// typed text: p (0-1) reveals characters
function text(ctx, str, x, y, o = {}) {
  const p = o.p ?? 1;
  if (p <= 0) return;
  const size = o.size || 44;
  ctx.font = `${o.weight || 400} ${size}px '${FONT[o.font || 'label']}'`;
  ctx.letterSpacing = o.font === 'note' ? '0px' : `${Math.round(size * 0.06)}px`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'alphabetic';
  ctx.fillStyle = o.color === 'accent' ? BP.accent : o.color === 'red' ? BP.red : o.color === 'thin' ? BP.thin : BP.line;
  const shown = p >= 1 ? str : str.slice(0, Math.ceil(str.length * p));
  if (o.align === 'center' && p < 1) { // keep centred text anchored where it will end up
    const full = ctx.measureText(str).width;
    ctx.textAlign = 'left';
    ctx.fillText(shown, x - full / 2, y);
  } else ctx.fillText(shown, x, y);
  ctx.letterSpacing = '0px';
}

const typeDur = (str) => clamp(str.length * 0.035, 0.25, 1.1);

function hatch(ctx, x, y, w, h, alpha = 0.28, gap = 22) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = BP.water; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = `rgba(190, 230, 255, ${alpha})`; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let k = x - h; k < x + w; k += gap) { ctx.moveTo(k, y + h); ctx.lineTo(k + h, y); }
  ctx.stroke();
  ctx.restore();
}

function stamp(ctx, str, x, y, t, at, o = {}) {
  const p = pop(t, at, 0.3);
  if (p <= 0) return;
  const size = o.size || 64;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(o.rot ?? -0.08); ctx.scale(lerp(1.6, 1, p), lerp(1.6, 1, p));
  ctx.globalAlpha = clamp(p * 1.4);
  ctx.font = `400 ${size}px '${FONT.label}'`;
  ctx.letterSpacing = `${Math.round(size * 0.08)}px`;
  const w = ctx.measureText(str).width + size * 0.9, h = size * 1.35;
  const col = o.color === 'accent' ? BP.accent : BP.red;
  ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18);
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, 0, size * 0.05);
  ctx.letterSpacing = '0px';
  ctx.restore();
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');

// ---------- ship (side profile, keel at y=0, 400 units long) ----------

const SHIP = [
  [[-190, 0], [165, 0], [210, -58], [-205, -58]],
  [[-160, -58], [-160, -130], [-80, -130], [-80, -58]],
  [[-140, -130], [-140, -165], [-112, -165], [-112, -130]],
  [[-55, -58], [-55, -100], [5, -100], [5, -58]],
  [[10, -58], [10, -100], [70, -100], [70, -58]],
  [[75, -58], [75, -100], [135, -100], [135, -58]],
  [[-40, -100], [-40, -138], [60, -138], [60, -100]],
];

function drawShip(ctx, x, y, s, p) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); SHIP[0].forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
  ctx.fillStyle = BP.hull; ctx.globalAlpha = clamp(p * 2); ctx.fill(); ctx.globalAlpha = 1;
  for (const part of SHIP) {
    ctx.fillStyle = BP.hull; ctx.globalAlpha = clamp(p * 2);
    ctx.beginPath(); part.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    STYLES.shipLine = { w: 3.2 / s, color: BP.line };
    strokePts(ctx, partial(part, p, true), 'shipLine');
  }
  ctx.restore();
}

// ---------- scene types ----------
// prep(sc): resolve cues into sc.T and emit sound events. draw(ctx, sc, t): panel-local coordinates.

function drawOn(t, at, dur = 0.8) { return prog(t, at, at + dur, ease.inOut); }

const SHAPES = {
  line: {
    prep(s) { sfx('marker', s.T.at, { dur: s.dur || 0.8, gain: -26 }); },
    draw(ctx, s, t) { strokePts(ctx, partial(s.pts, drawOn(t, s.T.at, s.dur || 0.8), s.closed), s.style, t); },
  },
  rect: {
    prep(s) { s.pts = rectPts(s.x, s.y, s.w, s.h); s.closed = true; SHAPES.line.prep(s); },
    draw(ctx, s, t) { SHAPES.line.draw(ctx, s, t); },
  },
  circle: {
    prep(s) { s.pts = circlePath(s.x, s.y, s.r); s.closed = true; SHAPES.line.prep(s); },
    draw(ctx, s, t) { SHAPES.line.draw(ctx, s, t); },
  },
  arrow: {
    prep(s) { if (s.style !== 'flow') SHAPES.line.prep(s); },
    draw(ctx, s, t) {
      const p = drawOn(t, s.T.at, s.dur || 0.8);
      const fade = s.until ? 1 - prog(t, s.T.until, s.T.until + 0.6) : 1;
      if (p <= 0 || fade <= 0) return;
      ctx.save(); ctx.globalAlpha = fade;
      const pts = partial(s.pts, p);
      strokePts(ctx, pts, s.style, t);
      if (p > 0.95) arrowHead(ctx, s.pts[s.pts.length - 2], s.pts[s.pts.length - 1], s.style === 'flow' ? 'main' : s.style);
      ctx.restore();
    },
  },
  text: {
    prep(s) { sfx('type', s.T.at, { dur: typeDur(s.text), gain: -27 }); },
    draw(ctx, s, t) { text(ctx, s.text, s.x, s.y, { ...s, p: prog(t, s.T.at, s.T.at + typeDur(s.text), ease.lin) }); },
  },
  stamp: {
    prep(s) { sfx('stamp', s.T.at, { gain: -16 }); },
    draw(ctx, s, t) { stamp(ctx, s.text, s.x, s.y, t, s.T.at, s); },
  },
  // dimension line between a and b, drawn from the middle out, then labelled
  dim: {
    prep(s) { sfx('marker', s.T.at, { dur: 0.6, gain: -25 }); },
    draw(ctx, s, t) {
      const p = drawOn(t, s.T.at, 0.6);
      if (p <= 0) return;
      const [a, b] = [s.a, s.b], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const st = s.style || 'accent';
      const A = [lerp(m[0], a[0], p), lerp(m[1], a[1], p)], B = [lerp(m[0], b[0], p), lerp(m[1], b[1], p)];
      strokePts(ctx, [A, B], st);
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), nx = -Math.sin(ang) * 18, ny = Math.cos(ang) * 18;
      for (const q of [A, B]) strokePts(ctx, [[q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny]], st);
      if (p >= 1) { arrowHead(ctx, m, a, st, 18); arrowHead(ctx, m, b, st, 18); }
      const vertical = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
      text(ctx, s.text, m[0] + (vertical ? 30 : 0), m[1] + (vertical ? 18 : -22), {
        size: s.size || 54, color: st === 'main' ? null : st, align: vertical ? 'left' : 'center',
        p: prog(t, s.T.at + 0.5, s.T.at + 0.5 + typeDur(s.text), ease.lin),
      });
    },
  },
  // water body: bottom edge, width, level rising from levels[0] to levels[1] between rise cues
  water: {
    prep(s) { s.T.rise = s.rise ? s.rise.map((c) => cue(c)) : null; },
    level(s, t) { return s.T.rise ? lerp(s.levels[0], s.levels[1], prog(t, s.T.rise[0], s.T.rise[1], ease.inOutSine)) : s.levels[0]; },
    surface(s, t) { return s.bottom - SHAPES.water.level(s, t); },
    draw(ctx, s, t) {
      const f = prog(t, s.T.at, s.T.at + 0.7);
      if (f <= 0) return;
      const top = SHAPES.water.surface(s, t);
      ctx.save(); ctx.globalAlpha = f;
      hatch(ctx, s.x, top, s.w, s.bottom - top);
      const wave = [];
      for (let x = s.x; x <= s.x + s.w + 0.1; x += 20) wave.push([x, top + Math.sin(x * 0.03 + t * 3) * 3]);
      strokePts(ctx, wave, 'main');
      ctx.restore();
    },
  },
  // lock gate: slides down to close, lifts to open
  gate: {
    prep(s) {
      s.T.close = s.close ? cue(s.close) : null; s.T.open = s.open ? cue(s.open) : null;
      if (s.T.close !== null) sfx('slap', s.T.close + 0.5, { gain: -17 });
      if (s.T.open !== null) sfx('whoosh', s.T.open, { gain: -24 });
    },
    draw(ctx, s, t) {
      if (t < s.T.at) return;
      const w = s.w || 26;
      strokePts(ctx, rectPts(s.x - w / 2, s.top, w, s.bottom - s.top).concat([[s.x - w / 2, s.top]]), 'dash');
      let f = s.T.close !== null ? prog(t, s.T.close, s.T.close + 0.6, ease.out) : 1;
      if (s.T.open !== null) f *= 1 - prog(t, s.T.open, s.T.open + 0.8, ease.inOut);
      if (f <= 0) return;
      const h = (s.bottom - s.top) * f;
      ctx.fillStyle = BP.paperDeep; ctx.fillRect(s.x - w / 2, s.top, w, h);
      hatch(ctx, s.x - w / 2, s.top, w, h, 0.5, 10);
      strokePts(ctx, rectPts(s.x - w / 2, s.top, w, h).concat([[s.x - w / 2, s.top]]), 'main');
    },
  },
  // fixed polygon of water (e.g. a staircase of levels)
  fill: {
    prep() {},
    draw(ctx, s, t) {
      const f = prog(t, s.T.at, s.T.at + 0.8);
      if (f <= 0) return;
      const [x0, y0, x1, y1] = [Math.min(...s.pts.map((q) => q[0])), Math.min(...s.pts.map((q) => q[1])),
        Math.max(...s.pts.map((q) => q[0])), Math.max(...s.pts.map((q) => q[1]))];
      ctx.save(); ctx.globalAlpha = f;
      ctx.beginPath(); s.pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath(); ctx.clip();
      hatch(ctx, x0, y0, x1 - x0, y1 - y0);
      ctx.restore();
    },
  },
  // ship: keys [[cue, x, y?]] move it; ride: [waterId...] floats it on whichever water is under it; path+travel follows a polyline
  ship: {
    prep(s) {
      s.T.keys = (s.keys || []).map(([c, x, y]) => [cue(c), x, y]);
      s.T.travel = s.travel ? s.travel.map((c) => cue(c)) : null;
    },
    pos(s, t, shapes) {
      if (s.path && s.T.travel) {
        const q = partial(s.path, prog(t, s.T.travel[0], s.T.travel[1], ease.inOutSine));
        return q[q.length - 1];
      }
      let x = s.x, y = s.y;
      const k = s.T.keys;
      if (k.length) {
        [x, y] = [k[0][1], k[0][2] ?? y];
        for (let i = 1; i < k.length; i++) {
          const p = prog(t, k[i - 1][0], k[i][0], ease.inOut);
          if (p > 0) { x = lerp(k[i - 1][1], k[i][1], p); y = lerp(k[i - 1][2] ?? y, k[i][2] ?? y, p); }
        }
      }
      if (s.ride) {
        const w = s.ride.map((id) => shapes.find((o) => o.id === id)).find((o) => o && x >= o.x && x <= o.x + o.w);
        if (w) y = SHAPES.water.surface(w, t) + 22 * (s.scale || 1);
      }
      return [x, y];
    },
    draw(ctx, s, t, shapes) {
      const p = drawOn(t, s.T.at, 1.0);
      if (p <= 0) return;
      const [x, y] = SHAPES.ship.pos(s, t, shapes);
      drawShip(ctx, x, y, s.scale || 1, p);
    },
  },
};

function panelHeader(ctx, sc, t) {
  const at = sc.T.at;
  text(ctx, `FIG. ${String(sc.n).padStart(2, '0')}`, 110, 128, { size: 40, color: 'accent', p: prog(t, at, at + 0.2, ease.lin) });
  if (sc.title) {
    text(ctx, sc.title, 250, 128, { size: 62, p: prog(t, at + 0.1, at + 0.1 + typeDur(sc.title), ease.lin) });
    strokePts(ctx, partial([[110, 156], [1810, 156]], drawOn(t, at, 1.2)), 'thin');
  }
}

const SCENES = {
  title: {
    prep(sc) {
      sc.T.stamp = sc.stamp ? cue(sc.stamp.at) : null;
      if (sc.T.stamp !== null) sfx('stamp', sc.T.stamp, { gain: -14 });
      sfx('marker', sc.T.at, { dur: 1.0, gain: -25 });
    },
    draw(ctx, sc, t) {
      const at = sc.T.at;
      strokePts(ctx, partial([[260, 360], [1660, 360]], drawOn(t, at, 1.0)), 'thin');
      strokePts(ctx, partial([[1660, 640], [260, 640]], drawOn(t, at + 0.2, 1.0)), 'thin');
      text(ctx, sc.kicker || '', 960, 330, { size: 40, color: 'accent', align: 'center', p: prog(t, at, at + 0.6, ease.lin) });
      const wipe = prog(t, at + 0.3, at + 1.3, ease.inOut);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, 60 + 1800 * wipe, PH); ctx.clip();
      text(ctx, sc.heading, 960, 580, { size: 230, align: 'center' });
      ctx.restore();
      if (sc.sub) text(ctx, sc.sub, 960, 720, { size: 60, align: 'center', color: 'thin', p: prog(t, at + 1.2, at + 1.2 + typeDur(sc.sub), ease.lin) });
      if (sc.T.stamp !== null) stamp(ctx, sc.stamp.text, 1500, 820, t, sc.T.stamp, { size: 70, rot: -0.1 });
    },
  },
  bars: {
    prep(sc) {
      sc.T.bars = sc.bars.map((b) => cue(b.at));
      sc.T.note = sc.note ? cue(sc.note.at) : null;
      sc.T.bars.forEach((t) => sfx('marker', t, { dur: 0.9, gain: -24 }));
      if (sc.T.note !== null) sfx('marker', sc.T.note, { dur: 0.6, gain: -24 });
    },
    draw(ctx, sc, t) {
      panelHeader(ctx, sc, t);
      const X0 = 620, XW = 1100, max = Math.max(...sc.bars.map((b) => b.value)) * 1.05;
      const top = 300, rowH = 250, bh = 120;
      strokePts(ctx, partial([[X0, top - 50], [X0, top + rowH * sc.bars.length - 40]], drawOn(t, sc.T.at, 0.8)), 'main');
      const ends = [];
      sc.bars.forEach((b, i) => {
        const at = sc.T.bars[i], y = top + i * rowH, gw = prog(t, at + 0.2, at + 1.2, ease.out);
        const w = (b.value / max) * XW;
        ends.push(X0 + w);
        text(ctx, b.label, X0 - 30, y + bh / 2 + 16, { size: 50, align: 'right', p: prog(t, at, at + typeDur(b.label), ease.lin) });
        if (gw > 0) {
          hatch(ctx, X0, y, w * gw, bh, 0.35, 18);
          strokePts(ctx, rectPts(X0, y, w * gw, bh).concat([[X0, y]]), 'main');
          text(ctx, `${fmt(b.value * gw)} ${sc.unit || ''}`, X0 + w * gw + 24, y + bh / 2 + 22, { size: 64, color: 'accent' });
        }
      });
      if (sc.T.note !== null && ends.length > 1) {
        const y = top + rowH + bh / 2;  // on the shorter bar's row, spanning the difference
        SHAPES.dim.draw(ctx, { a: [ends[1] + 190, y], b: [ends[0], y], text: sc.note.text, size: 58, T: { at: sc.T.note } }, t);
      }
    },
  },
  diagram: {
    prep(sc) {
      sc.shapes = sc.shapes.map((s) => ({ ...s, T: { at: cue(s.at ?? sc.at), until: s.until ? cue(s.until) : null } }));
      for (const s of sc.shapes) {
        const def = SHAPES[s.shape];
        if (!def) throw new Error(`unknown shape "${s.shape}"`);
        def.prep(s);
      }
    },
    draw(ctx, sc, t) {
      panelHeader(ctx, sc, t);
      for (const s of sc.shapes) SHAPES[s.shape].draw(ctx, s, t, sc.shapes);
    },
  },
  stat: {
    prep(sc) {
      sc.T.count = (sc.count || [sc.at, sc.at]).map((c) => cue(c));
      sc.T.count[1] = Math.max(sc.T.count[1], sc.T.count[0] + 0.8);
      sc.T.note = sc.note ? cue(sc.note.at) : null;
      sfx('type', sc.T.count[0], { dur: sc.T.count[1] - sc.T.count[0], gain: -26 });
    },
    draw(ctx, sc, t) {
      panelHeader(ctx, sc, t);
      const p = prog(t, sc.T.count[0], sc.T.count[1], ease.out);
      if (t >= sc.T.count[0]) text(ctx, `${sc.prefix || ''}${fmt(sc.value * p)}${sc.suffix || ''}`, 960, 590, { size: 250, align: 'center' });
      const at = sc.T.at;
      strokePts(ctx, partial([[360, 660], [1560, 660]], drawOn(t, sc.T.count[0], 1.0)), 'accent');
      text(ctx, sc.label, 960, 740, { size: 58, align: 'center', color: 'thin', p: prog(t, at + 0.4, at + 0.4 + typeDur(sc.label), ease.lin) });
      if (sc.T.note !== null) text(ctx, sc.note.text, 960, 870, { size: 72, font: 'note', align: 'center', color: 'accent', p: prog(t, sc.T.note, sc.T.note + typeDur(sc.note.text), ease.lin) });
    },
  },
  timeline: {
    prep(sc) {
      sc.T.marks = sc.marks.map((m) => cue(m.at));
      sc.T.note = sc.note ? cue(sc.note.at) : null;
      sfx('marker', sc.T.at, { dur: 1.2, gain: -25 });
      sc.T.marks.forEach((t) => sfx('pin', t, { gain: -20 }));
    },
    draw(ctx, sc, t) {
      panelHeader(ctx, sc, t);
      const X0 = 200, X1 = 1720, Y = 600, at = sc.T.at;
      const xOf = (yr) => X0 + ((yr - sc.from) / (sc.to - sc.from)) * (X1 - X0);
      const p = drawOn(t, at, 1.2);
      strokePts(ctx, partial([[X0, Y], [X1, Y]], p), 'main');
      for (let yr = Math.ceil(sc.from / 10) * 10; yr <= sc.to; yr += 10) {
        const x = xOf(yr), f = inv(X0, X1, x);
        if (p < f) continue;
        const major = yr % 50 === 0;
        strokePts(ctx, [[x, Y - (major ? 20 : 12)], [x, Y + (major ? 20 : 12)]], 'thin');
        text(ctx, String(yr), x, Y + 64, { size: 34, align: 'center', color: 'thin' });
      }
      sc.marks.forEach((m, i) => {
        const mt = sc.T.marks[i], x = xOf(m.year), q = pop(t, mt, 0.35);
        if (q <= 0) return;
        ctx.beginPath(); ctx.arc(x, Y, 14 * q, 0, TAU); ctx.fillStyle = BP.accent; ctx.fill();
        const up = i % 2 === 0;
        strokePts(ctx, partial([[x, Y], [x, up ? Y - 150 : Y + 130]], drawOn(t, mt, 0.4)), 'accent');
        text(ctx, String(m.year), x, up ? Y - 170 : Y + 200, { size: 84, align: 'center', p: prog(t, mt + 0.2, mt + 0.4, ease.lin) });
        text(ctx, m.label, x, up ? Y - 255 : Y + 255, { size: 44, align: 'center', color: 'accent', p: prog(t, mt + 0.3, mt + 0.3 + typeDur(m.label), ease.lin) });
      });
      if (sc.T.note !== null) text(ctx, sc.note.text, 960, 960, { size: 70, font: 'note', align: 'center', color: 'accent', p: prog(t, sc.T.note, sc.T.note + typeDur(sc.note.text), ease.lin) });
    },
  },
};

// ---------- setup ----------

function initShort(spec, words) {
  SPEC = spec;
  WORDS = words;
  WORD_KEYS = words.map((w) => normTok(w.w));
  END_HIT = spec.endHit ? cue(spec.endHit) : words[words.length - 1].e + 0.3;
  DURATION = +(END_HIT + (spec.tail ?? 4)).toFixed(3);
  SCN.scenes = spec.scenes.map((sc, i) => {
    const def = SCENES[sc.type];
    if (!def) throw new Error(`unknown scene type "${sc.type}" (scene ${i})`);
    const row = Math.floor(i / PCOLS), col = row % 2 ? PCOLS - 1 - (i % PCOLS) : i % PCOLS; // snake across the sheet
    const s = { ...sc, n: i + 1, x: col * (PW + PGAP), y: row * (PH + PGAP), T: { at: cue(sc.at) } };
    def.prep(s);
    return s;
  });
  const rows = Math.ceil(SCN.scenes.length / PCOLS), cols = Math.min(PCOLS, SCN.scenes.length);
  SCN.sheet = { w: cols * PW + (cols - 1) * PGAP, h: rows * PH + (rows - 1) * PGAP };
  SCN.start = SCN.scenes[0].T.at;
  SCN.finaleAt = END_HIT;
  buildMoves();
  SCN.chunks = spec.captions === false ? [] : subtitleChunks();
  EVENTS.sort((a, b) => a.t - b.t);
}

const HOLD_Z = 0.93, PUSH = 1.035;

function buildMoves() {
  const centre = (s) => ({ x: s.x + PW / 2, y: s.y + PH / 2, z: HOLD_Z });
  const S = SCN.sheet;
  const overview = { x: S.w / 2, y: S.h / 2, z: Math.min(W / (S.w + 300), H / (S.h + 300)) };
  const first = centre(SCN.scenes[0]);
  SCN.moves = [{ t0: 0, t1: Math.max(0.8, SCN.start), a: { ...first, z: HOLD_Z * 0.86 }, b: first }];
  const stops = SCN.scenes.slice(1).map((s) => [s.T.at - 0.05, centre(s)]).concat([[END_HIT + 2.6, overview]]);
  for (const [arrive, b] of stops) {
    const prev = SCN.moves[SCN.moves.length - 1];
    const t0 = Math.max(arrive - 1.5, prev.t1 + 0.4);
    const held = { ...prev.b, z: prev.b.z * PUSH };  // camAt pushes in slowly while holding
    const dx = Math.abs(b.x - held.x) + PW, dy = Math.abs(b.y - held.y) + PH;
    const dip = Math.min(held.z, b.z, Math.min(W / dx, H / dy) * 1.1);
    SCN.moves.push({ t0, t1: Math.max(arrive, t0 + 0.6), a: held, b, dip });
    sfx(b === overview ? 'whooshDown' : 'whoosh', t0, { dur: 1.0, gain: -24 });
  }
  SCN.cam = [[0, SCN.moves[0].a]];
  for (const m of SCN.moves) SCN.cam.push([m.t0, m.a, ease.lin], [m.t1, m.b, ease.inOut]);
}

function camAt(t) {
  let i = SCN.moves.length - 1;
  while (i > 0 && t < SCN.moves[i].t0) i--;
  const m = SCN.moves[i];
  if (t < m.t1) {
    const u = inv(m.t0, m.t1, t), p = ease.inOut(u);
    let lz = lerp(Math.log(m.a.z), Math.log(m.b.z), p);
    if (m.dip) lz += (Math.log(m.dip) - Math.min(Math.log(m.a.z), Math.log(m.b.z))) * Math.sin(Math.PI * u);
    return { x: lerp(m.a.x, m.b.x, p), y: lerp(m.a.y, m.b.y, p), z: Math.exp(lz) };
  }
  const next = SCN.moves[i + 1];
  const k = next ? inv(m.t1, next.t0, t) : inv(m.t1, DURATION, t) * 0.4;
  return { ...m.b, z: m.b.z * lerp(1, PUSH, k) };
}

// long-form subtitles: up to 7 words / 44 chars, breaking at sentence ends
function subtitleChunks() {
  const chunks = [];
  let cur = [];
  for (const w of WORDS) {
    const len = cur.map((c) => c.w).join(' ').length + w.w.length + 1;
    if (cur.length && (cur.length >= 7 || len > 44)) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?]$|\.\.\.$/.test(w.w)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  return chunks.map((c, k) => ({
    words: c, s: c[0].s,
    e: k < chunks.length - 1 ? Math.min(chunks[k + 1][0].s, c[c.length - 1].e + 0.7) : c[c.length - 1].e + 0.9,
  }));
}

function drawSubtitles(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.05 && t < c.e);
  if (!ch) return;
  const str = ch.words.map((w) => w.w).join(' ');
  ctx.font = `400 44px 'Archivo Black'`;
  const w = ctx.measureText(str).width;
  ctx.fillStyle = 'rgba(5, 18, 38, 0.72)';
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2 - 28, H - 96, w + 56, 70, 10); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, W / 2, H - 60);
}

// ---------- composition ----------

function drawSheet(ctx, cam) {
  const x0 = cam.x - W / 2 / cam.z, x1 = cam.x + W / 2 / cam.z, y0 = cam.y - H / 2 / cam.z, y1 = cam.y + H / 2 / cam.z;
  ctx.fillStyle = BP.paper;
  ctx.fillRect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
  for (const [step, alpha, lw] of [[48, 0.07, 1.2], [240, 0.14, 2]]) {
    if (step * cam.z < 6) continue;
    ctx.strokeStyle = `rgba(190, 225, 255, ${alpha})`; ctx.lineWidth = lw / Math.min(1, cam.z);
    ctx.beginPath();
    for (let x = Math.floor(x0 / step) * step; x < x1; x += step) { ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
    for (let y = Math.floor(y0 / step) * step; y < y1; y += step) { ctx.moveTo(x0, y); ctx.lineTo(x1, y); }
    ctx.stroke();
  }
  return { x0, x1, y0, y1 };
}

function panelFrame(ctx, sc) {
  ctx.strokeStyle = BP.thin; ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, PW, PH);
  ctx.strokeStyle = BP.line; ctx.lineWidth = 3;
  ctx.strokeRect(50, 50, PW - 100, PH - 100);
  // title block
  ctx.strokeStyle = BP.thin; ctx.lineWidth = 2;
  ctx.strokeRect(1650, 960, 220, 70);
  text(ctx, `DWG ${String(sc.n).padStart(2, '0')}/${String(SCN.scenes.length).padStart(2, '0')}`, 1760, 1008, { size: 32, align: 'center', color: 'thin' });
}

function drawComposition(ctx, t) {
  const cam = camAt(t);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  const v = drawSheet(ctx, cam);
  for (const sc of SCN.scenes) {
    if (sc.x > v.x1 || sc.x + PW < v.x0 || sc.y > v.y1 || sc.y + PH < v.y0) continue;
    ctx.save();
    ctx.translate(sc.x, sc.y);
    panelFrame(ctx, sc);
    if (t >= sc.T.at - 0.01) SCENES[sc.type].draw(ctx, sc, t);
    ctx.restore();
  }
  ctx.restore();
  if (t > SCN.start && t < END_HIT + 0.5) drawSubtitles(ctx, t);
  const fo = prog(t, DURATION - 0.6, DURATION - 0.05, ease.in);
  const fi = 1 - prog(t, 0, 0.5, ease.out);
  if (fo + fi > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.max(fo, fi)})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- finishing ----------

const POST = { grain: [] };

function initPost() {
  for (let i = 0; i < 3; i++) {
    const c = makeCanvas(512, 512);
    const g = c.getContext('2d');
    const img = g.createImageData(512, 512);
    const r = rng(91 + i);
    for (let p = 0; p < img.data.length; p += 4) {
      img.data[p] = img.data[p + 1] = img.data[p + 2] = 128 + (r() + r() - 1) * 90;
      img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    POST.grain.push(c);
  }
}

function drawPost(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.14;
  ctx.drawImage(TEX.Paper003, 0, 0, W, W);  // faint paper crumple
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.05;
  const gi = POST.grain[Math.floor(t * 12) % 3];
  for (let x = 0; x < W; x += 512) for (let y = 0; y < H; y += 512) ctx.drawImage(gi, x, y);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.75);
  vg.addColorStop(0, 'rgba(4, 14, 32, 0)');
  vg.addColorStop(1, 'rgba(4, 14, 32, 0.55)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// review stills: each panel fully built (just before the camera leaves), plus the closing overview
window.reviewTimes = () => {
  const ts = SCN.moves.slice(1).map((m) => m.t0 - 0.1);
  ts.push(DURATION - 0.8);
  return ts.map((t) => +t.toFixed(2));
};
