// Real kit: "How a Thermos Keeps Coffee Hot for Hours" (shorts/thermos-hot). A brushed-steel vacuum flask with a black
// silicone grip band and threaded neck, its steel cup-cap full of coffee on a walnut table, steam from both.
// Cutaway (front z > cut removed): outer bottle, the empty vacuum gap, a mirror-polished inner bottle joined to the outer
// one only at the thin neck lip, and the drink (hot coffee, or iced water with frosted cubes). The inner bottle can lift
// out ("two bottles") and the neck can glow ("the only bridge").
'use strict';
RLKIT.accent = '#ffb347';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.28, grain: 0.016, sat: 1.05, fill: 7.0, backdrop: [0.33, 0.29, 0.25] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 220
#define HAS_VOLUME
// uP: 0 time, 1 cut z (>= 2 none), 2 inner bottle lift, 3 cold (iced water), 4 neck glow, 5 steam, 6 cup on table,
//     7 cap on flask (< 0 hidden, 0 raised .. 1 screwed on), 8 drink level, 9 warm glow in the drink
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 cool = mix(vec3(1.0), vec3(0.7, 0.85, 1.15), uP[3]);
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.4, 3.1, 2.7)*cool; dist = 30.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.6, 1.8, 2.2); dist = 30.0; soft = 14.0; }
  else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.55, 0.55, 0.6); dist = 30.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.034, 0.032, 0.032)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.008, 0.007, 0.006) + vec3(0.024, 0.021, 0.018)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.6, 2.5, 2.3)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.45, 0.8, 0.4))));
    c += vec3(2.0, 2.1, 2.3)*smoothstep(0.04, 0.0, abs(d.y - 0.22))*smoothstep(0.15, 0.6, d.x);
    c += vec3(1.4, 1.25, 1.1)*smoothstep(0.035, 0.0, abs(d.y - 0.1))*smoothstep(-0.2, -0.6, d.x);
    c += vec3(0.45, 0.3, 0.2)*smoothstep(0.3, 0.0, abs(d.y + 0.15));                              // warm table bounce
  }
  return c;
}
float rO(float y){ return mix(0.62, 0.44, smoothstep(2.7, 3.05, y)); }
float rI(float y){ return mix(0.5, 0.36, smoothstep(2.62, 3.0, y)); }
float solidO(vec3 p){ return max((length(p.xz) - rO(p.y))*0.85, max(-p.y, p.y - 3.25)); }
float solidI(vec3 q){ return max((length(q.xz) - rI(q.y))*0.85, max(0.22 - q.y, q.y - 3.25)); }
float ice(vec3 q){
  float d = 1e3; float lv = uP[8];
  for (int i = 0; i < 4; i++){
    float fi = float(i); vec3 c = vec3(0.19*cos(fi*1.9 + 0.4), lv - 0.04 + 0.03*sin(fi*2.7), 0.19*sin(fi*1.9 + 0.4) - 0.04);
    vec3 r = q - c; r.xz = rot(fi*0.9)*r.xz; r.xy = rot(0.3*sin(fi*1.3))*r.xy;
    d = min(d, sdBox(r, vec3(0.085)) - 0.025);
  }
  return d;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 6.0);                                    // walnut table
  float cut = uP[1];
  float bnd = max(length(p.xz) - 0.75, p.y - 4.9);
  if (bnd < 0.15){
    float rho = length(p.xz);
    float so = solidO(p);
    float os = abs(so) - 0.016;
    os = max(os, -max(rho - 0.42, 2.95 - p.y));                  // open mouth
    res = opU(res, vec2(max(os, p.z - cut), 1.0));
    vec3 q = p - vec3(0.0, uP[2], 0.0);
    float si = solidI(q);
    float is = abs(si) - 0.012;
    is = max(is, -max(length(q.xz) - 0.34, 2.95 - q.y));
    res = opU(res, vec2(max(is, p.z - cut), 2.0));
    float lip = max(abs(length(q.xz) - 0.4) - 0.05, abs(q.y - 3.25) - 0.03) - 0.008;
    res = opU(res, vec2(max(lip, p.z - cut), 3.0));
    if (cut < 1.9){
      float lq = max(si + 0.014, q.y - uP[8]);
      if (uP[3] > 0.5){ float ic = ice(q); lq = max(lq, -ic); res = opU(res, vec2(max(max(ic, si + 0.014), p.z - cut), 5.0)); }
      res = opU(res, vec2(max(lq, p.z - cut), 4.0));
    }
    if (uP[7] >= 0.0){                                           // screw cap coming down onto the neck
      vec3 c = p - vec3(0.0, 3.08 + 1.3*(1.0 - uP[7]), 0.0); c.xz = rot(6.0*(1.0 - uP[7]))*c.xz;
      float cap = sdRCyl(c - vec3(0.0, 0.3, 0.0), 0.5, 0.3, 0.06);
      res = opU(res, vec2(max(cap, p.z - cut), 7.0));
    }
  } else res = opU(res, vec2(bnd, 1.0));
  if (uP[6] > 0.5){                                              // the cup-cap on the table, full of coffee
    vec3 c = p - vec3(1.3, 0.0, 0.5);
    float cs = abs(sdRCyl(c - vec3(0.0, 0.36, 0.0), 0.4, 0.36, 0.03)) - 0.018;
    cs = max(cs, -max(length(c.xz) - 0.37, 0.6 - c.y));
    res = opU(res, vec2(cs, 8.0));
    float cf = max(length(c.xz) - 0.385, max(0.05 - c.y, c.y - 0.67));
    res = opU(res, vec2(cf, 9.0));
  }
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  float rho = length(p.xz), phi = atan(p.x, p.z);
  bool sect = uP[1] < 1.9 && abs(p.z - uP[1]) < 0.003 && n.z > 0.9;
  if (id < 1.5 || (id > 7.5 && id < 8.5)){                    // outer bottle / cup: brushed steel
    float br = noise3(vec3(p.x*3.0, p.y*240.0, p.z*3.0)), sm = fbm3(p*2.0 + 3.0, 3);
    m.alb = vec3(0.76, 0.77, 0.79)*(0.93 + 0.07*br); m.metal = 0.85; m.rough = 0.17 + 0.07*br + 0.08*smoothstep(0.5, 0.75, sm);
    if (id < 1.5){
      bool outer = rho > rO(p.y) - 0.006;
      if (!outer){ m.alb = vec3(0.55, 0.56, 0.58); m.rough = 0.35; m.metal = 0.6; }   // gap side of the outer wall
      if (outer && p.y > 1.0 && p.y < 1.9){                        // black silicone grip band with ridges
        float rg = smoothstep(0.35, 0.5, abs(fract(p.y*14.0) - 0.5));
        m.alb = vec3(0.035)*(1.0 - 0.4*rg); m.metal = 0.0; m.rough = 0.55 - 0.2*rg;
      }
      if (outer && p.y > 3.02 && p.y < 3.2) m.alb *= 1.0 - 0.55*step(0.55, fract(p.y*32.0 + phi*0.16));   // threads
      m.alb *= 1.0 - 0.6*smoothstep(0.008, 0.0, abs(p.y - 0.12))*step(0.5, rho);                         // foot seam
      m.emit = vec3(1.0, 0.45, 0.12)*uP[4]*smoothstep(3.12, 3.22, p.y)*0.5;
    }
    if (sect && id < 1.5){ m.alb = vec3(0.86, 0.87, 0.9); m.metal = 0.2; m.rough = 0.4; m.emit = vec3(0.0); }
  } else if (id < 2.5){                                        // inner bottle: mirror polish
    m.alb = vec3(0.9, 0.9, 0.92); m.metal = 1.0; m.rough = 0.035;
    m.emit = vec3(1.0, 0.45, 0.12)*uP[4]*smoothstep(3.12, 3.22, p.y - uP[2])*0.5;
    if (sect){ m.alb = vec3(0.95); m.metal = 0.2; m.rough = 0.35; }
  } else if (id < 3.5){ m.alb = vec3(0.8, 0.8, 0.82); m.metal = 0.85; m.rough = 0.18; m.emit = vec3(1.0, 0.45, 0.12)*uP[4]*0.9; }   // neck lip
  else if (id < 4.5){                                          // the drink: coffee or iced water
    m.alb = mix(vec3(0.06, 0.03, 0.015), vec3(0.22, 0.45, 0.58), uP[3]); m.rough = 0.04; m.spec = 1.0;
    m.emit = vec3(1.0, 0.4, 0.1)*uP[9]*0.04*(1.0 - uP[3]);
    if (sect) m.alb *= 1.6;
  } else if (id < 5.5){ m.alb = vec3(0.82, 0.9, 0.96); m.rough = 0.22; m.sss = 0.6; m.sssCol = vec3(0.6, 0.85, 1.0); }  // frosted ice
  else if (id < 6.5){                                          // walnut planks along x
    float plank = floor(p.z/0.55); float pz = fract(p.z/0.55);
    float g = fbm3(vec3(p.x*0.6, plank*7.0, pz*9.0 + plank*3.0), 5);
    float ring = 0.5 + 0.5*sin((p.z*14.0 + g*6.0) + plank*2.0);
    m.alb = vec3(0.3, 0.17, 0.09)*(0.75 + 0.35*g + 0.12*ring)*(0.9 + 0.2*h1(plank*13.0));
    m.alb *= 1.0 - 0.65*smoothstep(0.02, 0.0, min(pz, 1.0 - pz));
    m.rough = 0.32 + 0.12*g; m.spec = 0.9;
  } else if (id < 7.5){                                        // black cap with grip flutes
    float fl = smoothstep(0.3, 0.5, abs(fract(phi*28.0/TAU) - 0.5));
    m.alb = vec3(0.03); m.rough = 0.3 + 0.25*fl;
  } else {                                                     // coffee in the cup
    m.alb = vec3(0.07, 0.035, 0.018); m.rough = 0.04; m.spec = 1.0;
    float crema = smoothstep(0.38, 0.3, length(p.xz - vec2(1.3, 0.5)));
    m.alb = mix(m.alb, vec3(0.22, 0.12, 0.06), crema*0.5*fbm3(p*18.0, 3));
  }
  return m;
}
float plume(vec3 p, vec3 tip, float amt){
  float h = p.y - tip.y; if (h < 0.0 || amt < 0.01) return 0.0;
  float cx = tip.x + 0.1*sin(h*2.1 - uP[0]*1.2) + 0.06*h, cz = tip.z + 0.1*sin(h*1.6 + uP[0]*0.8);
  float rad = 0.12 + 0.28*h, r = length(vec2(p.x - cx, p.z - cz));
  float shape = smoothstep(rad, rad*0.2, r)*smoothstep(0.0, 0.12, h)*smoothstep(1.8, 0.6, h);
  if (shape <= 0.0) return 0.0;
  float nz = fbm3(p*vec3(2.6, 1.8, 2.6) - vec3(0.0, uP[0]*1.5, 0.0), 4);
  return shape*smoothstep(0.3, 0.7, nz)*3.0*amt;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uP[5] < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 bmin = vec3(-1.2, 0.55, -1.2), bmax = vec3(2.4, 5.2, 1.8);
  vec3 iv = 1.0/rd, ta = (bmin - ro)*iv, tb = (bmax - ro)*iv, tn = min(ta, tb), tf = max(ta, tb);
  float t0 = max(max(tn.x, tn.y), max(tn.z, 0.0)), t1 = min(min(tf.x, tf.y), min(tf.z, tmax));
  if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 44; float dt = (t1 - t0)/float(N);
  vec3 acc = vec3(0.0); float T = 1.0;
  float a0 = uP[5]*step(uP[7], 0.01)*(1.0 - uP[3]), a1 = uP[5]*step(0.5, uP[6]);
  for (int i = 0; i < N; i++){
    vec3 q = ro + rd*(t0 + (float(i) + jit)*dt);
    float d = plume(q, vec3(0.0, 3.3 + uP[2], 0.0), a0) + plume(q, vec3(1.3, 0.68, 0.5), a1);
    if (d > 0.001){ acc += T*d*vec3(1.4, 1.38, 1.36)*dt; T *= exp(-d*dt*1.3); }
    if (T < 0.02) break;
  }
  return vec4(acc, T);
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff6a3d', BLUE = '#6fd0ff';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (a, d, y, c = [0, 0, 0]) => [c[0] + d * Math.sin(a), y, c[2] + d * Math.cos(a)];
const cutIn = (t, t0) => lerp(1.0, 0.0, E(t, t0 + 0.05, t0 + 0.6));
const lift = (t) => E(t, T('two bottles') - 0.1, T('one inside')) * (1 - E(t, T('other'), T('other') + 0.6));
const cold = (t) => (t >= T('ice cold') && t < T('trick')) || t >= T('Cold stays') ? 1 : 0;
// P: time, cut, lift, cold, neck glow, steam, cup on table, cap, level, warm glow
const P = (t, o = {}) => [t, o.cut ?? 3, lift(t), cold(t), o.neck ?? 0, o.steam ?? 1, o.cup ?? 1, o.cap ?? -1, 2.2, o.warm ?? 0];

// animated chevrons along a projected 3D path
function flow(ctx, t, t0, t1, pts3, col, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  const pts = pts3.map((p) => project(p)); const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tot = L[L.length - 1], gap = o.gap ?? 80, sp = o.speed ?? 200, sz = o.size ?? 22;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = o.w ?? 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 16;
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
function cross(ctx, t, t0, t1, p, col = RED) {
  const a = fade(t, t0, t1, 0.15); if (a <= 0) return; const [x, y] = project(p); const k = spring(inv(t0, t0 + 0.4, t)), s = 30 * k;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke(); ctx.restore();
}
// air molecules in the vacuum gap (back half, seen through the cut), sucked out towards the tip-off point at the base
const GAP = Array.from({ length: 64 }, (_, i) => ({ a: (i % 2 ? -Math.PI + 0.06 : -0.06) - (i % 2 ? -1 : 1) * 0.12 * ((i * 0.618) % 1), y: 0.3 + 2.4 * ((i * 0.377 + 0.13) % 1), ph: i * 1.7 }));
function air(ctx, t, amount, o = {}) {
  if (amount <= 0.01) return;
  ctx.save();
  for (const g of GAP) {
    const go = clamp((1 - amount) * 1.6 - (g.y / 2.7) * 0.6);
    const r = 0.555 + 0.03 * Math.sin(g.ph * 3.1), y = lerp(g.y, 0.08, ease.in(go)), a = g.a + 0.04 * Math.sin(t * 9 + g.ph);
    const p = [r * Math.cos(a), y + 0.03 * Math.sin(t * 11 + g.ph), r * Math.sin(a)]; const [x, yy, z] = project(p); if (z <= 0) continue;
    ctx.globalAlpha = (1 - go) * (o.alpha ?? 0.9); ctx.fillStyle = o.col ?? '#cfe8ff'; ctx.shadowColor = '#9fd4ff'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(x, yy, o.size ?? 7, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// wavy heat ray from p0 to the wall p1 and back to p2, drawn on progressively
function ray(ctx, t, t0, t1, p0, p1, p2, col = RED) {
  const a = fade(t, t0, t1, 0.2); if (a <= 0) return; const k = clamp(inv(t0, t0 + 0.9, t));
  const pts = [project(p0), project(p1), project(p2)].map((q) => [q[0], q[1]]);
  const seg = (A, B, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), w = Math.sin(u * L / 14 - t * 14) * 9;
    return [A[0] + dx * u - (dy / L) * w, A[1] + dy * u + (dx / L) * w]; });
  const all = [...seg(pts[0], pts[1], 40), ...seg(pts[1], pts[2], 40)]; const m = Math.max(2, Math.floor(all.length * k));
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = col; ctx.shadowBlur = 18;
  ctx.beginPath(); all.slice(0, m).forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke(); ctx.restore();
}

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
const HOOK0 = cam(orb(0.42, 10.4, 3.0), [0.45, 1.75, 0.2], 34);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05); S('pour', 0.2, { gain: -6 }); S('ice', T('ice cold')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end); return { cam: cam(orb(lerp(0.42, 0.3, k), lerp(10.4, 8.6, k), lerp(3.0, 2.5, k)), lerp3(HOOK0.tgt, [0.4, 1.65, 0.2], k), 34, 0.015), P: P(t, { steam: 1 - cold(t) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, T('ice cold') - 0.1, 'HOT ALL DAY', W / 2, 300, 130, { col: '#ffffff', hi: [0, 1, 2], stagger: 0.03 });
    kinetic(ctx, t, T('ice cold') - 0.1, sc.T.end, 'ICE COLD TOO?', W / 2, 300, 120, { stagger: 0.03, barCol: BLUE, hi: [] });
  },
};
RLKIT.scenes.walls = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.1, { gain: -6 }); S('blip', T('walls')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.18 - 0.08 * k, 8.2 - 0.6 * k, 2.4), [0.1, 1.7, 0], 34, 0.012), P: P(t, { cut: cutIn(t, sc.T.at), cup: 0, steam: 0 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('walls') - 0.15, sc.T.end, 'IN THE WALLS', W / 2, 300, 120, { hi: [7, 8, 9, 10, 11], stagger: 0.03 }); },
};
RLKIT.scenes.two = {
  sfx(sc, S) { S('whoosh', T('two bottles')); S('pop', T('other')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.12 + 0.08 * k, 9.6, 2.9), [0, 2.35 - 0.3 * k, 0], 34, 0.01), P: P(t, { cut: 0, cup: 0, steam: 0 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, T('two bottles') - 0.1, sc.T.end, 'TWO BOTTLES', W / 2, 300, 130, { hi: [0, 1, 2] });
    pin3(ctx, t, T('one inside') - 0.3, sc.T.end, [0.42, 2.0 + lift(t), -0.1], 'inner', { dx: 230, dy: -120 });
    pin3(ctx, t, T('one inside') - 0.1, sc.T.end, [-0.6, 1.2, 0.0], 'outer', { dx: -170, dy: 200 });
  },
};
RLKIT.scenes.vac = {
  sfx(sc, S) { S('suck', T('sucked') - 0.3); S('stamp', T('sucked') + 0.6); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-0.05 - 0.1 * k, 1.75, 2.7 - 0.3 * k], [-0.5, 1.5, 0], 34, 0.006), P: P(t, { cut: 0, cup: 0, steam: 0 }) }; },
  ui(ctx, sc, t) {
    air(ctx, t, 1 - E(t, T('sucked') - 0.3, T('sucked') + 1.2));
    kinetic(ctx, t, sc.T.at + 0.05, T('sucked') + 0.2, 'AIR IN THE GAP', W / 2, 300, 110, { stagger: 0.025 });
    stamp(ctx, t, T('sucked') + 0.5, sc.T.end + 0.1, 'VACUUM', W / 2, 330, { size: 140, col: BLUE, rot: -0.04 });
  },
};
RLKIT.scenes.travel = {
  sfx(sc, S) { S('pour', sc.T.at + 0.1, { gain: -8 }); S('blip', T('air or')); S('blip', T('metal')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([2.2 - 0.2 * k, 1.55, 3.8 - 0.4 * k], [1.25, 0.65, 0.5], 34, 0.008), P: P(t, { cut: 3 }) }; },
  ui(ctx, sc, t) {
    const C = [1.3, 0.4, 0.5];
    for (const [dx, dz, dy] of [[1, 0.35, 0], [-0.25, 1, 0.05], [0.8, 0.6, 0.25]]) { const L = Math.hypot(dx, dz);
      flow(ctx, t, T('travel') - 0.1, sc.T.end + 0.2, line3(C, [C[0] + 1.1 * dx / L, C[1] + dy, C[2] + 1.1 * dz / L]), RED, { speed: 230 }); }
    flow(ctx, t, T('air or') - 0.1, sc.T.end + 0.2, line3([1.3, 0.75, 0.5], [1.4, 1.9, 0.5]), RED, { speed: 230 });
    kinetic(ctx, t, T('travel') - 0.15, sc.T.end, 'HEAT ESCAPES', W / 2, 270, 112, { col: RED, bar: false, stagger: 0.03 });
    kinetic(ctx, t, T('air or') - 0.1, sc.T.end, 'THROUGH AIR + METAL', W / 2, 390, 76, { stagger: 0.02 });
  },
};
RLKIT.scenes.nothing = {
  sfx(sc, S) { S('stamp', T('nothing')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-0.05 + 0.05 * k, 1.6, 3.5 - 0.3 * k], [-0.3, 1.35, 0], 34, 0.006), P: P(t, { cut: 0, cup: 0, steam: 0, warm: 1 }) }; },
  ui(ctx, sc, t) {
    for (const y of [0.9, 1.35, 1.8]) flow(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, line3([-0.05, y, -0.02], [-0.47, y, -0.02], 8), RED, { speed: 170, gap: 60, size: 16, w: 6 });
    for (const y of [0.9, 1.35, 1.8]) cross(ctx, t, T('nothing') - 0.1 + 0.05 * y, sc.T.end + 0.2, [-0.56, y, -0.02]);
    kinetic(ctx, t, sc.T.at + 0.1, T('nothing') - 0.15, 'IN A VACUUM...', W / 2, 300, 112, { bar: false, stagger: 0.025 });
    kinetic(ctx, t, T('nothing') - 0.1, sc.T.end, 'NOTHING TO CARRY IT', W / 2, 300, 84, { hi: [0, 1, 2, 3, 4, 5, 6], stagger: 0.02 });
  },
};
RLKIT.scenes.shiny = {
  sfx(sc, S) { S('shimmer', sc.T.at + 0.2); S('blip', T('bounce')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.5 - 0.2 * k, 3.0, 3.0 - 0.3 * k], [-0.15, 2.45, -0.1], 34, 0.006), P: P(t, { cut: 0, cup: 0, steam: 0, warm: 1 }) }; },
  ui(ctx, sc, t) {
    ray(ctx, t, T('heat rays') - 0.1, sc.T.end + 0.2, [0.05, 2.2, 0.0], [-0.48, 2.55, -0.12], [0.1, 2.25, -0.05]);
    ray(ctx, t, T('heat rays') + 0.3, sc.T.end + 0.2, [-0.15, 2.2, 0.0], [-0.47, 2.75, -0.15], [0.0, 2.3, -0.1]);
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'MIRROR WALLS', W / 2, 270, 120, { hi: [0, 1, 2, 3, 4, 5] });
    kinetic(ctx, t, T('bounce') - 0.1, sc.T.end, 'HEAT BOUNCES BACK', W / 2, 400, 80, { col: RED, bar: false, stagger: 0.02 });
  },
};
RLKIT.scenes.neck = {
  sfx(sc, S) { S('ding', T('thin neck')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.5 - 0.3 * k, 3.9, 4.2 - 0.3 * k], [0, 2.95, 0], 34, 0.006), P: P(t, { cut: 0, cup: 0, steam: 0, neck: E(t, T('bridge') - 0.2, T('bridge') + 0.6) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'THE ONLY BRIDGE', W / 2, 300, 110, { hi: [9, 10, 11, 12, 13, 14], stagger: 0.025 });
    pin3(ctx, t, T('thin neck') - 0.1, sc.T.end, [-0.42, 3.25, -0.02], 'thin neck', { dx: -60, dy: 280 });
  },
};
RLKIT.scenes.sealed = {
  sfx(sc, S) { S('twist', sc.T.at + 0.2); S('stamp', T('or out')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(orb(0.2 - 0.1 * k, 9.4 - 0.6 * k, 2.8), [0, 2.1, 0], 34, 0.01), P: P(t, { cut: 0, cup: 0, steam: 0, warm: 1, cap: E(t, sc.T.at, sc.T.at + 1.1) }) }; },
  ui(ctx, sc, t) {
    for (const y of [0.9, 1.7, 2.4]) { flow(ctx, t, T('get in') - 0.1, sc.T.end + 0.2, line3([-1.4, y, 0], [-0.7, y, 0], 6), BLUE, { speed: 160, gap: 60, size: 18, w: 7 }); cross(ctx, t, T('get in') + 0.1, sc.T.end + 0.2, [-0.66, y, 0], BLUE); }
    for (const y of [1.2, 2.0]) { flow(ctx, t, T('or out') - 0.15, sc.T.end + 0.2, line3([0.1, y, -0.02], [0.47, y, -0.02], 6), RED, { speed: 160, gap: 60, size: 18, w: 7 }); cross(ctx, t, T('or out'), sc.T.end + 0.2, [0.56, y, -0.02]); }
    stamp(ctx, t, T('or out') - 0.02, sc.T.end + 0.1, 'NO WAY IN OR OUT', W / 2, 340, { size: 88, col: '#ffffff', rot: -0.03 });
  },
};
RLKIT.scenes.hot = {
  sfx(sc, S) { S('ding', sc.T.at + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.4); return { cam: cam(orb(0.15 + 0.1 * k, 8.4 - 0.4 * k, 2.6), [0, 1.85, 0], 34, 0.01), P: P(t, { cut: 0, cup: 0, steam: 0, warm: 1, cap: 1 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.02, sc.T.end + 0.2, 'HOT STAYS HOT', W / 2, 300, 120, { col: RED, bar: false, stagger: 0.025 }); },
};
RLKIT.scenes.cold = {
  sfx(sc, S) { S('ice', sc.T.at + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3(orb(0.25, 8.0, 2.6), HOOK0.pos, E(t, sc.T.at + 1.2, DURATION)), lerp3([0, 1.85, 0], HOOK0.tgt, k), 34, 0.012),
    P: P(t, { cut: 0, cup: 0, steam: 0, cap: 1 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.02, DURATION + 1, 'COLD STAYS COLD', W / 2, 300, 112, { col: BLUE, bar: false, stagger: 0.025 }); },
};
