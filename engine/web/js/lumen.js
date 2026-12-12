// "Lumen" style: cinematic light-and-type films (vertical Shorts) on a WebGL2 pipeline.
//   1. scene layers (GPU, HDR, 4x MSAA): each scene draws real geometry or full-screen shaders into its own buffer;
//      overlapping scenes are blended with an organic noise dissolve or a light-bloom dissolve
//   2. a Canvas 2D type layer (letter-by-letter reveals, counters, labels, quiet captions) that also feeds the bloom
//   3. lens: dual-Kawase HDR bloom with warm halation, ACES, chromatic aberration, vignette, film grain, flashes,
//      optional multi-sample motion blur (short.json motionBlur)
// Every frame is a pure function of time, so frames render in isolation (parallel export).
// A film is a kit (js/lm-<kit>.js, short.json "kit"): LMKIT = { init(gl), scenes: {type: {cues, gl, draw, fx, sfx, review}} }.
'use strict';

const LM = { gl: null, P: {}, F: {}, T: {}, ui: null, u: null, scenes: [], fx: null, msaa: 4 };
const LMKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
let RS = RENDER_W / W;
const FONT = (size, face = 'Inter', weight = 400) => `${weight} ${size}px '${face}'`;
const GOLD = '#f6d39a', INK = '#f4f1ea';

// ---------------------------------------------------------------- small vector / matrix kit (column-major mat4)

const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)],
};
const M4 = {
  persp(fovy, asp, n, f) {
    const t = 1 / Math.tan(fovy / 2), nf = 1 / (n - f);
    return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0];
  },
  view(eye, look, up = [0, 1, 0]) {
    const f = V3.norm(V3.sub(look, eye)), r = V3.norm(V3.cross(f, up)), u = V3.cross(r, f);
    return [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -V3.dot(r, eye), -V3.dot(u, eye), V3.dot(f, eye), 1];
  },
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  },
};
// camera = {pos, look, fov (deg), up?} -> matrices + basis for sky rays
function camera(c, near = 0.05, far = 900) {
  const up = c.up || [0, 1, 0];
  const f = V3.norm(V3.sub(c.look, c.pos)), r = V3.norm(V3.cross(f, up)), u = V3.cross(r, f);
  const fov = (c.fov || 40) * Math.PI / 180, asp = W / H;
  const V = M4.view(c.pos, c.look, up), P = M4.persp(fov, asp, near, far);
  return { pos: c.pos, f, r, u, tanY: Math.tan(fov / 2), asp, VP: M4.mul(P, V) };
}
// keyed camera path: keys [{at, pos, look, fov}] (times in s); eased between neighbours
function camPath(keys, t) {
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1].at) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = a === b ? 0 : (b.ease || ease.inOut)(clamp((t - a.at) / (b.at - a.at)));
  return { pos: V3.lerp(a.pos, b.pos, k), look: V3.lerp(a.look, b.look, k), fov: lerp(a.fov || 40, b.fov || 40, k), up: b.up || a.up };
}

// ---------------------------------------------------------------- GL plumbing

const VS_FULL = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const GLSL_LIB = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
`;
const COMMON = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
` + GLSL_LIB;

const FS_MIX = COMMON + `
uniform sampler2D uA, uB; uniform float uK, uMode, uTime;
void main(){
  vec3 a = texture(uA, vUv).rgb, b = texture(uB, vUv).rgb;
  vec2 q = vUv * vec2(1.0, 1.7778);
  float n = fbm(q * 3.0 + uTime * 0.05) * 0.75 + 0.25 * vnoise(q * 18.0);
  float k = uK;
  float m = smoothstep(n - 0.12, n + 0.12, k * 1.24 - 0.12);
  vec3 c = mix(a, b, uMode > 0.5 ? smoothstep(0.0, 1.0, k) : m);
  if (uMode > 0.5) c += vec3(1.0, 0.82, 0.58) * pow(sin(k * 3.14159), 2.0) * 2.2;          // light dissolve
  else c += vec3(1.0, 0.75, 0.45) * smoothstep(0.1, 0.0, abs(n - (k * 1.24 - 0.12))) * 0.9 * sin(k * 3.14159);  // glowing seam
  o = vec4(c, 1.0);
}`;

