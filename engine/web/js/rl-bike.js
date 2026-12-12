// Real kit: "Why does a bike tick when you stop pedalling?" in the cardboard-diorama look (needs kitLibs ["cardkit"]).
// Mode 0: a cardboard bicycle wheel on a cardboard stand (tyre, rim with a coral sticker, bamboo-skewer spokes, kraft hub,
//         teal cassette that only turns while pedalling).
// Mode 1: the freehub laid flat on the cutting mat: coral ratchet ring with 21 slanted teeth on its inside (pocket radius
//         RP, crest RC), yellow pawl carrier with a teal sprocket on top (the part the pedals turn), three off-white
//         hinged pawls on dowel pins, each pushed out by a red zigzag paper spring. All 3 pawls engage together (21/3).
// World: mat at y = 0, top view x right, z toward camera. Angles theta = atan(z, x) (clockwise on screen from above).
// uP: 0 mode, 1 wheel angle, 2 carrier angle, 3 ring angle, 4..6 pawl lift angles, 7 steep-face highlight, 8 pawl highlight.
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.3;
RLKIT.look = { bloom: 0.22, vig: 0.22, grain: 0.02, sat: 1.06 };

const BK = { RO: 1.25, RP: 1.0, RC: 0.86, TH: 0.07, NT: 21, RCAR: 0.7, RPV: 0.74, LP: 0.34, TIPR: 0.03, F0: 0.86, AMIN: 0.0, AMAX: 0.55, WY: 1.62 };
BK.PITCH = TAU / BK.NT;

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 260
const int NLIGHT = 3;
const float RO = 1.25, RP = 1.0, RC = 0.86, TH = 0.07, NT = 21.0, RCAR = 0.7, RPV = 0.74, LP = 0.34, TIPR = 0.03, PR = 0.055;
const float WY = 1.62;

