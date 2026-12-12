// Real kit: "Why Soda Cans Curve In at the Bottom" (shorts/can-dome). JS VIDEO STYLE (built like rl-usb.js).
// Settings (uScene): 0 the can on a picnic table (1 unit = 1 cm), 1 the can beside a car tire, 2 a stone arch bridge (1 unit = about 1 m).
// One can, one number: uP[1] is the height of the bottom dome (1.04 real, 0 flat, negative = bulged or popped outwards). uP[2] slices the can open
// at z = uP[2]. Wall thickness is uP[3] (drawn thicker than life so the cut edge can be seen). The drink is a made-up orange soda, "FIZZ".
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.24, grain: 0.014, sat: 1.06, fill: 6.8, backdrop: [0.36, 0.42, 0.48] };
RLKIT.glsl = `
#define MAXT 280.0
#define STEPS 200
// uP: 0 time, 1 dome height, 2 cut plane z (>= 50 = whole), 3 half thickness of the side wall, 4 upside down (0/1), 5 lift, 6 tilt, 7 red mood,
//     8 stress glow on the bottom, 9 force flow (0..1), 10 bubbles, 11 paper sheet on, 12 dome ring glow
const int NLIGHT = 3;
const float NR = 2.40;      // radius of the ring the can stands on
const float DA = 2.22;      // radius where the dome meets that ring
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 red = mix(vec3(1.0), vec3(1.2, 0.36, 0.26), uP[7]); dist = 60.0;
  if (i == 0){ L = normalize(vec3(-0.5, 0.82, 0.55)); col = vec3(3.5, 3.25, 2.9)*red; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(0.75, 0.5, -0.5)); col = vec3(1.7, 1.9, 2.3); soft = 12.0; }
  else { L = normalize(vec3(0.4, 0.28, 0.9)); col = vec3(0.85, 0.87, 0.93)*red; soft = 10.0; }
}
vec3 ambient(vec3 n){ return vec3(0.034, 0.036, 0.041)*(0.65 + 0.35*n.y)*mix(vec3(1.0), vec3(1.1, 0.5, 0.45), uP[7]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.012, 0.014, 0.018) + vec3(0.05, 0.06, 0.072)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1){
    c += vec3(0.10, 0.12, 0.15)*smoothstep(-0.1, 0.5, d.y);
    c += vec3(2.4, 2.3, 2.15)*smoothstep(0.80, 0.91, dot(d, normalize(vec3(-0.35, 0.85, 0.4))));
    c += vec3(1.5, 1.55, 1.65)*smoothstep(0.10, 0.03, abs(d.x + 0.62))*smoothstep(-0.2, 0.2, d.y)*step(0.0, d.z);
    c += vec3(1.0, 1.1, 1.25)*smoothstep(0.08, 0.02, abs(d.x - 0.7))*smoothstep(-0.2, 0.2, d.y);
    c = mix(c, c*vec3(1.4, 0.42, 0.32), uP[7]*0.8);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ext2(float d, float h, float r){ vec2 w = vec2(d, h) + r; return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float tri(float x){ return abs(fract(x) - 0.5)*2.0; }
float sg(vec2 p, vec2 a, vec2 b){ p -= a; b -= a; return length(p - b*clamp(dot(p, b)/dot(b, b), 0.0, 1.0)); }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
// ---- the can, upright, standing at y = 0. r = radius from the axis
float domeY(float r){ float u = r/DA; return 0.20 + uP[1]*(1.0 - u*u); }
float domeD(float r, float y){ float s = 2.0*uP[1]*r/(DA*DA); return (y - domeY(r))/sqrt(1.0 + s*s); }
float body(float r, float y){   // solid outline of the can without its bottom: side, chime slope, neck
  float d = r - 3.3; d = smax(d, dot(vec2(r - 2.58, y - 0.20), vec2(0.755, -0.656)), 0.55); return smax(d, dot(vec2(r - 2.72, y - 11.55), vec2(0.86, 0.51)), 0.5);
}
vec3 canQ(vec3 p){   // world to can: lift, tilt about the standing ring, then flip
  vec3 q = p; q.y -= uP[5]; if (uP[6] != 0.0) q.xy = rot(uP[6])*q.xy; if (uP[4] > 0.5){ q.y = 12.1 - q.y; q.z = -q.z; } return q;
}
// ids: 1 printed side, 2 bare metal (bottom, ring), 3 lid and rim, 4 tab, 5 drink
vec2 can(vec3 q, float cz){
  float r = length(q.xz), y = q.y; float bb = max(r - 3.5, abs(y - 6.0) - 7.3); if (bb > 0.7) return vec2(bb, 1.0);
  float th = uP[3], S = body(r, y); float side = max(abs(S) - th, max(0.20 - y, y - 11.6));
  if (abs(S) < 0.2 && cz > 49.0 && !AOING){   // cold droplets on the print, one per jittered cell
    float a = atan(q.z, q.x)*3.3/0.42, v = y/0.42; vec2 k = floor(vec2(a, v)), f = vec2(a, v) - k - 0.5; k.x = mod(k.x, 49.0); float h = h2(ivec2(k) + 9), g = h2(ivec2(k) + 77);
    vec2 o = f - vec2(h - 0.5, g - 0.5)*0.5; float rr = 0.05 + 0.20*g*g; if (h > 0.42 && y > 1.2 && y < 10.4){ float z = rr*rr - dot(o, o); if (z > 0.0) side -= 0.10*sqrt(z)*0.42*1.6; }
  }
  vec2 res = vec2(side*0.85, 1.0);
  float bt = 0.085;                                                                       // bottom: dome, ring, all one sheet
  float dm = max(abs(domeD(r, y)) - bt, r - DA - 0.02); float nose = max(abs(length(vec2(r - NR, y - 0.20)) - 0.18) - bt*0.8, y - 0.22);
  dm += 0.010*smoothstep(0.06, 0.0, abs(r - 0.85))*step(abs(uP[1]), 2.0);                  // step left by the punch
  res = opU(res, vec2(min(dm, nose)*0.85, 2.0));
  float lid = max(abs(y - 11.45 + 0.10*smoothstep(1.9, 2.2, r)*smoothstep(2.5, 2.3, r)) - 0.05, r - 2.62); float rim = ext2(abs(r - 2.70) - 0.12, abs(y - 11.75) - 0.35, 0.10);
  if (y > 11.0){ vec2 m = vec2(q.x, q.z - 0.95); lid += 0.02*smoothstep(0.05, 0.0, abs(length(m*vec2(0.85, 1.0)) - 1.0)); }
  res = opU(res, vec2(min(lid, rim)*0.85, 3.0));
  if (y > 11.2){ vec3 t = q - vec3(0.0, 11.62, -0.45); float tb = ext2(rbox2(t.xz, vec2(0.75, 1.15), 0.6), abs(t.y) - 0.06, 0.04); tb = max(tb, -rbox2(t.xz - vec2(0.0, -0.5), vec2(0.4, 0.35), 0.3)); tb = min(tb, sdRCyl(t - vec3(0.0, 0.03, 0.45), 0.2, 0.13, 0.05)); res = opU(res, vec2(tb, 4.0)); }
  if (cz < 49.0){   // the drink only exists when the can is open
    float lq = max(S + th + 0.005, max(bt + 0.005 - domeD(min(r, DA), y), y - 10.35 - 0.04*sin(q.x*2.2 + uP[0]*2.0))); lq = max(lq, r > DA ? 0.24 - y : -1.0); res = opU(res, vec2(lq*0.8, 5.0));
    res.x = max(res.x, q.z - cz);
  }
  return res;
}
// ---- table scene. ids: 6 table, 7 tiled wall, 8 orange, 9 paper, 10 leaf
vec2 table(vec3 p){
  float groove = 0.05*smoothstep(0.05, 0.0, abs(fract(p.z/7.0 + 0.5) - 0.5)*7.0); vec2 r = vec2(p.y + groove, 6.0); r = opU(r, vec2(p.z + 46.0, 7.0));
  r = opU(r, can(canQ(p), uP[2]));
  vec3 o = p - vec3(9.5, 3.5, -12.0); float od = length(o); if (od < 4.6) od += 0.03*noise3(o*5.0) - 0.22*smoothstep(0.7, 0.0, length(o - vec3(0.0, 3.5, 0.0))); r = opU(r, vec2((od - 3.6)*0.9, 8.0));
  o = p - vec3(13.5, 3.3, -5.5); od = length(o); if (od < 4.4) od += 0.03*noise3(o*5.0 + 9.0); r = opU(r, vec2((od - 3.35)*0.9, 8.0));
  vec3 l = p - vec3(9.9, 7.4, -11.4); l.xy = rot(0.5)*l.xy; r = opU(r, vec2(max(length(l.xz*vec2(0.55, 1.25)) - 0.95, abs(l.y - 0.10*l.x*l.x) - 0.03)*0.6, 10.0));
  if (uP[11] > 0.5) r = opU(r, vec2(sdBox(p - vec3(3.62, 6.0, -5.0), vec3(uP[3], 6.0, 5.02)), 9.0));      // a sheet of paper as thick as the wall
  return r;
}
// ---- tire scene. ids: 11 rubber, 12 alloy wheel, 13 concrete, 14 garage wall, 15 valve cap
vec2 tireS(vec3 p){
  vec2 r = vec2(p.y, 13.0); r = opU(r, vec2(p.z + 60.0, 14.0)); r = opU(r, can(canQ(p - vec3(-22.0, 0.0, 24.0)), 60.0));
  vec3 q = p - vec3(9.0, 31.5, -2.0); q.xz = rot(0.42)*q.xz; float bb = max(length(q.xy) - 33.0, abs(q.z) - 12.0); if (bb > 2.0) return opU(r, vec2(bb, 11.0));
  float R = length(q.xy), a = atan(q.y, q.x), az = abs(q.z);
  float t = rbox2(vec2(R - 25.5, q.z), vec2(6.2, 10.2), 2.9); t = max(t, 20.0 - R);
  if (R > 29.0){ float n = 46.0, s = a/TAU*n; float gr = smoothstep(0.42, 0.28, abs(az - 3.1)) + smoothstep(0.42, 0.28, abs(az)); float bl = smoothstep(0.80, 0.92, tri(s + 0.10*az + 0.5*step(0.0, q.z)))*smoothstep(3.4, 4.0, az); t += 0.65*clamp(gr + bl, 0.0, 1.0); }
  else { t += 0.10*smoothstep(0.16, 0.04, abs(R - 28.2)) - 0.12*smoothstep(0.35, 0.2, abs(R - 21.6)); float w = tri(a/TAU*90.0); t -= 0.05*step(26.2, R)*step(R, 27.6)*smoothstep(0.4, 0.6, w)*step(0.5, fract(a/TAU*3.0)); }
  r = opU(r, vec2(t*0.8, 11.0));
  float wh = max(abs(R - 19.9) - 0.55, az - 8.8); wh = min(wh, ext2(abs(R - 19.7) - 0.8, abs(q.z - 8.3) - 0.5, 0.3)); r = opU(r, vec2(ext2(R - 19.3, abs(q.z + 1.0) - 0.4, 0.1), 11.0));
  float sa = (fract(a/TAU*5.0) - 0.5)*TAU/5.0; vec2 sp = R*vec2(cos(sa), sin(sa)); float sw = mix(2.9, 1.7, smoothstep(5.0, 18.0, R)); float zc = 6.6 - 0.9*smoothstep(4.0, 15.0, R) + 0.8*smoothstep(15.0, 19.0, R);
  float spk = ext2(max(abs(sp.y) - sw, R - 19.6), abs(q.z - zc) - 1.1, 0.4); spk = max(spk, -ext2(max(abs(sp.y) - 0.55, abs(R - 12.0) - 4.6), abs(q.z - zc - 1.0) - 0.45, 0.1)); wh = min(wh, spk);
  wh = min(wh, ext2(R - 4.6, abs(q.z - 6.4) - 1.6, 0.5)); vec2 lg = R*vec2(cos(sa), sin(sa)) - vec2(3.2, 0.0); wh = max(wh, -max(length(lg) - 0.62, 7.0 - q.z)); r = opU(r, vec2(wh*0.85, 12.0));
  float lu = max(length(lg) - 0.45, abs(q.z - 6.7) - 0.7); r = opU(r, vec2(lu, 15.0)); vec2 vp = q.xy - 18.0*vec2(cos(0.62), sin(0.62)); r = opU(r, vec2(max(length(vp) - 0.42, abs(q.z - 8.5) - 1.5), 15.0));
  return r;
}
// ---- bridge scene. ids: 16 stone, 17 water, 18 grass, 19 hills
vec2 bridge(vec3 p){
  vec2 r = vec2(p.y + 0.03*sin(p.x*2.1 + uP[0]*1.4) + 0.02*sin(p.z*3.7 - uP[0]*1.9), 17.0); float ax = abs(p.x);
  float R = length(vec2(p.x, p.y + 0.6)); float topY = 8.1 + 0.9*smoothstep(13.0, 0.0, ax); float w = sdBox(p - vec3(0.0, 3.0, 0.0), vec3(26.0, 6.4, 2.4)); w = max(w, p.y - topY); w = max(w, 6.3 - R);
  float road = sdBox(vec3(p.x, p.y - topY + 0.25, p.z), vec3(25.0, 0.6, 1.9)); w = max(w, -road);
  float an = atan(p.y + 0.6, p.x); float vs = tri(an/PI*17.0 + 0.5);   // wedge stones round the arch stand proud
  float ring = max(max(abs(R - 6.95) - 0.65, abs(p.z) - 2.62), -p.y - 1.0) + 0.07*smoothstep(0.90, 0.98, vs); if (abs(p.z) > 2.0 && R > 7.6){ float row = floor(p.y/0.8); vec2 f = vec2(fract(p.x/1.7 + 0.5*mod(row, 2.0)), fract(p.y/0.8)); w += 0.07*smoothstep(0.07, 0.02, min(min(f.x, 1.0 - f.x)*2.0, min(f.y, 1.0 - f.y))) - 0.06*h2(ivec2(floor(p.x/1.7 + 0.5*mod(row, 2.0)), row)); }
  r = opU(r, vec2(min(w, ring)*0.75, 16.0)); r = opU(r, vec2(sdRBox(vec3(p.x, p.y - topY - 0.12, abs(p.z) - 2.4), vec3(25.0, 0.2, 0.36), 0.08)*0.8, 16.0));
  float bk = p.y - 5.2*smoothstep(7.0, 17.0, ax + 0.9*sin(p.z*0.35)) + 0.6 - 0.5*fbm3(p*0.9, 3); r = opU(r, vec2(bk*0.55, 18.0));
  float hl = p.z + 62.0; r = opU(r, vec2(hl, 19.0)); return r;
}
vec2 map(vec3 p){ return uScene == 0 ? table(p) : uScene == 1 ? tireS(p) : bridge(p); }

// FIZZ, 4 letters of unit height, about 3.3 wide, centred
float fizz(vec2 p){
  p.x += 0.18*-p.y; float d = 1e3, w = 0.105; vec2 a = p + vec2(1.35, 0.0);
  d = min(d, sg(a, vec2(-0.2, -0.5), vec2(-0.2, 0.5))); d = min(d, sg(a, vec2(-0.2, 0.5), vec2(0.38, 0.5))); d = min(d, sg(a, vec2(-0.2, 0.04), vec2(0.26, 0.04)));
  d = min(d, sg(p + vec2(0.52, 0.0), vec2(0.0, -0.5), vec2(0.0, 0.5)));
  for (int i = 0; i < 2; i++){ vec2 z = p - vec2(0.18 + 0.95*float(i), 0.0); d = min(d, min(min(sg(z, vec2(-0.28, 0.5), vec2(0.34, 0.5)), sg(z, vec2(0.34, 0.5), vec2(-0.28, -0.5))), sg(z, vec2(-0.28, -0.5), vec2(0.34, -0.5)))); }
  return d - w;
}
Mat canMat(float id, vec3 q, vec3 n, float cz){
  Mat m = defMat(); float r = length(q.xz), an = atan(q.x, q.z); vec3 qn = q; bool face = cz < 49.0 && abs(q.z - cz) < 0.02 && n.z > 0.9;
  if (id < 1.5){
    // printed side: deep teal, a cream wave, orange slices and the name; bare metal at neck and foot
    float br = fbm3(vec3(an*40.0, q.y*1.5, 1.0), 3); vec3 ink = mix(vec3(0.0, 0.20, 0.26), vec3(0.0, 0.34, 0.38), smoothstep(1.0, 10.0, q.y));
    float wv = q.y - 3.6 - 0.75*sin(an*2.0 + 0.5); ink = mix(ink, vec3(0.95, 0.36, 0.02), smoothstep(0.03, -0.03, wv)); ink = mix(ink, vec3(0.93, 0.88, 0.76), smoothstep(0.03, -0.01, abs(wv) - 0.16));
    vec2 c = vec2(mod(an*3.3 + 15.55, 10.37) - 5.18, q.y); vec2 b = vec2(abs(c.x) - 0.0, c.y - 6.9); float tx = fizz(vec2(c.x, c.y - 7.0)/1.55)*1.55; ink = mix(ink, vec3(0.0, 0.09, 0.12), smoothstep(0.03, -0.03, fizz(vec2(c.x - 0.09, c.y - 6.9)/1.55)*1.55)); ink = mix(ink, vec3(0.96, 0.93, 0.85), smoothstep(0.02, -0.02, tx));
    for (int i = 0; i < 5; i++){ float fi = float(i); vec2 o = vec2(mod(an*3.3 + fi*4.15 + 10.0, 20.73) - 10.37, q.y - 2.1 - 0.5*h1(fi + 3.0)); float l = length(o), rr = 0.62 + 0.25*h1(fi + 11.0); float sl = smoothstep(0.04, 0.0, abs(fract(atan(o.y, o.x)/TAU*8.0 + fi*0.2) - 0.5)*l*0.8 - 0.02); vec3 oc = mix(vec3(1.0, 0.62, 0.08), vec3(1.0, 0.88, 0.6), max(sl, smoothstep(rr*0.80, rr*0.84, l))); oc = mix(oc, vec3(1.0, 0.45, 0.02), smoothstep(rr*0.92, rr*0.94, l)); ink = mix(ink, oc, smoothstep(0.02, -0.02, l - rr)); }
    float pr = smoothstep(0.95, 1.0, q.y)*smoothstep(10.95, 10.9, q.y); m.alb = mix(vec3(0.72, 0.73, 0.75)*(0.8 + 0.25*br), ink*(0.92 + 0.12*br), pr); m.metal = mix(0.45, 0.28, pr); m.rough = mix(0.22, 0.16, pr) + 0.08*br;
    float sc = smoothstep(0.80, 0.88, noise3(vec3(an*5.0, q.y*14.0, 4.0)))*smoothstep(0.55, 0.7, fbm3(q*0.8, 3)); m.alb = mix(m.alb, vec3(0.75), 0.12*sc);
    if (body(r, q.y) < -uP[3]*0.5 && !face){ m.alb = vec3(0.70, 0.68, 0.60)*(0.85 + 0.2*br); m.metal = 0.35; m.rough = 0.3; }
  } else if (id < 2.5){
    // bare drawn aluminium: fine circles from the punch, rub marks on the ring, an inkjet date code
    float ci = fbm3(vec3(r*26.0, an*0.6, 2.0), 3), bl = fbm3(q*1.6, 3), rd = fbm3(vec3(an*30.0, r*1.5, 6.0), 3); m.alb = vec3(0.70, 0.71, 0.735)*(0.70 + 0.24*ci + 0.16*bl + 0.10*rd); m.metal = 0.45; m.rough = 0.20 + 0.20*ci;
    m.alb = mix(m.alb, vec3(0.50, 0.50, 0.50), 0.5*smoothstep(0.10, 0.02, q.y)*smoothstep(0.35, 0.65, noise3(vec3(an*9.0, 1.0, 3.0))));
    if (r < 1.9 && uScene != 1){ vec2 g = vec2(-q.x, q.z) + vec2(0.02, 0.0); for (int l = 0; l < 2; l++){ vec2 u = (g - vec2(0.0, l == 0 ? 0.28 : -0.28))/0.062; vec2 k = floor(u); if (abs(k.x) < 18.0 && k.y > -4.0 && k.y < 4.0){ float ch = floor((k.x + 18.0)/6.0); vec2 in6 = vec2(mod(k.x + 18.0, 6.0), k.y + 3.0); float on = step(0.45, h3(ivec3(in6.x, in6.y, ch*3.0 + float(l)*50.0)))*step(in6.x, 4.5); m.alb = mix(m.alb, vec3(0.03, 0.035, 0.06), 0.85*on*smoothstep(0.5, 0.36, length(fract(u) - 0.5))); } } }
    float sr = smoothstep(0.78, 0.86, noise3(vec3(rot(0.7)*q.xz*vec2(1.2, 16.0), 2.0))); m.alb = mix(m.alb, vec3(0.9), 0.25*sr);
    float ed = r/NR; vec3 gl = vec3(1.0, 0.16, 0.06)*uP[8]*(1.0 - 0.6*ed*ed);
    if (uP[9] > 0.0) gl += vec3(1.0, 0.62, 0.10)*uP[9]*(0.25 + 1.5*smoothstep(0.62, 1.0, sin(r*5.2 - uP[0]*9.0)))*(0.35 + 0.65*ed); gl += vec3(1.0, 0.66, 0.12)*uP[12]*smoothstep(0.16, 0.0, abs(r - NR)); m.emit = gl;
  } else if (id < 3.5){ float b = fbm3(vec3(q.x*1.5, q.z*24.0, 2.0), 3); m.alb = vec3(0.74, 0.75, 0.77)*(0.75 + 0.3*b); m.metal = 0.45; m.rough = 0.2 + 0.14*b; }
  else if (id < 4.5){ m.alb = vec3(0.80, 0.81, 0.83)*(0.85 + 0.2*fbm3(q*9.0, 2)); m.metal = 0.45; m.rough = 0.2; }
  else {
    // orange soda: lit from within, bubbles in jittered cells rising in two sizes
    float dep = smoothstep(0.0, 10.0, q.y); m.alb = mix(vec3(0.80, 0.22, 0.015), vec3(1.0, 0.42, 0.04), dep)*(0.9 + 0.2*fbm3(vec3(q.xy*0.7, uP[0]*0.3), 3)); m.rough = 0.12; m.emit = m.alb*0.16; m.alb = mix(m.alb, vec3(0.5, 0.1, 0.01), 0.35*smoothstep(0.5, 0.0, 3.2 - abs(q.x)));
    if (face){ for (int i = 0; i < 3; i++){ float sz = i == 0 ? 0.95 : i == 1 ? 0.55 : 0.32, fi = float(i); float col = floor(q.x/sz); vec2 u = vec2(q.x/sz, (q.y - uP[0]*(1.1 + 0.5*fi) - 7.0*h1(col + fi*40.0 + 60.0))/sz); vec2 k = floor(u); float h = h2(ivec2(k) + ivec2(i*71)), g = h2(ivec2(k) + ivec2(5, i*13 + 3)); vec2 f = fract(u) - 0.5 - vec2(h - 0.5, g - 0.5)*0.45; float rr = 0.09 + 0.17*g, l = length(f);
      if (h < 0.25 + 0.6*uP[10]){ float rg = smoothstep(0.05, 0.0, abs(l - rr) - 0.015), hi = smoothstep(0.06, 0.0, length(f - vec2(-0.35, 0.4)*rr) - 0.02); m.alb = mix(m.alb, vec3(1.0, 0.80, 0.45), 0.75*rg + 0.16*step(l, rr)); m.emit += vec3(1.0, 0.75, 0.42)*(0.25*rg + 0.9*hi); } }
      float fo = smoothstep(0.55, 0.0, 10.35 - q.y + 0.2*noise3(vec3(q.x*4.0, uP[0], 1.0)) - 0.2); m.alb = mix(m.alb, vec3(1.0, 0.82, 0.55), 0.8*fo); }
  }
  if (face && id < 4.5){ m.alb = vec3(0.90, 0.91, 0.93); m.metal = 0.1; m.rough = 0.4; m.emit = id > 1.5 && id < 2.5 ? m.emit + vec3(0.05) : vec3(0.05); }
  return m;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  if (id < 5.5){ vec3 b = uScene == 1 ? p - vec3(-22.0, 0.0, 24.0) : p; return canMat(id, canQ(b), n, uScene == 1 ? 60.0 : uP[2]); }
  Mat m = defMat();
  if (id < 6.5){
    // sun-bleached picnic table: boards, grain, knots, a wet ring
    float px = p.z/7.0 + 0.5, pid = floor(px), g = fbm3(vec3(p.x*0.22 + pid*13.0, p.z*3.2, pid*3.0), 4), po = noise3(vec3(p.x*0.8, p.z*17.0, pid)); vec2 kc = vec2(mod(p.x + pid*11.0, 31.0) - 15.0, (fract(px) - 0.5)*7.0 - 1.0); float kn = length(kc*vec2(0.7, 1.3)); g += 0.25*sin(kn*6.0)*exp(-kn*0.7);
    m.alb = mix(vec3(0.24, 0.135, 0.07), vec3(0.56, 0.37, 0.21), g)*(0.82 + 0.35*h1(pid*5.0 + 30.0))*(1.0 - 0.35*smoothstep(0.66, 0.9, po))*(1.0 - 0.6*smoothstep(0.5, 0.1, kn)); m.rough = 0.42 + 0.2*g;
    float wr = abs(length(p.xz - vec2(-6.4, 4.6)) - 2.45); float wet = smoothstep(0.22, 0.12, wr + 0.12*noise3(p*3.0)); m.alb *= 1.0 - 0.45*wet; m.rough = mix(m.rough, 0.08, wet);
  } else if (id < 7.5){
    vec2 u = p.xy/vec2(9.0, 4.6); u.x += 0.5*mod(floor(u.y), 2.0); vec2 f = fract(u); float gr = smoothstep(0.02, 0.05, min(min(f.x, 1.0 - f.x)*1.9, min(f.y, 1.0 - f.y))); m.alb = mix(vec3(0.5, 0.48, 0.44), vec3(0.45, 0.58, 0.60)*(0.85 + 0.25*h2(ivec2(floor(u)) + 90)), gr); m.rough = 0.25;
  } else if (id < 8.5){ float a = fbm3(p*1.2, 3), b = noise3(p*7.0); m.alb = mix(vec3(0.92, 0.33, 0.02), vec3(1.0, 0.50, 0.05), a)*(0.85 + 0.2*b); m.rough = 0.35; m.sss = 0.3; m.sssCol = vec3(1.0, 0.5, 0.15); }
  else if (id < 9.5){ m.alb = vec3(0.90, 0.89, 0.86)*(0.93 + 0.09*fbm3(p*vec3(9.0, 12.0, 9.0), 3)); m.rough = 0.8; float ln = smoothstep(0.05, 0.02, abs(fract(p.y/0.8) - 0.5)*0.8); m.alb = mix(m.alb, vec3(0.35, 0.55, 0.85), 0.5*ln*step(0.7, abs(n.x))); }
  else if (id < 10.5){ m.alb = vec3(0.08, 0.26, 0.06)*(0.8 + 0.4*fbm3(p*4.0, 3)); m.rough = 0.4; }
  else if (id < 11.5){ float a = fbm3(p*1.4, 4), b = fbm3(p*7.0, 2); m.alb = vec3(0.055, 0.056, 0.060)*(0.75 + 0.5*a + 0.25*b); m.rough = 0.55 + 0.2*a; m.alb = mix(m.alb, vec3(0.24, 0.21, 0.18), 0.35*smoothstep(0.5, 0.75, a)); }
  else if (id < 12.5){ float a = fbm3(p*3.0, 3); m.alb = vec3(0.60, 0.61, 0.64)*(0.82 + 0.25*a); m.metal = 0.35; m.rough = 0.2 + 0.12*a; }
  else if (id < 13.5){ float a = fbm3(p*0.12, 4), g = noise3(p*2.4), c = smoothstep(0.02, 0.0, abs(fbm3(p*0.05 + 4.0, 4) - 0.5)); m.alb = vec3(0.34, 0.34, 0.33)*(0.72 + 0.4*a + 0.18*g)*(1.0 - 0.45*c); m.rough = 0.6 + 0.2*a; m.alb = mix(m.alb, vec3(0.85, 0.62, 0.08), 0.85*step(abs(p.z - 40.0 + 0.2*p.x), 2.4)*smoothstep(0.25, 0.45, a + 0.2*g)); }
  else if (id < 14.5){ float pl = smoothstep(0.03, 0.06, abs(fract(p.y/9.0) - 0.5)); m.alb = mix(vec3(0.28, 0.34, 0.40), vec3(0.15), 1.0 - pl)*(0.85 + 0.25*fbm3(p*0.2, 3)); m.rough = 0.5; }
  else if (id < 15.5){ m.alb = vec3(0.10, 0.10, 0.11); m.metal = 0.2; m.rough = 0.3; }
  else if (id < 16.5){
    float an = atan(p.y + 0.6, p.x), R = length(vec2(p.x, p.y + 0.6)); bool rg = R < 7.62 && p.y > -0.9 && abs(p.z) < 2.7; float row = floor(p.y/0.8); float h = rg ? h1(floor(an/PI*17.0 + 0.5) + 70.0) : h2(ivec2(floor(p.x/1.7 + 0.5*mod(row, 2.0)), row)); float a = fbm3(p*2.4, 4), l = fbm3(p*0.8 + 3.0, 3);
    m.alb = mix(vec3(0.42, 0.37, 0.30), vec3(0.62, 0.56, 0.46), h)*(0.65 + 0.6*a); if (rg) m.alb *= vec3(1.18, 1.12, 1.02); m.alb = mix(m.alb, vec3(0.13, 0.20, 0.06), 0.65*smoothstep(0.52, 0.7, l)*smoothstep(4.0, 0.0, p.y)); m.rough = 0.8;
    if (rg && uP[9] > 0.0) m.emit = vec3(1.0, 0.58, 0.10)*uP[9]*(0.15 + 0.9*smoothstep(0.55, 1.0, sin(abs(an - PI*0.5)*9.0 - uP[0]*8.0)));
  } else if (id < 17.5){ float a = fbm3(vec3(p.x*0.5, p.z*1.4, uP[0]*0.4), 3); m.alb = vec3(0.03, 0.11, 0.12)*(0.7 + 0.6*a); m.rough = 0.08; m.spec = 2.0; }
  else if (id < 18.5){ float a = fbm3(p*1.6, 4), b = noise3(p*vec3(14.0, 5.0, 14.0)); m.alb = mix(vec3(0.09, 0.19, 0.035), vec3(0.27, 0.38, 0.09), a)*(0.7 + 0.5*b); m.rough = 0.85; m.alb = mix(m.alb, vec3(0.26, 0.21, 0.14), smoothstep(0.8, 0.1, p.y)); }
  else { float h1y = 13.0 + 5.0*fbm3(vec3(p.x*0.05, 0.0, 1.0), 3), h2y = 7.0 + 6.0*fbm3(vec3(p.x*0.09, 5.0, 1.0), 3); vec3 s = mix(vec3(0.72, 0.82, 0.92), vec3(0.20, 0.42, 0.76), smoothstep(8.0, 46.0, p.y)); float cl = smoothstep(0.48, 0.75, fbm3(vec3(p.xy*vec2(0.05, 0.11), 2.0), 4)); s = mix(s, vec3(0.96), 0.7*cl); s = mix(s, vec3(0.36, 0.50, 0.50), smoothstep(0.4, -0.4, p.y - h1y)); s = mix(s, vec3(0.16, 0.29, 0.13)*(0.75 + 0.6*fbm3(p*0.8, 3)), smoothstep(0.5, -0.5, p.y - h2y)); m.alb = vec3(0.0); m.spec = 0.0; m.rough = 1.0; m.emit = s*0.62; }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', GRN = '#59e38a', ORG = '#ffa046', CYA = '#7fe6ff';
function cam(pos, tgt, fov = 32, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mix3 = (A, B, k, aper = 0, roll = 0) => cam(lerp3(A[0], B[0], k), lerp3(A[1], B[1], k), 32, aper, roll);
const DOME = 1.04, SIDE = 0.05, WHOLE = 60;
const P = (t, o = {}) => [t, o.dome ?? DOME, o.cut ?? WHOLE, o.side ?? SIDE, o.flip ?? 0, o.lift ?? 0, o.tilt ?? 0, o.red ?? 0, o.hot ?? 0, o.flow ?? 0, o.bub ?? 0.5, o.paper ?? 0, o.ring ?? 0];
const shake = (c, t, t0, amp) => { const k = t < t0 ? 0 : Math.max(0, 1 - (t - t0) / 0.35), s = [amp * k * Math.sin(t * 90), amp * k * Math.sin(t * 71 + 1), 0]; return { ...c, pos: v3.add(c.pos, s), tgt: v3.add(c.tgt, s) }; };

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// pressure arrow between two world points; pulses towards its head
function push(ctx, t, a, A, B, col = CYA, w = 11, ph = 0) {
  if (a <= 0) return; const p = project(A), q = project(B), k = 0.80 + 0.20 * Math.sin(t * 7 + ph); glowLine(ctx, [[p[0], p[1]], [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]], 1, w, col, { alpha: a, head: true, comp: 'source-over' });
}
// the bottom pressed from inside: five arrows down on to the dome
function pressDown(ctx, t, a, dome, len, col) { for (let i = -2; i <= 2; i++) { const x = i * 0.85, y = 0.35 + dome * (1 - (x / 2.22) ** 2); push(ctx, t, a, [x, y + len, 0], [x, y + 0.25, 0], col, 11, i); } }

// opening shot: an upside-down can, tight on the hollow in its bottom
const TOP = 12.1, H0 = [[5.2, 23.5, 14.5], [0, 11.4, 0]], WIDE = [[17, 27, 37], [0, 6.6, 0]];
const CUTW = [[6, 12, 43], [0, 6.2, 0]], LOW = [[3.2, 4.2, 18.5], [0, 1.5, 0]];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05, { gain: -6 }); S('canset', T('soda can')); S('blip', T('curves in')); },
  gl(sc, t) { const k = E(t, 0.5, T('It curves')); const k2 = E(t, T('It curves') - 0.1, sc.T.end + 0.2); return { id: 0, cam: k2 > 0 ? mix3(WIDE, [[8, 24, 20], [0, 10.8, 0]], k2, 0.10) : mix3(H0, WIDE, k, 0.10), P: P(t, { flip: 1, ring: 0.8 * E(t, T('curves in') - 0.1, T('curves in') + 0.25) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, -0.3, T('It curves') - 0.25, 'WHY CURVED?', W / 2, 330, 140, { hi: [4, 5, 6, 7, 8, 9, 10] }); const q = project([0, TOP, 0]); ring(ctx, t, T('curves in') - 0.15, sc.T.end - 0.05, q[0], q[1], 230, {}); },
};
RLKIT.scenes.cheat = {
  sfx(sc, S) { S('stamp', T('cheat you')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2); return { id: 0, cam: shake(mix3([[-19, 10, 41], [0, 7.2, 0]], [[-13, 7, 39], [0, 7.2, 0]], k, 0.16, 0.05 - 0.05 * k), t, T('cheat you'), 0.12), P: P(t, {}) }; },
  ui(ctx, sc, t) { stamp(ctx, t, T('cheat you') - 0.05, sc.T.end, 'NOT A TRICK', W / 2, 330, { size: 112, col: RED, rot: -0.05 }); },
};
// slice it open: the fizz
RLKIT.scenes.fizz = {
  sfx(sc, S) { S('fizz', T('there to')); S('fizz', T('the fizz') - 0.05, { gain: -2 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2), c = lerp(4, 0, ease.out(clamp(inv(sc.T.at, sc.T.at + 0.7, t)))); return { id: 0, cam: mix3([[12, 14, 41], [0, 6.4, 0]], CUTW, k, 0.12), P: P(t, { cut: c, bub: 1 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('fight the') - 0.05, sc.T.end - 0.03, 'FIGHT THE FIZZ', W / 2, 330, 124, { hi: [10, 11, 12, 13] }); },
};
RLKIT.scenes.gas = {
  sfx(sc, S) { S('pressure', T('gas inside')); S('blip', T('every wall')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 0, cam: mix3(CUTW, [[-4, 9, 39], [0, 5.9, 0]], k, 0.12), P: P(t, { cut: 0, bub: 1, hot: 0.25 * E(t, T('pushes on'), sc.T.end) }) }; },
  ui(ctx, sc, t) { const a = fade(t, T('pushes on') - 0.1, sc.T.end + 0.2, 0.2); for (const y of [3.2, 5.6, 8.0]) for (const s of [-1, 1]) push(ctx, t, a, [s * 1.1, y, 0], [s * 2.75, y, 0], '#ffffff', 12, y); for (const x of [-1.1, 0, 1.1]) { push(ctx, t, a, [x, 9.2, 0], [x, 10.9, 0], '#ffffff', 12, x); push(ctx, t, a, [x, 3.0, 0], [x, 1.55, 0], '#ffffff', 12, x + 2); }
    kinetic(ctx, t, T('gas inside') - 0.05, sc.T.end - 0.03, 'GAS PUSHES', W / 2, 330, 140, { hi: [0, 1, 2] }); },
};
RLKIT.scenes.psi = {
  sfx(sc, S) { S('pressure', T('built to'), { gain: -2 }); S('stamp', T('ninety PSI'), { gain: -3 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2), a = 0.75 - 0.7 * k; return { id: 0, cam: cam([43 * Math.sin(a), 11 - 4 * k, 43 * Math.cos(a)], [0, 7.4, 0], 32, 0.16), P: P(t, {}) }; },
  ui(ctx, sc, t) { const t0 = T('built to') - 0.1, a = fade(t, t0, sc.T.end, 0.2); card(ctx, W / 2, 335, 700, 270, a * 0.9); counter(ctx, t, t0, sc.T.end, 0, 90, W / 2, 300, 150, (v) => `${Math.round(v)} PSI`, { dur: Math.max(0.5, T('ninety PSI') - t0 + 0.1), label: 'built to hold about' }); },
};
RLKIT.scenes.tire = {
  sfx(sc, S) { S('tire', T('three times') - 0.1); S('ding', T('car tire')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 1, cam: mix3([[-52, 32, 184], [-4, 18, 4]], [[-38, 18, 160], [-4, 18, 4]], k, 0.25), P: P(t, {}) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('three times') - 0.05, sc.T.end - 0.03, 'ABOUT 3X', W / 2, 330, 170, { hi: [6, 7] }); pin3(ctx, t, T('three times'), sc.T.end - 0.05, [-22, 12.4, 24], '90 psi', { dx: 20, dy: -330, size: 58, col: YEL }); pin3(ctx, t, T('car tire') - 0.15, sc.T.end - 0.05, [12, 7, 9], '~32 psi', { dx: 60, dy: -300, size: 62 }); },
};
// macro along the cut wall, with a sheet of paper standing beside it
RLKIT.scenes.thin = {
  sfx(sc, S) { S('paper', T('paper thin') - 0.1); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 0, cam: mix3([[6.2, 8.8, 6.6], [3.3, 7.0, 0]], [[4.05, 7.45, 2.5], [3.47, 7.0, 0]], k, 0.008), P: P(t, { cut: 0, side: 0.016, paper: 1 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('paper thin') - 0.1, sc.T.end - 0.03, 'PAPER THIN', W / 2, 330, 150, { hi: [0, 1, 2, 3, 4] }); const a0 = T('are paper'); pin3(ctx, t, a0 - 0.1, sc.T.end - 0.05, [3.3, 6.75, 0], 'can wall', { dx: -230, dy: 260, size: 56, below: true }); pin3(ctx, t, a0 + 0.15, sc.T.end - 0.05, [3.62, 7.2, 0.02], 'paper', { dx: 160, dy: -260, size: 56 }); },
};
// what if the bottom were flat?
RLKIT.scenes.flat = {
  sfx(sc, S) { S('creak', T('would bulge') - 0.1); S('wobble', T('would wobble') - 0.15); },
  gl(sc, t) { const b = T('would bulge'), w = T('would wobble') - 0.1, h = -0.85 * E(t, b - 0.1, b + 0.6), u = Math.max(0, t - w), tl = 0.13 * Math.sin(u * 9) * clamp(u / 0.2), k = E(t, b + 0.5, w + 0.1);
    return { id: 0, cam: mix3([[3, 5.0, 25], [0, 2.6, 0]], [[7, 9, 43], [0, 6.2, 0]], k, 0.06), P: P(t, { dome: h, cut: 0, lift: Math.max(0, -h - 0.12), tilt: tl, hot: 0.7 * E(t, b - 0.2, b + 0.4), red: 0.35 * E(t, b - 0.2, b + 0.4), bub: 0.8 }) }; },
  ui(ctx, sc, t) { const b = T('would bulge'); pressDown(ctx, t, fade(t, T('flat bottom'), b + 0.45, 0.2), 0, 1.5, '#ffffff'); kinetic(ctx, t, T('flat bottom') - 0.05, b - 0.2, 'FLAT?', W / 2, 330, 170, {}); kinetic(ctx, t, b - 0.02, T('and the can') - 0.1, 'BULGE', W / 2, 330, 180, { barCol: RED }); kinetic(ctx, t, T('would wobble') - 0.05, sc.T.end - 0.03, 'WOBBLE', W / 2, 330, 180, { barCol: RED }); },
};
RLKIT.scenes.dome = {
  sfx(sc, S) { S('creak', sc.T.at + 0.1, { gain: -5 }); S('ding', T('a dome')); },
  gl(sc, t) { const d = T('a dome'), k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 0, cam: mix3([[5.5, 5.4, 21], [0, 1.8, 0]], LOW, k, 0.06), P: P(t, { dome: DOME * spring(inv(d - 0.35, d + 0.45, t)), cut: 0, ring: 0.7 * E(t, d, d + 0.3) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('a dome') - 0.1, sc.T.end - 0.02, 'DOME', W / 2, 330, 200, { col: YEL }); },
};
RLKIT.scenes.arch = {
  sfx(sc, S) { S('stone', T('like an') + 0.1); S('blip', T('a bridge')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 2, cam: mix3([[-9, 5.0, 36], [0, 5.2, 0]], [[-4, 3.4, 31], [0, 5.0, 0]], k, 0.02), P: P(t, { flow: 0.9 * E(t, T('like an') + 0.2, T('a bridge')) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('like an') + 0.1, sc.T.end - 0.03, 'LIKE AN ARCH', W / 2, 330, 136, { hi: [8, 9, 10, 11] }); },
};
// the push runs down the curve to the ring
RLKIT.scenes.force = {
  sfx(sc, S) { S('pressure', T('Push on'), { gain: -4 }); S('flow', T('runs out')); S('ding', T('the rim')); },
  gl(sc, t) { const r = T('runs out'), k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 0, cam: mix3(LOW, [[-2.4, 3.2, 15.5], [0, 1.25, 0]], k, 0.05), P: P(t, { cut: 0, flow: 1.0 * E(t, r - 0.2, r + 0.3), ring: E(t, T('the rim') - 0.1, T('the rim') + 0.2) }) }; },
  ui(ctx, sc, t) { const r = T('runs out'), a = fade(t, r - 0.1, sc.T.end + 0.1, 0.25); pressDown(ctx, t, fade(t, T('Push on'), sc.T.end + 0.1, 0.2), DOME, 1.5, '#ffffff');
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 12; i++) { const x = lerp(0.25, 2.35, i / 12); pts.push(project([s * x, 0.20 + DOME * Math.max(0, 1 - (x / 2.22) ** 2), 0.02]).slice(0, 2)); } glowLine(ctx, pts, E(t, r - 0.1, r + 0.6), 12, YEL, { alpha: a, head: true, comp: 'source-over' }); }
    kinetic(ctx, t, T('the force') - 0.05, sc.T.end - 0.03, 'OUT TO THE RIM', W / 2, 330, 124, { hi: [11, 12, 13] }); },
};
const POP = () => T('snaps inside');
RLKIT.scenes.flip = {
  sfx(sc, S) { S('riser', POP() - 0.6, { gain: -3 }); S('creak', T('way too')); S('pop', POP()); S('stamp', POP() + 0.02, { gain: -5 }); },
  gl(sc, t) { const p = POP(), k = E(t, sc.T.at - 0.1, p), e = clamp(inv(p - 0.03, p + 0.07, t)), st = E(t, T('way too'), p - 0.05), u = Math.max(0, t - p), h = lerp(DOME * (1 - 0.10 * st), -0.92, e);
    return { id: 0, cam: shake(mix3([[4.5, 5.0, 24], [0, 2.4, 0]], [[2.6, 3.6, 18], [0, 1.6, 0]], k - 1.4 * E(t, p, p + 0.5), 0.06), t, p, 0.35), P: P(t, { dome: h, cut: 0, lift: Math.max(0, -h - 0.12) + 1.5 * Math.max(0, u * (0.42 - u)) * 9, tilt: 0.16 * Math.sin(u * 8) * Math.exp(-0.9 * u) * clamp(u / 0.1), red: 0.75 * st, hot: 1.1 * st * (1 - 0.5 * e), bub: 1 }) }; },
  ui(ctx, sc, t) { const p = POP(); pressDown(ctx, t, fade(t, sc.T.at + 0.1, p, 0.15), DOME, lerp(1.5, 2.4, E(t, sc.T.at, p)), '#ffffff'); kinetic(ctx, t, T('way too') - 0.05, p - 0.3, 'TOO HARD', W / 2, 330, 160, { barCol: RED }); stamp(ctx, t, p - 0.02, sc.T.end, 'POP!', W / 2, 340, { size: 170, col: '#ffffff', rot: -0.07 }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('canset', sc.T.at + 0.35, { gain: -3 }); S('blip', T('little curve')); S('fizz', T('all that'), { gain: -3 }); S('ding', T('that fizz')); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.2, DURATION - 0.05); return { id: 0, cam: mix3(WIDE, H0, k, 0.10), P: P(t, { flip: 1, ring: 0.8 * fade(t, T('little curve') - 0.1, DURATION - 0.3, 0.3) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('holding back') - 0.05, DURATION - 0.45, 'HOLDS IT BACK', W / 2, 330, 126, { hi: [0, 1, 2, 3, 4] }); },
};
