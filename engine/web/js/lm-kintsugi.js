// "The Gold in the Cracks" (shorts/kintsugi): a black-glazed tea bowl in a dark studio shatters, floats, glows with
// pain, is mended with lacquer and molten gold, and ends as the hero. One continuous macro still-life.
// Geometry: a lathe-turned shell (~90k triangles) split into 9 jagged pieces by a warped 3D Voronoi; the same
// warp + sites run in the fragment shader, so gold seams land exactly on the fracture lines.
'use strict';

const BOWL_C = [0, 0.45, 0];
const KEY = V3.norm([-0.6, 0.8, 0.55]), RIM = V3.norm([0.75, 0.35, -0.8]);
const NSITES = 9;

const WARP_GLSL = `
vec3 warp(vec3 p){
  return p + 0.045 * vec3(sin(p.y * 13.0 + p.z * 7.0), sin(p.z * 11.0 + p.x * 9.0), sin(p.x * 12.0 + p.y * 8.0))
           + 0.018 * vec3(sin(p.y * 31.0 + p.x * 5.0), sin(p.z * 29.0 + p.y * 3.0), sin(p.x * 27.0 + p.z * 6.0));
}`;
const warpJS = (p) => [
  p[0] + 0.045 * Math.sin(p[1] * 13 + p[2] * 7) + 0.018 * Math.sin(p[1] * 31 + p[0] * 5),
  p[1] + 0.045 * Math.sin(p[2] * 11 + p[0] * 9) + 0.018 * Math.sin(p[2] * 29 + p[1] * 3),
  p[2] + 0.045 * Math.sin(p[0] * 12 + p[1] * 8) + 0.018 * Math.sin(p[0] * 27 + p[2] * 6),
];

// ---------------------------------------------------------------- geometry

function bowlProfile() {
  const P = [], add = (r, y) => P.push([r, y]), sh = (s) => Math.pow(Math.sin(s * Math.PI / 2), 0.75);
  add(0, 0.075); add(0.33, 0.075); add(0.335, 0.0); add(0.425, 0.0); add(0.44, 0.075);
  for (let i = 1; i <= 40; i++) { const s = i / 40; add(0.44 + 0.56 * sh(s), 0.075 + 0.775 * s); }
  add(0.996, 0.872); add(0.976, 0.886); add(0.957, 0.872);
  for (let i = 40; i >= 0; i--) { const s = i / 40; add(0.41 + 0.545 * sh(s), 0.135 + 0.735 * s); }
  add(0, 0.135);
  // resample by arc length
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const total = L[L.length - 1], K = 170, out = [];
  let j = 0;
  for (let k = 0; k < K; k++) {
    const d = (k / (K - 1)) * total;
    while (j < P.length - 2 && L[j + 1] < d) j++;
    const f = (d - L[j]) / (L[j + 1] - L[j] || 1);
    out.push({ r: lerp(P[j][0], P[j + 1][0], f), y: lerp(P[j][1], P[j + 1][1], f), u: d / total });
  }
  for (let k = 0; k < K; k++) {  // outward normal = tangent rotated -90deg in the (r, y) plane
    const a = out[Math.max(0, k - 1)], b = out[Math.min(K - 1, k + 1)];
    const tr = b.r - a.r, ty = b.y - a.y, l = Math.hypot(tr, ty) || 1;
    out[k].nr = ty / l; out[k].ny = -tr / l;
  }
  const rimU = [0, 0, 0]; // arc-length spans: rim start, rim end, end of the unglazed foot
  let acc = 0; for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (i === 45) rimU[0] = acc / total; if (i === 48) rimU[1] = acc / total; if (i === 5) rimU[2] = acc / total; }
  return { pts: out, rimU };
}

