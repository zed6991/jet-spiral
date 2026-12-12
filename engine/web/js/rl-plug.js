// Real kit: "Why Your Plug Has Holes in It" (shorts/plug-holes). JS VIDEO STYLE, built like rl-jet.js / rl-lighter.js.
// One set, units = inches: a painted wall with a duplex outlet (ivory faceplate, two receptacle faces, centre screw,
// steel electrical box behind) and a black two-blade polarised US plug (NEMA 1-15: nickel-brass blades with holes,
// the neutral blade wider, ribbed grips, strain relief, cable) on the z axis, blades pointing -z into the top receptacle.
// Modes (uP): cutaway plane x = uP[1] (>= 5 none) shows the brass spring contacts; uP[2] adds Hubbell-1904 spring bumps
// that sit in the holes; uP[8] shows an injection mould (steel halves, pins through the holes) filling the plug body
// front-to-back with uP[3]; uP[4] hangs a small brass padlock through both holes (swing uP[9]). uP[6] = sepia 1904 mood.
//
// The file has three marked sections so separate people/agents can work on them without editing the same lines:
//   SECTION A  plug model + plug materials        (plugBody, blades, cable, materials id 1, 2)
//   SECTION B  set pieces + their materials       (wall, outlet, contacts, mould, padlock; materials id 3-9)
//   SECTION C  scenes: cameras, titles, 2D, sfx    (JS below the GLSL)
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.4, vig: 0.26, grain: 0.016, sat: 1.04, fill: 7.0, backdrop: [0.3, 0.34, 0.42] };
RLKIT.glsl = `
#define MAXT 60.0
#define STEPS 200
// uP: 0 time, 1 cut x, 2 1904 bumps, 3 mould fill, 4 padlock, 5 plug pull-out (inches, 0 = fully in), 6 sepia,
//     7 hole glow, 8 mould mode, 9 padlock swing, 10 hide wall (0/1), 11 mould open
const float YC = 0.75;                        // top receptacle centre y
const int NLIGHT = 3;
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 warm = mix(vec3(1.0), vec3(1.25, 0.95, 0.65), uP[6]);
  if (i == 0){ L = normalize(vec3(-0.55, 0.75, 0.6)); col = vec3(3.2, 3.1, 2.95)*warm; dist = 40.0; soft = 18.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, 0.5)); col = vec3(1.6, 1.85, 2.2)*mix(vec3(1.0), vec3(0.9, 0.75, 0.55), uP[6]); dist = 40.0; soft = 14.0; }
  else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.55, 0.6, 0.7)*warm; dist = 40.0; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.03, 0.033, 0.04)*(0.6 + 0.4*n.y)*mix(vec3(1.0), vec3(1.2, 0.95, 0.7), uP[6]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.006, 0.007, 0.01) + vec3(0.02, 0.022, 0.03)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(2.5)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));
    c += vec3(2.0, 2.1, 2.3)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);
    c += vec3(1.2)*smoothstep(0.035, 0.0, abs(d.y - 0.12))*smoothstep(-0.2, -0.6, d.x);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float cutD(vec3 p){ return uP[1] < 5.0 ? p.x - uP[1] : -1e3; }

// ===================== SECTION A: PLUG MODEL =====================
// plug-local frame: blades from z = -0.625 (tips) to z = 0 (body face); body z 0..1.0; strain relief 1.0..1.6; cable +z
vec3 plugP(vec3 p){ return p - vec3(0.0, YC, 0.1 + uP[5]); }
const float HOLEZ = -0.445;                   // hole centre (plug-local z), 0.18 in from the tip
float blade(vec3 q, float hw){
  // stamped strip: y-z profile with rounded tip corners, extruded in x with a coined bevel at the tip and rolled edges
  vec2 b = vec2(abs(q.y) - hw, abs(q.z + 0.3125) - 0.3125) + 0.04;
  float d2 = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.04;
  float t = 0.03 - 0.012*smoothstep(-0.56, -0.625, q.z);
  vec2 w = vec2(d2, abs(q.x) - t) + 0.007;
  float d = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.007;
  // the 1/8 in punched hole (axis x), chamfered on both faces
  float ch = clamp((abs(q.x) - t + 0.014)/0.014, 0.0, 1.0);
  float hole = length(vec2(q.y, q.z - HOLEZ)) - 0.0625 - 0.011*ch*ch;
  return max(d, -hole*0.7);
}
float blades(vec3 pp){
  return min(blade(pp - vec3(-0.25, 0.0, 0.0), 0.156), blade(pp - vec3(0.25, 0.0, 0.0), 0.125));   // -x: wider neutral
}
float plugBody(vec3 pp){
  // main shell: tapered rounded box with crowned top/bottom and slightly bowed sides; front edges set back 0.06 in
  float z = clamp(pp.z, 0.0, 1.0); float tp = 1.0 - 0.15*z*z;
  vec3 q = pp - vec3(0.0, 0.0, 0.53); q.xy /= tp;
  float crown = 0.035*(1.0 - q.x*q.x*2.6)*smoothstep(0.15, 0.4, abs(q.y)) + 0.02*(1.0 - q.y*q.y*4.0)*smoothstep(0.3, 0.55, abs(q.x));
  float d = (sdRBox(q, vec3(0.56, 0.41, 0.47), 0.15) - crown)*tp;
  // moulded front boss round the blades (the face that meets the outlet, flat at z = 0), filleted into the shell
  d = smin(d, sdRBox(pp - vec3(0.0, 0.0, 0.12), vec3(0.46, 0.29, 0.12), 0.07), 0.04);
  d += 0.006*smoothstep(0.012, 0.0, abs(pp.z - 0.2))*step(abs(pp.x), 0.7);   // fine groove ringing the shell behind the boss
  d -= 0.0025*smoothstep(0.006, 0.0, abs(pp.y))*step(pp.z, 1.0);            // mould parting-line flash round the middle
  // sculpted finger scoops on both sides, with fine ribs inside them
  vec2 e = vec2((pp.z - 0.6)/0.3, pp.y/0.3); float s = clamp(1.0 - dot(e, e), 0.0, 1.0); s = s*s*(3.0 - 2.0*s);
  d += smoothstep(0.3, 0.5, abs(pp.x))*s*(0.045 + 0.005*cos(pp.z*96.66));
  // raised rating plaque on the top and bottom faces, plus faint sink marks
  vec2 pl = abs(vec2(pp.x, pp.z - 0.6)) - vec2(0.2, 0.09);
  float pq = length(max(pl, 0.0)) + min(max(pl.x, pl.y), 0.0) - 0.04;
  d -= 0.004*smoothstep(0.01, 0.0, pq)*smoothstep(0.25, 0.38, abs(pp.y))*step(pp.z, 1.0);
  d += 0.0015*noise3(pp*7.0);
  // strain relief: collar at the shell, tapering sleeve with flex rings that fade out toward the cable
  vec3 r = pp - vec3(0.0, 0.0, 1.0); float k = clamp(r.z/0.6, 0.0, 1.0);
  float g = abs(fract(r.z/0.07) - 0.5);
  float rad = mix(0.28, 0.158, k) + 0.012*smoothstep(0.38, 0.1, g)*smoothstep(0.06, 0.12, r.z)*smoothstep(0.58, 0.4, r.z);
  float relief = max(length(r.xy) - rad, abs(r.z - 0.3) - 0.3);
  d = smin(d, relief*0.8, 0.05);
  if (uP[8] > 0.5) d = max(d, pp.z - uP[3]*1.62 + 0.02);          // mould fill front-to-back
  return d*0.8;
}
float cable(vec3 pp){ vec3 r = pp - vec3(0.0, 0.0, 1.6); return max(length(r.xy) - 0.14 + 0.0015*noise3(r*vec3(9.0, 9.0, 2.0)), -r.z); }
// one random short scratch per cell (u in inches, s cells per inch), mostly along z (the insertion direction)
float plugScratch(vec2 u, float s, int seed){
  ivec2 ic = ivec2(floor(u*s)); vec2 f = fract(u*s) - 0.5;
  float h = h3(ivec3(ic, seed)), a = (h3(ivec3(ic, seed + 1)) - 0.5)*0.9, off = h3(ivec3(ic, seed + 2)) - 0.5;
  vec2 dir = vec2(sin(a), cos(a));
  float along = dot(f, dir), across = dot(f, vec2(dir.y, -dir.x)) - off*0.5;
  return step(0.5, h)*smoothstep(0.04, 0.0, abs(across))*smoothstep(0.45, 0.2, abs(along) + 0.25*h);
}
// fake moulded lettering: 3x5 pixel glyphs, random per character (u in character cells)
float plugText(vec2 u){
  ivec2 c = ivec2(floor(u)); ivec2 px = ivec2(floor(fract(u)*vec2(4.0, 6.0)));
  if (px.x > 2 || px.y > 4 || h2(c + ivec2(0, 50)) < 0.15) return 0.0;
  return step(0.42, h3(ivec3(c, px.x*8 + px.y)));
}
Mat plugMat(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat(); vec3 pp = plugP(p);
  if (id < 1.5){
    // nickel-plated brass blades: brushed along the length, random scratches at two scales, a polished track where
    // the outlet springs ride, burnished hole lip, faint tarnish and grime at the root
    float br = fbm3(vec3(pp.x*4.0, pp.y*160.0, pp.z*5.0), 2), bl = noise3(pp*vec3(6.0, 6.0, 3.0));
    m.alb = vec3(0.86, 0.84, 0.79)*(0.84 + 0.22*br); m.metal = 0.75; m.rough = 0.09 + 0.12*br + 0.06*bl;
    float bs = pp.x > 0.0 ? 1.0 : 0.0, fs = abs(pp.x) > 0.25 ? 1.0 : 0.0;
    vec2 u = pp.yz + vec2(bs*0.37 + fs*0.21, fs*0.53);
    float sc = max(plugScratch(u, 14.0, 3), 0.6*plugScratch(u, 37.0, 11));
    m.alb *= 1.0 + 0.2*sc; m.rough += 0.22*sc;
    m.alb *= 0.9 + 0.14*noise3(vec3(bs*7.0 + fs*3.0, pp.y*3.0, pp.z*4.0));   // uneven plating thickness
    float track = smoothstep(-0.15, -0.3, pp.z)*smoothstep(0.4, 0.75, fbm3(vec3(bs*5.0 + fs*3.0, pp.y*40.0, pp.z*2.0), 2));
    m.rough = mix(m.rough, 0.07, 0.6*track); m.alb *= 1.0 + 0.06*track;
    float hr = length(vec2(pp.y, pp.z - HOLEZ));
    m.alb *= 1.0 - 0.45*smoothstep(0.068, 0.062, hr);
    m.alb *= 1.0 + 0.15*smoothstep(0.064, 0.07, hr)*smoothstep(0.082, 0.072, hr);
    m.rough = mix(m.rough, 0.1, 0.5*smoothstep(-0.55, -0.6, pp.z));         // coined tip bevel
    m.alb = mix(m.alb, vec3(0.6, 0.5, 0.34), 0.25*smoothstep(0.55, 0.75, fbm3(pp*14.0, 3)));
    m.alb *= 1.0 - 0.3*smoothstep(-0.06, 0.0, pp.z);
    m.rough = clamp(m.rough, 0.05, 0.6);
    m.emit = vec3(1.0, 0.8, 0.3)*uP[7]*smoothstep(0.1, 0.064, hr)*1.2;
  } else if (pp.z > 1.6){
    // cable: soft matte PVC jacket with a slight sheen and a faint printed legend along the top
    float f1 = fbm3(pp*vec3(30.0, 30.0, 6.0), 2), f2 = noise3(pp*vec3(3.0, 3.0, 0.8));
    m.alb = vec3(0.032, 0.032, 0.035)*(0.85 + 0.3*f1 + 0.2*f2); m.rough = 0.5 + 0.12*f1; m.spec = 0.7;
    vec2 u = vec2((pp.z - 1.75)/0.035, (0.14*(atan(pp.y, pp.x) - 1.5708) + 0.018)/0.036);
    float leg = step(0.0, u.y)*step(u.y, 1.0)*step(0.0, u.x)*step(fract(u.x/26.0), 0.46)*plugText(u);
    m.alb = mix(m.alb, vec3(0.1), 0.7*leg);
  } else {
    // black satin plastic: fine and coarse moulding texture, rougher textured grip scoops, softer PVC strain relief,
    // parting line, polished wear on handled edges, dust in the crease behind the boss, glossy moulded lettering
    float gF = fbm3(pp*90.0, 2), gC = noise3(pp*11.0);
    m.alb = vec3(0.045, 0.045, 0.05)*(0.9 + 0.14*gF + 0.05*gC); m.rough = 0.36 + 0.06*gF + 0.04*gC; m.spec = 0.9;
    vec2 e = vec2((pp.z - 0.6)/0.3, pp.y/0.3); float s = clamp(1.0 - dot(e, e), 0.0, 1.0);
    m.rough += 0.18*smoothstep(0.3, 0.5, abs(pp.x))*smoothstep(0.0, 0.3, s);
    if (pp.z > 1.0){ m.rough = 0.46 + 0.08*gF; m.alb *= 0.9; }
    else {
      m.alb *= 1.0 - 0.4*smoothstep(0.004, 0.0, abs(pp.y));
      float tz = clamp(pp.z, 0.0, 1.0), tp = 1.0 - 0.15*tz*tz; vec3 q = pp - vec3(0.0, 0.0, 0.53); q.xy /= tp;
      vec3 a = abs(q) - vec3(0.41, 0.26, 0.32);
      float sec = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z));
      float wear = smoothstep(-0.03, 0.05, sec)*smoothstep(0.45, 0.7, fbm3(pp*18.0, 3));
      m.alb += vec3(0.014)*wear; m.rough -= 0.1*wear;
      float dust = smoothstep(0.035, 0.0, abs(pp.z - 0.07))*smoothstep(0.4, 0.7, fbm3(pp*30.0, 2));
      m.alb = mix(m.alb, vec3(0.13, 0.125, 0.12), 0.5*dust); m.rough += 0.2*dust;
      if (abs(pp.y) > 0.3){
        vec2 t1 = vec2((pp.x + 0.17)/0.034, (pp.z - 0.53)/0.05), t2 = vec2((pp.x + 0.1)/0.034, (pp.z - 0.62)/0.05);
        float tx = step(0.0, t1.x)*step(t1.x, 10.0)*step(0.0, t1.y)*step(t1.y, 1.0)*plugText(t1 + vec2(0.0, pp.y > 0.0 ? 0.0 : 7.0))
                 + step(0.0, t2.x)*step(t2.x, 6.0)*step(0.0, t2.y)*step(t2.y, 1.0)*plugText(t2 + vec2(20.0, pp.y > 0.0 ? 0.0 : 7.0));
        m.rough = mix(m.rough, 0.18, tx); m.alb += 0.025*tx;
      }
    }
    m.rough = clamp(m.rough, 0.12, 0.8);
    if (uP[8] > 0.5){ float front = smoothstep(0.08, 0.0, abs(pp.z - uP[3]*1.62)); m.emit = vec3(1.0, 0.45, 0.12)*front*1.5*step(uP[3], 0.98); }
  }
  return m;
}

// ===================== SECTION B: SET PIECES =====================
float wallD(vec3 p){
  if (uP[10] > 0.5) return 1e3;
  float w = p.z + 0.12;
  return max(w, -sdBox(p - vec3(0.0, 0.0, -0.8), vec3(1.0, 1.65, 0.8)));   // the hole the electrical box sits in
}
float faceplate(vec3 p){
  // 0.14 in plate, flat top with a 0.22 in sloped bevel to a thin rim, and a small step round each opening
  vec2 e2 = abs(p.xy) - vec2(1.375, 2.25) + 0.22; float e = max(max(e2.x, e2.y), 0.0);
  float d = sdRBox(p - vec3(0.0, 0.0, -0.07), vec3(1.375, 2.25, 0.07), 0.03);
  d = max(d, (p.z + 0.32*e*e/0.22 + 0.004*e)*0.9);
  for (int i = 0; i < 2; i++){ float yc = i == 0 ? YC : -YC; vec3 q = p - vec3(0.0, yc, 0.0);
    d = max(d, -sdRBox(q, vec3(0.7, 0.58, 0.3), 0.1));
    d = max(d, -sdRBox(q - vec3(0.0, 0.0, 0.0), vec3(0.735, 0.615, 0.012), 0.12)); }   // shallow lip round the opening
  return d;
}
float slotD(vec3 q, float sx, float h){
  // slot with a chamfered mouth: wider near the face (z > 0.06)
  float w = 0.045 + 0.7*max(q.z - 0.055, 0.0);
  return max(max(abs(q.x - sx) - w, abs(q.y) - h - (w - 0.045)), abs(q.z + 0.05) - 0.2);
}
float receptacle(vec3 p){
  // hollow nylon housing: one main body behind the plate, two raised faces, a chamber round each slot for the contact clip
  float d = sdRBox(p - vec3(0.0, 0.0, -0.55), vec3(0.68, 1.45, 0.33), 0.06);
  for (int i = 0; i < 2; i++){
    float yc = i == 0 ? YC : -YC; vec3 q = p - vec3(0.0, yc, 0.0);
    float f = sdRBox(q - vec3(0.0, 0.0, -0.4), vec3(0.66, 0.55, 0.5), 0.08);
    d = min(d, f);
    d = max(d, -slotD(q, -0.25, 0.2));                                               // neutral slot (taller)
    d = max(d, -slotD(q, 0.25, 0.165));                                              // hot slot
    d = max(d, -max(max(length(q.xy - vec2(0.0, -0.36)) - 0.09, q.y + 0.31), abs(q.z + 0.1) - 0.25));  // ground hole (D)
    d = max(d, -sdRBox(q - vec3(-0.25, 0.0, -0.5), vec3(0.12, 0.27, 0.36), 0.02));  // contact chambers
    d = max(d, -sdRBox(q - vec3(0.25, 0.0, -0.5), vec3(0.12, 0.25, 0.36), 0.02));
    d = max(d, -sdRBox(q - vec3(0.0, -0.36, -0.45), vec3(0.1, 0.1, 0.3), 0.02));    // ground pin chamber
  }
  return d;
}
float screw(vec3 p){
  // domed slotted centre screw, the steel mounting yoke behind the plate (with its ear screws) and side terminal screws
  vec3 q = p; float d = max(length(q.xy) - 0.12, max(length(q - vec3(0.0, 0.0, -0.2)) - 0.245, -q.z - 0.02));
  d = max(d, -max(abs(q.x) - 0.014, 0.025 - q.z));
  float yoke = sdRBox(p - vec3(0.0, 0.0, -0.18), vec3(0.42, 1.56, 0.022), 0.01);
  yoke = max(yoke, -(length(vec2(p.x, abs(p.y) - 1.45)) - 0.06));
  yoke = max(yoke, -sdBox(vec3(p.x, abs(p.y) - YC, p.z), vec3(0.75, 0.6, 1.0)));      // openings the faces pass through
  d = min(d, yoke);
  vec3 e = vec3(p.x, abs(p.y) - 1.45, p.z + 0.15);
  d = min(d, max(length(e.xy) - 0.1, abs(e.z) - 0.02));                              // ear screws under the plate
  vec3 t = vec3(abs(p.x) - 0.74, abs(p.y) - YC, p.z + 0.62);
  float term = max(length(t.yz) - 0.1, abs(t.x) - 0.025);
  term = max(term, -max(abs(t.y) - 0.012, 0.01 - t.x));
  d = min(d, term);
  return d; }
float ebox(vec3 p){
  // galvanised steel box: 0.04 in walls, pressed knockout rings, internal screw tabs top and bottom
  float o = sdRBox(p - vec3(0.0, 0.0, -0.9), vec3(1.0, 1.65, 0.8), 0.04);
  float d = max(o, -sdBox(p - vec3(0.0, 0.0, -0.85), vec3(0.96, 1.61, 0.8)));
  float ko = abs(length(vec2(abs(p.y) - 0.9, p.x)) - 0.32);
  d = max(d, -max(ko - 0.012, abs(p.z + 1.7) - 0.06));                                // knockout groove rings in the back
  d = min(d, sdBox(vec3(p.x, abs(p.y) - 1.5, p.z + 0.225), vec3(0.3, 0.12, 0.02)));    // screw tabs
  return d;
}
float contacts(vec3 p){
  // per slot a brass U-clip: two spring arms that flare at the mouth and pinch the blade, a folded base behind the tip,
  // and a brass (hot) / nickel (neutral) side strap joining the top and bottom clips. 1904 version: a dome bump on each
  // arm that springs into the blade hole once the plug is fully in.
  float d = 1e3; float hz = 0.1 + HOLEZ;
  float off = mix(0.0, 0.04, smoothstep(0.01, 0.06, abs(uP[5]))*step(abs(uP[5]), 0.62));  // arm pushed out by the blade
  for (int i = 0; i < 2; i++){ float yc = i == 0 ? YC : -YC; bool top = i == 0;
    for (int s = 0; s < 2; s++){ float sx = s == 0 ? -0.25 : 0.25; float h = s == 0 ? 0.2 : 0.17;
      vec3 q = p - vec3(sx, yc, 0.0);
      float ax = abs(q.x);
      float gap = 0.034 + 0.03*smoothstep(-0.26, -0.15, q.z) + 0.012*smoothstep(-0.55, -0.72, q.z);
      if (top && uP[2] > 0.5) gap += off*smoothstep(-0.16, -0.3, q.z);
      float arm = max(max(abs(ax - gap - 0.009) - 0.009, abs(q.y) - h), abs(q.z + 0.45) - 0.3);
      float base = sdBox(q - vec3(0.0, 0.0, -0.765), vec3(0.06, h, 0.014));
      float leaf = min(arm, base);
      if (top && uP[2] > 0.5) leaf = min(leaf, length(vec3(ax - 0.05 - off, q.y, q.z - hz)) - 0.055);
      d = min(d, leaf);
    }
  }
  for (int s = 0; s < 2; s++){ float sx = s == 0 ? -0.25 : 0.25;
    d = min(d, sdBox(p - vec3(sx, 0.0, -0.792), vec3(0.06, YC + 0.12, 0.016)));        // strap joining top + bottom clips
    d = min(d, sdBox(p - vec3(sx + sign(sx)*0.24, 0.0, -0.8), vec3(0.24, 0.08, 0.016)));  // arm out to the terminals
    d = min(d, sdBox(vec3(p.x - sign(sx)*0.7, abs(p.y) - YC*0.5, p.z + 0.65), vec3(0.016, YC*0.5 + 0.12, 0.17))); }
  return d;
}
float mouldCav(vec3 pp){
  // the cavity cut into each half (all shapes symmetric about y = 0)
  float cav = sdRBox(pp - vec3(0.0, 0.0, 0.5), vec3(0.58, 0.45, 0.52), 0.14);
  cav = min(cav, max(length(pp.xy) - 0.28, abs(pp.z - 1.33) - 0.33));                 // strain-relief bore
  cav = min(cav, max(length(pp.xy) - 0.15, abs(pp.z - 1.6) - 0.1));                   // cable exit
  cav = min(cav, sdBox(vec3(abs(pp.x) - 0.25, pp.y, pp.z + 0.36), vec3(0.036, 0.165, 0.36)));   // blade slots
  cav = min(cav, max(length(pp.yz - vec2(0.0, 0.45)) - 0.065, abs(pp.x - 0.78) - 0.22));       // runner + gate
  cav = min(cav, length(vec2(pp.y, pp.z - HOLEZ)) - 0.064);                           // cross-pin groove
  return cav;
}
float mould(vec3 p){
  if (uP[8] < 0.5) return 1e3;
  // two machined tool-steel halves split on the plug's mid-plane (y = 0): the plug-shaped cavity, blade slots, a
  // half-round groove for the steel cross pin through both blade holes, a runner + gate from the sprue, four guide
  // pins with matching bushings, cooling-line ports and socket-head bolts. The top half lifts by uP[11]*1.5.
  vec3 pp = plugP(p);
  float op = uP[11]*1.5;
  vec3 pu = pp - vec3(0.0, op, 0.0);                                                  // top-half frame
  float lo = max(sdRBox(pp - vec3(0.0, -0.45, 0.45), vec3(1.25, 0.45, 1.2), 0.03), -mouldCav(pp));
  float hi = max(sdRBox(pu - vec3(0.0, 0.45, 0.45), vec3(1.25, 0.45, 1.2), 0.03), -mouldCav(pu));
  hi = max(hi, -max(length(pu.xz - vec2(0.98, 0.45)) - mix(0.05, 0.08, clamp(pu.y/0.9, 0.0, 1.0)), -pu.y - 0.01));  // sprue
  vec2 gp = vec2(abs(pp.x) - 1.04, abs(pp.z - 0.45) - 0.98);
  hi = max(hi, -(length(gp) - 0.085));                                                 // guide bushings
  vec2 bp = vec2(abs(pp.x) - 0.85, abs(pp.z - 0.45) - 0.62);
  hi = max(hi, -max(length(bp) - 0.1, 0.86 - pu.y));                                   // bolt counterbores
  vec2 cp = vec2(pp.y + 0.45, abs(pp.z - 0.45) - 0.55);
  lo = max(lo, -max(length(cp) - 0.075, 1.0 - pp.x));                                  // cooling ports (+x side)
  float d = min(lo, hi);
  d = min(d, max(length(gp) - 0.07, max(pp.y - 0.55 + 0.03*smoothstep(0.035, 0.07, length(gp)), -pp.y)));  // guide pins
  d = min(d, max(length(pu.xz - vec2(0.98, 0.45)) - 0.17, abs(pu.y - 0.94) - 0.05));   // sprue bushing
  d = max(d, -max(length(pu.xz - vec2(0.98, 0.45)) - 0.06, -pu.y - 0.01));             // ... with its nozzle seat
  float bh = max(max(length(bp) - 0.085, 0.86 - pu.y), pu.y - 0.885);                  // socket-head bolts
  bh = max(bh, -max(length(bp) - 0.038, 0.89 - pu.y));
  d = min(d, bh);
  float pr = length(vec2(pp.y, pp.z - HOLEZ));
  d = min(d, max(pr - 0.056, abs(pp.x) - 1.3));                                        // steel cross pin
  d = min(d, max(pr - 0.1, abs(abs(pp.x) - 1.33) - 0.035));                            // pin heads
  float melt = max(length(pp.yz - vec2(0.0, 0.45)) - 0.056, abs(pp.x - 0.78) - 0.22);  // hot plastic in runner + sprue
  melt = min(melt, max(length(pu.xz - vec2(0.98, 0.45)) - 0.048, max(pu.y - 0.98, -pu.y)));
  d = min(d, uP[3] > 0.02 ? melt : 1e3);
  return d;
}
float padlock(vec3 p){
  if (uP[4] < 0.01) return 1e3;
  vec3 pp = plugP(p) - vec3(0.0, 0.0, HOLEZ); pp.yz = rot(uP[9])*pp.yz;
  // steel shackle: one closed rounded loop (its top bar runs through both blade holes, the bottom is hidden in the body)
  vec2 sq = abs(pp.xy - vec2(0.0, -0.52)) - vec2(0.42, 0.52) + 0.17;
  float ring = abs(length(max(sq, 0.0)) + min(max(sq.x, sq.y), 0.0) - 0.17);
  float d = length(vec2(ring, pp.z)) - 0.045;
  // laminated brass body: rounded-rectangle profile with soft edges, collar bosses where the shackle enters
  vec2 bq = abs(pp.xy - vec2(0.0, -1.0)) - vec2(0.5, 0.36) + 0.2;
  float b2 = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.2;
  vec2 w = vec2(b2 + 0.05, abs(pp.z) - 0.17 + 0.05);
  float body = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.05;
  body = min(body, max(length(vec2(abs(pp.x) - 0.42, pp.z)) - 0.075, abs(pp.y + 0.62) - 0.04));
  // front face: keyway in a raised brass cylinder, four rivets
  vec3 k = pp - vec3(0.0, -1.1, 0.17);
  body = min(body, max(length(k.xy) - 0.1, abs(k.z) - 0.012));
  float key = min(length(k.xy - vec2(0.0, 0.02)) - 0.03, sdBox(k - vec3(0.0, -0.035, 0.0), vec3(0.011, 0.045, 1.0)));
  body = max(body, -max(key, -k.z - 0.08));
  vec3 rv = vec3(abs(pp.x) - 0.36, abs(pp.y + 1.0) - 0.24, pp.z - 0.155);
  body = min(body, length(rv) - 0.03);
  d = min(d, body);
  return mix(1e3, d, step(0.01, uP[4]));
}
Mat setMat(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 3.5){
    // ivory outlet plastic: orange-peel texture, a little grime in the slots and round the edges
    float g = fbm3(p*30.0, 3);
    m.alb = vec3(0.86, 0.83, 0.75)*(0.92 + 0.1*g); m.rough = 0.32 + 0.1*g; m.spec = 0.9;
    m.alb *= 1.0 - 0.25*smoothstep(0.6, 0.8, fbm3(p*8.0, 3))*smoothstep(-0.2, -0.05, p.z)*step(p.z, 0.06);
    // moulded fine sparkle (per-cell random, two scales) and grime gathered in the slot mouths
    float sp = h3(ivec3(floor(p*vec3(160.0) + 3.0*fbm3(p*6.0, 2))));
    m.alb *= 0.97 + 0.05*sp;
    float sl = min(abs(abs(p.x) - 0.25) - 0.05, 1e3);
    float slotNear = smoothstep(0.03, 0.0, sl)*step(abs(abs(p.y) - YC), 0.22)*smoothstep(-0.1, 0.08, p.z);
    m.alb *= 1.0 - 0.35*slotNear*smoothstep(0.35, 0.7, fbm3(p*50.0, 2) + 0.3);
    if (p.z < -0.13 && cutD(p) < -0.004){ m.alb *= vec3(0.78, 0.76, 0.72); m.rough = 0.55; }   // inside the housing: duller, dusty
    if (cutD(p) > -0.004){
      // section face: lighter, matte, with fine diagonal hatching so the cut reads as a cross-section
      float ht = fract((p.y + p.z)*22.0);
      m.alb = vec3(0.96, 0.93, 0.84)*(1.0 - 0.22*smoothstep(0.78, 0.86, ht)*smoothstep(1.0, 0.92, ht));
      m.rough = 0.75; m.spec = 0.5;
    }
  } else if (id < 4.5){
    // matte painted plaster wall: big soft patches, roller stipple at two scales, random per-cell pits, faint lap marks
    float g = fbm3(p*vec3(1.5, 1.5, 1.5), 4), st = fbm3(p*40.0, 2), st2 = fbm3(p*140.0, 2);
    float lap = fbm3(vec3(p.x*0.9, p.y*0.12, 0.0), 3);
    vec3 cp = p*70.0 + 2.0*fbm3(p*4.0, 2); ivec3 ci = ivec3(floor(cp)); float hc = h3(ci);
    vec3 fp = fract(cp) - 0.5 - 0.3*(vec3(h3(ci + 11), h3(ci + 23), 0.0) - 0.5);
    float pit = step(0.86, hc)*smoothstep(0.22, 0.05, length(fp.xy));
    m.alb = vec3(0.5, 0.55, 0.6)*(0.86 + 0.12*g + 0.07*st + 0.05*st2 + 0.06*(lap - 0.5))*(1.0 - 0.25*pit);
    m.rough = 0.82 + 0.1*st - 0.15*smoothstep(0.6, 0.8, lap);
  } else if (id < 5.5){
    // zinc-plated steel (screws, yoke); the hot-side terminal screws are brass
    float f = fbm3(p*60.0, 2);
    m.alb = vec3(0.72, 0.73, 0.75)*(0.88 + 0.15*f); m.metal = 0.55; m.rough = 0.25 + 0.1*f;
    if (abs(p.x) > 0.6 && p.x > 0.0) { m.alb = vec3(0.85, 0.64, 0.33)*(0.85 + 0.2*f); }
    if (cutD(p) > -0.004){ m.alb *= 1.15; m.rough = 0.15; }
  } else if (id < 6.5){
    // contact clips: brass on the hot side, nickel-plated on the neutral side; rubbing marks where the blades slide
    float f = fbm3(p*vec3(40.0, 40.0, 8.0), 3), wr = fbm3(p*200.0, 2);
    vec3 brass = vec3(0.9, 0.66, 0.34), nick = vec3(0.78, 0.78, 0.76);
    m.alb = (p.x > 0.0 ? brass : nick)*(0.82 + 0.25*f + 0.06*wr); m.metal = 0.6; m.rough = 0.22 + 0.15*f;
    m.alb = mix(m.alb, vec3(0.45, 0.33, 0.18), 0.35*smoothstep(0.62, 0.8, fbm3(p*18.0, 3)));      // tarnish
    if (cutD(p) > -0.004){ m.alb = (p.x > 0.0 ? vec3(1.0, 0.78, 0.42) : vec3(0.9)); m.rough = 0.12; m.emit = vec3(0.06, 0.04, 0.015); }
  } else if (id < 7.5){
    // galvanised steel box: irregular zinc spangle patches + fine scratches
    vec3 wp = p*7.0 + 1.5*fbm3(p*3.0, 2); float sp = h3(ivec3(floor(wp)));
    float sc = fbm3(p*vec3(200.0, 6.0, 200.0), 2);
    m.alb = vec3(0.58, 0.6, 0.63)*(0.8 + 0.25*sp + 0.08*sc); m.metal = 0.45; m.rough = 0.25 + 0.2*sp;
    if (cutD(p) > -0.004){ m.alb = vec3(0.8, 0.82, 0.85); m.rough = 0.2; }
  } else if (id < 8.5){
    // ground tool steel: fine grinding streaks along x, per-cell blotches, a polished cavity; the pin is bright;
    // plastic in the runner/sprue glows while the mould fills
    vec3 pp = plugP(p); vec3 pu = pp - vec3(0.0, uP[11]*1.5, 0.0);
    float gr = fbm3(vec3(pp.x*3.0, pp.y*260.0, pp.z*260.0), 2), bl = h3(ivec3(floor(pp*5.0 + 2.0*fbm3(pp*2.0, 2))));
    m.alb = vec3(0.66, 0.68, 0.72)*(0.85 + 0.12*gr + 0.06*bl); m.metal = 0.25; m.rough = 0.26 + 0.12*gr;
    float cv = min(mouldCav(pp), mouldCav(pu));
    if (abs(cv) < 0.012){ m.rough = 0.08; m.alb *= 1.06; }
    float pr = length(vec2(pp.y, pp.z - HOLEZ));
    if (pr < 0.105 && abs(pp.x) < 1.4){ m.alb = vec3(0.82, 0.83, 0.86); m.rough = 0.1; m.metal = 0.7; }
    if (abs(abs(pp.x) - 1.04) < 0.09 && abs(abs(pp.z - 0.45) - 0.98) < 0.09 && pp.y > -0.01 && pu.y < 0.0){ m.alb = vec3(0.8, 0.81, 0.83); m.rough = 0.1; }
    float melt = min(max(length(pp.yz - vec2(0.0, 0.45)) - 0.057, abs(pp.x - 0.78) - 0.22),
                     max(length(pu.xz - vec2(0.98, 0.45)) - 0.049, max(pu.y - 0.98, -pu.y)));
    if (melt < 0.003 && uP[3] > 0.02){
      float hot = 1.0 - smoothstep(0.9, 1.0, uP[3]);
      m.alb = vec3(0.05); m.metal = 0.0; m.rough = 0.3; m.spec = 0.8;
      m.emit = vec3(1.0, 0.42, 0.1)*(0.3 + 1.6*hot)*(0.8 + 0.4*fbm3(pp*30.0 - vec3(uP[0]*2.0), 2));
    }
  } else {
    // padlock: polished steel shackle, laminated brass body (plate lines on the sides), worn brighter edges
    vec3 pp = plugP(p) - vec3(0.0, 0.0, HOLEZ); pp.yz = rot(uP[9])*pp.yz;
    bool bodyPart = pp.y < -0.58;
    float f = fbm3(pp*30.0, 3);
    if (bodyPart){
      m.alb = vec3(0.88, 0.66, 0.32)*(0.82 + 0.25*f); m.metal = 0.6; m.rough = 0.24 + 0.12*f;
      float lam = smoothstep(0.88, 0.95, fract(pp.z*16.0 + 0.5))*step(abs(pp.z), 0.15);
      m.alb *= 1.0 - 0.4*lam;
      m.alb = mix(m.alb, vec3(0.42, 0.32, 0.16), 0.4*smoothstep(0.6, 0.78, fbm3(pp*9.0, 3)));       // patina
      if (length(pp.xy - vec2(0.0, -1.1)) < 0.1 && pp.z > 0.16){ m.alb = vec3(0.95, 0.75, 0.42); m.rough = 0.15; }
    } else {
      m.alb = vec3(0.8, 0.81, 0.84)*(0.9 + 0.12*f); m.metal = 0.7; m.rough = 0.12 + 0.08*f;
    }
  }
  return m;
}

vec2 map(vec3 p){
  vec2 r = vec2(wallD(p), 4.0);
  float c = cutD(p);
  vec3 pp = plugP(p);
  float pb = max(plugBody(pp), c), bl = max(blades(pp), c), cb = max(cable(pp), c);
  r = opU(r, vec2(bl, 1.0)); r = opU(r, vec2(min(pb, cb), 2.0));
  if (uP[10] < 0.5){
    r = opU(r, vec2(max(min(faceplate(p), receptacle(p)), c), 3.0));
    r = opU(r, vec2(max(screw(p), c), 5.0));
    r = opU(r, vec2(max(ebox(p), c), 7.0));
    r = opU(r, vec2(max(contacts(p), c), 6.0));
  }
  r = opU(r, vec2(mould(p), 8.0));
  r = opU(r, vec2(padlock(p), 9.0));
  return r;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){ if (id < 2.5) return plugMat(id, p, n, rd); return setMat(id, p, n, rd); }
`;

