// Real kit: "Why Do Diamonds Sparkle (But Glass Doesn't)?" (shorts/diamond-fire). Two round brilliant-cut gems (57-facet
// style: 8 bezel + 8 upper-girdle + 8 star crown facets, 8 pavilion mains + 8 lower-girdle facets, real proportions:
// table 57%, crown 34.5 deg, pavilion 40.75 deg) traced with the real.js dielectric path: diamond IOR 2.417 with spectral
// dispersion (Mat.disp, the "fire"), glass IOR 1.52. Black acrylic floor, jewellery light tent seen only in reflections /
// through the stones, rainbow caustic speckles under the diamond. Side-view scenes overlay a 2D ray tracer that runs on
// the same profile polygon (JS gemTrace), so the beams obey the same physics as the render.
'use strict';
RLKIT.accent = '#9fdcff';
RLKIT.spp = 14;
RLKIT.expo = 1.1;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.55, vig: 0.36, grain: 0.014, sat: 1.08 };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 160
#define MAXB 12
// uV[0], uV[1]: gem A/B (x, y, z, scale; w = 0 off)      uV[2], uV[3]: (rotY, tiltX, ior, disp)
// uV[4]: (side backlight 0..1, floor on, caustic A, caustic B)
// uP: 0 time, 1 tent spin, 2 tent brightness, 3 key brightness
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0; float k = uP[3];
  if (i == 0){ L = normalize(vec3(-0.35, 1.0, 0.45)); col = vec3(3.2, 3.15, 3.05)*k; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.5, -0.3)); col = vec3(1.0, 1.15, 1.45)*k; soft = 10.0; }
  else { L = normalize(vec3(-0.2, 0.25, -1.0)); col = vec3(1.6, 1.5, 1.4)*uV[4].x; soft = 6.0; }
}
vec3 ambient(vec3 n){ return vec3(0.006, 0.007, 0.01)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 col = mix(vec3(0.0035, 0.004, 0.006), vec3(0.016, 0.019, 0.028), smoothstep(-0.2, 0.7, d.y));
  col += vec3(0.02, 0.028, 0.045)*smoothstep(0.5, 0.0, abs(d.y - 0.05))*smoothstep(0.2, -0.8, d.z);
  if (THRU > 0){
    col += vec3(0.22, 0.23, 0.25)*(0.5 + 0.5*smoothstep(-0.3, 0.8, d.y))*uP[2];   // white tent walls
    // jewellery light tent: small bright panels all over the upper sky, slowly turning so facets twinkle
    float sp = uP[1], B = uP[2];
    for (int i = 0; i < 14; i++){
      float fi = float(i);
      float az = fi*2.39996 + sp, el = 0.12 + 0.85*h1(fi*5.0 + 1.0);
      vec3 c = normalize(vec3(cos(az)*cos(el), sin(el), sin(az)*cos(el)));
      float k = dot(d, c);
      float sz = 0.06 + 0.07*h1(fi*5.0 + 2.0);
      float w = smoothstep(1.0 - sz*sz*0.5, 1.0 - sz*sz*0.35, k);
      col += mix(vec3(1.0, 0.97, 0.92), vec3(0.85, 0.92, 1.0), h1(fi + 9.0))*w*(14.0 + 20.0*h1(fi*5.0 + 3.0))*B;
    }
    col += vec3(1.4, 1.38, 1.35)*smoothstep(0.9, 0.97, d.y)*B;   // overhead diffuser
    col += vec3(0.25)*smoothstep(0.3, 0.0, abs(d.y + 0.05))*B;    // white sweep at the horizon
  } else if (BOUNCE == 1){
    col += vec3(0.5, 0.5, 0.52)*smoothstep(0.85, 0.97, d.y)*uP[2];    // floor sees only a soft overhead diffuser
  }
  return col;
}
// ---------- round brilliant (girdle radius 1, local space)
float plane(vec3 q, float az, float ang, vec2 thru, float up){
  float x = q.x*cos(az) + q.z*sin(az);
  return (x - thru.x)*sin(ang) + up*(q.y - thru.y)*cos(ang);
}
float gem(vec3 q){
  float r = length(q.xz), a = atan(q.z, q.x), w = TAU/8.0;
  float a0 = mod(a + w*0.5, w) - w*0.5, a1 = mod(a, w) - w*0.5;
  vec3 q0 = vec3(r*cos(a0), q.y, r*sin(a0)), q1 = vec3(r*cos(a1), q.y, r*sin(a1));
  const float G = 0.025, TB = 0.57, CA = 0.602, PA = 0.711;          // girdle half height, table, crown 34.5, pavilion 40.75 deg
  float th = G + (1.0 - TB)*tan(CA);
  float d = max(q.y - th, r - 1.0);
  d = max(d, plane(q0, 0.0, CA, vec2(1.0, G), 1.0));                    // bezel
  d = max(d, plane(q1, 0.0, CA + 0.1, vec2(1.0, G), 1.0));              // upper girdle (steeper, only near the girdle)
  d = max(d, plane(q1, 0.0, 0.29, vec2(TB/cos(w*0.5)*1.02, th), 1.0));   // star facets (shallow, at the table edge)
  d = max(d, plane(q0, 0.0, PA, vec2(1.0, -G), -1.0));                  // pavilion mains
  d = max(d, plane(q1, 0.0, PA + 0.06, vec2(1.0, -G), -1.0));           // lower girdle
  return d;
}
vec3 toLoc(vec3 p, int i){
  vec3 q = (p - uV[i].xyz)/uV[i].w;
  q.yz = rot(-uV[2 + i].y)*q.yz;
  q.xz = rot(uV[2 + i].x)*q.xz;
  return q;
}
vec2 map(vec3 p){
  vec2 r = vec2(uV[4].y > 0.5 ? p.y : 1e5, 1.0);
  if (SHADOWING) return r;     // the stones are clear: no black shadow (light pool + caustics are faked on the floor)
  for (int i = 0; i < 2; i++){
    if (uV[i].w <= 0.0) continue;
    vec3 q = (p - uV[i].xyz)/uV[i].w;
    float b = length(q) - 1.15;
    if (b > 0.1){ r.x = min(r.x, b*uV[i].w); continue; }
    float d = gem(toLoc(p, i))*uV[i].w;
    if (d < r.x) r = vec2(d, 10.0 + float(i));
  }
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // black acrylic: mirror-ish, a soft light pool, rainbow caustic speckles below the diamond
    m.alb = vec3(0.006, 0.0065, 0.008); m.rough = 0.05; m.spec = 0.9;
    for (int i = 0; i < 2; i++){
      if (uV[i].w <= 0.0) continue;
      vec2 o = p.xz - uV[i].xz - vec2(0.12, -0.18)*uV[i].w;
      float rr = length(o)/(uV[i].w*1.8);
      float pool = exp(-rr*rr*2.2);
      m.emit += vec3(0.05, 0.055, 0.065)*pool;
      float ca = uV[4].z*(1.0 - float(i)) + uV[4].w*float(i);
      if (ca > 0.0){
        vec2 g = o*(9.0/uV[i].w); vec2 cell = floor(g);
        float hh = h2(ivec2(cell)); vec2 f = fract(g) - 0.5 - 0.3*(vec2(h2(ivec2(cell) + 7), h2(ivec2(cell) + 13)) - 0.5);
        float tw = 0.5 + 0.5*sin(uP[0]*3.0 + hh*40.0 + uP[1]*6.0);
        float dot0 = smoothstep(0.09, 0.0, length(f))*step(0.55, hh)*tw;
        vec3 rb = 0.5 + 0.5*cos(TAU*(hh*3.7 + vec3(0.0, 0.33, 0.67)));
        m.emit += rb*dot0*pool*ca*1.6;
      }
    }
  } else {
    int i = int(id - 10.0 + 0.5);
    m.ior = uV[2 + i].z; m.disp = uV[2 + i].w; m.alb = vec3(1.0); m.spec = 1.0;
    m.absorb = m.ior < 2.0 ? vec3(0.06, 0.02, 0.05) : vec3(0.004, 0.004, 0.006);
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const DIA = { ior: 2.417, disp: 0.075 }, GLS = { ior: 1.52, disp: 0.012 };
function cam(pos, tgt, fov = 30, aper = 0.012, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
// gem: {x, y, z, s, rot, tilt, ior, disp}
function gemV(g) {
  if (!g) return [[0, 0, 0, 0], [0, 0, 0, 0]];
  return [[g.x ?? 0, g.y ?? 1, g.z ?? 0, g.s ?? 0.6], [g.rot ?? 0, g.tilt ?? 0, g.ior ?? DIA.ior, g.disp ?? DIA.disp]];
}
function V(A, B, o = {}) { const a = gemV(A), b = gemV(B); return [a[0], b[0], a[1], b[1], [o.back ?? 0, o.floor ?? 1, o.causA ?? 0, o.causB ?? 0]]; }
const P = (t, o = {}) => [t, o.spin ?? 0.12 * t, o.tent ?? 1, o.key ?? 1];
const orbit = (r, a, y, tgt) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];

// --- 2D ray tracer on the gem's side profile (girdle radius 1), same proportions as the GLSL
const G0 = 0.025, TB = 0.57, CA = 0.602, PA = 0.711, TH = G0 + (1 - TB) * Math.tan(CA), CUL = -G0 - Math.tan(PA);
const PROFILE = [[-TB, TH], [TB, TH], [1, G0], [1, -G0], [0, CUL], [-1, -G0], [-1, G0]];
function gemTrace(o, d, ior, maxHops = 7, tail = 3) {
  const pts = [o.slice()]; let inside = false, p = o.slice(), dir = d.slice(), leaked = false;
  for (let hop = 0; hop < maxHops; hop++) {
    let best = null;
    for (let i = 0; i < PROFILE.length; i++) {
      const a = PROFILE[i], b = PROFILE[(i + 1) % PROFILE.length], ex = b[0] - a[0], ey = b[1] - a[1];
      const den = dir[0] * ey - dir[1] * ex; if (Math.abs(den) < 1e-9) continue;
      const t = ((a[0] - p[0]) * ey - (a[1] - p[1]) * ex) / den, u = ((a[0] - p[0]) * dir[1] - (a[1] - p[1]) * dir[0]) / den;
      if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) { const l = Math.hypot(ex, ey); best = { t, n: [ey / l, -ex / l] }; }
    }
    if (!best) break;
    p = [p[0] + dir[0] * best.t, p[1] + dir[1] * best.t]; pts.push(p.slice());
    let n = best.n; if (n[0] * dir[0] + n[1] * dir[1] > 0) n = [-n[0], -n[1]];   // n faces against the ray
    const eta = inside ? ior : 1 / ior, ci = -(n[0] * dir[0] + n[1] * dir[1]), k = 1 - eta * eta * (1 - ci * ci);
    if (k < 0) { dir = [dir[0] + 2 * ci * n[0], dir[1] + 2 * ci * n[1]]; continue; }   // total internal reflection
    dir = [eta * dir[0] + (eta * ci - Math.sqrt(k)) * n[0], eta * dir[1] + (eta * ci - Math.sqrt(k)) * n[1]];
    if (inside) { leaked = dir[1] < 0; pts.push([p[0] + dir[0] * tail, p[1] + dir[1] * tail]); return { pts, leaked }; }
    inside = true;
  }
  return { pts, leaked };
}
// project gem-profile points (gem at c, scale s, profile in the world x/y plane) to the screen
const toScr = (pts, c, s) => pts.map((q) => { const r = project([c[0] + q[0] * s, c[1] + q[1] * s, c[2]]); return [r[0], r[1]]; });
function beam(ctx, t, t0, dur, res, c, s, col = '#ffffff', w = 6, a = 1) {
  const k = clamp(inv(t0, t0 + dur, t)); if (k <= 0) return;
  glowLine(ctx, toScr(res.pts, c, s), k, w, col, { alpha: a, head: k < 0.995 });
}
// 4-point star flare (jewellery-ad glint)
function flare(ctx, x, y, size, a, col = '#ffffff') {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.35); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size * 0.35, 0, TAU); ctx.fill();
  for (const r of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const L = r % (Math.PI / 2) === 0 ? size : size * 0.45;
    ctx.save(); ctx.rotate(r); const lg = ctx.createLinearGradient(-L, 0, L, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, col); lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -size * 0.04); ctx.lineTo(L, 0); ctx.lineTo(0, size * 0.04); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function flares(ctx, t, t0, c, s, n = 5, seed = 1, a0 = 1) {
  for (let i = 0; i < n; i++) {
    const ph = (t - t0) * 0.9 + i * 0.37 + seed;
    const a = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 6) * a0 * clamp((t - t0) * 2);
    const h = (k) => ((Math.sin((i + 1) * 12.9898 * k + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
    const q = project([c[0] + (h(1) - 0.5) * 1.3 * s, c[1] + (h(2) * 0.5 - 0.05) * s, c[2] + (h(3) - 0.5) * 0.6 * s]);
    flare(ctx, q[0], q[1], 70 + 60 * h(4), a);
  }
}
const RAINBOW = ['#ff3b3b', '#ff9a2e', '#ffe83a', '#5cff6a', '#38c8ff', '#4a6bff', '#b04bff'];

// ---------------------------------------------------------------- scenes
const PAIR = (t, k = 0) => [{ x: -0.64, y: 1.0, z: 0, s: 0.52, rot: 0.15 * t, tilt: -0.5 - 0.05 * k, ...DIA }, { x: 0.64, y: 1.0, z: 0, s: 0.52, rot: -0.15 * t + 0.2, tilt: -0.5 - 0.05 * k, ...GLS }];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('sparkle', 0.2); S('glint', 1.6); S('clink', T('glass copy') - 0.05); S('glint', T('looks dull') + 0.2); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    const [A, B] = PAIR(t, k);
    return { cam: cam(orbit(10.2 - 1.0 * k, -0.12 + 0.18 * k, 2.9 - 0.3 * k, [0, 0.95, 0]), [0, 0.92, 0], 30, 0.025), P: P(t), V: V(A, B, { causA: 1, causB: 0 }) };
  },
  ui(ctx, sc, t) {
    const l = project([-0.64, 1.5, 0]), r = project([0.64, 1.5, 0]);
    title(ctx, t, 0.25, sc.T.end + 0.3, 'DIAMOND', l[0], l[1] - 40, 54, { ls: '4px', col: RLKIT.accent });
    title(ctx, t, T('glass copy') - 0.1, sc.T.end + 0.3, 'GLASS', r[0], r[1] - 40, 54, { ls: '4px', col: '#c9d2dc' });
    flares(ctx, t, 0.3, [-0.64, 1.0, 0], 0.52, 3, 2);
  },
  review: (sc) => [1.2, sc.T.end - 0.3],
};
RLKIT.scenes.same = {
  sfx(sc, S) { S('stamp', T('Same cut') + 0.05); S('tick', T('Same shape') + 0.15); S('glint', sc.T.end - 0.4); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 2.6));
    const [A, B] = PAIR(t, 1);
    return { cam: cam(orbit(9.4 + 0.5 * k, 0.06 - 0.16 * k, 2.6 + 0.3 * k, [0, 0.95, 0]), [0, 0.95, 0], 30, 0.02), P: P(t), V: V(A, B, { causA: 1 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'SAME SHAPE', W / 2, 300, 84, { ls: '6px' });
    stamp(ctx, t, T('Same cut') + 0.05, sc.T.end + 0.2, 'SAME CUT', W / 2, 1150, { size: 80, col: RLKIT.accent, rot: -0.04 });
  },
};
// side-view stage: one big gem seen exactly side-on, so the 2D tracer lines up with the render
const SIDE_C = [0, 1.15, 0];
function sideCam(lt, push = 0, dx = 0) { return cam([dx, 1.0 + 0.05 * push, 10.4 - 1.2 * push], [dx * 0.4, 0.78, 0], 28, 0.006); }
function sideV(g, o = {}) { return V({ x: SIDE_C[0], y: SIDE_C[1], z: 0, s: 1, rot: 0, tilt: 0, ...g }, null, { back: 1, ...o }); }
RLKIT.scenes.bend = {
  sfx(sc, S) { S('laser', T('bends light') - 0.4); S('tick', sc.T.at + 1.6); },
  gl(sc, t, lt) { return { cam: sideCam(lt, ease.out(clamp(lt / 4)) * 0.6), P: P(t, { tent: 0.9 }), V: sideV(DIA) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'THE SECRET', W / 2, 270, 66, { ls: '6px' });
    title(ctx, t, T('bends light') - 0.2, sc.T.end + 0.2, 'it bends light. hard.', W / 2, 370, 58, { col: RLKIT.accent });
    const d = [Math.sin(0.62), -Math.cos(0.62)], o = [-0.32 - d[0] * 2.2, TH - d[1] * 2.2];
    const res = gemTrace(o, d, DIA.ior, 1, 0);
    const ghost = { pts: [res.pts[1], [res.pts[1][0] + d[0] * 1.1, res.pts[1][1] + d[1] * 1.1]] };
    beam(ctx, t, T('bends light') - 0.35, 0.55, { pts: res.pts.slice(0, 2) }, SIDE_C, 1, '#ffffff', 7);
    if (t > T('bends light') + 0.2) {
      beam(ctx, t, T('bends light') + 0.2, 0.5, ghost, SIDE_C, 1, 'rgba(255,255,255,0.5)', 3, 0.5);
      const r2 = gemTrace(o, d, DIA.ior, 2, 0); beam(ctx, t, T('bends light') + 0.2, 0.6, { pts: r2.pts.slice(1, 3) }, SIDE_C, 1, RLKIT.accent, 7);
      const q = toScr([res.pts[1]], SIDE_C, 1)[0];
      callout(ctx, t, T('bends light') + 0.6, sc.T.end + 0.2, 'bend', q[0] + 170, q[1] - 110, q[0] + 8, q[1] + 6, { size: 36 });
    }
  },
};
RLKIT.scenes.slow = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.3); S('tick', T('less than half') - 0.2); S('stamp', T('normal speed') + 0.1); },
  gl(sc, t, lt) { return { cam: sideCam(lt, 0.6 + 0.25 * ease.inOut(clamp(lt / 4))), P: P(t, { tent: 0.9 }), V: sideV(DIA) }; },
  ui(ctx, sc, t, lt) {
    // light pulses: fast in the air, slow inside the stone
    const yA = 0.12, xs = [-2.2, -1.0, 1.0, 2.2];
    const a = fade(t, sc.T.at + 0.1, sc.T.end + 0.2);
    ctx.save(); ctx.globalAlpha = a;
    const line = toScr([[xs[0], yA], [xs[3], yA]], SIDE_C, 1);
    glowLine(ctx, line, 1, 2, 'rgba(255,255,255,0.35)', { alpha: 0.6 });
    for (let i = 0; i < 9; i++) {
      // position along x: speed 1 in air, 1/2.417 inside |x|<0.95
      let ph = (lt * 0.55 + i / 9) % 1, x = xs[0];
      const tAir = (xs[1] - xs[0]) * 2, tIn = (xs[2] - xs[1]) * 2 * 2.417, tot = tAir + tIn;
      let s = ph * tot;
      if (s < tAir / 2) x = xs[0] + s; else if (s < tAir / 2 + tIn) x = xs[1] + (s - tAir / 2) / 2.417; else x = xs[2] + (s - tAir / 2 - tIn);
      const q = toScr([[x, yA]], SIDE_C, 1)[0], inside = Math.abs(x) < 0.97;
      flare(ctx, q[0], q[1], inside ? 46 : 62, 0.95, inside ? '#bfe8ff' : '#ffffff');
    }
    ctx.restore();
    const l = toScr([[-1.65, 0.75]], SIDE_C, 1)[0], r = toScr([[0, 0.7]], SIDE_C, 1)[0];
    callout(ctx, t, sc.T.at + 0.3, sc.T.end + 0.2, 'air', l[0], 560, null, null, { sub: '300,000 km/s', subCol: '#ffffff' });
    callout(ctx, t, T('less than half') - 0.3, sc.T.end + 0.2, 'diamond', r[0] + 150, 560, null, null, { sub: '124,000 km/s', subCol: RLKIT.accent });
    stamp(ctx, t, T('normal speed') + 0.1, sc.T.end + 0.2, 'SLOWS TO 41%', W / 2, 1360, { size: 70, col: RLKIT.accent, rot: -0.04 });
  },
};
RLKIT.scenes.trap = {
  sfx(sc, S) { S('laser', sc.T.at + 0.1); S('glint', T('back faces') + 0.1); S('glint', T('bounces right') + 0.2); S('tick', T('trapped') + 0.05); S('whooshDown', T('leaking out') - 0.1); },
  gl(sc, t, lt) { return { cam: sideCam(lt, 0.85 - 0.2 * ease.inOut(clamp(lt / 5))), P: P(t, { tent: 0.9 }), V: sideV(DIA) }; },
  ui(ctx, sc, t) {
    title(ctx, t, T('trapped') - 0.1, sc.T.end + 0.2, 'TRAPPED', W / 2, 300, 96, { ls: '8px', col: RLKIT.accent });
    const rays = [[-0.42, 0], [-0.22, 0.02], [0.3, -0.02]];
    rays.forEach(([x0, ang], i) => {
      const d = [Math.sin(ang), -Math.cos(ang)], res = gemTrace([x0, TH + 2.2], d, DIA.ior, 7, 2.2);
      beam(ctx, t, sc.T.at + 0.25 + i * 0.35, 1.6, res, SIDE_C, 1, i === 0 ? '#ffffff' : 'rgba(225,240,255,0.85)', i === 0 ? 7 : 4);
    });
    const p = toScr([[0.62, -0.62]], SIDE_C, 1)[0];
    callout(ctx, t, T('back faces') - 0.1, sc.T.end + 0.2, 'mirror-like back', p[0] + 40, p[1] + 220, p[0] - 10, p[1] + 10, { size: 36, below: true });
  },
  review: (sc) => [sc.T.at + 0.9, sc.T.at + 2.2, sc.T.end - 0.2],
};
RLKIT.scenes.sparkle = {
  sfx(sc, S) { S('sparkle', sc.T.at + 0.1); S('stamp', sc.T.at + 0.35); S('glint', sc.T.at + 1.0); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 2.5));
    return { cam: cam(orbit(5.6 - 0.5 * k, 0.3 - 0.2 * k, 2.7, [0, 1.0, 0]), [0, 0.98, 0], 30, 0.02), P: P(t, { spin: 0.4 * t }),
      V: V({ x: 0, y: 1.0, z: 0, s: 0.75, rot: 0.3 * t, tilt: -0.75, ...DIA }, null, { causA: 1 }) };
  },
  ui(ctx, sc, t) {
    stamp(ctx, t, sc.T.at + 0.35, sc.T.end + 0.2, 'SPARKLE', W / 2, 330, { size: 100, col: '#ffffff', rot: -0.05 });
    flares(ctx, t, sc.T.at + 0.2, [0, 1.0, 0], 0.75, 6, 5);
  },
};
RLKIT.scenes.fire = {
  sfx(sc, S) { S('riser', T('tiny rainbows') - 0.6); S('sparkle', T('tiny rainbows')); S('stamp', T('call that fire') + 0.25); S('glint', sc.T.at + 0.8); S('blip', T('slightly different')); S('glint', T('splits into') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam(orbit(6.2 - 0.8 * k, -0.4 + 0.5 * k, 2.4 - 0.15 * k, [0, 1.0, 0]), [0, 0.98, 0], 30, 0.014), P: P(t, { spin: 0.5 * t, tent: 1.15 }),
      V: V({ x: 0, y: 1.0, z: 0, s: 0.75, rot: 0.25 * t + 1, tilt: -0.8, ...DIA, disp: 0.11 }, null, { causA: 1.4 }) };
  },
  ui(ctx, sc, t) {
    // white beam in, spectrum fans out
    const t0 = T('white light') - 0.1, k = clamp(inv(t0, t0 + 0.6, t)), a = fade(t, t0, sc.T.end + 0.2);
    if (k > 0) {
      const c = [W * 0.5, 1180];
      glowLine(ctx, [[60, 1460], [c[0] - 30, c[1] + 40]], k, 8, '#ffffff', { alpha: a });
      const k2 = clamp(inv(t0 + 0.5, t0 + 1.2, t));
      RAINBOW.forEach((col, i) => {
        const ang = -0.95 + i * 0.075;
        glowLine(ctx, [[c[0] + 20, c[1]], [c[0] + 20 + Math.cos(ang) * 460, c[1] + Math.sin(ang) * 460]], k2, 5, col, { alpha: a * 0.9 });
      });
    }
    title(ctx, t, T('call that fire') - 0.1, sc.T.end + 0.2, 'FIRE', W / 2, 330, 140, { ls: '14px', col: '#ffb347' });
    title(ctx, t, T('every color') - 0.1, sc.T.end + 0.2, 'every colour bends differently', W / 2, 460, 46, { col: '#ffffff' });
  },
  review: (sc) => [sc.T.at + 0.6, T('tiny rainbows') + 0.3, sc.T.end - 0.2],
};
RLKIT.scenes.glass = {
  sfx(sc, S) { S('laser', sc.T.at + 0.2); S('whooshDown', T('slips out') - 0.1); S('stamp', T('out the back') + 0.15); },
  gl(sc, t, lt) { return { cam: sideCam(lt, 0.7 + 0.2 * ease.inOut(clamp(lt / 4))), P: P(t, { tent: 0.9 }), V: sideV(GLS) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'GLASS', W / 2, 270, 96, { ls: '8px', col: '#c9d2dc' });
    title(ctx, t, T('bends light less') - 0.1, sc.T.end + 0.2, 'bends light less', W / 2, 380, 56);
    const rays = [[-0.42, 0], [-0.22, 0.02], [0.3, -0.02]];
    rays.forEach(([x0, ang], i) => {
      const d = [Math.sin(ang), -Math.cos(ang)], res = gemTrace([x0, TH + 2.2], d, GLS.ior, 7, 2.2);
      beam(ctx, t, sc.T.at + 0.3 + i * 0.3, 1.5, res, SIDE_C, 1, i === 0 ? '#ffffff' : 'rgba(225,240,255,0.85)', i === 0 ? 7 : 4);
    });
    stamp(ctx, t, T('out the back') + 0.15, sc.T.end + 0.2, 'LEAKS OUT', W / 2, 1390, { size: 76, col: '#ff6b6b', rot: -0.05 });
  },
  review: (sc) => [sc.T.at + 1.0, T('slips out') + 0.3, sc.T.end - 0.2],
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('sparkle', sc.T.at + 0.2); S('glint', T('light trap') + 0.1); S('stamp', T('one exit') + 0.05); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 4));
    return { cam: cam(orbit(5.8 + 0.6 * k, 0.2 - 0.25 * k, 2.5 + 0.3 * k, [0, 1.0, 0]), [0, 1.0, 0], 30, 0.02), P: P(t, { spin: 0.3 * t }),
      V: V({ x: 0, y: 1.05, z: 0, s: 0.8, rot: 0.2 * t, tilt: -0.6, ...DIA }, null, { causA: 1.2 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, 'A LIGHT TRAP', W / 2, 280, 96, { ls: '6px' });
    title(ctx, t, T('one exit') - 0.1, DURATION + 1, 'with one exit', W / 2, 395, 66, { col: RLKIT.accent });
    flares(ctx, t, sc.T.at + 0.3, [0, 1.05, 0], 0.8, 5, 9);
  },
};
