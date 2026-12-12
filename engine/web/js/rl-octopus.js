// Real kit: "How Octopuses Change Colour in a Blink" (shorts/octopus-colour). JS VIDEO STYLE (built like rl-jet.js).
// Hero: one octopus on a sandy seabed. Mantle, head, eye bulges with bar-pupil eyes, siphon, eye "horns", a web, and 8 curling
// arms (tapered capsule chains, per-arm curl/length/sway) with two zig-zag rows of cupped suckers on the underside.
// The key detail is painted procedurally: chromatophores (3D cell dots, yellow / red / brown) whose size follows a colour level,
// plus passing-cloud bands, a "fire" front, iridophore sheen, papillae bumps and rock camouflage.
// Macro mode (uP[12]) swaps the world for a patch of skin: chromatophore organs = pigment sac + 16 radial muscle fibres.
// Underwater: caustics on the key light, haze + light shafts (volume), teal backdrop, marine snow (2D, projected from 3D).
'use strict';
RLKIT.accent = '#ffd23f';
RLKIT.spp = 12;
RLKIT.expo = 1.5;
RLKIT.shutter = 0.5;
RLKIT.look = { bloom: 0.4, vig: 0.26, grain: 0.016, sat: 1.04, fill: 7.0, backdrop: [0.16, 0.32, 0.38] };
RLKIT.glsl = `
#define MAXT 40.0
#define STEPS 220
#define HAS_VOLUME
// uP: 0 time, 1 colour level, 2 macro reveal (sac size), 3 caustics, 4 arm curl, 6 cold mood, 7 nerve glow, 9 iridophores,
//     10 papillae, 11 camouflage, 12 macro mode, 13 mottle, 14 passing clouds, 15 cloud phase, 16 fire front radius,
//     17 level before the front, 18 haze
const vec3 HEAD = vec3(0.0, 0.42, 0.08);
const vec3 MANT = vec3(0.0, 0.80, -0.30);
const vec3 EYE = vec3(0.25, 0.575, 0.205);
const vec3 EYEF = vec3(0.7526, 0.1505, 0.6412);
const int NLIGHT = 3;
vec3 LKEY(){ return normalize(vec3(-0.55, 0.75, 0.6)); }
float caust(vec3 p){
  vec3 L = LKEY();
  vec2 q = (p.xz - p.y*L.xz/L.y)*0.5*TAU + 250.0;
  vec2 i = q; float c = 1.0; const float inten = 0.005;
  float tt = uP[0]*0.32 + 23.0;
  for (int n = 0; n < 4; n++){
    float t = tt*(1.0 - 3.5/float(n + 1));
    i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0/length(vec2(q.x/(sin(i.x + t)/inten), q.y/(cos(i.y + t)/inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 2.5);
}
void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft){
  vec3 cold = mix(vec3(1.0), vec3(0.4, 0.65, 1.35), uP[6]);
  if (i == 0){ L = LKEY(); col = vec3(3.4, 3.3, 3.1)*cold; col *= mix(1.0, 0.5 + 1.4*caust(p), uP[3]); dist = 30.0; soft = 20.0; }
  else if (i == 1){ L = normalize(vec3(0.8, 0.45, -0.5)); col = vec3(1.5, 2.0, 2.35); dist = 30.0; soft = 16.0; }
  else { L = normalize(vec3(0.5, 0.25, 0.9)); col = vec3(0.55, 0.64, 0.72)*mix(1.0, 0.5, uP[6]); dist = 30.0; soft = 12.0; }
}
vec3 ambient(vec3 n){ return vec3(0.026, 0.037, 0.045)*(0.6 + 0.4*n.y); }
vec3 env(vec3 d){
  vec3 c = mix(vec3(0.004, 0.011, 0.015), vec3(0.03, 0.07, 0.08), smoothstep(-0.2, 0.9, d.y));
  if (BOUNCE == 1){
    c += vec3(2.3, 2.45, 2.5)*smoothstep(0.86, 0.9, dot(d, normalize(vec3(-0.4, 0.85, 0.35))));    // overhead softbox
    c += vec3(1.7, 1.95, 2.2)*smoothstep(0.035, 0.0, abs(d.y - 0.25))*smoothstep(0.2, 0.6, d.x);     // strip right
    c += vec3(1.1)*smoothstep(0.035, 0.0, abs(d.y - 0.12))*smoothstep(-0.2, -0.6, d.x);             // strip left
    c = mix(c, c*vec3(0.5, 0.75, 1.3), uP[6]);
  }
  return c;
}
vec4 volume(vec3 ro, vec3 rd, float tmax, float jit){
  if (uP[12] > 0.5 || uP[18] < 0.01) return vec4(0.0, 0.0, 0.0, 1.0);
  float tm = min(tmax, 30.0);
  float tr = exp(-0.042*uP[18]*tm);
  vec3 fogc = vec3(0.09, 0.23, 0.28)*mix(1.0, 0.7, uP[6]);
  vec3 col = fogc*(1.0 - tr);
  vec3 L = LKEY(); const int N = 8; float te = min(tm, 12.0), dt = te/float(N), sh = 0.0;
  for (int k = 0; k < N; k++){
    vec3 q = ro + rd*(float(k) + jit)*dt;
    vec2 u = (q.xz - q.y*L.xz/L.y)*1.1;
    float nn = noise3(vec3(u, uP[0]*0.07));
    sh += smoothstep(0.58, 0.92, nn)*smoothstep(-0.3, 1.2, q.y)*dt*exp(-0.042*float(k)*dt);
  }
  col += vec3(0.4, 0.6, 0.6)*sh*0.06*uP[18]*mix(1.0, 0.5, uP[6]);
  return vec4(col, tr);
}
float sdEll(vec3 p, vec3 r){ float k0 = length(p/r), k1 = length(p/(r*r)); return k0*(k0 - 1.0)/k1; }
float sdCapT(vec3 p, vec3 a, vec3 b, float ra, float rb, out float h){
  vec3 pa = p - a, ba = b - a; h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0);
  return length(pa - ba*h) - mix(ra, rb, h);
}
// ---------------------------------------------------------------- octopus
const int AN = 10;
float A_S = 0.0, A_V = 0.0, A_SK = 0.0;
bool INFO = false;
float armR(float s){ return mix(0.1, 0.013, pow(clamp(s, 0.0, 1.0), 0.85)); }
float arm(int i, vec3 p){
  A_S = 0.0; A_V = 0.0; A_SK = 0.0;
  float hA = h1(float(i)*7.31 + 3.0), hB = h1(float(i)*5.17 + 11.0), hC = h1(float(i)*3.91 + 29.0);
  float aI = (float(i) + 0.5)*TAU/8.0 + 0.22*(hA - 0.5);
  vec2 dA = vec2(cos(aI), sin(aI));
  vec3 l = vec3(dot(p.xz, dA), p.y, dot(p.xz, vec2(-dA.y, dA.x)));
  float bnd = sdBox(l - vec3(1.0, 0.5, 0.0), vec3(1.3, 0.56, 0.75));
  if (bnd > 0.12 && !INFO) return bnd;
  float L = 1.35 + 0.5*hA, seg = L/float(AN);
  float curl = (1.6 + 1.6*hB)*(0.88 + 0.12*sin(uP[0]*0.6 + float(i)*1.7))*uP[4];
  float cv = (i == 1 || i == 2) ? 0.3 : 0.35 + 0.6*fract(hA*7.3);          // share of the curl that lifts (rest curls sideways)
  float cs = fract(hB*5.1) > 0.5 ? 1.0 : -1.0;
  float s0 = 0.4 + 0.22*hC;
  float wig = 0.35*(hC - 0.5) + 0.06*sin(uP[0]*0.45 + float(i)*2.3);
  vec3 PT[11]; vec3 q = vec3(0.1, 0.2, 0.0); PT[0] = q;
  for (int k = 0; k < AN; k++){
    float s = (float(k) + 0.5)/float(AN);
    float cu = curl*pow(clamp((s - s0)/(1.0 - s0), 0.0, 1.0), 1.4);
    float th = (k == 0 ? -0.6 : (k == 1 ? -0.15 : -0.05)) + cu*cv;
    float ph = wig*sin(s*3.4 + hB*6.0) + cs*cu*(1.0 - cv)*1.6;
    q += vec3(cos(th)*cos(ph), sin(th), cos(th)*sin(ph))*seg; PT[k + 1] = q;
  }
  float d = 1e9; int bk = 0; float bh = 0.0;
  for (int k = 0; k < AN; k++){
    float hh; float dk = sdCapT(l, PT[k], PT[k + 1], armR(float(k)/float(AN)), armR(float(k + 1)/float(AN)), hh);
    if (dk < d){ d = dk; bk = k; bh = hh; }
  }
  float sA = (float(bk) + bh)/float(AN);
  vec3 T = normalize(PT[bk + 1] - PT[bk]);
  vec3 Nd = normalize(cross(T, vec3(0.0, 0.0, 1.0)));
  float sk = 0.0;
  if (d < 0.05 && sA > 0.1){                       // suckers: two zig-zag rows on the underside
    const float sp = 0.058;
    float j = floor(sA*L/sp + 0.5), sj = j*sp;
    float fk = sj/seg; int kk = clamp(int(floor(fk)), 0, AN - 1); float f = clamp(fk - float(kk), 0.0, 1.0);
    vec3 c0 = mix(PT[kk], PT[kk + 1], f);
    vec3 T2 = normalize(PT[kk + 1] - PT[kk]);
    vec3 N2 = normalize(cross(T2, vec3(0.0, 0.0, 1.0)));
    vec3 B2 = cross(N2, T2);
    float r = armR(sj/L), rs = 0.44*r;
    float row = (mod(j, 2.0) < 0.5 ? 1.0 : -1.0)*0.36*r;
    vec3 c = c0 + N2*r*0.78 + B2*row;
    vec3 v = l - c; float al = dot(v, N2); float rad = length(v - N2*al);
    vec2 w = vec2(rad - rs*0.75, abs(al) - rs*0.32);
    float dS = length(max(w, 0.0)) + min(max(w.x, w.y), 0.0) - rs*0.25;
    float cup = length(v - N2*(rs*0.72)) - rs*0.48;
    dS = max(dS, -cup);
    float nd = smin(d, dS, 0.012);
    sk = clamp(1.0 - (dS - nd)/0.006, 0.0, 1.0);
    d = nd;
  }
  if (INFO){
    vec3 cp = mix(PT[bk], PT[bk + 1], bh);
    A_S = sA; A_V = dot(normalize(l - cp), Nd); A_SK = sk;
  }
  return d;
}
float arms(vec3 p){
  float ang = atan(p.z, p.x); if (ang < 0.0) ang += TAU;
  int i0 = int(floor(ang/(TAU/8.0) - 0.5));
  int i1 = (i0 + 9) % 8; i0 = (i0 + 8) % 8;
  float d0 = arm(i0, p); float s0 = A_S, v0 = A_V, k0 = A_SK;
  float d1 = arm(i1, p);
  if (d0 < d1){ A_S = s0; A_V = v0; A_SK = k0; return d0; }
  return d1;
}
float body(vec3 p){
  float br = 1.0 + 0.025*sin(uP[0]*1.7);
  vec3 m = p - MANT; m.yz = rot(-0.5)*m.yz;
  float d = sdEll(m, vec3(0.37, 0.47, 0.5)*br);
  d = smin(d, sdEll(p - HEAD, vec3(0.31, 0.26, 0.29)), 0.14);
  vec3 e = vec3(abs(p.x), p.y, p.z);
  d = smin(d, length(e - vec3(0.2, 0.55, 0.17)) - 0.115, 0.07);                  // eye bulges
  vec3 v = e - (EYE + EYEF*0.05); float al = dot(v, EYEF);                         // eyelid rims
  d = smin(d, length(vec2(length(v - EYEF*al) - 0.06, al)) - 0.016, 0.02);
  d = smin(d, sdEll(p - vec3(0.0, 0.14, 0.04), vec3(0.42, 0.1, 0.42)), 0.12);      // web round the arm roots
  float hs; d = smin(d, sdCapT(p, vec3(0.26, 0.36, -0.02), vec3(0.41, 0.31, -0.17), 0.055, 0.034, hs), 0.05);   // siphon
  d = max(d, -(length(p - vec3(0.425, 0.307, -0.185)) - 0.022));                   // siphon opening
  d = smin(d, length(e - vec3(0.18, 0.67 + 0.05*uP[10], 0.15)) - (0.022 + 0.026*uP[10]), 0.05);   // eye horns
  return d;
}
float skinBump(vec3 p){
  float b = (noise3(p*30.0) - 0.5)*0.011 + (noise3(p*9.0) - 0.5)*0.008 + (noise3(p*64.0) - 0.5)*0.004;
  b += 0.004*sin(dot(p, vec3(4.0, 23.0, 7.0)) + 3.0*noise3(p*3.0));                 // fine wrinkles
  float pa = smoothstep(0.5, 1.0, noise3(p*11.0 + 3.1));
  return b + uP[10]*0.055*pa*pa;
}
float octo(vec3 p){
  float d = smin(body(p), arms(p), 0.1);
  if (d < 0.1) d -= skinBump(p);
  return d;
}
// ---------------------------------------------------------------- seabed
float rocks(vec3 p){
  float b = sdEll(p - vec3(-0.6, 0.0, -2.15), vec3(1.7, 1.25, 1.0));
  if (b < 0.4) b += 0.17*(fbm3(p*1.6, 3) - 0.5) + 0.045*(noise3(p*6.0) - 0.5);
  float b2 = sdEll(p - vec3(2.0, 0.0, -1.1), vec3(0.75, 0.55, 0.6));
  if (b2 < 0.3) b2 += 0.12*(fbm3(p*2.3 + 5.0, 3) - 0.5) + 0.03*(noise3(p*7.0) - 0.5);
  return min(b, b2)*0.8;
}
float pebbles(vec3 p){
  const float CS = 0.55;
  vec2 c = floor(p.xz/CS); vec2 f = p.xz - (c + 0.5)*CS;
  float edge = CS*0.5 - max(abs(f.x), abs(f.y)) + 0.02;
  float h = h2(ivec2(c)), hb = h2(ivec2(c) + ivec2(31, 17));
  if (h > 0.42 || length((c + 0.5)*CS) < 0.75) return max(edge, p.y - 0.12);
  vec2 j = (vec2(hb, fract(hb*7.3)) - 0.5)*0.22;
  vec3 q = vec3(f.x - j.x, p.y, f.y - j.y);
  q.xz = rot(h*40.0)*q.xz;
  float r = 0.04 + 0.06*fract(h*13.1);
  return sdEll(q, vec3(r, r*0.5, r*0.78));
}
float weeds(vec3 p){
  float d = 1e9;
  for (int i = 0; i < 3; i++){
    vec3 o = vec3(-1.9 + 1.55*float(i), 0.0, -3.15 + 0.35*float(i % 2));
    vec3 q = p - o;
    float y = clamp(q.y, 0.0, 2.8), u = y/2.8;
    q.x -= 0.28*sin(y*1.1 - uP[0]*0.9 + float(i)*2.0)*u;
    q.z -= 0.12*sin(y*0.8 - uP[0]*0.7 + float(i))*u;
    float w = 0.1*(1.0 - 0.5*u)*(1.0 + 0.22*sin(y*9.0 + float(i)));
    d = min(d, sdBox(q - vec3(0.0, 1.4, 0.0), vec3(w, 1.4, 0.008)) - 0.004);
  }
  return d*0.7;
}
// ---------------------------------------------------------------- macro: a patch of skin, one chromatophore organ per cell
int ptype(vec2 c){
  if (c.x == 0.0 && abs(c.y) < 1.5) return c.y < -0.5 ? 2 : (c.y > 0.5 ? 0 : 1);
  float h = h2(ivec2(c) + ivec2(3, 7)); return h < 0.3 ? 0 : (h < 0.7 ? 1 : 2);
}
vec3 pcol(int t){ return t == 0 ? vec3(0.95, 0.66, 0.09) : (t == 1 ? vec3(0.8, 0.1, 0.05) : vec3(0.27, 0.09, 0.035)); }
vec2 cjit(vec2 c){ if (c.x == 0.0 && abs(c.y) < 1.5) return vec2(0.0); return (vec2(h2(ivec2(c)), h2(ivec2(c) + ivec2(9, 4))) - 0.5)*0.1; }
float cellE(vec2 c){
  if (c.x == 0.0 && abs(c.y) < 1.5) return uP[2]*(c.y == 0.0 ? 1.0 : 0.93);
  float h = h2(ivec2(c) + ivec2(5, 9));
  return clamp(uP[2]*1.2 - 0.3*h - 0.03*length(c) + 0.08, 0.0, 1.0);
}
vec2 macro(vec3 p){
  vec2 res = vec2(p.y - 0.012*(noise3(p*5.0) - 0.5), 7.0);
  vec2 c = floor(p.xz + 0.5);
  float e = cellE(c);
  vec3 q = p - vec3(c.x + cjit(c).x, 0.0, c.y + cjit(c).y);
  float R = mix(0.07, 0.34, e);
  res = opU(res, vec2(sdEll(q, vec3(R, mix(0.075, 0.035, e), R)), 8.0));
  float a = atan(q.z, q.x); const float sec = TAU/16.0;
  float a2 = mod(a + sec*0.5, sec) - sec*0.5, rr = length(q.xz);
  vec3 l = vec3(rr*cos(a2), q.y, rr*sin(a2));
  float x0 = R*0.85, x1 = 0.46, rad = 0.011 + 0.009*e, hh;
  float mus = sdCapT(l, vec3(x0, 0.014, 0.0), vec3(x1, 0.004, 0.0), rad*1.15, rad*0.8, hh);
  mus -= rad*0.35*sin(hh*PI)*e;                     // contracted fibres bulge
  mus = min(mus, length(l - vec3(x1, 0.0, 0.0)) - 0.017);
  res = opU(res, vec2(mus, 9.0));
  return vec2(res.x*0.8, res.y);
}
// ---------------------------------------------------------------- map
vec2 map(vec3 p){
  if (uP[12] > 0.5) return macro(p);
  float fl = p.y - 0.012*sin(dot(p.xz, vec2(5.0, 3.1)) + 1.7*sin(p.x*1.3 + p.z*0.7));
  vec2 res = vec2(fl, 3.0);
  if (p.y < 0.2) res = opU(res, vec2(pebbles(p), 5.0));
  res = opU(res, vec2(rocks(p), 4.0));
  res = opU(res, vec2(weeds(p), 6.0));
  float bb = sdBox(p - vec3(0.0, 0.6, 0.0), vec3(2.3, 0.7, 2.3));
  if (bb < 0.15){
    res = opU(res, vec2(octo(p)*0.85, 1.0));
    vec3 e = vec3(abs(p.x), p.y, p.z);
    res = opU(res, vec2(length(e - EYE) - 0.075, 2.0));
  } else res = opU(res, vec2(bb, 1.0));
  return res;
}
// ---------------------------------------------------------------- materials
vec3 rockAlb(vec3 p){
  float g = fbm3(p*3.0, 4), g2 = noise3(p*11.0);
  vec3 c = mix(vec3(0.25, 0.23, 0.2), vec3(0.44, 0.4, 0.33), g);
  c = mix(c, vec3(0.58, 0.31, 0.34), smoothstep(0.58, 0.7, fbm3(p*1.7 + 4.0, 3))*0.8);    // pink coralline algae
  c = mix(c, vec3(0.16, 0.24, 0.1), smoothstep(0.62, 0.75, fbm3(p*2.4 + 9.0, 3))*0.6);    // green film
  return c*(0.8 + 0.35*g2);
}
float level(vec3 p){
  float m = fbm3(p*2.6 + 1.3, 3);
  float e = uP[1] + uP[13]*(m - 0.5)*1.3;
  float r = length(p - (MANT + vec3(0.0, 0.3, 0.0)));
  e += uP[14]*0.5*smoothstep(0.2, 0.9, sin(r*7.0 - uP[15]));
  float fw = smoothstep(uP[16], uP[16] - 0.35, length(p - HEAD));
  e = mix(uP[17] + uP[13]*(m - 0.5)*0.5, e, fw);
  return clamp(e, 0.0, 1.0);
}
vec4 chroma(vec3 p, float e, float F, float sz){
  vec3 x = p*F; vec3 fl = floor(x); vec3 fr = x - fl;
  vec3 sc = vec3(0.0); float sa = 0.0;
  for (int k = 0; k < 27; k++){
    ivec3 o = ivec3(k % 3 - 1, (k/3) % 3 - 1, k/9 - 1);
    ivec3 c = ivec3(fl) + o;
    float h = h3(c), hb = h3(c + ivec3(11, 23, 37)), hc = h3(c + ivec3(5, 71, 13));
    vec3 ctr = vec3(o) + 0.5 + (vec3(h, hb, hc) - 0.5)*0.7;
    float d = length(fr - ctr);
    float ee = clamp(e*(0.75 + 0.5*hb) - 0.1*h + 0.05, 0.0, 1.0);
    float rad = sz*(0.14 + 1.05*ee)*(0.75 + 0.5*hc);
    if (h < 0.3 - 0.18*e) rad *= 0.65;
    float a = smoothstep(rad, rad*0.72, d);
    vec3 pc = h < 0.3 - 0.18*e ? vec3(0.85, 0.6, 0.12) : (h < 0.72 ? vec3(0.6, 0.09, 0.045) : vec3(0.2, 0.07, 0.03));
    pc *= 0.75 + 0.4*smoothstep(0.0, rad, d)*ee;
    sc += pc*a; sa += a;
  }
  return vec4(sc/max(sa, 1e-3), min(sa, 1.0));
}
Mat skinMat(vec3 p, vec3 n, vec3 rd, float ventral, float sk){
  Mat m = defMat();
  float e = level(p)*mix(1.0, 0.35, clamp(ventral, 0.0, 1.0));
  float bn = noise3(p*9.0);
  vec3 base = mix(vec3(0.85, 0.77, 0.71), vec3(0.46, 0.13, 0.07)*(0.75 + 0.5*fbm3(p*5.0 + 2.0, 2)), smoothstep(0.25, 0.95, e)*0.95)*(0.92 + 0.12*bn);
  base = mix(base, base*vec3(0.55, 0.42, 0.38), smoothstep(0.55, 0.75, fbm3(p*4.0 + 8.0, 3))*smoothstep(0.3, 0.8, e));   // dark mottled patches
  vec4 c1 = chroma(p, e, 44.0, 0.5);
  vec4 c2 = chroma(p + 7.7, e*0.75, 92.0, 0.36);
  vec3 alb = mix(base, c1.rgb, c1.a*0.95);
  alb = mix(alb, c2.rgb*0.9, c2.a*0.75);
  alb = mix(alb, vec3(0.9, 0.82, 0.78)*(0.9 + 0.1*noise3(p*40.0)), sk*0.9);
  {   // white leucophore spots: pale patches where the chromatophores stay shut
    vec3 x = p*7.0; vec3 fl = floor(x); float h = h3(ivec3(fl));
    vec3 ctr = 0.5 + (vec3(h, fract(h*7.7), fract(h*3.3)) - 0.5)*0.5;
    float ws = step(0.62, h)*smoothstep(0.2, 0.12, length(x - fl - ctr))*smoothstep(0.35, 0.7, e)*(1.0 - uP[11]);
    alb = mix(alb, vec3(0.9, 0.86, 0.82), ws*0.85);
  }
  float cov = max(c1.a, c2.a*0.6);
  float nv = clamp(dot(n, -rd), 0.0, 1.0);
  float ih = 0.5 + 0.5*sin(TAU*(1.3*(1.0 - nv) + 0.7*noise3(p*6.0)));
  vec3 iri = mix(vec3(0.22, 0.78, 0.82), vec3(0.32, 0.45, 1.0), ih);
  float ir = uP[9]*(1.0 - cov*0.8)*(1.0 - sk);
  alb = mix(alb, iri, ir*0.72);
  alb = mix(alb, vec3(0.92, 0.95, 0.97), uP[9]*0.25*(1.0 - cov)*smoothstep(0.55, 0.8, noise3(p*14.0)));   // leucophore white flecks
  float cm = uP[11];
  alb = mix(alb, rockAlb(p), cm);
  m.alb = alb; m.metal = 0.45*ir;
  m.rough = mix(0.32 + 0.2*noise3(p*14.0), 0.7, cm) - 0.12*ir;
  m.spec = 0.9; m.sss = 0.55*(1.0 - cm); m.sssCol = vec3(1.0, 0.5, 0.4);
  return m;
}
Mat skinAt(vec3 p, vec3 n, vec3 rd){
  INFO = true; float db = body(p); float da = arms(p); INFO = false;
  float aw = smoothstep(0.04, -0.04, da - db);
  return skinMat(p, n, rd, A_V*aw, A_SK*aw);
}
Mat eyeMat(vec3 p, vec3 n, vec3 rd){
  vec3 e = vec3(abs(p.x), p.y, p.z);
  vec3 v = normalize(e - EYE);
  float c = dot(v, EYEF);
  if (c < 0.5) return skinMat(p, n, rd, 0.0, 0.0);
  Mat m = defMat();
  vec3 U = normalize(cross(vec3(0.0, 1.0, 0.0), EYEF)), V = cross(EYEF, U);
  float u = dot(v, U), w = dot(v, V), rr = length(vec2(u, w));
  float ang = atan(w, u);
  float st = noise3(vec3(ang*9.0, rr*14.0, 1.0));
  vec3 iris = mix(vec3(0.72, 0.42, 0.1), vec3(1.0, 0.74, 0.3), st)*(0.75 + 0.3*smoothstep(0.86, 0.5, rr));
  iris = mix(iris, vec3(0.15, 0.1, 0.05), smoothstep(0.7, 0.86, rr));
  float pd = length(max(vec2(abs(u) - 0.36, abs(w) - 0.035), 0.0)) - 0.055;
  float pupil = smoothstep(0.012, -0.012, pd);
  m.alb = mix(iris, vec3(0.008), pupil); m.rough = 0.05; m.spec = 1.0;
  return m;
}
Mat material(float id, vec3 p, vec3 n, vec3 rd){
  Mat m = defMat();
  if (id < 1.5) return skinAt(p, n, rd);
  if (id < 2.5) return eyeMat(p, n, rd);
  if (id < 3.5){                                               // sand
    float g = fbm3(p*vec3(3.0, 1.0, 3.0), 4);
    vec3 c = vec3(0.6, 0.53, 0.42)*(0.8 + 0.32*g);
    float rip = sin(dot(p.xz, vec2(5.0, 3.1)) + 1.7*sin(p.x*1.3 + p.z*0.7));
    c *= 0.92 + 0.08*rip;
    float sp = h3(ivec3(floor(p*90.0)));
    c = mix(c, vec3(0.2, 0.18, 0.16), step(0.93, sp)*0.6);
    c = mix(c, vec3(0.92, 0.9, 0.84), step(0.985, sp)*0.6);
    c *= 0.75 + 0.25*smoothstep(0.0, 0.8, length(p.xz - vec2(-0.6, -2.15)) - 1.3);    // darker by the rock
    m.alb = c; m.rough = 0.85 - 0.1*g; m.spec = 0.6;
  } else if (id < 4.5){                                        // rock
    m.alb = rockAlb(p);
    float bc = 0.0; vec3 x = p*7.0; vec3 fl = floor(x); vec3 fr = x - fl;
    float hh = h3(ivec3(fl)); vec3 ctr = 0.5 + (vec3(hh, fract(hh*7.1), fract(hh*3.7)) - 0.5)*0.6;
    float dd = length(fr - ctr); bc = step(0.7, hh)*smoothstep(0.22, 0.18, dd)*smoothstep(0.06, 0.1, dd);   // barnacle rings
    m.alb = mix(m.alb, vec3(0.78, 0.76, 0.7), bc);
    m.alb = mix(m.alb, vec3(0.16, 0.24, 0.1), smoothstep(0.55, 0.9, n.y)*smoothstep(0.4, 0.7, noise3(p*4.0))*0.7);
    m.rough = 0.7 - 0.2*bc; m.spec = 0.7;
  } else if (id < 5.5){                                        // pebbles and shells
    vec2 c = floor(p.xz/0.55); float h = h2(ivec2(c));
    if (fract(h*7.7) > 0.72){
      vec2 f = p.xz - (c + 0.5)*0.55;
      m.alb = vec3(0.86, 0.79, 0.7)*(0.85 + 0.15*sin(atan(f.y, f.x)*16.0));
      m.alb = mix(m.alb, vec3(0.75, 0.45, 0.35), 0.3*smoothstep(0.4, 0.8, noise3(p*20.0)));
      m.rough = 0.35;
    } else {
      m.alb = mix(vec3(0.24, 0.25, 0.27), vec3(0.55, 0.5, 0.44), fract(h*3.3))*(0.8 + 0.35*noise3(p*25.0));
      m.rough = 0.4;
    }
  } else if (id < 6.5){                                        // weed
    m.alb = vec3(0.24, 0.33, 0.1)*(0.75 + 0.45*noise3(p*vec3(3.0, 14.0, 3.0)));
    m.rough = 0.45; m.sss = 0.8; m.sssCol = vec3(0.7, 1.0, 0.35);
  } else if (id < 7.5){                                        // macro tissue
    float g = fbm3(p*vec3(3.0, 3.0, 3.0), 4);
    vec3 c = vec3(0.86, 0.76, 0.7)*(0.85 + 0.22*g);
    float nv = clamp(dot(n, -rd), 0.0, 1.0);
    vec3 iri = 0.5 + 0.5*cos(TAU*(1.4*(1.0 - nv) + 0.8*noise3(p*5.0) + vec3(0.55, 0.68, 0.82)));
    float fl = smoothstep(0.6, 0.85, noise3(p*26.0));
    c = mix(c, iri*vec3(0.5, 0.85, 1.0), fl*(0.25 + 0.5*uP[9]));
    c = mix(c, vec3(0.75, 0.35, 0.33), 0.25*smoothstep(0.012, 0.0, abs(fbm3(p*1.5, 3) - 0.5))); // capillary
    m.alb = c; m.rough = 0.3; m.sss = 0.6; m.sssCol = vec3(1.0, 0.55, 0.45);
  } else if (id < 8.5){                                        // pigment sac
    vec2 c = floor(p.xz + 0.5); float e = cellE(c);
    vec3 q = p - vec3(c.x + cjit(c).x, 0.0, c.y + cjit(c).y);
    float R = mix(0.07, 0.34, e), r = length(q.xz)/R;
    vec3 pc = pcol(ptype(c));
    m.alb = pc*(0.62 + 0.5*smoothstep(0.0, 1.0, r)*e)*(0.85 + 0.25*noise3(p*70.0));
    m.rough = 0.22; m.sss = 0.4; m.sssCol = pc*1.4;
  } else {                                                     // radial muscle fibre
    vec2 c = floor(p.xz + 0.5); float e = cellE(c);
    vec3 q = p - vec3(c.x + cjit(c).x, 0.0, c.y + cjit(c).y);
    float R = mix(0.07, 0.34, e), x0 = R*0.85, u = clamp((length(q.xz) - x0)/(0.46 - x0), 0.0, 1.0);
    m.alb = vec3(0.9, 0.6, 0.56)*(0.86 + 0.14*sin(length(q.xz)*190.0));
    m.rough = 0.38; m.sss = 0.6; m.sssCol = vec3(1.0, 0.5, 0.45);
    float pulse = smoothstep(0.12, 0.0, abs(fract(uP[0]*1.4) - (1.0 - u)));
    m.emit = vec3(1.0, 0.82, 0.4)*pulse*uP[7]*2.2;
  }
  return m;
}
`;
// ---------------------------------------------------------------- JS side
const T = (s) => cue(s);
const E = (t, a, b) => ease.inOut(clamp(inv(a, b, t)));
const YEL = RLKIT.accent, RED = '#ff4b4b';
function cam(pos, tgt, fov = 34, aper = 0.0, roll = 0) { return { pos, tgt, fov, aper, roll, focus: Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]) }; }
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
// passing-cloud speed (rad/s of band phase) along the film, integrated into a phase like rl-jet's fanAngle
function cloudSpeed(t) {
  const fi = T('changes'), sh = T('Under them'), bu = T('And tiny bumps'), bl = T("Here's the weird"), en = T('Its real trick');
  if (t < fi) return 5.5;
  if (t < sh) return lerp(5.5, 8, clamp(inv(fi, fi + 0.6, t)));
  if (t < bu) return 2;
  if (t < bl) return 3;
  if (t < en) return 4;
  return lerp(4, 1, clamp(inv(en, en + 1.2, t)));
}
let PH = null; const DT = 1 / 600;
function cloudPhase(t) {
  if (!PH) { PH = [0]; for (let i = 1; i < (DURATION + 2) / DT; i++) PH.push(PH[i - 1] + cloudSpeed(i * DT) * DT); }
  const f = Math.max(0, t) / DT, i = Math.floor(f); const a = PH[Math.min(i, PH.length - 2)], b = PH[Math.min(i + 1, PH.length - 1)];
  return a + (b - a) * (f - i);
}
let MACRO = false;
const P = (t, o = {}) => { MACRO = !!o.macro; return [t, o.level ?? 0.74, o.reveal ?? 0.35, o.caust ?? 1, o.curl ?? 1, 0, o.cold ?? 0, o.glow ?? 0, 0, o.iri ?? 0,
  o.pap ?? 0, o.camo ?? 0, o.macro ? 1 : 0, o.mottle ?? 1, o.cloud ?? 0.5, cloudPhase(t), o.front ?? 99, o.from ?? 0, o.haze ?? 1, 0]; };