function buildBowl(gl) {
  const { pts, rimU } = bowlProfile(), U = 320, K = pts.length;
  const R = rng(7), sites = [];
  const site = (ang, y, r) => sites.push([Math.cos(ang) * r, y, Math.sin(ang) * r]);
  site(0, 0.05, 0);
  [0.3, 2.4, 4.4].forEach((a) => site(a + R() * 0.4, 0.28, 0.62));
  [1.1, 2.9, 4.0, 5.5].forEach((a) => site(a + R() * 0.4, 0.68, 0.92));
  site(5.95, 0.42, 0.78);
  const V = (k, j) => { const p = pts[k], a = (j % U) / U * TAU, c = Math.cos(a), s = Math.sin(a);
    return { p: [p.r * c, p.y, p.r * s], n: [p.nr * c, p.ny, p.nr * s], u: p.u }; };
  const pieces = Array.from({ length: NSITES }, () => ({ P: [], N: [], Uu: [] }));
  const tri = (a, b, c) => {
    const cen = [(a.p[0] + b.p[0] + c.p[0]) / 3, (a.p[1] + b.p[1] + c.p[1]) / 3, (a.p[2] + b.p[2] + c.p[2]) / 3];
    const w = warpJS(cen); let best = 0, bd = 1e9;
    sites.forEach((s, i) => { const d = Math.hypot(w[0] - s[0], w[1] - s[1], w[2] - s[2]); if (d < bd) { bd = d; best = i; } });
    const e1 = V3.sub(b.p, a.p), e2 = V3.sub(c.p, a.p), fn = V3.cross(e1, e2);
    const avgN = V3.add(V3.add(a.n, b.n), c.n);
    const order = V3.dot(fn, avgN) >= 0 ? [a, b, c] : [a, c, b];   // front face = outward
    const pc = pieces[best];
    for (const v of order) { pc.P.push(...v.p); pc.N.push(...v.n); pc.Uu.push(v.u); }
  };
  for (let k = 0; k < K - 1; k++) for (let j = 0; j < U; j++) {
    const a = V(k, j), b = V(k + 1, j), c = V(k + 1, j + 1), d = V(k, j + 1);
    tri(a, b, c); tri(a, c, d);
  }
  const rnd = rng(19);
  KB.pieces = pieces.filter((pc) => pc.P.length).map((pc, i) => {
    let cx = 0, cy = 0, cz = 0; const n = pc.P.length / 3;
    for (let q = 0; q < pc.P.length; q += 3) { cx += pc.P[q]; cy += pc.P[q + 1]; cz += pc.P[q + 2]; }
    const piv = [cx / n, cy / n, cz / n];
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    [[pc.P, 3, 0], [pc.N, 3, 1], [pc.Uu, 1, 2]].forEach(([arr, size, loc]) => {
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    });
    gl.bindVertexArray(null);
    let dir = V3.sub(piv, BOWL_C); dir = V3.norm([dir[0], dir[1] * 0.6 + 0.45, dir[2]]);
    return { vao, count: n, piv, dir, axis: V3.norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), spin: 0.6 + 1.5 * rnd(), dist: 0.55 + 0.4 * rnd(), ph: rnd() * TAU };
  });
  KB.sites = new Float32Array(sites.flat());
  KB.rimU = rimU;
}

// rotation about axis (unit) by angle -> column-major mat4
function rotM(ax, a) {
  const c = Math.cos(a), s = Math.sin(a), t = 1 - c, [x, y, z] = ax;
  return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0,
    t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1];
}
const transM = (v) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, v[0], v[1], v[2], 1];

// ---------------------------------------------------------------- shaders

