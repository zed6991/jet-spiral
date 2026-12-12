// Real kit: "How does a zipper actually work?" in the cardboard-diorama look (see rl-cardboard.js for the look test).
// A giant zipper built from cardboard on a green cutting mat: puzzle-shaped teeth cut from corrugated board (painted
// tops, raw fluted cut edges; left row yellow, right row coral) with a bump on the +u face and a hollow on the -u face,
// single-face corrugated tapes, denim-painted "jacket" panels, and an off-white cardboard slider (Y channel: side
// walls + red wedge) whose lid lifts off as a cut-away. Labels are hand-lettered kraft tags + white marker arrows.
// World: zipper runs along u = -z (screen up), x across, y up. Teeth lie flat on the mat.
// uP: 0 us (slider centre u), 1 mode (0 = V from slider, 1 = straight rows at gap P2), 2 hStraight, 3 lid lift,
//     4 slider shown, 5 hero lift, 6 hero tooth index (left row), 7 tug (extra spread of closed rows), 8 angle boost.
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.3;
RLKIT.look = { bloom: 0.22, vig: 0.22, grain: 0.02, sat: 1.06 };

// shared geometry constants (JS mirror of the GLSL ones)
const ZP = { PIT: 0.12, LT: 0.22, E: 0.07, TH: 0.05, HMAX: 0.62 };
function hRow(u, P) {
  if (P.mode > 0.5) return P.hs;
  const d = u - P.us;
  const s = clamp((d + 0.22) / 0.52), sm = s * s * (3 - 2 * s);
  let h = 0.13 * sm + (d > 0.3 ? 0.36 * (d - 0.3) : 0);
  { const k = 0.2, q = clamp(0.5 + 0.5 * (ZP.HMAX - h) / k); h = lerp(ZP.HMAX, h, q) - k * q * (1 - q); }
  { const q = clamp((d + 0.05) / -0.25); h += (P.tug || 0) * q * q * (3 - 2 * q); }
  return h;
}

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 300
const int NLIGHT = 3;
const float PIT = 0.12, LT = 0.22, E = 0.07, TH = 0.05, HMAX = 0.62;
const float TAPEW = 0.2, PANW = 1.3;

void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.95, 0.35)); col = vec3(4.0, 3.65, 3.1); dist = 40.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.55, 0.85, -0.2)); col = vec3(0.5, 0.58, 0.75); dist = 40.0; soft = 24.0; }
  else { L = normalize(vec3(0.1, 0.85, -0.5)); col = vec3(0.55, 0.45, 0.32); dist = 40.0; soft = 24.0; }
}
vec3 ambient(vec3 n){ return vec3(0.2, 0.17, 0.14)*(0.55 + 0.45*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.07, 0.055, 0.04), vec3(0.34, 0.29, 0.23), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1) c += vec3(2.6, 2.3, 1.9)*smoothstep(0.84, 0.92, dot(d, normalize(vec3(-0.5, 0.95, 0.35))));
  return c;
}
float sdRBox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float extrude(float d2, float y, float h){ vec2 w = vec2(d2, abs(y) - h); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }

float hRow(float u){
  if (uP[1] > 0.5) return uP[2];
  float d = u - uP[0];
  float h = 0.13*smoothstep(-0.22, 0.3, d) + (d > 0.3 ? 0.36*(d - 0.3) : 0.0);
  h = smin(h, HMAX, 0.2);
  h += uP[7]*smoothstep(-0.05, -0.3, d);
  return h;
}
float slopeRow(float u){ return (hRow(u + 0.01) - hRow(u - 0.01))/0.02; }

