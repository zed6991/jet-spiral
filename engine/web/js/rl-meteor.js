// Real kit: "Shooting Stars Are Dust (and They Don't Burn From Friction)" (shorts/meteor-dust). JS VIDEO STYLE.
// uScene 0 meteoroid: a rough rock grain flying -x through the upper air. Air molecules stream past (uP[4]) and pile up
//   in front (uP[7] compresses the cells near the nose); an emissive shock cap (uP[1]) and a glowing vapour trail (uP[2])
//   are a volume; the nose melts and glows (uP[3]). The camera tracks the grain, so the world streams past it.
// uScene 1 scale: a steel ruler with mm ticks, a quartz sand grain and a dark dust speck of about the same size.
// uScene 2 space: Earth with land, ocean, clouds and an atmosphere rim crossing a sparkling dust ribbon from Phaethon.
// uScene 3 sky: a frosty hillside with pines under the stars and the Milky Way; meteors are drawn in 2D on top.
// Artistic rendering: sizes and the trail are not to scale (the upload notes say so).
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.55, vig: 0.26, grain: 0.016, sat: 1.06, fill: 4.0, backdrop: [0.0, 0.0, 0.0] };
RLKIT.glsl = `
#define MAXT 70.0
#define STEPS 240
#define HAS_VOLUME
// uP: 0 time, 1 shock glow, 2 trail, 3 melt, 4 molecules, 5 molecule scroll, 6 grain spin, 7 pile-up, 8 earth spin,
//     9 ribbon, 10 phaethon glow, 11 sky brightness
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (uScene == 1){
    if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.4, 3.25, 3.05); dist = 30.0; soft = 20.0; }
    else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.7, 1.9, 2.3); dist = 30.0; soft = 16.0; }
    else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.55, 0.6, 0.7); dist = 30.0; soft = 12.0; }
  } else if (uScene == 3){
    if (i == 0){ L = normalize(vec3(-0.4, 0.35, -0.6)); col = vec3(0.16, 0.2, 0.32); dist = 60.0; soft = 10.0; }
    else { L = normalize(vec3(0.3, 0.8, 0.5)); col = vec3(0.05, 0.06, 0.1); dist = 60.0; soft = 10.0; }
  } else {
    if (i == 0){ L = normalize(vec3(0.6, 0.55, 0.6)); col = vec3(4.4, 4.2, 3.9); dist = 60.0; soft = 14.0; }
    else if (i == 1){ L = normalize(vec3(-0.7, 0.2, -0.5)); col = vec3(0.7, 0.8, 1.1); dist = 60.0; soft = 8.0; }
    else { L = normalize(vec3(-0.6, -0.2, 0.7)); col = vec3(0.9, 0.5, 0.25)*(0.3 + 2.5*uP[1]); dist = 60.0; soft = 8.0; }
  }
}
vec3 ambient(vec3 n){ return uScene == 1 ? vec3(0.03, 0.034, 0.042)*(0.6 + 0.4*n.y) : uScene == 3 ? vec3(0.012, 0.016, 0.03) : vec3(0.01, 0.012, 0.02); }
vec3 stars(vec3 d, float dens){
  vec3 q = d*210.0; ivec3 i = ivec3(floor(q)); float r = h3(i);
  float s = r > dens ? smoothstep(0.45, 0.0, length(fract(q) - 0.5)) : 0.0;
  vec3 c = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.82, 0.6), h3(i + 3));
  return c*s*(1.2 + 5.0*h3(i + 7));
}
vec3 env(vec3 d){
  if (uScene == 1){ vec3 c = vec3(0.006, 0.007, 0.01) + vec3(0.02, 0.022, 0.03)*smoothstep(-0.1, 0.6, d.y);
    if (BOUNCE == 1){ c += vec3(2.6)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));
      c += vec3(2.0, 2.1, 2.3)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x); } return c; }
  vec3 c = stars(d, uScene == 3 ? 0.996 : 0.9975);
  // Milky Way band and nebula haze
  vec3 mw = normalize(vec3(0.35, 0.6, -0.72)); float b = abs(dot(d, mw));
  c += vec3(0.16, 0.17, 0.24)*smoothstep(0.32, 0.0, b)*(0.35 + 0.9*fbm3(d*6.0, 5))*(uScene == 3 ? 1.0 : 0.6);
  c += stars(d*1.7 + 3.0, 0.985)*smoothstep(0.25, 0.0, b)*0.35;
  if (uScene == 3){ c += vec3(0.05, 0.07, 0.14)*smoothstep(0.45, -0.02, d.y)*uP[11] + vec3(0.02, 0.03, 0.07)*uP[11]; }
  if (uScene == 0) c += vec3(0.04, 0.07, 0.16)*smoothstep(0.2, -0.9, d.y);       // the curve of the upper air below
  return c;
}
// ---------- scene 0: the meteoroid ----------
float grain(vec3 p){
  p.xy = rot(uP[6])*p.xy; p.xz = rot(uP[6]*0.6 + 0.4)*p.xz;
  float r0 = length(p*vec3(1.0, 1.22, 1.1));
  if (r0 > 1.7) return (r0 - 1.4)*0.7;
  float d = r0 - 0.95 - 0.28*fbm3(p*1.3 + 2.0, 3) - 0.07*fbm3(p*4.5, 3) - 0.02*fbm3(p*12.0, 2);
  d *= 1.0 + 0.12*uP[3]*smoothstep(0.0, -1.0, p.x);          // the nose melts back a little
  return d*0.6;
}
float molecules(vec3 p){
  if (uP[4] < 0.01) return 1e3;
  float r = length(p.yz);
  if (r > 4.2 || p.x > 6.0) return 1e3;
  if (p.x > -1.25 && r < 1.55) return 1e3;
  vec3 q = p;
  float dx = max(-1.25 - q.x, 0.0);
  if (q.x < -1.25) q.x = -1.25 - pow(dx, 1.0 - 0.5*uP[7]);        // cells squash together just ahead of the nose
  q.yz *= 1.0 + 0.5*uP[7]*exp(-dx*1.5)*smoothstep(1.8, 0.4, r);  // and spread sideways around it
  q.x -= uP[5];
  vec3 c = vec3(0.95, 0.8, 0.85);
  vec3 id = floor(q/c); vec3 f = q - (id + 0.5)*c;
  f += (vec3(h3(ivec3(id)), h3(ivec3(id) + 5), h3(ivec3(id) + 9)) - 0.5)*c*0.6;
  float d = length(f) - 0.028 - 0.014*h3(ivec3(id) + 13);
  return d*0.45*uP[4] + (1.0 - uP[4])*0.5;
}
float shockD(vec3 p){ float r = length(p.yz); return p.x - (-1.3 + 0.3*r*r); }
// ---------- scene 1: ruler, sand grain, dust speck (units: mm) ----------
float rock(vec3 p, float r, float seed){ float d = length(p*vec3(1.0, 1.25, 1.08)) - r; return d - r*0.25*fbm3(p/r*1.1 + seed, 3) - r*0.06*fbm3(p/r*4.0 + seed, 2); }
// ---------- scene 2: Earth ----------
vec3 erot(vec3 p){ p.xz = rot(uP[8])*p.xz; p.xy = rot(0.41)*p.xy; return p; }
// ---------- scene 3: hillside ----------
float hills(vec3 p){ float h = 0.4*fbm3(vec3(p.xz*0.12, 1.0), 4) + 5.0*smoothstep(14.0, 60.0, length(p.xz))*fbm3(vec3(p.xz*0.03, 7.0), 4); return p.y - h; }
float pines(vec3 p){
  if (p.y > 5.0) return p.y - 4.6;
  vec2 c = vec2(5.0); vec2 id = floor(p.xz/c); vec2 f = p.xz - (id + 0.5)*c;
  vec2 eg = c*0.5 - abs(f); float edge = max(min(eg.x, eg.y), 0.0) + 0.35;   // never step past the cell edge into a neighbour's tree
  float hh = h2(ivec2(id)); vec2 cc = (id + 0.5)*c; if (hh < 0.45 || length(cc) < 4.0 || length(cc) > 34.0 || length(cc - vec2(1.5, 6.0)) < 4.0) return edge;
  f -= (vec2(h2(ivec2(id) + 3), h2(ivec2(id) + 8)) - 0.5)*2.5;
  float H = 2.2 + 2.0*h2(ivec2(id) + 11), base = 0.4*fbm3(vec3((id + 0.5)*c*0.12, 1.0), 4);
  float y = p.y - base;
  float cone = max(length(f)*cos(0.2) - (H - y)*sin(0.2), -y);
  float br = 0.06*fbm3(p*3.0, 3);
  return max(cone + br, y - H)*0.7;
}
vec2 map(vec3 p){
  if (uScene == 0){ vec2 r = vec2(grain(p), 1.0); r = opU(r, vec2(molecules(p), 2.0)); return r; }
  if (uScene == 1){
    vec2 r = vec2(p.y + 0.6, 6.0);                                            // desk
    r = opU(r, vec2(sdBox(p - vec3(0.0, -0.3, 0.0), vec3(9.0, 0.3, 2.2)) - 0.02, 3.0));   // ruler, top at y = 0
    r = opU(r, vec2(rock(p - vec3(0.75, 0.42, 0.35), 0.5, 3.0)*0.7, 4.0));    // sand grain (~1 mm)
    r = opU(r, vec2(rock(p - vec3(-0.85, 0.36, 0.25), 0.42, 9.0)*0.7, 5.0));  // dust speck
    return r;
  }
  if (uScene == 2){
    vec2 r = vec2(length(p) - 3.0, 7.0);
    vec3 q = p - vec3(-11.0, 3.2, -9.0); q.xy = rot(uP[0]*0.2)*q.xy;
    r = opU(r, vec2(rock(q, 0.7, 4.0)*0.7, 8.0));
    return r;
  }
  vec2 r = vec2(hills(p)*0.8, 10.0); r = opU(r, vec2(pines(p), 11.0)); return r;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  vec3 col = vec3(0.0); float tr = 1.0;
  if (uScene == 0){
    if (uP[1] + uP[2] < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
    const int N = 48; float tm = min(tmax, 40.0), dt = tm/float(N);
    for (int i = 0; i < N + int(uP[23]); i++){   // uP[23] = 0: a uniform bound keeps D3D from unrolling (slow compile)
      vec3 p = ro + rd*((float(i) + jit)*dt);
      float r = length(p.yz), sd = shockD(p), rr = length(p);
      // thin shock front + the hot crushed layer between it and the grain
      float shell = exp(-sd*sd/0.006)*smoothstep(2.0, 0.3, r)*step(p.x, 0.8);
      float layer = (sd > 0.0 && p.x < 0.4 && rr > 0.9) ? exp(-(rr - 0.95)*7.0)*smoothstep(0.4, -0.9, p.x) : 0.0;
      float n = fbm3(p*vec3(0.7, 1.6, 1.6) - vec3(uP[0]*9.0, 0.0, 0.0), 4);
      float w = 0.42 + 0.035*max(p.x, 0.0);
      float trail = p.x > 0.0 ? exp(-r*r/(w*w))*exp(-p.x*0.09)*(0.12 + 1.4*n*n) : 0.0;
      vec3 cs = vec3(0.55, 0.65, 1.0)*shell*1.6 + vec3(1.0, 0.82, 0.55)*layer*2.4;
      vec3 ct = mix(vec3(1.0, 0.75, 0.45), vec3(0.45, 1.0, 0.65), smoothstep(1.0, 12.0, p.x))*trail;
      vec3 e = (cs*uP[1] + ct*uP[2]*3.0)*(0.7 + 0.6*n);
      col += tr*e*dt*0.22; tr *= exp(-(shell + layer)*uP[1]*dt*0.02);
    }
    return vec4(col, tr);
  }
  if (uScene == 2){
    const int N = 36; float tm = min(tmax, 40.0), dt = tm/float(N);
    vec3 A = normalize(vec3(1.0, -0.25, 0.35)), C = vec3(-1.0, 0.6, 3.6);
    for (int i = 0; i < N + int(uP[23]); i++){   // uP[23] = 0: a uniform bound keeps D3D from unrolling (slow compile)
      vec3 p = ro + rd*((float(i) + jit)*dt);
      float h = length(p) - 3.0;
      float atm = h > 0.0 ? exp(-h/0.13)*1.2 : 0.0;
      float sun = max(dot(normalize(p), normalize(vec3(0.6, 0.55, 0.6))), 0.0) + 0.05;
      vec3 q = p - C; float s = dot(q, A); float r = length(q - A*s);
      float band = exp(-r*r/1.4)*uP[9]*1.6;
      vec3 cell = floor(p*9.0); float sp = h3(ivec3(cell)) > 0.993 ? smoothstep(0.4, 0.0, length(fract(p*9.0) - 0.5)) : 0.0;
      vec3 e = vec3(0.3, 0.55, 1.0)*atm*sun*1.6 + vec3(0.55, 0.6, 0.8)*band*(0.06 + 3.0*sp);
      col += tr*e*dt; tr *= exp(-atm*dt*0.1);
    }
    return vec4(col, tr);
  }
  return vec4(0.0, 0.0, 0.0, 1.0);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // rocky grain: dark silicate with lighter mineral flecks and metal glints; the nose glows as it melts
    vec3 q = p; q.xy = rot(uP[6])*q.xy;
    float g = fbm3(q*3.0, 4), fl = smoothstep(0.62, 0.7, fbm3(q*14.0, 3));
    m.alb = mix(vec3(0.07, 0.065, 0.06), vec3(0.26, 0.24, 0.21), smoothstep(0.35, 0.65, g));
    m.alb = mix(m.alb, vec3(0.6, 0.58, 0.52), fl*0.6); m.rough = 0.75 - 0.4*fl; m.metal = 0.25*fl;
    float nose = smoothstep(0.1, 0.9, dot(n, vec3(-1.0, 0.0, 0.0)));
    float hot = uP[3]*nose*(0.6 + 0.8*fbm3(q*6.0 + uP[0]*2.0, 3));
    m.emit = mix(vec3(1.0, 0.3, 0.05), vec3(1.0, 0.85, 0.5), hot)*hot*2.0;
  } else if (id < 2.5){
    // air molecules: pale blue, heating up close to the shock
    float heat = exp(-abs(shockD(p))*1.6)*smoothstep(2.6, 0.6, length(p.yz))*uP[7];
    m.alb = vec3(0.55, 0.7, 1.0); m.rough = 0.3; m.emit = mix(vec3(0.06, 0.1, 0.25), vec3(1.0, 0.8, 0.5)*2.0, heat);
  } else if (id < 3.5){
    // brushed steel ruler (dielectric-grey so it doesn't render black) with printed mm ticks
    m.alb = vec3(0.62, 0.64, 0.66)*(0.9 + 0.1*fbm3(vec3(p.x*30.0, p.y, p.z*1.5), 3)); m.metal = 0.3; m.rough = 0.28;
    if (n.y > 0.9){
      float mm = abs(fract(p.x + 0.5) - 0.5);
      float len = abs(fract(p.x/10.0 + 0.5) - 0.5) < 0.05 ? 1.2 : abs(fract(p.x/5.0 + 0.5) - 0.5) < 0.1 ? 0.85 : 0.55;
      float tick = smoothstep(0.045, 0.025, mm)*step(2.2 - len, p.z);
      m.alb = mix(m.alb, vec3(0.02), tick); m.rough = mix(m.rough, 0.6, tick);
    }
  } else if (id < 4.5){
    // quartz sand grain: frosted, translucent, honey-tinted with iron stain in pits
    m.alb = vec3(0.38, 0.3, 0.2)*(0.75 + 0.4*fbm3(p*8.0, 3)); m.rough = 0.45; m.sss = 0.3; m.sssCol = vec3(1.0, 0.8, 0.5);
    m.alb = mix(m.alb, vec3(0.5, 0.25, 0.1), 0.4*smoothstep(0.6, 0.75, fbm3(p*12.0, 3)));
  } else if (id < 5.5){
    m.alb = mix(vec3(0.05, 0.048, 0.045), vec3(0.24, 0.22, 0.2), smoothstep(0.4, 0.65, fbm3(p*9.0, 4))); m.rough = 0.7;
    float gl = smoothstep(0.7, 0.75, fbm3(p*30.0, 2)); m.alb += vec3(0.4)*gl; m.metal = 0.4*gl; m.rough -= 0.4*gl;
  } else if (id < 6.5){
    // dark walnut desk
    float gr = fbm3(vec3(p.x*0.4, p.y, p.z*6.0), 4);
    m.alb = vec3(0.18, 0.11, 0.07)*(0.7 + 0.6*gr); m.rough = 0.45;
  } else if (id < 7.5){
    vec3 q = erot(p)/3.0;
    float land = smoothstep(0.52, 0.56, fbm3(q*2.2 + 4.0, 5));
    float ice = smoothstep(0.82, 0.9, abs(q.y));
    vec3 ocean = vec3(0.01, 0.04, 0.1), ground = mix(vec3(0.12, 0.16, 0.06), vec3(0.32, 0.25, 0.16), fbm3(q*6.0, 3));
    m.alb = mix(ocean, ground, land); m.rough = mix(0.12, 0.8, land); m.spec = mix(1.0, 0.3, land);
    m.alb = mix(m.alb, vec3(0.85), ice);
    vec3 cq = q; cq.xz = rot(uP[0]*0.02)*cq.xz;
    float cl = smoothstep(0.55, 0.7, fbm3(cq*4.0 + 9.0, 5));
    m.alb = mix(m.alb, vec3(0.9), cl); m.rough = mix(m.rough, 0.9, cl);
    float night = smoothstep(0.1, -0.15, dot(n, normalize(vec3(0.6, 0.55, 0.6))));
    m.emit = vec3(1.0, 0.7, 0.35)*land*(1.0 - cl)*night*smoothstep(0.62, 0.7, fbm3(q*30.0, 3))*0.6;
  } else if (id < 8.5){
    m.alb = mix(vec3(0.04), vec3(0.16, 0.15, 0.14), fbm3(p*3.0, 3)); m.rough = 0.8;
    m.emit = vec3(0.5, 0.6, 0.9)*uP[10]*0.15;
  } else if (id < 10.5){
    // frosty grass hillside
    float g = fbm3(p*vec3(1.5, 1.0, 1.5), 4);
    m.alb = mix(vec3(0.05, 0.07, 0.05), vec3(0.4, 0.45, 0.5), smoothstep(0.5, 0.7, g + 0.25*n.y)); m.rough = 0.8;
    float sp = step(0.996, h3(ivec3(floor(p*30.0)))); m.emit = vec3(0.6, 0.75, 1.0)*sp*0.4*uP[11];
  } else {
    m.alb = vec3(0.02, 0.04, 0.03)*(0.7 + 0.6*fbm3(p*4.0, 3)); m.rough = 0.85;
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', BLUE = '#9fe3ff', HOT = '#ffb35c';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const shake = (t, t0, amp = 0.03) => { const k = Math.max(0, 1 - (t - t0) / 0.35) * (t >= t0 ? 1 : 0); return [amp * k * Math.sin(t * 90), amp * k * Math.sin(t * 71 + 1), 0]; };
// molecule scroll is integrated from a speed that ramps with the scene, so it never jumps
let MS = null; const DT = 1 / 600;
function molSpeed(t) { const hk = T('It hits'), en = T('Every December'); return t < hk ? 6 : t < en ? 6 + 30 * clamp((t - hk) / 1.2) : 6; }
function molX(t) { if (!MS) { MS = [0]; for (let i = 1; i < (DURATION + 2) / DT; i++) MS.push(MS[i - 1] + molSpeed(i * DT) * DT); }
  const f = Math.max(0, t) / DT, i = Math.min(Math.floor(f), MS.length - 2); return MS[i] + (MS[i + 1] - MS[i]) * (f - i); }
const P = (t, o = {}) => { const a = new Array(24).fill(0);
  a[0] = t; a[1] = o.shock ?? 1; a[2] = o.trail ?? 1; a[3] = o.melt ?? 1; a[4] = o.mol ?? 0; a[5] = molX(t); a[6] = t * 0.35; a[7] = o.pile ?? 0;
  a[8] = t * 0.05 + 2.2; a[9] = o.ribbon ?? 1; a[10] = o.pg ?? 0; a[11] = o.sky ?? 1; return a; };

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// 2D meteors for the sky scenes: deterministic streaks radiating from the Gemini radiant (screen point rx, ry)
function meteors(ctx, t, t0, rate, rx, ry, a = 1) {
  if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const n = Math.floor((t - t0) * rate) + 2;
  for (let i = Math.max(0, n - 8); i < n; i++) {
    const h = (k) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
    const ts = t0 + i / rate + h(1) * 0.3, life = 0.45 + 0.35 * h(2), u = (t - ts) / life; if (u < 0 || u > 1) continue;
    const ang = -Math.PI * 0.95 + h(3) * Math.PI * 0.9, d0 = 90 + 380 * h(4), L = 380 + 520 * h(5);
    const sx = rx + Math.cos(ang) * d0, sy = ry + Math.sin(ang) * d0 * -1;
    const k = ease.out(u), hx = sx + Math.cos(ang) * L * k, hy = sy - Math.sin(ang) * L * k;
    const tx = sx + Math.cos(ang) * L * Math.max(0, k - 0.35), ty = sy - Math.sin(ang) * L * Math.max(0, k - 0.35);
    const fadeA = a * Math.sin(Math.PI * u) * (0.6 + 0.4 * h(6));
    const gr = ctx.createLinearGradient(tx, ty, hx, hy); gr.addColorStop(0, 'rgba(160,255,190,0)'); gr.addColorStop(1, `rgba(255,248,225,${fadeA})`);
    ctx.strokeStyle = gr; ctx.lineWidth = 4 + 4 * h(7); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = `rgba(255,250,235,${fadeA})`; ctx.shadowColor = 'rgba(255,240,200,0.9)'; ctx.shadowBlur = 18; ctx.beginPath(); ctx.arc(hx, hy, 4 + 3 * h(7), 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.restore();
}
const RAD = [700, 360];
// A big fireball for the hook and the end: ph 0..1 along a fixed diagonal, head glow, a long green-gold train.
// The hook starts at ph 0.25 (already mid-flight on frame 0); the end scene arrives at ph 0.25 exactly at DURATION.
function fireball(ctx, ph, a = 1) {
  if (ph <= 0 || ph >= 1 || a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const x0 = W * 0.98, y0 = 120, x1 = W * 0.05, y1 = 1180, k = ph, hx = lerp(x0, x1, k), hy = lerp(y0, y1, k);
  const tk = Math.max(0, k - 0.5), tx = lerp(x0, x1, tk), ty = lerp(y0, y1, tk);
  const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(90,255,160,0)'); g.addColorStop(0.6, `rgba(150,255,190,${0.35 * a})`); g.addColorStop(1, `rgba(255,250,230,${a})`);
  ctx.strokeStyle = g; ctx.lineCap = 'round';
  for (const [w, al] of [[60, 0.16], [28, 0.4], [12, 1.0]]) { ctx.globalAlpha = al; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); }
  ctx.globalAlpha = a; const r = ctx.createRadialGradient(hx, hy, 0, hx, hy, 150); r.addColorStop(0, 'rgba(255,255,245,1)'); r.addColorStop(0.25, 'rgba(255,230,170,0.7)'); r.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = r; ctx.beginPath(); ctx.arc(hx, hy, 150, 0, TAU); ctx.fill(); ctx.restore();
}
const FBR = 0.42;   // fireball speed (path fractions per second)
const SKY0 = cam([0.0, 1.6, 0.0], [-2.0, 3.6, -10.0], 40, 0.0);
// Hook: frame 0 is the night hillside with a fireball already halfway across the sky
RLKIT.scenes.hook = {
  sfx(sc, S) { S('zip', 0.0, { gain: -2 }); S('roar', 0.05, { gain: -8 }); S('riser', 0.3, { gain: -8 }); },
  gl(sc, t) { const k = E(t, 0, sc.T.end + 0.4); return { id: 3, cam: cam(SKY0.pos, [SKY0.tgt[0] + 0.4 * k, SKY0.tgt[1] + 0.3 * k, SKY0.tgt[2]], 40 - 2 * k, 0.0), P: P(t) }; },
  ui(ctx, sc, t) { meteors(ctx, t, -2, 2.0, RAD[0], RAD[1], 0.8); fireball(ctx, 0.25 + t * FBR, 1);
    kinetic(ctx, t, 0.05, sc.T.end, 'YOU WISHED ON THIS', W / 2, 300, 104, { hi: [14, 15, 16, 17] }); },
};
// "You were wishing on a speck of dust." Hard flash into a macro shot on a ruler: a dust speck beside a sand grain
RLKIT.scenes.scale = {
  sfx(sc, S) { S('stamp', sc.T.at + 0.05); S('blip', T('speck')); S('ding', T('dust') + 0.15, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { id: 1, cam: cam([-0.9 + 1.4 * k, 3.6 - 0.6 * k, 9.5 - 1.5 * k], [0.0, 0.1, 0.6], 30, 0.025), P: P(t) }; },
  ui(ctx, sc, t) { const a = project([-0.85, 0.36, 0.25]), b = project([0.75, 0.42, 0.35]);
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'A SPECK OF DUST', W / 2, 300, 110, { hi: [10, 11, 12, 13, 14] });
    callout(ctx, t, T('speck'), sc.T.end, 'space dust', Math.max(260, a[0] - 60), a[1] - 330, a[0], a[1] - 40, { size: 44 });
    callout(ctx, t, T('dust') + 0.1, sc.T.end, 'sand grain', Math.min(W - 330, b[0] + 40), b[1] - 260, b[0], b[1] - 40, { size: 44 });
    title(ctx, t, T('dust') + 0.2, sc.T.end + 0.2, '≈ 1 MM', W / 2, 1300, 64, { col: YEL }); },
};
// "Most people think it burns up from friction. Wrong." Side view with the glow dimmed, then WRONG with a shake
RLKIT.scenes.myth = {
  sfx(sc, S) { S('blip', T('friction')); S('stamp', T('Wrong')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const on = E(t, T('Wrong') - 0.05, T('Wrong') + 0.3);
    return { id: 0, cam: cam(add3([0.6 - 1.2 * k, 0.5, 7.6 - 0.8 * k], shake(t, T('Wrong'), 0.04)), [0.3, 0.0, 0.0], 34, 0.01, -0.05), P: P(t, { shock: 0.15 + 0.85 * on, trail: 0.2 + 0.8 * on, melt: 0.2 + 0.8 * on }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('Wrong') - 0.3, 'FRICTION?', W / 2, 300, 140, { stagger: 0.03 });
    stamp(ctx, t, T('Wrong') - 0.02, sc.T.end + 0.2, 'WRONG', W / 2, 330, { size: 160, col: RED, rot: -0.06 }); },
};
// "It hits the air about forty times faster than a rifle bullet." Wide tracking shot, molecules streaking past
RLKIT.scenes.speed = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('roar', sc.T.at + 0.2, { gain: -6 }); S('blip', T('rifle')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { id: 0, cam: cam([-1.5 + 1.0 * k, 2.4, 9.5 - 1.5 * k], [0.8, 0.0, 0.0], 34, 0.01, 0.12 - 0.06 * k), P: P(t, { mol: 1, pile: 0.3 }) }; },
  ui(ctx, sc, t) { const a = fade(t, sc.T.at + 0.1, sc.T.end + 0.2, 0.3), v = lerp(0, 35, E(t, sc.T.at + 0.1, sc.T.at + 1.2));
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 640, 250, 0.8);
      shadowText(ctx, `${Math.round(v)} km/s`, W / 2, 315, 140, YEL, { weight: 900 });
      shadowText(ctx, '≈ 78,000 MPH', W / 2, 405, 40, '#fff', { weight: 700, ls: '3px' }); ctx.restore(); }
    kinetic(ctx, t, T('rifle') - 0.1, sc.T.end, '≈40× A RIFLE BULLET', W / 2, 560, 70, { bar: false }); },
};
// "So fast, the air can't escape." Head-on 3/4 view of the nose: the molecules squash together in front
RLKIT.scenes.pile = {
  sfx(sc, S) { S('seep', sc.T.at + 0.2); S('blip', T('escape')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { id: 0, cam: cam([-7.6 + 1.4 * k, 1.5, 6.6 - 0.8 * k], [-0.6, 0.0, 0.0], 34, 0.01, -0.04), P: P(t, { mol: 1, pile: E(t, sc.T.at, sc.T.end), shock: 0.35 + 0.3 * k }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, "AIR CAN'T ESCAPE", W / 2, 300, 104, { hi: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] });
    const s = project([-1.35, 0.0, 0.0]); ring(ctx, t, T('escape') - 0.2, sc.T.end + 0.2, s[0], s[1], 110, { col: BLUE, label: 'air molecules' }); },
};
// "It gets crushed. Thousands of degrees." Push in as the shock flares; live temperature
RLKIT.scenes.crush = {
  sfx(sc, S) { S('stamp', T('crushed')); S('sizzle', T('crushed') + 0.1, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { id: 0, cam: cam(add3([-6.2 + 1.6 * k, 1.0 + 0.3 * k, 5.6 - 1.0 * k], shake(t, T('crushed'), 0.03)), [-0.4, 0.0, 0.0], 34, 0.012, 0.05), P: P(t, { mol: 1 - 0.6 * k, pile: 1, shock: 0.65 + 0.6 * E(t, T('crushed') - 0.2, T('crushed') + 0.5), melt: k }) }; },
  ui(ctx, sc, t) { const a = fade(t, sc.T.at + 0.1, sc.T.end + 0.2, 0.3), v = lerp(-90, 2000, E(t, T('crushed') - 0.1, T('degrees') + 0.2));
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 640, 250, 0.8);
      shadowText(ctx, `${v >= 1999 ? '2,000+' : Math.round(v).toLocaleString('en-US')}°C`, W / 2, 315, 140, v > 900 ? HOT : BLUE, { weight: 900 });
      shadowText(ctx, 'CRUSHED AIR', W / 2, 405, 40, '#fff', { weight: 700, ls: '4px' }); ctx.restore(); } },
};
// "The dust boils away, and the air around it glows." Orbit round the grain, the trail streaming behind
RLKIT.scenes.boil = {
  sfx(sc, S) { S('sizzle', sc.T.at + 0.1, { gain: -2 }); S('ding', T('glows')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const a = 2.2 - 0.9 * k; return { id: 0, cam: cam([7.8 * Math.cos(a) - 1.0, 1.8 - 0.5 * k, 7.8 * Math.sin(a)], [2.0, 0.0, 0.0], 34, 0.01), P: P(t, { shock: 1.2, trail: 0.6 + 0.8 * E(t, T('air around') - 0.2, T('glows') + 0.5), melt: 1.3 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('air around') - 0.3, 'DUST BOILS', W / 2, 300, 130, { col: HOT, bar: false });
    kinetic(ctx, t, T('air around') + 0.1, sc.T.end, 'AIR GLOWS', W / 2, 300, 140, { hi: [4, 5, 6, 7, 8] }); },
};
// "Every December, Earth smashes through a trail of this dust." Space wide shot, the ribbon traced as Earth hits it
RLKIT.scenes.earth = {
  sfx(sc, S) { S('whoosh', sc.T.at, { gain: -4 }); S('riser', sc.T.at + 0.4, { gain: -8 }); S('stamp', T('smashes'), { gain: -6 }); S('ding', T('this dust'), { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { id: 2, cam: cam(add3([2.0 - 3.0 * k, 1.5 + 0.8 * k, 16.5 - 2.0 * k], shake(t, T('smashes'), 0.04)), [-1.2, 0.6, 0.0], 34, 0.0, 0.08), P: P(t, { ribbon: E(t, sc.T.at + 0.2, T('trail') + 0.3), pg: E(t, T('this dust') - 0.3, T('this dust') + 0.4) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'EVERY DECEMBER', W / 2, 290, 104, { hi: [6, 7, 8, 9, 10, 11, 12, 13] });
    const ph = project([-11.0, 3.2, -9.0]); callout(ctx, t, T('this dust') - 0.05, sc.T.end, 'from asteroid Phaethon', clamp(ph[0] + 60, 400, W - 460), Math.max(560, ph[1] - 200), ph[0], ph[1], { size: 40 });
    { const A = [1.0, -0.25, 0.35], C = [-1.0, 0.6, 3.6], pts = [-9, -6, -3, 0, 3, 6].map((u) => project([C[0] + A[0] * u, C[1] + A[1] * u, C[2] + A[2] * u]));
      glowLine(ctx, pts, ease.out(clamp(inv(T('smashes') - 0.1, T('this dust'), t))) * fade(t, sc.T.at, sc.T.end + 0.2, 0.3), 5, YEL, {}); }
    const e = project([0, 0, 0]); title(ctx, t, sc.T.at + 0.6, sc.T.end + 0.2, 'EARTH', e[0], e[1] + 40, 54, { ls: '6px' }); },
};
// "The Geminids. Up to a hundred and twenty an hour." Night hillside, meteors raining from Gemini
RLKIT.scenes.sky = {
  sfx(sc, S) { S('ding', sc.T.at + 0.2, { gain: -6 }); for (let i = 0; i < 5; i++) S('zip', sc.T.at + 0.5 + i * 0.55, { gain: -10 - i }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { id: 3, cam: cam([0.0, 1.6, 0.0], [-2.0 + 1.5 * k, 3.6 + 1.8 * k, -10.0], 40, 0.0), P: P(t) }; },
  ui(ctx, sc, t) { meteors(ctx, t, sc.T.at, 3.2, RAD[0], RAD[1], fade(t, sc.T.at, sc.T.end + 0.4, 0.3));
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'THE GEMINIDS', W / 2, 270, 112, { hi: [4, 5, 6, 7, 8, 9, 10, 11] });
    const a = fade(t, T('hundred') - 0.2, sc.T.end + 0.2, 0.3), v = lerp(0, 120, E(t, T('hundred') - 0.1, T('an hour')));
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 1150, 560, 220, 0.75);
      shadowText(ctx, `UP TO ${Math.round(v)}`, W / 2, 1150, 110, YEL, { weight: 900 }); shadowText(ctx, 'PER HOUR · DARK SKY', W / 2, 1225, 36, '#fff', { weight: 700, ls: '3px' }); ctx.restore(); } },
};
// "Look up after midnight." Low angle up past the pines; the peak date on screen
RLKIT.scenes.tip = {
  sfx(sc, S) { S('blip', T('after midnight')); for (let i = 0; i < 4; i++) S('zip', sc.T.at + 0.4 + i * 0.6, { gain: -12 - i }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { id: 3, cam: cam([2.0 - 1.0 * k, 0.9 + 0.4 * k, 6.0], [-1.0, 4.5 + 1.5 * k, -12.0], 40, 0.0, -0.04), P: P(t) }; },
  ui(ctx, sc, t) { meteors(ctx, t, sc.T.at - 3, 3.4, RAD[0] - 60, RAD[1] + 60, fade(t, sc.T.at, sc.T.end + 0.3, 0.3));
    const a = fade(t, sc.T.at + 0.05, sc.T.end + 0.2, 0.3);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 700, 250, 0.82);
      shadowText(ctx, 'PEAK NIGHT', W / 2, 270, 44, YEL, { weight: 800, ls: '5px' });
      shadowText(ctx, 'DEC 13–14, 2026', W / 2, 360, 92, '#fff', { weight: 900 });
      shadowText(ctx, 'AFTER MIDNIGHT · DARK SKY', W / 2, 425, 34, BLUE, { weight: 700, ls: '3px' }); ctx.restore(); } },
};
// "Every streak is a speck of dust, outshining the stars." Back to the opening sky; the fireball re-enters so that the
// last frame matches frame 0 and the replay loops
RLKIT.scenes.end = {
  sfx(sc, S) { S('whoosh', sc.T.at, { gain: -6 }); S('ding', T('outshining')); S('zip', DURATION - 0.6, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { id: 3, cam: cam(SKY0.pos, lerp3([-1.0, 4.6, -10.0], SKY0.tgt, k), lerp(37, 40, k), 0.0), P: P(t) }; },
  ui(ctx, sc, t) { meteors(ctx, t, sc.T.at, 2.6, RAD[0], RAD[1], 0.85); fireball(ctx, 0.25 + (t - DURATION) * FBR, 1);
    kinetic(ctx, t, sc.T.at + 0.1, DURATION - 0.6, 'A SPECK OF DUST', W / 2, 270, 96, { bar: false, col: YEL });
    kinetic(ctx, t, T('outshining') - 0.1, DURATION - 0.6, 'OUTSHINING STARS', W / 2, 395, 96, { stagger: 0.025 }); },
};
