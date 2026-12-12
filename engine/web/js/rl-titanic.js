// Real kit: "The Titanic Is Being Eaten" (shorts/titanic-eaten). Two worlds in one raymarcher:
//  uScene 0  the wreck, 3.8 km down: the bow of the Titanic ploughed into the seabed (plated hull with strake seams, portholes,
//            anchors, forecastle gear, railings, fallen foremast), hanging rusticles, an ROV whose lamps cut visible beams through
//            the water (HAS_VOLUME: absorption + in-scatter + silt puffs + drifting rust dust), a railing section that breaks off,
//            and a decay control that erodes and collapses the whole ship into a rust stain.
//  uScene 1  the microscope: pitted steel, a porous rust crust (gyroid sponge), rod-shaped bacteria with flagella.
// Model scale (wreck): 1 unit = 10 m. Illustrative, not a survey model.
'use strict';
RLKIT.accent = '#7df9e6';
RLKIT.spp = 12;
RLKIT.shutter = 0.5;
RLKIT.expo = 1.6;
RLKIT.look = { bloom: 0.5, vig: 0.3, grain: 0.02, sat: 1.06, fill: 7.0, backdrop: [0.0, 0.0, 0.0] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 220
#define HAS_VOLUME
// uP: 0 t, 1 lights, 2 surface (descent), 3 decay, 4 rail gap, 5 silt puff, 6 rust dust, 7 rov, 8 stain, 9 rusticle growth, 10 -, 11 hero flagella
// wreck uV: 0 lamp pos, 1 lamp dir + power, 2 camera light pos + power, 3 rail piece pos + tilt, 4 silt pos + radius, 5 rov pos + yaw
// micro uV[0..11]: bacterium x, z, cos(yaw), sin(yaw)
const float RR = 14.0, ZC = -6.1, DECK = 1.9, SMID = 4.90;
const int NLIGHT = 3;
vec3 wabs(float d){ return exp(-d*vec3(0.15, 0.04, 0.03)); }
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  if (uScene == 1){
    if (i == 0){ L = normalize(vec3(0.5, 0.8, 0.45)); col = vec3(2.5, 2.4, 2.1); dist = 20.0; soft = 10.0; }
    else if (i == 1){ L = normalize(vec3(-0.7, 0.35, -0.5)); col = vec3(0.3, 1.1, 1.2); dist = 20.0; soft = 8.0; }
    else { L = normalize(vec3(-0.3, 0.3, 0.9)); col = vec3(0.55, 0.5, 0.42); dist = 20.0; soft = 8.0; }
    return;
  }
  if (i == 0){
    vec3 v = uV[0].xyz - p; dist = length(v); L = v/dist;
    float spot = smoothstep(0.78, 0.95, dot(-L, normalize(uV[1].xyz)));
    col = vec3(1.0, 0.97, 0.88)*uV[1].w*spot/(0.25 + 0.10*dist*dist)*wabs(dist); soft = 12.0;
  } else if (i == 1){
    vec3 v = uV[2].xyz - p; dist = length(v); L = v/dist;
    col = vec3(0.92, 1.0, 1.0)*uV[2].w/(0.5 + 0.06*dist*dist)*wabs(dist*0.6); soft = 10.0;
  } else { L = normalize(vec3(-0.35, 0.85, 0.4)); col = vec3(0.10, 0.22, 0.30)*(uP[1] + 3.0*uP[2]); dist = 30.0; soft = 8.0; }
}
vec3 ambient(vec3 n){
  if (uScene == 1) return vec3(0.02, 0.06, 0.065)*(0.6 + 0.4*n.y);
  return vec3(0.010, 0.028, 0.042)*(0.6 + 0.4*n.y)*(0.35 + 0.65*uP[1]) + vec3(0.02, 0.07, 0.11)*uP[2];
}
vec3 env(vec3 d){
  if (uScene == 1){
    vec3 c = mix(vec3(0.012, 0.06, 0.07), vec3(0.04, 0.2, 0.22), smoothstep(-0.2, 0.8, d.y));
    c += vec3(0.05, 0.16, 0.15)*smoothstep(0.55, 0.8, fbm3(d*3.0 + 2.0, 3));
    if (BOUNCE == 1) c += vec3(1.8)*smoothstep(0.8, 0.9, dot(d, normalize(vec3(0.5, 0.8, 0.45))));
    return c;
  }
  vec3 deep = vec3(0.003, 0.014, 0.026)*(1.0 + 1.5*smoothstep(-0.2, 0.9, d.y));
  vec3 surf = mix(vec3(0.01, 0.09, 0.2), vec3(0.16, 0.6, 0.85), smoothstep(-0.3, 1.0, d.y));
  return mix(deep, surf, uP[2]);
}
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
// ---- hull form: plan view = two circular arcs meeting at the stem, parallel sides aft of ZC; beam flares with height
float halfW(float y){ return 1.4*(0.70 + 0.30*pow(smoothstep(0.0, 1.9, y), 1.5)); }
float sideD(vec3 p, float w){ return length(vec2(abs(p.x) + (RR - w), max(p.z - ZC, 0.0))) - RR; }
float arcS(vec3 p, float w){ return p.z > ZC ? RR*atan(p.z - ZC, abs(p.x) + (RR - w)) : p.z - ZC; }
float deckY(float z){ return DECK + 0.14*smoothstep(-4.5, 0.0, z); }
float footD(vec3 p){ return max(sideD(p, 1.0), -(p.z + 10.5)); }
float seaH(vec3 p){
  float f = footD(p), D = uP[3];
  float h = 0.09*fbm3(vec3(p.xz*0.8, 0.0), 3) + 0.006*sin(p.x*17.0 + 3.0*sin(p.z*5.0));
  h += 0.3*exp(-max(f, 0.0)*1.5)*(1.0 - 0.55*D);                                              // mud ploughed up around the bow
  h += D*D*0.2*smoothstep(0.35, -0.7, f)*(0.4 + fbm3(vec3(p.xz*2.2, 5.0), 3));                // what is left: a low mound of rust
  return h;
}
float seamG(vec3 q, float s){
  float row = floor(q.y/0.17);
  float seam = (0.5 - abs(fract(q.y/0.17) - 0.5))*0.17;
  float butt = (0.5 - abs(fract(s/0.85 + h1(row)*7.0) - 0.5))*0.85;
  return min(seam, butt);
}
float hullD(vec3 q, out float dl, out float s){
  float w = halfW(q.y); dl = sideD(q, w); s = arcS(q, w);
  float d = max(dl, q.y - deckY(q.z));
  d = max(d, -(q.z + 10.5) + 0.35*sin(q.x*3.1)*sin(q.y*4.3));                                  // torn end where the ship broke
  if (d < 0.1 && d > -0.14){
    if (dl > -0.06) d += 0.006*smoothstep(0.014, 0.0, seamG(q, s));                           // strake seams + butt joints
    d -= 0.02*(fbm3(q*vec3(7.0, 5.0, 7.0), 3) - 0.38);                                        // rust crust
    if (abs(dl) < 0.08 && q.z < -0.85){                                                       // two rows of portholes
      float row = q.y > 1.22 ? 1.47 : 1.0;
      float c = (fract(s/0.27) - 0.5)*0.27;
      float hole = length(vec2(c, q.y - row)) - 0.034;
      d = max(d, -max(hole, -(dl + 0.07)));
    }
  }
  return d*0.85;
}
float railsD(vec3 q, float dlD, float s){
  float yy = q.y - deckY(q.z);
  float bound = max(abs(dlD + 0.03) - 0.05, max(-yy, yy - 0.2));
  if (bound > 0.03) return bound;
  float d;
  if (q.z > -0.9) d = max(abs(dlD + 0.03) - 0.012, max(-yy, yy - 0.13));                      // solid plating round the stem
  else {
    float ry = clamp(floor(yy/0.055 + 0.5), 1.0, 3.0)*0.055;
    float dr = length(vec2(dlD + 0.03, yy - ry)) - 0.006;
    float sc = (fract(s/0.16) - 0.5)*0.16;
    float dp = max(length(vec2(dlD + 0.03, sc)) - 0.0075, max(-yy, yy - 0.172));
    d = min(dr, dp);
    if (uP[4] > 0.5 && q.x < 0.0) d = max(d, 0.225 - abs(s - SMID));                          // the section that fell in 2024
  }
  return d;
}
float rusticleRow(vec3 q, float yTop, float w, float seed, float maxL){
  float dlT = sideD(q, w), yr = yTop - q.y;
  maxL *= 1.0 + 0.7*uP[9];
  float bound = max(max(abs(dlT - 0.015) - 0.045, -yr - 0.02), yr - maxL - 0.02);
  if (bound > 0.03) return bound;
  float s = arcS(q, w), cw = 0.036, ci = floor(s/cw), d = 1e3;
  for (int k = -1; k <= 1; k++){
    float c = ci + float(k), r = h1(c*13.0 + seed);
    float cl = smoothstep(0.25, 0.75, noise3(vec3(c*0.11, seed, 3.0)));                          // clusters along the hull
    if (r > 0.12 + 0.88*cl) continue;
    float r2 = h1(c*29.0 + seed + 5.0);
    float L = maxL*(0.1 + 0.9*r2*r2)*(0.35 + 0.65*cl);
    float u = s - (c + 0.5 + 0.7*(h1(c*7.0 + seed) - 0.5))*cw + 0.003*sin(yr*23.0 + c*2.0);
    float t = clamp(yr/L, 0.0, 1.0);
    float rad = (0.0045 + 0.011*r2*r2)*pow(1.0 - 0.9*t, 0.8)*(0.85 + 0.3*noise3(vec3(c*3.1, q.y*70.0, seed)));
    float dd = length(vec2(u, dlT - 0.014 - 0.008*t)) - rad - 0.0035*(noise3(q*85.0) - 0.5);
    d = min(d, max(dd, max(-yr - 0.012, yr - L)));
  }
  return SHADOWING ? d*0.6 : min(d*0.6, 0.03);
}
float gearD(vec3 q){
  vec3 g = vec3(q.x, q.y - deckY(q.z), q.z);
  float d = sdCap(g, vec3(0.0, 0.05, -4.6), vec3(0.0, 1.7, -9.6), 0.065);                    // fallen foremast
  d = min(d, sdCap(g, vec3(0.0, 0.72, -6.6), vec3(0.0, 0.72, -6.6), 0.12));                   // crow's nest
  float b = max(g.y - 0.55, -0.06 - g.y);
  if (b > 0.05) return min(d, b);
  vec3 c = vec3(abs(g.x), g.y, g.z);
  d = min(d, sdCyl(g - vec3(0.0, 0.16, -0.42), 0.03, 0.16));                                  // bow crane
  d = min(d, sdCap(g, vec3(0.0, 0.3, -0.42), vec3(0.0, 0.47, -0.04), 0.022));
  d = min(d, sdRCyl(g - vec3(0.0, 0.03, -0.42), 0.075, 0.03, 0.01));
  d = min(d, sdRCyl(c - vec3(0.3, 0.07, -1.55), 0.075, 0.07, 0.02));                          // capstans
  d = min(d, sdRCyl(c - vec3(0.3, 0.15, -1.55), 0.095, 0.016, 0.008));
  d = min(d, sdRCyl(g - vec3(0.0, 0.08, -1.1), 0.09, 0.08, 0.02));
  d = min(d, sdRCyl(g - vec3(0.0, 0.17, -1.1), 0.11, 0.016, 0.008));
  vec3 bo = c - vec3(0.78, 0.06, -2.7); bo.z = abs(bo.z) - 0.07;                              // bollards
  d = min(d, sdRCyl(bo, 0.035, 0.06, 0.01));
  d = min(d, sdBox(c - vec3(0.78, 0.008, -2.7), vec3(0.06, 0.008, 0.13)));
  vec3 b2 = c - vec3(0.55, 0.06, -1.95); b2.z = abs(b2.z) - 0.06;
  d = min(d, sdRCyl(b2, 0.03, 0.06, 0.01));
  float cz = (fract(g.z/0.075) - 0.5)*0.075;                                                  // anchor chains
  float link = length(vec3(c.x - 0.17, (g.y - 0.02)*1.5, cz*0.85)) - 0.024;
  d = min(d, max(link*0.65, abs(g.z + 1.9) - 1.15));
  d = min(d, max(abs(g.z + 3.3 + 0.3*c.x) - 0.012, max(g.y - 0.16, c.x - 1.15))*0.9);         // breakwater
  float hatch = max(sdBox(g - vec3(0.0, 0.05, -2.35), vec3(0.3, 0.05, 0.22)), -sdBox(g - vec3(0.0, 0.08, -2.35), vec3(0.26, 0.1, 0.18)));
  return min(d, hatch);
}
float anchorD(vec3 q, float dl, float s){
  float u = s - 5.27;
  float bound = max(max(abs(u) - 0.22, abs(q.y - 1.33) - 0.33), abs(dl - 0.03) - 0.07);
  if (bound > 0.04) return bound;
  float d = sdBox(vec3(u, q.y - 1.33, dl - 0.03), vec3(0.02, 0.2, 0.02));
  d = min(d, sdBox(vec3(u, q.y - 1.12, dl - 0.035), vec3(0.15, 0.028, 0.03)));
  d = min(d, sdBox(vec3(abs(u) - 0.15, q.y - 1.19, dl - 0.035), vec3(0.025, 0.09, 0.028)));
  d = min(d, length(vec2(length(vec2(u, q.y - 1.56)) - 0.06, dl - 0.01)) - 0.02);
  return d*0.8;
}
vec2 rovD(vec3 p){
  vec3 q = p - uV[5].xyz; float cy = cos(uV[5].w), sy = sin(uV[5].w);
  q = vec3(cy*q.x - sy*q.z, q.y, sy*q.x + cy*q.z);                                            // local +z = forward
  float bb = sdBox(q, vec3(0.26, 0.2, 0.32)); if (bb > 0.1) return vec2(bb, 7.0);
  vec2 r = vec2(sdBox(q - vec3(0.0, 0.07, 0.0), vec3(0.15, 0.045, 0.22)) - 0.02, 6.0);
  vec3 k = q; k.x = abs(k.x) - 0.15;
  float fr = sdBox(k - vec3(0.0, -0.13, 0.0), vec3(0.012, 0.012, 0.24));
  vec3 k2 = k; k2.z = abs(k2.z) - 0.2; fr = min(fr, sdBox(k2 - vec3(0.0, -0.05, 0.0), vec3(0.012, 0.09, 0.012)));
  fr = min(fr, sdBox(q - vec3(0.0, -0.04, -0.01), vec3(0.11, 0.05, 0.17)) - 0.01);
  vec3 th = q; th.x = abs(th.x) - 0.2; fr = min(fr, sdCyl((th - vec3(0.0, -0.02, -0.12)).xzy, 0.04, 0.05));
  fr = min(fr, length(q - vec3(0.0, -0.04, 0.2)) - 0.05);
  fr = min(fr, sdCap(q, vec3(0.0, 0.1, -0.2), vec3(0.0, 0.5, -0.9), 0.008));                  // tether
  r = opU(r, vec2(fr, 7.0));
  vec3 l = q; l.x = abs(l.x) - 0.09;
  return opU(r, vec2(sdCyl((l - vec3(0.0, -0.03, 0.235)).xzy, 0.032, 0.025), 8.0));
}
float pieceD(vec3 p){
  vec3 w = p - uV[3].xyz;
  float lx = dot(w.xz, vec2(0.343, 0.939)), lz = dot(w.xz, vec2(-0.939, 0.343));
  float ct = cos(uV[3].w), st = sin(uV[3].w);
  vec3 q = vec3(lx, ct*w.y + st*lz, -st*w.y + ct*lz);
  float bb = sdBox(q - vec3(0.0, 0.09, 0.0), vec3(0.26, 0.12, 0.04)); if (bb > 0.05) return bb;
  float ry = clamp(floor(q.y/0.055 + 0.5), 1.0, 3.0)*0.055;
  float dr = max(length(vec2(q.z, q.y - ry)) - 0.006, abs(q.x) - 0.225);
  float sc = (fract(q.x/0.15 + 0.5) - 0.5)*0.15;
  float dp = max(max(length(vec2(q.z, sc)) - 0.0075, max(-q.y, q.y - 0.172)), abs(q.x) - 0.23);
  return min(dr, dp);
}
vec2 mapWreck(vec3 p){
  vec2 res = vec2((p.y - seaH(p))*0.7, 1.0);
  float D = uP[3];
  float SY = 1.0 - 0.84*smoothstep(0.3, 1.0, D);
  vec3 q = vec3(p.x, p.y/SY, p.z);
  float bb = sdBox(q - vec3(0.0, 1.5, -5.8), vec3(1.75, 2.3, 6.1));
  if (D < 0.999){
    if (bb > 0.3) res = opU(res, vec2(bb*SY, 2.0));
    else {
      float dl, s; float hull = hullD(q, dl, s);
      vec2 ship = vec2(hull, 2.0);
      float dlD = sideD(q, 1.4), sD = arcS(q, 1.4);
      ship = opU(ship, vec2(railsD(q, dlD, sD), 5.0));
      ship = opU(ship, vec2(gearD(q), 4.0));
      ship = opU(ship, vec2(anchorD(q, dl, s), 9.0));
      float ru = rusticleRow(q, deckY(q.z) - 0.02, 1.4, 1.0, 0.5);
      ru = min(ru, rusticleRow(q, 1.4, halfW(1.4), 40.0, 0.26));
      ru = min(ru, rusticleRow(q, 0.93, halfW(0.93), 80.0, 0.28));
      ship = opU(ship, vec2(ru, 3.0));
      if (D > 0.01){ float er = D*1.3 - 0.12 - fbm3(q*vec3(1.3, 1.8, 1.3) + 3.1, 3) + 0.9*D*(q.y - 1.0); ship.x = max(ship.x, er*0.5); }
      ship.x *= SY;
      res = opU(res, ship);
    }
  }
  if (uV[3].y > -50.0) res = opU(res, vec2(pieceD(p), 5.0));
  if (uP[7] > 0.5 && !SHADOWING) res = opU(res, rovD(p));
  return res;
}
float microTop(vec3 p){
  float m = fbm3(vec3(p.xz*0.5 + 4.0, 2.0), 3) + 0.5*smoothstep(-0.9, -2.6, p.z) + 0.35*smoothstep(1.0, 2.2, abs(p.x));
  return 1.5*smoothstep(0.52, 1.0, m);
}
float bactD(vec3 p, int i){
  vec4 b = uV[i]; vec3 w = p - vec3(b.x, 0.115, b.y);
  float lx = b.z*w.x + b.w*w.z, lz = -b.w*w.x + b.z*w.z;
  lz += 0.035*sin(lx*5.0 + uP[0]*3.0 + float(i)*1.7);
  float d = length(vec3(max(abs(lx) - 0.2, 0.0), w.y, lz)) - 0.1;
  if (i == 0 && uP[11] > 0.5){                                                                // flagella on the hero
    float xx = clamp(lx, -1.25, -0.28), a = -0.28 - xx;
    for (int k = 0; k < 5; k++){
      float ph = float(k)*1.257, th = (float(k) - 2.0)*0.33;
      float yc = 0.03 + 0.13*a*sin(a*6.0 - uP[0]*6.0 + ph) + 0.16*a*abs(sin(th*2.0 + 1.0));
      float zc = 0.13*a*cos(a*6.0 - uP[0]*6.0 + ph) + 0.55*a*sin(th);
      d = min(d, (length(vec3(lx - xx, w.y - yc, lz - zc)) - 0.013*(1.0 - 0.45*a))*0.5);
    }
  }
  d -= 0.016*fbm3(p*13.0 + float(i)*7.0, 3);
  return d*0.8;
}
vec2 mapMicro(vec3 p){
  float pit = 0.035*fbm3(vec3(p.xz*3.0, 1.0), 3);
  vec2 res = vec2((p.y - pit)*0.8, 20.0);
  float top = microTop(p);
  if (top > 0.01){
    vec3 g = p*6.5; float gy = dot(sin(g), cos(g.yzx));
    float cr = max((abs(gy) - 0.5)/6.5*0.55, (p.y - top - 0.06*fbm3(p*5.0, 2))*0.55);
    res = opU(res, vec2(cr, 21.0));
  }
  if (p.y < 0.75){
    for (int i = 0; i < 12; i++){ float d = bactD(p, i); if (d < res.x) res = vec2(d, 22.0 + float(i)*0.01); }
  } else res = opU(res, vec2(p.y - 0.6, 22.0));
  return res;
}
vec2 map(vec3 p){ return uScene == 1 ? mapMicro(p) : mapWreck(p); }
vec3 rustCol(vec3 q, float k){
  float a = fbm3(q*vec3(15.0, 1.6, 15.0), 4), b = fbm3(q*3.2 + 9.0, 3), c = fbm3(q*31.0, 2);
  vec3 col = mix(vec3(0.20, 0.075, 0.03), vec3(0.62, 0.27, 0.07), smoothstep(0.25, 0.75, a));
  col = mix(col, vec3(0.85, 0.5, 0.14), smoothstep(0.62, 0.9, b)*0.7*k);
  col = mix(col, vec3(0.07, 0.045, 0.035), smoothstep(0.55, 0.3, b)*0.6);
  return col*(0.75 + 0.5*c);
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (uScene == 1){
    if (id < 20.5){
      float near = 1e3; for (int i = 0; i < 12; i++) near = min(near, length(p.xz - uV[i].xy));
      float sc = fbm3(vec3(p.x*40.0, 1.0, p.z*3.0), 3);
      m.alb = mix(vec3(0.24, 0.27, 0.31), vec3(0.42, 0.45, 0.5), sc); m.rough = 0.32 + 0.3*fbm3(p*9.0, 2); m.metal = 0.2;
      float pitd = smoothstep(0.55, 0.3, fbm3(vec3(p.xz*3.0, 1.0), 3));
      float halo = smoothstep(0.55, 0.12, near)*(0.55 + 0.6*fbm3(p*14.0, 3));
      float rst = clamp(max(halo, pitd*0.7 + smoothstep(0.5, 0.75, fbm3(vec3(p.xz*1.3, 7.0), 3))), 0.0, 1.0);
      m.alb = mix(m.alb, rustCol(p*2.0, 1.0), rst); m.rough = mix(m.rough, 0.9, rst); m.metal *= 1.0 - rst;
      m.emit = vec3(1.0, 0.4, 0.06)*0.5*smoothstep(0.32, 0.1, near)*(0.5 + 0.5*sin(uP[0]*4.0 + near*30.0));
    } else if (id < 21.5){
      m.alb = rustCol(p*1.6, 1.0)*1.25; m.rough = 0.92; m.sss = 0.25; m.sssCol = vec3(1.0, 0.5, 0.2);
      m.alb = mix(m.alb, vec3(0.9, 0.62, 0.2), smoothstep(0.6, 0.85, fbm3(p*4.0, 3))*0.5);
    } else {
      float i = floor((id - 22.0)*100.0 + 0.5);
      float gr = fbm3(p*26.0 + i*3.0, 3);
      float sp2 = smoothstep(0.62, 0.7, fbm3(p*9.0 + i*5.0, 2));
      m.alb = mix(vec3(0.02, 0.15, 0.14), vec3(0.12, 0.42, 0.3), gr); m.alb = mix(m.alb, vec3(0.01, 0.07, 0.08), sp2); m.rough = 0.36; m.sss = 0.4; m.sssCol = vec3(0.3, 1.0, 0.65);
      m.emit = vec3(0.004, 0.035, 0.028)*(0.5 + gr);
      if (i < 0.5 && uP[11] > 0.5) m.emit *= 1.6;
    }
    return m;
  }
  float D = uP[3]; float SY = 1.0 - 0.84*smoothstep(0.3, 1.0, D);
  vec3 q = vec3(p.x, p.y/SY, p.z);
  if (id < 1.5){                                                                              // seabed
    float f = footD(p);
    float sp = fbm3(vec3(p.xz*7.0, 2.0), 3), big = fbm3(vec3(p.xz*0.9, 4.0), 3);
    m.alb = mix(vec3(0.20, 0.19, 0.165), vec3(0.36, 0.34, 0.29), big)*(0.8 + 0.4*sp); m.rough = 0.95;
    m.alb *= 1.0 - 0.5*smoothstep(0.72, 0.8, fbm3(vec3(p.xz*23.0, 1.0), 2));                  // dark specks and pebbles
    float stain = exp(-max(f, 0.0)*2.2)*(0.5 + 0.8*sp);
    stain = max(stain, uP[8]*smoothstep(0.25 + 0.5*sp, -0.15, f));
    stain = max(stain, D*smoothstep(0.5, -0.4, f)*(0.5 + sp));
    m.alb = mix(m.alb, rustCol(p*1.3, 1.0)*1.15, clamp(stain, 0.0, 1.0));
  } else if (id < 2.5){                                                                       // hull plating + deck
    float w = halfW(q.y), dl = sideD(q, w), s = arcS(q, w);
    bool deck = n.y > 0.6 && q.y > deckY(q.z) - 0.06;
    vec3 paint = q.y < 0.75 ? vec3(0.15, 0.03, 0.025) : vec3(0.022, 0.025, 0.032);
    float rs = smoothstep(0.3, 0.62, fbm3(q*vec3(4.0, 2.0, 4.0) + 2.0, 4) + 0.25*fbm3(q*vec3(20.0, 2.0, 20.0), 3));
    m.alb = mix(paint, rustCol(q, 1.0)*0.85, 0.2 + 0.8*rs); m.rough = mix(0.5, 0.95, rs);
    m.alb = mix(m.alb, vec3(0.42, 0.16, 0.04), 0.5*smoothstep(0.45, 0.8, fbm3(q*vec3(26.0, 1.1, 26.0) + 4.0, 3)));     // long vertical run-off streaks
    float g = seamG(q, s); m.alb *= 0.72 + 0.28*smoothstep(0.0, 0.025, g);                     // dirt in the seams
    m.alb = mix(m.alb, vec3(0.6, 0.28, 0.07), 0.35*smoothstep(0.05, 0.0, g)*fbm3(q*vec3(9.0, 30.0, 9.0), 2));   // bright streaks from seams
    if (dl < -0.03 && !deck) m.alb *= 0.15;                                                   // inside the portholes
    if (deck){
      float plank = smoothstep(0.0, 0.006, (0.5 - abs(fract(q.x/0.045) - 0.5))*0.045);
      vec3 wood = mix(vec3(0.16, 0.13, 0.10), vec3(0.3, 0.26, 0.2), fbm3(q*vec3(30.0, 5.0, 3.0), 3));
      m.alb = mix(mix(wood*(0.5 + 0.5*plank), rustCol(q, 1.0), 0.25 + 0.5*rs), vec3(0.02), step(abs(q.x), 0.26)*step(abs(q.z + 2.35), 0.18));
      m.rough = 0.9;
    }
    m.alb = mix(m.alb, rustCol(q*1.4, 1.0)*1.1, smoothstep(0.1, 0.6, D));
  } else if (id < 3.5){                                                                       // rusticles
    m.alb = rustCol(q*vec3(1.0, 0.5, 1.0) + 5.0, 1.0)*vec3(1.1, 0.95, 0.8); m.rough = 0.92;
    m.alb = mix(m.alb, vec3(0.75, 0.33, 0.06), 0.45*smoothstep(0.5, 0.8, fbm3(q*vec3(9.0, 3.0, 9.0), 3)));
  } else if (id < 4.5){ m.alb = mix(vec3(0.07, 0.07, 0.075), rustCol(q*1.7 + 3.0, 1.0), 0.75); m.rough = 0.85; }
  else if (id < 5.5){ m.alb = rustCol(p*2.3 + 1.0, 1.0)*1.3; m.rough = 0.8; }
  else if (id < 6.5){ m.alb = vec3(0.95, 0.72, 0.06)*(0.85 + 0.3*fbm3(p*40.0, 2)); m.rough = 0.45;
    vec3 l = p - uV[5].xyz; if (abs(l.y - 0.07) < 0.012) m.alb = vec3(0.05); }
  else if (id < 7.5){ m.alb = vec3(0.07, 0.075, 0.085); m.rough = 0.35; }
  else if (id < 8.5){ m.alb = vec3(0.9); m.emit = vec3(1.0, 0.96, 0.85)*14.0*uV[1].w/9.0; }
  else { m.alb = mix(vec3(0.06, 0.06, 0.065), rustCol(q*2.0, 1.0), 0.6); m.rough = 0.8; }
  return m;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uScene == 1) return vec4(0.0, 0.0, 0.0, 1.0);
  float T = min(tmax, 20.0); const int N = 18; float dt = T/float(N);
  vec3 sc = vec3(0.0); float tr = 1.0;
  vec3 ldir = normalize(uV[1].xyz);
  for (int i = 0; i < N; i++){
    float t = (float(i) + jit)*dt; vec3 p = ro + rd*t;
    float den = 0.55 + 0.9*fbm3(p*0.8 + vec3(0.0, -uP[0]*0.03, uP[0]*0.02), 2);
    vec3 v = uV[0].xyz - p; float d0 = length(v);
    float spot = smoothstep(0.78, 0.95, dot(-v/d0, ldir));
    vec3 Li = vec3(1.0, 0.97, 0.88)*uV[1].w*spot/(0.25 + 0.10*d0*d0)*wabs(d0);
    float d2 = length(uV[2].xyz - p);
    Li += vec3(0.92, 1.0, 1.0)*uV[2].w/(0.5 + 0.06*d2*d2)*wabs(d2*0.6)*0.1;
    vec3 amb = mix(vec3(0.005, 0.026, 0.042)*(0.4 + uP[1]), vec3(0.05, 0.32, 0.55)*(0.5 + 0.7*smoothstep(-2.0, 9.0, p.y)), uP[2]);
    float dd = (0.04 + 0.32*uP[2])*den; vec3 alb = vec3(0.5, 0.78, 0.9);
    if (uP[5] > 0.001){
      vec3 sp = p - uV[4].xyz; float puff = uP[5]*exp(-dot(sp, sp)/(uV[4].w*uV[4].w))*(0.3 + 1.4*fbm3(p*5.0 - vec3(0.0, uP[0]*0.25, 0.0), 3));
      dd += puff*1.1; alb = mix(alb, vec3(0.7, 0.55, 0.4), clamp(puff*3.0, 0.0, 1.0));
    }
    if (uP[6] > 0.001){
      float du = uP[6]*smoothstep(1.3, 0.0, abs(abs(p.x) - 1.55))*smoothstep(2.6, 0.6, p.y)*smoothstep(-8.0, -5.0, p.z);
      du *= pow(fbm3(p*2.4 + vec3(uP[0]*0.22, uP[0]*0.08, -uP[0]*0.1), 3), 2.6)*2.2;
      dd += du; alb = mix(alb, vec3(1.0, 0.45, 0.1)*2.5, clamp(du*4.0, 0.0, 1.0));
    }
    sc += tr*(min(Li, vec3(3.0))*alb*0.11 + amb)*dd*dt;
    tr *= exp(-dd*dt);
  }
  return vec4(sc, tr);
}
`;

// ---------------------------------------------------------------- JS
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const AQ = RLKIT.accent, RUST = '#ff9d4d';
function cam(pos, tgt, fov = 35, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hh = (x) => { const s = Math.sin(x * 127.1) * 43758.5453; return s - Math.floor(s); };
// rail edge on the port side at arc length SMID (see GLSL): point + tangent
const PIECE0 = [-0.551 + 0.939 * 0.03, 2.014, -1.3 - 0.343 * 0.03], PN = [-0.939, 0.343];
// wreck uniforms. o: lights, surf, decay, gap, silt, dust, rov [x,y,z], aim [x,y,z], power, camLight [x,y,z], camPower, piece [x,y,z,tilt], siltAt [x,y,z,r], stain, grow
function WK(t, o = {}) {
  const rp = o.rov || [-1.4, 2.7, 2.4], aim = o.aim || [0, 1.6, -0.6];
  const bob = [0.03 * Math.sin(t * 0.9), 0.04 * Math.sin(t * 1.3 + 1), 0.03 * Math.cos(t * 0.7)];
  const r = v3.add(rp, bob), d = v3.norm(v3.sub(aim, r)), yaw = Math.atan2(d[0], d[2]);
  const lamp = v3.add(r, v3.mul(d, 0.36));
  const cl = o.camLight || [0, 3, 6];
  const pc = o.piece || [0, -99, 0, 0], sa = o.siltAt || [0, 0, 0, 0.5];
  return {
    P: [t, o.lights ?? 1, o.surf ?? 0, o.decay ?? 0, o.gap ?? 0, o.silt ?? 0, o.dust ?? 0, o.rov === null ? 0 : 1, o.stain ?? 0, o.grow ?? 0, 0, 0],
    V: [[...lamp, 0], [...d, (o.power ?? 9) * (o.lights ?? 1)], [...cl, (o.camPower ?? 5) * (o.lights ?? 1)], pc, sa, [...r, yaw]],
    id: 0,
  };
}
// lamps striking up: a couple of flickers, then steady
const strike = (t, t0) => { const d = t - t0; if (d < 0) return 0; if (d > 0.5) return 1; return clamp(d / 0.5) * (0.55 + 0.45 * Math.sign(Math.sin(d * 70))) * (d < 0.3 ? 0.8 : 1); };

// bacteria: slow crawl + wiggle
const BACT = Array.from({ length: 12 }, (_, i) => ({
  x: i === 0 ? 0.05 : (hh(i * 3.1) - 0.5) * 1.9, z: i === 0 ? 0.35 : -1.15 + hh(i * 7.7) * 1.9, yaw: i === 0 ? 0.35 : hh(i * 1.9) * TAU, sp: 0.03 + 0.05 * hh(i * 5.3) }));
function bact(t) {
  return BACT.map((b, i) => { const yaw = b.yaw + 0.25 * Math.sin(t * 0.8 + i * 2.1), c = Math.cos(yaw), s = Math.sin(yaw), d = b.sp * (t - 13) * (i === 0 ? 0.4 : 1);
    return [b.x + c * d, b.z + s * d, c, s]; });
}
function MC(t, o = {}) { return { P: [t, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, o.hero ?? 0], V: bact(t), id: 1 }; }

// ---- 2D: scrims, marine snow, shared bits
RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, 'rgba(0,6,12,0.62)'); g.addColorStop(1, 'rgba(0,6,12,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 600);
  const b = ctx.createLinearGradient(0, 1370, 0, 1700); b.addColorStop(0, 'rgba(0,6,12,0)'); b.addColorStop(0.5, 'rgba(0,6,12,0.6)'); b.addColorStop(1, 'rgba(0,6,12,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1370, W, 330);
};
let DIVE0 = 2.7;
RLKIT.ui = (ctx, t) => {
  const sc = sceneAt(RL.scenes, t), micro = sc.type === 'bacteria' || sc.type === 'named';
  const k = clamp((t - DIVE0) / 2.9), off = t < DIVE0 ? 0 : 2600 * 2.9 * (k - k * k / 2), speed = t < DIVE0 || k >= 1 ? 0 : 2600 * (1 - k);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (micro ? 26 : 90); i++) {
    const z = 0.3 + 0.7 * hh(i * 2.3), x = ((hh(i * 7.1) * W * 1.2 - t * 14 * z + 40 * Math.sin(t * 0.4 + i)) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * 0.1;
    const y = (((hh(i * 3.3 + 1) * (H + 200) + t * 22 * z - off * z) % (H + 200)) + (H + 200)) % (H + 200) - 100;
    const a = (micro ? 0.16 : 0.3) * z * (0.6 + 0.4 * Math.sin(t * 1.7 + i * 4.0)), r = (micro ? 5 : 1.6) + 3.2 * z * z;
    ctx.fillStyle = micro ? `rgba(160,255,230,${a})` : `rgba(190,235,255,${a})`;
    if (speed > 40) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = r * 1.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + speed * z * 0.035); ctx.stroke(); }
    else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
};
function chip(ctx, t, t0, t1, s, x, y, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.4, t))), size = o.size ?? 40;
  ctx.save(); ctx.globalAlpha *= a; font(ctx, size, 700); ctx.letterSpacing = '3px';
  const w = ctx.measureText(s).width + size * 1.3, h = size * 1.75;
  ctx.translate(x, y + (1 - k) * 30);
  ctx.fillStyle = 'rgba(4,16,24,0.72)'; ctx.strokeStyle = o.col ?? AQ; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = o.col ?? AQ; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 3);
  ctx.restore();
}

// ---------------------------------------------------------------- scenes
const HOOK_A = [2.5, 0.85, 5.3], HOOK_B = [1.8, 1.05, 4.5], HOOK_T = [0.0, 1.45, -0.9];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('sonar', 0.02); S('groan', 0.25, { gain: -5 }); S('stamp', T('eaten') + 0.05); S('bubbles', 1.2, { gain: -8 }); },
  gl(sc, t) { const k = E(t, 0, sc.T.end + 0.6), L = strike(t, 0.04);
    const w = WK(t, { lights: 0.25 + 0.75 * L, rov: lerp3([-1.7, 2.9, 2.3], [-0.8, 2.75, 1.9], k), aim: lerp3([-0.3, 1.9, -0.4], [0.15, 1.6, -1.0], k), power: 18, camLight: [2.8, 2.4, 5.2], camPower: 6.5 });
    return { cam: cam(lerp3(HOOK_A, HOOK_B, k), HOOK_T, 36, 0.0, 0.02), ...w }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, 0.05, sc.T.end, 'THE TITANIC', W / 2, 280, 124, { bar: false, stagger: 0.03 });
    kinetic(ctx, t, T('being') - 0.1, sc.T.end, 'IS BEING EATEN', W / 2, 410, 112, { col: RUST, barCol: RUST, stagger: 0.028 });
    chip(ctx, t, T('Right') - 0.05, sc.T.end, 'RIGHT NOW', W / 2, 520, { size: 38 });
  },
};
RLKIT.scenes.depth = {
  prep(sc) { DIVE0 = sc.T.at; },
  sfx(sc, S) { S('dive', sc.T.at); S('blip', T('four') - 0.05); S('stamp', T('down') + 0.1); S('sonar', T('pitch-black') + 0.2, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.at + 3.0), k2 = E(t, sc.T.at, sc.T.end + 0.5), L = strike(t, T('pitch-black') + 0.35);
    const w = WK(t, { surf: 1 - k, lights: L, rov: [-1.2, 3.3, 1.6], aim: [0.0, 1.7, -1.2], power: 10, camLight: [1.0, 5.0, 5.0], camPower: 5 });
    return { cam: cam(lerp3([0.6, 8.8, 5.6], [0.9, 3.9, 6.6], k2), lerp3([0, 3.0, -1.0], [0, 1.2, -1.4], k2), 36), ...w }; },
  ui(ctx, sc, t) {
    const t0 = sc.T.at + 0.1, t1 = sc.T.end + 0.1, dur = 2.9, k = ease.inOut(clamp(inv(t0, t0 + dur, t)));
    counter(ctx, t, t0, t1, 0, 3800, W / 2, 300, 150, (v) => Math.round(v / 10) * 10 === 3800 ? '3,800 m' : fmtInt(Math.round(v / 10) * 10) + ' m', { dur, label: 'below the surface' });
    const a = fade(t, t0, t1, 0.3); if (a > 0) {                                              // depth gauge down the left edge
      ctx.save(); ctx.globalAlpha *= a; const x = 96, y0 = 560, y1 = 1290;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
      for (let i = 0; i <= 19; i++) { const y = lerp(y0, y1, i / 19), big = i % 5 === 0; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (big ? 34 : 16), y); ctx.stroke();
        if (big) shadowText(ctx, i === 0 ? '0' : `${i / 5} km`, x + 48, y, 30, '#fff', { weight: 600, align: 'left' }); }
      const ym = lerp(y0, y1, k); ctx.fillStyle = AQ; ctx.shadowColor = AQ; ctx.shadowBlur = 18; ctx.beginPath(); ctx.moveTo(x - 8, ym); ctx.lineTo(x - 40, ym - 18); ctx.lineTo(x - 40, ym + 18); ctx.fill();
      ctx.restore(); }
    chip(ctx, t, T('freezing') - 0.05, t1, 'NEAR FREEZING', W / 2 - 210, 470, { size: 34 });
    chip(ctx, t, T('pitch-black') - 0.05, t1, 'NO SUNLIGHT', W / 2 + 220, 470, { size: 34 });
  },
};
RLKIT.scenes.closer = {
  sfx(sc, S) { S('groan', sc.T.at + 0.2, { gain: -8 }); S('riser', T('See') - 0.45); S('blip', T('icicles')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    const w = WK(t, { rov: lerp3([-3.0, 2.7, 0.2], [-2.7, 2.5, -1.2], k), aim: lerp3([-0.7, 1.7, -1.8], [-0.95, 1.6, -2.8], k), power: 3.2, camLight: lerp3([-3.3, 2.2, 1.8], [-2.5, 2.0, 0.2], k), camPower: 1.1 });
    return { cam: cam(lerp3([-3.1, 1.8, 1.1], [-2.05, 1.7, -0.9], k), lerp3([-0.7, 1.6, -2.0], [-0.95, 1.62, -2.8], k), 35, 0.004), ...w }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('See') - 0.1, 'LOOK CLOSER', W / 2, 300, 110, { stagger: 0.03 });
    kinetic(ctx, t, T('See') - 0.05, sc.T.end, 'RUSTY ICICLES?', W / 2, 300, 104, { col: RUST, barCol: RUST, stagger: 0.028 });
    pin3(ctx, t, T('icicles') - 0.1, sc.T.end + 0.2, [-0.9, 1.78, -2.3], 'hanging off the hull', { dx: -300, dy: 330, below: true, size: 36 });
  },
};
RLKIT.scenes.rusticle = {
  sfx(sc, S) { S('stamp', T('rusticles') + 0.05); S('ding', T('rusticles') + 0.4, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    const w = WK(t, { rov: [-2.7, 2.4, -1.5], aim: [-0.97, 1.7, -2.6], power: 2.4, camLight: [-2.0, 1.95, -1.3], camPower: 0.5 });
    return { cam: cam(lerp3([-1.85, 1.8, -1.65], [-1.65, 1.78, -1.9], k), [-0.97, 1.76, -2.6], 33, 0.005), ...w }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end + 0.15, 'RUSTICLES', W / 2, 300, 150, { col: RUST, barCol: RUST, stagger: 0.035 });
    title(ctx, t, T('rusticles') + 0.15, sc.T.end + 0.15, 'rust + icicles', W / 2, 420, 54, { weight: 600 });
  },
};
const MIC_A = [0.5, 2.3, 4.6], MIC_B = [0.7, 1.7, 3.8];
RLKIT.scenes.bacteria = {
  sfx(sc, S) { S('riser', sc.T.at - 0.35); S('squelch', T('bacteria')); S('squelch', T('feed'), { gain: -3 }); S('blip', T('iron') + 0.05); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    return { cam: cam(lerp3(MIC_A, MIC_B, k), [0.0, 0.12, -0.15], 34, 0.012), ...MC(t) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'BUILT BY', W / 2, 280, 96, { bar: false, stagger: 0.03 });
    kinetic(ctx, t, T('bacteria') - 0.12, sc.T.end, 'BACTERIA', W / 2, 410, 150, { stagger: 0.035 });
    const b = bact(t);
    if (t > T('feed') - 0.2) {                                                                // iron being pulled out of the steel
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const a = fade(t, T('feed') - 0.2, sc.T.end + 0.3);
      b.forEach((q, i) => { for (let j = 0; j < 5; j++) { const ph = (t * 0.7 + hh(i * 9 + j * 3.3)) % 1, ang = hh(i * 5 + j) * TAU, r = 0.5 * (1 - ph);
        const p = project([q[0] + Math.cos(ang) * r, 0.03 + 0.1 * ph, q[1] + Math.sin(ang) * r]); if (p[2] <= 0) continue;
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 15); g.addColorStop(0, `rgba(255,170,70,${0.9 * a * Math.sin(ph * Math.PI)})`); g.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, TAU); ctx.fill(); } });
      ctx.restore(); }
    pin3(ctx, t, T('iron') - 0.25, sc.T.end + 0.2, [0.75, 0.02, 0.75], "the ship's iron", { dx: -330, dy: 250, below: true, size: 38, col: RUST });
    title(ctx, t, sc.T.at + 0.3, sc.T.end, 'MICROSCOPE VIEW · ILLUSTRATION', W / 2, 520, 30, { weight: 600, ls: '4px', col: 'rgba(255,255,255,0.8)' });
  },
};
RLKIT.scenes.named = {
  sfx(sc, S) { S('ding', T('brand new')); S('stamp', T('named') + 0.1); S('squelch', sc.T.at + 0.4, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), b = bact(t)[0], a = 0.7 + 0.5 * k;
    return { cam: cam([b[0] + 2.0 * Math.sin(a), 0.85 - 0.15 * k, b[1] + 2.0 * Math.cos(a)], [b[0] - 0.25, 0.14, b[1] - 0.1], 33, 0.008), ...MC(t, { hero: 1 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('So') - 0.1, 'NEW TO SCIENCE', W / 2, 300, 100, { stagger: 0.028 });
    const t0 = T('So') - 0.05, a = fade(t, t0, sc.T.end + 0.2, 0.3);
    if (a > 0) { const k = ease.out(clamp(inv(t0, t0 + 0.5, t)));
      card(ctx, W / 2, 330 + (1 - k) * 30, 880, 250, a);
      ctx.save(); ctx.globalAlpha *= a;
      shadowText(ctx, 'Halomonas titanicae', W / 2, 295 + (1 - k) * 30, 78, '#fff', { weight: 400, font: 'DM Serif Display', maxW: 800 });
      shadowText(ctx, 'NAMED AFTER THE SHIP · 2010', W / 2, 392 + (1 - k) * 30, 36, AQ, { weight: 700, ls: '4px' });
      ctx.restore(); }
  },
};
RLKIT.scenes.kilos = {
  sfx(sc, S) { S('groan', sc.T.at + 0.1, { gain: -6 }); S('riser', T('more than') - 0.4); S('stamp', T('hundred') + 0.05); S('bubbles', T('of iron') + 0.2, { gain: -8 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4);
    const w = WK(t, { dust: E(t, sc.T.at - 0.3, sc.T.at + 1.2), rov: lerp3([3.0, 2.7, -0.4], [2.9, 2.5, -2.0], k), aim: lerp3([0.9, 1.4, -2.6], [1.1, 1.3, -3.8], k), power: 8, camLight: lerp3([3.9, 2.0, 0.8], [3.4, 1.9, -1.0], k), camPower: 3 });
    return { cam: cam(lerp3([3.7, 1.4, 0.3], [3.3, 1.5, -1.5], k), lerp3([0.9, 1.3, -2.6], [1.1, 1.3, -3.8], k), 36), ...w }; },
  ui(ctx, sc, t) {
    const t0 = T('more than') - 0.2, dur = T('hundred') - t0 + 0.25;
    counter(ctx, t, t0, sc.T.end + 0.2, 0, 100, W / 2, 300, 170, (v) => (v >= 99.5 ? '100+ kg' : Math.round(v) + ' kg'), { dur, label: 'of iron · every day', col: RUST, labelCol: '#fff' });
    chip(ctx, t, T('every') - 0.1, sc.T.end + 0.2, 'ESTIMATE: 130–200 KG A DAY', W / 2, 500, { size: 32 });
    const a = fade(t, sc.T.at + 0.2, sc.T.end + 0.2, 0.5); ctx.save(); ctx.globalCompositeOperation = 'lighter';     // rust flecks carried off by the current
    for (let i = 0; i < 70; i++) { const life = 2.6 + 2 * hh(i * 1.7), ph = ((t - sc.T.at) / life + hh(i * 4.1)) % 1, z = 0.4 + 0.6 * hh(i * 2.9);
      const x = 150 + hh(i * 6.3) * 520 + ph * (260 + 300 * z), y = 640 + hh(i * 8.9) * 640 - ph * 160 * z + 26 * Math.sin(ph * 7 + i);
      const al = a * 0.75 * Math.sin(ph * Math.PI) * z, r = 2 + 5 * z * z;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4); g.addColorStop(0, `rgba(255,150,60,${al})`); g.addColorStop(1, 'rgba(255,110,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
};
function pieceAt(t, tb) {   // the railing section: tips outward, then sinks to the mud
  const d = t - tb; if (d < 0) return null;
  const tip = Math.min(1, d / 0.55), fall = Math.max(0, d - 0.4), y = Math.max(0.16, PIECE0[1] - 0.05 - 1.9 * fall * fall / (0.35 + fall));
  const out = 0.1 * tip + 0.5 * (1 - Math.exp(-fall * 1.2)), landed = y <= 0.161;
  const tilt = landed ? 1.52 : 1.25 * ease.inOut(tip) + 0.9 * fall;
  return { p: [PIECE0[0] + PN[0] * out, y, PIECE0[2] + PN[1] * out, tilt], landed, y };
}
let LAND = 0;
RLKIT.scenes.railing = {
  prep(sc) { const tb = T('railing') - 0.15; LAND = tb + 2; for (let t = tb; t < tb + 4; t += 0.01) if (pieceAt(t, tb).landed) { LAND = t; break; } },
  sfx(sc, S) { S('stamp', sc.T.at + 0.12); S('creak', T('railing') - 0.25); S('thud', LAND); S('rumble', LAND + 0.05, { gain: -6 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.4), tb = T('railing') - 0.15, pc = pieceAt(t, tb), f = E(t, tb + 0.3, LAND + 0.2);
    const silt = t > LAND ? Math.min(1, (t - LAND) * 4) * Math.exp(-(t - LAND) * 0.35) : 0;
    const lp = pc ? pc.p : [0, -99, 0, 0];
    const w = WK(t, { gap: pc ? 1 : 0, piece: pc ? pc.p : [...PIECE0, 0], silt, siltAt: [lp[0], 0.3 + 0.25 * Math.max(0, t - LAND), lp[2], 0.3 + 0.3 * Math.max(0, t - LAND)],
      rov: lerp3([-2.5, 3.1, 0.5], [-2.9, 2.2, 0.2], f), aim: lerp3([-0.55, 2.05, -1.3], [-1.1, 0.4, -1.1], f), power: 8, camLight: [-3.2, 2.8, 1.8], camPower: 3.5 });
    if (!pc) w.V[3] = [0, -99, 0, 0];
    return { cam: cam(lerp3([-2.5, 2.55, 1.1], [-3.1, 1.7, 1.2], Math.max(k * 0.3, f)), lerp3([-0.55, 2.05, -1.3], [-0.95, 0.85, -1.2], f), 35), ...w }; },
  ui(ctx, sc, t) {
    stamp(ctx, t, sc.T.at + 0.1, sc.T.end + 0.2, '2024', W / 2, 290, { size: 120, col: AQ, rot: -0.03, sub: 'PHOTOGRAPHED BY AN EXPEDITION' });
    const tb = T('railing') - 0.15, pc = pieceAt(t, tb);
    const p = pc ? [pc.p[0], pc.p[1] + 0.1, pc.p[2]] : [PIECE0[0], PIECE0[1] + 0.1, PIECE0[2]];
    pin3(ctx, t, T('piece') - 0.1, sc.T.end + 0.2, p, '4.5 m of railing', { dx: 170, dy: -210, size: 38, col: RUST });
  },
};
RLKIT.scenes.gone = {
  sfx(sc, S) { S('riser', T('But one') - 0.5); S('groan', sc.T.at + 0.3); S('rumble', T('But one') + 0.2); S('groan', T('gone') - 0.6, { gain: -3 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.3), D = 0.92 * Math.pow(clamp(inv(sc.T.at + 0.3, sc.T.end, t)), 1.25);
    const a = 0.35 + 0.3 * k;
    const w = WK(t, { decay: D, gap: 1, grow: Math.min(1, D * 3), rov: [-1.6 + 0.6 * k, 3.1, 2.6], aim: [0, 1.4 - 0.9 * D, -1.0], power: 10, camLight: [3.0, 3.2, 5.0], camPower: 6, dust: 0.35 * D });
    return { cam: cam([6.6 * Math.sin(a), 1.5 + 0.9 * k, 6.6 * Math.cos(a) - 1.2], [0, 1.25 - 0.6 * D, -1.6], 36), ...w }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, T('But one') - 0.15, 'HOW LONG IS LEFT?', W / 2, 300, 92, { stagger: 0.025 });
    chip(ctx, t, T('exactly') - 0.1, T('But one') - 0.15, 'DECADES?   CENTURIES?', W / 2, 430, { size: 38 });
    kinetic(ctx, t, T('But one') - 0.05, sc.T.end + 0.1, 'ONE DAY…', W / 2, 300, 124, { col: RUST, barCol: RUST, stagger: 0.035 });
    const a = fade(t, sc.T.at + 0.4, sc.T.end, 0.3); if (a > 0) {                             // time-lapse scrubber
      const k = clamp(inv(sc.T.at + 0.3, sc.T.end, t)); ctx.save(); ctx.globalAlpha *= a;
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.roundRect(140, 1340, 800, 8, 4); ctx.fill();
      ctx.fillStyle = RUST; ctx.shadowColor = RUST; ctx.shadowBlur = 14; ctx.beginPath(); ctx.roundRect(140, 1340, 800 * k, 8, 4); ctx.fill();
      ctx.beginPath(); ctx.arc(140 + 800 * k, 1344, 14, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      shadowText(ctx, 'NOW', 140, 1300, 30, '#fff', { weight: 700, ls: '3px', align: 'left' }); shadowText(ctx, 'TIME-LAPSE', 940, 1300, 30, '#fff', { weight: 700, ls: '3px', align: 'right' });
      ctx.restore(); }
  },
};
RLKIT.scenes.stain = {
  sfx(sc, S) { S('sonar', sc.T.at + 0.15, { gain: -4 }); S('ding', T('stain')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.3, DURATION);
    const w = WK(t, { decay: 0.92 + 0.08 * E(t, sc.T.at - 0.2, sc.T.at + 0.8), stain: 1, gap: 1, rov: lerp3([-1.0, 3.1, 2.6], [0.6, 2.6, 1.2], k), aim: lerp3([0, 0.3, -1.0], [0, 0.2, -3.0], k), power: 13, camLight: [1.5, 6.0, 3.0], camPower: 11 });
    return { cam: cam(lerp3([3.6, 2.5, 4.4], [1.8, 7.6, 2.4], k), lerp3([0, 0.5, -1.8], [0, 0.0, -3.6], k), 36), ...w }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.05, DURATION + 1, 'JUST A', W / 2, 280, 100, { bar: false });
    kinetic(ctx, t, T('rust stain') - 0.1, DURATION + 1, 'RUST STAIN', W / 2, 410, 140, { col: RUST, barCol: RUST, stagger: 0.035 });
  },
};
