// Real kit: "Your Computer's Memory Is Leaking" (shorts/ram-leak). A macro-to-micro dive through one RAM stick.
// Five nested worlds, picked by uScene: 0 stick in a motherboard slot (1 unit = 1 cm), 1 chip package that opens on its die (2 mm),
// 2 the die as a city (25 um), 3 the field of capacitor towers + a human hair (0.7 um), 4 two cut-open towers as buckets (0.25 um).
// Charge is always cyan. RLKIT.ui draws a live field-of-view readout computed from the real camera.
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.24, grain: 0.014, sat: 1.06, fill: 7, backdrop: [0.26, 0.31, 0.4] };

// 3x5 dot-matrix font for the laser marking on the chips
const GLYPH = { D: '110101101101110', R: '110101110101101', A: '010101111101101', M: '101111111101101', 5: '111100110001110', 1: '010110010010111',
  6: '011100111101111', G: '011100101101011', B: '110101110101110', 2: '110001010100111', 4: '101101111001001', 8: '111101111101111', '-': '000000111000000', ' ': '000000000000000' };
const MARK = ['DDR5-16G ', 'DRAM-4826', '2648 1B D'];
const MARKI = MARK.flatMap((s) => [...s].map((c) => parseInt(GLYPH[c], 2)));

RLKIT.glsl = `
#define MAXT (uScene == 3 ? 900.0 : 60.0)
#define STEPS 200
// uP: 0 time, 1 main (lift / lid / level A), 2 level B / refill on, 3 refill phase, 4 drops on / global level, 5 hair on, 6 warn red, 7 cool, 8 falling balls, 9 dim
const int NLIGHT = 3;
const int MARKS[27] = int[27](${MARKI.join(',')});
const vec3 CY = vec3(0.10, 0.75, 1.25);
const vec3 GOLD = vec3(0.98, 0.70, 0.28);
#define CAMRAY (!SHADOWING && !AOING)   // cell-border step caps must not act as shadow or AO casters
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 tint = mix(mix(vec3(1.0), vec3(1.5, 0.25, 0.16), uP[6]), vec3(0.6, 0.85, 1.25), uP[7])*(1.0 - 0.85*uP[9]);
  dist = 24.0;
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.4, 3.2, 2.95)*tint; soft = 16.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.8, 2.05, 2.5)*mix(1.0, 0.6, uP[9]); soft = 14.0; }
  else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.75, 0.8, 0.9)*tint; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.032, 0.036, 0.044)*(0.6 + 0.4*n.y)*(1.0 - 0.75*uP[9]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.008, 0.01, 0.014) + vec3(0.022, 0.025, 0.032)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.4)*smoothstep(0.84, 0.91, dot(d, normalize(vec3(-0.35, 0.85, 0.35))));
    c += vec3(1.7, 1.85, 2.1)*smoothstep(0.05, 0.0, abs(d.y - 0.28))*smoothstep(0.1, 0.6, d.x);
    c += vec3(1.1)*smoothstep(0.05, 0.0, abs(d.y - 0.14))*smoothstep(-0.1, -0.6, d.x);
    c = mix(c, c*vec3(1.5, 0.3, 0.22), uP[6])*(1.0 - 0.75*uP[9]);
  }
  return c;
}

// ---------------------------------------------------------------- 0: the stick
float chipX(float ax){ return 1.35 + 1.4*clamp(floor((ax - 1.35)/1.4 + 0.5), 0.0, 3.0); }
vec2 mapStick(vec3 p){
  vec2 r = vec2(p.y, 1.0);
  // three slots
  vec3 s = p; s.z -= 1.7*clamp(floor(p.z/1.7 + 0.5), -2.0, 0.0);
  float sl = sdBox(s - vec3(0.0, 0.35, 0.0), vec3(6.95, 0.33, 0.28)) - 0.02;
  sl = max(sl, -sdBox(s - vec3(0.0, 0.55, 0.0), vec3(6.72, 0.5, 0.095)));
  float rib = abs(fract(s.x/0.5) - 0.5)*0.5;
  sl = max(sl, -sdBox(vec3(rib, s.y - 0.42, abs(s.z) - 0.31), vec3(0.09, 0.16, 0.035)));
  vec3 c = vec3(abs(s.x) - 7.12, s.y - 0.75, s.z);
  float clip = sdBox(c, vec3(0.14, 0.72, 0.2)) - 0.03;
  clip = max(clip, -sdBox(c - vec3(-0.12, 0.35, 0.0), vec3(0.14, 0.2, 0.08)));
  r = opU(r, vec2(sl, 2.0)); r = opU(r, vec2(clip, 3.0));
  // board parts in front: electrolytic cans and chokes, one per jittered cell
  if (p.z > 1.3){
    vec2 id = floor(vec2(p.x, p.z - 1.3)/1.5); float h = h2(ivec2(id));
    vec3 q = vec3(p.x - (id.x + 0.5)*1.5, p.y, p.z - 1.3 - (id.y + 0.5)*1.5);
    vec2 e = 0.75 - abs(q.xz);
    q.x -= 0.4*(h - 0.5);
    float d = h < 0.45 ? sdRCyl(q - vec3(0.0, 0.42, 0.0), 0.32, 0.42, 0.05) : h > 0.8 ? sdBox(q - vec3(0.0, 0.05, 0.0), vec3(0.16, 0.05, 0.09)) - 0.01
      : sdBox(q - vec3(0.0, 0.16, 0.0), vec3(0.34, 0.14, 0.34)) - 0.03;
    r = opU(r, vec2(d, h < 0.45 ? 4.0 : 5.0));
    if (CAMRAY) r.x = min(r.x, max(min(e.x, e.y), 0.0) + 0.08);
  } else if (p.y < 1.0 && CAMRAY) r.x = min(r.x, 1.3 - p.z + 0.08);
  // finned heatsink far behind
  vec3 hs = p - vec3(0.0, 1.8, -8.0);
  float hb = sdBox(hs, vec3(9.0, 1.8, 1.2));
  if (hb < 0.4) hb = max(hb, -sdBox(vec3(abs(fract(p.x/0.6) - 0.5)*0.6, hs.y - 0.3, hs.z - 0.8), vec3(0.17, 1.7, 1.0)));
  r = opU(r, vec2(hb, 6.0));
  // the stick
  vec3 q = p - vec3(0.0, 0.1 + uP[1], 0.0);
  float bd = sdBox(q - vec3(0.0, 1.55, 0.0), vec3(6.65, 1.55, 0.2));
  if (bd > 0.3) return opU(r, vec2(bd, 10.0));
  float pcb = sdBox(q - vec3(0.0, 1.55, 0.0), vec3(6.64, 1.54, 0.05)) - 0.008;
  pcb = max(pcb, -sdBox(q - vec3(0.35, 0.0, 0.0), vec3(0.09, 0.42, 0.2)));
  pcb = max(pcb, 0.16 - length(vec2(abs(q.x) - 6.65, q.y - 1.5)));
  r = opU(r, vec2(pcb, 10.0));
  float ax = abs(q.x), cx = chipX(ax), az = abs(q.z);
  vec3 k = vec3(ax - cx, q.y - 1.78, az - 0.135);
  float ch = sdBox(k, vec3(0.49, 0.55, 0.045)) - 0.012;
  ch = max(ch, 0.045 - length(vec3(k.x + 0.38, k.y - 0.44, (k.z - 0.072)*1.6)));   // pin-1 dimple
  r = opU(r, vec2(ch, 11.0));
  // solder balls peeking out under each chip
  vec3 b = vec3(abs(fract(k.x/0.11) - 0.5)*0.11, abs(fract(k.y/0.11) - 0.5)*0.11, az - 0.07);
  r = opU(r, vec2(max(length(b) - 0.034, max(abs(k.x) - 0.46, abs(k.y) - 0.52)), 13.0));
  r = opU(r, vec2(sdBox(vec3(q.x, q.y - 1.95, az - 0.11), vec3(0.3, 0.3, 0.045)) - 0.008, 12.0));
  // rows of resistors and capacitors
  float ry = q.y < 1.6 ? 0.92 : 2.72, ci = floor(q.x/0.23), hh = h2(ivec2(int(ci), int(ry*7.0)));
  if (hh > 0.22){
    vec3 m = vec3(q.x - (ci + 0.5)*0.23, q.y - ry, az - 0.085);
    float body = sdBox(m, vec3(0.042, 0.05, 0.028)) - 0.006, tips = sdBox(vec3(m.x, abs(m.y) - 0.062, m.z), vec3(0.045, 0.018, 0.031)) - 0.006;
    r = opU(r, vec2(body, 14.0)); r = opU(r, vec2(tips, 13.0));
  }
  // charge seeping out from under the chips
  if (uP[4] > 0.01 && q.z > 0.0){
    for (int i = 0; i < 3; i++){
      float fi = float(i), hd = h3(ivec3(int(cx*10.0), i, q.x > 0.0 ? 1 : 0)), ph = fract(uP[0]*(0.45 + 0.25*hd) + hd*3.1);
      vec3 d = vec3(k.x - (fi - 1.0)*0.3 - 0.1*(hd - 0.5), q.y - 1.24 + 1.15*ph*ph, q.z - 0.1);
      d.y *= d.y > 0.0 ? 0.42 : 1.0;
      r = opU(r, vec2((length(d) - 0.062*uP[4]*smoothstep(0.0, 0.12, ph)*smoothstep(1.0, 0.85, ph))*0.6, 15.0));
    }
  }
  return r;
}

// ---------------------------------------------------------------- 1: the chip package
vec3 lidQ(vec3 p){ vec3 q = p - vec3(0.0, 0.2 + 3.6*uP[1], -2.2*uP[1]*uP[1]); q.yz = rot(-0.75*uP[1])*q.yz; return q; }
vec2 mapChip(vec3 p){
  vec2 r = vec2(p.y + 0.46, 10.0);
  // neighbours on the board
  vec3 nb = p; nb.x = abs(p.x) - 7.0;
  r = opU(r, vec2(sdBox(nb - vec3(0.0, 0.02, 0.0), vec3(2.45, 0.32, 2.75)) - 0.04, 20.0));
  vec3 sm = vec3(abs(p.x) - 3.45, p.y + 0.3, p.z - (floor(p.z/0.8) + 0.5)*0.8);
  r = opU(r, vec2(sdBox(sm, vec3(0.2, 0.13, 0.15)) - 0.02, 14.0));
  r = opU(r, vec2(sdBox(vec3(abs(sm.x) - 0.24, sm.yz), vec3(0.06, 0.145, 0.165)) - 0.02, 13.0));
  r = opU(r, vec2(sdBox(p - vec3(0.0, -0.14, 0.0), vec3(2.45, 0.12, 2.75)) - 0.03, 21.0));
  vec3 bb = vec3(abs(fract(p.x/0.42) - 0.5)*0.42, p.y + 0.37, abs(fract(p.z/0.42) - 0.5)*0.42);
  r = opU(r, vec2(max(length(bb) - 0.11, max(abs(p.x) - 2.4, abs(p.z) - 2.7)), 13.0));
  r = opU(r, vec2(sdBox(p - vec3(0.0, 0.08, 0.0), vec3(1.8, 0.07, 2.1)) - 0.008, 22.0));
  // bond wires
  float wz = abs(fract(p.z/0.17) - 0.5)*0.17;
  float w = length(vec2(length(vec2(abs(p.x) - 1.99, p.y - 0.03)) - 0.26, wz)) - 0.017;
  r = opU(r, vec2(max(w, max(abs(p.z) - 1.95, -p.y))*0.8, 23.0));
  // lid: lifts and tips back
  vec3 q = lidQ(p);
  float lid = sdBox(q, vec3(2.45, 0.2, 2.75)) - 0.03;
  lid = max(lid, -sdBox(q + vec3(0.0, 0.2, 0.0), vec3(2.3, 0.28, 2.5)));
  lid = max(lid, 0.2 - length(vec3(q.x + 2.0, (q.y - 0.3)*1.5, q.z - 2.3)));
  return opU(r, vec2(lid, 20.0));
}

// ---------------------------------------------------------------- 2: the die as a city
vec2 mapCity(vec3 p){
  if (p.y > 1.45) return vec2(p.y - 1.3, 31.0);
  vec2 r = vec2(p.y, 30.0);
  vec2 c = floor(p.xz), s = sign(fract(p.xz) - 0.5);
  for (int j = 0; j < 4; j++){
    vec2 id = c + s*vec2(float(j & 1), float(j >> 1));
    float h = h2(ivec2(id)), ht = 0.18 + 0.5*h*h + 0.35*h2(ivec2(floor(id/4.0)) + ivec2(91));
    vec2 m = id - 4.0*floor(id/4.0), sh = vec2(0.5) + 0.07*(vec2(equal(m, vec2(0.0))) - vec2(equal(m, vec2(3.0))));   // avenues every 4 blocks
    vec3 q = vec3(p.x - id.x - sh.x, p.y - 0.5*ht, p.z - id.y - sh.y);
    float d = sdBox(q, vec3(0.4, 0.5*ht, 0.4)) - 0.012;
    if (d < 0.1){
      float st = abs(fract((h > 0.5 ? q.x : q.z)/0.1) - 0.5)*0.1;                     // roof ribs
      d = max(d, -max(st - 0.018, 0.5*ht - 0.02 - q.y));
      float wl = abs(fract(p.y/0.12) - 0.5)*0.12; d += 0.008*smoothstep(0.012, 0.004, wl)*step(q.y, 0.5*ht - 0.04);   // storey lines
    }
    d = min(d, sdBox(q - vec3(0.12*(h - 0.5), 0.5*ht + 0.04, 0.1), vec3(0.14 + 0.1*h, 0.05, 0.16)) - 0.006);
    r = opU(r, vec2(d*0.85, 31.0));
  }
  return r;
}

// ---------------------------------------------------------------- 3: the tower field
#define PX 0.46
#define PZ 0.7967
#define TH 2.4
vec4 twr(vec2 p){   // nearest tower of the hex lattice: local xz, cell id
  vec2 pz = vec2(PX, PZ), a = floor(p/pz + 0.5), b = floor(p/pz) + 0.5;
  vec2 da = p - a*pz, db = p - b*pz;
  return dot(da, da) < dot(db, db) ? vec4(da, a) : vec4(db, b);
}
float bitOf(vec2 id){ return step(0.42, h2(ivec2(floor(id*2.0 + 0.1)))); }
float lvl(vec2 id, out float fl){
  fl = 0.0; float L = uP[4];
  if (uP[2] > 0.01){ float ph = fract(uP[3] + id.y*PZ*0.07); L = mix(L, 1.0 - 0.72*ph, uP[2]); fl = exp(-ph*16.0)*uP[2]; }
  return L;
}
vec3 hairQ(vec3 p){ vec3 q = p - vec3(0.0, 60.4, -95.0); q.xz = rot(0.5)*q.xz; return q; }
float cutic(vec3 q, float a){ return q.x/13.0 + 0.4*sin(a*3.0) + 0.25*sin(a*7.0 + 1.0) + 0.12*sin(a*19.0 + q.x*0.05) + 0.06*sin(a*47.0); }
vec2 mapTowers(vec3 p){
  vec2 r;
  if (length(p - uRo) > 48.0) r = vec2(p.y - TH + 0.05, 44.0);
  else if (p.y > TH + 0.15) r = vec2(p.y - TH, 41.0);
  else {
    r = vec2(p.y, 40.0);
    vec4 c = twr(p.xz); float l = length(c.xy);
    float d = max(l - 0.135, p.y - TH);
    d = max(d, -max(l - 0.095, TH - 0.22 - p.y));                      // open cup
    d = min(d, max(l - 0.165, abs(p.y - 1.55) - 0.035));               // support collar
    d = min(d, max(l - 0.175, p.y - 0.14));                            // contact foot
    r = opU(r, vec2(d*0.85, 41.0));
    float bz = abs(p.z - PZ*0.5*floor(p.z/(PZ*0.5) + 0.5));
    r = opU(r, vec2(max(bz, abs(p.y - 1.55)) - 0.018, 42.0));          // lattice bars
  }
  if (uP[5] > 0.01){
    vec3 q = hairQ(p); float l = length(q.yz), d = l - 59.5;
    if (d < 4.0){ float a = atan(q.y, q.z); d = (l - 57.0 - 0.8*fract(cutic(q, a)) - 0.12*sin(a*40.0))*0.55; }
    r = opU(r, vec2(d, 43.0));
  }
  return r;
}

// ---------------------------------------------------------------- 4: two towers as buckets (floor 1, rim 7)
#define BX 1.4
#define BC 0.37
float balls(vec3 q, float L){   // packed glowing marbles inside one bucket
  float iy = floor(q.y/BC), off = (iy - 2.0*floor(iy*0.5))*0.5*BC;
  vec2 ix = floor((q.xz + off)/BC);
  vec3 c0 = vec3((ix.x + 0.5)*BC - off, (iy + 0.5)*BC, (ix.y + 0.5)*BC - off), ctr = c0;
  float h = h3(ivec3(ix, iy));
  ctr += 0.02*vec3(sin(uP[0]*3.0 + h*40.0), cos(uP[0]*2.6 + h*70.0), sin(uP[0]*2.3 + h*90.0));
  float ok = step(length(c0.xz), 0.7)*step(1.1, c0.y)*smoothstep(0.0, 0.3, 1.0 + 5.7*L - c0.y);
  vec3 e = 0.5*BC - abs(q - c0);
  float wall = max(min(e.x, min(e.y, e.z)), 0.0) + 0.03;
  float bl = ok < 0.02 ? 0.4 : length(q - ctr) - 0.16*ok;
  return CAMRAY ? min(bl, wall) : bl;
}
vec2 mapBucket(vec3 p){
  vec2 r = vec2(p.y, 50.0);
  // rows of blurred towers behind
  if (p.z < -1.8){
    float zw = 1.8 - abs(p.z - 3.6*clamp(floor(p.z/3.6 + 0.5), -4.0, -1.0));
    vec3 b = p; float rz = clamp(floor(p.z/3.6 + 0.5), -4.0, -1.0); b.z -= rz*3.6; b.x += (rz - 2.0*floor(rz*0.5))*BX; b.x -= 2.8*floor(b.x/2.8 + 0.5) ;
    r = opU(r, vec2(min(sdRCyl(b - vec3(0.0, 4.0, 0.0), 0.98, 3.0, 0.06), sdCyl(b - vec3(0.0, 0.5, 0.0), 0.34, 0.5)), 53.0));
    if (CAMRAY) r.x = min(r.x, max(zw, 0.0) + 0.5);
  } else if (CAMRAY) r.x = min(r.x, p.z + 2.3);
  float sd = p.x < 0.0 ? -1.0 : 1.0, L = p.x < 0.0 ? uP[1] : uP[2];
  vec3 q = p - vec3(sd*BX, 0.0, 0.0); float l = length(q.xz);
  // double-wall cup, front sliced off
  float cup = max(l - 1.0, max(0.98 - q.y, q.y - 7.0));
  cup = max(cup, -max(l - 0.83, 1.14 - q.y));
  cup = max(cup, q.z - 0.22 - 0.35*smoothstep(1.5, 1.0, q.y));
  cup = min(cup, max(max(abs(l - 1.03) - 0.05, abs(abs(q.y - 4.2) - 1.5) - 0.07), q.z - 0.2));   // collars
  r = opU(r, vec2(cup*0.85, 51.0));
  // neck, gate and contact = the transistor switch under it
  r = opU(r, vec2(sdCyl(q - vec3(0.0, 0.55, 0.0), 0.3, 0.46), 54.0));
  r = opU(r, vec2(sdBox(q - vec3(0.0, 0.42, 0.0), vec3(1.25, 0.12, 0.42)) - 0.03, 55.0));
  if (L > 0.01){
    float cyl = max(l - 0.9, max(1.0 - q.y, q.y - 7.0));
    r = opU(r, vec2(cyl > 0.05 ? cyl : balls(q, L), 52.0));
  }
  // falling marbles (filling the left one)
  if (uP[8] > 0.01 && p.x < 0.0) for (int i = 0; i < 5; i++){
    float fi = float(i), ph = fract(uP[0]*1.7 + fi*0.2);
    r = opU(r, vec2(length(q - vec3(0.35*sin(fi*2.4), mix(10.5, 1.0 + 5.7*L, ph*ph), 0.35*cos(fi*2.4))) - 0.155*uP[8], 52.0));
  }
  // leak: drops squeeze out under the cup and fall to the floor
  if (uP[4] > 0.01 && q.y < 2.0){
    for (int i = 0; i < 4; i++){
      float fi = float(i), ph = fract(uP[0]*(0.95 + 0.13*fi) + fi*0.37), g = max(ph - 0.3, 0.0)/0.7;
      vec3 d = q - vec3(-0.66 + 0.44*fi, 0.97 - 0.95*g*g, 0.62 + 0.05*sin(fi*5.0)); d.y *= d.y > 0.0 ? 0.6 : 1.0;
      r = opU(r, vec2((length(d) - 0.12*uP[4]*step(0.02, L)*smoothstep(0.0, 0.3, ph))*0.7, 52.0));
    }
  }
  return r;
}

vec2 map(vec3 p){
  if (uScene == 0) return mapStick(p);
  if (uScene == 1) return mapChip(p);
  if (uScene == 2) return mapCity(p);
  if (uScene == 3) return mapTowers(p);
  return mapBucket(p);
}

float mark(vec2 uv){   // three lines of laser-etched dots, uv in 0..1 over the text block (y up)
  if (uv.x < 0.0 || uv.x >= 1.0 || uv.y < 0.0 || uv.y >= 1.0) return 0.0;
  vec2 g = uv*vec2(36.0, 21.0); ivec2 c = ivec2(floor(g));
  int line = 2 - c.y/7, ch = c.x/4, cx = c.x - ch*4, cy = c.y - (c.y/7)*7 - 1;
  if (cx > 2 || cy < 0 || cy > 4) return 0.0;
  float on = float((MARKS[line*9 + ch] >> (cy*3 + 2 - cx)) & 1);
  return on*smoothstep(0.66, 0.46, length(fract(g) - 0.5));
}
vec3 pcbCol(vec2 u, out float rough, out float gold){   // solder mask over routed copper
  float n = fbm3(vec3(u*3.0, 1.0), 3); float h = h2(ivec2(floor(u*2.2)));
  float w = h > 0.5 ? u.x + 0.35*smoothstep(0.35, 0.65, fract(u.y*2.2)) : u.y + 0.35*smoothstep(0.35, 0.65, fract(u.x*2.2));
  float tr = smoothstep(0.24, 0.16, abs(fract(w*11.0) - 0.5))*step(0.25, h);
  vec2 vf = fract(u*4.4) - 0.5; float vh = h2(ivec2(floor(u*4.4)) + ivec2(37)); float vr = length(vf - 0.5*(vec2(vh, fract(vh*17.0)) - 0.5));
  gold = smoothstep(0.1, 0.085, vr)*smoothstep(0.045, 0.06, vr)*step(0.6, vh);
  rough = 0.34 + 0.2*n - 0.06*tr;
  return mix(vec3(0.018, 0.085, 0.075), vec3(0.05, 0.19, 0.155), tr)*(0.8 + 0.5*n);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); float ro = 0.4, g = 0.0, fr = pow(1.0 - max(dot(n, -rd), 0.0), 2.0);
  if (id < 1.5){ m.alb = pcbCol(p.xz*0.7, ro, g)*1.5; m.alb = mix(m.alb, GOLD, g); m.metal = 0.6*g; m.rough = ro; }
  else if (id < 2.5){ m.alb = vec3(0.13, 0.145, 0.175)*(0.8 + 0.5*fbm3(p*14.0, 3)); m.rough = 0.42; }
  else if (id < 3.5){ m.alb = vec3(0.55, 0.57, 0.6)*(0.85 + 0.25*fbm3(p*9.0, 3)); m.rough = 0.38; }
  else if (id < 4.5){ float t = step(0.8, p.y); m.alb = mix(vec3(0.05, 0.055, 0.07), vec3(0.62, 0.64, 0.67), t); m.metal = 0.4*t; m.rough = 0.3; }
  else if (id < 5.5){ m.alb = vec3(0.1, 0.105, 0.115)*(0.8 + 0.4*fbm3(p*12.0, 3)); m.rough = 0.45; }
  else if (id < 6.5){ m.alb = vec3(0.22, 0.24, 0.28); m.metal = 0.3; m.rough = 0.35; }
  else if (id < 10.5){
    float y = p.y - 0.1 - uP[1];
    m.alb = pcbCol(uScene == 0 ? vec2(p.x, y)*1.6 : p.xz*0.55, ro, g); m.rough = ro;
    if (uScene == 0){   // gold fingers
      float f = smoothstep(0.036, 0.03, abs(fract(p.x/0.1) - 0.5)*0.1)*step(y, 0.4)*step(0.03, y)*step(0.5, abs(n.z));
      g = max(g, f); m.rough = mix(ro, 0.2 + 0.16*fbm3(vec3(p.x*30.0, y*3.0, 2.0), 3), g);
    }
    m.alb = mix(m.alb, GOLD, g); m.metal = 0.65*g;
  }
  else if (id < 12.5 || (id > 19.5 && id < 20.5)){   // moulded epoxy: fine filler speckle, laser marking
    vec3 q = p; float mk = 0.0;
    if (uScene == 0){
      q.y -= 0.1 + uP[1];
      if (id < 11.5 && n.z > 0.5) mk = mark(vec2(q.x - sign(q.x)*chipX(abs(q.x)) + 0.36, q.y - 1.56)/vec2(0.74, 0.42));
      if (uP[4] > 0.0) m.emit += CY*0.9*uP[4]*smoothstep(1.3, 1.22, q.y);
      q *= 5.0;
    } else if (abs(p.x) < 3.0){ q = lidQ(p); if (q.y > 0.2) mk = mark(vec2(q.x + 1.75, 1.0 - q.z)/vec2(3.6, 2.0)); }
    float sp = h3(ivec3(floor(q*38.0))), nn = fbm3(q*3.0, 3);
    m.alb = (uScene == 0 ? vec3(0.085, 0.09, 0.102) : vec3(0.05, 0.053, 0.06))*(0.75 + 0.5*nn) + 0.035*step(0.93, sp); m.rough = 0.42 + 0.22*nn;
    m.alb = mix(m.alb, vec3(0.62, 0.64, 0.66), mk*0.85);
  }
  else if (id < 13.5){ m.alb = vec3(0.75, 0.76, 0.78); m.metal = 0.5; m.rough = 0.25; }
  else if (id < 14.5){ m.alb = vec3(0.42, 0.29, 0.18)*(0.8 + 0.4*fbm3(p*20.0, 2)); m.rough = 0.35; }
  else if (id < 15.5){ m.alb = CY*0.5; m.rough = 0.1; m.emit = CY*(1.5 + 2.2*fr); }
  else if (id < 21.5){
    g = step(1.98, abs(p.x))*step(abs(p.x), 2.36)*smoothstep(0.062, 0.05, abs(fract(p.z/0.17) - 0.5)*0.17)*step(abs(p.z), 1.95);
    m.alb = mix(vec3(0.10, 0.20, 0.13)*(0.8 + 0.4*fbm3(p*6.0, 3)), GOLD, g); m.metal = 0.6*g; m.rough = 0.3;
  }
  else if (id < 22.5){   // the die: banks, sense strips, thin-film colour
    vec2 u = vec2(p.x/1.8, p.z/2.1)*0.5 + 0.5, b = u*vec2(4.0, 8.0), f = fract(b), bi = floor(b);
    float edge = smoothstep(0.0, 0.02, min(min(f.x, 1.0 - f.x)*0.9, min(f.y, 1.0 - f.y)*0.5)), mid = smoothstep(0.022, 0.028, abs(u.y - 0.5));
    vec2 sb = fract(f*vec2(8.0, 4.0)); float sub = smoothstep(0.03, 0.09, min(sb.x, sb.y));
    float ph = 2.2*dot(n, -rd) + 0.25*h2(ivec2(bi)) + 0.5*u.x + 0.35*u.y;
    vec3 film = 0.5 + 0.5*cos(TAU*(ph + vec3(0.0, 0.33, 0.62)));
    m.alb = mix(vec3(0.5, 0.42, 0.28), mix(vec3(0.28, 0.32, 0.42), film, 0.55)*(0.65 + 0.35*sub), edge*mid);
    m.alb = mix(m.alb, GOLD, (1.0 - mid)*step(0.4, fract(u.x*40.0))); m.metal = 0.55; m.rough = 0.2 + 0.12*fbm3(p*20.0, 2);
  }
  else if (id < 23.5){ m.alb = GOLD; m.metal = 0.6; m.rough = 0.2; }
  else if (id < 30.5){   // streets with data pulses
    vec2 e = abs(fract(p.xz + 0.5) - 0.5), rr = floor(p.xz + 0.5);
    m.alb = vec3(0.06, 0.07, 0.09)*(0.7 + 0.6*fbm3(p*8.0, 3)); m.rough = 0.3;
    float hx = h1(rr.x*7.0 + 3.0), hz = h1(rr.y*5.0 + 91.0);
    float px = smoothstep(0.03, 0.012, e.x)*pow(fract(p.z*0.16 + (hx > 0.5 ? 1.0 : -1.0)*uP[0]*(0.5 + hx) + hx*9.0), 6.0);
    float pz = smoothstep(0.03, 0.012, e.y)*pow(fract(p.x*0.16 + (hz > 0.5 ? 1.0 : -1.0)*uP[0]*(0.5 + hz) + hz*9.0), 6.0);
    m.emit = CY*4.0*px + vec3(3.9, 2.2, 0.6)*pz + CY*0.12*smoothstep(0.1, 0.0, min(e.x, e.y));
  }
  else if (id < 31.5){
    vec2 c = floor(p.xz); float h = h2(ivec2(c)), hb = h2(ivec2(floor(c/4.0)) + ivec2(91));
    vec3 film = 0.5 + 0.5*cos(TAU*(0.9*dot(n, -rd) + 0.5*hb + 0.12*h + vec3(0.0, 0.3, 0.6)));
    float br = fbm3(p*vec3(9.0, 30.0, 9.0), 3);
    m.alb = mix(mix(vec3(0.5, 0.52, 0.57), vec3(0.72, 0.46, 0.25), step(0.62, h)), film, 0.28)*(0.65 + 0.6*br); m.metal = 0.45; m.rough = 0.2 + 0.2*br;
    vec2 wu = vec2((abs(n.x) > 0.5 ? p.z : p.x)*14.0, p.y/0.12), wf = fract(wu);
    m.emit = CY*0.9*step(0.80, h2(ivec2(floor(wu)) + ivec2(c)*57))*step(abs(n.y), 0.5)*step(0.2, wf.x)*step(0.3, wf.y)*step(wf.y, 0.8);
  }
  else if (id < 40.5){
    float s = smoothstep(0.12, 0.08, abs(fract(p.x/PX) - 0.5)), fl, L = lvl(vec2(0.0, floor(p.z/PZ)), fl);
    m.alb = mix(vec3(0.07, 0.08, 0.11), GOLD*0.6, s); m.metal = 0.4*s; m.rough = 0.3; m.emit = CY*(0.25*s*L + 1.5*fl);
  }
  else if (id < 41.5){
    vec4 c = twr(p.xz); float fl, b = bitOf(c.zw), L = lvl(c.zw, fl), y = p.y/TH, h = h2(ivec2(floor(c.zw*2.0)) + ivec2(5));
    float br = fbm3(vec3(atan(c.y, c.x)*2.0, p.y*16.0, h*50.0), 3);
    m.alb = mix(vec3(0.52, 0.40, 0.30), vec3(0.44, 0.47, 0.55), h)*(0.65 + 0.6*br); m.metal = 0.4; m.rough = 0.24 + 0.2*br;
    float in1 = b*smoothstep(0.02, -0.02, y - L*0.97)*step(0.06, y)*step(0.01, L);   // charge shows through the wall
    m.emit = CY*in1*(0.35 + 0.35*fr + 0.8*exp(-30.0*abs(y - L*0.97))) + vec3(0.9, 1.6, 2.1)*fl*b;
    if (length(c.xy) < 0.1 && n.y > 0.5) m.emit = CY*b*2.5*L*L + vec3(2.0, 3.0, 3.6)*fl*b;
  }
  else if (id < 42.5){ m.alb = vec3(0.35, 0.38, 0.44); m.rough = 0.4; }
  else if (id < 43.5){   // hair: overlapping cuticle scales
    vec3 q = hairQ(p); float a = atan(q.y, q.z), e = fract(cutic(q, a));
    float nn = fbm3(vec3(q.x*0.06, a*9.0, 3.0), 4), st = fbm3(vec3(q.x*0.02, a*60.0, 8.0), 3);
    m.alb = mix(vec3(0.12, 0.065, 0.04), vec3(0.25, 0.14, 0.08), nn)*(0.85 + 0.25*e)*(0.75 + 0.5*st); m.rough = 0.3 + 0.15*nn;
  }
  else if (id < 44.5){   // far towers: averaged
    vec4 c = twr(p.xz); float b = bitOf(c.zw), k = smoothstep(200.0, 50.0, length(p - uRo)), d1 = smoothstep(0.17, 0.1, length(c.xy)), big = fbm3(vec3(p.xz*0.12, 0.0), 3);
    m.alb = mix(vec3(0.13, 0.14, 0.17), vec3(0.2, 0.2, 0.22)*(0.4 + 1.6*d1), k)*(0.7 + 0.6*big); m.rough = 0.5; m.emit = CY*uP[4]*mix(0.16, 1.6*b*d1, k)*(0.6 + 0.8*big);
  }
  else if (id < 50.5){
    float s = smoothstep(0.1, 0.06, abs(fract(p.z*0.8) - 0.5)), nn = fbm3(p*3.0, 4);
    m.alb = mix(vec3(0.10, 0.115, 0.15)*(0.6 + 0.8*nn), GOLD*0.7, s*0.8); m.metal = 0.45*s; m.rough = 0.22 + 0.2*nn;
    m.emit = CY*0.3*uP[4]*exp(-2.0*length(vec2(abs(p.x) - BX, p.z - 0.7)));
  }
  else if (id < 51.5){
    float sd = p.x < 0.0 ? -1.0 : 1.0, L = p.x < 0.0 ? uP[1] : uP[2]; vec2 q = vec2(p.x - sd*BX, p.z); float l = length(q);
    float br = fbm3(vec3(q*5.0, p.y*9.0), 4);
    m.alb = vec3(0.58, 0.46, 0.36)*(0.65 + 0.6*br); m.metal = 0.45; m.rough = 0.24 + 0.18*br;
    if (n.z > 0.9 && p.z > 0.15){ m.alb = abs(l - 0.915) < 0.022 ? vec3(0.95, 0.78, 0.35) : vec3(0.36, 0.4, 0.48); m.metal = 0.3; m.rough = 0.32; }   // electrode / insulator / electrode
    float tp = 1.0 + 5.7*L; if (l < 0.86) m.emit = CY*0.32*smoothstep(tp + 0.9, tp - 0.3, p.y)*step(0.01, L);
  }
  else if (id < 52.5){ m.alb = CY*0.45; m.rough = 0.12; m.emit = CY*(0.28 + 1.5*fr); }
  else if (id < 53.5){
    float h = h2(ivec2(floor(vec2(p.x/2.8, p.z/3.6)))); m.alb = vec3(0.4, 0.34, 0.3)*(0.7 + 0.5*fbm3(p*3.0, 3)); m.metal = 0.35; m.rough = 0.32;
    m.emit = CY*0.16*smoothstep(0.6, -0.6, p.y - 1.5 - 5.0*h)*step(1.0, p.y);
  }
  else if (id < 54.5){ m.alb = vec3(0.5, 0.53, 0.58); m.metal = 0.4; m.rough = 0.3; }
  else { m.alb = GOLD*(0.8 + 0.3*fbm3(p*vec3(3.0, 20.0, 3.0), 3)); m.metal = 0.55; m.rough = 0.25; }
  return m;
}
`;