// ===================== SECTION C: SCENES =====================
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', GREY = '#e8e8e8';
const YC = 0.75, HOLEZ = -0.445;
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const shake = (t, t0, amp = 0.03) => { const k = Math.max(0, 1 - (t - t0) / 0.35) * (t >= t0 ? 1 : 0); return [amp * k * Math.sin(t * 90), amp * k * Math.sin(t * 71 + 1), 0]; };
const holeW = (dz, x = 0.25) => [x, YC, 0.1 + dz + HOLEZ];
// keyframed camera: ks = [[time, pos, tgt, fov, aper], ...]; eased between neighbouring keys, held outside
function kcam(t, ks, roll = 0) { let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++;
  const a = ks[i], b = ks[i + 1], k = ease.inOut(clamp(inv(a[0], b[0], t)));
  return cam(lerp3(a[1], b[1], k), lerp3(a[2], b[2], k), lerp(a[3] ?? 34, b[3] ?? 34, k), lerp(a[4] ?? 0.01, b[4] ?? 0.01, k), roll); }
const proj = (p) => project(p);
const add3c = (c, d) => { c.pos = add3(c.pos, d); return c; };
const holeRing = (ctx, t, t0, t1, dz, x, o = {}) => { const h = proj(holeW(dz, x)), e = proj(add3(holeW(dz, x), [0, 0.065, 0]));
  ring(ctx, t, t0, t1, h[0], h[1], Math.max(26, Math.hypot(e[0] - h[0], e[1] - h[1]) * 1.6), o); };
