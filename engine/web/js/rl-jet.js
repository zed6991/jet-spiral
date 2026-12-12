// Real kit: "Why Jet Engines Have a Spiral Painted On" (shorts/jet-spiral). A studio turbofan: rounded nacelle with a polished
// lip, 18 twisted titanium fan blades, glossy black spinner with a white painted spiral that can "paint on", a pylon and wing
// stub, glossy concrete floor with an intake hazard zone, and safety ear defenders for the ground-crew shot.
// Fan speed is integrated from a speed profile (rev/s), so the shutter motion blur turns the blades into a real see-through disc.
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.4, vig: 0.26, grain: 0.016, sat: 1.04, fill: 7.0, backdrop: [0.3, 0.34, 0.42] };   // lit hangar wall, not a black void
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 200
// uP: 0 time, 1 fan angle, 2 spiral reveal, 3 hazard zone, 4 ear defenders, 5 defender yaw, 6 warning red, 7 spiral glow, 8 blur spread
const vec3 C = vec3(0.0, 1.75, 0.0);
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 warn = mix(vec3(1.0), vec3(1.6, 0.18, 0.12), uP[6]);
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.4, 3.25, 3.05)*warn; dist = 30.0; soft = 20.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.7, 1.9, 2.3); dist = 30.0; soft = 16.0; }
  else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.55, 0.6, 0.7)*mix(1.0, 0.4, uP[6]); dist = 30.0; soft = 12.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.034, 0.042)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = vec3(0.006, 0.007, 0.01) + vec3(0.02, 0.022, 0.03)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.6)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));                 // big overhead softbox
    c += vec3(2.0, 2.1, 2.3)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);      // strip right
    c += vec3(1.2)*smoothstep(0.035, 0.0, abs(d.y - 0.12))*smoothstep(-0.2, -0.6, d.x);              // strip left
    c = mix(c, c*vec3(1.6, 0.25, 0.2), uP[6]);
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float nacelle(vec3 q){
  float r = length(q.xy);
  vec2 a = vec2(r - 1.7 - 0.07*smoothstep(0.4, -1.2, q.z)*smoothstep(-2.8, -1.4, q.z), q.z + 1.25);
  vec2 b = vec2(0.1, 1.5);
  vec2 dd = abs(a) - b; return length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - 0.11;
}
float blades(vec3 q){
  float r = length(q.xy);
  float bound = max(abs(q.z) - 0.32, max(r - 1.55, 0.4 - r));
  if (bound > 0.05) return bound;
  const float N = 18.0;
  float ang = atan(q.y, q.x) - uP[1] - uP[8]*shutterJ()*TAU/N;   // blur: spread samples over one blade period
  float a2 = mod(ang + PI/N, TAU/N) - PI/N;
  vec3 l = vec3(r*cos(a2) - 0.98, r*sin(a2), q.z);
  float u = clamp((r - 0.42)/1.08, 0.0, 1.0);
  float tw = 1.0 - 0.55*u;
  l.yz = rot(tw)*l.yz;
  l.z += 0.03*sin(u*3.0);                          // slight camber sweep
  float hc = 0.075 + 0.12*u;
  return sdBox(l, vec3(0.56, 0.011, hc))*0.6;
}
float spinner(vec3 q){ return min(sdEll(q - vec3(0.0, 0.0, -0.05), vec3(0.46, 0.46, 0.92)), sdCyl(q.xzy + vec3(0.0, 0.2, 0.0), 0.46, 0.18)); }
float muffs(vec3 p, out float id){
  vec3 q = p - vec3(0.0, 1.5, 4.6); q.xz = rot(uP[5])*q.xz; q.yz = rot(-0.18)*q.yz;
  vec3 s = vec3(abs(q.x) - 0.42, q.y, q.z);
  float cup = sdEll(s - vec3(0.04, 0.0, 0.0), vec3(0.16, 0.29, 0.23));
  float cush = length(vec2(length(s.yz*vec2(0.85, 1.0)) - 0.19, s.x + 0.11)) - 0.06;
  float hb = length(vec2(length(q.xy - vec2(0.0, 0.02)) - 0.47, q.z)) - 0.04; hb = max(hb, -q.y + 0.08);
  hb = min(hb, max(length(vec2(abs(q.x) - 0.45, q.z)) - 0.03, abs(q.y - 0.12) - 0.1));
  id = 8.0; float d = cup;
  if (cush < d){ d = cush; id = 9.0; }
  if (hb < d){ d = hb; id = 10.0; }
  return d;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 6.0);
  vec3 q = p - C;
  float b = length(q.xy) - 2.05; b = max(b, max(q.z - 1.2, -q.z - 3.0));
  if (b < 0.2){
    res = opU(res, vec2(nacelle(q), 1.0));
    res = opU(res, vec2(blades(q), 3.0));
    vec3 qs = q; qs.xy = rot(-uP[1] - uP[8]*shutterJ()*TAU)*qs.xy;
    res = opU(res, vec2(spinner(qs), 4.0));
    float back = max(length(q.xy) - 1.62, abs(q.z + 0.75) - 0.05);
    float core = sdCyl(q.xzy + vec3(0.0, 0.4, 0.0), 0.55, 0.35);
    res = opU(res, vec2(min(back, core), 5.0));
  } else res = opU(res, vec2(b, 1.0));
  float py = sdBox(q - vec3(0.0, 2.25, -1.2), vec3(0.14, 0.45, 1.5));
  vec3 w = q - vec3(0.0, 2.75, -1.4); w.xz = rot(0.12*sign(w.x))*w.xz;
  float wing = sdBox(w, vec3(4.0, 0.09 - 0.012*abs(w.x)/4.0, 1.3)) - 0.03;
  res = opU(res, vec2(min(py, wing), 7.0));
  if (uP[4] > 0.5){ float id; float d = muffs(p, id); res = opU(res, vec2(d, id)); }
  return res;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); vec3 q = p - C;
  if (id < 1.5){
    float lip = smoothstep(0.05, 0.22, q.z) * smoothstep(1.95, 1.6, length(q.xy) + 0.0);
    m.alb = vec3(0.82, 0.83, 0.84); m.rough = 0.22; m.spec = 1.0;
    if (q.z > 0.12 || length(q.xy) < 1.62){ m.alb = vec3(0.72, 0.74, 0.77); m.metal = 0.28; m.rough = 0.16; }   // polished inlet lip + duct
    if (length(q.xy) < 1.62 && q.z < 0.05){ m.alb = vec3(0.34, 0.35, 0.37); m.metal = 0.0; m.rough = 0.45; }   // acoustic liner
    float seam = smoothstep(0.012, 0.0, abs(q.z + 1.05)) * step(1.65, length(q.xy)); m.alb *= 1.0 - 0.6*seam;
  } else if (id < 3.5){
    m.alb = vec3(0.6, 0.62, 0.66); m.metal = 0.45; m.rough = 0.24;
    float r = length(q.xy); m.alb *= 0.85 + 0.15*smoothstep(1.3, 1.5, r);
  } else if (id < 4.5){
    vec3 s = q; s.xy = rot(-uP[1] - uP[8]*shutterJ()*TAU)*s.xy;
    float ang = atan(s.y, s.x), u = clamp(length(s.xy)/0.46, 0.0, 1.0);
    float ph = fract(ang/TAU + 0.62*u*u + 0.08*u);
    float wid = 0.03 + 0.13*u;
    float arm = smoothstep(wid + 0.012, wid, ph) * step(0.0, s.z - 0.0) * step(u, 0.04 + 1.0*uP[2]);
    float dotc = smoothstep(0.055, 0.045, length(s.xy)) * step(0.5, uP[2] + 0.5);
    float paint = max(arm, dotc) * step(-0.18, s.z);
    m.alb = mix(vec3(0.018), vec3(0.92), paint); m.rough = mix(0.12, 0.35, paint); m.spec = 1.0;
    m.emit = vec3(1.0, 0.85, 0.45)*paint*uP[7]*0.8;
  } else if (id < 5.5){ m.alb = vec3(0.025); m.rough = 0.6; }
  else if (id < 6.5){
    float g = fbm3(p*vec3(2.0, 1.0, 2.0), 4);
    m.alb = vec3(0.07, 0.072, 0.075)*(0.8 + 0.5*g); m.rough = 0.32 + 0.25*fbm3(p*7.0, 3); m.spec = 0.8;
    vec2 z = p.xz - vec2(0.0, 1.2); float rr = length(z*vec2(0.85, 1.0));
    float zone = smoothstep(4.6, 4.55, rr) * smoothstep(-0.4, 0.2, z.y);
    float ring = smoothstep(0.09, 0.05, abs(rr - 4.5)) * smoothstep(-0.4, 0.2, z.y);
    float stripe = step(0.5, fract((z.x + z.y)*0.9));
    vec3 red = vec3(0.85, 0.06, 0.04);
    m.alb = mix(m.alb, red*0.5, zone*stripe*0.6*uP[3]); m.alb = mix(m.alb, vec3(0.9, 0.75, 0.1), ring*uP[3]);
    m.emit = (red*zone*stripe*0.25 + vec3(1.0, 0.8, 0.1)*ring*0.5)*uP[3]*(0.7 + 0.3*sin(uP[0]*7.0));
  } else if (id < 7.5){ m.alb = vec3(0.72, 0.73, 0.75); m.rough = 0.3; }
  else if (id < 8.5){ m.alb = vec3(0.95, 0.38, 0.03); m.rough = 0.28; m.spec = 1.0; }
  else if (id < 9.5){ m.alb = vec3(0.02); m.rough = 0.65; }
  else { m.alb = vec3(0.05); m.rough = 0.3; }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b';
