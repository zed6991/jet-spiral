// Real kit: "How a Lighter Makes Fire in One Flick" (shorts/lighter-flick). A generic disposable flint lighter on dark
// slate: glossy red plastic body, steel hood with vent holes, knurled steel spark wheel, black gas button, steel nozzle.
// Cutaway (front z > cut removed): liquid butane, the wick that feeds the valve, the flint rod and its spring under the
// wheel. Volumes: the escaping gas (faint) and the flame (emissive teardrop, blue base). Sparks are 2D streaks.
'use strict';
RLKIT.accent = '#ffb347';
RLKIT.spp = 12;
RLKIT.expo = 1.45;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.55, vig: 0.3, grain: 0.018, sat: 1.06, fill: 6.0, backdrop: [0.17, 0.19, 0.23] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 220
#define HAS_VOLUME
// uP: 0 time, 1 cut z (>= 2 none), 2 wheel angle, 3 button pressed, 4 flame size, 5 gas, 6 spark light, 7 liquid level
const vec3 WC = vec3(0.14, 1.76, 0.0);      // spark wheel centre (axis z)
const vec3 NZ = vec3(-0.13, 1.6, 0.0);      // nozzle base
const int NLIGHT = 4;
vec3 tipP(){ return NZ + vec3(0.0, 0.12 + 0.02*uP[3], 0.0); }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(2.6, 2.6, 2.75); dist = 30.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.5, 1.75, 2.2); dist = 30.0; soft = 14.0; }
  else if (i == 2){ L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.45, 0.5, 0.58); dist = 30.0; soft = 10.0; }
  else {                                                   // flame + spark glow
    vec3 c = tipP() + vec3(0.0, 0.22, 0.0); vec3 d = c - p; dist = length(d); L = d/dist;
    float fl = 1.0 + 0.08*sin(uTime*23.0) + 0.05*sin(uTime*41.0);
    col = (vec3(1.0, 0.55, 0.2)*uP[4]*2.6*fl + vec3(1.0, 0.7, 0.3)*uP[6]*0.8)/(dist*dist + 0.15); soft = 6.0; dist -= 0.12;
  }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.032, 0.038)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.005, 0.006, 0.008) + vec3(0.018, 0.02, 0.026)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.4, 2.45, 2.6)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.45, 0.8, 0.4))));
    c += vec3(1.8, 2.0, 2.3)*smoothstep(0.04, 0.0, abs(d.y - 0.22))*smoothstep(0.15, 0.6, d.x);
    c += vec3(1.2)*smoothstep(0.035, 0.0, abs(d.y - 0.1))*smoothstep(-0.2, -0.6, d.x);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ return sdBox(p, b - r) - r; }
