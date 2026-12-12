// "Real" style: photoreal studio renders in one WebGL2 raymarcher (no Blender, no AI video), with clean documentary
// motion-graphics overlays and captions drawn on top in 2D. Born from the terra landscape test (web/terra.html).
// Physically based: GGX metals/dielectrics, stochastic glossy reflections (1 traced bounce), soft area-light shadows,
// SDF ambient occlusion, thin-film interference (soap films), emissive volumes (flames), thin-lens depth of field and
// shutter motion blur from SPP jittered sub-frames accumulated in fp16, then bloom / CA / vignette / ACES / grain.
//
// A film is a kit (js/rl-<kit>.js, short.json "kit"):
//   RLKIT.glsl   GLSL defining:  vec2 map(vec3 p)                      (distance, material id)
//                                Mat material(float id, vec3 p, vec3 n, vec3 rd)
//                                vec3 env(vec3 d)                       (background / reflections)
//                                vec3 ambient(vec3 n)                   (diffuse sky light)
//                                const int NLIGHT; void getLight(int i, vec3 p, out vec3 L, out vec3 col, out float dist, out float soft)
//                optional:       #define HAS_VOLUME + vec4 volume(vec3 ro, vec3 rd, float tmax, float jit)
//                                Mat.ior > 0 = smooth dielectric (ice/glass): Fresnel reflection of env + light glints,
//                                  Mat.disp > 0 = dispersion (ior spread violet..red; each sample traces one wavelength, rainbow 'fire'),
//                                  refracted ray followed (TIR handled), Beer absorption via Mat.absorb; #define MAXB for more hops.
//                                #define HAS_INTERIOR + vec4 interior(ro, rd, tmax, jit): scattering inside a dielectric (rgb add, a transmit).
//                                Globals: THRU (dielectric hops so far, e.g. show softboxes in env through glass), SHADOWING (true
//                                  inside shadow rays: map() may drop see-through objects so they cast no black shadow), AOING (same, for AO).
//   RLKIT.scenes[type] = { cues, prep(sc), sfx(sc, S), gl(sc, t, lt) -> { cam: {pos, tgt, fov, focus, aper, roll}, P: [..24], V: [[4]..16], id },
//                          ui(ctx, sc, t, lt), review(sc) }
//   RLKIT.fonts (extra CSS font strings to preload), RLKIT.accent (caption colour), RLKIT.expo, RLKIT.spp, RLKIT.grade(c) GLSL snippet (optional)
//   RLKIT.look { bloom, vig, grain, sat, fill (ambient gain, 1), backdrop [r,g,b] (lit studio wall behind the subject, linear) };
//     a scene in short.json may override "fill" / "backdrop". RLKIT.sps = shutter samples per second of film (960).
// Uniforms available to kit GLSL: uTime, uP[24], uV[16], uScene, uSeed.
// Motion transitions (11 Nov 2026): short.json scene "tr": "whip" (camera whip-pan + directional blur, cut at the peak),
//   "zoom" (push through + radial blur), "flash" (light-flash cut), "cut"; default = 0.4 s dissolve. "trDir": 1 | -1.
// Kinetic 2D helpers: kinetic() spring-letter headline + wipe bar, counter(), ring() HUD target ring, meter(), pin3()
//   3D-tracked callout, streak() light sweep.
'use strict';

const RL = { scenes: [], ctx: null, stage: null, gl: null, cam: null };
const RLKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || String(W), 10);
const RW = RENDER_W, RH = Math.round((RENDER_W * H) / W);
const SPP_Q = params.get('spp');
const DRAFT = params.has('draft');