const CY = 1.75;
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// fan speed in rev/s along the film, integrated to an angle
function speed(t) {
  const sp = T('When the engine'), pa = T('So engineers'), sw = T('When it turns'), so = T('Some people'), en = T('Its real job');
  if (t < sp) return 0.45;
  if (t < pa) return lerp(0.45, 40, ease.inOut(clamp(inv(sp, sp + 2.2, t))));
  if (t < sw) return lerp(40, 0.22, clamp(inv(pa - 0.05, pa + 0.25, t)));
  if (t < so) return lerp(0.22, 3.2, ease.inOut(clamp(inv(sw, sw + 1.0, t))));
  if (t < en) return 2.4;
  return lerp(2.4, 0.45, clamp(inv(en, en + 1.0, t)));
}
let ANG = null; const DT = 1 / 600;
function fanAngle(t) {
  if (!ANG) { ANG = [0]; for (let i = 1; i < (DURATION + 2) / DT; i++) ANG.push(ANG[i - 1] + TAU * speed(i * DT) * DT); }
  const f = Math.max(0, t) / DT, i = Math.floor(f); const a = ANG[Math.min(i, ANG.length - 2)], b = ANG[Math.min(i + 1, ANG.length - 1)];
  return -(a + (b - a) * (f - i));
}
const P = (t, o = {}) => [t, fanAngle(t), o.reveal ?? 1, o.zone ?? 0, o.muffs ?? 0, o.yaw ?? 0, o.warn ?? 0, o.glow ?? 0, clamp((speed(t) - 6) / 20)];
const SPIN = [0, CY, 0.45];   // spinner centre (for HUD)

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
const HOOK0 = cam([2.6, 2.5, 9.6], [0, CY - 0.1, 0.2], 34);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05); S('hum', 0.2, { gain: -6 }); S('blip', T('white spiral')); },
  gl(sc, t, lt) { const k = E(t, 0, sc.T.end); return { cam: cam(lerp3(HOOK0.pos, [0.55, 1.95, 3.4], k), lerp3(HOOK0.tgt, [0, CY, 0.4], k), 34, 0.02), P: P(t) }; },
  ui(ctx, sc, t) {
    const s = project(SPIN); ring(ctx, t, T('white spiral') - 0.1, sc.T.end + 0.2, s[0], s[1], 150, { label: 'why is this here?' });
    kinetic(ctx, t, 0.05, sc.T.end - 0.1, 'THE SPIRAL', W / 2, 300, 150, { hi: [4, 5, 6, 7, 8, 9] });
  },
};
RLKIT.scenes.deco = {
  sfx(sc, S) { S('blip', sc.T.at + 0.15); },
  gl(sc, t, lt) { const a = 0.75 - 0.25 * E(t, sc.T.at, sc.T.end); return { cam: cam([2.9 * Math.sin(a), CY + 0.35, 2.9 * Math.cos(a) + 0.4], [0, CY, 0.4], 34, 0.025), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'NOT', W / 2, 290, 120, { bar: false }); kinetic(ctx, t, sc.T.at + 0.2, sc.T.end, 'DECORATION', W / 2, 420, 120, { stagger: 0.025 }); },
};
RLKIT.scenes.warn = {
  sfx(sc, S) { S('alarm', sc.T.at + 0.05, { gain: -8 }); },
  gl(sc, t, lt) { const a = 0.45 - 0.2 * E(t, sc.T.at, sc.T.end); return { cam: cam([2.6 * Math.sin(a), CY + 0.15, 2.6 * Math.cos(a) + 0.4], [0, CY, 0.4], 34, 0.02, -0.04), P: P(t, { warn: 1 }) }; },
  ui(ctx, sc, t) { stamp(ctx, t, sc.T.at + 0.05, sc.T.end, 'WARNING', W / 2, 360, { size: 120, col: RED, rot: -0.05 }); },
};
RLKIT.scenes.spin = {
  sfx(sc, S) { S('spool', sc.T.at + 0.1); S('ding', T('thousands')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end + 1); return { cam: cam([6.4 - 1.2 * k, 2.3 + 0.4 * k, 8.6 - 1.4 * k], [0.1, CY - 0.1, -0.3], 34, 0.012), P: P(t) }; },
  ui(ctx, sc, t) {
    const v = speed(t) * 60, a = fade(t, sc.T.at + 0.2, sc.T.end + 0.2, 0.3);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 640, 230, 0.85);
      shadowText(ctx, (Math.round(v / 10) * 10).toLocaleString('en-US'), W / 2, 315, 150, '#fff', { weight: 900 });
      shadowText(ctx, 'FAN TURNS PER MINUTE', W / 2, 405, 34, YEL, { weight: 700, ls: '4px' }); ctx.restore(); }
    kinetic(ctx, t, T('thousands') - 0.05, sc.T.end, 'THOUSANDS', W / 2, 1240, 110, { col: YEL, bar: false });
  },
};
RLKIT.scenes.blur = {
  sfx(sc, S) { S('blip', T('see-through')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.0, CY + 0.25, 10.8 - 2.4 * k], [0, CY - 0.05, 0], 34, 0.0), P: P(t) }; },
  ui(ctx, sc, t) { const s = project([0, CY, 0]); const e = project([1.5, CY, 0]); const r = Math.abs(e[0] - s[0]);
    ring(ctx, t, T('see-through') - 0.1, sc.T.end + 0.2, s[0], s[1], r * 0.98, { col: '#9fe3ff' });
    kinetic(ctx, t, sc.T.at + 0.15, sc.T.end, 'SEE-THROUGH DISC', W / 2, 300, 112, { hi: [12, 13, 14, 15] }); },
};
RLKIT.scenes.ears = {
  sfx(sc, S) { S('muffle', sc.T.at + 0.1, { gain: -4 }); S('stamp', T("can't hear")); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.7 - 1.0 * k, 1.85, 8.4 - 0.3 * k], [0, 1.45, 4.6], 30, 0.045), P: P(t, { muffs: 1, yaw: 0.5 - 0.6 * k }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.15, sc.T.end, 'EAR PROTECTION', W / 2, 300, 108, { stagger: 0.025 });
    const a = fade(t, T("can't hear") - 0.1, sc.T.end + 0.2, 0.2);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; ctx.translate(W / 2, 1230);
      for (let i = 0; i < 5; i++) { const h = 30 + 50 * Math.abs(Math.sin(t * 9 + i * 1.7)); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-150 + i * 62, -h / 2, 34, h); }
      ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-190, 70); ctx.lineTo(190, -70); ctx.stroke(); ctx.restore();
      kinetic(ctx, t, T("can't hear") - 0.05, sc.T.end, "CAN'T HEAR IT", W / 2, 1380, 76, { col: RED, bar: false }); }
  },
};
function spiralPts(n = 60) { const a0 = fanAngle(0); const pts = []; for (let i = 0; i <= n; i++) { const u = 0.04 + 0.96 * i / n; const ang = -(0.62 * u * u + 0.08 * u - 0.03) * TAU; const r = 0.46 * u, z = 0.92 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.05;
  pts.push([r * Math.cos(ang), CY + r * Math.sin(ang), z + 0.02]); } return pts; }
