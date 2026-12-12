// "Motivation Is a Liar" (shorts/discipline): one line of light that becomes a footpath through a field of grass.
// Scenes: line (motivation spike -> January drop-off chart -> weather -> temptation + habit rails),
//         field (instanced 3D grass at golden hour; a path wears in over 66 days; POV walk; crane reveal; dawn).
'use strict';

const Y0 = 1120;                                   // the line's resting height (design px)
const LX0 = 90, LX1 = 990, NPTS = 64;
const pathX = (z) => 2.0 * Math.sin(z * 0.085) + 0.7 * Math.sin(z * 0.21 + 1.0);   // footpath centreline (world x at z)
const SUN = V3.norm([0.10, 0.105, -1]);

const PATH_GLSL = `
float pathX(float z){ return 2.0 * sin(z * 0.085) + 0.7 * sin(z * 0.21 + 1.0); }
`;

// ---------------------------------------------------------------- line scene shader

const FS_LINE = COMMON + `
uniform vec2 uRes; uniform vec2 uPts[${NPTS}]; uniform float uN, uW, uI, uTime, uCloud, uRain, uDim;
uniform vec3 uColA, uColB, uBgTint;
uniform vec4 uRails, uHead, uMarker; uniform vec4 uOrbs[6];
void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 q = (px - uRes * 0.5) / uRes.y;
  vec3 col = mix(vec3(0.016, 0.017, 0.026), vec3(0.002, 0.002, 0.004), smoothstep(0.0, 0.95, length(q * vec2(1.2, 0.75))));
  float n = fbm(q * 2.1 + vec2(uTime * 0.018, -uTime * 0.011));
  col += uBgTint * n * n * 0.35;
  // dust motes drifting in the light
  vec2 g = px / 26.0 + vec2(uTime * 0.35, -uTime * 0.6); vec2 cell = floor(g); float h = hash12(cell);
  vec2 f = fract(g) - vec2(hash12(cell + 3.1), hash12(cell + 7.7));
  col += vec3(1.0, 0.86, 0.66) * step(0.965, h) * smoothstep(0.09, 0.0, length(f)) * 0.22 * (0.5 + 0.5 * sin(uTime * 2.0 + h * 50.0));

  // distance to the line (polyline), and where along it we are
  float d = 1e5, along = 0.0;
  for (int i = 0; i < ${NPTS - 1}; i++){
    if (float(i) >= uN - 1.0) break;
    vec2 a = uPts[i], b = uPts[i + 1], pa = px - a, ba = b - a;
    float k = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0.0, 1.0);
    float di = length(pa - ba * k);
    if (di < d){ d = di; along = (float(i) + k) / max(uN - 1.0, 1.0); }
  }
  vec3 lc = mix(uColA, uColB, smoothstep(0.0, 1.0, along));
  float core = smoothstep(uW, uW * 0.25, d);
  float glow = exp(-d / (uW * 4.0)) * 0.55 + exp(-d / (uW * 20.0)) * 0.22 + exp(-d / (uW * 70.0)) * 0.06;
  vec3 lineLight = lc * (core * 3.2 + glow * 1.5) * uI;

  // weather: rolling cloud bank lit from below by the line, and rain
  float cl = fbm(q * vec2(1.4, 3.2) + vec2(uTime * 0.16, 0.0)) + 0.25 * fbm(q * 7.0 - uTime * 0.2);
  float cm = smoothstep(0.55, 0.95, cl) * uCloud;
  vec3 cloudCol = vec3(0.035, 0.04, 0.055) + lc * glow * 0.9 * uI;
  col = mix(col, cloudCol, cm * 0.9);
  vec2 rp = vec2(px.x + px.y * 0.14, px.y);
  float cid = floor(rp.x / 7.0), sp = 1500.0 + 700.0 * hash11(cid);
  float yy = rp.y + uTime * sp + hash11(cid * 7.3) * 3000.0;
  float on = step(0.955, hash12(vec2(cid, floor(yy / 170.0))));
  float seg = fract(yy / 170.0);
  col += vec3(0.55, 0.62, 0.78) * on * smoothstep(0.0, 0.08, seg) * smoothstep(0.5, 0.1, seg) * 0.22 * uRain;

  col += lineLight * (1.0 - cm * 0.55);

  // habit rails
  if (uRails.z > 0.0){
    float dr = min(abs(px.y - (uRails.x - uRails.y)), abs(px.y - (uRails.x + uRails.y)));
    float ef = smoothstep(40.0, 160.0, px.x) * smoothstep(1040.0, 920.0, px.x);
    col += vec3(0.30, 0.95, 0.85) * (smoothstep(2.4, 0.6, dr) * 1.4 + exp(-dr / 16.0) * 0.30 + exp(-dr / 70.0) * 0.05) * uRails.z * ef;
  }
  // temptations: warm red lights
  for (int i = 0; i < 6; i++){
    vec4 ob = uOrbs[i]; if (ob.w <= 0.0) continue;
    float dd = length(px - ob.xy);
    col += vec3(1.0, 0.16, 0.10) * (smoothstep(ob.z, ob.z * 0.35, dd) * 1.8 + exp(-dd / (ob.z * 1.4)) * 0.55 + exp(-dd / (ob.z * 5.0)) * 0.08) * ob.w;
  }
  // travelling head of light
  if (uHead.z > 0.0){
    float dh = length(px - uHead.xy);
    col += vec3(1.0, 0.92, 0.78) * (smoothstep(uHead.w * 0.45, 0.0, dh) * 4.0 + exp(-dh / uHead.w) * 1.2 + exp(-dh / (uHead.w * 5.0)) * 0.2) * uHead.z;
  }
  // dashed marker (Quitter's Day)
  if (uMarker.y > 0.0){
    float dm = abs(px.x - uMarker.x);
    float inside = smoothstep(uMarker.z - 2.0, uMarker.z, px.y) * smoothstep(uMarker.w + 2.0, uMarker.w, px.y);
    float dash = step(0.45, fract(px.y / 24.0));
    col += vec3(1.0, 0.55, 0.22) * (smoothstep(2.2, 0.6, dm) * dash * 1.8 + exp(-dm / 12.0) * 0.35) * inside * uMarker.y;
  }
  o = vec4(col * uDim, 1.0);
}`;