// ---------------------------------------------------------------- GLSL
const GL_HEAD = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes, uJit, uLens; uniform float uTime, uSeed;
uniform vec3 uRo, uFw, uRt, uUp; uniform float uFov, uFocus, uAper;
uniform float uP[24]; uniform vec4 uV[16]; uniform int uScene;
uniform float uFill; uniform vec3 uBack;
out vec4 fragColor;
#define PI 3.14159265
#define TAU 6.2831853
uint hu(uint x){ x ^= x>>16; x *= 0x7feb352du; x ^= x>>15; x *= 0x846ca68bu; x ^= x>>16; return x; }
float h1(float n){ return float(hu(uint(int(floor(n)) + (1<<20)))) * (1.0/4294967296.0); }
float h2(ivec2 p){ uvec2 q = uvec2(p + ivec2(1<<20)); return float(hu(q.x + hu(q.y))) * (1.0/4294967296.0); }
float h3(ivec3 p){ uvec3 q = uvec3(p + ivec3(1<<20)); return float(hu(q.x + hu(q.y + hu(q.z)))) * (1.0/4294967296.0); }
float noise3(vec3 x){
  vec3 fl = floor(x); ivec3 i = ivec3(fl); vec3 f = x - fl; f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i), h3(i+ivec3(1,0,0)), f.x), mix(h3(i+ivec3(0,1,0)), h3(i+ivec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i+ivec3(0,0,1)), h3(i+ivec3(1,0,1)), f.x), mix(h3(i+ivec3(0,1,1)), h3(i+ivec3(1,1,1)), f.x), f.y), f.z);
}
float fbm3(vec3 p, int o){ float a = 0.0, b = 0.5; for (int i = 0; i < 8; i++){ if (i >= o) break; a += b*noise3(p); p = p*2.03 + vec3(17.1, 3.7, 9.2); b *= 0.5; } return a; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float sdBox(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q,0.0)) + min(max(q.x,max(q.y,q.z)),0.0); }
float sdCyl(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x,d.y),0.0) + length(max(d,0.0)); }
float sdRCyl(vec3 p, float r, float h, float rr){ vec2 d = vec2(length(p.xz) - r + rr, abs(p.y) - h + rr); return min(max(d.x,d.y),0.0) + length(max(d,0.0)) - rr; }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0-h); }
vec2 opU(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
struct Mat { vec3 alb; float rough; float metal; vec3 emit; float film; float sss; vec3 sssCol; float spec; float ior; vec3 absorb; float disp; };
Mat defMat(){ Mat m; m.alb = vec3(0.5); m.rough = 0.5; m.metal = 0.0; m.emit = vec3(0.0); m.film = 0.0; m.sss = 0.0; m.sssCol = vec3(1.0); m.spec = 1.0; m.ior = 0.0; m.absorb = vec3(0.0); m.disp = 0.0; return m; }
float RNDS = 0.0; ivec3 RNDP; int BOUNCE = 0; int THRU = 0; bool SHADOWING = false; bool AOING = false; float WL = -1.0;
float rnd(){ RNDS += 1.0; return h3(RNDP + ivec3(0, 0, int(RNDS)*7919)); }
// per-pixel shutter phase in 0..1 (constant for the whole pixel sample, so map() stays consistent): use it to spread fast periodic
// motion (spinning blades, wheels) inside the shutter. Per-sample phases alone show as stepped ghost copies.
float PXJ = 0.0; float shutterJ(){ return fract(uSeed*0.618034 + PXJ); }
vec3 rndDir(){ float z = rnd()*2.0-1.0, a = rnd()*TAU, r = sqrt(1.0-z*z); return vec3(r*cos(a), r*sin(a), z); }
`;

const GL_CORE = `
#ifndef MAXT
#define MAXT 60.0
#endif
#ifndef STEPS
#define STEPS 220
#endif
#ifndef MAXB
#define MAXB 6
#endif
float trace(vec3 ro, vec3 rd, float tmax, out float id, bool inside){
  float t = 0.0; id = -1.0;
  for (int i = 0; i < STEPS; i++){
    vec2 h = map(ro + rd*t); float d = inside ? -h.x : h.x;
    if (d < 0.00025 + 0.0004*t){ id = h.y; return t; }
    t += d*0.9; if (t > tmax) break;
  }
  return -1.0;
}
vec3 calcN(vec3 p, float t){
  float e = 0.0004 + 0.0002*t; vec2 k = vec2(1.0,-1.0);
  return normalize(k.xyy*map(p + k.xyy*e).x + k.yyx*map(p + k.yyx*e).x + k.yxy*map(p + k.yxy*e).x + k.xxx*map(p + k.xxx*e).x);
}
float softShadow(vec3 ro, vec3 rd, float tmax, float k){
  float res = 1.0, t = 0.004; SHADOWING = true;
  for (int i = 0; i < 64; i++){
    float h = map(ro + rd*t).x; res = min(res, k*h/t);
    t += clamp(h, 0.003, 0.25); if (res < 0.002 || t > tmax) break;
  }
  SHADOWING = false; res = clamp(res, 0.0, 1.0); return res*res*(3.0-2.0*res);
}
float calcAO(vec3 p, vec3 n){
  float o = 0.0, s = 1.0; AOING = true;   // AOING: map() may drop see-through objects (water) so they don't darken AO
  for (int i = 0; i < 5; i++){ float h = 0.01 + 0.06*float(i); o += (h - map(p + n*h).x)*s; s *= 0.75; }
  AOING = false; return clamp(1.0 - 2.2*o, 0.0, 1.0);
}
// soap-film reflectance (thickness in nm, cosine of incidence), spectral -> RGB
vec3 filmR(float d, float ci){
  float n = 1.33, st = sqrt(max(0.0, 1.0 - ci*ci))/n, ct = sqrt(1.0 - st*st);
  float rs = (ci - n*ct)/(ci + n*ct), rp = (n*ci - ct)/(n*ci + ct);
  if (d > 3000.0){ float a = rs*rs, b = rp*rp; return vec3(0.5*(2.0*a/(1.0+a) + 2.0*b/(1.0+b))); }   // incoherent: colourless
  vec3 acc = vec3(0.0), wsum = vec3(0.0);
  for (int i = 0; i < 16; i++){
    float l = 400.0 + 300.0*(float(i)+0.5)/16.0;
    float c = cos(4.0*PI*n*d*ct/l);
    float s2 = rs*rs, p2 = rp*rp;
    float R = 0.5*(2.0*s2*(1.0 - c)/(1.0 + s2*s2 - 2.0*s2*c) + 2.0*p2*(1.0 - c)/(1.0 + p2*p2 - 2.0*p2*c));
    vec3 w = vec3(exp(-pow((l-600.0)/45.0,2.0)) + 0.35*exp(-pow((l-445.0)/25.0,2.0)), exp(-pow((l-550.0)/45.0,2.0)), exp(-pow((l-450.0)/30.0,2.0)));
    acc += R*w; wsum += w;
  }
  return acc/wsum;
}
// RGB weight of one wavelength sample (mean 1 per channel over WL in [0,1], so white stays white on average)
vec3 specW(float x){ return vec3(exp(-pow((x-0.85)/0.17, 2.0))/0.2694, exp(-pow((x-0.5)/0.17, 2.0))/0.3013, exp(-pow((x-0.15)/0.17, 2.0))/0.2694); }
float ggxD(float nh, float a){ float a2 = a*a; float d = nh*nh*(a2-1.0)+1.0; return a2/(PI*d*d); }
float smithG(float nv, float nl, float a){ float k = a*0.5; return nl/(nl*(1.0-k)+k) * nv/(nv*(1.0-k)+k); }
vec3 shadeDirect(vec3 p, vec3 n, vec3 rd, Mat m, float ao, bool cheap){
  vec3 v = -rd; float nv = max(dot(n, v), 1e-3);
  vec3 F0 = mix(vec3(0.04), m.alb, m.metal);
  vec3 col = m.emit;
  float a = max(m.rough*m.rough, 0.002);
  // seen in a glossy reflection: widen the highlight lobe. A sharp highlight caught by a few random reflection rays is sparkle that
  // no sample count averages out (blade tips, wet floors).
  if (cheap) a = max(a, 0.3);
  for (int i = 0; i < NLIGHT; i++){
    vec3 L, lc; float ld, ls; getLight(i, p, L, lc, ld, ls);
    float nl = dot(n, L);
    float wrap = m.sss > 0.0 ? max(0.0, (nl + 0.6)/1.6)*m.sss : 0.0;
    if (nl <= 0.0 && wrap <= 0.0) continue;
    float sh = cheap ? 1.0 : softShadow(p + n*0.003, L, ld, ls);
    nl = max(nl, 0.0);
    vec3 h = normalize(L + v); float nh = max(dot(n, h), 0.0), vh = max(dot(v, h), 0.0);
    vec3 F = F0 + (1.0 - F0)*pow(1.0 - vh, 5.0);
    vec3 spec = ggxD(nh, a)*smithG(nv, nl, a)*F/(4.0*nv*max(nl,1e-3) + 1e-4)*m.spec;
    vec3 dif = (1.0 - m.metal)*(1.0 - F)*m.alb/PI;
    col += lc*(sh*nl*(dif + spec) + wrap*m.sssCol*m.alb*mix(1.0, sh, 0.5)/PI);
  }
  col += (1.0 - m.metal)*m.alb*ambient(n)*ao*uFill;
  return col;
}
vec3 radiance(vec3 ro, vec3 rd, float jit){
  vec3 col = vec3(0.0), thr = vec3(1.0); bool inside = false, refl = false;
  float lastIor = 0.0;
  for (int b = 0; b < MAXB; b++){
    BOUNCE = refl ? 1 : 0;
    float id; float t = trace(ro, rd, MAXT, id, inside);
#ifdef HAS_VOLUME
    if (!refl){ vec4 vv = volume(ro, rd, t < 0.0 ? MAXT : t, jit); col += thr*vv.rgb; thr *= vv.a; }
#endif
#ifdef HAS_INTERIOR
    if (inside && lastIor > 0.0){ vec4 iv = interior(ro, rd, t < 0.0 ? 4.0 : t, jit); col += thr*iv.rgb; thr *= iv.a; }
#endif
    if (t < 0.0){
      vec3 e = env(rd);
      // look.backdrop: a lit studio wall behind the subject instead of a black void (camera rays only, so reflections keep the kit's softboxes)
      if (!refl) e += uBack*(0.55 + 0.45*smoothstep(-0.25, 0.75, rd.y));
      col += thr*e; break;
    }
    vec3 p = ro + rd*t; vec3 n = calcN(p, t); if (inside) n = -n;
    Mat m = material(id, p, n, rd);
    if (m.ior > 0.0){                           // smooth dielectric (ice, glass): deterministic split, follow the refracted ray
      float ior = m.ior; bool wlNew = false;
      if (m.disp > 0.0){                        // dispersion: the refracted ray carries one wavelength (stratified over SPP)
        if (WL < 0.0){ WL = fract(h2(ivec2(gl_FragCoord.xy)) + uSeed*0.618034); wlNew = true; }
        ior += m.disp*(0.5 - WL);               // WL 0 = violet (bends most) .. 1 = red
      }
      lastIor = ior; THRU++;
      float ci = clamp(dot(-rd, n), 0.0, 1.0);
      float f0 = pow((ior - 1.0)/(ior + 1.0), 2.0), F = f0 + (1.0 - f0)*pow(1.0 - ci, 5.0);
      vec3 rr = reflect(rd, n);
      if (inside) thr *= exp(-m.absorb*t);
      vec3 tr = refract(rd, n, inside ? ior : 1.0/ior);
      if (!inside){
        vec3 Ls = env(rr);
        for (int i = 0; i < NLIGHT; i++){ vec3 L, lc; float ld, ls; getLight(i, p, L, lc, ld, ls); Ls += lc*pow(max(dot(rr, L), 0.0), 400.0)*25.0; }
        col += thr*F*Ls*m.spec;
      }
      col += thr*m.emit;
      if (dot(tr, tr) < 1e-5){ ro = p + n*0.002; rd = rr; continue; }   // total internal reflection
      thr *= (1.0 - F)*m.alb; if (wlNew) thr *= specW(WL); ro = p - n*0.003; rd = tr; inside = !inside; continue;
    }
    if (m.film > 0.0){                          // thin soap film: reflect with interference, pass straight through
      float ci = clamp(dot(-rd, n), 0.0, 1.0);
      vec3 R = filmR(m.film, ci);
      vec3 rr = reflect(rd, n);
      vec3 Ls = env(rr);
      for (int i = 0; i < NLIGHT; i++){ vec3 L, lc; float ld, ls; getLight(i, p, L, lc, ld, ls); Ls += lc*pow(max(dot(rr, L), 0.0), 900.0)*60.0; }
      col += thr*R*Ls*m.spec + thr*m.emit;
      thr *= (1.0 - R)*m.alb; ro = p + rd*(0.004 + 0.0012*t)/max(abs(dot(rd, n)), 0.15); inside = !inside; continue;
    }
    float ao = refl ? 1.0 : calcAO(p, n);
    col += thr*shadeDirect(p, n, rd, m, ao, refl);
    if (refl) break;
    // one glossy reflection bounce (stochastic lobe, averaged by SPP)
    vec3 F0 = mix(vec3(0.04), m.alb, m.metal);
    float nv = max(dot(n, -rd), 0.0);
    vec3 F = F0 + (max(vec3(1.0 - m.rough), F0) - F0)*pow(1.0 - nv, 5.0);
    if (max(F.r, max(F.g, F.b))*m.spec < 0.01) break;
    vec3 r = normalize(reflect(rd, n) + m.rough*m.rough*rndDir()*0.8);
    if (dot(r, n) < 0.0) r = reflect(r, n);
    thr *= F*m.spec*ao; ro = p + n*0.002; rd = r; refl = true;
  }
  return col;
}
void main(){
  RNDP = ivec3(gl_FragCoord.xy, int(uSeed*1013.0));
  PXJ = h2(ivec2(gl_FragCoord.xy));
  float jit = rnd();
  vec2 fc = gl_FragCoord.xy + uJit;
  vec2 uv = (2.0*fc - uRes)/uRes.y;
  float fl = 1.0/tan(0.5*uFov);
  vec3 rd = normalize(uv.x*uRt + uv.y*uUp + fl*uFw);
  vec3 ro = uRo;
  if (uAper > 0.0){   // thin lens
    vec3 fp = ro + rd*(uFocus/dot(rd, uFw));
    ro += (uLens.x*uRt + uLens.y*uUp)*uAper;
    rd = normalize(fp - ro);
  }
  vec3 c = radiance(ro, rd, jit);
  c = min(c, vec3(60.0));   // firefly clamp
  fragColor = vec4(c, 1.0);
}`;

const GL_POST = `#version 300 es
precision highp float;
uniform sampler2D uAcc; uniform float uExpo, uSeed, uBloom, uVig, uGrain, uSat, uRad, uFlash; uniform vec2 uRes, uDir;
out vec4 o;
vec3 aces(vec3 x){
  const mat3 A = mat3(0.59719,0.07600,0.02840, 0.35458,0.90834,0.13383, 0.04823,0.01566,0.83777);
  const mat3 B = mat3(1.60475,-0.10208,-0.00327, -0.53108,1.10813,-0.07276, -0.07367,-0.00605,1.07602);
  x = A*x; vec3 a = x*(x+0.0245786)-0.000090537; vec3 b = x*(0.983729*x+0.4329510)+0.238081; return clamp(B*(a/b), 0.0, 1.0);
}
float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes, d = uv - 0.5;
  float ca = 0.0012 + 0.02*uRad + 0.4*length(uDir); vec3 c;
  if (uRad > 0.0 || dot(uDir, uDir) > 0.0){   // transition blur: directional (whip pan) + radial (zoom through)
    c = vec3(0.0);
    for (int i = 0; i < 24; i++){ float f = (float(i) + 0.5)/24.0; vec2 q = uv + uDir*(f - 0.5) - d*uRad*f;
      c += vec3(texture(uAcc, q - d*ca).r, texture(uAcc, q).g, texture(uAcc, q + d*ca).b); }
    c /= 24.0;
  } else { c.r = texture(uAcc, uv - d*ca).r; c.g = texture(uAcc, uv).g; c.b = texture(uAcc, uv + d*ca).b; }
  vec3 bl = vec3(0.0); float ws = 0.0;
  for (int l = 1; l <= 7; l++){ float w = pow(0.8, float(l)); bl += textureLod(uAcc, uv, float(l)).rgb*w; ws += w; }
  bl /= ws;
  c += max(bl - 0.6, 0.0)*uBloom + bl*uBloom*0.08;
  c *= uExpo; c += uFlash*(1.0 + c);
  c = max(mix(vec3(dot(c, vec3(0.2126,0.7152,0.0722))), c, uSat), 0.0);
  c *= 1.0 - uVig*pow(length(d*vec2(uRes.x/uRes.y, 1.0))*1.25, 2.2);
  c = srgb(aces(c));
  float g = hash(gl_FragCoord.xy + uSeed*113.7) + hash(gl_FragCoord.xy*1.37 + uSeed*71.3) - 1.0;
  c += g*uGrain*(1.0 - 0.6*dot(c, vec3(0.3,0.59,0.11)));
  o = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
const GL_VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

// ---------------------------------------------------------------- GL setup
function glInit() {
  const cv = document.createElement('canvas'); cv.width = RW; cv.height = RH;
  const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: false });
  if (!gl) throw new Error('no WebGL2');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no EXT_color_buffer_float');
  const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(sh); console.error(log); throw new Error('shader: ' + log.slice(0, 400)); } return sh; };
  const prog = (fs) => {
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, GL_VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  };
  const scene = prog(GL_HEAD + RLKIT.glsl + GL_CORE), post = prog(GL_POST);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const acc = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, acc);
  gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(RW, RH))) + 1, gl.RGBA16F, RW, RH);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, acc, 0);
  return { cv, gl, scene, post, acc, fb };
}
function fence(gl) {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  return new Promise((res) => { const poll = () => { const r = gl.clientWaitSync(s, 0, 0);
    if (r === gl.TIMEOUT_EXPIRED) setTimeout(poll, 1); else { gl.deleteSync(s); res(); } }; poll(); });
}
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] };
function camBasis(c) {
  const fw = v3.norm(v3.sub(c.tgt, c.pos)); let rt = v3.norm(v3.cross(fw, [0, 1, 0])); let up = v3.cross(rt, fw);
  if (c.roll) { const cr = Math.cos(c.roll), sr = Math.sin(c.roll); const r2 = v3.add(v3.mul(rt, cr), v3.mul(up, sr)); up = v3.add(v3.mul(up, cr), v3.mul(rt, -sr)); rt = r2; }
  return { pos: c.pos, fw, rt, up, fov: c.fov ?? 40 };
}
// screen position of a world point for the current frame's camera (for labels pinned to 3D things)
function project(p, cam = RL.cam) {
  if (!cam) return [W / 2, H / 2, 0];
  const b = camBasis(cam), d = v3.sub(p, b.pos), z = v3.dot(d, b.fw); if (z <= 0.01) return [-1e4, -1e4, z];
  const fl = 1 / Math.tan(((b.fov * Math.PI) / 180) / 2);
  const x = (v3.dot(d, b.rt) / z) * fl, y = (v3.dot(d, b.up) / z) * fl;   // in units of half-height
  return [W / 2 + (x * H) / 2, H / 2 - (y * H) / 2, z];
}
function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