const VS_BOWL = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aP; layout(location = 1) in vec3 aN; layout(location = 2) in float aU;
uniform mat4 uVP, uM;
out vec3 vW; out vec3 vN; out vec3 vR; out float vU;
void main(){ vec4 w = uM * vec4(aP, 1.0); vW = w.xyz; vN = mat3(uM) * aN; vR = aP; vU = aU; gl_Position = uVP * w; }`;

const LIGHT_GLSL = `
const vec3 L1 = vec3(${KEY.map((v) => v.toFixed(5)).join(',')});
const vec3 L2 = vec3(${RIM.map((v) => v.toFixed(5)).join(',')});
vec3 env(vec3 r){
  float s1 = dot(r, L1), s2 = dot(r, L2);
  return vec3(1.0, 0.93, 0.84) * (smoothstep(0.90, 0.95, s1) * 5.0 + pow(max(s1, 0.0), 6.0) * 0.25)
       + vec3(1.0, 0.82, 0.62) * (smoothstep(0.955, 0.985, s2) * 7.0 + pow(max(s2, 0.0), 12.0) * 0.3)
       + vec3(0.012, 0.011, 0.012) + vec3(0.03, 0.025, 0.02) * max(-r.y, 0.0) * 0.5;
}
float ggx(vec3 n, vec3 v, vec3 l, float a){ vec3 h = normalize(v + l); float nh = max(dot(n, h), 0.0), a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0; return a2 / (3.14159 * d * d); }
`;

const FS_BOWL = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in vec3 vR; in float vU; out vec4 o;
uniform vec3 uCam, uSites[${NSITES}], uFlow; uniform float uGold, uHot, uPain, uCrack, uRim0, uRim1, uFoot, uBeat;
` + GLSL_LIB + WARP_GLSL + LIGHT_GLSL + `
void main(){
  vec3 V = normalize(uCam - vW), n = normalize(vN);
  vec3 q = warp(vR); float f1 = 1e5, f2 = 1e5;
  for (int i = 0; i < ${NSITES}; i++){ float d = length(q - uSites[i]); if (d < f1){ f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
  float e = f2 - f1, seam = smoothstep(0.017, 0.006, e);
  float fd = length(vR - uFlow), reach = uGold * 3.2;
  float flow = smoothstep(0.0, 0.1, reach - fd), front = smoothstep(0.12, 0.0, abs(reach - fd)) * step(uGold, 0.995);
  vec3 col;
  bool foot = vU < uFoot;                                     // the foot ring is left unglazed, like a real chawan
  if (!gl_FrontFacing || foot){                               // fracture face / foot: bare clay
    if (!gl_FrontFacing) n = -n;
    vec3 clay = vec3(0.40, 0.29, 0.21) * (0.7 + 0.3 * fbm(vR.xz * 40.0 + vR.y * 20.0));
    col = clay * (max(dot(n, L1), 0.0) * vec3(1.0, 0.93, 0.84) * 1.3 + max(dot(n, L2), 0.0) * 0.7 + 0.05);
    if (!foot) col += vec3(1.0, 0.13, 0.05) * uPain * (0.9 + 0.6 * uBeat);
  } else {
    float kind = smoothstep(uRim0, uRim1, vU), rimB = smoothstep(uRim0 - 0.012, uRim0 + 0.004, vU) * smoothstep(uRim1 + 0.012, uRim1 - 0.004, vU);
    vec3 outerC = vec3(0.016, 0.015, 0.018) * (0.75 + 0.5 * vnoise(vR.xy * 70.0 + vR.z * 30.0));
    vec3 innerC = vec3(0.70, 0.64, 0.55) * (0.88 + 0.12 * fbm(vR.xz * 18.0));
    vec3 alb = mix(mix(outerC, innerC, kind), vec3(0.19, 0.10, 0.05), rimB * 0.9);
    float ao = mix(1.0, mix(0.4, 1.0, smoothstep(0.12, 0.8, vR.y)), kind);
    vec3 R = reflect(-V, n);
    float F = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
    col = alb * (max(dot(n, L1), 0.0) * vec3(1.0, 0.93, 0.84) * 2.2 + max(dot(n, L2), 0.0) * vec3(1.0, 0.82, 0.62) * 1.2 + 0.05) * ao;
    col += F * env(R) * ao + (ggx(n, V, L1, 0.12) * 0.55 + ggx(n, V, L2, 0.12) * 0.25) * ao * (1.0 - kind * 0.5);
    float g = seam * flow;
    if (g > 0.001){
      vec3 gf = vec3(1.0, 0.77, 0.34);
      vec3 gold = gf * env(R) * 1.15 + gf * (ggx(n, V, L1, 0.22) * 0.6 + ggx(n, V, L2, 0.22) * 0.5) + gf * 0.07;
      gold += vec3(1.0, 0.5, 0.15) * uHot * 4.0;
      col = mix(col, gold, g);
    }
    col += vec3(1.0, 0.62, 0.3) * front * seam * 7.0;
    col += vec3(1.0, 0.9, 0.75) * seam * uCrack * 6.0;
    col += vec3(1.0, 0.14, 0.06) * seam * uPain * (1.6 + 1.2 * uBeat);
  }
  o = vec4(col, length(uCam - vW));
}`;

