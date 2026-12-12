// "Archive" style: historical documentary built from real archival photographs (vertical, Canvas 2D).
// Scene types: photo (Ken Burns move + grade + text overlays), card (typewritten paper, struck-through lines),
// map (hand-inked coastlines from Natural Earth on parchment, self-drawing routes, labels, markers), plus kit types.
// Everything sits under a film finish: grain, dust, scratches, flicker, gate weave, vignette.
// A film is a kit: js/ar-<kit>.js -> ARKIT.scenes (extra types) and ARKIT.shots (per-shot data, by scene "id").
'use strict';

const AR = { c: null, scenes: [], img: {}, grain: [], parch: null, land: null };
const ARKIT = { scenes: {}, shots: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
let RS = RENDER_W / W;
const INK = '#3b2a1a', PAPER = '#e9dcc0', REDINK = '#9b2a1f', CREAM = '#f3ead6';
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- film finish

function makeGrain() {
  for (let n = 0; n < 6; n++) {
    const g = document.createElement('canvas'); g.width = 360; g.height = 640; const x = g.getContext('2d'), R = rng(500 + n);
    const img = x.createImageData(360, 640);
    for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (R() - 0.5) * 120; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0); AR.grain.push(g);
  }
}
function filmFinish(c, t, o = {}) {
  const f = Math.floor(t * 24);
  c.save(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = o.grain ?? 0.28; c.imageSmoothingEnabled = true;
  c.drawImage(AR.grain[f % AR.grain.length], 0, 0, W, H); c.restore();
  const R = rng(9000 + f);
  c.save();
  for (let i = 0; i < 5; i++) if (R() < 0.5) {    // dust
    c.globalAlpha = 0.25 + R() * 0.4; c.fillStyle = R() < 0.5 ? '#000' : '#fff8e8';
    c.beginPath(); c.ellipse(R() * W, R() * H, 1 + R() * 4, 1 + R() * 3, R() * 3, 0, TAU); c.fill();
  }
  if (R() < 0.18) { const x = R() * W; c.globalAlpha = 0.12 + R() * 0.15; c.fillStyle = R() < 0.5 ? '#000' : '#fff'; c.fillRect(x, 0, 1.5, H); }   // scratch
  c.restore();
  const flick = 1 + (noise1(t * 12, 3) - 0.5) * 0.06;
  if (flick < 1) { c.fillStyle = `rgba(0,0,0,${1 - flick})`; c.fillRect(0, 0, W, H); }
  else { c.fillStyle = `rgba(255,245,225,${(flick - 1) * 0.6})`; c.fillRect(0, 0, W, H); }
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(10,6,2,${o.vig ?? 0.62})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
const weave = (t) => [noise1(t * 6, 11) * 2.2 - 1.1, noise1(t * 6, 23) * 2.2 - 1.1];

// ---------------------------------------------------------------- text

function setFont(c, size, face = 'DM Serif Display', weight = 400) { c.font = `${weight} ${size}px '${face}'`; }
function shadowText(c, s, x, y, size, o = {}) {
  setFont(c, size, o.face, o.weight); c.textAlign = o.align || 'center'; c.textBaseline = 'alphabetic'; c.letterSpacing = (o.ls || 0) + 'px';
  c.save(); c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = o.blur ?? 22; c.fillStyle = o.color || CREAM; c.globalAlpha *= o.alpha ?? 1; c.fillText(s, x, y); c.restore();
  c.letterSpacing = '0px';
}
// typed text: characters appear over [at, at + chars * cps]
function typed(c, s, x, y, t, at, o = {}) {
  if (t < at) return 0;
  const n = Math.min(s.length, Math.floor((t - at) * (o.cps || 26)));
  setFont(c, o.size || 44, o.face || 'Special Elite'); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = o.color || INK;
  c.fillText(s.slice(0, n), x, y);
  return n;
}
function fadeK(t, a, b, d = 0.4) { return clamp((t - a) / d) * (b == null ? 1 : 1 - clamp((t - b) / d)); }

// ---------------------------------------------------------------- photo scene

function cover(c, img, cx, cy, zoom, grade) {
  const s = Math.max(W / img.width, H / img.height) * zoom, w = img.width * s, h = img.height * s;
  const x = W / 2 - cx * w, y = H / 2 - cy * h;
  c.save(); c.filter = grade || 'grayscale(1) sepia(0.32) contrast(1.12) brightness(0.98)';
  c.drawImage(img, clamp(x, W - w, 0), clamp(y, H - h, 0), w, h); c.restore();
}
const GRADES = {
  bw: 'grayscale(1) contrast(1.15) brightness(0.98)', sepia: 'grayscale(1) sepia(0.45) contrast(1.1)', warm: 'grayscale(0.85) sepia(0.32) contrast(1.12)',
  tint: 'sepia(0.15) contrast(1.08) saturate(0.8)', none: 'none',
};
ARKIT.scenes.photo = {
  draw(c, sc, t, lt) {
    const img = AR.img[sc.img], kb = sc.kb || [0.5, 0.5, 1.0, 0.5, 0.5, 1.12];
    const k = ease.inOut(clamp(lt / Math.max(1, sc.T.end - sc.T.at + 0.8)));
    cover(c, img, lerp(kb[0], kb[3], k), lerp(kb[1], kb[4], k), lerp(kb[2], kb[5], k), GRADES[sc.grade || 'warm']);
    if (sc.dim) { c.fillStyle = `rgba(0,0,0,${sc.dim})`; c.fillRect(0, 0, W, H); }
    for (const o of sc.text || []) drawOverlay(c, o, t);
  },
};
// text overlays on photos: {kind: title|label|date|quote|big|credit, text, at, out, y}
function drawOverlay(c, o, t) {
  const at = typeof o.at === 'number' ? o.at : (o.T ??= cue(o.at)), out = o.out == null ? null : typeof o.out === 'number' ? o.out : (o.TO ??= cue(o.out));
  const a = fadeK(t, at, out, 0.45); if (a <= 0) return;
  c.save(); c.globalAlpha = a;
  const y = o.y ?? 1350;
  if (o.kind === 'title') {
    shadowText(c, o.text, W / 2, y, o.size || 120, { ls: 10 });
    if (o.sub) shadowText(c, o.sub, W / 2, y + 80, 36, { face: 'Special Elite', ls: 3, alpha: 0.9 });
  } else if (o.kind === 'big') {
    shadowText(c, o.text, W / 2, y, o.size || 220, { ls: 4 });
    if (o.sub) shadowText(c, o.sub, W / 2, y + 80, 44, { face: 'Special Elite', ls: 4 });
  } else if (o.kind === 'quote') {
    shadowText(c, o.text, W / 2, y, o.size || 96, { color: '#fff3d6' });
  } else if (o.kind === 'date') {
    const w = (setFont(c, 40, 'Special Elite'), c.measureText(o.text).width) + 70;
    c.fillStyle = 'rgba(233,220,192,0.94)'; c.save(); c.translate(W / 2, y); c.rotate(-0.02); c.fillRect(-w / 2, -50, w, 76);
    typed(c, o.text, -w / 2 + 35, 0, t, at, { size: 40, cps: 30 }); c.restore();
  } else if (o.kind === 'credit') {
    shadowText(c, o.text, W / 2, y, 28, { face: 'Special Elite', ls: 2, alpha: 0.85 });
  } else {  // label
    shadowText(c, o.text, W / 2, y, o.size || 64, {});
    if (o.sub) shadowText(c, o.sub, W / 2, y + 56, 32, { face: 'Special Elite', ls: 2, alpha: 0.85 });
  }
  c.restore();
}

// ---------------------------------------------------------------- card scene (typewritten paper)

ARKIT.scenes.card = {
  draw(c, sc, t) {
    c.drawImage(AR.parch, 0, 0, W, H);
    const lines = sc.lines || [];
    let y = sc.y0 ?? 760;
    lines.forEach((ln) => {
      const at = ln.T ??= cue(ln.at);
      const n = typed(c, ln.text, ln.x ?? 120, y, t, at, { size: ln.size || 54, color: ln.red ? REDINK : INK, cps: ln.cps || 24 });
      if (ln.strike && t >= (ln.ST ??= cue(ln.strike))) {
        setFont(c, ln.size || 54, 'Special Elite'); const w = c.measureText(ln.text).width, k = clamp((t - ln.ST) / 0.35);
        c.strokeStyle = REDINK; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo((ln.x ?? 120) - 10, y - 18); c.lineTo((ln.x ?? 120) - 10 + (w + 20) * k, y - 22 + Math.sin(k * 6) * 3); c.stroke();
      }
      y += ln.gap ?? 110;
    });
    if (sc.stamp && t >= (sc.stampT ??= cue(sc.stamp.at))) {
      const k = clamp((t - sc.stampT) / 0.18);
      c.save(); c.translate(W / 2, sc.stamp.y ?? 1350); c.rotate(-0.12); c.scale(lerp(1.6, 1, k), lerp(1.6, 1, k)); c.globalAlpha = k * 0.88;
      setFont(c, sc.stamp.size || 80, 'Special Elite'); const w = c.measureText(sc.stamp.text).width + 60;
      c.strokeStyle = REDINK; c.lineWidth = 8; c.strokeRect(-w / 2, -70, w, 110); c.fillStyle = REDINK; c.textAlign = 'center'; c.fillText(sc.stamp.text, 0, 12); c.restore();
    }
  },
};

// ---------------------------------------------------------------- parchment + ink map

function makeParchment() {
  const p = document.createElement('canvas'); p.width = W; p.height = H; const x = p.getContext('2d');
  const g = x.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, H * 0.75); g.addColorStop(0, '#efe3c6'); g.addColorStop(1, '#cdb88f');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const R = rng(31);
  for (let i = 0; i < 70; i++) { const rg = x.createRadialGradient(0, 0, 0, 0, 0, 1); const cx = R() * W, cy = R() * H, r = 40 + R() * 220;
    x.save(); x.translate(cx, cy); x.scale(r, r * (0.6 + R() * 0.8)); rg.addColorStop(0, `rgba(120,85,40,${0.02 + R() * 0.05})`); rg.addColorStop(1, 'rgba(120,85,40,0)'); x.fillStyle = rg; x.fillRect(-1, -1, 2, 2); x.restore(); }
  const img = x.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8; }
  x.putImageData(img, 0, 0);
  AR.parch = p;
}
function decodeTopo(topo) {
  const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = (idx) => { const out = []; idx.forEach((i, k) => { const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); out.push(...(k ? a.slice(1) : a)); }); return out; };
  const polys = [];
  for (const g of topo.objects.countries.geometries) {
    if (g.type === 'Polygon') polys.push(g.arcs.map(ring));
    else if (g.type === 'MultiPolygon') g.arcs.forEach((p) => polys.push(p.map(ring)));
  }
  return polys;
}
// orthographic projection around view {lon, lat, scale (px per radian), cx, cy}
function proj(v, lon, lat) {
  const l = (lon - v.lon) * D2R, p = lat * D2R, p0 = v.lat * D2R;
  const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
  const x = Math.cos(p) * Math.sin(l), y = Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l);
  return [(v.cx ?? W / 2) + x * v.scale, (v.cy ?? H * 0.45) - y * v.scale, cosc > 0];
}
function viewAt(keys, t) {
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : ease.inOut(clamp((t - a.t) / (b.t - a.t)));
  return { lon: lerp(a.lon, b.lon, k), lat: lerp(a.lat, b.lat, k), scale: Math.exp(lerp(Math.log(a.scale), Math.log(b.scale), k)) };
}
function drawMap(c, v, t, o = {}) {
  c.drawImage(AR.parch, 0, 0, W, H);
  // graticule
  c.strokeStyle = 'rgba(80,55,30,0.18)'; c.lineWidth = 1.5;
  for (let lat = -90; lat <= -40; lat += 10) { c.beginPath(); let pen = false; for (let lon = -180; lon <= 180; lon += 3) { const [x, y, ok] = proj(v, lon, lat); if (ok) { pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } else pen = false; } c.stroke(); }
  for (let lon = -180; lon < 180; lon += 20) { c.beginPath(); let pen = false; for (let lat = -90; lat <= -40; lat += 2) { const [x, y, ok] = proj(v, lon, lat); if (ok) { pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; } else pen = false; } c.stroke(); }
  // sea ice
  if (o.ice) {  // pack ice: a soft field of floes over the Weddell basin
    c.save(); c.globalAlpha = o.ice * 0.75; c.filter = 'blur(10px)'; c.fillStyle = 'rgba(248,251,255,0.7)'; c.beginPath();
    const icePts = [[-60, -75], [-59, -67], [-53, -62.5], [-42, -61.5], [-28, -63], [-16, -69], [-20, -75.5], [-40, -78]];
    icePts.forEach(([lo, la], i) => { const [x, y] = proj(v, lo, la); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill(); c.filter = 'none';
    const R = rng(7); c.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 160; i++) { const lo = -58 + R() * 40, la = -77 + R() * 14, [x, y, ok] = proj(v, lo, la); if (ok) { c.beginPath(); c.ellipse(x, y, 6 + R() * 16, 4 + R() * 9, R() * 3, 0, TAU); c.fill(); } }
    c.restore(); }
  // land
  for (const poly of AR.land) {
    c.beginPath(); let any = false;
    for (const ring of poly) {
      let pen = false;
      for (const [lon, lat] of ring) { if (lat > -40) { pen = false; continue; } const [x, y, ok] = proj(v, lon, lat); if (!ok) { pen = false; continue; } pen ? c.lineTo(x, y) : c.moveTo(x, y); pen = true; any = true; }
    }
    if (!any) continue;
    c.fillStyle = 'rgba(150,115,70,0.22)'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
  }
}
function route(c, v, pts, k, o = {}) {
  if (k <= 0) return null;
  const P = pts.map(([lo, la]) => proj(v, lo, la));
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const tot = L[L.length - 1] * k;
  c.save(); c.strokeStyle = o.color || REDINK; c.lineWidth = o.w || 5; c.lineCap = 'round'; c.setLineDash(o.dash || [14, 12]);
  c.beginPath(); c.moveTo(P[0][0], P[0][1]); let tip = P[0];
  for (let i = 1; i < P.length; i++) {
    if (L[i] <= tot) { c.lineTo(P[i][0], P[i][1]); tip = P[i]; }
    else { const f = (tot - L[i - 1]) / (L[i] - L[i - 1]); tip = [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]; c.lineTo(tip[0], tip[1]); break; }
  }
  c.stroke(); c.restore();
  return tip;
}
function mapLabel(c, v, s, lon, lat, a, o = {}) {
  if (a <= 0) return; const [x, y] = proj(v, lon, lat);
  c.save(); c.globalAlpha = a; setFont(c, o.size || 40, o.face || 'DM Serif Display'); c.fillStyle = o.color || INK; c.textAlign = o.align || 'left';
  if (o.dot !== false) { c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); }
  c.fillText(s, x + (o.dx ?? 16), y + (o.dy ?? -14)); c.restore();
}
function shipIcon(c, x, y, s = 1, col = INK) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-22, 4); c.lineTo(22, 4); c.lineTo(16, 14); c.lineTo(-16, 14); c.closePath(); c.fill();
  [-10, 2, 13].forEach((mx, i) => { c.beginPath(); c.moveTo(mx, 4); c.lineTo(mx, -26 + i * 4); c.stroke(); c.beginPath(); c.moveTo(mx, -22 + i * 4); c.lineTo(mx + 9, -14 + i * 4); c.lineTo(mx, -6 + i * 3); c.closePath(); c.fill(); });
  c.restore();
}
ARKIT.scenes.map = {
  draw(c, sc, t) {
    const S = ARKIT.shots[sc.id]; if (!S.prepped) { prepShot(S); S.prepped = true; }
    const v = { ...viewAt(S.view, t), cy: S.cy ?? H * 0.45 };
    drawMap(c, v, t, { ice: S.ice ? fadeK(t, S.ice.T, S.ice.TO, 1.2) * (S.ice.max ?? 1) : 0 });
    for (const r of S.routes || []) {
      const k = r.T1 != null ? clamp((t - r.T0) / (r.T1 - r.T0)) : t >= r.T0 ? 1 : 0;
      const tip = route(c, v, r.pts, k, r);
      if (tip && r.ship && k > 0 && (k < 1 || r.keepShip)) shipIcon(c, tip[0], tip[1], r.shipScale || 1.2, r.color || REDINK);
      if (r.label && k >= 1) { const m = r.pts[Math.floor(r.pts.length / 2)]; mapLabel(c, v, r.label, m[0], m[1], fadeK(t, r.T1, null, 0.4), { dot: false, color: r.color || REDINK, size: r.labelSize || 44, face: 'Special Elite', dx: r.ldx ?? 20, dy: r.ldy ?? -10 }); }
    }
    for (const l of S.labels || []) mapLabel(c, v, l.text, l.lon, l.lat, fadeK(t, l.T, l.TO, 0.4), l);
    for (const m of S.marks || []) {
      const a = fadeK(t, m.T, m.TO, 0.3); if (a <= 0) continue; const [x, y] = proj(v, m.lon, m.lat);
      c.save(); c.globalAlpha = a; c.strokeStyle = REDINK; c.lineWidth = 7; c.lineCap = 'round';
      if (m.kind === 'x') { c.beginPath(); c.moveTo(x - 22, y - 22); c.lineTo(x + 22, y + 22); c.moveTo(x + 22, y - 22); c.lineTo(x - 22, y + 22); c.stroke(); }
      else if (m.kind === 'ring') { const r = 30 + 10 * Math.sin(t * 4); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
      else if (m.kind === 'q') { setFont(c, 120, 'DM Serif Display'); c.fillStyle = REDINK; c.textAlign = 'center'; c.fillText('?', x, y + 40); }
      else if (m.kind === 'sun') { c.fillStyle = '#c98a1f'; c.beginPath(); c.arc(x, y, 18, 0, TAU); c.fill(); for (let i = 0; i < 8; i++) { const a2 = i / 8 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a2) * 26, y + Math.sin(a2) * 26); c.lineTo(x + Math.cos(a2) * 40, y + Math.sin(a2) * 40); c.strokeStyle = '#c98a1f'; c.lineWidth = 4; c.stroke(); } }
      c.restore();
    }
    if (S.note) for (const n of S.note) { const a = fadeK(t, n.T, n.TO, 0.4); if (a > 0) { c.save(); c.globalAlpha = a; typed(c, n.text, n.x ?? 90, n.y ?? 1380, t, n.T, { size: n.size || 46, color: n.red ? REDINK : INK, cps: 30 }); c.restore(); } }
    if (S.draw) S.draw(c, v, t);
  },
};
function prepShot(S) {
  S.view.forEach((k) => { if (typeof k.t !== 'number') k.t = cue(k.t); });
  if (S.ice) { S.ice.T = cue(S.ice.at); S.ice.TO = S.ice.out ? cue(S.ice.out) : null; }
  for (const r of S.routes || []) { r.T0 = cue(r.draw[0]); r.T1 = r.draw[1] != null ? cue(r.draw[1]) : null; }
  for (const l of [...(S.labels || []), ...(S.marks || []), ...(S.note || [])]) { l.T = cue(l.at); l.TO = l.out ? cue(l.out) : null; }
}