// Motion transitions (short.json scene "tr"): 'whip' (camera whip-pan + directional blur, hard cut at the peak),
// 'zoom' (push through the old shot into the new one + radial blur), 'flash' (light flash cut), 'cut'; default = dissolve.
// "trDir": 1 | -1 sets the whip direction. Width of each side = MT seconds.
const MT = 0.24, MOTION_TR = new Set(['whip', 'zoom', 'flash']);
function trState(t) {   // nearest motion transition: {sc, e (0..1 peak), side (-1 before the cut, +1 after)}
  for (let i = 1; i < RL.scenes.length; i++) {
    const S = RL.scenes[i]; if (!MOTION_TR.has(S.tr)) continue;
    const d = t - S.T.at; if (Math.abs(d) < MT) return { S, e: Math.pow(1 - Math.abs(d) / MT, 2), side: d < 0 ? -1 : 1 };
  }
  return null;
}
function sceneGL(sc, t) {
  const def = RLKIT.scenes[sc.type], lt = t - sc.T.at;
  const g = def.gl(sc, t, lt) || {};
  const ts = g.cam && trState(t);
  if (ts) {
    const c = { ...g.cam }, e = ts.e, dir = ts.S.trDir ?? 1;
    if (ts.S.tr === 'whip') {   // yaw the view around the camera: old shot flies off one way, new shot lands from the other
      const a = 0.55 * e * dir * (ts.side < 0 ? 1 : -1), f = v3.sub(c.tgt, c.pos), ca = Math.cos(a), sa = Math.sin(a);
      c.tgt = v3.add(c.pos, [f[0] * ca - f[2] * sa, f[1], f[0] * sa + f[2] * ca]);
      c.roll = (c.roll ?? 0) + 0.06 * e * dir;
    } else if (ts.S.tr === 'zoom') c.fov = (c.fov ?? 40) * (ts.side < 0 ? 1 - 0.55 * e : 1 + 0.7 * e);
    g.cam = c;
  }
  return g;
}
function setScene(G, g, st, s) {
  const { gl, scene } = G, u = scene.u, c = g.cam, b = camBasis(c);
  gl.uniform3fv(u.uRo, b.pos); gl.uniform3fv(u.uFw, b.fw); gl.uniform3fv(u.uRt, b.rt); gl.uniform3fv(u.uUp, b.up);
  gl.uniform1f(u.uFov, (b.fov * Math.PI) / 180); gl.uniform1f(u.uFocus, c.focus ?? Math.hypot(...v3.sub(c.tgt, c.pos))); gl.uniform1f(u.uAper, c.aper ?? 0);
  const P = new Float32Array(24); (g.P || []).forEach((v, i) => { P[i] = v; }); if (u.uP) gl.uniform1fv(u.uP, P);
  const V = new Float32Array(64); (g.V || []).forEach((q, i) => { for (let k = 0; k < 4; k++) V[i * 4 + k] = q[k] ?? 0; }); if (u.uV) gl.uniform4fv(u.uV, V);
  if (u.uScene) gl.uniform1i(u.uScene, g.id ?? 0);
  gl.uniform1f(u.uTime, st);
  // lens sample on a disc (concentric-ish via halton)
  const r = Math.sqrt(halton(s + 1, 5)), a = TAU * halton(s + 1, 7);
  gl.uniform2f(u.uLens, r * Math.cos(a), r * Math.sin(a));
}
const TR = 0.4;   // cross-dissolve between scenes (s)
async function renderGL(t) {
  const G = RL.G, { gl, scene, post } = G;
  // final frames get at least SPS shutter samples per second of film (32 at 30 fps, 16 at 60): fewer shows as stepped ghosts on fast motion
  const spp = SPP_Q ? +SPP_Q : DRAFT ? 2 : Math.max(RLKIT.spp ?? 10, Math.ceil((RLKIT.sps ?? 960) / FPS));
  const sc = sceneAt(RL.scenes, t), i = RL.scenes.indexOf(sc), prev = RL.scenes[i - 1];
  const k = prev && sc.tr !== 'cut' && !MOTION_TR.has(sc.tr) && t < sc.T.at + TR ? ease.inOut(inv(sc.T.at, sc.T.at + TR, t)) : 1;
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb); gl.viewport(0, 0, RW, RH);
  gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(scene.p); gl.uniform2f(scene.u.uRes, RW, RH);
  { const lk = RLKIT.look || {}, bk = sc.backdrop ?? lk.backdrop ?? [0, 0, 0];
    if (scene.u.uFill) gl.uniform1f(scene.u.uFill, sc.fill ?? lk.fill ?? 1); if (scene.u.uBack) gl.uniform3f(scene.u.uBack, bk[0], bk[1], bk[2]); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE);
  const strips = Math.max(1, Math.round((RW * RH) / 260000));
  const jobs = [];
  if (k < 1) { const n = Math.max(1, Math.round(spp * (1 - k))); for (let s = 0; s < n; s++) jobs.push([prev, (1 - k) / n, s]); }
  if (k > 0) { const n = Math.max(1, Math.round(spp * k)); for (let s = 0; s < n; s++) jobs.push([sc, k / n, s]); }
  const mb = RLKIT.shutter ?? 0.5;
  for (const [S, w, s] of jobs) {
    const st = Math.max(0, t + ((s + 0.5) / spp - 0.5) * mb / FPS);
    const g = sceneGL(S, st); if (S === sc || k < 0.5) RL.cam = g.cam;
    setScene(G, g, st, s);
    gl.uniform2f(scene.u.uJit, halton(s + 1, 2) - 0.5, halton(s + 1, 3) - 0.5);
    gl.uniform1f(scene.u.uSeed, s + 1 + (t * 31.7) % 97);
    gl.blendColor(0, 0, 0, w);
    gl.enable(gl.SCISSOR_TEST);
    for (let q = 0; q < strips; q++) {
      const y0 = Math.floor((q * RH) / strips), y1 = Math.floor(((q + 1) * RH) / strips);
      gl.scissor(0, y0, RW, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      await fence(gl);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  RL.cam = sceneGL(sc, t).cam;
  gl.disable(gl.BLEND);
  gl.bindTexture(gl.TEXTURE_2D, G.acc); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RW, RH);
  gl.useProgram(post.p);
  const pu = post.u, look = RLKIT.look || {};
  gl.uniform1i(pu.uAcc, 0); gl.uniform1f(pu.uExpo, (RLKIT.expo ?? 1) * (sc.expo ?? 1));
  gl.uniform1f(pu.uBloom, look.bloom ?? 0.35); gl.uniform1f(pu.uVig, look.vig ?? 0.25); gl.uniform1f(pu.uGrain, look.grain ?? 0.018); gl.uniform1f(pu.uSat, look.sat ?? 1);
  gl.uniform1f(pu.uSeed, (t * 7.31) % 50 + 1); gl.uniform2f(pu.uRes, RW, RH);
  const ts = trState(t), te = ts ? ts.e : 0, tt = ts?.S.tr;
  gl.uniform2f(pu.uDir, tt === 'whip' ? 0.16 * te * (ts.S.trDir ?? 1) : 0, 0);
  gl.uniform1f(pu.uRad, tt === 'zoom' ? 0.22 * te : 0);
  gl.uniform1f(pu.uFlash, tt === 'flash' ? 1.6 * Math.pow(te, 1.5) : tt === 'zoom' ? 0.12 * te : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  await fence(gl);
}

// ---------------------------------------------------------------- 2D overlay kit (documentary motion graphics)
const ACC = () => RLKIT.accent || '#ffd166';
const fade = (t, t0, t1 = 1e9, d = 0.35) => clamp(inv(t0, t0 + d, t)) * (1 - clamp(inv(t1 - d, t1, t)));
function font(ctx, size, w = 800, fam = 'Inter') { ctx.font = `${w} ${size}px '${fam}'`; }
function shadowText(ctx, s, x, y, size, col = '#fff', o = {}) {
  ctx.save(); font(ctx, size, o.weight ?? 800, o.font); ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'middle';
  if (o.ls) ctx.letterSpacing = o.ls;
  if (o.maxW) { const w = ctx.measureText(s).width; if (w > o.maxW) { const k = o.maxW / w; ctx.translate(x, y); ctx.scale(k, k); x = 0; y = 0; } }
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.35; ctx.shadowOffsetY = size * 0.05;
  ctx.fillStyle = col; ctx.fillText(s, x, y); ctx.restore();
}
// title that rises in and fades out
function title(ctx, t, t0, t1, s, x, y, size, o = {}) {
  const a = fade(t, t0, t1, o.d ?? 0.45); if (a <= 0.001) return;
  ctx.save(); ctx.globalAlpha = a; const dy = (1 - ease.out(clamp(inv(t0, t0 + 0.6, t)))) * size * 0.5;
  shadowText(ctx, s, x, y + dy, size, o.col ?? '#fff', o); ctx.restore();
}
// small caps callout with a leader line to a point
function callout(ctx, t, t0, t1, s, x, y, px, py, o = {}) {
  const a = fade(t, t0, t1); if (a <= 0.001) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.5, t))), size = o.size ?? (W > H ? 30 : 40);
  ctx.save(); ctx.globalAlpha = a;
  if (px != null) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = W > H ? 2 : 3; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.moveTo(x, y + (o.below ? -size * 0.9 : size * 0.9)); ctx.lineTo(lerp(x, px, k), lerp(y + (o.below ? -size * 0.9 : size * 0.9), py, k)); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px, py, (W > H ? 5 : 7) * k, 0, TAU); ctx.fill();
  }
  shadowText(ctx, s.toUpperCase(), x, y, size, o.col ?? '#fff', { weight: 600, ls: `${size * 0.12}px`, maxW: o.maxW });
  if (o.sub) shadowText(ctx, o.sub, x, y + size * 1.25, size * 0.8, o.subCol ?? ACC(), { weight: 800, maxW: o.maxW });
  ctx.restore();
}
// glowing polyline drawn on to fraction k (additive)
function glowLine(ctx, pts, k, w, col, o = {}) {
  if (k <= 0 || pts.length < 2) return;
  const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; }
  let left = L * clamp(k); const path = [pts[0]];
  for (let i = 1; i < pts.length && left > 0; i++) { const f = Math.min(1, left / seg[i - 1]); path.push([lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)]); left -= seg[i - 1]; }
  ctx.save(); ctx.globalCompositeOperation = o.comp ?? 'lighter'; ctx.globalAlpha = o.alpha ?? 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [lw, al] of [[w * 4, 0.12], [w * 2, 0.25], [w, 1]]) {
    ctx.strokeStyle = col; ctx.globalAlpha = (o.alpha ?? 1) * al; ctx.lineWidth = lw; ctx.beginPath(); path.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
  }
  if (o.head && path.length > 1) {
    const a2 = path[path.length - 1], a1 = path[path.length - 2], ang = Math.atan2(a2[1] - a1[1], a2[0] - a1[0]), hs = w * 3.2;
    ctx.globalAlpha = o.alpha ?? 1; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a2[0] + Math.cos(ang) * hs, a2[1] + Math.sin(ang) * hs);
    ctx.lineTo(a2[0] + Math.cos(ang + 2.4) * hs, a2[1] + Math.sin(ang + 2.4) * hs); ctx.lineTo(a2[0] + Math.cos(ang - 2.4) * hs, a2[1] + Math.sin(ang - 2.4) * hs); ctx.fill();
  }
  ctx.restore();
}
// frosted glass card
function card(ctx, x, y, w, h, a = 1, o = {}) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = o.fill ?? 'rgba(10,12,18,0.62)'; ctx.strokeStyle = o.stroke ?? 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, o.r ?? 22); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke(); ctx.restore();
}
// rubber stamp that slams in (kits may override)
function stamp(ctx, t, t0, t1, s, x, y, o = {}) {
  const a = fade(t, t0, t1, 0.15); if (a <= 0) return;
  const k = 1 + 0.6 * (1 - ease.out(clamp(inv(t0, t0 + 0.22, t)))), size = o.size ?? 60, col = o.col ?? '#ff5d5d';
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(o.rot ?? -0.06); ctx.scale(k, k);
  font(ctx, size, 800); ctx.letterSpacing = '4px'; const w = ctx.measureText(s).width + size * 0.9, h = size * 1.6;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16;
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10); ctx.stroke();
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, 0, 4);
  if (o.sub) { font(ctx, size * 0.38, 600); ctx.fillText(o.sub, 0, h / 2 + size * 0.45); }
  ctx.restore();
}
// ---- kinetic motion-graphics helpers (added 11 Nov 2026) ----
const spring = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6 * x) * Math.cos(9 * x));   // overshooting settle 0..1
// big kinetic headline: letters spring up one by one behind a mask, a bar wipes under, all slide out at t1
function kinetic(ctx, t, t0, t1, s, x, y, size, o = {}) {
  if (t < t0 || t > t1 + 0.4) return;
  const out = clamp(inv(t1, t1 + 0.35, t)), col = o.col ?? '#fff', st = o.stagger ?? 0.022;
  ctx.save(); font(ctx, size, o.weight ?? 900, o.font); ctx.textBaseline = 'alphabetic'; if (o.ls) ctx.letterSpacing = o.ls;
  const chars = [...s], ws = chars.map((c) => ctx.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0);
  const sc = Math.min(1, (o.maxW ?? W * 0.9) / tot); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.globalAlpha *= 1 - out; ctx.translate(-out * size * 1.2 * (o.outDir ?? 1), 0);
  ctx.beginPath(); ctx.rect(-tot, -size * 1.05, tot * 2, size * 1.35); ctx.clip();
  let cx = (o.align === 'left' ? 0 : -tot / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = size * 0.3;
  chars.forEach((c, i) => { const k = spring(inv(t0 + i * st, t0 + i * st + 0.55, t));
    ctx.save(); ctx.translate(cx + ws[i] / 2, (1 - k) * size * 1.1); ctx.rotate((1 - k) * 0.25);
    ctx.fillStyle = (o.hi && o.hi.includes(i)) ? ACC() : col; ctx.textAlign = 'center'; ctx.fillText(c, 0, 0); ctx.restore(); cx += ws[i]; });
  const bw = ease.out(clamp(inv(t0 + 0.15, t0 + 0.6, t))) * tot;
  if (o.bar !== false) { ctx.shadowBlur = 0; ctx.fillStyle = o.barCol ?? ACC(); ctx.fillRect((o.align === 'left' ? 0 : -tot / 2), size * 0.16, bw, size * 0.08); }
  ctx.restore();
}
// rolling number counter (eases from a to b), fmt(v) -> string
function counter(ctx, t, t0, t1, a, b, x, y, size, fmt = (v) => Math.round(v).toLocaleString('en-US'), o = {}) {
  const al = fade(t, t0, t1, 0.25); if (al <= 0) return;
  const k = ease.inOut(clamp(inv(t0, t0 + (o.dur ?? 1.2), t))), v = lerp(a, b, k);
  const pop = 1 + 0.18 * Math.exp(-14 * Math.max(0, t - t0 - (o.dur ?? 1.2))) * (t > t0 + (o.dur ?? 1.2) ? 1 : 0);
  ctx.save(); ctx.globalAlpha *= al; ctx.translate(x, y); ctx.scale(pop, pop);
  shadowText(ctx, fmt(v), 0, 0, size, o.col ?? '#fff', { weight: 900, font: o.font, ls: o.ls });
  if (o.label) shadowText(ctx, o.label.toUpperCase(), 0, size * 0.78, size * 0.3, o.labelCol ?? ACC(), { weight: 700, ls: `${size * 0.04}px` });
  ctx.restore();
}
// HUD targeting ring that spins up around a screen point, with tick marks and corner brackets
function ring(ctx, t, t0, t1, x, y, r, o = {}) {
  const a = fade(t, t0, t1, 0.25); if (a <= 0) return;
  const k = ease.out(clamp(inv(t0, t0 + 0.6, t))), lt = t - t0, col = o.col ?? ACC();
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14;
  ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * (1.25 - 0.25 * k), -Math.PI / 2 + lt * 0.8, -Math.PI / 2 + lt * 0.8 + TAU * k * 0.82); ctx.stroke();
  ctx.lineWidth = 2; ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.arc(0, 0, r * 1.18, -lt * 1.3, -lt * 1.3 + TAU * k * 0.35); ctx.stroke();
  for (let i = 0; i < 24; i++) { const q = i / 24 * TAU + lt * 0.3; if (i / 24 > k) break;
    ctx.beginPath(); ctx.moveTo(Math.cos(q) * r * 0.86, Math.sin(q) * r * 0.86); ctx.lineTo(Math.cos(q) * r * (i % 6 ? 0.92 : 0.8), Math.sin(q) * r * (i % 6 ? 0.92 : 0.8)); ctx.stroke(); }
  const b = r * 1.45 * (1.3 - 0.3 * k), L = r * 0.3; ctx.lineWidth = 5; ctx.globalAlpha = a;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.beginPath(); ctx.moveTo(sx * b, sy * (b - L)); ctx.lineTo(sx * b, sy * b); ctx.lineTo(sx * (b - L), sy * b); ctx.stroke(); }
  if (o.label) { ctx.shadowBlur = 0; shadowText(ctx, o.label.toUpperCase(), 0, -b - 34, 34, '#fff', { weight: 700, ls: '4px' }); }
  ctx.restore();
}
// animated horizontal meter (0..1) with label + value
function meter(ctx, t, t0, t1, x, y, w, v, label, o = {}) {
  const a = fade(t, t0, t1, 0.3); if (a <= 0) return;
  const k = ease.inOut(clamp(inv(t0 + 0.15, t0 + (o.dur ?? 1.0), t))), h = o.h ?? 26, col = o.col ?? ACC();
  card(ctx, x, y, w + 60, h + 100, a * 0.9);
  ctx.save(); ctx.globalAlpha *= a;
  shadowText(ctx, label.toUpperCase(), x - w / 2, y - 26, 30, '#fff', { weight: 700, align: 'left', ls: '3px' });
  if (o.val) shadowText(ctx, o.val(lerp(o.from ?? 0, v, k)), x + w / 2, y - 26, 34, col, { weight: 900, align: 'right' });
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y + 12, w, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, o.col0 ?? col); g.addColorStop(1, col);
  ctx.fillStyle = g; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.beginPath(); ctx.roundRect(x - w / 2, y + 12, Math.max(h, w * lerp(o.from ?? 0, v, k)), h, h / 2); ctx.fill();
  ctx.restore();
}
// 3D-pinned label: projects a world point each frame (tracks camera moves), dot + leader + tag
function pin3(ctx, t, t0, t1, p, s, o = {}) {
  const [px, py, z] = project(p); if (z <= 0) return;
  const dx = o.dx ?? 0, dy = o.dy ?? -160;
  // keep the label on the frame and out of the caption band, wherever the tracked point goes (the leader line still reaches it)
  const size = o.size ?? (W > H ? 30 : 40); ctx.save(); font(ctx, size, 600);
  const hw = Math.min(o.maxW ?? 1e9, ctx.measureText(s.toUpperCase()).width + size * 0.12 * s.length) / 2; ctx.restore();
  const capTop = W > H ? H - 200 : H * 0.79 - (SPEC.captionSize ?? 78) * 0.9;
  callout(ctx, t, t0, t1, s, clamp(px + dx, 60 + hw, W - 60 - hw), clamp(py + dy, 140, capTop - size * (o.sub ? 2.4 : 1)), px, py, o);
}
// light streak wipe across frame (additive), for punctuation beats
function streak(ctx, t, t0, o = {}) {
  const k = inv(t0, t0 + (o.dur ?? 0.5), t); if (k <= 0 || k >= 1) return;
  const x = lerp(-W * 0.6, W * 1.6, ease.inOut(k)), col = o.col ?? ACC();
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(k * Math.PI) * (o.a ?? 0.5);
  ctx.translate(x, H / 2); ctx.rotate(o.ang ?? 0.35);
  const g = ctx.createLinearGradient(-160, 0, 160, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-160, -H, 320, H * 2); ctx.restore();
}
function rlCaption(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.05 && t < c.e + 0.05); if (!ch) return;
  const land = W > H, size = SPEC.captionSize ?? (land ? 54 : 78);
  ctx.save(); font(ctx, size, 800);
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '')), ws = toks.map((q) => ctx.measureText(q).width), sp = size * 0.28;
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1), k = Math.min(1, (land ? 1500 : 800) / tot);   // 800: clear of the Shorts buttons down the right edge
  ctx.translate(W / 2, land ? H - 110 : H * 0.79); ctx.scale(k, k); ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], a = clamp(inv(w.s - 0.12, w.s + 0.02, t)), now = t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e + 0.1);
    ctx.save(); ctx.translate(x + ws[i] / 2, (1 - a) * size * 0.25); ctx.globalAlpha = 0.8 + 0.2 * a;
    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = size * 0.32; ctx.shadowOffsetY = size * 0.06;
    ctx.lineWidth = Math.max(4, size * 0.09); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.72)'; ctx.strokeText(q, 0, 0);
    ctx.fillStyle = now ? ACC() : '#ffffff'; ctx.fillText(q, 0, 0); ctx.restore();
    x += ws[i] + sp;
  });
  ctx.restore();
}

