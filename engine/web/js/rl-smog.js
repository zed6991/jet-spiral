// Real kit: "Why does Delhi's air get trapped every November?" (Diwali eve 7 Nov 2026: CPCB AQI 369, worst Diwali eve
// since 2016) in the cardboard-diorama look (needs kitLibs ["cardkit"]). A cardboard city on a kraft board: pastel
// box buildings with painted windows (glowing at night), a sandstone arch, a road with little cars, two paper-tube
// factory chimneys, and farm fields on the left with paper flames. Cotton-ball smoke puffs (uV) rise freely and drift
// away (daytime mixing) or rise to the lid and spread under it (inversion). The lid is a sheet of amber cellophane
// (warm air) that drops down over the city; a smog slab (analytic volume) thickens beneath it.
// uP: 0 time, 1 car phase, 2 lid height (y), 3 smog density, 4 ground chill tint, 5 night (0 day .. 1 night).
// uV[0..13] = smoke puffs (x, y, z, r).
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.3;
RLKIT.look = { bloom: 0.26, vig: 0.24, grain: 0.02, sat: 1.06 };

const NPUFF = 14;
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 240
#define HAS_VOLUME
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  float day = 1.0 - 0.72*uP[5];
  if (i == 0){ L = normalize(vec3(-0.5, 0.95, 0.35)); col = mix(vec3(1.0, 1.1, 1.6), vec3(4.0, 3.65, 3.1), day); dist = 40.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.55, 0.85, -0.2)); col = vec3(0.5, 0.58, 0.75); dist = 40.0; soft = 24.0; }
  else { L = normalize(vec3(0.1, 0.85, -0.5)); col = vec3(0.55, 0.45, 0.32)*day; dist = 40.0; soft = 24.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.2, 0.17, 0.14), vec3(0.08, 0.09, 0.14), uP[5])*(0.55 + 0.45*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.07, 0.055, 0.04), vec3(0.34, 0.29, 0.23), smoothstep(-0.2, 0.8, d.y));
  c = mix(c, c*vec3(0.35, 0.4, 0.6), uP[5]);
  if (BOUNCE == 1) c += vec3(2.6, 2.3, 1.9)*(1.0 - 0.7*uP[5])*smoothstep(0.84, 0.92, dot(d, normalize(vec3(-0.5, 0.95, 0.35))));
  return c;
}
${CARD.glsl}
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
const float BY = 0.03;     // board top
float board(vec3 p){ return sdBox(p - vec3(0.0, BY*0.5, 0.0), vec3(3.3, BY*0.5, 1.9)) - 0.002; }
vec4 bldg(vec2 c){         // footprint half (x, z), height, hash for a city cell
  float h = h2(ivec2(c) + ivec2(31, 17));
  return vec4(0.12 + 0.05*h2(ivec2(c) + ivec2(3, 9)), 0.12 + 0.05*h2(ivec2(c) + ivec2(7, 1)), 0.25 + 0.75*h*h, h);
}
float city(vec3 p, out float hid){
  hid = 0.0;
  if (p.y > 1.05) return p.y - 1.02;
  vec2 g = vec2(p.x, p.z + 0.4)/0.42;
  vec2 c0 = floor(g + 0.5);
  float best = 1e5;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
    vec2 c = c0 + vec2(float(i), float(j));
    if (abs(c.x) > 3.5 || c.y < -2.5 || c.y > 1.5) continue;
    if (abs(c.x) < 0.5 && c.y > 0.5) continue;
    vec4 b = bldg(c);
    vec3 q = p - vec3(c.x*0.42, BY + b.z*0.5, c.y*0.42 - 0.4);
    float d = sdBox(q, vec3(b.x, b.z*0.5, b.y));
    if (d < best){ best = d; hid = b.w; }
  }
  return best;
}
float arch(vec3 p){
  vec3 q = p - vec3(0.0, BY, 0.62);
  float d = sdBox(q - vec3(0.0, 0.3, 0.0), vec3(0.2, 0.3, 0.06));
  float hole = min(sdBox(q - vec3(0.0, 0.12, 0.0), vec3(0.09, 0.12, 0.2)), length(q.xy - vec2(0.0, 0.24)) - 0.09);
  d = max(d, -hole);
  d = min(d, sdBox(q - vec3(0.0, 0.63, 0.0), vec3(0.23, 0.03, 0.08)));
  return d;
}
float chimneys(vec3 p){
  float d = sdCyl(p - vec3(1.75, BY + 0.45, -1.15), 0.07, 0.45);
  d = min(d, sdCyl(p - vec3(2.05, BY + 0.35, -0.85), 0.06, 0.35));
  return d;
}
float cars(vec3 p){
  vec3 q = p - vec3(0.0, BY + 0.035, 1.05);
  float lane = q.z < 0.0 ? -1.0 : 1.0;
  q.z -= lane*0.09;
  float x = q.x - lane*uP[1]*0.5;
  float k = floor(x/0.55 + 0.5); x -= k*0.55;
  if (abs(q.x) > 1.6) return max(abs(q.x) - 1.6, abs(q.y) - 0.1);
  float body = sdBox(vec3(x, q.y, q.z), vec3(0.07, 0.025, 0.04)) - 0.008;
  body = min(body, sdBox(vec3(x + 0.01, q.y - 0.035, q.z), vec3(0.04, 0.018, 0.035)) - 0.006);
  return body;
}
float flame(vec3 p, vec3 c, float s){
  vec3 q = (p - c)/s;
  float fl = 1.0 + 0.12*sin(uP[0]*13.0 + c.x*7.0) + 0.08*sin(uP[0]*21.0 + c.z*5.0);
  q.y /= fl;
  float y = clamp(q.y/0.24, 0.0, 1.0);
  float w = 0.075*pow(sin(y*PI*0.92 + 0.15), 0.8)*(1.0 - 0.4*y);
  float d2 = max(abs(q.x + 0.02*sin(q.y*30.0 + uP[0]*9.0)*y) - w, max(-q.y, q.y - 0.24));
  return extrude(d2*0.7, q.z, 0.006)*s;
}
float fires(vec3 p){
  if (p.z < 1.3 || p.y > 0.5) return max(1.3 - p.z, 0.0) + max(p.y - 0.5, 0.0) + 0.05;
  float d = flame(p, vec3(-1.1, BY, 1.55), 1.0);
  d = min(d, flame(p, vec3(-0.95, BY, 1.62), 0.7));
  d = min(d, flame(p, vec3(0.95, BY, 1.5), 1.1));
  d = min(d, flame(p, vec3(1.1, BY, 1.6), 0.75));
  return d;
}
float puffs(vec3 p){
  float d = 1e5;
  for (int i = 0; i < ${NPUFF}; i++){
    vec4 u = uV[i]; if (u.w < 0.01) continue;
    float s = length(p - u.xyz) - u.w;
    if (s < 0.08) s += 0.035*u.w*(fbm3((p - u.xyz)*9.0/u.w + float(i)*3.1, 3) - 0.5)*4.0;
    d = min(d, s);
  }
  return d*0.8;
}

