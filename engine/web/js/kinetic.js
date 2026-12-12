// Kinetic infographic style (vertical Shorts): flat bold colour, big counting numbers, circle-wipe scene changes,
// a journey tracker across the top and pop-in word captions. Scenes are typed and fully spec-driven (short.json "scenes").
'use strict';

const K = {
  navy: '#0b1330', navy2: '#16205a', ink: '#f4f6ff', dim: '#8e98cc', cyan: '#2ee6ff', pink: '#ff3d7f',
  yellow: '#ffd23f', green: '#3dffa2', orange: '#ff8a3d', blue: '#2f80ff', land: '#24307a',
};
const SCN = { scenes: [], cam: [[0, {}]], chunks: [], start: 0, finaleAt: 0, shakes: [] };
const TR = 0.42;           // scene transition length
const CAP_Y = 1545;        // caption baseline (clear of the Shorts UI at the bottom)
const GEO = { rings: [], globe: [] };
const D2R = Math.PI / 180;

// ---------- drawing helpers ----------

const F = (size, face = 'Inter', weight = 800) => `${weight} ${size}px '${face}'`;

function txt(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.font = F(o.size || 60, o.face || 'Inter', o.weight ?? 800);
  ctx.letterSpacing = o.ls || '0px';
  ctx.textAlign = o.align || 'center';
  ctx.textBaseline = o.base || 'middle';
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.scale && o.scale !== 1) { ctx.translate(x, y); ctx.scale(o.scale, o.scale); x = 0; y = 0; }
  if (o.rot) { ctx.translate(x, y); ctx.rotate(o.rot); x = 0; y = 0; }
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowR || 30; }
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.strokeW || 12; ctx.strokeStyle = o.stroke; ctx.strokeText(str, x, y); }
  ctx.fillStyle = o.color || K.ink;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function rr(ctx, x, y, w, h, r, fill, stroke, lw = 4) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

function circ(ctx, x, y, r, fill, stroke, lw = 4) {
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// scale-in with overshoot around (x, y); returns false when not yet visible
function popAt(ctx, t, at, x, y, dur = 0.35) {
  const k = pop(t, at, dur);
  if (k <= 0) return false;
  ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y);
  return true;
}

let DOTS = null;
function background(ctx, c1, c2, t, dots = true) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120);
  if (!dots) return;
  if (!DOTS) {
    DOTS = makeCanvas(60, 60);
    const d = DOTS.getContext('2d'); d.fillStyle = 'rgba(255,255,255,0.09)'; d.beginPath(); d.arc(30, 30, 2.6, 0, TAU); d.fill();
  }
  ctx.save();
  ctx.fillStyle = ctx.createPattern(DOTS, 'repeat');
  const oy = (t * 14) % 60;
  ctx.translate(0, -oy); ctx.fillRect(-60, -60, W + 120, H + 180);
  ctx.restore();
}

function label(ctx, str, x, y, t, at, o = {}) {  // pill label that pops in
  const k = pop(t, at, 0.3);
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = F(o.size || 38, 'Inter', 800); ctx.letterSpacing = '2px';
  const w = ctx.measureText(str).width + 48, h = (o.size || 38) * 1.7;
  rr(ctx, -w / 2, -h / 2, w, h, h / 2, o.bg || K.yellow);
  txt(ctx, str, 0, 2, { size: o.size || 38, color: o.color || K.navy, ls: '2px' });
  ctx.restore();
}

// ---------- props ----------

// phone mock-up. st: {msg, name, prev, typed 0-1, tap 0-1, sent 0-1, read 0-1, typing 0-1, banner 0-1, recv}
function phone(ctx, cx, cy, s, st, t) {
  const w = 500, h = 1000;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 60; ctx.shadowOffsetY = 24;
  rr(ctx, 0, 0, w, h, 72, '#1c2466');
  ctx.shadowColor = 'transparent';
  rr(ctx, 0, 0, w, h, 72, null, '#4b58b8', 8);
  rr(ctx, 18, 18, w - 36, h - 36, 56, '#0e1336');
  rr(ctx, w / 2 - 70, 34, 140, 36, 18, '#05081c');
  txt(ctx, '9:41', 70, 52, { size: 26, weight: 600, align: 'left', color: K.ink });
  ctx.save(); ctx.beginPath(); ctx.roundRect(18, 18, w - 36, h - 36, 56); ctx.clip();
  if (!st.recv) {
    // contact header
    circ(ctx, w / 2, 130, 34, K.pink);
    txt(ctx, (st.name || 'S')[0], w / 2, 132, { size: 34, color: K.ink });
    txt(ctx, st.name || 'Sam', w / 2, 192, { size: 26, weight: 600, color: K.dim });
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(18, 222, w - 36, 2);
    if (st.prev) bubble(ctx, st.prev, 44, 300, 'left', '#2a3278', 1);
    // sent bubble: slides up from the input bar into the thread
    if (st.sent > 0) {
      const y = lerp(h - 110, 430, ease.outQuint(clamp(st.sent)));
      bubble(ctx, st.msg, w - 44, y, 'right', K.blue, lerp(0.8, 1, ease.back(clamp(st.sent))));
    }
    if (st.read > 0) txt(ctx, 'Read 9:41 PM', w - 48, 500, { size: 22, weight: 600, align: 'right', color: K.dim, alpha: st.read });
    if (st.typing > 0) {
      ctx.save(); ctx.globalAlpha *= st.typing;
      rr(ctx, 44, 560, 130, 70, 35, '#2a3278');
      for (let i = 0; i < 3; i++) circ(ctx, 82 + i * 27, 595 - Math.max(0, Math.sin(t * 9 - i * 0.9)) * 9, 9, K.dim);
      ctx.restore();
    }
    // input bar + send button
    rr(ctx, 40, h - 150, w - 80, 76, 38, '#1d2566');
    const typed = st.sent > 0 ? '' : st.msg.slice(0, Math.round(st.msg.length * clamp(st.typed ?? 1)));
    txt(ctx, typed || 'Message', 72, h - 111, { size: 27, weight: 600, align: 'left', color: typed ? K.ink : K.dim });
    circ(ctx, w - 82, h - 112, 30, K.cyan);
    ctx.save(); ctx.translate(w - 82, h - 112); ctx.strokeStyle = K.navy; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(0, -12); ctx.moveTo(-11, -1); ctx.lineTo(0, -12); ctx.lineTo(11, -1); ctx.stroke(); ctx.restore();
    if (st.tap > 0 && st.tap < 1) {  // finger tap ripple on the send button
      circ(ctx, w - 82, h - 112, 30 + st.tap * 70, null, `rgba(46,230,255,${1 - st.tap})`, 8);
      circ(ctx, w - 82, h - 112, 26 * (1 - st.tap), 'rgba(255,255,255,0.6)');
    }
  } else {
    // recipient: lock-screen time, then a notification banner drops in
    txt(ctx, '9:41', w / 2, 220, { size: 110, weight: 300, color: K.ink });
    txt(ctx, 'Tuesday 14 October', w / 2, 300, { size: 26, weight: 600, color: K.dim });
    if (st.banner > 0) {
      const y = lerp(-140, 380, ease.back(clamp(st.banner), 1.4));
      rr(ctx, 30, y, w - 60, 140, 30, 'rgba(58,70,160,0.96)');
      rr(ctx, 56, y + 30, 70, 70, 18, K.green);
      ctx.save(); ctx.translate(91, y + 65); ctx.fillStyle = K.navy; ctx.beginPath(); ctx.ellipse(0, -2, 22, 17, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-18, 20); ctx.lineTo(-2, 13); ctx.fill(); ctx.restore();
      txt(ctx, 'MESSAGES  ·  now', 146, y + 42, { size: 20, weight: 600, align: 'left', color: K.dim, ls: '1px' });
      txt(ctx, st.from || 'You', 146, y + 72, { size: 32, weight: 800, align: 'left' });
      txt(ctx, st.msg, 146, y + 106, { size: 30, weight: 600, align: 'left', color: '#dfe3ff' });
    }
  }
  ctx.restore();
  ctx.restore();
}

