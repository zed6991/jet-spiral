// Real kit: "How Does a Lava Lamp Actually Work?" (shorts/lava-lamp). A classic lamp on a walnut desk in a dim room:
// silver cone base (with an optional cut-out window showing the glowing bulb), refractive glass vessel (real.js
// dielectric path, IOR 1.45 for glass + liquid) and the wax as a metaball field ray-marched in interior(): smooth-
// unioned blobs + a bottom pool, lit from below by the bulb, glowing brighter when hot. uScene 1 is a cut-away Earth with
// glowing mantle convection cells and a cloud layer (same physics, bigger scale).
'use strict';
RLKIT.accent = '#ff9a3c';
RLKIT.spp = 12;
RLKIT.expo = 1.05;
RLKIT.shutter = 0.6;
RLKIT.look = { bloom: 0.5, vig: 0.38, grain: 0.017, sat: 1.1 };

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 180
#define MAXB 6
#define HAS_INTERIOR
// uV[0..7]: blobs (x, y, z, r)   uV[8], uV[9]: blob heat 0..1 (4 each)   uV[10]: pool (radius, height, heat, -)
// uP: 0 time, 1 bulb glow, 2 base cut-away, 3 wax colour mix (0 orange .. 1 magenta), 4 room light, 5 earth spin
const int NLIGHT = 2;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0; float k = uP[4];
  if (uScene == 1){ if (i == 0){ L = normalize(vec3(-0.7, 0.5, 0.6)); col = vec3(3.0, 2.9, 2.7); soft = 20.0; } else { L = normalize(vec3(0.6, -0.2, -0.7)); col = vec3(0.1, 0.15, 0.3); soft = 20.0; } return; }
  if (i == 0){ L = normalize(vec3(-0.6, 0.9, 0.5)); col = vec3(0.9, 0.95, 1.15)*k; soft = 6.0; }
  else { L = normalize(vec3(0.8, 0.3, -0.5)); col = vec3(1.2, 0.55, 0.9)*k; soft = 5.0; }
}
vec3 ambient(vec3 n){ return uScene == 1 ? vec3(0.004) : vec3(0.03, 0.022, 0.03)*(0.6 + 0.4*n.y)*uP[4]; }
vec3 env(vec3 d){
  if (uScene == 1){
    vec3 c = vec3(0.002, 0.003, 0.006);
    vec3 q = d*180.0; float s = h3(ivec3(floor(q)));
    c += vec3(0.9)*step(0.997, s)*smoothstep(0.5, 0.2, length(fract(q) - 0.5));
    return c;
  }
  vec3 c = mix(vec3(0.008, 0.006, 0.012), vec3(0.03, 0.02, 0.035), smoothstep(-0.2, 0.7, d.y));
  for (int i = 0; i < 10; i++){                       // out-of-focus fairy lights / window behind
    float fi = float(i);
    vec3 bd = normalize(vec3((h1(fi*3.0)*2.0 - 1.0)*1.3, h1(fi*3.0 + 1.0)*0.5 + 0.05, -1.0));
    vec3 bc = mix(vec3(1.0, 0.5, 0.2), vec3(0.75, 0.3, 1.0), step(0.6, h1(fi + 7.0)));
    c += bc*smoothstep(0.9965, 0.998, dot(d, bd))*(0.3 + 0.5*h1(fi + 30.0));
  }
  if (BOUNCE == 1 || THRU > 0){
    c += vec3(1.6, 1.7, 2.0)*smoothstep(0.08, 0.04, abs(d.x + 0.75))*smoothstep(0.7, 0.2, abs(d.y - 0.35))*step(0.0, d.z);
    c += vec3(1.4, 0.6, 1.1)*smoothstep(0.06, 0.03, abs(d.x - 0.85))*smoothstep(0.6, 0.1, abs(d.y - 0.2));
  }
  return c;
}
// ---------- lamp
float vesselR(float y){ float u = clamp((y - 0.62)/1.73, 0.0, 1.0); return 0.3 + 0.2*sin(u*2.4)*(1.0 - 0.35*u) - 0.08*u; }
float vessel(vec3 p){ float r = length(p.xz); return max(max(r - vesselR(p.y), 0.62 - p.y), p.y - 2.35)*0.92; }
float frustum(vec3 p, float y0, float y1, float r0, float r1){
  float u = clamp((p.y - y0)/(y1 - y0), 0.0, 1.0); float r = mix(r0, r1, u);
  return max(max(length(p.xz) - r, y0 - p.y), p.y - y1)*0.9;
}
float base(vec3 p){
  float d = frustum(p, 0.02, 0.62, 0.44, 0.29);
  d = min(d, sdRCyl(p - vec3(0.0, 0.02, 0.0), 0.46, 0.025, 0.01));
  if (uP[2] > 0.0){                                       // cut-away window towards the camera (+z)
    vec3 q = p - vec3(0.0, 0.3, 0.42);
    d = max(d, -sdBox(q, vec3(0.17*uP[2], 0.17*uP[2], 0.3)));
    d = max(d, -(length(p.xz) - 0.24));                   // hollow inside
    d = min(d, length(p - vec3(0.0, 0.28, 0.0)) - 0.11);  // the bulb
  }
  return d;
}
float cap(vec3 p){ return frustum(p, 2.35, 2.78, 0.235, 0.11); }
// ---------- earth (uScene 1)
const vec3 EC = vec3(0.0, 1.35, 0.0);
const float ER = 1.15;
float earth(vec3 p){
  vec3 q = p - EC; q.xz = rot(uP[5])*q.xz;
  float s = length(q) - ER;
  float wedge = sdBox(q - vec3(ER, 0.0, ER)*0.999, vec3(ER, ER*1.2, ER));   // quarter cut towards the camera
  return max(s, -wedge);
}
vec2 map(vec3 p){
  if (uScene == 1) return vec2(earth(p), 30.0);
  vec2 r = vec2(p.y, 1.0);
  float b = base(p); if (b < r.x) r = vec2(b, 3.0);
  if (uP[2] > 0.0 && length(p - vec3(0.0, 0.28, 0.0)) - 0.111 < 0.002) r.y = 5.0;
  float c = cap(p); if (c < r.x) r = vec2(c, 3.0);
  if (!SHADOWING){ float v = vessel(p); if (v < r.x) r = vec2(v, 4.0); }
  return r;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
// ---------- wax field (inside the vessel)
float WHEAT = 0.0;
float wax(vec3 p){
  float d = sdEll(p - vec3(0.0, 0.62 + uV[10].y, 0.0), vec3(uV[10].x, 0.05 + uV[10].y, uV[10].x));
  float hs = uV[10].z, wsum = 1e-3, hh = 0.0;
  for (int i = 0; i < 8; i++){
    if (uV[i].w <= 0.0) continue;
    vec3 c = uV[i].xyz;
    float e = length(p - c) - uV[i].w;
    e += 0.012*sin(p.y*20.0 + uP[0]*1.3 + float(i))*sin(p.x*17.0 - uP[0]);
    float ht = (i < 4 ? uV[8][i] : uV[9][i - 4]);
    float w = exp(-max(e, 0.0)*14.0); hh += ht*w; wsum += w;
    d = smin(d, e, 0.11);
  }
  WHEAT = mix(hs, hh/wsum, clamp(wsum, 0.0, 1.0));
  return d;
}
vec4 interior(vec3 ro, vec3 rd, float tmax, float jit){
  if (uScene == 1) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 waxA = mix(vec3(1.0, 0.32, 0.05), vec3(0.95, 0.12, 0.45), uP[3]);
  vec3 liquid = mix(vec3(0.05, 0.06, 0.16), vec3(0.18, 0.04, 0.2), uP[3]);
  float glow = uP[1];
  vec3 col = vec3(0.0); float t = jit*0.01;
  for (int i = 0; i < 64; i++){
    vec3 p = ro + rd*t;
    float d = wax(p);
    // the liquid glows faintly with bulb light, strongest low down
    float lg = exp(-(p.y - 0.62)*1.6)*glow;
    col += (liquid + vec3(0.25, 0.08, 0.02)*lg)*0.32*max(d, 0.01)*(0.4 + lg);
    if (d < 0.002){
      float e = 0.003; vec2 k = vec2(1.0, -1.0);
      vec3 n = normalize(k.xyy*wax(p + k.xyy*e) + k.yyx*wax(p + k.yyx*e) + k.yxy*wax(p + k.yxy*e) + k.xxx*wax(p + k.xxx*e));
      wax(p); float heat = WHEAT;
      vec3 Lb = normalize(vec3(0.0, 0.3, 0.0) - p);
      float under = max(dot(n, Lb), 0.0), thick = exp(-(p.y - 0.62)*1.1);
      vec3 c = waxA*(0.05 + 0.75*under*thick*glow + 0.55*heat*glow);
      c += waxA*waxA*0.6*pow(1.0 - abs(dot(n, -rd)), 2.0)*glow*(0.4 + heat);   // subsurface rim
      c += vec3(1.0, 0.9, 0.8)*pow(max(dot(reflect(rd, n), normalize(vec3(-0.6, 0.9, 0.5))), 0.0), 60.0)*0.5*uP[4];
      return vec4(col + c, 0.0);
    }
    t += max(d*0.85, 0.004);
    if (t > tmax) break;
  }
  return vec4(col, 1.0);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){
    // walnut desk with the lamp's glow spilling on it
    float g = fbm3(p*vec3(1.2, 1.0, 9.0), 4), ring = 0.5 + 0.5*sin(p.x*8.0 + g*10.0);
    m.alb = vec3(0.16, 0.085, 0.045)*(0.7 + 0.3*ring + 0.25*g); m.rough = 0.32 + 0.15*g; m.spec = 0.7;
    float rr = length(p.xz);
    vec3 waxA = mix(vec3(1.0, 0.4, 0.1), vec3(0.95, 0.2, 0.55), uP[3]);
    m.emit = waxA*0.06*uP[1]*exp(-rr*rr*1.2)*smoothstep(0.42, 0.6, rr);
  } else if (id < 3.5){
    m.alb = vec3(0.78, 0.8, 0.84); m.metal = 0.35; m.rough = 0.22 + 0.06*noise3(p*vec3(3.0, 60.0, 3.0)); m.spec = 1.0;
    if (uP[2] > 0.0 && length(p.xz) < 0.27 && p.y < 0.6) { m.alb = vec3(0.2); m.metal = 0.0; m.emit = vec3(1.0, 0.5, 0.15)*0.4*uP[1]; }  // hot inner wall
  } else if (id < 4.5){
    m.ior = 1.45; m.alb = vec3(1.0); m.absorb = vec3(0.15, 0.12, 0.05);
  } else if (id < 5.5){
    m.emit = vec3(6.0, 3.6, 1.4)*uP[1]; m.alb = vec3(0.0);
  } else {
    // earth: oceans, land, clouds outside; layered interior on the cut faces
    vec3 q = p - EC; q.xz = rot(uP[5])*q.xz;
    float r = length(q)/ER;
    if (r > 0.985){
      float land = smoothstep(0.52, 0.56, fbm3(q*1.6 + 3.0, 5));
      m.alb = mix(vec3(0.02, 0.06, 0.14), mix(vec3(0.12, 0.22, 0.08), vec3(0.42, 0.34, 0.2), fbm3(q*4.0, 3)), land);
      m.rough = mix(0.15, 0.8, land);
      float cl = smoothstep(0.5, 0.75, fbm3(q*2.2 + vec3(uP[0]*0.05, 0.0, 0.0), 5));
      m.alb = mix(m.alb, vec3(0.9), cl*0.85); m.rough = mix(m.rough, 0.9, cl);
    } else {
      // core / mantle with convection cells: hot rising plumes, cooler sinking sheets
      float ang = atan(q.y, length(q.xz) + q.x*0.0);
      float cells = sin(ang*6.0 + sin(r*9.0 - uP[0]*0.6)*1.2);
      float flow = fbm3(vec3(ang*3.0, r*6.0 - uP[0]*0.25, 1.0), 4);
      float hot = smoothstep(-0.2, 1.0, cells*0.6 + flow*0.8 + (0.85 - r));
      vec3 mantle = mix(vec3(0.35, 0.04, 0.01), vec3(1.6, 0.55, 0.08), hot);
      vec3 core = mix(vec3(2.2, 1.2, 0.3), vec3(4.0, 3.2, 1.6), smoothstep(0.35, 0.15, r));
      vec3 e = r < 0.42 ? core : (r > 0.93 ? vec3(0.08, 0.05, 0.04) : mantle);
      m.alb = vec3(0.05); m.rough = 0.9; m.emit = e*0.55;
    }
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 32, aper = 0.014, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const vR = (y) => { const u = clamp((y - 0.62) / 1.73); return 0.3 + 0.2 * Math.sin(u * 2.4) * (1 - 0.35 * u) - 0.08 * u; };
// background blobs: each one cycles bottom -> top -> bottom (period ~14-19 s), heat follows height lag
const BG = [[0.0, 15], [0.37, 17], [0.62, 14], [0.85, 19], [0.2, 16], [0.5, 18], [0.73, 13], [0.1, 20]];
function cycleBlob(t, ph, per, i) {
  const u = ((t / per + ph) % 1 + 1) % 1;
  const rise = u < 0.5, k = rise ? ease.inOut(u / 0.5) : 1 - ease.inOut((u - 0.5) / 0.5);
  const y = 0.78 + 1.35 * k, rad = 0.075 + 0.04 * ((i * 37) % 5) / 5;
  const R = Math.max(0.04, vR(y) - rad - 0.06), a = i * 2.1 + t * 0.07;
  const rr = R * (0.35 + 0.4 * Math.sin(i * 1.7 + t * 0.11) ** 2);
  return { x: Math.cos(a) * rr, y, z: Math.sin(a) * rr, r: rad, heat: rise ? 0.4 + 0.6 * (1 - k) * 0.5 + 0.3 : 0.15 + 0.2 * (1 - k) };
}
// o.hero = {y, r, heat} replaces blob 0 (story blob); o.calm = 0..1 hides background blobs; o.n = number of background blobs
function blobs(t, o = {}) {
  const out = [];
  if (o.hero) out.push(o.hero);
  const n = o.n ?? 5;
  for (let i = 0; i < n && out.length < 8; i++) out.push(cycleBlob(t, BG[i][0], BG[i][1], i));
  const V = [];
  for (let i = 0; i < 8; i++) { const b = out[i]; V.push(b ? [b.x, b.y, b.z, b.r] : [0, 0, 0, 0]); }
  const h = (i) => out[i]?.heat ?? 0;
  V.push([h(0), h(1), h(2), h(3)], [h(4), h(5), h(6), h(7)], [o.pool ?? 0.24, o.poolH ?? 0.03, o.poolHeat ?? 0.5, 0]);
  return V;
}
const P = (t, o = {}) => [t, o.glow ?? 1, o.cut ?? 0, o.hue ?? 0, o.room ?? 1, o.spin ?? 0];

// 2D helpers
function arrowV(ctx, x, y0, y1, k, col, a, w = 7) { glowLine(ctx, [[x, y0], [x, lerp(y0, y1, k)]], 1, w, col, { head: true, alpha: a }); }
function thermo(ctx, x, y, h, v, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  card(ctx, x, y, 70, h + 70, 1, { r: 35 });
  const top = y - h / 2, fill = h * clamp(v);
  const g = ctx.createLinearGradient(0, top + h, 0, top); g.addColorStop(0, '#ff7a1a'); g.addColorStop(1, '#ffd166');
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(x - 10, top, 20, h, 10); ctx.fill();
  ctx.fillStyle = v > 0.5 ? g : '#5fb8ff'; ctx.beginPath(); ctx.roundRect(x - 10, top + h - fill, 20, fill, 10); ctx.fill();
  ctx.beginPath(); ctx.arc(x, top + h + 14, 20, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
const LAMP_T = [0, 1.45, 0];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('blob', 0.3); S('stamp', T('no motor') + 0.05); S('stamp', T('no pump') + 0.05); S('hum', T('light bulb') - 0.2); S('blob', T('keep moving')); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 6));
    return { cam: cam([Math.sin(0.5 - 0.6 * k) * (6.2 - 0.6 * k), 1.75 - 0.15 * k, Math.cos(0.5 - 0.6 * k) * (6.2 - 0.6 * k)], [0, 1.38, 0], 32, 0.03), P: P(t + 6, { cut: E(t, T('light bulb') - 0.4, T('light bulb') + 0.2) }), V: blobs(t + 6, { n: 6 }) };
  },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('no motor') + 0.05, sc.T.end + 0.3, 'NO MOTOR', W / 2, 260, { size: 72, col: '#ffffff', rot: -0.05 });
    stamp(ctx, t, T('no pump') + 0.05, sc.T.end + 0.3, 'NO PUMP', W / 2, 395, { size: 72, col: '#ffffff', rot: 0.04 });
    const b = project([0, 0.3, 0.45]);
    callout(ctx, t, T('light bulb') - 0.1, sc.T.end + 0.3, 'just a bulb', W * 0.72, b[1] + 160, b[0] + 30, b[1], { below: true, sub: '' });
  },
  review: (sc) => [1.0, T('light bulb') + 0.3, sc.T.end - 0.2],
};
RLKIT.scenes.heavy = {
  sfx(sc, S) { S('whooshDown', sc.T.at + 0.1); S('tick', T('tiny bit') + 0.1); S('blob', T('sits at the bottom')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { cam: cam([0.5 - 0.4 * k, 1.15, 4.7 - 0.3 * k], [0, 1.0, 0], 32, 0.02), P: P(t, { glow: 0.45 }), V: blobs(t, { n: 0, pool: 0.25, poolH: 0.05, poolHeat: 0.05 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'COLD WAX', W / 2, 270, 90, { ls: '6px', col: '#7cc4ff' });
    title(ctx, t, T('tiny bit') - 0.1, sc.T.end + 0.2, 'a tiny bit heavier', W / 2, 380, 58);
    const p = project([0, 0.75, 0]), a = fade(t, T('tiny bit'), sc.T.end + 0.2), k = ease.out(clamp(inv(T('tiny bit'), T('tiny bit') + 0.6, t)));
    arrowV(ctx, p[0], p[1] - 330, p[1] - 70, k, '#7cc4ff', a);
    callout(ctx, t, T('sits at the bottom') - 0.2, sc.T.end + 0.2, 'sinks', p[0] + 230, p[1] - 200, null, null, { col: '#7cc4ff' });
  },
};
RLKIT.scenes.warm = {
  sfx(sc, S) { S('hum', sc.T.at + 0.05); S('blob', T('swells') - 0.1); S('riser', T('starts to rise') - 0.5); S('blob', T('starts to rise') + 0.2); },
  gl(sc, t, lt) {
    const sw = E(t, T('swells') - 0.2, T('lighter') + 0.2), up = E(t, T('starts to rise') - 0.3, sc.T.end + 1.5);
    const hero = { x: 0.02, y: 0.7 + 0.12 * sw + 0.75 * up, z: 0.02, r: 0.07 + 0.08 * sw, heat: 0.2 + 0.8 * sw };
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([0.9 - 0.6 * k, 0.95 + 0.4 * k, 4.6 + 0.2 * k], [0, 1.0 + 0.3 * k, 0], 32, 0.02), P: P(t, { glow: 0.5 + 0.6 * sw, cut: 1 }),
      V: blobs(t, { hero, n: 0, pool: 0.25 - 0.06 * sw, poolH: 0.05 - 0.02 * sw, poolHeat: 0.2 + 0.6 * sw }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'HEAT', W / 2, 270, 110, { ls: '10px', col: RLKIT.accent });
    title(ctx, t, T('swells') - 0.1, sc.T.end + 0.2, 'swells → lighter → rises', W / 2, 390, 52);
    const sw = E(t, T('swells') - 0.2, T('lighter') + 0.2);
    thermo(ctx, W - 120, 900, 300, 0.15 + 0.8 * sw, fade(t, sc.T.at + 0.2, sc.T.end + 0.2));
    const up = E(t, T('starts to rise') - 0.3, sc.T.end + 1.5), p = project([0.3, 0.8 + 0.75 * up, 0]);
    arrowV(ctx, p[0] + 60, p[1] + 60, p[1] - 160, ease.out(clamp(inv(T('starts to rise') - 0.2, T('starts to rise') + 0.4, t))), RLKIT.accent, fade(t, T('starts to rise') - 0.2, sc.T.end + 0.2));
  },
  review: (sc) => [sc.T.at + 0.6, T('lighter') + 0.1, sc.T.end - 0.2],
};
RLKIT.scenes.top = {
  sfx(sc, S) { S('wind', T('far from the heat') - 0.2); S('tick', T('cools down') + 0.1); S('whooshDown', T('and sinks') - 0.2); S('blob', T('and sinks') + 0.3); },
  gl(sc, t, lt) {
    const cool = E(t, T('cools down') - 0.4, T('heavier again') + 0.2), dn = E(t, T('and sinks') - 0.3, sc.T.end + 1.2);
    const hero = { x: 0.03, y: 2.05 - 0.9 * dn + 0.08 * (1 - cool), z: 0.0, r: 0.15 - 0.03 * cool, heat: 0.95 * (1 - cool) + 0.05 };
    const k = ease.inOut(clamp(lt / 5));
    return { cam: cam([-0.5 + 0.6 * k, 2.2 - 0.45 * dn, 4.2], [0, 1.85 - 0.5 * dn, 0], 32, 0.02), P: P(t),
      V: blobs(t, { hero, n: 2 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'AT THE TOP', W / 2, 270, 80, { ls: '6px' });
    title(ctx, t, T('cools down') - 0.1, sc.T.end + 0.2, 'cools → heavier → sinks', W / 2, 380, 52, { col: '#7cc4ff' });
    const cool = E(t, T('cools down') - 0.4, T('heavier again') + 0.2);
    thermo(ctx, W - 120, 900, 300, 0.95 - 0.8 * cool, fade(t, sc.T.at + 0.2, sc.T.end + 0.2));
    const dn = E(t, T('and sinks') - 0.3, sc.T.end + 1.2), p = project([0.3, 2.05 - 0.9 * dn, 0]);
    arrowV(ctx, p[0] + 60, p[1] - 60, p[1] + 160, ease.out(clamp(inv(T('and sinks') - 0.2, T('and sinks') + 0.4, t))), '#7cc4ff', fade(t, T('and sinks') - 0.2, sc.T.end + 0.2));
  },
  review: (sc) => [sc.T.at + 0.6, T('cools down') + 0.4, sc.T.end - 0.2],
};
RLKIT.scenes.cycle = {
  sfx(sc, S) { S('hum', sc.T.at + 0.1); ['Rise#2', 'cool', 'sink', 'repeat'].forEach((w) => S('blip', T(w))); S('stamp', T('repeat') + 0.05); },
  gl(sc, t, lt) {
    const k = lt / 8;
    return { cam: cam([Math.sin(-0.3 + 0.5 * k) * 6.6, 1.75, Math.cos(-0.3 + 0.5 * k) * 6.6], [0, 1.62, 0], 32, 0.025), P: P(t + 20, { glow: 1.1 }), V: blobs(t * 1.6 + 20, { n: 7 }) };
  },
  ui(ctx, sc, t) {
    // convection loop: up the middle (hot), down the sides (cool)
    const a = fade(t, sc.T.at + 0.2, sc.T.end + 0.3);
    const c = project([0, 1.5, 0]), tp = project([0, 2.35, 0]), bt = project([0, 0.7, 0]);
    const rx = 230, ry = (bt[1] - tp[1]) / 2, cy = (bt[1] + tp[1]) / 2, ph = (t * 0.6) % 1;
    const arc = (a0, a1) => { const pts = []; for (let i = 0; i <= 24; i++) { const u = lerp(a0, a1, i / 24); pts.push([c[0] + Math.cos(u) * rx, cy + Math.sin(u) * ry]); } return pts; };
    glowLine(ctx, arc(Math.PI * 0.6, Math.PI * 1.45), 1, 6, RLKIT.accent, { head: true, alpha: a * 0.9 });
    glowLine(ctx, arc(Math.PI * 1.6, Math.PI * 2.45), 1, 6, '#7cc4ff', { head: true, alpha: a * 0.9 });
    void ph;
    const words = [['RISE', 'Rise#2', RLKIT.accent], ['COOL', 'cool', '#7cc4ff'], ['SINK', 'sink', '#7cc4ff'], ['REPEAT', 'repeat', '#ffffff']];
    words.forEach(([s, w, col], i) => title(ctx, t, T(w) - 0.05, sc.T.end + 0.3, s, W / 2, 230 + i * 92, 74, { ls: '8px', col }));
  },
  review: (sc) => [sc.T.at + 0.8, T('repeat') + 0.3],
};
RLKIT.scenes.earth = {
  sfx(sc, S) { S('wind', T('air in our sky') - 0.3); S('rumble', T('hot rock') - 0.2); S('stamp', T('inside the Earth') + 0.1); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([2.0 + 0.8 * k, 1.9 - 0.2 * k, 8.6 - 0.6 * k], [0, 1.25, 0], 32, 0.01), P: P(t, { spin: -0.5 + 0.08 * lt }), V: blobs(t, { n: 0 }), id: 1 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'SAME TRICK', W / 2, 260, 90, { ls: '6px' });
    title(ctx, t, T('air in our sky') - 0.1, sc.T.end + 0.2, 'WIND & WEATHER', W / 2, 1290, 58, { col: '#9fdcff', ls: '4px' });
    title(ctx, t, T('hot rock') - 0.1, sc.T.end + 0.2, 'MOVING ROCK', W / 2, 375, 64, { col: RLKIT.accent, ls: '4px' });
  },
  review: (sc) => [sc.T.at + 0.8, sc.T.end - 0.2],
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('blob', sc.T.at + 0.3); S('stamp', T('weather system') + 0.05); S('hum', sc.T.at + 1.5); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { cam: cam([Math.sin(0.3 + 0.35 * k) * (5.4 + 1.2 * k), 1.7 + 0.25 * k, Math.cos(0.3 + 0.35 * k) * (5.4 + 1.2 * k)], [0, 1.35, 0], 32, 0.03), P: P(t + 30, { glow: 1.05 }), V: blobs(t * 1.3 + 30, { n: 6 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, 'A TINY', W / 2, 250, 74, { ls: '8px' });
    title(ctx, t, T('weather system') - 0.1, DURATION + 1, 'WEATHER SYSTEM', W / 2, 360, 84, { ls: '6px', col: RLKIT.accent });
  },
};