RLKIT.scenes.paint = {
  sfx(sc, S) { S('spray', sc.T.at + 0.4); S('spray', sc.T.at + 1.4, { gain: -4 }); S('blip', sc.T.at + 2.2); S('ding', T('spinner')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.35 + 0.5 * Math.sin(k * 1.6), CY + 0.3 - 0.2 * k, 2.45 - 0.35 * k], [0, CY, 0.35], 34, 0.0), P: P(t, { reveal: E(t, sc.T.at + 0.3, sc.T.end - 0.2), glow: 0.6 * (1 - E(t, sc.T.end - 0.4, sc.T.end + 0.4)) }) }; },
  ui(ctx, sc, t) {
    const k = E(t, sc.T.at + 0.3, sc.T.end - 0.2), fa = fanAngle(t);
    const pts = spiralPts().map((p) => { const x = p[0], y = p[1] - CY, c = Math.cos(fa), s = Math.sin(fa); return project([x * c - y * s, CY + x * s + y * c, p[2]]); });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'PAINTED ON', W / 2, 300, 130, { hi: [8, 9] });
  },
};
RLKIT.scenes.swirl = {
  sfx(sc, S) { S('whirr', sc.T.at + 0.2, { gain: -6 }); S('blip', T('swirls')); S('ding', T('flickers'), { gain: -4 }); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); const a = -0.35 + 0.5 * k; return { cam: cam([3.2 * Math.sin(a), CY + 0.2, 3.2 * Math.cos(a) + 0.4], [0, CY, 0.35], 34, 0.02, 0.05 * k), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('swirls') - 0.1, sc.T.end, 'SWIRLS', W / 2, 290, 140, { col: YEL, bar: false }); kinetic(ctx, t, T('flickers') - 0.1, sc.T.end, '& FLICKERS', W / 2, 430, 100, { bar: false }); },
};
RLKIT.scenes.alive = {
  sfx(sc, S) { S('riser', T('alive') - 0.5); S('stamp', T('alive')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end + 1); return { cam: cam([-5.0 + 1.0 * k, 3.4 - 0.4 * k, 11.0 - 1.0 * k], [0, 1.2, 1.2], 34, 0.01), P: P(t, { zone: E(t, T('alive') - 0.2, T('alive') + 0.5) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('One glance') - 0.05, T('alive') - 0.1, 'ONE GLANCE', W / 2, 300, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('alive') - 0.08, sc.T.end + 0.5, 'IT\'S ALIVE', W / 2, 310, 150, { col: YEL, stagger: 0.04 }); },
};
RLKIT.scenes.back = {
  sfx(sc, S) { S('alarm', sc.T.at, { gain: -10 }); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { cam: cam([-4.0 + 0.6 * k, 2.6, 9.6 - 0.8 * k], [0, 1.25, 1.4], 34, 0.01), P: P(t, { zone: 1, warn: 0.85 }) }; },
  ui(ctx, sc, t) { stamp(ctx, t, sc.T.at + 0.02, sc.T.end + 0.1, 'STAY BACK', W / 2, 360, { size: 120, col: RED, rot: 0.04 }); },
};
function bird(ctx, x, y, s, flap) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-60, -10 * flap); ctx.quadraticCurveTo(-25, -40 * flap - 10, 0, 6); ctx.quadraticCurveTo(25, -40 * flap - 10, 60, -10 * flap);
  ctx.quadraticCurveTo(25, -18 * flap + 8, 0, 16); ctx.quadraticCurveTo(-25, -18 * flap + 8, -60, -10 * flap); ctx.fill(); ctx.restore(); }