// ---------------------------------------------------------------- captions (documentary subtitles)

function drawCaption(c, t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch || SPEC.captions === false) return;
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, ''));
  const s = toks.join(' '), size = 50, y = SPEC.captionY || 1660;
  setFont(c, size, 'Inter', 600); const w = c.measureText(s).width, k = Math.min(1, 940 / w);
  c.save(); c.translate(W / 2, y); c.scale(k, k); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,0.75)'; c.strokeText(s, 0, 0); c.fillStyle = '#fbf3df'; c.fillText(s, 0, 0); c.restore();
}

// ---------------------------------------------------------------- frame

function drawSceneAt(c, sc, t) {
  const def = ARKIT.scenes[sc.type]; const [wx, wy] = weave(t);
  c.save(); c.translate(wx, wy); def.draw(c, sc, t, t - sc.T.at); c.restore();
}
function renderFrame(t) {
  const c = AR.c;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0b0907'; c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.setTransform(RS, 0, 0, RS, 0, 0);
  const i = AR.scenes.findIndex((s, k) => t >= s.T.at && (k === AR.scenes.length - 1 || t < AR.scenes[k + 1].T.at));
  const sc = AR.scenes[Math.max(0, i)], prev = AR.scenes[i - 1];
  const xf = sc.xf ?? 0.6, k = prev && sc.cut !== true ? clamp((t - sc.T.at) / xf) : 1;
  if (k < 1) drawSceneAt(c, prev, t);
  c.save(); c.globalAlpha = k; drawSceneAt(c, sc, t); c.restore();
  filmFinish(c, t, { vig: sc.type === 'photo' ? 0.62 : 0.45 });
  if (ARKIT.over) ARKIT.over(c, t);
  drawCaption(c, t);
  const fi = 1 - clamp(t / 0.6), fo = clamp((t - (DURATION - 1.4)) / 1.2);
  if (fi > 0 || fo > 0) { c.fillStyle = `rgba(0,0,0,${Math.max(fi, fo)})`; c.fillRect(0, 0, W, H); }
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  AR.scenes = sceneList(spec.scenes);
  for (const sc of AR.scenes) {
    const def = ARKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown archive scene type "${sc.type}"`);
    for (const o of sc.text || []) { o.T = cue(o.at); if (o.out != null) o.TO = cue(o.out); }
    for (const ln of sc.lines || []) { ln.T = cue(ln.at); if (ln.strike) ln.ST = cue(ln.strike); }
    if (sc.stamp) sc.stampT = cue(sc.stamp.at);
    if (sc.type === 'map' && ARKIT.shots[sc.id]) { prepShot(ARKIT.shots[sc.id]); ARKIT.shots[sc.id].prepped = true; }
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, sc.xf ?? 0.6);
    if (sc.sfx) for (const [kind, at, gain, dur] of sc.sfx) sfx(kind, cue(at), { gain, ...(dur ? { dur } : {}) });
  }
  SCN.chunks = captionChunks(5, 30);
  SCN.start = AR.scenes[1]?.T.at ?? 0;
  if (ARKIT.sfx) ARKIT.sfx(sfx);
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => AR.scenes.map((s) => s.T.at + Math.min(1.6, (s.T.end - s.T.at) * 0.6));

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  RS = RENDER_W / W;
  AR.c = canvas.getContext('2d');
  makeGrain(); makeParchment();
  const [spec, words, topo] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json()),
    fetch('assets/geo/countries-50m.json').then((r) => r.json())]);
  AR.land = decodeTopo(topo).filter((poly) => poly[0].some(([, lat]) => lat < -45));
  const imgs = [...new Set(spec.scenes.filter((s) => s.img).map((s) => s.img))];
  await Promise.all(imgs.map((f) => new Promise((ok, fail) => { const im = new Image(); im.onload = () => { AR.img[f] = im; ok(); }; im.onerror = () => fail(new Error('image ' + f)); im.src = 'short/' + f; })));
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/ar-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  await Promise.all(["40px 'DM Serif Display'", "40px 'Special Elite'", "600 40px 'Inter'"].map((f) => document.fonts.load(f, 'AaBb09')));
  initShort(spec, words);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