const FS_BRIGHT = COMMON + `
uniform sampler2D uScene, uUI; uniform float uThr, uUiGlow;
void main(){
  vec3 s = texture(uScene, vUv).rgb; vec4 u = texture(uUI, vUv);
  if (any(isnan(s)) || any(isinf(s))) s = vec3(0.0);   // one bad pixel would smear across the whole bloom chain
  vec3 c = s + pow(max(u.rgb, 0.0), vec3(2.2)) * uUiGlow;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(uThr, uThr + 0.6, l), 1.0);
}`;
const FS_DOWN = COMMON + `
uniform sampler2D uSrc; uniform vec2 uTexel;
void main(){
  vec2 hp = uTexel;
  vec3 s = texture(uSrc, vUv).rgb * 4.0;
  s += texture(uSrc, vUv - hp).rgb + texture(uSrc, vUv + hp).rgb;
  s += texture(uSrc, vUv + vec2(hp.x, -hp.y)).rgb + texture(uSrc, vUv - vec2(hp.x, -hp.y)).rgb;
  o = vec4(s / 8.0, 1.0);
}`;
const FS_UP = COMMON + `
uniform sampler2D uSrc, uAdd; uniform vec2 uTexel;
void main(){
  vec2 hp = uTexel;
  vec3 s = texture(uSrc, vUv + vec2(-hp.x * 2.0, 0.0)).rgb + texture(uSrc, vUv + vec2(hp.x * 2.0, 0.0)).rgb;
  s += texture(uSrc, vUv + vec2(0.0, hp.y * 2.0)).rgb + texture(uSrc, vUv + vec2(0.0, -hp.y * 2.0)).rgb;
  s += (texture(uSrc, vUv + hp).rgb + texture(uSrc, vUv - hp).rgb + texture(uSrc, vUv + vec2(hp.x, -hp.y)).rgb + texture(uSrc, vUv + vec2(-hp.x, hp.y)).rgb) * 2.0;
  o = vec4(s / 12.0 + texture(uAdd, vUv).rgb, 1.0);
}`;
const FS_FINAL = COMMON + `
uniform sampler2D uScene, uUI, uBloom; uniform float uBloomI, uExpo, uCA, uGrain, uVig, uTime, uFlash, uFade, uSat;
uniform vec3 uFlashCol, uLift, uGain;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 grade(vec3 hdr){
  vec3 c = aces(hdr * uExpo);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c = c * uGain + uLift * (1.0 - c);                        // lifted, tinted shadows (filmic)
  return pow(max(c, 0.0), vec3(1.0 / 2.2));
}
vec3 comp(vec2 uv){
  vec3 bl = texture(uBloom, uv).rgb * uBloomI;
  bl *= vec3(1.06, 0.97, 0.86);                             // warm halation
  vec3 tm = grade(texture(uScene, uv).rgb + bl);
  vec4 u = texture(uUI, uv);
  return tm * (1.0 - u.a) + u.rgb + grade(bl) * 0.25 * u.a;
}
void main(){
  vec2 d = (vUv - 0.5) * uCA;
  vec3 c = uCA > 0.0002 ? vec3(comp(vUv + d).r, comp(vUv).g, comp(vUv - d).b) : comp(vUv);
  vec2 q = vUv - 0.5; q.x *= 0.5625;
  c *= mix(1.0, smoothstep(0.95, 0.15, length(q) * 1.25), uVig);
  c = mix(c, uFlashCol, uFlash);
  c *= 1.0 - uFade;
  float g = hash12(vUv * vec2(1080.0, 1920.0) + fract(uTime * 7.31) * 913.0) - 0.5;
  c += g * uGrain * (0.6 + 0.4 * (1.0 - dot(c, vec3(0.33))));
  o = vec4(c, 1.0);
}`;
const FS_COPY = COMMON + `uniform sampler2D uSrc; void main(){ o = vec4(texture(uSrc, vUv).rgb, 1.0); }`;
// A scene layer may keep linear depth in alpha for its own post pass; copy drops it (alpha = 1).

function compile(fs, vs = VS_FULL) {
  const gl = LM.gl, mk = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s) + '\n' + src.split('\n').slice(0, 6).join('\n'));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const loc = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); loc[u.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, u.name); }
  return { p, loc };
}

