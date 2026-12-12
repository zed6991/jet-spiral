// Real kit: "What If Humans Were Twice as Tall?" (shorts/giant-humans). Photoreal wooden artist's mannequins (maple
// segments, ball joints, walk cycle, a fall pivot, optional steel leg braces, red stress glow) in a warm studio sweep,
// plus maple blocks and columns that show the square-cube law (1 cube vs 8; 1 column vs 4), and apples for food.
'use strict';
RLKIT.accent = '#ffd166';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.38, vig: 0.3, grain: 0.016, sat: 1.06 };

RLKIT.glsl = `
#define MAXT 80.0
#define STEPS 220
// uV[0..1] figures (x, z, scale, yaw); uV[2..3] (walk phase, fall angle, braces, stress glow)
// uP: 0 cubes on, 1 big-cube build 0..1, 2 columns height, 3 apples count, 4 time, 5 heart glow, 6 column stress, 7 floor tint
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.55)); col = vec3(2.8, 2.6, 2.3); dist = 60.0; soft = 7.0; }
  else { L = normalize(vec3(0.7, 0.4, -0.6)); col = vec3(1.0, 1.1, 1.3); dist = 60.0; soft = 9.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.07, 0.065, 0.06), vec3(0.2, 0.19, 0.18), 0.5 + 0.5*n.y); }
float box2(vec2 q, vec2 b, float s){ vec2 d = abs(q) - b; return 1.0 - smoothstep(-s, s, max(d.x, d.y)); }
float softbox(vec3 d, vec3 c, vec2 size, float s){
  float k = dot(d, c); if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(abs(c.y) > 0.9 ? vec3(0.0,0.0,1.0) : vec3(0.0,1.0,0.0), c)); vec3 u = cross(c, r);
  return box2(vec2(dot(d, r), dot(d, u))/k, size, s);
}
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.16, 0.15, 0.14), vec3(0.34, 0.33, 0.31), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1){
    c += vec3(4.5)*softbox(d, normalize(vec3(-0.5, 0.8, 0.55)), vec2(0.35, 0.3), 0.05);
    c += vec3(2.0)*softbox(d, normalize(vec3(0.8, 0.3, -0.4)), vec2(0.1, 0.6), 0.03);
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float seg(vec3 q, vec3 a, vec3 b, float r0, float r1){ vec3 pa = q - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - mix(r0, r1, h); }
vec3 dirA(float a){ return vec3(0.0, -cos(a), sin(a)); }
// mannequin in local space (1.7 tall). part: 1 wood, 2 joint, 3 brace metal
float figure(vec3 q, vec4 b, out float part){
  part = 1.0;
  float ph = b.x, sw = 0.42*sin(ph), kn = 0.55*max(0.0, sin(ph + 1.3)), kn2 = 0.55*max(0.0, sin(ph + 1.3 + PI));
  float d = 1e5, j = 1e5, m = 1e5;
  // torso
  d = min(d, sdEll(q - vec3(0.0, 1.3, 0.0), vec3(0.17, 0.19, 0.105)));
  d = min(d, seg(q, vec3(0.0, 1.08, 0.0), vec3(0.0, 1.2, 0.0), 0.085, 0.1));
  d = min(d, sdEll(q - vec3(0.0, 0.98, 0.0), vec3(0.155, 0.1, 0.095)));
  d = min(d, seg(q, vec3(0.0, 1.47, 0.0), vec3(0.0, 1.56, 0.01), 0.04, 0.035));
  d = min(d, sdEll(q - vec3(0.0, 1.65, 0.015), vec3(0.085, 0.11, 0.095)));
  j = min(j, length(q - vec3(0.0, 1.13, 0.0)) - 0.075);
  // legs
  for (int s = 0; s < 2; s++){
    float sg = s == 0 ? 1.0 : -1.0;
    float a = sg*sw, k = s == 0 ? kn : kn2;
    vec3 H = vec3(0.09*sg, 0.93, 0.0), K = H + dirA(a)*0.44, A = K + dirA(a - k)*0.44;
    d = min(d, seg(q, H, K, 0.065, 0.048));
    d = min(d, seg(q, K, A, 0.045, 0.032));
    d = min(d, sdEll(q - (A + vec3(0.0, -0.03, 0.06)), vec3(0.045, 0.03, 0.1)));
    j = min(j, min(length(q - H) - 0.06, length(q - K) - 0.05));
    j = min(j, length(q - A) - 0.035);
    if (b.z > 0.0){
      for (int t = 0; t < 2; t++){
        float ox = t == 0 ? 0.062 : -0.062;
        m = min(m, seg(q, K + vec3(ox, 0.02, 0.0), A + vec3(ox, 0.05, 0.0), 0.011, 0.011));
        m = min(m, seg(q, H + vec3(ox*1.25, -0.05, 0.0), K + vec3(ox, 0.05, 0.0), 0.011, 0.011));
      }
      vec3 bq = q - mix(K, A, 0.6); m = min(m, max(abs(length(bq.xz) - 0.05) - 0.008, abs(bq.y) - 0.02));
      bq = q - mix(H, K, 0.55); m = min(m, max(abs(length(bq.xz) - 0.066) - 0.008, abs(bq.y) - 0.02));
    }
  }
  // arms
  for (int s = 0; s < 2; s++){
    float sg = s == 0 ? 1.0 : -1.0;
    float a = -sg*sw*0.8;
    vec3 S = vec3(0.205*sg, 1.42, 0.0), E = S + normalize(dirA(a) + vec3(0.12*sg, 0.0, 0.0))*0.29, Wr = E + dirA(a + 0.25)*0.27;
    d = min(d, seg(q, S, E, 0.042, 0.034));
    d = min(d, seg(q, E, Wr, 0.032, 0.026));
    d = min(d, sdEll(q - (Wr + vec3(0.0, -0.07, 0.01)), vec3(0.03, 0.075, 0.045)));
    j = min(j, min(length(q - S) - 0.05, length(q - E) - 0.038));
  }
  float r = min(d, min(j, m));
  if (j <= r + 1e-5) part = 2.0;
  if (m <= r + 1e-5) part = 3.0;
  return r;
}
vec3 figLocal(vec3 p, int i, out float sc){
  vec4 a = uV[i], b = uV[2 + i];
  vec3 q = p - vec3(a.x, 0.0, a.y); q.xz = rot(a.w)*q.xz;
  q.yz = rot(b.y)*q.yz;          // fall forward about the feet
  sc = a.z; return q/a.z;
}
// maple blocks: a single cube (left) and an 8-cube 2x2x2 assembly (right), optionally on columns
const float CB = 0.5;
float cube(vec3 q){ return sdBox(q, vec3(CB*0.5 - 0.012)) - 0.01; }
float blocks(vec3 p, out float stressK){
  stressK = 0.0;
  if (uP[0] <= 0.0) return 1e5;
  float lift = uP[2];
  float d = cube(p - vec3(-0.9, CB*0.5 + lift, 0.0));
  for (int k = 0; k < 8; k++){
    float fk = float(k);
    float show = clamp(uP[1]*8.0 - fk, 0.0, 1.0); if (show <= 0.0) continue;
    vec3 o = vec3(mod(fk, 2.0), floor(mod(fk/4.0, 2.0)), floor(mod(fk/2.0, 2.0)))*CB;
    float drop = (1.0 - show)*(1.0 - show)*1.2;
    d = min(d, cube(p - vec3(0.65, CB*0.5 + lift + drop, -0.25) - o + vec3(0.0, 0.0, 0.0)));
  }
  if (lift > 0.0){
    float c1 = sdCyl(p - vec3(-0.9, lift*0.5, 0.0), 0.11, lift*0.5);
    float c4 = 1e5;
    for (int k = 0; k < 4; k++){ vec2 o = vec2(mod(float(k), 2.0), floor(float(k)/2.0))*CB; c4 = min(c4, sdCyl(p - vec3(0.65 + o.x, lift*0.5, -0.25 + o.y), 0.11, lift*0.5)); }
    if (c4 < d && c4 < c1) stressK = 1.0;
    d = min(d, min(c1, c4));
  }
  return d;
}
float apple(vec3 q){
  float r = length(q.xz), a = atan(q.z, q.x);
  float d = length(vec3(q.x, q.y*1.1, q.z)) - 0.5;
  d += 0.16*exp(-r*r*22.0)*smoothstep(0.0, 0.3, q.y);
  d += 0.08*exp(-r*r*30.0)*smoothstep(0.0, -0.3, q.y);
  return min(d*0.8, seg(q, vec3(0.0, 0.3, 0.0), vec3(0.05, 0.6, 0.02), 0.02, 0.016));
}
float apples(vec3 p){
  if (uP[3] <= 0.0) return 1e5;
  float best = 1e5;
  for (int i = 0; i < 5; i++){
    float s = clamp(uP[3] - float(i), 0.0, 1.0); if (s <= 0.0) continue;
    float sc = 0.34*(0.6 + 0.4*s);
    vec3 c = vec3(-1.12 + float(i)*0.56, 0.45*sc + (1.0 - s)*0.8, 1.0);
    best = min(best, apple((p - c)/sc)*sc);
  }
  return best;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  for (int i = 0; i < 2; i++){
    if (uV[i].z <= 0.0) continue;
    float sc; vec3 q = figLocal(p, i, sc);
    float bd = sdBox(q - vec3(0.0, 0.9, 0.05), vec3(0.45, 0.95, 0.45));
    if (bd > 0.2){ r.x = min(r.x, bd*sc); continue; }
    float part; float d = figure(q, uV[2 + i], part)*sc;
    if (d < r.x) r = vec2(d, 10.0 + float(i)*10.0 + part);
  }
  float sk; float bl = blocks(p, sk); if (bl < r.x) r = vec2(bl, sk > 0.5 ? 5.0 : 4.0);
  r = opU(r, vec2(apples(p), 6.0));
  return r;
}
vec3 maple(vec3 g){
  float grain = fbm3(vec3(g.x*3.0, g.y*40.0, g.z*3.0), 4);
  float rings = 0.5 + 0.5*sin(grain*14.0 + g.y*6.0);
  return mix(vec3(0.72, 0.5, 0.3), vec3(0.86, 0.66, 0.42), rings*0.6 + 0.2*grain);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    m.alb = mix(vec3(0.42, 0.4, 0.38), vec3(0.5, 0.42, 0.36), uP[7]); m.rough = 0.55; m.spec = 0.6;
  } else if (id < 5.5){
    m.alb = maple(p*vec3(1.0, 0.25, 1.0) + vec3(0.0, 0.0, floor(p.x/CB)*3.1)); m.rough = 0.42;
    if (id > 4.5) m.emit = vec3(1.0, 0.15, 0.05)*uP[6]*(0.6 + 0.4*sin(uP[4]*8.0));
  } else if (id < 6.5){
    m.alb = vec3(0.62, 0.05, 0.04); m.rough = 0.12; m.spec = 1.0; m.sss = 0.3; m.sssCol = vec3(1.0, 0.4, 0.3);
    if (p.y > 0.0 && fract(p.y*20.0) < 0.0) m.alb = vec3(0.2);
  } else {
    int i = id < 20.0 ? 0 : 1;
    float part = id - (i == 0 ? 10.0 : 20.0);
    float sc; vec3 q = figLocal(p, i, sc);
    vec4 b = uV[2 + i];
    if (part < 1.5){ m.alb = maple(q*vec3(1.0, 0.6, 1.0)*1.6); m.rough = 0.38; m.spec = 0.8; }
    else if (part < 2.5){ m.alb = vec3(0.42, 0.27, 0.15); m.rough = 0.3; }
    else { m.alb = vec3(0.75, 0.76, 0.78); m.metal = 1.0; m.rough = 0.25; }
    m.sss = 0.15; m.sssCol = vec3(1.0, 0.7, 0.4);
    if (b.w > 0.0 && q.y < 0.95 && part < 2.5) m.emit = vec3(1.0, 0.12, 0.04)*b.w*(0.55 + 0.45*sin(uP[4]*7.0))*smoothstep(0.95, 0.2, q.y);
    float hg = uP[5]*smoothstep(0.16, 0.0, length(q - vec3(0.03, 1.32, 0.08)));
    m.emit += vec3(1.0, 0.1, 0.12)*hg*1.5*(0.5 + 0.5*pow(abs(sin(uP[4]*3.6)), 6.0));
  }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0.03) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// figures: [{x, z, s, yaw, walk, fall, brace, stress}]
function V(figs = []) {
  const v = []; for (let i = 0; i < 16; i++) v[i] = [0, 0, 0, 0];
  figs.forEach((f, i) => { v[i] = [f.x ?? 0, f.z ?? 0, f.s ?? 1, f.yaw ?? 0]; v[2 + i] = [f.walk ?? 0, f.fall ?? 0, f.brace ? 1 : 0, f.stress ?? 0]; });
  return v;
}
const P = (o = {}, t = 0) => [o.cubes ?? 0, o.build ?? 0, o.cols ?? 0, o.apples ?? 0, t, o.heart ?? 0, o.cstress ?? 0, o.tint ?? 0];
function ruler(ctx, t, t0, t1, x, yBot, yTop, label) {
  const a = fade(t, t0, t1); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.8, t))), yt = lerp(yBot, yTop, k);
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(x, yBot); ctx.lineTo(x, yt); ctx.moveTo(x - 18, yBot); ctx.lineTo(x + 18, yBot); ctx.moveTo(x - 18, yt); ctx.lineTo(x + 18, yt); ctx.stroke();
  ctx.restore();
  shadowText(ctx, label, x, yt - 40, 46, RLKIT.accent, { weight: 800 });
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', T('twice') - 0.8); S('stamp', T('tall')); },
  gl(sc, t, lt) {
    const g = E(t, T('twice') - 0.2, T('tall') + 0.6), s = 1 + g;
    return { cam: cam([0.9, 0.9 + 0.95 * g, 5.2 + 4.2 * g], [0, 0.95 * s, 0], 34, 0.03), P: P({}, t), V: V([{ x: 0, z: 0, s, walk: t * 4.2 * (1 - g), yaw: -0.3 }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, 0.2, sc.T.end + 0.3, 'WHAT IF HUMANS WERE', W / 2, 270, 64, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('twice') - 0.1, sc.T.end + 0.3, 'TWICE AS TALL?', W / 2, 380, 104, { col: RLKIT.accent, ls: '3px', maxW: 1000 });
  },
};
RLKIT.scenes.tall = {
  sfx(sc, S) { S('ding', T('three')); S('blip', T('awesome')); },
  gl(sc, t, lt) {
    return { cam: cam([0.3, 2.0, 10.5], [0, 1.75, 0], 34, 0.02), P: P({}, t), V: V([{ x: -0.85, z: 0.2, s: 1, yaw: 0.25 }, { x: 0.6, z: -0.2, s: 2, yaw: -0.2 }]) }; },
  ui(ctx, sc, t) {
    const a = project([-1.45, 0.0, 0.2]), a2 = project([-1.45, 1.7, 0.2]), b = project([1.55, 0.0, -0.2]), b2 = project([1.55, 3.4, -0.2]);
    ruler(ctx, t, sc.T.at + 0.2, sc.T.end + 0.3, a[0], a[1], a2[1], '1.7 m');
    ruler(ctx, t, T('three') - 0.3, sc.T.end + 0.3, b[0], b[1], b2[1], '3.4 m');
    title(ctx, t, T('awesome') - 0.1, sc.T.end + 0.3, 'SOUNDS AWESOME?', W / 2, 270, 76, { ls: '3px' });
  },
};
RLKIT.scenes.problem = {
  sfx(sc, S) { S('stamp', T('problem')); },
  gl(sc, t, lt) {
    return { cam: cam([1.2 - 0.3 * lt / 2, 0.4, 5.4], [0, 2.4, 0], 40, 0.02), P: P({}, t), V: V([{ x: 0, z: 0, s: 2, yaw: -0.15 }]) }; },
  ui(ctx, sc, t) { stamp(ctx, t, T('problem'), sc.T.end + 0.3, "HERE'S THE PROBLEM", W / 2, 1180, { size: 62 }); },
};
RLKIT.scenes.weight = {
  sfx(sc, S) { S('blip', T('height')); for (let k = 0; k < 8; k++) S('blip', T('eight') - 0.6 + k * 0.1, { gain: -24 }); S('stamp', T('weight')); },
  gl(sc, t, lt) {
    return { cam: cam([0.15 + 0.4 * lt / 4, 2.6, 8.2], [0.15, 0.55, 0], 34, 0.03), P: P({ cubes: 1, build: E(t, T('eight') - 0.7, T('eight') + 0.2) }, t), V: V() }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, '2× TALLER', W / 2, 270, 90, { ls: '4px' });
    title(ctx, t, T('eight') - 0.1, sc.T.end + 0.3, '= 8× HEAVIER', W / 2, 390, 100, { col: '#ff6b6b', ls: '3px' });
    const p1 = project([-0.9, 0.75, 0]), p8 = project([0.9, 1.25, -0.25]);
    title(ctx, t, sc.T.at + 0.3, sc.T.end + 0.3, '×1', p1[0], p1[1] - 50, 60);
    title(ctx, t, T('eight'), sc.T.end + 0.3, '×8', p8[0], p8[1] - 50, 60, { col: '#ff6b6b' });
  },
};
RLKIT.scenes.bones = {
  sfx(sc, S) { S('whoosh', T('bones') - 0.2); S('ding', T('four')); S('buzz', T('stress')); S('stamp', T('stress') + 0.2); },
  gl(sc, t, lt) {
    const cols = 1.1 * E(t, T('bones') - 0.3, T('bones') + 0.8);
    return { cam: cam([0.15, 2.4, 8.6], [0.15, 1.05, 0], 34, 0.03), P: P({ cubes: 1, build: 1, cols, cstress: E(t, T('stress') - 0.3, T('stress') + 0.3) }, t), V: V() }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'BONES: ONLY 4× STRONGER', W / 2, 270, 64, { ls: '2px', maxW: 1000 });
    title(ctx, t, T('stress') - 0.1, sc.T.end + 0.3, '2× THE STRESS', W / 2, 380, 96, { col: '#ff6b6b', ls: '3px' });
    const p1 = project([-0.9, 0.2, 0.15]), p4 = project([0.9, 0.2, 0.3]);
    title(ctx, t, T('four') - 0.2, sc.T.end + 0.3, '1 bone', p1[0], p1[1] + 50, 44);
    title(ctx, t, T('four') - 0.1, sc.T.end + 0.3, '4× bone', p4[0], p4[1] + 50, 44, { col: RLKIT.accent });
  },
};
RLKIT.scenes.trip = {
  sfx(sc, S) { S('whooshDown', T('falls') - 0.3); S('boom', T('behind') + 0.0, { gain: -10 }); },
  gl(sc, t, lt) {
    const f = Math.pow(clamp(inv(T('falls') - 0.3, T('falls') + 0.65, t)), 2.2) * 1.45;
    return { cam: cam([6.8, 3.2, 8.4], [0, 0.9, 1.3], 36, 0.02), P: P({}, t), V: V([{ x: 0, z: -0.6, s: 2, yaw: 0.0, fall: f }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('falls') - 0.1, sc.T.end + 0.3, 'FALLS 2× AS HIGH', W / 2, 270, 80, { ls: '3px', maxW: 1000 });
    title(ctx, t, T('behind') - 0.1, sc.T.end + 0.3, 'WITH 8× THE WEIGHT', W / 2, 380, 72, { col: '#ff6b6b', ls: '2px', maxW: 1000 });
  },
};
RLKIT.scenes.heart = {
  sfx(sc, S) { S('ding', T('heart')); for (let i = 0; i < 4; i++) S('blip', T('heart') + 0.4 + i * 0.85, { gain: -20 }); S('stamp', T('brain')); },
  gl(sc, t, lt) {
    return { cam: cam([1.4, 3.0, 8.6], [0, 1.9, 0], 34, 0.02), P: P({ heart: E(t, T('heart') - 0.2, T('heart') + 0.4) }, t), V: V([{ x: 0, z: 0, s: 2, yaw: -0.5 }]) }; },
  ui(ctx, sc, t) {
    const h = project([0.06, 2.64, 0.1]), b = project([0.0, 3.3, 0.0]);
    const k = (t * 1.2) % 1, a = fade(t, T('heart'), sc.T.end + 0.3);
    if (a > 0) { glowLine(ctx, [[h[0], h[1]], [b[0], b[1]]], 1, 4, '#ff5d6c', { alpha: a * 0.4 });
      glowLine(ctx, [[h[0], h[1]], [lerp(h[0], b[0], k), lerp(h[1], b[1], k)]], 1, 7, '#ff5d6c', { alpha: a, head: true }); }
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'YOUR HEART PUMPS', W / 2, 270, 70, { ls: '3px' });
    title(ctx, t, T('push blood') - 0.1, sc.T.end + 0.3, '2× HIGHER', W / 2, 380, 100, { col: '#ff6b6b', ls: '3px' });
    callout(ctx, t, T('brain') - 0.1, sc.T.end + 0.3, 'brain', b[0] + 200, b[1] - 40, b[0] + 30, b[1], { size: 40 });
  },
};
RLKIT.scenes.food = {
  sfx(sc, S) { for (let i = 0; i < 5; i++) S('blip', T('five') - 0.5 + i * 0.16); S('stamp', T('food')); },
  gl(sc, t, lt) {
    return { cam: cam([0.0, 4.2, 10.8], [0, 0.85, 0], 34, 0.02), P: P({ apples: 5 * E(t, T('five') - 0.6, T('five') + 0.4) }, t), V: V([{ x: 0, z: -0.6, s: 2, yaw: 0.1 }]) }; },
  ui(ctx, sc, t) { title(ctx, t, T('five') - 0.1, sc.T.end + 0.3, '×5 THE FOOD', W / 2, 1370, 96, { col: RLKIT.accent, ls: '3px' }); },
};
RLKIT.scenes.wadlow = {
  sfx(sc, S) { S('ding', T('two point')); S('stamp', T('braces')); },
  gl(sc, t, lt) {
    return { cam: cam([0.8 - 0.4 * lt / 5, 1.6, 7.4], [0.0, 1.3, 0], 34, 0.02), P: P({}, t), V: V([{ x: -0.55, z: 0.1, s: 1, yaw: 0.3 }, { x: 0.45, z: -0.1, s: 1.6, yaw: -0.25, brace: true }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, 'TALLEST MAN EVER', W / 2, 270, 74, { ls: '3px' });
    title(ctx, t, T('two point') - 0.1, sc.T.end + 0.3, 'Robert Wadlow · 2.72 m', W / 2, 370, 54, { col: RLKIT.accent });
    const k = project([0.45 + 0.16, 0.6 * 1.6, -0.1]);
    callout(ctx, t, T('braces') - 0.1, sc.T.end + 0.3, 'leg braces', W - 230, k[1] + 200, k[0] + 10, k[1], { size: 40 });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('buzz', sc.T.at + 0.2); S('stamp', T('heavier')); },
  gl(sc, t, lt) { const k = ease.out(clamp(lt / 4));
    return { cam: cam([-0.6 * k, 1.2 + 1.2 * k, 7.0 + 2.5 * k], [0, 1.7, 0], 34, 0.02), P: P({}, t), V: V([{ x: 0, z: 0, s: 2, yaw: 0.2, stress: E(t, sc.T.at, sc.T.at + 0.8) }]) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, DURATION + 1, "BIGGER ISN'T STRONGER", W / 2, 270, 70, { ls: '2px', maxW: 1000 });
    stamp(ctx, t, T('heavier'), DURATION + 1, 'JUST HEAVIER', W / 2, 420, { size: 92, col: RLKIT.accent, rot: -0.05 });
  },
};