const VS_FLOOR = `#version 300 es
precision highp float;
uniform mat4 uVP; out vec3 vW;
void main(){
  vec2 c[6] = vec2[](vec2(-1,-1), vec2(1,-1), vec2(1,1), vec2(-1,-1), vec2(1,1), vec2(-1,1));
  vec3 p = vec3(c[gl_VertexID].x * 9.0, 0.0, c[gl_VertexID].y * 9.0); vW = p; gl_Position = uVP * vec4(p, 1.0);
}`;
const FS_FLOOR = `#version 300 es
precision highp float;
in vec3 vW; out vec4 o; uniform vec3 uCam; uniform float uE, uLift;
` + GLSL_LIB + `
void main(){
  float r2 = dot(vW.xz, vW.xz);
  vec3 col = vec3(0.020, 0.017, 0.015) * (0.35 + 3.2 * exp(-r2 / 1.6)) * (0.85 + 0.3 * fbm(vW.xz * 3.0));
  col *= 1.0 - 0.88 * exp(-r2 / 0.33) * (1.0 - clamp(uE * 1.4, 0.0, 0.85));
  col += vec3(0.05, 0.03, 0.015) * exp(-r2 / 0.6) * uLift;
  o = vec4(col, length(uCam - vW));
}`;

const FS_BACK = COMMON + `
uniform float uTime, uWarm;
void main(){
  vec2 q = vUv - vec2(0.5, 0.62); q.x *= 0.5625;
  vec3 col = mix(vec3(0.030, 0.024, 0.022), vec3(0.004, 0.004, 0.006), smoothstep(0.0, 0.62, length(q)));
  col += vec3(0.05, 0.03, 0.015) * uWarm * exp(-dot(q, q) * 9.0);
  vec2 g = vUv * vec2(54.0, 96.0) + vec2(uTime * 0.12, -uTime * 0.2); vec2 cell = floor(g); float h = hash12(cell);
  col += vec3(1.0, 0.85, 0.6) * step(0.985, h) * smoothstep(0.1, 0.0, length(fract(g) - 0.5)) * 0.06;
  o = vec4(col, 80.0);
}`;

const FS_DOF = COMMON + `
uniform sampler2D uSrc; uniform float uFocus, uAp; uniform vec2 uTexel;
float coc(float d){ return clamp(abs(d - uFocus) / max(d, 0.01) * uAp, 0.0, 1.0) * 18.0; }
void main(){
  vec4 c0 = texture(uSrc, vUv); float r0 = coc(c0.a);
  vec3 acc = c0.rgb; float ws = 1.0;
  for (int i = 0; i < 40; i++){
    float a = float(i) * 2.39996, r = sqrt(float(i) + 0.5) / sqrt(40.0);
    vec4 s = texture(uSrc, vUv + vec2(cos(a), sin(a)) * r * r0 * uTexel);
    float rs = coc(s.a);
    float w = smoothstep(r * r0 - 1.5, r * r0 + 1.5, rs + 1.0);
    acc += s.rgb * w; ws += w;
  }
  o = vec4(acc / ws, c0.a);
}`;

const KB = { pieces: [], sites: null, rimU: [0, 0] };

LMKIT.init = (gl) => {
  LM.P.bowl = compile(FS_BOWL, VS_BOWL);
  LM.P.floor = compile(FS_FLOOR, VS_FLOOR);
  LM.P.back = compile(FS_BACK);
  LM.P.dof = compile(FS_DOF);
  buildBowl(gl);
};

// ---------------------------------------------------------------- timeline

function explodeAmt(T, t) {
  const out = ease.out(prog(t, T.broke + 0.05, T.broke + 3.4, ease.lin));
  const back = ease.inOut(prog(t, T.mend - 0.5, T.lacquer + 0.55, ease.lin));
  return out * (1 - back) + 0.07 * kick(t, T.door, 0.7) * (1 - back);
}

