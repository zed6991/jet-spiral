// Real kit: "Why Is Freezer Ice Cloudy?" (shorts/cloudy-ice). Refractive ice cubes (real.js dielectric path, IOR 1.31)
// on a wet black slate bar top, with fake caustics and a meltwater film. Everything inside a cube is the interior()
// volume: dissolved air as an analytic bubble lattice (3D DDA, noise-free), a liquid core, a glowing freezing front and
// the milky trapped-bubble cloud. Freezing is an affine squeeze of the bubble lattice, so the air visibly gets pushed:
//   mode 0/1  front closes in from every side: lattice box = cube scaled by s (s 1 -> 0.42 = trapped core)
//   mode 2/3  flat front moving up (+y) / sideways (+x): lattice box = the liquid slab ahead of the front (s = front pos)
'use strict';
RLKIT.accent = '#8fe3ff';
RLKIT.spp = 12;
RLKIT.expo = 1.05;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.45, vig: 0.34, grain: 0.016, sat: 1.05 };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 180
#define MAXB 9
#define HAS_INTERIOR
// uV[0], uV[1]: cube A/B (x, y, z, half size; w = 0 off)
// uV[2], uV[3]: (rotY, mode, s, dots)     uV[4], uV[5]: (cloud, liquid, front glow, escape)
// uV[6]: light pool (x, z, radius, -)
// uP: 0 time, 1 cold (freezer mood), 2 frost A, 3 frost B, 4 caustics, 5 bubble brightness
const int NLIGHT = 3;
float pool(vec3 p){ return mix(0.25, 1.0, smoothstep(uV[6].z, uV[6].z*0.25, length(p.xz - uV[6].xy))); }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  float c = uP[1]; dist = 40.0;
  if (i == 0){ L = normalize(vec3(0.15, 1.0, -0.55)); col = mix(vec3(3.4, 3.3, 3.2), vec3(2.6, 3.2, 3.9), c)*pool(p); soft = 7.0; }
  else if (i == 1){ L = normalize(vec3(-0.85, 0.42, 0.55)); col = mix(vec3(1.25, 0.82, 0.48), vec3(0.5, 0.65, 0.9), c); soft = 5.0; }
  else { L = normalize(vec3(0.9, 0.28, -0.45)); col = mix(vec3(0.7, 0.95, 1.5), vec3(0.8, 1.1, 1.6), c); soft = 5.0; }
}
vec3 ambient(vec3 n){ return mix(vec3(0.012, 0.013, 0.017), vec3(0.05, 0.07, 0.1), uP[1])*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  float c = uP[1];
  vec3 col = mix(vec3(0.004, 0.0045, 0.006), vec3(0.022, 0.025, 0.032), smoothstep(-0.1, 0.6, d.y));
  // out-of-focus bar lights far behind
  for (int i = 0; i < 12; i++){
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0 - 1.0)*1.4, h1(fi*3.0 + 1.0)*0.32 + 0.02, -1.0));
    vec3 bc = mix(vec3(1.0, 0.55, 0.22), vec3(0.45, 0.75, 1.0), step(0.72, h1(fi + 7.0)));
    col += bc*smoothstep(0.9975, 0.9985, dot(d, bd))*(0.35 + 0.6*h1(fi + 30.0));
  }
  col += vec3(0.11, 0.075, 0.045)*smoothstep(0.32, 0.0, abs(d.y - 0.04))*smoothstep(0.1, -0.7, d.z);
  vec3 cold = mix(vec3(0.015, 0.025, 0.04), vec3(0.09, 0.14, 0.2), smoothstep(-0.2, 0.9, d.y));
  col = mix(col, cold, c);
  if (BOUNCE == 1 || THRU > 0){   // studio softboxes, only seen in reflections / through the ice
    vec2 q = vec2(d.x, d.z + 0.45);
    col += vec3(5.5, 5.4, 5.2)*smoothstep(0.72, 0.8, d.y)*smoothstep(0.42, 0.36, abs(q.x))*smoothstep(0.5, 0.42, abs(q.y));
    col += vec3(1.6, 2.2, 3.0)*smoothstep(0.06, 0.03, abs(d.x - 0.93))*smoothstep(0.75, 0.0, abs(d.y - 0.15));
    col += vec3(2.4, 1.6, 0.9)*smoothstep(0.06, 0.03, abs(d.x + 0.93))*smoothstep(0.75, 0.0, abs(d.y - 0.15));
  }
  return col;
}
vec3 toLoc(vec3 p, int i){ vec3 q = p - uV[i].xyz; q.xz = rot(uV[2 + i].x)*q.xz; return q; }
float cube(vec3 q, float h){
  float d = sdBox(q, vec3(h*0.88)) - h*0.12;
  if (abs(d) < 0.02) d += 0.0016*(noise3(q*(3.0/h)) - 0.5) + 0.00025*(noise3(q*(11.0/h)) - 0.5);
  return d;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  if (SHADOWING) return r;            // ice is see-through: no black shadow (faked on the floor instead)
  for (int i = 0; i < 2; i++){
    if (uV[i].w <= 0.0) continue;
    vec3 q = toLoc(p, i);
    float b = length(q) - uV[i].w*1.8;
    if (b > 0.05){ r.x = min(r.x, b); continue; }
    float d = cube(q, uV[i].w); if (d < r.x) r = vec2(d, 10.0 + float(i));
  }
  return r;
}
// ---------- interior
vec3 axisD(float mode){ return mode < 2.5 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0); }
vec3 toL(vec3 u, float mode, float s){
  if (mode < 1.5) return u/max(s, 0.05);
  vec3 D = axisD(mode); float w = dot(u, D), w0 = (w - s)*2.0/max(1.0 - s, 0.02) - 1.0;
  return u + D*(w0 - w);
}
vec3 fromL(vec3 L, float mode, float s){
  if (mode < 1.5) return L*s;
  vec3 D = axisD(mode); float w0 = dot(L, D), w = s + (w0 + 1.0)*0.5*(1.0 - s);
  return L + D*(w - w0);
}
float liquidSd(vec3 u, float mode, float s){
  if (mode < 1.5) return sdBox(u, vec3(max(s - 0.1, 0.0))) - 0.1;
  return s - dot(u, axisD(mode));
}
vec4 interior(vec3 ro, vec3 rd, float tmax, float jit){
  vec3 pm = ro + rd*tmax*0.5;
  int ci = (uV[1].w > 0.0 && length(pm - uV[1].xyz)/uV[1].w < length(pm - uV[0].xyz)/max(uV[0].w, 1e-3)) ? 1 : 0;
  float h = uV[ci].w; vec4 A = uV[2 + ci], B = uV[4 + ci];
  float mode = A.y, s = A.z, dots = A.w, cloud = B.x, liq = B.y, glow = B.z, esc = B.w;
  vec3 u0 = toLoc(ro, ci)/h; vec3 dl = rd; dl.xz = rot(A.x)*dl.xz; dl /= h;
  vec3 col = vec3(0.0); float tr = 1.0;
  float Bri = uP[5];
  vec3 silver = mix(vec3(0.95, 0.97, 1.0), vec3(0.8, 0.92, 1.0), uP[1])*Bri;
  // --- bubbles: walk the lattice cells the ray crosses (3D DDA), closest approach to each bubble centre
  if (dots > 0.0){
    vec3 L0 = toL(u0, mode, s), dL = toL(u0 + dl, mode, s) - L0;
    vec3 sg = vec3(dL.x >= 0.0 ? 1.0 : -1.0, dL.y >= 0.0 ? 1.0 : -1.0, dL.z >= 0.0 ? 1.0 : -1.0);
    vec3 iv = sg/max(abs(dL), vec3(1e-6));
    vec3 t1 = (-1.0 - L0)*iv, t2 = (1.0 - L0)*iv;
    vec3 tn = min(t1, t2), tf = max(t1, t2);
    float ta = max(max(max(tn.x, tn.y), tn.z), 0.0), tb = min(min(min(tf.x, tf.y), tf.z), tmax);
    if (ta < tb){
      const float N = 11.0; float cs = 2.0/N;
      vec3 pL = L0 + dL*(ta + 1e-4);
      ivec3 cell = ivec3(clamp(floor((pL + 1.0)/cs), 0.0, N - 1.0));
      ivec3 st = ivec3(sg);
      vec3 tD = abs(cs*iv);
      vec3 tM = ((-1.0 + (vec3(cell) + step(0.0, sg))*cs) - L0)*iv;
      float rad = mix(0.012, 0.017, step(0.5, cloud)), drift = 0.02*liq;
      float dd = dot(dl, dl);
      for (int k = 0; k < 40; k++){
        for (int j = 0; j < 2; j++){
          ivec3 hc = cell*3 + ivec3(j*7, j*13, 5);
          float r0 = h3(hc), r1 = h3(hc + ivec3(91, 0, 0)), r2 = h3(hc + ivec3(0, 91, 0)), r3 = h3(hc + ivec3(0, 0, 91)), r4 = h3(hc + ivec3(47, 47, 0));
          if (r0 > dots*0.55 || r4 < esc) continue;
          vec3 pLd = -1.0 + (vec3(cell) + 0.22 + 0.56*vec3(r1, r2, r3))*cs;
          pLd += drift*sin(uP[0]*vec3(0.9, 0.7, 1.1) + vec3(r1, r2, r3)*TAU)/max(s, 0.3);
          vec3 pu = fromL(pLd, mode, s);
          float tc = clamp(dot(pu - u0, dl)/dd, 0.0, tmax);
          float d = length(u0 + dl*tc - pu), r = rad*(0.55 + 0.9*r4);
          if (d < r){
            float disc = smoothstep(r, r*0.75, d), rim = smoothstep(r*0.35, r*0.92, d)*disc;
            col += tr*silver*(0.25*disc + 1.4*rim);
            tr *= 1.0 - 0.45*disc;
          }
        }
        if (tM.x < tM.y && tM.x < tM.z){ cell.x += st.x; if (tM.x > tb || cell.x < 0 || cell.x >= int(N)) break; tM.x += tD.x; }
        else if (tM.y < tM.z){ cell.y += st.y; if (tM.y > tb || cell.y < 0 || cell.y >= int(N)) break; tM.y += tD.y; }
        else { cell.z += st.z; if (tM.z > tb || cell.z < 0 || cell.z >= int(N)) break; tM.z += tD.z; }
      }
    }
  }
  // --- liquid core, freezing front, milky cloud: short jittered march
  if (liq > 0.0 || glow > 0.0 || cloud > 0.0){
    const int NS = 22; float dt = tmax/float(NS), du = dt*length(dl);
    vec3 fogCol = mix(vec3(0.75, 0.8, 0.86), vec3(0.7, 0.85, 1.0), uP[1])*Bri;
    for (int i = 0; i < NS; i++){
      vec3 u = u0 + dl*(float(i) + jit)*dt;
      float f = liquidSd(u, mode, s);
      if (liq > 0.0 && f < 0.0) col += tr*vec3(0.01, 0.035, 0.05)*liq*du*1.2;
      if (glow > 0.0){
        float g = exp(-pow(f/0.035, 2.0))*glow*(0.45 + 0.9*fbm3(u*9.0 + vec3(0.0, uP[0]*0.3, 0.0), 3));
        col += tr*vec3(0.55, 0.85, 1.0)*g*du*4.5*Bri;
      }
      if (cloud > 0.0){
        float core = sdBox(u, vec3(0.3)) - 0.1, lu = length(u);
        float fog = smoothstep(0.22, -0.12, core)*(0.45 + 0.8*fbm3(u*6.0, 3));
        float streak = smoothstep(0.62, 0.86, noise3(normalize(u)*9.0 + vec3(3.1)))*smoothstep(0.95, 0.35, lu)*smoothstep(0.15, 0.4, lu);
        float dens = cloud*(fog + 0.6*streak);
        col += tr*fogCol*dens*du*3.2;
        tr *= exp(-dens*du*4.0);
      }
    }
  }
  return vec4(col, tr);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // black slate bar top: fine grain, honed sheen, meltwater film around each cube, faked caustic under the ice
    float g = fbm3(p*vec3(3.0, 1.0, 3.0), 4), gr = noise3(p*90.0);
    m.alb = vec3(0.028, 0.03, 0.034)*(0.75 + 0.5*g)*(0.92 + 0.16*gr);
    m.alb = mix(m.alb, vec3(0.12, 0.13, 0.15), uP[1]*0.6);
    m.rough = 0.3 + 0.18*g; m.spec = 0.8;
    vec2 Ldir = normalize(vec2(0.15, -0.55));
    for (int i = 0; i < 2; i++){
      if (uV[i].w <= 0.0 || uV[i].y > uV[i].w*1.3) continue;
      vec3 q = toLoc(p, i); float hh = uV[i].w;
      float foot = sdBox(vec3(q.x, 0.0, q.z), vec3(hh*0.95, 1.0, hh*0.95));
      float wet = smoothstep(0.22*hh + 0.08*hh*noise3(p*6.0), 0.0, foot);
      m.rough = mix(m.rough, 0.03, wet); m.alb *= 1.0 - 0.35*wet;
      // light refracted through the cube lands offset away from the key light
      vec3 qc = q; qc.xz += Ldir*hh*0.55*vec2(-1.0, 1.0);
      float sh = smoothstep(hh*0.15, -hh*0.1, sdBox(vec3(qc.x, 0.0, qc.z), vec3(hh*0.95, 1.0, hh*0.95)));
      float cw = uV[4 + i].x;
      float cr = pow(1.0 - abs(noise3(vec3(qc.xz*(5.0/hh), uP[0]*0.15))*2.0 - 1.0), 6.0);
      cr += 0.6*pow(1.0 - abs(noise3(vec3(qc.zx*(9.0/hh) + 4.0, uP[0]*0.1))*2.0 - 1.0), 8.0);
      m.alb *= 1.0 - sh*(0.35 + 0.5*cw);
      m.emit += vec3(0.75, 0.88, 1.0)*sh*(cr*(1.0 - 0.8*cw) + 0.15)*uP[4]*0.22;
    }
  } else {
    int i = int(id - 10.0 + 0.5);
    m.ior = 1.31; m.alb = vec3(1.0); m.spec = 1.0;
    m.absorb = vec3(0.09, 0.035, 0.02);
    float fr = i == 0 ? uP[2] : uP[3];
    if (fr > 0.0){
      vec3 q = toLoc(p, i)/uV[i].w;
      float fz = smoothstep(0.35, 0.75, fbm3(q*7.0, 4));
      m.emit = mix(vec3(0.5, 0.55, 0.6), vec3(0.55, 0.72, 0.9), uP[1])*fz*fr*0.12;
      m.alb = vec3(1.0 - 0.35*fz*fr);
    }
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const H0 = 0.5;
function cam(pos, tgt, fov = 34, aper = 0.02) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// cube: {x, y, z, h, rot, mode, s, dots, cloud, liq, glow, esc}
function cubeV(c) {
  if (!c) return [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  const h = c.h ?? H0;
  return [[c.x ?? 0, c.y ?? h, c.z ?? 0, h], [c.rot ?? 0, c.mode ?? 0, c.s ?? 1, c.dots ?? 0], [c.cloud ?? 0, c.liq ?? 0, c.glow ?? 0, c.esc ?? 0]];
}
function V(A, B, pool = [0, 0, 3.2]) { const a = cubeV(A), b = cubeV(B); return [a[0], b[0], a[1], b[1], a[2], b[2], [pool[0], pool[1], pool[2], 0]]; }
const P = (t, o = {}) => [t, o.cold ?? 0, o.frostA ?? 0, o.frostB ?? 0, o.caus ?? 1, o.bri ?? 1];
const CLOUDY = { s: 0.42, dots: 1, cloud: 1 };
const orbit = (r, a, y, tgt = [0, 0.5, 0]) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];

// a few rising bubbles drawn in 2D (escaping air)
function riseBubbles(ctx, t, t0, x, y, w, n = 14, a = 1) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const ph = ((t - t0) * (0.5 + 0.35 * ((i * 37) % 7) / 7) + i / n) % 1; if (t < t0) break;
    const bx = x + (((i * 53) % 17) / 17 - 0.5) * w + Math.sin(t * 2 + i) * 6, by = y - ph * 260, r = 4 + ((i * 29) % 5);
    ctx.globalAlpha = a * Math.sin(ph * Math.PI) * 0.9;
    ctx.strokeStyle = '#dff6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(bx - r * 0.35, by - r * 0.35, r * 0.25, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// cold arrows pushing in on a cube from four sides (screen space)
function coldArrows(ctx, t, t0, t1, c, h) {
  const k = ease.out(clamp(inv(t0, t0 + 0.7, t))), a = fade(t, t0, t1);
  if (a <= 0) return;
  const ctr = project(c), sides = [[-1, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0]];
  for (const s of sides) {
    const p0 = project([c[0] + s[0] * h * 2.3, c[1] + s[1] * h * 2.1, c[2]]), p1 = project([c[0] + s[0] * h * 1.35, c[1] + s[1] * h * 1.3, c[2]]);
    const pulse = 0.08 * Math.sin(t * 5 + s[0] + s[1] * 2);
    glowLine(ctx, [[p0[0], p0[1]], [lerp(p0[0], p1[0], 1 + pulse), lerp(p0[1], p1[1], 1 + pulse)]], k, 7, '#9fe8ff', { head: true, alpha: a });
  }
  void ctr;
}

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('clink', 0.15); S('clink', T('bar ice') - 0.05); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    return { cam: cam(orbit(8.6 - 0.8 * k, -0.18 + 0.22 * k, 1.75 - 0.2 * k, [0, 0.72, 0]), [0, 0.72, 0], 34, 0.03), P: P(t),
      V: V({ x: -0.6, z: 0.2, rot: 0.5, ...CLOUDY }, { x: 0.6, z: -0.25, rot: -0.35 }) };
  },
  ui(ctx, sc, t) {
    const l = project([-0.6, 1.2, 0.2]), r = project([0.6, 1.2, -0.25]);
    title(ctx, t, 0.25, sc.T.end + 0.3, 'FREEZER', l[0], l[1] - 50, 58, { ls: '4px' });
    title(ctx, t, T('bar ice') - 0.1, sc.T.end + 0.3, 'BAR', r[0], r[1] - 50, 58, { ls: '4px', col: RLKIT.accent });
  },
  review: (sc) => [1.0, sc.T.end - 0.3],
};
RLKIT.scenes.same = {
  sfx(sc, S) { S('stamp', T('same water') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 2.2));
    return { cam: cam(orbit(7.8 + 0.3 * k, 0.04 - 0.1 * k, 1.5, [0, 0.72, 0]), [0, 0.72, 0], 34, 0.03), P: P(t),
      V: V({ x: -0.6, z: 0.2, rot: 0.5 + 0.2 * k, ...CLOUDY }, { x: 0.6, z: -0.25, rot: -0.35 - 0.2 * k }) };
  },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('same water') + 0.05, sc.T.end + 0.2, 'SAME WATER', W / 2, 330, { size: 96, col: RLKIT.accent, rot: -0.04 });
  },
};
RLKIT.scenes.air = {
  sfx(sc, S) { S('bubble', T('tiny bits') - 0.1); },
  gl(sc, t, lt) {
    const k = clamp(lt / 4.5);
    return { cam: cam([0.7 - 0.8 * k, 0.8 + 0.05 * k, 3.6 - 0.3 * k], [0.05 - 0.1 * k, 0.62, 0], 30, 0.012), P: P(t, { bri: 1.2 }),
      V: V({ x: 0, rot: 0.25, s: 1, dots: 0.85, liq: 1 }, null, [0, 0, 2.5]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, 'THE SECRET:', W / 2, 270, 64, { ls: '4px' });
    title(ctx, t, sc.T.at + 0.45, sc.T.end + 0.3, 'AIR', W / 2, 380, 120, { col: RLKIT.accent, ls: '8px' });
    callout(ctx, t, T('tiny bits'), sc.T.end + 0.3, 'dissolved air', W * 0.68, 1290, W * 0.52, 1060, { below: true });
  },
};
RLKIT.scenes.pure = {
  sfx(sc, S) { S('freeze', sc.T.at + 0.1); S('whoosh', T('pushes the air')); },
  gl(sc, t, lt) {
    const fr = -1 + 1.55 * E(t, sc.T.at + 0.1, sc.T.end + 0.2);
    return { cam: cam([0.15 + 0.3 * fr, 0.8, 3.6], [0.1 * fr + 0.05, 0.62, 0], 30, 0.012), P: P(t, { bri: 1.2 }),
      V: V({ x: 0, rot: 0, mode: 3, s: fr, dots: 0.85, liq: 1, glow: 1 }, null, [0, 0, 2.5]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, 'ICE IS PICKY', W / 2, 270, 82, { ls: '4px' });
    title(ctx, t, T('pure') - 0.1, sc.T.end + 0.3, 'water only. no air.', W / 2, 375, 58, { col: RLKIT.accent });
    const fr = -1 + 1.55 * E(t, sc.T.at + 0.1, sc.T.end + 0.2), p = project([fr * 0.5 + 0.06, 1.12, 0]);
    callout(ctx, t, T('pushes the air') - 0.2, sc.T.end + 0.3, 'freezing front ➜', p[0], 560, p[0], p[1]);
  },
};
RLKIT.scenes.freezer = {
  sfx(sc, S) { S('whooshDown', sc.T.at + 0.05); S('freeze', T('every side') - 0.1); S('freeze', T('grows inward')); S('riser', T('the middle') - 0.6); },
  gl(sc, t, lt) {
    const s = 1 - 0.58 * E(t, T('every side') + 0.1, sc.T.end + 0.25);
    const k = ease.out(clamp(lt / 5));
    return { cam: cam(orbit(5.6 - 0.5 * k, 0.55 - 0.25 * k, 1.5, [0, 0.95, 0]), [0, 0.95, 0], 32, 0.02), P: P(t, { cold: 1, frostA: 0.7, caus: 0.4 }),
      V: V({ x: 0, y: 0.95, rot: 0.35, mode: 1, s, dots: 0.85, liq: 1, glow: 1 }, null, [0, 0, 2.8]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, 'YOUR FREEZER', W / 2, 270, 82, { ls: '4px' });
    title(ctx, t, T('every side') - 0.1, sc.T.end + 0.3, 'cold from every side', W / 2, 375, 58, { col: '#9fe8ff' });
    coldArrows(ctx, t, T('every side') - 0.05, sc.T.end + 0.2, [0, 0.95, 0], H0);
  },
};
RLKIT.scenes.trapped = {
  sfx(sc, S) { S('crack', T('freezes too')); S('stamp', T("That's the cloud") + 0.1); },
  gl(sc, t, lt) {
    const sol = E(t, T('freezes too') - 0.3, T('trapped') + 0.2), cl = E(t, T('trapped') - 0.3, T("That's the cloud") + 0.3);
    const k = ease.inOut(clamp(lt / 5));
    return { cam: cam(orbit(5.1 - 0.9 * k, 0.3 + 0.35 * k, 1.5 - 0.3 * k, [0, 0.95 - 0.4 * k, 0]), [0, 0.95 - 0.4 * k, 0], 32, 0.015), P: P(t, { cold: 1 - 0.7 * k, frostA: 0.7 * (1 - k), caus: 0.5 }),
      V: V({ x: 0, y: 0.95 - 0.45 * k, rot: 0.35 + 0.3 * k, mode: 1, s: 0.42, dots: 0.85 + 0.15 * cl, liq: 1 - sol, glow: 1 - sol, cloud: cl }, null, [0, 0, 2.8]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('trapped') - 0.1, sc.T.end + 0.3, 'AIR: TRAPPED', W / 2, 270, 82, { ls: '4px' });
    stamp(ctx, t, T("That's the cloud") + 0.1, sc.T.end + 0.25, 'THE CLOUD', W / 2, 400, { size: 80, col: '#ffffff', rot: -0.05 });
  },
  review: (sc) => [sc.T.at + 0.8, T('trapped') + 0.3, sc.T.end - 0.2],
};
RLKIT.scenes.clear = {
  sfx(sc, S) { S('freeze', sc.T.at + 0.15); S('bubble', T('out the top') - 0.2); S('ding', T('out the top') + 0.3); },
  gl(sc, t, lt) {
    const fr = -1 + 1.92 * E(t, sc.T.at + 0.2, T('out the top') + 0.5);
    const esc = E(t, T('pushed out') - 0.3, sc.T.end + 0.3);
    const k = ease.out(clamp(lt / 5));
    return { cam: cam(orbit(5.4 - 0.4 * k, -0.45 + 0.2 * k, 1.3 + 0.2 * k, [0, 0.55, 0]), [0, 0.62, 0], 32, 0.015), P: P(t, { bri: 1.15 }),
      V: V({ x: 0, rot: -0.4, mode: 2, s: fr, dots: 0.85, liq: 1, glow: fr < 0.9 ? 1 : 0, esc }, null, [0, 0, 2.8]) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, 'CLEAR ICE', W / 2, 270, 90, { ls: '6px', col: RLKIT.accent });
    title(ctx, t, T('bottom up') - 0.1, sc.T.end + 0.3, 'freezes from the bottom up', W / 2, 375, 54);
    const top = project([0, 1.05, 0]);
    riseBubbles(ctx, t, T('pushed out') - 0.1, top[0], top[1], 220, 16, fade(t, T('pushed out') - 0.1, sc.T.end + 0.3));
    if (t > T('pushed out') - 0.2) {
      const a = fade(t, T('pushed out') - 0.2, sc.T.end + 0.3), k = ease.out(clamp(inv(T('pushed out') - 0.2, T('pushed out') + 0.5, t)));
      glowLine(ctx, [[top[0] + 190, top[1] + 40], [top[0] + 190, top[1] - 170]], k, 7, '#9fe8ff', { head: true, alpha: a });
      callout(ctx, t, T('pushed out') - 0.1, sc.T.end + 0.3, 'air out', top[0] + 190, top[1] - 230, null, null);
    }
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('clink', sc.T.at + 0.2); S('stamp', T('way out') - 0.05); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { cam: cam(orbit(8.0 + 0.6 * k, 0.12 - 0.14 * k, 1.6 + 0.2 * k, [0, 0.72, 0]), [0, 0.72, 0], 34, 0.03), P: P(t),
      V: V({ x: -0.6, z: 0.2, rot: 0.5 + 0.1 * lt, ...CLOUDY }, { x: 0.6, z: -0.25, rot: -0.35 - 0.12 * lt }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, 'SAME WATER', W / 2, 270, 96, { ls: '6px' });
    title(ctx, t, T('way out') - 0.15, DURATION + 1, 'it just needed a way out', W / 2, 380, 56, { col: RLKIT.accent });
    const l = project([-0.6, 1.2, 0.2]), r = project([0.6, 1.2, -0.25]);
    title(ctx, t, sc.T.at + 0.4, DURATION + 1, 'TRAPPED', l[0], l[1] - 40, 44, { ls: '3px', col: '#d8e4ee' });
    title(ctx, t, sc.T.at + 0.5, DURATION + 1, 'ESCAPED', r[0], r[1] - 40, 44, { ls: '3px', col: RLKIT.accent });
  },
};
