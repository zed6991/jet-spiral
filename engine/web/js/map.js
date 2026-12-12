// Map style: 16:9 cinematic documentary over a dark world map (Natural Earth 1:50m, Mercator).
// The camera flies between places or follows a route as it draws itself; markers, cards, counters,
// a running date and title cards are screen-space overlays. Longitudes may run past +/-180
// (e.g. -236 for the Philippines after crossing the Pacific westward): the map repeats every 360 degrees.
// Spec: short.json { style: "map", width: 1920, camera: [key], routes: [route], markers, regions, cards,
//   counters, dates, titles, captions?: true, tail?: 4 }  (see engine/README.md "Map style")
'use strict';

const MAP = {
  ocean: '#0b1a24', oceanEdge: '#03080c', land: '#223241', coast: 'rgba(125, 190, 215, 0.55)',
  coastGlow: 'rgba(110, 190, 220, 0.12)', grid: 'rgba(120, 175, 205, 0.07)', gold: '#f3c86b',
  goldGlow: 'rgba(255, 190, 90, 0.22)', red: '#ff6a5a', white: '#f4f1ea', dim: 'rgba(244, 241, 234, 0.72)',
};
const K = 20;  // world px per degree of longitude
const SCN = { routes: {}, lanes: [], places: [], measures: [], vessels: [], bars: [], markers: [], regions: [], cards: [], counters: [], dates: [], titles: [], keys: [],
  cam: [], chunks: [], start: 0, finaleAt: 0 };
const GEO = { countries: [], landPat: null };

// ---------- geography ----------

const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (clamp(lat, -85, 85) * Math.PI) / 360)) * (180 / Math.PI);
const proj = (lon, lat) => [lon * K, -mercY(lat) * K];
const spanZ = (span) => W / (span * K);

function decodeTopo(topo) {
  const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = (idx) => {
    const out = [];
    idx.forEach((i, k) => { const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); out.push(...(k ? a.slice(1) : a)); });
    for (let i = 1; i < out.length; i++) { // unwrap across the antimeridian so rings never streak across the map
      const d = out[i][0] - out[i - 1][0];
      if (Math.abs(d) > 180) out[i] = [out[i][0] - Math.sign(d) * 360, out[i][1]];
    }
    return out;
  };
  return topo.objects.countries.geometries.map((g) => ({
    name: g.properties?.name,
    polys: g.type === 'Polygon' ? [g.arcs.map(ring)] : g.type === 'MultiPolygon' ? g.arcs.map((p) => p.map(ring)) : [],
  }));
}

async function buildSet(file, keep) {
  const topo = await (await fetch(file)).json();
  const out = [];
  for (const c of decodeTopo(topo)) {
    if (c.name === 'Antarctica' || !c.polys.length) continue;
    const path = new Path2D();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const poly of c.polys) for (const ring of poly) {
      ring.forEach(([lon, lat], i) => {
        const [x, y] = proj(lon, lat);
        if (i) path.lineTo(x, y); else path.moveTo(x, y);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      });
      path.closePath();
    }
    const box = [x0, y0, x1, y1];
    if (!keep || keep(box)) out.push({ name: c.name, path, box });
  }
  return out;
}

// Three levels of detail: 1:110m for wide shots (fast), 1:50m by default, and 1:10m close-ups for countries touching
// short.json "detail" boxes [[lon0, lat0, lon1, lat1], ...] (10m everywhere would be too heavy per render worker).
window.loadStyleAssets = async () => {
  const spec = await (await fetch('short/short.json')).json();
  const boxes = (spec.detail || []).map(([lo0, la0, lo1, la1]) => { const [x0, y1] = proj(lo0, la0), [x1, y0] = proj(lo1, la1); return [x0, y0, x1, y1]; });
  const hit = (b) => boxes.some((d) => b[2] > d[0] && b[0] < d[2] && b[3] > d[1] && b[1] < d[3]);
  GEO.lo = await buildSet('assets/geo/countries-110m.json');
  GEO.countries = await buildSet('assets/geo/countries-50m.json');
  GEO.hi = GEO.countries;
  if (boxes.length) {
    const hi = await buildSet('assets/geo/countries-10m.json', hit), names = new Set(hi.map((c) => c.name));
    GEO.hi = GEO.countries.filter((c) => !names.has(c.name)).concat(hi);
  }
  GEO.landPat = makeCanvas(4, 4).getContext('2d').createPattern(tintedPaper(MAP.land, { fibers: 0.3, lift: 0.35, crumple: 0.25 }), 'repeat');
};

// ---------- small helpers ----------

function pathLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }

function upTo(pts, cum, L) { // polyline cut at length L (cum = cumulative lengths)
  if (L <= 0) return [pts[0]];
  let i = 1;
  while (i < pts.length && cum[i] < L) i++;
  if (i >= pts.length) return pts;
  const f = (L - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return [...pts.slice(0, i), [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]];
}

function catmull(p0, p1, p2, p3, n = 12) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = k / n, t2 = t * t, t3 = t2 * t;
    out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
  }
  return out;
}

function font(size, face, weight = 400) { return `${weight} ${size}px '${face}'`; }

