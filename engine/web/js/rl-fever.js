// Real kit: "Why Do You Feel Cold When You Have a Fever?" (shorts/fever-chills). Studio objects on a dark glossy floor:
// a glass thermometer (hollow dielectric shell + glowing red column), a brain (sulci from ridged noise, SSS tissue or a glass
// "x-ray" mode with a glowing hypothalamus), spiky viruses + glowing chemical messengers, a round thermostat dial with an
// emissive tick ring and set-point arc, a skin block (epidermis/dermis/fat, vessels that constrict, sweat beads), a shivering
// muscle bundle that heats up, and folded wool blankets that drop and stack.
'use strict';
RLKIT.accent = '#ff8a3d';
RLKIT.spp = 12;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.45, vig: 0.24, grain: 0.016, sat: 1.05, fill: 5.0, backdrop: [0.1, 0.09, 0.115] };
RLKIT.expo = 1.35;
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 200
#define MAXB 8
// uScene: 0 thermometer, 1 brain, 2 dial, 3 skin, 4 muscle, 5 blankets
// uP: 0 t, 1 mercury level 0..1, 2 shake, 3 glass brain, 4 hypothalamus glow, 5 dial set angle, 6 vessel radius, 7 sweat,
//     8 shiver amp, 9 heat glow, 10 cold tint, 11 viruses on, 12 dial body angle
// uV: 0..5 viruses (xyz, r), 6..11 messengers (xyz, r), 12..15 blankets (y, yaw, colour, on)
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 cold = mix(vec3(1.0), vec3(0.65, 0.85, 1.35), uP[10]);
  if (i == 0){ L = normalize(vec3(-0.5, 0.8, 0.55)); col = vec3(3.0, 2.85, 2.7)*cold; dist = 30.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.75, 0.4, -0.55)); col = vec3(1.4, 1.6, 2.1); dist = 30.0; soft = 14.0; }
  else { L = normalize(vec3(0.6, 0.3, 0.8)); col = vec3(0.6, 0.5, 0.45); dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.035, 0.03, 0.03), vec3(0.025, 0.035, 0.05), uP[10])*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 warm = vec3(0.05, 0.02, 0.012), cool = vec3(0.012, 0.025, 0.05);
  vec3 c = mix(vec3(0.006), mix(warm, cool, uP[10]), smoothstep(-0.2, 0.7, d.y));
  if (BOUNCE == 1 || THRU > 0){
    c += vec3(2.4)*smoothstep(0.88, 0.92, dot(d, normalize(vec3(-0.45, 0.8, 0.4))));
    c += vec3(1.6, 1.8, 2.2)*smoothstep(0.04, 0.0, abs(d.y - 0.2))*smoothstep(0.3, 0.7, d.x);
    c += vec3(1.0, 0.5, 0.25)*smoothstep(0.04, 0.0, abs(d.x + 0.7))*smoothstep(-0.2, 0.3, d.y);
  }
  return c;
}
float sdCap(vec3 p, float y0, float y1, float r){ p.y -= clamp(p.y, y0, y1); return length(p) - r; }
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
// ---------------- thermometer
vec3 thermoP(vec3 p){ vec3 q = p - vec3(0.0, 0.0, 0.0); q.x -= uP[2]*0.03*sin(uP[0]*61.0); q.z -= uP[2]*0.02*sin(uP[0]*47.0 + 1.0); q.xy = rot(0.08 + uP[2]*0.012*sin(uP[0]*53.0))*q.xy; return q; }
vec2 thermo(vec3 p){
  vec3 q = thermoP(p);
  float outer = min(sdCap(q, 0.6, 3.2, 0.13), length(q - vec3(0.0, 0.48, 0.0)) - 0.2);
  float inner = min(sdCap(q, 0.6, 3.1, 0.085), length(q - vec3(0.0, 0.48, 0.0)) - 0.16);
  vec2 res = vec2(max(outer, -inner), 2.0);
  float top = mix(1.0, 3.0, uP[1]);
  float liq = min(sdCap(q, 0.48, top, 0.038), length(q - vec3(0.0, 0.48, 0.0)) - 0.15);
  res = opU(res, vec2(liq, 3.0));
  float cap = sdCap(q, 3.22, 3.36, 0.135);
  res = opU(res, vec2(cap, 4.0));
  return res;
}
// ---------------- brain
float brainD(vec3 p){
  vec3 q = p - vec3(0.0, 1.55, 0.0); q.xz = rot(uP[0]*0.25)*q.xz;
  float b = sdEll(q, vec3(0.78, 0.66, 1.0));
  if (b > 0.3) return b;
  b += 0.06*smoothstep(0.1, 0.0, abs(q.x))*smoothstep(-0.2, 0.3, q.y);       // longitudinal fissure
  float n = noise3(q*4.2 + 3.0), n2 = noise3(q*8.5 + 9.0);
  b += 0.035*smoothstep(0.07, 0.0, abs(n - 0.5)) + 0.015*smoothstep(0.06, 0.0, abs(n2 - 0.5));
  float cb = sdEll(q - vec3(0.0, -0.42, -0.62), vec3(0.5, 0.26, 0.32)) + 0.01*sin(q.y*90.0);
  float st = sdCap(q - vec3(0.0, 0.0, -0.25), -1.05, -0.35, 0.12);
  return min(smin(b, cb, 0.05), st)*0.8;
}
vec3 HYP(){ vec3 h = vec3(0.0, -0.22, 0.12); h.xz = rot(-uP[0]*0.25)*h.xz; return h + vec3(0.0, 1.55, 0.0); }
float virus(vec3 p, vec4 v){
  if (v.w <= 0.0) return 1e3;
  vec3 q = p - v.xyz; float r = length(q); if (r > v.w*2.0) return r - v.w*1.4;
  q.xy = rot(uP[0]*0.8)*q.xy; vec3 dq = normalize(q);
  float sp = smoothstep(0.75, 1.0, sin(atan(dq.z, dq.x)*7.0)*sin(acos(clamp(dq.y, -1.0, 1.0))*7.0));
  return (r - v.w - v.w*0.35*sp)*0.6;
}
// ---------------- dial
vec2 dial(vec3 p){
  vec3 q = p - vec3(0.0, 1.35, 0.0); q.xy = rot(uP[12])*q.xy;
  float body = sdCyl(q.xzy, 1.0, 0.12) - 0.04;
  float face = sdCyl(q.xzy - vec3(0.0, 0.12, 0.0), 0.78, 0.04) - 0.02;
  float ring = max(sdCyl(q.xzy - vec3(0.0, 0.14, 0.0), 0.98, 0.07) - 0.02, -(length(q.xy) - 0.82));
  float stand = sdBox(p - vec3(0.0, 0.18, -0.05), vec3(0.35, 0.18, 0.15)) - 0.03;
  vec2 res = vec2(body, 5.0); res = opU(res, vec2(face, 6.0)); res = opU(res, vec2(ring, 7.0)); res = opU(res, vec2(stand, 5.0));
  return res;
}
// ---------------- skin
vec2 skin(vec3 p){
  vec3 q = p - vec3(0.0, 0.62, 0.0);
  float blk = sdBox(q, vec3(1.25, 0.6, 0.85)) - 0.02;
  vec2 res = vec2(blk, 8.0);
  float vr = uP[6];
  float ves = 1e3;
  for (int i = 0; i < 3; i++){ float fi = float(i); vec3 c = vec3(0.0, 0.3 - 0.2*fi, 0.84); float w = 0.1*sin(q.x*3.0 + fi*2.0);
    ves = min(ves, length((q - c - vec3(0.0, w, 0.0)).yz) - (0.05 - 0.008*fi)*vr); }
  ves = max(ves, abs(q.x) - 1.24);
  res = opU(res, vec2(ves, 9.0));
  if (uP[7] > 0.01){   // sweat beads on the top surface, jittered per cell
    vec2 cell = floor(q.xz/0.22); vec2 f = q.xz - (cell + 0.5)*0.22;
    float rnd = h2(ivec2(cell) + 5); vec2 off = (vec2(h2(ivec2(cell) + 17), h2(ivec2(cell) + 29)) - 0.5)*0.1;
    float br = 0.06*uP[7]*(0.5 + 0.8*rnd)*step(0.25, rnd);
    float bead = sdEll(vec3(f.x - off.x, q.y - 0.6, f.y - off.y), vec3(br, br*0.7, br) + 1e-4);
    bead = max(bead, max(abs(q.x) - 1.2, abs(q.z) - 0.8));
    res = opU(res, vec2(bead*0.8, 10.0));
  }
  return res;
}
// ---------------- muscle
vec2 muscle(vec3 p){
  vec3 q = p - vec3(0.0, 1.1, 0.0); q.xz = rot(0.0)*q.xz;
  float bound = sdCyl(q.yxz, 0.62, 1.35);
  if (bound > 0.2) return vec2(bound, 11.0);
  vec2 g = q.yz/0.19; vec2 a = vec2(floor(g.x + 0.5), floor(g.y + 0.5));
  float d = 1e3;
  for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++){
    vec2 c = a + vec2(float(j), float(k)); if (length(c*0.19) > 0.55) continue;
    float ph = h2(ivec2(c) + 3)*TAU;
    vec2 sh = uP[8]*0.025*vec2(sin(uP[0]*55.0 + ph), cos(uP[0]*49.0 + ph*1.3));
    float r = length(q.yz - c*0.19 - sh) - 0.088;
    float cyl = max(r, abs(q.x) - 1.25 + 0.06*h2(ivec2(c) + 9));
    d = min(d, cyl);
  }
  return vec2(min(d, bound + 0.25), 11.0);
}
// ---------------- blankets
float blanketD(vec3 p, vec4 b, float i){
  if (b.w < 0.5) return 1e3;
  vec3 q = p - vec3(0.0, b.x, 0.0); q.xz = rot(b.y)*q.xz;
  float d = sdBox(q, vec3(1.0, 0.075, 0.7)) - 0.06;
  d += 0.008*sin(q.x*40.0)*sin(q.z*40.0);
  return d;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 1.0);
  if (uScene == 0) res = opU(res, thermo(p));
  else if (uScene == 1){
    res = opU(res, vec2(brainD(p), 12.0));
    if (uP[11] > 0.5){ float v = 1e3; for (int i = 0; i < 6; i++) v = min(v, virus(p, uV[i])); res = opU(res, vec2(v, 14.0));
      float m = 1e3; for (int i = 6; i < 12; i++) if (uV[i].w > 0.0) m = min(m, length(p - uV[i].xyz) - uV[i].w); res = opU(res, vec2(m, 15.0)); }
  }
  else if (uScene == 2) res = opU(res, dial(p));
  else if (uScene == 3) res = opU(res, skin(p));
  else if (uScene == 4) res = opU(res, muscle(p));
  else { for (int i = 0; i < 4; i++){ float d = blanketD(p, uV[12 + i], float(i)); if (d < res.x) res = vec2(d, 16.0 + float(i)*0.1); } }
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    m.alb = uScene == 5 ? vec3(0.55, 0.56, 0.6) : vec3(0.05, 0.05, 0.055); m.rough = uScene == 5 ? 0.85 : 0.3 + 0.2*fbm3(p*3.0, 3);
    if (uScene == 5) m.alb *= 0.9 + 0.1*fbm3(p*6.0, 3);
  } else if (id < 2.5){ m.alb = vec3(0.97, 0.99, 1.0); m.ior = 1.5; m.absorb = vec3(0.05, 0.03, 0.02); m.spec = 1.0; }
  else if (id < 3.5){ m.alb = vec3(0.9, 0.06, 0.04); m.rough = 0.2; m.emit = vec3(1.0, 0.08, 0.04)*(0.8 + 1.4*uP[1]); }
  else if (id < 4.5){ m.alb = vec3(0.7, 0.72, 0.75); m.metal = 0.3; m.rough = 0.25; }
  else if (id < 5.5){ m.alb = vec3(0.86, 0.85, 0.83); m.rough = 0.35; }
  else if (id < 6.5){
    vec3 q = p - vec3(0.0, 1.35, 0.0); q.xy = rot(uP[12])*q.xy;
    float a = atan(q.x, q.y), r = length(q.xy);                       // angle from 12 o'clock, clockwise positive
    m.alb = vec3(0.012); m.rough = 0.06;
    float tick = smoothstep(0.012, 0.004, abs(fract(a/(TAU/60.0) + 0.5) - 0.5)*TAU/60.0*r)*smoothstep(0.6, 0.62, r)*smoothstep(0.74, 0.72, r)*step(abs(a), 2.3);
    float lo = -0.35, hi = uP[5];
    float arc = step(min(lo, hi), a)*step(a, max(lo, hi))*smoothstep(0.66, 0.67, r)*smoothstep(0.73, 0.72, r);
    vec3 hot = mix(vec3(1.0, 0.45, 0.1), vec3(0.3, 0.7, 1.0), uP[10]);
    m.emit = vec3(0.55)*tick + hot*arc*2.2;
    float mk = smoothstep(0.045, 0.03, length(q.xy - 0.69*vec2(sin(hi), cos(hi))));
    m.emit += vec3(1.0)*mk*3.0;
  } else if (id < 7.5){ m.alb = vec3(0.72, 0.73, 0.76); m.metal = 0.3; m.rough = 0.22; }
  else if (id < 8.5){
    vec3 q = p - vec3(0.0, 0.62, 0.0); float y = q.y;
    vec3 epi = vec3(0.86, 0.62, 0.5), der = vec3(0.78, 0.36, 0.34), fat = vec3(0.95, 0.82, 0.45);
    m.alb = y > 0.5 ? epi : (y > -0.1 ? der : fat); m.sss = 0.7; m.sssCol = vec3(1.0, 0.45, 0.35); m.rough = y > 0.58 ? 0.45 - 0.3*uP[7] : 0.6;
    m.alb *= 0.85 + 0.25*fbm3(p*vec3(9.0, 20.0, 9.0), 3);
    if (y > -0.1 && y < 0.5) m.alb = mix(m.alb, vec3(0.9, 0.5, 0.45), 0.3*smoothstep(0.55, 0.7, fbm3(p*14.0, 3)));
    m.alb = mix(m.alb, m.alb*vec3(0.75, 0.82, 1.0), uP[10]*step(0.5, y));
  } else if (id < 9.5){ m.alb = mix(vec3(0.6, 0.02, 0.03), vec3(0.3, 0.05, 0.12), 1.0 - uP[6]); m.rough = 0.25; m.sss = 0.6; m.sssCol = vec3(1.0, 0.2, 0.2);
    m.emit = vec3(0.18, 0.0, 0.0)*uP[6]*uP[6]; }
  else if (id < 10.5){ m.alb = vec3(0.55, 0.42, 0.36); m.rough = 0.02; m.spec = 1.6; m.sss = 0.3; m.sssCol = vec3(1.0, 0.7, 0.6); }
  else if (id < 11.5){
    m.alb = vec3(0.62, 0.08, 0.08); m.rough = 0.35; m.sss = 0.6; m.sssCol = vec3(1.0, 0.3, 0.25);
    m.alb *= 0.8 + 0.2*smoothstep(0.3, 0.7, abs(fract(p.x*22.0) - 0.5)*2.0);                 // striations
    m.emit = vec3(1.0, 0.3, 0.05)*uP[9]*uP[9]*0.55;
  } else if (id < 12.5){
    if (uP[3] > 1.5){ m.alb = vec3(1.0, 0.86, 0.86); m.ior = 1.35; m.absorb = vec3(0.15, 0.5, 0.5); m.spec = 1.0; }
    else { m.alb = vec3(0.86, 0.55, 0.55); m.sss = 0.85; m.sssCol = vec3(1.0, 0.5, 0.45); m.rough = 0.38; m.spec = 0.9; }
    float hs = smoothstep(0.55, 0.12, length(p - HYP()));
    m.emit += vec3(1.0, 0.42, 0.1)*hs*(0.4 + 2.6*uP[4]);
  } else if (id < 13.5){ m.alb = vec3(1.0, 0.5, 0.15); m.emit = vec3(1.0, 0.45, 0.12)*(2.0 + 6.0*uP[4]); }
  else if (id < 14.5){ m.alb = vec3(0.25, 0.75, 0.3); m.sss = 0.7; m.sssCol = vec3(0.4, 1.0, 0.4); m.rough = 0.4; m.emit = vec3(0.05, 0.25, 0.08); }
  else if (id < 15.5){ m.alb = vec3(1.0, 0.8, 0.3); m.emit = vec3(1.0, 0.6, 0.15)*6.0; }
  else {
    float k = floor((id - 16.0)*10.0 + 0.5);
    vec3 cols[4] = vec3[4](vec3(0.55, 0.12, 0.1), vec3(0.12, 0.22, 0.45), vec3(0.75, 0.6, 0.35), vec3(0.2, 0.4, 0.3));
    m.alb = cols[int(k)]; m.rough = 0.95; m.spec = 0.3; m.sss = 0.3; m.sssCol = m.alb;
    float knit = 0.5 + 0.5*sin(p.x*70.0 + 2.0*sin(p.z*70.0));
    m.alb *= 0.75 + 0.3*knit;
    m.alb = mix(m.alb, vec3(0.9, 0.88, 0.82), 0.6*step(0.88, fract(p.z*4.0 + 0.1*k)));
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const ORG = RLKIT.accent, ICE = '#7fd3ff';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const P = (t, o = {}) => [t, o.lvl ?? 0.35, o.shake ?? 0, o.glass ?? 0, o.hyp ?? 0, o.set ?? -0.35, o.ves ?? 1, o.sweat ?? 0, o.shiver ?? 0, o.heat ?? 0, o.cold ?? 0, o.virus ?? 0, o.body ?? 0];
// thermometer column: 35..41 C over the scale; dial angle: 37 C = -0.35 rad, 39 C = +0.75 rad
const LVL = (c) => clamp((c - 34) / 8), ANG = (c) => -0.35 + (c - 37) * 0.55;
const shakeCam = (c, t, a) => { if (!a) return c; const j = [Math.sin(t * 63) * 0.012 * a, Math.sin(t * 71 + 1) * 0.01 * a, 0]; return { ...c, pos: v3.add(c.pos, j), tgt: v3.add(c.tgt, j) }; };

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
function thermoUI(ctx, t, t0, t1, c) {   // live temperature readout + scale ticks beside the tube
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  for (let d = 35; d <= 41; d++) { const p = project([0.2 + 0.08 * 0, 1.0 + 2.0 * (d - 34) / 8 + 0.05, 0.0]); ctx.fillStyle = d === 37 ? '#fff' : 'rgba(255,255,255,0.55)';
    ctx.fillRect(p[0] + 18, p[1] - 2, d === 37 ? 34 : 20, 4); shadowText(ctx, `${d}°`, p[0] + 82, p[1], 28, d === 37 ? '#fff' : 'rgba(255,255,255,0.7)', { weight: 700 }); }
  card(ctx, W / 2 + 200, 1230, 440, 170, 0.85);
  shadowText(ctx, `${c.toFixed(1)}°C`, W / 2 + 200, 1210, 96, c > 37.6 ? ORG : '#fff', { weight: 900 });
  shadowText(ctx, `${(c * 9 / 5 + 32).toFixed(1)}°F`, W / 2 + 200, 1284, 34, 'rgba(255,255,255,0.8)', { weight: 700, ls: '3px' });
  ctx.restore();
}
const TH0 = cam([2.2, 2.1, 7.2], [0.55, 1.85, 0], 34, 0.02);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('shiver', 0.1); S('riser', T('burning') - 0.5); S('sizzle', T('burning')); },
  gl(sc, t, lt) { const c = lerp(37.0, 39.4, E(t, 0.2, T('burning') + 0.3)), k = E(t, 0, sc.T.end);
    return { id: 0, cam: shakeCam(cam(lerp3(TH0.pos, [1.6, 2.3, 6.0], k), [0.5, 2.0 - 0.1 * k, 0], 34, 0.02), t, 1), P: P(t, { lvl: LVL(c), shake: 1, cold: 0.6 * (1 - E(t, T('burning') - 0.3, T('burning') + 0.3)) }) }; },
  ui(ctx, sc, t) { const c = lerp(37.0, 39.4, E(t, 0.2, T('burning') + 0.3)); thermoUI(ctx, t, 0.1, sc.T.end + 0.2, c);
    kinetic(ctx, t, 0.05, T('even when') - 0.1, 'SHIVERING?', W / 2, 300, 140, { col: ICE, bar: false });
    kinetic(ctx, t, T('even when') - 0.05, sc.T.end, 'BURNING UP?', W / 2, 300, 140, { col: ORG, bar: false }); },
};
const BR = (k) => cam(lerp3([3.0, 2.8, 5.4], [2.0, 2.3, 4.8], k), [0, 1.5, 0], 34, 0.02);
RLKIT.scenes.brain = {
  sfx(sc, S) { S('ding', T('thermostat')); },
  gl(sc, t, lt) { return { id: 1, cam: BR(E(t, sc.T.at, sc.T.end)), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, "BRAIN'S", W / 2, 280, 110, { bar: false }); kinetic(ctx, t, sc.T.at + 0.2, sc.T.end, 'THERMOSTAT', W / 2, 400, 120, { col: ORG, stagger: 0.03 }); },
};
RLKIT.scenes.area = {
  sfx(sc, S) { S('glass', sc.T.at + 0.2); S('blip', T('tiny area')); S('ding', T('normal temperature')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { id: 1, cam: cam(lerp3([-1.6, 0.6, 6.0], [-1.0, 0.7, 5.3], k), [0, 1.4, 0], 34, 0.02), P: P(t, { hyp: E(t, T('tiny area') - 0.2, T('tiny area') + 0.4) }) }; },
  ui(ctx, sc, t) { pin3(ctx, t, T('tiny area') - 0.1, sc.T.end + 0.2, [-Math.sin(t * 0.25) * 0.12, 1.2, Math.cos(t * 0.25) * 0.12 + 0.3], 'hypothalamus', { dx: 160, dy: 260, below: true, col: ORG });
    kinetic(ctx, t, T('normal temperature') - 0.15, sc.T.end, 'SET: 37°C', W / 2, 300, 130, { hi: [5, 6, 7, 8] }); },
};
// germs: viruses drift in, messengers stream from them to the hypothalamus
function germV(t, t0) {
  const V = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.4, R = 2.1 + 0.25 * Math.sin(i * 3.1), k = E(t, t0 + i * 0.12, t0 + 1.2 + i * 0.12);
    V.push([Math.cos(a) * R * (1.6 - 0.6 * k), 1.5 + 0.7 * Math.sin(i * 2.3) + 0.1 * Math.sin(t * 1.5 + i), Math.sin(a) * R * (1.6 - 0.6 * k) - 0.2, k > 0 ? 0.13 : 0]); }
  const hyp = [0, 1.33, 0];
  for (let i = 0; i < 6; i++) { const f = ((t - t0 - 1.0) * 0.55 + i / 6) % 1; const on = t > t0 + 1.0 + i * 0.05; const s = V[i]; const p = v3.lerp(s, hyp, ease.inOut(Math.max(0, f)));
    p[1] += Math.sin(f * Math.PI) * 0.35; V.push([p[0], p[1], p[2], on ? 0.045 * (1 - 0.5 * f) : 0]); }
  return V;
}
RLKIT.scenes.germs = {
  sfx(sc, S) { S('squish', T('germs')); S('riser', T('chemical') - 0.4); S('ding', T('that spot')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { id: 1, cam: cam(lerp3([0.2, 2.6, 6.4], [-0.6, 2.2, 5.6], k), [0, 1.45, 0], 34, 0.015), P: P(t, { virus: 1, hyp: E(t, T('that spot') - 0.3, T('that spot') + 0.2) }), V: germV(t, sc.T.at) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, T('immune') - 0.1, 'GERMS GET IN', W / 2, 300, 110, { col: '#7dff8a', stagger: 0.03 });
    kinetic(ctx, t, T('chemical') - 0.15, sc.T.end, 'CHEMICAL MESSAGE', W / 2, 300, 100, { col: ORG, stagger: 0.025 });
    title(ctx, t, T('chemical') + 0.2, sc.T.end, '(prostaglandin E2)', W / 2, 400, 44, { weight: 600, col: 'rgba(255,255,255,0.85)' }); },
};
function dialUI(ctx, t, t0, t1, c, o = {}) {
  const a = fade(t, t0, t1, 0.2); if (a <= 0) return;
  const p = project([0, 1.35, 0.18]);
  ctx.save(); ctx.globalAlpha *= a;
  shadowText(ctx, `${c.toFixed(1)}°`, p[0], p[1] - 10, 120, o.col ?? '#fff', { weight: 800 });
  shadowText(ctx, 'TARGET', p[0], p[1] + 70, 30, 'rgba(255,255,255,0.75)', { weight: 700, ls: '6px' });
  ctx.restore();
}
RLKIT.scenes.dial = {
  sfx(sc, S) { S('knob', T('turned up')); for (let i = 0; i < 4; i++) S('tick', T('turned up') + 0.1 + i * 0.15, { gain: -6 }); S('ding', T('degrees')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end), c = lerp(37, 39, E(t, T('turned up') - 0.1, T('degrees'))); return { id: 2, cam: cam(lerp3([1.7, 1.9, 6.8], [0.6, 1.65, 5.9], k), [0, 1.58, 0], 34, 0.02), P: P(t, { set: ANG(c) }) }; },
  ui(ctx, sc, t) { const c = lerp(37, 39, E(t, T('turned up') - 0.1, T('degrees'))); dialUI(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, c, { col: c > 37.5 ? ORG : '#fff' });
    kinetic(ctx, t, T('turned up') - 0.1, sc.T.end, 'TURNED UP', W / 2, 300, 130, { col: ORG, stagger: 0.035 }); },
};
RLKIT.scenes.cold = {
  sfx(sc, S) { S('frost', sc.T.at + 0.2); S('stamp', T('too cold')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { id: 2, cam: cam(lerp3([-1.3, 2.0, 6.9], [-0.9, 1.8, 6.4], k), [0, 0.75, 0], 34, 0.02), P: P(t, { set: ANG(39), cold: E(t, T('too cold') - 0.3, T('too cold') + 0.4) }) }; },
  ui(ctx, sc, t) {
    meter(ctx, t, sc.T.at + 0.15, sc.T.end + 0.2, W / 2, 1110, 700, 37 / 41, 'You', { val: () => '37°C', col: '#fff', from: 0.5 });
    meter(ctx, t, sc.T.at + 0.35, sc.T.end + 0.2, W / 2, 1260, 700, 39 / 41, 'Target', { val: () => '39°C', col: ORG, from: 0.5 });
    stamp(ctx, t, T('too cold') - 0.05, sc.T.end + 0.2, 'TOO COLD', W / 2, 330, { size: 120, col: ICE, rot: -0.04 });
  },
};
RLKIT.scenes.freeze = {
  sfx(sc, S) { S('wind', sc.T.at + 0.1, { gain: -6 }); S('squeeze', T('pulls away')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { id: 3, cam: cam(lerp3([2.8, 2.6, 5.6], [2.0, 2.2, 4.9], k), [0, 0.6, 0.3], 34, 0.015), P: P(t, { ves: lerp(1, 0.4, E(t, T('pulls away') - 0.1, T('skin') + 0.3)), cold: 0.8 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, T('Blood') - 0.1, 'FREEZE MODE', W / 2, 300, 120, { col: ICE, stagger: 0.03 });
    kinetic(ctx, t, T('Blood') - 0.1, sc.T.end, 'BLOOD PULLS AWAY', W / 2, 300, 96, { stagger: 0.022, hi: [0, 1, 2, 3, 4] });
    pin3(ctx, t, T('Blood') - 0.05, sc.T.end + 0.2, [0.5, 0.92, 0.88], 'blood vessels', { dx: 150, dy: 330, below: true }); },
};
RLKIT.scenes.shiver = {
  sfx(sc, S) { S('rumble', sc.T.at + 0.1); S('ding', T('make heat')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { id: 4, cam: shakeCam(cam(lerp3([4.0, 2.8, 6.6], [3.3, 2.5, 5.9], k), [0.1, 1.1, 0], 34, 0.02), t, 0.6), P: P(t, { shiver: 1, heat: E(t, sc.T.at + 0.2, sc.T.end) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'SHIVER', W / 2, 290, 150, { stagger: 0.04, bar: false }); kinetic(ctx, t, T('make heat') - 0.15, sc.T.end, '= HEAT', W / 2, 420, 120, { col: ORG }); },
};
function blankets(t, t0) { const V = []; for (let i = 0; i < 4; i++) { const td = t0 + 0.15 + i * 0.28, rest = 0.14 + i * 0.27; const d = t - td;
  let y = d < 0 ? 6 : d < 0.35 ? lerp(4.0, rest, (d / 0.35) ** 2) : rest + 0.08 * Math.exp(-(d - 0.35) * 9) * Math.abs(Math.sin((d - 0.35) * 18));
  V.push([y, (h(i) - 0.5) * 0.35, i, d > 0 ? 1 : 0]); } return V; }
function h(i) { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }
RLKIT.scenes.blanket = {
  sfx(sc, S) { for (let i = 0; i < 4; i++) S('thud', sc.T.at + 0.5 + i * 0.28, { gain: -2 - i }); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); const V = Array(12).fill([0, 0, 0, 0]).concat(blankets(t, sc.T.at));
    return { id: 5, cam: cam(lerp3([3.6, 3.0, 6.0], [3.0, 2.7, 5.4], k), [0, 0.7, 0], 34, 0.015), P: P(t, { cold: 0.5 }), V }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'EVERY BLANKET', W / 2, 300, 112, { stagger: 0.025, hi: [0, 1, 2, 3, 4] }); },
};
RLKIT.scenes.stop = {
  sfx(sc, S) { S('riser', sc.T.at); S('ding', T('new number')); S('stamp', T('chills stop')); },
  gl(sc, t, lt) { const c = lerp(37.2, 39.0, E(t, sc.T.at, T('new number') + 0.2)), k = E(t, sc.T.at, sc.T.end);
    return { id: 0, cam: cam(lerp3([-1.0, 2.4, 6.8], [-0.7, 2.3, 6.3], k), [0.5, 1.95, 0], 34, 0.02), P: P(t, { lvl: LVL(c), shake: 1 - E(t, T('chills stop') - 0.2, T('chills stop') + 0.2) }) }; },
  ui(ctx, sc, t) { const c = lerp(37.2, 39.0, E(t, sc.T.at, T('new number') + 0.2)); thermoUI(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, c);
    if (t > T('new number')) ring(ctx, t, T('new number'), sc.T.end + 0.2, W / 2 + 200, 1230, 120, { col: '#7dff8a' });
    stamp(ctx, t, T('chills stop') - 0.05, sc.T.end + 0.2, 'CHILLS STOP', W / 2, 330, { size: 110, col: '#7dff8a', rot: -0.04 }); },
};
RLKIT.scenes.breaks = {
  sfx(sc, S) { S('knob', T('dial')); S('whooshDown', T('drops') - 0.1); },
  gl(sc, t, lt) { const c = lerp(39, 37, E(t, T('dial') - 0.1, T('drops') + 0.3)), k = E(t, sc.T.at, sc.T.end); return { id: 2, cam: cam(lerp3([0.8, 1.7, 6.2], [0.3, 1.6, 5.5], k), [0, 1.58, 0], 34, 0.02), P: P(t, { set: ANG(c), body: 0 }) }; },
  ui(ctx, sc, t) { const c = lerp(39, 37, E(t, T('dial') - 0.1, T('drops') + 0.3)); dialUI(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, c, { col: c > 37.5 ? ORG : '#fff' });
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'FEVER BREAKS', W / 2, 300, 120, { col: ORG, stagger: 0.03 }); },
};
RLKIT.scenes.sweat = {
  sfx(sc, S) { S('drip', sc.T.at + 0.2); S('ding', T('all out')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, DURATION); return { id: 3, cam: cam(lerp3([1.2, 2.9, 3.0], [0.9, 2.6, 2.5], k), [0, 1.1, 0.0], 34, 0.02), P: P(t, { ves: 1.15, sweat: E(t, sc.T.at, sc.T.at + 1.4) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'SWEAT IT OUT', W / 2, 300, 120, { stagger: 0.03, hi: [0, 1, 2, 3, 4] }); },
};