float body(vec3 p){ return sdRBox(p - vec3(0.0, 0.78, 0.0), vec3(0.37, 0.78, 0.2), 0.12); }
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 6.0);                                   // slate
  float cut = uP[1];
  float bnd = sdBox(p - vec3(0.0, 1.0, 0.0), vec3(0.6, 1.1, 0.4));
  if (bnd > 0.2) return opU(res, vec2(bnd, 1.0));
  float bd = body(p);
  float sh = abs(bd) - 0.02;
  res = opU(res, vec2(max(sh, p.z - cut), 1.0));
  if (cut < 1.9){
    float lq = max(bd + 0.025, p.y - uP[7]);
    float wick = sdCyl(p - vec3(NZ.x, 0.9, 0.0), 0.028, 0.7);
    lq = max(lq, -wick - 0.004);
    res = opU(res, vec2(max(lq, p.z - cut), 2.0));
    res = opU(res, vec2(max(wick, p.z - cut), 3.0));
    // flint rod + spring in a tube under the wheel
    vec3 f = p - vec3(WC.x, 0.0, 0.0);
    float rod = max(length(f.xz) - 0.03, abs(f.y - 1.555) - 0.09);
    res = opU(res, vec2(rod, 4.0));
    float sp = max(length(vec2(length(f.xz) - 0.034, mod(f.y, 0.045) - 0.0225)) - 0.008, abs(f.y - 1.3) - 0.17);
    res = opU(res, vec2(sp, 5.0));
    float tube = max(abs(length(f.xz) - 0.05) - 0.008, abs(f.y - 1.38) - 0.27);
    res = opU(res, vec2(max(tube, p.z - cut), 5.0));
  }
  // top seat (black plastic) + gas button that pivots down when pressed
  float seat = sdRBox(p - vec3(0.0, 1.565, 0.0), vec3(0.38, 0.03, 0.2), 0.02);
  res = opU(res, vec2(max(seat, p.z - cut), 7.0));
  vec3 b = p - vec3(0.25, 1.62 - 0.035*uP[3], 0.0); b.xy = rot(-0.12*uP[3])*b.xy;
  float btn = sdRBox(b, vec3(0.13, 0.04, 0.15), 0.02);
  res = opU(res, vec2(btn, 7.0));
  // nozzle (lifts with the valve)
  float nz = sdCyl(p - (NZ + vec3(0.0, 0.06 + 0.02*uP[3], 0.0)), 0.036, 0.06);
  nz = max(nz, -sdCyl(p - tipP(), 0.012, 0.05));
  res = opU(res, vec2(nz, 8.0));
  // steel hood around the nozzle, open on top and on the wheel side
  vec3 h = p - vec3(-0.08, 1.76, 0.0);
  float hood = abs(sdRBox(h, vec3(0.3, 0.18, 0.205), 0.04)) - 0.01;
  hood = max(hood, h.y - 0.16);
  hood = max(hood, -sdBox(p - vec3(0.25, 1.85, 0.0), vec3(0.2, 0.2, 0.17)));
  res = opU(res, vec2(max(hood, p.z - cut), 9.0));
  // knurled spark wheel (+ its two plastic guards)
  vec3 w = p - WC; float ang = atan(w.y, w.x) - uP[2];
  float wr = length(w.xy) - 0.115 - 0.006*smoothstep(-0.3, 0.3, sin(ang*36.0));
  float wheel = max(wr*0.8, abs(w.z) - 0.07);
  res = opU(res, vec2(wheel, 10.0));
  float guard = max(length(w.xy) - 0.13, abs(abs(w.z) - 0.095) - 0.015);
  guard = max(guard, -(p.y - 1.62) + 0.0);
  res = opU(res, vec2(max(guard, p.z - (cut < 1.9 ? cut : 3.0)), 7.0));
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  bool sect = uP[1] < 1.9 && abs(p.z - uP[1]) < 0.003 && n.z > 0.9;
  if (id < 1.5){                                               // glossy red plastic body with a moulding seam and grip ribs at the base
    m.alb = vec3(0.62, 0.06, 0.05)*(0.92 + 0.08*noise3(p*40.0)); m.rough = 0.14; m.spec = 1.0;
    m.alb *= 1.0 - 0.5*smoothstep(0.006, 0.0, abs(p.z))*step(0.25, abs(p.x));
    if (p.y < 0.18) m.rough += 0.2*step(0.5, fract(p.y*40.0));
    if (sect){ m.alb = vec3(0.75, 0.2, 0.17); m.rough = 0.5; }
    if (abs(p.z - uP[1]) < 0.025 && uP[1] < 1.9 && n.z < 0.5 && length(p.xy - vec2(0.0, 0.78)) < 2.0) m.alb *= 1.0;
  } else if (id < 2.5){ m.alb = vec3(0.3, 0.29, 0.42); m.rough = 0.04; m.spec = 1.0; m.sss = 0.3; m.sssCol = vec3(0.7, 0.7, 1.0);
    if (sect) m.alb = vec3(0.36, 0.34, 0.5); }                   // liquid butane
  else if (id < 3.5){ m.alb = vec3(0.85, 0.82, 0.75); m.rough = 0.8; m.alb *= 0.85 + 0.15*noise3(p*80.0); }    // fibre wick
  else if (id < 4.5){ m.alb = vec3(0.3, 0.3, 0.32); m.rough = 0.6; m.metal = 0.3; m.alb *= 0.8 + 0.4*noise3(p*120.0); } // flint
  else if (id < 5.5){ m.alb = vec3(0.72, 0.73, 0.75); m.metal = 0.9; m.rough = 0.25; }                                   // spring + tube
  else if (id < 6.5){                                          // dark slate, cleft texture + specks
    float g = fbm3(vec3(p.x*1.4, 0.0, p.z*1.4), 5), f = fbm3(p*12.0, 3);
    m.alb = vec3(0.07, 0.075, 0.08)*(0.75 + 0.5*g); m.rough = 0.45 + 0.25*f; m.spec = 0.8;
    m.alb = mix(m.alb, vec3(0.16), step(0.985, h3(ivec3(floor(p*90.0)))));
  } else if (id < 7.5){ m.alb = vec3(0.025); m.rough = 0.35; m.alb *= 0.9 + 0.2*noise3(p*90.0); }                     // black plastic
  else if (id < 8.5){ m.alb = vec3(0.8, 0.8, 0.82); m.metal = 0.9; m.rough = 0.15; }                                     // nozzle
  else if (id < 9.5){                                          // brushed steel hood with vent holes
    m.alb = vec3(0.78, 0.79, 0.81); m.metal = 0.85; m.rough = 0.2 + 0.06*noise3(vec3(p.x*200.0, p.y*3.0, p.z*3.0));
    vec2 u = vec2(p.x*16.0, (p.y - 1.62)*16.0); vec2 c = floor(u), fc = fract(u) - 0.5;
    float hole = smoothstep(0.24, 0.18, length(fc))*step(0.18, abs(p.z))*step(1.64, p.y)*step(p.y, 1.86)*step(abs(c.x + 1.0), 3.0);
    m.alb = mix(m.alb, vec3(0.01), hole); m.metal *= 1.0 - hole;
  } else {                                                     // knurled spark wheel
    m.alb = vec3(0.6, 0.61, 0.63); m.metal = 0.9; m.rough = 0.3;
    vec3 w = p - WC; float ang = atan(w.y, w.x) - uP[2]; m.alb *= 0.8 + 0.2*smoothstep(-0.3, 0.3, sin(ang*36.0));
  }
  return m;
}
vec3 flameEmit(vec3 p){
  float S = uP[4]; if (S < 0.01) return vec3(0.0);
  vec3 q = p - tipP(); float H = 0.62*S; float h = q.y/H;
  if (h < -0.05 || h > 1.0) return vec3(0.0);
  q.x += 0.025*sin(uTime*17.0 + h*5.0)*h + 0.015*sin(uTime*31.0)*h;
  float R = (0.02 + 0.1*pow(max(h, 0.0), 0.45)*pow(max(1.0 - h, 0.0), 0.9))*(0.6 + 0.4*S);
  float r = length(q.xz);
  float core = smoothstep(R, R*0.35, r);
  vec3 blue = vec3(0.25, 0.45, 1.0)*2.2*smoothstep(0.32, 0.02, h);
  vec3 yel = mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.85, 0.5), smoothstep(R, 0.0, r))*7.0*smoothstep(0.08, 0.3, h)*smoothstep(1.0, 0.55, h);
  return (blue + yel)*core*S;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  vec3 bmin = vec3(-0.5, 1.6, -0.35), bmax = vec3(0.25, 2.8, 0.35);
  vec3 iv = 1.0/rd, ta = (bmin - ro)*iv, tb = (bmax - ro)*iv, tn = min(ta, tb), tf = max(ta, tb);
  float t0 = max(max(tn.x, tn.y), max(tn.z, 0.0)), t1 = min(min(tf.x, tf.y), min(tf.z, tmax));
  if (t1 <= t0 || (uP[4] < 0.01 && uP[5] < 0.01)) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 56; float dt = (t1 - t0)/float(N);
  vec3 acc = vec3(0.0); float T = 1.0;
  for (int i = 0; i < N; i++){
    vec3 q = ro + rd*(t0 + (float(i) + jit)*dt);
    acc += T*flameEmit(q)*dt;
    if (uP[5] > 0.01){                                          // escaping butane: faint shimmering plume
      vec3 g = q - tipP(); float h = g.y;
      if (h > 0.0){ float rr = length(g.xz), rad = 0.02 + 0.35*h;
        float d = smoothstep(rad, 0.0, rr)*smoothstep(0.8, 0.1, h)*smoothstep(0.25, 0.7, fbm3(q*vec3(9.0, 5.0, 9.0) - vec3(0.0, uTime*4.0, 0.0), 3))*uP[5];
        acc += T*d*vec3(0.45, 0.6, 0.9)*dt*1.8; T *= exp(-d*dt*0.5); }
    }
  }
  return vec4(acc, T);
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff6a3d', BLUE = '#7fb8ff';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (a, d, y) => [d * Math.sin(a), y, d * Math.cos(a)];
const cutIn = (t, t0) => lerp(1.0, 0.0, E(t, t0 + 0.05, t0 + 0.6));
const WCJ = [0.14, 1.76, 0.0], TIP = [-0.13, 1.72, 0.0], CONTACT = [0.1, 1.655, 0.0];
// thumb flicks: each spins the wheel ~2.4 rad in 0.25 s; the sparks scene also rolls it slowly
const flicks = () => [T('flick'), T('spins'), T('scrapes'), T('land') - 0.25];
function wheelAng(t) {
  let a = 0; for (const f of flicks()) a += 2.4 * ease.out(clamp(inv(f, f + 0.25, t)));
  a += 5.0 * Math.max(0, Math.min(t, T('land') - 0.3) - T('scrapes')) * (t > T('scrapes') ? 1 : 0);
  return -a;
}
const sparking = (t) => flicks().some((f) => t >= f && t < f + 0.45) || (t >= T('scrapes') && t < T('land'));
const pressed = (t) => ((t >= T('flick') - 0.15 && t < T('Inside') - 0.2) || (t >= T('Press') && t < T('Let go'))) ? 1 : 0;
const flame = (t) => Math.max(E(t, T('fire') - 0.1, T('fire') + 0.25) * (1 - E(t, T('Inside') - 0.4, T('Inside') - 0.1)),
  ease.out(clamp(inv(T('whoosh') - 0.1, T('whoosh') + 0.3, t))) * (1 + 0.25 * E(t, T('Fire Let') - 0.1, T('Fire Let') + 0.3) - 0.25 * E(t, T('Let go'), T('Let go') + 0.5)) * (1 - E(t, T('starves') - 0.1, T('starves') + 0.5)));