float slabL(vec3 ro, vec3 rd, float tmax, vec3 bmin, vec3 bmax){
  vec3 iv = 1.0/rd, t0 = (bmin - ro)*iv, t1 = (bmax - ro)*iv;
  vec3 tn = min(t0, t1), tf = max(t0, t1);
  float a = max(max(tn.x, tn.y), max(tn.z, 0.0)), b = min(min(tf.x, tf.y), min(tf.z, tmax));
  return max(b - a, 0.0);
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  vec3 col = vec3(0.0); float tr = 1.0;
  if (uP[2] < 3.4){       // the warm-air layer (the lid): a glowing amber slab above the city
    float L = slabL(ro, rd, tmax, vec3(-3.25, uP[2], -1.8), vec3(3.25, uP[2] + 0.22, 1.9));
    float t1 = exp(-1.1*L);
    col += vec3(1.0, 0.55, 0.18)*mix(0.9, 0.55, uP[5])*(1.0 - t1); tr *= t1;
  }
  float dens = uP[3];
  if (dens > 0.001){
    float L = slabL(ro, rd, tmax, vec3(-3.25, BY, -1.8), vec3(3.25, min(uP[2], 3.0), 1.9));
    float t2 = exp(-dens*L);
    col += tr*mix(vec3(0.56, 0.54, 0.5), vec3(0.26, 0.25, 0.27), uP[5])*(1.0 - t2); tr *= t2;
  }
  return vec4(col, tr);
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 7.0, 2.0));
  r = opU(r, vec2(board(p), 3.0));
  float hid; r = opU(r, vec2(city(p, hid), 4.0 + hid*0.5));
  r = opU(r, vec2(arch(p), 5.0));
  r = opU(r, vec2(chimneys(p), 6.0));
  r = opU(r, vec2(cars(p), 7.0));
  r = opU(r, vec2(fires(p), 8.0));
  if (!SHADOWING) r = opU(r, vec2(puffs(p), 9.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  float night = uP[5];
  if (id < 1.5) return matCutting(p);
  if (id < 2.5) return matBackdrop(p);
  if (id < 3.5){
    if (n.y < 0.55){ m.alb = fluteEdge(p, p.x + p.z, 0.0, BY); m.rough = 0.88; return m; }
    vec3 c = kraft(p*0.5, 2.0)*1.2;
    if (p.z > 1.3){               // fields: alternating stubble / green strips
      float s = fract(p.x*2.2 + 0.1*sin(p.z*3.0));
      c = mix(vec3(0.62, 0.52, 0.22), vec3(0.28, 0.42, 0.16), step(0.5, s))*(0.85 + 0.2*fbm3(p*20.0, 2));
      c *= 1.0 - 0.5*smoothstep(0.35, 0.0, length(p.xz - vec2(-2.5, -0.1)) - 0.5)*0.0;
    } else if (abs(p.z - 1.05) < 0.2 && abs(p.x) < 1.65){
      c = vec3(0.2, 0.2, 0.22)*(0.9 + 0.15*fbm3(p*10.0, 2));
      c = mix(c, vec3(0.95, 0.9, 0.7), step(abs(p.z - 1.05), 0.006)*step(0.5, fract(p.x*4.0)));
    } else if (abs(p.x) < 1.65 && p.z > -1.6 && p.z < 0.85) c = vec3(0.55, 0.52, 0.48)*(0.9 + 0.12*fbm3(p*8.0, 2));
    c = mix(c, c*vec3(0.7, 0.85, 1.25), uP[4]);
    m.alb = c; m.rough = 0.85; m.spec = 0.25; return m;
  }
  if (id < 5.0){
    float h = (id - 4.0)*2.0;
    vec3 c = mix(mix(vec3(0.93, 0.8, 0.62), vec3(0.85, 0.55, 0.45), step(0.33, h)), vec3(0.7, 0.78, 0.82), step(0.66, h));
    c *= 0.9 + 0.12*fbm3(p*12.0, 2);
    if (n.y < 0.5){
      vec2 w = abs(fract(vec2((p.x + p.z)*14.0, (p.y - BY)*11.0)) - 0.5);
      float win = step(w.x, 0.2)*step(w.y, 0.18)*step(0.06, p.y - BY);
      float lit = step(0.45, h2(ivec2(floor((p.x + p.z)*14.0), floor((p.y - BY)*11.0)) + ivec2(5, 5)));
      c = mix(c, vec3(0.18, 0.22, 0.3), win);
      m.emit = vec3(1.0, 0.72, 0.35)*win*lit*night*1.6;
    } else c = kraft(p, 7.0)*1.25;
    m.alb = c; m.rough = 0.7; m.spec = 0.3; return m;
  }
  if (id < 5.5){ m.alb = vec3(0.78, 0.55, 0.38)*(0.9 + 0.15*fbm3(p*18.0, 2)); m.rough = 0.75; m.spec = 0.3; return m; }
  if (id < 6.5){
    float band = step(0.5, fract(p.y*5.0));
    m.alb = mix(vec3(0.88, 0.86, 0.82), vec3(0.8, 0.18, 0.12), band*step(0.5, p.y)); m.rough = 0.7; m.spec = 0.3; return m;
  }
  if (id < 7.5){
    float k = floor((p.x - (p.z < 1.05 ? -1.0 : 1.0)*uP[1]*0.5)/0.55 + 0.5);
    vec3 c = h1(k*3.0 + step(1.05, p.z)) < 0.5 ? vec3(0.95, 0.75, 0.12) : vec3(0.15, 0.55, 0.3);
    m.alb = c; m.rough = 0.5; m.spec = 0.5; m.emit = vec3(1.0, 0.9, 0.6)*night*0.6*step(0.5, abs(n.x))*step(p.y, BY + 0.04);
    return m;
  }
  if (id < 8.5){ m.alb = vec3(1.0, 0.55, 0.12); m.emit = vec3(3.2, 1.3, 0.25)*(0.85 + 0.15*sin(uP[0]*17.0)); m.rough = 0.9; return m; }
  if (id < 9.5){ m.alb = mix(vec3(0.62, 0.6, 0.58), vec3(0.4, 0.38, 0.38), night*0.4)*(0.85 + 0.2*fbm3(p*14.0, 3)); m.rough = 0.95; m.spec = 0.1; return m; }
  m.alb = vec3(1.0); m.ior = 1.35; m.absorb = vec3(1.5, 7.0, 22.0); m.rough = 0.08; m.spec = 1.0;
  return m;
}
`;

const T = (s) => cue(s);
const scn = (type) => RL.scenes.find((s) => s.type === type);
const LID = 1.25, BY = 0.03;
const SRC = [[-1.05, 0.22, 1.55], [1.0, 0.24, 1.52], [1.75, 0.95, -1.15], [2.05, 0.75, -0.85], [-0.8, 0.1, 1.05], [0.6, 0.1, 1.05], [0.1, 0.9, -0.3]];
// smoke puffs: 'free' = rise and drift out of frame (daytime mixing); 'trap' = rise to the lid and spread under it
function puffsAt(t, mode, t0) {
  const out = [];
  for (let i = 0; i < NPUFF; i++) {
    const s = SRC[i % SRC.length], R = rng(i * 13 + 5), dir = [R() - 0.5, R() - 0.5];
    if (mode === 'free') {
      const a = ((t - t0) * 0.9 + i * (3.2 / NPUFF)) % 3.2;
      const r = (0.06 + a * 0.04) * clamp(a / 0.3) * clamp((3.2 - a) / 0.6);
      out.push([s[0] + a * 0.35 + dir[0] * a * 0.2, s[1] + a * 1.25, s[2] + dir[1] * a * 0.25, r]);
    } else {
      const a = t - (t0 + i * 0.22);
      if (a <= 0) { out.push([0, 0, 0, 0]); continue; }
      const top = LID - 0.16, rise = Math.max(0.01, (top - s[1]) / 1.1), ar = Math.min(a, rise), sp = Math.max(0, a - rise);
      const y = s[1] + ar * 1.1;
      const spread = Math.min(1, sp * 0.35);
      const tx = clamp(s[0] + dir[0] * 3.2, -1.8, 1.8), tz = clamp(s[2] + dir[1] * 2.0 - 0.4, -1.4, 1.3);
      out.push([lerp(s[0], tx, ease.out(spread)), y, lerp(s[2], tz, ease.out(spread)), Math.min(0.2, 0.07 + a * 0.04) * clamp(a / 0.3)]);
    }
  }
  return out;
}
// per-scene look: lid height, smog, chill, night, puff mode
function look(t) {
  const sc = sceneAt(RL.scenes, t), ty = sc.type;
  const o = { lid: 3.5, smog: 0, chill: 0, night: 1, mode: 'trap', t0: -100 };
  if (ty === 'hook' || ty === 'eve' || ty === 'end') { o.lid = LID; o.smog = 0.55; o.mode = 'trap'; o.t0 = -100; }
  if (ty === 'normal') { o.night = 0; o.mode = 'free'; o.t0 = sc.T.at; }
  if (ty === 'cold') { o.night = e2(t, sc.T.at, sc.T.at + 1.0); o.chill = e2(t, T('cools fast') - 0.2, T('cools fast') + 0.6); o.mode = 'free'; o.t0 = scn('normal') ? scn('normal').T.at : 0; }
  if (ty === 'lid') { o.chill = 1; o.lid = lerp(3.5, LID, ease.out(clamp(inv(T('warm air on') - 0.1, T('warm air on') + 0.9, t)))); o.mode = 'none'; }
  if (ty === 'trap') { o.chill = 1; o.lid = LID; o.t0 = sc.T.at + 0.1; o.smog = 0.08 * clamp(t - sc.T.at); }
  if (ty === 'pile') { o.chill = 1; o.lid = LID; o.t0 = (scn('trap') ? scn('trap').T.at + 0.1 : sc.T.at); o.smog = lerp(0.08, 0.6, e2(t, sc.T.at, sc.T.end)); }
  return o;
}
function G(t) {
  const o = look(t);
  const pf = o.mode === 'none' ? [] : puffsAt(t, o.mode, o.t0);
  return { P: [t, t, o.lid, o.smog, o.chill, o.night], V: pf };
}
// little firework bursts drawn in 2D over the city (Diwali)
function fireworks(ctx, t, t0, t1, n = 4) {
  if (t < t0 || t > t1) return;
  for (let i = 0; i < n; i++) {
    const R = rng(i * 17 + 3), per = 1.3 + R() * 0.6, ph = ((t - t0 + R() * per) % per) / per;
    const c = project([(R() - 0.5) * 3.0, 1.6 + R() * 0.8, -0.8 + R() * 0.8]);
    const cols = ['#ffd166', '#ff6b6b', '#7fe0d8', '#ffffff'], col = cols[i % 4];
    ctx.save(); ctx.globalAlpha *= (1 - ph) * 0.95; ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.shadowColor = col; ctx.shadowBlur = 18;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU, r0 = 20 + 120 * ph, r1 = r0 + 30;
      ctx.beginPath(); ctx.moveTo(c[0] + Math.cos(a) * r0, c[1] + Math.sin(a) * r0 + 40 * ph * ph); ctx.lineTo(c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1 + 40 * ph * ph); ctx.stroke();
    }
    ctx.restore();
  }
}
function lidEdge(ctx, t, t0, t1) {
  markerPath(ctx, t, t0, t1, [[-3.25, LID, 1.9], [3.25, LID, 1.9]], { col: '#ffb36b', w: 6, dash: [18, 14], dur: 0.6 });
  markerPath(ctx, t, t0, t1, [[-3.25, LID + 0.22, 1.9], [3.25, LID + 0.22, 1.9]], { col: '#ffb36b', w: 6, dash: [18, 14], dur: 0.6 });
}
const cityCam = (k, d0, d1, p0, p1, y0, y1) => orbitCam([0, lerp(0.55, 0.65, k), 0.15], lerp(d0, d1, k) * 1.18, lerp(p0, p1, k) + 12, lerp(y0, y1, k), 32, 0.04);

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('firework', 0.3); S('stamp', T('trapped') + 0.05); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 9.4, 8.2, 22, 26, -14, -6), ...G(t) }; },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.15, sc.T.end + 0.2, ["Why is Delhi's air", 'TRAPPED?'], W / 2, 270, 92, { rot: -0.03 });
  },
  review: (sc) => [0.4, sc.T.end - 0.2],
};

RLKIT.scenes.eve = {
  sfx(sc, S) { S('firework', sc.T.at + 0.4); S('firework', sc.T.at + 1.5); S('firework', sc.T.at + 2.7); S('stamp', T('ten years') + 0.05); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 7.2, 6.4, 24, 28, 12, 4), ...G(t) }; },
  ui(ctx, sc, t) {
    fireworks(ctx, t, sc.T.at, sc.T.end + 0.3, 4);
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['the night before', 'DIWALI'], W / 2, 260, 92, { rot: 0.03, sub: 'Saturday 7 November 2026', subSize: 0.5 });
    tag(ctx, t, T('dirtiest') - 0.1, sc.T.end + 0.2, ['AQI 369', 'worst Diwali eve'], W / 2, 1270, 80, { rot: -0.04, sub: 'since 2016', subSize: 0.55 });
  },
  review: (sc) => [T('ten years') + 0.1],
};

RLKIT.scenes.normal = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('wind', T('rises') - 0.1); S('blip', T('carries smoke') + 0.05); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 8.2, 8.8, 18, 14, -4, 6), ...G(t) }; },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['NORMALLY'], W / 2, 260, 100, { rot: -0.03 });
    [-1.6, 0.3, 1.9].forEach((x, i) => {
      const a = project([x, 0.5, -0.4]), b = project([x + 0.3, 2.4, -0.4]);
      marker(ctx, t, T('rises') - 0.1 + i * 0.12, sc.T.end + 0.2, a[0], a[1], b[0], b[1], 0.15 * (i - 1), { col: '#ffb36b', w: 10 });
    });
    tag(ctx, t, T('rises') - 0.05, sc.T.end + 0.2, ['warm air', 'RISES'], 290, 1340, 78, { rot: -0.04, col: '#7a2a12' });
    tag(ctx, t, T('carries smoke') - 0.05, sc.T.end + 0.2, ['smoke goes', 'with it'], 790, 1340, 72, { rot: 0.04 });
  },
};

RLKIT.scenes.cold = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('ding', T('cools fast') + 0.05); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 7.6, 6.8, 20, 26, 8, 14), ...G(t) }; },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['cold, still', 'NIGHTS'], W / 2, 260, 92, { rot: 0.03 });
    tag(ctx, t, T('cools fast') - 0.1, sc.T.end + 0.2, ['ground', 'cools fast'], W / 2, 1330, 80, { rot: -0.03, col: '#1d4e89' });
  },
};

RLKIT.scenes.lid = {
  sfx(sc, S) { S('whoosh', T('warm air on') - 0.1); S('paper', T('warm air on') + 0.6); S('stamp', T('like a lid') + 0.1); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 7.8, 9.0, 12, 16, -6, 4), ...G(t) }; },
  ui(ctx, sc, t) {
    const lo = project([2.6, 0.25, 0.9]), hi = project([2.6, LID + 0.05, 0.9]);
    tag(ctx, t, T('cold air') - 0.1, sc.T.end + 0.2, ['COLD air'], 300, 1340, 86, { rot: -0.04, col: '#1d4e89' });
    tag(ctx, t, T('warm air on') - 0.05, T('like a lid') - 0.05, ['WARM air', 'on top'], W / 2, 280, 86, { rot: 0.03, col: '#9a3412' });
    tag(ctx, t, T('like a lid') - 0.05, sc.T.end + 0.2, ['warm air', '= a LID'], W / 2, 280, 96, { rot: -0.03, col: '#9a3412' });
    lidEdge(ctx, t, T('warm air on') + 0.8, sc.T.end + 0.2);
    void lo;
  },
  review: (sc) => [T('warm air on') + 0.5, sc.T.end - 0.2],
};

RLKIT.scenes.trap = {
  sfx(sc, S) { S('car', T('cars') - 0.05); S('fire', T('farm fires') - 0.05); S('firework', T('fireworks') + 0.05); S('stamp', T('nowhere to go') + 0.05); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 7.2, 7.8, 18, 14, -10, -2), ...G(t) }; },
  ui(ctx, sc, t) {
    lidEdge(ctx, t, sc.T.at - 0.5, (sc.T.end + 0.2));
    fireworks(ctx, t, T('fireworks') - 0.1, sc.T.end + 0.2, 2);
    const c = project([0.6, 0.15, 1.05]), f = project([-1.05, 0.25, 1.55]);
    tag(ctx, t, T('cars') - 0.1, sc.T.end + 0.2, ['cars'], 820, 1330, 70, { rot: 0.05, tape: false });
    marker(ctx, t, T('cars'), sc.T.end + 0.2, 800, 1270, c[0] + 10, c[1] + 20, 0.2, { w: 7 });
    tag(ctx, t, T('farm fires') - 0.1, sc.T.end + 0.2, ['farm fires'], 260, 1330, 70, { rot: -0.05, tape: false });
    marker(ctx, t, T('farm fires'), sc.T.end + 0.2, 280, 1270, f[0], f[1] + 20, -0.2, { w: 7 });
    tag(ctx, t, T('fireworks') - 0.1, sc.T.end + 0.2, ['fireworks'], W / 2, 1460, 70, { rot: 0.02, tape: false });
    tag(ctx, t, T('nowhere to go') - 0.05, sc.T.end + 0.2, ['nowhere', 'to go'], W / 2, 270, 96, { rot: -0.03 });
  },
};

RLKIT.scenes.pile = {
  sfx(sc, S) { S('riser', sc.T.at + 0.3); S('ding', T('piling up') + 0.1); },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: cityCam(k, 7.8, 7.0, 14, 18, -2, 6), ...G(t) }; },
  ui(ctx, sc, t) {
    lidEdge(ctx, t, sc.T.at - 0.5, (sc.T.end + 0.2));
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['no wind'], W / 2, 260, 100, { rot: 0.03 });
    tag(ctx, t, T('piling up') - 0.1, sc.T.end + 0.2, ['piles up...'], W / 2, 1330, 88, { rot: -0.03 });
  },
};

RLKIT.scenes.end = {
  sfx(sc, S) { S('stamp', T('the lid') + 0.05); S('ding', T('so bad') + 0.05); },
  gl(sc, t, lt) { const k = e2(lt, 0, 3.0); return { cam: cityCam(k, 6.6, 9.6, 26, 18, 12, -8), ...G(t) }; },
  ui(ctx, sc, t) {
    lidEdge(ctx, t, sc.T.at - 0.5, (sc.T.end + 0.2));
    tag(ctx, t, sc.T.at + 0.1, DURATION + 1, ['same city,', 'same smoke'], W / 2, 260, 86, { rot: -0.03 });
    tag(ctx, t, T('the lid') - 0.05, DURATION + 1, ["it's the LID"], W / 2, 450, 96, { rot: 0.03, col: '#9a3412' });
  },
  review: (sc) => [sc.T.at + 0.5, DURATION - 0.3],
};