function label(ctx, str, x, y, o = {}) {
  ctx.font = font(o.size || 40, o.face || 'Bebas Neue', o.weight || 400);
  ctx.letterSpacing = o.spacing || '0px';
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.baseline || 'alphabetic';
  ctx.fillStyle = o.color || MAP.white;
  ctx.globalAlpha = o.alpha ?? 1;
  if (o.shadow) { ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(3, 8, 12, 0.75)'; ctx.strokeText(str, x, y); }
  ctx.fillText(str, x, y);
  ctx.globalAlpha = 1; ctx.letterSpacing = '0px';
}

const fmt = (n) => Math.round(n).toLocaleString('en-US');
const fadeWin = (t, a, b, fin = 0.5, fout = 0.5) => Math.min(prog(t, a, a + fin), b === null ? 1 : 1 - prog(t, b - fout, b));

// ---------- setup ----------

function initShort(spec, words) {
  SPEC = spec;
  WORDS = words;
  WORD_KEYS = words.map((w) => normTok(w.w));
  END_HIT = spec.endHit ? cue(spec.endHit) : words[words.length - 1].e + 0.3;
  DURATION = +(END_HIT + (spec.tail ?? 4)).toFixed(3);
  const opt = (c) => (c === undefined || c === null ? null : cue(c));

  for (const r of spec.routes || []) SCN.routes[r.id] = buildRoute(r);
  SCN.markers = (spec.markers || []).map((m) => ({ ...m, T: { at: cue(m.at), until: opt(m.until) }, xy: proj(m.lon, m.lat) }));
  SCN.regions = (spec.regions || []).map((r) => ({ ...r, T: { at: cue(r.at), until: opt(r.until) }, set: new Set(r.countries) }));
  SCN.cards = (spec.cards || []).map((c) => ({ ...c, T: { at: cue(c.at), until: opt(c.until) } }));
  SCN.counters = (spec.counters || []).map((c) => ({ ...c, T: { at: cue(c.at), until: opt(c.until) },
    items: c.items.map((it) => ({ ...it, T: { at: cue(it.at ?? c.at) } })) }));
  SCN.dates = (spec.dates || []).map((d) => ({ ...d, T: { at: cue(d.at) } }));
  SCN.titles = (spec.titles || []).map((ti) => ({ ...ti, T: { at: cue(ti.at), until: opt(ti.until) } }));
  SCN.lanes = (spec.lanes || []).map(buildLane);
  SCN.places = (spec.places || []).map((pl) => ({ ...pl, T: { at: cue(pl.at), until: opt(pl.until) }, xy: proj(pl.lon, pl.lat) }));
  SCN.measures = (spec.measures || []).map((m) => ({ ...m, T: { at: cue(m.at), until: opt(m.until) }, A: proj(...m.a), B: proj(...m.b) }));
  SCN.vessels = (spec.vessels || []).map((v) => ({ ...v, T: { at: cue(v.at), until: opt(v.until), turn: opt(v.turn?.at) }, xy: proj(v.lon, v.lat) }));
  SCN.bars = (spec.bars || []).map((b) => ({ ...b, T: { at: cue(b.at), until: opt(b.until) },
    rows: b.rows.map((r, i) => ({ ...r, T: { at: r.at ? cue(r.at) : cue(b.at) + 0.35 + i * 0.25 } })) }));
  SCN.keys = spec.camera.map((k) => ({ ...k, T: { at: k.at === 'start' ? 0 : cue(k.at) }, dur: k.dur ?? 1.6 }));
  SCN.start = 0;
  SCN.finaleAt = END_HIT;

  SCN.markers.forEach((m) => (m.color === 'red' && m.label ? sfx('boom', m.T.at, { gain: -22 }) : sfx('pin', m.T.at, { gain: m.label ? -20 : -26 })));
  SCN.cards.forEach((c) => sfx('whoosh', c.T.at, { gain: -27 }));
  SCN.counters.forEach((c) => c.items.forEach((it) => sfx('type', it.T.at, { dur: 0.6, gain: -29 })));
  SCN.dates.slice(1).forEach((d) => d.text && sfx('type', d.T.at, { dur: 0.35, gain: -28 }));
  SCN.titles.forEach((ti) => sfx('boom', ti.T.at, { gain: -19 }));
  SCN.keys.slice(1).forEach((k) => sfx('whoosh', k.T.at, { dur: 0.8, gain: -23 }));
  SCN.measures.forEach((m) => sfx('zip', m.T.at, { dur: 0.5, gain: -24 }));
  SCN.bars.forEach((b) => { sfx('whoosh', b.T.at, { gain: -26 }); b.rows.forEach((r) => sfx('marker', r.T.at, { dur: 0.6, gain: -27 })); });
  new Set(SCN.lanes.filter((l) => l.T.block !== null).map((l) => l.T.block)).forEach((tb) => sfx('boom', tb, { gain: -21 }));  // one hit per blockade, not per lane
  SCN.cam = [[0, camAt(0)]];
  SCN.keys.slice(1).forEach((k) => SCN.cam.push([k.T.at, camAt(k.T.at), ease.lin], [k.T.at + k.dur, camAt(k.T.at + k.dur), ease.inOut]));
  SCN.chunks = spec.captions === false ? [] : subtitleChunks();
  EVENTS.sort((a, b) => a.t - b.t);
}

// route: pts [[lon, lat, cue?], ...]; the head reaches each cued point on its cue, uncued points by distance
function buildRoute(r) {
  const P = r.pts.map(([lon, lat]) => proj(lon, lat));
  const pts = [], at = [];
  for (let i = 0; i < P.length - 1; i++) {
    at.push(pts.length);
    pts.push(...catmull(P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]));
  }
  at.push(pts.length);
  pts.push(P[P.length - 1]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const lens = at.map((i) => cum[i]);
  const times = r.pts.map((p) => (p[2] !== undefined ? cue(p[2]) : null));
  if (times[0] === null || times[times.length - 1] === null) throw new Error(`route ${r.id}: first and last points need cues`);
  for (let i = 1; i < times.length; i++) {
    if (times[i] !== null) continue;
    let j = i; while (times[j] === null) j++;
    const a = i - 1;
    times[i] = lerp(times[a], times[j], (lens[i] - lens[a]) / (lens[j] - lens[a]));
  }
  return { ...r, pts, cum, lens, times };
}

function routeLen(r, t) {
  const { times, lens } = r;
  if (t <= times[0]) return 0;
  for (let i = 1; i < times.length; i++) if (t <= times[i]) return lerp(lens[i - 1], lens[i], inv(times[i - 1], times[i], t));
  return lens[lens.length - 1];
}

function routeHead(r, t) { const p = upTo(r.pts, r.cum, routeLen(r, t)); return p[p.length - 1]; }

// ---------- camera ----------
// keys: { at, lon, lat, span } or { at, follow: routeId, span }; each flies from wherever the camera is over `dur` s

function keyTarget(k, t) {
  const z = spanZ(k.span || 60);
  if (k.follow) { // smoothed follow: average the head over +/-0.6s so waypoint speed changes don't jerk the camera
    const r = SCN.routes[k.follow];
    let x = 0, y = 0;
    for (let i = -3; i <= 3; i++) { const [hx, hy] = routeHead(r, t + i * 0.2); x += hx; y += hy; }
    return { x: x / 7 + (k.dx || 0) / z, y: y / 7 + (k.dy || 0) / z, z };
  }
  const [x, y] = proj(k.lon, k.lat);
  return { x, y, z };
}

const CAM_START = new Map();
function camAt(t) {
  let i = SCN.keys.length - 1;
  while (i > 0 && t < SCN.keys[i].T.at) i--;
  const k = SCN.keys[i];
  const to = keyTarget(k, t);
  if (t >= k.T.at + k.dur || i === 0) {  // holds creep in slowly so long shots never sit dead still
    const held = Math.max(0, t - (i === 0 ? 0 : k.T.at + k.dur));
    return { ...to, z: to.z * (1 + 0.05 * (1 - Math.exp(-held / 12))) };
  }
  if (!CAM_START.has(i)) CAM_START.set(i, camAt(k.T.at - 1e-4));  // includes the previous hold's creep, so moves start seamlessly
  const from = CAM_START.get(i);
  const u = inv(k.T.at, k.T.at + k.dur, t), p = ease.inOut(u);
  let lz = lerp(Math.log(from.z), Math.log(to.z), p);
  // big zoom-ins travel first then dive; big zoom-outs pull back first then travel (never zoomed-in over empty sea)
  const zr = Math.log(to.z / from.z), pp = zr > 1 ? 1 - (1 - p) ** 4 : zr < -1 ? p ** 4 : p;
  const far = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.z, to.z) / W;  // screen widths apart
  if (far > 0.6) lz -= Math.log(1 + (far - 0.6) * 0.6) * Math.sin(Math.PI * u);      // pull back on long flights
  const q = clamp(pp);
  return { x: lerp(from.x, to.x, q), y: lerp(from.y, to.y, q), z: Math.exp(lz) };
}