// ---------------------------------------------------------------- field scene shaders

const FS_SKY = COMMON + `
uniform vec3 uF, uR, uU, uSun, uSunCol, uZen, uHor; uniform float uTanY, uAsp, uTime;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  vec3 rd = normalize(uF + uR * p.x * uTanY * uAsp + uU * p.y * uTanY);
  float hgt = rd.y;
  vec3 col = mix(uHor, uZen, pow(clamp(hgt, 0.0, 1.0), 0.32));
  col = mix(uHor * 0.7, col, smoothstep(-0.05, 0.02, hgt));
  float sd = max(dot(rd, uSun), 0.0);
  col += uSunCol * (smoothstep(0.99985, 0.99993, sd) * 9.0 + pow(sd, 400.0) * 0.9 + pow(sd, 30.0) * 0.22 + pow(sd, 4.0) * 0.05);
  vec2 cp = rd.xz / (hgt + 0.06);
  float cl = fbm(cp * 0.9 + vec2(uTime * 0.012, 0.0));
  float cm = smoothstep(0.55, 0.9, cl) * smoothstep(0.0, 0.25, hgt) * 0.35;
  col = mix(col, uHor * 0.75 + uSunCol * 0.5 * pow(sd, 5.0), cm);
  o = vec4(col, 1.0);
}`;

const VS_GROUND = `#version 300 es
precision highp float;
uniform mat4 uVP; out vec3 vPos;
void main(){
  vec2 c[6] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(1,1), vec2(-1,-1), vec2(1,1), vec2(-1,1));
  vec2 q = c[gl_VertexID];
  vec3 p = vec3(q.x * 260.0, 0.0, q.y * 260.0 - 120.0);
  vPos = p; gl_Position = uVP * vec4(p, 1.0);
}`;

const FIELD_UNI = `
uniform vec3 uCam, uSun, uSunCol, uAmb, uHor;
uniform float uFogD, uGlow, uTime, uWear, uPathLen, uHalf;
` + PATH_GLSL + `
vec3 fogCol(vec3 V){ return mix(uHor, uSunCol * 0.55, pow(max(dot(-V, uSun), 0.0), 10.0) * 0.4); }
float pathMask(vec2 xz){
  float d = abs(xz.x - pathX(xz.y));
  return smoothstep(uHalf + 0.55, uHalf * 0.3, d) * smoothstep(-uPathLen - 0.8, -uPathLen + 0.8, xz.y) * smoothstep(4.0, 2.5, xz.y);
}
`;

const FS_GROUND = `#version 300 es
precision highp float;
in vec3 vPos; out vec4 o;
` + GLSL_LIB + FIELD_UNI + `
void main(){
  vec3 V = normalize(uCam - vPos);
  float n = fbm(vPos.xz * 0.6);
  vec3 grass = mix(vec3(0.05, 0.055, 0.02), vec3(0.10, 0.095, 0.04), n);
  float W = uWear * pathMask(vPos.xz);
  vec3 dirt = mix(vec3(0.075, 0.05, 0.03), vec3(0.12, 0.08, 0.045), fbm(vPos.xz * 3.0));
  vec3 alb = mix(grass, dirt, smoothstep(0.15, 0.9, W));
  float diff = max(uSun.y, 0.0) * 0.8 + 0.2;
  vec3 col = alb * (uSunCol * diff * 0.6 + uAmb + uHor * 0.15);
  float pulse = 0.65 + 0.35 * sin(vPos.z * 0.55 + uTime * 3.2);
  col += vec3(1.0, 0.68, 0.32) * uGlow * pathMask(vPos.xz) * pulse * 1.6;
  float dist = length(vPos - uCam);
  col = mix(col, fogCol(V), 1.0 - exp(-dist * uFogD));
  o = vec4(col, 1.0);
}`;

const VS_GRASS = `#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec4 uField; uniform vec2 uGrid; uniform vec4 uWalker;
out vec3 vN; out vec3 vPos; out float vT; out float vW; out float vRnd;
` + GLSL_LIB + FIELD_UNI + `
void main(){
  float id = float(gl_InstanceID);
  vec2 cell = vec2(mod(id, uGrid.x), floor(id / uGrid.x));
  vec2 jit = vec2(hash12(cell * 1.37 + 0.5), hash12(cell * 2.11 + 7.3));
  vec2 base = uField.xy + (cell + jit) / uGrid * uField.zw;
  float rnd = hash12(cell * 3.7 + 1.9);
  float clump = vnoise(base * 0.32);
  float hgt = mix(0.5, 1.2, rnd * 0.55 + clump * 0.45);
  float far = smoothstep(8.0, 45.0, length(base - uCam.xz));
  float wid = mix(0.022, 0.046, hash12(cell * 5.1)) * (1.0 + 1.6 * far);
  float ang = hash12(cell * 9.2) * 6.2831;
  vec2 fdir = vec2(cos(ang), sin(ang)), wdir = vec2(-fdir.y, fdir.x);
  float pd = base.x - pathX(base.y);
  float W = uWear * pathMask(base);
  hgt *= 1.0 - 0.97 * W;
  vec2 wd = base - uWalker.xy; float wdist = length(wd);
  float wpush = smoothstep(uWalker.z, 0.0, wdist) * uWalker.w;
  float gust = vnoise(base * 0.11 + vec2(uTime * 0.6, uTime * 0.22));
  float sway = sin(uTime * 1.6 + base.x * 0.7 + base.y * 0.45 + rnd * 6.0) * 0.07;
  vec2 windDir = normalize(vec2(0.9, 0.45));
  vec2 bv = windDir * (0.16 + 0.5 * gust * gust + sway) + vec2(sign(pd), 0.12) * W * 0.5 + (wdist > 1e-3 ? wd / wdist : vec2(0.0)) * wpush * 1.7;
  float bend = min(length(bv), 1.45); vec2 bdir = length(bv) > 1e-4 ? normalize(bv) : windDir;
  const int IDX[15] = int[](0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6);   // strip -> triangle list (strips join across instances on some drivers)
  int v = IDX[gl_VertexID];
  float t = float(v / 2) / 3.0, s = (v % 2 == 0) ? -1.0 : 1.0;
  if (v == 6) { t = 1.0; s = 0.0; }
  float curve = bend * t * t;
  vec3 p = vec3(base.x, hgt * t * (1.0 - 0.32 * curve * curve), base.y);
  p.xz += bdir * hgt * curve * 0.72;
  p.xz += wdir * wid * (1.0 - t * 0.9) * s;
  vec3 nrm = normalize(vec3(fdir.x, 0.25, fdir.y) + vec3(wdir.x, 0.0, wdir.y) * s * 0.55 + vec3(bdir.x, 1.0, bdir.y) * curve * 0.35);
  vN = nrm; vPos = p; vT = t; vW = W; vRnd = rnd;
  gl_Position = uVP * vec4(p, 1.0);
}`;