function bubble(ctx, str, x, y, side, fill, k = 1) {
  ctx.save();
  ctx.font = F(29, 'Inter', 600);
  const w = ctx.measureText(str).width + 50, h = 72;
  const x0 = side === 'right' ? x - w : x;
  ctx.translate(side === 'right' ? x : x0, y); ctx.scale(k, k); ctx.translate(-(side === 'right' ? x : x0), -y);
  rr(ctx, x0, y - h / 2, w, h, 36, fill);
  txt(ctx, str, x0 + w / 2, y + 1, { size: 29, weight: 600 });
  ctx.restore();
}

// lattice cell tower, base centred at (x, y), height 520*s; grow 0-1 draws it up from the ground
function tower(ctx, x, y, s, grow, t) {
  if (grow <= 0) return;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  const hgt = 520 * ease.out(clamp(grow));
  ctx.beginPath(); ctx.rect(-200, -hgt - 60, 400, hgt + 60); ctx.clip();
  ctx.strokeStyle = K.ink; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const top = -470, bw = 110, tw = 26;
  const at = (f, side) => [side * lerp(bw, tw, f), lerp(0, top, f)];
  ctx.beginPath();
  ctx.moveTo(...at(0, -1)); ctx.lineTo(...at(1, -1)); ctx.moveTo(...at(0, 1)); ctx.lineTo(...at(1, 1));
  for (let i = 0; i < 6; i++) {
    const a = i / 6, b = (i + 1) / 6;
    ctx.moveTo(...at(a, -1)); ctx.lineTo(...at(b, 1)); ctx.moveTo(...at(a, 1)); ctx.lineTo(...at(b, -1));
    ctx.moveTo(...at(b, -1)); ctx.lineTo(...at(b, 1));
  }
  ctx.moveTo(0, top); ctx.lineTo(0, top - 50);
  ctx.stroke();
  for (const sd of [-1, 1]) rr(ctx, sd * 44 - 11, top + 10, 22, 70, 6, K.cyan);
  rr(ctx, -11, top - 10, 22, 70, 6, K.cyan);
  const blink = 0.5 + 0.5 * Math.sin(t * 6);
  circ(ctx, 0, top - 56, 12, `rgba(255,61,127,${0.5 + 0.5 * blink})`);
  ctx.restore();
}

// expanding radio arcs from (x, y) towards angle ang, spread +-spr
function radio(ctx, x, y, ang, spr, t, t0, color = K.cyan, maxR = 520) {
  if (t < t0) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const ph = ((t - t0) * 1.4 + k / 5) % 1;
    const r = 40 + ph * maxR;
    ctx.strokeStyle = color; ctx.globalAlpha = (1 - ph) * clamp((t - t0) * 3);
    ctx.lineWidth = 12 * (1 - ph * 0.6);
    ctx.beginPath(); ctx.arc(x, y, r, ang - spr, ang + spr); ctx.stroke();
  }
  ctx.restore();
}

// flying bits: little 0/1 glyphs streaming from a to b
function bits(ctx, a, b, t, t0, t1, color = K.yellow, n = 14, seed = 1) {
  if (t < t0 || t > t1 + 1.2) return;
  ctx.save();
  ctx.font = F(34, 'Inter', 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < n; i++) {
    const start = t0 + (i / n) * (t1 - t0);
    const p = (t - start) / 0.9;
    if (p < 0 || p > 1) continue;
    const e = ease.inOut(p);
    const x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e) - Math.sin(p * Math.PI) * 60 + Math.sin(p * 10 + i) * 10;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    ctx.fillStyle = color;
    ctx.fillText(hash(i * 13 + seed) > 0.5 ? '1' : '0', x, y);
  }
  ctx.restore();
}

function sharkPath(ctx) {  // side-on shark silhouette, nose to the left, ~420 wide centred on 0,0
  ctx.beginPath();
  ctx.moveTo(-210, 10);
  ctx.bezierCurveTo(-170, -40, -60, -62, 20, -50);
  ctx.lineTo(40, -130); ctx.lineTo(90, -46);
  ctx.bezierCurveTo(140, -38, 170, -24, 190, -12);
  ctx.lineTo(250, -80); ctx.lineTo(232, 0); ctx.lineTo(262, 70); ctx.lineTo(192, 18);
  ctx.bezierCurveTo(150, 40, 60, 52, 10, 48);
  ctx.lineTo(-30, 96); ctx.lineTo(-40, 44);
  ctx.bezierCurveTo(-120, 40, -190, 32, -210, 10);
  ctx.closePath();
}

function anchorGlyph(ctx, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -26, 8, 0, TAU); ctx.moveTo(0, -18); ctx.lineTo(0, 28); ctx.moveTo(-16, -6); ctx.lineTo(16, -6);
  ctx.moveTo(-26, 10); ctx.quadraticCurveTo(-22, 30, 0, 30); ctx.quadraticCurveTo(22, 30, 26, 10); ctx.stroke();
  ctx.restore();
}

// ---------- geography ----------

function decodeTopo(topo) {
  const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = (idx) => {
    const out = [];
    idx.forEach((i, k) => { const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); out.push(...(k ? a.slice(1) : a)); });
    return out;
  };
  const rings = [];
  for (const g of topo.objects.countries.geometries) {
    const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
    for (const p of polys) rings.push(ring(p[0]));
  }
  return rings;
}

window.loadStyleAssets = async () => {
  const topo = await (await fetch('assets/geo/countries-50m.json')).json();
  GEO.rings = decodeTopo(topo);
  // globe: decimated, precomputed trig
  GEO.globe = GEO.rings.filter((r) => r.length > 12).map((r) => r.filter((_, i) => i % 3 === 0).map(([lo, la]) =>
    [lo * D2R, Math.sin(la * D2R), Math.cos(la * D2R)]));
};

function ortho(lon, sinp, cosp, lon0, sp0, cp0) {
  const cl = Math.cos(lon - lon0);
  return [cosp * Math.sin(lon - lon0), -(cp0 * sinp - sp0 * cosp * cl), sp0 * sinp + cp0 * cosp * cl];
}

function globe(ctx, cx, cy, R, lon0d, lat0d, route, rp, t) {
  const lon0 = lon0d * D2R, sp0 = Math.sin(lat0d * D2R), cp0 = Math.cos(lat0d * D2R);
  ctx.save();
  ctx.shadowColor = 'rgba(46,230,255,0.5)'; ctx.shadowBlur = 70;
  const g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#2b55c9'); g.addColorStop(1, '#101f63');
  circ(ctx, cx, cy, R, g);
  ctx.shadowColor = 'transparent';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  // graticule
  ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2;
  for (let lo = -180; lo < 180; lo += 30) {
    ctx.beginPath(); let pen = false;
    for (let la = -90; la <= 90; la += 5) {
      const [x, y, z] = ortho(lo * D2R, Math.sin(la * D2R), Math.cos(la * D2R), lon0, sp0, cp0);
      if (z > 0) { pen ? ctx.lineTo(cx + x * R, cy + y * R) : ctx.moveTo(cx + x * R, cy + y * R); pen = true; } else pen = false;
    }
    ctx.stroke();
  }
  for (let la = -60; la <= 60; la += 30) {
    ctx.beginPath(); let pen = false;
    for (let lo = -180; lo <= 180; lo += 5) {
      const [x, y, z] = ortho(lo * D2R, Math.sin(la * D2R), Math.cos(la * D2R), lon0, sp0, cp0);
      if (z > 0) { pen ? ctx.lineTo(cx + x * R, cy + y * R) : ctx.moveTo(cx + x * R, cy + y * R); pen = true; } else pen = false;
    }
    ctx.stroke();
  }
  // land: back-facing points are pushed onto the limb so fills stay closed
  ctx.fillStyle = '#3dd6a0';
  ctx.beginPath();
  for (const ring of GEO.globe) {
    let any = false;
    const pts = ring.map(([lo, s, c]) => { const p = ortho(lo, s, c, lon0, sp0, cp0); if (p[2] > 0) any = true; return p; });
    if (!any) continue;
    pts.forEach(([x, y, z], i) => {
      if (z < 0) { const n = Math.hypot(x, y) || 1; x /= n; y /= n; }
      i ? ctx.lineTo(cx + x * R, cy + y * R) : ctx.moveTo(cx + x * R, cy + y * R);
    });
    ctx.closePath();
  }
  ctx.fill();
  // shading
  const sh = ctx.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.2, cx, cy, R * 1.05);
  sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(5,8,30,0.45)');
  ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.restore();
  circ(ctx, cx, cy, R, null, 'rgba(46,230,255,0.7)', 5);
  // great-circle route with a lift above the surface
  if (route && rp > 0) {
    const [a, b] = route.map(([lo, la]) => [Math.cos(la * D2R) * Math.cos(lo * D2R), Math.cos(la * D2R) * Math.sin(lo * D2R), Math.sin(la * D2R)]);
    const om = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
    const pts = [];
    const n = 60;
    for (let i = 0; i <= n * rp; i++) {
      const f = i / n, sa = Math.sin((1 - f) * om) / Math.sin(om), sb = Math.sin(f * om) / Math.sin(om);
      const v = [a[0] * sa + b[0] * sb, a[1] * sa + b[1] * sb, a[2] * sa + b[2] * sb];
      const la = Math.asin(v[2]), lo = Math.atan2(v[1], v[0]);
      const [x, y, z] = ortho(lo, Math.sin(la), Math.cos(la), lon0, sp0, cp0);
      const lift = 1 + 0.16 * Math.sin(f * Math.PI);
      pts.push([cx + x * R * lift, cy + y * R * lift, z]);
    }
    ctx.save();
    ctx.strokeStyle = K.yellow; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.setLineDash([2, 18]);
    ctx.shadowColor = K.yellow; ctx.shadowBlur = 20;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.setLineDash([]);
    const [hx, hy] = pts[pts.length - 1];
    circ(ctx, hx, hy, 16, K.ink);
    circ(ctx, hx, hy, 16 + 10 * (0.5 + 0.5 * Math.sin(t * 10)), null, K.yellow, 4);
    const [sx, sy] = pts[0];
    circ(ctx, sx, sy, 12, K.pink);
    ctx.restore();
  }
}