const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', CYA = '#5fe0ff';
const UNIT = [1, 0.2, 25e-4, 0.7e-4, 0.25e-4];   // cm per world unit in each world
function cam(pos, tgt, fov = 32, aper = 0.0, roll = 0) {
  return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) };
}
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// dolly that shrinks the distance by a constant ratio per second, so a dive feels like one continuous fall
function dive(tgt, dir, d0, d1, k, fov, aper, roll) {
  return cam(v3.add(tgt, v3.mul(v3.norm(dir), d0 * Math.pow(d1 / d0, k))), tgt, fov, aper, roll);
}
const P = (t, o = {}) => [t, o.a ?? 0, o.b ?? 0, o.ph ?? 0, o.on ?? 0, o.hair ?? 0, o.warn ?? 0, o.cool ?? 0, o.fall ?? 0, o.dim ?? 0];

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 520); g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 520);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// live field of view: frame width at the subject, from the camera itself
const WORLD = { hook: 0, leak: 0, dive: 0, shell: 1, city: 2, towers: 3, hair: 3, bucket: 4, drip: 4, refill: 3, power: 3, unsaved: 0, end: 0 };
function fovText(cm) {
  const f = (v) => (v >= 100 ? Math.round(v / 10) * 10 : v >= 10 ? Math.round(v) : v.toFixed(1));
  return cm >= 1 ? `${f(cm)} cm` : cm >= 0.1 ? `${f(cm * 10)} mm` : cm >= 1e-4 ? `${f(cm * 1e4)} µm` : `${f(cm * 1e7)} nm`;
}
RLKIT.ui = (ctx, t) => {
  const t0 = T("Let's zoom") - 0.1, t1 = T("That's why") - 0.1, a = fade(t, t0, t1, 0.25); if (a <= 0 || !RL.cam) return;
  const sc = sceneAt(RL.scenes, t), c = RL.cam, w = 2 * c.focus * Math.tan((c.fov * Math.PI) / 360) * (W / H) * UNIT[WORLD[sc.type]];
  ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 168, 470, 84, 0.9, { r: 42 });
  shadowText(ctx, 'VIEW', W / 2 - 190, 166, 30, 'rgba(255,255,255,0.75)', { weight: 700, ls: '4px', align: 'left' });
  shadowText(ctx, fovText(w), W / 2 + 195, 166, 48, CYA, { weight: 900, align: 'right' });
  const k = clamp(inv(Math.log(12), Math.log(1e-4), Math.log(w)));   // log depth bar: 12 cm .. 1 um
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(W / 2 - 190, 196, 380, 4); ctx.fillStyle = CYA; ctx.fillRect(W / 2 - 190, 196, 380 * k, 4);
  ctx.restore();
};