// ---------- drawing ----------

function drawMap(ctx, cam, t) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * 0.7);
  g.addColorStop(0, MAP.ocean); g.addColorStop(1, MAP.oceanEdge);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const vx0 = cam.x - W / 2 / cam.z, vx1 = cam.x + W / 2 / cam.z, vy0 = cam.y - H / 2 / cam.z, vy1 = cam.y + H / 2 / cam.z;
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
  const px = 1 / cam.z;

  // graticule every 15 degrees
  ctx.strokeStyle = MAP.grid; ctx.lineWidth = px * 1.2; ctx.beginPath();
  for (let lon = Math.floor(vx0 / K / 15) * 15; lon * K < vx1; lon += 15) { ctx.moveTo(lon * K, vy0); ctx.lineTo(lon * K, vy1); }
  for (let lat = -75; lat <= 75; lat += 15) { const y = proj(0, lat)[1]; if (y > vy0 && y < vy1) { ctx.moveTo(vx0, y); ctx.lineTo(vx1, y); } }
  ctx.stroke();

  // land, repeated every 360 degrees
  const offs = [];
  for (let o = Math.floor((vx0 / K - 200) / 360) * 360; o * K < vx1 + 200 * K; o += 360) offs.push(o * K);
  GEO.landPat.setTransform(new DOMMatrix().scale(px * 0.8));
  const vis = [];
  const span = W / (cam.z * K), set = span > 90 ? GEO.lo : span < 16 ? GEO.hi : GEO.countries;
  for (const off of offs) for (const c of set) {
    const b = c.box;
    if (b[2] + off > vx0 && b[0] + off < vx1 && b[3] > vy0 && b[1] < vy1) vis.push([c, off]);
  }
  const passes = [['fill'], ['stroke', MAP.coastGlow, 5], ['stroke', MAP.coast, 1.2]];
  for (const [kind, col, w] of passes) {
    for (const [c, off] of vis) {
      ctx.save(); ctx.translate(off, 0);
      if (kind === 'fill') { ctx.fillStyle = GEO.landPat; ctx.fill(c.path); } else { ctx.strokeStyle = col; ctx.lineWidth = w * px; ctx.stroke(c.path); }
      ctx.restore();
    }
  }
  // lakes / water bodies the country outlines don't carve out: short.json "waters" [{ pts: [[lon, lat]...] }]
  for (const wb of SPEC.waters || []) {
    if (!wb.path) {  // smoothed closed outline
      const P = wb.pts.map(([lo, la]) => proj(lo, la)), n = P.length, at = (i) => P[(i + n) % n];
      wb.path = new Path2D();
      for (let i = 0; i < n; i++) catmull(at(i - 1), at(i), at(i + 1), at(i + 2), 10).forEach(([x, y], k) => (i || k ? wb.path.lineTo(x, y) : wb.path.moveTo(x, y)));
      wb.path.closePath();
    }
    ctx.fillStyle = MAP.ocean; ctx.fill(wb.path);
    ctx.strokeStyle = MAP.coast; ctx.lineWidth = 1.2 * px; ctx.stroke(wb.path);
  }
  // highlighted regions
  for (const r of SCN.regions) {
    const f = fadeWin(t, r.T.at, r.T.until, 0.7, 0.7);
    if (f <= 0) continue;
    const col = r.color === 'red' ? '255, 106, 90' : '243, 200, 107';
    for (const [c, off] of vis) {
      if (!r.set.has(c.name)) continue;
      ctx.save(); ctx.translate(off, 0);
      ctx.fillStyle = `rgba(${col}, ${0.3 * f})`; ctx.fill(c.path);
      ctx.strokeStyle = `rgba(${col}, ${0.9 * f})`; ctx.lineWidth = 2 * px; ctx.stroke(c.path);
      ctx.restore();
    }
  }
  // routes
  for (const r of Object.values(SCN.routes)) {
    const L = routeLen(r, t);
    if (L <= 0) continue;
    const pts = upTo(r.pts, r.cum, L);
    const dashed = r.style === 'dash';
    const fade = r.until ? 1 - prog(t, cue(r.until), cue(r.until) + 0.8) : 1;
    if (fade <= 0) continue;
    ctx.globalAlpha = fade;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (dashed) {
      ctx.setLineDash([14 * px, 12 * px]); ctx.strokeStyle = 'rgba(244, 241, 234, 0.7)'; ctx.lineWidth = 2.5 * px; ctx.stroke(); ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = MAP.goldGlow; ctx.lineWidth = 12 * px; ctx.stroke();
      ctx.strokeStyle = MAP.gold; ctx.lineWidth = 3.5 * px; ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

const toScreen = (cam, [x, y]) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];

function drawRouteHeads(ctx, cam, t) {
  for (const r of Object.values(SCN.routes)) {
    if (r.style === 'dash' || t < r.times[0] || t > r.times[r.times.length - 1] + 1.5) continue;
    const [x, y] = toScreen(cam, routeHead(r, t));
    const pulse = (t * 1.2) % 1;
    ctx.beginPath(); ctx.arc(x, y, 10 + pulse * 30, 0, TAU); ctx.strokeStyle = `rgba(243, 200, 107, ${0.6 * (1 - pulse)})`; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fillStyle = '#fff6dc'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fillStyle = 'rgba(255, 210, 120, 0.25)'; ctx.fill();
  }
}

function drawMarkers(ctx, cam, t) {
  for (const m of SCN.markers) {
    const f = fadeWin(t, m.T.at, m.T.until, 0.3, 0.6);
    if (f <= 0) continue;
    const [x, y] = toScreen(cam, m.xy);
    if (x < -200 || x > W + 200 || y < -200 || y > H + 200) continue;
    const col = m.color === 'red' ? MAP.red : MAP.gold;
    const age = t - m.T.at;
    ctx.globalAlpha = f;
    if (age < 1.2) { ctx.beginPath(); ctx.arc(x, y, 8 + age * 60, 0, TAU); ctx.strokeStyle = col; ctx.lineWidth = 3 * (1 - age / 1.2); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x, y, 8 * pop(t, m.T.at, 0.3), 0, TAU); ctx.fillStyle = col; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    if (!m.label) { ctx.globalAlpha = 1; continue; }  // dot-only marker
    // leader line + label
    const side = m.side === 'left' ? -1 : 1, up = m.below ? 1 : -1;
    const lx = x + side * 70, ly = y + up * 70, grow = prog(t, m.T.at + 0.1, m.T.at + 0.45, ease.out);
    ctx.beginPath(); ctx.moveTo(x + side * 10, y + up * 10); ctx.lineTo(lerp(x, lx, grow), lerp(y, ly, grow));
    ctx.lineTo(lerp(x, lx, grow) + side * 30 * grow, lerp(y, ly, grow)); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    const tf = prog(t, m.T.at + 0.35, m.T.at + 0.7);
    const tx = lx + side * 42, align = side > 0 ? 'left' : 'right';
    label(ctx, m.label, tx, ly + 14, { size: 50, spacing: '3px', align, color: m.color === 'red' ? '#ff8a7c' : MAP.white, alpha: f * tf, shadow: true });
    if (m.sub) label(ctx, m.sub, tx, ly + 56, { size: 32, face: 'DM Serif Display', align, color: MAP.dim, alpha: f * tf, shadow: true });
    ctx.globalAlpha = 1;
  }
}

// ---------- shipping lanes: animated traffic ----------
// lane: { pts: [[lon, lat]...], at, until?, ships: 24, period: 22 (s per full run), color: 'gold'|'white'|'red', size?,
//   seed?, line?: true, canal?: px width drawn as water, thin?: { at, keep: 0.1 } (traffic collapses to a trickle),
//   block?: { at, f: 0-1, gap?: 0.018, until? } (ships queue behind f; released one by one at `until`) }
function buildLane(l, i) {
  const P = l.pts.map(([lon, lat]) => proj(lon, lat)), pts = [];
  for (let k = 0; k < P.length - 1; k++) pts.push(...catmull(P[Math.max(0, k - 1)], P[k], P[k + 1], P[Math.min(P.length - 1, k + 2)], 16));
  pts.push(P[P.length - 1]);
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const opt = (c) => (c === undefined || c === null ? null : cue(c));
  if (l.block && l.block.pt !== undefined) l = { ...l, block: { ...l.block, f: cum[Math.min(pts.length - 1, l.block.pt * 16)] / cum[cum.length - 1] } };  // block at waypoint #pt
  return { ships: 24, period: 22, color: 'gold', line: true, ...l, pts, cum, total: cum[cum.length - 1], seed: l.seed ?? i * 17 + 3,
    T: { at: cue(l.at), until: opt(l.until), thin: opt(l.thin?.at), block: opt(l.block?.at), release: opt(l.block?.until) } };
}

function laneAt(l, f) { // world point + heading at fraction f along the lane
  const L = clamp(f) * l.total, c = l.cum;
  let lo = 0, hi = c.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] < L) lo = m; else hi = m; }
  const a = l.pts[lo], b = l.pts[hi], u = (L - c[lo]) / (c[hi] - c[lo] || 1);
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])];
}

