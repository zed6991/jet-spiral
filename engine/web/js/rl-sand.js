// Real kit: "Why Every Sand Pile Has the Same Slope" (shorts/sand-slope). Two worlds in one raymarcher:
//  uScene 0  tabletop: an oiled oak table (planks, seams, grain, stray grains), a cone of dry sand with an angle of repose
//            of ~34 deg poured from a thin falling stream, an avalanche lobe that slides down one face, and a wet sandcastle
//            (bucket-moulded towers with strata ridges and crenellations) on a wet mound.
//  uScene 1  macro: a packed bed of rough, irregular sand grains on a 34 deg slope (randomised per cell: size, shape,
//            mineral colour, pits), a hero grain, and optional capillary water bridges between neighbours (dielectric).
// Scale: scene 0, 1 unit = 10 cm; scene 1, 1 unit ~ 0.5 mm. Illustrative.
'use strict';
RLKIT.accent = '#7fe3ff';
RLKIT.spp = 12;
RLKIT.shutter = 0.5;
RLKIT.expo = 1.5;
RLKIT.look = { bloom: 0.4, vig: 0.3, grain: 0.018, sat: 1.06, fill: 7.0, backdrop: [0.3, 0.33, 0.4] };
RLKIT.glsl = `
#define MAXT 50.0
#define STEPS 230
// uP: 0 t, 1 pile height, 2 slope (tan), 3 stream, 4 avalanche lobe position (0..1.1), 5 castle, 6 wet (macro), 7 lobe amp
// uV: 0 hero grain (macro, local coords) xyz + radius
const float SL = 0.5934;            // 34 deg in radians: the macro bed is tilted by this
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  dist = 40.0;
  if (i == 0){ L = normalize(vec3(-0.55, 0.85, 0.5)); col = vec3(3.2, 2.95, 2.55); soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.35, 0.35)); col = vec3(0.55, 0.7, 1.0); soft = 8.0; }
  else { L = normalize(vec3(0.2, 0.5, -1.0)); col = vec3(1.6, 1.35, 1.0); soft = 9.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.034, 0.042)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.025, 0.028, 0.036), vec3(0.09, 0.1, 0.13), smoothstep(-0.2, 0.6, d.y));
  if (BOUNCE == 1){                                  // softboxes only in reflections
    c += vec3(2.4, 2.3, 2.1)*smoothstep(0.7, 0.9, d.y);
    c += vec3(1.6, 1.55, 1.45)*smoothstep(0.93, 0.97, dot(d, normalize(vec3(-0.6, 0.5, 0.6))));
  }
  if (uScene == 1) c += vec3(0.22, 0.21, 0.2)*smoothstep(-0.2, 0.8, d.y);
  return c;
}
// ---------------------------------------------------------------- scene 0: table, pile, stream, castle
float lobe(vec3 p, float r, float rb){
  if (uP[7] < 0.001) return 0.0;
  float a = atan(p.x, p.z) - 0.35;                   // the face turned to camera
  a = mod(a + PI, TAU) - PI;
  float sec = smoothstep(0.75, 0.15, abs(a));
  float u = r/max(rb, 0.01), k = uP[4];
  float bump = exp(-pow((u - k)/0.13, 2.0))*0.16;                       // the sliding tongue of sand
  float scar = -0.04*smoothstep(k, k - 0.25, u)*smoothstep(0.0, 0.2, u)*step(0.0, k);   // the face it left behind
  return uP[7]*sec*(bump + scar)*(1.0 + 0.6*noise3(vec3(a*6.0, u*9.0, 1.0)));
}
float pileD(vec3 p){
  float h = uP[1]; if (h < 0.01) return 1e5;
  float s = uP[2], r = length(p.xz), rb = h/s;
  float ys = h - r*s;
  ys = mix(ys, h - 0.06 - r*r*s*s*1.4, smoothstep(0.12, 0.0, r*s)) ;  // soft rounded tip under the stream
  ys += lobe(p, r, rb);
  ys += 0.012*(noise3(p*vec3(6.0, 2.0, 6.0)) - 0.5);                 // gentle ripples
  ys += 0.02*smoothstep(rb*0.8, rb*1.05, r)*(noise3(p*4.0) - 0.5);   // ragged toe
  float d = (p.y - ys)/sqrt(1.0 + s*s*1.6);
  return max(d, -p.y - 0.01);
}
float streamD(vec3 p){
  if (uP[3] < 0.01) return 1e5;
  float top = 9.0, bot = uP[1] - 0.04;
  if (p.y < bot - 0.1) return 1e5;
  float y = p.y;
  float nk = noise3(vec3(p.x*30.0, y*16.0 + uP[0]*38.0, p.z*30.0));
  float r = 0.016*uP[3]*(0.45 + 1.0*nk)*(1.0 + 0.6*smoothstep(bot + 0.25, bot, y));
  vec2 c = vec2(0.01*sin(y*3.0 + uP[0]*5.0), 0.0);
  float d = length(p.xz - c) - r;
  return max(d, max(y - top, bot - y));
}
float bucketTower(vec3 p, float r, float h){
  // truncated cone from a bucket mould: wider at the bottom, horizontal ridges from the bucket's rings
  float rr = r*(1.0 + 0.16*(1.0 - p.y/h));
  float d = max(length(p.xz) - rr, abs(p.y - h*0.5) - h*0.5);
  d -= 0.012*smoothstep(0.35, 0.5, abs(fract(p.y*7.0) - 0.5));                       // bucket rings
  // crenellations on the rim: alternating notches cut into the top
  float a = atan(p.z, p.x), sa = abs(fract(a*8.0/TAU) - 0.5) - 0.25;
  float notch = max(h - 0.13 - p.y, sa*rr*TAU/8.0);
  d = max(d, -notch);
  return d;
}
float castleD(vec3 p){
  if (uP[5] < 0.5) return 1e5;
  float mound = (p.y - 0.18*exp(-dot(p.xz, p.xz)/7.0) + 0.0)*0.8;
  mound = max(mound, length(p.xz) - 3.4);
  float d = bucketTower(p - vec3(0.0, 0.0, -0.1), 0.62, 1.55);
  for (int i = 0; i < 4; i++){
    float a = float(i)*TAU/4.0 + 0.785;
    d = min(d, bucketTower(p - vec3(cos(a)*1.45, 0.0, sin(a)*1.45 - 0.1), 0.34, 0.95));
  }
  // walls between the corner towers
  vec3 q = p - vec3(0.0, 0.0, -0.1); q.xz = abs(q.xz);
  float wall = min(sdBox(q - vec3(1.03, 0.32, 0.0), vec3(0.09, 0.32, 1.03)), sdBox(q - vec3(0.0, 0.32, 1.03), vec3(1.03, 0.32, 0.09)));
  wall = max(wall, -sdBox(q - vec3(0.0, 0.38, 1.03), vec3(0.18, 0.26, 0.3)));    // gateways
  d = min(d, wall);
  d += 0.008*(fbm3(p*14.0, 2) - 0.5);                                            // crumbly surface
  return smin(d, mound, 0.12);
}
float tableD(vec3 p){
  float seam = smoothstep(0.02, 0.0, abs(fract(p.z/1.45 + 0.5) - 0.5)*1.45)*0.02;
  return max(p.y + seam, abs(p.x) - 14.0);
}
vec2 map0(vec3 p){
  vec2 r = vec2(tableD(p), 1.0);
  r = opU(r, vec2(pileD(p), 2.0));
  r = opU(r, vec2(streamD(p), 3.0));
  r = opU(r, vec2(castleD(p), 4.0));
  return r;
}
// ---------------------------------------------------------------- scene 1: grain bed
vec3 grainC(ivec3 c, out float rad, out float hh){
  hh = h3(c);
  vec3 o = vec3(h3(c + ivec3(11, 3, 7)), h3(c + ivec3(5, 17, 2)), h3(c + ivec3(23, 1, 13))) - 0.5;
  rad = 0.31 + 0.15*h3(c + ivec3(7, 29, 3));
  return vec3(c) + 0.5 + o*0.36;
}
float rock(vec3 q, ivec3 c, float rad){
  vec3 ax = 0.8 + 0.42*vec3(h3(c + ivec3(1, 2, 3)), h3(c + ivec3(4, 5, 6)), h3(c + ivec3(7, 8, 9)));
  q.xy = rot(h3(c + ivec3(3, 3, 9))*TAU)*q.xy; q.yz = rot(h3(c + ivec3(9, 2, 4))*TAU)*q.yz;
  vec3 s = q/ax;
  float d = (length(s) - rad)*min(ax.x, min(ax.y, ax.z));
  // a couple of flat-ish fracture faces: angular, not round
  vec3 n1 = normalize(vec3(h3(c + ivec3(2, 9, 1)), h3(c + ivec3(6, 1, 8)), h3(c + ivec3(1, 7, 5))) - 0.5);
  vec3 n2 = normalize(vec3(h3(c + ivec3(8, 3, 6)), h3(c + ivec3(2, 6, 9)), h3(c + ivec3(9, 4, 2))) - 0.5);
  vec3 n3 = normalize(vec3(h3(c + ivec3(4, 8, 3)), h3(c + ivec3(7, 7, 1)), h3(c + ivec3(3, 5, 8))) - 0.5);
  d = max(d, dot(q, n1) - rad*0.72);
  d = max(d, dot(q, n2) - rad*0.8);
  d = max(d, dot(q, n3) - rad*0.86);
  return d;
}
bool inBed(ivec3 c){
  if (c.y > 0 || c.y < -1) return false;
  if (c.y == 0) return h3(c + ivec3(41, 0, 9)) > 0.3;     // ragged top layer
  return true;
}
vec3 toBed(vec3 p){ vec3 q = p; q.xy = rot(SL)*q.xy; return q; }
float D1, D2;
vec2 map1(vec3 p){
  vec3 q = toBed(p);
  ivec3 b = ivec3(floor(q)) - 1;
  float d1 = 1e5, d2 = 1e5;
  for (int k = 0; k < 27; k++){
    ivec3 c = b + ivec3(k % 3, (k / 3) % 3, k / 9);
    if (!inBed(c)) continue;
    float rad, hh; vec3 cc = grainC(c, rad, hh);
    vec3 lq = q - cc;
    if (dot(lq, lq) > 1.2) { float dd = length(lq) - rad*1.25; if (dd < d1){ d2 = d1; d1 = dd; } else d2 = min(d2, dd); continue; }
    float d = rock(lq, c, rad);
    if (d < d1){ d2 = d1; d1 = d; } else d2 = min(d2, d);
  }
  if (d1 < 0.08) d1 += 0.03*(noise3(q*6.0) - 0.5) + 0.008*(noise3(q*26.0) - 0.5);    // pitted, frosted surface
  D1 = d1; D2 = d2;
  vec2 r = vec2(d1, 10.0);
  if (uV[0].w > 0.0){ float hd = rock(q - uV[0].xyz, ivec3(3, 1, 4), uV[0].w); hd += 0.035*(noise3(q*6.0 + 3.0) - 0.5) + 0.01*(noise3(q*24.0) - 0.5); r = opU(r, vec2(hd, 11.0)); }
  if (uP[6] > 0.01 && !SHADOWING){
    float k = 0.2*uP[6];
    float dw = smin(d1, d2, k);
    if (dw < r.x - 0.002) r = vec2(dw, 12.0);
  }
  r = opU(r, vec2(q.y + 0.12 + 0.08*noise3(q*3.0), 10.0));          // packed sand below the top two layers: no gaps to fall through
  return r;
}
vec2 map(vec3 p){ return uScene == 1 ? map1(p) : map0(p); }

vec3 sandCol(float h){
  if (h < 0.08) return vec3(0.4, 0.35, 0.31);             // dark minerals
  if (h < 0.2) return vec3(0.86, 0.84, 0.8);              // clear / white quartz
  if (h < 0.27) return vec3(0.68, 0.42, 0.32);            // pink feldspar
  if (h < 0.33) return vec3(0.45, 0.33, 0.22);            // brown
  return mix(vec3(0.72, 0.56, 0.36), vec3(0.84, 0.7, 0.48), (h - 0.33)/0.67);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){                                             // oak table
    float pl = floor(p.z/1.45 + 0.5), ph = h1(pl*7.0);
    vec3 wp = p*vec3(0.35, 1.0, 3.2) + vec3(ph*40.0, 0.0, 0.0);
    float g = fbm3(vec3(wp.x*0.7, 0.0, wp.z) + vec3(0.0, 0.0, fbm3(p*0.4 + ph, 2)*2.5), 4);
    float rings = 0.5 + 0.5*sin(g*30.0);
    m.alb = mix(vec3(0.1, 0.055, 0.028), vec3(0.26, 0.15, 0.075), rings*0.55 + 0.45*g)*(0.8 + 0.4*ph);
    float seam = smoothstep(0.022, 0.0, abs(fract(p.z/1.45 + 0.5) - 0.5)*1.45);
    m.alb *= 1.0 - 0.85*seam;
    m.rough = 0.32 + 0.25*fbm3(p*2.5, 3) + 0.3*seam;
    // stray grains scattered around the pile toe
    float rb = uP[1]/max(uP[2], 0.1), r = length(p.xz);
    float dens = uP[1] > 0.01 ? exp(-max(r - rb, 0.0)*2.2)*smoothstep(rb*0.7, rb, r) : 0.0;
    if (uP[5] > 0.5) dens = 0.7*exp(-max(r - 3.2, 0.0)*1.5);
    ivec3 c = ivec3(floor(p*vec3(55.0, 1.0, 55.0)));
    vec2 o = vec2(h3(c), h3(c + ivec3(5, 0, 3)));
    vec2 f = fract(p.xz*55.0) - o*0.6 - 0.2;
    if (h3(c + ivec3(9, 0, 1)) < dens*0.8 && length(f) < 0.22){ m.alb = sandCol(h3(c + ivec3(2, 0, 7)))*0.9; m.rough = 0.8; }
  } else if (id < 3.5){                                     // dry sand (pile + stream)
    ivec3 c = ivec3(floor(p*90.0));
    float hc = h3(c);
    vec3 base = sandCol(hc);
    float big = fbm3(p*3.0, 3);
    m.alb = mix(vec3(0.62, 0.45, 0.27), base*0.8, 0.4)*(0.85 + 0.3*big);
    // faint streaks running down the slope from old avalanches
    float a = atan(p.x, p.z);
    m.alb *= 0.93 + 0.12*noise3(vec3(a*14.0, length(p.xz)*0.6, 0.0));
    m.rough = 0.88;
    if (id > 2.5) m.alb *= 0.95;
  } else if (id < 4.5){                                     // wet sand castle
    ivec3 c = ivec3(floor(p*90.0));
    m.alb = mix(vec3(0.44, 0.32, 0.2), sandCol(h3(c))*0.6, 0.35)*(0.85 + 0.25*fbm3(p*4.0, 3));
    m.alb *= 0.9 + 0.1*sin(p.y*44.0 + 3.0*noise3(p*5.0));                     // strata of packed layers
    m.rough = 0.62 - 0.2*smoothstep(0.5, 0.8, fbm3(p*6.0, 2));                 // damp sheen in patches
  } else if (id < 11.5){                                    // grains
    vec3 q = toBed(p);
    ivec3 b = ivec3(floor(q)) - 1, c = b; float best = 1e5;
    for (int k = 0; k < 27; k++){ ivec3 cc = b + ivec3(k % 3, (k / 3) % 3, k / 9); if (!inBed(cc)) continue;
      float rad, h0; vec3 ce = grainC(cc, rad, h0); float d = length(q - ce) - rad; if (d < best){ best = d; c = cc; } }
    float hh = id > 10.5 ? 0.6 : h3(c);
    m.alb = sandCol(hh)*(0.85 + 0.3*noise3(q*5.0));
    m.alb *= 0.8 + 0.2*smoothstep(0.2, 0.7, noise3(q*18.0));                  // dusty pits
    m.rough = hh > 0.08 && hh < 0.2 ? 0.28 : 0.6;
    if (hh > 0.08 && hh < 0.2){ m.sss = 0.6; m.sssCol = vec3(1.0, 0.95, 0.85); }
    if (uP[6] > 0.01){ m.alb *= mix(1.0, 0.62, uP[6]); m.rough = mix(m.rough, 0.15, uP[6]); }
    if (id > 10.5){ m.alb = vec3(0.8, 0.6, 0.36)*(0.75 + 0.45*noise3(q*5.0))*(0.8 + 0.2*smoothstep(0.2, 0.7, noise3(q*18.0))); m.alb = mix(m.alb, vec3(0.45, 0.3, 0.2), 0.4*smoothstep(0.55, 0.75, noise3(q*3.0 + 7.0))); m.rough = 0.55; }
  } else {                                                  // capillary water
    m.alb = vec3(0.62, 0.66, 0.7); m.rough = 0.03; m.spec = 2.0; m.sss = 0.5; m.sssCol = vec3(0.85, 0.95, 1.0);
  }
  return m;
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const AC = RLKIT.accent, WARM = '#ffd38a';
const S34 = Math.tan(34 * Math.PI / 180), SL = 0.5934;
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (r, a, y, tgt) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];
// P: t, h, slope, stream, lobeK, castle, wet, lobeAmp
function TB(t, o = {}) {
  return { P: [t, o.h ?? 0.8, o.s ?? S34, o.stream ?? 1, o.lobe ?? -1, o.castle ?? 0, 0, o.amp ?? 0], V: [[0, 0, 0, 0]], id: 0 };
}
function MC(t, o = {}) { return { P: [t, 0, S34, 0, -1, 0, o.wet ?? 0, 0], V: [o.hero ? [0.2, 0.9, 0.6, 0.34] : [0, 0, 0, 0]], id: 1 }; }
const bedW = (q) => { const c = Math.cos(SL), s = Math.sin(SL); return [c * q[0] - s * q[1], s * q[0] + c * q[1], q[2]]; };   // bed local -> world
// pile height over time while pouring: grows like the cube root of volume poured
const growH = (t, t0, h0, rate) => Math.cbrt(h0 ** 3 + Math.max(0, t - t0) * rate);

// ---- 2D
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(8,10,16,0.6)'); g.addColorStop(1, 'rgba(8,10,16,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
  const b = ctx.createLinearGradient(0, 1360, 0, 1700); b.addColorStop(0, 'rgba(8,10,16,0)'); b.addColorStop(0.5, 'rgba(8,10,16,0.55)'); b.addColorStop(1, 'rgba(8,10,16,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1360, W, 340);
};
function chip(ctx, t, t0, t1, s, x, y, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.4, t))), size = o.size ?? 40;
  ctx.save(); ctx.globalAlpha *= a; font(ctx, size, 700); ctx.letterSpacing = '3px';
  const w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
  ctx.translate(x, y + (1 - k) * 30);
  ctx.fillStyle = 'rgba(8,14,22,0.72)'; ctx.strokeStyle = o.col ?? AC; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = o.col ?? AC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 3);
  ctx.restore();
}
// the slope line + angle arc on the side of the pile facing the camera's right
function slopeMark(ctx, t, t0, t1, h, s, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  const c = RL.cam; const fw = v3.norm(v3.sub(c.tgt, c.pos)); let rt = v3.norm(v3.cross(fw, [0, 1, 0]));
  const side = o.side ?? 1, rb = h / s;
  const A = project([0, h, 0]), B = project([rt[0] * rb * side, 0.0, rt[2] * rb * side]), C = project([rt[0] * rb * 0.35 * side, 0.0, rt[2] * rb * 0.35 * side]);
  const k = ease.out(clamp(inv(t0, t0 + 0.6, t)));
  ctx.save(); ctx.globalAlpha *= a;
  glowLine(ctx, [B, [lerp(B[0], A[0], k), lerp(B[1], A[1], k)]], 1, 6, o.col ?? AC);
  glowLine(ctx, [B, [lerp(B[0], C[0], k), lerp(B[1], C[1], k)]], 1, 4, 'rgba(255,255,255,0.9)');
  const a0 = Math.atan2(C[1] - B[1], C[0] - B[0]), a1 = Math.atan2(A[1] - B[1], A[0] - B[0]);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  const R = o.r ?? 120;
  ctx.strokeStyle = o.col ?? AC; ctx.lineWidth = 5; ctx.shadowColor = o.col ?? AC; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(B[0], B[1], R, a0, a0 + da * k, da < 0); ctx.stroke(); ctx.shadowBlur = 0;
  if (o.label) { const am = a0 + da * 0.5; shadowText(ctx, o.label, B[0] + Math.cos(am) * (R + 70) * (side < 0 ? 1 : 1), B[1] + Math.sin(am) * (R + 60), o.size ?? 54, o.col ?? AC, { weight: 900 }); }
  ctx.restore();
}
function arrow(ctx, a, b, col, k = 1, w = 7) { glowLine(ctx, [a, [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]], 1, w, col, { head: true }); }

// ---------------------------------------------------------------- scenes
const HOOK_T = [0, 0.45, 0];
let H_HOOK_END = 0.8;
RLKIT.scenes.hook = {
  prep(sc) { H_HOOK_END = growH(sc.T.end, 0, 0.32, 0.05); },
  sfx(sc, S) { S('pour', 0.0); S('stamp', T('strange') + 0.05); S('riser', T('same slope') - 0.5); S('ding', T('same slope') + 0.1, { gain: -4 }); },
  gl(sc, t) { const k = E(t, 0, sc.T.end + 0.5), h = growH(t, 0, 0.32, 0.05);
    return { cam: cam(lerp3(orb(5.6, 0.55, 1.9, HOOK_T), orb(5.0, 0.4, 1.6, HOOK_T), k), HOOK_T, 34, 0.02), ...TB(t, { h }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, T('The pile') - 0.1, 'POUR SAND…', W / 2, 300, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('The pile') - 0.05, sc.T.end + 0.1, 'SAME SLOPE', W / 2, 300, 130, { col: AC, barCol: AC, stagger: 0.03 });
    chip(ctx, t, T('always') - 0.05, sc.T.end + 0.1, 'EVERY TIME', W / 2, 430, { size: 38 });
    const h = growH(t, 0, 0.32, 0.05); slopeMark(ctx, t, T('same slope') - 0.1, sc.T.end + 0.2, h, S34, { r: 90 });
  },
};
RLKIT.scenes.grow = {
  sfx(sc, S) { S('pour', sc.T.at, { gain: -2 }); S('blip', T('bigger')); S('stamp', T('slope stays') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), h = growH(t, sc.T.at, H_HOOK_END, 0.25);
    const tg = [0, 0.5 + 0.25 * k, 0];
    return { cam: cam(lerp3(orb(9.5, 0.1, 1.6, tg), orb(12.0, -0.05, 1.9, tg), k), tg, 30, 0.01), ...TB(t, { h }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('slope stays') - 0.1, 'BIGGER…', W / 2, 300, 130, { stagger: 0.03 });
    kinetic(ctx, t, T('slope stays') - 0.05, sc.T.end + 0.1, 'SAME ANGLE', W / 2, 300, 130, { col: AC, barCol: AC, stagger: 0.03 });
    const h = growH(t, sc.T.at, H_HOOK_END, 0.25);
    slopeMark(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, h, S34, { r: 110 });
    slopeMark(ctx, t, sc.T.at + 0.35, sc.T.end + 0.2, h, S34, { r: 110, side: -1, col: '#ffffff' });
    chip(ctx, t, T('Why') - 0.05, sc.T.end + 0.1, 'WHY?', W / 2, 440, { size: 46, col: WARM });
  },
};
const MAC_T = [0, 0.6, 0];
RLKIT.scenes.grains = {
  sfx(sc, S) { S('whoosh', sc.T.at - 0.1); S('grain', T('tiny') - 0.05); S('stamp', T('rock') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    return { cam: cam(lerp3([3.2, 6.6, 6.8], [2.4, 4.0, 4.6], k), lerp3([0.2, 0.6, 0.6], [0.0, 0.7, 0.4], k), 36, 0.03), ...MC(t, { hero: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('Each') - 0.1, 'ZOOM IN', W / 2, 300, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('Each') - 0.05, sc.T.end + 0.1, 'TINY ROUGH ROCKS', W / 2, 300, 104, { col: WARM, barCol: WARM, stagger: 0.025 });
    title(ctx, t, sc.T.at + 0.3, sc.T.end, 'MAGNIFIED · ILLUSTRATION', W / 2, 420, 30, { weight: 600, ls: '4px', col: 'rgba(255,255,255,0.82)' });
  },
};
const HERO = bedW([0.2, 0.98, 0.6]);
RLKIT.scenes.friction = {
  sfx(sc, S) { S('grain', sc.T.at + 0.2); S('blip', T('friction') - 0.05); S('ding', T('in place') + 0.05, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), tg = [HERO[0] - 0.3, HERO[1] - 0.2, HERO[2]];
    return { cam: cam(lerp3([HERO[0] - 0.9, HERO[1] + 1.5, HERO[2] + 4.6], [HERO[0] - 0.4, HERO[1] + 1.3, HERO[2] + 3.8], k), tg, 34, 0.02), ...MC(t, { hero: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'FRICTION HOLDS', W / 2, 300, 110, { stagger: 0.028 });
    const g = project(HERO), gd = project([HERO[0], HERO[1] - 0.9, HERO[2]]);
    const dn = bedW([-0.9, 0, 0]), fr = project([HERO[0] - dn[0], HERO[1] - dn[1], HERO[2]]), dd = project([HERO[0] + dn[0], HERO[1] + dn[1], HERO[2]]);
    const k1 = ease.out(clamp(inv(sc.T.at + 0.3, sc.T.at + 0.9, t))), k2 = ease.out(clamp(inv(T('friction') - 0.1, T('friction') + 0.5, t)));
    const a = fade(t, sc.T.at + 0.3, sc.T.end + 0.2);
    ctx.save(); ctx.globalAlpha *= a;
    arrow(ctx, g, gd, '#ff8a6b', k1); arrow(ctx, g, fr, AC, k2);
    ctx.restore();
    pin3(ctx, t, sc.T.at + 0.5, sc.T.end + 0.2, [HERO[0], HERO[1] - 0.9, HERO[2]], 'gravity pulls', { dx: -260, dy: -60, below: true, size: 38, col: '#ff8a6b' });
    pin3(ctx, t, T('friction') + 0.1, sc.T.end + 0.2, [HERO[0] - dn[0], HERO[1] - dn[1], HERO[2]], 'friction grips', { dx: 170, dy: -110, size: 38, col: AC });
  },
};
// avalanche: the face over-steepens under the stream, then a tongue of sand slides off and the slope relaxes
let AV0 = 0;
RLKIT.scenes.avalanche = {
  prep(sc) { AV0 = T('A little') - 0.1; },
  sfx(sc, S) { S('pour', sc.T.at, { gain: -4 }); S('riser', T('too steep') - 0.45); S('stamp', T('gravity wins') + 0.05); S('slide', AV0); S('slide', AV0 + 0.9, { gain: -6 }); S('ding', T('gentle') + 0.05, { gain: -3 }); S('whoosh', T('gentle') + 0.8, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    const steep = E(t, sc.T.at, AV0), relax = E(t, AV0 + 0.2, AV0 + 1.7), s = S34 * (1 + 0.24 * steep * (1 - relax));
    const lobeK = t < AV0 ? -1 : 1.15 * ease.out(clamp((t - AV0) / 1.7)), amp = t < AV0 ? 0 : 1 - clamp((t - AV0 - 1.6) / 1.0);
    const h = 1.1, tg = [0.2, 0.45, 0];
    return { cam: cam(lerp3(orb(8.4, 0.55, 1.8, tg), orb(7.4, 0.42, 1.5, tg), k), tg, 34, 0.02), ...TB(t, { h, s, lobe: lobeK, amp }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('gravity wins') - 0.1, 'TOO STEEP?', W / 2, 300, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('gravity wins') - 0.05, sc.T.end + 0.1, 'GRAVITY WINS', W / 2, 300, 120, { col: '#ff8a6b', barCol: '#ff8a6b', stagger: 0.03 });
    chip(ctx, t, AV0, T('gentle') - 0.1, 'MINI AVALANCHE', W / 2, 430, { size: 38, col: WARM });
    chip(ctx, t, T('gentle') - 0.05, sc.T.end + 0.1, 'SLOPE RESETS', W / 2, 430, { size: 38 });
    if (t > AV0) {                                                    // arrow riding down the face with the tongue of sand
      const h = 1.1, s = S34, rb = h / s, dir = [Math.sin(0.35), 0, Math.cos(0.35)], kk = 1.15 * ease.out(clamp((t - AV0) / 1.7));
      const pt = (u) => project([dir[0] * rb * u, h - rb * u * s + 0.08, dir[2] * rb * u]);
      const pts = []; for (let u = Math.max(0.12, kk - 0.45); u <= Math.min(kk, 1.0); u += 0.05) pts.push(pt(u));
      if (pts.length > 1) glowLine(ctx, pts, 1, 7, WARM, { head: true, alpha: fade(t, AV0, sc.T.end + 0.1) });
    }
  },
};
RLKIT.scenes.degrees = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('riser', T('thirty-four') - 0.5); S('stamp', T('degrees') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), tg = [0, 0.9, 0];
    return { cam: cam(lerp3([0.0, 0.7, 17.0], [0.0, 0.65, 16.0], k), tg, 26, 0.0), ...TB(t, { h: 1.0, stream: 0.7 }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'DRY SAND', W / 2, 290, 74, { ls: '6px' });
    const t0 = T('thirty-four') - 0.3;
    counter(ctx, t, t0, sc.T.end + 0.1, 0, 34, W / 2, 440, 150, (v) => `~${Math.round(v)}°`, { dur: 0.9, col: AC });
    slopeMark(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, 1.0, S34, { r: 130, label: '34°', size: 50 });
    title(ctx, t, T('degrees') + 0.2, sc.T.end + 0.1, 'THE ANGLE OF REPOSE', W / 2, 1290, 40, { weight: 700, ls: '4px', col: WARM });
  },
};
RLKIT.scenes.wet = {
  sfx(sc, S) { S('drip', sc.T.at + 0.2); S('drip', T('water') + 0.1, { gain: -4 }); S('ding', T('bridges') + 0.05); S('blip', T('glue') - 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), w = E(t, sc.T.at + 0.1, T('bridges') + 0.3);
    return { cam: cam(lerp3([HERO[0] - 1.4, HERO[1] + 2.6, HERO[2] + 3.2], [HERO[0] - 1.0, HERO[1] + 2.0, HERO[2] + 2.5], k), [HERO[0] - 0.2, HERO[1] - 0.3, HERO[2] - 0.2], 34, 0.02), ...MC(t, { wet: w }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('bridges') - 0.15, 'ADD WATER', W / 2, 300, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('bridges') - 0.1, sc.T.end + 0.1, 'WATER BRIDGES', W / 2, 300, 110, { col: AC, barCol: AC, stagger: 0.028 });
    title(ctx, t, T('glue') - 0.1, sc.T.end + 0.1, 'they pull grains together', W / 2, 420, 46, { weight: 600 });
  },
};
const CAS_T = [0, 0.8, 0];
RLKIT.scenes.castle = {
  sfx(sc, S) { S('pat', sc.T.at + 0.1); S('stamp', T('sandcastles') + 0.05); S('ding', T('stand') + 0.1, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    return { cam: cam(lerp3(orb(9.6, 0.75, 2.3, CAS_T), orb(8.4, 0.45, 1.7, CAS_T), k), CAS_T, 34, 0.02), ...TB(t, { h: 0, stream: 0, castle: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'SANDCASTLES', W / 2, 300, 124, { col: WARM, barCol: WARM, stagger: 0.03 });
    chip(ctx, t, T('stand') - 0.1, sc.T.end + 0.1, 'WALLS STEEPER THAN 34°', W / 2, 430, { size: 34 });
  },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('pour', sc.T.at); S('riser', T('tug') - 0.5); S('ding', T('war') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, DURATION), h = growH(t, sc.T.at, 0.3, 0.06);
    return { cam: cam(lerp3(orb(5.0, 0.4, 1.6, HOOK_T), orb(5.6, 0.55, 1.9, HOOK_T), k), HOOK_T, 34, 0.02), ...TB(t, { h }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'A QUIET', W / 2, 270, 96, { bar: false });
    kinetic(ctx, t, T('tug') - 0.1, DURATION + 1, 'TUG OF WAR', W / 2, 400, 130, { col: AC, barCol: AC, stagger: 0.03 });
    const h = growH(t, sc.T.at, 0.3, 0.06); slopeMark(ctx, t, T('tug') + 0.1, DURATION + 1, h, S34, { r: 90 });
  },
};