function texture(w, h, { float = false, src = null } = {}) {
  const gl = LM.gl, t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function target(w, h, float = true) {
  const gl = LM.gl, tex = texture(w, h, { float }), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incomplete');
  return { fb, tex, w, h };
}
// multisampled HDR colour + depth, resolved into a plain target
function msTarget(w, h, samples) {
  const gl = LM.gl, fb = gl.createFramebuffer();
  const col = gl.createRenderbuffer(), dep = gl.createRenderbuffer();
  const s = Math.min(samples, gl.getParameter(gl.MAX_SAMPLES));
  gl.bindRenderbuffer(gl.RENDERBUFFER, col); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.RGBA16F, w, h);
  gl.bindRenderbuffer(gl.RENDERBUFFER, dep); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, w, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, col);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dep);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('msaa framebuffer incomplete');
  return { fb, w, h };
}

function setUniforms(P, uni) {
  const gl = LM.gl;
  for (const [name, v] of Object.entries(uni || {})) {
    const l = P.loc[name]; if (!l) continue;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v.length === 2) gl.uniform2fv(l, v);
    else if (v.length === 3) gl.uniform3fv(l, v);
    else if (v.length === 4) gl.uniform4fv(l, v);
    else if (v.length === 16) gl.uniformMatrix4fv(l, false, v);
    else if (v.vec4) gl.uniform4fv(l, v.vec4);          // {vec4: Float32Array} for vec4 arrays
    else if (v.vec2) gl.uniform2fv(l, v.vec2);
    else if (v.vec3) gl.uniform3fv(l, v.vec3);
  }
}
function bindTextures(P, texs) {
  const gl = LM.gl;
  let unit = 0;
  for (const [name, tex] of Object.entries(texs || {})) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
    if (P.loc[name]) gl.uniform1i(P.loc[name], unit);
    unit++;
  }
}
// full-screen pass; dst null = canvas, dst 'bound' = keep the current framebuffer (scene layers)
function pass(prog, dst, uni, texs) {
  const gl = LM.gl, P = typeof prog === 'string' ? LM.P[prog] : prog;
  gl.useProgram(P.p);
  if (dst !== 'bound') {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, dst ? dst.w : gl.canvas.width, dst ? dst.h : gl.canvas.height);
  }
  bindTextures(P, texs);
  setUniforms(P, uni);
  gl.bindVertexArray(LM.vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function initGL(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL2 unavailable');
  LM.gl = gl;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render targets');
  gl.getExtension('OES_texture_float_linear');
  LM.vao = gl.createVertexArray(); gl.bindVertexArray(LM.vao);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  LM.emptyVao = gl.createVertexArray();
  LM.P = { mix: compile(FS_MIX), bright: compile(FS_BRIGHT), down: compile(FS_DOWN), up: compile(FS_UP), final: compile(FS_FINAL), copy: compile(FS_COPY) };
  const w = canvas.width, h = canvas.height;
  LM.F.ms = msTarget(w, h, LM.msaa);
  LM.F.sA = target(w, h); LM.F.sB = target(w, h); LM.F.scene = target(w, h);
  LM.F.down = []; LM.F.up = [];
  let bw = Math.round(w / 2), bh = Math.round(h / 2);
  for (let i = 0; i < 6; i++) { LM.F.down.push(target(bw, bh)); LM.F.up.push(target(bw, bh)); bw = Math.max(2, Math.round(bw / 2)); bh = Math.max(2, Math.round(bh / 2)); }
  LM.F.acc = target(w, h); LM.F.tmp = target(w, h); LM.F.post = target(w, h);
  LM.T.ui = texture(w, h);
}

// ---------------------------------------------------------------- type helpers (2D layer, 1080x1920 units)

// letters fade + rise in one by one (o: size, face, weight, ls, color, align, stagger, dur, glow, out: [t0, t1])
function revealText(c, str, x, y, t, at, o = {}) {
  if (t < at) return;
  const size = o.size || 80, ls = o.ls ?? 0, st = o.stagger ?? 0.035, dur = o.dur ?? 0.55;
  c.save();
  c.font = FONT(size, o.face || 'Inter', o.weight ?? 300);
  c.letterSpacing = '0px';
  const chars = [...str], ws = chars.map((ch) => c.measureText(ch).width);
  const total = ws.reduce((a, b) => a + b, 0) + ls * (chars.length - 1);
  let px = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  const fadeOut = o.out ? 1 - prog(t, o.out[0], o.out[1], ease.inOut) : 1, base = c.globalAlpha;
  c.textBaseline = 'alphabetic';
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.glowBlur ?? 30; }
  chars.forEach((ch, i) => {
    const k = prog(t, at + i * st, at + i * st + dur, ease.out);
    if (k > 0) {
      c.globalAlpha = base * (o.alpha ?? 1) * k * fadeOut;
      c.fillStyle = o.color || INK;
      c.fillText(ch, px, y + (1 - k) * size * 0.35 + (o.out ? (1 - fadeOut) * -size * 0.15 : 0));
    }
    px += ws[i] + ls;
  });
  c.restore();
}
function measureText(c, str, o = {}) {
  c.save(); c.font = FONT(o.size || 80, o.face || 'Inter', o.weight ?? 300);
  const w = [...str].reduce((a, ch) => a + c.measureText(ch).width, 0) + (o.ls ?? 0) * ([...str].length - 1);
  c.restore(); return w;
}