function bowlCam(T, t) {
  // keys are authored close; m pushes the camera back along its view line (wide shots 2.2x, macro shots less)
  const C = (at, pos, look, fov = 28, e, m) => {
    const mm = m ?? (fov <= 24 ? 1.45 : 2.2);
    return { at, pos: V3.add(look, V3.mul(V3.sub(pos, look), mm)), look, fov, ease: e };
  };
  const k = [
    C(0, [0.42, 0.6, 2.55], [0, 0.42, 0], 26),
    C(T.broke, [0.3, 0.6, 2.35], [0, 0.42, 0], 26, ease.lin),
    C(T.door + 0.4, [1.25, 1.25, 3.5], [0, 0.65, 0], 30),
    C(T.lit, [-0.85, 0.95, 2.45], [0.05, 0.68, 0], 28),
    C(T.japan - 0.4, [-1.5, 1.35, 3.1], [0, 0.62, 0], 30),
    C(T.lacquer, [-0.3, 1.45, 3.4], [0, 0.5, 0], 29),
    C(T.kintsugi, [0.45, 1.3, 2.55], [0, 0.95, 0], 27),
    C(T.cracks, [0.35, 1.5, 2.15], [0.02, 0.86, 0.97], 24, ease.inOut, 1),
    C(T.pottery, [0.45, 1.42, 2.0], [0.04, 0.86, 0.97], 23, ease.lin, 1),
    C(T.research, [0, 2.7, 3.3], [0, 1.05, -0.4], 30),
    C(T.dont - 0.3, [0.1, 2.9, 2.6], [0, 1.05, -0.4], 30, ease.lin),
    C(T.dont + 0.6, [0.2, 3.0, 1.2], [0, 0.35, 0], 32),
    C(T.morning - 0.02, [0.15, 2.7, 0.9], [0, 0.35, 0], 32, ease.lin),
    // three hard cuts on the beats
    C(T.morning, [1.75, 1.15, 1.75], [0.25, 0.55, 0.25], 26, ease.lin, 1), C(T.rep - 0.02, [1.6, 1.1, 1.6], [0.25, 0.55, 0.25], 26, ease.lin, 1),
    C(T.rep, [-2.0, 0.55, 1.0], [-0.15, 0.45, 0.1], 26, ease.lin, 1), C(T.page - 0.02, [-1.9, 0.6, 0.95], [-0.15, 0.45, 0.1], 26, ease.lin, 1),
    C(T.page, [0.05, 2.6, 1.0], [0, 0.4, 0.05], 30, ease.lin, 1), C(T.oneDay - 0.02, [0.05, 2.45, 0.95], [0, 0.4, 0.05], 30, ease.lin, 1),
    C(T.oneDay, [0, 0.62, 3.4], [0, 0.48, 0], 27, ease.lin),
    C(T.cracksEnd - 0.2, [0, 0.95, 2.9], [0, 0.5, 0], 27, ease.lin),
    C(T.cracksEnd + 0.9, [0, 1.0, 2.05], [0, 0.58, 0], 27),
    C(DURATION, [0, 0.97, 1.85], [0, 0.57, 0], 27, ease.lin),
  ];
  return camPath(k, t);
}