void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (i == 0){ L = normalize(vec3(-0.5, 0.95, 0.35)); col = vec3(4.0, 3.65, 3.1); dist = 40.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.55, 0.85, -0.2)); col = vec3(0.5, 0.58, 0.75); dist = 40.0; soft = 24.0; }
  else { L = normalize(vec3(0.1, 0.85, -0.5)); col = vec3(0.55, 0.45, 0.32); dist = 40.0; soft = 24.0; }
}
vec3 ambient(vec3 n){ return vec3(0.2, 0.17, 0.14)*(0.55 + 0.45*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.07, 0.055, 0.04), vec3(0.34, 0.29, 0.23), smoothstep(-0.2, 0.8, d.y));
  if (BOUNCE == 1) c += vec3(2.6, 2.3, 1.9)*smoothstep(0.84, 0.92, dot(d, normalize(vec3(-0.5, 0.95, 0.35))));
  return c;
}
${CARD.glsl}
vec2 rotv(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
float sdSeg2(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h); }
float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2){
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2, v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0*clamp(dot(v0, e0)/dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1*clamp(dot(v1, e1)/dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2*clamp(dot(v2, e2)/dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x*e2.y - e0.y*e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s*(v0.x*e0.y - v0.y*e0.x)), vec2(dot(pq1, pq1), s*(v1.x*e1.y - v1.y*e1.x))), vec2(dot(pq2, pq2), s*(v2.x*e2.y - v2.y*e2.x)));
  return -sqrt(d.x)*sign(d.y);
}
// ---------------- mode 1: freehub diorama
float ringHole(vec2 q){
  float r = length(q), th = atan(q.y, q.x), pitch = TAU/NT;
  float k0 = floor(th/pitch), hole = r - RC;
  for (int j = -1; j <= 1; j++){
    float a0 = (k0 + float(j))*pitch, a1 = a0 + pitch;
    vec2 A = RC*vec2(cos(a0), sin(a0)), B = RP*vec2(cos(a1), sin(a1)), C = (RC - 0.04)*vec2(cos(a1), sin(a1));
    hole = min(hole, sdTri(q, A, B, C));
  }
  return hole;
}
float ring2(vec2 xz){ vec2 q = rotv(xz, -uP[3]); return max(length(q) - RO, -ringHole(q)); }
void pawlFrame(int i, out vec2 P, out vec2 U, out vec2 N){
  float ph = uP[2] + float(i)*TAU/3.0, al = uP[4 + i];
  vec2 rr = vec2(cos(ph), sin(ph)), tt = vec2(-sin(ph), cos(ph));
  P = RPV*rr; U = cos(al)*tt + sin(al)*rr; N = -sin(al)*tt + cos(al)*rr;
}
float pawl2(vec2 xz, int i){
  vec2 P, U, N; pawlFrame(i, P, U, N);
  vec2 pa = xz - P, ba = U*LP; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0);
  return (length(pa - ba*h) - mix(PR, TIPR, h))*0.9;
}
float spring2(vec2 xz, int i){
  vec2 P, U, N; pawlFrame(i, P, U, N);
  vec2 mid = P + 0.2*U, b = mid - N*0.04, a = normalize(mid)*(RCAR - 0.015);
  vec2 e = b - a; float L = max(length(e), 1e-3); e /= L; vec2 w = vec2(-e.y, e.x);
  float s = dot(xz - a, e), q = dot(xz - a, w);
  float wave = 0.022*(abs(fract(s/L*3.5) - 0.5)*4.0 - 1.0);
  return max(abs(q - wave)*0.45 - 0.005, abs(s - L*0.5) - L*0.5);
}
float car2(vec2 xz){
  float d = length(xz) - RCAR;
  for (int i = 0; i < 3; i++){ float ph = uP[2] + float(i)*TAU/3.0; d = min(d, length(xz - RPV*vec2(cos(ph), sin(ph))) - 0.085); }
  return d;
}
float sprocket2(vec2 xz){
  vec2 q = rotv(xz, -uP[2]); float r = length(q), a = atan(q.y, q.x);
  float d = (r - 0.38 - 0.05*smoothstep(-0.35, 0.35, cos(16.0*a)))*0.75;
  return max(d, -(r - 0.12));
}
vec2 mapHub(vec3 p){
  vec2 r = vec2(1e5, 0.0);
  float bound = max(length(p.xz) - RO - 0.02, p.y - 0.34);
  if (bound > 0.06) return vec2(bound, 3.0);
  float yc = p.y - TH*0.5;
  r = opU(r, vec2(extrude(ring2(p.xz), yc, TH*0.5), 3.0));
  r = opU(r, vec2(extrude(car2(p.xz), yc, TH*0.5), 4.0));
  for (int i = 0; i < 3; i++){
    r = opU(r, vec2(extrude(pawl2(p.xz, i), yc, TH*0.5), 5.0));
    vec2 P, U, N; pawlFrame(i, P, U, N);
    r = opU(r, vec2(extrude(length(p.xz - P) - 0.024, p.y - (TH + 0.035)*0.5, (TH + 0.035)*0.5), 6.0));
    r = opU(r, vec2(extrude(spring2(p.xz, i), p.y - TH*0.45, TH*0.38), 7.0));
  }
  r = opU(r, vec2(extrude(sprocket2(p.xz), p.y - TH - 0.0225, 0.0225), 8.0));
  float rr = length(p.xz);
  r = opU(r, vec2(extrude(abs(rr - 0.09) - 0.017, p.y - 0.16, 0.16), 9.0));
  return r;
}
// ---------------- mode 0: wheel on a stand
float gear2(vec2 q, float r0, float n, float h){ float r = length(q), a = atan(q.y, q.x); return (r - r0 - h*smoothstep(-0.35, 0.35, cos(n*a)))*0.75; }
vec2 mapWheel(vec3 p){
  vec3 q = p - vec3(0.0, WY, 0.0);
  float bound = sdBox(q - vec3(0.0, -0.05, 0.0), vec3(1.62, 1.68, 0.5));
  if (bound > 0.08) return vec2(bound, 10.0);
  vec2 r = vec2(1e5, 0.0);
  float rr = length(q.xy);
  r = opU(r, vec2(sdRBox2(vec2(rr - 1.48, q.z), vec2(0.075, 0.065), 0.05), 10.0));
  r = opU(r, vec2(sdRBox2(vec2(rr - 1.36, q.z), vec2(0.055, 0.035), 0.01), 11.0));
  if (rr < 1.36){
    float sec = TAU/16.0, a = atan(q.y, q.x) - uP[1], k = floor(a/sec + 0.5), a2 = a - k*sec;
    vec2 l = rr*vec2(cos(a2), sin(a2));
    float zo = 0.06*(mod(k, 2.0)*2.0 - 1.0)*(1.0 - clamp(l.x/1.32, 0.0, 1.0));
    float dx = max(max(0.12 - l.x, l.x - 1.33), 0.0);
    r = opU(r, vec2((length(vec3(dx, l.y, q.z - zo)) - 0.014)*0.9, 12.0));
  } else r = opU(r, vec2(rr - 1.3, 12.0));
  float hub = extrude(rr - 0.11, q.z, 0.15) - 0.01;
  hub = min(hub, extrude(rr - 0.19, abs(q.z) - 0.075, 0.012));
  r = opU(r, vec2(hub, 13.0));
  vec2 cq = rotv(q.xy, -uP[2]);
  r = opU(r, vec2(extrude(max(gear2(cq, 0.27, 22.0, 0.035), -(rr - 0.05)), q.z - 0.22, 0.022), 14.0));
  r = opU(r, vec2(extrude(gear2(cq, 0.2, 16.0, 0.03), q.z - 0.27, 0.02), 14.0));
  r = opU(r, vec2(extrude(rr - 0.035, q.z, 0.45), 6.0));
  for (int s = -1; s <= 1; s += 2){
    float zc = float(s)*0.42;
    float d2 = min(sdSeg2(q.xy, vec2(0.0), vec2(-0.95, -WY + 0.02)), sdSeg2(q.xy, vec2(0.0), vec2(0.95, -WY + 0.02))) - 0.065;
    d2 = min(d2, max(abs(q.y + WY - 0.06) - 0.06, abs(q.x) - 1.12));
    r = opU(r, vec2(extrude(d2, q.z - zc, 0.025), 15.0));
  }
  return r;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 7.0, 2.0));
  return opU(r, uP[0] < 0.5 ? mapWheel(p) : mapHub(p));
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5) return matCutting(p);
  if (id < 2.5) return matBackdrop(p);
  if (id < 3.5){
    vec2 q = rotv(p.xz, -uP[3]); float r = length(q), th = atan(q.y, q.x), pitch = TAU/NT;
    float ab = floor(th/pitch + 0.5)*pitch;
    float ds = sdSeg2(q, RC*vec2(cos(ab), sin(ab)), RP*vec2(cos(ab), sin(ab)));
    float hi = uP[7]*(1.0 - smoothstep(0.022, 0.032, ds))*step(r, RP + 0.01);
    if (n.y > 0.55){
      m = paintMat(p, n, vec3(0.92, 0.33, 0.22), 2.0, 0.0, TH);
      m.alb = mix(m.alb, vec3(1.0, 0.86, 0.3), hi);
      float rim = 1.0 - smoothstep(0.006, 0.011, abs(r - RO + 0.03));
      m.alb = mix(m.alb, vec3(0.05, 0.04, 0.03), rim*0.8);
    } else {
      m.alb = fluteEdge(p, th*r, 0.0, TH); m.rough = 0.88; m.spec = 0.3;
      m.alb = mix(m.alb, vec3(1.0, 0.86, 0.3), (1.0 - smoothstep(0.004, 0.012, ds))*uP[7]*step(r, RP + 0.01));
    }
    return m;
  }
  if (id < 4.5) return paintMat(p, n, vec3(0.95, 0.66, 0.1), 1.0, 0.0, TH);
  if (id < 5.5){
    float d = min(min(pawl2(p.xz, 0), pawl2(p.xz, 1)), pawl2(p.xz, 2));
    if (n.y > 0.55){
      m.alb = vec3(0.86, 0.83, 0.76)*(0.9 + 0.15*fbm3(p*vec3(30.0, 5.0, 30.0), 3)); m.rough = 0.55; m.spec = 0.5;
      m.alb = mix(m.alb, vec3(1.0, 0.93, 0.62), uP[8]*0.6);
      m.alb = mix(m.alb, vec3(0.05, 0.04, 0.03), 1.0 - smoothstep(0.005, 0.009, abs(d + 0.014)));
    } else { m.alb = fluteEdge(p, p.x - p.z, 0.0, TH); m.rough = 0.88; m.spec = 0.3; }
    return m;
  }
  if (id < 6.5){ m.alb = vec3(0.6, 0.43, 0.26)*(0.85 + 0.25*fbm3(p*vec3(80.0, 6.0, 80.0), 2)); m.rough = 0.55; m.spec = 0.4; return m; }
  if (id < 7.5){ m.alb = vec3(0.85, 0.12, 0.08)*(0.9 + 0.15*fbm3(p*30.0, 2)); m.rough = 0.6; m.spec = 0.4; return m; }
  if (id < 8.5) return paintMat(p, n, vec3(0.12, 0.5, 0.52), 4.0, TH, 0.045);
  if (id < 9.5){
    float r = length(p.xz);
    m.alb = r < 0.085 ? kraft(p, 6.0)*0.35 : kraft(p*vec3(1.0, 0.3, 1.0), 6.0)*1.15*(0.9 + 0.1*sin(atan(p.z, p.x)*2.0 + p.y*30.0));
    m.rough = 0.8; m.spec = 0.3; return m;
  }
  vec3 q = p - vec3(0.0, WY, 0.0);
  if (id < 10.5){
    float a = atan(q.y, q.x) - uP[1];
    m.alb = vec3(0.07, 0.07, 0.075)*(0.85 + 0.3*fbm3(q*20.0, 2));
    float tread = smoothstep(0.3, 0.6, abs(fract(a*60.0/TAU + abs(q.z)*6.0) - 0.5))*step(1.53, length(q.xy));
    m.alb *= 1.0 - 0.35*tread; m.rough = 0.85; m.spec = 0.25; return m;
  }
  if (id < 11.5){
    float a = atan(q.y, q.x) - uP[1]; a = mod(a + PI, TAU) - PI;
    m.alb = vec3(0.72, 0.72, 0.7)*(0.9 + 0.12*fbm3(q*14.0, 2));
    m.alb = mix(m.alb, vec3(0.92, 0.33, 0.22), 1.0 - smoothstep(0.1, 0.12, abs(a)));
    m.rough = 0.5; m.spec = 0.5; return m;
  }
  if (id < 12.5){ m.alb = vec3(0.8, 0.64, 0.42)*(0.85 + 0.2*fbm3(p*vec3(9.0, 9.0, 60.0), 2)); m.rough = 0.5; m.spec = 0.4; return m; }
  if (id < 13.5){ m.alb = kraft(q*vec3(1.0, 1.0, 3.0), 4.0)*1.2; m.rough = 0.75; m.spec = 0.35; return m; }
  if (id < 14.5){ m.alb = abs(n.z) > 0.6 ? vec3(0.12, 0.5, 0.52)*(0.9 + 0.15*fbm3(q*18.0, 2)) : fluteEdge(vec3(q.x, q.z*3.0, q.y), q.x + q.y, -0.2, 0.15); m.rough = 0.65; m.spec = 0.35; return m; }
  m.alb = abs(n.z) > 0.6 ? kraft(q*vec3(1.0, 0.4, 1.0), 8.0)*1.15 : fluteEdge(vec3(q.x, q.z - 0.4, q.y), q.x + q.y, -0.025, 0.05)*1.05;
  m.rough = 0.85; m.spec = 0.3;
  return m;
}
`;

// ---------------------------------------------------------------- pawl kinematics (JS mirror)
const T = (s) => cue(s);
const rotv2 = (v, a) => [Math.cos(a) * v[0] - Math.sin(a) * v[1], Math.sin(a) * v[0] + Math.cos(a) * v[1]];
function pawlTip(ph, al) {
  const rr = [Math.cos(ph), Math.sin(ph)], tt = [-Math.sin(ph), Math.cos(ph)];
  return [BK.RPV * rr[0] + BK.LP * (Math.cos(al) * tt[0] + Math.sin(al) * rr[0]), BK.RPV * rr[1] + BK.LP * (Math.cos(al) * tt[1] + Math.sin(al) * rr[1])];
}
function profR(psi) { const f = ((psi / BK.PITCH) % 1 + 1) % 1; return BK.RC + (BK.RP - BK.RC) * f; }
// lift angle: the spring lifts the pawl as far as it can go, so take the highest angle (searching down from AMAX)
// whose tip is still in free space inside the ring's toothed profile
function pawlAlpha(ph, ringA) {
  const free = (al) => { const tp = pawlTip(ph, al); return Math.hypot(tp[0], tp[1]) <= profR(Math.atan2(tp[1], tp[0]) - ringA) - BK.TIPR - 0.006; };
  let al = BK.AMAX;
  while (al > BK.AMIN && !free(al)) al -= 0.004;
  return Math.max(BK.AMIN, al);
}
const TIP0 = (() => { const tp = pawlTip(0, BK.AMAX); return Math.atan2(tp[1], tp[0]); })();
const RING0 = TIP0 - BK.F0 * BK.PITCH;    // ring offset that puts each pawl tip in a pocket, just behind the steep face

// timeline: carrier turns 1/3 rev while pedalling (ring locked), then stops; ring advances n(t) teeth relative to it
function carA(t) {
  const p = RL.scenes.find((s) => s.type === 'pedal'); if (!p) return 0;
  return (TAU / 3) * e2(t, T('pawls catch') - 0.2, T('Now stop') - 0.1);
}
let NKEYS = null;
function nKeys() {
  if (NKEYS) return NKEYS;
  const f0 = BK.F0, tc = T('Now stop') + 0.15;
  NKEYS = [[tc, 0], [T('keeps rolling') + 0.15, f0], [T('stay still') + 0.05, 1 + f0], [T('teeth slide') + 0.1, 1 + f0 + 0.03],
    [T('push each') + 0.35, 1 + f0 + 0.62], [T('snaps it') + 0.1, 2 + f0], [T('Tick#2') + 0.02, 3 + f0], [T('Tick#3') + 0.02, 4 + f0], [T('Tick#4') + 0.02, 5 + f0]];
  return NKEYS;
}
function nAt(t) {
  const K = nKeys();
  if (t <= K[0][0]) return 0;
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], inv(K[i - 1][0], K[i][0], t));
  const s = t - K[K.length - 1][0];       // then speeds up: 2.5 -> ~16 teeth/s
  return K[K.length - 1][1] + 2.5 * s + 2.6 * s * s;
}
function pressAt(t) {
  const sp = RL.scenes.find((s) => s.type === 'spring'); if (!sp) return 0;
  const a = T('tiny spring') + 0.1, b = T('pushed out') + 0.05;
  if (t < a || t > b + 0.8) return 0;
  if (t < b) return e2(t, a, a + 0.5);
  const k = t - b; return Math.max(0, Math.cos(k * 14) * Math.exp(-k * 7)) * (k < 0.11 ? 1 : 1);
}
function hubState(t, o = {}) {
  const ca = carA(t), ra = ca + RING0 + nAt(t) * BK.PITCH, pr = pressAt(t);
  const al = [0, 1, 2].map((i) => Math.max(BK.AMIN, pawlAlpha(ca + (i * TAU) / 3, ra) - pr * 0.6));
  return { ca, ra, al, P: [1, 0, ca, ra, al[0], al[1], al[2], o.steep ?? 0, o.hi ?? 0] };
}
// times (s) at which the pawls snap back into a pocket between t0 and t1
function snapTimes(t0, t1) {
  const out = []; let prev = null;
  for (let t = t0; t <= t1; t += 1 / 240) {
    const ps = TIP0 + carA(t) - (carA(t) + RING0 + nAt(t) * BK.PITCH), f = ((ps / BK.PITCH) % 1 + 1) % 1;
    if (prev !== null && f - prev > 0.5) out.push(t);
    prev = f;
  }
  return out;
}
// wheel scenes: wheel angle (coasting) and cassette (still while coasting)
function wheelA(t, w0, rate) { return w0 + rate * t; }
function tickTrain(S, t0, t1, rate) {   // tick every tooth passage for a wheel turning at `rate` rad/s
  const dt = BK.PITCH / rate; for (let t = t0; t < t1; t += dt) S('tick', t);
}
const HUBC = [0, 0, 0];
function pawlPt(st, i, h = 1) {       // world point along pawl i (h 0 pivot .. 1 tip)
  const ph = st.ca + (i * TAU) / 3, al = st.al[i], rr = [Math.cos(ph), Math.sin(ph)], tt = [-Math.sin(ph), Math.cos(ph)];
  const x = BK.RPV * rr[0] + h * BK.LP * (Math.cos(al) * tt[0] + Math.sin(al) * rr[0]), z = BK.RPV * rr[1] + h * BK.LP * (Math.cos(al) * tt[1] + Math.sin(al) * rr[1]);
  return [x, BK.TH, z];
}
const arcPts = (r, a0, a1, y = BK.TH + 0.02, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return [r * Math.cos(a), y, r * Math.sin(a)]; });

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { tickTrain(S, 0.05, sc.T.end - 0.1, 2.6); S('stamp', T('tick') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    const c = orbitCam([0, lerp(1.45, 1.6, k), 0], lerp(10.2, 6.2, k), lerp(14, 8, k), lerp(-28, -10, k), 32, 0.05);
    return { cam: c, P: [0, wheelA(t, 0.4, -2.6), 0.0] };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.15, sc.T.end + 0.2, ['Why does a bike', 'TICK?'], W / 2, 260, 100, { rot: -0.03 });
    ['tick', 'tick', 'tick'].forEach((s, i) => tag(ctx, t, 0.5 + 0.35 * i, sc.T.end + 0.2, [s], [250, 840, 300][i], [1250, 1330, 1450][i], 64, { rot: [-0.12, 0.1, 0.05][i], tape: false }));
  },
  review: (sc) => [0.3, 1.4, sc.T.end - 0.2],
};

RLKIT.scenes.ring = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('paper', sc.T.at + 0.3); S('ding', T('slanted teeth') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), st = hubState(t);
    return { cam: orbitCam([0, 0, 0.15], lerp(8.6, 7.4, k), lerp(56, 66, k), lerp(-16, -4, k), 32, 0.03), P: [...st.P.slice(0, 7), 0, 0] };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.2, sc.T.end + 0.2, ['inside the', 'back wheel'], W / 2, 270, 86, { rot: -0.03 });
    const st = hubState(t), a = project([BK.RP * Math.cos(-2.2 + st.ra), BK.TH, BK.RP * Math.sin(-2.2 + st.ra)]);
    tag(ctx, t, T('slanted teeth') - 0.1, sc.T.end + 0.2, ['SLANTED', 'TEETH'], 300, 1300, 80, { rot: -0.05 });
    marker(ctx, t, T('slanted teeth') + 0.05, sc.T.end + 0.2, 330, 1200, a[0] - 10, a[1] + 20, -0.25);
  },
};

RLKIT.scenes.pawls = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('blip', T('hinged hooks') + 0.05); S('ding', T('pawls') + 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), st = hubState(t, { hi: e2(t, T('pawls') - 0.2, T('pawls') + 0.4) });
    const tp = pawlPt(st, 0, 0.5);
    const c = orbitCam([lerp(0.3, tp[0], k), 0, lerp(0.15, tp[2] - 0.05, k)], lerp(6.0, 3.3, k), lerp(66, 60, k), lerp(-4, 18, k), 32, 0.02);
    return { cam: c, P: st.P };
  },
  ui(ctx, sc, t) {
    const st = hubState(t), p = project(pawlPt(st, 0, 0.75));
    tag(ctx, t, T('hinged hooks') - 0.1, sc.T.end + 0.2, ['PAWL'], 330, 330, 104, { rot: -0.04, sub: 'hinged hook' });
    marker(ctx, t, T('hinged hooks') + 0.1, sc.T.end + 0.2, 380, 440, p[0] - 10, p[1] - 22, -0.25);
  },
  review: (sc) => [sc.T.at + 0.5, sc.T.end - 0.2],
};

RLKIT.scenes.spring = {
  sfx(sc, S) { S('blip', T('tiny spring') + 0.05); S('tug', T('tiny spring') + 0.15); S('click', T('pushed out') + 0.07); },
  gl(sc, t, lt) {
    const st = hubState(t), tp = pawlPt(st, 0, 0.45), k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([tp[0] - 0.02, 0, tp[2] - 0.05], lerp(2.6, 2.3, k), lerp(64, 70, k), lerp(18, 8, k), 32, 0.012), P: st.P };
  },
  ui(ctx, sc, t) {
    const st = hubState(t), sp = project(pawlPt(st, 0, 0.22)), tip = project(pawlPt(st, 0, 0.95));
    tag(ctx, t, T('tiny spring') - 0.1, sc.T.end + 0.2, ['SPRING'], 760, 1330, 92, { rot: 0.04, sub: 'pushes it out' });
    marker(ctx, t, T('tiny spring') + 0.1, sc.T.end + 0.2, 720, 1240, sp[0] + 18, sp[1] + 20, 0.25);
    const pr = pressAt(t);
    if (pr > 0.05) marker(ctx, t, T('tiny spring') + 0.1, T('pushed out'), tip[0] + 40, tip[1] - 260, tip[0] + 10, tip[1] - 40, 0, { w: 10, col: '#ffcf5a' });
    tag(ctx, t, T('pushed out') - 0.05, sc.T.end + 0.2, ['boing!'], 320, 330, 80, { rot: -0.1, tape: false });
  },
  review: (sc) => [T('tiny spring') + 0.5, T('pushed out') + 0.2],
};

RLKIT.scenes.pedal = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('stamp', T('steep side') + 0.05); S('tug', T('pawls catch') + 0.1); S('ding', T('turn with') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), st = hubState(t, { steep: e2(t, T('steep side') - 0.1, T('steep side') + 0.3), hi: 0.6 * e2(t, T('pawls catch') - 0.3, T('pawls catch')) });
    return { cam: orbitCam([0.1, 0, 0.2], lerp(6.0, 7.8, k), lerp(62, 70, k), lerp(14, 0, k), 32, 0.025), P: st.P };
  },
  ui(ctx, sc, t) {
    const st = hubState(t);
    tag(ctx, t, sc.T.at + 0.15, sc.T.end + 0.2, ['PEDALLING'], W / 2, 260, 96, { rot: -0.03 });
    markerPath(ctx, t, sc.T.at + 0.4, T('steep side') - 0.1, arcPts(0.56, st.ca + 0.6, st.ca + 1.9, 0.14), { col: '#7fe0d8', w: 10, head: true });
    tag(ctx, t, sc.T.at + 0.5, T('steep side') - 0.1, ['your pedals', 'turn this'], W / 2, 1380, 72, { rot: 0.03 });
    tag(ctx, t, T('steep side') - 0.1, T('turn with') - 0.1, ['caught on the', 'STEEP SIDE'], W / 2, 1380, 80, { rot: -0.02 });
    tag(ctx, t, T('turn with') - 0.1, sc.T.end + 0.2, ['the wheel', 'turns too'], W / 2, 1380, 84, { rot: 0.03 });
    markerPath(ctx, t, T('turn with'), sc.T.end + 0.2, arcPts(1.45, st.ra + 2.3, st.ra + 3.6, 0.05), { col: '#fff8ea', w: 10, head: true });
  },
  review: (sc) => [T('steep side') + 0.3, T('turn with') + 0.4],
};

RLKIT.scenes.coast = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); snapTimes(sc.T.at, sc.T.end).forEach((s) => S('tick', s)); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), st = hubState(t);
    return { cam: orbitCam([0.15, 0, 0.15], lerp(7.6, 6.6, k), lerp(70, 64, k), lerp(0, 12, k), 32, 0.025), P: st.P };
  },
  ui(ctx, sc, t) {
    const st = hubState(t);
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['STOP', 'pedalling'], W / 2, 260, 92, { rot: 0.03 });
    tag(ctx, t, T('keeps rolling') - 0.05, sc.T.end + 0.2, ['wheel keeps', 'rolling'], 290, 1350, 70, { rot: -0.05 });
    markerPath(ctx, t, T('keeps rolling'), sc.T.end + 0.2, arcPts(1.45, st.ra + 2.3, st.ra + 3.6, 0.05), { col: '#fff8ea', w: 10, head: true });
    tag(ctx, t, T('stay still') - 0.1, sc.T.end + 0.2, ['pawls', 'stay still'], 790, 1350, 70, { rot: 0.05 });
  },
};

RLKIT.scenes.slide = {
  sfx(sc, S) { snapTimes(sc.T.at, sc.T.end).forEach((s) => S('tick', s)); S('stamp', T('snaps it') + 0.1); S('blip', T('slide over') + 0.05); S('tug', T('push each') + 0.1); S('whoosh', T('teeth slide') - 0.05); },
  gl(sc, t, lt) {
    const st = hubState(t, { hi: 0.5 }), tp = pawlPt(st, 0, 0.6), k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([tp[0] + 0.02, 0, tp[2] - 0.02], lerp(2.9, 2.5, k), lerp(64, 72, k), lerp(14, 4, k), 32, 0.012), P: st.P };
  },
  ui(ctx, sc, t) {
    const st = hubState(t), tip = project(pawlPt(st, 0, 1.0));
    tag(ctx, t, T('teeth slide') - 0.05, T('snaps it') - 0.1, ['pushed', 'DOWN'], 310, 320, 90, { rot: -0.05 });
    marker(ctx, t, T('push each') - 0.1, T('snaps it') - 0.1, tip[0] + 30, tip[1] - 300, tip[0] + 6, tip[1] - 50, 0, { w: 10, col: '#ffcf5a' });
    tag(ctx, t, T('snaps it') - 0.05, sc.T.end + 0.2, ['SNAP!'], 330, 320, 104, { rot: 0.05 });
    ['Tick#2', 'Tick#3', 'Tick#4'].forEach((c, i) => {
      const tc = T(c);
      clickBurst(ctx, t, tc + 0.02, tip[0], tip[1], 1.3);
      tag(ctx, t, tc, sc.T.end + 0.2, ['tick!'], [270, 540, 810][i], 1380 + [0, -40, 10][i], 76, { rot: [-0.08, 0.04, 0.1][i], tape: false });
    });
  },
  review: (sc) => [T('push each') + 0.3, T('snaps it') + 0.2, T('Tick#4') + 0.1],
};

RLKIT.scenes.faster = {
  sfx(sc, S) {
    let last = -1; snapTimes(sc.T.at, sc.T.end + 0.4).forEach((s) => { if (s - last > 0.045) { S('tick', s); last = s; } });
    S('riser', sc.T.at + 0.2);
  },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), st = hubState(t);
    return { cam: orbitCam([0, 0, 0.15], lerp(4.6, 7.6, k), lerp(70, 58, k), lerp(4, -14, k), 32, 0.03), P: st.P };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, ['faster rolling', '= faster ticks'], W / 2, 270, 84, { rot: -0.03 });
    const n = Math.min(9, Math.floor((t - sc.T.at) * 4));
    for (let i = 0; i < n; i++) { const R = rng(i * 7 + 3); tag(ctx, t, sc.T.at + i * 0.2, sc.T.end + 0.2, ['tick'], 150 + R() * 780, 1270 + R() * 120, 50 + R() * 14, { rot: (R() - 0.5) * 0.4, tape: false }); }
  },
};

RLKIT.scenes.end = {
  sfx(sc, S) { tickTrain(S, sc.T.at + 0.1, DURATION - 0.3, 3.2); S('ding', T('taking a break') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3.2);
    return { cam: orbitCam([0, lerp(1.55, 1.4, k), 0], lerp(5.6, 10.0, k), lerp(8, 14, k), lerp(10, 26, k), 32, 0.05), P: [0, wheelA(t, 0.9, -3.2), 0.0] };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.2, DURATION + 1, ['tick tick tick', '='], W / 2, 250, 84, { rot: -0.03 });
    tag(ctx, t, T('legs') - 0.05, DURATION + 1, ['your legs on a', 'BREAK'], W / 2, 470, 88, { rot: 0.03, col: '#7a2a12' });
  },
  review: (sc) => [sc.T.at + 0.8, DURATION - 0.3],
};