// ---------------------------------------------------------------- captions (quiet, film-like)

function drawCaption(c, t) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch || SPEC.captions === false) return;
  const size = 50, keys = new Set((SPEC.keywords || []).map(normTok));
  const y = SPEC.captionY || 1590;
  c.save();
  c.font = FONT(size, 'Inter', 600);
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, ''));
  const sp = size * 0.3, ws = toks.map((q) => c.measureText(q).width);
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const k = Math.min(1, 940 / tot);
  const a = prog(t, ch.s - 0.04, ch.s + 0.16) * (1 - prog(t, ch.e - 0.12, ch.e));
  c.translate(W / 2, y + (1 - prog(t, ch.s - 0.04, ch.s + 0.2, ease.out)) * 10); c.scale(k, k);
  c.textBaseline = 'middle';
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, hot = keys.has(normTok(w.w));
    c.globalAlpha = a * (on ? 1 : 0.38);
    c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 18;
    c.fillStyle = hot && on ? GOLD : INK;
    c.fillText(q, x, 0);
    x += ws[i] + sp;
  });
  c.restore();
}

// ---------------------------------------------------------------- frame

function fxReset() {
  LM.fx = { ca: 0.0016, flash: 0, flashCol: [1, 0.93, 0.82], bloom: 1, expo: 1, uiGlow: 0.35, thr: 0.9, vig: 0.6, grain: 0.05,
    fade: 0, sat: 1.0, lift: [0.012, 0.014, 0.022], gain: [1, 1, 1] };
}

// scenes on screen at t, with blend weights (a new scene fades in over its `xf` seconds centred on its cue)
function activeScenes(t) {
  const out = [];
  LM.scenes.forEach((sc, i) => {
    const nx = LM.scenes[i + 1], xf = sc.xf ?? 1.0, nxf = nx ? nx.xf ?? 1.0 : 0;
    const t0 = i === 0 ? -1 : sc.T.at - xf / 2, t1 = nx ? nx.T.at + nxf / 2 : 1e9;
    if (t < t0 || t >= t1) return;
    const kin = i === 0 ? 1 : ease.inOut(clamp((t - t0) / xf));
    const kout = nx ? 1 - ease.inOut(clamp((t - (nx.T.at - nxf / 2)) / nxf)) : 1;
    out.push({ sc, w: Math.min(kin, kout), kin });
  });
  return out;
}

function drawScene(sc, t, dst) {
  const gl = LM.gl, def = LMKIT.scenes[sc.type];
  gl.bindFramebuffer(gl.FRAMEBUFFER, LM.F.ms.fb); gl.viewport(0, 0, LM.F.ms.w, LM.F.ms.h);
  gl.clearColor(0, 0, 0, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (def.gl) def.gl(sc, t, t - sc.T.at);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, LM.F.ms.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dst.fb);
  gl.blitFramebuffer(0, 0, LM.F.ms.w, LM.F.ms.h, 0, 0, dst.w, dst.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true);
  if (def.post) {  // scene post-process (e.g. depth of field): reads dst, writes LM.F.post, copied back into dst
    def.post(sc, t, dst.tex, LM.F.post);
    pass('copy', dst, {}, { uSrc: LM.F.post.tex });
  }
}

