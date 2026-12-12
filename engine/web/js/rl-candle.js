// Real kit: "Blowing Out Candles Sprays Your Cake" (shorts/candle-germs). Two worlds in one raymarcher:
//  uScene 0  party table: a linen tablecloth (weave, confetti), a glazed plate, a buttercream cake with a piped shell border,
//            swirled top and sprinkles, five spiral-striped candles with wax drips and curled wicks, volumetric flames that
//            lean and go out when blown (glowing wick embers, then smoke wisps), and spit beads that land on the icing.
//  uScene 1  the lab: two glass petri dishes of amber agar on a speckled epoxy bench, bacterial colonies growing (cell-random
//            size, colour and sheen): few on the control dish, many on the blown-on one.
// Scale: 1 unit = 10 cm. Illustrative, not the study's exact set-up.
'use strict';
RLKIT.accent = '#7ff0d4';
RLKIT.spp = 12;
RLKIT.shutter = 0.5;
RLKIT.expo = 1.5;
RLKIT.look = { bloom: 0.65, vig: 0.32, grain: 0.018, sat: 1.1, fill: 3.5, backdrop: [0.16, 0.12, 0.15] };
RLKIT.glsl = `
#define MAXT 50.0
#define STEPS 220
#define HAS_VOLUME
// uP: 0 t, 1 flame power, 2 lean (blow), 3 smoke, 4 beads on the icing (0..1), 5 colonies growth, 6 dish density right,
//     7 dish density left, 8 ember
const float TOP = 0.75, CR = 1.1, CH = 0.55, CAND_R = 0.6;
const int NLIGHT = 3;
vec3 candleP(int i){ float a = float(i)*TAU/5.0 + 0.3; return vec3(cos(a)*CAND_R, TOP, sin(a)*CAND_R); }
vec3 flameC(int i){ vec3 c = candleP(i); return c + vec3(0.06*uP[2], CH + 0.15, 0.0); }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (uScene == 1){
    dist = 30.0;
    if (i == 0){ L = normalize(vec3(-0.4, 1.0, 0.45)); col = vec3(3.0, 3.0, 2.9); soft = 12.0; }
    else if (i == 1){ L = normalize(vec3(0.85, 0.4, 0.3)); col = vec3(0.5, 0.8, 1.1); soft = 8.0; }
    else { L = normalize(vec3(0.1, 0.4, -1.0)); col = vec3(1.0, 0.9, 0.8); soft = 8.0; }
    return;
  }
  if (i == 0){
    vec3 c = vec3(0.0, TOP + CH + 0.2, 0.0); vec3 d = c - p; dist = length(d); L = d/dist;
    float fl = 1.0 + 0.06*sin(uTime*13.0) + 0.04*sin(uTime*31.0 + 1.0);
    col = vec3(1.0, 0.58, 0.25)*9.0*uP[1]*fl/(dist*dist + 0.6); soft = 4.0; dist -= 0.3;
  } else if (i == 1){ L = normalize(vec3(-0.5, 0.9, 0.55)); col = vec3(1.0, 0.95, 1.0); dist = 30.0; soft = 12.0; }
  else { L = normalize(vec3(0.8, 0.35, -0.5)); col = vec3(0.45, 0.6, 0.95); dist = 30.0; soft = 8.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.03, 0.04)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.02, 0.02, 0.03), vec3(0.08, 0.075, 0.1), smoothstep(-0.2, 0.6, d.y));
  if (uScene == 0){                                   // warm party lights far behind: bokeh
    for (int i = 0; i < 12; i++){
      float fi = float(i);
      vec3 bd = normalize(vec3((h1(fi*3.0)*2.0 - 1.0)*1.4, 0.05 + h1(fi*3.0 + 1.0)*0.5, -1.0));
      c += smoothstep(0.9990, 0.9994, dot(d, bd))*mix(vec3(1.0, 0.6, 0.3), vec3(1.0, 0.4, 0.6), h1(fi + 7.0))*0.6;
    }
  }
  if (BOUNCE == 1) c += vec3(2.2, 2.15, 2.0)*smoothstep(0.72, 0.9, d.y);
  return c;
}
// ---------------------------------------------------------------- scene 0
float cakeD(vec3 p){
  float r = length(p.xz);
  float body = sdRCyl(p - vec3(0.0, TOP*0.5 + 0.03, 0.0), CR, TOP*0.5, 0.06);
  // swirled top and smoothed sides
  body -= 0.01*sin(atan(p.z, p.x)*3.0 + r*14.0)*smoothstep(TOP - 0.05, TOP + 0.02, p.y)*smoothstep(CR, CR - 0.3, r);
  body -= 0.004*(noise3(p*18.0) - 0.5);
  // piped shell border round the top edge and the base
  float a = atan(p.z, p.x);
  float sh = 0.5 + 0.5*cos(a*40.0);
  float b1 = length(vec2(r - (CR - 0.04), p.y - TOP - 0.02)) - (0.05 + 0.025*sh);
  float b2 = length(vec2(r - (CR + 0.02), p.y - 0.08)) - (0.055 + 0.025*(0.5 + 0.5*cos(a*36.0 + 1.0)));
  return min(body, min(b1, b2));
}
float sprinkD(vec3 p){
  if (abs(p.y - TOP - 0.035) > 0.04 || length(p.xz) > CR - 0.12) return 1e5;
  vec2 g = p.xz/0.085; ivec2 c = ivec2(floor(g)); vec2 f = fract(g) - 0.5;
  if (h2(c) > 0.55) return 1e5;
  vec2 o = (vec2(h2(c + ivec2(3, 7)), h2(c + ivec2(9, 1))) - 0.5)*0.4;
  float ang = h2(c + ivec2(5, 5))*PI; vec2 dir = vec2(cos(ang), sin(ang));
  vec2 q = (f - o)*0.085;
  float s = clamp(dot(q, dir), -0.022, 0.022);
  float topY = TOP + 0.036 - 0.01*sin(atan(p.z, p.x)*3.0 + length(p.xz)*14.0);
  return length(vec3(q - dir*s, p.y - topY).xzy) - 0.008;
}
float beadD(vec3 p){
  if (uP[4] < 0.001 || abs(p.y - TOP - 0.03) > 0.05 || length(p.xz) > CR) return 1e5;
  vec2 g = p.xz/0.11; ivec2 c = ivec2(floor(g)); vec2 f = fract(g) - 0.5;
  float hh = h2(c + ivec2(17, 3));
  if (hh > uP[4]*0.75) return 1e5;
  vec2 o = (vec2(h2(c + ivec2(1, 13)), h2(c + ivec2(7, 2))) - 0.5)*0.5;
  float rr = 0.009 + 0.016*h2(c + ivec2(4, 4));
  float topY = TOP + 0.03 - 0.01*sin(atan(p.z, p.x)*3.0 + length(p.xz)*14.0);
  vec3 q = vec3((f.x - o.x)*0.11, p.y - topY, (f.y - o.y)*0.11);
  q.y /= 0.6;                                          // flattened where it sits on the icing
  return (length(q) - rr)*0.6;
}
float candleD(vec3 p, out float which){
  float d = 1e5; which = 0.0;
  for (int i = 0; i < 5; i++){
    vec3 q = p - candleP(i);
    float c = sdCyl(q - vec3(0.0, CH*0.5, 0.0), 0.034, CH*0.5) - 0.002;
    // wax drips down from the top
    float a = atan(q.z, q.x);
    float drip = smoothstep(0.6, 0.95, 0.5 + 0.5*sin(a*3.0 + float(i)*2.0))*smoothstep(CH - 0.2 - 0.12*h1(float(i)), CH, q.y);
    c -= 0.006*drip;
    if (c < d){ d = c; which = float(i); }
  }
  return d;
}
float wickD(vec3 p){
  float d = 1e5;
  for (int i = 0; i < 5; i++){
    vec3 q = p - candleP(i) - vec3(0.0, CH, 0.0);
    q.x -= 0.25*q.y*q.y*8.0*(0.4 + uP[2]);           // curls over, more when blown
    d = min(d, max(length(q.xz) - 0.006, abs(q.y - 0.035) - 0.035));
  }
  return d;
}
vec2 map0(vec3 p){
  vec2 r = vec2(p.y + 0.003*(sin(p.x*260.0) + sin(p.z*260.0))*0.2, 1.0);          // tablecloth
  // plate: shallow dish with a lip
  float pr = length(p.xz);
  float plate = max(abs(p.y - 0.02 - 0.03*smoothstep(1.2, 1.5, pr)) - 0.018, pr - 1.52);
  r = opU(r, vec2(plate, 2.0));
  if (length(p - vec3(0.0, 0.6, 0.0)) < 2.0){
    r = opU(r, vec2(cakeD(p), 3.0));
    r = opU(r, vec2(sprinkD(p), 4.0));
    float w; r = opU(r, vec2(candleD(p, w), 5.0 + w*0.1));
    r = opU(r, vec2(wickD(p), 6.0));
    r = opU(r, vec2(beadD(p), 7.0));
  }
  return r;
}
// ---------------------------------------------------------------- scene 1: petri dishes
const float DR = 0.95;
vec2 dishC(int i){ return vec2(0.0, i == 0 ? -1.08 : 1.08); }
float colonyD(vec3 p, int i){
  float dens = i == 0 ? uP[7] : uP[6];
  vec2 q = p.xz - dishC(i);
  if (length(q) > DR - 0.06 || abs(p.y - 0.13) > 0.07) return 1e5;
  vec2 g = q/0.075; ivec2 c = ivec2(floor(g)) + ivec2(i*100, 0); vec2 f = fract(g) - 0.5;
  float hh = h2(c);
  if (hh > dens) return 1e5;
  vec2 o = (vec2(h2(c + ivec2(3, 9)), h2(c + ivec2(8, 2))) - 0.5)*0.75;
  float gr = uP[5]*(0.55 + 0.45*h2(c + ivec2(6, 6)));
  float rr = (0.01 + 0.017*h2(c + ivec2(2, 5)))*gr;
  if (rr < 0.001) return 1e5;
  vec3 l = vec3((f.x - o.x)*0.075, p.y - 0.115, (f.y - o.y)*0.075);
  l.y /= 0.45;
  return (length(l) - rr)*0.45;
}
vec2 map1(vec3 p){
  vec2 r = vec2(p.y, 10.0);                                                  // bench
  for (int i = 0; i < 2; i++){
    vec2 q = p.xz - dishC(i); float rr = length(q);
    float glass = max(max(abs(rr - DR) - 0.012, abs(p.y - 0.09) - 0.09), 0.0);
    glass = min(max(rr - DR - 0.012, abs(p.y - 0.008) - 0.008), max(max(abs(rr - DR) - 0.012, p.y - 0.18), -p.y));
    if (!SHADOWING) r = opU(r, vec2(glass, 11.0));
    float agar = max(rr - DR + 0.012, abs(p.y - 0.06) - 0.054) - 0.004;
    agar += 0.0015*(noise3(vec3(q*30.0, 0.0)) - 0.5);
    r = opU(r, vec2(agar, 12.0));
    r = opU(r, vec2(colonyD(p, i), 13.0 + float(i)*0.1));
  }
  return r;
}
vec2 map(vec3 p){ return uScene == 1 ? map1(p) : map0(p); }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){                                       // linen tablecloth with confetti
    float wx = 0.5 + 0.5*sin(p.x*260.0), wz = 0.5 + 0.5*sin(p.z*260.0);
    m.alb = vec3(0.42, 0.5, 0.62)*(0.82 + 0.12*wx*wz + 0.1*fbm3(p*3.0, 3)); m.rough = 0.9;
    vec2 g = p.xz/0.22; ivec2 c = ivec2(floor(g)); vec2 f = fract(g) - 0.5 - (vec2(h2(c), h2(c + ivec2(4, 1))) - 0.5)*0.6;
    if (length(p.xz) > 1.6 && h2(c + ivec2(9, 9)) < 0.18 && length(f) < 0.12){
      float hc = h2(c + ivec2(2, 2));
      m.alb = hc < 0.33 ? vec3(0.9, 0.2, 0.35) : hc < 0.66 ? vec3(0.95, 0.75, 0.15) : vec3(0.15, 0.6, 0.85); m.rough = 0.35; }
  } else if (id < 2.5){ m.alb = vec3(0.86, 0.85, 0.82); m.rough = 0.12;
    m.alb = mix(m.alb, vec3(0.2, 0.42, 0.62), smoothstep(1.4, 1.43, length(p.xz))*smoothstep(1.48, 1.45, length(p.xz)));   // painted rim band
  } else if (id < 3.5){                                // buttercream
    m.alb = vec3(0.86, 0.72, 0.74)*(0.93 + 0.07*fbm3(p*6.0, 3)); m.rough = 0.42; m.sss = 0.8; m.sssCol = vec3(1.0, 0.8, 0.72);
    if (p.y < TOP - 0.06 && length(p.xz) > CR - 0.05) m.alb *= vec3(1.0, 0.93, 0.95);
  } else if (id < 4.5){                                // sprinkles
    vec2 c = floor(p.xz/0.085); float hc = h2(ivec2(c) + ivec2(11, 11));
    m.alb = hc < 0.25 ? vec3(0.95, 0.25, 0.45) : hc < 0.5 ? vec3(0.2, 0.6, 0.95) : hc < 0.75 ? vec3(0.98, 0.8, 0.15) : vec3(0.35, 0.85, 0.45);
    m.rough = 0.3;
  } else if (id < 5.95){                               // candles: twisted stripes
    int i = int((id - 5.0)*10.0 + 0.5); vec3 q = p - candleP(i);
    float st = step(0.5, fract(atan(q.z, q.x)/TAU*2.0 + q.y*5.0));
    vec3 c1 = i == 0 ? vec3(0.95, 0.35, 0.5) : i == 1 ? vec3(0.3, 0.65, 0.95) : i == 2 ? vec3(0.98, 0.8, 0.25) : i == 3 ? vec3(0.4, 0.85, 0.55) : vec3(0.75, 0.5, 0.95);
    m.alb = mix(vec3(0.95, 0.93, 0.9), c1, st); m.rough = 0.35; m.sss = 0.7; m.sssCol = vec3(1.0, 0.85, 0.7);
    m.emit = vec3(1.0, 0.5, 0.2)*uP[1]*0.4*smoothstep(CH - 0.15, CH, q.y);
  } else if (id < 6.5){ m.alb = vec3(0.03); m.rough = 0.9;
    float tip = smoothstep(0.03, 0.065, p.y - TOP - CH);
    m.emit = vec3(1.0, 0.3, 0.05)*(2.5*uP[1] + 6.0*uP[8]*(0.7 + 0.3*sin(uTime*9.0)))*tip;
  } else if (id < 7.5){ m.alb = vec3(0.78, 0.74, 0.78); m.rough = 0.03; m.spec = 1.6; m.sss = 0.4; m.sssCol = vec3(1.0, 0.9, 0.95);
  } else if (id < 10.5){                               // epoxy lab bench
    m.alb = vec3(0.06, 0.065, 0.075)*(0.85 + 0.3*fbm3(p*4.0, 3)); m.rough = 0.35;
    vec2 g = p.xz*40.0; ivec2 c = ivec2(floor(g)); if (h2(c) < 0.05 && length(fract(g) - 0.5) < 0.2) m.alb = vec3(0.4);
  } else if (id < 11.5){ m.alb = vec3(1.0); m.ior = 1.5; m.rough = 0.01; m.absorb = vec3(0.04, 0.02, 0.03);
  } else if (id < 12.5){                               // agar
    m.alb = vec3(0.62, 0.34, 0.1)*(0.9 + 0.1*noise3(p*20.0)); m.rough = 0.12; m.sss = 0.6; m.sssCol = vec3(1.0, 0.65, 0.25);
  } else {                                             // colonies
    vec2 q = p.xz - dishC(id > 13.05 ? 1 : 0); ivec2 c = ivec2(floor(q/0.075)) + ivec2(id > 13.05 ? 100 : 0, 0);
    float hc = h2(c + ivec2(13, 13));
    m.alb = hc < 0.5 ? vec3(0.95, 0.9, 0.75) : hc < 0.8 ? vec3(0.98, 0.85, 0.4) : hc < 0.93 ? vec3(0.95, 0.6, 0.3) : vec3(0.98, 0.98, 0.95);
    m.alb *= 0.85 + 0.2*noise3(p*90.0); m.rough = hc < 0.6 ? 0.18 : 0.45; m.sss = 0.5; m.sssCol = m.alb;
  }
  return m;
}
float flameDen(vec3 p, int i, out float yv){
  vec3 q = p - flameC(i);
  float lean = uP[2];
  q.x -= lean*0.5*max(q.y + 0.12, 0.0)*1.8;                          // pushed over by the breath
  q.x += (noise3(vec3(uTime*3.0, q.y*8.0, float(i))) - 0.5)*0.04*max(q.y + 0.1, 0.0)*4.0;
  float up = 2.5*(1.0 + 0.08*sin(uTime*11.0 + float(i))), rad = 0.075*(1.0 - 0.4*lean);
  vec3 s = vec3(q.x, q.y/(q.y > 0.0 ? up : 0.9), q.z);
  float d = length(s)/rad;
  yv = q.y/(rad*up);
  return d;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uScene == 1 || (uP[1] < 0.01 && uP[3] < 0.01)) return vec4(0.0, 0.0, 0.0, 1.0);
  // bounding slab around the candle tops (flames + smoke)
  vec3 bc = vec3(0.0, TOP + CH + 0.55, 0.0), oc = ro - bc; float R = 1.05;
  float b = dot(oc, rd), c = dot(oc, oc) - R*R, h = b*b - c; if (h < 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  h = sqrt(h); float t0 = max(-b - h, 0.0), t1 = min(-b + h, tmax); if (t1 <= t0) return vec4(0.0, 0.0, 0.0, 1.0);
  const int N = 48; float dt = (t1 - t0)/float(N);
  vec3 acc = vec3(0.0); float Tr = 1.0;
  for (int k = 0; k < N; k++){
    vec3 p = ro + rd*(t0 + (float(k) + jit)*dt);
    vec3 e = vec3(0.0); float sm = 0.0;
    for (int i = 0; i < 5; i++){
      vec3 w = p - candleP(i) - vec3(0.0, CH, 0.0);
      if (abs(w.x) > 0.6 || abs(w.z) > 0.35 || w.y < -0.05) continue;
      if (uP[1] > 0.01){
        float yv; float d = flameDen(p, i, yv);
        if (d < 1.3){
          float shell = smoothstep(1.05, 0.6, d), core = smoothstep(0.55, 0.15, length(vec3(w.x, w.y - 0.1, w.z))/0.06);
          vec3 cY = mix(vec3(1.0, 0.32, 0.05), vec3(1.0, 0.82, 0.5), smoothstep(0.95, 0.3, d))*16.0;
          float blue = smoothstep(0.75, 1.0, d)*smoothstep(1.25, 1.0, d)*smoothstep(0.3, -0.4, yv);
          e += (cY*shell*smoothstep(-0.35, 0.25, yv)*(1.0 - 0.85*core) + vec3(0.2, 0.35, 1.0)*2.5*blue)*uP[1];
        }
      }
      if (uP[3] > 0.01 && w.y > 0.05){                  // smoke wisps curling up from the wick
        float yy = w.y - 0.05;
        vec2 c2 = vec2(0.06*sin(yy*7.0 - uTime*2.2 + float(i)) + 0.12*yy*uP[2], 0.04*cos(yy*5.0 - uTime*1.7 + float(i)*2.0));
        float rr = length(vec2(w.x, w.z) - c2);
        float wid = 0.012 + 0.06*yy;
        sm += uP[3]*exp(-rr*rr/(wid*wid))*smoothstep(0.75, 0.1, yy)*(0.5 + noise3(p*14.0 - vec3(0.0, uTime*1.5, 0.0)))*0.9/(1.0 + 10.0*yy);
      }
    }
    acc += Tr*(e + vec3(0.6, 0.6, 0.65)*sm*1.6)*dt;
    Tr *= exp(-(dot(e, vec3(0.3))*0.02 + sm*6.0)*dt);
  }
  return vec4(acc, Tr);
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const AC = RLKIT.accent, PINK = '#ff8fb1', CTOP = 0.75;
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const orb = (r, a, y, tgt) => [tgt[0] + Math.sin(a) * r, y, tgt[2] + Math.cos(a) * r];
const hh = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
// P: t, flame, lean, smoke, beads, growth, densR, densL, ember
function PT(t, o = {}) { return { P: [t, o.flame ?? 1, o.lean ?? 0, o.smoke ?? 0, o.beads ?? 0, 0, 0, 0, o.ember ?? 0], V: [[0, 0, 0, 0]], id: 0 }; }
function LB(t, o = {}) { return { P: [t, 0, 0, 0, 0, o.grow ?? 1, o.densR ?? 0.6, o.densL ?? 0.04, 0], V: [[0, 0, 0, 0]], id: 1 }; }
// blow-out timeline relative to its start tb: lean grows, flames die, embers glow, smoke rises
function blowState(t, tb) {
  const d = t - tb; if (d < 0) return { flame: 1, lean: 0, smoke: 0, ember: 0 };
  const lean = clamp(d / 0.35), flame = 1 - clamp((d - 0.25) / 0.35), ember = d > 0.5 ? Math.exp(-(d - 0.5) * 1.6) : 0, smoke = clamp((d - 0.45) / 0.6) * Math.exp(-Math.max(0, d - 4) * 0.5);
  return { flame, lean: lean * (d < 0.9 ? 1 : Math.exp(-(d - 0.9) * 2)), smoke, ember };
}
// spit droplets: 2D glints thrown from the left (the blower's mouth, off screen), falling onto the cake
const DROPS = Array.from({ length: 90 }, (_, i) => ({ v: 2.4 + 2.2 * hh(i * 1.3), z: (hh(i * 2.7) - 0.5) * 1.4, y: (hh(i * 3.9) - 0.4) * 0.5, sz: 0.4 + hh(i * 5.1), d: hh(i * 7.7) * 0.5 }));
function drops(ctx, t, tb, a = 1, o = {}) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [i, q] of DROPS.entries()) {
    const d = t - tb - q.d; if (d < 0) continue;
    const x0 = -3.2, y0 = 1.55 + q.y, x = x0 + q.v * d, y = y0 - 2.4 * d * d, z = q.z;
    if (y < CTOP + 0.02 && Math.hypot(x, z) < 1.1) continue;                // landed: the 3D bead takes over
    if (y < 0) continue;
    const p = project([x, y, z]), pp = project([x - q.v * 0.03, y + 4.8 * d * 0.03, z]); if (p[2] <= 0) continue;
    const r = (o.scale ?? 1) * (2 + 4 * q.sz) * 6 / p[2];
    const al = a * (0.55 + 0.45 * q.sz) * clamp(d / 0.05);
    ctx.strokeStyle = `rgba(210,240,255,${al * 0.6})`; ctx.lineWidth = r; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pp[0], pp[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
    const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 1.6); g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(1, 'rgba(180,230,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], r * 1.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// faint breath streaks
function breath(ctx, t, tb, a = 1) {
  const d = t - tb; if (d < 0 || d > 1.4) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) { const ph = (d * 1.6 + hh(i * 3.1)) % 1, y = 1.35 + (hh(i * 5.3) - 0.5) * 0.6, z = (hh(i * 7.9) - 0.5) * 0.9;
    const p0 = project([-3.4 + ph * 3.2, y, z]), p1 = project([-3.4 + ph * 3.2 + 0.7, y - 0.05, z]);
    glowLine(ctx, [p0, p1], 1, 4, 'rgba(200,230,255,0.9)', { alpha: a * 0.35 * Math.sin(ph * Math.PI) * (1 - d / 1.4) }); }
  ctx.restore();
}
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, 'rgba(10,8,14,0.62)'); g.addColorStop(1, 'rgba(10,8,14,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 620);
  const b = ctx.createLinearGradient(0, 1360, 0, 1700); b.addColorStop(0, 'rgba(10,8,14,0)'); b.addColorStop(0.5, 'rgba(10,8,14,0.55)'); b.addColorStop(1, 'rgba(10,8,14,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1360, W, 340);
};
function chip(ctx, t, t0, t1, s, x, y, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.4, t))), size = o.size ?? 40;
  ctx.save(); ctx.globalAlpha *= a; font(ctx, size, 700); ctx.letterSpacing = '3px';
  const w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
  ctx.translate(x, y + (1 - k) * 30);
  ctx.fillStyle = 'rgba(14,10,20,0.74)'; ctx.strokeStyle = o.col ?? AC; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = o.col ?? AC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 3);
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
const CK = [0, 0.85, 0];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('match', 0.0, { gain: -4 }); S('stamp', T('harmless') + 0.05); S('riser', T('tested') - 0.5); S('ding', T('tested') + 0.05, { gain: -4 }); },
  gl(sc, t) { const k = E(t, 0, sc.T.end + 0.5);
    return { cam: cam(lerp3(orb(6.6, 0.3, 3.0, CK), orb(5.8, 0.15, 2.6, CK), k), CK, 34, 0.03), ...PT(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, T('But') - 0.1, 'HARMLESS?', W / 2, 300, 140, { stagger: 0.03 });
    kinetic(ctx, t, T('But') - 0.05, sc.T.end + 0.1, 'SCIENTISTS TESTED IT', W / 2, 300, 96, { col: AC, barCol: AC, stagger: 0.022 });
  },
};
RLKIT.scenes.study = {
  sfx(sc, S) { S('stamp', sc.T.at + 0.15); S('blip', T('pizza') - 0.05); S('blip', T('fake') - 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    return { cam: cam(lerp3(orb(7.6, -0.5, 3.6, CK), orb(6.8, -0.3, 3.1, CK), k), CK, 34, 0.02), ...PT(t) }; },
  ui(ctx, sc, t) {
    stamp(ctx, t, sc.T.at + 0.1, sc.T.end + 0.1, 'CLEMSON UNIVERSITY', W / 2, 290, { size: 80, col: AC, rot: -0.03, sub: 'FOOD SAFETY STUDY · 2017' });
    chip(ctx, t, T('pizza') - 0.1, sc.T.end + 0.1, '1 · EAT PIZZA', W / 2 - 200, 470, { size: 34, col: '#ffd166' });
    chip(ctx, t, T('candles on') - 0.1, sc.T.end + 0.1, '2 · BLOW', W / 2 + 230, 470, { size: 34, col: PINK });
    pin3(ctx, t, T('fake') - 0.1, sc.T.end + 0.2, [-0.9, 0.55, 0.6], 'foam + real frosting', { dx: 60, dy: 330, below: true, size: 36 });
  },
};
const DISH_R = [0.0, 0.1, 1.08], DISH_L = [0.0, 0.1, -1.08];
RLKIT.scenes.dish = {
  sfx(sc, S) { S('whoosh', sc.T.at - 0.1); S('squelch', T('grew') - 0.05); S('squelch', T('landed') + 0.1, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), g = E(t, T('grew') - 0.2, sc.T.end + 0.6);
    return { cam: cam(lerp3([0.5, 3.0, 4.2], [0.35, 2.4, 3.5], k), lerp3([0.0, 0.1, 1.0], [0.0, 0.1, 1.08], k), 34, 0.01), ...LB(t, { grow: 0.1 + 0.9 * g }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('grew') - 0.1, 'SCRAPE IT UP', W / 2, 300, 110, { stagger: 0.03 });
    kinetic(ctx, t, T('grew') - 0.05, sc.T.end + 0.1, 'GROW IT', W / 2, 300, 130, { col: AC, barCol: AC, stagger: 0.03 });
    title(ctx, t, sc.T.at + 0.3, sc.T.end, 'BACTERIA COLONIES · ILLUSTRATION', W / 2, 420, 30, { weight: 600, ls: '4px', col: 'rgba(255,255,255,0.82)' });
  },
};
RLKIT.scenes.times = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('riser', T('fifteen') - 0.5); S('stamp', T('fifteen') + 0.05); S('pop', T('bacteria.') + 0.05, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    return { cam: cam(lerp3([0.0, 7.6, 4.0], [0.0, 7.1, 3.6], k), [0.0, 0.1, -0.35], 36, 0.0), ...LB(t, { grow: 1 }) }; },
  ui(ctx, sc, t) {
    title(ctx, t, sc.T.at + 0.05, sc.T.end + 0.1, 'ON AVERAGE', W / 2, 280, 64, { ls: '6px' });
    counter(ctx, t, T('fifteen') - 0.35, sc.T.end + 0.1, 1, 15, W / 2, 430, 170, (v) => `~${Math.round(v)}×`, { dur: 0.7, col: AC, label: 'more bacteria' });
    const L = project(DISH_L), R = project(DISH_R);
    chip(ctx, t, sc.T.at + 0.3, sc.T.end + 0.1, 'NOT BLOWN', W / 2, L[1], { size: 36, col: '#ffffff' });
    chip(ctx, t, sc.T.at + 0.4, sc.T.end + 0.1, 'BLOWN ON', W / 2, R[1], { size: 36, col: PINK });
  },
};
let TB0 = 0;
const BLOW_T = [0.0, 1.15, 0.0];
RLKIT.scenes.blow = {
  prep(sc) { TB0 = T('blow hard') - 0.15; },
  sfx(sc, S) { S('blow', TB0 - 0.05); S('fizz', TB0 + 0.45, { gain: -4 }); S('blip', T('droplets') - 0.05); S('stamp', T('spit') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), b = blowState(t, TB0);
    return { cam: cam(lerp3(orb(5.0, 0.15, 2.1, BLOW_T), orb(4.4, 0.05, 1.9, BLOW_T), k), BLOW_T, 34, 0.02), ...PT(t, { ...b, beads: 0.5 * clamp((t - TB0 - 0.5) / 1.5) }) }; },
  ui(ctx, sc, t) {
    breath(ctx, t, TB0); drops(ctx, t, TB0 + 0.05);
    kinetic(ctx, t, sc.T.at + 0.05, T('droplets') - 0.15, 'BLOW HARD…', W / 2, 300, 120, { stagger: 0.03 });
    kinetic(ctx, t, T('droplets') - 0.1, sc.T.end + 0.1, 'SPIT DROPLETS', W / 2, 300, 110, { col: PINK, barCol: PINK, stagger: 0.028 });
  },
};
RLKIT.scenes.rain = {
  sfx(sc, S) { S('splat', T('rain') + 0.05); S('splat', T('icing') - 0.1, { gain: -3 }); S('blip', T('Some people') - 0.05); S('stamp', T('way more') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), b = blowState(t, TB0);
    return { cam: cam(lerp3([0.7, 1.75, 2.3], [0.5, 1.45, 1.9], k), [0.1, CTOP, 0.3], 34, 0.01), ...PT(t, { ...b, beads: 0.5 + 0.5 * E(t, sc.T.at, sc.T.at + 2.5) }) }; },
  ui(ctx, sc, t) {
    drops(ctx, t, sc.T.at - 0.6, 0.9, { scale: 0.7 });
    kinetic(ctx, t, sc.T.at + 0.05, T('Some people') - 0.1, 'RAINING DOWN', W / 2, 300, 116, { stagger: 0.03 });
    kinetic(ctx, t, T('Some people') - 0.05, sc.T.end + 0.1, 'SOME SPRAY MORE', W / 2, 300, 100, { col: PINK, barCol: PINK, stagger: 0.025 });
    chip(ctx, t, T('way more') + 0.1, sc.T.end + 0.1, 'ONE: OVER 120× MORE', W / 2, 430, { size: 34, col: PINK });
  },
};
RLKIT.scenes.panic = {
  sfx(sc, S) { S('whoosh', sc.T.at); S('ding', T('No.') + 0.05); S('blip', T('very small') - 0.05); S('stamp', T('scientist') + 0.05, { gain: -4 }); S('ding', T('very small') + 0.6, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), b = blowState(t, TB0);
    return { cam: cam(lerp3(orb(7.4, -0.25, 2.6, CK), orb(6.6, 0.0, 2.9, CK), k), CK, 34, 0.02), ...PT(t, { ...b, smoke: Math.max(0.25, b.smoke), beads: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('No.') - 0.1, 'PANIC?', W / 2, 300, 140, { stagger: 0.03 });
    kinetic(ctx, t, T('No.') - 0.05, sc.T.end + 0.1, 'NOPE', W / 2, 300, 150, { col: AC, barCol: AC, stagger: 0.03 });
    chip(ctx, t, T('scientist') - 0.05, sc.T.end + 0.1, 'LEAD SCIENTIST · PAUL DAWSON', W / 2, 600, { size: 30, col: '#ffffff' });
    meter(ctx, t, T('chance') - 0.1, sc.T.end + 0.1, W / 2, 470, 640, 0.06, 'RISK OF GETTING SICK', { val: () => 'VERY SMALL', col: AC });
  },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('match', sc.T.at + 0.1, { gain: -3 }); S('riser', T('cold') - 0.5); S('ding', T('cold') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, DURATION), lit = E(t, sc.T.at + 0.1, sc.T.at + 0.6);
    return { cam: cam(lerp3(orb(5.8, 0.15, 2.6, CK), orb(6.6, 0.3, 3.0, CK), k), CK, 34, 0.03), ...PT(t, { flame: lit, beads: 1 - lit, smoke: 0.3 * (1 - lit) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'BIRTHDAY KID SICK?', W / 2, 280, 92, { bar: false, stagger: 0.02 });
    kinetic(ctx, t, T('skip') - 0.1, DURATION + 1, 'SKIP THE SLICE', W / 2, 410, 116, { col: PINK, barCol: PINK, stagger: 0.028 });
  },
};
