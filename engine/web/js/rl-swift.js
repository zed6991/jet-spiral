// Real kit: "Why NASA's Telescope Fell Out of the Sky" (shorts/swift-fall). A Swift-like observatory (gold MLI foil bus,
// white X-ray telescope tube, big coded-mask hood, two solar wings) above a procedural Earth with an atmosphere volume,
// stars, sparse air molecules streaming past (drag), and an emissive plasma bow shock + wake for re-entry (HAS_VOLUME).
// The craft travels toward -x, so the air flows toward +x in its frame.
'use strict';
RLKIT.accent = '#ffb04a';
RLKIT.spp = 12;
RLKIT.expo = 1.0;
RLKIT.look = { bloom: 0.6, vig: 0.3, grain: 0.016, sat: 1.06 };

RLKIT.glsl = `
#define MAXT 220.0
#define STEPS 220
#define HAS_VOLUME
// uV[0] sat position (xyz) + yaw; uV[1] (pitch, roll, scale, -); uV[2] left wing offset (xyz, spin); uV[3] right wing offset
// uV[4] earth centre (xyz) + radius
// uP: 0 time, 1 molecules (0..1), 2 flow speed, 3 plasma (0..1), 4 heat glow on body, 5 compression (molecules pile up), 6 sun boost
const int NLIGHT = 2;
vec3 SUN(){ return normalize(vec3(0.55, 0.42, 0.55)); }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 200.0;
  if (i == 0){ L = SUN(); col = vec3(3.6, 3.4, 3.1)*(1.0 + uP[6]); soft = 20.0; }
  else { vec3 d = uV[0].xyz + vec3(-1.2, 0.0, 0.0) - p; dist = length(d); L = d/max(dist, 1e-3); col = vec3(3.0, 1.6, 0.6)*uP[3]*6.0/(dist*dist + 0.6); soft = 4.0; }
}
vec3 ambient(vec3 n){ return vec3(0.012, 0.018, 0.03)*(0.5 + 0.5*n.y) + vec3(0.05, 0.08, 0.13)*max(-n.y, 0.0) + vec3(0.025, 0.035, 0.05); }
vec3 env(vec3 d){
  vec3 c = vec3(0.0005, 0.0007, 0.0012);
  vec3 q = d*260.0; ivec3 ci = ivec3(floor(q)); vec3 f = fract(q) - 0.5;
  float s = h3(ci); if (s > 0.985){ float b = pow(h3(ci + 7), 6.0)*4.0 + 0.2; c += mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.85, 0.7), h3(ci + 3))*b*smoothstep(0.32, 0.0, length(f)); }
  c += vec3(0.02, 0.018, 0.03)*smoothstep(0.8, 0.0, abs(d.y + 0.2 - 0.4*d.x))*fbm3(d*4.0, 3);   // faint milky way band
  c += vec3(6.0, 5.6, 5.0)*smoothstep(0.9993, 0.9997, dot(d, SUN()));                             // the sun disc (reflections)
  return c;
}
float sdCapsX(vec3 p, float h, float r){ p.x -= clamp(p.x, -h, h); return length(p) - r; }
mat3 satRot(){
  float y = uV[0].w, pt = uV[1].x, rl = uV[1].y;
  mat3 Y = mat3(cos(y), 0.0, -sin(y), 0.0, 1.0, 0.0, sin(y), 0.0, cos(y));
  mat3 P = mat3(cos(pt), sin(pt), 0.0, -sin(pt), cos(pt), 0.0, 0.0, 0.0, 1.0);
  mat3 R = mat3(1.0, 0.0, 0.0, 0.0, cos(rl), sin(rl), 0.0, -sin(rl), cos(rl));
  return Y*P*R;
}
vec2 satellite(vec3 p){
  float sc = uV[1].z; if (sc <= 0.0) return vec2(1e5, 0.0);
  vec3 q = transpose(satRot())*(p - uV[0].xyz)/sc;
  if (length(q) > 2.2) return vec2((length(q) - 2.0)*sc, 0.0);
  // bus with crinkled foil
  float bus = sdBox(q - vec3(0.0, 0.0, 0.0), vec3(0.28, 0.32, 0.3)) - 0.02;
  if (abs(bus) < 0.02) bus += 0.0016*(noise3(q*55.0) - 0.5);
  vec2 r = vec2(bus, 2.0);
  // X-ray telescope tube on top + sunshade
  float tube = sdCyl(q - vec3(0.12, 0.62, 0.05), 0.11, 0.32);
  float shade = sdCyl(q - vec3(0.12, 0.98, 0.05), 0.13, 0.05);
  r = opU(r, vec2(min(tube, shade), 3.0));
  // coded-mask hood (BAT): a big flared box on the other side
  vec3 hq = q - vec3(-0.12, 0.55, -0.02);
  float w = 0.26 + 0.18*clamp((hq.y + 0.2)/0.45, 0.0, 1.0);
  float hood = max(sdBox(hq, vec3(w, 0.22, w*0.9)), -sdBox(hq - vec3(0.0, 0.05, 0.0), vec3(w - 0.02, 0.22, w*0.9 - 0.02)));
  hood = min(hood, sdBox(hq - vec3(0.0, 0.215, 0.0), vec3(w, 0.008, w*0.9)));
  r = opU(r, vec2(hood*0.9, 7.0));
  // solar wings (can break away)
  for (int s = 0; s < 2; s++){
    float sg = s == 0 ? -1.0 : 1.0; vec4 off = uV[2 + s];
    vec3 wq = q - vec3(0.0, 0.0, sg*0.95) - off.xyz;
    wq.yz = rot(off.w)*wq.yz; wq.xy = rot(off.w*0.6)*wq.xy;
    float panel = sdBox(wq - vec3(0.0, 0.0, sg*0.05), vec3(0.42, 0.012, 0.58));
    float boom = sdCyl(vec3(wq.x, wq.z + sg*0.6, wq.y), 0.015, 0.08);
    r = opU(r, vec2(panel, 4.0)); r = opU(r, vec2(boom, 5.0));
  }
  r.x *= sc; return r;
}
float moleculeField(vec3 p, out float glow){
  glow = 0.0; if (uP[1] <= 0.0) return 1e5;
  vec3 s = p - uV[0].xyz;
  if (abs(s.y) > 1.6 || abs(s.z) > 2.2 || abs(s.x) > 3.4) return max(max(abs(s.y) - 1.6, abs(s.z) - 2.2), abs(s.x) - 3.4) + 0.05;
  vec3 q = s - vec3(uP[0]*uP[2], 0.0, 0.0);
  // pile-up: squeeze x toward the front of the craft
  float cell = 0.42; vec3 id = floor(q/cell); vec3 f = q - (id + 0.5)*cell;
  ivec3 ii = ivec3(id);
  float pres = step(h3(ii), uP[1]*0.22);
  vec3 jj = (vec3(h3(ii + 11), h3(ii + 23), h3(ii + 37)) - 0.5)*cell*0.55;
  float d = length(f - jj) - 0.024;
  float fadeOut = smoothstep(3.4, 2.6, abs(s.x));
  glow = pres*fadeOut;
  return pres > 0.5 ? d : cell*0.45;
}
vec2 map(vec3 p){
  vec4 E = uV[4];
  vec2 r = vec2(length(p - E.xyz) - E.w, 1.0);
  r = opU(r, satellite(p));
  if (!SHADOWING){ float g; float m = moleculeField(p, g); r = opU(r, vec2(m, 6.0)); }
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  vec3 fwd = vec3(-1.0, 0.0, 0.0);
  float hot = uP[4]*smoothstep(-0.1, 0.8, dot(n, fwd));
  if (id < 1.5){
    vec3 q = normalize(p - uV[4].xyz);
    float land = smoothstep(0.52, 0.56, fbm3(q*5.0 + vec3(1.3, 0.2, 7.0), 6));
    float cl = smoothstep(0.52, 0.78, fbm3(q*vec3(16.0, 16.0, 24.0) + vec3(uP[0]*0.004, 0.0, 0.0), 6));
    vec3 ocean = vec3(0.01, 0.035, 0.08), ground = mix(vec3(0.07, 0.11, 0.04), vec3(0.2, 0.16, 0.09), fbm3(q*12.0, 3));
    m.alb = mix(ocean, ground, land); m.rough = mix(0.18, 0.8, land); m.spec = mix(0.9, 0.2, land);
    m.alb = mix(m.alb, vec3(0.85), cl); m.rough = mix(m.rough, 0.9, cl); m.spec *= 1.0 - cl;
  } else if (id < 2.5){
    float cr = noise3(p*120.0);
    m.alb = mix(vec3(1.0, 0.72, 0.3), vec3(0.85, 0.55, 0.2), cr); m.metal = 0.85; m.rough = 0.18 + 0.2*cr; m.spec = 1.0;
  } else if (id < 3.5){ m.alb = vec3(0.86, 0.87, 0.88); m.rough = 0.4; }
  else if (id < 4.5){
    vec3 q = p*vec3(28.0, 28.0, 28.0); vec2 g = abs(fract(q.xz) - 0.5);
    float grid = smoothstep(0.455, 0.485, max(g.x, g.y));
    m.alb = mix(vec3(0.02, 0.03, 0.09), vec3(0.6, 0.6, 0.62), grid); m.rough = mix(0.12, 0.4, grid); m.spec = 1.0;
    if (n.y < -0.5){ m.alb = vec3(0.7); m.rough = 0.6; }
  } else if (id < 5.5){ m.alb = vec3(0.5); m.metal = 0.5; m.rough = 0.35; }
  else if (id < 6.5){ m.alb = vec3(0.0); m.emit = mix(vec3(0.6, 1.0, 1.6), vec3(3.0, 1.8, 0.8), uP[3])*1.5; }
  else { vec2 g = abs(fract(p.xz*40.0) - 0.5); m.alb = vec3(0.16, 0.165, 0.17)*(1.0 - 0.35*smoothstep(0.42, 0.48, max(g.x, g.y))); m.rough = 0.55; m.spec = 0.6; }
  m.emit += vec3(3.0, 1.1, 0.3)*hot*(0.6 + 0.4*noise3(p*20.0 + uP[0]*3.0));
  return m;
}
float plasmaD(vec3 s){
  float sc = max(uV[1].z, 0.01); s /= sc;
  float r2 = dot(s.yz, s.yz);
  float shock = -0.62 + 0.75*r2;                   // bow shock surface hugging the nose, opening backwards
  float front = smoothstep(0.1, 0.0, abs(s.x - shock))*smoothstep(1.3, 0.3, sqrt(r2))*(1.0 + 1.5*smoothstep(0.5, 0.0, sqrt(r2)));
  float body = smoothstep(0.0, -0.4, s.x - shock)*0.0;
  float wake = smoothstep(-0.4, 0.5, s.x)*exp(-r2/(0.12 + 0.08*max(s.x, 0.0)))*exp(-max(s.x, 0.0)/3.0);
  return front*1.4 + wake*0.8 + body;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  vec3 acc = vec3(0.0); float T = 1.0;
  // atmosphere limb (thin shell over the Earth)
  vec4 E = uV[4]; float H = E.w*0.025;
  vec3 oc = ro - E.xyz; float b = dot(oc, rd), c = dot(oc, oc) - (E.w + H*4.0)*(E.w + H*4.0), h = b*b - c;
  if (h > 0.0){
    h = sqrt(h); float t0 = max(-b - h, 0.0), t1 = min(-b + h, tmax);
    if (t1 > t0){
      const int N = 18; float dt = (t1 - t0)/float(N);
      for (int i = 0; i < N; i++){
        vec3 p = oc + rd*(t0 + (float(i) + jit)*dt);
        float alt = length(p) - E.w; float dens = exp(-max(alt, 0.0)/H)/H;
        float sunUp = smoothstep(-0.25, 0.35, dot(normalize(p), SUN()));
        acc += T*vec3(0.12, 0.32, 0.85)*dens*dt*0.05*sunUp*(1.0 + uP[6]);
        T *= exp(-dens*dt*0.004);
      }
    }
  }
  // plasma sheath + wake around the craft
  if (uP[3] > 0.0){
    vec3 so = ro - uV[0].xyz; float sc = max(uV[1].z, 0.01);
    vec3 bc = so - vec3(1.6*sc, 0.0, 0.0); float R = 3.6*sc;
    float bb = dot(bc, rd), cc = dot(bc, bc) - R*R, hh = bb*bb - cc;
    if (hh > 0.0){
      hh = sqrt(hh); float t0 = max(-bb - hh, 0.0), t1 = min(-bb + hh, tmax);
      if (t1 > t0){
        const int N = 40; float dt = (t1 - t0)/float(N);
        for (int i = 0; i < N; i++){
          vec3 s = so + rd*(t0 + (float(i) + jit)*dt);
          float tur = fbm3(s*vec3(0.8, 5.0, 5.0)/sc - vec3(uP[0]*14.0, 0.0, 0.0), 4);
          float d = plasmaD(s)*(0.55 + 0.9*tur)*uP[3];
          vec3 col = mix(vec3(3.2, 0.9, 0.25), vec3(4.0, 3.2, 2.2), smoothstep(0.6, 1.4, d));
          acc += T*col*d*dt*1.6/sc;
          T *= exp(-d*dt*0.6/sc);
        }
      }
    }
  }
  return vec4(acc, T);
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
function cam(pos, tgt, fov = 34, aper = 0) { return { pos, tgt, fov, aper, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const EARTH = (y = -3.4, R = 30) => [0, y - R, 0, R];
function V(o = {}) {
  const s = o.sat ?? [0, 0, 0];
  return [[s[0], s[1], s[2], o.yaw ?? 0.6], [o.pitch ?? 0, o.roll ?? 0, o.sc ?? 1, 0], o.wl ?? [0, 0, 0, 0], o.wr ?? [0, 0, 0, 0], o.earth ?? EARTH()];
}
const P = (t, o = {}) => [t, o.mol ?? 0, o.flow ?? 1.2, o.plasma ?? 0, o.heat ?? 0, 0, o.sun ?? 0];
const sat = (t) => [0.02 * Math.sin(t * 0.7), 0.02 * Math.sin(t * 0.9), 0];

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { S('beep', 0.3); S('beep', 1.3); S('riser', T('exploding') - 0.4); },
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 5));
    return { cam: cam([3.4 - 1.0 * k, 1.3 + 0.2 * k, 5.6 - 0.6 * k], [0, -0.35, 0], 36), P: P(t), V: V({ sat: sat(t), yaw: 0.5 + 0.08 * t, pitch: 0.15, roll: 0.1 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, 0.2, sc.T.end + 0.3, 'NASA SWIFT', W / 2, 270, 96, { ls: '8px' });
    title(ctx, t, 0.6, sc.T.end + 0.3, '2004 – 2026', W / 2, 375, 56, { col: RLKIT.accent, ls: '4px' });
    title(ctx, t, T('exploding') - 0.1, sc.T.end + 0.3, 'watched exploding stars', W / 2, 1230, 50, { col: '#cfe4ff' });
  },
};
RLKIT.scenes.fell = {
  sfx(sc, S) { S('stamp', T('November') + 0.05); S('whooshDown', T('fell out')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 3.2)), drop = -0.9 * E(t, T('fell out') - 0.2, sc.T.end + 0.3);
    return { cam: cam([1.6, 1.6 - 0.5 * k, 5.2 + 1.4 * k], [0, -0.6 + drop * 0.6, 0], 36), P: P(t, { heat: 0.35 * E(t, T('fell out'), sc.T.end + 0.3) }),
      V: V({ sat: [0, drop, 0], yaw: 0.9 + 0.3 * k, pitch: 0.25 + 0.5 * k, roll: 0.3 * k }) };
  },
  ui(ctx, sc, t) {
    stamp(ctx, t, T('November') + 0.05, sc.T.end + 0.25, '4 NOV 2026', W / 2, 300, { size: 92, col: RLKIT.accent });
    title(ctx, t, T('fell out') - 0.1, sc.T.end + 0.25, 'it fell out of the sky', W / 2, 430, 56);
  },
};
RLKIT.scenes.air = {
  sfx(sc, S) { S('wind', T('tiny bit') - 0.2); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4));
    return { cam: cam([0.6, 0.5 + 0.2 * k, 6.4 - 1.2 * k], [0, 0, 0], 36, 0.02), P: P(t, { mol: E(t, T('tiny bit') - 0.3, T('tiny bit') + 0.8), flow: 0.6 }),
      V: V({ sat: sat(t), yaw: Math.PI / 2, pitch: 0.05 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.1, sc.T.end + 0.3, "SPACE ISN'T EMPTY", W / 2, 270, 80, { ls: '4px', maxW: 1000 });
    callout(ctx, t, T('tiny bit') - 0.05, sc.T.end + 0.3, 'air molecules', W * 0.7, 1280, W * 0.62, 1080, { below: true });
  },
};
RLKIT.scenes.drag = {
  sfx(sc, S) { S('wind', sc.T.at + 0.1); S('wind', T('drags') - 0.1); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4));
    return { cam: cam([-0.4 + 0.8 * k, 0.9, 5.4], [-0.3, 0, 0], 36, 0.02), P: P(t, { mol: 1, flow: 2.4 }),
      V: V({ sat: sat(t), yaw: Math.PI / 2, pitch: 0.05 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('drags') - 0.1, sc.T.end + 0.3, 'DRAG', W / 2, 280, 120, { ls: '10px', col: RLKIT.accent });
    title(ctx, t, T('wind on a bike') - 0.1, sc.T.end + 0.3, 'like wind on a bike', W / 2, 400, 56);
    const p = project([-1.1, 0.0, 0]), a = fade(t, T('drags'), sc.T.end + 0.3);
    for (let i = 0; i < 3; i++) glowLine(ctx, [[p[0] - 260, p[1] - 90 + i * 90], [p[0] - 60, p[1] - 90 + i * 90]], E(t, T('drags') + i * 0.1, T('drags') + 0.6 + i * 0.1), 6, '#9fd4ff', { head: true, alpha: a });
  },
};
const sinkPt = (u, k) => { const a = -0.75 + 1.25 * u, rr = 31.9 - 1.6 * u * (0.3 + 0.7 * k); return [Math.sin(a) * rr, -34 + Math.cos(a) * rr, 0]; };
RLKIT.scenes.sink = {
  sfx(sc, S) { S('whooshDown', T('sank lower') - 0.2); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4.5)), u = E(t, sc.T.at + 0.1, sc.T.end);
    return { cam: cam([4, 1.5, 48 - 3 * k], [4, -5, 0], 30), P: P(t, { sun: 0.4 }),
      V: V({ sat: sinkPt(u, k), sc: 0.9, yaw: 0, earth: [0, -34, 0, 30] }) };
  },
  ui(ctx, sc, t, lt) {
    const k = ease.inOut(clamp(lt / 4.5)), u = E(t, sc.T.at + 0.1, sc.T.end), pts = [];
    for (let i = 0; i <= 120; i++) pts.push(project(sinkPt((i / 120) * u, k)).slice(0, 2));
    glowLine(ctx, pts, 1, 4, RLKIT.accent, { alpha: fade(t, sc.T.at, sc.T.end + 0.3) });
    const h = project(sinkPt(u, k)); ctx.save(); ctx.globalAlpha = fade(t, sc.T.at, sc.T.end + 0.3); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(h[0], h[1], 34 + 4 * Math.sin(t * 6), 0, TAU); ctx.stroke(); ctx.restore();
    title(ctx, t, T('slowed down') - 0.1, sc.T.end + 0.3, 'SLOWER', W / 2, 270, 86, { ls: '6px' });
    title(ctx, t, T('sank lower') - 0.1, sc.T.end + 0.3, '…and LOWER', W / 2, 380, 70, { col: RLKIT.accent, ls: '4px' });
  },
};
RLKIT.scenes.hit = {
  sfx(sc, S) { S('burn', T('thick air') - 0.2); S('boom', T('twenty two times')); },
  gl(sc, t, lt) {
    const pl = E(t, T('thick air') - 0.2, T('speed of sound') + 0.3), k = ease.out(clamp(lt / 4));
    return { cam: cam([2.0 - 0.8 * k, 1.3, 7.6 - 0.8 * k], [-0.6, -0.1, 0], 36, 0.02), P: P(t, { plasma: pl * 0.7, heat: pl * 0.7, mol: 1 - pl, flow: 5 }),
      V: V({ sat: [0.03 * Math.sin(t * 23) * pl, 0.03 * Math.sin(t * 29) * pl, 0], yaw: Math.PI / 2, pitch: 0.05 + 0.05 * Math.sin(t * 3) }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T('twenty two times') - 0.1, sc.T.end + 0.3, '22×', W / 2, 300, 150, { col: RLKIT.accent });
    title(ctx, t, T('twenty two times') + 0.2, sc.T.end + 0.3, 'the speed of sound', W / 2, 420, 56);
  },
};
RLKIT.scenes.squash = {
  sfx(sc, S) { S('burn', sc.T.at); S('stamp', T('hotter than lava')); },
  gl(sc, t, lt) {
    const k = ease.inOut(clamp(lt / 5));
    return { cam: cam([-2.6 + 0.6 * k, 0.9, 5.0 + 0.6 * k], [-0.6, 0, 0], 36, 0.02), P: P(t, { plasma: 0.7 + 0.3 * k, heat: 0.9 }),
      V: V({ sat: [0.03 * Math.sin(t * 23), 0.03 * Math.sin(t * 29), 0], yaw: Math.PI / 2, pitch: 0.08 }) };
  },
  ui(ctx, sc, t) {
    title(ctx, t, T("can't get out") - 0.1, sc.T.end + 0.3, 'AIR GETS SQUASHED', W / 2, 270, 80, { ls: '4px', maxW: 1000 });
    stamp(ctx, t, T('hotter than lava'), sc.T.end + 0.25, 'HOTTER THAN LAVA', W / 2, 410, { size: 64, col: '#ff8a3d' });
    const p = project([-0.72, 0.3, 0]);
    callout(ctx, t, T("can't get out") + 0.2, sc.T.end + 0.3, 'shock wave', W * 0.3, 1300, p[0], p[1], { below: true });
  },
};
RLKIT.scenes.outro = {
  sfx(sc, S) { S('boom', T('tore') ); S('stamp', T('Squashed air') - 0.05); },
  gl(sc, t, lt) {
    const br = E(t, T('tore') - 0.1, T('tore') + 1.6), k = ease.out(clamp(lt / 5));
    return { cam: cam([1.5, 1.6 + 0.6 * k, 8.0 + 2.0 * k], [0.2 + 0.8 * br, -0.3, 0], 36, 0.015), P: P(t, { plasma: 1, heat: 1 }),
      V: V({ sat: [0, 0, 0], yaw: Math.PI / 2, pitch: 0.1 + 0.4 * br, roll: 0.6 * br,
        wl: [1.6 * br, 0.3 * br, -0.4 * br, 2.5 * br], wr: [2.1 * br, -0.25 * br, 0.5 * br, -3.1 * br] }) };
  },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.2, DURATION + 1);
    if (a > 0) { card(ctx, W / 2, 170, 640, 92, a, { r: 46 }); ctx.save(); ctx.globalAlpha = a; font(ctx, 36, 700); ctx.letterSpacing = '2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('📍 OVER SUMATRA · 4 NOV 2026', W / 2, 172); ctx.restore(); }
    title(ctx, t, T('Not fire') - 0.1, DURATION + 1, 'NOT FIRE.', W / 2, 330, 96, { ls: '6px' });
    title(ctx, t, T('Squashed air') - 0.1, DURATION + 1, 'SQUASHED AIR.', W / 2, 440, 88, { ls: '4px', col: RLKIT.accent });
  },
};