function laneShips(l, t) { // [{ f, i, alpha, stopped }]
  const n = l.ships, out = [], t0 = l.T.at, tb = l.T.block;
  const u = (i, tt) => hash(i * 31 + l.seed) + (tt - t0) / l.period;
  if (tb === null || t < tb) {
    for (let i = 0; i < n; i++) out.push({ f: ((u(i, t) % 1) + 1) % 1, i });
  } else {
    const fb = l.block.f, gap = l.block.gap ?? 0.018, queue = [];
    for (let i = 0; i < n; i++) {
      const fr = ((u(i, tb) % 1) + 1) % 1, w = fr + (t - tb) / l.period;
      if (fr > fb) { if (w < 1) out.push({ f: w, i }); } else queue.push({ w, i });
    }
    queue.sort((a, b) => b.w - a.w);
    const tr = l.T.release;
    queue.forEach((q, k) => {
      const slot = fb - k * gap;
      let f = Math.min(q.w, slot);
      const go = tr !== null ? Math.max(0, t - tr - k * 0.12) : 0;
      f += go / l.period;
      if (f < 1) out.push({ f, i: q.i, stopped: q.w > slot && go === 0 });
    });
  }
  const th = l.T.thin;
  for (const s of out) {
    const d = hash(s.i + l.seed * 3) * 2;
    s.alpha = th !== null && hash(s.i * 7 + l.seed) > (l.thin.keep ?? 0.1) ? 1 - prog(t, th + d, th + d + 0.8) : 1;
    s.alpha *= prog(s.f, 0, 0.02) * (1 - prog(s.f, 0.98, 1));
  }
  return out;
}