// ---------- scenes ----------
// Each type: prep(s) resolves its cue fields into s.T and books sound; draw(ctx, s, t) draws the whole frame.

const cueOr = (v, d) => (v === undefined || v === null ? d : cue(v));
const S_ = (name, t, extra = {}) => sfx('sample', t, { name, ...extra });
const shake = (t, amp = 14, dur = 0.35) => SCN.shakes.push({ t, amp, dur });

const SCENES = {
  send: {
    prep(s) {
      const T = s.T;
      T.tap = cue(s.tap); T.send = cue(s.send); T.trip = cue(s.trip); T.planet = cue(s.planet);
      S_('click', T.tap, { gain: -12 });
      S_('drop', T.send, { gain: -12 }); sfx('whoosh', T.send, { gain: -20 });
      sfx('whoosh', T.trip - 0.25, { gain: -18 }); S_('glass', T.trip + 0.1, { gain: -20 });
      sfx('riser', T.trip + 0.2, { dur: T.planet - T.trip + 0.2, gain: -24 });
      shake(T.send, 8, 0.25);
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, K.navy, K.navy2, t);
      const out = prog(t, T.trip - 0.35, T.trip + 0.45, ease.inOut);
      // hook headline: fully visible on frame 0 so the thumbnail and first impression carry the question
      const hy = lerp(300, 170, out), hs = lerp(1, 0.72, out);
      ctx.save(); ctx.translate(W / 2, hy); ctx.scale(hs, hs);
      txt(ctx, s.title[0], 0, -58, { size: 84, face: 'Archivo Black', weight: 400, color: K.ink, scale: fitK(ctx, s.title[0], 84, 980) });
      const hl = s.title[1];
      ctx.font = F(96, 'Archivo Black', 400);
      const hk = fitK(ctx, hl, 96, 930);
      ctx.scale(hk, hk);
      const hw = ctx.measureText(hl).width + 50;
      ctx.save(); ctx.rotate(-0.02); rr(ctx, -hw / 2, 8, hw, 118, 16, K.yellow); ctx.restore();
      txt(ctx, hl, 0, 70, { size: 96, face: 'Archivo Black', weight: 400, color: K.navy });
      ctx.restore();
      // globe rises behind as the phone shrinks away
      if (out > 0) {
        const R = Math.max(1, 330 * ease.back(out, 1.2));  // back-ease rounds a hair below 0 on its first frame
        const rp = prog(t, T.trip + 0.2, T.planet + 0.4, ease.inOut);
        globe(ctx, W / 2, 800, R, -55 + t * 5, 30, [[-118.2, 34.1], [28.9, 41.0]], rp, t);
      }
      const px = W / 2, py = lerp(900, 1250, out), ps = lerp(0.9, 0.3, out);
      ctx.globalAlpha = 1 - prog(t, T.trip + 0.3, T.trip + 0.6);
      phone(ctx, px, py, ps, {
        msg: s.msg, name: s.name, prev: s.prev, typed: 1,
        tap: inv(T.tap, T.tap + 0.45, t) * (t > T.tap ? 1 : 0), sent: inv(T.send, T.send + 0.35, t),
      }, t);
      ctx.globalAlpha = 1;
    },
    review: (s) => [0.2, s.T.planet + 0.3],
  },

  binary: {
    prep(s) {
      const T = s.T;
      T.ones = cue(s.ones); T.radio = cue(s.radio); T.tower = cue(s.tower);
      [...s.word].forEach((_, i) => S_('pluck', T.at + 0.15 + i * 0.12, { gain: -16, rate: 1 + i * 0.12 }));
      sfx('type', T.ones, { dur: 0.7, gain: -18 }); S_('glitch', T.ones, { gain: -22 });
      S_('forceField', T.radio, { gain: -27, rate: 1.4 });
      S_('impactMetal_light', T.radio - 0.15, { gain: -18 });
      S_('confirmation', T.tower, { gain: -18 });
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, '#121c66', '#0a1140', t);
      // letters -> bytes
      const L = [...s.word], cw = 300, x0 = W / 2 - ((L.length - 1) * cw) / 2;
      const lift = prog(t, T.radio - 0.3, T.radio + 0.3, ease.inOut);
      L.forEach((ch, i) => {
        const x = x0 + i * cw, y = lerp(560, 440, lift);
        const flip = prog(t, T.ones + i * 0.12, T.ones + i * 0.12 + 0.3, ease.inOut);
        ctx.save();
        if (!popAt(ctx, t, T.at + 0.15 + i * 0.12, x, y)) { ctx.restore(); return; }
        rr(ctx, x - 125, y - 150, 250, 250, 40, flip > 0.5 ? K.yellow : '#23308a');
        const sy = Math.abs(Math.cos(flip * Math.PI));
        ctx.translate(x, y - 25); ctx.scale(1, sy); ctx.translate(-x, -(y - 25));
        if (flip < 0.5) txt(ctx, ch, x, y - 20, { size: 180, face: 'Archivo Black', weight: 400 });
        else {
          const b = ch.charCodeAt(0).toString(2).padStart(8, '0');
          txt(ctx, b.slice(0, 4), x, y - 70, { size: 66, color: K.navy });
          txt(ctx, b.slice(4), x, y + 10, { size: 66, color: K.navy });
        }
        ctx.restore();
      });
      label(ctx, `"${s.word.toLowerCase()}" = ${L.length * 8} BITS`, W / 2, lerp(780, 660, lift), t, T.ones + 0.5, { bg: K.cyan });
      // phone -> radio waves -> tower
      const on = prog(t, T.radio - 0.4, T.radio + 0.1, ease.out);
      if (on > 0) {
        ctx.save(); ctx.globalAlpha = on;
        phone(ctx, 250, lerp(1400, 1060, on), 0.42, { msg: s.msg || '', name: s.name, sent: 1, typed: 1 }, t);
        ctx.restore();
        tower(ctx, 820, 1330, 0.9, prog(t, T.radio - 0.2, T.radio + 0.5), t);
        radio(ctx, 320, 900, -0.28, 0.5, t, T.radio + 0.1, K.cyan, 520);
        bits(ctx, [330, 900], [800, 880], t, T.radio + 0.1, T.radio + 1.8, K.yellow, 16, 3);
        label(ctx, 'RADIO WAVES', 560, 1160, t, T.radio + 0.2, { bg: K.cyan, size: 34 });
        label(ctx, 'NEAREST CELL TOWER', 800, 1390, t, T.tower, { size: 34 });
      }
    },
    review: (s) => [s.T.ones + 0.9, s.T.tower + 0.4],
  },

  fibre: {
    prep(s) {
      const T = s.T;
      T.light = cue(s.light); T.pulses = cue(s.pulses); T.thin = cue(s.thin); T.hair = cue(s.hair);
      S_('laserLarge', T.light - 0.05, { gain: -20 }); S_('pluck', T.at + 0.25, { gain: -18 }); sfx('boom', T.light, { gain: -24 });
      for (let k = 0; k < 5; k++) S_('laserSmall', T.pulses + k * 0.28, { gain: -26, rate: 1 + k * 0.05 });
      S_('select', T.thin, { gain: -18 }); S_('select', T.hair, { gain: -18, rate: 1.2 });
      shake(T.light, 10, 0.3);
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, '#04061a', '#0a0f33', t);
      const shrink = prog(t, T.thin - 0.25, T.thin + 0.3, ease.inOut);
      const cy = lerp(820, 620, shrink), th = 150;
      // glass tube
      ctx.save();
      const g = ctx.createLinearGradient(0, cy - th / 2, 0, cy + th / 2);
      g.addColorStop(0, 'rgba(160,220,255,0.35)'); g.addColorStop(0.2, 'rgba(160,220,255,0.08)');
      g.addColorStop(0.8, 'rgba(160,220,255,0.05)'); g.addColorStop(1, 'rgba(160,220,255,0.3)');
      ctx.fillStyle = g; ctx.fillRect(-20, cy - th / 2, W + 40, th);
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-20, cy - th / 2 + 10, W + 40, 5);
      ctx.fillStyle = 'rgba(46,230,255,0.18)'; ctx.fillRect(-20, cy - 18, W + 40, 36);
      // light pulses
      const lit = inv(T.light - 0.1, T.light + 0.3, t);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 9; i++) {
        const ph = ((t - T.light) * 1.6 + i / 9) % 1;
        if (t < T.light + (i / 9) * -0.1 - 0.05) continue;
        const x = -200 + ph * (W + 400), len = 220;
        const lg = ctx.createLinearGradient(x - len, 0, x, 0);
        lg.addColorStop(0, 'rgba(46,230,255,0)'); lg.addColorStop(1, `rgba(200,250,255,${0.95 * lit})`);
        ctx.fillStyle = lg; ctx.fillRect(x - len, cy - 16, len, 32);
        const rg = ctx.createRadialGradient(x, cy, 0, x, cy, 70);
        rg.addColorStop(0, `rgba(255,255,255,${lit})`); rg.addColorStop(0.3, `rgba(46,230,255,${0.6 * lit})`); rg.addColorStop(1, 'rgba(46,230,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(x - 70, cy - 70, 140, 140);
      }
      ctx.restore();
      // name the thing before the light arrives
      const nm = 1 - prog(t, T.light - 0.15, T.light + 0.05);
      if (nm > 0) { ctx.save(); ctx.globalAlpha = nm; label(ctx, 'FIBRE-OPTIC CABLE', W / 2, cy - 200, t, T.at + 0.25, { bg: K.ink, size: 46 }); ctx.restore(); }
      // headline word
      ctx.save();
      if (popAt(ctx, t, T.light, W / 2, cy - 250)) {
        txt(ctx, s.word || 'LIGHT', W / 2, cy - 250, { size: 230, face: 'Archivo Black', weight: 400, color: K.cyan, glow: K.cyan, glowR: 50, scale: lerp(1, 0.6, shrink) });
      }
      ctx.restore();
      ctx.save(); ctx.globalAlpha = 1 - prog(t, T.end - 0.4, T.end - 0.1);  // clear it before the next scene pushes it up under the tracker
      label(ctx, s.speed || '200,000 KM PER SECOND', W / 2, cy + 180, t, T.pulses + 0.3, { bg: K.cyan, size: 34 });
      ctx.restore();
      // fibre vs hair comparison
      const cmp = prog(t, T.thin - 0.1, T.thin + 0.3, ease.out);
      if (cmp > 0) {
        ctx.save(); ctx.globalAlpha = cmp;
        const y = 1080;
        ctx.save(); if (popAt(ctx, t, T.thin, 330, y)) {
          circ(ctx, 330, y, 130, 'rgba(160,220,255,0.18)', 'rgba(200,240,255,0.8)', 6);
          circ(ctx, 330, y, 34, K.cyan); ctx.shadowColor = K.cyan; ctx.shadowBlur = 40; circ(ctx, 330, y, 20, '#fff');
        } ctx.restore();
        ctx.save(); if (popAt(ctx, t, T.hair, 750, y)) {
          const hg = ctx.createRadialGradient(730, y - 30, 10, 750, y, 110);
          hg.addColorStop(0, '#b98552'); hg.addColorStop(1, '#6b4523');
          circ(ctx, 750, y, 110, hg);
        } ctx.restore();
        txt(ctx, '≈', W / 2 + 10, y, { size: 110, color: K.ink, alpha: prog(t, T.hair, T.hair + 0.2) });
        txt(ctx, 'GLASS FIBRE', 330, y + 185, { size: 36, ls: '2px', color: K.cyan });
        txt(ctx, 'HUMAN HAIR', 750, y + 185, { size: 36, ls: '2px', color: '#d9a36f', alpha: prog(t, T.hair, T.hair + 0.2) });
        ctx.restore();
      }
    },
    review: (s) => [s.T.pulses + 0.5, s.T.hair + 0.5],
  },

  ocean: {
    prep(s) {
      const T = s.T;
      T.dives = cue(s.dives); T.count = cue(s.count); T.countEnd = cue(s.countEnd);
      T.carry = cue(s.carry); T.pct = cue(s.pct); T.pctEnd = cue(s.pctEnd); T.data = cue(s.data);
      sfx('whooshDown', T.dives - 0.1, { dur: 1.1, gain: -14 }); S_('impactSoft_heavy', T.dives + 0.1, { gain: -16 });
      shake(T.dives + 0.1, 12, 0.4);
      for (let x = T.count; x < T.countEnd; x += 0.075) S_('tick', x, { gain: -24 });
      S_('confirmation', T.countEnd, { gain: -16 });
      sfx('whoosh', T.carry - 0.1, { gain: -22 });
      for (let x = T.pct; x < T.pctEnd; x += 0.09) S_('tick', x, { gain: -25, rate: 1 + (x - T.pct) * 0.5 });
      S_('confirmation', T.pctEnd, { gain: -16, v: 2 });
    },
    draw(ctx, s, t) {
      const T = s.T;
      const dive = prog(t, T.dives - 0.15, T.dives + 0.9, ease.inOut);
      const camY = dive * 1300;  // world scrolls up as we dive
      // sky + water column
      ctx.save(); ctx.translate(0, -camY);
      const sky = ctx.createLinearGradient(0, -200, 0, 760);
      sky.addColorStop(0, '#16205a'); sky.addColorStop(1, '#3a4bb0');
      ctx.fillStyle = sky; ctx.fillRect(-60, -200, W + 120, 980);
      const sea = ctx.createLinearGradient(0, 760, 0, 3300);
      sea.addColorStop(0, '#1a8fd0'); sea.addColorStop(0.35, '#0b4f8f'); sea.addColorStop(1, '#030b2a');
      ctx.fillStyle = sea; ctx.fillRect(-60, 760, W + 120, 2600);
      // coast on the left with the cable running into the sea
      ctx.fillStyle = K.green;
      ctx.beginPath(); ctx.moveTo(-60, 700); ctx.lineTo(230, 700); ctx.quadraticCurveTo(300, 710, 330, 800); ctx.lineTo(-60, 900); ctx.fill();
      tower(ctx, 120, 700, 0.35, 1, t);
      // wave line
      ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 8; ctx.beginPath();
      for (let x = 300; x <= W + 40; x += 10) { const y = 770 + Math.sin(x * 0.03 + t * 3) * 8; x === 300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke();
      // light rays
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = 300 + i * 190 + Math.sin(t * 0.7 + i) * 30;
        const rg = ctx.createLinearGradient(0, 780, 0, 1700);
        rg.addColorStop(0, 'rgba(160,230,255,0.16)'); rg.addColorStop(1, 'rgba(160,230,255,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(x, 780); ctx.lineTo(x + 70, 780); ctx.lineTo(x + 170, 1700); ctx.lineTo(x - 40, 1700); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // seabed + cable
      const bedY = 2560;
      ctx.fillStyle = '#0d1640';
      ctx.beginPath(); ctx.moveTo(-60, bedY + 40);
      for (let x = -60; x <= W + 60; x += 60) ctx.lineTo(x, bedY + 20 + Math.sin(x * 0.011) * 26 + Math.sin(x * 0.037) * 10);
      ctx.lineTo(W + 60, 3400); ctx.lineTo(-60, 3400); ctx.fill();
      const cable = [[250, 780], [360, 1300], [300, 2000], [180, bedY - 10], [W + 80, bedY - 6]];
      ctx.strokeStyle = '#05070f'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(...cable[0]);
      ctx.bezierCurveTo(...cable[1], ...cable[2], ...cable[3]); ctx.lineTo(...cable[4]); ctx.stroke();
      ctx.strokeStyle = 'rgba(46,230,255,0.5)'; ctx.lineWidth = 5; ctx.stroke();
      // pulses along the seabed run
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const x = 180 + (((t * 0.9 + i / 5) % 1) * (W - 100));
        const rg = ctx.createRadialGradient(x, bedY - 8, 0, x, bedY - 8, 60);
        rg.addColorStop(0, 'rgba(255,255,255,0.95)'); rg.addColorStop(0.3, 'rgba(46,230,255,0.6)'); rg.addColorStop(1, 'rgba(46,230,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(x - 60, bedY - 68, 120, 120);
      }
      ctx.globalCompositeOperation = 'source-over';
      // bubbles
      for (let i = 0; i < 26; i++) {
        const bx = hash(i * 7 + 1) * W, sp = 90 + hash(i * 7 + 2) * 140;
        const by = 3300 - (((t * sp + hash(i * 7 + 3) * 2600) % 2600));
        if (by < 800) continue;
        circ(ctx, bx + Math.sin(t * 2 + i) * 12, by, 5 + hash(i * 7 + 4) * 10, null, 'rgba(200,240,255,0.35)', 3);
      }
      ctx.restore();
      // numbers (screen space, after the dive)
      const cOut = prog(t, T.carry - 0.2, T.carry + 0.25, ease.in);
      if (t >= T.count - 0.05 && cOut < 1) {
        const v = 1400000 * ease.out(prog(t, T.count, T.countEnd, ease.lin));
        ctx.save(); ctx.globalAlpha = 1 - cOut; ctx.translate(0, -cOut * 120);
        ctx.save(); popAt(ctx, t, T.count - 0.05, W / 2, 620);
        txt(ctx, Math.round(v / 1000) * 1000 >= 1400000 ? '1,400,000' : fmtN(v), W / 2, 620, { size: 150, color: K.ink, glow: 'rgba(0,0,0,0.5)', glowR: 30 });
        ctx.restore();
        label(ctx, 'KM OF CABLE ON THE SEABED', W / 2, 760, t, T.count + 0.25, { size: 36 });
        ctx.restore();
      }
      if (t >= T.carry) {
        const cx = W / 2, cy = 640, R = 200;
        const f = 0.99 * prog(t, T.pct, T.pctEnd, ease.out);
        ctx.save(); popAt(ctx, t, T.carry, cx, cy, 0.4);
        circ(ctx, cx, cy, R + 40, 'rgba(3,11,42,0.55)');
        ctx.lineCap = 'round'; ctx.lineWidth = 46;
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
        ctx.strokeStyle = K.yellow; ctx.shadowColor = K.yellow; ctx.shadowBlur = 25;
        if (f > 0) { ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + f * TAU); ctx.stroke(); }
        ctx.shadowBlur = 0;
        txt(ctx, `${Math.round(f * 100)}%`, cx, cy + 6, { size: 130, color: K.ink });
        ctx.restore();
        label(ctx, 'OF DATA BETWEEN CONTINENTS', W / 2, 950, t, T.data, { size: 36 });
      }
    },
    review: (s) => [s.T.countEnd + 0.3, s.T.data + 0.4],
  },

  hose: {
    prep(s) {
      const T = s.T;
      T.thick = cue(s.thick); T.hose = cue(s.hose);
      for (let i = 0; i < 5; i++) S_('click', T.at + 0.1 + i * 0.1, { gain: -18, rate: 0.9 + i * 0.08 });
      sfx('zip', T.thick, { dur: 0.35, gain: -20 }); S_('pluck', T.hose, { gain: -15 });
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, K.navy, '#101a4f', t);
      const cx = W / 2, cy = 760;
      const layers = [
        [230, '#222a5c', 'PLASTIC'], [185, '#9aa3c7', 'STEEL WIRE'], [135, K.orange, 'COPPER'], [95, '#e9ecff', 'GEL'], [55, K.cyan, 'FIBRES'],
      ];
      layers.forEach(([r, col], i) => {
        ctx.save();
        if (popAt(ctx, t, T.at + 0.1 + i * 0.1, cx, cy)) {
          circ(ctx, cx, cy, r, col);
          if (i === 1) for (let k = 0; k < 20; k++) {
            const a = (k / 20) * TAU;
            circ(ctx, cx + Math.cos(a) * 160, cy + Math.sin(a) * 160, 20, '#c9cfe8', '#6f789f', 3);
          }
          if (i === 4) for (let k = 0; k < 8; k++) {
            const a = (k / 8) * TAU;
            circ(ctx, cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, 11, ['#ff3d7f', '#ffd23f', '#3dffa2', '#2f80ff'][k % 4]);
          }
        }
        ctx.restore();
      });
      // dimension line
      const dm = prog(t, T.thick, T.thick + 0.35, ease.out);
      if (dm > 0) {
        ctx.save(); ctx.strokeStyle = K.yellow; ctx.lineWidth = 6; ctx.lineCap = 'round';
        const y = cy - 290, x0 = cx - 230, x1 = lerp(x0, cx + 230, dm);
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.moveTo(x0, y - 20); ctx.lineTo(x0, y + 20);
        if (dm >= 1) { ctx.moveTo(x1, y - 20); ctx.lineTo(x1, y + 20); }
        ctx.stroke(); ctx.restore();
        txt(ctx, '≈ 2 CM', cx, cy - 350, { size: 64, color: K.yellow, alpha: dm });
      }
      // garden hose
      const hp = prog(t, T.hose - 0.1, T.hose + 0.35, ease.out);
      if (hp > 0) {
        ctx.save(); ctx.globalAlpha = hp; ctx.translate(lerp(-400, 0, hp), 0);
        ctx.strokeStyle = '#2fbf5b'; ctx.lineWidth = 46; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(140, 1150); ctx.bezierCurveTo(360, 1060, 560, 1260, 800, 1150); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(140, 1138); ctx.bezierCurveTo(360, 1048, 560, 1248, 800, 1138); ctx.stroke();
        rr(ctx, 800, 1122, 70, 56, 10, '#c9cfe8');
        ctx.restore();
        label(ctx, 'GARDEN HOSE', W / 2, 1290, t, T.hose + 0.1, { bg: '#2fbf5b', color: '#fff' });
      }
    },
    review: (s) => [s.T.hose + 0.5],
  },

  sharks: {
    prep(s) {
      const T = s.T;
      T.dont = cue(s.dont); T.anchors = cue(s.anchors);
      sfx('whoosh', T.at + 0.2, { gain: -24 });
      S_('error', T.dont, { gain: -14 }); sfx('stamp', T.dont, { gain: -14 }); shake(T.dont, 16, 0.35);
      S_('maximize', T.anchors + 0.1, { gain: -18 }); S_('impactMetal_heavy', T.anchors, { gain: -20 });
      S_('minimize', T.anchors + 0.6, { gain: -20 });
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, '#083070', '#041436', t);
      const up = prog(t, T.anchors - 0.3, T.anchors + 0.2, ease.inOut);
      const sx = lerp(1400, 540, prog(t, T.at, T.dont - 0.1, ease.out)), sy = lerp(640, 470, up) + Math.sin(t * 3) * 10;
      const ss = lerp(1.35, 0.9, up);
      ctx.save(); ctx.translate(sx, sy); ctx.scale(ss, ss); ctx.rotate(Math.sin(t * 3) * 0.03);
      sharkPath(ctx); ctx.fillStyle = '#8fa3c9'; ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#dde6f5'; ctx.fillRect(-260, 22, 540, 120); ctx.restore();
      circ(ctx, -150, -8, 8, K.navy);
      ctx.restore();
      if (t >= T.dont) {
        ctx.save(); ctx.translate(sx, sy); ctx.scale(ss, ss);
        const k = pop(t, T.dont, 0.3);
        ctx.scale(k, k); ctx.strokeStyle = K.pink; ctx.lineWidth = 34; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-190, -150); ctx.lineTo(190, 150); ctx.moveTo(190, -150); ctx.lineTo(-190, 150); ctx.stroke();
        ctx.restore();
        txt(ctx, 'MYTH', sx + 190 * ss, sy - 170 * ss, { size: 90, face: 'Archivo Black', weight: 400, color: K.pink, rot: 0.14,
          scale: lerp(2.2, 1, prog(t, T.dont, T.dont + 0.18, ease.out)), alpha: prog(t, T.dont, T.dont + 0.1), stroke: '#fff', strokeW: 10 });
      }
      // cause-of-breaks bar chart
      if (t >= T.anchors - 0.2) {
        const y0 = 820, bx = 110, bw = 860;
        txt(ctx, 'WHAT BREAKS UNDERSEA CABLES', W / 2, y0 - 40, { size: 36, ls: '2px', color: K.dim, alpha: prog(t, T.anchors - 0.2, T.anchors + 0.1) });
        const rows = [['SHIP ANCHORS + FISHING', 0.7, '~70%', K.orange, T.anchors], ['SHARKS', 0.008, '<1%', K.pink, T.anchors + 0.6]];
        rows.forEach(([name, v, val, col, at], i) => {
          const y = y0 + 60 + i * 220, g = prog(t, at, at + 0.6, ease.outQuint);
          if (g <= 0) return;
          txt(ctx, name, bx, y, { size: 40, align: 'left', alpha: clamp(g * 3) });
          if (i === 0) anchorGlyph(ctx, bx + 585, y - 2, 0.9, K.orange);
          rr(ctx, bx, y + 40, bw, 90, 20, 'rgba(255,255,255,0.08)');
          rr(ctx, bx, y + 40, Math.max(22, bw * v * g), 90, 20, col);
          txt(ctx, val, v > 0.5 ? bx + bw * v * g - 24 : bx + 50, y + 86, { size: 56, align: v > 0.5 ? 'right' : 'left', color: v > 0.5 ? K.navy : K.ink, alpha: clamp(g * 2) });
        });
      }
    },
    review: (s) => [s.T.dont + 0.4, s.T.anchors + 1.2],
  },

  map: {
    prep(s) {
      const T = s.T;
      T.ms = cue(s.ms);
      const lat0 = 48, k = 15.5, kx = k * Math.cos(lat0 * D2R), L0 = -80, top = 64;
      s.proj = ([lo, la]) => [70 + (lo - L0) * kx, 470 + (top - la) * k];
      s.path = new Path2D();
      for (const r of GEO.rings) {
        if (!r.some(([lo, la]) => lo > -120 && lo < 40 && la > 15 && la < 80)) continue;
        r.forEach((p, i) => { const [x, y] = s.proj(p); i ? s.path.lineTo(x, y) : s.path.moveTo(x, y); });
        s.path.closePath();
      }
      sfx('riser', T.at + 0.2, { dur: T.ms - T.at + 0.1, gain: -22 });
      for (let x = T.at + 0.35; x < T.ms + 0.3; x += 0.08) S_('tick', x, { gain: -26 });
      S_('impactPunch_medium', T.ms + 0.3, { gain: -16 }); shake(T.ms + 0.3, 10, 0.25);
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, K.navy, '#0e1848', t);
      const z = lerp(1, 1.06, prog(t, T.at, T.at + 3, ease.lin));
      const bx = 50, by = 440, bw = W - 100, bh = 540;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 36); ctx.fillStyle = '#122a78'; ctx.fill(); ctx.clip();
      ctx.translate(W / 2, by + bh / 2); ctx.scale(z, z); ctx.translate(-W / 2, -(by + bh / 2));
      ctx.fillStyle = K.land; ctx.fill(s.path);
      ctx.strokeStyle = 'rgba(160,190,255,0.45)'; ctx.lineWidth = 2; ctx.stroke(s.path);
      const lon = s.proj([-0.13, 51.5]), ny = s.proj([-74.0, 40.7]);
      const rp = prog(t, T.at + 0.25, T.ms + 0.2, ease.inOut);
      const ctl = [(lon[0] + ny[0]) / 2, Math.min(lon[1], ny[1]) - 170];
      const qp = (f) => [(1 - f) ** 2 * lon[0] + 2 * (1 - f) * f * ctl[0] + f * f * ny[0], (1 - f) ** 2 * lon[1] + 2 * (1 - f) * f * ctl[1] + f * f * ny[1]];
      ctx.strokeStyle = K.yellow; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.shadowColor = K.yellow; ctx.shadowBlur = 24;
      ctx.beginPath();
      for (let i = 0; i <= 50 * rp; i++) { const [x, y] = qp(i / 50); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.shadowBlur = 0;
      const hd = qp(rp);
      if (rp > 0 && rp < 1) circ(ctx, hd[0], hd[1], 16, '#fff');
      for (const [p, name, al, at] of [[lon, 'LONDON', 'right', T.at], [ny, 'NEW YORK', 'left', T.at + 0.35]]) {
        const k2 = pop(t, at, 0.3);
        circ(ctx, p[0], p[1], 16 * k2, K.pink); circ(ctx, p[0], p[1], 16 * k2, null, '#fff', 5);
        txt(ctx, name, p[0] + (al === 'left' ? 30 : -30), p[1] + 44, { size: 38, align: al, alpha: clamp(k2), stroke: K.navy, strokeW: 10 });
      }
      ctx.restore();
      rr(ctx, bx, by, bw, bh, 36, null, 'rgba(255,255,255,0.15)', 4);
      // stopwatch readout
      const ms = 30 * prog(t, T.at + 0.35, T.ms + 0.3, ease.out);
      ctx.save(); popAt(ctx, t, T.at + 0.3, W / 2, 1180);
      circ(ctx, W / 2 - 250, 1180, 66, null, K.yellow, 12);
      ctx.strokeStyle = K.yellow; ctx.lineWidth = 10; ctx.lineCap = 'round';
      const a = -Math.PI / 2 + (ms / 30) * TAU;
      ctx.beginPath(); ctx.moveTo(W / 2 - 250, 1180); ctx.lineTo(W / 2 - 250 + Math.cos(a) * 44, 1180 + Math.sin(a) * 44); ctx.stroke();
      rr(ctx, W / 2 - 272, 1094, 44, 18, 6, K.yellow);
      txt(ctx, `${Math.round(ms)} ms`, W / 2 + 80, 1186, { size: 150, color: K.yellow, align: 'center' });
      ctx.restore();
    },
    review: (s) => [s.T.ms + 0.4],
  },

  arrive: {
    prep(s) {
      const T = s.T;
      T.wave = cue(s.wave); T.buzz = cue(s.buzz);
      S_('impactMetal_light', T.at + 0.1, { gain: -18 });
      S_('forceField', T.wave, { gain: -22, rate: 1.4 });
      sfx('vibrate', T.buzz - 0.02, { gain: -9 }); S_('pluck', T.buzz + 0.25, { gain: -14, v: 1 });
      shake(T.buzz, 12, 0.5);
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, '#121c66', '#0a1140', t);
      tower(ctx, 240, 1300, 0.85, prog(t, T.at, T.at + 0.5), t);
      radio(ctx, 260, 880, -0.12, 0.45, t, T.wave - 0.1, K.cyan, 480);
      bits(ctx, [300, 880], [700, 820], t, T.wave - 0.1, T.buzz - 0.3, K.yellow, 12, 9);
      const bz = t >= T.buzz ? Math.sin((t - T.buzz) * 90) * 12 * (1 - prog(t, T.buzz, T.buzz + 0.6)) : 0;
      ctx.save(); popAt(ctx, t, T.at + 0.15, 760, 880);
      phone(ctx, 760 + bz, 880, 0.74, { recv: true, msg: s.msg, from: s.from, banner: inv(T.buzz, T.buzz + 0.4, t) }, t);
      ctx.restore();
      if (t >= T.buzz) {
        const k = pop(t, T.buzz, 0.25);
        ctx.save(); ctx.translate(560, 420); ctx.rotate(-0.12); ctx.scale(k, k);
        txt(ctx, 'BZZT!', 60, -30, { size: 150, face: 'Archivo Black', weight: 400, color: K.yellow, stroke: K.navy, strokeW: 16 });
        ctx.restore();
        ctx.save(); ctx.strokeStyle = K.yellow; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.globalAlpha = 1 - prog(t, T.buzz + 0.3, T.buzz + 0.8);
        for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
          const x = 760 + sd * (215 + i * 26), y0 = 700 + i * 20;
          ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + 120 - i * 40); ctx.stroke();
        }
        ctx.restore();
      }
    },
    review: (s) => [s.T.buzz + 0.5],
  },

  total: {
    prep(s) {
      const T = s.T;
      T.second = cue(s.second);
      for (let i = 0; i < 6; i++) S_('tick', T.at + 0.15 + i * 0.16, { gain: -17, rate: 1 + i * 0.1 });
      sfx('boom', T.second, { gain: -17 }); S_('impactPunch_heavy', T.second, { gain: -14 }); shake(T.second, 18, 0.4);
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, '#ff3d7f', '#b81d55', t);
      // journey recap: six stops light up in sequence
      const y = 560, x0 = 150, dx = 156;
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * 5, y); ctx.stroke();
      const f = prog(t, T.at + 0.15, T.at + 0.15 + 5 * 0.16, ease.lin);
      ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * 5 * f, y); ctx.stroke();
      ctx.restore();
      ICONS.forEach((ic, i) => {
        const on = t >= T.at + 0.15 + i * 0.16;
        ctx.save(); const k = on ? 1 + 0.25 * (1 - prog(t, T.at + 0.15 + i * 0.16, T.at + 0.45 + i * 0.16)) : 0.85;
        ctx.translate(x0 + i * dx, y); ctx.scale(k, k);
        circ(ctx, 0, 0, 58, on ? '#fff' : 'rgba(255,255,255,0.2)');
        ic(ctx, on ? K.pink : 'rgba(255,255,255,0.6)');
        ctx.restore();
      });
      ctx.save(); popAt(ctx, t, T.at + 0.2, W / 2, 820);
      txt(ctx, 'USUALLY UNDER', W / 2, 820, { size: 64, face: 'Archivo Black', weight: 400, color: '#ffe1ea' });
      ctx.restore();
      ctx.save();
      if (popAt(ctx, t, T.second - 0.05, W / 2, 1050, 0.3)) {
        txt(ctx, '1 SECOND', W / 2, 1050, { size: 200, scale: fitK(ctx, '1 SECOND', 200, 960), face: 'Archivo Black', weight: 400, color: '#fff', stroke: '#7a0f36', strokeW: 22 });
      }
      ctx.restore();
    },
    review: (s) => [s.T.second + 0.4],
  },

  read: {
    prep(s) {
      const T = s.T;
      T.read = cue(s.read);
      S_('pluck', T.read + 0.05, { gain: -16, rate: 0.8 });
      S_('scroll', T.read + 0.9, { gain: -24 }); S_('back', T.read + 2.0, { gain: -18 });
      S_('bong', T.read + 2.1, { gain: -18 });
    },
    draw(ctx, s, t) {
      const T = s.T;
      background(ctx, K.navy, K.navy2, t);
      const z = lerp(1, 1.5, prog(t, T.read - 0.2, T.read + 1.8, ease.inOut));
      ctx.save();
      ctx.translate(W / 2 + 90 * (z - 1) * 1.2, 860 + 470 * (z - 1)); ctx.scale(z, z); ctx.translate(-W / 2, -860);
      phone(ctx, W / 2, 860, 0.9, {
        msg: s.msg, name: s.name, prev: s.prev, typed: 1, sent: 1,
        read: prog(t, T.read, T.read + 0.2), typing: prog(t, T.read + 0.85, T.read + 1.0) * (1 - prog(t, T.read + 1.9, T.read + 2.0)),
      }, t);
      ctx.restore();
      const k = prog(t, T.read + 2.1, T.read + 2.4, ease.out);
      if (k > 0) txt(ctx, s.kicker || '...still waiting.', W / 2, 330, { size: 78, face: 'Archivo Black', weight: 400, color: K.yellow, alpha: k, scale: lerp(1.3, 1, k) });
    },
    review: (s) => [s.T.read + 1.2, s.T.read + 2.6],
  },
};