const FS_GRASS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vPos; in float vT; in float vW; in float vRnd; out vec4 o;
` + GLSL_LIB + FIELD_UNI + `
void main(){
  float vT = clamp(vT, 0.0, 1.0);   // MSAA can extrapolate varyings past the blade edge; pow() of a negative is NaN
  vec3 V = normalize(uCam - vPos);
  vec3 n = normalize(vN); if (dot(n, V) < 0.0) n = -n;
  vec3 root = vec3(0.035, 0.045, 0.014), tipG = vec3(0.26, 0.36, 0.08), straw = vec3(0.60, 0.47, 0.21);
  vec3 alb = mix(root, mix(tipG, straw, 0.3 + 0.55 * vRnd), smoothstep(0.0, 1.0, vT));
  float ao = mix(0.2, 1.0, pow(vT, 0.8));
  float diff = clamp(dot(n, uSun) * 0.55 + 0.45, 0.0, 1.0);
  float back = pow(max(dot(-V, uSun), 0.0), 4.0);
  float trans = back * (0.25 + 0.75 * vT * vT);
  vec3 col = alb * (uSunCol * diff * 0.6 + uAmb + uHor * 0.18 * max(n.y, 0.0)) * ao;
  col += uSunCol * vec3(1.0, 0.82, 0.42) * (alb + 0.02) * trans * 1.3;
  vec3 hv = normalize(uSun + V); col += uSunCol * pow(max(dot(n, hv), 0.0), 40.0) * 0.12 * vT;
  col += vec3(1.0, 0.66, 0.30) * uGlow * vW * (0.3 + vT) * 0.55;
  float dist = length(vPos - uCam);
  col = mix(col, fogCol(V), 1.0 - exp(-dist * uFogD));
  o = vec4(col, 1.0);
}`;

// glowing walker / light wisps, projected to the screen
const FS_WISP = COMMON + `
uniform vec2 uRes; uniform vec4 uWisp; uniform vec3 uWispCol;
void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  float d = length(px - uWisp.xy);
  vec3 c = uWispCol * (smoothstep(uWisp.z * 0.35, 0.0, d) * 5.0 + exp(-d / uWisp.z) * 1.4 + exp(-d / (uWisp.z * 5.0)) * 0.25) * uWisp.w;
  o = vec4(c, 1.0);
}`;

const FIELD = { x0: -32, z0: -115, sx: 64, sz: 123, gx: 720, gz: 1500 };

// ---------------------------------------------------------------- kit

LMKIT.init = (gl) => {
  LM.P.line = compile(FS_LINE);
  LM.P.sky = compile(FS_SKY);
  LM.P.ground = compile(FS_GROUND, VS_GROUND);
  LM.P.grass = compile(FS_GRASS, VS_GRASS);
  LM.P.wisp = compile(FS_WISP);
};

// =============== scene: line ===============

function lineYs(sc, t) {
  const T = sc.T, ys = new Array(NPTS);
  const A = 600 * ease.out(prog(t, T.day - 0.2, T.day + 0.7)) + 45 * (kick(t, T.loud) + kick(t, T.certain) + kick(t, T.unstop));
  const crashK = prog(t, T.leaves - 0.3, T.leaves + 1.4, ease.inOut);
  const chartK = prog(t, T.strava - 0.7, T.strava + 0.5, ease.inOut);
  const weatherK = prog(t, T.feeling - 0.9, T.feeling + 0.2, ease.inOut);
  const calmK = prog(t, T.so - 0.5, T.so + 0.5, ease.inOut);
  const fight = prog(t, T.found, T.found + 0.9) * (1 - prog(t, T.less - 0.25, T.less + 0.6, ease.inOut));
  const orbs = orbState(sc, t);
  for (let i = 0; i < NPTS; i++) {
    const u = i / (NPTS - 1), x = lerp(LX0, LX1, u);
    let y = Y0 - A * (1 - 0.78 * crashK) * Math.exp(-(((u - 0.3) / 0.075) ** 2)) + 250 * crashK * ease.inOut(inv(0.32, 0.98, u))
      + 6 * crashK * fbm1(u * 9 + t * 0.6, 3);
    const act = 0.95 - 0.52 * ease.inOut(inv(0.02, 0.62, u)) + 0.045 * Math.sin(u * TAU * 31 / 7 + 1.0) - 0.11 * Math.exp(-(((u - 0.47) / 0.035) ** 2));
    y = lerp(y, 800 + 380 * (1 - act), chartK);
    y = lerp(y, Y0 + 70 * (fbm1(u * 7 + t * 0.9, 11) - 0.5) * 2, weatherK);
    y = lerp(y, Y0, calmK);
    for (const ob of orbs) if (ob.a > 0) y += (ob.y - Y0) * 0.55 * fight * Math.exp(-(((x - ob.x) / 55) ** 2));
    ys[i] = y;
  }
  return ys;
}

function orbState(sc, t) {
  const T = sc.T, defs = [[250, -170], [410, 190], [585, -210], [740, 160], [900, -150], [660, 300]];
  const away = prog(t, T.less, T.work + 0.4, ease.inOut);
  return defs.map(([x, dy], i) => {
    const a = prog(t, T.found - 0.2 + i * 0.22, T.found + 0.4 + i * 0.22) * (1 - 0.65 * away) * (1 - prog(t, sc.T.end - 0.6, sc.T.end));
    const fl = Math.sin(t * 1.1 + i * 2.1) * 14;
    return { x: x + Math.cos(t * 0.7 + i) * 10, y: Y0 + dy * (1 + 0.9 * away) + fl, r: 15 + 4 * Math.sin(t * 3 + i), a };
  });
}

LMKIT.scenes.line = {
  prep(sc) {
    const T = sc.T;
    Object.assign(T, {
      liar: cue('liar'), day: cue('day one'), loud: cue('loud'), certain: cue('certain'), unstop: cue('unstoppable'), leaves: cue('quietly leaves'),
      strava: cue('Strava'), millions: cue('millions'), middle: cue('middle'), quit: cue("Quitter's"), feeling: cue('feeling'), feelings: cue('feelings'),
      weather: cue('weather'), so: cue('So what'), disc: cue('disciplined'), people: cue('people have'), surprise: cue('surprise'),
      found: cue('Researchers'), dont: cue("don't fight"), more: cue('more'), less: cue('less'), habits: cue('Their habits'), work: cue('work'),
    });
  },
  sfx(sc, S) {
    const T = sc.T;
    S('whoosh', 0.2, { gain: -14 });
    S('boom', T.day, { gain: -13 });
    S('whooshDown', T.leaves, { gain: -11 });
    S('pin', T.strava, { gain: -14 });
    S('boom', T.quit, { gain: -11 });
    S('whoosh', T.feeling - 0.2, { gain: -14 });
    S('pin', T.disc, { gain: -14 });
    S('whoosh', T.surprise - 0.15, { gain: -10 });
    S('boom', T.less, { gain: -12 });
    S('pin', T.habits, { gain: -13 });
  },
  review: (sc) => { const T = sc.T; return [0.9, T.liar + 0.4, T.unstop + 0.5, T.leaves + 1.2, T.middle + 0.3, T.quit + 0.6, T.weather + 0.3, T.disc + 0.6, T.more + 0.4, T.less + 0.6, T.work]; },
  fx(f, sc, t) {
    const T = sc.T;
    f.flash = Math.max(f.flash, 0.22 * kick(t, T.surprise, 0.5));
    f.ca += 0.004 * kick(t, T.surprise, 0.6) + 0.003 * kick(t, T.day, 0.6);
    f.sat = lerp(1, 0.75, prog(t, T.feeling - 0.8, T.feeling) * (1 - prog(t, T.so, T.so + 0.6)));
  },
  gl(sc, t) {
    const T = sc.T, ys = lineYs(sc, t);
    // draw-on from the left, with a bright pen tip
    const reveal = prog(t, 0.2, 2.1, ease.inOut);
    const nVis = Math.max(2, Math.ceil(reveal * (NPTS - 1)) + 1);
    const pts = new Float32Array(NPTS * 2);
    for (let i = 0; i < nVis; i++) {
      let u = i / (NPTS - 1), y = ys[i];
      if (i === nVis - 1 && reveal < 1) { u = reveal; const j = Math.floor(reveal * (NPTS - 1)); y = lerp(ys[j], ys[Math.min(j + 1, NPTS - 1)], reveal * (NPTS - 1) - j); }
      pts[i * 2] = lerp(LX0, LX1, u); pts[i * 2 + 1] = y;
    }
    const crashK = prog(t, T.leaves - 0.2, T.leaves + 1.4, ease.inOut);
    const chartK = prog(t, T.strava - 0.7, T.strava + 0.5);
    const weatherK = prog(t, T.feeling - 0.9, T.feeling + 0.2) * (1 - prog(t, T.so - 0.3, T.so + 0.9));
    const calmK = prog(t, T.so - 0.5, T.so + 0.5);
    const warm = [1.0, 0.70, 0.36], cold = [0.36, 0.46, 0.66], white = [1.0, 0.86, 0.66];
    let cA = warm, cB = V3.lerp(warm, cold, crashK);
    cA = V3.lerp(cA, white, chartK); cB = V3.lerp(cB, [1.0, 0.55, 0.28], chartK);
    cA = V3.lerp(cA, cold, weatherK); cB = V3.lerp(cB, cold, weatherK);
    cA = V3.lerp(cA, white, calmK); cB = V3.lerp(cB, white, calmK);
    const I = (0.85 + 0.6 * kick(t, T.day, 0.8) + 0.5 * kick(t, T.surprise, 0.7)) * (1 - 0.45 * crashK * (1 - chartK)) * (1 - 0.35 * weatherK);
    const orbs = orbState(sc, t), ob = new Float32Array(24);
    orbs.forEach((o, i) => { ob.set([o.x, o.y, o.r, o.a], i * 4); });
    const railA = prog(t, T.less + 0.05, T.less + 0.8), railGap = lerp(320, 68, prog(t, T.less, T.habits + 0.3, ease.inOut));
    const tempt = prog(t, T.found - 0.3, T.found + 0.3);
    const hx = LX0 + (LX1 - LX0) * ((t - T.found + 0.3) / 3.2 % 1);
    const head = reveal < 1 ? [lerp(LX0, LX1, reveal), pts[(nVis - 1) * 2 + 1], 1.0, 22]
      : [hx, ys[Math.round(((hx - LX0) / (LX1 - LX0)) * (NPTS - 1))], tempt * 0.9, 18];
    const mk = prog(t, T.quit - 0.35, T.quit + 0.15) * (1 - prog(t, T.feeling - 0.6, T.feeling));
    const ux = 0.47, mx = lerp(LX0, LX1, ux), my = ys[Math.round(ux * (NPTS - 1))];
    pass(LM.P.line, 'bound', {
      uRes: [W, H], uPts: { vec2: pts }, uN: nVis, uW: 3.4 + 1.5 * kick(t, T.day, 0.7), uI: I, uTime: t,
      uCloud: weatherK, uRain: weatherK * prog(t, T.feelings, T.weather), uDim: 1 - 0.3 * crashK * (1 - chartK),
      uColA: cA, uColB: cB, uBgTint: V3.lerp([0.20, 0.12, 0.05], [0.06, 0.09, 0.16], Math.max(crashK * (1 - chartK), weatherK)),
      uRails: [Y0, railGap, railA, 0], uHead: head, uMarker: [mx, mk, lerp(my, 690, ease.out(mk)), my], uOrbs: { vec4: ob },
    });
  },
  draw(c, sc, t) {
    const T = sc.T, fadeEnd = 1 - prog(t, sc.T.end - 0.5, sc.T.end);
    c.globalAlpha *= fadeEnd;
    // hook
    revealText(c, 'Motivation', W / 2, 600, t, 0.15, { size: 150, face: 'DM Serif Display', weight: 400, stagger: 0.03, out: [2.4, 2.9] });
    revealText(c, 'is a liar.', W / 2, 700, t, T.liar - 0.1, { size: 62, weight: 300, ls: 6, stagger: 0.04, color: GOLD, out: [2.4, 2.9] });
    const ys = lineYs(sc, t), peak = Math.min(...ys.slice(14, 24));
    const lab = (s, x, y, at) => revealText(c, s, x, y, t, at - 0.05, { size: 46, weight: 600, ls: 5, color: GOLD, glow: 'rgba(255,170,80,0.6)', glowBlur: 24, out: [T.leaves - 0.1, T.leaves + 0.5] });
    lab('loud', 160, peak + 170, T.loud);
    lab('certain', 520, peak + 120, T.certain);
    lab('unstoppable', 362, peak - 60, T.unstop);
    // January chart
    const ch = prog(t, T.strava - 0.3, T.strava + 0.5) * (1 - prog(t, T.feeling - 0.6, T.feeling));
    if (ch > 0) {
      c.save(); c.globalAlpha *= ch;
      revealText(c, 'STRAVA', LX0, 520, t, T.strava - 0.1, { size: 34, weight: 800, ls: 12, color: GOLD, align: 'left' });
      revealText(c, 'millions of workouts', LX0, 580, t, T.millions - 0.1, { size: 44, weight: 300, ls: 2, align: 'left' });
      c.strokeStyle = 'rgba(244,241,234,0.22)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(LX0, 1230); c.lineTo(LX1, 1230); c.stroke();
      [['JAN 1', 0], ['JAN 15', 0.47], ['JAN 31', 1]].forEach(([s, u], i) => {
        c.fillStyle = 'rgba(244,241,234,0.6)'; c.font = FONT(28, 'Inter', 600); c.letterSpacing = '4px';
        c.textAlign = i === 0 ? 'left' : i === 2 ? 'right' : 'center'; c.fillText(s, lerp(LX0, LX1, u), 1280);
        c.fillRect(lerp(LX0, LX1, u) - 1, 1222, 2, 16);
      });
      c.textAlign = 'left'; c.letterSpacing = '2px'; c.font = FONT(24, 'Inter', 300); c.fillStyle = 'rgba(244,241,234,0.42)';
      c.fillText('daily activity  ·  illustrative', LX0, 1330);
      // workouts falling onto the line like rain of light
      for (let i = 0; i < 140; i++) {
        const u = hash(i * 3.1 + 1), t0 = T.strava + hash(i * 7.7 + 2) * 2.6, k = prog(t, t0, t0 + 0.9, ease.in);
        if (k <= 0 || k >= 1) continue;
        const yEnd = ys[Math.round(u * (NPTS - 1))];
        c.globalAlpha = ch * (1 - k * 0.4) * 0.8; c.fillStyle = '#ffe2b0';
        c.beginPath(); c.arc(lerp(LX0, LX1, u), lerp(640, yEnd, k), 2.6, 0, TAU); c.fill();
      }
      c.globalAlpha = ch;
      revealText(c, "QUITTER'S DAY", lerp(LX0, LX1, 0.47), 670, t, T.quit - 0.05, { size: 44, weight: 800, ls: 9, color: '#ffa860', glow: 'rgba(255,120,40,0.7)', glowBlur: 26 });
      c.restore();
    }
    // weather
    revealText(c, 'a feeling.', W / 2, 640, t, T.feeling - 0.15, { size: 120, face: 'DM Serif Display', stagger: 0.04, out: [T.so - 0.4, T.so] });
    revealText(c, 'and feelings are weather.', W / 2, 740, t, T.feelings - 0.2, { size: 50, weight: 300, ls: 3, stagger: 0.025, color: '#b9c7e0', out: [T.so - 0.4, T.so] });
    // the question
    revealText(c, 'what do', W / 2, 540, t, T.so, { size: 48, weight: 300, ls: 6, out: [T.surprise - 0.2, T.surprise + 0.1] });
    revealText(c, 'disciplined', W / 2, 670, t, T.disc - 0.1, { size: 140, face: 'DM Serif Display', stagger: 0.03, color: GOLD, out: [T.surprise - 0.2, T.surprise + 0.1] });
    revealText(c, 'people have?', W / 2, 760, t, T.people - 0.1, { size: 48, weight: 300, ls: 6, out: [T.surprise - 0.2, T.surprise + 0.1] });
    // temptation: more -> less
    revealText(c, "they don't fight temptation", W / 2, 600, t, T.dont - 0.1, { size: 48, weight: 300, ls: 3, stagger: 0.02 });
    const moreOut = prog(t, T.less - 0.05, T.less + 0.45, ease.inOut);
    if (t > T.more - 0.1) {
      revealText(c, 'more.', W / 2, 760 - moreOut * 60, t, T.more - 0.1, { size: 150, face: 'DM Serif Display', alpha: 1 - moreOut * 0.85, color: '#ff8a7a' });
      const sk = prog(t, T.less - 0.25, T.less + 0.05, ease.out), mw = measureText(c, 'more.', { size: 150, face: 'DM Serif Display' });
      if (sk > 0) {
        c.save(); c.globalAlpha *= 1 - moreOut * 0.85; c.strokeStyle = '#ff5a48'; c.lineWidth = 7; c.lineCap = 'round';
        c.shadowColor = 'rgba(255,60,40,0.8)'; c.shadowBlur = 18;
        c.beginPath(); c.moveTo(W / 2 - mw / 2 - 10, 715 - moreOut * 60); c.lineTo(W / 2 - mw / 2 - 10 + (mw + 20) * sk, 705 - moreOut * 60); c.stroke(); c.restore();
      }
    }
    revealText(c, 'less.', W / 2, 860, t, T.less + 0.05, { size: 150, face: 'DM Serif Display', color: '#9ff3e4', glow: 'rgba(80,240,210,0.55)', glowBlur: 30 });
    revealText(c, 'HABITS', W / 2, Y0 - 90, t, T.habits, { size: 30, weight: 800, ls: 16, color: '#9ff3e4' });
    revealText(c, 'do the work', W / 2, Y0 + 130, t, T.habits + 0.45, { size: 34, weight: 300, ls: 6, color: '#9ff3e4' });
  },
};

// =============== scene: field ===============

function fieldDays(T, t) {
  if (t < T.day1) return 0;
  if (t < T.tomorrow) return 1;
  if (t < T.next) return 2;
  if (t < T.give) return 3;
  return 3 + 63 * ease.in(prog(t, T.give, T.sixty, ease.lin) ** 0.9);
}

function walkerZ(T, t) {  // day one: a slow, stuttering push through the grass
  const k = prog(t, T.day1 - 0.2, T.tomorrow, ease.lin);
  return 2.5 - 11 * (k + 0.03 * Math.sin(k * 40));
}

function fieldCam(sc, t) {
  const T = sc.T, P = (z, dx = 0, y = 1.5) => [pathX(z) + dx, y, z];
  const keys = [
    { at: T.at - 0.6, pos: [4.2, 1.15, 9.0], look: [0.5, 0.75, -26], fov: 36 },
    { at: T.day1 - 0.3, pos: [3.0, 1.45, 6.0], look: [0.0, 0.55, -18], fov: 36 },
    { at: T.day1 + 0.6, pos: [3.4, 3.4, 7.0], look: [0.0, 0.2, -3.5], fov: 38 },
    { at: T.tomorrow - 0.1, pos: [3.0, 3.1, 3.5], look: [0.0, 0.2, -7.0], fov: 38 },
    { at: T.give, pos: [6.0, 8.5, 8.0], look: [0.0, 0.0, -10], fov: 40 },
    { at: T.sixty, pos: [6.5, 12.5, 6.0], look: [0.0, 0.0, -15], fov: 40 },
    { at: T.after - 0.25, pos: [5.0, 11.0, 4.0], look: [0.0, 0.0, -17], fov: 40 },
    { at: T.after + 0.55, pos: P(1.5, 0, 1.55), look: P(-12, 0, 1.0), fov: 42, ease: ease.inOut },
    { at: T.disc - 0.15, pos: P(-8.5, 0, 1.55), look: P(-23, 0, 0.95), fov: 42, ease: ease.lin },
    { at: T.disc + 1.6, pos: [pathX(-14) + 0.5, 32, -5], look: [pathX(-24), 0, -24], fov: 40, ease: ease.inOut },
    { at: T.so - 0.3, pos: [0.5, 40, -9], look: [0.0, 0, -29], fov: 40, ease: ease.lin },
    { at: T.so + 0.8, pos: P(4.5, 0.45, 1.3), look: P(-30, 0, 1.25), fov: 36, ease: ease.inOut },
    { at: DURATION, pos: P(0.5, 0.3, 1.3), look: P(-30, 0, 1.3), fov: 34, ease: ease.lin },
  ];
  return camPath(keys, t);
}

// sky + light for the moment: golden hour, quick day/night flicker in the time-lapse, dawn at the end
function fieldLight(T, t) {
  const days = fieldDays(T, t), lapse = prog(t, T.tomorrow - 0.3, T.tomorrow) * (1 - prog(t, T.sixty, T.sixty + 0.6));
  const flick = lapse * (0.5 - 0.5 * Math.cos(days * TAU)) * 0.55;
  const dawn = prog(t, T.so - 0.2, T.so + 1.2, ease.inOut);
  const sunEl = lerp(0.105, lerp(0.02, 0.07, prog(t, T.so, DURATION)), dawn);
  const sun = V3.norm([SUN[0], sunEl, SUN[2]]);
  const sunCol = V3.mul(V3.lerp([1.0, 0.72, 0.42], [1.0, 0.58, 0.40], dawn), 2.6 * (1 - flick));
  return {
    sun, sunCol,
    zen: V3.mul(V3.lerp([0.035, 0.09, 0.24], [0.07, 0.06, 0.17], dawn), 1 - flick * 0.8),
    hor: V3.mul(V3.lerp([0.92, 0.50, 0.22], [0.92, 0.42, 0.30], dawn), 1 - flick * 0.85),
    amb: V3.mul([0.11, 0.12, 0.15], 1 - flick * 0.7),
  };
}

function project(VP, p) {
  const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13];
  const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
  return w <= 0 ? null : [(x / w * 0.5 + 0.5) * W, (1 - (y / w * 0.5 + 0.5)) * H, w];
}

LMKIT.scenes.field = {
  prep(sc) {
    const T = sc.T;
    Object.assign(T, {
      picture: cue('Picture'), day1: cue('Day one#2'), struggle: cue('struggle'), tomorrow: cue('tomorrow'), next: cue('the next day'), give: cue('grass begins'),
      study: cue('In one study'), sixty: cue('sixty-six'), automatic: cue('automatic'), after: cue('After that'), feet: cue('Your feet'), way: cue('the way'),
      disc: cue("That's discipline"), not: cue('Not forcing'), building: cue('Building'), haveTo: cue('have to'), so: cue("So don't"), ready: cue('ready'),
      pick: cue('Pick'), walk: cue('walk it'), today: cue('Today'),
    });
    // camera moves, for the pacing checker
    mark(T.day1 - 0.3, 0.9); mark(T.tomorrow - 0.1, T.give - T.tomorrow); mark(T.give, T.sixty - T.give); mark(T.after - 0.25, 0.8);
    mark(T.after + 0.55, T.disc - T.after - 0.7); mark(T.disc - 0.15, 1.75); mark(T.disc + 1.6, T.so - T.disc - 1.9); mark(T.so - 0.3, 1.1);
  },
  sfx(sc, S) {
    const T = sc.T;
    S('type', T.at - 0.4, { dur: 5.8, gain: -17 });                // wind through grass (AI prompt in short.json)
    S('marker', T.day1, { dur: 2.6, gain: -15 });                  // footsteps in grass
    S('pin', T.day1 + 0.05, { gain: -13 }); S('pin', T.tomorrow, { gain: -14 }); S('pin', T.next, { gain: -14 });
    S('riser', T.give, { dur: T.sixty - T.give, gain: -15 });
    S('boom', T.sixty, { gain: -11 });
    S('pin', T.automatic + 0.1, { gain: -12 });
    S('whoosh', T.after - 0.1, { gain: -11 });
    S('type', T.after + 0.3, { dur: 4.2, gain: -18 });
    S('marker', T.after + 0.5, { dur: 3.8, gain: -16 });
    S('riser', T.disc - 2.0, { dur: 2.0, gain: -14 });
    S('whoosh', T.disc + 0.05, { gain: -10 });
    S('boom', T.disc, { gain: -9 });
    S('pin', T.building, { gain: -13 });
    S('whooshDown', T.so - 0.2, { gain: -12 });
    S('type', T.so + 0.6, { dur: 5.5, gain: -19 });
    S('pin', T.pick, { gain: -13 }); S('pin', T.walk, { gain: -13 });
  },
  review: (sc) => { const T = sc.T; return [T.picture + 1.2, T.struggle, T.next + 0.4, T.sixty + 0.8, T.automatic + 0.5, T.feet, T.disc + 1.7, T.building + 0.8, T.ready, T.today + 0.8]; },
  fx(f, sc, t) {
    const T = sc.T;
    f.flash = Math.max(f.flash, 0.18 * kick(t, T.disc, 0.7), 0.12 * kick(t, T.today, 0.7));
    f.ca += 0.004 * kick(t, T.disc, 0.6);
    f.thr = 1.6; f.bloom = 1.0; f.sat = 1.0; f.expo = 0.86;
    const top = prog(t, T.disc + 0.4, T.disc + 1.6) * (1 - prog(t, T.so - 0.4, T.so + 0.6));
    f.expo *= 1 - 0.5 * top; f.vig = 0.6 + 0.3 * top;   // dusk the field so the path (and the title) carry the reveal
    f.fade = Math.max(f.fade, 0.85 * prog(t, DURATION - 0.6, DURATION));
  },
  gl(sc, t) {
    const gl = LM.gl, T = sc.T, cam = camera(fieldCam(sc, t), 0.05, 600), L = fieldLight(T, t);
    const day1 = t >= T.day1 - 0.2 && t < T.tomorrow + 0.4;
    const wz = walkerZ(T, t);
    const days = fieldDays(T, t);
    const wear = t < T.tomorrow ? 0.35 * prog(t, T.day1, T.tomorrow) : lerp(0.35, 1, Math.pow(clamp((days - 1) / 65), 0.55));
    const pathLen = t < T.tomorrow ? Math.max(0, -wz + 0.5) : 90;
    const glow = prog(t, T.automatic - 0.1, T.automatic + 0.9) * (1 - 0.92 * prog(t, T.after - 0.3, T.after + 0.5)) + 0.6 * prog(t, T.disc + 0.4, T.disc + 1.6) + 1.2 * prog(t, T.building - 0.2, T.building + 1.0)
      + 0.25 * prog(t, T.so, T.so + 2);
    const common = { uCam: cam.pos, uSun: L.sun, uSunCol: L.sunCol, uAmb: L.amb, uHor: L.hor, uFogD: 0.009, uGlow: glow, uTime: t, uWear: wear,
      uPathLen: pathLen, uHalf: 0.55 };
    // sky
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    pass(LM.P.sky, 'bound', { uF: cam.f, uR: cam.r, uU: cam.u, uTanY: cam.tanY, uAsp: cam.asp, uSun: L.sun, uSunCol: L.sunCol, uZen: L.zen, uHor: L.hor, uTime: t });
    // ground + grass
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS);
    gl.bindVertexArray(LM.emptyVao);
    gl.useProgram(LM.P.ground.p); setUniforms(LM.P.ground, { uVP: cam.VP, ...common });
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.useProgram(LM.P.grass.p);
    setUniforms(LM.P.grass, { uVP: cam.VP, ...common, uField: [FIELD.x0, FIELD.z0, FIELD.sx, FIELD.sz], uGrid: [FIELD.gx, FIELD.gz],
      uWalker: day1 ? [pathX(wz), wz, 0.95, 1] : [0, 1e3, 0.1, 0] });
    if (!window.NOGRASS) gl.drawArraysInstanced(gl.TRIANGLES, 0, 15, FIELD.gx * FIELD.gz);
    gl.disable(gl.DEPTH_TEST);
    // light wisp: the walker on day one, then one quick pass per day in the time-lapse
    let wp = null, wa = 0;
    if (day1) { wp = [pathX(wz), 0.75, wz]; wa = prog(t, T.day1 - 0.2, T.day1 + 0.3) * (1 - prog(t, T.tomorrow, T.tomorrow + 0.4)); }
    else if (t >= T.tomorrow && t < T.sixty + 0.3) {
      const fz = 3 - 34 * (days % 1); wp = [pathX(fz), 0.7, fz]; wa = 0.9 * Math.sin(Math.PI * (days % 1));
    }
    if (wp && wa > 0.01) {
      const s = project(cam.VP, wp);
      if (s) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        pass(LM.P.wisp, 'bound', { uRes: [W, H], uWisp: [s[0], s[1], clamp(260 / s[2], 6, 60), wa], uWispCol: [1.0, 0.86, 0.62] });
        gl.disable(gl.BLEND);
      }
    }
  },
  draw(c, sc, t) {
    const T = sc.T, days = fieldDays(T, t);
    // soft top scrim so type reads over sky and grass
    const scr = Math.max(prog(t, T.day1 - 0.3, T.day1 + 0.3) * (1 - prog(t, T.after - 0.3, T.after + 0.2)), prog(t, T.so - 0.3, T.so + 0.6));
    if (scr > 0) {
      const gr = c.createLinearGradient(0, 0, 0, 1150);
      gr.addColorStop(0, 'rgba(8,6,10,0.55)'); gr.addColorStop(0.6, 'rgba(8,6,10,0.28)'); gr.addColorStop(1, 'rgba(8,6,10,0)');
      c.save(); c.globalAlpha *= scr; c.fillStyle = gr; c.fillRect(0, 0, W, 1150); c.restore();
    }
    // day counter
    const cA = prog(t, T.day1 - 0.1, T.day1 + 0.3) * (1 - prog(t, T.after - 0.3, T.after + 0.1));
    if (cA > 0) {
      c.save(); c.globalAlpha *= cA;
      const n = Math.max(1, Math.floor(days)), hit = t > T.sixty - 0.05;
      c.textAlign = 'center'; c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 24;
      c.font = FONT(36, 'Inter', 300); c.letterSpacing = '16px'; c.fillStyle = INK; c.fillText('DAY', W / 2 + 8, 250);
      c.letterSpacing = '0px'; c.font = FONT(190 + 20 * kick(t, T.sixty, 0.5), 'DM Serif Display', 400);
      c.fillStyle = hit ? GOLD : INK;
      if (hit) { c.shadowColor = 'rgba(255,170,80,0.85)'; c.shadowBlur = 40; }
      c.fillText(String(n), W / 2, 430);
      c.restore();
      revealText(c, 'until it feels automatic', W / 2, 520, t, T.automatic - 0.35, { size: 42, weight: 300, ls: 4, color: GOLD, out: [T.after - 0.3, T.after + 0.1] });
      revealText(c, 'average, Lally et al. 2009', W / 2, 575, t, T.automatic + 0.1, { size: 24, weight: 300, ls: 3, alpha: 0.55, out: [T.after - 0.3, T.after + 0.1] });
    }
    // the reveal
    revealText(c, 'DISCIPLINE', W / 2, 560, t, T.disc + 0.1, { size: 132, face: 'DM Serif Display', ls: 10, stagger: 0.045, color: GOLD, glow: 'rgba(255,170,80,0.7)', glowBlur: 36, out: [T.so - 0.4, T.so] });
    revealText(c, 'is not forcing yourself', W / 2, 660, t, T.not - 0.05, { size: 44, weight: 300, ls: 4, stagger: 0.02, out: [T.building - 0.35, T.building - 0.05] });
    revealText(c, 'it is building a path', W / 2, 660, t, T.building, { size: 44, weight: 300, ls: 4, stagger: 0.02, color: GOLD, out: [T.so - 0.4, T.so] });
    // ghost of the motivation spike over the field
    const g = prog(t, T.not - 0.1, T.not + 0.5) * (1 - prog(t, T.building - 0.2, T.building + 0.6));
    if (g > 0) {
      c.save(); c.globalAlpha *= g * 0.85; c.strokeStyle = '#ff7a5c'; c.lineWidth = 4; c.shadowColor = 'rgba(255,90,60,0.9)'; c.shadowBlur = 20;
      c.beginPath();
      for (let i = 0; i <= 80; i++) {
        const u = i / 80, x = lerp(80, 1000, u);
        const y = 1250 - 330 * Math.exp(-(((u - 0.18) / 0.05) ** 2)) - 260 * Math.exp(-(((u - 0.52) / 0.05) ** 2)) - 300 * Math.exp(-(((u - 0.83) / 0.05) ** 2)) + 40 * fbm1(u * 9, 4);
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke(); c.restore();
    }
    // the ending
    revealText(c, "don't wait to feel ready.", W / 2, 560, t, T.ready - 0.6, { size: 44, weight: 300, ls: 3, stagger: 0.02 });
    revealText(c, 'PICK YOUR LINE.', W / 2, 670, t, T.pick - 0.05, { size: 60, weight: 800, ls: 12, stagger: 0.02 });
    revealText(c, 'WALK IT.', W / 2, 770, t, T.walk - 0.05, { size: 60, weight: 800, ls: 12, stagger: 0.03 });
    revealText(c, 'Today.', W / 2, 960, t, T.today - 0.05, { size: 200, face: 'DM Serif Display', stagger: 0.05, color: GOLD, glow: 'rgba(255,170,80,0.8)', glowBlur: 44 });
  },
};

const kick = (t, at, dur = 0.5) => (t < at ? 0 : Math.exp(-(t - at) / (dur * 0.35)) * (t < at + dur * 2.5 ? 1 : 0));
