// Real kit: "Scientists Found Blood in a Dinosaur?" (shorts/dino-blood). Four worlds picked by scene id:
//   0 fossil femur on a museum plinth (mineralised stone, cracks), optionally cut open to show the vascular canals
//   1 microscope view inside one canal (porous mineral wall, dark-red ellipsoid "cells")
//   2 a heme molecule (porphyrin ring with an iron centre; symmetry-folded so it is cheap), optional O2 docking
//   3 living blood: biconcave red cells (SSS) flowing past
'use strict';
RLKIT.accent = '#ff6a5a';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.45, vig: 0.36, grain: 0.018, sat: 1.06 };

RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 200
// uP: 0 time, 1 cut (0 none .. 1 cut open), 2 canal glow, 3 cells (0..1), 4 O2 dock (0 far .. 1 docked), 5 flow, 6 red trace glow (outro), 7 bone rot
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0;
  if (uScene == 1){
    if (i == 0){ vec3 d = vec3(0.0, 0.45, -0.6) - p; dist = length(d); L = d/dist; col = vec3(2.2, 1.9, 1.6)/(0.4 + dist*dist*0.25); soft = 6.0; }
    else if (i == 1){ vec3 d = vec3(0.3, -0.5, 3.0) - p; dist = length(d); L = d/dist; col = vec3(0.6, 0.35, 0.3)/(1.0 + dist*dist*0.1); soft = 6.0; }
    else { L = vec3(0.0, 1.0, 0.0); col = vec3(0.0); soft = 1.0; }
    return;
  }
  if (i == 0){ L = normalize(vec3(-0.35, 1.0, 0.35)); col = vec3(3.1, 2.8, 2.35); soft = 10.0; }
  else if (i == 1){ L = normalize(vec3(0.85, 0.35, -0.5)); col = vec3(0.9, 0.7, 0.55)*(uScene == 3 ? 0.4 : 1.0); soft = 6.0; }
  else { L = normalize(vec3(0.2, 0.3, 1.0)); col = vec3(0.25, 0.3, 0.38); soft = 6.0; }
}
vec3 ambient(vec3 n){ return (uScene == 3 ? vec3(0.06, 0.012, 0.012) : vec3(0.022, 0.02, 0.022))*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 col = mix(vec3(0.005, 0.0045, 0.004), vec3(0.03, 0.025, 0.022), smoothstep(-0.1, 0.7, d.y));
  if (uScene == 2) col = mix(vec3(0.002, 0.006, 0.01), vec3(0.01, 0.03, 0.045), smoothstep(-0.6, 0.8, d.y));
  if (uScene == 3) col = mix(vec3(0.05, 0.006, 0.006), vec3(0.16, 0.03, 0.025), smoothstep(-0.8, 0.8, d.y));
  if (uScene == 0) for (int i = 0; i < 10; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0 - 1.0)*1.4, h1(fi*3.0 + 1.0)*0.3 + 0.05, -1.0));
    col += vec3(1.0, 0.62, 0.3)*smoothstep(0.998, 0.999, dot(d, bd))*(0.2 + 0.4*h1(fi + 30.0));
  }
  if (BOUNCE == 1 || THRU > 0) col += vec3(4.0, 3.7, 3.3)*smoothstep(0.72, 0.8, dot(d, normalize(vec3(-0.35, 1.0, 0.35))));
  return col;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdSeg(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
// ---------- 0: femur
vec2 canalsYZ(vec2 yz, float rad){
  // canal centres on 3 rings in the cortical wall
  float a = atan(yz.y, yz.x), r = length(yz), best = 1e5, ring = 0.0;
  for (int k = 0; k < 3; k++){
    float n = 16.0 + 7.0*float(k), ci = floor(a/TAU*n + 0.5 + 0.5*float(k));
    float jr = h1(ci*7.0 + float(k)*131.0), ja = h1(ci*3.0 + float(k)*71.0 + 5.0);
    float rr = rad*(0.62 + 0.1*float(k) + 0.05*(jr - 0.5));
    float sa = (ci - 0.5*float(k) + 0.35*(ja - 0.5))*TAU/n;
    vec2 c = vec2(cos(sa), sin(sa))*rr;
    float d = length(yz - c) - (0.005 + 0.004*jr)*(rad/0.2);
    if (d < best){ best = d; ring = float(k); }
  }
  return vec2(best, ring);
}
vec2 femur(vec3 p){
  vec3 q = p - vec3(0.0, 0.33, 0.0); q.xz = rot(uP[7])*q.xz;
  float bend = 0.05*q.x*q.x; q.y += bend - 0.06;
  float sh = sdCyl(q.yxz, 0.13 + 0.035*q.x*q.x, 1.0);
  float hd = length(q - vec3(-1.12, 0.14, 0.04)) - 0.2;
  float tr = length(q - vec3(-0.98, -0.05, 0.12)) - 0.17;
  float c1 = sdEll(q - vec3(1.08, -0.02, 0.1), vec3(0.17, 0.2, 0.13)), c2 = sdEll(q - vec3(1.08, -0.02, -0.11), vec3(0.17, 0.2, 0.12));
  float d = smin(sh, smin(hd, tr, 0.12), 0.15); d = smin(d, min(c1, c2), 0.16);
  if (abs(d) < 0.03) d += 0.008*(fbm3(q*9.0, 3) - 0.5) + 0.0025*(noise3(q*40.0) - 0.5);
  vec2 r = vec2(d*0.9, 2.0);
  if (uP[1] > 0.0){
    float cx = mix(1.4, 0.1, uP[1]);
    r.x = max(r.x, q.x - cx);
    vec2 cn = canalsYZ(q.yz, 0.15);
    float med = length(q.yz) - 0.065;
    float cut = min(cn.x, med);
    if (q.x > cx - 0.25) r.x = max(r.x, -max(cut, q.x - cx - 1.0) );
  }
  return r;
}
// ---------- 1: canal interior (tube along z)
vec2 canal(vec3 p){
  float wall = 1.0 - length(p.xy) + 0.08*(fbm3(p*3.0, 4) - 0.5) + 0.03*noise3(p*12.0);
  vec2 r = vec2(wall*0.8, 4.0);
  for (int i = 0; i < 9; i++){
    if (float(i) >= uP[3]*9.0) break;
    float fi = float(i);
    vec3 c = vec3((h1(fi*3.1) - 0.5)*0.9, -0.62 + 0.12*h1(fi*5.7), 0.6*fi - 1.2);
    c.y = -sqrt(max(0.0, 0.82 - c.x*c.x)) + 0.12;
    vec3 q = p - c; q.xz = rot(h1(fi)*6.0)*q.xz; q.xy = rot((h1(fi*9.0) - 0.5)*0.6)*q.xy;
    r = opU(r, vec2(sdEll(q, vec3(0.13, 0.085, 0.1)), 5.0));
  }
  return r;
}
// ---------- 2: heme (molecule in the xz plane, 4-fold symmetry fold)
vec2 heme(vec3 p){
  vec3 q = p - vec3(0.0, 0.0, 0.0);
  float a = atan(q.z, q.x), sec = floor(a/(PI*0.5) + 0.5);
  q.xz = rot(sec*PI*0.5)*q.xz;
  vec2 r = vec2(length(p) - 0.27, 6.0);        // iron
  vec3 N = vec3(0.56, 0.0, 0.0), C0 = vec3(1.0, 0.0, 0.0);
  float atoms = length(q - N) - 0.15; float id = 7.0;
  vec3 v1 = C0 + 0.44*vec3(cos(1.885), 0.0, sin(1.885)), v2 = C0 + 0.44*vec3(cos(0.628), 0.0, sin(0.628));
  vec3 v3 = C0 + 0.44*vec3(cos(-0.628), 0.0, sin(-0.628)), v4 = C0 + 0.44*vec3(cos(-1.885), 0.0, sin(-1.885));
  vec3 m1 = vec3(1.06, 0.0, 1.06), m2 = vec3(1.06, 0.0, -1.06);
  vec3 s1 = v2 + vec3(0.38, 0.0, 0.22), s2 = v3 + vec3(0.38, 0.0, -0.22);
  float carb = min(min(length(q - v1), length(q - v2)), min(length(q - v3), length(q - v4))) - 0.14;
  carb = min(carb, min(length(q - m1), length(q - m2)) - 0.14);
  carb = min(carb, min(length(q - s1), length(q - s2)) - 0.12);
  float bonds = min(min(sdSeg(q, N, v1, 0.045), sdSeg(q, v1, v2, 0.045)), min(sdSeg(q, v2, v3, 0.045), sdSeg(q, v3, v4, 0.045)));
  bonds = min(bonds, min(sdSeg(q, v4, N, 0.045), sdSeg(q, vec3(0.0), N, 0.04)));
  bonds = min(bonds, min(sdSeg(q, v1, m1, 0.045), sdSeg(q, v4, m2, 0.045)));
  bonds = min(bonds, min(sdSeg(q, v2, s1, 0.04), sdSeg(q, v3, s2, 0.04)));
  r = opU(r, vec2(atoms, 7.0)); r = opU(r, vec2(carb, 8.0)); r = opU(r, vec2(bonds, 9.0));
  // O2 docking from above
  float oy = mix(2.2, 0.62, uP[4]);
  float o2 = min(length(p - vec3(-0.1, oy, 0.0)) - 0.16, length(p - vec3(0.14, oy + 0.2, 0.0)) - 0.16);
  o2 = min(o2, sdSeg(p, vec3(-0.1, oy, 0.0), vec3(0.14, oy + 0.2, 0.0), 0.05));
  if (uP[4] > 0.0) r = opU(r, vec2(o2, 10.0));
  return r;
}
// ---------- 3: blood flow
float rbc(vec3 q){ float r = length(q.xz); float d = sdEll(q, vec3(0.5, 0.17, 0.5)); return (d + 0.09*smoothstep(0.32, 0.0, r))*0.8; }
vec2 blood(vec3 p){
  vec3 q = p - vec3(uP[0]*uP[5], 0.0, 0.0);
  float cell = 1.35; vec3 id = floor(q/cell); vec3 f = q - (id + 0.5)*cell;
  ivec3 ii = ivec3(id);
  float best = 1e5;
  vec3 o = (vec3(h3(ii), h3(ii + 5), h3(ii + 9)) - 0.5)*0.4;
  vec3 c = f - o; float a = h3(ii + 17)*6.28 + uP[0]*0.5*(h3(ii + 3) - 0.5);
  c.xy = rot(a)*c.xy; c.yz = rot(h3(ii + 21)*3.0)*c.yz;
  best = rbc(c);
  best = min(best, cell*0.42);
  return vec2(max(best, -(14.0 - abs(p.z))), 11.0);
}
vec2 map(vec3 p){
  if (uScene == 1) return canal(p);
  if (uScene == 2) return heme(p);
  if (uScene == 3) return blood(p);
  vec2 r = vec2(p.y, 1.0);
  float plinth = sdBox(p - vec3(0.0, 0.0, 0.0), vec3(1.7, 0.08, 0.7)) - 0.01;
  r = opU(r, vec2(plinth, 3.0));
  r = opU(r, femur(p));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){ m.alb = vec3(0.02)*(0.8 + 0.4*fbm3(p*2.0, 3)); m.rough = 0.5; }
  else if (id < 2.5){
    vec3 q = p - vec3(0.0, 0.33, 0.0); q.xz = rot(uP[7])*q.xz;
    float g = fbm3(q*5.0, 5), g2 = fbm3(q*vec3(2.0, 18.0, 18.0), 4), crack = 0.5*smoothstep(0.006, 0.0, abs(fbm3(q*vec3(2.5, 7.0, 7.0), 4) - 0.5));
    m.alb = mix(vec3(0.16, 0.11, 0.075), vec3(0.42, 0.32, 0.22), g)*(0.8 + 0.35*g2)*(1.0 - 0.75*crack);
    m.alb = mix(m.alb, vec3(0.3, 0.29, 0.27), smoothstep(0.6, 0.75, fbm3(q*3.0 + 9.0, 3))*0.6); m.rough = 0.7 - 0.25*g2; m.spec = 0.5;
    float cx = mix(1.4, 0.1, uP[1]);
    if (uP[1] > 0.0 && q.x > cx - 0.004){   // the cut face: polished cortical bone, canal walls
      m.alb = mix(vec3(0.62, 0.52, 0.38), vec3(0.75, 0.66, 0.5), fbm3(q*30.0, 3)); m.rough = 0.35; m.spec = 0.8;
      float med = length(q.yz) - 0.09; if (med < 0.03) m.alb *= 0.5 + 0.5*fbm3(q*60.0, 3);
    }
    vec2 cn = canalsYZ(q.yz, 0.15);
    float near = smoothstep(0.008, -0.002, cn.x)*(uP[1] > 0.0 ? step(mix(1.4, 0.1, uP[1]) - 0.03, q.x) : 0.0);
    m.emit = vec3(1.4, 0.18, 0.1)*near*uP[2] + vec3(1.0, 0.15, 0.08)*near*uP[6]*(0.6 + 0.4*sin(uP[0]*3.0 + q.x*10.0));
  } else if (id < 3.5){ m.alb = vec3(0.05, 0.048, 0.046)*(0.85 + 0.3*fbm3(p*8.0, 3)); m.rough = 0.3; m.spec = 0.7; }
  else if (id < 4.5){
    float g = fbm3(p*4.0, 5), pores = smoothstep(0.55, 0.7, noise3(p*18.0));
    m.alb = mix(vec3(0.45, 0.36, 0.26), vec3(0.7, 0.6, 0.45), g)*(1.0 - 0.6*pores); m.rough = 0.7; m.sss = 0.3; m.sssCol = vec3(1.0, 0.8, 0.6);
  } else if (id < 5.5){ m.alb = vec3(0.32, 0.06, 0.04)*(0.8 + 0.4*fbm3(p*20.0, 3)); m.rough = 0.45; m.sss = 0.5; m.sssCol = vec3(1.0, 0.3, 0.2); m.emit = vec3(0.3, 0.03, 0.02)*uP[2]; }
  else if (id < 6.5){ m.alb = vec3(1.0, 0.55, 0.25); m.metal = 0.9; m.rough = 0.22; m.emit = vec3(0.5, 0.18, 0.05)*uP[2]; }
  else if (id < 7.5){ m.alb = vec3(0.2, 0.38, 1.0); m.rough = 0.25; m.spec = 0.9; }
  else if (id < 8.5){ m.alb = vec3(0.32, 0.33, 0.35); m.rough = 0.3; m.spec = 0.9; }
  else if (id < 9.5){ m.alb = vec3(0.75, 0.75, 0.78); m.rough = 0.35; }
  else if (id < 10.5){ m.alb = vec3(1.0, 0.12, 0.1); m.rough = 0.25; m.sss = 0.4; m.sssCol = vec3(1.0, 0.3, 0.3); }
  else { m.alb = vec3(0.75, 0.06, 0.05); m.rough = 0.32; m.spec = 0.8; m.sss = 0.9; m.sssCol = vec3(1.0, 0.25, 0.18); }
  return m;
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0.02) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const P = (t, o = {}) => [t, o.cut ?? 0, o.glow ?? 0, o.cells ?? 0, o.o2 ?? 0, o.flow ?? 0.6, o.trace ?? 0, o.rot ?? 0];
const orbit = (r, a, y, tgt) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];
// Brazil map card (2D) with a pin on Ceara
function brazilCard(ctx, t, t0, t1) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.6, t))), cx = W / 2, cy = 1230;
  card(ctx, cx, cy, 560, 300, a * k, { r: 26 });
  ctx.save(); ctx.globalAlpha = a * k; ctx.translate(cx - 150, cy + 10); ctx.scale(1.25, 1.25);
  const pts = [[0, -95], [40, -92], [75, -80], [100, -60], [108, -40], [96, -20], [80, 5], [70, 35], [50, 60], [30, 85], [10, 100], [-5, 92], [-15, 70], [-30, 55], [-55, 45], [-80, 25], [-95, 5], [-92, -20], [-75, -40], [-55, -55], [-30, -70]];
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = RLKIT.accent; ctx.beginPath(); ctx.arc(82, -62, 7 + 2 * Math.sin(t * 6), 0, TAU); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalAlpha = a * k; ctx.textAlign = 'left'; font(ctx, 46, 800); ctx.fillStyle = '#fff'; ctx.fillText('Aratasaurus', cx - 20, cy - 40);
  font(ctx, 32, 600); ctx.fillStyle = RLKIT.accent; ctx.fillText('meat eater · Ceará, Brazil', cx - 20, cy + 10);
  font(ctx, 28, 500); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('~115 million years old', cx - 20, cy + 55); ctx.restore();
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('roar', 0.1); S('stamp', T('hundred and fifteen')); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { id: 0, cam: cam(orbit(5.8 - 0.8 * k, 0.5 - 0.25 * k, 1.7 - 0.2 * k, [0, 0.35, 0]), [0, 0.42, 0], 34, 0.025), P: P(t, { rot: 0.9 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, 0.15, sc.T.end + 0.3, 'BLOOD IN A', W / 2, 270, 84, { ls: '5px' });
    title(ctx, t, 0.35, sc.T.end + 0.3, 'DINOSAUR?', W / 2, 380, 110, { ls: '6px', col: RLKIT.accent });
    stamp(ctx, t, T('hundred and fifteen'), sc.T.end + 0.25, '115,000,000 YEARS', W / 2, 1230, { size: 58, col: '#ffd7a0', rot: -0.03 });
  },
};
RLKIT.scenes.arata = {
  sfx(sc, S) { S('roar', T('meat eater') - 0.1); S('ding', T('Aratasaurus')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4));
    return { id: 0, cam: cam(orbit(5.2, -0.5 + 0.4 * k, 1.6 + 0.2 * k, [0.1, 0.35, 0]), [0.1, 0.05, 0], 34, 0.02), P: P(t, { rot: 0.9 }) };
  },
  ui(ctx, sc, t) { brazilCard(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3); },
};
RLKIT.scenes.tunnels = {
  sfx(sc, S) { S('scan', sc.T.at + 0.2); S('ding', T('tiny tunnels')); },
  gl(sc, t, lt) {
    const cut = E(t, sc.T.at + 0.1, sc.T.at + 1.2), k = ease.inOut(clamp(lt / 4));
    const pos = [1.9 * (1 - k), lerp(1.0, 0.42, k), lerp(2.2, 1.2, k)];
    return { id: 0, cam: cam(pos, [0, 0.39, 0.1], 34, 0.006),
      P: P(t, { cut, glow: E(t, T('blood vessels') - 0.3, T('blood vessels') + 0.4), rot: Math.PI / 2 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('tiny tunnels') - 0.1, sc.T.end + 0.3, 'TINY TUNNELS', W / 2, 270, 90, { ls: '6px' });
    title(ctx, t, T('blood vessels') - 0.1, sc.T.end + 0.3, 'where blood vessels ran', W / 2, 380, 56, { col: RLKIT.accent });
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.at + 1.6, sc.T.end - 0.2],
};
RLKIT.scenes.cells = {
  sfx(sc, S) { S('zoom', sc.T.at); S('blip', T('round shapes')); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { id: 1, cam: cam([0.0, 0.05, -2.6 + 0.9 * k], [0.0, -0.45, 0.4], 50, 0.03), P: P(t, { cells: E(t, T('round shapes') - 0.5, T('round shapes') + 0.6), glow: 0.4 }) };
  },
  ui(ctx, sc, t) {
    // microscope reticle
    const a = fade(t, sc.T.at, sc.T.end + 0.3); ctx.save(); ctx.globalAlpha = a * 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W / 2, H * 0.52, 470, 0, TAU); ctx.stroke(); for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 50, H * 0.52 + 440); ctx.lineTo(W / 2 + i * 50, H * 0.52 + (i % 2 ? 420 : 400)); ctx.stroke(); }
    font(ctx, 26, 600); ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.fillText('×4000', W / 2 + 440, H * 0.52 + 380); ctx.restore();
    title(ctx, t, T('round shapes') - 0.1, sc.T.end + 0.3, 'TINY ROUND SHAPES', W / 2, 270, 78, { ls: '4px', maxW: 1000 });
    title(ctx, t, T('size of blood') - 0.1, sc.T.end + 0.3, 'the size of blood cells', W / 2, 375, 56, { col: RLKIT.accent });
  },
};
RLKIT.scenes.heme = {
  sfx(sc, S) { S('scan', sc.T.at + 0.1); S('stamp', T('found heme')); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    return { id: 2, cam: cam([Math.sin(0.3 * t) * 4.6, 2.6 + 0.5 * k, Math.cos(0.3 * t) * 4.6 + 1.2 * (1 - k)], [0, 0.1, 0], 38, 0.02), P: P(t, { glow: E(t, T('found heme') - 0.2, T('found heme') + 0.5) }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'CHEMISTRY TEST', W / 2, 270, 74, { ls: '5px' });
    stamp(ctx, t, T('found heme'), sc.T.end + 0.25, 'HEME', W / 2, 400, { size: 110, col: RLKIT.accent });
    const p = project([0, 0, 0]);
    callout(ctx, t, T('found heme') + 0.3, sc.T.end + 0.3, 'iron', W * 0.72, 1300, p[0], p[1], { below: true });
  },
};
RLKIT.scenes.red = {
  sfx(sc, S) { S('drip', T('carries oxygen')); S('ding', T('makes it red')); },
  gl(sc, t, lt) {
    const flow = lt > 2.0;
    if (!flow) return { id: 2, cam: cam([2.2, 1.6, 3.2], [0, 0.4, 0], 36, 0.02), P: P(t, { o2: E(t, T('carries oxygen') - 0.2, T('carries oxygen') + 0.8), glow: 0.6 }) };
    const k = ease.out(clamp((lt - 2) / 4));
    return { id: 3, cam: cam([0, 0.2, 6.5 - 1.2 * k], [0, 0, 0], 40, 0.06), P: P(t, { flow: 0.8 }) };
  },
  ui(ctx, sc, t, lt) {
    title(ctx, t, T('carries oxygen') - 0.1, sc.T.end + 0.3, 'CARRIES OXYGEN', W / 2, 270, 80, { ls: '5px', maxW: 1000 });
    title(ctx, t, T('makes it red') - 0.1, sc.T.end + 0.3, '…and makes blood red', W / 2, 375, 56, { col: RLKIT.accent });
    if (lt < 2.0) { const p = project([0.02, 0.75, 0]); callout(ctx, t, T('carries oxygen') + 0.2, sc.T.at + 2.0, 'O₂', W * 0.3, 1250, p[0], p[1], { below: true }); }
  },
  review: (sc) => [sc.T.at + 1.2, sc.T.at + 2.8, sc.T.end - 0.2],
};
RLKIT.scenes.caveat = {
  sfx(sc, S) { S('buzz', T('living blood')); S('stamp', T('Jurassic Park')); S('blip', T('convinced')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { id: 0, cam: cam(orbit(4.2 - 0.4 * k, 0.7 - 0.6 * k, 1.35, [0, 0.35, 0]), [0, 0.38, 0], 34, 0.025), P: P(t, { rot: 0.9, cut: 0.25, glow: 0.3 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('living blood') - 0.1, sc.T.end + 0.3, 'NOT LIVING BLOOD', W / 2, 270, 80, { ls: '4px', maxW: 1000 });
    stamp(ctx, t, T('Jurassic Park'), sc.T.end + 0.25, 'NO JURASSIC PARK', W / 2, 400, { size: 62 });
    title(ctx, t, T('chemical traces') - 0.1, sc.T.end + 0.3, 'just chemical traces', W / 2, 1180, 54, { col: RLKIT.accent });
    title(ctx, t, T('convinced') - 0.15, sc.T.end + 0.3, 'some experts: not convinced yet', W / 2, 1260, 44, { col: '#d9d2c8' });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('riser', T('fingerprint') - 0.6); S('stamp', T('fingerprint')); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { id: 0, cam: cam(orbit(4.0 + 0.6 * k, 0.45 - 0.25 * k, 1.3 + 0.3 * k, [0, 0.35, 0]), [0, 0.38, 0], 34, 0.025), P: P(t, { rot: 0.9, cut: 0.25, trace: E(t, T('fingerprint') - 0.8, T('fingerprint') + 0.3) }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, 'IF IT HOLDS UP…', W / 2, 270, 74, { ls: '4px' });
    title(ctx, t, T('fingerprint') - 0.15, DURATION + 1, 'A BLOOD FINGERPRINT', W / 2, 380, 76, { ls: '3px', col: RLKIT.accent, maxW: 1000 });
  },
};
