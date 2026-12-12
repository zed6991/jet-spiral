// Real kit: "How does a clicky pen know to stay out?" in the cardboard-diorama look (needs kitLibs ["cardkit"]).
// Mode 0: a giant pen lying on the cutting mat: paper-tube barrel (off-white, spiral seam, teal band), coral nose cone,
//         yellow button + plunger, teal clip. The top half of the barrel lifts off as a cut-away: blue paper-straw ink
//         refill with a ball tip, red wire spring between a shoulder and a teal collar, yellow spinner with a slanted crown.
// Mode 1: the tube wall "unrolled" flat: coral wall piece whose bottom edge is a row of ramps (slanted teeth). The corner
//         at the top of each ramp has a gap: short notches and long slots alternate. Below, the yellow spinner: a band with
//         tall fingers (slanted tops) every 2 ramps, pushed up by red zigzag paper springs from a kraft strip.
//         Click = fingers pushed below the teeth and nudged sideways; release = they slide up the next ramp into the gap.
// World: mat y = 0. Mode 0 pen axis along z (tip toward camera). Mode 1: x across, u = -z up the screen.
// uP: 0 mode, 1 out (0 in .. 1 out), 2 press, 3 lid lift, 4 spinner angle, 5 spinner highlight,
//     6 finger x (top-right corner of finger 0), 7 finger u, 8 gap highlight.
'use strict';
RLKIT.accent = '#ffcf5a';
RLKIT.spp = 12;
RLKIT.fonts = ["400 64px 'Caveat Brush'"];
RLKIT.expo = 1.3;
RLKIT.look = { bloom: 0.22, vig: 0.22, grain: 0.02, sat: 1.06 };

const PN = { P: 0.6, H: 0.3, WS: 0.27, WB: 0.23, HB: 1.1, LONG: 0.7, SHORT: 0.14, TH: 0.06 };
PN.SL = PN.H / PN.P;

RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 260
const int NLIGHT = 3;
const vec3 PEN0 = vec3(0.0, 0.24, 1.8);
const float P = 0.6, H = 0.3, WS = 0.27, WB = 0.23, HB = 1.1, LONGD = 0.7, SHORTD = 0.14, TH = 0.06, B0 = 0.02;
const float SL = 0.5;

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
// solid cylinder / tube around the pen axis: rr radial, a axial
float cylA(float rr, float a, float R, float a0, float a1){ vec2 w = vec2(rr - R, abs(a - 0.5*(a0 + a1)) - 0.5*(a1 - a0)); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }
float tubeA(float rr, float a, float R0, float R1, float a0, float a1){ vec2 w = vec2(abs(rr - 0.5*(R0 + R1)) - 0.5*(R1 - R0), abs(a - 0.5*(a0 + a1)) - 0.5*(a1 - a0)); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)); }

