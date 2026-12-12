// "Mograph" style: premium motion-graphics explainer (vertical Shorts) on a WebGL2 pipeline.
//   1. scene pass (GPU, HDR): a ray-traced globe (Natural Earth land/borders baked to textures, a hi-res detail
//      patch, glowing country highlights, pulse rings, graticule, atmosphere) over a living backdrop
//   2. a Canvas 2D motion-graphics layer (kinetic type, counters, charts, icons, routes pinned to the globe)
//   3. lens: HDR bloom (dual-Kawase chain fed by the scene + glowing UI), radial zoom blur, chromatic aberration,
//      ACES tone mapping, vignette, grain, flashes; optional multi-sample motion blur (short.json motionBlur)
// Everything is a pure function of time, so any frame renders in isolation (parallel export).
// A topic is a kit (js/mg-<kit>.js, chosen by short.json "kit"): MGKIT = { scenes: {type: {draw, cam?, sfx?, review?}}, hud?, highlights, detail, build? }.
'use strict';

const MG = { gl: null, ui: null, u: null, P: {}, T: {}, F: {}, scenes: [], cam: null, kit: null, fx: null, keys: [] };
const MGKIT = { scenes: {} };
const C = {  // palette (sRGB, UI layer)
  ink: '#f5f7ff', dim: '#8d9bbd', faint: 'rgba(160,185,230,0.35)', orange: '#ff6a1f', amber: '#ffb31f', red: '#ff2e4d',
  cyan: '#33e0ff', blue: '#2f7bff', green: '#2bff9a', bg: '#03060f', panel: 'rgba(8,14,32,0.72)',
};
const D2R = Math.PI / 180;
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
let RS = RENDER_W / W;

// ---------------------------------------------------------------- GL plumbing

const VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const COMMON = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return v; }
`;

const FS_SCENE = COMMON + `
uniform vec2 uDes; uniform float uTime;
uniform vec3 uBgA, uBgB, uTint; uniform vec2 uBgOff; uniform float uBgGrid;
uniform mat3 uMinv; uniform float uDist, uFocal, uGlobeA, uGlobeDim; uniform vec2 uCenter;
uniform sampler2D uLand, uHi, uDet; uniform vec4 uDetBox; uniform float uDetOn;
uniform vec4 uHiW; uniform vec3 uHiC0, uHiC1, uHiC2, uHiC3;
uniform vec4 uPulse; uniform vec3 uPulseCol; uniform float uPulseA, uPulseW;
uniform float uGrid;
void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uDes;
  // ---- backdrop: deep gradient, drifting nebula, parallax dot grid, dust
  vec2 q = (px - uDes * 0.5) / uDes.y;
  vec3 col = mix(uBgA, uBgB, smoothstep(0.0, 0.85, length(q * vec2(1.15, 0.85))));
  float n = fbm(q * 2.4 + vec2(uTime * 0.025, -uTime * 0.018) + uBgOff * 0.0004);
  float n2 = fbm(q * 5.0 - vec2(uTime * 0.04, uTime * 0.01));
  col += uTint * (0.10 * n * n + 0.035 * n2) ;
  vec2 g = (px + uBgOff) / 54.0; vec2 f = fract(g) - 0.5;
  float dotm = smoothstep(0.075, 0.035, length(f)) * (0.55 + 0.45 * vnoise(floor(g) * 0.37 + uTime * 0.3));
  col += vec3(0.04, 0.08, 0.15) * dotm * uBgGrid;
  vec2 sg = floor(px / 3.0 + uBgOff * 0.1); float st = hash12(sg);
  col += vec3(0.6, 0.75, 1.0) * step(0.9985, st) * (0.4 + 0.6 * sin(uTime * 3.0 + st * 80.0));

  // ---- globe: analytic ray / unit-sphere hit (no branches, so screen derivatives stay valid at the limb)
  vec3 ro = vec3(0.0, 0.0, uDist);
  vec3 rd = normalize(vec3((px.x - uCenter.x) / uFocal, -(px.y - uCenter.y) / uFocal, -1.0));
  float b = dot(ro, rd), h = b * b - (uDist * uDist - 1.0);
  float closest = length(ro - rd * b);
  float aa = 1.6 * (uDist - 1.0 + 0.02) / uFocal;
  float hit = smoothstep(1.0 + aa, 1.0 - aa, closest) * step(0.0, -b);
  float t = -b - sqrt(max(h, 0.0));
  vec3 P = normalize(ro + rd * t);
  vec3 lp = uMinv * P;
  float lon = atan(lp.x, lp.z), lat = asin(clamp(lp.y, -1.0, 1.0));
  vec2 uv = vec2(lon / 6.2831853 + 0.5, 0.5 - lat / 3.14159265);
  vec2 uvB = vec2(fract(uv.x + 0.5), uv.y);
  vec2 dxA = dFdx(uv), dyA = dFdy(uv), dxB = dFdx(uvB), dyB = dFdy(uvB);
  bool useB = abs(dxA.x) + abs(dyA.x) > abs(dxB.x) + abs(dyB.x);
  vec2 dx = useB ? dxB : dxA, dy = useB ? dyB : dyA;
  vec4 land = textureGrad(uLand, uv, dx, dy);
  vec4 hi = textureGrad(uHi, uv, dx, dy);
  float lonD = degrees(lon), latD = degrees(lat);
  vec2 duv = vec2((lonD - uDetBox.x) / (uDetBox.z - uDetBox.x), (uDetBox.w - latD) / (uDetBox.w - uDetBox.y));
  vec4 dl = textureGrad(uDet, duv, dFdx(duv), dFdy(duv));
  vec2 de = smoothstep(vec2(0.0), vec2(0.06), duv) * smoothstep(vec2(1.0), vec2(0.94), duv);
  float dm = de.x * de.y * uDetOn;
  land.rg = mix(land.rg, dl.rg, dm); hi.x = mix(hi.x, dl.b, dm);

  vec3 L = normalize(vec3(-0.55, 0.55, 0.65)), V = -rd, N = P;
  float ndl = max(dot(N, L), 0.0);
  float lit = 0.32 + 0.9 * ndl;
  vec3 ocean = vec3(0.006, 0.020, 0.055) * (0.55 + 0.9 * ndl) + vec3(0.0, 0.03, 0.07) * fbm(uv * vec2(90.0, 45.0)) * 0.6;
  vec3 landC = vec3(0.060, 0.082, 0.125) * lit * (0.85 + 0.3 * fbm(uv * vec2(400.0, 200.0)));
  vec3 s = mix(ocean, landC, land.r);
  vec3 Hh = normalize(L + V);
  s += vec3(0.35, 0.55, 0.9) * pow(max(dot(N, Hh), 0.0), 70.0) * (1.0 - land.r) * 0.8;
  // graticule every 10 degrees
  vec2 gd = vec2(lonD, latD) / 10.0;
  vec2 fw = vec2(min(fwidth(gd.x), fwidth(fract(gd.x / 36.0 + 0.5) * 36.0)), fwidth(gd.y));
  vec2 gl = abs(fract(gd - 0.5) - 0.5) / max(fw, 1e-4);
  float grid = (1.0 - min(min(gl.x, gl.y), 1.0)) * smoothstep(1.2, 0.2, max(fw.x, fw.y));
  s += vec3(0.10, 0.32, 0.65) * grid * 0.22 * uGrid;
  // coast + borders glow
  s += vec3(0.22, 0.62, 1.0) * land.g * 0.6;
  // highlighted countries: emissive fill, animated scan stripes, hot border
  vec4 hw = hi * uHiW;
  vec3 hc = uHiC0 * hw.x + uHiC1 * hw.y + uHiC2 * hw.z + uHiC3 * hw.w;
  float hs = clamp(hw.x + hw.y + hw.z + hw.w, 0.0, 1.0);
  float stripe = smoothstep(0.82, 1.0, fract((lonD + latD) * 1.4 - uTime * 0.9));
  s = mix(s, hc / max(hs, 1e-3) * (0.10 + 0.16 * lit), hs * 0.5);
  s += hc * (0.10 * stripe + 2.4 * land.g);
  // pulse ring on the surface
  float ang = acos(clamp(dot(lp, uPulse.xyz), -1.0, 1.0));
  float ring = exp(-pow((ang - uPulse.w) / uPulseW, 2.0)) * (1.0 - smoothstep(0.0, 1.0, uPulse.w / (uPulseW * 14.0)) * 0.6);
  float core = exp(-pow(ang / (uPulseW * 1.4), 2.0));
  s += uPulseCol * (ring * 1.8 + core * 3.5) * uPulseA;
  // inner rim light
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  s += vec3(0.12, 0.42, 1.0) * fres * 0.85;
  s *= uGlobeDim;
  // atmosphere halo beyond the limb
  float halo = exp(-max(closest - 1.0, 0.0) * 9.0 / max(uDist * 0.12, 0.25)) * (1.0 - hit) * step(0.0, -b);
  col = mix(col, s, hit * uGlobeA) + vec3(0.12, 0.45, 1.0) * halo * 0.55 * uGlobeA * uGlobeDim;
  o = vec4(col, 1.0);
}`;

const FS_BRIGHT = COMMON + `
uniform sampler2D uScene, uUI; uniform float uThr, uUiGlow;
void main(){
  vec3 s = texture(uScene, vUv).rgb; vec4 u = texture(uUI, vUv);
  vec3 c = s + pow(max(u.rgb, 0.0), vec3(2.2)) * uUiGlow;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(uThr, uThr + 0.5, l), 1.0);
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
uniform sampler2D uSrc, uAdd; uniform vec2 uTexel; uniform float uMix;
void main(){
  vec2 hp = uTexel;
  vec3 s = texture(uSrc, vUv + vec2(-hp.x * 2.0, 0.0)).rgb + texture(uSrc, vUv + vec2(hp.x * 2.0, 0.0)).rgb;
  s += texture(uSrc, vUv + vec2(0.0, hp.y * 2.0)).rgb + texture(uSrc, vUv + vec2(0.0, -hp.y * 2.0)).rgb;
  s += (texture(uSrc, vUv + hp).rgb + texture(uSrc, vUv - hp).rgb + texture(uSrc, vUv + vec2(hp.x, -hp.y)).rgb + texture(uSrc, vUv + vec2(-hp.x, hp.y)).rgb) * 2.0;
  o = vec4(s / 12.0 + texture(uAdd, vUv).rgb * uMix, 1.0);
}`;

const FS_FINAL = COMMON + `
uniform sampler2D uScene, uUI, uBloom; uniform float uBloomI, uExpo, uCA, uZoom, uGrain, uVig, uTime, uFlash;
uniform vec2 uZoomC; uniform vec3 uFlashCol;
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 comp(vec2 uv){
  vec3 bl = texture(uBloom, uv).rgb * uBloomI;
  vec3 tm = pow(aces((texture(uScene, uv).rgb + bl) * uExpo), vec3(1.0 / 2.2));
  vec4 u = texture(uUI, uv);
  return tm * (1.0 - u.a) + u.rgb + pow(aces(bl * uExpo), vec3(1.0 / 2.2)) * 0.22 * u.a;
}
vec3 ca(vec2 uv){
  vec2 d = (uv - 0.5) * uCA;
  return vec3(comp(uv + d).r, comp(uv).g, comp(uv - d).b);
}
void main(){
  vec3 c;
  if (uZoom > 0.0005) {
    vec3 acc = vec3(0.0); float wsum = 0.0;
    for (int i = 0; i < 18; i++){
      float k = float(i) / 17.0, w = 1.0 - k * 0.6;
      acc += ca(uZoomC + (vUv - uZoomC) * (1.0 - uZoom * k)) * w; wsum += w;
    }
    c = acc / wsum;
  } else c = uCA > 0.0002 ? ca(vUv) : comp(vUv);
  vec2 q = vUv - 0.5; q.x *= 0.5625;
  c *= mix(1.0, smoothstep(0.95, 0.18, length(q) * 1.25), uVig);
  c = mix(c, uFlashCol, uFlash);
  float g = hash12(vUv * vec2(1080.0, 1920.0) + fract(uTime * 7.31) * 913.0) - 0.5;
  c += g * uGrain;
  o = vec4(c, 1.0);
}`;

function compile(fs) {
  const gl = MG.gl, mk = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
  gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const loc = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); loc[u.name] = gl.getUniformLocation(p, u.name); }
  return { p, loc };
}

function texture(w, h, { float = false, mip = false, nearest = false, src = null } = {}) {
  const gl = MG.gl, t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  else gl.texImage2D(gl.TEXTURE_2D, 0, float ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, float ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mip) { const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  return t;
}

function target(w, h, float = true) {
  const gl = MG.gl, tex = texture(w, h, { float }), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incomplete (float targets unsupported?)');
  return { fb, tex, w, h };
}

function pass(prog, dst, uni, texs) {
  const gl = MG.gl, P = MG.P[prog];
  gl.useProgram(P.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
  gl.viewport(0, 0, dst ? dst.w : gl.canvas.width, dst ? dst.h : gl.canvas.height);
  let unit = 0;
  for (const [name, tex] of Object.entries(texs || {})) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
    if (P.loc[name]) gl.uniform1i(P.loc[name], unit);
    unit++;
  }
  for (const [name, v] of Object.entries(uni || {})) {
    const l = P.loc[name]; if (!l) continue;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v.length === 2) gl.uniform2fv(l, v);
    else if (v.length === 3) gl.uniform3fv(l, v);
    else if (v.length === 4) gl.uniform4fv(l, v);
    else if (v.length === 9) gl.uniformMatrix3fv(l, false, v);
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function initGL(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL2 unavailable');
  MG.gl = gl;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render targets');
  gl.getExtension('OES_texture_float_linear');
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  MG.P = { scene: compile(FS_SCENE), bright: compile(FS_BRIGHT), down: compile(FS_DOWN), up: compile(FS_UP), final: compile(FS_FINAL) };
  const w = canvas.width, h = canvas.height;
  MG.F.scene = target(w, h);
  MG.F.down = []; MG.F.up = [];
  let bw = Math.round(w / 2), bh = Math.round(h / 2);
  for (let i = 0; i < 6; i++) { MG.F.down.push(target(bw, bh)); MG.F.up.push(target(bw, bh)); bw = Math.max(2, Math.round(bw / 2)); bh = Math.max(2, Math.round(bh / 2)); }
  MG.F.acc = target(w, h);
  MG.T.ui = texture(w, h);
  MG.T.black = texture(1, 1);
}

// ---------------------------------------------------------------- geography -> textures

function decodeTopo(topo) {
  const [sx, sy] = topo.transform.scale, [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => { let x = 0, y = 0; return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = (idx) => {
    const out = [];
    idx.forEach((i, k) => { const a = i >= 0 ? arcs[i] : arcs[~i].slice().reverse(); out.push(...(k ? a.slice(1) : a)); });
    return out;
  };
  return topo.objects.countries.geometries.map((g) => ({
    name: g.properties?.name,
    polys: g.type === 'Polygon' ? [g.arcs.map(ring)] : g.type === 'MultiPolygon' ? g.arcs.map((p) => p.map(ring)) : [],
  }));
}

// draw countries into an equirectangular canvas covering box [lon0, lat0, lon1, lat1]
function geoPath(countries, filter, w, h, box) {
  const [lo0, la0, lo1, la1] = box, path = new Path2D();
  for (const c of countries) {
    if (filter && !filter(c.name)) continue;
    for (const poly of c.polys) for (const ring of poly) {
      let prev = null;
      ring.forEach(([lon, lat], i) => {
        if (prev !== null && Math.abs(lon - prev) > 180) lon += lon < prev ? 360 : -360;  // keep rings continuous
        prev = lon;
        const x = ((lon - lo0) / (lo1 - lo0)) * w, y = ((la1 - lat) / (la1 - la0)) * h;
        if (i) path.lineTo(x, y); else path.moveTo(x, y);
      });
      path.closePath();
    }
  }
  return path;
}

function bakeLand(countries, w, h, box, lineW, hiNames) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const all = geoPath(countries, null, w, h, box);
  g.fillStyle = 'rgb(255,0,0)'; g.fill(all);
  g.globalCompositeOperation = 'lighter';
  g.strokeStyle = 'rgb(0,255,0)'; g.lineWidth = lineW; g.lineJoin = 'round'; g.stroke(all);
  if (hiNames) { g.fillStyle = 'rgb(0,0,255)'; g.fill(geoPath(countries, (n) => hiNames.includes(n), w, h, box)); }
  return cv;
}

function bakeHighlights(countries, w, h, sets) {  // up to 4 country sets -> RGBA channels
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  const img = g.createImageData(w, h);
  sets.slice(0, 4).forEach((names, ch) => {
    const c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
    const g2 = c2.getContext('2d'); g2.fillStyle = '#fff';
    g2.fill(geoPath(countries, (n) => names.includes(n), w, h, [-180, -90, 180, 90]));
    const d = g2.getImageData(0, 0, w, h).data;
    for (let p = 0; p < d.length; p += 4) img.data[p + ch] = d[p];
  });
  for (let p = 3; p < img.data.length; p += 4) if (sets.length < 4) img.data[p] = 0;
  g.putImageData(img, 0, 0);
  return img;
}

async function loadGeo(kit) {
  const gl = MG.gl;
  const get = async (f) => decodeTopo(await (await fetch(f)).json());
  const c50 = await get('assets/geo/countries-50m.json');
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  MG.T.land = texture(0, 0, { src: bakeLand(c50, 8192, 4096, [-180, -90, 180, 90], 2.2), mip: true });
  const hiImg = bakeHighlights(c50, 4096, 2048, (kit.highlights || []).map((hh) => hh.names));
  MG.T.hi = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, MG.T.hi);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 4096, 2048, 0, gl.RGBA, gl.UNSIGNED_BYTE, hiImg.data);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (kit.detail) {  // hi-res patch from 1:10m data, e.g. a strait close-up
    const c10 = await get('assets/geo/countries-10m.json');
    const [lo0, la0, lo1, la1] = kit.detail.box, px = kit.detail.ppd || 200;
    MG.T.det = texture(0, 0, { src: bakeLand(c10, Math.round((lo1 - lo0) * px), Math.round((la1 - la0) * px), kit.detail.box, 3, kit.detail.hi || []), mip: true });
  } else MG.T.det = MG.T.black;
  MG.countries = c50;
}

// ---------------------------------------------------------------- globe camera

// globe state: lon/lat facing the camera, dist (sphere radii from centre), screen centre cx/cy, roll, alpha, dim
const CAM0 = { lon: 0, lat: 20, dist: 8, cx: 540, cy: 900, roll: 0, alpha: 1, dim: 1, fov: 32 };
const FOCAL = (fov) => (H / 2) / Math.tan((fov * D2R) / 2);
const cubic = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

// keys: [{at, dur, ease?, ...fields}] sorted by at; each key moves from wherever the camera is to its fields
function camAt(t) {
  const c = { ...CAM0, ...(MG.kit.cam0 || {}) };
  for (const k of MG.keys) {
    if (t <= k.at) break;
    const p = (k.ease || cubic)(clamp((t - k.at) / k.dur));
    for (const f of Object.keys(k)) {
      if (f === 'at' || f === 'dur' || f === 'ease' || !(f in c)) continue;
      if (f === 'lon') { let d = ((k.lon - c.lon + 540) % 360) - 180; c.lon += d * p; }
      else if (f === 'dist') c.dist = 1 + Math.exp(lerp(Math.log(c.dist - 1), Math.log(k.dist - 1), p));  // zoom in log space
      else c[f] = lerp(c[f], k[f], p);
    }
  }
  if (MG.kit.camMod) MG.kit.camMod(c, t);
  return c;
}

function camMatrices(c) {
  const lo = c.lon * D2R, la = c.lat * D2R, ro = c.roll * D2R;
  const ry = [Math.cos(-lo), 0, Math.sin(-lo), 0, 1, 0, -Math.sin(-lo), 0, Math.cos(-lo)];  // row-major
  const rx = [1, 0, 0, 0, Math.cos(la), -Math.sin(la), 0, Math.sin(la), Math.cos(la)];
  const rz = [Math.cos(ro), -Math.sin(ro), 0, Math.sin(ro), Math.cos(ro), 0, 0, 0, 1];
  const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
  const M = mul(rz, mul(rx, ry));  // view = M * local
  c.M = M;
  c.focal = FOCAL(c.fov);
  // GLSL wants column-major Minv = transpose(M); a row-major M read as column-major is exactly that
  c.Minv = M;
  return c;
}

// lon/lat -> screen point {x, y, vis (0-1 facing), z}
function gproj(lon, lat, c = MG.cam, alt = 0) {
  const lo = lon * D2R, la = lat * D2R, r = 1 + alt;
  const p = [r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)], M = c.M;
  const q = [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]];
  const dz = c.dist - q[2];
  return { x: c.cx + (c.focal * q[0]) / dz, y: c.cy - (c.focal * q[1]) / dz, vis: clamp((q[2] - 1 / c.dist) * 12 + 0.5), z: q[2] };
}
const gpx = (km, c = MG.cam) => (c.focal * (km / 6371)) / (c.dist - 1);  // rough px size of a surface distance near the centre

function localDir(lon, lat) { const lo = lon * D2R, la = lat * D2R; return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)]; }

// ---------------------------------------------------------------- 2D motion-graphics toolkit

const FONT = (size, face = 'Inter', weight = 800) => `${weight} ${size}px '${face}'`;
function tx(c, str, x, y, o = {}) {
  c.save();
  c.font = FONT(o.size || 60, o.face || 'Inter', o.weight ?? 800);
  c.letterSpacing = (o.ls ?? 0) + 'px';
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  c.globalAlpha *= o.alpha ?? 1;
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.glowR || 24; }
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.strokeW || 10; c.strokeStyle = o.stroke; c.strokeText(str, x, y); }
  if (o.outline) { c.lineWidth = o.outlineW || 3; c.strokeStyle = o.outline; c.strokeText(str, x, y); }
  if (o.color !== null) { c.fillStyle = o.color || C.ink; c.fillText(str, x, y); }
  c.restore();
}
function measure(c, str, o = {}) { c.save(); c.font = FONT(o.size || 60, o.face || 'Inter', o.weight ?? 800); c.letterSpacing = (o.ls ?? 0) + 'px'; const w = c.measureText(str).width; c.restore(); return w; }

// per-letter masked rise: letters slide up out of a clip band with a stagger (the classic mograph title reveal)
function riseText(c, str, x, y, t, at, o = {}) {
  if (t < at) return;
  const size = o.size || 100, ls = o.ls ?? 0, stag = o.stagger ?? 0.025, dur = o.dur ?? 0.45;
  c.save();
  c.font = FONT(size, o.face || 'Archivo Black', o.weight ?? 400); c.letterSpacing = ls + 'px';
  let total = c.measureText(str).width;
  if (o.maxW && total > o.maxW) {  // shrink to fit the frame
    const k = o.maxW / total; c.font = FONT(size * k, o.face || 'Archivo Black', o.weight ?? 400); total = c.measureText(str).width;
    c.restore(); return riseText(c, str, x, y, t, at, { ...o, size: size * k, maxW: null });
  }
  let x0 = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  const out = o.out != null ? prog(t, o.out, o.out + 0.35, ease.in) : 0;
  c.beginPath(); c.rect(x0 - size, y - size * 0.62 - 4, total + size * 2, size * 1.24 + 8); c.clip();
  c.textBaseline = 'middle'; c.textAlign = 'left';
  let cx = x0;
  [...str].forEach((ch, i) => {
    const w = c.measureText(ch).width;
    const p = prog(t, at + i * stag, at + i * stag + dur, ease.outQuint);
    const dy = (1 - p) * size * 1.15 - out * size * 1.2;
    c.save(); c.translate(cx, y + dy);
    if (o.skew) c.transform(1, 0, -o.skew * (1 - p), 1, 0, 0);
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.glowR || 30; }
    if (o.outline && !o.fill) { c.lineWidth = o.outlineW || 4; c.strokeStyle = o.outline; c.strokeText(ch, 0, 0); }
    else { c.fillStyle = o.color || C.ink; c.fillText(ch, 0, 0); }
    c.restore();
    cx += w;
  });
  c.restore();
}

// slot-machine number: digits spin with vertical blur, then lock left to right
function slotText(c, str, x, y, t, at, o = {}) {
  if (t < at) return;
  const size = o.size || 120, lockAt = o.lock ?? at + 0.5, per = o.per ?? 0.06;
  c.save();
  c.font = FONT(size, o.face || 'Archivo Black', o.weight ?? 400); c.letterSpacing = (o.ls ?? 0) + 'px';
  c.textBaseline = 'middle'; c.textAlign = 'center';
  const chars = [...str], ws = chars.map((ch) => c.measureText(/[0-9]/.test(ch) ? '0' : ch).width);
  const total = ws.reduce((a, b) => a + b, 0);
  let cx = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  const intro = prog(t, at, at + 0.3, ease.outQuint);
  let di = 0;
  chars.forEach((ch, i) => {
    const w = ws[i];
    c.save(); c.translate(cx + w / 2, y);
    c.beginPath(); c.rect(-w, -size * 0.62, w * 2, size * 1.24); c.clip();
    c.globalAlpha *= intro;
    if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.glowR || 30; }
    c.fillStyle = o.color || C.ink;
    if (/[0-9]/.test(ch)) {
      const lk = lockAt + di * per; di++;
      if (t >= lk + 0.18) c.fillText(ch, 0, 0);
      else {
        const settle = prog(t, lk, lk + 0.18, ease.back);
        const spin = t < lk ? (t * 26 + i * 3.7) % 10 : 0;
        if (t < lk) {
          const d = Math.floor(spin), fr = spin - d;
          c.globalAlpha *= 0.85;
          c.fillText(String(d), 0, (fr - 0.5) * size * 1.1);
          c.fillText(String((d + 1) % 10), 0, (fr - 1.5) * size * 1.1);
          c.globalAlpha *= 0.35; c.fillText(String((d + 5) % 10), 0, (fr + 0.5) * size * 1.1);
        } else c.fillText(ch, 0, (1 - settle) * -size * 0.5);
      }
    } else c.fillText(ch, 0, 0);
    c.restore();
    cx += w;
  });
  c.restore();
}

// rolling counter (value eases from a to b); fmt(v) -> string
function countText(c, a, b, x, y, t, t0, t1, fmt, o = {}) {
  if (t < t0 - 0.001 && !o.early) return;
  const v = lerp(a, b, prog(t, t0, t1, o.ease || ease.outQuint));
  tx(c, fmt(v), x, y, { face: 'Archivo Black', weight: 400, ...o });
}
const commas = (v) => Math.round(v).toLocaleString('en-US');

function pill(c, str, x, y, t, at, o = {}) {
  const k = pop(t, at, 0.32);
  if (k <= 0) return;
  const size = o.size || 30;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.font = FONT(size, 'Inter', 800); c.letterSpacing = (o.ls ?? 3) + 'px';
  const w = c.measureText(str).width + size * 1.4, h = size * 1.75;
  const ox = o.align === 'left' ? w / 2 : 0;
  c.beginPath(); c.roundRect(-w / 2 + ox, -h / 2, w, h, o.r ?? h / 2);
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = 30; }
  c.fillStyle = o.bg || C.orange; c.fill(); c.shadowBlur = 0;
  if (o.line) { c.lineWidth = 3; c.strokeStyle = o.line; c.stroke(); }
  c.fillStyle = o.color || '#05070f'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(str, ox + 1, 2);
  c.restore();
}

// glowing polyline drawn on over [t0, t1]; pts in screen px. o: {color, w, glow, dash, head}
function trace(c, pts, t, t0, t1, o = {}) {
  const p = prog(t, t0, t1, o.ease || ease.inOut);
  if (p <= 0 || pts.length < 2) return null;
  const segs = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(l); tot += l; }
  let left = tot * p, end = pts[0];
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = o.color || C.cyan; c.lineWidth = o.w || 5;
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.glowR || 18; }
  if (o.dash) { c.setLineDash(o.dash); c.lineDashOffset = -(o.dashSpeed || 0) * t; }
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const f = Math.min(1, left / segs[i - 1]);
    end = { x: lerp(pts[i - 1].x, pts[i].x, f), y: lerp(pts[i - 1].y, pts[i].y, f) };
    c.lineTo(end.x, end.y); left -= segs[i - 1];
  }
  c.stroke();
  c.restore();
  return end;
}

// point along a screen polyline at fraction f (0-1), with heading
function along(pts, f) {
  const segs = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(l); tot += l; }
  let d = clamp(f) * tot;
  for (let i = 1; i < pts.length; i++) {
    if (d <= segs[i - 1] || i === pts.length - 1) {
      const k = segs[i - 1] ? Math.min(1, d / segs[i - 1]) : 0;
      return { x: lerp(pts[i - 1].x, pts[i].x, k), y: lerp(pts[i - 1].y, pts[i].y, k), a: Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x) };
    }
    d -= segs[i - 1];
  }
  return { ...pts[0], a: 0 };
}

// smooth a lon/lat path (Catmull-Rom) for routes
function spline(ll, n = 8) {
  const out = [];
  for (let i = 0; i < ll.length - 1; i++) {
    const p0 = ll[Math.max(0, i - 1)], p1 = ll[i], p2 = ll[i + 1], p3 = ll[Math.min(ll.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const s = k / n, s2 = s * s, s3 = s2 * s;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * s + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * s2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * s3)));
    }
  }
  out.push(ll[ll.length - 1]);
  return out;
}

// diagonal colour-bar wipe (chapter transitions). p: 0 -> 1 across the whole wipe (bars enter, cover, exit)
function barWipe(c, p, cols = [C.orange, C.ink, C.cyan, '#060a18'], ang = -0.32) {
  if (p <= 0 || p >= 1) return;
  c.save();
  c.translate(W / 2, H / 2); c.rotate(ang);
  const span = 2600, n = cols.length;
  cols.forEach((col, i) => {
    const a = clamp((p - i * 0.07) / 0.55), b = clamp((p - 0.4 - (n - 1 - i) * 0.05) / 0.5);
    const x0 = lerp(-span, span, ease.inOut(b) * 0.5), x1 = lerp(-span, span, 0.5 + ease.inOut(a) * 0.5);
    if (x1 <= x0) return;
    c.fillStyle = col; c.fillRect(x0 - span / 2, -span, x1 - x0, span * 2);
  });
  c.restore();
}

// corner brackets (HUD framing) around a box
function brackets(c, x, y, w, h, k, col = C.cyan, len = 34, lw = 4) {
  if (k <= 0) return;
  c.save(); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'square'; c.globalAlpha *= clamp(k * 2);
  const e = (1 - ease.outQuint(clamp(k))) * 60;
  const cs = [[x - e, y - e, 1, 1], [x + w + e, y - e, -1, 1], [x - e, y + h + e, 1, -1], [x + w + e, y + h + e, -1, -1]];
  for (const [px, py, sx, sy] of cs) { c.beginPath(); c.moveTo(px, py + sy * len); c.lineTo(px, py); c.lineTo(px + sx * len, py); c.stroke(); }
  c.restore();
}

// globe-pinned callout: dot + ring on the surface, a leader line, then a label box
function callout(c, lon, lat, t, at, label, sub, o = {}) {
  if (t < at) return;
  const p = gproj(lon, lat), dy = o.dy ?? -140, col = o.color || C.orange;
  let dx = o.dx ?? 160;
  const need = Math.max(measure(c, label, { size: o.size || 46, face: 'Archivo Black', weight: 400 }), sub ? measure(c, sub, { size: 24, weight: 600, ls: 3 }) : 0) + 70;
  if (dx > 0 && p.x + dx + need > W - 30) dx = -Math.abs(dx);  // flip to the side with room
  else if (dx < 0 && p.x + dx - need < 30) dx = Math.abs(dx);
  const k1 = prog(t, at, at + 0.3, ease.outQuint), k2 = prog(t, at + 0.15, at + 0.5, ease.outQuint);
  const out = o.out != null ? 1 - prog(t, o.out, o.out + 0.3) : 1;
  c.save(); c.globalAlpha *= p.vis * out;
  for (let i = 0; i < 2; i++) {
    const ph = ((t - at) * 0.9 + i * 0.5) % 1;
    c.beginPath(); c.arc(p.x, p.y, 10 + ph * 46, 0, TAU); c.strokeStyle = col; c.globalAlpha = p.vis * out * (1 - ph) * 0.8; c.lineWidth = 3; c.stroke();
  }
  c.globalAlpha = p.vis * out;
  c.beginPath(); c.arc(p.x, p.y, 9 * k1, 0, TAU); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 20; c.fill(); c.shadowBlur = 0;
  const ex = p.x + dx * k2, ey = p.y + dy * k2, hx = ex + Math.sign(dx) * 40 * k2;
  c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(ex, ey); c.lineTo(hx, ey); c.strokeStyle = col; c.lineWidth = 3; c.stroke();
  if (k2 > 0.6) {
    const al = dx >= 0 ? 'left' : 'right', lx = hx + Math.sign(dx) * 14;
    riseText(c, label, lx, ey - 22, t, at + 0.3, { size: o.size || 46, align: al, color: C.ink, stagger: 0.012 });
    if (sub) tx(c, sub, lx, ey + 26, { size: 24, weight: 600, align: al, color: col, ls: 3, alpha: prog(t, at + 0.45, at + 0.7) });
  }
  c.restore();
}

// ---------------------------------------------------------------- icons (drawn centred, unit ~ 100px)

const ICON = {
  carrier(c, s, col) {  // side view of a flat-top
    c.save(); c.scale(s, s); c.fillStyle = col;
    c.beginPath(); c.moveTo(-120, -6); c.lineTo(126, -6); c.lineTo(110, 18); c.lineTo(-100, 18); c.closePath(); c.fill();
    c.fillRect(-128, -12, 262, 7);
    c.beginPath(); c.moveTo(30, -12); c.lineTo(30, -44); c.lineTo(46, -44); c.lineTo(52, -60); c.lineTo(58, -60); c.lineTo(58, -12); c.fill();
    c.fillRect(42, -74, 3, 16);
    for (let i = 0; i < 4; i++) { c.save(); c.translate(-95 + i * 30, -18); c.beginPath(); c.moveTo(-8, 4); c.lineTo(10, 0); c.lineTo(-8, -4); c.lineTo(-4, 0); c.fill(); c.restore(); }
    c.restore();
  },
  plane(c, s, col) {  // top view transport jet, nose +x
    c.save(); c.scale(s, s); c.fillStyle = col;
    c.beginPath(); c.ellipse(0, 0, 60, 8, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(10, 0); c.lineTo(-14, -56); c.lineTo(-26, -56); c.lineTo(-10, 0); c.lineTo(-26, 56); c.lineTo(-14, 56); c.fill();
    c.beginPath(); c.moveTo(-44, 0); c.lineTo(-56, -22); c.lineTo(-62, -22); c.lineTo(-56, 0); c.lineTo(-62, 22); c.lineTo(-56, 22); c.fill();
    c.restore();
  },
  tanker(c, s, col) {  // top view ship, bow +x
    c.save(); c.scale(s, s); c.fillStyle = col;
    c.beginPath(); c.moveTo(-26, -7); c.lineTo(18, -7); c.quadraticCurveTo(30, 0, 18, 7); c.lineTo(-26, 7); c.closePath(); c.fill();
    c.restore();
  },
  barrel(c, s, col, fill = 1, t = 0, liquid = C.amber) {
    c.save(); c.scale(s, s);
    const w = 150, h = 200;
    c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 18);
    c.save(); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(-w, -h, w * 2, h * 2);
    const top = h / 2 - h * fill;
    const g = c.createLinearGradient(0, top, 0, h / 2); g.addColorStop(0, liquid); g.addColorStop(1, '#7a2a00');
    c.fillStyle = g; c.beginPath(); c.moveTo(-w, h);
    for (let x = -w / 2 - 4; x <= w / 2 + 4; x += 6) c.lineTo(x, top + Math.sin(x * 0.06 + t * 6) * 5 + Math.sin(x * 0.11 - t * 4) * 3);
    c.lineTo(w, h); c.closePath(); c.fill();
    c.restore();
    c.lineWidth = 7; c.strokeStyle = col; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 18); c.stroke();
    for (const y of [-h / 6, h / 6]) { c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke(); }
    c.restore();
  },
  pump(c, s, col) {
    c.save(); c.scale(s, s); c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.roundRect(-55, -80, 80, 160, 12); c.fill();
    c.fillStyle = '#05070f'; c.fillRect(-42, -64, 54, 40); c.fillStyle = col;
    c.beginPath(); c.moveTo(25, -40); c.lineTo(55, -40); c.lineTo(62, 30); c.quadraticCurveTo(64, 50, 48, 50); c.lineTo(42, 50); c.stroke();
    c.fillRect(-70, 74, 110, 14);
    c.restore();
  },
};

// ---------------------------------------------------------------- captions

function captionChunksMG(maxW = 3, maxC = 20) { return captionChunks(maxW, maxC); }
function drawCaptionMG(c, t, y = 1470) {
  const ch = SCN.chunks.find((k) => t >= k.s - 0.04 && t < k.e);
  if (!ch) return;
  const size = 74, keys = new Set((SPEC.keywords || []).map(normTok));
  c.save();
  c.font = FONT(size, 'Archivo Black', 400);
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').toUpperCase());
  const ws = toks.map((q) => c.measureText(q).width), sp = size * 0.28;
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const k = Math.min(1, 900 / tot) * lerp(0.9, 1, pop(t, ch.s - 0.04, 0.18));
  c.translate(W / 2, y); c.scale(k, k);
  c.textBaseline = 'middle'; c.textAlign = 'left';
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, now = on && t < (ch.words[i + 1]?.s ?? ch.e);
    const hot = keys.has(normTok(w.w));
    c.save();
    const b = now ? 1 + 0.08 * (1 - prog(t, w.s - 0.03, w.s + 0.14)) : 1;
    c.translate(x + ws[i] / 2, 0); c.scale(b, b); c.translate(-(x + ws[i] / 2), 0);
    c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = 'rgba(2,4,12,0.92)'; c.strokeText(q, x, 0);
    c.fillStyle = hot ? (now || on ? C.amber : C.ink) : on ? C.ink : 'rgba(245,247,255,0.55)';
    if (hot && on) { c.shadowColor = 'rgba(255,140,30,0.8)'; c.shadowBlur = 22; }
    c.fillText(q, x, 0);
    c.restore();
    x += ws[i] + sp;
  });
  c.restore();
}

// ---------------------------------------------------------------- frame

// per-frame effect state that scenes push into: MG.fx = {zoom, zoomC, ca, flash, flashCol, shake, bloom, pulse...}
function fxReset() {
  MG.fx = { zoom: 0, zoomC: [0.5, 0.5], ca: 0.0012, flash: 0, flashCol: [1, 1, 1], shake: 0, bloom: 1.0, expo: 1.0,
    hiW: [0, 0, 0, 0], pulse: null, bgA: [0.004, 0.010, 0.030], bgB: [0.0, 0.0, 0.004], tint: [0.05, 0.16, 0.42], grid: 1, bgGrid: 1, uiGlow: 0.55 };
}
const kick = (t, at, dur = 0.5) => (t < at ? 0 : Math.exp(-(t - at) / (dur * 0.35)) * (t < at + dur * 2 ? 1 : 0));

function drawUI(t) {
  const c = MG.u, cv = MG.ui;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, cv.width, cv.height);
  const sh = MG.fx.shake;
  const sx = sh ? noise1(t * 40, 3) * sh : 0, sy = sh ? noise1(t * 40, 9) * sh : 0;
  c.setTransform(RS, 0, 0, RS, sx * RS, sy * RS);
  for (const sc of MG.scenes) {
    if (t < sc.T.at - (sc.pre ?? 0) || t >= sc.T.end + (sc.post ?? 0.6)) continue;
    const def = MGKIT.scenes[sc.type];
    c.save(); def.draw(c, sc, t, t - sc.T.at); c.restore();
  }
  c.setTransform(RS, 0, 0, RS, 0, 0);
  if (MGKIT.hud) MGKIT.hud(c, t);
  if (SPEC.captions !== false) drawCaptionMG(c, t);
  if (MGKIT.over) MGKIT.over(c, t);
}

function renderOnce(t, dst) {
  fxReset();
  MG.cam = camMatrices(camAt(t));
  for (const sc of MG.scenes) { const d = MGKIT.scenes[sc.type]; if (d.fx && t >= sc.T.at - 0.6 && t < sc.T.end + 0.8) d.fx(MG.fx, sc, t, t - sc.T.at); }
  if (MGKIT.fx) MGKIT.fx(MG.fx, t);
  drawUI(t);
  const gl = MG.gl, f = MG.fx, cam = MG.cam, sh = f.shake;
  gl.bindTexture(gl.TEXTURE_2D, MG.T.ui);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, MG.ui);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const HL_DEF = [[1, 0.3, 0.06], [0.05, 0.95, 0.62], [1, 0.06, 0.16], [0.15, 0.45, 1]];
  const hl = MGKIT.highlights || [], col = (i) => hl[i]?.color || HL_DEF[i];
  const pu = f.pulse;
  const shx = sh ? noise1(t * 40, 3) * sh : 0, shy = sh ? noise1(t * 40, 9) * sh : 0;
  pass('scene', MG.F.scene, {
    uDes: [W, H], uTime: t, uBgA: f.bgA, uBgB: f.bgB, uTint: f.tint, uBgOff: [cam.lon * 6 + shx, -cam.lat * 6 + shy], uBgGrid: f.bgGrid,
    uMinv: cam.Minv, uDist: cam.dist, uFocal: cam.focal, uGlobeA: cam.alpha, uGlobeDim: cam.dim, uCenter: [cam.cx + shx, cam.cy + shy],
    uDetBox: MGKIT.detail ? MGKIT.detail.box : [0, 0, 1, 1], uDetOn: MGKIT.detail ? 1 : 0,
    uHiW: f.hiW, uHiC0: col(0), uHiC1: col(1), uHiC2: col(2), uHiC3: col(3),
    uPulse: pu ? [...localDir(pu.lon, pu.lat), pu.r] : [0, 0, 1, 0], uPulseA: pu ? pu.a : 0, uPulseW: pu ? pu.w : 0.01, uPulseCol: pu ? pu.col : [1, 0.4, 0.1],
    uGrid: f.grid,
  }, { uLand: MG.T.land, uHi: MG.T.hi, uDet: MG.T.det });
  const D = MG.F.down, U = MG.F.up;
  pass('bright', D[0], { uThr: 0.55, uUiGlow: f.uiGlow }, { uScene: MG.F.scene.tex, uUI: MG.T.ui });
  for (let i = 1; i < D.length; i++) pass('down', D[i], { uTexel: [1 / D[i - 1].w, 1 / D[i - 1].h] }, { uSrc: D[i - 1].tex });
  let src = D[D.length - 1];
  for (let i = D.length - 2; i >= 0; i--) { pass('up', U[i], { uTexel: [1 / src.w, 1 / src.h], uMix: 1.0 }, { uSrc: src.tex, uAdd: D[i].tex }); src = U[i]; }
  pass('final', dst, {
    uBloomI: 0.55 * f.bloom, uExpo: f.expo, uCA: f.ca, uZoom: f.zoom, uZoomC: f.zoomC, uGrain: 0.045, uVig: 0.55, uTime: t,
    uFlash: f.flash, uFlashCol: f.flashCol,
  }, { uScene: MG.F.scene.tex, uUI: MG.T.ui, uBloom: U[0].tex });
}

// copy program for motion-blur accumulation output
const FS_COPY = COMMON + `uniform sampler2D uSrc; void main(){ o = vec4(texture(uSrc, vUv).rgb, 1.0); }`;

function renderFrame(t) {
  const mb = SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 4;
  const gl = MG.gl;
  if (n <= 1) { renderOnce(t, null); return; }
  if (!MG.P.copy) MG.P.copy = compile(FS_COPY);
  if (!MG.F.tmp) MG.F.tmp = target(gl.canvas.width, gl.canvas.height);
  gl.bindFramebuffer(gl.FRAMEBUFFER, MG.F.acc.fb); gl.viewport(0, 0, MG.F.acc.w, MG.F.acc.h);
  gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  const shutter = (mb.shutter ?? 0.5) / FPS;
  for (let k = 0; k < n; k++) {
    renderOnce(Math.max(0, t + ((k + 0.5) / n - 0.5) * shutter), MG.F.tmp);
    gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.blendColor(0, 0, 0, 1 / n);
    pass('copy', MG.F.acc, {}, { uSrc: MG.F.tmp.tex });
    gl.disable(gl.BLEND);
  }
  pass('copy', null, {}, { uSrc: MG.F.acc.tex });
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  MG.kit = MGKIT;
  MG.scenes = sceneList(spec.scenes);
  for (const sc of MG.scenes) {
    const def = MGKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown mograph scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.cam) for (const k of def.cam(sc)) MG.keys.push(k);
    if (def.sfx) def.sfx(sc, sfx);
  }
  MG.keys.sort((a, b) => a.at - b.at);
  for (const k of MG.keys) mark(k.at, k.dur);
  SCN.chunks = captionChunksMG();
  SCN.start = MG.scenes[1]?.T.at ?? 0;
  if (MGKIT.sfx) MGKIT.sfx(sfx);
  sfx('endhit', END_HIT);
}

window.reviewTimes = () => MG.scenes.flatMap((s) => (MGKIT.scenes[s.type].review ? MGKIT.scenes[s.type].review(s) : [s.T.at + 0.8]));

async function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = RENDER_W; canvas.height = Math.round((RENDER_W * H) / W);
  RS = RENDER_W / W;
  MG.ui = document.createElement('canvas'); MG.ui.width = canvas.width; MG.ui.height = canvas.height;
  MG.u = MG.ui.getContext('2d');
  initGL(canvas);
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {  // topic kit: short.json "kit" -> js/mg-<kit>.js (default "world")
    const el = document.createElement('script'); el.src = `js/mg-${spec.kit || 'world'}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  const faces = ["40px 'Archivo Black'", "40px 'Bebas Neue'", "300 40px 'Inter'", "600 40px 'Inter'", "800 40px 'Inter'"];
  await Promise.all(faces.map((f) => document.fonts.load(f, 'AaBb09')));
  if (spec.highlights) MGKIT.highlights = spec.highlights.map((h) => (Array.isArray(h) ? { names: h } : h));  // per-episode countries
  if (spec.detail) MGKIT.detail = spec.detail;
  await loadGeo(MGKIT);
  initShort(spec, words);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}

function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ Replay'; };
  renderFrame(Number(params.get('t') || 0.9));
}

boot().then(() => { if (!params.has('render')) startLive(); })
  .catch((e) => { document.body.dataset.error = e.message; console.error(e); });
