// Real kit: "cardboard diorama" look test (shorts/cardboard-look). Everything is a hand-built cardboard model on a
// cutting mat: a stack of corrugated sheets cut away like a cross-section (real flute channels carved into the cut face),
// a terraced cave cut sheet by sheet like a topo model, crumpled blue cellophane "gas", a paper-towel-tube pipe,
// a little painted house with a corrugated roof, and cut-outs (tree, sun, cloud) on bamboo skewers. Labels are
// hand-lettered kraft tags with masking tape (Canvas 2D). Topic used for the test: "Where does Europe hide its gas?"
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 14;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.05;
RLKIT.look = { bloom: 0.28, vig: 0.3, grain: 0.02, sat: 1.06 };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 260
const int NLIGHT = 3;
const float LH = 0.16, LT = 0.014, FT = 0.007, LAM = 0.1;
const vec3 BC = vec3(0.0, 0.8, 0.0), BH = vec3(1.1, 0.8, 0.5);
const vec3 CAVE = vec3(0.15, 0.56, 0.36), CR = vec3(0.74, 0.46, 0.44);
const vec2 TUBE = vec2(0.14, 0.5);
const vec3 HOUSE = vec3(-0.52, 1.82, 0.06), HH = vec3(0.28, 0.22, 0.24);

void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.55, 0.85, 0.6)); col = vec3(3.0, 2.7, 2.25); dist = 40.0; soft = 6.0; }
  else if (i == 1){ L = normalize(vec3(0.9, 0.35, 0.45)); col = vec3(0.55, 0.62, 0.78); dist = 40.0; soft = 4.0; }
  else {
    vec3 lp = CAVE + vec3(0.0, -0.04, 0.12); vec3 d = lp - p; float r = length(d);
    L = d/max(r, 1e-4); dist = r; soft = 3.0;
    col = vec3(0.4, 0.8, 1.8)*0.32/(0.06 + r*r)*smoothstep(1.5, 0.3, r);
  }
}
vec3 ambient(vec3 n){ return vec3(0.1, 0.085, 0.07)*(0.55 + 0.45*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.07, 0.055, 0.04), vec3(0.32, 0.27, 0.21), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1) c += vec3(2.6, 2.3, 1.9)*smoothstep(0.82, 0.9, dot(d, normalize(vec3(-0.55, 0.85, 0.6))));
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdEll2(vec2 p, vec2 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/max(k1, 1e-4); }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
float extrude(float d2, float z, float h){ vec2 w = vec2(d2, abs(z) - h); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }

// terraced cave: union over sheets of (sheet slab ∩ that sheet's hand-cut ellipse)
float caveD(vec3 p){
  float k0 = floor(p.y/LH), best = 1e5;
  for (int j = -1; j <= 1; j++){
    float k = k0 + float(j), yc = (k + 0.5)*LH;
    float e = (yc - CAVE.y)/CR.y; if (abs(e) >= 1.0) continue;
    vec2 r = CR.xz*sqrt(1.0 - e*e)*(0.9 + 0.14*h1(k*3.1 + 5.0));
    float d2 = sdEll2(p.xz - CAVE.xz - vec2(0.06*(h1(k*7.3) - 0.5), 0.0), r);
    best = min(best, max(d2, abs(p.y - yc) - LH*0.5));
  }
  return best;
}
// > 0 inside the open channels of the corrugated cut face (between liners, either side of the wavy flute)
float fluteGap(vec3 p){
  float k = floor(p.y/LH), v = p.y - k*LH;
  float fc = LH*0.5 + (LH*0.5 - LT - FT)*sin(TAU*(p.x/LAM + h1(k)));
  return min(min(v - LT, LH - LT - v), (abs(v - fc) - FT)*0.33);
}
float block(vec3 p){
  float d = sdBox(p - BC, BH);
  if (d > 0.08) return d;
  d = max(d, -max(-fluteGap(p), (BC.z + BH.z - 0.03) - p.z));
  d = max(d, -caveD(p));
  d = max(d, -max(length(p.xz - TUBE) - 0.078, CAVE.y - p.y));
  return d;
}
float gas(vec3 p){
  vec3 q = p - CAVE - vec3(0.0, -0.05, -0.06);
  float d = sdEll(q, CR*vec3(0.7, 0.62, 0.68));
  if (d > 0.12) return max(d, p.z - 0.56);
  float c = abs(noise3(q*7.0)*2.0 - 1.0)*0.6 + abs(noise3(q*16.0 + 3.0)*2.0 - 1.0)*0.3;
  return max((d - 0.035*c)*0.7, p.z - 0.56);
}
float pipe(vec3 p){
  float r2 = length(p.xz - TUBE);
  float lo = max(abs(r2 - 0.064) - 0.011, max(p.z - TUBE.y, max(0.92 - p.y, p.y - 1.6)));
  vec3 a = vec3(TUBE.x, 1.58, TUBE.y), b = vec3(TUBE.x, 1.92, TUBE.y), c = vec3(HOUSE.x + HH.x - 0.02, 1.92, HOUSE.z + 0.06);
  return min(lo, min(sdCap(p, a, b, 0.072), sdCap(p, b, c, 0.072)));
}
float walls(vec3 p){ return sdBox(p - HOUSE, HH - 0.012) - 0.012; }
float roof(vec3 p){
  vec3 r = p - HOUSE - vec3(0.0, HH.y, 0.0);
  float pr = (r.y*0.31 + abs(r.z)*0.24 - 0.31*0.24)/0.392 + 0.004*sin(r.x*TAU/0.045);
  return max(max(pr, -r.y - 0.01), abs(r.x) - 0.33);
}
vec3 faceRot(vec3 q, float a){ q.xz = rot(a)*q.xz; return q; }
float tree(vec3 p){
  vec3 q = faceRot(p - vec3(0.68, 2.2, -0.14), 0.32);
  float d2 = min(length(q.xy) - 0.17, min(length(q.xy - vec2(0.12, 0.1)) - 0.12, length(q.xy - vec2(-0.12, 0.08)) - 0.12));
  d2 = min(d2, length(q.xy - vec2(0.0, 0.17)) - 0.11);
  return extrude(d2, q.z, 0.022);
}
float sun(vec3 p){
  vec3 q = faceRot(p - vec3(0.82, 2.78, -0.42), 0.32);
  float a = atan(q.y, q.x), r = length(q.xy);
  float d2 = (r - 0.16 - 0.08*pow(abs(cos(5.0*a)), 6.0))*0.6;
  return extrude(d2, q.z, 0.022);
}
float cloud(vec3 p){
  vec3 q = faceRot(p - vec3(-0.92, 2.5, -0.38), 0.32);
  float d2 = min(min(length(q.xy) - 0.13, length(q.xy - vec2(0.15, -0.03)) - 0.1), min(length(q.xy - vec2(-0.16, -0.04)) - 0.09, length(q.xy - vec2(0.05, 0.09)) - 0.1));
  d2 = max(d2, -(q.y + 0.1));
  return extrude(d2, q.z, 0.022);
}
float sticks(vec3 p){
  float d = sdCap(p, vec3(0.68, 1.58, -0.14), vec3(0.68, 2.15, -0.14), 0.011);
  d = min(d, sdCap(p, vec3(0.82, 1.58, -0.42), vec3(0.82, 2.72, -0.42), 0.011));
  d = min(d, sdCap(p, vec3(-0.92, 1.58, -0.38), vec3(-0.92, 2.44, -0.38), 0.011));
  return d;
}
float tape(vec3 p){
  float a = sdBox(p - vec3(-0.84, 1.604, 0.41), vec3(0.075, 0.003, 0.095));
  float b = sdBox(p - vec3(-0.84, 1.5, 0.504), vec3(0.075, 0.1, 0.003));
  return min(a, b) - 0.001;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 2.6, 2.0));
  r = opU(r, vec2(block(p), 3.0));
  r = opU(r, vec2(pipe(p), 6.0));
  r = opU(r, vec2(walls(p), 7.0));
  r = opU(r, vec2(roof(p), 8.0));
  r = opU(r, vec2(tree(p), 10.0));
  r = opU(r, vec2(sun(p), 11.0));
  r = opU(r, vec2(cloud(p), 12.0));
  r = opU(r, vec2(sticks(p), 9.0));
  r = opU(r, vec2(tape(p), 13.0));
  if (!SHADOWING) r = opU(r, vec2(gas(p), 5.0));
  return r;
}
vec3 kraft(vec3 p, float k){
  float f = fbm3(p*vec3(55.0, 9.0, 55.0) + k*3.7, 3);
  float s = smoothstep(0.7, 0.8, noise3(p*110.0 + k));
  vec3 c = mix(vec3(0.34, 0.2, 0.1), vec3(0.47, 0.3, 0.16), f);
  return mix(c, c*0.62, s*0.5);
}
vec3 layerPaint(float k){
  if (k > 8.5) return vec3(0.2, 0.12, 0.065);                                  // topsoil
  if (k > 5.5) return mix(vec3(0.44, 0.4, 0.35), vec3(0.3, 0.27, 0.24), mod(k, 2.0)); // rock
  if (k > 0.5) return vec3(0.8, 0.77, 0.7);                                     // salt
  return vec3(0.22, 0.2, 0.19);                                                 // bedrock
}
// flat cut-out: painted faces, raw kraft cut edge
void cutout(inout Mat m, vec3 p, vec3 n, vec3 paint){
  vec3 nl = n; nl.xz = rot(0.32)*nl.xz;
  float face = smoothstep(0.5, 0.8, abs(nl.z));
  vec3 brush = paint*(0.88 + 0.22*fbm3(vec3(p.x*6.0, p.y*40.0, p.z*6.0), 3));
  m.alb = mix(kraft(p*1.5, 2.0), brush, face); m.rough = mix(0.85, 0.55, face); m.spec = mix(0.3, 0.6, face);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // green self-healing cutting mat with a printed grid
    vec2 g = abs(fract(p.xz/0.25 + 0.5) - 0.5)*0.25, G = abs(fract(p.xz + 0.5) - 0.5);
    float line = max(1.0 - smoothstep(0.003, 0.006, min(g.x, g.y)), 1.0 - smoothstep(0.006, 0.011, min(G.x, G.y)));
    vec3 mat = vec3(0.035, 0.12, 0.085)*(0.9 + 0.2*fbm3(p*3.0, 3));
    m.alb = mix(mat, vec3(0.35, 0.55, 0.45), line*0.8); m.rough = 0.5; m.spec = 0.5;
  } else if (id < 2.5){
    m.alb = kraft(p*0.35, 9.0)*1.1*(0.93 + 0.07*sin(p.x*TAU/0.3)); m.rough = 0.9; m.spec = 0.25;
  } else if (id < 3.5){
    float k = floor(clamp(p.y, 0.0, 1.599)/LH);
    vec3 base = kraft(p, k);
    float cv = caveD(p);
    if (n.y > 0.7 && p.y > 1.59){
      float edge = min(BH.x - abs(p.x), BH.z - abs(p.z)) + 0.012*(noise3(p*30.0) - 0.5);
      float painted = smoothstep(0.012, 0.022, edge);
      vec3 green = mix(vec3(0.09, 0.22, 0.05), vec3(0.19, 0.34, 0.09), fbm3(vec3(p.x*3.0, 0.0, p.z*28.0), 3));
      m.alb = mix(base, green, painted); m.rough = mix(0.85, 0.5, painted); m.spec = mix(0.3, 0.6, painted);
    } else {
      float v = p.y - k*LH;
      float liner = 1.0 - smoothstep(LT*0.5, LT*1.1, min(v, LH - v));
      vec3 paint = layerPaint(k);
      bool caveWall = abs(cv) < 0.012;
      bool tread = caveWall && n.y > 0.6;
      m.alb = tread ? paint*(0.9 + 0.15*fbm3(p*20.0, 2)) : mix(base, paint, 0.5)*(1.0 - 0.22*liner);
      if (!caveWall && p.z < BC.z + BH.z - 0.008 && n.z > 0.5) m.alb *= 0.55;   // back of a flute channel
      m.rough = 0.88; m.spec = 0.3;
    }
  } else if (id < 5.5){
    m.ior = 1.38; m.absorb = vec3(2.4, 1.0, 0.18); m.alb = vec3(0.8, 0.92, 1.0); m.rough = 0.04;
    m.emit = vec3(0.04, 0.12, 0.3);
  } else if (id < 6.5){
    float r2 = length(p.xz - TUBE);
    float seam = smoothstep(0.93, 0.99, sin(atan(p.z - TUBE.y, p.x - TUBE.x) + p.y*30.0 + p.x*30.0));
    m.alb = kraft(p*0.8, 4.0)*1.25*(1.0 - 0.3*seam);
    if (p.y < 1.59 && r2 < 0.066) m.alb *= 0.6;
    m.rough = 0.8; m.spec = 0.3;
  } else if (id < 7.5){
    vec3 q = p - HOUSE;
    m.alb = vec3(0.8, 0.75, 0.66)*(0.9 + 0.15*fbm3(vec3(q.x*40.0, q.y*5.0, q.z*40.0), 3)); m.rough = 0.6; m.spec = 0.5;
    vec2 uv = n.z > 0.5 ? q.xy : (n.x > 0.5 ? vec2(-q.z, q.y) : vec2(9.0));
    // window (warm light inside) with marker frame + cross, door outline
    vec2 w = abs(uv - vec2(0.1, 0.03)), dr = abs(uv - vec2(-0.1, -0.08));
    if (n.x > 0.5) w = abs(uv - vec2(0.0, 0.03));
    float win = max(w.x - 0.07, w.y - 0.06);
    float frame = 1.0 - smoothstep(0.005, 0.01, abs(win));
    float cross = (win < 0.0) ? 1.0 - smoothstep(0.004, 0.008, min(abs(uv.x - (n.x > 0.5 ? 0.0 : 0.1)), abs(uv.y - 0.03))) : 0.0;
    if (win < 0.0) { m.alb = vec3(0.9, 0.7, 0.35); m.emit = vec3(1.7, 1.05, 0.42); }
    float door = n.z > 0.5 ? max(dr.x - 0.055, dr.y - 0.14) : 9.0;
    float dline = 1.0 - smoothstep(0.004, 0.009, abs(door));
    float ink = max(max(frame, cross), dline);
    m.alb = mix(m.alb, vec3(0.03, 0.025, 0.02), ink); m.emit *= 1.0 - ink;
  } else if (id < 8.5){
    vec3 r = p - HOUSE;
    bool gable = abs(n.x) > 0.7;
    m.alb = gable ? kraft(p, 6.0)*(1.0 - 0.25*(1.0 - smoothstep(0.0, 0.01, abs(sin(r.y*TAU/0.05))))) : vec3(0.42, 0.07, 0.045)*(0.85 + 0.25*fbm3(p*vec3(5.0, 30.0, 30.0), 3));
    m.rough = gable ? 0.85 : 0.5; m.spec = gable ? 0.3 : 0.6;
  } else if (id < 9.5){
    m.alb = vec3(0.6, 0.45, 0.28)*(0.85 + 0.2*noise3(p*vec3(5.0, 80.0, 5.0))); m.rough = 0.55;
  } else if (id < 10.5){ cutout(m, p, n, vec3(0.1, 0.3, 0.07));
  } else if (id < 11.5){ cutout(m, p, n, vec3(0.95, 0.6, 0.06)); m.emit = vec3(0.12, 0.06, 0.0);
  } else if (id < 12.5){ cutout(m, p, n, vec3(0.85, 0.85, 0.82));
  } else {
    m.alb = vec3(0.82, 0.72, 0.5)*(0.92 + 0.12*fbm3(p*60.0, 2)); m.rough = 0.4; m.spec = 0.6; m.sss = 0.3; m.sssCol = vec3(1.0, 0.85, 0.6);
  }
  return m;
}
`;

const T = (s) => cue(s);
function cam(pos, tgt, fov = 30, aper = 0.08, focusAt = [0.1, 1.15, 0.5]) {
  return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - focusAt[0], pos[1] - focusAt[1], pos[2] - focusAt[2]) };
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
// o: { rot, sub, subSize, tape }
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
  ctx.fillStyle = '#24170c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((s, i) => ctx.fillText(s, 0, -h / 2 + size * 0.25 + lh * (i + 0.5)));
  if (sub) { ctx.font = `400 ${sub}px 'Caveat Brush'`; ctx.fillStyle = '#7a2a12'; ctx.fillText(o.sub, 0, h / 2 - sub * 0.85); }
  if (o.tape !== false) {
    ctx.save(); ctx.translate(0, -h / 2); ctx.rotate(0.06); ctx.fillStyle = 'rgba(236,222,186,0.82)';
    ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 6; ctx.fillRect(-size * 0.7, -size * 0.2, size * 1.4, size * 0.4); ctx.restore();
  }
  ctx.restore();
}
// white marker arrow, slightly wobbly
function marker(ctx, t, t0, t1, x0, y0, x1, y1, bend = 0.25) {
  const a = fade(t, t0, t1, 0.25), k = ease.out(clamp(inv(t0, t0 + 0.45, t))); if (a <= 0.001) return;
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, N = 24, pts = [];
  for (let i = 0; i <= N * k; i++) { const f = i / N; pts.push([(1 - f) * (1 - f) * x0 + 2 * f * (1 - f) * mx + f * f * x1, (1 - f) * (1 - f) * y0 + 2 * f * (1 - f) * my + f * f * y1]); }
  if (pts.length < 2) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#fff8ea'; ctx.fillStyle = '#fff8ea'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  if (k > 0.98) {
    const [ax, ay] = pts[pts.length - 1], [bx, by] = pts[pts.length - 3], ang = Math.atan2(ay - by, ax - bx);
    ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang - 2.6) * 30, ay + Math.sin(ang - 2.6) * 30); ctx.lineTo(ax, ay); ctx.lineTo(ax + Math.cos(ang + 2.6) * 30, ay + Math.sin(ang + 2.6) * 30); ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.look = {
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([3.1 - 0.3 * k, 2.7, 9.2 - 0.4 * k], [0.0, 1.05, 0.0], 30, 0.08), P: [t], V: [] };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.1, DURATION + 1, ['Where does Europe', 'hide its gas?'], W / 2, 230, 92, { rot: -0.025 });
    const c = project([0.05, 0.52, 0.5]);
    tag(ctx, t, 0.6, DURATION + 1, ['SALT CAVE'], 830, H * 0.9, 64, { rot: 0.04, sub: '1 km underground' });
    marker(ctx, t, 0.8, DURATION + 1, 780, H * 0.9 - 80, c[0] + 140, c[1] + 70, -0.2);
    const e = project([0.14, 1.95, 0.5]);
    tag(ctx, t, 1.0, DURATION + 1, ['pipe to', 'your home'], e[0] + 290, e[1] - 150, 50, { rot: 0.05 });
    marker(ctx, t, 1.2, DURATION + 1, e[0] + 180, e[1] - 110, e[0] + 50, e[1] - 10, 0.25);
  },
};