// uP: 0 time, 1 cut x, 2 1904 bumps, 3 mould fill, 4 padlock, 5 pull-out, 6 sepia, 7 hole glow, 8 mould, 9 swing, 10 hide wall, 11 mould open
const P = (t, o = {}) => { const a = new Array(24).fill(0);
  a[0] = t; a[1] = o.cut ?? 9; a[2] = o.bumps ?? 0; a[3] = o.fill ?? 1; a[4] = o.lock ?? 0; a[5] = o.dz ?? 1.4; a[6] = o.sepia ?? 0; a[7] = o.glow ?? 0;
  a[8] = o.mould ?? 0; a[9] = o.swing ?? 0; a[10] = o.nowall ?? 0; a[11] = o.open ?? 0; return a; };
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
function sepia(ctx, a) { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(255,214,160,${0.55 * a})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over'; const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75); v.addColorStop(0, 'rgba(40,20,0,0)'); v.addColorStop(1, `rgba(40,20,0,${0.5 * a})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// Frame 0: an extreme close-up of the hole in the hot blade, the plug a little out of the outlet. The end returns here.
const DZ0 = 1.4;
const ECU0 = cam([1.45, 0.95, 0.15 + DZ0], holeW(DZ0), 34, 0.01);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05, { gain: -6 }); S('blip', T('holes') + 0.05); },
  // moving from frame 0: the camera already sliding back (ease.out has speed at t=0), the plug sliding towards the outlet
  hdz: (t, sc) => lerp(DZ0, 0.95, ease.out(clamp(inv(0.0, sc.T.end + 0.4, t)))),
  gl(sc, t) { const k = ease.out(clamp(inv(0.0, sc.T.end + 0.5, t))); const dz = RLKIT.scenes.hook.hdz(t, sc);
    return { cam: cam(lerp3(ECU0.pos, [4.2, 1.9, 5.0], k), lerp3(ECU0.tgt, [0.05, 0.6, 1.2], k), 34, 0.01 * (1 - k)), P: P(t, { dz, glow: 0.6 * (1 - k) + 0.4 * k }) }; },
  ui(ctx, sc, t) { holeRing(ctx, t, T('holes') - 0.15, sc.T.end + 0.2, RLKIT.scenes.hook.hdz(t, sc), 0.25);
    kinetic(ctx, t, -0.45, sc.T.end - 0.05, 'SEE THE HOLES?', W / 2, 300, 120, { hi: [8, 9, 10, 11, 12, 13] }); },
};
// "Most people think they click onto bumps inside the outlet." 3/4 view, the plug pushing home
RLKIT.scenes.myth = {
  sfx(sc, S) { S('whoosh', sc.T.at + 0.05, { gain: -6 }); S('blip', T('bumps')); S('riser', T('bumps') + 0.2, { gain: -10 }); S('plugin', T('outlet') + 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const dz = lerp(2.2, 0.0, ease.inOut(clamp(inv(sc.T.at + 0.2, T('outlet') + 0.15, t))));
    return { cam: add3c(cam([5.6 - 1.6 * k, 2.5 - 0.5 * k, 6.8 - 1.4 * k], [0.0, 0.75, 0.7], 34, 0.012), shake(t, T('outlet') + 0.15, 0.04)), P: P(t, { dz }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('bumps') - 0.45, 'MOST PEOPLE THINK', W / 2, 300, 76, { bar: false });
    kinetic(ctx, t, T('bumps') - 0.05, sc.T.end, 'BUMPS INSIDE?', W / 2, 300, 120, { hi: [0, 1, 2, 3, 4] }); },
};
// "That was true, back in 1904." Sepia wide shot, 1904 stamp
RLKIT.scenes.past = {
  sfx(sc, S) { S('film', sc.T.at, { gain: -6 }); S('stamp', T('1904')); },
  // straight-on, slow crane down and push: the 1904 outlet sits in the lower half, clear of the title + stamp
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.3); return { cam: cam([-1.6 + 0.9 * k, 2.6 - 0.9 * k, 8.4 - 1.4 * k], [0.0, 1.05 - 0.2 * k, 0.3], 34, 0.012), P: P(t, { dz: 0.0, sepia: 1 }) }; },
  ui(ctx, sc, t) { sepia(ctx, fade(t, sc.T.at, sc.T.end + 0.3, 0.2)); kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'TRUE... IN', W / 2, 280, 90, { bar: false });
    stamp(ctx, t, T('1904') - 0.02, sc.T.end + 0.2, '1904', W / 2, 470, { size: 170, col: '#f2c27a', rot: -0.05 }); },
};
// "Harvey Hubbell's first plugs had springs that snapped into those holes." Cutaway through the hot blade, sepia
RLKIT.scenes.hubbell = {
  sfx(sc, S) { S('snap', T('snapped') + 0.05); S('blip', T('springs')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const dz = lerp(0.35, 0.0, ease.out(clamp(inv(T('snapped') - 0.2, T('snapped') + 0.1, t))));
    // high 3/4 wide of the cut (plug face, blade, contacts), then a slow push along the blade into the hole as the bump snaps
    const c = kcam(t, [[sc.T.at, [3.7, 2.3, 2.3], [0.2, 0.62, -0.05], 32, 0.004], [T('springs') + 0.1, [3.0, 1.45, 1.15], [0.24, YC, -0.22], 30, 0.004],
      [sc.T.end + 0.3, [2.25, 0.95, 0.2], [0.24, YC, -0.345], 27, 0.006]]);
    return { cam: add3c(c, shake(t, T('snapped') + 0.05, 0.02)), P: P(t, { dz, cut: 0.25, bumps: 1, sepia: 0.6 }) }; },
  ui(ctx, sc, t) { sepia(ctx, 0.6 * fade(t, sc.T.at, sc.T.end + 0.2, 0.2)); const dz = lerp(0.35, 0.0, ease.out(clamp(inv(T('snapped') - 0.2, T('snapped') + 0.1, t))));
    const b = proj([0.24, YC, 0.1 + dz + HOLEZ]);
    callout(ctx, t, T('springs'), sc.T.end, 'spring bump', W / 2 + 60, 1300, b[0], b[1], { size: 46, below: true });
    holeRing(ctx, t, T('snapped') - 0.05, sc.T.end + 0.2, dz, 0.25, { col: '#f2c27a' });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'HUBBELL 1904', W / 2, 300, 104, { hi: [8, 9, 10, 11] }); },
};
// "Today, most outlets just squeeze the prongs. No bumps. Pure friction." Same cutaway, modern contacts, no sepia
RLKIT.scenes.today = {
  sfx(sc, S) { S('squeeze', T('squeeze')); S('stamp', T('No bumps'), { gain: -4 }); S('blip', T('friction')); },
  // low angle from under the cut, push towards the contacts, then rack to the empty hole on "No bumps", drift up on "friction"
  gl(sc, t) { const c = kcam(t, [[sc.T.at, [3.4, -0.3, 2.0], [0.2, 0.68, -0.1], 32, 0.004], [T('No bumps') - 0.2, [2.45, 0.25, 0.95], [0.22, YC, -0.3], 30, 0.006],
      [T('friction') - 0.1, [1.95, 1.05, 0.4], [0.24, YC, -0.345], 26, 0.012], [sc.T.end + 0.3, [2.3, 1.55, 0.75], [0.23, YC, -0.3], 28, 0.008]]);
    return { cam: add3c(c, shake(t, T('No bumps'), 0.02)), P: P(t, { dz: 0.0, cut: 0.25 }) }; },
  ui(ctx, sc, t) { const a = fade(t, T('squeeze') - 0.1, T('No bumps') + 0.1, 0.2);
    if (a > 0) { const pts = [[0.208, YC + 0.12, -0.08], [0.208, YC + 0.12, -0.68], [0.208, YC - 0.12, -0.68], [0.208, YC - 0.12, -0.08], [0.208, YC + 0.12, -0.08]].map(proj);
      glowLine(ctx, pts, clamp(inv(T('squeeze') - 0.1, T('squeeze') + 0.6, t)), 5, YEL, { alpha: a }); }
    kinetic(ctx, t, sc.T.at + 0.1, T('No bumps') - 0.45, 'JUST SQUEEZED', W / 2, 300, 110, { hi: [5, 6, 7, 8, 9, 10, 11, 12] });
    stamp(ctx, t, T('No bumps') - 0.02, T('friction') - 0.3, 'NO BUMPS', W / 2, 330, { size: 120, col: RED, rot: -0.05 });
    kinetic(ctx, t, T('friction') - 0.05, sc.T.end, 'PURE FRICTION', W / 2, 300, 116, { hi: [5, 6, 7, 8, 9, 10, 11, 12] }); },
};
// "So why keep the holes?" The plug pulled out, slow hero orbit
RLKIT.scenes.why = {
  sfx(sc, S) { S('whoosh', sc.T.at, { gain: -6 }); S('ding', T('holes#3') + 0.1, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.4); const a = 1.75 - 0.6 * k, r = 5.6 - 0.8 * k; return { cam: cam([r * Math.sin(a), 1.5 + 0.4 * k, 2.2 + r * Math.cos(a)], [0.0, 0.8, 2.15], 34, 0.012), P: P(t, { dz: 2.4, glow: 0.7 }) }; },
  ui(ctx, sc, t) { holeRing(ctx, t, T('holes#3') - 0.1, sc.T.end + 0.2, 2.4, 0.25); holeRing(ctx, t, T('holes#3'), sc.T.end + 0.2, 2.4, -0.25);
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'SO WHY KEEP THEM?', W / 2, 300, 100, { hi: [7, 8, 9, 10] }); },
};
// "Factories use them to hold the prongs still while the plastic is moulded around them." Injection mould, pins
RLKIT.scenes.mould = {
  sfx(sc, S) { S('press', sc.T.at + 0.3); S('blip', T('hold')); S('whoosh', T('plastic') - 0.3, { gain: -8 }); S('press', T('moulded'), { gain: -8 }); S('ding', T('around them'), { gain: -4 }); },
  // front-high 3/4 on the blade tips + pin with the open mould behind, push onto the pin on "hold", crane up to watch the fill
  gl(sc, t) { const c = kcam(t, [[sc.T.at, [3.0, 2.7, -0.4], [0.0, 0.85, 2.35], 32, 0.008], [T('hold') + 0.5, [1.75, 1.55, 0.55], [0.08, YC, 2.08], 28, 0.008],
      [T('plastic') - 0.1, [2.2, 2.6, 1.2], [0.0, YC, 2.5], 30, 0.008], [sc.T.end + 0.2, [2.9, 4.6, 5.2], [0.0, 0.55, 2.9], 32, 0.01]]);
    return { cam: add3c(c, shake(t, sc.T.at + 0.3, 0.03)), P: P(t, { dz: 2.4, mould: 1, nowall: 1, open: 1 - E(t, sc.T.at, sc.T.at + 0.8) * 0.6 + 3.0 * E(t, T('plastic') - 0.5, T('plastic') + 0.1), fill: E(t, T('plastic') - 0.2, T('around them') + 0.3) }) }; },
  ui(ctx, sc, t) { const hz = 0.1 + 2.4 + HOLEZ, pin = proj([0.75, YC, hz]);
    glowLine(ctx, [proj([-0.8, YC, hz]), proj([0.8, YC, hz])], clamp(inv(T('hold') - 0.05, T('hold') + 0.5, t)), 6, YEL, { alpha: fade(t, T('hold') - 0.05, T('plastic') + 0.2, 0.2), head: true });
    holeRing(ctx, t, T('hold') + 0.15, T('plastic') + 0.2, 2.4, 0.25); holeRing(ctx, t, T('hold') + 0.25, T('plastic') + 0.2, 2.4, -0.25);
    callout(ctx, t, T('hold') - 0.05, T('plastic') + 0.4, 'pins through the holes', W / 2 - 60, 1300, pin[0], pin[1], { size: 44, below: true });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'FACTORY GRIP', W / 2, 300, 120, { hi: [8, 9, 10, 11] }); },
};
// "And they let you lock a plug, with a tiny padlock." Padlock through both holes, swinging
RLKIT.scenes.lock = {
  sfx(sc, S) { S('padlock', T('padlock') + 0.05); S('blip', T('lock a plug')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const sw = 0.25 * Math.sin((t - sc.T.at) * 4.2) * Math.exp(-(t - sc.T.at) * 0.6);
    // low angle under the plug from the left (the padlock in the lower third), rising push on "padlock"
    const c = kcam(t, [[sc.T.at, [-4.2, -0.6, 5.4], [0.0, 0.42, 2.1], 32, 0.01], [T('padlock') - 0.1, [-3.0, -0.2, 4.6], [0.0, 0.42, 2.05], 31, 0.01],
      [sc.T.end + 0.3, [-2.5, 0.55, 4.3], [0.0, 0.42, 2.05], 31, 0.01]]);
    return { cam: add3c(c, shake(t, T('padlock') + 0.05, 0.025)), P: P(t, { dz: 2.4, nowall: 0, lock: 1, swing: sw }) }; },
  ui(ctx, sc, t) { const hz = 0.1 + 2.4 + HOLEZ;
    glowLine(ctx, [proj([-0.45, YC, hz]), proj([0.45, YC, hz])], clamp(inv(T('lock a plug') - 0.05, T('lock a plug') + 0.5, t)), 6, YEL, { alpha: fade(t, T('lock a plug') - 0.05, sc.T.end + 0.2, 0.2) });
    holeRing(ctx, t, T('lock a plug'), T('padlock') + 0.6, 2.4, -0.25); holeRing(ctx, t, T('lock a plug') + 0.12, T('padlock') + 0.6, 2.4, 0.25);
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'LOCK IT OUT', W / 2, 300, 120, { hi: [0, 1, 2, 3] }); },
};
// "Some people think they save metal. Nobody has proven that." Low orbit, grey NOT PROVEN stamp (jet-spiral myth style)
RLKIT.scenes.metal = {
  sfx(sc, S) { S('blip', T('save metal')); S('stamp', T('Nobody')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const a = -0.5 + 0.8 * k, r = 6.0 - 0.6 * k; return { cam: add3c(cam([r * Math.sin(a), 0.2, 2.4 + r * Math.cos(a)], [0.0, 0.95, 2.0], 34, 0.012, -0.03), shake(t, T('Nobody'), 0.03)), P: P(t, { dz: 2.4 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, T('Nobody') - 0.45, 'SAVES METAL?', W / 2, 300, 120, { stagger: 0.03 });
    stamp(ctx, t, T('Nobody') - 0.02, sc.T.end + 0.2, 'NOT PROVEN', W / 2, 330, { size: 110, col: GREY, rot: -0.05 }); },
};
// "It's a hole that outlived its first job." Push back into the opening close-up so the replay loops
RLKIT.scenes.end = {
  sfx(sc, S) { S('ding', T('outlived')); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.2, DURATION); const dz = lerp(2.4, DZ0, k);
    return { cam: cam(lerp3([3.6, 1.6, 5.4], ECU0.pos, k), lerp3([0.0, 0.7, 2.4], ECU0.tgt, k), 34, 0.01 * k), P: P(t, { dz, glow: 0.6 * k }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.1, DURATION - 1.0, 'IT OUTLIVED', W / 2, 270, 104, { bar: false, hi: [3, 4, 5, 6, 7, 8, 9, 10] });
    kinetic(ctx, t, T('outlived') + 0.1, DURATION - 1.0, 'ITS FIRST JOB', W / 2, 400, 104, { stagger: 0.025 }); },
};