async function renderFrame(t) {
  await renderGL(t);
  const ctx = RL.ctx;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(RL.G.cv, 0, 0);
  draw2D(t);
}
function draw2D(t) {
  const ctx = RL.ctx;
  ctx.setTransform(RW / W, 0, 0, RH / H, 0, 0); RL.layer = 'ui';
  const sc = sceneAt(RL.scenes, t), i = RL.scenes.indexOf(sc), prev = RL.scenes[i - 1];
  if (RLKIT.under) RLKIT.under(ctx, t);   // e.g. scrims under titles/captions
  const drawUI = (S, a) => { const def = RLKIT.scenes[S.type]; if (!def.ui || a <= 0) return; ctx.save(); ctx.globalAlpha = a; def.ui(ctx, S, t, t - S.T.at); ctx.restore(); };
  if (prev && sc.tr !== 'cut' && !MOTION_TR.has(sc.tr) && t < sc.T.at + TR) { const k = inv(sc.T.at, sc.T.at + TR, t); drawUI(prev, 1 - k); drawUI(sc, k); } else drawUI(sc, 1);
  if (RLKIT.ui) RLKIT.ui(ctx, t);
  if (SPEC.captions !== false) { RL.layer = 'caption'; rlCaption(ctx, t); RL.layer = 'ui'; }
}
window.renderFrame = renderFrame;