function fitK(ctx, str, size, maxW, face = 'Archivo Black', weight = 400) {  // scale that fits str into maxW
  ctx.save(); ctx.font = F(size, face, weight); const w = ctx.measureText(str).width; ctx.restore();
  return Math.min(1, maxW / w);
}

const fmtN = (n) => Math.round(n).toLocaleString('en-US');

// tracker icons (drawn at 0,0 inside a ~100px circle)
const ICONS = [
  (ctx, c) => { rr(ctx, -17, -28, 34, 56, 8, null, c, 6); circ(ctx, 0, 18, 3, c); },  // phone
  (ctx, c) => {  // tower: mast broadcasting arcs both ways
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 30); ctx.moveTo(-12, 30); ctx.lineTo(12, 30); ctx.stroke();
    circ(ctx, 0, -14, 7, c);
    for (const r of [16, 28]) for (const sd of [-1, 1]) {
      ctx.beginPath(); ctx.arc(0, -14, r, sd > 0 ? -0.7 : Math.PI - 0.7, sd > 0 ? 0.7 : Math.PI + 0.7); ctx.stroke();
    }
  },
  (ctx, c) => {  // light in fibre
    ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.moveTo(-28, -16); ctx.lineTo(28, -16); ctx.moveTo(-28, 16); ctx.lineTo(28, 16); ctx.stroke();
    circ(ctx, 8, 0, 9, c);
  },
  (ctx, c) => {  // ocean
    ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const yy of [-10, 10]) { ctx.beginPath(); for (let x = -28; x <= 28; x += 4) { const y = yy + Math.sin(x * 0.2) * 6; x === -28 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  },
  null, null,
];
ICONS[4] = ICONS[1];
ICONS[5] = ICONS[0];