// ---------------- mode 0: the pen
float lidPart(vec3 q){       // top half of the barrel + clip (q already in lid space)
  float rr = length(q.xy), a = -q.z;
  float d = max(tubeA(rr, a, 0.21, 0.24, 0.55, 3.05), -q.y);
  float clip = sdBox(q - vec3(0.0, 0.272, -2.55), vec3(0.055, 0.014, 0.42)) - 0.006;
  clip = min(clip, sdBox(q - vec3(0.0, 0.25, -2.95), vec3(0.055, 0.03, 0.03)));
  return min(d, clip);
}
vec3 lidSpace(vec3 q){
  float L = uP[3];
  q -= vec3(L*1.45, L*0.3, 0.0);
  q.xy = rotv(q.xy, -L*0.5);
  return q;
}
vec2 mapPen(vec3 p){
  vec3 q = p - PEN0;
  vec2 r = vec2(1e5, 0.0);
  float bound = sdBox(q - vec3(0.7, 0.2, -1.6), vec3(1.4, 0.75, 2.0));
  if (bound > 0.1) return vec2(bound, 3.0);
  float rr = length(q.xy), a = -q.z, th = atan(q.y, q.x);
  float out1 = uP[1], sh = -0.2*out1, pr = uP[2]*0.15;
  // nose cone (shell) + bottom half of the barrel + spring shoulder
  float ra = mix(0.075, 0.24, clamp(a/0.55, 0.0, 1.0));
  float cone = max((rr - ra)*0.958, max(-a, a - 0.56));
  cone = max(cone, -(rr - ra + 0.03)*0.958);
  r = opU(r, vec2(cone, 4.0));
  float bar = max(tubeA(rr, a, 0.21, 0.24, 0.55, 3.05), q.y);
  bar = min(bar, tubeA(rr, a, 0.12, 0.215, 0.56, 0.62));
  r = opU(r, vec2(bar, 3.0));
  r = opU(r, vec2(lidPart(lidSpace(q)), 3.0));
  // button + plunger stem with a toothed bottom
  r = opU(r, vec2(cylA(rr, a, 0.14, 3.05 - pr, 3.42 - pr) - 0.015, 5.0));
  if (rr < 0.23 && a > 0.0 && a < 3.1){
    float bot = 2.62 - pr + 0.07*fract((th - uP[4])*4.0/TAU);
    r = opU(r, vec2(max(rr - 0.12, max(bot - a, a - 3.06))*0.7, 5.0));
    // spinner: yellow drum with a slanted crown on top
    float s0 = 2.3 + sh;
    float top = s0 + 0.22 + 0.07*fract((th - uP[4])*4.0/TAU);
    r = opU(r, vec2(max(rr - 0.17, max(s0 - a, a - top))*0.7, 10.0));
    // refill (paper straw), tip cone and ball
    float tipA = 0.04 + sh;
    float refill = cylA(rr, a, 0.05, tipA + 0.12, s0);
    float tipc = max((rr - mix(0.016, 0.05, clamp((a - tipA)/0.12, 0.0, 1.0)))*0.92, max(tipA - a, a - tipA - 0.13));
    r = opU(r, vec2(min(refill, tipc), 6.0));
    r = opU(r, vec2(length(vec3(q.xy, a - tipA)) - 0.022, 7.0));
    // collar + spring (helix between the shoulder at 0.62 and the collar)
    float c0 = 1.3 + sh;
    r = opU(r, vec2(cylA(rr, a, 0.13, c0, c0 + 0.035), 9.0));
    float a0 = 0.62, L = c0 - a0, pitch = L/7.0;
    float ap = a - a0 - pitch*(th/TAU);
    float da = ap - pitch*floor(ap/pitch + 0.5);
    float sp = length(vec2(rr - 0.105, da)) - 0.014;
    sp = max(sp*0.7, max(a0 - a, a - c0));
    r = opU(r, vec2(sp, 8.0));
  }
  return r;
}
// ---------------- mode 1: unrolled wall
float wall2(vec2 q){            // q = (x, u)
  float s = q.x/P, k0 = floor(s), db = 1e5;
  for (int j = -1; j <= 1; j++){
    float k = k0 + float(j);
    db = min(db, sdSeg2(q, vec2(k*P, 0.0), vec2((k + 1.0)*P, H)));
    db = min(db, sdSeg2(q, vec2((k + 1.0)*P, 0.0), vec2((k + 1.0)*P, H)));
  }
  float w = q.y > H*fract(s) ? -db : db;
  w = max(w, q.y - 2.1);
  // gaps at the top corner of each ramp: long at even corners, short at odd
  float kc = floor(q.x/P + 0.5), gap = 1e5;
  for (int j = -1; j <= 1; j++){
    float k = kc + float(j), cx = k*P, dep = mod(k, 2.0) < 0.5 ? LONGD : SHORTD;
    float g = max(max(cx - WS - q.x, q.x - cx), (q.y - (H + dep + SL*(q.x - cx)))*0.894);
    gap = min(gap, g);
  }
  return max(w, -gap);
}
float spinner2(vec2 q){
  float bx = uP[6], bu = uP[7];
  float band = sdRBox2(q - vec2(1.0, bu - HB - 0.11), vec2(4.2, 0.11), 0.02);
  float m = floor((q.x - (bx - WB*0.5))/(2.0*P) + 0.5), cx = bx + m*2.0*P;
  float f = max(max(cx - WB - q.x, q.x - cx), max(bu - HB - 0.05 - q.y, (q.y - bu - SL*(q.x - cx))*0.894));
  return min(band, f);
}
float springs2(vec2 q){
  float bx = uP[6], bu = uP[7];
  float u0 = -2.02, u1 = bu - HB - 0.22;
  float m = floor((q.x - (bx - WB*0.5))/(2.0*P) + 0.5), cx = bx - WB*0.5 + m*2.0*P;
  float L = max(u1 - u0, 0.05), s = (q.y - u0)/L;
  float wave = 0.08*(abs(fract(s*5.0) - 0.5)*4.0 - 1.0);
  return max(abs(q.x - cx - wave)*0.4 - 0.008, abs(q.y - 0.5*(u0 + u1)) - 0.5*L);
}
vec2 mapFlat(vec3 p){
  vec2 q = vec2(p.x, -p.z);
  vec2 r = vec2(1e5, 0.0);
  if (p.y > 0.2) return vec2(p.y - B0 - TH, 15.0);
  r = opU(r, vec2(sdBox(p - vec3(1.0, B0*0.5, 0.0), vec3(4.6, B0*0.5, 2.6)) - 0.003, 14.0));
  float yc = p.y - B0 - TH*0.5;
  r = opU(r, vec2(extrude(wall2(q), yc, TH*0.5), 15.0));
  r = opU(r, vec2(extrude(spinner2(q), yc, TH*0.5), 16.0));
  r = opU(r, vec2(extrude(springs2(q), p.y - B0 - TH*0.4, TH*0.4), 17.0));
  r = opU(r, vec2(extrude(sdRBox2(q - vec2(1.0, -2.12), vec2(4.2, 0.1), 0.02), yc, TH*0.5), 18.0));
  return r;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  r = opU(r, vec2(p.z + 7.0, 2.0));
  return opU(r, uP[0] < 0.5 ? mapPen(p) : mapFlat(p));
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5) return matCutting(p);
  if (id < 2.5) return matBackdrop(p);
  vec3 q = p - PEN0;
  float rr = length(q.xy), a = -q.z, th = atan(q.y, q.x);
  if (id < 3.5){
    vec3 ql = q.y > 0.0 ? lidSpace(q) : q;
    float r2 = length(ql.xy), t2 = atan(ql.y, ql.x), a2 = -ql.z;
    if (r2 < 0.226 && abs(ql.z + 2.55) > 0.5){ m.alb = kraft(ql*vec3(3.0, 3.0, 1.0), 2.0)*1.05; m.rough = 0.85; m.spec = 0.25; return m; }
    if (abs(ql.z + 2.55) < 0.5 && ql.y > 0.245 && abs(ql.x) < 0.07){ m.alb = vec3(0.12, 0.5, 0.52)*(0.9 + 0.15*fbm3(ql*20.0, 2)); m.rough = 0.6; m.spec = 0.4; return m; }
    if (abs(ql.y) < 0.004 && r2 > 0.205){ m.alb = fluteEdge(vec3(ql.x, r2*4.0, ql.z), a2*2.0, 0.84, 0.12); m.rough = 0.88; return m; }
    m.alb = vec3(0.88, 0.85, 0.78)*(0.9 + 0.12*fbm3(ql*vec3(14.0, 14.0, 4.0), 3));
    float seam = 1.0 - smoothstep(0.004, 0.009, abs(fract((t2/TAU) + a2*0.55) - 0.5)*0.4);
    m.alb *= 1.0 - 0.18*seam;
    m.alb = mix(m.alb, vec3(0.12, 0.5, 0.52), step(abs(a2 - 0.72), 0.08));
    m.rough = 0.55; m.spec = 0.45; return m;
  }
  if (id < 4.5){ m.alb = rr < ((mix(0.075, 0.24, clamp(a/0.55, 0.0, 1.0))) - 0.015) ? kraft(q*3.0, 1.0) : vec3(0.92, 0.33, 0.22)*(0.9 + 0.15*fbm3(q*12.0, 2)); m.rough = 0.6; m.spec = 0.4; return m; }
  if (id < 5.5){ m.alb = vec3(0.95, 0.66, 0.1)*(0.9 + 0.15*fbm3(q*14.0, 2)); m.rough = 0.55; m.spec = 0.45; return m; }
  if (id < 6.5){
    m.alb = vec3(0.2, 0.42, 0.88)*(0.88 + 0.15*fbm3(q*vec3(30.0, 30.0, 4.0), 2));
    m.alb *= 1.0 - 0.25*(1.0 - smoothstep(0.004, 0.008, abs(fract(a*6.0 + th/TAU) - 0.5)*0.15));
    m.rough = 0.45; m.spec = 0.5; return m;
  }
  if (id < 7.5){ m.alb = vec3(0.55, 0.55, 0.57); m.rough = 0.25; m.spec = 0.9; return m; }
  if (id < 8.5){ m.alb = vec3(0.85, 0.12, 0.08)*(0.9 + 0.1*fbm3(q*30.0, 2)); m.rough = 0.4; m.spec = 0.6; return m; }
  if (id < 9.5){ m.alb = vec3(0.12, 0.5, 0.52)*(0.9 + 0.15*fbm3(q*20.0, 2)); m.rough = 0.6; m.spec = 0.4; return m; }
  if (id < 10.5){
    m.alb = vec3(0.95, 0.66, 0.1)*(0.9 + 0.15*fbm3(q*14.0, 2));
    m.alb = mix(m.alb, vec3(1.0, 0.9, 0.45), uP[5]*0.6); m.emit = vec3(1.0, 0.7, 0.2)*uP[5]*0.12;
    float e = abs(fract((th - uP[4])*4.0/TAU) - 0.0);
    m.alb = mix(m.alb, vec3(0.05, 0.04, 0.03), (1.0 - smoothstep(0.0, 0.03, min(e, 1.0 - e)))*step(0.12, rr));
    m.rough = 0.55; m.spec = 0.45; return m;
  }
  // mode 1
  if (id < 14.5){
    m.alb = kraft(p*0.6, 12.0)*1.25;
    float dash = (1.0 - smoothstep(0.006, 0.012, abs(-p.z - 1.75)))*step(0.5, fract(p.x*3.0));
    m.alb = mix(m.alb, vec3(0.95, 0.92, 0.85), dash*0.8);
    m.rough = 0.9; m.spec = 0.25; return m;
  }
  if (id < 15.5){
    vec2 q2 = vec2(p.x, -p.z);
    m = paintMat(p, n, vec3(0.92, 0.33, 0.22), 2.0, B0, TH);
    if (n.y > 0.55){
      // marker outline along the cut edge + tint the gaps' rim when highlighted
      float d = wall2(q2);
      m.alb = mix(m.alb, vec3(0.05, 0.04, 0.03), (1.0 - smoothstep(0.005, 0.009, abs(d + 0.016)))*0.85);
    }
    return m;
  }
  if (id < 16.5){
    m = paintMat(p, n, vec3(0.95, 0.66, 0.1), 1.0, B0, TH);
    if (n.y > 0.55){
      float d = spinner2(vec2(p.x, -p.z));
      m.alb = mix(m.alb, vec3(0.05, 0.04, 0.03), (1.0 - smoothstep(0.005, 0.009, abs(d + 0.016)))*0.85);
    }
    return m;
  }
  if (id < 17.5){ m.alb = vec3(0.85, 0.12, 0.08)*(0.9 + 0.15*fbm3(p*30.0, 2)); m.rough = 0.6; m.spec = 0.4; return m; }
  return paintMat(p, n, vec3(0.12, 0.5, 0.52), 4.0, B0, TH);
}
`;

const T = (s) => cue(s);
// ---------------------------------------------------------------- mode 0 timeline: clicks toggle in/out
function clickList() {
  const h = RL.scenes.find((s) => s.type === 'hook'), ins = RL.scenes.find((s) => s.type === 'inside'), en = RL.scenes.find((s) => s.type === 'end');
  const L = [];
  if (h) L.push(0.45, 1.25, Math.max(1.9, T('stay out') - 0.1));
  if (ins) L.push(T('pushing the') + 0.1);
  if (en) for (let t = en.T.at + 0.5; t < DURATION - 0.3; t += 0.75) L.push(t);
  return L;
}
let CL = null;
const clicks = () => CL || (CL = clickList());
function penState(t) {
  let out = 0, press = 0, spin = 0;
  clicks().forEach((tc, i) => {
    const k = t - tc;
    if (k > -0.12 && k < 0.25) press = Math.max(press, k < 0 ? ease.out(clamp((k + 0.12) / 0.12)) : 1 - ease.inOut(clamp(k / 0.25)));
    if (k >= 0) { out = (i + 1) % 2; spin = (i + 1) * (TAU / 8) * 1 + 0; }
    else if (k > -0.12) spin = Math.max(spin, i * (TAU / 8) + (TAU / 8) * ease.inOut(clamp((k + 0.12) / 0.12)));
  });
  return { out, press, spin };
}
function lidAt(t) {
  const ins = RL.scenes.find((s) => s.type === 'inside'), en = RL.scenes.find((s) => s.type === 'end');
  let L = 0;
  if (ins) L = e2(t, T('Inside') - 0.05, T('Inside') + 0.7);
  if (en && t > en.T.at - 0.5) L = 1;
  return L;
}
function penP(t, o = {}) {
  const s = penState(t);
  return [0, s.out, s.press, o.lid ?? lidAt(t), s.spin, o.hi ?? 0];
}
const penPt = (a, y = 0.24, x = 0) => [x, 0.24 + y, 1.8 - a];   // world point on the pen axis at axial a

// ---------------------------------------------------------------- mode 1 timeline: finger 0 top-right corner (x, u)
const UP_LONG = PN.H + PN.LONG - 0.01, UP_SHORT = PN.H + PN.SHORT - 0.01, DOWN = -0.12;
// rise from (x, DOWN) onto the ramp that ends at corner c, slide up to c, then into the gap (depth dTop)
function risePath(k, x0, c, dTop) {
  const u1 = PN.SL * (x0 - (c - PN.P));                     // first contact with the ramp
  const a = 0.25, b = 0.35;                                  // rise, slide (fractions of k), rest = into the gap
  if (k < a) return [x0, lerp(DOWN, u1, ease.in(k / a))];
  if (k < a + b) { const x = lerp(x0, c, (k - a) / b); return [x, PN.SL * (x - (c - PN.P))]; }
  return [c, lerp(PN.H, dTop, ease.out((k - a - b) / (1 - a - b)))];
}
function fingerAt(t) {
  const c1 = RL.scenes.find((s) => s.type === 'click1'), c2 = RL.scenes.find((s) => s.type === 'click2');
  let x = 0, u = UP_LONG;
  if (!c1) return [x, u];
  const tC = T('Click') + 0.02;
  if (t < tC) return [x, u];
  const tw1 = T('slants twist'), tl = T('Let go') + 0.05, tS = T('short gap') - 0.15;
  if (t < tw1) return [0, lerp(UP_LONG, DOWN, ease.inOut(clamp((t - tC) / 0.45)))];
  if (t < tl) return [lerp(0, 0.2, ease.inOut(clamp((t - tw1) / 0.45))), DOWN];
  if (t < tS + 0.4 || !c2) { const r = risePath(clamp((t - tl) / Math.max(0.5, tS - tl)), 0.2, PN.P, UP_SHORT); return r; }
  const tC2 = T('Click again') + 0.02, tw2 = T('twists to'), tL = T('long one') - 0.35, tU = T('shoots it') + 0.05;
  if (t < tC2) return [PN.P, UP_SHORT];
  if (t < tw2) return [PN.P, lerp(UP_SHORT, DOWN, ease.inOut(clamp((t - tC2) / 0.35)))];
  if (t < tL) return [lerp(PN.P, PN.P + 0.2, ease.inOut(clamp((t - tw2) / 0.4))), DOWN];
  if (t < tU) { const r = risePath(clamp((t - tL) / 0.55) * 0.6 / 0.6, PN.P + 0.2, 2 * PN.P, PN.H); return r; }
  const k = t - tU;   // shoots up the long slot with a small bounce
  return [2 * PN.P, PN.H + (UP_LONG - PN.H) * (1 - Math.exp(-k * 9) * Math.cos(k * 16))];
}
function flatP(t, o = {}) { const [x, u] = fingerAt(t); return [1, 0, 0, 0, 0, 0, x, u, o.gap ?? 0]; }
const flatPt = (x, u, y = PN.TH + 0.02) => [x, y, -u];

// ---------------------------------------------------------------- scenes
RLKIT.scenes.hook = {
  sfx(sc, S) { clicks().filter((c) => c < sc.T.end).forEach((c) => S('click', c - 0.04)); S('stamp', T('stay out') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.05, 0.2, lerp(0.2, 0.1, k)], lerp(7.6, 6.6, k), lerp(50, 58, k), lerp(-24, -12, k), 32, 0.05), P: penP(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, 0.15, sc.T.end + 0.2, ['How does a pen', 'know to STAY OUT?'], W / 2, 250, 88, { rot: -0.03 });
    clicks().filter((c) => c < sc.T.end).forEach((c) => { const b = project(penPt(3.35, 0.15)); clickBurst(ctx, t, c, b[0], b[1], 1.1); });
  },
  review: (sc) => [0.3, 0.9, sc.T.end - 0.2],
};

RLKIT.scenes.inside = {
  sfx(sc, S) { S('paper', T('Inside') - 0.05); S('click', T('pushing the') + 0.06); S('spring', T('pushing the') + 0.12); S('ding', T('little spinner') + 0.05); S('blip', T('the ink') + 0.05); S('whoosh', T('On top') - 0.1); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at), sp = e2(t, T('little spinner') - 0.3, T('little spinner') + 0.5);
    const tgt = [lerp(0, 0.0, k), 0.24, lerp(1.8 - 1.3, 1.8 - 2.1, sp)];
    return { cam: orbitCam(tgt, lerp(5.2, 3.0, Math.max(k * 0.6, sp)), lerp(58, 64, k), lerp(-10, 8, k), 32, 0.02), P: penP(t, { hi: sp }) };
  },
  ui(ctx, sc, t) {
    const s = penState(t), sh = -0.2 * s.out;
    const spr = project(penPt(0.95 + sh / 2, 0.12)), ink = project(penPt(1.8 + sh, 0.05)), spn = project(penPt(2.42 + sh, 0.18));
    tag(ctx, t, T('a spring') - 0.1, T('little spinner') - 0.2, ['SPRING'], 300, 1350, 88, { rot: -0.04 });
    marker(ctx, t, T('a spring'), T('little spinner') - 0.2, 330, 1260, spr[0] - 10, spr[1] + 20, 0.2);
    tag(ctx, t, T('the ink') - 0.1, T('little spinner') - 0.2, ['INK'], 820, 1180, 88, { rot: 0.05 });
    marker(ctx, t, T('the ink'), T('little spinner') - 0.2, 790, 1100, ink[0] + 12, ink[1] + 10, -0.2);
    marker(ctx, t, T('back up') - 0.1, T('little spinner') - 0.2, spr[0] + 120, spr[1] + 10, spr[0] + 120, spr[1] - 260, 0, { w: 10, col: '#ffcf5a' });
    tag(ctx, t, T('little spinner') - 0.1, sc.T.end + 0.2, ['SPINNER'], W / 2, 1380, 96, { rot: 0.03 });
    marker(ctx, t, T('little spinner') + 0.05, sc.T.end + 0.2, W / 2, 1290, spn[0], spn[1] + 30, 0.15);
  },
  review: (sc) => [T('Inside') + 0.9, T('back up') + 0.2, sc.T.end - 0.2],
};

RLKIT.scenes.unroll = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('paper', sc.T.at + 0.25); S('zip', sc.T.at + 0.35); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.6, 0, 0.45], lerp(8.4, 7.4, k), lerp(52, 64, k), lerp(-16, -4, k), 32, 0.03), P: flatP(t) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.15, sc.T.end + 0.2, ['the tube,', 'UNROLLED'], W / 2, 260, 96, { rot: -0.03 });
    const a = project(flatPt(-0.6, 1.6)), b = project(flatPt(-0.4, -1.4));
    tag(ctx, t, sc.T.at + 0.5, sc.T.end + 0.2, ['wall'], 230, 520, 72, { rot: -0.05 });
    marker(ctx, t, sc.T.at + 0.6, sc.T.end + 0.2, 240, 580, a[0], a[1] + 10, -0.2);
    tag(ctx, t, sc.T.at + 0.8, sc.T.end + 0.2, ['spinner'], 830, 1500, 72, { rot: 0.05 });
    marker(ctx, t, sc.T.at + 0.9, sc.T.end + 0.2, 800, 1430, b[0] + 30, b[1], 0.2);
  },
};

RLKIT.scenes.wall = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05); S('blip', T('slanted teeth') + 0.05); S('blip', T('between them') + 0.05); S('ding', T('Short gaps') + 0.05); S('ding', T('long gaps') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, sc.T.end - sc.T.at);
    return { cam: orbitCam([0.55, 0, -0.35], lerp(6.0, 5.2, k), lerp(64, 70, k), lerp(-6, 4, k), 32, 0.025), P: flatP(t) };
  },
  ui(ctx, sc, t) {
    const r0 = project(flatPt(-0.3, 0.12)), r1 = project(flatPt(0.3, 0.15));
    tag(ctx, t, T('slanted teeth') - 0.1, sc.T.end + 0.2, ['slanted', 'TEETH'], W / 2, 260, 90, { rot: -0.03 });
    marker(ctx, t, T('slanted teeth'), sc.T.end + 0.2, W / 2 - 60, 370, r0[0], r0[1] + 30, 0.2);
    marker(ctx, t, T('slanted teeth') + 0.1, sc.T.end + 0.2, W / 2 + 60, 370, r1[0], r1[1] + 30, -0.2);
    const sg = project(flatPt(PN.P - PN.WS / 2, PN.H + 0.08)), lg = project(flatPt(2 * PN.P - PN.WS / 2, PN.H + 0.5));
    tag(ctx, t, T('Short gaps') - 0.1, sc.T.end + 0.2, ['short gap'], 300, 1420, 72, { rot: -0.05 });
    marker(ctx, t, T('Short gaps'), sc.T.end + 0.2, 320, 1350, sg[0], sg[1] + 20, 0.25);
    tag(ctx, t, T('long gaps') - 0.1, sc.T.end + 0.2, ['long gap'], 800, 1420, 72, { rot: 0.05 });
    marker(ctx, t, T('long gaps'), sc.T.end + 0.2, 780, 1350, lg[0], lg[1] + 10, -0.25);
  },
  review: (sc) => [T('slanted teeth') + 0.4, sc.T.end - 0.2],
};

function flatCam(t, d, pitch, yaw) {
  const [x, u] = fingerAt(t);
  return orbitCam([lerp(0.5, x + 0.2, 0.7), 0, -lerp(-0.4, u - 0.35, 0.5)], d, pitch, yaw, 32, 0.02);
}
RLKIT.scenes.click1 = {
  sfx(sc, S) {
    S('click', T('Click') - 0.02); S('whoosh', T('slants twist') + 0.05); S('spring', T('Let go') + 0.08);
    S('thud', T('short gap') - 0.05); S('stamp', T('Stuck') + 0.05); S('ding', T('Pen out') + 0.05);
  },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: flatCam(t, lerp(6.4, 6.0, k), 70, lerp(-4, 4, k)), P: flatP(t) }; },
  ui(ctx, sc, t) {
    const [x, u] = fingerAt(t), f = project(flatPt(x - PN.WB / 2, u + 0.1));
    tag(ctx, t, T('Click') - 0.05, T('slants twist') + 0.6, ['CLICK!'], W / 2, 250, 104, { rot: -0.04 });
    marker(ctx, t, T('Click') + 0.05, T('slants twist'), f[0], f[1] - 330, f[0], f[1] - 60, 0, { w: 12, col: '#ffcf5a' });
    tag(ctx, t, T('slants twist') - 0.05, T('Let go') - 0.05, ['twist!'], W / 2 + 230, 520, 80, { rot: 0.08, tape: false });
    marker(ctx, t, T('slants twist'), T('Let go') - 0.05, f[0] - 70, f[1] + 120, f[0] + 140, f[1] + 120, 0, { w: 10 });
    tag(ctx, t, T('Let go') - 0.05, T('Stuck') - 0.05, ['spring pushes', 'UP'], W / 2, 250, 84, { rot: 0.03 });
    marker(ctx, t, T('Let go') + 0.05, T('Stuck'), f[0] - 160, f[1] + 300, f[0] - 160, f[1] + 40, 0, { w: 10 });
    tag(ctx, t, T('Stuck') - 0.05, sc.T.end + 0.2, ['stuck in a', 'SHORT gap'], W / 2, 250, 84, { rot: -0.03 });
    stamp(ctx, t, T('Pen out') + 0.05, sc.T.end + 0.2, 'PEN OUT', W / 2, 560, { size: 96, col: '#b3261e', rot: -0.06 });
  },
  review: (sc) => [T('slants twist') + 0.3, T('Let go') + 0.5, T('Pen out') + 0.3],
};

RLKIT.scenes.click2 = {
  sfx(sc, S) {
    S('click', T('Click again') - 0.02); S('whoosh', T('twists to') + 0.05); S('riser', T('long one') - 0.3);
    S('spring', T('shoots it') + 0.05); S('stamp', T('Pen in') + 0.05);
  },
  gl(sc, t, lt) { const k = e2(lt, 0, sc.T.end - sc.T.at); return { cam: flatCam(t, lerp(6.2, 6.8, k), 70, lerp(4, -4, k)), P: flatP(t) }; },
  ui(ctx, sc, t) {
    const [x, u] = fingerAt(t), f = project(flatPt(x - PN.WB / 2, u + 0.1));
    tag(ctx, t, T('Click again') - 0.05, T('twists to') + 0.2, ['CLICK!'], W / 2, 250, 104, { rot: 0.04 });
    marker(ctx, t, T('Click again') + 0.05, T('twists to'), f[0], f[1] - 330, f[0], f[1] - 60, 0, { w: 12, col: '#ffcf5a' });
    tag(ctx, t, T('twists to') - 0.05, T('shoots it') - 0.05, ['next gap:', 'a LONG one'], W / 2, 250, 84, { rot: -0.03 });
    const lg = project(flatPt(2 * PN.P - PN.WS / 2, PN.H + 0.55));
    marker(ctx, t, T('long one') - 0.2, T('shoots it') + 0.4, W / 2 + 250, 420, lg[0] + 20, lg[1], -0.25);
    tag(ctx, t, T('shoots it') - 0.05, sc.T.end + 0.2, ['spring shoots', 'it UP'], W / 2, 250, 84, { rot: 0.03 });
    stamp(ctx, t, T('Pen in') + 0.05, sc.T.end + 0.2, 'PEN IN', W / 2, 560, { size: 96, col: '#b3261e', rot: 0.05 });
  },
  review: (sc) => [T('twists to') + 0.3, T('long one') + 0.2, T('Pen in') + 0.3],
};

RLKIT.scenes.end = {
  sfx(sc, S) { clicks().filter((c) => c > sc.T.at).forEach((c) => S('click', c - 0.04)); S('ding', T('taking turns') + 0.05); },
  gl(sc, t, lt) {
    const k = e2(lt, 0, 3.0);
    return { cam: orbitCam([0.25, 0.25, lerp(1.8 - 2.4, 1.8 - 1.6, k)], lerp(2.8, 6.4, k), lerp(62, 54, k), lerp(14, -14, k), 32, lerp(0.015, 0.04, k)), P: penP(t, { hi: 0.4 }) };
  },
  ui(ctx, sc, t) {
    tag(ctx, t, sc.T.at + 0.2, DURATION + 1, ['one little spinner'], W / 2, 260, 88, { rot: -0.03 });
    tag(ctx, t, T('taking turns') - 0.05, DURATION + 1, ['taking turns'], W / 2, 410, 84, { rot: 0.03, col: '#7a2a12' });
  },
  review: (sc) => [sc.T.at + 0.6, sc.T.at + 2.0, DURATION - 0.3],
};