const H0 = cam([7.3, 3.6, 5.2], [3.1, 2.65, 0.0], 32, 0.035);
const LIFT = 1.05;
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05); S('click', 1.15); S('blip', T('fortune')); },
  gl(sc, t) {
    const k = E(t, 0, sc.T.end + 0.3), drop = Math.pow(clamp(inv(0.55, 1.2, t)), 2.2);
    return { id: 0, cam: cam(lerp3(H0.pos, [5.8, 2.7, 4.6], k), lerp3(H0.tgt, [2.4, 1.95, 0], k), 32, 0.035), P: P(t, { a: LIFT * (1 - drop) }) };
  },
  ui(ctx, sc, t) { counter(ctx, t, 0.15, sc.T.end, 90, 439, W / 2, 290, 170, (v) => '$' + Math.round(v), { dur: 1.3, col: YEL, label: '32 GB kit · Dec 2026', labelCol: '#fff' }); },
};
RLKIT.scenes.leak = {
  sfx(sc, S) { S('drip', sc.T.at + 0.25); },
  gl(sc, t) {
    const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2);
    return { id: 0, cam: cam(lerp3([0.9, 1.3, 6.2], [1.7, 1.1, 5.0], k), [2.1, 1.75, 0.1], 32, 0.02, 0.04), P: P(t + 3, { on: 1, warn: 0.85 }) };
  },
  ui(ctx, sc, t) { const a = fade(t, T('leaking') - 0.05, sc.T.end, 0.12); if (a > 0) { ctx.save(); ctx.translate(W / 2, 330); ctx.rotate(-0.06); card(ctx, 0, 0, 690, 205, a, { fill: 'rgba(10,6,8,0.86)', r: 14 }); ctx.restore(); }
    stamp(ctx, t, T('leaking') - 0.05, sc.T.end, 'LEAKING', W / 2, 330, { size: 120, col: RED }); },
};
RLKIT.scenes.dive = {
  sfx(sc, S) { S('dive', sc.T.at + 0.1); },
  gl(sc, t) { const k = Math.pow(clamp(inv(sc.T.at, sc.T.end, t)), 1.6); return { id: 0, cam: dive([2.75, 1.88, 0.15], [0.35 - 0.2 * k, 0.28 - 0.1 * k, 1], 24, 2.6, k, 32, 0.01), P: P(t) }; },
};
RLKIT.scenes.shell = {
  sfx(sc, S) { S('whoosh', T('black shell') - 0.1, { gain: -4 }); S('ding', T('silicon')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end), lid = E(t, T('black shell') - 0.1, T('a thin') + 0.35);
    return { id: 1, cam: dive([0, 0.15 + 0.5 * lid * (1 - k), 0], [0.55 - 0.5 * k, 1.0, 1.15 - 0.35 * k], 21, 9, k, 32, 0.04), P: P(t, { a: lid }) };
  },
  ui(ctx, sc, t) { pin3(ctx, t, T('a thin') + 0.1, sc.T.end - 0.1, [0.7, 0.16, 0.4], 'silicon', { dx: -170, dy: -330, size: 52 }); },
};
RLKIT.scenes.city = {
  sfx(sc, S) { S('dive', sc.T.at, { gain: -4 }); S('blip', T('a city')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end + 0.1);   // aerial view swoops down into an avenue
    return { id: 2, cam: cam(lerp3([4.0, 13.0, 12.0], [4.02, 1.05, 4.6], k), lerp3([4.0, 0, 0.5], [4.0, 0.55, -1.5], k), 38, 0.012, 0.12 * (1 - k)), P: P(t, { cool: 0.15 }) };
  },
};
RLKIT.scenes.towers = {
  sfx(sc, S) { S('dive', sc.T.at, { gain: -3 }); S('stamp', T('billions'), { gain: -5 }); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end + 0.1);
    return { id: 3, cam: cam(lerp3([0.2, 12.0, 9.0], [0.9, 3.5, 1.6], k), lerp3([0, 2, 0.5], [0.1, 1.9, -1.8], k), 34, 0.02, 0.1 * (1 - k)), P: P(t, { on: 0.92 }) };
  },
  ui(ctx, sc, t) { kinetic(ctx, t, T('billions') - 0.05, sc.T.end - 0.05, 'BILLIONS', W / 2, 380, 150, { col: YEL }); },
};
RLKIT.scenes.hair = {
  sfx(sc, S) { S('riser', T('hundreds')); S('stamp', T('a hair'), { gain: -4 }); },
  gl(sc, t) {
    const k = E(t, sc.T.at + 0.15, T('a hair') + 0.1), d = 5.5 * Math.pow(88, k), g = 0.02 * clamp(inv(T('a hair'), sc.T.end, t));
    const dir = v3.norm(lerp3([0.25, 0.4, 1], [0.12, 0.48, 1], k)), tg = lerp3([0, 1.9, 0], [0, 48, -75], Math.pow(k, 3));
    return { id: 3, cam: cam(v3.add(tg, v3.mul(dir, d * (1 - g))), tg, 34, 0.015 * (1 - k)), P: P(t, { on: 0.92, hair: 1 }) };
  },
  ui(ctx, sc, t) {
    pin3(ctx, t, sc.T.at + 0.2, T('times thinner'), [0, 2.4, 0], 'one tower', { dx: 0, dy: -420, size: 50 });
    pin3(ctx, t, T('a hair') - 0.25, sc.T.end, [0, 100, -60], 'one human hair', { dx: 0, dy: -210, size: 54 });
  },
};
RLKIT.scenes.bucket = {
  sfx(sc, S) { S('fill', T('Full of') - 0.35); S('ding', T('means one') + 0.2); S('blip', T('means zero') + 0.1); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end), L = 0.04 + 0.92 * E(t, T('a bucket') - 0.2, T('means one') + 0.25), f = fade(t, T('a bucket') - 0.3, T('means one') + 0.2, 0.15);
    return { id: 4, cam: cam(lerp3([-4.5, 11.5, 20.5], [1.6, 7.0, 25.0], k), [0, 4.7, 0], 30, 0.2), P: P(t, { a: L, fall: f }) };
  },
  ui(ctx, sc, t) {
    const L = project([-1.4, 8.3, 0]), R = project([1.4, 8.3, 0]);
    for (const [q, s, t0, c] of [[L, '1', T('means one') + 0.2, CYA], [R, '0', T('means zero') + 0.1, '#ffffff']]) {
      const k = spring(inv(t0, t0 + 0.5, t)); if (k > 0) { ctx.save(); ctx.translate(q[0], q[1]); ctx.scale(k, k); shadowText(ctx, s, 0, 0, 210, c, { weight: 900 }); ctx.restore(); }
    }
  },
};
RLKIT.scenes.drip = {
  sfx(sc, S) { S('drip', sc.T.at + 0.15); S('drip', T('bucket leaks') + 0.4); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { id: 4, cam: cam(lerp3([-3.4, 0.75, 6.6], [-2.5, 1.5, 7.6], k), lerp3([-1.4, 1.3, 0.2], [-1.35, 2.1, 0], k), 34, 0.03, -0.03), P: P(t, { a: 0.62 - 0.4 * k, on: 1, warn: 0.6 }) };
  },
  ui(ctx, sc, t) { meter(ctx, t, sc.T.at + 0.1, sc.T.end, W / 2, 330, 620, 0.22, 'charge', { from: 0.62, dur: sc.T.end - sc.T.at, col: RED, val: (v) => Math.round(v * 100) + '%' }); },
};
RLKIT.scenes.refill = {
  sfx(sc, S) { S('pulse', sc.T.at + 0.15); S('pulse', T('tops them')); S('stamp', T('thirty'), { gain: -5 }); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end);
    return { id: 3, cam: cam(lerp3([-2.6, 4.2, 6.2], [2.2, 5.6, 6.6], k), [0, 1.5, -1.8], 36, 0.02, 0.03), P: P(t, { on: 0.9, b: 1, ph: (t - sc.T.at) * 1.15, cool: 0.2 }) };
  },
  ui(ctx, sc, t) { counter(ctx, t, T('tops them'), sc.T.end, 0, 31, W / 2, 330, 180, (v) => Math.round(v) + '×', { dur: 1.5, col: CYA, label: 'refills a second', labelCol: '#fff' }); const a = fade(t, T('tops them') + 0.3, sc.T.end, 0.25); if (a > 0) { card(ctx, W / 2, 552, 440, 64, a * 0.95, { r: 32 }); ctx.save(); ctx.globalAlpha *= a; shadowText(ctx, 'shown in slow motion', W / 2, 553, 36, '#fff', { weight: 600 }); ctx.restore(); } },
};
RLKIT.scenes.power = {
  sfx(sc, S) { S('powerdown', sc.T.at + 0.05); },
  gl(sc, t) {
    const k = E(t, sc.T.at, sc.T.end), L = 0.92 * (1 - E(t, T('the power') + 0.2, T('run dry') + 0.35)), dm = 0.62 * E(t, T('the power') + 0.05, T('the power') + 0.25);
    return { id: 3, cam: cam(lerp3([1.4, 2.9, 4.4], [0.4, 3.9, 6.4], k), [0, 1.35, 0], 34, 0.02), P: P(t, { on: L, dim: dm }) };
  },
  ui(ctx, sc, t) { stamp(ctx, t, T('the power') + 0.05, sc.T.end, 'POWER OFF', W / 2, 350, { size: 110, col: RED, rot: -0.04 }); },
};
RLKIT.scenes.unsaved = {
  sfx(sc, S) { S('blip', sc.T.at + 0.2); S('whoosh', T('disappears') - 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2); return { id: 0, cam: cam(lerp3([-1.5, 2.6, 6.2], [-0.4, 3.3, 8.6], k), [1.6, 1.9, 0], 34, 0.04), P: P(t, { dim: 0.45 }) }; },
  ui(ctx, sc, t) {   // a document that crumbles into its own bits
    const a = fade(t, sc.T.at + 0.05, sc.T.end + 0.2, 0.2); if (a <= 0) return;
    const go = T('disappears') - 0.1, x0 = 230, y0 = 420, w = 620, h = 760, n = 31, cw = w / n, rows = Math.round(h / cw);
    ctx.save(); ctx.globalAlpha *= a;
    const px = (i, j) => {
      if (j < 4) return i > 1 && i < 10 && j > 0 && j < 3 ? '#ff6b5e' : '#dfe6f2';
      const r = j - 6; if (r >= 0 && r % 3 === 0 && j < rows - 3 && i > 2 && i < n - 3 - ((r * 7) % 9)) return r === 0 ? '#2b3550' : '#8b97b3';
      return '#f7f9fd';
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const r = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1, u = clamp((t - go - 0.45 * (j / rows) - 0.25 * r) / 0.55);
      if (u >= 1) continue; const s = cw * (1 - u) + (u > 0 ? 0 : 0.7);
      ctx.fillStyle = u > 0 ? CYA : px(i, j); ctx.fillRect(x0 + i * cw + (r - 0.5) * 130 * u, y0 + j * cw + 260 * u * u, s, s);
    }
    if (t < go + 0.12) { card(ctx, x0 + w / 2, y0 + h / 2 + 30, 540, 150, 1, { fill: RED, stroke: RED }); shadowText(ctx, 'UNSAVED', x0 + w / 2, y0 + h / 2 + 34, 96, '#fff', { weight: 900 }); }
    ctx.restore();
  },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.3, { gain: -8 }); S('ding', T('forgetting')); },
  gl(sc, t) {
    const k = E(t, sc.T.at, DURATION - 0.1);
    return { id: 0, cam: cam(lerp3([1.2, 3.0, 7.6], H0.pos, k), lerp3([2.2, 1.7, 0], H0.tgt, k), 32, 0.035),
      P: P(t, { a: LIFT * E(t, T('memory') - 0.2, DURATION - 0.3), on: 1 - E(t, DURATION - 1.2, DURATION - 0.3) }) };
  },
  ui(ctx, sc, t) { kinetic(ctx, t, T("can't stop") - 0.05, DURATION - 0.5, 'ALWAYS FORGETTING', W / 2, 330, 104, { hi: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16] }); },
};
