// Real kit: "Solitaire" (shorts/solitaire), a 10 s jewellery-film showpiece with no narration. A two-tone engagement ring:
// 18k gold band with milgrain edges and five pave stones on each shoulder, a six-prong platinum head with two gallery
// rails, and a round brilliant diamond (same 57-facet cut and proportions as rl-diamond.js) traced with real refraction,
// total internal reflection and spectral dispersion. Polished black stone floor, a jewellery light tent that only shows in
// reflections and through the stones, macro depth of field with a focus rack.
'use strict';
RLKIT.accent = '#ffe2a8';
RLKIT.spp = 16;
RLKIT.expo = 1.25;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.6, vig: 0.34, grain: 0.012, sat: 1.1, fill: 2 };

RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 220
#define MAXB 12
// uP: 0 time, 1 ring turn (rad), 2 tent spin, 3 tent brightness, 4 key brightness, 5 caustics, 6 dispersion
const int NLIGHT = 3;
const float RB = 1.0, CY = 1.045, GY = 1.46, GS = 0.42;
bool FLOORB = false;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0; float k = uP[4];
  if (i == 0){ L = normalize(vec3(-0.4, 1.0, 0.5)); col = vec3(3.4, 3.3, 3.1)*k; soft = 12.0; }
  else if (i == 1){ L = normalize(vec3(0.85, 0.45, -0.25)); col = vec3(0.9, 1.1, 1.5)*k; soft = 10.0; }
  else { L = normalize(vec3(-0.3, 0.3, -1.0)); col = vec3(1.5, 1.3, 1.1)*k; soft = 8.0; }
  if (FLOORB) col *= i == 0 ? 0.5 : 0.0;   // no low-angle glitter streaks across the polished floor
}
vec3 ambient(vec3 n){ return vec3(0.012, 0.014, 0.02)*(0.6 + 0.4*n.y); }
// lit studio wall: a soft glowing band at the horizon, falling to near black above
vec3 wall(vec3 d){
  float g = exp(-pow((d.y + 0.03)/0.17, 2.0));
  vec3 c = mix(vec3(0.012, 0.015, 0.026), vec3(0.17, 0.2, 0.3), g);
  c += vec3(0.03, 0.035, 0.05)*exp(-pow((d.y - 0.1)/0.3, 2.0));
  return c;
}
// jewellery light tent (seen through the stones): many small bright panels, slowly turning so the facets twinkle
vec3 tent(vec3 d){
  vec3 col = vec3(0.22, 0.23, 0.25)*(0.5 + 0.5*smoothstep(-0.3, 0.8, d.y));
  float sp = uP[2];
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    float az = fi*2.39996 + sp, el = 0.12 + 0.85*h1(fi*5.0 + 1.0);
    vec3 c = normalize(vec3(cos(az)*cos(el), sin(el), sin(az)*cos(el)));
    float sz = 0.06 + 0.07*h1(fi*5.0 + 2.0);
    float w = smoothstep(1.0 - sz*sz*0.5, 1.0 - sz*sz*0.35, dot(d, c));
    col += mix(vec3(1.0, 0.97, 0.92), vec3(0.85, 0.92, 1.0), h1(fi + 9.0))*w*(14.0 + 20.0*h1(fi*5.0 + 3.0));
  }
  col += vec3(1.4, 1.38, 1.35)*smoothstep(0.9, 0.97, d.y);
  col += vec3(0.25)*smoothstep(0.3, 0.0, abs(d.y + 0.05));
  return col*uP[3];
}
// what the metal reflects: big softboxes with dark gaps between them (the black cards a jeweller uses for contrast)
vec3 studio(vec3 d){
  vec3 c = vec3(0.05, 0.055, 0.065);
  c += vec3(3.0, 2.95, 2.85)*smoothstep(0.6, 0.85, d.y);
  float az = atan(d.x, d.z);
  float s1 = smoothstep(0.38, 0.16, abs(az - 1.1))*smoothstep(-0.15, 0.0, d.y)*smoothstep(0.75, 0.5, d.y);
  float s2 = smoothstep(0.28, 0.1, abs(az + 1.7))*smoothstep(-0.1, 0.05, d.y)*smoothstep(0.7, 0.45, d.y);
  float s3 = smoothstep(0.22, 0.08, abs(az + 0.35))*smoothstep(0.05, 0.15, d.y)*smoothstep(0.6, 0.4, d.y);
  c += vec3(4.2, 4.0, 3.6)*s1 + vec3(2.2, 2.6, 3.4)*s2 + vec3(2.4, 2.3, 2.2)*s3;
  c += vec3(0.45, 0.5, 0.62)*smoothstep(0.22, 0.0, abs(d.y + 0.02));
  return c*uP[3];
}
vec3 env(vec3 d){
  vec3 w = wall(d);
  if (THRU > 0) return w*0.5 + tent(d);
  if (BOUNCE == 1) return FLOORB ? w + vec3(0.3)*smoothstep(0.8, 0.97, d.y)*uP[3] : w*0.6 + studio(d);
  return w;
}
// ---------- round brilliant (girdle radius 1, local space, table up)
float plane(vec3 q, float az, float ang, vec2 thru, float up){
  float x = q.x*cos(az) + q.z*sin(az);
  return (x - thru.x)*sin(ang) + up*(q.y - thru.y)*cos(ang);
}
float gem(vec3 q){
  float r = length(q.xz), a = atan(q.z, q.x), w = TAU/8.0;
  float a0 = mod(a + w*0.5, w) - w*0.5, a1 = mod(a, w) - w*0.5;
  vec3 q0 = vec3(r*cos(a0), q.y, r*sin(a0)), q1 = vec3(r*cos(a1), q.y, r*sin(a1));
  const float G = 0.025, TB = 0.57, CA = 0.602, PA = 0.711;
  float th = G + (1.0 - TB)*tan(CA);
  float d = max(q.y - th, r - 1.0);
  d = max(d, plane(q0, 0.0, CA, vec2(1.0, G), 1.0));
  d = max(d, plane(q1, 0.0, CA + 0.1, vec2(1.0, G), 1.0));
  d = max(d, plane(q1, 0.0, 0.29, vec2(TB/cos(w*0.5)*1.02, th), 1.0));
  d = max(d, plane(q0, 0.0, PA, vec2(1.0, -G), -1.0));
  d = max(d, plane(q1, 0.0, PA + 0.06, vec2(1.0, -G), -1.0));
  return d;
}
float seg2(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba*clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0)); }
vec3 ringLoc(vec3 p){ vec3 q = p - vec3(0.0, CY, 0.0); q.xz = rot(uP[1])*q.xz; return q; }
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  vec3 q = ringLoc(p);
  float bs = length(q - vec3(0.0, 0.27, 0.0)) - 1.42;
  if (bs > 0.3){ r.x = min(r.x, bs); return r; }
  // ---- band: D-profile torus in the local xy plane, thicker and narrower at the shoulders
  float rad = length(q.xy), th = atan(q.x, q.y), ath = abs(th);
  float sh = smoothstep(1.3, 0.25, ath);
  float hw = mix(0.10, 0.086, sh), ht = mix(0.045, 0.06, sh), ro = RB + ht;
  vec2 cs = abs(vec2(rad - RB, q.z)) - vec2(ht, hw) + 0.035;
  float band = length(max(cs, 0.0)) + min(max(cs.x, cs.y), 0.0) - 0.035;
  // milgrain: a row of tiny beads along both edges
  float cw = TAU/150.0, tb = (mod(th + cw*0.5, cw) - cw*0.5)*rad;
  band = min(band, length(vec3(rad - (ro - 0.004), abs(q.z) - (hw - 0.02), tb)) - 0.016);
  // pave: five small brilliants per shoulder, each in a cut seat, with bead prongs between them
  const float PW = 0.16, P0 = 0.36;
  float tc = ath - (P0 + (clamp(floor((ath - P0)/PW), 0.0, 4.0) + 0.5)*PW);
  vec3 pl = vec3(rad*sin(tc), rad*cos(tc) - ro + 0.004, q.z);
  band = max(band, -(length(pl) - 0.068));
  float tcb = ath - (P0 + clamp(floor((ath - P0)/PW + 0.5), 0.0, 5.0)*PW);
  band = min(band, length(vec3(rad*sin(tcb), rad*cos(tcb) - ro - 0.002, abs(q.z) - 0.046)) - 0.026);
  // ---- head: six prongs with claws, two gallery rails, a collar on the band
  vec3 h = q - vec3(0.0, GY, 0.0);
  float rho = length(h.xz), sw = TAU/6.0, pf = mod(atan(h.z, h.x) + sw*0.5, sw) - sw*0.5;
  vec2 pr = vec2(rho*cos(pf), h.y);
  float pd = min(seg2(pr, vec2(0.11, -0.40), vec2(GS + 0.016, -0.03)),
             min(seg2(pr, vec2(GS + 0.016, -0.03), vec2(GS + 0.004, 0.05)), seg2(pr, vec2(GS + 0.004, 0.05), vec2(GS - 0.065, 0.078))));
  float head = length(vec2(pd, rho*sin(pf))) - mix(0.03, 0.022, smoothstep(-0.4, 0.05, h.y));
  head = min(head, min(length(vec2(rho - 0.305, h.y + 0.16)), length(vec2(rho - 0.19, h.y + 0.30))) - 0.016);
  head = smin(head, sdRCyl(h + vec3(0.0, 0.42, 0.0), 0.15, 0.035, 0.012), 0.02);
  band = smin(band, head, 0.012);
  r = opU(r, vec2(band, head < band + 0.004 ? 3.0 : 2.0));
  if (SHADOWING) return r;     // the stones are clear: no black shadow (light pool + caustics are painted on the floor)
  vec3 g = h/GS; g.xz = rot(0.39)*g.xz;
  r = opU(r, vec2(gem(g)*GS, 10.0));
  r = opU(r, vec2(gem(pl/0.062)*0.062*0.85, 11.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); FLOORB = id < 1.5;
  if (id < 1.5){
    // polished black stone: faint cloudy veining, fine dust specks that break up the mirror
    float cl = fbm3(vec3(p.xz*0.9, 3.0), 4);
    float dust = smoothstep(0.78, 0.9, noise3(vec3(p.xz*55.0, 2.0)))*smoothstep(0.35, 0.7, fbm3(vec3(p.xz*1.7, 9.0), 3));
    m.alb = vec3(0.010, 0.011, 0.014) + vec3(0.012, 0.013, 0.016)*smoothstep(0.45, 0.75, cl) + vec3(0.09)*dust;
    m.rough = 0.04 + 0.05*cl + 0.12*dust; m.spec = 0.9;
    // light that came through the stone: a soft pool plus rainbow caustic speckles, on the far side from the key light
    vec2 o = p.xz - vec2(0.75, -0.95);
    float rr = length(o)/1.5, pool = exp(-rr*rr*2.2);
    m.emit += vec3(0.05, 0.055, 0.065)*pool*uP[5];
    vec2 gq = o*7.0; vec2 cell = floor(gq);
    float hh = h2(ivec2(cell)); vec2 f = fract(gq) - 0.5 - 0.3*(vec2(h2(ivec2(cell) + 7), h2(ivec2(cell) + 13)) - 0.5);
    float tw = 0.5 + 0.5*sin(uP[0]*3.0 + hh*40.0 + uP[2]*6.0);
    vec3 rb = 0.5 + 0.5*cos(TAU*(hh*3.7 + vec3(0.0, 0.33, 0.67)));
    m.emit += rb*smoothstep(0.1, 0.0, length(f))*step(0.5, hh)*tw*pool*uP[5]*1.8;
  } else if (id < 3.5){
    vec3 q = ringLoc(p);
    float fine = fbm3(q*34.0, 3), brush = noise3(vec3(q.z*260.0, length(q.xy)*30.0, atan(q.x, q.y)*3.0));
    if (id < 2.5){ m.alb = vec3(1.0, 0.76, 0.33)*(0.94 + 0.1*fine); m.rough = 0.05 + 0.05*fine + 0.035*brush; }
    else { m.alb = vec3(0.88, 0.87, 0.85)*(0.95 + 0.08*fine); m.rough = 0.05 + 0.05*fine; }
    m.metal = 1.0;
    // seen in a mirror (floor, or another part of the ring) the metal gets no second bounce: give it the tent's average glow instead
    if (BOUNCE == 1) m.emit = m.alb*vec3(0.3, 0.3, 0.32)*(0.35 + 0.65*smoothstep(-0.5, 0.8, n.y))*uP[3];
  } else {
    m.ior = 2.417; m.disp = uP[6]; m.alb = vec3(1.0); m.spec = 1.0; m.absorb = vec3(0.004, 0.004, 0.006);
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS side
const STONE = [0, 1.045 + 1.46, 0];
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const orbit = (r, a, y, tgt) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const P = (t, o = {}) => [t, o.turn ?? 0.7, o.spin ?? 0.2 * t, o.tent ?? 1, o.key ?? 1, o.caus ?? 1, o.disp ?? 0.085];

// 4-point star flare (jewellery-ad glint)
function flare(ctx, x, y, size, a, col = '#ffffff') {
  if (a <= 0.01) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= a; ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.3); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, size * 0.3, 0, TAU); ctx.fill();
  for (const r of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const L = r % (Math.PI / 2) === 0 ? size : size * 0.4;
    ctx.save(); ctx.rotate(r + 0.12); const lg = ctx.createLinearGradient(-L, 0, L, 0);
    lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, col); lg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(0, -size * 0.03); ctx.lineTo(L, 0); ctx.lineTo(0, size * 0.03); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
// glints that bloom and die on the crown of the stone
function flares(ctx, t, n, seed, scale = 1) {
  for (let i = 0; i < n; i++) {
    const ph = t * 0.8 + i * 0.41 + seed;
    const a = Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 8);
    const k = Math.floor(ph) + i * 17;
    const h = (m) => ((Math.sin((k + 1) * 12.9898 * m + seed * 78.233) * 43758.5453) % 1 + 1) % 1;
    const q = project([STONE[0] + (h(1) - 0.5) * 0.6, STONE[1] + 0.02 + h(2) * 0.05, STONE[2] + (h(3) - 0.5) * 0.6]);
    flare(ctx, q[0], q[1], (60 + 70 * h(4)) * scale, a * 0.9, i % 3 ? '#ffffff' : '#ffe9c4');
  }
}