// ---------- persistent overlays ----------

function drawTracker(ctx, t) {
  const tr = SPEC.tracker;
  if (!tr) return;
  const a = prog(t, tr.T.from, tr.T.from + 0.4) * (1 - prog(t, tr.T.to - 0.3, tr.T.to));
  if (a <= 0) return;
  const y = 170, x0 = 190, dx = 140, n = tr.T.stops.length;
  let cur = -1;
  tr.T.stops.forEach((st, i) => { if (t >= st) cur = i; });
  const seg = cur < n - 1 && cur >= 0 ? prog(t, tr.T.stops[cur], tr.T.stops[cur + 1], ease.lin) : 0;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, -30 * (1 - a));
  rr(ctx, x0 - 70, y - 60, dx * (n - 1) + 140, 120, 60, 'rgba(5,8,30,0.88)');
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * (n - 1), y); ctx.stroke();
  ctx.strokeStyle = K.cyan; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * Math.max(0, cur + seg), y); ctx.stroke();
  for (let i = 0; i < n; i++) {
    const on = i <= cur, active = i === cur;
    ctx.save(); ctx.translate(x0 + i * dx, y);
    const k = active ? 1 + 0.2 * (1 - prog(t, tr.T.stops[i], tr.T.stops[i] + 0.35)) : 1;
    ctx.scale(0.72 * k, 0.72 * k);
    if (active) { ctx.shadowColor = K.cyan; ctx.shadowBlur = 30; }
    circ(ctx, 0, 0, 54, on ? (active ? K.cyan : '#1b6f86') : '#1a2150', 'rgba(255,255,255,0.25)', 4);
    ctx.shadowBlur = 0;
    ICONS[i % ICONS.length](ctx, on ? K.navy : K.dim);
    ctx.restore();
  }
  // travelling dot between stops
  if (cur >= 0 && cur < n - 1) {
    const x = x0 + dx * (cur + seg);
    circ(ctx, x, y, 9, '#fff');
  }
  ctx.restore();
}

