// Real kit: "Why Your Windshield Has Black Dots" (shorts/windshield-dots). JS VIDEO STYLE (built like rl-tape.js).
// Settings (uScene): 0 the windshield on the car (1 unit = 10 cm), 1 a slice through glass, glue and car body (1 unit = about 2 mm),
// 2 the glass on its ring in the bending furnace, 3 the driver's view through the lower left corner.
// One pattern function (frit) paints the black band and its fading dots everywhere. The story: glue > sunlight > band > hot edge > warp > dots.
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.42, vig: 0.24, grain: 0.014, sat: 1.06, fill: 6.8, backdrop: [0.34, 0.42, 0.52] };
RLKIT.glsl = `
#define MAXT 120.0
#define STEPS 200
#define MAXB 7
// uP: 0 time, 1 dot rows shown (0..7), 2 band painted (0..1), 3 glue decay, 4 bend, 5 heat colours, 6 soft heat edge, 7 warp, 8 red mood, 9 dot glow
const int NLIGHT = 3;
const float BW = 0.5;       // width of the solid band
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 red = mix(vec3(1.0), vec3(1.2, 0.36, 0.24), uP[8]); dist = 50.0; float k = uScene == 2 ? 0.45 : 1.0;
  if (i == 0){ L = normalize(vec3(-0.5, 0.82, 0.5)); col = vec3(3.5, 3.25, 2.9)*red*k; soft = 14.0; }
  else if (i == 1){ L = normalize(vec3(0.75, 0.5, -0.5)); col = (uScene == 2 ? vec3(3.2, 1.1, 0.3) : vec3(1.7, 1.9, 2.3)); soft = 12.0; }
  else { L = normalize(vec3(0.35, 0.3, 0.9)); col = vec3(0.8, 0.83, 0.9)*red*k; soft = 10.0; }
}
vec3 ambient(vec3 n){ return (uScene == 2 ? vec3(0.034, 0.024, 0.02) : vec3(0.034, 0.037, 0.043))*(0.65 + 0.35*n.y)*mix(vec3(1.0), vec3(1.1, 0.5, 0.45), uP[8]); }
vec3 env(vec3 d){
  vec3 c = vec3(0.012, 0.014, 0.018) + vec3(0.05, 0.06, 0.075)*smoothstep(-0.1, 0.6, d.y);
  if (BOUNCE == 1 || uScene == 0){
    if (BOUNCE == 1) c += mix(vec3(0.10, 0.12, 0.15), vec3(0.35, 0.45, 0.6), smoothstep(0.0, 0.8, d.y))*smoothstep(-0.02, 0.05, d.y);
    c += vec3(2.2, 2.1, 1.95)*smoothstep(0.86, 0.93, dot(d, normalize(vec3(-0.35, 0.85, 0.4))))*float(BOUNCE);
    c += vec3(1.2, 1.3, 1.45)*smoothstep(0.06, 0.0, abs(d.y - 0.3))*smoothstep(0.1, 0.6, abs(d.x))*float(BOUNCE);
    c = mix(c, c*vec3(1.4, 0.45, 0.35), uP[8]*0.7);
  }
  return c;
}
float sdRBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float rbox2(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float ext2(float d, float h, float r){ vec2 w = vec2(d, h) + r; return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - r; }
float tri(float x){ return abs(fract(x) - 0.5)*2.0; }
float sg3(vec3 p, vec3 a, vec3 b){ p -= a; b -= a; return length(p - b*clamp(dot(p, b)/dot(b, b), 0.0, 1.0)); }
// ---- windshield outline: centred (u, v), 14 wide at the bottom, narrower at the top, 8.6 tall. < 0 inside
vec2 wUV(vec2 q){ return vec2(q.x*7.0/mix(7.0, 5.9, clamp((q.y + 4.3)/8.6, 0.0, 1.0)), q.y); }
float outline(vec2 q){ return rbox2(wUV(q), vec2(7.0, 4.3), 0.8); }
// black ceramic: solid band, then staggered rows of shrinking dots that follow the edge. 1 = black
float frit(vec2 q, float dist){
  float e = -outline(q); if (e < 0.0) return 1.0; vec2 w = wUV(q); float fw = 0.003 + 0.0006*dist;
  float band = smoothstep(fw, -fw, e - BW*uP[2])*step(0.001, uP[2]);
  float h = 0.105, k = floor((e - BW)/h); if (k < 0.0 || k > 6.5) return band;
  float s = 7.0 - abs(w.x) < 4.3 - abs(w.y) ? w.y : w.x; vec2 c = vec2((fract(s/0.118 + 0.5*k) - 0.5)*0.118, (fract((e - BW)/h) - 0.5)*h);
  float r = 0.056*(1.0 - (k + 0.2)/8.2)*clamp(uP[1] - k, 0.0, 1.0); return max(band, r < 0.003 ? 0.0 : smoothstep(r + fw, r - fw, length(c)));
}
// temperature across the glass in the furnace: black band hottest, clear glass cooler
float temp(float e){ float w = mix(0.07, 0.95, uP[6]), c = mix(BW, BW + 0.5, uP[6]); return mix(1.0, 0.10, smoothstep(c - w, c + w, e)); }
vec3 heatCol(float t){ return t < 0.5 ? mix(vec3(0.02, 0.10, 0.75), vec3(0.75, 0.12, 0.55), t*2.0) : t < 0.8 ? mix(vec3(0.75, 0.12, 0.55), vec3(1.0, 0.36, 0.02), (t - 0.5)/0.3) : mix(vec3(1.0, 0.36, 0.02), vec3(1.0, 0.85, 0.25), (t - 0.8)/0.2); }
// ---- 0: on the car. glass space: x across, y up the slope (centred), z out of the glass
const float SL = 0.56;
vec3 toW(vec3 p){ vec3 q = p; float c = sin(SL), s = cos(SL); q = vec3(p.x, p.y*c - p.z*s, p.y*s + p.z*c); q.y -= 4.3; q.z += 0.012*q.x*q.x + 0.008*q.y*q.y; return q; }
vec2 car(vec3 p){
  vec3 q = toW(p); float o = outline(q.xy), dz = q.z;
  bool see = !SHADOWING && !AOING; vec2 r = vec2(see ? max(abs(dz) - 0.055, o)*0.9 : 1e3, 1.0);                                                                       // glass
  r = opU(r, vec2(ext2(abs(o - 0.07) - 0.07, abs(dz - 0.01) - 0.10, 0.04)*0.85, 2.0));                                  // rubber seal
  float fr = ext2(max(0.17 - o, max(abs(q.x) - mix(8.0, 6.9, clamp((q.y + 4.3)/8.6, 0.0, 1.0)) - 0.15, max(q.y - 17.0, -3.4 - q.y))), abs(dz - 0.02 + 0.03*max(q.y - 4.3, 0.0)) - 0.16, 0.12); r = opU(r, vec2(fr*0.8, 3.0));   // pillars and roof
  // bonnet with two creases, fenders, cowl grille
  vec3 b = p - vec3(0.0, -4.5, 9.6); b.y += 0.010*b.x*b.x + 0.012*max(b.z, 0.0)*max(b.z, 0.0) - 0.16*smoothstep(0.5, 0.0, abs(abs(p.x) - 4.4 + 0.05*p.z)); float bo = sdRBox(b, vec3(8.5, 4.25, 8.9), 1.0);
  bo += 0.07*smoothstep(0.05, 0.015, abs(abs(p.x) - 7.1))*step(p.y, 0.6); r = opU(r, vec2(bo*0.8, 3.0));
  vec3 c = p - vec3(0.0, -0.34 - 0.004*p.x*p.x, 0.35); float co = sdRBox(c, vec3(7.5, 0.16, 0.62), 0.08); co += 0.07*smoothstep(0.35, 0.65, tri(p.x*2.6))*smoothstep(0.42, 0.34, abs(c.z))*step(0.0, c.y); r = opU(r, vec2(co*0.8, 2.0));
  // wipers parked along the bottom edge
  for (int i = 0; i < 2; i++){ float x0 = i == 0 ? -5.6 : 0.4; vec3 a = vec3(x0, -4.35, 0.3), e = vec3(x0 + 5.4, -3.45, 0.2); float w = sg3(q, a + vec3(-0.3, -0.15, 0.1), mix(a, e, 0.55) + vec3(0.0, 0.0, 0.22)) - 0.075; w = min(w, sg3(q, a + vec3(0.3, 0.02, -0.06), e) - 0.05); w = min(w, length(q - a + vec3(0.3, 0.15, -0.1)) - 0.2); r = opU(r, vec2(w, 2.0)); }
  // mirrors
  vec3 m = vec3(abs(p.x) - 9.5, p.y - 2.0, p.z + 1.3); r = opU(r, vec2(sdRBox(m, vec3(1.15, 0.72, 0.55), 0.45), 3.0)); r = opU(r, vec2(sg3(m, vec3(-1.6, -1.1, 0.1), vec3(-0.5, -0.4, 0.0)) - 0.2, 2.0));
  if (p.z < 0.5){   // cabin
    r = opU(r, vec2(sdRBox(p - vec3(0.0, -1.6, -3.8), vec3(7.2, 1.15, 3.1), 0.5), 4.0)); r = opU(r, vec2(sdRBox(p - vec3(-3.1, -0.4, -5.9), vec3(1.5, 0.55, 0.9), 0.35), 4.0));
    vec3 s = p - vec3(-3.1, 0.0, -7.6); s.yz = rot(-0.35)*s.yz; float st = length(vec2(length(s.xy) - 1.75, s.z)) - 0.17; st = min(st, max(sdRBox(s, vec3(1.7, 0.24, 0.1), 0.08), length(s.xy) - 1.75)); st = min(st, sdRBox(s, vec3(0.6, 0.5, 0.16), 0.15)); r = opU(r, vec2(st, 2.0));
    vec3 t = vec3(abs(p.x) - 3.2, p.y + 0.2, p.z + 12.5); r = opU(r, vec2(sdRBox(t, vec3(2.3, 3.6, 0.9), 0.7), 5.0)); r = opU(r, vec2(sdRBox(t - vec3(0.0, 4.5, 0.1), vec3(1.15, 0.75, 0.5), 0.4), 5.0)); r = opU(r, vec2(p.z + 17.0, 4.0));
    r = opU(r, vec2(sdRBox(q - vec3(0.0, 2.6, -0.95), vec3(1.15, 0.34, 0.16), 0.14), 2.0)); r = opU(r, vec2(max(max(abs(q.x) - 7.2, abs(q.y - 11.0) - 6.6), abs(q.z + 1.2) - 0.2), 4.0));
  }
  r = opU(r, vec2(p.y + 10.0, 6.0)); return r;
}
// ---- 1: slice. glass 7, frit 8, glue 9, body 10, trim 11
vec2 slice(vec3 p){
  float cut = p.z - 2.0; bool see = !SHADOWING && !AOING; vec2 r = vec2(!see ? 1e3 : max(sdRBox(p - vec3(7.0, 1.2, -10.0), vec3(13.0, 1.2, 12.5), 0.18), cut), 7.0);
  float fx = p.x + 5.9, bl = 8.4*uP[2]; float fr = max(abs(p.y + 0.10) - 0.13, max(-fx, fx - bl));
  vec2 k = vec2(floor((p.x - 2.5)/0.95), 0.0); if (p.x > 2.5 && k.x < 6.5){ vec2 c = vec2(fract((p.x - 2.5)/0.95) - 0.5, fract(p.z/1.06 + 0.5*k.x + 0.25) - 0.5)*vec2(0.95, 1.06); float rr = 0.48*(1.0 - (k.x + 0.2)/8.2)*clamp(uP[1] - k.x, 0.0, 1.0); fr = min(fr, rr < 0.02 ? 0.4 : max(abs(p.y + 0.10) - 0.13, length(c) - rr)); }
  r = opU(r, vec2(max(fr, cut)*0.9, 8.0));
  float wob = 0.10*sin(p.z*1.3) + 0.06*sin(p.z*3.1 + 1.0), gx = p.x + 2.3, hw = 1.75 + wob - 0.35*cos(p.y*1.6 + 2.4); float gl = ext2(abs(gx) - hw, abs(p.y + 1.68) - 1.46, 0.22);
  if (gl < 0.6 && uP[3] > 0.01){ float cr = abs(fbm3(vec3(p.xy*1.1, p.z*0.8), 3) - 0.47); gl += 0.30*uP[3]*smoothstep(0.035, 0.0, cr) + 0.10*uP[3]*fbm3(p*3.0, 2); }
  r = opU(r, vec2(max(gl, cut)*0.75, 9.0));
  float by = p.y + 3.5 + 1.6*smoothstep(-6.4, -7.4, p.x)*-1.0; float bd = max(abs(by) - 0.34, p.x - 2.4); bd = min(bd, max(abs(p.y + 4.1) - 0.22, abs(p.x + 1.0) - 3.2)); bd = min(bd, max(abs(p.x - 2.15) - 0.3, abs(p.y + 4.9) - 1.7)); r = opU(r, vec2(max(bd, cut)*0.6, 10.0));
  float tr = sdRBox(p - vec3(-6.5, 0.9, -10.0), vec3(0.6, 1.75, 12.5), 0.4); tr = min(tr, sdRBox(p - vec3(-5.9, -0.65, -10.0), vec3(0.75, 0.4, 12.5), 0.25)); r = opU(r, vec2(max(tr, cut), 11.0));
  float it = max(abs(p.y + 5.2 - 0.10*(p.x - 8.0)) - 0.5, 3.2 - p.x); r = opU(r, vec2(max(it, cut)*0.9, 12.0));
  return r;
}
// ---- 2: furnace. glass 13, ring 14, brick 15, heaters 16
float sag(vec2 q){ vec2 w = wUV(q)/vec2(7.0, 4.3); return -1.7*uP[4]*max(1.0 - w.x*w.x, 0.0)*max(1.0 - w.y*w.y, 0.0); }
vec2 furnace(vec3 p){
  vec2 q = vec2(p.x, -p.z); float o = outline(q), y = p.y - sag(q);
  vec2 r = vec2(SHADOWING || AOING ? 1e3 : max(abs(y) - 0.07, o)*0.75, 13.0); r = opU(r, vec2(length(vec2(o + 0.12, p.y + 0.27)) - 0.17, 14.0));
  vec3 s = vec3(abs(p.x) - 5.6, p.y + 3.45, abs(p.z) - 4.15); r = opU(r, vec2(max(length(s.xz) - 0.17, abs(s.y) - 3.0), 14.0)); r = opU(r, vec2(sdRBox(vec3(p.x, p.y + 5.6, abs(p.z) - 4.15), vec3(7.0, 0.22, 0.3), 0.08), 14.0));
  r = opU(r, vec2(p.y + 6.2, 15.0)); r = opU(r, vec2(p.z + 13.0, 15.0)); 
  vec3 h = p - vec3(0.0, 0.0, -12.2); h.y -= 2.3*clamp(floor(h.y/2.3 + 0.5), -2.0, 6.0); r = opU(r, vec2((length(h.yz) - 0.27 - 0.06*smoothstep(0.3, 0.7, tri(h.x*2.2)))*0.8, 16.0));
  return r;
}
// ---- 3: driver's view. The outside is painted on a far plane; the glass warps where it is sampled
const vec2 VC = vec2(4.5, 3.0);       // glass centre, so its lower left corner is in frame
vec2 drive(vec3 p){
  vec2 q = p.xy - VC; float o = outline(q); vec2 r = vec2(SHADOWING || AOING ? 1e3 : max(abs(p.z) - 0.05, o), 17.0); r = opU(r, vec2(ext2(-o, abs(p.z) - 0.35, 0.12), 18.0));
  r = opU(r, vec2(sdRBox(p - vec3(3.0, -4.8 - 0.02*p.x*p.x, 4.0), vec3(12.0, 2.6, 3.4), 0.8)*0.9, 4.0)); vec3 v = p - vec3(1.6, -2.22, 2.6); v.x = mod(v.x + 0.2, 0.4) - 0.2; r = opU(r, vec2(max(sdRBox(v, vec3(0.1, 0.12, 0.9), 0.05), abs(p.x - 1.6) - 1.7), 2.0));
  r = opU(r, vec2(p.z + 40.0, 19.0)); return r;
}
vec2 map(vec3 p){ return uScene == 0 ? car(p) : uScene == 1 ? slice(p) : uScene == 2 ? furnace(p) : drive(p); }
// street scene: sky, a facade with straight window lines, lamp post, road with lane marks
vec3 street(vec2 q){
  vec3 c = mix(vec3(0.62, 0.76, 0.92), vec3(0.16, 0.36, 0.72), smoothstep(0.0, 34.0, q.y)); float cl = smoothstep(0.5, 0.75, fbm3(vec3(q*vec2(0.06, 0.13), 2.0), 4)); c = mix(c, vec3(0.95), 0.6*cl);
  float hz = -1.5;
  for (int i = 0; i < 4; i++){ float x0 = -24.0 + float(i)*13.0, wd = 5.6 + 1.2*h1(float(i)*3.0 + 1.0), ht = 11.0 + 13.0*h1(float(i)*7.0 + 2.0); vec2 b = q - vec2(x0, hz); if (abs(b.x) < wd && b.y > 0.0 && b.y < ht){
    vec3 wc = i == 0 ? vec3(0.62, 0.34, 0.22) : i == 1 ? vec3(0.74, 0.66, 0.52) : i == 2 ? vec3(0.42, 0.47, 0.52) : vec3(0.66, 0.42, 0.30); c = wc*(0.85 + 0.2*fbm3(vec3(q*0.8, float(i)), 3));
    vec2 f = fract(b/vec2(2.2, 3.0)); float win = step(0.22, f.x)*step(f.x, 0.8)*step(0.25, f.y)*step(f.y, 0.82); c = mix(c, mix(vec3(0.08, 0.12, 0.17), vec3(0.5, 0.62, 0.75), step(0.6, h2(ivec2(floor(b/vec2(2.2, 3.0))) + i*31))*0.8), win); c *= 1.0 - 0.3*step(f.y, 0.06); c *= 1.0 - 0.35*win*step(0.74, f.y); c *= 0.72 + 0.42*smoothstep(-wd, wd, b.x); c = mix(c, vec3(0.62, 0.74, 0.88), 0.12); } }
  if (q.y < hz + 2.6 && q.y > hz){ float tr = fbm3(vec3(q*0.9, 5.0), 4); c = mix(c, vec3(0.08, 0.22, 0.07)*(0.6 + tr), smoothstep(0.0, 0.2, tr*3.0 - (q.y - hz)*0.75)); }
  if (q.y < hz){ float d = 1.0/(hz - q.y + 0.12); vec2 w = vec2((q.x - 3.0)*d, d*9.0); c = vec3(0.17, 0.175, 0.185)*(0.85 + 0.3*fbm3(vec3(w*vec2(6.0, 2.0), 1.0), 3)); float ln = smoothstep(0.05, 0.035, abs(abs(w.x) - 1.5)) + smoothstep(0.045, 0.03, abs(w.x))*step(0.5, fract(w.y*0.35 + uP[0]*1.6)); c = mix(c, vec3(0.85), clamp(ln, 0.0, 1.0)); c = mix(c, vec3(0.38, 0.37, 0.35), step(1.95, abs(w.x))); }
  for (int i = 0; i < 3; i++){ float x = -9.0 + float(i)*8.5; c = mix(c, vec3(0.06, 0.065, 0.07), step(abs(q.x - x), 0.24)*step(hz - 1.5, q.y)*step(q.y, 19.0)); c = mix(c, vec3(0.06), step(abs(q.y - 19.0), 0.2)*step(abs(q.x - x - 1.8), 2.0)); }
  return c;
}
Mat glassMat(vec2 q, vec3 p, vec3 n){
  Mat m = defMat(); float d = length(p - uRo), f = frit(q, d);
  if (f > 0.5){ m.alb = vec3(0.012)*(0.9 + 0.3*fbm3(p*20.0, 2)); m.rough = 0.12; m.emit = vec3(1.0, 0.62, 0.1)*uP[9]*step(BW, -outline(q))*0.3; }
  else { m.film = 5000.0; m.alb = vec3(0.90, 0.965, 0.945); m.spec = 1.0; float du = smoothstep(0.8, 0.9, noise3(p*38.0))*smoothstep(0.45, 0.7, fbm3(p*0.9, 3)); m.alb *= 1.0 - 0.10*du; m.emit = vec3(0.012)*du; }
  return m;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5){ vec3 w = toW(p); if (w.z > 0.0){ m.film = 5000.0; m.alb = vec3(0.93, 0.975, 0.96); return m; } m = glassMat(w.xy, p, n); if (m.film <= 0.0) m.spec = 0.1; return m; }   // the ceramic is on the inside of the glass
  if (id < 2.5){ float a = fbm3(p*14.0, 3); m.alb = vec3(0.028, 0.029, 0.032)*(0.8 + 0.5*a); m.rough = 0.5 + 0.2*a; }
  else if (id < 3.5){
    // metallic red paint: flakes, light dust, a few water spots
    float fl = h3(ivec3(floor(p*70.0))), du = fbm3(p*1.1, 4); m.alb = mix(vec3(0.42, 0.018, 0.02), vec3(0.62, 0.05, 0.04), fl*0.5); m.metal = 0.25; m.rough = 0.11 + 0.05*du; m.alb = mix(m.alb, vec3(0.45, 0.4, 0.36), 0.025*smoothstep(0.5, 0.8, du)*smoothstep(0.4, 1.0, n.y));
  } else if (id < 4.5){ float a = fbm3(p*22.0, 2); m.alb = (uScene == 0 ? vec3(0.60, 0.52, 0.41) : vec3(0.10, 0.104, 0.115))*(0.82 + 0.3*a); m.rough = 0.6; }
  else if (id < 5.5){ float a = fbm3(p*9.0, 3); m.alb = vec3(0.34, 0.25, 0.17)*(0.8 + 0.35*a); m.alb *= 1.0 - 0.45*smoothstep(0.05, 0.02, abs(abs(abs(p.x) - 3.2) - 1.3)); m.rough = 0.5; }
  else if (id < 6.5){ float a = fbm3(p*0.8, 4), g = noise3(p*9.0); m.alb = vec3(0.19, 0.195, 0.205)*(0.75 + 0.35*a + 0.25*g); m.rough = 0.8; m.alb = mix(m.alb, vec3(0.8), step(abs(p.x - 14.0), 0.5)*0.9); }
  else if (id < 7.5){
    // laminated glass: clear from above, green cut edge with the plastic layer in the middle
    if (n.z > 0.8 && p.z > 1.9){ float il = smoothstep(0.17, 0.13, abs(p.y - 1.2)); m.alb = mix(vec3(0.035, 0.15, 0.12)*(0.7 + 0.9*smoothstep(0.35, 1.2, abs(abs(p.y - 1.2) - 0.65)*1.6) + 0.5*fbm3(p*vec3(0.5, 3.0, 1.0), 3)), vec3(0.50, 0.58, 0.56), il); m.rough = 0.05; m.emit = vec3(0.006, 0.03, 0.024)*(1.0 + sin(p.x*0.8 + p.y*2.0)); }
    else { m.film = 5000.0; m.alb = vec3(0.86, 0.96, 0.93); }
  }
  else if (id < 8.5){ m.alb = vec3(0.014); m.rough = 0.22; m.emit = vec3(1.0, 0.62, 0.1)*uP[9]*step(2.5, p.x); }
  else if (id < 9.5){
    // glue, shown amber so it can be seen; goes pale and chalky as it ages
    float a = fbm3(p*2.2, 4); vec3 f = vec3(0.78, 0.38, 0.06)*(0.8 + 0.35*a), o = vec3(0.50, 0.44, 0.35)*(0.55 + 0.75*a); m.alb = mix(f, o, uP[3]); m.rough = mix(0.2, 0.85, uP[3]); m.sss = 0.5*(1.0 - uP[3]); m.sssCol = vec3(1.0, 0.6, 0.2); float cr = smoothstep(0.035, 0.0, abs(fbm3(vec3(p.xy*1.1, p.z*0.8), 3) - 0.47)); m.alb *= 1.0 - 0.75*cr*uP[3];
  }
  else if (id < 10.5){ bool c = n.z > 0.8 && p.z > 1.9; float a = fbm3(p*6.0, 3); m.alb = c ? vec3(0.56, 0.58, 0.61)*(0.8 + 0.3*a) : vec3(0.5, 0.03, 0.03)*(0.9 + 0.2*a); m.metal = c ? 0.3 : 0.2; m.rough = c ? 0.35 : 0.15; }
  else if (id < 11.5){ float a = fbm3(p*8.0, 3); m.alb = vec3(0.04, 0.041, 0.045)*(0.8 + 0.5*a); m.rough = 0.55; }
  else if (id < 12.5){ float a = fbm3(p*7.0, 3), w = tri(p.x*2.0 + 0.5*floor(p.z*2.0))*tri(p.z*2.0); m.alb = vec3(0.42, 0.41, 0.39)*(0.7 + 0.25*a + 0.3*w); m.rough = 0.85; }
  else if (id < 13.5){
    vec2 q = vec2(p.x, -p.z); float e = -outline(q), f = frit(q, length(p - uRo)); vec3 hc = heatCol(temp(e) + 0.05*(fbm3(vec3(q*0.7, uP[0]*0.5), 3) - 0.5));
    if (f > 0.5){ m.alb = vec3(0.015); m.rough = 0.15; m.emit = hc*0.85*uP[5] + vec3(0.30, 0.05, 0.01)*uP[4]*(1.0 - uP[5]); }
    else { m.film = 5000.0; m.alb = mix(vec3(0.90, 0.96, 0.94), vec3(0.62), uP[5]); m.emit = hc*0.24*uP[5] + (vec3(0.035, 0.06, 0.065) + vec3(0.07, 0.018, 0.004)*uP[4])*(1.0 - uP[5]); }
  }
  else if (id < 14.5){ float a = fbm3(p*5.0, 4); m.alb = mix(vec3(0.40, 0.40, 0.42), vec3(0.30, 0.15, 0.08), smoothstep(0.45, 0.65, a)); m.metal = 0.3; m.rough = 0.4 + 0.25*a; }
  else if (id < 15.5){
    vec2 u = abs(n.y) > 0.5 ? p.xz : abs(n.z) > 0.5 ? p.xy : p.zy; float row = floor(u.y/1.1); vec2 f = fract(vec2(u.x/2.4 + 0.5*mod(row, 2.0), u.y/1.1)); vec2 b = floor(vec2(u.x/2.4 + 0.5*mod(row, 2.0), u.y/1.1)); float mo = smoothstep(0.03, 0.06, min(min(f.x, 1.0 - f.x)*2.2, min(f.y, 1.0 - f.y))), a = fbm3(p*3.0, 4);
    m.alb = mix(vec3(0.16, 0.14, 0.12), mix(vec3(0.50, 0.30, 0.19), vec3(0.62, 0.45, 0.32), h2(ivec2(b) + 40)), mo)*(0.65 + 0.6*a); m.rough = 0.85; float gl = abs(n.z) > 0.5 ? 0.5 + 0.5*cos(p.y*TAU/2.3) : 0.35; m.emit = m.alb*vec3(1.0, 0.32, 0.06)*gl*1.5*smoothstep(-16.0, -4.0, -p.z - 8.0 + 4.0);
  }
  else if (id < 16.5){ float a = 0.85 + 0.15*sin(uP[0]*5.0 + p.y*3.0); m.alb = vec3(0.1); m.emit = vec3(5.2, 1.5, 0.22)*a; }
  else if (id < 17.5){ m = glassMat(p.xy - VC, p, n); m.spec = 0.4; }
  else if (id < 18.5){ float a = fbm3(p*18.0, 3); m.alb = vec3(0.085, 0.087, 0.094)*(0.8 + 0.4*a); m.rough = 0.8; }
  else {
    // where does this sight line cross the glass? shift the picture there
    vec3 g = mix(uRo, p, uRo.z/(uRo.z - p.z)); vec2 q = g.xy - VC, w = wUV(q); float e = -outline(q); vec2 nrm = 7.0 - abs(w.x) < 4.3 - abs(w.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    float a = exp(-pow((e - 0.75)/0.55, 2.0)), s = nrm.x > 0.5 ? g.y : g.x; vec2 sh = uP[7]*a*(nrm*(2.6*sin(s*2.1 + 0.6) + 2.2) + nrm.yx*1.0*sin(s*3.0));
    vec3 c = street(p.xy*1.0 + sh); m.alb = vec3(0.0); m.spec = 0.0; m.rough = 1.0; m.emit = c*0.62*mix(vec3(1.0), vec3(1.25, 0.6, 0.5), uP[8]);
  }
  return m;
}
`;
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b', GRN = '#59e38a', ORG = '#ffa046', BLU = '#8fb8ff';
function cam(pos, tgt, fov = 32, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mix3 = (A, B, k, aper = 0, roll = 0) => cam(lerp3(A[0], B[0], k), lerp3(A[1], B[1], k), 32, aper, roll);
const P = (t, o = {}) => [t, o.rows ?? 7, o.band ?? 1, o.decay ?? 0, o.bend ?? 0, o.heat ?? 0, o.soft ?? 0, o.warp ?? 0, o.red ?? 0, o.glow ?? 0];

RLKIT.under = (ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.5)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};
// world point on the car's glass from outline coordinates (u across, v up the slope from the bottom edge)
const SL = 0.56, onGlass = (u, v) => { const w = -(0.012 * u * u + 0.008 * (v - 4.3) ** 2), c = Math.sin(SL), s = Math.cos(SL); return [u, v * c + w * s, -v * s + w * c]; };
// sunbeams in the slice: each falls to y = end(x)
function beams(ctx, t, a, end) {
  if (a <= 0) return; for (let i = 0; i < 6; i++) { const x1 = -4.2 + i * 0.85, y1 = end, A = project([x1 - 3.4, 9.5, 2]), B = project([x1, y1, 2]), k = clamp(((t * 0.9 + i * 0.37) % 1) * 1.6);
    glowLine(ctx, [[A[0], A[1]], [B[0], B[1]]], 1, 7, '#ffcf5a', { alpha: a * 0.45 }); const q = [lerp(A[0], B[0], k), lerp(A[1], B[1], k)], r = [lerp(A[0], B[0], Math.max(0, k - 0.16)), lerp(A[1], B[1], Math.max(0, k - 0.16))]; glowLine(ctx, [r, q], 1, 11, '#fff0b8', { alpha: a * (k < 1 ? 1 : 0) }); }
}