const MANTLE_FRONT = [0.05, 0.9, 0.1];

// marine snow: fixed 3D specks drifting down, projected each frame so they move with the camera
const SNOW = Array.from({ length: 80 }, (_, i) => { const r = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  return [lerp(-3.5, 3.5, r(1)), r(2), lerp(-2.5, 6.0, r(3)), r(4)]; });
RLKIT.under = (ctx, t) => {
  if (!MACRO && RL.cam) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [x, y0, z, h] of SNOW) {
      const y = 3.4 - ((y0 * 3.4 + t * (0.05 + 0.05 * h)) % 3.4), q = project([x + 0.08 * Math.sin(t * 0.4 + h * 9), y, z]);
      if (q[2] <= 0.25) continue;
      const r = clamp(14 / q[2], 1.6, 9) * (q[2] < 1.2 ? 2.2 : 1), a = 0.16 * clamp(q[2] / 1.5) * (q[2] < 1.2 ? 0.45 : 1);
      const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); g.addColorStop(0, `rgba(210,235,240,${a})`); g.addColorStop(1, 'rgba(210,235,240,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  const g = ctx.createLinearGradient(0, 0, 0, 560); g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 560);
  const b = ctx.createLinearGradient(0, 1380, 0, 1700); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(0.5, 'rgba(0,0,0,0.55)'); b.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = b; ctx.fillRect(0, 1380, W, 320);
};