RLKIT.scenes.birds = {
  sfx(sc, S) { S('wings', sc.T.at + 0.3, { gain: -6 }); S('stamp', T('Studies')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([3.6 - 1.2 * k, 0.6, 7.4], [0, 2.1, 0], 36, 0.01, 0.06), P: P(t) }; },
  ui(ctx, sc, t) {
    const lt = t - sc.T.at, a = fade(t, sc.T.at + 0.1, sc.T.end, 0.3);
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a * 0.92; for (let i = 0; i < 3; i++) { const x = -160 + lt * (330 + 60 * i) + i * 170, y = 700 + i * 90 - lt * 30; bird(ctx, x, y, 1.9 - 0.3 * i, Math.sin(lt * 12 + i * 2)); } ctx.restore(); }
    kinetic(ctx, t, sc.T.at + 0.1, T('Studies') - 0.1, 'SCARES BIRDS?', W / 2, 300, 118, { stagger: 0.03 });
    stamp(ctx, t, T('Studies') - 0.02, sc.T.end + 0.2, 'NOT PROVEN', W / 2, 330, { size: 104, col: '#e8e8e8', rot: -0.05 });
  },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('ding', T('people out')); },
  gl(sc, t, lt) { const k = E(t, sc.T.at, DURATION); return { cam: cam(lerp3([0.0, 2.2, 6.0], HOOK0.pos, k), lerp3([0, 1.5, 1.2], HOOK0.tgt, k), 34, 0.02), P: P(t, { zone: 1 - k }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, DURATION + 1, 'REAL JOB:', W / 2, 270, 90, { bar: false, col: YEL });
    kinetic(ctx, t, T('people out') - 0.1, DURATION + 1, 'KEEP PEOPLE OUT', W / 2, 400, 104, { stagger: 0.025 }); },
};