// word captions: 1-3 word chunks, spoken word in yellow, chunk pops in
function subtitleChunks() {
  const chunks = [];
  let cur = [];
  for (const w of WORDS) {
    const len = cur.map((c) => c.w).join(' ').length + w.w.length + 1;
    if (cur.length && (cur.length >= 3 || len > 17)) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?]$|\.\.\.$/.test(w.w) || (/,$/.test(w.w) && cur.length > 1)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  return chunks.map((c, k) => ({
    words: c, s: c[0].s,
    e: k < chunks.length - 1 ? Math.min(chunks[k + 1][0].s, c[c.length - 1].e + 0.5) : c[c.length - 1].e + 0.8,
  }));
}

function drawCaptions(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.04 && t < c.e);
  if (!ch) return;
  const size = 84;
  ctx.save();
  ctx.font = F(size, 'Archivo Black', 400);
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').toUpperCase());
  const widths = toks.map((q) => ctx.measureText(q).width), space = size * 0.36;
  const total = widths.reduce((a, b) => a + b, 0) + space * (toks.length - 1);
  const k = Math.min(1, 980 / total) * lerp(0.82, 1, pop(t, ch.s - 0.04, 0.22));
  ctx.translate(W / 2, CAP_Y); ctx.scale(k, k);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let x = -total / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03;
    const now = on && t < (ch.words[i + 1]?.s ?? ch.e);
    ctx.save();
    if (now) { const b = 1 + 0.08 * (1 - prog(t, w.s - 0.03, w.s + 0.12)); ctx.translate(x + widths[i] / 2, 0); ctx.scale(b, b); ctx.translate(-(x + widths[i] / 2), 0); }
    ctx.lineJoin = 'round'; ctx.lineWidth = 18; ctx.strokeStyle = 'rgba(5,8,30,0.92)'; ctx.strokeText(q, x, 0);
    ctx.fillStyle = now ? K.yellow : on ? '#ffffff' : 'rgba(255,255,255,0.55)';
    ctx.fillText(q, x, 0);
    ctx.restore();
    x += widths[i] + space;
  });
  ctx.restore();
}