// tooth outline in its own frame: s toward the zipper centre (tip at +LT/2), w along +u
float tooth2(vec2 q){
  float d = sdRBox2(q, vec2(LT*0.5, PIT*0.25 - 0.003), 0.014);
  float sx = LT*0.5 - E;
  d = min(d, length(q - vec2(sx, PIT*0.25 - 0.006)) - 0.019);          // bump on the top (+u) face
  d = max(d, -(length(q - vec2(sx, -(PIT*0.25 - 0.002))) - 0.022));     // hollow on the bottom (-u) face
  return d;
}
// one row; side -1 = left (yellow), +1 = right (coral). Returns (dist, local s) for the nearest tooth.
float row(vec3 p, float side, out vec2 lq){
  float u = -p.z, off = side < 0.0 ? 0.0 : PIT*0.5;
  float i0 = floor((u - off)/PIT + 0.5), best = 1e5; lq = vec2(0.0);
  for (int j = -1; j <= 1; j++){
    float i = i0 + float(j), ui = i*PIT + off;
    float h = hRow(ui);
    float xc = side*(h + LT*0.5 - E);
    vec2 sA = normalize(vec2(-side, uP[8]*slopeRow(ui)));               // toward centre, tilted with the row
    vec2 wA = side < 0.0 ? vec2(-sA.y, sA.x) : vec2(sA.y, -sA.x);
    vec2 d = vec2(p.x - xc, u - ui);
    vec2 q = vec2(dot(d, sA), dot(d, wA));
    float y = p.y - TH*0.5;
    if (side < 0.0 && abs(i - uP[6]) < 0.5 && uP[5] > 0.0){             // hero tooth: lifted and tilted toward camera
      float L = uP[5];
      y -= L*0.24;
    }
    float dd = extrude(tooth2(q), y, TH*0.5);
    if (dd < best){ best = dd; lq = q; }
  }
  // the 3-neighbour search can miss the true nearest tooth on a slanted row: never step further than the row band allows
  float hu = hRow(u), slu = slopeRow(u);
  float band = max(abs(p.x - side*(hu + LT*0.5 - E))*inversesqrt(1.0 + slu*slu) - LT*0.5 - 0.03, p.y - TH - 0.26*uP[5] - 0.01);
  return SHADOWING ? best : min(best, max(band, 0.045));
}
// tape + jacket panel strip for one side (follows the row), with corrugated ridges on the tape part
float strip(vec3 p, float side){
  float u = -p.z, h = hRow(u), sl = slopeRow(u);
  float root = h + LT - E - 0.05;                                       // tape starts under the tooth roots
  float x = side*p.x - root;                                            // 0 at tape start, + outward
  float d2 = abs(x - (TAPEW + PANW)*0.5) - (TAPEW + PANW)*0.5;
  d2 *= inversesqrt(1.0 + sl*sl);
  float top = x < TAPEW ? 0.032 + 0.005*(0.5 + 0.5*sin(u*TAU/0.045)) : 0.024;
  float dy = max(p.y - top, -p.y);
  return min(max(d2, dy), 0.0) + length(max(vec2(d2, dy), 0.0));
}
// slider: base = Y channel side walls + wedge (stays), lid (lifts off), pull tab (on the lid)
float sliderBase(vec3 p, out float wedgeHit){
  float v = -p.z - uP[0]; wedgeHit = 0.0;
  if (abs(v - 0.01) > 0.4 || abs(p.x) > 1.2) return max(max(abs(v - 0.01) - 0.33, abs(p.x) - 1.15), p.y - TH - 0.01);
  float h = hRow(uP[0] + v);
  float cw = h + LT - E + 0.012;
  float inV = abs(v - 0.01) - 0.31;
  float wall = max(abs(abs(p.x) - cw - 0.02) - 0.02, inV);
  float wh = min(max(h - E - 0.02, 0.0), 0.05*clamp((v - 0.04)/0.26, 0.0, 1.0));
  float wedge = max(max(abs(p.x) - wh, inV), 0.045 - v);
  float d2 = min(wall, wedge*0.8);
  float d = extrude(d2, p.y - (TH + 0.006)*0.5, (TH + 0.006)*0.5);
  wedgeHit = wedge < wall ? 1.0 : 0.0;
  return d;
}
vec3 lidSpace(vec3 p){
  vec3 q = p - vec3(0.0, 0.0, -uP[0]);
  float L = uP[3];
  q.y -= L*0.2; q.x -= L*2.6;
  q.xy = rot(L*0.25)*q.xy;
  return q;
}
float lid(vec3 q){
  float v = -q.z;
  if (abs(v - 0.01) > 0.45 || abs(q.x) > 1.3) return max(max(abs(v - 0.01) - 0.33, abs(q.x) - 1.25), abs(q.y - TH - 0.025) - 0.025);
  float h = hRow(uP[0] + v);
  float cw = h + LT - E + 0.06;
  float d2 = max(abs(q.x) - cw, abs(v - 0.01) - 0.31);
  return extrude(d2*0.8, q.y - (TH + 0.025), 0.019);
}
float tab(vec3 q){
  vec3 t = q - vec3(0.0, TH + 0.058, 0.36);
  float d2 = sdRBox2(t.xz, vec2(0.075, 0.24), 0.05);
  d2 = max(d2, -(length(t.xz - vec2(0.0, 0.15)) - 0.03));
  float d = extrude(d2, t.y, 0.011);
  float pin = length(vec2(q.y - (TH + 0.05), q.z - 0.13)) - 0.016;
  return min(d, max(pin, abs(q.x) - 0.06));
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 7.0, 2.0));
  if (p.y < 0.2 || uP[5] > 0.0){
    vec2 lq;
    r = opU(r, vec2(row(p, -1.0, lq), 3.0));
    r = opU(r, vec2(row(p, 1.0, lq), 4.0));
  } else r = opU(r, vec2(p.y - TH - 0.005, 3.0));       // conservative bound above the teeth
  if (p.y < 0.1){
    float sk = SHADOWING ? 0.95 : 0.6;
    r = opU(r, vec2(strip(p, -1.0)*sk, 5.0));
    r = opU(r, vec2(strip(p, 1.0)*sk, 6.0));
  } else r = opU(r, vec2(p.y - 0.045, 5.0));
  if (uP[4] > 0.5){
    float wh; float b = sliderBase(p, wh);
    r = opU(r, vec2(b, wh > 0.5 ? 9.0 : 8.0));
    vec3 q = lidSpace(p);
    r = opU(r, vec2(lid(q), 7.0));
    r = opU(r, vec2(tab(q), 10.0));
  }
  return r;
}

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
Mat paintMat(vec3 p, vec3 n, vec3 paint, float k){
  Mat m = defMat();
  if (n.y > 0.55){
    m.alb = paint*(0.88 + 0.2*fbm3(vec3(p.x*7.0, p.y*7.0, p.z*40.0) + k, 3)); m.rough = 0.7; m.spec = 0.3;
  } else {
    m.alb = fluteEdge(p, p.x + p.z, 0.0, TH); m.rough = 0.88; m.spec = 0.3;
  }
  return m;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    vec2 g = abs(fract(p.xz/0.25 + 0.5) - 0.5)*0.25, G = abs(fract(p.xz + 0.5) - 0.5);
    float line = max(1.0 - smoothstep(0.003, 0.006, min(g.x, g.y)), 1.0 - smoothstep(0.006, 0.011, min(G.x, G.y)));
    vec3 mat = vec3(0.035, 0.12, 0.085)*(0.96 + 0.06*fbm3(p*12.0, 2));
    m.alb = mix(mat, vec3(0.35, 0.55, 0.45), line*0.8); m.rough = 0.75; m.spec = 0.15;
  } else if (id < 2.5){
    m.alb = kraft(p*0.35, 9.0)*1.1*(0.93 + 0.07*sin(p.x*TAU/0.3)); m.rough = 0.9; m.spec = 0.25;
  } else if (id < 3.5){ m = paintMat(p, n, vec3(0.95, 0.66, 0.1), 1.0);
  } else if (id < 4.5){ m = paintMat(p, n, vec3(0.92, 0.33, 0.22), 2.0);
  } else if (id < 6.5){
    float side = id < 5.5 ? -1.0 : 1.0, u = -p.z;
    float x = side*p.x - (hRow(u) + LT - E - 0.05);
    if (x < TAPEW){
      m.alb = n.y > 0.5 ? kraft(p*vec3(1.0, 1.0, 0.2), 5.0)*1.2*(0.85 + 0.15*sin(u*TAU/0.045)) : fluteEdge(p, u, 0.0, 0.032);
      m.rough = 0.85; m.spec = 0.3;
    } else {
      vec3 denim = vec3(0.15, 0.26, 0.45)*(0.85 + 0.25*fbm3(vec3(p.x*30.0, 0.0, p.z*30.0), 3));
      float stitch = (1.0 - smoothstep(0.004, 0.008, abs(x - TAPEW - 0.05)))*step(0.45, fract(u/0.06));
      m.alb = n.y > 0.5 ? mix(denim, vec3(0.95, 0.78, 0.35), stitch) : fluteEdge(p, u, 0.0, 0.024);
      m.rough = 0.7; m.spec = 0.45;
    }
  } else if (id < 7.5){
    vec3 q = lidSpace(p);
    vec3 nq = n; nq.xy = rot(uP[3]*0.25)*nq.xy;
    if (nq.y > 0.55){
      m.alb = vec3(0.86, 0.83, 0.76)*(0.9 + 0.15*fbm3(q*vec3(30.0, 5.0, 8.0), 3)); m.rough = 0.55; m.spec = 0.5;
      // marker outline around the rim
      float v = -q.z, cw = hRow(uP[0] + v) + LT - E + 0.06;
      float e = min(cw - abs(q.x), 0.32 - abs(v - 0.01));
      m.alb = mix(m.alb, vec3(0.05, 0.04, 0.03), 1.0 - smoothstep(0.006, 0.011, abs(e - 0.025)));
    } else { m.alb = fluteEdge(q, q.x + q.z, TH + 0.006, 0.038); m.rough = 0.88; m.spec = 0.3; }
  } else if (id < 8.5){
    m.alb = n.y > 0.55 ? vec3(0.86, 0.83, 0.76)*(0.9 + 0.15*fbm3(p*20.0, 3)) : fluteEdge(p, p.x - p.z, 0.0, TH + 0.006);
    m.rough = 0.6; m.spec = 0.45;
  } else if (id < 9.5){
    m.alb = n.y > 0.55 ? vec3(0.85, 0.12, 0.08)*(0.9 + 0.15*fbm3(p*20.0, 3)) : fluteEdge(p, p.x - p.z, 0.0, TH + 0.006)*vec3(1.1, 0.7, 0.6);
    m.rough = 0.5; m.spec = 0.55;
  } else {
    m.alb = kraft(lidSpace(p)*1.3, 7.0)*1.2; m.rough = 0.8; m.spec = 0.35;
  }
  return m;
}
`;

// ---------------------------------------------------------------- helpers
const T = (s) => cue(s);
const e2 = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
// camera looking at zipper point u (z = -u), from distance d, pitch (deg above the mat), yaw (deg)
function zcam(u, d, pitch = 62, yaw = 0, fov = 32, aper = 0.04, x = 0) {
  const pr = (pitch * Math.PI) / 180, yr = (yaw * Math.PI) / 180;
  const tgt = [x, 0.03, -u];
  const pos = [x + Math.sin(yr) * Math.cos(pr) * d, Math.sin(pr) * d, -u + Math.cos(yr) * Math.cos(pr) * d];
  return { pos, tgt, fov, aper, focus: d };
}
const lerpCam = (a, b, k) => ({ pos: v3.lerp(a.pos, b.pos, k), tgt: v3.lerp(a.tgt, b.tgt, k), fov: lerp(a.fov, b.fov, k), aper: lerp(a.aper, b.aper, k), focus: lerp(a.focus, b.focus, k) });
function Pv(o) {
  const P = { us: 0, mode: 0, hs: 0.3, lid: 0, slider: 1, hero: 0, heroI: 8, tug: 0, boost: 1.0, ...o };
  return { P, arr: [P.us, P.mode, P.hs, P.lid, P.slider, P.hero, P.heroI, P.tug, P.boost] };
}
// world point on a row: tooth tip/centre/root, side -1 left, +1 right
function toothPt(P, u, side, along = 0.5, y = ZP.TH) {
  const h = hRow(u, P), xc = side * (h + ZP.LT * 0.5 - ZP.E);
  return [xc - side * (along - 0.5) * ZP.LT, y, -u];
}

// ---------------------------------------------------------------- hand-made kraft tags (2D)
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
// marker polyline through projected world points, drawn on over [t0, t0 + dur]
function markerPath(ctx, t, t0, t1, pts3, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0.001) return;
  const pts = pts3.map((p) => project(p));
  const k = ease.out(clamp(inv(t0, t0 + (o.dur ?? 0.6), t)));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = o.col ?? '#fff8ea'; ctx.lineWidth = o.w ?? 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  if (o.dash) ctx.setLineDash(o.dash);
  const n = Math.max(2, Math.ceil(pts.length * k));
  ctx.beginPath(); pts.slice(0, n).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  ctx.restore();
}
// big red marker X
function crossMark(ctx, t, t0, t1, x, y, s) {
  const a = fade(t, t0, t1, 0.2); if (a <= 0) return;
  const k1 = ease.out(clamp(inv(t0, t0 + 0.18, t))), k2 = ease.out(clamp(inv(t0 + 0.15, t0 + 0.33, t)));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#e8402a'; ctx.lineWidth = s * 0.16; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.moveTo(x - s / 2, y - s / 2); ctx.lineTo(x - s / 2 + s * k1, y - s / 2 + s * k1); ctx.stroke();
  if (k2 > 0) { ctx.beginPath(); ctx.moveTo(x + s / 2, y - s / 2); ctx.lineTo(x + s / 2 - s * k2, y - s / 2 + s * k2); ctx.stroke(); }
  ctx.restore();
}
// "click!" sparks: small marker ticks radiating from a point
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

// ---------------------------------------------------------------- scenes
// slider position over the whole film (one continuous story)
function usAt(t) {
  const h = RL.scenes.find((s) => s.type === 'hook'), z = RL.scenes.find((s) => s.type === 'zip'), un = RL.scenes.find((s) => s.type === 'unzip'), en = RL.scenes.find((s) => s.type === 'end');
  let us = lerp(-1.6, -0.2, e2(t, 0.25, 2.2));
  if (z) us = lerp(us, 0.55, e2(t, z.T.at + 0.3, z.T.end - 0.3));
  if (un) us = lerp(us, -0.9, e2(t, un.T.at + 0.4, un.T.end - 0.2));
  if (en) us = lerp(us, 2.2, e2(t, en.T.at + 0.2, en.T.at + 2.4));
  return us;
}

RLKIT.scenes.hook = {
  sfx(sc, S) { S('zip', 0.3); S('stamp', T('zipper') + 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3);
    const P = Pv({ us: usAt(t) });
    return { cam: zcam(lerp(-0.4, 0.1, k), lerp(7.6, 7.0, k), 52, -12 + 6 * k, 32, 0.05), P: P.arr };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.15, sc.T.end + 0.2, ['How does a', 'ZIPPER work?'], W / 2, 250, 100, { rot: -0.03 });
  },
  review: (sc) => [0.3, 1.5, sc.T.end - 0.2],
};

RLKIT.scenes.rows = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('blip', T('row of') + 0.05); S('blip', T('tiny teeth') + 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3.2);
    const P = Pv({ us: usAt(t) });
    return { cam: zcam(lerp(0.45, 0.6, k), lerp(4.4, 4.0, k), 62, 8, 32, 0.03), P: P.arr };
  },
  ui(ctx, sc, t) {
    const P = Pv({ us: usAt(t) }).P, u = 1.05;
    const a = project(toothPt(P, u, -1, 0.3)), b = project(toothPt(P, u + 0.06, 1, 0.3));
    tag(ctx, t, T('Each side') + 0.2, sc.T.end + 0.2, ['side A'], 230, 420, 66, { rot: -0.05 });
    marker(ctx, t, T('Each side') + 0.35, sc.T.end + 0.2, 230, 480, a[0] - 10, a[1] - 20, 0.25);
    tag(ctx, t, T('Each side') + 0.5, sc.T.end + 0.2, ['side B'], W - 230, 420, 66, { rot: 0.05 });
    marker(ctx, t, T('Each side') + 0.65, sc.T.end + 0.2, W - 230, 480, b[0] + 10, b[1] - 20, -0.25);
    tag(ctx, t, T('tiny teeth') - 0.05, sc.T.end + 0.2, ['TEETH'], W / 2, 1180, 80, { rot: 0.02, sub: 'cut from cardboard' });
  },
};

RLKIT.scenes.tooth = {
  sfx(sc, S) { S('paper', sc.T.at + 0.2); S('ding', T('a bump') + 0.05); S('ding', T('a hollow') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 2.5), P = Pv({ us: usAt(t), hero: e2(lt, 0.1, 1.2), heroI: 9 });
    const u = 9 * ZP.PIT, x = toothPt(P.P, u, -1, 0.5)[0];
    const c = zcam(u - 0.05, lerp(1.9, 1.6, k), 62, 0, 30, 0.012, x + 0.04); c.tgt[1] = 0.03 + 0.24 * P.P.hero; c.focus = Math.hypot(...v3.sub(c.pos, c.tgt)); return { cam: c, P: P.arr };
  },
  ui(ctx, sc, t) {
    const P = Pv({ us: usAt(t), hero: 1 }).P, u = 9 * ZP.PIT;
    const c = toothPt(P, u, -1, 0.5), sl = (hRow(u + 0.01, P) - hRow(u - 0.01, P)) / 0.02;
    const n = Math.hypot(1, sl), sA = [1 / n, sl / n], wA = [-sA[1], sA[0]], sx = ZP.LT * 0.5 - ZP.E, y = ZP.TH + 0.24;
    const at = (s2, w) => project([c[0] + sA[0] * s2 + wA[0] * w, y, -(u + sA[1] * s2 + wA[1] * w)]);
    const nub = at(sx, ZP.PIT * 0.25 + 0.012), hol = at(sx, -ZP.PIT * 0.25 + 0.012);
    tag(ctx, t, T('a bump') - 0.1, sc.T.end + 0.2, ['BUMP'], 760, 330, 84, { rot: 0.04, sub: 'on top' });
    marker(ctx, t, T('a bump') + 0.05, sc.T.end + 0.2, 720, 420, nub[0] + 8, nub[1] - 18, 0.2);
    tag(ctx, t, T('a hollow') - 0.1, sc.T.end + 0.2, ['HOLLOW'], 330, 1250, 84, { rot: -0.04, sub: 'underneath' });
    marker(ctx, t, T('a hollow') + 0.05, sc.T.end + 0.2, 380, 1160, hol[0] - 4, hol[1] + 14, 0.25);
  },
};

RLKIT.scenes.straight = {
  sfx(sc, S) {
    S('whoosh', sc.T.at + 0.05);
    const tb = T('straight together') + 0.3; S('thud', tb); S('thud', tb + 0.45);
    S('stamp', T('nothing happens') + 0.05); S('ding', T('an angle') + 0.05);
  },
  hs(t) {
    const tb = T('straight together') + 0.3, tc = 0.047;
    if (t < tb) return lerp(0.34, tc, ease.in(clamp(inv(tb - 1.0, tb, t))));
    const k = t - tb;   // two bounces
    return tc + 0.05 * Math.abs(Math.sin(Math.min(k, 0.9) * Math.PI / 0.45)) * Math.exp(-k * 1.5);
  },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 4);
    const P = Pv({ us: 5, mode: 1, hs: this.hs(t), slider: 0, boost: 0 });
    return { cam: zcam(1.0, lerp(2.9, 2.6, k), 70, 0, 32, 0.02), P: P.arr };
  },
  ui(ctx, sc, t) {
    const tb = T('straight together') + 0.3, hs = this.hs(t), P = { mode: 1, hs };
    const l = project([-(hs + 0.42), 0.06, -1.0]), r = project([hs + 0.42, 0.06, -1.0]);
    if (t < tb + 0.2) {
      marker(ctx, t, sc.T.at + 0.3, tb + 0.2, l[0] - 150, l[1] - 240, l[0] - 20, l[1] - 240, 0, {});
      marker(ctx, t, sc.T.at + 0.3, tb + 0.2, r[0] + 150, r[1] - 240, r[0] + 20, r[1] - 240, 0, {});
    }
    crossMark(ctx, t, T('nothing happens') + 0.05, T('an angle') - 0.05, W / 2, H * 0.47, 260);
    tag(ctx, t, T('nothing happens'), T('an angle') - 0.05, ['bumps hit', 'their neighbours'], W / 2, 300, 72, { rot: -0.03 });
    tag(ctx, t, T('an angle') - 0.05, sc.T.end + 0.2, ['only at an', 'ANGLE'], W / 2, 300, 86, { rot: 0.03 });
    // angle sketch: two lines meeting in a V over the rows
    const m = project([0, 0.06, -1.2]);
    marker(ctx, t, T('an angle') + 0.1, sc.T.end + 0.2, m[0] - 260, m[1] - 330, m[0], m[1] - 40, 0, { head: false, col: '#ffcf5a', w: 9 });
    marker(ctx, t, T('an angle') + 0.25, sc.T.end + 0.2, m[0] + 260, m[1] - 330, m[0], m[1] - 40, 0, { head: false, col: '#ffcf5a', w: 9 });
    void P;
  },
};

RLKIT.scenes.slider = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('paper', T('Inside') - 0.05); S('stamp', T('like a Y') + 0.1); },
  lidK(t) { return e2(t, T('Inside') - 0.1, T('Inside') + 0.8); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3.5), us = usAt(t);
    const P = Pv({ us, lid: this.lidK(t) });
    return { cam: zcam(us + 0.05, lerp(3.2, 2.6, k), lerp(55, 72, k), lerp(-14, 0, k), 32, 0.025), P: P.arr };
  },
  ui(ctx, sc, t) {
    const us = usAt(t), P = { us, mode: 0 };
    tag(ctx, t, sc.T.at + 0.2, T('Inside') - 0.1, ['the SLIDER'], W / 2, 330, 90, { rot: -0.03 });
    // Y traced along the channel: two arms in, one stem out
    const Y = 0.075, side = (s) => [0.36, 0.2, 0.05, -0.08].map((v) => [s * Math.max(0, hRow(us + v, P) - 0.02), Y, -(us + v)]);
    const stem = [[0, Y, -(us - 0.08)], [0, Y, -(us - 0.32)]];
    const t0 = T('like a Y') - 0.1;
    markerPath(ctx, t, t0, sc.T.end + 0.2, side(-1), { col: '#ffcf5a', w: 12 });
    markerPath(ctx, t, t0 + 0.1, sc.T.end + 0.2, side(1), { col: '#ffcf5a', w: 12 });
    markerPath(ctx, t, t0 + 0.35, sc.T.end + 0.2, stem, { col: '#ffcf5a', w: 12 });
    tag(ctx, t, t0 + 0.2, sc.T.end + 0.2, ['shaped like a', 'Y'], W / 2, 300, 90, { rot: 0.03 });
  },
};

RLKIT.scenes.zip = {
  sfx(sc, S) {
    S('zip', sc.T.at + 0.3); S('whoosh', T('bends both') - 0.1); S('riser', T('right angle') - 0.4);
    S('blip', T('Each bump') + 0.05); S('ding', T('the hollow') + 0.05); S('blip', T('above it') + 0.05);
    ['click', 'click#2', 'click#3'].forEach((c) => S('click', T(c) + 0.02));
    S('stamp', T('Locked') + 0.05);
  },
  gl(sc, t, lt) {
    const us = usAt(t), k = e2(lt, 0, 6);
    const P = Pv({ us, boost: 1.6, lid: 1 - e2(t, T('Locked') - 0.2, T('Locked') + 0.6) });
    return { cam: zcam(us + 0.05, lerp(2.5, 2.1, k), lerp(70, 64, k), lerp(0, 10, k), 32, 0.02), P: P.arr };
  },
  ui(ctx, sc, t) {
    const us = usAt(t), P = { us, mode: 0 };
    tag(ctx, t, T('right angle') - 0.1, T('Each bump') + 0.6, ['bent in at', 'just the right angle'], W / 2, 300, 72, { rot: -0.03 });
    // arms of the Y showing the rows coming in at an angle
    const arm = (s) => [0.75, 0.4, 0.15].map((v) => [s * (hRow(us + v, P) + 0.08), 0.08, -(us + v)]);
    markerPath(ctx, t, T('bends both') - 0.05, T('Each bump') + 0.6, arm(-1), { col: '#ffcf5a', w: 10, dur: 0.5 });
    markerPath(ctx, t, T('bends both') + 0.05, T('Each bump') + 0.6, arm(1), { col: '#ffcf5a', w: 10, dur: 0.5 });
    tag(ctx, t, T('Each bump') - 0.05, T('Click') - 0.1, ['bump → hollow'], W / 2, 300, 80, { rot: 0.03 });
    const m = project([0, 0.06, -(us - 0.35)]);
    marker(ctx, t, T('Each bump') + 0.1, T('Click') - 0.1, W / 2 + 140, 370, m[0] + 20, m[1] - 30, -0.2);
    ['Click', 'click#2', 'click#3'].forEach((c, i) => {
      const tc = T(c), q = project([0, 0.06, -(us - 0.3 + 0.12 * i)]);
      clickBurst(ctx, t, tc, q[0], q[1], 1.2);
      tag(ctx, t, tc, T('Locked') + 0.05, ['click!'], [300, 540, 780][i], 300 + [0, -30, 10][i], 70, { rot: [-0.08, 0.04, 0.1][i], tape: false });
    });
    stamp(ctx, t, T('Locked') + 0.05, sc.T.end + 0.2, 'LOCKED', W / 2, 1150, { size: 96, col: '#ffcf5a', rot: -0.06 });
  },
  review: (sc) => [sc.T.at + 1.0, T('Each bump') + 0.5, T('click#3') + 0.1, sc.T.end - 0.2],
};

RLKIT.scenes.tug = {
  sfx(sc, S) { S('tug', sc.T.at + 0.25); S('tug', sc.T.at + 1.0); S('ding', T('holds tight') + 0.05); },
  tug(t, sc) { const k = t - sc.T.at; return k < 0 ? 0 : 0.012 * Math.max(0, Math.sin(k * 7.5)) * Math.exp(-Math.max(0, k - 1.4) * 2); },
  gl(sc, t, lt) {
    const us = usAt(t), k = e2(lt, 0, 3);
    const P = Pv({ us, tug: this.tug(t, sc) });
    return { cam: zcam(us - 0.6, lerp(3.4, 3.1, k), 66, 0, 32, 0.03), P: P.arr };
  },
  ui(ctx, sc, t) {
    const us = usAt(t), c = project([0, 0.06, -(us - 0.75)]), w = 12 * this.tug(t, sc) * 1000 / 12;
    marker(ctx, t, sc.T.at + 0.15, sc.T.end + 0.2, c[0] - 170, c[1], c[0] - 400 - w, c[1], 0.0, { w: 11 });
    marker(ctx, t, sc.T.at + 0.15, sc.T.end + 0.2, c[0] + 170, c[1], c[0] + 400 + w, c[1], 0.0, { w: 11 });
    tag(ctx, t, T('holds tight') - 0.1, sc.T.end + 0.2, ['holds tight!'], W / 2, 1250, 90, { rot: -0.03 });
  },
};

RLKIT.scenes.unzip = {
  sfx(sc, S) { S('unzip', sc.T.at + 0.4); S('paper', sc.T.at + 0.1); S('ding', T('little wedge') + 0.05); },
  gl(sc, t, lt) {
    const us = usAt(t), k = e2(lt, 0, 3);
    const P = Pv({ us, lid: e2(lt, 0.0, 0.6) });
    return { cam: zcam(us + 0.15, lerp(2.6, 2.2, k), 70, 0, 32, 0.02), P: P.arr };
  },
  ui(ctx, sc, t) {
    const us = usAt(t), P = { us, mode: 0 };
    const wp = project([0, 0.06, -(us + 0.22)]);
    tag(ctx, t, T('little wedge') - 0.1, sc.T.end + 0.2, ['WEDGE'], 300, 1180, 86, { rot: -0.04, sub: 'pries them apart' });
    marker(ctx, t, T('little wedge') + 0.05, sc.T.end + 0.2, 360, 1100, wp[0] - 15, wp[1] + 25, 0.2);
    void P;
  },
};

RLKIT.scenes.end = {
  sfx(sc, S) { S('zip', sc.T.at + 0.2); S('ding', T('clever Y') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3.2), us = usAt(t);
    const P = Pv({ us });
    return { cam: zcam(lerp(0.4, 1.0, k), lerp(3.6, 6.4, k), lerp(64, 50, k), lerp(0, -10, k), 32, 0.04), P: P.arr };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.2, DURATION + 1, ['hundreds of', 'tiny hooks'], W / 2, 280, 88, { rot: -0.03 });
    tag(ctx, t, T('clever Y') - 0.05, DURATION + 1, ['+ one clever Y'], W / 2, 470, 80, { rot: 0.03, col: '#7a2a12' });
  },
  review: (sc) => [sc.T.at + 0.8, sc.T.at + 2.6, DURATION - 0.3],
};
