// Real kit: "Why USB Plugs Have Two Square Holes" (shorts/usb-holes). JS VIDEO STYLE (built like rl-tape.js).
// 1 unit = 2 mm. The plug slides along x: its front edge is at x = uP[1]; the port mouth is at x = 0 in the side of a laptop and the plug
// seats at x = -8.9. Retention as in US patent 8529283: a pair of sprung prongs above and below, whose bent tips (detents, at x = -5.7) ride
// over the shell (uP[3] = lift) and drop into the pair of square holes on each face. uP[2] slices the laptop, port and plug open at z = uP[2].
// Inside, the outer pins (power) reach further forward than the middle pins (data), so shell, power and data touch in that order.
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.25, grain: 0.014, sat: 1.05, fill: 6.8, backdrop: [0.3, 0.33, 0.4] };
RLKIT.glsl = `
#define MAXT 140.0
#define STEPS 220
// uP: 0 time, 1 plug x, 2 cut plane z (>= 50 = whole), 3 spring lift, 4 hole glow, 5 red mood, 6 shell glow, 7 power glow, 8 data glow, 9 spring glow, 10 plug yaw (only when far out)
const int NLIGHT = 3;
const float DET = -5.7;     // x of the bent spring tips
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 red = mix(vec3(1.0), vec3(1.2, 0.34, 0.24), uP[5]); dist = 60.0;
  if (i == 0){ L = normalize(vec3(0.5, 0.8, 0.62)); col = vec3(3.4, 3.2, 2.95)*red; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(-0.6, 0.6, -0.45)); col = vec3(1.6, 1.85, 2.4); soft = 14.0; }
  else { L = normalize(vec3(0.75, 0.22, 0.6)); col = vec3(0.85, 0.87, 0.95)*red; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.034, 0.036, 0.042)*(0.65 + 0.35*n.y)*mix(vec3(1.0), vec3(1.1, 0.5, 0.45), uP[5]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.012, 0.013, 0.016) + vec3(0.04, 0.043, 0.05)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.4, 2.3, 2.2)*smoothstep(0.78, 0.9, dot(d, normalize(vec3(0.3, 0.86, 0.4))));
    c += vec3(1.7, 1.8, 2.0)*smoothstep(0.09, 0.0, abs(d.y - 0.3))*smoothstep(0.1, 0.6, d.x);
    c += vec3(1.4)*smoothstep(0.12, 0.0, abs(d.y - 0.1))*smoothstep(-0.1, 0.6, d.z);
    c = mix(c, c*vec3(1.4, 0.4, 0.3), uP[5]*0.8);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ext2(float d, float h, float r){ vec2 w = vec2(d, h) + r; return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float tri(float x){ return abs(fract(x) - 0.5)*2.0; }
float sg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b*clamp(dot(p, b)/dot(b, b), 0.0, 1.0)); }
// USB trident, pointing to +x, about 4 wide
float trident(vec2 p){
  float d = sg(p, vec2(-1.7, 0.0), vec2(1.5, 0.0)) - 0.07; d = min(d, length(p + vec2(1.75, 0.0)) - 0.27);
  vec2 q = p - vec2(1.45, 0.0); d = min(d, max(abs(q.y) + 0.55*q.x - 0.25, -q.x));
  d = min(d, min(sg(p, vec2(-1.0, 0.0), vec2(-0.45, 0.62)), sg(p, vec2(-0.45, 0.62), vec2(0.15, 0.62))) - 0.06); d = min(d, length(p - vec2(0.3, 0.62)) - 0.2);
  d = min(d, min(sg(p, vec2(-0.55, 0.0), vec2(0.0, -0.62)), sg(p, vec2(0.0, -0.62), vec2(0.6, -0.62))) - 0.06); return min(d, rbox2(p - vec2(0.78, -0.62), vec2(0.18), 0.02));
}
float cutD(vec3 p){ return uP[2] > 49.0 ? -1e3 : -max(uP[2] - p.z, p.x - 0.25); }          // > 0 inside the removed slab: use max(d, cutD)
float pinZ(float z){ float a = abs(z); return a - (a > 1.12 ? 1.75 : 0.5); }                 // four pins at z = +-0.5, +-1.75
bool outer(float z){ return abs(z) > 1.12; }
// ---- plug. ids: 1 steel shell, 2 white insulator, 3 gold pins, 4 moulded grip, 5 cable
vec3 plugQ(vec3 p){ vec3 q = p - vec3(uP[1], 0.0, 0.0); if (uP[10] != 0.0){ vec2 c = vec2(6.0, 0.0); q.xz = rot(uP[10])*(q.xz - c) + c; q.xy = rot(uP[10]*0.35)*(q.xy - c) + c; } return q; }
vec2 plug(vec3 p){
  vec3 q = plugQ(p); float bb = sdBox(q - vec3(13.5, 0.0, 0.0), vec3(13.8, 2.3, 4.3)); vec2 res = vec2(1e3, 1.0);
  if (bb < 0.6){
    float u = q.x, rim = rbox2(q.zy, vec2(3.0, 1.12), 0.3), sh = ext2(abs(rim + 0.075) - 0.075, abs(u - 4.95) - 4.95, 0.03);
    sh = max(sh, -max(rbox2(vec2(u - 3.2, abs(q.z) - 1.35), vec2(0.62, 0.52), 0.07), 0.7 - abs(q.y)));      // the square holes, a pair on each face
    sh += 0.03*smoothstep(0.035, 0.01, abs(q.z + 0.12*step(0.5, fract(u*0.4))))*step(q.y, -0.9);             // interlocking seam underneath
    res = vec2(max(sh, cutD(p)), 1.0);
    float ins = sdRBox(q - vec3(5.2, -0.5, 0.0), vec3(4.75, 0.42, 2.78), 0.06); float st = outer(q.z) ? 0.65 : 1.75, pz = pinZ(q.z);
    ins = max(ins, -sdBox(vec3(u - st - 4.0, q.y + 0.08, pz), vec3(4.0, 0.07, 0.36)));                       // grooves the pins lie in
    res = opU(res, vec2(max(ins, cutD(p)), 2.0));
    float pin = sdRBox(vec3(u - st - 3.9, q.y + 0.1, pz), vec3(3.8, 0.06, 0.28), 0.03); res = opU(res, vec2(max(pin, cutD(p)), 3.0));
    vec3 g = q - vec3(15.6, 0.0, 0.0); float gr = sdRBox(g, vec3(5.8, 2.0 - 0.12*smoothstep(2.0, 5.8, g.x), 3.9 - 0.35*smoothstep(1.0, 5.8, g.x)), 0.55);
    gr += 0.09*smoothstep(0.2, 0.8, tri(g.x*0.85))*smoothstep(2.6, 3.0, abs(g.z))*smoothstep(3.0, 2.5, abs(g.x - 0.4))*smoothstep(1.7, 1.3, abs(g.y));
    gr += 0.035*smoothstep(0.05, 0.0, abs(g.y + 0.1)); gr = max(gr, -ext2(rbox2(vec2(g.x + 1.0, g.z), vec2(2.9, 1.5), 0.4), 1.94 - g.y, 0.02));   // seam; recessed icon panel
    res = opU(res, vec2(gr*0.9, 4.0));
    float rr = length(q.yz); float rel = ext2(rr - mix(1.35, 0.95, smoothstep(21.0, 27.0, u)), abs(u - 24.0) - 3.2, 0.1); rel = max(rel, -(abs(fract(u*0.8) - 0.5)/0.8 - 0.16 + 0.3*step(u, 21.6) + 0.5*step(rr, 0.9)));
    res = opU(res, vec2(rel*0.8, 4.0));
  } else res = vec2(bb, 4.0);
  // cable: leaves straight, then sags to the desk and curls away
  vec3 c = q - vec3(26.0, 0.0, 0.0); float s = max(c.x, 0.0); float yy = -2.35*smoothstep(0.0, 16.0, s), zz = -0.012*s*s; float cb = max(length(vec2(c.y - yy, (c.z - zz)/sqrt(1.0 + 0.0006*s*s))) - 0.78, -c.x);
  return opU(res, vec2(cb*0.7, 5.0));
}
// ---- port. ids: 6 port shell, 7 sprung prongs, 8 black insulator, 3 pins
float prongY(float x){ float k = clamp((x + 1.4)/(DET + 1.4), 0.0, 1.2), d = x - DET; return 1.30 + uP[3]*pow(k, 1.6) - 0.40*exp(-d*d*5.5) - 0.05*k; }
vec2 port(vec3 p){
  float bb = sdBox(p - vec3(-4.8, 0.0, 0.0), vec3(5.4, 2.4, 4.2)); if (bb > 0.6) return vec2(bb, 6.0);
  float rim = rbox2(p.zy, vec2(3.2 + 0.22*smoothstep(-0.6, 0.0, p.x), 1.32 + 0.22*smoothstep(-0.6, 0.0, p.x)), 0.32), sh = ext2(abs(rim - 0.07) - 0.07, abs(p.x + 4.75) - 4.75, 0.03);
  float az = abs(p.z) - 1.35, ay = abs(p.y);
  sh = max(sh, -max(max(abs(az) - 0.5, abs(p.x + 3.95) - 2.6), 1.0 - ay));                                    // windows the prongs are cut from
  vec2 res = vec2(sh, 6.0);
  float pr = max(max(abs(ay - prongY(p.x)) - 0.065, abs(az) - 0.36 + 0.06*smoothstep(-2.0, -5.0, p.x)), abs(p.x + 3.85) - 2.5); res = opU(res, vec2(pr*0.65, 7.0));
  float ins = sdRBox(p - vec3(-5.1, 0.42, 0.0), vec3(4.25, 0.30, 2.7), 0.08); ins = min(ins, sdBox(p - vec3(-9.2, 0.0, 0.0), vec3(0.35, 1.3, 3.15)));
  float pz = pinZ(p.z); ins = max(ins, -sdBox(vec3(p.x + 5.0, p.y - 0.14, pz), vec3(3.7, 0.09, 0.38))); res = opU(res, vec2(ins, 8.0));
  float pn = max(max(abs(p.y - 0.15 + 0.17*exp(-pow(p.x + 2.1, 2.0)*2.2)) - 0.05, abs(pz) - 0.26), abs(p.x + 5.0) - 3.6); res = opU(res, vec2(pn*0.75, 3.0));
  for (int i = 0; i < 2; i++){ float x = i == 0 ? -2.2 : -7.6; res = opU(res, vec2(sdRBox(vec3(p.x - x, p.y + 1.65, abs(p.z) - 3.3), vec3(0.5, 0.55, 0.09), 0.04), 6.0)); }   // solder legs
  res.x = max(res.x, cutD(p)); return res;
}
// ---- laptop: hollow metal case, board and chips inside, keyboard on top. ids: 9 case, 10 board, 11 chips, 12 keys, 13 dark port insides
vec2 laptop(vec3 p){
  float bx = p.x - 1.0; if (bx > 1.2) return vec2(bx, 9.0);
  vec3 q = p - vec3(-70.0, 0.0, -14.0); float ca = sdRBox(q, vec3(70.0, 2.75, 62.0), 0.6); ca = max(ca, -sdRBox(q - vec3(-0.35, 0.05, 0.0), vec3(69.3, 2.35, 61.3), 0.3));
  ca = max(ca, -max(rbox2(p.zy, vec2(3.5, 1.62), 0.4), -p.x - 2.0));                                                        // our port
  float z2 = p.z + 13.0; ca = max(ca, -max(rbox2(vec2(z2, p.y), vec2(3.5, 1.62), 0.4), -p.x - 2.0));                        // a second one
  ca = max(ca, -max(length(vec2(p.z + 22.5, p.y)) - 1.0, -p.x - 2.0));                                                      // headphone jack
  ca = max(ca, -max(max(rbox2(vec2(mod(p.z - 10.0, 1.6) - 0.8, p.y), vec2(0.3, 1.3), 0.28), abs(p.z - 18.0) - 8.0), -p.x - 2.0));   // vents
  ca += 0.05*smoothstep(0.06, 0.0, abs(p.y - 1.75))*step(-1.0, p.x);                                                         // join line of the lid
  vec2 res = vec2(max(ca, cutD(p)), 9.0);
  res = opU(res, vec2(max(max(abs(p.y + 2.28) - 0.12, p.x + 0.7), abs(p.z + 14.0) - 58.0), 10.0));
  if (p.x > -42.0 && p.x < 0.0){                                                                                              // chips, one per jittered cell
    vec2 g = vec2(p.x + 12.6, p.z), k = floor(g/4.2), f = g - (k + 0.5)*4.2; float h = h2(ivec2(k)), h3a = h2(ivec2(k) + ivec2(17, 5));
    float ch = sdRBox(vec3(f.x, p.y + 2.16 - 0.2 - 0.35*h, f.y), vec3(0.5 + 1.05*h3a, 0.2 + 0.35*h, 0.45 + 1.0*h), 0.05); if (g.x > 0.0 || h < 0.18) ch = 0.5; res = opU(res, vec2(min(ch, 1.0)*0.9, 11.0)); }
  res.x = max(res.x, res.y > 9.5 ? cutD(p) : -1e3);
  if (p.y > 2.2 && p.x < -10.0){ vec2 g = vec2(p.x + 14.0, p.z + 0.0), k = clamp(floor(g/9.2 + 0.5), vec2(-5.0, -6.0), vec2(0.0, 4.0)); vec2 f = g - k*9.2; float key = sdRBox(vec3(f.x, p.y - 2.95, f.y), vec3(4.1, 0.32, 4.1), 0.28); key = max(key, cutD(p)); res = opU(res, vec2(min(key, 1.5), 12.0)); }
  vec3 s = vec3(p.x + 4.9, p.y, z2); res = opU(res, vec2(sdRBox(s - vec3(0.0, 0.42, 0.0), vec3(4.25, 0.30, 2.7), 0.08), 8.0));
  float s2 = ext2(abs(rbox2(vec2(z2, p.y), vec2(3.27, 1.39), 0.35) - 0.07) - 0.07, abs(p.x + 4.75) - 4.75, 0.03); s2 = min(s2, sdBox(p - vec3(-9.2, 0.0, -13.0), vec3(0.3, 1.4, 3.3))); res = opU(res, vec2(s2, 6.0));
  return res;
}
vec2 map(vec3 p){
  vec2 r = vec2(p.y + 3.3, 14.0); r = opU(r, vec2(p.z + 78.0, 15.0));
  r = opU(r, laptop(p)); r = opU(r, port(p)); r = opU(r, plug(p));
  for (int i = 0; i < 2; i++){ r = opU(r, vec2(ext2(length(p.xz - vec2(-6.0, i == 0 ? 40.0 : -62.0)) - 3.0, abs(p.y + 3.0) - 0.35, 0.1), 13.0)); }   // rubber feet
  // desk props, out of focus: a mug and a pencil
  vec3 m = p - vec3(30.0, 4.2, -42.0); float mr = length(m.xz), mg = ext2(abs(mr - 7.2) - 0.45, abs(m.y) - 7.5, 0.3); mg = min(mg, max(length(vec2(length(m.xy - vec2(7.6, 0.0)) - 4.2, m.z)) - 0.8, 7.2 - m.x)); mg = min(mg, ext2(mr - 7.2, abs(m.y + 7.0) - 0.5, 0.2)); r = opU(r, vec2(mg*0.9, 16.0)); r = opU(r, vec2(max(abs(m.y - 4.6) - 0.1, mr - 6.9), 17.0));
  vec3 c = p - vec3(34.0, -2.55, -17.0); c.xz = rot(0.5)*c.xz; float hx = length(c.yz)*cos(mod(atan(c.y, c.z), PI/3.0) - PI/6.0) - 0.72; r = opU(r, vec2(max(max(hx, abs(c.x) - 20.0), length(c.yz) - 0.15 - 0.3*(c.x + 20.0))*0.9, 18.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); vec3 q = plugQ(p); bool face = uP[2] < 49.0 && abs(p.z - uP[2]) < 0.03 && n.z > 0.9 && p.x < 0.3;   // freshly cut section
  if (id < 1.5){
    // nickel-plated shell: brushed along its length, insertion scratches from the prongs, tarnish
    float br = fbm3(q*vec3(1.2, 30.0, 30.0), 3), bl = fbm3(q*1.4, 3); m.alb = vec3(0.70, 0.71, 0.73)*(0.72 + 0.3*br + 0.18*bl); m.metal = 0.42; m.rough = 0.17 + 0.2*br;
    float tr = smoothstep(0.16, 0.0, abs(abs(q.z) - 1.35))*step(0.6, abs(n.y))*smoothstep(6.6, 3.0, q.x)*smoothstep(0.5, 0.75, noise3(vec3(q.x*0.9, q.z*60.0, 3.0))); m.alb = mix(m.alb, vec3(0.88, 0.86, 0.8), 0.5*tr); m.rough += 0.12*tr;
    float hd = abs(rbox2(vec2(q.x - 3.2, abs(q.z) - 1.35), vec2(0.62, 0.52), 0.07)); m.emit = vec3(1.0, 0.62, 0.1)*uP[4]*(1.2*smoothstep(0.16, 0.0, hd)*step(0.6, abs(q.y))) + vec3(0.15, 0.75, 1.1)*uP[6]*(0.25 + 0.9*smoothstep(1.2, 0.0, q.x));
    if (face){ m.alb = vec3(0.86, 0.87, 0.9); m.rough = 0.4; }
  } else if (id < 2.5){ m.alb = vec3(0.80, 0.79, 0.75)*(0.9 + 0.14*fbm3(q*6.0, 3)); m.rough = 0.36; if (face) m.alb *= 0.82; }
  else if (id < 3.5){
    float a = fbm3(p*vec3(3.0, 14.0, 14.0), 3); m.alb = vec3(0.95, 0.68, 0.25)*(0.75 + 0.35*a); m.metal = 0.6; m.rough = 0.16 + 0.14*a;
    m.emit = m.alb*0.05 + (outer(p.z) ? vec3(1.2, 0.45, 0.05)*uP[7] : vec3(0.1, 0.9, 0.35)*uP[8]*(0.5 + 0.9*step(0.5, fract(p.x*0.55 - uP[0]*5.0))));
  } else if (id < 4.5){
    // soft black moulding: spark texture, worn shiny ribs, trident printed in its panel
    float a = fbm3(q*9.0, 3), b = fbm3(q*0.8, 3); m.alb = vec3(0.032, 0.034, 0.039)*(0.8 + 0.45*a + 0.3*b); m.rough = 0.42 + 0.2*a;
    float t = trident(-(vec2(q.x - 14.6, -q.z))/0.95); if (n.y > 0.7 && q.x < 19.0) m.alb = mix(m.alb, vec3(0.78, 0.8, 0.82)*(0.8 + 0.25*a), 0.9*smoothstep(0.03, -0.01, t));
    m.alb = mix(m.alb, vec3(0.2, 0.19, 0.18), 0.14*smoothstep(0.76, 0.84, noise3(q*11.0))*smoothstep(0.3, 0.9, n.y));      // dust
  } else if (id < 5.5){ float a = fbm3(q*8.0, 3); m.alb = vec3(0.03, 0.032, 0.036)*(0.8 + 0.5*a); m.rough = 0.45; }
  else if (id < 7.5){
    float br = fbm3(p*vec3(2.0, 22.0, 22.0), 3); m.alb = vec3(0.62, 0.63, 0.65)*(0.7 + 0.4*br); m.metal = 0.42; m.rough = 0.2 + 0.2*br;
    if (id > 6.5){ m.alb = vec3(0.86, 0.76, 0.56)*(0.75 + 0.35*br); m.emit = vec3(1.0, 0.6, 0.12)*uP[9]*(0.22 + 0.9*exp(-pow(p.x - DET, 2.0)*1.2)); }
    if (face && id < 6.5){ m.alb = vec3(0.74, 0.76, 0.8); m.rough = 0.4; }
  }
  else if (id < 8.5){ m.alb = vec3(0.045, 0.085, 0.16)*(0.85 + 0.35*fbm3(p*6.0, 3)); m.rough = 0.38; if (face) m.alb *= 1.6; }
  else if (id < 9.5){
    // bead-blasted aluminium, with small dings near the port, and a trident beside it
    float a = fbm3(p*26.0, 2), b = fbm3(p*0.5, 3); m.alb = vec3(0.37, 0.39, 0.42)*(0.88 + 0.12*a + 0.12*b); m.metal = 0.22; m.rough = 0.34 + 0.12*a;
    if (n.x > 0.7){ float t = trident(vec2(-(p.z + 6.5), p.y)/0.75); m.alb = mix(m.alb, vec3(0.1), 0.8*smoothstep(0.03, -0.01, t));
      float sc = smoothstep(0.74, 0.86, noise3(vec3(rot(0.4)*p.zy*vec2(1.2, 18.0), 2.0)))*smoothstep(6.5, 3.5, length(p.zy)); m.alb = mix(m.alb, vec3(0.78), 0.4*sc); }
    if (face){ m.alb = vec3(0.76, 0.78, 0.81); m.rough = 0.42; }
  }
  else if (id < 10.5){
    float tz = p.z*1.1 + 0.8*step(0.5, noise3(vec3(floor(p.x/3.0), floor(p.z/5.0), 2.0))), t = smoothstep(0.14, 0.09, abs(fract(tz) - 0.5))*step(0.35, h1(floor(tz) + 50.0)); m.alb = mix(vec3(0.012, 0.11, 0.07), vec3(0.05, 0.25, 0.14), t)*(0.85 + 0.3*fbm3(p*3.0, 3)); m.rough = 0.3;
    vec2 v = fract(p.xz/1.4) - 0.5; float vi = step(0.72, h2(ivec2(floor(p.xz/1.4)))); m.alb = mix(m.alb, vec3(0.8, 0.6, 0.28), vi*smoothstep(0.17, 0.13, length(v))); if (face) m.alb = vec3(0.42, 0.45, 0.25);
  }
  else if (id < 11.5){ float h = h2(ivec2(floor(vec2(p.x + 12.6, p.z)/4.2))); m.alb = h > 0.72 ? vec3(0.55, 0.42, 0.28) : vec3(0.03, 0.032, 0.036); m.alb *= 0.85 + 0.35*fbm3(p*8.0, 3); m.rough = 0.4; if (n.y > 0.8 && h < 0.72){ vec2 f = fract(p.xz*vec2(2.6, 3.2)); m.alb += 0.12*step(0.55, f.y)*step(0.4, noise3(vec3(floor(p.x*9.0), floor(p.z*3.2), 1.0))); } }
  else if (id < 12.5){ float a = fbm3(p*12.0, 2); m.alb = vec3(0.04, 0.042, 0.048)*(0.85 + 0.35*a); m.rough = 0.42 + 0.15*a; }
  else if (id < 13.5){ m.alb = vec3(0.03); m.rough = 0.7; }
  else if (id < 14.5){
    // walnut desk
    float px = p.z/26.0 + 0.3, pid = floor(px), f = fract(px), g = fbm3(vec3(p.x*0.10 + pid*13.0, p.z*1.4, pid*3.0), 4), po = noise3(vec3(p.x*0.5, p.z*11.0, pid));
    m.alb = mix(vec3(0.20, 0.11, 0.06), vec3(0.44, 0.27, 0.15), g)*(0.85 + 0.3*h1(pid*5.1 + 2.0))*(1.0 - 0.35*smoothstep(0.66, 0.9, po)); m.alb *= 1.0 - 0.7*smoothstep(0.006, 0.001, min(f, 1.0 - f)); m.rough = 0.28 + 0.22*g;
  }
  else if (id < 15.5){ m.alb = vec3(0.30, 0.37, 0.42)*(0.92 + 0.12*fbm3(p*1.5, 4)); m.rough = 0.8; }
  else if (id < 16.5){ float a = fbm3(p*2.0, 3); m.alb = mix(vec3(0.74, 0.30, 0.16), vec3(0.80, 0.76, 0.68), smoothstep(5.6, 6.0, p.y + 0.3*a))*(0.9 + 0.15*a); m.rough = 0.22; }
  else if (id < 17.5){ m.alb = vec3(0.07, 0.03, 0.015); m.rough = 0.06; }
  else { vec3 c = p - vec3(34.0, -2.55, -17.0); c.xz = rot(0.5)*c.xz; m.alb = c.x < -17.6 ? vec3(0.75, 0.55, 0.34) : vec3(0.85, 0.55, 0.05); if (c.x < -19.3) m.alb = vec3(0.04); m.rough = 0.35; }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', GRN = '#59e38a', CYA = '#7fe6ff', ORG = '#ffa046';
function cam(pos, tgt, fov = 32, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mix3 = (A, B, k, aper = 0, roll = 0) => cam(lerp3(A[0], B[0], k), lerp3(A[1], B[1], k), 32, aper, roll);
const IN = -8.9, DET = -5.7, WHOLE = 50, SLICE = 1.35;
// how far the prongs are pushed up by the plug: the bent tip rests on the shell (0.36) except over a hole (0) or before the plug arrives (0)
function lift(x) { const u = DET - x, up = clamp(inv(-0.35, 0.15, u)), hole = clamp(inv(2.25, 2.75, u)) * (1 - clamp(inv(3.65, 4.15, u))); return 0.36 * up * (1 - hole); }
const P = (t, o = {}) => { const x = o.x ?? 8; return [t, x, o.cut ?? WHOLE, o.lift ?? lift(x), o.hole ?? 0, o.red ?? 0, o.shell ?? 0, o.pow ?? 0, o.data ?? 0, o.spr ?? 0, o.yaw ?? 0]; };
const shake = (c, t, t0, amp) => { const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / 0.3); const s = [amp * k * Math.sin(t * 90), amp * k * Math.sin(t * 71 + 1), 0]; return { ...c, pos: v3.add(c.pos, s), tgt: v3.add(c.tgt, s) }; };

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// little static sparks jumping at a world point
function zap(ctx, t, t0, t1, p3) {
  const a = fade(t, t0, t1, 0.1); if (a <= 0) return; const q = project(p3), f = Math.floor(t * 24); ctx.save();
  for (let k = 0; k < 4; k++) { const an = (f * 1.7 + k * 1.9) % TAU, pts = [[q[0], q[1]]]; for (let i = 1; i < 6; i++) { const r = i * 26, j = Math.sin(f * 12.9 + i * 78.2 + k * 37.7) * 0.5; pts.push([q[0] + Math.cos(an + j) * r, q[1] + Math.sin(an + j) * r]); } glowLine(ctx, pts, 1, 4, CYA, { alpha: a * 0.9 }); }
  ctx.restore();
}
// order list on the left: 1 SHELL, 2 POWER, 3 DATA; items light up as they connect
function order(ctx, t, t0, t1, n) {
  const a = fade(t, t0, t1, 0.15); if (a <= 0) return; const it = [['1', 'SHELL', CYA], ['2', 'POWER', ORG], ['3', 'DATA', GRN]];
  card(ctx, W / 2, 310, 900, 150, 0.9 * a); ctx.save(); ctx.globalAlpha *= a;
  it.forEach(([k, s, c], i) => { const on = i < n, x = W / 2 + (i - 1) * 290; ctx.save(); ctx.globalAlpha *= on ? 1 : 0.35; shadowText(ctx, `${k} ${s}`, x, 314, 60, on ? c : '#fff', { weight: 900 }); ctx.restore(); }); ctx.restore();
}

// opening shot: tight on the two square holes; the laptop waits behind
const H0 = [[22, 17, 20], [14.0, 0.3, 0]], HX = 9, WIDE = [[46, 33, 60], [12, 0, -2]];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05, { gain: -6 }); S('blip', T('square holes')); },
  gl(sc, t) { const k = E(t, 0.6, sc.T.end + 0.2); return { cam: mix3(H0, WIDE, k, 0.2), P: P(t, { x: HX, hole: 0.75 * fade(t, 0.1, sc.T.end, 0.3) }) }; },
  ui(ctx, sc, t) { for (const z of [-1.35, 1.35]) { const q = project([HX + 3.2, 1.12, z]); ring(ctx, t, T('square holes') - 0.15, 1.5, q[0], q[1], 80, {}); }
    kinetic(ctx, t, -0.3, sc.T.end - 0.15, 'WHY HOLES?', W / 2, 330, 150, { hi: [4, 5, 6, 7, 8, 9] }); },
};
RLKIT.scenes.deco = {
  sfx(sc, S) { S('stamp', T('decoration')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2), a = 1.15 - 0.5 * k; return { cam: shake(cam([16 + 46 * Math.cos(a), 21 - 3 * k, 46 * Math.sin(a)], [17.0, 0.2, 0], 32, 0.15, 0.05 - 0.05 * k), t, T('decoration'), 0.15), P: P(t, { x: HX, yaw: 0.25 - 0.45 * k }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, T('decoration') - 0.28, 'NOT', W / 2, 330, 160, { bar: false }); stamp(ctx, t, T('decoration') - 0.05, sc.T.end, 'DECORATION', W / 2, 340, { size: 108, col: RED, rot: -0.05 }); },
};
// nose into the port: the bent prongs wait above and below
RLKIT.scenes.port = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.5, { gain: -6 }); S('ding', T('metal springs'), { gain: -3 }); S('blip', T('springs are')); S('tug', T('like fingers'), { gain: -6 }); },
  gl(sc, t) { const m = T('Little metal') - 0.1; if (t < m) { const k = E(t, sc.T.at - 0.1, m + 0.1); return { cam: mix3([[30, 9, 18], [0, 0, 0]], [[13, 2.2, 4.5], [-1.5, 0, 0]], k, 0.04), P: P(t, { x: 90 }) }; }
    const k = E(t, m, sc.T.end + 0.1), c = lerp(24, SLICE, ease.out(clamp(inv(m, m + 0.9, t)))); return { cam: mix3([[14, 11, 34], [-3.5, 0, 0]], [[4, 6.5, 22], [-4.6, 0.2, 0]], k, 0.06), P: P(t, { x: 90, cut: c, spr: 0.9 * E(t, T('springs are') - 0.1, T('springs are') + 0.4) }) }; },
  ui(ctx, sc, t) { const m = T('Little metal') - 0.1; kinetic(ctx, t, sc.T.at + 0.1, m - 0.25, 'LOOK INSIDE', W / 2, 330, 130, { hi: [5, 6, 7, 8, 9, 10] });
    pin3(ctx, t, T('springs are') - 0.05, sc.T.end - 0.05, [DET, 1.0, 1.3], 'springs', { dx: 120, dy: -330, size: 64 }); },
};
// the plug slides in: cut view, prongs lift on to the shell
RLKIT.scenes.ride = {
  sfx(sc, S) { S('slide', T('plug in') - 0.1); S('blip', T('ride over')); },
  gl(sc, t) { const a = T('plug in') - 0.15, r = T('ride over'), x = t < r ? lerp(9, -5.4, E(t, a, r)) : lerp(-5.4, -7.5, E(t, r, sc.T.end)), k = E(t, sc.T.at, sc.T.end); return { cam: mix3([[17, 13, 40], [1.5, 0, 0]], [[0, 7, 25], [-3.8, 0.2, 0]], k, 0.06), P: P(t, { x, cut: SLICE, spr: 0.7 * E(t, T('springs ride'), r + 0.2) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('plug in') - 0.05, T('springs ride') - 0.35, 'PUSH', W / 2, 330, 170, { col: YEL }); kinetic(ctx, t, T('ride over') - 0.05, sc.T.end - 0.03, 'SPRINGS LIFT', W / 2, 330, 130, { hi: [8, 9, 10, 11] }); },
};
const CLK = () => T('Click');
RLKIT.scenes.click = {
  sfx(sc, S) { S('riser', T('into the') - 0.2, { gain: -4 }); S('click', CLK()); S('stamp', CLK() + 0.02, { gain: -7 }); },
  gl(sc, t) { const c = CLK(), x = t < c - 0.12 ? lerp(-7.5, -8.0, E(t, sc.T.at, c - 0.12)) : lerp(-8.0, IN, ease.out(clamp(inv(c - 0.12, c + 0.05, t)))), k = E(t, sc.T.at, c); return { cam: shake(mix3([[-2.2, 4.8, 13.5], [DET, 0.9, 1.0]], [[-3.8, 3.2, 9.6], [DET, 1.0, 1.2]], k, 0.02), t, c, 0.07), P: P(t, { x, cut: SLICE, spr: 0.8, hole: 0.9 * E(t, T('into the'), c) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('into the') - 0.1, CLK() - 0.35, 'INTO THE HOLES', W / 2, 330, 118, { hi: [9, 10, 11, 12, 13] }); kinetic(ctx, t, CLK() - 0.03, sc.T.end - 0.02, 'CLICK', W / 2, 340, 200, { col: YEL, stagger: 0.01 });
    const q = project([DET, 1.0, 1.3]), u = t - CLK(); if (u > 0 && u < 0.5) { ctx.save(); ctx.globalAlpha = 1 - u / 0.5; ctx.strokeStyle = YEL; ctx.lineWidth = 10 * (1 - u / 0.5); ctx.beginPath(); ctx.arc(q[0], q[1], 60 + 700 * u, 0, TAU); ctx.stroke(); ctx.restore(); } },
};
RLKIT.scenes.hold = {
  sfx(sc, S) { S('tug', T('stops it')); S('ding', T('falling out')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2), u = t - T('stops it'), j = u > 0 ? 0.28 * Math.abs(Math.sin(u * 8)) * Math.exp(-0.8 * u) : 0; return { cam: mix3([[36, 15, 34], [5, 0, 0]], [[30, 11, 27], [5, 0, 0]], k, 0.15, 0.03), P: P(t, { x: IN + j }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('stops it') - 0.05, sc.T.end - 0.03, 'HOLDS ON', W / 2, 330, 160, { hi: [0, 1, 2, 3, 4], col: '#fff' }); },
};
RLKIT.scenes.free = {
  sfx(sc, S) { S('blip', T('curved')); S('pullout', T('slides it') - 0.05); },
  gl(sc, t) { const g = T('good pull'), s = T('slides it'), x = t < s ? lerp(IN, IN + 0.75, E(t, g, s)) : lerp(IN + 0.75, 9, Math.pow(clamp(inv(s, T('it free') + 0.5, t)), 1.7)), k = E(t, g - 0.2, sc.T.end);
    return { cam: mix3([[-4.2, 3.4, 11.0], [DET, 0.95, 1.1]], [[11, 11, 38], [0.5, 0, 0]], k, 0.04), P: P(t, { x, cut: SLICE, spr: 0.75 }) }; },
  ui(ctx, sc, t) { const q = project([DET, 0.9, 1.35]); ring(ctx, t, T('curved') - 0.1, T('good pull') - 0.05, q[0], q[1], 120, { label: 'curved tip' });
    kinetic(ctx, t, T('good pull') - 0.05, sc.T.end - 0.03, 'PULL = FREE', W / 2, 330, 140, { hi: [7, 8, 9, 10] }); },
};
// look into the mouth of the plug: two long pins, two short
RLKIT.scenes.trick = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.3, { gain: -5 }); S('ding', T('trick inside')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { cam: mix3([[4, 11, 22], [25, 0, 0]], [[6.5, 4.2, 5.4], [21.2, -0.2, 0]], k, 0.05, 0.05 * (1 - k)), P: P(t, { x: 20 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('another trick') - 0.05, sc.T.end - 0.03, 'ONE MORE TRICK', W / 2, 330, 116, { hi: [9, 10, 11, 12, 13] }); },
};
RLKIT.scenes.shell = {
  sfx(sc, S) { S('slide', sc.T.at + 0.1, { gain: -4 }); S('zap', T('touches first')); S('zap', T('away static'), { gain: -3 }); },
  gl(sc, t) { const f = T('touches first'), x = lerp(5, -0.45, E(t, sc.T.at, f + 0.15)), k = E(t, sc.T.at, sc.T.end); return { cam: mix3([[17, 9.5, 27], [1.0, 0, 0]], [[10, 6.5, 20], [0, 0.2, 0]], k, 0.08), P: P(t, { x, cut: 0, shell: 0.9 * E(t, f, f + 0.2) }) }; },
  ui(ctx, sc, t) { const f = T('touches first'); zap(ctx, t, f + 0.1, f + 0.7, [-0.3, 1.2, 0]); zap(ctx, t, T('away static'), T('away static') + 0.6, [-0.3, 1.2, 0]); order(ctx, t, sc.T.at + 0.15, sc.T.end + 0.3, t >= f ? 1 : 0); },
};
// power pins meet, then data pins: cut planes pass through an outer pin (1.75) and a middle pin (0.5)
RLKIT.scenes.power = {
  sfx(sc, S) { S('power', T('bring the')); },
  gl(sc, t) { const f = T('bring the'), x = lerp(-0.45, -2.75, E(t, sc.T.at, f)), k = E(t, sc.T.at, sc.T.end); return { cam: mix3([[7, 5.6, 17], [-1.0, 0, 1]], [[4, 4.4, 13.5], [-1.6, 0, 1]], k, 0.04), P: P(t, { x, cut: 1.8, shell: 0.35, pow: 1.1 * E(t, f - 0.05, f + 0.2) }) }; },
  ui(ctx, sc, t) { const f = T('bring the'); order(ctx, t, sc.T.at - 0.3, sc.T.end + 0.3, t >= f ? 2 : 1); pin3(ctx, t, T('outer pins') - 0.05, sc.T.end - 0.05, [-1.9, 0, 1.8], 'outer pin', { dx: 40, dy: -330, size: 56 }); },
};
RLKIT.scenes.data = {
  sfx(sc, S) { S('blip', T('further back')); S('data', T('data connects')); },
  gl(sc, t) { const f = T('data connects'), x = t < f - 0.5 ? -2.75 : lerp(-2.75, -5.2, E(t, f - 0.5, f + 0.2)), k = E(t, sc.T.at, sc.T.end); return { cam: mix3([[3, 4.4, 13.5], [-1.4, 0, 0]], [[2, 4.8, 15], [-2.6, 0, 0]], k, 0.04), P: P(t, { x, cut: 0.55, shell: 0.25, pow: 0.7, data: 1.1 * E(t, f, f + 0.25) }) }; },
  ui(ctx, sc, t) { const f = T('data connects'); order(ctx, t, sc.T.at - 0.3, sc.T.end, t >= f ? 3 : 2); pin3(ctx, t, T('further back') - 0.1, f - 0.1, [-0.9, 0, 0.5], 'sits back', { dx: 40, dy: -330, size: 56 }); },
};
RLKIT.scenes.push = {
  sfx(sc, S) { S('slide', sc.T.at + 0.2); S('click', T('one push') + 0.25); },
  gl(sc, t) { const c = T('one push') + 0.27, x = lerp(9, IN, Math.pow(clamp(inv(sc.T.at + 0.1, c, t)), 1.5)), k = E(t, sc.T.at - 0.1, sc.T.end + 0.1); return { cam: shake(mix3([[42, 6, 24], [7, 0, 0]], [[32, 4, 22], [4, 0, 0]], k, 0.14, -0.05), t, c, 0.12), P: P(t, { x }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('one push') - 0.05, sc.T.end - 0.03, 'ONE PUSH', W / 2, 330, 160, { hi: [0, 1, 2] }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('pullout', sc.T.at + 0.2, { gain: -5 }); S('blip', T("aren't empty")); S('blip', T("They're how"), { gain: -2 }); S('ding', T('holds on')); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.2, DURATION - 0.05), x = lerp(IN, HX, E(t, sc.T.at + 0.1, T("They're how"))); return { cam: mix3(WIDE, H0, k, 0.2), P: P(t, { x, hole: 0.75 * fade(t, T("They're how"), DURATION - 0.1, 0.4) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('holds on') - 0.1, DURATION - 0.45, 'HOW IT HOLDS ON', W / 2, 330, 112, { hi: [7, 8, 9, 10, 11, 13, 14] }); },
};