LMKIT.scenes.bowl = {
  prep(sc) {
    const T = sc.T;
    Object.assign(T, {
      broke: cue('broke'), message: cue('message'), door: cue('close'), scientists: cue('When scientists'), lit: cue('lit up'), pain: cue('physical pain'),
      head: cue('your head'), japan: cue('In Japan'), shatters: cue('shatters'), mend: cue('mend'), lacquer: cue('lacquer'), gold1: cue('and gold'),
      kintsugi: cue('kintsugi'), cracks: cue('The cracks'), beautiful: cue('beautiful'), pottery: cue('pottery'), research: cue('Researchers'),
      missed: cue('missed out'), failed: cue('failed'), kept: cue('kept going'), breakthrough: cue('breakthrough'), won: cue('barely won'),
      setback: cue('The setback'), sharpened: cue('sharpened'), dont: cue("So don't"), pretend: cue("Don't pretend"), ask: cue('Ask what'),
      pour: cue('pour'), morning: cue('Every early'), rep: cue('Every rep'), page: cue('Every page'), oneDay: cue('One day'), strong: cue('strong'),
      know: cue("you'll know"), cracksEnd: cue('It was the cracks'), filled: cue('Filled'), goldEnd: cue('with gold'),
    });
    [T.broke, T.door + 0.4, T.lit, T.japan - 0.4, T.lacquer, T.kintsugi, T.cracks, T.research, T.dont + 0.6, T.morning, T.rep, T.page, T.oneDay, T.cracksEnd + 0.9]
      .forEach((x, i, a) => mark(x, Math.max(0.3, (a[i + 1] ?? DURATION) - x - 0.1)));
  },
  sfx(sc, S) {
    const T = sc.T;
    S('type', 0, { dur: 6, gain: -24 });                          // rain at night (AI prompt in short.json)
    S('stamp', T.broke - 0.12, { gain: -9 });                     // porcelain crack
    S('boom', T.broke + 0.05, { gain: -8 });                      // shatter
    S('whooshDown', T.door, { gain: -16 });
    [T.lit, T.lit + 0.75, T.pain + 0.4, T.pain + 1.15].forEach((x) => S('buzz', x, { gain: -14 }));   // heartbeat
    S('whoosh', T.japan - 0.2, { gain: -16 });
    S('zip', T.lacquer + 0.5, { gain: -10 });                     // pieces click home
    S('marker', T.gold1 - 0.1, { dur: 2.6, gain: -15 });          // molten gold pouring
    S('pin', T.kintsugi, { gain: -13 });
    S('pin', T.failed + 0.1, { gain: -15 }); S('pin', T.won, { gain: -15 });
    S('boom', T.sharpened, { gain: -13 });
    S('riser', T.ask, { dur: T.morning - T.ask, gain: -16 });
    S('whoosh', T.morning, { gain: -12 }); S('whoosh', T.rep, { gain: -12 }); S('whoosh', T.page, { gain: -12 });
    S('pin', T.cracksEnd, { gain: -13 });
  },
  review: (sc) => { const T = sc.T; return [0.6, T.broke + 0.35, T.message + 0.6, T.pain, T.head, T.shatters, T.gold1 + 0.6, T.kintsugi + 0.7, T.beautiful, T.failed + 0.8, T.won + 0.5, T.sharpened + 0.4, T.pour, T.morning + 0.3, T.rep + 0.3, T.page + 0.3, T.strong, T.cracksEnd + 0.6, T.goldEnd + 0.5]; },
  fx(f, sc, t) {
    const T = sc.T;
    f.flash = Math.max(0.3 * kick(t, T.broke, 0.5), 0.12 * kick(t, T.morning, 0.3), 0.12 * kick(t, T.rep, 0.3), 0.12 * kick(t, T.page, 0.3), 0.2 * kick(t, T.goldEnd + 0.15, 0.8));
    f.flashCol = [1, 0.9, 0.78];
    f.ca += 0.006 * kick(t, T.broke, 0.6);
    f.thr = 1.4; f.bloom = 1.1; f.vig = 0.7; f.grain = 0.055;
    const data = prog(t, T.research - 0.3, T.research + 0.5) * (1 - prog(t, T.dont - 0.5, T.dont + 0.2));
    f.expo = 1 - 0.62 * data;
    f.sat = 1 - 0.25 * (prog(t, T.scientists, T.lit) * (1 - prog(t, T.japan - 0.5, T.japan + 0.5)));
    f.fade = Math.max(f.fade, 1 - prog(t, 0, 0.35), 0.9 * prog(t, DURATION - 0.7, DURATION));
  },
  gl(sc, t) {
    const gl = LM.gl, T = sc.T, cam = camera(bowlCam(T, t), 0.02, 60);
    const e = explodeAmt(T, t);
    const spin = 0.11 * t + 0.25 * prog(t, T.dont, T.morning, ease.inOut);
    const beat = Math.max(kick(t, T.lit, 0.4), kick(t, T.lit + 0.75, 0.4), kick(t, T.pain + 0.4, 0.4), kick(t, T.pain + 1.15, 0.4));
    const pain = prog(t, T.scientists + 0.5, T.lit) * (1 - prog(t, T.head, T.japan + 0.3));
    const crack = prog(t, T.broke - 0.45, T.broke - 0.05) * (1 - prog(t, T.broke + 0.1, T.broke + 0.8));
    const gold = prog(t, T.gold1 - 0.15, T.kintsugi + 0.8, ease.inOut);
    const hot = prog(t, T.gold1 - 0.2, T.gold1 + 0.3) * (1 - prog(t, T.kintsugi, T.cracks + 0.8));
    // backdrop + floor
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    pass(LM.P.back, 'bound', { uTime: t, uWarm: 1 + 1.5 * gold });
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS);
    gl.bindVertexArray(LM.emptyVao);
    gl.useProgram(LM.P.floor.p); setUniforms(LM.P.floor, { uVP: cam.VP, uCam: cam.pos, uE: e, uLift: gold });
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    // pieces
    gl.useProgram(LM.P.bowl.p);
    setUniforms(LM.P.bowl, { uVP: cam.VP, uCam: cam.pos, uSites: { vec3: KB.sites }, uFlow: [0.55, 0.85, 0.82], uGold: gold, uHot: hot, uPain: pain,
      uCrack: crack, uRim0: KB.rimU[0], uRim1: KB.rimU[1], uFoot: KB.rimU[2], uBeat: beat });
    const S = rotM([0, 1, 0], spin);
    KB.pieces.forEach((p, i) => {
      const drift = [Math.sin(t * 0.5 + p.ph) * 0.03, Math.sin(t * 0.43 + p.ph * 2) * 0.03, Math.cos(t * 0.37 + p.ph) * 0.03];
      const off = V3.add(V3.mul(p.dir, p.dist * e), V3.mul(drift, e));
      const ang = e * (p.spin + 0.06 * t);
      // model = S * T(piv + off) * R * T(-piv)
      const M = M4.mul(S, M4.mul(transM(V3.add(p.piv, off)), M4.mul(rotM(p.axis, ang), transM(V3.mul(p.piv, -1)))));
      setUniforms(LM.P.bowl, { uM: M });
      gl.bindVertexArray(p.vao);
      gl.drawArrays(gl.TRIANGLES, 0, p.count);
    });
    gl.bindVertexArray(null);
  },
  post(sc, t, src, dst) {
    const T = sc.T, c = bowlCam(T, t);
    const focus = Math.hypot(c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]);
    const macro = clamp((2.6 - focus) / 1.5);
    pass(LM.P.dof, dst, { uFocus: focus, uAp: 0.25 + 0.6 * macro, uTexel: [1 / dst.w, 1 / dst.h] }, { uSrc: src });
  },
  draw(c, sc, t) {
    const T = sc.T;
    // the study behind the pain
    revealText(c, 'brain scans after a breakup', W / 2, 1380, t, T.lit - 0.2, { size: 30, weight: 300, ls: 4, alpha: 0.75, out: [T.head - 0.2, T.head + 0.3] });
    revealText(c, 'Kross et al., PNAS 2011', W / 2, 1425, t, T.lit + 0.2, { size: 24, weight: 300, ls: 3, alpha: 0.5, out: [T.head - 0.2, T.head + 0.3] });
    // title (with a soft scrim so gold reads over the cream glaze)
    const ts = prog(t, T.kintsugi - 0.2, T.kintsugi + 0.3) * (1 - prog(t, T.pottery - 0.3, T.pottery + 0.2));
    if (ts > 0) { const g = c.createRadialGradient(W / 2, 540, 40, W / 2, 540, 520); g.addColorStop(0, 'rgba(6,5,6,0.6)'); g.addColorStop(1, 'rgba(6,5,6,0)');
      c.save(); c.globalAlpha *= ts; c.fillStyle = g; c.fillRect(0, 0, W, 1100); c.restore(); }
    revealText(c, 'Kintsugi', W / 2, 470, t, T.kintsugi - 0.05, { size: 150, face: 'DM Serif Display', stagger: 0.05, color: '#f6d39a', glow: 'rgba(255,170,70,0.6)', glowBlur: 30, out: [T.pottery - 0.3, T.pottery + 0.2] });
    revealText(c, '金継ぎ', W / 2, 560, t, T.kintsugi + 0.35, { size: 60, face: 'Hiragino Mincho ProN', weight: 400, stagger: 0.12, ls: 18, alpha: 0.85, out: [T.pottery - 0.3, T.pottery + 0.2] });
    revealText(c, 'golden joinery', W / 2, 625, t, T.kintsugi + 0.6, { size: 32, weight: 300, ls: 8, alpha: 0.7, out: [T.pottery - 0.3, T.pottery + 0.2] });
    // the grant study
    const cd = prog(t, T.research - 0.2, T.research + 0.5) * (1 - prog(t, T.dont - 0.5, T.dont));
    if (cd > 0) {
      c.save(); c.globalAlpha *= cd;
      const base = c.globalAlpha;
      revealText(c, 'SCIENTISTS WHO JUST MISSED', W / 2, 400, t, T.research, { size: 32, weight: 800, ls: 8, color: '#f6d39a', stagger: 0.015 });
      revealText(c, 'a major NIH grant, followed for years', W / 2, 452, t, T.missed, { size: 32, weight: 300, ls: 3, stagger: 0.015, alpha: 0.8 });
      const bar = (label, val, y, at, hot) => {
        const k = prog(t, at, at + 1.1, ease.out), len = 560 * (val / 16.1) * k;
        c.globalAlpha = base * prog(t, at - 0.2, at + 0.2);
        c.font = FONT(30, 'Inter', 600); c.letterSpacing = '3px'; c.textAlign = 'left'; c.fillStyle = hot ? '#f6d39a' : 'rgba(244,241,234,0.7)';
        c.fillText(label, 160, y - 26);
        const gr = c.createLinearGradient(160, 0, 160 + 560, 0);
        gr.addColorStop(0, hot ? '#a86b1f' : '#4a4640'); gr.addColorStop(1, hot ? '#ffd88a' : '#8a857c');
        c.fillStyle = gr; if (hot) { c.shadowColor = 'rgba(255,170,60,0.7)'; c.shadowBlur = 24; }
        c.beginPath(); c.roundRect(160, y, Math.max(2, len), 34, 17); c.fill(); c.shadowBlur = 0;
        c.font = FONT(64, 'DM Serif Display', 400); c.letterSpacing = '0px'; c.fillStyle = hot ? '#f6d39a' : 'rgba(244,241,234,0.75)';
        c.fillText((val * k).toFixed(1) + '%', 160 + Math.max(len, 0) + 22, y + 32);
      };
      bar('MISSED IT, KEPT GOING', 16.1, 610, T.failed, true);
      bar('BARELY WON', 13.3, 760, T.won - 0.3, false);
      c.globalAlpha = base;
      revealText(c, 'share of their papers that became hits (top 5%)', W / 2, 870, t, T.breakthrough, { size: 26, weight: 300, ls: 2, alpha: 0.65, stagger: 0.008 });
      revealText(c, 'Wang, Jones & Wang, Nature Communications 2019', W / 2, 910, t, T.breakthrough + 0.3, { size: 22, weight: 300, ls: 2, alpha: 0.45, stagger: 0.008 });
      revealText(c, 'sharpened.', W / 2, 1080, t, T.sharpened - 0.05, { size: 120, face: 'DM Serif Display', color: '#f6d39a', glow: 'rgba(255,170,70,0.6)', glowBlur: 30 });
      c.restore();
    }
    // the turn
    revealText(c, "don't bury it.", W / 2, 470, t, T.dont - 0.05, { size: 64, face: 'DM Serif Display', out: [T.ask - 0.4, T.ask] });
    revealText(c, 'ask what it taught you.', W / 2, 470, t, T.ask - 0.05, { size: 52, weight: 300, ls: 2, stagger: 0.02, out: [T.pour - 0.1, T.pour + 0.2] });
    revealText(c, 'pour it into the work.', W / 2, 470, t, T.pour - 0.05, { size: 64, face: 'DM Serif Display', color: '#f6d39a', out: [T.morning - 0.25, T.morning - 0.02] });
    const beatTxt = (s, at, until) => revealText(c, s, W / 2, 470, t, at, { size: 56, weight: 300, ls: 6, stagger: 0.015, dur: 0.25, out: [until - 0.15, until - 0.02] });
    beatTxt('every early morning.', T.morning, T.rep); beatTxt('every rep.', T.rep, T.page); beatTxt('every page.', T.page, T.oneDay);
    // the ending
    revealText(c, 'It was the cracks.', W / 2, 470, t, T.cracksEnd - 0.05, { size: 84, face: 'DM Serif Display' });
    revealText(c, 'Filled with gold.', W / 2, 575, t, T.filled - 0.05, { size: 84, face: 'DM Serif Display', color: '#f6d39a', glow: 'rgba(255,170,70,0.7)', glowBlur: 34 });
  },
};

const kick = (t, at, dur = 0.5) => (t < at ? 0 : Math.exp(-(t - at) / (dur * 0.35)) * (t < at + dur * 2.5 ? 1 : 0));
