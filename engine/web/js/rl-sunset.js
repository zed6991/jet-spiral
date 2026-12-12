// Real kit: "Why Is the Sky Blue but Sunsets Orange?" (shorts/sunset-orange). Three sets, all physically based:
//   uScene 0  the classic demo: a glass tank of water (real.js dielectric, IOR 1.33) with a dash of milk, a torch beam
//             through it. interior() single-scatters the beam with lambda^-4 weights (blue scatters ~6x red), so the beam
//             glows blue from the side and the spot on the white card at the far end turns orange as the milk goes in.
//   uScene 1  a meadow under a real Rayleigh + Mie sky: env() integrates single scattering through a 6360/6420 km
//             atmosphere for the sun direction (uV[0]), so noon is blue and a low sun paints the horizon orange.
//   uScene 2  Earth from space with an exaggerated atmosphere shell (HAS_VOLUME, same scattering) and a low sun.
'use strict';
RLKIT.accent = '#ffb347';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.45, vig: 0.32, grain: 0.016, sat: 1.14 };

RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 180
#define MAXB 8
#define HAS_INTERIOR
#define HAS_VOLUME
// uV[0]: sun direction (xyz), sun strength       uV[1]: tank milk density, beam on, card on, beam radius
// uV[2]: earth (x, y, z, radius)                 uV[3]: atmosphere (thickness, density, -, -)
// uP: 0 time, 1 room light, 2 sky exposure
const int NLIGHT = 2;
const vec3 BR = vec3(5.8e-6, 13.5e-6, 33.1e-6);   // Rayleigh scattering (1/m)
const float BM = 21e-6;
const vec3 SIGMA = vec3(0.175, 0.41, 1.0)*1.39;   // tank: lambda^-4 weights, scaled so milk 1 kills blue over the tank
vec3 sunCol(vec3 s){
  // light reaching the ground after the trip through the air (optical depth grows as the sun gets low)
  float mu = max(s.y, 0.0) + 0.02;
  float air = 1.0/(mu + 0.15*pow(93.885 - acos(clamp(mu, -1.0, 1.0))*57.3, -1.253));
  return exp(-(BR*8000.0 + BM*1200.0*1.1)*air);
}
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 60.0;
  if (uScene == 0){
    if (i == 0){ L = normalize(vec3(-0.4, 0.9, 0.5)); col = vec3(1.7, 1.72, 1.85)*uP[1]; soft = 6.0; }
    else { L = normalize(vec3(0.7, 0.4, 0.8)); col = vec3(0.6, 0.65, 0.8)*uP[1]; soft = 6.0; }
    return;
  }
  vec3 s = normalize(uV[0].xyz);
  if (i == 0){ L = s; col = sunCol(s)*uV[0].w*3.2; soft = 40.0; }
  else { L = vec3(0.0, 1.0, 0.0); col = vec3(0.0); soft = 4.0; }
}
// ---------- sky: single scattering, observer 2 m above the ground
vec2 rsi(vec3 ro, vec3 rd, float r){ float b = dot(ro, rd), c = dot(ro, ro) - r*r, h = b*b - c; if (h < 0.0) return vec2(1e9, -1e9); h = sqrt(h); return vec2(-b - h, -b + h); }
vec3 sky(vec3 d, vec3 s){
  const float R = 6360e3, RA = 6420e3;
  vec3 ro = vec3(0.0, R + 2.0, 0.0);
  vec2 hit = rsi(ro, d, RA); float tmax = hit.y; vec2 g = rsi(ro, d, R); if (g.x > 0.0) tmax = g.x;
  float mu = dot(d, s), pr = 3.0/(16.0*PI)*(1.0 + mu*mu), gg = 0.76;
  float pm = 3.0/(8.0*PI)*((1.0 - gg*gg)*(1.0 + mu*mu))/((2.0 + gg*gg)*pow(1.0 + gg*gg - 2.0*gg*mu, 1.5));
  float ds = tmax/12.0, odR = 0.0, odM = 0.0; vec3 sR = vec3(0.0), sM = vec3(0.0);
  for (int i = 0; i < 12; i++){
    vec3 p = ro + d*(ds*(float(i) + 0.5)); float h = length(p) - R;
    float hr = exp(-h/8000.0)*ds, hm = exp(-h/1200.0)*ds; odR += hr; odM += hm;
    float tl = rsi(p, s, RA).y, dl = tl/4.0, lR = 0.0, lM = 0.0; bool ok = true;
    for (int j = 0; j < 4; j++){ vec3 q = p + s*(dl*(float(j) + 0.5)); float hq = length(q) - R; if (hq < 0.0){ ok = false; break; } lR += exp(-hq/8000.0)*dl; lM += exp(-hq/1200.0)*dl; }
    if (ok){ vec3 tau = BR*(odR + lR) + BM*1.1*(odM + lM); vec3 a = exp(-tau); sR += a*hr; sM += a*hm; }
  }
  vec3 c = 22.0*(sR*BR*pr + sM*BM*pm);
  c += sunCol(s)*smoothstep(0.9995, 0.99975, mu)*40.0;     // the sun disc
  return c;
}
vec3 ambient(vec3 n){
  if (uScene == 0) return vec3(0.012, 0.012, 0.016)*(0.6 + 0.4*n.y)*uP[1];
  if (uScene == 1){ vec3 s = normalize(uV[0].xyz); return (sky(normalize(vec3(0.0, 1.0, 0.0) + n*0.6), s)*0.35)*uV[0].w; }
  return vec3(0.002);
}
vec3 env(vec3 d){
  if (uScene == 1) return sky(d, normalize(uV[0].xyz))*uV[0].w*uP[2];
  if (uScene == 2){
    vec3 c = vec3(0.001, 0.0015, 0.003);
    vec3 q = d*190.0; float st = h3(ivec3(floor(q)));
    c += vec3(0.8)*step(0.997, st)*smoothstep(0.5, 0.15, length(fract(q) - 0.5));
    vec3 s = normalize(uV[0].xyz);
    c += vec3(9.0, 8.5, 7.5)*smoothstep(0.9993, 0.9997, dot(d, s)) + vec3(0.6, 0.5, 0.35)*pow(max(dot(d, s), 0.0), 300.0);
    return c;
  }
  vec3 c = mix(vec3(0.006, 0.006, 0.008), vec3(0.025, 0.026, 0.032), smoothstep(-0.2, 0.7, d.y));
  if (BOUNCE == 1 || THRU > 0) c += vec3(1.8, 1.85, 2.0)*smoothstep(0.75, 0.85, d.y)*smoothstep(0.45, 0.35, abs(d.x + 0.2));
  return c;
}
// ---------- tank set
const vec3 TC = vec3(0.0, 0.5, 0.0), TH = vec3(0.9, 0.42, 0.34);
const float BY = 0.5;
float torch(vec3 p){
  vec3 q = p - vec3(-1.42, BY, 0.0);
  float body = sdRCyl(q.yxz + vec3(0.0, 0.2, 0.0), 0.075, 0.24, 0.02);
  float head = sdRCyl(q.yxz - vec3(0.0, 0.08, 0.0), 0.1, 0.09, 0.02);
  return min(body, head);
}
float card(vec3 p){ return sdBox(p - vec3(1.62, 0.62, 0.0), vec3(0.015, 0.55, 0.6)); }
// ---------- meadow
float hills(vec3 p){
  float h = 0.35*sin(p.x*0.11 + 1.0)*sin(p.z*0.09) + 0.6*sin(p.x*0.045 - 0.5)*cos(p.z*0.05 + 1.0) + 0.08*fbm3(vec3(p.xz*0.4, 0.0), 3);
  float far = smoothstep(30.0, 140.0, length(p.xz));
  h += far*(2.5 + 3.0*fbm3(vec3(p.xz*0.02, 3.0), 3));
  return (p.y - h)*0.6;
}
float tree(vec3 p){
  vec3 q = p - vec3(6.0, 0.0, -14.0);
  float trunk = sdCyl(q - vec3(0.0, 1.4, 0.0), 0.16, 1.4);
  float crown = length((q - vec3(0.0, 3.4, 0.0))*vec3(1.0, 1.25, 1.0)) - 1.7 + 0.25*fbm3(q*2.0, 3);
  return min(trunk, crown*0.7);
}
vec2 map(vec3 p){
  if (uScene == 1){
    vec2 r = vec2(hills(p), 1.0);
    float t = tree(p); if (t < r.x) r = vec2(t, 2.0);
    return r;
  }
  if (uScene == 2){
    vec4 E = uV[2]; return vec2(length(p - E.xyz) - E.w, 30.0);
  }
  vec2 r = vec2(p.y, 1.0);
  float tank = sdBox(p - TC, TH - 0.01) - 0.01;
  if (!SHADOWING && tank < r.x) r = vec2(tank, 10.0);
  // dark steel rims on the tank edges
  vec3 q = abs(p - TC) - TH;
  float rim = min(min(length(vec3(q.xy, max(q.z, 0.0))), length(vec3(q.yz, max(q.x, 0.0)))), length(vec3(q.xz, max(q.y, 0.0)))) - 0.012;
  if (rim < r.x) r = vec2(rim, 11.0);
  float tc = torch(p); if (tc < r.x) r = vec2(tc, 12.0);
  if (uV[1].z > 0.5){ float cd = card(p); if (cd < r.x) r = vec2(cd, 13.0); }
  float wall = 2.2 + p.z; if (wall < r.x) r = vec2(wall, 14.0);
  return r;
}
vec4 interior(vec3 ro, vec3 rd, float tmax, float jit){
  if (uScene != 0) return vec4(0.0, 0.0, 0.0, 1.0);
  float dens = uV[1].x, on = uV[1].y, rb = uV[1].w;
  vec3 col = vec3(0.0); vec3 tr = vec3(1.0);
  const int N = 28; float dt = tmax/float(N);
  for (int i = 0; i < N; i++){
    vec3 p = ro + rd*(dt*(float(i) + jit));
    float r = length(vec2(p.y - BY, p.z));
    float b = exp(-r*r/(rb*rb))*on;
    vec3 I = exp(-SIGMA*dens*(p.x + TH.x));           // beam already dimmed on its way in from the left wall
    col += tr*(b*I*SIGMA*dens*3.2 + SIGMA*dens*0.02)*dt*(1.0 + 0.2*on);
    col += tr*vec3(0.006)*dt*b*(1.0 - dens);           // a clear-water beam is barely visible
    tr *= exp(-SIGMA*dens*0.12*dt);
  }
  return vec4(col, (tr.r + tr.g + tr.b)/3.0);
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uScene == 0){
    // faint dust in the air shows the beam before (white) and after (filtered) the tank
    float on = uV[1].y, rb = uV[1].w; if (on <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
    vec3 col = vec3(0.0); const int N = 20;
    float t0 = 0.0, t1 = min(tmax, 8.0), dt = (t1 - t0)/float(N);
    for (int i = 0; i < N; i++){
      vec3 p = ro + rd*(t0 + dt*(float(i) + jit));
      if (p.x < -1.3 || p.x > 1.62 || abs(p.x) < TH.x) continue;
      float r = length(vec2(p.y - BY, p.z));
      vec3 I = p.x < 0.0 ? vec3(1.0) : exp(-SIGMA*uV[1].x*2.0*TH.x);
      col += I*exp(-r*r/(rb*rb))*0.22*dt*on;
    }
    return vec4(col, 1.0);
  }
  if (uScene == 2){
    vec4 E = uV[2]; float Ra = E.w*(1.0 + uV[3].x);
    vec3 o = ro - E.xyz; vec2 h = rsi(o, rd, Ra); if (h.y < 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
    float ta = max(h.x, 0.0), tb = min(h.y, tmax); if (tb <= ta) return vec4(0.0, 0.0, 0.0, 1.0);
    vec3 s = normalize(uV[0].xyz); float H = E.w*uV[3].x*0.28, kd = uV[3].y;
    vec3 sig = vec3(0.12, 0.3, 0.75)*kd/H;
    vec3 col = vec3(0.0), tr = vec3(1.0); const int N = 16; float dt = (tb - ta)/float(N);
    for (int i = 0; i < N; i++){
      vec3 p = o + rd*(ta + dt*(float(i) + jit)); float alt = length(p) - E.w; float rho = exp(-max(alt, 0.0)/H);
      vec2 ls = rsi(p, s, E.w); bool lit = !(ls.x > 0.0);
      float od = 0.0; float tl = rsi(p, s, Ra).y;
      for (int j = 0; j < 3; j++){ vec3 q = p + s*(tl*(float(j) + 0.5)/3.0); od += exp(-max(length(q) - E.w, 0.0)/H)*tl/3.0; }
      vec3 sunL = lit ? exp(-sig*od)*2.2 : vec3(0.0);
      col += tr*sunL*sig*rho*dt;
      tr *= exp(-sig*rho*dt);
    }
    return vec4(col, (tr.r + tr.g + tr.b)/3.0);
  }
  return vec4(0.0, 0.0, 0.0, 1.0);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (uScene == 1){
    if (id < 1.5){
      float g = fbm3(p*vec3(3.0, 3.0, 3.0), 4);
      m.alb = mix(vec3(0.05, 0.09, 0.025), vec3(0.11, 0.13, 0.04), g); m.rough = 0.9; m.spec = 0.3;
    } else { m.alb = vec3(0.03, 0.05, 0.02); m.rough = 0.9; }
    return m;
  }
  if (uScene == 2){
    vec3 q = p - uV[2].xyz; q.xz = rot(uP[0]*0.02)*q.xz;
    float land = smoothstep(0.5, 0.55, fbm3(q*1.4 + 2.0, 5));
    m.alb = mix(vec3(0.015, 0.04, 0.1), mix(vec3(0.1, 0.17, 0.06), vec3(0.4, 0.33, 0.2), fbm3(q*3.0, 3)), land);
    float cl = smoothstep(0.5, 0.75, fbm3(q*2.0, 5)); m.alb = mix(m.alb, vec3(0.85), cl*0.8);
    m.rough = mix(0.2, 0.85, max(land, cl));
    // night side city lights
    vec3 s = normalize(uV[0].xyz); float night = smoothstep(0.05, -0.15, dot(normalize(q), s));
    m.emit = vec3(1.0, 0.7, 0.35)*land*step(0.8, fbm3(q*12.0, 3))*night*0.4;
    return m;
  }
  if (id < 1.5){
    float g = fbm3(p*vec3(1.0, 1.0, 2.5), 4);
    m.alb = vec3(0.12, 0.115, 0.11)*(0.8 + 0.3*g); m.rough = 0.35; m.spec = 0.7;
    // light pooling under the tank + the spot spilling on the table
    m.emit = vec3(0.02, 0.03, 0.05)*uV[1].x*uV[1].y*smoothstep(0.6, 0.0, sdBox(vec3(p.x, 0.0, p.z), vec3(TH.x, 1.0, TH.z)));
  } else if (id < 10.5){
    m.ior = 1.33; m.alb = vec3(1.0); m.absorb = vec3(0.04, 0.012, 0.008);
  } else if (id < 11.5){
    m.alb = vec3(0.08); m.metal = 0.3; m.rough = 0.3;
  } else if (id < 12.5){
    m.alb = vec3(0.06, 0.06, 0.07); m.rough = 0.35; m.metal = 0.2;
    if (p.x > -1.24 && length(vec2(p.y - BY, p.z)) < 0.085) m.emit = vec3(8.0, 7.8, 7.2)*uV[1].y;   // the lens
  } else if (id > 13.5){
    m.alb = vec3(0.16, 0.17, 0.19)*(0.85 + 0.3*fbm3(p*2.0, 3)); m.rough = 0.9; m.spec = 0.2;   // dark studio backdrop
  } else {
    m.alb = vec3(0.75); m.rough = 0.8;
    float r = length(vec2(p.y - BY, p.z)), rb = uV[1].w*1.7;
    vec3 I = exp(-SIGMA*uV[1].x*2.0*TH.x);
    m.emit = I*exp(-r*r/(rb*rb))*2.6*uV[1].y;
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0.012, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const sunDir = (elevDeg, az = 0) => { const e = (elevDeg * Math.PI) / 180; return [Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)]; };
// o: {sun:[x,y,z], sunK, milk, beam, card, rb, earth:[x,y,z,r], atm, dens, room, skyExpo}
function V(o = {}) {
  const s = o.sun ?? sunDir(40);
  return [[s[0], s[1], s[2], o.sunK ?? 1], [o.milk ?? 0, o.beam ?? 1, o.card ?? 1, o.rb ?? 0.07], o.earth ?? [0, 0, 0, 1], [o.atm ?? 0.12, o.dens ?? 0.6, 0, 0]];
}
const P = (t, o = {}) => [t, o.room ?? 1, o.skyExpo ?? 1];
const RAINBOW = ['#ff3b3b', '#ff9a2e', '#ffe83a', '#5cff6a', '#38c8ff', '#4a6bff', '#b04bff'];

// photons bouncing off molecules (2D): blue ones zig-zag away, red ones pass straight
function photons(ctx, t, t0, x0, y0, x1, a) {
  if (a <= 0 || t < t0) return;
  ctx.save(); ctx.globalAlpha = a;
  for (let i = 0; i < 6; i++) {
    const ph = ((t - t0) * 0.45 + i / 6) % 1, y = y0 + (i - 2.5) * 46;
    const red = i % 2 === 0, x = lerp(x0, x1, ph);
    if (red) glowLine(ctx, [[x0, y], [x, y]], 1, 4, '#ff6a3c', { alpha: 0.8 });
    else {
      const kx = lerp(x0, x1, Math.min(ph, 0.35)), pts = [[x0, y], [kx, y]];
      if (ph > 0.35) { const u = (ph - 0.35) / 0.65, ang = (i * 1.7) % TAU; pts.push([kx + Math.cos(ang) * 260 * u, y + Math.sin(ang) * 260 * u]); }
      glowLine(ctx, pts, 1, 4, '#5fb8ff', { alpha: 0.9, head: true });
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
// meadow camera: low, looking up at the sky
const MEAD = (pitch, yaw = 0, fov = 50) => { const c = Math.cos(pitch); return cam([0, 1.7, 0], [Math.sin(yaw) * c * 10, 1.7 + Math.sin(pitch) * 10, -Math.cos(yaw) * c * 10], fov, 0); };
RLKIT.scenes.hook = {
  sfx(sc, S) { S('wind', 0.2); S('riser', T('sunsets are') - 0.6); S('stamp', T('orange') + 0.05); S('birds', 1.2); },
  gl(sc, t, lt) {
    const k = E(t, 0.3, sc.T.end + 0.2);
    return { cam: MEAD(1.1 - 1.0 * k, 0.05 * Math.sin(lt * 0.5)), P: P(t, { skyExpo: 1.9 }), V: V({ sun: sunDir(7, 0.08), sunK: 1 }), id: 1 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, 0.25, sc.T.end + 0.3, 'BLUE SKY', W / 2, 330, 96, { ls: '8px', col: '#9fd3ff' });
    title(ctx, t, T('sunsets are') - 0.1, sc.T.end + 0.3, 'ORANGE SUNSET', W / 2, 1210, 82, { ls: '6px', col: RLKIT.accent });
  },
  review: (sc) => [0.8, sc.T.end - 0.3],
};
const TANK = (k, push = 0) => cam([-4.2 + 0.6 * k, 2.4 - 0.2 * k, 9.4 - 0.6 * k], [0.15, 0.55, 0], 38, 0.018);
RLKIT.scenes.white = {
  sfx(sc, S) { S('beam', sc.T.at + 0.15); S('ding', T('every color') + 0.1); S('tick', T('mixed together')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { cam: TANK(k), P: P(t), V: V({ milk: 0, beam: E(t, sc.T.at, sc.T.at + 0.4) }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'SUNLIGHT', W / 2, 270, 96, { ls: '8px' });
    title(ctx, t, T('every color') - 0.1, sc.T.end + 0.2, '= every colour mixed', W / 2, 385, 58, { col: RLKIT.accent });
    const t0 = T('every color'), k = ease.out(clamp(inv(t0, t0 + 0.7, t))), a = fade(t, t0, sc.T.end + 0.2);
    if (k > 0) {
      RAINBOW.forEach((col, i) => {
        const y = 1300 + (i - 3) * 16;
        glowLine(ctx, [[110, y], [lerp(110, W / 2 - 40, k), lerp(y, 1300, k)]], 1, 5, col, { alpha: a });
      });
      glowLine(ctx, [[W / 2 - 40, 1300], [W / 2 - 40 + 330 * clamp(k * 1.5 - 0.5), 1300]], 1, 9, '#ffffff', { alpha: a, head: true });
    }
  },
};
RLKIT.scenes.scatter = {
  sfx(sc, S) { S('blip', sc.T.at + 0.2); S('ping', T('bounce blue') + 0.05); S('ping', T('much more') + 0.1); S('ping', T('scattered across') + 0.1); },
  gl(sc, t, lt) {
    const milk = E(t, sc.T.at + 0.2, T('bounce blue') + 0.6), k = ease.inOut(clamp(lt / 7));
    return { cam: cam([-3.0 + 0.4 * k, 1.9 - 0.2 * k, 7.4 - 0.6 * k], [-0.35, 0.55, 0], 36, 0.02), P: P(t, { room: 0.7 }), V: V({ milk, beam: 1 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'AIR BOUNCES', W / 2, 270, 86, { ls: '6px' });
    title(ctx, t, T('bounce blue') - 0.1, sc.T.end + 0.2, 'BLUE', W / 2, 390, 120, { ls: '12px', col: '#6cc0ff' });
    photons(ctx, t, T('bounce blue'), 120, 1330, W - 120, fade(t, T('bounce blue'), sc.T.end + 0.2));
    callout(ctx, t, sc.T.at + 0.4, T('bounce blue') + 0.5, 'a drop of milk = tiny particles', W / 2, 1180, null, null, { size: 34 });
  },
  review: (sc) => [sc.T.at + 0.5, T('bounce blue') + 0.4, sc.T.end - 0.2],
};
RLKIT.scenes.sky = {
  sfx(sc, S) { S('wind', sc.T.at + 0.1); ['every direction', 'direction'].forEach((w, i) => S('ping', T(w) + 0.05 + i * 0.1)); S('birds', sc.T.at + 0.8); S('blip', T('comes at you')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { cam: MEAD(0.15 + 1.25 * k, 0.4 - 0.3 * k, 62), P: P(t), V: V({ sun: sunDir(55, 2.4), sunK: 1 }), id: 1 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, sc.T.end + 0.2, 'LOOK UP', W / 2, 280, 100, { ls: '10px' });
    const t0 = T('every direction') - 0.2, a = fade(t, t0, sc.T.end + 0.2);
    if (t > t0) for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * TAU + 0.2, k = ease.out(clamp(inv(t0 + i * 0.04, t0 + 0.6 + i * 0.04, t)));
      const cx = W / 2, cy = H * 0.52, r0 = 520, r1 = 110;
      glowLine(ctx, [[cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0], [cx + Math.cos(ang) * lerp(r0, r1, k), cy + Math.sin(ang) * lerp(r0, r1, k)]], 1, 5, '#8fd0ff', { head: true, alpha: a });
    }
    title(ctx, t, t0, sc.T.end + 0.2, 'blue from everywhere', W / 2, 400, 58, { col: '#bfe4ff' });
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.end - 0.3],
};
// earth from space, sun low on the left; 2D rays: noon (short) vs sunset (long, grazing)
const EARTH = [0, -2.6, 0, 3.0];
RLKIT.scenes.low = {
  sfx(sc, S) { S('whooshDown', sc.T.at + 0.1); S('wind', T('sits low')); S('beam', T('way more air') - 0.3); S('stamp', T('way more air') + 0.3); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 6));
    return { cam: cam([0.2, 1.6 - 0.2 * k, 13.5 - 1.0 * k], [0, -0.6, 0], 34, 0), P: P(t), V: V({ sun: [-1, 0.06, 0.12], earth: EARTH, atm: 0.13, dens: 0.22 }), id: 2 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'SUN LOW', W / 2, 270, 96, { ls: '8px', col: RLKIT.accent });
    // viewer on top of the planet
    const top = [EARTH[0], EARTH[1] + EARTH[3], 0], A = EARTH[3] * 1.13;
    const v = project(top);
    const a = fade(t, sc.T.at + 0.3, sc.T.end + 0.2);
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(v[0], v[1] - 6, 10, 0, TAU); ctx.fill(); ctx.restore();
    // noon: straight down through a thin layer
    const n0 = project([top[0], EARTH[1] + A, 0]);
    glowLine(ctx, [[n0[0], n0[1] - 220], [v[0], v[1] - 14]], ease.out(clamp(inv(sc.T.at + 0.4, sc.T.at + 1.0, t))), 6, '#ffffff', { head: true, alpha: a * 0.9 });
    callout(ctx, t, sc.T.at + 0.7, sc.T.end + 0.2, 'noon: short trip', n0[0] + 170, n0[1] - 160, null, null, { size: 32 });
    // sunset: grazing in from the left through a long slice of air
    const t2 = T('way more air') - 0.4, k2 = ease.out(clamp(inv(t2, t2 + 0.9, t)));
    const xin = -Math.sqrt(A * A - EARTH[3] * EARTH[3]);
    const s0 = project([xin - 1.2, top[1] + 0.02, 0]), s1 = project([xin, top[1] + 0.02, 0]);
    if (k2 > 0) {
      glowLine(ctx, [[s0[0], s0[1]], [s1[0], s1[1]]], 1, 6, '#ffffff', { alpha: a });
      const pts = []; for (let i = 0; i <= 12; i++) pts.push(project([lerp(xin, top[0], i / 12), top[1] + 0.02, 0]).slice(0, 2));
      glowLine(ctx, pts, k2, 7, k2 > 0.7 ? '#ff7a2e' : '#ffd29a', { head: true, alpha: a });
    }
    title(ctx, t, t2 + 0.5, sc.T.end + 0.2, 'way more air', W / 2, 385, 62);
  },
  review: (sc) => [sc.T.at + 1.0, sc.T.end - 0.2],
};
RLKIT.scenes.long = {
  sfx(sc, S) { S('beam', sc.T.at + 0.2); S('ping', T('bounced away') - 0.1); S('ding', T('oranges') + 0.05); S('stamp', T('make it through') + 0.1); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 7));
    return { cam: cam([-3.4 + 0.8 * k, 1.8, 7.6 - 0.8 * k], [0.7 + 0.4 * k, 0.55, 0], 36, 0.02), P: P(t, { room: 0.6 }), V: V({ milk: 1, beam: 1 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, 'BLUE: BOUNCED AWAY', W / 2, 270, 70, { ls: '4px', col: '#7cc4ff' });
    title(ctx, t, T('oranges') - 0.1, sc.T.end + 0.2, 'ORANGE GETS THROUGH', W / 2, 380, 66, { ls: '4px', col: RLKIT.accent });
    const sp = project([1.6, 0.5, 0]);
    callout(ctx, t, T('make it through') - 0.2, sc.T.end + 0.2, 'sunset', sp[0] - 150, sp[1] + 260, sp[0] - 20, sp[1] + 10, { size: 40, below: true, col: RLKIT.accent });
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.end - 0.3],
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('birds', sc.T.at + 0.3); S('stamp', T('longer trip') + 0.05); S('wind', sc.T.at + 1.5); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 6)), el = 4 - 3.2 * clamp(lt / 7);
    return { cam: MEAD(0.42 - 0.3 * k, 0.12 - 0.1 * k, 50), P: P(t, { skyExpo: 1.6 }), V: V({ sun: sunDir(el, 0.12), sunK: 1 }), id: 1 };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.15, DURATION + 1, 'SAME SUN. SAME AIR.', W / 2, 270, 72, { ls: '4px' });
    title(ctx, t, T('longer trip') - 0.1, DURATION + 1, 'just a longer trip', W / 2, 385, 64, { col: RLKIT.accent });
  },
};
