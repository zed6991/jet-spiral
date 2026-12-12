// Shared cardboard-diorama library for real-style kits (short.json "kitLibs": ["cardkit"]). Extracted from rl-zipper.js.
// GLSL (CARD.glsl, paste into RLKIT.glsl after getLight/env): sdRBox2, extrude, kraft, fluteEdge, paintMat, matCutting,
//   matBackdrop. 2D: e2, kraftPat, tag (hand-lettered kraft tag with tape), marker (curved white marker arrow), markerPath
//   (polyline through projected world points), crossMark (red X), clickBurst (tick sparks).
'use strict';
const CARD = {};
CARD.glsl = `
float sdRBox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float extrude(float d2, float y, float h){ vec2 w = vec2(d2, abs(y) - h); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }
vec3 kraft(vec3 p, float k){
  float f = fbm3(p*vec3(55.0, 9.0, 55.0) + k*3.7, 3);
  float s = smoothstep(0.7, 0.8, noise3(p*110.0 + k));
  vec3 c = mix(vec3(0.34, 0.2, 0.1), vec3(0.47, 0.3, 0.16), f);
  return mix(c, c*0.62, s*0.5);
}
// cut edge of corrugated board: liners top and bottom, wavy flute between, dark open channels
vec3 fluteEdge(vec3 p, float along, float y0, float th){
  float v = clamp((p.y - y0)/th, 0.0, 1.0);
  float fc = 0.5 + 0.3*sin(TAU*along/0.034);
  float liner = 1.0 - smoothstep(0.1, 0.16, min(v, 1.0 - v));
  float flute = 1.0 - smoothstep(0.06, 0.1, abs(v - fc));
  vec3 base = kraft(p, 3.0)*1.1;
  float hole = (1.0 - liner)*(1.0 - flute);
  return mix(base, base*0.32, hole);
}
// painted top face, raw fluted edge on the sides (board lying flat, bottom at y0, thickness th)
Mat paintMat(vec3 p, vec3 n, vec3 paint, float k, float y0, float th){
  Mat m = defMat();
  if (n.y > 0.55){
    m.alb = paint*(0.88 + 0.2*fbm3(vec3(p.x*7.0, p.y*7.0, p.z*40.0) + k, 3)); m.rough = 0.7; m.spec = 0.3;
  } else {
    m.alb = fluteEdge(p, p.x + p.z, y0, th); m.rough = 0.88; m.spec = 0.3;
  }
  return m;
}
Mat matCutting(vec3 p){
  Mat m = defMat();
  vec2 g = abs(fract(p.xz/0.25 + 0.5) - 0.5)*0.25, G = abs(fract(p.xz + 0.5) - 0.5);
  float line = max(1.0 - smoothstep(0.003, 0.006, min(g.x, g.y)), 1.0 - smoothstep(0.006, 0.011, min(G.x, G.y)));
  vec3 mat = vec3(0.035, 0.12, 0.085)*(0.96 + 0.06*fbm3(p*12.0, 2));
  m.alb = mix(mat, vec3(0.35, 0.55, 0.45), line*0.8); m.rough = 0.75; m.spec = 0.15;
  return m;
}
Mat matBackdrop(vec3 p){
  Mat m = defMat();
  m.alb = kraft(p*0.35, 9.0)*1.1*(0.93 + 0.07*sin(p.x*TAU/0.3)); m.rough = 0.9; m.spec = 0.25;
  return m;
}
`;