// 1 hook: wide establishing push-in onto the freckled mantle
const HOOK0 = cam([2.4, 2.5, 8.6], [0, 0.45, 0], 34);
RLKIT.scenes.hook = {
  sfx(sc, S) { S('ocean', 0.05, { gain: -6 }); S('bubbles', 0.4, { gain: -6 }); S('blip', T('freckles')); },
  gl(sc, t) { const k = E(t, 0, sc.T.end + 0.3); return { cam: cam(lerp3(HOOK0.pos, [0.75, 1.35, 2.9], k), lerp3(HOOK0.tgt, [0, 0.72, 0], k), 34, 0.02), P: P(t) }; },
  ui(ctx, sc, t) {
    const s = project(MANTLE_FRONT); ring(ctx, t, T('freckles') - 0.1, sc.T.end + 0.2, s[0], s[1], 120, { label: 'what are these?' });
    kinetic(ctx, t, 0.05, sc.T.end - 0.1, 'TINY DOTS', W / 2, 300, 150, { hi: [5, 6, 7, 8] });
  },
};
// 2 not just spots: close orbit on head and mantle
RLKIT.scenes.spots = {
  sfx(sc, S) { S('blip', sc.T.at + 0.15); },
  gl(sc, t) { const a = 0.7 - 0.3 * E(t, sc.T.at, sc.T.end); return { cam: cam([2.2 * Math.sin(a), 1.15, 2.2 * Math.cos(a)], [0, 0.68, -0.05], 34, 0.02), P: P(t) }; },
  ui(ctx, sc, t) { kinetic(ctx, t, sc.T.at + 0.05, sc.T.end, 'NOT JUST', W / 2, 290, 120, { bar: false }); kinetic(ctx, t, sc.T.at + 0.2, sc.T.end, 'SPOTS', W / 2, 420, 140, { stagger: 0.03, col: YEL }); },
};
// 3 macro: each dot is a bag of colour (three labelled sacs in a column)
const CELL = (x, z) => [x, 0.06, z];
// boxed label with a leader to a 3D point (readable on the pale macro tissue)
function tag(ctx, t, t0, t1, p, s, col, dx, dy) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return; const [px, py, z] = project(p); if (z <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.4, t))), x = clamp(px + dx, 190, W - 190), y = py + dy;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, px, k), lerp(y, py, k)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, 9 * k, 0, TAU); ctx.fill();
  font(ctx, 56, 900); const w = ctx.measureText(s).width + 56; card(ctx, x, y, w, 92, 1, { fill: 'rgba(12,14,20,0.82)', r: 18 });
  shadowText(ctx, s, x, y + 3, 56, col, { weight: 900, ls: '3px' }); ctx.restore();
}
RLKIT.scenes.bag = {
  sfx(sc, S) { S('squelch', sc.T.at + 0.2, { gain: -4 }); S('blip', T('red')); S('blip', T('yellow')); S('blip', T('brown')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); return { cam: cam([0.35 - 0.2 * k, 2.9 - 0.4 * k, 2.3 - 0.3 * k], [0, 0, 0.05], 34, 0.012), P: P(t, { macro: 1, reveal: 0.42 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'BAG OF COLOUR', W / 2, 300, 118, { hi: [7, 8, 9, 10, 11, 12] });
    tag(ctx, t, T('red') - 0.05, sc.T.end, CELL(0, 0), 'RED', '#ff6b5b', 250, -170);
    tag(ctx, t, T('yellow') - 0.05, sc.T.end, CELL(0, 1), 'YELLOW', YEL, 260, -470);
    tag(ctx, t, T('brown') - 0.05, sc.T.end, CELL(0, -1), 'BROWN', '#e0b48c', 250, 230);
  },
};
// 4 macro: low orbit, the ring of radial muscles
RLKIT.scenes.ring = {
  sfx(sc, S) { S('blip', T('muscles')); S('stretch', T('wraps'), { gain: -8 }); },
  gl(sc, t) { const a = -0.6 + 0.7 * E(t, sc.T.at, sc.T.end); return { cam: cam([1.25 * Math.sin(a), 0.85, 1.25 * Math.cos(a)], [0, 0, 0], 34, 0.01), P: P(t, { macro: 1, reveal: lerp(0.42, 0.3, E(t, sc.T.at, sc.T.end)) }) }; },
  ui(ctx, sc, t) {
    const c = project([0, 0, 0]), e = project([0.47, 0, 0]); const r = Math.hypot(e[0] - c[0], e[1] - c[1]);
    ring(ctx, t, T('muscles') - 0.1, sc.T.end + 0.2, c[0], c[1], clamp(r, 150, 330), { col: '#9fe3ff' });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'MUSCLE RING', W / 2, 300, 128, { hi: [7, 8, 9, 10] });
    tag(ctx, t, T('wraps'), sc.T.end, [-0.36, 0.02, 0.12], 'MUSCLES', '#9fe3ff', -60, 260);
  },
};
// 5 macro from above: nerves from the brain fire the muscles (2D nerve trunks pinned to the fibre ends)
function nervePts(ang) { const tip = project([0.46 * Math.cos(ang), 0.005, 0.46 * Math.sin(ang)]); const mid = [lerp(W / 2, tip[0], 0.55) + 90 * Math.sin(ang * 3), lerp(560, tip[1], 0.5)];
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; pts.push([a * W / 2 + b * mid[0] + c * tip[0], a * 470 + b * mid[1] + c * tip[1]]); } return pts; }
RLKIT.scenes.nerves = {
  sfx(sc, S) { S('zap', sc.T.at + 0.25, { gain: -4 }); S('zap', T('pull'), { gain: -2 }); S('squelch', T('pull') + 0.1, { gain: -8 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const pl = E(t, T('pull'), T('pull') + 0.5);
    return { cam: cam([0.15, 2.15 - 0.25 * k, 1.05 - 0.15 * k], [0, 0, 0.05], 34, 0.008), P: P(t, { macro: 1, reveal: lerp(0.3, 0.5, pl), glow: E(t, sc.T.at + 0.3, sc.T.at + 0.8) }) }; },
  ui(ctx, sc, t) {
    const k = E(t, sc.T.at + 0.05, sc.T.at + 0.9);
    for (let i = 0; i < 16; i += 2) { const ang = (i / 16) * TAU; glowLine(ctx, nervePts(ang), k, 4, '#ffd98a', { alpha: 0.8 });
      if (k >= 1) { const pts = nervePts(ang), u = ((t * 1.4 + i * 0.07) % 1), q = pts[Math.min(24, Math.floor(u * 24))];
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 20; ctx.beginPath(); ctx.arc(q[0], q[1], 9, 0, TAU); ctx.fill(); ctx.restore(); } }
    shadowText(ctx, 'FROM THE BRAIN', W / 2, 455, 40, '#ffe7a8', { weight: 700, ls: '5px' });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'NERVE SIGNAL', W / 2, 300, 120, { hi: [6, 7, 8, 9, 10, 11] });
    kinetic(ctx, t, T('pull') - 0.05, sc.T.end, 'PULL!', W / 2, 1250, 120, { col: YEL, bar: false });
  },
};
// 6 macro: the bag stretches wide, colour spreads (live meter)
const stretchK = (t) => E(t, T('stretches') - 0.05, T('floods') + 0.3);
RLKIT.scenes.stretch = {
  sfx(sc, S) { S('stretch', T('stretches'), { gain: -2 }); S('ding', T('floods')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.4); return { cam: cam([0.25 - 0.1 * k, 1.75 - 0.35 * k, 1.35 - 0.3 * k], [0, 0, 0.02], 34, 0.008), P: P(t, { macro: 1, reveal: lerp(0.5, 1.0, stretchK(t)), glow: 0.6 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, T('floods') - 0.55, 'STRETCHED', W / 2, 300, 140, { hi: [] });
    kinetic(ctx, t, T('floods') - 0.15, sc.T.end, 'COLOUR OUT', W / 2, 300, 136, { col: YEL, stagger: 0.03 });
    const area = Math.pow(lerp(0.07, 0.34, lerp(0.5, 1, stretchK(t))) / 0.34, 2);
    meter(ctx, t, sc.T.at + 0.3, sc.T.end + 0.1, W / 2, 1220, 620, area, 'colour showing', { from: area, val: () => `${Math.round(area * 100)}%` });
  },
};
// 7 macro: let go, elastic snap back to a speck (wider view, every organ shrinks)
const speckK = (t) => { const x = clamp(inv(T('Let go') + 0.15, T('Let go') + 0.6, t)); return 1 - spring(x); };
RLKIT.scenes.speck = {
  sfx(sc, S) { S('pop', T('shrinks'), { gain: -2 }); S('blip', T('speck')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.4); return { cam: cam([0.6 - 0.3 * k, 2.4 + 0.9 * k, 2.1 + 0.5 * k], [0, 0, 0], 34, 0.006), P: P(t, { macro: 1, reveal: clamp(0.02 + 0.98 * speckK(t), 0, 1.1) }) }; },
  ui(ctx, sc, t) {
    const c = project([0, 0, 0]), e = project([lerp(0.07, 0.34, speckK(t)), 0, 0]); const r = Math.max(36, Math.hypot(e[0] - c[0], e[1] - c[1]) * 1.25);
    ring(ctx, t, T('shrinks') - 0.1, sc.T.end + 0.2, c[0], c[1], r, {});
    kinetic(ctx, t, sc.T.at + 0.1, T('speck') - 0.5, 'LET GO', W / 2, 300, 140, {});
    kinetic(ctx, t, T('speck') - 0.1, sc.T.end, 'SPECK', W / 2, 300, 150, { col: YEL, stagger: 0.04 });
  },
};
// 8 fire thousands at once: pale octopus floods red from the head outwards; live timer
const fireK = (t) => clamp(inv(T('thousands'), T('thousands') + 0.42, t));
RLKIT.scenes.fire = {
  sfx(sc, S) { S('flush', T('thousands') - 0.05); S('riser', T('changes') - 0.4, { gain: -6 }); S('stamp', T('under a second')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 1);
    return { cam: cam([1.9 - 0.6 * k, 1.75 - 0.2 * k, 5.0 - 0.6 * k], [0, 0.5, 0], 34, 0.012), P: P(t, { level: 0.92, from: 0.03, front: lerp(-0.4, 3.3, ease.out(fireK(t))), cloud: lerp(0, 0.7, E(t, T('changes'), T('changes') + 0.8)) }) }; },
  ui(ctx, sc, t) {
    const a = fade(t, sc.T.at + 0.1, sc.T.end + 0.2, 0.25);
    if (a > 0) { const v = 0.42 * fireK(t); ctx.save(); ctx.globalAlpha *= a; card(ctx, W / 2, 330, 560, 230, 0.85);
      shadowText(ctx, `${v.toFixed(2)} s`, W / 2, 312, 140, fireK(t) >= 1 ? YEL : '#fff', { weight: 900 });
      shadowText(ctx, 'THOUSANDS AT ONCE', W / 2, 405, 34, YEL, { weight: 700, ls: '4px' }); ctx.restore(); }
    stamp(ctx, t, T('under a second') - 0.02, sc.T.end + 0.1, 'UNDER 1 SECOND', W / 2, 1250, { size: 84, col: YEL, rot: -0.04 });
  },
};
// 9 shiny cells: low side orbit, pale skin with iridophore sheen
RLKIT.scenes.shine = {
  sfx(sc, S) { S('shimmer', T('shiny') - 0.1); S('blip', T('blues')); S('ding', T('whites'), { gain: -4 }); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end); const a = -0.95 + 0.4 * k;
    return { cam: cam([2.9 * Math.sin(a), 0.85 + 0.15 * k, 2.9 * Math.cos(a)], [0, 0.58, -0.1], 34, 0.015, -0.03), P: P(t, { level: 0.1, mottle: 0.5, cloud: 0.15, iri: E(t, sc.T.at + 0.2, T('blues')) }) }; },
  ui(ctx, sc, t) {
    streak(ctx, t, T('blues') - 0.1, { col: '#9fe3ff', a: 0.35 });
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'SHINY CELLS', W / 2, 290, 128, {});
    kinetic(ctx, t, T('blues') - 0.1, sc.T.end, 'BLUES & WHITES', W / 2, 420, 100, { col: '#9fe3ff', bar: false, stagger: 0.025 });
  },
};
// 10 bumps rise to copy rock: grazing 3/4 on the mantle, rock behind
RLKIT.scenes.bumps = {
  sfx(sc, S) { S('crackle', T('rise') - 0.1); S('blip', T('copy rock')); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5);
    return { cam: cam([-1.55 + 0.3 * k, 1.3 - 0.1 * k, 1.75 - 0.3 * k], [0, 0.72, -0.35], 34, 0.012, 0.03), P: P(t, { level: 0.72, pap: E(t, T('rise') - 0.1, T('rise') + 0.9), camo: 0.4 * E(t, T('copy rock') - 0.1, sc.T.end) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, sc.T.end, 'BUMPS UP', W / 2, 290, 140, { hi: [] });
    kinetic(ctx, t, T('copy rock') - 0.1, sc.T.end, 'COPY ROCK', W / 2, 420, 110, { col: YEL, bar: false });
    tag(ctx, t, T('copy rock'), sc.T.end, [-0.75, 0.9, -1.2], 'ROCK', '#e8e2d8', 200, 60);
  },
};
// 11 the weird part: extreme close-up of the eye, cold light. Colour blind; how they match is NOT PROVEN
const EYEW = [0.25, 0.575, 0.205], EYEF = [0.7526, 0.1505, 0.6412];
RLKIT.scenes.blind = {
  sfx(sc, S) { S('mystery', sc.T.at + 0.1, { gain: -3 }); S('blip', T('colour blind')); S('stamp', T("isn't proven")); },
  gl(sc, t) { const k = E(t, sc.T.at, sc.T.end + 0.5); const d = 0.95 - 0.3 * k;
    const pos = [EYEW[0] + EYEF[0] * d + 0.12 - 0.2 * k, EYEW[1] + EYEF[1] * d + 0.1, EYEW[2] + EYEF[2] * d];
    return { cam: cam(pos, EYEW, 32, 0.006, -0.02), P: P(t, { level: 0.72, cold: E(t, sc.T.at, sc.T.at + 0.6), cloud: 0.3, haze: 0.6 }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, T('colour blind') - 0.5, 'WEIRD PART', W / 2, 300, 130, {});
    kinetic(ctx, t, T('colour blind') - 0.1, T('How they match') - 0.45, 'COLOUR BLIND', W / 2, 300, 128, { hi: [7, 8, 9, 10, 11] });
    kinetic(ctx, t, T('How they match') - 0.05, sc.T.end, 'HOW DO THEY MATCH?', W / 2, 300, 92, { bar: false, stagger: 0.018 });
    stamp(ctx, t, T("isn't proven") - 0.02, sc.T.end + 0.2, 'NOT PROVEN', W / 2, 450, { size: 96, col: '#e8e8e8', rot: -0.05 });
  },
};
// 12 real trick: pull back to the opening position while the octopus melts into the rock (loops into the hook)
RLKIT.scenes.end = {
  sfx(sc, S) { S('vanish', T('Blink')); S('ding', T('gone')); S('bubbles', T('gone') + 0.4, { gain: -8 }); },
  gl(sc, t) { const k = E(t, sc.T.at, DURATION); const cm = E(t, T('Blink') - 0.15, T('gone') + 0.25);
    return { cam: cam(lerp3([0.2, 1.25, 3.4], HOOK0.pos, k), lerp3([0, 0.55, -0.3], HOOK0.tgt, k), 34, 0.02), P: P(t, { camo: cm, pap: cm, level: 0.5, cloud: 0.5 * (1 - cm) }) }; },
  ui(ctx, sc, t) {
    kinetic(ctx, t, sc.T.at + 0.1, T('Blink') - 0.45, 'REAL TRICK:', W / 2, 280, 110, { bar: false, col: YEL });
    kinetic(ctx, t, T('Blink') - 0.1, T('gone') - 0.4, 'BLINK...', W / 2, 300, 140, {});
    kinetic(ctx, t, T('gone') - 0.05, DURATION + 1, 'GONE.', W / 2, 300, 160, { col: YEL, stagger: 0.05 });
  },
};
