// Real kit: "Why Padlocks Have a Tiny Hole in the Bottom" (shorts/padlock-hole). JS VIDEO STYLE (built like rl-jet.js).
// A laminated-steel padlock hangs on a galvanised hasp rod in front of a weathered plank shed wall, over wet concrete.
// Bottom face: brass key plug with a keyway slot and the small drain hole, which can "drill in" (uP[2] reveal + uP[7] glow).
// Cutaway mode (uP[4]) removes the front half: plug, 5 brass pin stacks with springs, and water filling the cavity
// (level uP[1], integrated from a rate keyed to cues), which can rust the pins (uP[10]) and freeze (uP[5], cold light uP[6]).
// Drips fall from the hole (uP[9]) into a growing puddle (uP[3]). Rain wetness on the outside is uP[11].
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.4, vig: 0.26, grain: 0.016, sat: 1.04, fill: 7.0, backdrop: [0.3, 0.34, 0.42] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 200
// uP: 0 time, 1 water level, 2 hole reveal, 3 puddle, 4 cutaway, 5 ice, 6 cold light, 7 hole glow, 8 -, 9 drip phase, 10 rust, 11 rain wet, 12 key in, 13 key twist
const vec3 B = vec3(0.0, 1.4, 0.0);          // body centre
const vec3 BH = vec3(0.5, 0.42, 0.22);       // body half size
const vec3 HOLE = vec3(0.28, 0.98, 0.02);    // drain hole centre on the bottom face
const vec3 PLUG = vec3(-0.12, 0.98, 0.0);    // key plug centre on the bottom face
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 cold = mix(vec3(1.0), vec3(0.55, 0.8, 1.45), uP[6]);
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.4, 3.25, 3.05)*cold; dist = 30.0; soft = 20.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.7, 1.9, 2.3); dist = 30.0; soft = 16.0; }
  else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.55, 0.6, 0.7); dist = 30.0; soft = 12.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.034, 0.042)*(0.6 + 0.4*n.y)*mix(vec3(1.0), vec3(0.7, 0.9, 1.3), uP[6]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.006, 0.007, 0.01) + vec3(0.02, 0.022, 0.03)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.6)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));
    c += vec3(2.0, 2.1, 2.3)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
    c += vec3(1.2)*smoothstep(0.035, 0.0, abs(d.y - 0.12))*smoothstep(-0.2, -0.6, d.x);
    c = mix(c, c*vec3(0.6, 0.85, 1.4), uP[6]);
  }
  return c;
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float holeR(){ return 0.036*clamp(uP[2], 0.0, 1.0); }
float cavity(vec3 q){ return sdBox(q - vec3(0.0, -0.06, 0.0), vec3(0.42, 0.3, 0.16)); }
float body(vec3 q){
  float d = sdRBox(q, BH, 0.05);
  // lamination grooves: 11 stacked plates, shallow V cuts on all four sides
  float ly = (q.y + BH.y)/0.0764; float g = abs(fract(ly) - 0.5)*0.0764;
  d += 0.006*smoothstep(0.006, 0.0, g)*step(abs(q.y), BH.y - 0.04);
  // key plug recess and drain hole in the bottom
  vec3 h = q + B - HOLE; d = max(d, -max(length(h.xz) - holeR(), h.y - 0.22));
  if (uP[4] > 0.5){ d = max(d, q.z); d = max(d, -cavity(q)); }
  return d;
}
float shackle(vec3 q){
  vec3 s = q - vec3(0.0, BH.y + 0.36, 0.0);
  float arc = length(vec2(length(s.xy) - 0.3, s.z)) - 0.075; arc = max(arc, -s.y);
  float legs = sdCyl(vec3(abs(s.x) - 0.3, s.y + 0.26, s.z), 0.075, 0.27);
  // the long leg on the left reaches deeper into the body
  float d = min(arc, legs);
  if (uP[4] > 0.5) d = max(d, q.z);
  return d;
}
float plug(vec3 q, out float id){
  vec3 p = q + B - PLUG;
  float pl = sdCyl(p - vec3(0.0, 0.16, 0.0), 0.11, 0.16);                    // brass cylinder up into the body
  float face = sdCyl(p - vec3(0.0, -0.004, 0.0), 0.125, 0.012) - 0.004;      // flange on the bottom face
  float d = min(pl, face);
  vec3 k = p; float zig = 0.012*sin(k.x*90.0);
  float slot = sdBox(k - vec3(0.0, 0.1, zig), vec3(0.085, 0.13, 0.014));     // keyway (warded zig-zag)
  d = max(d, -slot);
  id = 3.0;
  if (uP[4] > 0.5){
    d = max(d, q.z);
    // 5 pin stacks running sideways out of the plug: brass key pin, steel driver pin, coil spring
    vec3 r = q - vec3(0.05, -0.32, 0.0);
    float cy = clamp(floor(r.y/0.075 + 0.5), 0.0, 4.0); vec3 rr = r - vec3(0.0, cy*0.075, 0.0);
    float cut = 0.03*h1(cy*5.1 + 2.0);                         // each key pin a different length
    float kp = sdCyl((rr - vec3(-0.08 + cut*0.5, 0.0, 0.0)).yxz, 0.024, 0.07 - cut*0.5);
    float dp = sdCyl((rr - vec3(0.06, 0.0, 0.0)).yxz, 0.024, 0.06);
    float spr = length(vec2(length(rr.yz) - 0.018, mod(rr.x, 0.022) - 0.011)) - 0.006;
    spr = max(spr, abs(rr.x - 0.21) - 0.09);
    if (kp < d){ d = kp; id = 3.0; }
    float pin = min(dp, spr);
    if (pin < d){ d = pin; id = 2.0; }
  }
  return d;
}
float water(vec3 q){
  if (uP[4] < 0.5 || uP[1] < 0.002) return 1e3;
  float lv = -0.36 + 0.6*uP[1];
  float w = sdBox(q - vec3(0.0, -0.06, -0.08), vec3(0.415, 0.295, 0.075));
  float surf = q.y - lv - 0.004*sin(q.x*30.0 + uP[0]*4.0)*(1.0 - uP[5]);
  return max(w, surf);
}
float drops(vec3 p){
  if (uP[9] <= 0.0) return 1e3;
  vec3 h = p - HOLE;
  float hang = sdEll(h + vec3(0.0, 0.025, 0.0), vec3(0.03, 0.04, 0.03));       // bead forming at the hole
  float d = hang;
  for (int i = 0; i < 2; i++){
    float ph = fract(uP[9] + float(i)*0.5);
    float y = -0.05 - 4.9*ph*ph*0.42;                                           // falls to the floor (0.98 m)
    if (y > -0.98) d = min(d, sdEll(h - vec3(0.0, y, 0.0), vec3(0.022, 0.03 + 0.02*ph, 0.022)));
  }
  return d;
}
vec2 map(vec3 p){
  vec2 res = vec2(p.y, 6.0);
  res = opU(res, vec2(p.z + 0.62, 7.0));                                        // plank wall
  vec3 q = p - B;
  float bnd = sdBox(q - vec3(0.0, 0.35, 0.0), vec3(0.62, 0.85, 0.32));
  if (bnd < 0.1){
    res = opU(res, vec2(body(q), 1.0));
    res = opU(res, vec2(shackle(q), 2.0));
    float pid; float pd = plug(q, pid); res = opU(res, vec2(pd, pid));
    res = opU(res, vec2(water(q), 4.0));
  } else res = opU(res, vec2(bnd, 1.0));
  // galvanised hasp: wall plate with 4 screws and a rod the shackle hangs on
  vec3 hp = p - vec3(0.0, B.y + 0.935, -0.6);
  float plate = sdRBox(hp, vec3(0.2, 0.3, 0.025), 0.015);
  vec2 sc = abs(hp.xy) - vec2(0.13, 0.22); float screw = max(length(sc) - 0.028, abs(hp.z - 0.03) - 0.012);
  float rod = sdCyl((hp - vec3(0.0, 0.0, 0.42)).xzy, 0.055, 0.43);
  float cap = sdCyl((hp - vec3(0.0, 0.0, 0.86)).xzy, 0.08, 0.02) - 0.01;
  res = opU(res, vec2(min(min(plate, screw), min(rod, cap)), 8.0));
  res = opU(res, vec2(drops(p), 4.0));
  if (uP[12] > 0.001){
    // nickel key in the keyway: blade with bitting, shoulder, round bow with a hole; slides up by uP[12], twists by uP[13]
    vec3 k = p - PLUG; k.y -= 0.1 - (1.0 - uP[12])*0.45;
    float c = cos(uP[13]), s = sin(uP[13]); k.xz = mat2(c, -s, s, c)*k.xz;
    float blade = sdBox(k, vec3(0.06, 0.12, 0.009));
    blade = max(blade, k.x - (0.035 + 0.022*abs(sin(k.y*42.0))));
    blade = max(blade, -sdBox(k - vec3(0.0, 0.0, 0.009), vec3(0.04, 0.11, 0.003)));
    float sh = sdRBox(k - vec3(0.0, -0.135, 0.0), vec3(0.075, 0.016, 0.012), 0.004);
    float bow = sdRBox(k - vec3(0.0, -0.23, 0.0), vec3(0.085, 0.065, 0.008), 0.05);
    bow = max(bow, -(length(k.xy - vec2(0.0, -0.255)) - 0.022));
    res = opU(res, vec2(min(blade, min(sh, bow)), 9.0));
  }
  return res;
}
float cellN(vec2 x){ vec2 i = floor(x); vec2 f = fract(x); float m = 9.0;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++){ vec2 g = vec2(a, b); vec2 o = vec2(h2(ivec2(i + g)), h2(ivec2(i + g) + ivec2(31, 7)));
    m = min(m, length(g + o - f)); } return m; }
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); vec3 q = p - B;
  float wet = uP[11];
  if (id < 1.5){
    // laminated steel: brushed plates, darker groove lines, worn bright edges, dirt in the grooves, cut face in the cutaway
    float ly = (q.y + BH.y)/0.0764; float g = abs(fract(ly) - 0.5);
    float plateId = floor(ly);
    float brush = fbm3(vec3(p.x*40.0, plateId*3.1, p.z*40.0), 3);
    m.alb = vec3(0.56, 0.58, 0.6)*(0.88 + 0.18*brush + 0.06*(h1(plateId*7.3) - 0.5));
    m.metal = 0.35; m.rough = 0.26 + 0.12*fbm3(p*18.0, 3);
    m.alb *= 1.0 - 0.55*smoothstep(0.08, 0.0, g);
    float edge = smoothstep(0.035, 0.05, max(abs(q.x) - BH.x + 0.06, abs(q.z) - BH.z + 0.06));
    m.alb += 0.12*edge; m.rough -= 0.08*edge;
    float dirt = smoothstep(0.55, 0.8, fbm3(p*9.0, 4))*smoothstep(0.12, 0.0, g);
    m.alb = mix(m.alb, vec3(0.16, 0.13, 0.1), 0.6*dirt);
    // rivets on the front face (4) and a stamped maker plate
    vec2 rv = abs(q.xy) - vec2(0.4, 0.31); float riv = smoothstep(0.03, 0.022, length(rv))*step(BH.z - 0.01, q.z);
    m.alb = mix(m.alb, vec3(0.74, 0.75, 0.77), riv); m.rough = mix(m.rough, 0.15, riv);
    vec2 lb = abs(q.xy - vec2(0.0, -0.02)) - vec2(0.15, 0.05);
    float label = step(max(lb.x, lb.y), 0.0)*step(BH.z - 0.01, q.z);
    float border = smoothstep(-0.012, -0.006, max(lb.x, lb.y));
    float engr = smoothstep(0.004, 0.0, abs(fract((q.y + 0.02)*55.0) - 0.5)/55.0)*step(abs(q.x), 0.11)*step(abs(q.y + 0.02), 0.03);
    vec3 brass = vec3(0.62, 0.48, 0.24)*(0.8 + 0.3*fbm3(p*50.0, 3));
    m.alb = mix(m.alb, brass*(1.0 - 0.45*engr)*(1.0 - 0.35*border), label); m.metal = mix(m.metal, 0.5, label); m.rough = mix(m.rough, 0.3, label);
    // drain hole: dark bore, warm glow while it is drilled in
    vec3 h = p - HOLE; float hr = length(h.xz);
    float bore = smoothstep(holeR() + 0.006, holeR(), hr)*step(n.y, 0.9);
    m.alb *= 1.0 - 0.85*smoothstep(holeR() + 0.012, holeR(), hr)*step(0.001, uP[2]);
    m.emit = vec3(1.0, 0.6, 0.2)*uP[7]*smoothstep(holeR() + 0.03, holeR(), hr)*1.5;
    if (uP[4] > 0.5 && (abs(q.z) < 0.004 || cavity(q) < 0.004)){
      m.alb = vec3(0.42, 0.44, 0.46)*(0.85 + 0.2*fbm3(p*30.0, 3)); m.metal = 0.15; m.rough = 0.45;
      m.alb *= 1.0 - 0.5*smoothstep(0.06, 0.0, g);
    }
    float bead = smoothstep(0.32, 0.22, cellN(p.xy*90.0 + p.z*31.0));
    m.alb = mix(m.alb, m.alb*0.8, wet); m.rough = mix(m.rough, 0.06, wet*(0.4 + 0.6*bead));
    // frost speckles when it freezes
    m.alb = mix(m.alb, vec3(0.85, 0.92, 1.0), uP[5]*0.5*smoothstep(0.55, 0.75, fbm3(p*40.0, 3)));
  } else if (id < 2.5){
    m.alb = vec3(0.78, 0.8, 0.83); m.metal = 0.6; m.rough = 0.1 + 0.08*fbm3(p*25.0, 3);
    m.alb *= 0.9 + 0.1*fbm3(vec3(p.x*6.0, p.y*80.0, p.z*6.0), 2);
    m.rough = mix(m.rough, 0.05, wet);
    if (uP[4] > 0.5 && abs(q.z) < 0.17 && q.y < 0.0){ float rs2 = smoothstep(0.0, 0.6, uP[10])*smoothstep(0.3, 0.5, fbm3(p*22.0, 4) + 0.35*uP[10]);
      m.alb = mix(m.alb, vec3(0.38, 0.12, 0.03)*(0.6 + 0.8*fbm3(p*60.0, 3)), rs2); m.metal = mix(m.metal, 0.0, rs2); m.rough = mix(m.rough, 0.85, rs2); }
    m.alb = mix(m.alb, vec3(0.88, 0.94, 1.0), uP[5]*0.3*smoothstep(0.6, 0.8, fbm3(p*45.0, 3)));
  } else if (id < 3.5){
    // brass plug and pins, rusting with uP[10]
    m.alb = vec3(0.86, 0.64, 0.32)*(0.85 + 0.25*fbm3(p*30.0, 3)); m.metal = 0.5; m.rough = 0.22;
    float rs = smoothstep(0.0, 0.6, uP[10])*smoothstep(0.3, 0.5, fbm3(p*22.0, 4) + 0.35*uP[10]);
    m.alb = mix(m.alb, vec3(0.38, 0.12, 0.03)*(0.6 + 0.8*fbm3(p*60.0, 3)), rs); m.metal = mix(m.metal, 0.0, rs); m.rough = mix(m.rough, 0.85, rs);
    m.alb = mix(m.alb, vec3(0.8, 0.9, 1.0), uP[5]*0.25*step(q.y, -0.36 + 0.6*uP[1])*smoothstep(0.5, 0.8, fbm3(p*40.0, 3)));
  } else if (id < 4.5){
    // water (glossy blue), or ice when frozen
    m.alb = vec3(0.025, 0.1, 0.2)*(0.8 + 0.4*fbm3(p*12.0 + uP[0]*0.5, 3)); m.rough = 0.03; m.spec = 1.0; m.emit = vec3(0.004, 0.02, 0.045);
    if (p.y < HOLE.y + 0.01){
      // a falling drop: almost clear, so it reads by its highlights and a bright fresnel rim, not by colour
      float fr = pow(1.0 - abs(dot(n, -rd)), 3.0);
      m.alb = vec3(0.015, 0.025, 0.035); m.rough = 0.02; m.spec = 1.0;
      m.emit = vec3(0.05, 0.07, 0.09) + vec3(0.55, 0.65, 0.75)*fr + vec3(0.25, 0.3, 0.35)*smoothstep(0.2, -0.6, n.y);
    }
    float crack = smoothstep(0.025, 0.0, cellN(p.xy*14.0)) + 0.6*smoothstep(0.015, 0.0, cellN(p.xy*37.0 + 3.0));
    float bub = smoothstep(0.12, 0.05, cellN(p.xy*60.0 + p.z*20.0))*step(0.7, h2(ivec2(floor(p.xy*60.0 + p.z*20.0))));
    vec3 ice = vec3(0.32, 0.48, 0.62)*(0.75 + 0.35*fbm3(p*18.0, 3)) + 0.35*crack + 0.25*bub;
    m.alb = mix(m.alb, ice, uP[5]);
    m.rough = mix(m.rough, 0.12 + 0.2*crack, uP[5]); m.emit = mix(m.emit, vec3(0.03, 0.06, 0.1) + 0.08*crack, uP[5]);
  } else if (id < 6.5){
    // concrete floor with aggregate specks, cracks, and a puddle under the lock
    float g = fbm3(p*vec3(2.0, 1.0, 2.0), 4);
    m.alb = vec3(0.16, 0.16, 0.165)*(0.75 + 0.5*g);
    float agg = smoothstep(0.08, 0.04, cellN(p.xz*22.0)); m.alb *= 1.0 + 0.35*agg*(h2(ivec2(floor(p.xz*22.0))) - 0.3);
    float crack = smoothstep(0.012, 0.0, abs(fbm3(vec3(p.x*0.8, 0.0, p.z*0.8), 3) - 0.5))*smoothstep(0.2, 1.5, length(p.xz - vec2(-1.2, 0.8)));
    m.alb *= 1.0 - 0.5*crack;
    m.rough = 0.55 + 0.25*fbm3(p*7.0, 3); m.spec = 0.8;
    float pr = length((p.xz - HOLE.xz)*vec2(1.0, 1.4)) + 0.08*fbm3(p*3.0, 2);
    float pud = smoothstep(0.65*uP[3] + 0.02, 0.65*uP[3] - 0.03, pr)*step(0.01, uP[3]);
    float wetf = max(pud, wet*0.5*smoothstep(1.6, 0.4, length(p.xz)));
    m.alb = mix(m.alb, m.alb*0.45, wetf); m.rough = mix(m.rough, 0.03, pud);
    m.alb = mix(m.alb, vec3(0.8, 0.88, 0.95), uP[5]*0.3*smoothstep(0.5, 0.8, fbm3(p*12.0, 3)));
  } else if (id < 7.5){
    // weathered vertical planks: gaps, grain, knots, faded paint flecks
    float px = p.x/0.34 + 0.5; float pid = floor(px); float f = fract(px);
    float grain = fbm3(vec3(p.x*30.0 + h1(pid)*10.0, p.y*2.5, 0.0), 4);
    m.alb = vec3(0.36, 0.25, 0.16)*(0.6 + 0.55*grain)*(0.8 + 0.35*h1(pid*3.7));
    m.alb *= 1.0 - 0.85*smoothstep(0.03, 0.0, min(f, 1.0 - f));
    float ky = floor((p.y + h1(pid*9.1)*3.0)/2.3); float kr = 0.012 + 0.03*h2(ivec2(int(pid), int(ky)));
    float knot = step(0.55, h2(ivec2(int(pid) + 40, int(ky))))*smoothstep(kr, kr*0.4, length(vec2((f - 0.25 - 0.5*h2(ivec2(int(pid), int(ky) + 9)))*0.34, mod(p.y + h1(pid*9.1)*3.0, 2.3) - 1.15)*vec2(1.0, 0.55)));
    m.alb *= 1.0 - 0.5*knot;
    float paint = smoothstep(0.62, 0.68, fbm3(p*vec3(14.0, 5.0, 14.0), 4))*smoothstep(0.4, 0.7, fbm3(p*1.3, 2));
    m.alb = mix(m.alb, vec3(0.3, 0.36, 0.34), 0.35*paint);
    m.rough = 0.7 + 0.2*grain;
  } else if (id > 8.5){
    // nickel-plated key: brushed, slightly worn, frosted in the cold
    m.alb = vec3(0.74, 0.72, 0.66)*(0.88 + 0.2*fbm3(vec3(p.x*8.0, p.y*90.0, p.z*8.0), 3)); m.metal = 0.45; m.rough = 0.16 + 0.1*fbm3(p*30.0, 3);
    m.alb = mix(m.alb, vec3(0.88, 0.94, 1.0), uP[5]*0.35*smoothstep(0.55, 0.8, fbm3(p*50.0, 3)));
  } else {
    // galvanised steel: spangle cells
    vec2 sx = p.xy*9.0 + p.z*5.0; float sp = fract(cellN(sx)*3.7 + fbm3(vec3(sx, 0.0), 2));
    m.alb = vec3(0.62, 0.64, 0.66)*(0.85 + 0.2*sp); m.metal = 0.35; m.rough = 0.3 + 0.15*sp;
    m.alb *= 0.9 + 0.1*fbm3(p*20.0, 3);
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', BLUE = '#9fe3ff';
const BY = 1.4;
const HOLE = [0.28, 0.98, 0.02], PLUGP = [-0.12, 0.98, 0.0], PINS = [0.05, BY - 0.17, 0.0];
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// water level rate (fraction of the cavity per second), integrated so the level never jumps
function rate(t) {
  const wc = T('soaks the'), gp = T('Gravity pulls');
  if (t >= wc && t < wc + 2.6) return 0.6 / 2.6 * Math.sin(Math.PI * (t - wc) / 2.6) * Math.PI / 2;
  if (t >= gp + 0.3 && t < gp + 4.3) return -0.62 / 4.0;
  return 0;
}
let LV = null; const DT = 1 / 600;
function level(t) {
  if (!LV) { LV = [0]; for (let i = 1; i < (DURATION + 2) / DT; i++) LV.push(clamp(LV[i - 1] + rate(i * DT) * DT, 0, 1)); }
  const f = Math.max(0, t) / DT, i = Math.floor(f); const a = LV[Math.min(i, LV.length - 2)], b = LV[Math.min(i + 1, LV.length - 1)];
  return a + (b - a) * (f - i);
}
// uP: 0 time, 1 water level, 2 hole reveal, 3 puddle, 4 cutaway, 5 ice, 6 cold light, 7 hole glow, 8 -, 9 drip phase, 10 rust, 11 rain wet
const P = (t, o = {}) => { const a = new Array(24).fill(0);
  a[0] = t; a[1] = level(t); a[2] = o.reveal ?? 1; a[3] = o.puddle ?? 0; a[4] = o.cut ?? 0; a[5] = o.ice ?? 0; a[6] = o.cold ?? 0; a[7] = o.glow ?? 0;
  a[9] = o.drip ?? 0; a[10] = o.rust ?? 0; a[11] = o.wet ?? 0; a[12] = o.key ?? 0; a[13] = o.twist ?? 0; return a; };

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
function rain(ctx, t, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a * 0.55; ctx.strokeStyle = '#cfe6ff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const x = (i * 137.5) % W, sp = 1500 + (i % 7) * 140, y = ((t * sp + i * 977) % (H + 300)) - 150;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 70); ctx.stroke(); } ctx.restore(); }
function snow(ctx, t, a) { if (a <= 0) return; ctx.save(); ctx.fillStyle = '#eef6ff';
  for (let i = 0; i < 110; i++) { const r = 2 + (i % 5) * 1.6, sp = 70 + (i % 9) * 22, x = ((i * 211.3) % W) + 40 * Math.sin(t * 0.9 + i), y = ((t * sp + i * 643) % (H + 100)) - 50;
    ctx.globalAlpha = a * (0.35 + 0.1 * (i % 5)); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } ctx.restore(); }
function oilDrop(ctx, x, y, s, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  const g = ctx.createLinearGradient(-40, -80, 40, 60); g.addColorStop(0, '#ffe38a'); g.addColorStop(1, '#c98a14'); ctx.fillStyle = g;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.moveTo(0, -90); ctx.bezierCurveTo(30, -40, 55, -5, 55, 25); ctx.arc(0, 25, 55, 0, Math.PI); ctx.bezierCurveTo(-55, -5, -30, -40, 0, -90); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(-20, 10, 10, 20, -0.4, 0, TAU); ctx.fill(); ctx.restore(); }

// Frame 0 is an extreme close-up of a drop falling out of the hole; the end scene pushes back into exactly this shot,
// with the drip phase matched, so the replay loops.
const ECU0 = cam([0.62, 0.58, 1.45], [0.24, 0.9, 0.02], 34);
const HOOK1 = cam([1.3, 0.5, 4.4], [0.05, 1.25, 0.0], 34);
const DRIP0 = 0.08, DRIPR = 0.9;   // hook drip phase at t=0 and its rate
const shake = (t, t0, amp = 0.03) => { const k = Math.max(0, 1 - (t - t0) / 0.35) * (t >= t0 ? 1 : 0); return [amp * k * Math.sin(t * 90), amp * k * Math.sin(t * 71 + 1), 0]; };
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('drip', 0.02, { gain: -2 }); S('riser', 0.05); S('rain', 0.1, { gain: -14 }); S('blip', T('tiny hole')); },
  // hold the close-up for half a second (the drop falls), then a fast ease-out pull back to reveal the whole lock
  gl(sc, t) { const k = ease.out(clamp(inv(0.45, Math.min(2.2, sc.T.end), t))); return { cam: cam(lerp3(ECU0.pos, HOOK1.pos, k), lerp3(ECU0.tgt, HOOK1.tgt, k), 34, 0.012 * (1 - k)), P: P(t, { drip: DRIP0 + t * DRIPR }) }; },
  ui(ctx, sc, t) { const s = project(HOLE); ring(ctx, t, T('tiny hole') + 0.6, sc.T.end + 0.2, s[0], s[1], 70, {});
    kinetic(ctx, t, 0.05, sc.T.end - 0.1, 'WHY THIS HOLE?', W / 2, 300, 140, { hi: [9, 10, 11, 12, 13] }); },
};
// "Most people think it's a spare keyhole. It's not." Low orbit on the key plug, red NOPE stamp with a shake.
// The answer is held back until the drain scene, so the question stays open through the story.
RLKIT.scenes.deco = {
  sfx(sc, S) { S('click', sc.T.at + 0.15); S('stamp', T("It's not")); },
  gl(sc, t) { const a = 0.95 - 0.45 * E(t, sc.T.at, sc.T.end + 0.4); const r = 2.1 - 0.3 * E(t, sc.T.at, sc.T.end);
    return { cam: cam(add3([r * Math.sin(a), 0.5, r * Math.cos(a)], shake(t, T("It's not"), 0.02)), [PLUGP[0] + 0.1, 1.02, 0], 34, 0.01), P: P(t, { drip: DRIP0 + t * DRIPR }) }; },
  ui(ctx, sc, t) { const off = T("It's not") - 0.3;
    kinetic(ctx, t, sc.T.at + 0.05, off, 'MOST PEOPLE SAY', W / 2, 250, 64, { bar: false, col: YEL });
    kinetic(ctx, t, T('spare') - 0.1, off, 'SPARE KEYHOLE?', W / 2, 380, 112, { stagger: 0.025 });
    const k = project(HOLE); ring(ctx, t, T('spare'), sc.T.end + 0.2, k[0], k[1], 60, {});
    stamp(ctx, t, T("It's not") - 0.02, sc.T.end + 0.2, 'NOPE', W / 2, 360, { size: 150, col: RED, rot: -0.06 }); },
};
// Story: "Picture a freezing morning. You're at the gate, already late." Snow, cold blue light, frosted lock, a live
// temperature and clock card; the lock here has no drain hole (that is why it freezes).
RLKIT.scenes.story = {
  sfx(sc, S) { S('wind', sc.T.at + 0.05); S('freeze', sc.T.at + 0.5, { gain: -6 }); S('blip', T('already late')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { cam: cam([-2.4 + 1.0 * k, 2.0 - 0.3 * k, 6.8 - 1.5 * k], [0, 1.62, 0], 34, 0.012, 0.05 - 0.03 * k),
    P: P(t, { reveal: 0, cold: 1, ice: 0.85, wet: 0.5 }) }; },
  ui(ctx, sc, t) { snow(ctx, t, fade(t, sc.T.at, sc.T.end + 0.3, 0.3));
    const a = fade(t, sc.T.at + 0.1, sc.T.end + 0.2, 0.3), v = lerp(-2, -9, E(t, sc.T.at + 0.1, sc.T.at + 1.6)), late = t >= T('already late') - 0.05;
    if (a > 0) { ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 600, 250, 0.85);
      shadowText(ctx, `−${Math.abs(Math.round(v))}°C`, W / 2, 300, 140, BLUE, { weight: 900 });
      shadowText(ctx, late ? '7:59 AM · LATE!' : '7:58 AM', W / 2, 405, late ? 56 : 44, late ? RED : YEL, { weight: 800, ls: '3px' }); ctx.restore(); }},
};
// "The key slides in... and won't turn." A low close-up on the bottom face: the key slides up into the frozen plug,
// then jiggles hard without turning; red STUCK stamp with a shake.
RLKIT.scenes.jam = {
  sfx(sc, S) { S('keyin', T('slides in') - 0.15); S('jam', T("won't turn")); S('stamp', T("won't turn") + 0.1, { gain: -3 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const tw = T("won't turn");
    const twist = t > tw ? 0.11 * Math.sin((t - tw) * 26) * (0.65 + 0.35 * Math.sin((t - tw) * 6)) : 0;
    return { cam: cam(add3([0.72 - 0.18 * k, 0.6 + 0.04 * k, 1.3 - 0.18 * k], shake(t, tw, 0.006)), [-0.1, 0.82, 0], 34, 0.006, -0.05),
      P: P(t, { reveal: 0, cold: 1, ice: 0.9, wet: 0.5, key: ease.out(clamp(inv(sc.T.at + 0.1, T('slides in') + 0.35, t))), twist }) }; },
  ui(ctx, sc, t) { snow(ctx, t, 0.5 * fade(t, sc.T.at, sc.T.end + 0.3, 0.3));
    kinetic(ctx, t, sc.T.at + 0.1, T("won't turn") - 0.05, 'KEY IN...', W / 2, 300, 120, { bar: false });
    stamp(ctx, t, T("won't turn") + 0.08, sc.T.end + 0.2, 'STUCK', W / 2, 340, { size: 150, col: RED, rot: -0.05 }); },
};
// "Here's why. Rain sneaks inside locks left outdoors, on gates, sheds and bikes." Crane down through the rain.
RLKIT.scenes.rain = {
  sfx(sc, S) { S('rain', sc.T.at + 0.05, { gain: -4 }); S('whoosh', T('Rain sneaks') - 0.2, { gain: -6 }); S('seep', T('inside locks')); S('drip', T('outdoors'), { gain: -4 }); S('blip', T('on gates')); S('blip', T('sheds')); S('blip', T('bikes')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 1); return { cam: cam([-3.4 + 1.2 * k, 3.4 - 1.5 * k, 5.8 - 1.3 * k], [0, 1.45 - 0.05 * k, 0], 34, 0.012, -0.04 * (1 - k)), P: P(t, { reveal: 0, wet: E(t, sc.T.at, sc.T.at + 1.5) }) }; },
  ui(ctx, sc, t) { rain(ctx, t, fade(t, sc.T.at, sc.T.end + 0.3, 0.3));
    kinetic(ctx, t, sc.T.at + 0.05, T('Rain sneaks') - 0.1, "HERE'S WHY", W / 2, 300, 120, { bar: false, col: YEL });
    kinetic(ctx, t, T('Rain sneaks') + 0.25, T('on gates') - 0.35, 'RAIN GETS IN', W / 2, 300, 120, { hi: [0, 1, 2, 3] });
    { const g = project([0.3, BY + 0.5, 0.0]); ring(ctx, t, T('inside locks') - 0.1, T('on gates') - 0.2, g[0], g[1], 85, { col: BLUE, label: 'gap at the shackle' }); }
    kinetic(ctx, t, T('on gates') - 0.05, sc.T.end, 'GATES', W / 2, 260, 100, { bar: false });
    kinetic(ctx, t, T('sheds') - 0.05, sc.T.end, 'SHEDS', W / 2, 375, 100, { bar: false });
    kinetic(ctx, t, T('bikes') - 0.05, sc.T.end, 'BIKES', W / 2, 490, 100, { bar: false, col: YEL }); },
};
RLKIT.scenes.soak = {
  sfx(sc, S) { S('seep', sc.T.at + 0.3); S('blip', T('pins')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([0.95 - 1.2 * k, 1.42 - 0.08 * k, 3.4 - 0.6 * k], [0, 1.38, 0], 34, 0.0), P: P(t, { reveal: 0, cut: 1, wet: 1 }) }; },
  ui(ctx, sc, t) { const s = project(PINS); ring(ctx, t, T('pins') - 0.15, sc.T.end + 0.2, s[0], s[1], 150, { col: BLUE, label: 'pins' });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'SOAKS THE PINS', W / 2, 300, 112, { hi: [10, 11, 12, 13] }); },
};
// "Then it rusts them, or freezes them solid." Macro truck along the pins: rust creeps in, then ice takes over.
RLKIT.scenes.rust = {
  sfx(sc, S) { S('creak', T('rusts them')); S('freeze', T('or freezes')); S('stamp', T('solid'), { gain: -5 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const f = E(t, T('or freezes') - 0.1, T('or freezes') + 0.9);
    return { cam: cam([-0.35 + 0.9 * k, 1.3 + 0.04 * k, 2.15 - 0.25 * k], [-0.05 + 0.15 * k, 1.27, 0], 34, 0.008, 0.04 - 0.06 * k),
      P: P(t, { reveal: 0, cut: 1, wet: 1, rust: E(t, T('rusts them') - 0.3, T('or freezes')), ice: f, cold: f }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('rusts them') - 0.1, T('or freezes') - 0.1, 'RUST', W / 2, 300, 150, { col: RED, bar: false });
    kinetic(ctx, t, T('or freezes') + 0.25, sc.T.end, 'OR ICE', W / 2, 300, 150, { col: BLUE, bar: false }); },
};
// "That tiny hole is a drain." The answer, at last: close on the bottom face, the hole drills in glowing, blue DRAIN stamp.
RLKIT.scenes.drain = {
  sfx(sc, S) { S('drill', sc.T.at + 0.05); S('stamp', T('a drain')); S('ding', T('a drain') + 0.2, { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam(add3([0.55 + 0.38 * Math.sin(k * 1.6 - 0.4), 0.42, 1.3 - 0.25 * k], shake(t, T('a drain'), 0.01)), [0.26, 0.98, 0.02], 34, 0.0),
    P: P(t, { reveal: E(t, sc.T.at + 0.05, T('a drain')), glow: 0.8 * (1 - E(t, sc.T.end - 0.5, sc.T.end + 0.4)) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('a drain') - 0.35, 'THIS HOLE?', W / 2, 300, 130, { bar: false });
    stamp(ctx, t, T('a drain') - 0.02, sc.T.end + 0.2, 'DRAIN', W / 2, 340, { size: 150, col: BLUE, rot: -0.05 }); },
};
RLKIT.scenes.drip = {
  sfx(sc, S) { for (let i = 0; i < 4; i++) S('drip', sc.T.at + 0.6 + i * 0.75, { gain: -4 - i }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([1.6 - 0.5 * k, 1.05 - 0.35 * k, 3.6 - 0.4 * k], [0.15, 0.95 - 0.35 * k, 0], 34, 0.01), P: P(t, { cut: 1, wet: 1, drip: Math.max(0, (t - sc.T.at) * 1.33), puddle: 0.3 + 0.7 * E(t, sc.T.at, sc.T.end + 2) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('drip by') - 0.2, 'GRAVITY', W / 2, 300, 130, { stagger: 0.03 });
    kinetic(ctx, t, T('drip by') + 0.15, sc.T.end, 'DRIP BY DRIP', W / 2, 300, 120, { col: BLUE, bar: false });
    const n = Math.floor(Math.max(0, (t - sc.T.at) * 1.33)); counter(ctx, t, sc.T.at + 0.6, sc.T.end, n, n, W / 2 - 200, 1220, 110, (v) => `${Math.round(v)}`, { label: 'drips', dur: 0.01 }); },
};
RLKIT.scenes.low = {
  sfx(sc, S) { S('blip', T('shackle up')); S('ding', T('facing down'), { gain: -4 }); S('drip', sc.T.at + 0.8, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); return { cam: cam([-2.5 + 1.1 * k, 0.25 + 0.2 * k, 4.4 - 0.6 * k], [0.05, 1.42, 0], 36, 0.01, 0.06 - 0.04 * k), P: P(t, { drip: (t - sc.T.at) * 1.33 + 0.25, puddle: 1, wet: 0.6 }) }; },
  ui(ctx, sc, t) { const h = project(HOLE); const k = ease.out(clamp(inv(T('facing down') - 0.2, T('facing down') + 0.5, t)));
    glowLine(ctx, [[h[0], h[1] + 40], [h[0], Math.min(h[1] + 260, 1330)]], k, 8, YEL, { head: true });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'SHACKLE UP', W / 2, 290, 112, { bar: false });
    kinetic(ctx, t, T('hole facing') - 0.1, sc.T.end, 'HOLE DOWN', W / 2, 420, 130, { hi: [0, 1, 2, 3] }); },
};
RLKIT.scenes.myth = {
  sfx(sc, S) { S('oil', T('oil')); S('stamp', T('Locksmiths')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const a = 0.55 - 0.6 * k; return { cam: cam([4.3 * Math.sin(a), 1.05 + 0.1 * k, 4.3 * Math.cos(a)], [0, 1.5, 0], 34, 0.015, -0.03), P: P(t, { puddle: 1 }) }; },
  ui(ctx, sc, t) { const a = fade(t, T('oil') - 0.2, sc.T.end, 0.3), bob = Math.sin((t - sc.T.at) * 3) * 12;
    oilDrop(ctx, W / 2 + 230, 1180 + bob, 1.1, a);
    kinetic(ctx, t, sc.T.at + 0.1, T('Locksmiths') - 0.35, 'FOR OIL?', W / 2, 300, 130, { stagger: 0.03 });
    stamp(ctx, t, T('Locksmiths') - 0.02, sc.T.end + 0.2, 'DEBATED', W / 2, 330, { size: 110, col: '#e8e8e8', rot: -0.05 }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('ding', T('rain back')); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.3, DURATION); return { cam: cam(lerp3([0.5, 1.7, 4.8], ECU0.pos, k), lerp3([0, 1.5, 0], ECU0.tgt, k), 34, 0.012 * k), P: P(t, { puddle: 1 - k, drip: DRIP0 + (t - DURATION) * DRIPR + 10 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, DURATION + 1, 'REAL JOB:', W / 2, 270, 90, { bar: false, col: YEL });
    kinetic(ctx, t, T('rain back') - 0.1, DURATION + 1, 'LET RAIN OUT', W / 2, 400, 110, { stagger: 0.025 }); },
};
