// Real kit: "Why Your Tape Measure Has a Loose Tip" (shorts/tape-wiggle). JS VIDEO STYLE (built like rl-jet.js).
// 1 unit = 1 cm. The tape lies along +x, its printed zero at x = uP[2]; the steel hook (thickness TH = 1/16 in) rides on three rivets in
// slots and slides by exactly TH (uP[1]: 0 = pushed in, 1 = pulled out), as in Stanley's patent US4930227. So the inner face of the hook is
// at zero when pulled, and the outer face is at zero when pushed. Settings (uScene): 0 workshop board, 1 skirting board in a room, 2 nail in a plank.
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.36, vig: 0.24, grain: 0.014, sat: 1.05, fill: 6.5, backdrop: [0.3, 0.34, 0.42] };
RLKIT.glsl = `
#define MAXT 90.0
#define STEPS 200
// uP: 0 time, 1 slide, 2 x of printed zero, 3 blade length out, 4 glue, 5 nail glow, 6 red mood, 7 hook glow, 8 rattle angle, 9 board end x, 10 blade height at the case, 11 tape y
const float TH = 0.16;      // hook steel thickness = its travel (1/16 in = 1.6 mm)
const float RC = 2.15;      // radius of the blade's curved section
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 red = mix(vec3(1.0), vec3(1.15, 0.3, 0.22), uP[6]); dist = 40.0;
  if (i == 0){ L = normalize(vec3(uScene == 1 ? 0.35 : -0.55, 0.8, 0.55)); col = vec3(3.5, 3.2, 2.85)*red; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(0.75, 0.5, -0.55)); col = vec3(1.7, 1.9, 2.3)*mix(vec3(1.0), red, 0.5); soft = 14.0; }
  else { L = normalize(vec3(uScene == 1 ? 0.1 : -0.75, 0.22, 0.65)); col = vec3(0.75, 0.78, 0.85)*red; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.034, 0.036, 0.042)*(0.65 + 0.35*n.y)*mix(vec3(1.0), vec3(1.1, 0.5, 0.45), uP[6]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.01, 0.011, 0.014) + vec3(0.03, 0.033, 0.04)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.4, 2.3, 2.15)*smoothstep(0.80, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));
    c += vec3(1.7, 1.8, 2.0)*smoothstep(0.07, 0.0, abs(d.y - 0.3))*smoothstep(0.1, 0.6, d.x);
    c += vec3(1.5)*smoothstep(0.12, 0.0, abs(d.y - 0.12))*smoothstep(-0.1, -0.6, d.x);
    c = mix(c, c*vec3(1.4, 0.35, 0.28), uP[6]*0.8);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float ext2(float d, float h, float r){ vec2 w = vec2(d, h) + r; return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float tri(float x){ return abs(fract(x) - 0.5)*2.0; }
// ---- tape blade + hook, local space: x = distance from the printed zero
float liftY(float u){ return uP[10]*smoothstep(1.5, max(uP[3], 3.0), u); }
vec2 rivetP(int i){ return i == 0 ? vec2(0.92, 0.0) : vec2(1.78, i == 1 ? -0.42 : 0.42); }
float plateTop(float z){ return RC - sqrt(max((RC - 0.02 - TH)*(RC - 0.02 - TH) - z*z, 0.01)); }
vec2 tape(vec3 p){
  vec3 b = p; b.y -= liftY(p.x);
  float r = length(vec2(b.y - RC, b.z)), x0 = TH + 0.015;
  float blade = max(abs(r - RC) - 0.02, max(abs(b.z) - 1.25, max(x0 - b.x, b.x - uP[3] - 1.0)));
  blade = max(blade, b.y - RC);
  blade = max(blade, (0.3 - (b.x - x0) - (1.25 - abs(b.z)))*0.707);           // clipped corners at the tip
  vec2 res = vec2(blade, 1.0);
  // hook: rattles about the middle of its plate, slides by TH
  vec3 h = p - vec3(TH*(1.0 - uP[1]), 0.0, 0.0);
  if (uP[8] != 0.0){ vec2 c = vec2(1.2, 0.0); h.xz = rot(uP[8])*(h.xz - c) + c; h.xy = rot(uP[8]*0.5)*(h.xy - c) + c; }
  float hb = sdBox(h - vec3(1.2, -0.3, 0.0), vec3(1.7, 1.2, 1.4));
  if (hb > 0.3) return opU(res, vec2(hb, 2.0));
  float hr = length(vec2(h.y - RC, h.z));
  float hw = mix(1.06, 0.74, smoothstep(0.2, 2.4, h.x));
  float outl = rbox2(vec2(h.x - 1.14, h.z), vec2(1.3, hw), 0.28);
  float plate = ext2(outl, abs(hr - (RC - 0.02 - TH*0.5)) - TH*0.5, 0.02); plate = max(plate, h.y - RC);
  for (int i = 0; i < 3; i++){ vec2 rv = rivetP(i); vec2 q = h.xz - rv; q.x -= clamp(q.x, -TH, 0.0); plate = max(plate, -(length(q) - 0.135)); }
  // leg: stamped steel, rounded lower corners, nail slot, pencil notch, gripping teeth
  float leg = ext2(rbox2(vec2(h.z, h.y + 0.25), vec2(1.06, 0.9), 0.2), abs(h.x + TH*0.5) - TH*0.5, 0.02);
  leg = max(leg, -rbox2(vec2(h.z, h.y + 0.56), vec2(0.42, 0.13), 0.12));
  leg = max(leg, (-h.y - 1.15 + 0.05*tri(h.z*6.0))*0.8);
  leg = max(leg, (0.16 - (h.y + 1.15) - abs(h.z))*0.7);
  leg = smax(leg, (RC - 0.02 - TH) - hr, 0.06);
  leg -= 0.022*smoothstep(0.07, 0.02, abs(abs(h.z) - 0.74))*smoothstep(0.42, 0.3, abs(h.y + 0.5));   // pressed stiffening ribs
  res = opU(res, vec2(smin(plate, leg, 0.05), 2.0));
  // rivets belong to the blade
  for (int i = 0; i < 3; i++){
    vec2 rv = rivetP(i); vec3 q = p - vec3(rv.x, plateTop(rv.y), rv.y);
    q.yz = rot(-rv.y/(RC - 0.18))*q.yz;
    float hd = length(q*vec3(1.0, 1.7, 1.0) + vec3(0.0, 0.11, 0.0)) - 0.205; hd = max(hd*0.62, 0.004 - q.y);
    hd = min(hd, sdCyl(q + vec3(0.0, 0.1, 0.0), 0.12, 0.12));
    res = opU(res, vec2(hd, 3.0));
    if (uP[4] > 0.01){ vec3 g = q - vec3(0.04, 0.02, 0.0); float bl = (length(g*vec3(0.8, 1.9, 0.9)) - 0.46*uP[4] - 0.05*sin(q.x*7.0 + float(i)*2.0)*sin(q.z*8.0))*0.5; res = opU(res, vec2(bl, 4.0)); }
  }
  return res;
}
// ---- case: centre of its side profile, z half depth 1.72
vec3 casec(){ return vec3(uP[3] + 3.55, uP[10] - 0.34 + 3.35, 0.0); }
float prof(vec2 q){ float r = q.x > 0.0 ? (q.y > 0.0 ? 1.7 : 0.7) : (q.y > 0.0 ? 2.5 : 0.35); return rbox2(q, vec2(3.55, 3.35), r); }
vec2 tcase(vec3 p){
  vec3 q = p - casec(); float bb = sdBox(q - vec3(-0.2, 0.0, 0.0), vec3(4.2, 3.7, 2.1)); if (bb > 0.6) return vec2(bb, 5.0);
  float az = abs(q.z), s = length(q.xy - vec2(0.25, -0.25)) - 2.62, pf = prof(q.xy);
  // rubber overmould: full depth, with grip ribs along the top and back
  float ru = ext2(pf, az - 1.72, 0.32);
  float ang = atan(q.y - 0.2, q.x - 0.2); float rib = smoothstep(0.35, 0.75, tri(ang*5.0))*smoothstep(0.15, 0.45, ang)*smoothstep(2.35, 2.1, ang);
  ru += 0.07*rib*smoothstep(-0.5, -0.15, pf)*smoothstep(1.6, 1.3, az);
  ru = max(ru, -max(s - 0.05, 1.5 - az));                                     // recess for the side disc
  ru += 0.03*smoothstep(0.05, 0.0, az);                                       // mould seam between the halves
  ru = max(ru, -sdRBox(q - vec3(-3.4, -2.86, 0.0), vec3(0.8, 0.28, 1.42), 0.1));   // mouth
  vec2 res = vec2(ru*0.85, 6.0);
  float di = ext2(s, az - 1.66, 0.1);
  di = max(di, -max(abs(s + 0.42) - 0.035, 1.6 - az));                        // trim groove
  res = opU(res, vec2(di, 5.0));
  res = opU(res, vec2(ext2(s + 0.87, az - 1.685, 0.01), 7.0));                // label
  for (int i = 0; i < 3; i++){ vec2 c = i == 0 ? vec2(2.75, -2.6) : i == 1 ? vec2(2.55, 2.35) : vec2(-2.7, -2.1); vec2 d = q.xy - c;
    float sc = ext2(length(d) - 0.2, az - 1.74, 0.02); vec2 e = abs(rot(0.5 + float(i))*d); sc = max(sc, -max(max(min(e.x, e.y) - 0.035, max(e.x, e.y) - 0.13), 1.68 - az));
    res = opU(res, vec2(sc, 3.0)); }
  // lock button on the sloping front
  vec3 l = q - vec3(-3.05, 1.15, 0.0); l.xy = rot(0.28)*l.xy; float lk = sdRBox(l, vec3(0.42, 0.85, 0.75), 0.16); lk += 0.05*smoothstep(0.3, 0.8, tri(l.y*4.5))*step(l.x, -0.2);
  return opU(res, vec2(lk*0.85, 8.0));
}
// ---- surroundings
vec2 setting(vec3 p){
  vec2 r;
  if (uScene == 0){
    r = vec2(sdRBox(p - vec3(uP[9] + 22.0, -1.92, -0.6), vec3(22.0, 1.9, 4.45), 0.14), 10.0);   // the 2x4 board
    r = opU(r, vec2(p.y + 3.84, 11.0));                                                         // bench
    r = opU(r, vec2(p.z + 17.0, 12.0));                                                         // pegboard
    vec3 q = p - vec3(6.5, 10.5, -16.0);                                                        // hammer, saw, pencil
    r = opU(r, vec2(min(sdRBox(q, vec3(0.6, 5.2, 0.5), 0.35), sdRBox(q - vec3(-0.4, 5.2, 0.2), vec3(2.6, 0.9, 0.8), 0.3)), 15.0));
    q = p - vec3(-7.5, 8.5, -16.3); r = opU(r, vec2(max(sdRBox(q, vec3(3.0, 5.5, 0.15), 0.1), dot(q.xy, vec2(-0.82, 0.57)) - 1.4), 16.0));
    q = p - vec3(-5.0, -3.5, -9.5); q.xz = rot(0.85)*q.xz; float a = atan(q.y, q.z); float hx = length(q.yz)*cos(mod(a, PI/3.0) - PI/6.0) - 0.32;
    r = opU(r, vec2(max(max(hx, abs(q.x) - 4.5), length(q.yz) - 0.1 - 0.28*(q.x + 4.5))*0.9, 17.0));
  } else if (uScene == 1){
    r = vec2(p.y + 1.17, 13.0);                                                                 // floorboards
    float sk = sdRBox(p - vec3(-1.0, 2.6, 0.0), vec3(1.0, 3.9, 60.0), 0.12); sk = min(sk, sdRBox(p - vec3(-1.2, 6.9, 0.0), vec3(0.75, 0.55, 60.0), 0.35));
    sk += 0.07*smoothstep(0.12, 0.0, abs(p.y - 5.4));
    r = opU(r, vec2(sk, 14.0)); r = opU(r, vec2(p.x + 1.25, 18.0)); r = opU(r, vec2(p.z + 24.0, 18.0));
    r = opU(r, vec2(sdRBox(p - vec3(0.0, 2.6, -23.9), vec3(80.0, 3.9, 1.0), 0.2), 14.0));
  } else {
    r = vec2(sdRBox(p - vec3(16.0, -3.17, -0.6), vec3(23.0, 2.0, 5.6), 0.18), 10.0);
    r = opU(r, vec2(p.y + 5.2, 11.0)); r = opU(r, vec2(p.z + 17.0, 12.0));
    vec3 q = p - vec3(0.17, 0.0, 0.0);      // nail: shank against the inside of the leg, rim of the head through the slot
    float nl = min(sdCyl(q - vec3(0.0, -1.0, 0.0), 0.14, 0.42), sdCyl(q - vec3(0.0, -0.56, 0.0), 0.37, 0.04) - 0.02);
    r = opU(r, vec2(nl, 19.0));
  }
  return r;
}
vec2 map(vec3 p){
  vec2 r = setting(p); vec3 q = p - vec3(uP[2], uP[11], 0.0);
  float bb = sdBox(q - vec3(uP[3]*0.5 + 0.5, 0.0, 0.0), vec3(uP[3]*0.5 + 1.6, 1.6, 1.5));
  if (bb < 0.25){ vec2 t = tape(q); t.x *= 0.92; r = opU(r, t); } else r = opU(r, vec2(bb, 1.0));
  return opU(r, tcase(q));
}
// ---- numerals as strokes (box about 0.6 x 1, centred)
float sg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b*clamp(dot(p, b)/dot(b, b), 0.0, 1.0)); }
float arc(vec2 p, vec2 c, float r, float mid, float ha){ p -= c; float a = mid - PI*0.5; p = vec2(cos(a)*p.x + sin(a)*p.y, -sin(a)*p.x + cos(a)*p.y); p.x = abs(p.x); vec2 s = vec2(sin(ha), cos(ha)); return s.y*p.x > s.x*p.y ? length(p - s*r) : abs(length(p) - r); }
float digit(vec2 p, int d){
  if (d == 0) return abs(sg(p, vec2(0.0, -0.2), vec2(0.0, 0.2)) - 0.25);
  if (d == 1) return min(sg(p, vec2(0.04, -0.45), vec2(0.04, 0.45)), sg(p, vec2(0.04, 0.45), vec2(-0.15, 0.28)));
  if (d == 2) return min(arc(p, vec2(0.0, 0.2), 0.25, 1.2, 1.75), min(sg(p, vec2(0.19, 0.03), vec2(-0.25, -0.45)), sg(p, vec2(-0.25, -0.45), vec2(0.27, -0.45))));
  if (d == 3) return min(arc(p, vec2(0.0, 0.22), 0.23, 0.45, 2.1), arc(p, vec2(0.0, -0.21), 0.25, -0.45, 2.1));
  if (d == 4) return min(sg(p, vec2(0.12, -0.45), vec2(0.12, 0.45)), min(sg(p, vec2(0.12, 0.45), vec2(-0.27, -0.18)), sg(p, vec2(-0.27, -0.18), vec2(0.28, -0.18))));
  if (d == 5) return min(min(sg(p, vec2(0.22, 0.45), vec2(-0.18, 0.45)), sg(p, vec2(-0.18, 0.45), vec2(-0.22, 0.02))), arc(p, vec2(-0.01, -0.18), 0.27, -0.15, 2.4));
  if (d == 7) return min(sg(p, vec2(-0.25, 0.45), vec2(0.26, 0.45)), sg(p, vec2(0.26, 0.45), vec2(-0.08, -0.45)));
  if (d == 8) return min(abs(length(p - vec2(0.0, 0.235)) - 0.21), abs(length(p - vec2(0.0, -0.205)) - 0.25));
  if (d == 9) p = -p;
  return min(abs(length(p - vec2(0.0, -0.2)) - 0.25), sg(p, vec2(-0.23, -0.1), vec2(0.1, 0.45)));
}
float number(vec2 p, int n){ bool two = n > 9; int a = two ? n/10 : n; float d = digit(p + vec2(two ? 0.36 : 0.0, 0.0), a); if (two) d = min(d, digit(p - vec2(0.36, 0.0), n - 10*a)); return d; }
vec3 pine(vec3 p, out float ro){
  // growth rings round an off-axis heart line, so the end shows arcs and the faces show long grain
  vec3 w = p; w.yz += 0.35*(vec2(fbm3(vec3(p.x*0.12, p.yz*0.3), 3), fbm3(vec3(p.x*0.12 + 9.0, p.yz*0.3), 3)) - 0.45)*vec2(2.0, 2.6);
  float f = fract(length(w.yz - vec2(-9.0, 1.5))*2.6 + 0.4*fbm3(vec3(p.x*0.1, p.yz), 2)); float late = smoothstep(0.35, 0.92, f)*smoothstep(1.0, 0.95, f);
  float fib = fbm3(vec3(p.x*0.8, p.y*22.0, p.z*22.0), 3);
  ro = 0.5 + 0.25*fib; return mix(vec3(0.66, 0.47, 0.28), vec3(0.45, 0.25, 0.11), late*0.75)*(0.78 + 0.42*fib);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); vec3 q = p - vec3(uP[2], uP[11], 0.0);
  if (id < 1.5){
    // blade: yellow lacquered steel, 1/16 in ticks on both edges, inch numerals, scuffs and lacquer wear
    float u = q.x/2.54, w = fbm3(p*vec3(2.0, 1.0, 7.0), 4), fw = 0.004 + 0.0007*length(p - uRo);
    m.alb = vec3(0.93, 0.66, 0.035)*(0.9 + 0.16*w); m.rough = 0.24 + 0.16*w;
    if (n.y > 0.0){
      float ed = 1.25 - abs(q.z), s = u*16.0, i = floor(s + 0.5), dx = abs(s - i)/16.0*2.54; int k = int(i);
      float len = (k % 16 == 0) ? 2.5 : (k % 8 == 0) ? 0.72 : (k % 4 == 0) ? 0.55 : (k % 2 == 0) ? 0.42 : 0.29;
      float ink = smoothstep(0.016 + fw, 0.016, dx)*step(ed, len)*step(0.5, i);
      int num = int(floor(u + 0.85));                                          // numeral sits just before its inch line
      if (num > 0){ vec2 g = vec2(q.x - float(num)*2.54 + (num > 9 ? 0.72 : 0.42), -q.z)/0.98; ink = max(ink, smoothstep(0.075 + fw, 0.075, number(g, num))); }
      m.alb = mix(m.alb, vec3(0.02), ink*(0.93 - 0.25*smoothstep(0.55, 0.75, fbm3(p*9.0, 3))));
      float scr = smoothstep(0.80, 0.86, noise3(vec3(p.x*0.7, p.z*55.0, 2.0)))*smoothstep(0.45, 0.7, fbm3(p*1.1, 2)); m.alb = mix(m.alb, vec3(0.6, 0.52, 0.3), 0.35*scr); m.rough += 0.12*scr;
    } else m.alb *= 0.75;
    m.alb = mix(m.alb, vec3(0.5, 0.48, 0.42), 0.6*smoothstep(0.02, 0.0, 1.25 - abs(q.z)));
  } else if (id < 2.5){
    // stamped, nickel-plated hook: directional brushing, dark grime near the slots and in patches
    bool fr = abs(n.x) > 0.6; float br = fbm3(q*(fr ? vec3(2.0, 60.0, 3.0) : vec3(5.0, 4.0, 70.0)), 3), bl = fbm3(p*3.0, 3);
    m.alb = vec3(0.66, 0.67, 0.69)*(0.72 + 0.34*br + 0.14*bl); m.metal = 0.42; m.rough = 0.2 + 0.22*br;
    float gr = 0.0; vec3 h = q - vec3(TH*(1.0 - uP[1]), 0.0, 0.0);
    for (int i = 0; i < 3; i++){ vec2 d = h.xz - rivetP(i); d.x -= clamp(d.x, -TH, 0.0); gr = max(gr, smoothstep(0.2, 0.135, length(d))); }
    m.alb *= (1.0 - 0.55*gr*step(0.4, n.y))*(1.0 - 0.16*smoothstep(0.35, 0.8, fbm3(p*vec3(9.0, 9.0, 3.0) + 4.0, 4)));
    float sl = step(h.x, 0.01)*smoothstep(0.45, 0.8, abs(n.z));                 // the edge that shows the steel's thickness
    m.emit = vec3(1.0, 0.62, 0.08)*uP[7]*0.9*sl; m.alb = mix(m.alb, vec3(1.0, 0.75, 0.2), uP[7]*sl*0.7);
  } else if (id < 3.5){
    float a = fbm3(p*14.0, 3); m.alb = vec3(0.8, 0.79, 0.76)*(0.75 + 0.35*a); m.metal = 0.45; m.rough = 0.16 + 0.15*a;
  } else if (id < 4.5){
    m.alb = vec3(0.82, 0.81, 0.76)*(0.92 + 0.1*fbm3(p*5.0, 3)); m.rough = 0.12; m.sss = 0.3; m.sssCol = vec3(1.0, 0.95, 0.85);
  } else if (id < 5.5){
    // blue ABS side disc: fine spark texture, scuffs
    float a = fbm3(p*26.0, 2), s = smoothstep(0.78, 0.86, noise3(vec3(rot(0.5)*p.xy*vec2(1.3, 34.0), 1.0)))*smoothstep(0.45, 0.65, fbm3(p*0.9, 3));
    m.alb = mix(vec3(0.02, 0.13, 0.38)*(0.85 + 0.3*a), vec3(0.22, 0.32, 0.5), 0.5*s); m.rough = 0.3 + 0.18*a;
  } else if (id < 6.5){
    float a = fbm3(p*18.0, 3), d = fbm3(p*1.3, 4); m.alb = vec3(0.035, 0.037, 0.042)*(0.8 + 0.5*a); m.rough = 0.55 + 0.2*a;
    m.alb = mix(m.alb, vec3(0.2, 0.16, 0.11), 0.35*smoothstep(0.5, 0.75, d)*smoothstep(0.5, 1.0, n.y + 0.4*a));    // sawdust settled on the rubber
  } else if (id < 7.5){
    // round printed label: 16 FT, ring of ticks, worn rim
    vec3 c = q - casec(); vec2 l = vec2(c.z > 0.0 ? c.x - 0.25 : 0.25 - c.x, c.y + 0.25); float r = length(l), a = atan(l.y, l.x), w = fbm3(p*6.0, 4);
    m.alb = vec3(0.9, 0.64, 0.04); m.rough = 0.28 + 0.15*w;
    float tk = smoothstep(0.035, 0.02, abs(fract(a/TAU*60.0) - 0.5)/60.0*TAU*r)*step(1.38, r)*step(r, 1.55);
    tk = max(tk, smoothstep(0.1, 0.085, number((l - vec2(0.0, 0.18))/1.25, 16)));
    vec2 f = (l - vec2(0.0, -0.83))/0.4;
    float ft = min(min(sg(f, vec2(-0.6, -0.45), vec2(-0.6, 0.45)), sg(f, vec2(-0.6, 0.45), vec2(-0.12, 0.45))), min(sg(f, vec2(-0.6, 0.03), vec2(-0.2, 0.03)), min(sg(f, vec2(0.1, 0.45), vec2(0.66, 0.45)), sg(f, vec2(0.38, 0.45), vec2(0.38, -0.45)))));
    tk = max(tk, smoothstep(0.11, 0.08, ft)); m.alb = mix(m.alb, vec3(0.015), tk);
    m.alb = mix(m.alb, vec3(0.6, 0.58, 0.5), 0.6*smoothstep(1.66, 1.75, r + 0.12*(w - 0.5)))*(0.88 + 0.2*w);
  } else if (id < 8.5){ float a = fbm3(p*20.0, 3); m.alb = vec3(0.86, 0.2, 0.02)*(0.8 + 0.3*a); m.rough = 0.3 + 0.15*a; }
  else if (id < 10.5){
    float ro; vec3 w = p - vec3(uScene == 0 ? uP[9] : 0.0, 0.0, 0.0); m.alb = pine(w, ro); m.rough = ro;
    if (n.x < -0.6){ m.alb *= 0.68 + 0.3*fbm3(vec3(p.y*2.0 + p.z*0.7, p.z*12.0, 1.0), 3); m.rough = 0.8; }       // sawn end grain
    float kr = length((w.xz - vec2(9.5, 2.3))*vec2(0.8, 1.2)) + 0.1*fbm3(p*3.0, 2); m.alb = mix(m.alb, vec3(0.2, 0.09, 0.035)*(1.0 + 0.3*sin(kr*38.0)), smoothstep(0.62, 0.5, kr)*step(0.5, n.y));
    m.alb *= 1.0 - 0.25*smoothstep(0.55, 0.75, fbm3(p*1.2 + 7.0, 4));
    if (uScene == 2) m.alb *= 1.0 - 0.5*smoothstep(0.3, 0.14, length(p.xz - vec2(0.17, 0.0)));
  } else if (id < 11.5){
    // bench: dark oiled planks with sawdust
    float px = p.z/6.5 + 0.35, pid = floor(px), f = fract(px); float g = fbm3(vec3(p.x*0.35 + pid*17.0, p.z*6.0, pid), 4);
    m.alb = mix(vec3(0.17, 0.10, 0.06), vec3(0.34, 0.21, 0.12), g)*(0.8 + 0.4*h1(pid*3.3 + 5.0)); m.alb *= 1.0 - 0.8*smoothstep(0.018, 0.006, min(f, 1.0 - f)); m.rough = 0.42 + 0.25*g;
    float dust = smoothstep(0.50, 0.72, fbm3(p*0.55 + 3.0, 4)), cr = fbm3(p*vec3(24.0, 1.0, 30.0), 2); m.alb = mix(m.alb, vec3(0.66, 0.49, 0.31), dust*smoothstep(0.3, 0.6, cr)*0.6); m.rough += 0.2*dust;
  } else if (id < 12.5){
    float ho = smoothstep(0.13, 0.11, length(fract(p.xy/2.54) - 0.5)); m.alb = vec3(0.30, 0.36, 0.36)*(0.85 + 0.25*fbm3(p*1.5, 3))*(1.0 - 0.9*ho)*(0.7 + 0.4*smoothstep(24.0, 2.0, p.y)); m.rough = 0.6;
  } else if (id < 13.5){
    // oak floorboards, running away from the wall
    float px = p.z/8.0 + 0.5, pid = floor(px), f = fract(px);
    float g = fbm3(vec3(p.x*0.25 + pid*13.0, p.z*4.0, pid*3.0), 4), po = noise3(vec3(p.x*1.3, p.z*34.0, pid));
    m.alb = mix(vec3(0.36, 0.21, 0.11), vec3(0.58, 0.38, 0.22), g)*(0.85 + 0.3*h1(pid*5.1 + 2.0))*(1.0 - 0.3*smoothstep(0.7, 0.9, po));
    m.alb *= 1.0 - 0.75*smoothstep(0.014, 0.004, min(f, 1.0 - f)); m.rough = 0.26 + 0.2*g;
  } else if (id < 14.5){
    // painted skirting board: brush marks and scuffs near the floor
    float a = fbm3(p*vec3(3.0, 14.0, 0.9), 4), sc = smoothstep(0.62, 0.78, fbm3(p*vec3(1.0, 2.0, 1.4) + 5.0, 4));
    m.alb = mix(vec3(0.74, 0.73, 0.69)*(0.9 + 0.12*a), vec3(0.42, 0.39, 0.34), 0.45*sc*smoothstep(4.0, -1.0, p.y)); m.rough = 0.32 + 0.2*a;
  } else if (id < 15.5){ m.alb = p.y > 14.6 ? vec3(0.3, 0.31, 0.33) : vec3(0.62, 0.16, 0.06); m.rough = 0.4; }
  else if (id < 16.5){ m.alb = vec3(0.58, 0.6, 0.62)*(0.85 + 0.2*fbm3(p*4.0, 2)); m.metal = 0.3; m.rough = 0.3; }
  else if (id < 17.5){
    vec3 l = p - vec3(-5.0, -3.5, -9.5); l.xz = rot(0.85)*l.xz; m.alb = vec3(0.75, 0.05, 0.03)*(0.85 + 0.3*fbm3(p*8.0, 3)); m.rough = 0.25;
    if (l.x < -3.35){ m.alb = vec3(0.75, 0.55, 0.34); m.rough = 0.7; } if (l.x < -4.15) m.alb = vec3(0.05);
  }
  else if (id < 18.5){ m.alb = vec3(0.27, 0.42, 0.40)*(0.92 + 0.12*fbm3(p*5.0, 4)); m.rough = 0.75; }
  else { float a = fbm3(p*16.0, 3); m.alb = vec3(0.58, 0.59, 0.62)*(0.7 + 0.45*a); m.metal = 0.4; m.rough = 0.22 + 0.2*a;
    m.alb *= 0.8 + 0.2*step(0.5, tri(p.x*9.0))*step(0.5, tri(p.z*9.0)); m.emit = vec3(0.35, 0.25, 0.06)*uP[5]; }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', GRN = '#59e38a', CYA = '#7fe6ff';
const TH = 0.16;
function cam(pos, tgt, fov = 32, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mix3 = (A, B, k, aper = 0, roll = 0) => cam(lerp3(A[0], B[0], k), lerp3(A[1], B[1], k), 32, aper, roll);
const P = (t, o = {}) => [t, o.s ?? 0, o.x ?? 0, o.ext ?? 13, o.glue ?? 0, o.nail ?? 0, o.red ?? 0, o.glow ?? 0, o.rat ?? 0, o.board ?? 0, o.lift ?? 0.34, o.y ?? 0];
// the wiggle: the hook clacks between its two stops. Its phase is zero at t = 0 and at the end of the film, so the replay loops.
const wig = (u, f = 3.2) => 0.5 - 0.5 * Math.tanh(3 * Math.cos(TAU * f * u)) / Math.tanh(3);
const rattle = (u, f = 3.2) => 0.022 * Math.sin(TAU * f * u) * Math.cos(TAU * f * 0.37 * u);

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// glowing zero line standing on the plane x = wx, with a "0" flag on top
function zeroLine(ctx, t, t0, t1, wx, z, y0, y1) {
  const a = fade(t, t0, t1, 0.15); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.4, t))), A = project([wx, y0, z]), B = project([wx, lerp(y0, y1, k), z]);
  ctx.save(); ctx.globalAlpha *= a; glowLine(ctx, [[A[0], A[1]], [B[0], B[1]]], 1, 7, CYA, { comp: 'source-over', alpha: a });
  const s = spring(inv(t0 + 0.1, t0 + 0.6, t)); ctx.translate(B[0], B[1] - 52); ctx.scale(s, s);
  ctx.fillStyle = CYA; ctx.beginPath(); ctx.roundRect(-48, -48, 96, 96, 22); ctx.fill();
  font(ctx, 74, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#071018'; ctx.fillText('0', 0, 5); ctx.restore();
}
// dimension bracket between two world points, label above (dy < 0) or below
function dimLine(ctx, t, t0, t1, a3, b3, label, o = {}) {
  const a = fade(t, t0, t1, 0.15); if (a <= 0) return;
  const A = project(a3), B = project(b3), col = o.col ?? YEL, k = ease.out(clamp(inv(t0, t0 + 0.35, t))), dy = o.dy ?? -90;
  const [l, r] = A[0] < B[0] ? [A, B] : [B, A], y = (l[1] + r[1]) / 2 + dy;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 6; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10; ctx.lineCap = 'round';
  for (const [q, d] of [[l, -1], [r, 1]]) {
    ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(q[0], y + 24 * Math.sign(dy)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(q[0] + d * (160 - 40 * k), y); ctx.lineTo(q[0] + d * 24, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(q[0] + d * 5, y); ctx.lineTo(q[0] + d * 32, y - 18); ctx.lineTo(q[0] + d * 32, y + 18); ctx.fill();
  }
  shadowText(ctx, label, clamp((l[0] + r[0]) / 2, 280, W - 280), y + Math.sign(dy) * 78, o.size ?? 80, col, { weight: 900 }); ctx.restore();
}
function tick(ctx, t, t0, x, y) { const k = clamp(inv(t0, t0 + 0.3, t)); if (k > 0) glowLine(ctx, [[x - 46, y], [x - 12, y + 36], [x + 52, y - 44]], k, 15, GRN, { comp: 'source-over' }); }
// arrow along the tape, anchored to two world points
function arrow3(ctx, t, t0, t1, a3, b3, dy) { const a = fade(t, t0, t1, 0.15); if (a <= 0) return; const A = project(a3), B = project(b3);
  glowLine(ctx, [[A[0], A[1] + dy], [B[0], B[1] + dy]], ease.out(clamp(inv(t0, t0 + 0.5, t))), 13, YEL, { head: true, alpha: a, comp: 'source-over' }); }

// opening shot: tight on the steel tip, sticking out past the end of the board; the case is a blur behind it
const WA = [[-21, 12, 23], [5.9, 1.2, 0]], WB = [[23, 27, 27], [5.6, 0.6, 0]];   // wide: the whole tape measure, on the board / at the wall
const H0 = [[-7.6, 5.2, 8.6], [0.75, -0.15, 0.0]], OVER = 2.6;
RLKIT.scenes.hook = {
  sfx(sc, S) { S('rattle', 0.02); S('riser', 0.05, { gain: -8 }); S('rattle', 1.1, { gain: -3 }); S('clack', T('loose')); },
  gl(sc, t) { const k = E(t, 0.35, 1.6) - 0.86 * E(t, 1.95, T('loose') + 0.05); return { id: 0, cam: mix3(H0, WA, k, 0.16), P: P(t, { s: wig(t), rat: rattle(t), ext: 6, board: OVER }) }; },
  ui(ctx, sc, t) { const q = project([0.0, -0.4, 0]); kinetic(ctx, t, -0.3, 1.75, 'WIGGLE IT', W / 2, 330, 150, { hi: [0, 1, 2, 3, 4, 5] }); ring(ctx, t, T('tip of') - 0.25, 1.4, q[0], q[1], 150, {});
    kinetic(ctx, t, T('loose') - 0.08, sc.T.end - 0.05, 'LOOSE', W / 2, 340, 190, { col: YEL }); },
};
RLKIT.scenes.broken = {
  sfx(sc, S) { S('rattle', sc.T.at + 0.1); S('stamp', T("It's not")); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2), no = T("It's not"), r = 1 - E(t, no - 0.1, no + 0.15), u = t - sc.T.at;
    return { id: 0, cam: mix3([[-12.0, 1.2, 4.2], [0.2, -0.1, 0]], [[-11.0, 2.2, 7.0], [0.2, -0.1, 0]], k, 0.1, 0.05 - 0.05 * k), P: P(t, { s: wig(u, 4) * r, rat: rattle(u, 4) * r * 1.4, red: 0.85 * r, board: OVER }) }; },
  ui(ctx, sc, t) { const no = T("It's not"); stamp(ctx, t, T('broken') - 0.05, no - 0.12, 'BROKEN?', W / 2, 340, { size: 130, col: RED, rot: -0.05 });
    kinetic(ctx, t, no - 0.05, sc.T.end - 0.02, 'NOPE', W / 2, 360, 190, { col: GRN, barCol: GRN }); },
};
// the mechanism: above the rivets, the plate runs in its slots; then the glowing edge shows travel = thickness
RLKIT.scenes.slide = {
  sfx(sc, S) { const b = T('built to'); for (let i = 0; i < 3; i++) S('clack', b + 0.1 + i * 0.5, { gain: -2 - i }); S('ding', T('thickness')); },
  gl(sc, t) { const by = T('by exactly'), b = T('built to') + 0.1, k = E(t, sc.T.at, by), j = E(t, by - 0.3, sc.T.end);
    const s = t < b ? 0 : t < by ? wig(t - b, 1) : lerp(wig(by - b, 1), 1, E(t, by, by + 0.35));
    const c = t < by - 0.12 ? mix3([[-3.4, 8.6, 5.6], [1.1, 0.0, 0]], [[-1.6, 7.6, 4.4], [1.1, 0.0, 0]], k, 0.03) : mix3([[-3.2, 0.5, 10.8], [0.15, -0.95, 1.0]], [[-1.7, -0.1, 9.6], [0.15, -0.95, 1.0]], j, 0.03);
    return { id: 0, cam: c, P: P(t, { s, glow: 0.7 * E(t, by - 0.2, T('own thickness')), board: OVER }) }; },
  ui(ctx, sc, t) { const by = T('by exactly');
    kinetic(ctx, t, T('built to') - 0.05, by - 0.45, 'BUILT TO SLIDE', W / 2, 330, 118, { hi: [9, 10, 11, 12, 13] });
    dimLine(ctx, t, T('its own') - 0.1, sc.T.end - 0.05, [-TH, -1.0, 1.06], [0, -1.0, 1.06], '1/16 inch', { dy: 150, size: 84 });
    title(ctx, t, T('own thickness'), sc.T.end - 0.05, 'SLIDE = THICKNESS', W / 2, 330, 84, { weight: 900, col: YEL }); },
};
// hook it over the board and pull: the hook stays on the wood (inner face at x = 0), the blade slides back by TH
const PULL = () => T('tip slides out') + 0.18;
RLKIT.scenes.board = {
  sfx(sc, S) { S('pull', T('Hook it') - 0.5); S('thunk', T('over a') + 0.15); S('pull', T('and pull'), { gain: -5 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.2), a = E(t, T('over a'), T('over a') + 0.45), dn = E(t, T('Hook it') - 0.3, T('over a') + 0.1);
    return { id: 0, cam: mix3([[-22, 15, 24], WA[1]], [[-18, 9.5, 18.5], [4.4, 0.9, 0]], k, 0.15), P: P(t, { s: 0, x: -TH - 1.1 * (1 - a), y: 1.5 * (1 - dn), ext: 6 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T("Here's why") + 0.02, T('Hook it') - 0.25, "HERE'S WHY", W / 2, 330, 130, { bar: false });
    arrow3(ctx, t, T('and pull') - 0.1, sc.T.end, [1.5, 0, 2.2], [6.5, 0, 2.2], 110);
    kinetic(ctx, t, T('and pull') - 0.05, sc.T.end, 'PULL', W / 2, 340, 170, { col: YEL }); },
};
RLKIT.scenes.out = {
  sfx(sc, S) { S('clack', PULL() + 0.3); S('blip', T('zero starts')); S('ding', T('inside of')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end), s = ease.inOut(clamp(inv(PULL(), PULL() + 0.45, t)));
    return { id: 0, cam: mix3([[-4.6, 3.6, 10.6], [0.3, -0.35, 0.6]], [[-2.2, 1.4, 11.2], [0.3, -0.2, 0.8]], k, 0.04), P: P(t, { s, x: -TH * (1 - s), ext: 11, glow: 0.35 * E(t, T('inside of'), T('inside of') + 0.4) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('tip slides out') + 0.2, T('Now zero') - 0.35, 'SLIDES OUT', W / 2, 330, 140, { hi: [7, 8, 9] });
    zeroLine(ctx, t, T('zero starts') - 0.05, sc.T.end, 0, 1.06, -1.35, 1.1);
    kinetic(ctx, t, T('inside of') - 0.05, sc.T.end, 'INSIDE OF THE HOOK', W / 2, 330, 96, { hi: [0, 1, 2, 3, 4, 5] }); },
};
const HIT = () => T('against a') + 0.12;
RLKIT.scenes.wall = {
  sfx(sc, S) { S('pull', sc.T.at + 0.2, { gain: -4 }); S('thunk', HIT()); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.2), g = Math.pow(clamp(inv(sc.T.at, HIT(), t)), 1.6);
    return { id: 1, cam: mix3([[26, 29, 31], [7.0, 0.6, 0]], [[20, 22, 26], [5.6, 0.4, 0]], k, 0.15), P: P(t, { s: 1, x: TH + 4.0 * (1 - g), ext: 6, lift: -0.82 }) }; },
  ui(ctx, sc, t) { arrow3(ctx, t, T('push it') - 0.1, sc.T.end, [7.5, -1, 2.4], [1.6, -1, 2.4], 90);
    kinetic(ctx, t, T('push it') - 0.05, sc.T.end, 'PUSH', W / 2, 340, 170, { col: YEL }); },
};
const PUSH = () => T('tip slides in') + 0.15;
RLKIT.scenes.in = {
  sfx(sc, S) { S('clack', PUSH() + 0.3); S('blip', T('outside') - 1.0); S('ding', T('outside')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end), s = 1 - ease.inOut(clamp(inv(PUSH(), PUSH() + 0.45, t)));
    return { id: 1, cam: mix3([[4.4, 4.4, 10.2], [0.75, -0.2, 0.5]], [[2.0, 1.7, 11.0], [0.55, -0.1, 0.8]], k, 0.04), P: P(t, { s, x: TH * s, ext: 10, lift: -0.82, glow: 0.35 * E(t, T('outside') - 0.1, T('outside') + 0.3) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('tip slides in') + 0.15, T('outside') - 1.15, 'SLIDES IN', W / 2, 330, 140, { hi: [7, 8] });
    zeroLine(ctx, t, T('outside') - 1.0, sc.T.end, 0, 1.06, -1.15, 1.1);
    kinetic(ctx, t, T('outside') - 0.05, sc.T.end, 'OUTSIDE', W / 2, 330, 150, { col: YEL }); },
};
// both answers: board then wall, each ticked
RLKIT.scenes.both = {
  sfx(sc, S) { S('ding', T('Both answers') + 0.05, { gain: -3 }); S('whoosh', T('come out') - 0.15, { gain: -6 }); S('ding', T('come out') + 0.15); },
  gl(sc, t) { const A = t < T('come out') - 0.05, k = E(t, sc.T.at - 0.1, sc.T.end + 0.2);
    return A ? { id: 0, cam: mix3([[-21, 10, 21], [5.4, 0.9, 0]], [[-18, 10, 24], [5.4, 0.9, 0]], k, 0.1), P: P(t, { s: 1, ext: 6 }) }
      : { id: 1, cam: mix3([[25, 26, 25], WB[1]], WB, k, 0.1), P: P(t, { s: 0, ext: 6, lift: -0.82 }) }; },
  ui(ctx, sc, t) { const m = T('come out') - 0.05, a = fade(t, sc.T.at, sc.T.end, 0.15); if (a <= 0) return;
    for (const [s, y, t0] of [['PULLED', 270, sc.T.at], ['PUSHED', 425, m]]) if (t >= t0) { card(ctx, W / 2, y, 620, 130, 0.95 * a); shadowText(ctx, s, W / 2 - 250, y + 4, 84, '#fff', { weight: 900, align: 'left' }); tick(ctx, t, t0 + 0.15, W / 2 + 215, y); } },
};
// glued: stuck in, hooked on the board, the printed zero sits 1/16 in off the wood
RLKIT.scenes.glue = {
  sfx(sc, S) { S('glue', sc.T.at + 0.15); S('stamp', T('wrong')); S('blip', T('sixteenth')); },
  gl(sc, t) { const g = E(t, sc.T.at + 0.1, T('still') + 0.35), w = T('one would') - 0.15, k = E(t, sc.T.at, w), j = E(t, w, sc.T.end), red = 0.8 * E(t, T('always'), T('wrong') + 0.1);
    return { id: 0, cam: t < w ? mix3([[-4.6, 7.8, 7.2], [1.1, 0, 0]], [[-3.6, 7.0, 6.2], [1.1, 0, 0]], k, 0.03) : mix3([[-3.4, 1.6, 12.0], [0.25, -0.85, 0.8]], [[-1.5, 0.2, 11.0], [0.15, -0.85, 0.9]], j, 0.03), P: P(t, { s: 0, x: 0, ext: 11, glue: g, red, board: TH }) }; },
  ui(ctx, sc, t) { const w = T('one would') - 0.15;
    kinetic(ctx, t, sc.T.at + 0.1, w - 0.4, 'GLUE IT?', W / 2, 330, 150, { hi: [0, 1, 2, 3] });
    stamp(ctx, t, T('wrong') - 0.05, sc.T.end, 'WRONG', W / 2, 285, { size: 140, col: RED, rot: -0.05 });
    zeroLine(ctx, t, w + 0.2, sc.T.end, 0, 1.06, -1.3, 0.35);
    dimLine(ctx, t, T('about a') - 0.1, sc.T.end, [0, -1.15, 1.06], [TH, -1.15, 1.06], '1/16 inch off', { dy: 140, col: YEL, size: 80 }); },
};
RLKIT.scenes.nail = {
  sfx(sc, S) { S('blip', T('little slot')); S('nail', T('grabs a') + 0.1); S('pull', T('so you')); S('ding', T('alone'), { gain: -3 }); },
  gl(sc, t) { const g = T('grabs a') + 0.1, cut = T('It grabs') - 0.1, a = E(t, cut + 0.05, g + 0.15), m = T('so you') - 0.12, k = E(t, sc.T.at, m), j = E(t, m, T('alone') + 0.2), far = t >= m;
    return { id: 2, cam: far ? mix3([[-15, 7.5, 14], [3.2, 0.2, 0]], [[-25, 14, 22], [7.0, 0.8, 0]], j, 0.12) : t < cut ? mix3([[-11.6, 1.6, 4.6], [-1, -0.35, 0]], [[-9.6, 1.2, 4.2], [-1, -0.4, 0]], k, 0.06) : mix3([[-5.0, 1.7, 9.6], [0.1, -0.35, 0]], [[-4.4, 1.0, 7.6], [0.1, -0.45, 0]], E(t, cut, m), 0.03),
      P: P(t, { s: 1, x: t < cut ? -1.0 : -1.0 * (1 - a), ext: 4.5 + 6 * j, lift: -0.82, nail: 0.5 * fade(t, g - 0.1, m, 0.2) }) }; },
  ui(ctx, sc, t) { const m = T('so you') - 0.12, q = project([-1 - TH, -0.56, 0]); ring(ctx, t, T('little slot') - 0.1, T('It grabs') - 0.1, q[0], q[1], 190, {});
    kinetic(ctx, t, T('grabs a') + 0.05, m - 0.2, 'GRABS A NAIL', W / 2, 330, 130, { hi: [8, 9, 10, 11] });
    if (t >= m) { const v = (4.5 + 6 * E(t, m, T('alone') + 0.2)) / 2.54, a = fade(t, m, sc.T.end, 0.15); ctx.save(); ctx.globalAlpha *= a; shadowText(ctx, `${v.toFixed(1)} in`, W / 2, 290, 160, YEL, { weight: 900 }); shadowText(ctx, 'NO HELPER NEEDED', W / 2, 410, 50, '#fff', { weight: 800, ls: '4px' }); ctx.restore(); } },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('rattle', T('The wiggle')); S('ding', T('honest')); S('rattle', DURATION - 0.9, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.1, DURATION - 0.05), u = t - DURATION, on = E(t, T('The wiggle') - 0.2, T('The wiggle'));
    return { id: 0, cam: mix3([[-22, 11, 20], WA[1]], H0, k, 0.16), P: P(t, { s: wig(u) * on, rat: rattle(u) * on, ext: 6, board: OVER }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T("don't fix") - 0.05, T('The wiggle') - 0.4, "DON'T FIX IT", W / 2, 330, 130, {});
    kinetic(ctx, t, T('keeps it') - 0.05, DURATION - 0.4, 'KEEPS IT HONEST', W / 2, 330, 112, { hi: [9, 10, 11, 12, 13, 14] }); },
};