// 1. macro: the stone fills the frame, focus racks from the near shoulder onto the crown
RLKIT.scenes.macro = {
  gl(sc, t, lt) {
    const k = E(lt, 0, 3.6), r = 6.6 - 0.9 * k;
    const pos = orbit(r, 0.62 - 0.3 * k, 3.75 - 0.25 * k, STONE), tgt = [0, STONE[1] - 0.12, 0];
    const f = dist3(pos, tgt);
    return { cam: { pos, tgt, fov: 24, aper: 0.075, focus: f - 1.7 * (1 - E(lt, 0.25, 1.9)) },
      P: P(t, { turn: 0.95 + 0.12 * lt, spin: 0.35 * t, key: 0.55 + 0.45 * E(lt, 0, 1.4), tent: 0.45 + 0.6 * E(lt, 0, 1.6) }) };
  },
  ui(ctx, sc, t, lt) { ctx.save(); ctx.globalAlpha *= E(lt, 1.2, 2.0); flares(ctx, t, 4, 2, 1.5); ctx.restore(); },
  review: (sc) => [0.4, 1.4, 2.8],
};
// 2. orbit: low and close, the camera swings round the head while the tent turns and the fire flickers
RLKIT.scenes.orbit = {
  gl(sc, t, lt) {
    const k = E(lt, -0.4, 3.6), tgt = [0, 2.2, 0];
    const pos = orbit(8.4 - 0.6 * k, -0.95 + 0.85 * k, 2.5 + 0.7 * k, tgt);
    return { cam: { pos, tgt, fov: 26, aper: 0.05, focus: dist3(pos, STONE) }, P: P(t, { turn: 0.6 + 0.06 * lt, spin: 0.6 * t, tent: 1.7, disp: 0.1 }) };
  },
  ui(ctx, sc, t) { flares(ctx, t, 5, 5, 1.1); },
  review: (sc) => [sc.T.at + 0.8, sc.T.at + 2.6],
};
// 3. hero: the whole ring on the stone floor, slow pull-back, title
RLKIT.scenes.hero = {
  gl(sc, t, lt) {
    const k = ease.out(clamp(lt / 3.4)), tgt = [0, 1.55, 0];
    const pos = orbit(12.6 + 1.6 * k, 0.28 - 0.2 * k, 2.9 - 0.3 * k, tgt);
    return { cam: { pos, tgt, fov: 26, aper: 0.04, focus: dist3(pos, STONE) }, P: P(t, { turn: 0.5 + 0.11 * lt, spin: 0.3 * t, tent: 1.9 }) };
  },
  ui(ctx, sc, t) {
    const t0 = sc.T.at + 0.7;
    title(ctx, t, t0, DURATION + 1, 'Solitaire', W / 2, 300, 132, { font: 'DM Serif Display', weight: 400, col: '#fff6e6' });
    // hairline rule that draws out from the centre
    const k = ease.out(clamp(inv(t0 + 0.3, t0 + 1.2, t)));
    if (k > 0) { ctx.save(); ctx.globalAlpha *= 0.8 * k; ctx.fillStyle = RLKIT.accent; ctx.fillRect(W / 2 - 170 * k, 392, 340 * k, 2); ctx.restore(); }
    title(ctx, t, t0 + 0.5, DURATION + 1, 'RENDERED ENTIRELY IN CODE', W / 2, 440, 32, { weight: 600, ls: '9px', col: RLKIT.accent });
    flares(ctx, t, 4, 9, 0.75);
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.at + 2.4, DURATION - 0.1],
};