// ---------- setup + composition ----------

function initShort(spec, words) {
  SPEC = spec;
  WORDS = words;
  WORD_KEYS = words.map((w) => normTok(w.w));
  END_HIT = spec.endHit ? cue(spec.endHit) : words[words.length - 1].e + 0.3;
  DURATION = +(END_HIT + (spec.tail ?? 2.5)).toFixed(3);
  SCN.scenes = spec.scenes.map((sc, i) => {
    const def = SCENES[sc.type];
    if (!def) throw new Error(`unknown scene type "${sc.type}" (scene ${i})`);
    const s = { ...sc, n: i, T: { at: cue(sc.at) } };
    def.prep(s);
    if (i > 0) sfx('whoosh', s.T.at - 0.08, { gain: -21 });
    return s;
  });
  SCN.scenes.forEach((s, i) => { s.T.end = SCN.scenes[i + 1]?.T.at ?? DURATION; });
  if (spec.tracker) {
    const tr = spec.tracker;
    tr.T = { from: cue(tr.from), to: cue(tr.to), stops: tr.stops.map((c) => cue(c)) };
    tr.T.stops.slice(1).forEach((st) => S_('switch', st, { gain: -22 }));
  }
  SCN.start = SCN.scenes[0].T.at;
  SCN.finaleAt = END_HIT;
  SCN.chunks = spec.captions === false ? [] : subtitleChunks();
  // camera "moves" for the pacing check: each scene change is a move
  SCN.cam = [[0, {}]];
  for (const s of SCN.scenes.slice(1)) SCN.cam.push([s.T.at, {}, ease.lin], [s.T.at + TR, {}, ease.inOut]);
}