const gas = (t) => (pressed(t) && flame(t) < 0.05 && t > T('Press') ? 1 : 0) * E(t, T('rushes') - 0.4, T('rushes') + 0.3);
// P: time, cut, wheel angle, pressed, flame, gas, spark light, level
const P = (t, o = {}) => [t, o.cut ?? 3, wheelAng(t), pressed(t), flame(t), o.gas ?? gas(t), sparking(t) ? 0.6 + 0.4 * Math.sin(t * 60) : 0, 1.12];

// sparks: hot flecks scraped off the flint at the wheel contact, flying towards the nozzle and falling
function sparks(ctx, t) {
  if (!sparking(t) && !sparking(t - 0.3)) return;
  const [cx, cy, cz] = project(CONTACT); if (cz <= 0) return; const [ux] = project([CONTACT[0] - 0.1, CONTACT[1], 0]); const s = Math.abs(cx - ux) * 10;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 60; i++) {
    const born = Math.floor(t * 120) / 120 - (i % 30) / 120 - (i >= 30 ? 0.12 : 0); if (!sparking(born)) continue;
    const age = t - born; if (age < 0 || age > 0.32) continue;
    const r1 = Math.sin(i * 12.9898 + Math.floor(born * 120) * 78.233) * 43758.5453 % 1, r2 = Math.sin(i * 4.1 + Math.floor(born * 120) * 3.7) * 9631.7 % 1;
    const vx = -(0.9 + 0.8 * Math.abs(r1)) * s, vy = -(0.3 + 0.9 * r2) * s;
    const x = cx + vx * age, y = cy + vy * age + 1.6 * s * age * age; const tx = x - vx * 0.02, ty = y - (vy + 3.2 * s * age) * 0.02;
    const k = 1 - age / 0.32; ctx.strokeStyle = `rgba(255,${Math.round(150 + 90 * k)},${Math.round(60 + 120 * k)},${k})`; ctx.lineWidth = 2 + 3 * k; ctx.lineCap = 'round';
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
  }
  ctx.restore();
}
function flow(ctx, t, t0, t1, pts3, col, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  const pts = pts3.map((p) => project(p)); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1], gap = o.gap ?? 70, sp = o.speed ?? 200, sz = o.size ?? 18;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = o.w ?? 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 14;
  for (let s = ((t - t0) * sp) % gap; s < tot; s += gap) {
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const k = (s - L[i - 1]) / Math.max(1e-3, L[i] - L[i - 1]); const x = lerp(pts[i - 1][0], pts[i][0], k), y = lerp(pts[i - 1][1], pts[i][1], k);
    const ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]); const e = Math.min(1, s / 40, (tot - s) / 40);
    ctx.save(); ctx.globalAlpha *= Math.max(0, e); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(-sz * 0.6, -sz); ctx.lineTo(sz * 0.4, 0); ctx.lineTo(-sz * 0.6, sz); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