// Layout audit (tools/layout.js): every piece of text drawn at time t, as stage-space boxes, without raymarching.
// Returns [{s, layer: 'ui' | 'caption', x0, y0, x1, y1, px, a}] in 1080-wide stage units.
function auditText(ctx) {
  const ft = ctx.fillText.bind(ctx);
  ctx.fillText = (str, x, y, ...r) => {
    const s = String(str);
    if (RL.audit && s.trim() && ctx.globalAlpha > 0.35) {
      const m = ctx.measureText(s), tf = ctx.getTransform(), k = RW / W;
      const xs = [x - m.actualBoundingBoxLeft, x + m.actualBoundingBoxRight], ys = [y - m.actualBoundingBoxAscent, y + m.actualBoundingBoxDescent];
      const pts = [0, 1, 2, 3].map((i) => { const q = tf.transformPoint(new DOMPoint(xs[i & 1], ys[i >> 1])); return [q.x / k, q.y / k]; });
      const px = parseFloat((ctx.font.match(/([\d.]+)px/) || [0, 0])[1]) * Math.hypot(tf.a, tf.b) / k;
      RL.audit.push({ s, layer: RL.layer, a: +ctx.globalAlpha.toFixed(2), px: Math.round(px),
        x0: Math.round(Math.min(...pts.map((q) => q[0]))), y0: Math.round(Math.min(...pts.map((q) => q[1]))),
        x1: Math.round(Math.max(...pts.map((q) => q[0]))), y1: Math.round(Math.max(...pts.map((q) => q[1]))) });
    }
    return ft(str, x, y, ...r);
  };
}
window.auditFrame = (t) => {
  const sc = sceneAt(RL.scenes, t); RL.cam = sceneGL(sc, t).cam;
  RL.audit = []; RL.ctx.save(); draw2D(t); RL.ctx.restore();
  const out = RL.audit; RL.audit = null; return out;
};