function drawScene(ctx, s, t) {
  ctx.save();
  // slow push-in across the scene's life keeps every hold alive
  const k = 1 + 0.035 * prog(t, s.T.at, s.T.end, ease.lin);
  ctx.translate(W / 2, H * 0.45); ctx.scale(k, k); ctx.translate(-W / 2, -H * 0.45);
  SCENES[s.type].draw(ctx, s, t);
  ctx.restore();
}

function drawScenes(ctx, t) {
  const S = SCN.scenes;
  let i = S.length - 1;
  while (i > 0 && t < S[i].T.at) i--;
  const s = S[i], p = i > 0 ? inv(s.T.at - 0.05, s.T.at - 0.05 + TR, t) : 1;
  if (p >= 1) return drawScene(ctx, s, t);
  const prev = S[i - 1], e = ease.inOut(p);
  const kind = s.in || 'circle';
  if (kind === 'push') {
    ctx.save(); ctx.translate(0, -H * e); drawScene(ctx, prev, t); ctx.restore();
    ctx.save(); ctx.translate(0, H * (1 - e)); drawScene(ctx, s, t); ctx.restore();
    return;
  }
  if (kind === 'zoom') {
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(1 + e * 0.5, 1 + e * 0.5); ctx.translate(-W / 2, -H / 2); drawScene(ctx, prev, t); ctx.restore();
    ctx.save(); ctx.globalAlpha = e; ctx.translate(W / 2, H / 2); ctx.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e); ctx.translate(-W / 2, -H / 2); drawScene(ctx, s, t); ctx.restore();
    return;
  }
  const ox = s.ox ?? W / 2, oy = s.oy ?? H * 0.45, R = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) * ease.in(p) ** 0.6;
  drawScene(ctx, prev, t);
  ctx.save(); ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.clip(); drawScene(ctx, s, t); ctx.restore();
  circ(ctx, ox, oy, R, null, s.ring || K.yellow, 26 * (1 - p) + 4);
}

function drawComposition(ctx, t) {
  ctx.save();
  let sx = 0, sy = 0;
  for (const sh of SCN.shakes) {
    const p = (t - sh.t) / sh.dur;
    if (p < 0 || p > 1) continue;
    const a = sh.amp * (1 - p) ** 2;
    sx += noise1(t * 40, 3) * a; sy += noise1(t * 40, 7) * a;
  }
  ctx.translate(sx, sy);
  drawScenes(ctx, t);
  ctx.restore();
  drawTracker(ctx, t);
  if (t < END_HIT + 0.3) drawCaptions(ctx, t);
  const fo = prog(t, DURATION - 0.35, DURATION - 0.02, ease.in);
  if (fo > 0) { ctx.fillStyle = `rgba(5,8,30,${fo})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- finishing ----------

const POST = { grain: [] };

function initPost() {
  for (let i = 0; i < 3; i++) {
    const c = makeCanvas(256, 256);
    const g = c.getContext('2d');
    const img = g.createImageData(256, 256);
    const r = rng(41 + i);
    for (let p = 0; p < img.data.length; p += 4) {
      img.data[p] = img.data[p + 1] = img.data[p + 2] = 128 + (r() + r() - 1) * 70;
      img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    POST.grain.push(c);
  }
}

function drawPost(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.05;
  const gi = POST.grain[((Math.floor(t * 15) % 3) + 3) % 3];
  for (let x = 0; x < W; x += 256) for (let y = 0; y < H; y += 256) ctx.drawImage(gi, x, y);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, H * 0.75);
  vg.addColorStop(0, 'rgba(0,0,10,0)'); vg.addColorStop(1, 'rgba(0,0,10,0.4)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

window.reviewTimes = () => SCN.scenes.flatMap((s) => (SCENES[s.type].review ? SCENES[s.type].review(s) : [s.T.at + 1]))
  .map((t) => +Math.min(t, DURATION - 0.1).toFixed(2));