const e2 = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
let KRAFT = null;
function kraftPat(ctx) {
  if (KRAFT) return KRAFT;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), R = rng(11);
  x.fillStyle = '#b48a5c'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) { x.fillStyle = R() < 0.5 ? 'rgba(90,55,25,0.16)' : 'rgba(240,210,170,0.13)'; x.fillRect(R() * 256, R() * 256, 1 + R() * 9, 1); }
  KRAFT = ctx.createPattern(c, 'repeat'); return KRAFT;
}
function tag(ctx, t, t0, t1, lines, x, y, size, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0.001) return;
  const k = 0.85 + 0.15 * ease.out(clamp(inv(t0, t0 + 0.35, t)));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(o.rot ?? -0.03); ctx.scale(k, k);
  ctx.font = `400 ${size}px 'Caveat Brush'`;
  const lh = size * 0.98, w = Math.max(...lines.map((s) => ctx.measureText(s).width)) + size * 0.9;
  const sub = o.sub ? size * (o.subSize ?? 0.5) : 0, h = lh * lines.length + size * 0.45 + (sub ? sub * 1.2 : 0);
  const R = rng(lines.join('').length * 31 + 7), pts = [];
  const edge = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const f = i / n; pts.push([lerp(x0, x1, f) + (R() - 0.5) * 6, lerp(y0, y1, f) + (R() - 0.5) * 6]); } };
  edge(-w / 2, -h / 2, w / 2, -h / 2, 9); edge(w / 2, -h / 2, w / 2, h / 2, 4); edge(w / 2, h / 2, -w / 2, h / 2, 9); edge(-w / 2, h / 2, -w / 2, -h / 2, 4);
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
  ctx.fillStyle = kraftPat(ctx); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.strokeStyle = 'rgba(80,48,20,0.7)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = o.col ?? '#24170c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((s, i) => ctx.fillText(s, 0, -h / 2 + size * 0.25 + lh * (i + 0.5)));
  if (sub) { ctx.font = `400 ${sub}px 'Caveat Brush'`; ctx.fillStyle = '#7a2a12'; ctx.fillText(o.sub, 0, h / 2 - sub * 0.85); }
  if (o.tape !== false) {
    ctx.save(); ctx.translate(0, -h / 2); ctx.rotate(0.06); ctx.fillStyle = 'rgba(236,222,186,0.82)';
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 6; ctx.fillRect(-size * 0.7, -size * 0.2, size * 1.4, size * 0.4); ctx.restore();
  }
  ctx.restore();
}
function marker(ctx, t, t0, t1, x0, y0, x1, y1, bend = 0.25, o = {}) {
  const a = fade(t, t0, t1, 0.25), k = ease.out(clamp(inv(t0, t0 + 0.45, t))); if (a <= 0.001) return;
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, N = 24, pts = [];
  for (let i = 0; i <= N * k; i++) { const f = i / N; pts.push([(1 - f) * (1 - f) * x0 + 2 * f * (1 - f) * mx + f * f * x1, (1 - f) * (1 - f) * y0 + 2 * f * (1 - f) * my + f * f * y1]); }
  if (pts.length < 2) return;
  const col = o.col ?? '#fff8ea';
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = o.w ?? 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  if (k > 0.98 && o.head !== false) {
    const [ax, ay] = pts[pts.length - 1], [bx, by] = pts[pts.length - 3], ang = Math.atan2(ay - by, ax - bx);
    ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang - 2.6) * 30, ay + Math.sin(ang - 2.6) * 30); ctx.lineTo(ax, ay); ctx.lineTo(ax + Math.cos(ang + 2.6) * 30, ay + Math.sin(ang + 2.6) * 30); ctx.stroke();
  }
  ctx.restore();
}
function markerPath(ctx, t, t0, t1, pts3, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0.001) return;
  const pts = pts3.map((p) => (p.length === 2 ? p : project(p)));
  const k = ease.out(clamp(inv(t0, t0 + (o.dur ?? 0.6), t)));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = o.col ?? '#fff8ea'; ctx.lineWidth = o.w ?? 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  if (o.dash) ctx.setLineDash(o.dash);
  const n = Math.max(2, Math.ceil(pts.length * k));
  ctx.beginPath(); pts.slice(0, n).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  if (o.head && k > 0.98) {
    const [ax, ay] = pts[pts.length - 1], [bx, by] = pts[pts.length - 2], ang = Math.atan2(ay - by, ax - bx);
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang - 2.6) * 30, ay + Math.sin(ang - 2.6) * 30); ctx.lineTo(ax, ay); ctx.lineTo(ax + Math.cos(ang + 2.6) * 30, ay + Math.sin(ang + 2.6) * 30); ctx.stroke();
  }
  ctx.restore();
}
function crossMark(ctx, t, t0, t1, x, y, s) {
  const a = fade(t, t0, t1, 0.2); if (a <= 0) return;
  const k1 = ease.out(clamp(inv(t0, t0 + 0.18, t))), k2 = ease.out(clamp(inv(t0 + 0.15, t0 + 0.33, t)));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#e8402a'; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(x - s / 2, y - s / 2); ctx.lineTo(x - s / 2 + s * k1, y - s / 2 + s * k1); ctx.stroke();
  if (k2 > 0) { ctx.beginPath(); ctx.moveTo(x + s / 2, y - s / 2); ctx.lineTo(x + s / 2 - s * k2, y - s / 2 + s * k2); ctx.stroke(); }
  ctx.restore();
}
function clickBurst(ctx, t, t0, x, y, s = 1) {
  const k = clamp(inv(t0, t0 + 0.35, t)); if (k <= 0 || k >= 1) return;
  ctx.save(); ctx.globalAlpha *= 1 - k; ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3, r0 = (26 + 40 * k) * s, r1 = r0 + 26 * s;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke();
  }
  ctx.restore();
}
// camera orbiting a target: distance d, pitch (deg above the mat), yaw (deg, 0 = from +z)
function orbitCam(tgt, d, pitch = 62, yaw = 0, fov = 32, aper = 0.03) {
  const pr = (pitch * Math.PI) / 180, yr = (yaw * Math.PI) / 180;
  const pos = [tgt[0] + Math.sin(yr) * Math.cos(pr) * d, tgt[1] + Math.sin(pr) * d, tgt[2] + Math.cos(yr) * Math.cos(pr) * d];
  return { pos, tgt: [...tgt], fov, aper, focus: d };
}
