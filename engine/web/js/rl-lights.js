// Real kit: "Why Christmas Lights Have a Tiny Door in the Plug" (shorts/lights-door). JS VIDEO STYLE (built like rl-tape.js).
// Settings (uScene): 0 the green light-string plug on a table (1 unit = 1 cm), 1 one glass fuse in its brass clips, ten times larger (1 unit = 1 mm),
// 2 a lit fir branch, 3 a wall socket with light-string plugs stacked end to end.
// The story is one wire: current runs through it, it heats (uP[2]), melts apart (uP[3]) and the lights go out (uP[4]).
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.5, vig: 0.26, grain: 0.014, sat: 1.06, fill: 6.5, backdrop: [0.3, 0.25, 0.24] };
RLKIT.glsl = `
#define MAXT 90.0
#define STEPS 200
#define MAXB 9
// uP: 0 time, 1 door open, 2 heat, 3 gap in the wire, 4 lights on, 5 plugs already in, 6 fuse lift, 7 door glow, 8 red mood, 9 spare fuse height (<0 = none), 10 pulse phase (<0 = none), 11 incoming plug offset (<0 = none), 12 room dim
const int NLIGHT = 3;
const float HL = 1.7;       // half length of the plug body (also half the stacking pitch)
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 red = mix(vec3(1.0), vec3(1.2, 0.32, 0.2), uP[8])*(1.0 - 0.72*uP[12]); dist = 40.0;
  if (i == 0){ L = normalize(vec3(uScene == 3 ? 0.45 : -0.5, 0.8, 0.6)); col = vec3(3.5, 3.1, 2.7)*red; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(0.75, 0.5, -0.5)); col = vec3(1.7, 1.85, 2.3)*mix(1.0, 0.75, uP[12]); soft = 14.0; }
  else { L = normalize(vec3(0.4, 0.25, 0.9)); col = vec3(0.8, 0.8, 0.85)*red; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.038, 0.036, 0.038)*(0.65 + 0.35*n.y)*mix(vec3(1.0), vec3(1.1, 0.5, 0.42), uP[8])*(1.0 - 0.68*uP[12]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.012, 0.011, 0.012) + vec3(0.035, 0.033, 0.036)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1 || THRU > 0){
    c += vec3(2.3, 2.15, 1.95)*smoothstep(0.80, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));
    c += vec3(1.6, 1.7, 1.9)*smoothstep(0.07, 0.0, abs(d.y - 0.3))*smoothstep(0.1, 0.6, d.x);
    c += vec3(1.3)*smoothstep(0.1, 0.0, abs(d.y - 0.12))*smoothstep(-0.1, -0.6, d.x);
    c = mix(c, c*vec3(1.4, 0.4, 0.28), uP[8]*0.8)*(1.0 - 0.6*uP[12]);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ext2(float d, float h, float r){ vec2 w = vec2(d, h) + r; return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float tri(float x){ return abs(fract(x) - 0.5)*2.0; }
float sg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b*clamp(dot(p, b)/dot(b, b), 0.0, 1.0)); }
float sg3(vec3 p, vec3 a, vec3 b){ p -= a; b -= a; return length(p - b*clamp(dot(p, b)/dot(b, b), 0.0, 1.0)); }
// moulded OPEN and an arrow, in door space (x right, y up), stroke distance
float openText(vec2 p){
  vec2 q = p - vec2(0.0, 0.2);
  float d = abs(rbox2(q + vec2(0.57, 0.0), vec2(0.12, 0.17), 0.11));
  d = min(d, min(sg(q, vec2(-0.3, -0.17), vec2(-0.3, 0.17)), abs(rbox2(q - vec2(-0.2, 0.075), vec2(0.1, 0.095), 0.08))));
  d = min(d, min(sg(q, vec2(0.08, -0.17), vec2(0.08, 0.17)), min(sg(q, vec2(0.08, 0.17), vec2(0.27, 0.17)), min(sg(q, vec2(0.08, 0.0), vec2(0.24, 0.0)), sg(q, vec2(0.08, -0.17), vec2(0.27, -0.17))))));
  d = min(d, min(sg(q, vec2(0.45, -0.17), vec2(0.45, 0.17)), min(sg(q, vec2(0.45, 0.17), vec2(0.68, -0.17)), sg(q, vec2(0.68, -0.17), vec2(0.68, 0.17)))));
  vec2 a = p - vec2(0.0, -0.3); a.y = abs(a.y);
  return min(d, min(sg(a, vec2(-0.45, 0.0), vec2(0.45, 0.0)), sg(a, vec2(0.45, 0.0), vec2(0.25, 0.16))));
}
// ---- glass fuse along x, millimetres: radius 2, half length 6.2. ids: 5 caps, 6 glass, 7 wire
float wireY(float x){ return -0.55*uP[2]*exp(-x*x*0.35)*(1.0 - 0.6*uP[3]); }
vec2 fuse(vec3 p, bool hero){
  float b = max(length(p.yz) - 2.3, abs(p.x) - 6.5); if (b > 1.0) return vec2(b, 5.0);
  float r = length(p.yz), ax = abs(p.x);
  float cap = ext2(r - 2.05, abs(ax - 5.1) - 1.15, 0.18); cap = max(cap, -max(r - 1.7, ax - 5.9)); cap -= 0.05*smoothstep(0.16, 0.05, abs(ax - 4.35));
  vec2 res = vec2(cap, 5.0);
  if (!SHADOWING && !AOING){ float g = max(hero ? abs(r - 1.83) - 0.10 : abs(r - 1.58) - 0.34, ax - 5.4); res = opU(res, vec2(g, 6.0)); }
  float gap = hero ? uP[3] : 0.0, wy = hero ? wireY(p.x) : 0.0;
  vec2 w = vec2(p.y - wy, p.z); float wr = hero ? 0.075 + 0.02*smoothstep(1.0, 4.0, ax) : 0.13;
  float wire = max(length(w) - wr, ax - 5.8); wire = max(wire, gap*1.5 - ax);
  if (gap > 0.01) wire = min(wire, length(vec3(ax - gap*1.5 - 0.08, p.y - wireY(gap*1.5), p.z)) - 0.22*min(1.0, gap*3.0));   // beads of melted metal
  wire = min(wire, length(vec3(ax - 4.6, p.y, p.z)) - 0.32);                                                                   // solder blobs at the caps
  return opU(res, vec2(wire*0.8, 7.0));
}
// ---- the plug, local space: blades towards -x, door on +y, cord leaves on +z. ids: 1 body, 2 door, 3 blades, 4 cord
vec2 plug(vec3 p, float open, bool table){
  float bb = sdBox(p - vec3(-0.4, 0.0, 0.2), vec3(3.2, 0.85, 1.6)); vec2 res = vec2(1e3, 1.0);
  if (bb < 0.4){
    float body = sdRBox(p, vec3(HL, 0.66, 1.15), 0.2);
    body += 0.03*smoothstep(0.03, 0.0, abs(p.y + 0.12))*smoothstep(1.0, 0.85, abs(p.x + 0.4) < 1.02 ? abs(p.z) : 0.0);                                                    // seam between the halves
    body += 0.045*smoothstep(0.15, 0.85, tri(p.x*3.6))*smoothstep(0.55, 0.42, abs(p.y))*smoothstep(1.0, 1.1, abs(p.z))*smoothstep(1.0, 0.9, abs(p.x + 0.4));   // side grips
    body = max(body, -sdRBox(p - vec3(0.55, 0.62, 0.0), vec3(1.5, 0.09, 0.82), 0.03));                      // door channel, open towards the back
    body = max(body, -sdRBox(p - vec3(-0.05, 0.35, 0.0), vec3(0.78, 0.5, 0.64), 0.06));                     // fuse bay
    vec3 s = p - vec3(HL, 0.0, 0.0); s.z = abs(s.z) - 0.6; body = max(body, -sdBox(s, vec3(0.7, 0.36, 0.11)));   // sockets for the next string
    res = vec2(body, 1.0);
    vec3 d = p - vec3(-0.02 + 1.62*open, 0.63, 0.0);
    float door = sdRBox(d, vec3(0.92, 0.055, 0.79), 0.03);
    if (door < 0.15){ door -= 0.022*smoothstep(0.05, 0.028, openText(vec2(d.x, -d.z)))*step(0.0, d.y); door += 0.03*smoothstep(0.4, 0.8, tri(d.x*9.0))*smoothstep(0.62, 0.66, abs(d.x))*smoothstep(0.86, 0.82, abs(d.x))*step(abs(d.z), 0.6)*step(0.0, d.y); }
    res = opU(res, vec2(door*0.85, 2.0));
    vec3 b = p - vec3(-HL - 0.72, 0.0, 0.0); b.z = abs(b.z) - 0.6; float bl = sdRBox(b, vec3(0.85, 0.31, 0.07), 0.05); bl = max(bl, -(length(b.xy - vec2(-0.5, 0.0)) - 0.13));
    res = opU(res, vec2(bl, 3.0));
  } else res = vec2(bb, 1.0);
  // cord: two twisted insulated wires, bending along the table, or hanging straight down at the wall
  vec3 c = p - vec3(0.95, -0.1, 1.1); float u, v, h;
  if (table){ float R = 1.3; vec2 q = c.xz - vec2(R, 0.0);
    if (c.x < R && c.z > 0.0){ float a = atan(q.y, -q.x); u = length(q) - R; v = a*R; } else if (c.x >= R){ u = c.z - R; v = R*PI*0.5 + c.x - R; } else { u = length(vec2(c.x, 0.0))*sign(c.x); v = c.z; }
    h = c.y + 0.33*smoothstep(0.0, 1.8, v); } else { u = c.x; v = c.z; h = c.y; }
  vec2 w = rot(v*2.1)*vec2(u, h); w.x = abs(w.x) - 0.125; float cord = max(length(w) - 0.125, -v - 0.2);
  float relief = max(ext2(length(vec2(u, h)) - 0.3 + 0.06*smoothstep(0.3, 0.7, tri(v*4.0)), abs(v - 0.25) - 0.4, 0.05), -v - 0.2);
  return opU(res, vec2(min(cord*0.75, relief*0.85), 4.0));
}
// ---- mini bulbs: position and colour index per setting
vec3 bulbP(int i){
  if (uScene == 2){ if (i == 0) return vec3(-1.6, 1.6, 2.2); if (i == 1) return vec3(1.9, 3.7, 1.2); if (i == 2) return vec3(-2.4, 5.6, 0.4); if (i == 3) return vec3(2.2, -0.9, 2.4);
    if (i == 4) return vec3(-2.6, -2.7, 2.0); if (i == 5) return vec3(1.2, -4.6, 2.6); if (i == 6) return vec3(0.6, 7.5, -0.4); return vec3(3.6, 1.3, -0.8); }
  if (i == 0) return vec3(-4.6, -0.35, -5.2); if (i == 1) return vec3(-1.4, -0.35, -6.8); if (i == 2) return vec3(2.6, -0.35, -5.6); if (i == 3) return vec3(6.2, -0.35, -7.4);
  if (i == 4) return vec3(-7.6, -0.35, -9.0); if (i == 5) return vec3(0.8, -0.35, -10.8); if (i == 6) return vec3(5.0, -0.35, -12.0); return vec3(-4.0, -0.35, -13.0);
}
vec3 bulbC(int i){ int k = i - 5*(i/5); return k == 0 ? vec3(1.0, 0.07, 0.04) : k == 1 ? vec3(1.0, 0.55, 0.08) : k == 2 ? vec3(0.06, 0.35, 1.0) : k == 3 ? vec3(0.08, 0.85, 0.2) : vec3(1.0, 0.12, 0.5); }
float bulbOn(int i){ return clamp(uP[4]*(1.0 + 0.12*sin(uP[0]*3.0 + float(i)*2.4)), 0.0, 1.2); }
vec3 bulbQ(vec3 p, int i){ vec3 q = p - bulbP(i); float a = float(i)*1.7; if (uScene == 2){ q.xy = rot(0.5*sin(a))*q.xy; q.yz = rot(-0.35)*q.yz; } else { q.xz = rot(a)*q.xz; q.xy = rot(1.45)*q.xy; } return q; }
vec2 bulbs(vec3 p){
  vec2 res = vec2(1e3, 8.0);
  for (int i = 0; i < 8; i++){
    vec3 q = bulbQ(p, i); float b = length(q - vec3(0.0, 0.2, 0.0)) - 1.15; if (b > 0.5){ res = opU(res, vec2(b, 8.0)); continue; }
    float y = clamp(q.y, 0.1, 0.95); float g = length(q - vec3(0.0, y, 0.0)) - mix(0.27, 0.07, smoothstep(0.35, 0.95, y)); g -= 0.012*smoothstep(0.3, 0.9, tri(atan(q.z, q.x)/TAU*8.0));
    res = opU(res, vec2(g*0.8, 8.0));
    float so = ext2(length(q.xz) - 0.3 - 0.05*smoothstep(-0.2, 0.1, q.y) + 0.03*smoothstep(0.3, 0.8, tri(atan(q.z, q.x)/TAU*10.0)), abs(q.y + 0.25) - 0.42, 0.06);
    res = opU(res, vec2(so*0.85, 9.0));
  }
  return res;
}
// ---- fir branch along +x: radial needles swept forwards (sheared so each needle is a straight ray in its cell)
vec2 branch(vec3 p, float L, float seed){
  float b = max(length(p.yz) - 1.9, abs(p.x - L*0.5) - L*0.5 - 1.7); if (b > 0.6) return vec2(b, 10.0);
  float r = length(p.yz), taper = mix(1.0, 0.55, clamp(p.x/L, 0.0, 1.0)), d = 1e3;
  for (int k = 0; k < 2; k++){
    float xs = p.x - r*0.85 + float(k)*0.11, c = clamp(floor(xs/0.22 + 0.5), 0.0, L/0.22), fx = xs - c*0.22;
    float a = atan(p.z, p.y) + h1(c*3.0 + seed*17.0 + float(k)*91.0)*TAU, n = 11.0, f = (fract(a/TAU*n) - 0.5)*TAU/n, len = 1.5*taper*(0.8 + 0.35*h1(c*7.0 + seed + float(k)*31.0));
    float t = min(r, len); d = min(d, length(vec3(fx*0.76, r*sin(f), r - t)) - 0.042*(1.0 - 0.55*t/len));
  }
  float stem = sg3(p, vec3(0.0), vec3(L, 0.0, 0.0)) - 0.13 - 0.03*noise3(p*5.0);
  return stem < d*0.55 ? vec2(stem, 11.0) : vec2(d*0.55, 10.0);
}
vec3 toB(vec3 p, vec3 o, float az, float el){ p -= o; p.xz = rot(az)*p.xz; p.xy = rot(el)*p.xy; return p; }
vec2 map(vec3 p){
  vec2 r;
  if (uScene == 0){
    r = vec2(p.y + 0.68, 12.0); r = opU(r, vec2(p.z + 26.0, 13.0));
    r = opU(r, plug(p, uP[1], true)); r = opU(r, bulbs(p));
    float wz = p.z + 6.6 + 1.1*sin(p.x*0.7); vec2 w = rot(p.x*2.0)*vec2(wz*0.8, p.y + 0.45); w.x = abs(w.x) - 0.11; r = opU(r, vec2((length(w) - 0.11)*0.7, 4.0));
    r = opU(r, branch(toB(p, vec3(-9.0, 0.6, -8.8), -0.2, 0.0), 13.0, 1.0)); r = opU(r, branch(toB(p, vec3(10.0, 0.5, -4.6), 2.75, 0.0), 6.0, 2.0));
    if (uP[1] > 0.02){   // two fuses in the bay; the near one can lift out (kept outside plug()'s bounding box)
      vec3 f = p - vec3(-0.05, 0.22, -0.31); vec2 a = fuse(f*10.0, false); a.x *= 0.1; r = opU(r, a);
      f = p - vec3(-0.05, 0.22 + uP[6]*1.25, 0.31 + uP[6]*0.25); f.xz = rot(uP[6]*0.5)*f.xz; a = fuse(f*10.0, false); a.x *= 0.1; r = opU(r, a); }
    if (uP[9] >= 0.0){ vec3 f = p - vec3(-1.5, -0.47 + uP[9], 2.7); f.xz = rot(-0.5)*f.xz; vec2 a = fuse(f*10.0, false); a.x *= 0.1; r = opU(r, a); }
  } else if (uScene == 1){
    r = fuse(p, true);
    // moulded bay: ribbed floor, back wall, two brass spring clips
    float fl = p.y + 4.2 + 0.12*smoothstep(0.35, 0.65, tri(p.x*0.22)); r = opU(r, vec2(fl, 1.0));
    float bk = p.z + 9.0; r = opU(r, vec2(bk + 0.1*smoothstep(0.35, 0.65, tri(p.x*0.16)), 1.0));
    vec3 q = vec3(abs(p.x) - 5.2, p.y, p.z); float cr = length(q.yz); float cl = max(abs(cr - 2.22) - 0.13, abs(q.x) - 0.75); cl = max(cl, q.y - 1.15);
    cl = min(cl, sdRBox(q - vec3(0.0, -3.2, 0.0), vec3(0.75, 1.1, 0.7), 0.08)); cl = min(cl, sdRBox(vec3(q.x, q.y - 1.35, abs(q.z) - 2.15), vec3(0.75, 0.35, 0.13), 0.1));
    r = opU(r, vec2(cl*0.9, 14.0));
  } else if (uScene == 2){
    r = vec2(p.z + 13.0, 13.0); r = opU(r, bulbs(p));
    r = opU(r, branch(toB(p, vec3(-7.5, 1.0, 0.6), 0.06, 0.10), 12.0, 1.0)); r = opU(r, branch(toB(p, vec3(-7.0, 4.6, -0.8), 0.10, 0.14), 11.0, 2.0));
    r = opU(r, branch(toB(p, vec3(7.2, -0.8, 1.0), 3.0, 0.22), 11.0, 3.0)); r = opU(r, branch(toB(p, vec3(-7.2, -4.0, 1.2), 0.0, 0.06), 12.0, 4.0));
    r = opU(r, branch(toB(p, vec3(7.4, 7.4, -1.6), 3.1, 0.2), 12.0, 5.0)); r = opU(r, branch(toB(p, vec3(7.5, -6.4, 0.2), 3.1, 0.12), 13.0, 6.0));
  } else {
    r = vec2(p.x + HL + 0.35, 13.0);                                                                // wall; the socket plate faces +x
    vec3 q = p - vec3(-HL - 0.2, 1.9, 0.0); float pl = sdRBox(q, vec3(0.2, 5.6, 3.5), 0.16);
    q.y = abs(q.y) - 1.9; float face = max(sdRBox(q, vec3(0.27, 1.6, 1.7), 0.06), length(q.yz) - 2.0);
    vec3 s = vec3(q.x - 0.2, abs(p.y - (p.y > 1.9 ? 3.8 : 0.0)) - 0.6, p.z); face = max(face, -sdBox(s, vec3(0.6, 0.09, 0.36)));
    face = max(face, -max(length(vec2(p.y - (p.y > 1.9 ? 3.8 : 0.0), p.z + 1.05)) - 0.27, -q.x - 0.4));
    pl = max(pl, -sdBox(s, vec3(0.6, 0.09, 0.36))); float screw = max(length(vec2(p.y - 1.9, p.z)) - 0.26, abs(p.x + HL - 0.0) - 0.05); screw = max(screw, -max(abs(p.z) - 0.04, -(p.x + HL) + 0.0));
    r = opU(r, vec2(pl, 15.0)); r = opU(r, vec2(face, 15.0)); r = opU(r, vec2(screw, 3.0));
    // stacked strings: the door faces the camera (+z), cords hang down
    vec3 l = vec3(p.x, p.z, -p.y); float N = uP[5];
    if (N > 0.5){ vec3 a = l; a.x -= 2.0*HL*clamp(floor(l.x/(2.0*HL) + 0.5), 0.0, N - 1.0); vec2 t = plug(a, 0.0, false); t.x = min(t.x, 1.2); r = opU(r, t); }
    if (uP[11] >= 0.0){ vec3 a = l; a.x -= 2.0*HL*N + uP[11]; r = opU(r, plug(a, 0.0, false)); }
  }
  return r;
}
vec3 bulbGlow(vec3 p, vec3 n){ vec3 c = vec3(0.0); for (int i = 0; i < 8; i++){ vec3 d = bulbP(i) + vec3(0.0, uScene == 2 ? 0.4 : 0.0, 0.0) - p; float l2 = dot(d, d); c += bulbC(i)*bulbOn(i)*(0.35 + 0.65*max(dot(n, d)/sqrt(l2 + 0.01), 0.0))/(0.25 + l2); } return c; }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); float fr = pow(1.0 - abs(dot(n, -rd)), 3.0);
  bool lit = uScene == 0 || uScene == 2;
  if (id < 2.5){
    // green moulded plastic: fine spark texture, scuffs, worn pale letters on the door
    float k = uScene == 1 ? 0.12 : 1.0; vec3 q = p*k; float a = fbm3(q*30.0, 3), b = fbm3(q*2.6, 4);
    float s = smoothstep(0.76, 0.86, noise3(vec3(rot(0.6)*q.xz*vec2(3.0, 46.0), q.y*8.0)))*smoothstep(0.42, 0.62, fbm3(q*1.7 + 3.0, 3));
    m.alb = mix(vec3(0.010, 0.088, 0.040)*(0.75 + 0.35*a + 0.35*b), vec3(0.12, 0.24, 0.16), uScene == 1 ? 0.0 : 0.22*s)*(uScene == 1 ? 1.5 : 1.0); m.rough = 0.3 + 0.16*a + 0.12*s;
    if (uScene == 1) m.alb = vec3(0.105, 0.125, 0.135)*(0.75 + 0.3*a + 0.3*b);   // inside the bay: grey moulding, so the glowing wire owns the colour
    if (id > 1.5){
      vec3 l = uScene == 3 ? vec3(p.x - 2.0*HL*floor(p.x/(2.0*HL) + 0.5), p.z, -p.y) : p; if (uScene == 3 && uP[11] >= 0.0 && p.x > 2.0*HL*(uP[5] - 0.5)) l.x = p.x - 2.0*HL*uP[5] - uP[11];
      vec2 d = vec2(l.x + 0.02 - 1.62*(uScene == 0 ? uP[1] : 0.0), -l.z); float t = smoothstep(0.05, 0.03, openText(d))*step(0.5, uScene == 3 ? n.z : n.y);
      m.alb = mix(m.alb*1.5, vec3(0.62, 0.72, 0.6)*(0.75 + 0.35*a), t*0.85);
      float e = smoothstep(0.1, 0.0, abs(rbox2(d, vec2(0.92, 0.79), 0.03))); m.emit = vec3(1.0, 0.62, 0.12)*uP[7]*(0.55*e + 0.5*t);
    }
  } else if (id < 3.5){ float a = fbm3(p*vec3(5.0, 40.0, 5.0), 3); m.alb = vec3(0.90, 0.66, 0.32)*(0.75 + 0.35*a); m.metal = 0.78; m.rough = 0.2 + 0.14*a; m.emit = m.alb*0.05; }
  else if (id < 4.5){ float a = fbm3(p*12.0, 3); m.alb = vec3(0.014, 0.12, 0.05)*(0.8 + 0.5*a); m.rough = 0.32 + 0.15*a; }
  else if (id < 5.5){ float k = uScene == 1 ? 1.0 : 10.0, a = fbm3(p*k*vec3(1.0, 5.0, 5.0), 3), b = fbm3(p*k*0.8, 3); m.alb = vec3(0.74, 0.74, 0.74)*(0.68 + 0.34*a + 0.15*b); m.metal = 0.45; m.rough = 0.14 + 0.2*a;
    if (uScene == 1) m.emit = vec3(1.0, 0.35, 0.08)*uP[2]*(1.0 - uP[3])*0.10*smoothstep(5.0, 3.9, abs(p.x)); }
  else if (id < 6.5){
    m.alb = vec3(0.975, 0.99, 0.985); m.film = 5000.0; m.spec = 0.7;   // thin-wall pass-through (a refracted ray restarts inside its own hit threshold at this scale)
    if (uScene == 1 && uP[3] > 0.0){ float so = smoothstep(0.0, 0.5, uP[3])*exp(-p.x*p.x*0.12)*smoothstep(0.25, 0.7, fbm3(p*vec3(1.1, 1.8, 1.8), 4) + 0.12); m.alb = mix(m.alb, vec3(0.30, 0.24, 0.2), 0.28*so); }   // metal vapour stains the glass
  }
  else if (id < 7.5){
    m.alb = vec3(0.72, 0.7, 0.66); m.metal = 0.4; m.rough = 0.25;
    if (uScene == 1){ float h = uP[2]*exp(-p.x*p.x*0.10)*(1.0 - 0.97*smoothstep(0.1, 1.0, uP[3]));
      m.emit = mix(vec3(1.6, 0.12, 0.01), vec3(9.0, 5.2, 1.9), smoothstep(0.35, 1.0, h))*smoothstep(0.02, 0.5, h);
      if (uP[10] >= 0.0){ float w = fract(p.x*0.16 - uP[10]); m.emit += vec3(5.0, 3.4, 0.9)*pow(w, 5.0); } }
  }
  else if (id < 8.5){
    int k = 0; float bd = 1e3; for (int i = 0; i < 8; i++){ float d = length(p - bulbP(i)); if (d < bd){ bd = d; k = i; } }
    vec3 c = bulbC(k); float on = bulbOn(k); vec3 q = bulbQ(p, k); float core = exp(-6.0*abs(q.y - 0.35))*(1.0 - fr);
    m.alb = c*c*0.3 + 0.01; m.rough = 0.08; m.emit = on*(c*c*(0.9 + 0.5*fr) + (c*0.95 + 0.05)*1.2*core) + c*0.05*(1.0 - on);
  }
  else if (id < 9.5){ m.alb = vec3(0.016, 0.13, 0.055)*(0.8 + 0.5*fbm3(p*14.0, 3)); m.rough = 0.35; }
  else if (id < 10.5){ float a = fbm3(p*2.2, 3), b = noise3(p*9.0); m.alb = mix(vec3(0.02, 0.085, 0.035), vec3(0.075, 0.19, 0.06), a)*(0.7 + 0.6*b); m.rough = 0.42; m.sss = 0.25; m.sssCol = vec3(0.7, 1.0, 0.4); }
  else if (id < 11.5){ m.alb = vec3(0.2, 0.12, 0.07)*(0.6 + 0.8*fbm3(p*9.0, 3)); m.rough = 0.8; }
  else if (id < 12.5){
    // oak table top: planks along x, pores, small scratches
    float px = p.z/4.6 + 0.4, pid = floor(px), f = fract(px), g = fbm3(vec3(p.x*0.45 + pid*13.0, p.z*6.5, pid*3.0), 4), po = noise3(vec3(p.x*2.2, p.z*48.0, pid));
    m.alb = mix(vec3(0.26, 0.14, 0.07), vec3(0.50, 0.31, 0.17), g)*(0.85 + 0.3*h1(pid*5.1 + 2.0))*(1.0 - 0.35*smoothstep(0.66, 0.9, po)); m.alb *= 1.0 - 0.75*smoothstep(0.02, 0.005, min(f, 1.0 - f)); m.rough = 0.26 + 0.22*g;
  }
  else if (id < 13.5){ vec3 c = uScene == 3 ? vec3(0.22, 0.31, 0.36) : uScene == 2 ? vec3(0.20, 0.12, 0.11) : vec3(0.36, 0.22, 0.18); m.alb = c*(0.9 + 0.14*fbm3(p*6.0, 4)); m.rough = 0.8; }
  else if (id < 14.5){ float a = fbm3(p*vec3(1.0, 6.0, 1.0), 3); m.alb = vec3(0.92, 0.62, 0.25)*(0.7 + 0.4*a); m.metal = 0.78; m.rough = 0.2 + 0.16*a; m.emit = m.alb*0.04; }
  else { float a = fbm3(p*8.0, 3); m.alb = vec3(0.78, 0.76, 0.71)*(0.92 + 0.1*a); m.rough = 0.24 + 0.1*a; }
  if (uScene == 1 && (id < 5.5 || id > 13.5)){   // the hot wire lights up its bay
    float h = uP[2]*(1.0 - smoothstep(0.0, 0.6, uP[3])); vec3 d = vec3(clamp(p.x, -3.0, 3.0), -0.3, 0.0) - p; float l2 = dot(d, d); m.emit += (m.alb + 0.03)*vec3(1.0, 0.42, 0.1)*h*h*70.0*(0.3 + 0.7*max(dot(n, d)/sqrt(l2), 0.0))/(4.0 + l2); }
  if (lit && id != 6.0 && (id < 7.5 || id > 8.5)) m.emit += m.alb*bulbGlow(p, n)*(uScene == 2 ? 1.5 : 1.1);
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', GRN = '#59e38a';
function cam(pos, tgt, fov = 32, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mix3 = (A, B, k, aper = 0, roll = 0) => cam(lerp3(A[0], B[0], k), lerp3(A[1], B[1], k), 32, aper, roll);
const P = (t, o = {}) => [t, o.open ?? 0, o.heat ?? 0, o.gap ?? 0, o.on ?? 1, o.n ?? 0, o.lift ?? 0, o.glow ?? 0, o.red ?? 0, o.spare ?? -1, o.ph ?? -1, o.inc ?? -1, o.dim ?? 0];
const shake = (c, t, t0, amp) => { const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / 0.35); const s = [amp * k * Math.sin(t * 90), amp * k * Math.sin(t * 71 + 1), 0]; return { ...c, pos: v3.add(c.pos, s), tgt: v3.add(c.tgt, s) }; };

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// sparks thrown from a world point
function sparks(ctx, t, t0, p3) {
  const u = t - t0; if (u < 0 || u > 1.1) return; const q = project(p3); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const fl = Math.exp(-7 * u), R = 260 + 900 * u, g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], R);   // the flash of the wire going
  g.addColorStop(0, `rgba(255,246,214,${fl})`); g.addColorStop(0.25, `rgba(255,170,60,${0.7 * fl})`); g.addColorStop(1, 'rgba(255,90,10,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const a = i * 2.399, v = 500 + (i * 197) % 1500, e = (s) => (1 - Math.exp(-3 * s)) / 3, x = (s) => q[0] + Math.cos(a) * v * e(s) * 1.6, y = (s) => q[1] + Math.sin(a) * v * e(s) * 1.6 + 1100 * s * s, f = Math.max(0, 1 - u / (0.45 + 0.6 * ((i * 37) % 10) / 10)); if (f <= 0) continue;
    const b = Math.max(0, u - 0.05); ctx.globalAlpha = f; ctx.strokeStyle = i % 3 ? '#ffa630' : '#fff3c9'; ctx.shadowColor = '#ff8a1e'; ctx.shadowBlur = 14; ctx.lineWidth = 3 + 7 * f * ((i * 13) % 7) / 7; ctx.beginPath(); ctx.moveTo(x(b), y(b)); ctx.lineTo(x(u), y(u)); ctx.stroke(); }
  ctx.restore();
}

// opening shot: tight on the little door, string lights glowing behind
const H0 = [[-4.0, 6.2, 7.8], [0.0, 0.2, 0.0]], WIDE = [[-10.0, 10.5, 18.5], [0.3, 0.0, 0.0]];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05, { gain: -6 }); S('twinkle', 0.1, { gain: -4 }); S('blip', T('tiny door')); },
  gl(sc, t) { const k = E(t, 0.5, sc.T.end + 0.2); return { id: 0, cam: mix3(H0, WIDE, k, 0.10), P: P(t, { glow: 0.5 * fade(t, 0.15, sc.T.end, 0.3) }) }; },
  ui(ctx, sc, t) { const q = project([0, 0.7, 0]); ring(ctx, t, T('tiny door') - 0.1, sc.T.end, q[0], q[1], 150, {});
    kinetic(ctx, t, -0.3, sc.T.end - 0.15, 'WHY A DOOR?', W / 2, 330, 140, { hi: [6, 7, 8, 9, 10] }); },
};
RLKIT.scenes.nobatt = {
  sfx(sc, S) { S('stamp', T('batteries')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2), a = -0.95 + 0.5 * k; return { id: 0, cam: shake(cam([14 * Math.sin(a), 6.2, 14 * Math.cos(a)], [-0.4, 0.1, 0], 32, 0.08, 0.04 - 0.04 * k), t, T('batteries'), 0.05), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, T('batteries') - 0.3, 'NOT FOR', W / 2, 330, 120, { bar: false });
    stamp(ctx, t, T('batteries') - 0.05, sc.T.end, 'BATTERIES', W / 2, 340, { size: 120, col: RED, rot: -0.05 }); },
};
RLKIT.scenes.open = {
  sfx(sc, S) { S('door', T('it open') - 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2), o = ease.inOut(clamp(inv(T('it open') - 0.1, T('it open') + 0.5, t))); return { id: 0, cam: mix3([[-3.4, 9.2, 8.4], [0.5, 0.2, 0]], [[-2.2, 8.0, 6.4], [0.5, 0.2, 0]], k, 0.05), P: P(t, { open: o }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('it open') - 0.05, sc.T.end - 0.05, 'OPEN IT', W / 2, 330, 150, { hi: [0, 1, 2, 3] }); },
};
RLKIT.scenes.tubes = {
  sfx(sc, S) { S('glass', T('glass tubes')); S('ding', T('called fuses')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end), l = E(t, T('glass tubes') - 0.1, T('called fuses') + 0.25); return { id: 0, cam: mix3([[-1.8, 5.0, 3.6], [0, 0.3, 0.1]], [[-2.6, 3.3, 5.0], [0, 0.95, 0.3]], k, 0.03), P: P(t, { open: 1, lift: l }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('called fuses') + 0.1, sc.T.end - 0.05, 'FUSES', W / 2, 340, 180, { col: YEL }); },
};
// ten times closer: the fuse in its clips, then along the wire
RLKIT.scenes.wire = {
  sfx(sc, S) { S('glass', sc.T.at + 0.1, { gain: -5 }); S('riser', T('running through') - 0.3, { gain: -5 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.2); return { id: 1, cam: mix3([[-20, 13, 30], [0, 0, 0]], [[-14, 6.5, 17], [-0.6, 0, 0]], k, 0.12, -0.12), P: P(t) }; },
  ui(ctx, sc, t) { pin3(ctx, t, T('thin wire') - 0.1, sc.T.end - 0.05, [0.4, 0, 0], 'thin wire', { dx: 60, dy: -420, size: 60 }); },
};
RLKIT.scenes.power = {
  sfx(sc, S) { S('twinkle', sc.T.at + 0.1); S('hum', T('squeezes')); },
  gl(sc, t) { const m = T('squeezes') - 0.1; if (t < m) { const k = E(t, sc.T.at - 0.1, m + 0.2); return { id: 2, cam: mix3([[-4.5, 2.6, 25], [0, 1.4, 0]], [[-1.5, 2.0, 20], [0, 1.4, 0]], k, 0.2), P: P(t) }; }
    const k = E(t, m, sc.T.end + 0.2); return { id: 1, cam: mix3([[-14, 6.0, 16], [0.4, 0, 0]], [[-9.0, 4.0, 13.5], [0.8, 0, 0]], k, 0.06, -0.2), P: P(t, { ph: (t - m) * 1.6, heat: 0.12 }) }; },
  ui(ctx, sc, t) { const m = T('squeezes') - 0.1; kinetic(ctx, t, sc.T.at + 0.1, m - 0.3, 'ALL THE POWER', W / 2, 330, 118, { hi: [8, 9, 10, 11, 12] });
    kinetic(ctx, t, T('that wire') - 0.1, sc.T.end - 0.02, 'ONE WIRE', W / 2, 330, 140, { hi: [4, 5, 6, 7] }); },
};
// strings plugged end to end; each one adds current
const STACK = 5;
RLKIT.scenes.many = {
  prep(sc) { sc.t = [0, 1, 2, 3, 4].map((i) => sc.T.at + 0.1 + i * (T('strings') + 0.25 - sc.T.at) / STACK); },
  sfx(sc, S) { sc.t.forEach((x, i) => S('plugin', x + 0.2, { gain: -i * 0.5 })); },
  gl(sc, t) { let n = 0; while (n < STACK && t >= sc.t[n] + 0.24) n++; const u = n < STACK ? clamp(inv(sc.t[n], sc.t[n] + 0.24, t)) : 0, k = E(t, sc.T.at, sc.T.end + 0.1);
    return { id: 3, cam: mix3([[13, 6.5, 19], [1.0, 0.6, 0]], [[27, 10, 38], [5.8, 0.0, 0]], k, 0.1), P: P(t, { n, inc: n < STACK && t >= sc.t[n] ? 5 * Math.pow(1 - u, 2) : -1, red: 0.35 * E(t, sc.t[3], sc.t[4] + 0.3) }) }; },
  ui(ctx, sc, t) { let n = 0; while (n < STACK && t >= sc.t[n] + 0.2) n++; if (!n) return; const a = fade(t, sc.t[0], sc.T.end, 0.12), q = 1 + 0.25 * Math.exp(-12 * (t - sc.t[n - 1] - 0.2));
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(W / 2, 300); ctx.scale(q, q); shadowText(ctx, String(n), 0, 0, 200, n > 3 ? RED : YEL, { weight: 900 }); ctx.restore();
    ctx.save(); ctx.globalAlpha *= a; shadowText(ctx, n > 1 ? 'STRINGS' : 'STRING', W / 2, 440, 60, '#fff', { weight: 800, ls: '6px' }); ctx.restore(); },
};
// the wire glows, sags and melts apart
const MELT = () => T('it melts') + 0.2;
RLKIT.scenes.hot = {
  sfx(sc, S) { S('hum', sc.T.at + 0.1); S('riser', T('Really hot') - 0.1); S('pop', MELT() - 0.02); S('stamp', T('On purpose')); },
  gl(sc, t) { const m = MELT(), k = E(t, sc.T.at, m), j = E(t, m + 0.25, sc.T.end), h = 0.5 * E(t, sc.T.at, T('Really hot')) + 0.5 * E(t, T('Really hot'), T('it melts')), g = t < m ? 0 : ease.out(clamp(inv(m, m + 0.35, t)));
    const A = [[-17, 8.5, 22], [0, 0, 0]], B = [[-9.0, 4.6, 14.0], [0, -0.1, 0]], C = [[-15, 8.0, 24], [0, 0, 0]];
    return { id: 1, cam: shake(t < m + 0.25 ? mix3(A, B, k, 0.05, -0.25) : mix3(B, C, j, 0.05, -0.25 + 0.1 * j), t, m, 0.16), P: P(t, { heat: h, gap: g, red: 0.55 * h * (1 - g) }) }; },
  ui(ctx, sc, t) { const m = MELT(); sparks(ctx, t, m, [0, -0.3, 0]);
    kinetic(ctx, t, T('gets hot') - 0.05, T('Really hot') - 0.3, 'HOT', W / 2, 330, 170, { col: '#ff9a3c', barCol: '#ff9a3c' });
    kinetic(ctx, t, T('Really hot') - 0.02, m - 0.35, 'REALLY HOT', W / 2, 330, 150, { col: RED, barCol: RED });
    kinetic(ctx, t, T('On purpose') - 0.05, sc.T.end - 0.02, 'ON PURPOSE', W / 2, 330, 136, { hi: [3, 4, 5, 6, 7, 8, 9] }); },
};
RLKIT.scenes.stop = {
  sfx(sc, S) { S('powerdown', sc.T.at + 0.1); S('ding', T('can overheat'), { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 1, cam: mix3([[9, 9.5, 25], [0, 0, 0]], [[14, 6.4, 19], [0.2, 0, 0]], k, 0.06, 0.2), P: P(t, { heat: 0.5, gap: 1 }) }; },
  ui(ctx, sc, t) { const q = project([0, -0.1, 0]); ring(ctx, t, sc.T.at + 0.2, sc.T.end, q[0], q[1], 130, { col: GRN, label: 'gap = no power' });
    kinetic(ctx, t, T('power stops') - 0.02, sc.T.end - 0.02, 'POWER STOPS', W / 2, 330, 130, { hi: [6, 7, 8, 9, 10] }); },
};
RLKIT.scenes.dark = {
  sfx(sc, S) { S('powerdown', T('go dark') - 0.05); S('ding', T('doing its')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2), g = T('go dark'), f = t < g ? 1 : t < g + 0.07 ? 0.3 : t < g + 0.13 ? 0.8 : 0; return { id: 2, cam: mix3([[3.5, 2.4, 19], [0, 1.4, 0]], [[-1.0, 1.8, 24], [0, 1.4, 0]], k, 0.18), P: P(t, { on: f, dim: 0.6 * (1 - f) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('go dark') + 0.15, T("that's the") - 0.25, 'DARK', W / 2, 330, 180, { bar: false });
    kinetic(ctx, t, T('doing its') - 0.15, sc.T.end - 0.02, 'JOB DONE', W / 2, 330, 150, { col: GRN, barCol: GRN }); },
};
RLKIT.scenes.spare = {
  sfx(sc, S) { S('glass', T('a spare') - 0.02); },
  gl(sc, t) { const d = T('a spare'), k = E(t, sc.T.at, sc.T.end + 0.2), u = clamp(inv(d - 0.4, d, t)), b = t > d ? 0.35 * Math.abs(Math.sin((t - d) * 14)) * Math.exp(-9 * (t - d)) : 0;
    return { id: 0, cam: mix3([[-6.5, 8.0, 13.5], [-0.4, 0, 0.8]], [[-5.6, 6.4, 11.6], [-0.7, -0.1, 1.1]], k, 0.06), P: P(t, { open: 1, spare: t < d - 0.4 ? -1 : 4 * (1 - u * u) + b }) }; },
  ui(ctx, sc, t) { const q = project([-1.5, -0.4, 2.7]); ring(ctx, t, T('a spare') + 0.05, sc.T.end, q[0], q[1], 120, {});
    kinetic(ctx, t, T('a spare') - 0.02, sc.T.end - 0.02, 'SPARE FUSE', W / 2, 330, 140, { hi: [0, 1, 2, 3, 4] }); },
};
RLKIT.scenes.unplug = {
  sfx(sc, S) { S('plugin', T('unplug them') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2), u = E(t, T('unplug them') - 0.05, T('them first') + 0.35); return { id: 3, cam: mix3([[13, 5.0, 17], [0.4, 0.9, 0]], [[11, 6.0, 20], [1.8, 0.9, 0]], k, 0.08), P: P(t, { n: 0, inc: 3.8 * u }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('unplug them') - 0.05, sc.T.end - 0.02, 'UNPLUG FIRST', W / 2, 330, 128, { hi: [0, 1, 2, 3, 4, 5] }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('door', T('check the')); S('twinkle', DURATION - 1.9); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.1, DURATION - 0.05), e = T('check the'), o = E(t, e - 0.1, e + 0.4) * (1 - E(t, DURATION - 1.3, DURATION - 0.6)); return { id: 0, cam: mix3(WIDE, H0, k, 0.10), P: P(t, { open: o }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('check the') - 0.05, DURATION - 0.45, 'CHECK THE DOOR', W / 2, 330, 116, { hi: [10, 11, 12, 13] });
    title(ctx, t, T('check the') + 0.5, DURATION - 0.2, 'use the fuse type printed on the plug', W / 2, 440, 42, { weight: 700 }); },
};