// ---------------------------------------------------------------- boot
function initShort(spec, words) {
  initWords(spec, words);
  RL.scenes = sceneList(spec.scenes);
  if (RLKIT.build) RLKIT.build();
  RL.scenes.forEach((sc, i) => {
    const def = RLKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown real scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    if (i > 0 && sc.tr !== 'cut' && sc.whoosh !== false) sfx(sc.tr === 'flash' ? 'stamp' : 'whoosh', sc.T.at - (MOTION_TR.has(sc.tr) ? 0.2 : 0.1));
    mark(sc.T.at, 0.4);
  });
  if (RLKIT.sfx) RLKIT.sfx(sfx);
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 16);
  SCN.start = RL.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => RL.scenes.flatMap((s) => (RLKIT.scenes[s.type].review ? RLKIT.scenes[s.type].review(s) : [s.T.at + 0.7, (s.T.at + s.T.end) / 2]))
  .map((t) => +Math.min(t, DURATION - 0.05).toFixed(2));

async function boot() {
  RL.stage = document.getElementById('stage');
  RL.stage.width = RW; RL.stage.height = RH;
  RL.ctx = RL.stage.getContext('2d'); auditText(RL.ctx);
  await Promise.all(["800 60px 'Inter'", "600 40px 'Inter'", "300 40px 'Inter'", "400 60px 'DM Serif Display'"].map((f) => document.fonts.load(f, 'AaBb0$')));
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  // short.json "kitLibs": ["cardkit"] loads shared kit libraries (js/rl-<lib>.js) before the kit itself
  for (const k of [...(spec.kitLibs || []), spec.kit]) {
    await new Promise((ok, fail) => {
      const el = document.createElement('script'); el.src = `js/rl-${k}.js`;
      el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
    });
  }
  if (RLKIT.fonts) await Promise.all(RLKIT.fonts.map((f) => document.fonts.load(f, 'AaBb0?')));   // kit's extra faces
  initShort(spec, words);
  RL.G = glInit();
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false, busy = false;
  const loop = async () => { if (!busy) { busy = true; await renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); busy = false; } if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