function renderOnce(t, dst) {
  fxReset();
  const act = activeScenes(t);
  for (const { sc } of act) { const d = LMKIT.scenes[sc.type]; if (d.fx) d.fx(LM.fx, sc, t, t - sc.T.at); }
  if (LMKIT.fx) LMKIT.fx(LM.fx, t);
  let sceneTex;
  if (act.length === 1) { drawScene(act[0].sc, t, LM.F.sA); sceneTex = LM.F.sA.tex; }
  else {
    drawScene(act[0].sc, t, LM.F.sA); drawScene(act[1].sc, t, LM.F.sB);
    pass('mix', LM.F.scene, { uK: act[1].kin, uMode: act[1].sc.xmode === 'light' ? 1 : 0, uTime: t }, { uA: LM.F.sA.tex, uB: LM.F.sB.tex });
    sceneTex = LM.F.scene.tex;
  }
  // 2D type layer
  const c = LM.u, cv = LM.ui;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(RS, 0, 0, RS, 0, 0);
  for (const { sc, w } of act) {
    const def = LMKIT.scenes[sc.type];
    if (!def.draw) continue;
    c.save(); c.globalAlpha = w; def.draw(c, sc, t, t - sc.T.at); c.restore();
  }
  drawCaption(c, t);
  const gl = LM.gl, f = LM.fx;
  gl.bindTexture(gl.TEXTURE_2D, LM.T.ui);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const D = LM.F.down, U = LM.F.up;
  pass('bright', D[0], { uThr: f.thr, uUiGlow: f.uiGlow }, { uScene: sceneTex, uUI: LM.T.ui });
  for (let i = 1; i < D.length; i++) pass('down', D[i], { uTexel: [1 / D[i - 1].w, 1 / D[i - 1].h] }, { uSrc: D[i - 1].tex });
  let src = D[D.length - 1];
  for (let i = D.length - 2; i >= 0; i--) { pass('up', U[i], { uTexel: [1 / src.w, 1 / src.h] }, { uSrc: src.tex, uAdd: D[i].tex }); src = U[i]; }
  pass('final', dst, {
    uBloomI: 0.32 * f.bloom, uExpo: f.expo, uCA: f.ca, uGrain: f.grain, uVig: f.vig, uTime: t, uFlash: f.flash, uFlashCol: f.flashCol,
    uFade: f.fade, uSat: f.sat, uLift: f.lift, uGain: f.gain,
  }, { uScene: sceneTex, uUI: LM.T.ui, uBloom: U[0].tex });
}

function renderFrame(t) {
  const mb = SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 4;
  const gl = LM.gl;
  if (n <= 1) { renderOnce(t, null); return; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, LM.F.acc.fb); gl.viewport(0, 0, LM.F.acc.w, LM.F.acc.h);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const shutter = (mb.shutter ?? 0.5) / FPS;
  for (let k = 0; k < n; k++) {
    renderOnce(Math.max(0, t + ((k + 0.5) / n - 0.5) * shutter), LM.F.tmp);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.blendColor(0, 0, 0, 1 / n);
    pass('copy', LM.F.acc, {}, { uSrc: LM.F.tmp.tex });
    gl.disable(gl.BLEND);
  }
  pass('copy', null, {}, { uSrc: LM.F.acc.tex });
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  LM.scenes = sceneList(spec.scenes);
  for (const sc of LM.scenes) {
    const def = LMKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown lumen scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, sc.xf ?? 1.0);
  }
  SCN.chunks = captionChunks(4, 26);
  SCN.start = LM.scenes[1]?.T.at ?? 0;
  if (LMKIT.sfx) LMKIT.sfx(sfx);
  sfx('endhit', END_HIT);
}

window.reviewTimes = () => LM.scenes.flatMap((s) => (LMKIT.scenes[s.type].review ? LMKIT.scenes[s.type].review(s) : [s.T.at + 0.8]));

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  RS = RENDER_W / W;
  LM.ui = document.createElement('canvas'); LM.ui.width = canvas.width; LM.ui.height = canvas.height;
  LM.u = LM.ui.getContext('2d');
  initGL(canvas);
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/lm-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  const faces = ["300 40px 'Inter'", "600 40px 'Inter'", "800 40px 'Inter'", "40px 'DM Serif Display'", "900 40px 'Playfair Display'"];
  await Promise.all(faces.map((f) => document.fonts.load(f, 'AaBb09')));
  if (LMKIT.init) LMKIT.init(LM.gl);
  initShort(spec, words);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}

function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = 'REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}

boot().then(() => { if (!params.has('render')) startLive(); })
  .catch((e) => { document.body.dataset.error = e.message; console.error(e); });