const line3 = (a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => lerp3(a, b, i / n));
// squeezed molecules: a packed cluster drawn over the liquid
function squeeze(ctx, t, t0, t1) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return; const k = E(t, t0 + 0.3, t0 + 1.6);
  const [cx, cy] = project([0.0, 0.62, 0.0]); const spread = lerp(150, 62, k);
  ctx.save(); ctx.globalAlpha *= a;
  for (let i = 0; i < 26; i++) { const ang = i * 2.399, r = Math.sqrt(i / 26) * spread * 2.2; const x = cx + Math.cos(ang) * r + 6 * Math.sin(t * 13 + i) * (1 - k * 0.7), y = cy + Math.sin(ang) * r * 0.8 + 6 * Math.cos(t * 11 + i) * (1 - k * 0.7);
    ctx.fillStyle = '#dcd6ff'; ctx.shadowColor = '#a99bff'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (const d of [-1, 1]) { const x0 = cx + d * (spread * 2.6 + 90), x1 = cx + d * (spread * 2.6 + 20);
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.moveTo(x1 + d * 22, cy - 22); ctx.lineTo(x1, cy); ctx.lineTo(x1 + d * 22, cy + 22); ctx.stroke(); }
  ctx.restore();
}

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
RLKIT.ui = (ctx, t) => sparks(ctx, t);
const HOOK0 = cam(orb(0.55, 6.6, 2.3), [0.0, 1.35, 0], 34);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05); S('flick', T('flick')); S('ignite', T('fire')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam(orb(lerp(0.55, 0.4, k), lerp(6.6, 4.4, k), lerp(2.3, 2.15, k)), lerp3(HOOK0.tgt, [0.0, 1.55, 0], k), 34, 0.012), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, sc.T.end, 'ONE FLICK', W / 2, 270, 130, { bar: false });
    kinetic(ctx, t, T('fire') - 0.1, sc.T.end, '= FIRE?', W / 2, 410, 140, { col: YEL });
  },
};
RLKIT.scenes.butane = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1, { gain: -6 }); S('blip', T('butane')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.2 - 0.1 * k, 4.8 - 0.4 * k, 1.6), [0, 1.0, 0], 34, 0.01), P: P(t, { cut: cutIn(t, sc.T.at) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('butane') - 0.1, sc.T.end, 'BUTANE', W / 2, 300, 150, { hi: [0, 1, 2, 3, 4, 5] });
    pin3(ctx, t, T('fuel') - 0.1, sc.T.end, [0.15, 0.6, 0.0], 'liquid fuel', { dx: 0, dy: -260 });
  },
};
RLKIT.scenes.squeeze = {
  sfx(sc, S) { S('stamp', T('liquid')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.08 + 0.08 * k, 3.6 - 0.3 * k, 1.05), [0, 0.8, 0], 34, 0.008), P: P(t, { cut: 0 }) }; },
  ui(ctx, sc, t) {
    squeeze(ctx, t, T('squeezed') - 0.1, sc.T.end + 0.1);
    kinetic(ctx, t, T('squeezed') - 0.1, sc.T.end, 'SQUEEZED HARD', W / 2, 270, 112, { stagger: 0.025, bar: false });
    kinetic(ctx, t, T('liquid') - 0.15, sc.T.end, '= LIQUID', W / 2, 400, 120, { col: YEL });
  },
};
RLKIT.scenes.press = {
  sfx(sc, S) { S('valve', T('Press') + 0.15); S('blip', T('valve')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.85 - 0.3 * k, 2.45, 2.6 - 0.3 * k], [0.02, 1.62, 0], 34, 0.006), P: P(t, { cut: 0 }) }; },
  ui(ctx, sc, t) {
    pin3(ctx, t, T('Press') - 0.05, sc.T.end, [0.3, 1.63, 0.12], 'gas button', { dx: -300, dy: 230 });
    pin3(ctx, t, T('valve') - 0.15, sc.T.end, [TIP[0], TIP[1], 0.03], 'valve', { dx: -170, dy: -190 });
    kinetic(ctx, t, T('valve') - 0.15, sc.T.end, 'VALVE OPENS', W / 2, 300, 120, { hi: [6, 7, 8, 9, 10] });
  },
};
RLKIT.scenes.gas = {
  sfx(sc, S) { S('gas', T('rushes')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.3 - 0.1 * k, 1.9, 3.3 - 0.3 * k], [-0.08, 1.45, 0], 34, 0.006), P: P(t, { cut: 0 }) }; },
  ui(ctx, sc, t) {
    flow(ctx, t, T('rushes') - 0.2, sc.T.end + 0.2, line3([TIP[0], 0.7, 0.02], [TIP[0], 1.62, 0.02], 10), BLUE, { speed: 260 });
    kinetic(ctx, t, T('rushes') - 0.1, T('gas') - 0.15, 'RUSHES OUT', W / 2, 300, 120, { bar: false, stagger: 0.025 });
    kinetic(ctx, t, T('gas') - 0.15, sc.T.end, 'BACK TO GAS', W / 2, 300, 120, { col: BLUE, bar: false, stagger: 0.025 });
  },
};
RLKIT.scenes.wheel = {
  sfx(sc, S) { S('flick', T('spins')); S('blip', T('steel wheel')); S('blip', T('flint')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.85 - 0.2 * k, 1.95, 1.6 - 0.15 * k], [0.12, 1.62, 0], 34, 0.004), P: P(t, { cut: 0, gas: 0 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('steel wheel') - 0.2, sc.T.end, 'ROUGH STEEL WHEEL', W / 2, 300, 88, { hi: [6, 7, 8, 9, 10, 11], stagger: 0.02 });
    pin3(ctx, t, T('flint') - 0.15, sc.T.end, [0.14, 1.52, 0.0], 'flint', { dx: -220, dy: 160 });
  },
};
RLKIT.scenes.scrape = {
  sfx(sc, S) { S('sparks', sc.T.at + 0.1); S('sparks', T('burn'), { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-0.1 + 0.15 * k, 2.0, 1.9 - 0.2 * k], [0.0, 1.7, 0], 34, 0.004), P: P(t, { cut: 0, gas: 0 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, T('burn') - 0.1, 'TINY METAL BITS', W / 2, 300, 104, { stagger: 0.025 });
    kinetic(ctx, t, T('burn') - 0.1, sc.T.end, 'ON FIRE', W / 2, 300, 150, { col: YEL, bar: false });
  },
};
RLKIT.scenes.whoosh = {
  sfx(sc, S) { S('flick', T('land') - 0.25); S('ignite', T('whoosh')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.35 - 0.1 * k, 3.4 - 0.3 * k, 2.05), [-0.05, 1.9, 0], 34, 0.008), P: P(t, { gas: t < T('whoosh') ? 0.8 : 0 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('whoosh') - 0.1, 'SPARKS + GAS', W / 2, 300, 120, { stagger: 0.025 }); },
};
RLKIT.scenes.fire = {
  sfx(sc, S) { S('stamp', sc.T.at + 0.02); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.4); return { cam: cam(orb(-0.25 + 0.1 * k, 2.9, 2.0), [-0.1, 2.0, 0], 34, 0.008), P: P(t) }; },
  ui(ctx, sc, t) { stamp(ctx, t, sc.T.at + 0.02, sc.T.end + 0.1, 'FIRE', W / 2, 330, { size: 170, col: YEL, rot: -0.04 }); },
};
RLKIT.scenes.starve = {
  sfx(sc, S) { S('valve', T('shuts')); S('whoosh', T('starves'), { gain: -8 }); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3(orb(-0.1, 3.6, 2.0), HOOK0.pos, k), lerp3([-0.05, 1.7, 0], HOOK0.tgt, k), 34, 0.01), P: P(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('shuts') - 0.15, DURATION + 1, 'NO GAS', W / 2, 270, 130, { bar: false });
    kinetic(ctx, t, T('starves') - 0.1, DURATION + 1, 'NO FLAME', W / 2, 400, 130, { col: YEL });
  },
};