function drawLanes(ctx, cam, t) {
  const px = 1 / cam.z;
  for (const l of SCN.lanes) {
    const fade = fadeWin(t, l.T.at, l.T.until, 0.8, 0.8);
    if (fade <= 0) continue;
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    ctx.beginPath(); l.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (l.canal) {
      ctx.globalAlpha = fade;
      ctx.strokeStyle = MAP.coast; ctx.lineWidth = (l.canal + 3) * px; ctx.stroke();
      ctx.strokeStyle = '#123246'; ctx.lineWidth = l.canal * px; ctx.stroke();
    } else if (l.line) {
      ctx.globalAlpha = fade * 0.5; ctx.setLineDash([3 * px, 9 * px]);
      ctx.strokeStyle = 'rgba(244, 241, 234, 0.55)'; ctx.lineWidth = 2 * px; ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    const base = l.color === 'red' ? MAP.red : l.color === 'white' ? MAP.white : MAP.gold;
    for (const s of laneShips(l, t)) {
      if (s.alpha <= 0.01) continue;
      const [wx, wy, ang] = laneAt(l, s.f);
      const [x, y] = toScreen(cam, [wx, wy]);
      if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
      const sz = l.size ?? 1;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sz, sz);
      ctx.globalAlpha = fade * s.alpha;
      ctx.fillStyle = s.stopped && l.stopRed !== false ? MAP.red : base;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(4, -3.2); ctx.lineTo(-8, -3.2); ctx.lineTo(-8, 3.2); ctx.lineTo(4, 3.2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
}

// sea / place names, world-anchored, screen-sized: { text, lon, lat, at, until?, kind?: 'land', size? }
function drawPlaces(ctx, cam, t) {
  for (const pl of SCN.places) {
    const f = fadeWin(t, pl.T.at, pl.T.until, 0.8, 0.6);
    if (f <= 0) continue;
    const [x, y] = toScreen(cam, pl.xy);
    if (x < -600 || x > W + 600 || y < -100 || y > H + 100) continue;
    const sea = pl.kind !== 'land';
    label(ctx, pl.text, x, y, { size: pl.size || (sea ? 34 : 40), face: sea ? 'DM Serif Display' : 'Bebas Neue', align: 'center', spacing: sea ? '6px' : '5px',
      color: sea ? 'rgba(170, 215, 235, 0.85)' : MAP.dim, alpha: f, shadow: true });
  }
}

// width callouts: a dimension line between two places with a label ("33 KM"): { a: [lon, lat], b, text, at, until?, side? }
function drawMeasures(ctx, cam, t) {
  for (const m of SCN.measures) {
    const f = fadeWin(t, m.T.at, m.T.until, 0.3, 0.5);
    if (f <= 0) continue;
    const a = toScreen(cam, m.A), b = toScreen(cam, m.B), g = ease.inOut(prog(t, m.T.at, m.T.at + 0.7));
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const pa = [mx + (a[0] - mx) * g, my + (a[1] - my) * g], pb = [mx + (b[0] - mx) * g, my + (b[1] - my) * g];
    ctx.save(); ctx.globalAlpha = f; ctx.strokeStyle = MAP.white; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(...pa); ctx.lineTo(...pb);
    for (const q of [pa, pb]) { ctx.moveTo(q[0] - Math.sin(ang) * 14, q[1] + Math.cos(ang) * 14); ctx.lineTo(q[0] + Math.sin(ang) * 14, q[1] - Math.cos(ang) * 14); }
    ctx.stroke(); ctx.restore();
    const side = m.side ?? 1, ox = -Math.sin(ang) * 46 * side, oy = Math.cos(ang) * 46 * side;
    label(ctx, m.text, mx + ox, my + oy + 16, { size: 54, align: 'center', spacing: '3px', alpha: f * prog(t, m.T.at + 0.4, m.T.at + 0.8), shadow: true });
  }
}

// single ships (screen-sized container-ship silhouettes), optionally turning: { lon, lat, rot, turn?: { at, rot, dur }, size, at, until?, color? }
function drawVessels(ctx, cam, t) {
  for (const v of SCN.vessels) {
    const f = fadeWin(t, v.T.at, v.T.until, 0.4, 0.6);
    if (f <= 0) continue;
    const [x, y] = toScreen(cam, v.xy);
    const r = v.T.turn === null ? v.rot : lerp(v.rot, v.turn.rot, ease.inOut(prog(t, v.T.turn, v.T.turn + (v.turn.dur ?? 1.2))));
    const L = v.size || 90, B = L * 0.16;
    ctx.save(); ctx.globalAlpha = f; ctx.translate(x, y); ctx.rotate(r * Math.PI / 180);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
    ctx.fillStyle = v.color === 'red' ? '#c9483c' : v.color === 'sand' ? '#d8b36a' : '#d9d2c3';
    ctx.beginPath(); ctx.moveTo(L / 2, 0); ctx.quadraticCurveTo(L / 2 - B * 0.6, -B / 2, L / 2 - B * 1.2, -B / 2);
    ctx.lineTo(-L / 2, -B / 2); ctx.lineTo(-L / 2, B / 2); ctx.lineTo(L / 2 - B * 1.2, B / 2); ctx.quadraticCurveTo(L / 2 - B * 0.6, B / 2, L / 2, 0); ctx.fill();
    ctx.shadowBlur = 0;
    const cols = ['#2f6f8f', '#b8584a', '#d3a24a', '#5a7f4a'];
    for (let k = 0; k < 9; k++) { ctx.fillStyle = cols[(k * 5) % 4]; ctx.fillRect(-L / 2 + L * 0.1 + k * L * 0.075, -B * 0.36, L * 0.065, B * 0.72); }
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(-L / 2 + L * 0.02, -B * 0.4, L * 0.06, B * 0.8);
    ctx.restore();
  }
}

// bar-chart card (right side): { at, until?, kicker, title, rows: [{ label, value, text?, at?, color? }], max?, y?, w? }
function drawBars(ctx, t) {
  for (const b of SCN.bars) {
    const f = fadeWin(t, b.T.at, b.T.until, 0.5, 0.5);
    if (f <= 0) continue;
    const w = b.w || 760, rowH = 96, h = 150 + b.rows.length * rowH, slide = (1 - ease.out(prog(t, b.T.at, b.T.at + 0.6))) * 50;
    const x = W - 90 - w + slide, y = b.y ?? Math.round((H - h) / 2 - 40);
    const max = b.max || Math.max(...b.rows.map((r) => r.value));
    ctx.globalAlpha = f;
    ctx.fillStyle = 'rgba(5, 11, 16, 0.82)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = MAP.gold; ctx.fillRect(x, y, 6, h);
    ctx.globalAlpha = 1;
    label(ctx, b.kicker || '', x + 40, y + 50, { size: 30, spacing: '5px', color: MAP.gold, alpha: f });
    label(ctx, b.title, x + 40, y + 104, { size: 46, face: 'Playfair Display', weight: 900, alpha: f });
    b.rows.forEach((r, i) => {
      const ry = y + 150 + i * rowH, g = ease.outQuint(prog(t, r.T.at, r.T.at + 0.9));
      const bw = (w - 80) * (r.value / max) * g;
      label(ctx, r.label, x + 40, ry + 24, { size: 32, spacing: '2px', color: MAP.dim, alpha: f * clamp(g * 4) });
      ctx.globalAlpha = f * 0.25; ctx.fillStyle = MAP.white; ctx.fillRect(x + 40, ry + 38, w - 80, 34); ctx.globalAlpha = f;
      ctx.fillStyle = r.color === 'red' ? MAP.red : r.color === 'white' ? MAP.white : MAP.gold; ctx.fillRect(x + 40, ry + 38, Math.max(4, bw), 34);
      ctx.globalAlpha = 1;
      const inside = bw > 240;
      label(ctx, r.text || fmt(r.value), inside ? x + 40 + bw - 14 : x + 40 + bw + 14, ry + 67, { size: 36, align: inside ? 'right' : 'left',
        color: inside ? '#0b1a24' : MAP.white, alpha: f * clamp(g * 3) });
    });
  }
}

function drawCards(ctx, t) {
  for (const c of SCN.cards) {
    const f = fadeWin(t, c.T.at, c.T.until, 0.5, 0.5);
    if (f <= 0) continue;
    const slide = (1 - ease.out(prog(t, c.T.at, c.T.at + 0.6))) * -50;
    const x = 90 + slide, y = c.y ?? 640;
    ctx.font = font(60, 'Playfair Display', 900);
    const w1 = ctx.measureText(c.title).width;
    ctx.font = font(36, 'DM Serif Display');
    const w2 = c.text ? ctx.measureText(c.text).width : 0;
    const w = Math.max(w1, w2) + 90, h = c.text ? 200 : 150;
    ctx.globalAlpha = f;
    ctx.fillStyle = 'rgba(5, 11, 16, 0.78)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
    ctx.fillStyle = MAP.gold; ctx.fillRect(x, y, 6, h);
    ctx.globalAlpha = 1;
    label(ctx, c.kicker || '', x + 40, y + 50, { size: 32, spacing: '5px', color: MAP.gold, alpha: f });
    label(ctx, c.title, x + 40, y + 118, { size: 60, face: 'Playfair Display', weight: 900, alpha: f });
    if (c.text) label(ctx, c.text, x + 40, y + 172, { size: 36, face: 'DM Serif Display', color: MAP.dim, alpha: f });
  }
}

function drawCounters(ctx, t) {
  for (const c of SCN.counters) {
    const f = fadeWin(t, c.T.at, c.T.until, 0.4, 0.5);
    if (f <= 0) continue;
    let x = W - 100;
    const y = c.y ?? 190;
    for (const it of [...c.items].reverse()) {
      const p = prog(t, it.T.at, it.T.at + (it.count ?? 0.9), ease.out);
      if (p <= 0) { x -= 330; continue; }
      const v = (it.from ?? 0) + (it.value - (it.from ?? 0)) * p;
      const str = `${it.prefix || ''}${it.decimals ? v.toFixed(it.decimals) : fmt(v)}${it.suffix || ''}`;
      label(ctx, str, x, y, { size: 150, align: 'right', alpha: f * clamp(p * 3), shadow: true });
      label(ctx, it.label, x, y + 52, { size: 38, spacing: '4px', align: 'right', color: MAP.gold, alpha: f * clamp(p * 3), shadow: true });
      ctx.font = font(150, 'Bebas Neue');
      x -= Math.max(ctx.measureText(str).width, 200) + 90;
    }
  }
}

function drawDate(ctx, t) {
  let i = -1;
  SCN.dates.forEach((d, k) => { if (t >= d.T.at) i = k; });
  if (i < 0) return;
  const d = SCN.dates[i], age = t - d.T.at;
  if (!d.text) return;  // an empty entry clears the date line
  ctx.fillStyle = MAP.gold; ctx.fillRect(90, 88, 60, 3);
  label(ctx, SPEC.dateLabel || 'VOYAGE LOG', 165, 100, { size: 30, spacing: '6px', color: MAP.gold, shadow: true });
  const q = ease.out(clamp(age / 0.4));
  ctx.save(); ctx.beginPath(); ctx.rect(80, 108, 600, 90); ctx.clip();
  label(ctx, d.text, 90, 180 + (1 - q) * 70, { size: 76, spacing: '4px', shadow: true });
  if (i > 0 && q < 1) label(ctx, SCN.dates[i - 1].text, 90, 180 - q * 80, { size: 76, spacing: '4px', alpha: 1 - q, shadow: true });
  ctx.restore();
}

function drawTitles(ctx, t) {
  for (const ti of SCN.titles) {
    const f = fadeWin(t, ti.T.at, ti.T.until, 0.8, 0.6);
    if (f <= 0) continue;
    ctx.fillStyle = `rgba(3, 7, 10, ${0.5 * f})`; ctx.fillRect(0, 0, W, H);
    const rise = (1 - ease.out(prog(t, ti.T.at, ti.T.at + 1.2))) * 24;
    label(ctx, ti.kicker || '', W / 2, 400 + rise, { size: 40, spacing: '12px', align: 'center', color: MAP.gold, alpha: f });
    label(ctx, ti.text, W / 2, 540 + rise, { size: 104, face: 'Playfair Display', weight: 900, align: 'center', alpha: f, shadow: true });
    const lw = 520 * ease.inOut(prog(t, ti.T.at + 0.3, ti.T.at + 1.2));
    ctx.fillStyle = MAP.gold; ctx.globalAlpha = f; ctx.fillRect(W / 2 - lw / 2, 590 + rise, lw, 3); ctx.globalAlpha = 1;
    if (ti.sub) label(ctx, ti.sub, W / 2, 670 + rise, { size: 48, face: 'DM Serif Display', align: 'center', color: MAP.dim, alpha: f * prog(t, ti.T.at + 0.5, ti.T.at + 1.2) });
  }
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
  ctx.font = font(46, 'DM Serif Display');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(3, 7, 10, 0.85)';
  ctx.strokeText(str, W / 2, H - 70);
  ctx.fillStyle = MAP.white; ctx.fillText(str, W / 2, H - 70);
}

function drawComposition(ctx, t) {
  const cam = camAt(t);
  drawMap(ctx, cam, t);
  drawLanes(ctx, cam, t);
  drawPlaces(ctx, cam, t);
  drawMeasures(ctx, cam, t);
  drawRouteHeads(ctx, cam, t);
  drawMarkers(ctx, cam, t);
  drawVessels(ctx, cam, t);  // after markers: a ship sits on top of its own marker dot
  drawBars(ctx, t);
  drawCards(ctx, t);
  drawCounters(ctx, t);
  drawDate(ctx, t);
  drawTitles(ctx, t);
  if (t < END_HIT + 0.5) drawSubtitles(ctx, t);
  const fo = prog(t, DURATION - 0.8, DURATION - 0.05, ease.in), fi = 1 - prog(t, 0, 0.8, ease.out);
  if (fo + fi > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.max(fo, fi)})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- finishing: film grain, vignette, faint warm light ----------

const POST = { grain: [] };

function initPost() {
  for (let i = 0; i < 3; i++) {
    const c = makeCanvas(512, 512);
    const g = c.getContext('2d');
    const img = g.createImageData(512, 512);
    const r = rng(31 + i);
    for (let p = 0; p < img.data.length; p += 4) {
      img.data[p] = img.data[p + 1] = img.data[p + 2] = 128 + (r() + r() - 1) * 100;
      img.data[p + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    POST.grain.push(c);
  }
}

function drawPost(ctx, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.06;
  const gi = POST.grain[((Math.floor(t * 12) % 3) + 3) % 3];
  for (let x = 0; x < W; x += 512) for (let y = 0; y < H; y += 512) ctx.drawImage(gi, x, y);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const warm = ctx.createRadialGradient(W * 0.85, -100, 50, W * 0.85, -100, W * 0.6);
  warm.addColorStop(0, 'rgba(255, 190, 120, 0.07)'); warm.addColorStop(1, 'rgba(255, 190, 120, 0)');
  ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.72);
  vg.addColorStop(0, 'rgba(0, 0, 0, 0)'); vg.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// review stills: each camera shot once settled, every card/marker once readable, and the ending
window.reviewTimes = () => {
  const ts = SCN.keys.map((k) => k.T.at + k.dur + 0.6);
  SCN.markers.forEach((m) => ts.push(m.T.at + 1.0));
  SCN.cards.forEach((c) => ts.push(c.T.at + 1.0));
  SCN.bars.forEach((b) => ts.push(b.rows[b.rows.length - 1].T.at + 1.2));
  ts.push(DURATION - 1.0);
  return [...new Set(ts.map((t) => +Math.min(t, DURATION - 0.2).toFixed(1)))].sort((a, b) => a - b);
};