// opening shot: tight on the dots in the lower left corner; pulls back to the whole windshield
const C0 = onGlass(-4.9, 1.1), H0 = [[-6.6, 4.4, 4.4], C0], WIDE = [[-19, 19, 40], [0, 0.8, 0]];
RLKIT.scenes.hook = {
  sfx(sc, S) { S('riser', 0.05, { gain: -6 }); S('dots', T('black dots') - 0.1); },
  gl(sc, t) { const k = E(t, 0.75, sc.T.end + 0.2); return { id: 0, cam: mix3(H0, WIDE, k, 0.03), P: P(t, {}) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, -0.3, sc.T.end - 0.12, 'WHY DOTS?', W / 2, 330, 160, { hi: [4, 5, 6, 7, 8] }); },
};
// slice through the edge: glass on a bead of glue on the car body
RLKIT.scenes.glue = {
  sfx(sc, S) { S('glue', T('with glue')); S('ding', T('holding the'), { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 1, cam: mix3([[10, 10, 36], [0.5, -0.6, 0]], [[3.5, 5.0, 27], [-0.6, -0.9, 0]], k, 0.12), P: P(t, { band: 0, rows: 0 }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('with glue') - 0.05, T('in your car') - 0.1, 'GLUE', W / 2, 330, 180, { col: ORG, barCol: ORG });
    pin3(ctx, t, T('holding the'), sc.T.end - 0.05, [3.5, 1.2, 2], 'glass', { dx: 60, dy: -330, size: 54 }); pin3(ctx, t, T('in your car') - 0.2, sc.T.end - 0.05, [-4.5, -3.5, 2], 'car body', { dx: 170, dy: 300, size: 54, below: true }); },
};
RLKIT.scenes.sun = {
  sfx(sc, S) { S('sun', sc.T.at + 0.1); S('creak', T('weakens')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 1, cam: mix3([[-5, 5.5, 27], [-1.8, 0.2, 0]], [[-3.5, 3.0, 20], [-2.0, -0.6, 0]], k, 0.1), P: P(t, { band: 0, rows: 0, decay: E(t, T('weakens') - 0.3, sc.T.end) }) }; },
  ui(ctx, sc, t) { beams(ctx, t, fade(t, sc.T.at + 0.05, sc.T.end + 0.2, 0.2), -0.1); kinetic(ctx, t, T('weakens') - 0.05, sc.T.end - 0.03, 'WEAKENS', W / 2, 330, 160, { col: RED, barCol: RED }); },
};
RLKIT.scenes.band = {
  sfx(sc, S) { S('bake', T('baked onto') - 0.1); S('ding', T('sunshade')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 1, cam: mix3([[6, 4.5, 24], [-1.0, -0.2, 0]], [[-1, 5.5, 27], [-1.2, 0.0, 0]], k, 0.1), P: P(t, { rows: 0, band: E(t, T('black band') - 0.1, T('onto the') + 0.3) }) }; },
  ui(ctx, sc, t) { beams(ctx, t, fade(t, T('onto the') + 0.2, sc.T.end + 0.2, 0.2), 0.05); kinetic(ctx, t, T('black band') - 0.05, T('like a') - 0.3, 'BLACK BAND', W / 2, 330, 140, { hi: [6, 7, 8, 9] }); kinetic(ctx, t, T('sunshade') - 0.1, sc.T.end - 0.03, 'SUNSHADE', W / 2, 330, 150, { col: YEL }); },
};
RLKIT.scenes.another = {
  sfx(sc, S) { S('ding', T('one problem'), { gain: -4 }); S('stamp', T('another')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.2, sc.T.end + 0.2); return { id: 0, cam: mix3([[-12, 6.0, 12], onGlass(-3.5, 2.6)], [[-8.5, 5.2, 8.5], onGlass(-4.2, 1.9)], k, 0.06, 0.04), P: P(t, { rows: 0, red: 0.7 * E(t, T('made another'), T('another') + 0.1) }) }; },
  ui(ctx, sc, t) { const m = T('and made'); kinetic(ctx, t, T('fixed one') - 0.05, m - 0.15, '1 FIXED', W / 2, 330, 150, { col: GRN, barCol: GRN }); stamp(ctx, t, T('another') - 0.05, sc.T.end, 'NEW PROBLEM', W / 2, 340, { size: 104, col: RED, rot: -0.05 }); },
};
// the sheet goes in flat and sags to shape over a ring
const OV0 = [[-19, 20, 38], [0, -1.4, 0]], OV1 = [[-17, 13, 31], [0, -1.2, 0]];
RLKIT.scenes.oven = {
  sfx(sc, S) { S('oven', sc.T.at + 0.05); S('creak', T('is bent'), { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 2, cam: mix3(OV0, OV1, k, 0.1), P: P(t, { rows: 0, bend: E(t, T('its curve') - 0.1, T('hot oven')) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('is bent') - 0.05, sc.T.end - 0.03, 'BENT BY HEAT', W / 2, 330, 130, { hi: [8, 9, 10, 11] }); },
};
RLKIT.scenes.heat = {
  sfx(sc, S) { S('riser', sc.T.at + 0.1, { gain: -4 }); S('blip', T('faster')); S('blip', T('than clear')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 2, cam: mix3([[-14, 17, 20], [-2.8, -0.6, 1.0]], [[-10, 12.5, 15], [-3.8, -0.4, 1.8]], k, 0.06), P: P(t, { rows: 0, bend: 1, heat: E(t, sc.T.at, T('heats up') + 0.2) }) }; },
  ui(ctx, sc, t) { pin3(ctx, t, T('heats up') + 0.05, sc.T.end - 0.05, [-3.6, 0.0, 4.05], 'hotter', { dx: 60, dy: 250, size: 70, below: true }); pin3(ctx, t, T('than clear'), sc.T.end - 0.05, [-3.6, -0.7, 1.3], 'cooler', { dx: 60, dy: -330, size: 70 }); },
};
const DV = [[0.2, 2.0, 17], [0.3, 2.0, 0]];
RLKIT.scenes.warp = {
  sfx(sc, S) { S('warp', T('can warp')); S('stamp', T('bend what'), { gain: -4 }); },
  gl(sc, t) { const m = T('can warp') - 0.12; if (t < m) { const k = E(t, sc.T.at - 0.1, m); return { id: 2, cam: mix3([[-6.5, 4.2, 9.0], [-4.6, -0.2, 3.4]], [[-5.6, 3.0, 7.4], [-4.6, -0.2, 3.7]], k, 0.03), P: P(t, { rows: 0, bend: 1, heat: 1 }) }; }
    const k = E(t, m, sc.T.end); return { id: 3, cam: mix3([[0.3, 2.0, 19], DV[1]], [[0.0, 1.8, 15.5], [0.0, 1.8, 0]], k), P: P(t, { rows: 0, warp: E(t, m + 0.1, m + 0.9) * (1 + 0.12 * Math.sin(t * 5)), red: 0.35 * E(t, T('bend what'), T('you see') + 0.2) }) }; },
  ui(ctx, sc, t) { const m = T('can warp') - 0.12; kinetic(ctx, t, T('sudden hot') - 0.05, m - 0.2, 'HOT EDGE', W / 2, 330, 150, { col: ORG, barCol: ORG }); kinetic(ctx, t, T('can warp') + 0.2, sc.T.end - 0.03, 'WARPED VIEW', W / 2, 330, 136, { col: RED, barCol: RED });
    title(ctx, t, T('bend what'), sc.T.end - 0.03, 'effect exaggerated', W / 2, 440, 40, { weight: 700 }); },
};
RLKIT.scenes.dots = {
  sfx(sc, S) { S('dots', T('smaller and')); S('dots', T('smaller dots')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 0, cam: mix3([[-8.0, 5.0, 6.2], C0], [[-5.7, 3.4, 2.9], onGlass(-4.7, 0.95)], k, 0.02, 0.05 * (1 - k)), P: P(t, { rows: 7.2 * clamp(inv(T('fades away') - 0.1, T('smaller dots') + 0.45, t)) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('fades away') - 0.05, T('in smaller') - 0.1, 'FADE OUT', W / 2, 330, 150, { hi: [0, 1, 2, 3] }); kinetic(ctx, t, T('smaller dots') - 0.1, sc.T.end - 0.03, 'SMALLER DOTS', W / 2, 330, 130, { hi: [8, 9, 10, 11] }); },
};
RLKIT.scenes.gentle = {
  sfx(sc, S) { S('sun', sc.T.at + 0.1, { gain: -5 }); S('ding', T('gently')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 2, cam: mix3([[-10, 12.5, 15], [-3.8, -0.4, 1.8]], [[-14, 17, 20], [-2.8, -0.6, 1.0]], k, 0.06), P: P(t, { bend: 1, heat: 1, soft: E(t, sc.T.at + 0.15, T('gently') + 0.2) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('heat changes') - 0.05, sc.T.end - 0.03, 'GENTLE HEAT', W / 2, 330, 140, { hi: [0, 1, 2, 3, 4, 5] }); },
};
RLKIT.scenes.clear = {
  sfx(sc, S) { S('car', sc.T.at + 0.1); S('ding', T('clearer')); },
  gl(sc, t) { const k = E(t, sc.T.at - 0.1, sc.T.end + 0.2); return { id: 3, cam: mix3([[0.0, 1.8, 15.5], [0.0, 1.8, 0]], [[0.4, 2.1, 18.5], DV[1]], k), P: P(t, { warp: lerp(1, 0.04, E(t, sc.T.at + 0.1, T('clearer') + 0.1)) }) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('clearer') - 0.1, sc.T.end - 0.03, 'CLEARER VIEW', W / 2, 330, 130, { col: GRN, barCol: GRN }); },
};
RLKIT.scenes.end = {
  sfx(sc, S) { S('blip', T('Big dots')); S('blip', T('small dots'), { gain: -3 }); S('ding', T('never noticed')); },
  gl(sc, t) { const k = E(t, sc.T.at + 0.2, DURATION - 0.05); return { id: 0, cam: mix3(WIDE, H0, k, 0.03), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, T('Big dots') - 0.05, T("They're hiding") - 0.35, 'BIG TO SMALL', W / 2, 330, 130, { hi: [7, 8, 9, 10, 11] }); kinetic(ctx, t, T('never noticed') - 0.05, DURATION - 0.45, 'NOW YOU KNOW', W / 2, 330, 130, { hi: [8, 9, 10, 11] }); },
};
