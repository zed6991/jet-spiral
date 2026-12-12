// "Epic" style: cinematic, photoreal "what if" Shorts. Two kinds of shot share one HDR lens pipeline:
//  - plates: AI-painted stills (tools/plate.py: Qwen-Image + Depth Anything 3) displaced into real 3D by their depth maps, so a
//    moving camera gets true parallax; the plate shader adds heat shimmer, lights going out, night grading and sky cut-outs.
//  - space: a NASA-textured Earth (day, night lights, clouds, atmosphere), the Moon (with a burn-away dissolve), a
//    granulated Sun with corona, and stars.
// GPU particles (dust, embers, snow, ash, spawn) and drifting fog sheets sit inside either. Frames: HDR 4x MSAA (+ motion
// blur sub-frames) -> depth -> sky + depth of field -> cinematic transition mix (dissolve / flash / dip / whip) -> bloom +
// god rays -> filmic tone map (ACES blended with a soft clip so plates keep their grade) -> grain, vignette, halation ->
// Canvas 2D titles, chips and captions.
// A film is a kit (js/ep-<kit>.js, short.json "kit"):
//   EPKIT.build(EP)    build shared worlds once, after scenes are prepped (textures push promises onto EP.loads)
//   EPKIT.scenes[type] = { cues: [fields], prep(sc), sfx(sc, S), frame(sc, t, lt, u) -> state, ui(ctx, sc, t, st), review(sc) }
// A frame state: { world, also, cam: {pos, look, fov, roll}, focus, aperture, bg: [top, bottom], exposure, aces (0-1), sat,
//   tint, lift, bloom, bloomThr, rays: {at, k, col}, flash, flashCol, fade, shake, invert, vig, ca }. frame() is a pure function of t.
// Scenes take "trans": "dissolve" | "flash" | "dip" | "whip" | "cut" and "xf" (transition length, s) in short.json.
'use strict';

const EP = { r: null, scene: null, cam: null, stage: null, ctx: null, scenes: [], worlds: {}, loads: [], noDepth: [], tex: {} };
const EPKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const rise = (t, a, b) => smooth(inv(a, b, t));
const fall = (t, a, b) => 1 - smooth(inv(a, b, t));
const bump = (t, a, b) => Math.sin(clamp(inv(a, b, t)) * Math.PI);
const H1 = (i, s = 0) => hash(i * 17.17 + s * 3.31);

// ---------------------------------------------------------------- cameras

function camLerp(a, b, k) { return { pos: a.pos.clone().lerp(b.pos, k), look: a.look.clone().lerp(b.look, k), fov: lerp(a.fov, b.fov, k), roll: lerp(a.roll || 0, b.roll || 0, k) }; }
// keys = [[t, cam, dur?], ...]: hold the first camera, then glide to each next one starting at its time
function camPath(t, keys, dur = 0.8) {
  let c = keys[0][1];
  for (let i = 1; i < keys.length; i++) c = camLerp(c, keys[i][1], ease.inOutSine(clamp(inv(keys[i][0], keys[i][0] + (keys[i][2] ?? dur), t))));
  return c;
}
const cam = (pos, look, fov = 50, roll = 0) => ({ pos: v3(...pos), look: v3(...look), fov, roll });
// slow handheld drift (a documentary operator breathing)
function handheld(c, t, amt = 0.05, hz = 0.35) {
  const o = v3(fbm1(t * hz, 11) - 0.5, fbm1(t * hz, 12) - 0.5, 0).multiplyScalar(amt);
  return { ...c, pos: c.pos.clone().add(o), look: c.look.clone().add(o.multiplyScalar(0.4)), roll: (c.roll || 0) + (fbm1(t * hz, 13) - 0.5) * amt * 0.08 };
}
function shake(c, t, amt, hz = 19) {
  if (!amt) return c;
  const o = v3(noise1(t * hz, 1) - 0.5, noise1(t * hz, 2) - 0.5, noise1(t * hz, 3) - 0.5).multiplyScalar(amt);
  return { ...c, pos: c.pos.clone().add(o), look: c.look.clone().add(o.multiplyScalar(0.7)) };
}
function project(v) { const p = v.clone().project(EP.cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z]; }

// ---------------------------------------------------------------- assets

function loadTex(url, o = {}) {
  if (EP.tex[url]) return EP.tex[url];
  const tx = new THREE.Texture();
  EP.loads.push(new Promise((ok, fail) => {
    const im = new Image();
    im.onload = () => { tx.image = im; tx.needsUpdate = true; ok(); };
    im.onerror = () => fail(new Error(`texture ${url} failed to load`));
    im.src = url;
  }));
  tx.encoding = o.srgb === false ? THREE.LinearEncoding : THREE.sRGBEncoding;
  tx.anisotropy = 8; tx.generateMipmaps = o.mips !== false;
  tx.minFilter = o.mips === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter;
  if (o.wrap) tx.wrapS = THREE.RepeatWrapping;
  EP.tex[url] = tx;
  return tx;
}

const GLSL_NOISE = `
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
  float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float n = dot(i, vec3(1.0, 57.0, 113.0));
    vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453), b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453);
    vec4 m = mix(a, b, f.z); vec2 q = mix(m.xy, m.zw, f.y); return mix(q.x, q.y, f.x); }
  float fbm3(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn3(p); p = p * 2.02 + 3.7; a *= 0.5; } return s; }`;

// ---------------------------------------------------------------- plates (AI stills displaced by depth)

// A plate sits in camera space of a virtual camera at the group's origin looking down -z. Viewed from there it matches the
// painting exactly; move the camera a little and the depth map gives real parallax.
// o: { fov (vertical, deg), near, far (scene units for depth 0 and 1), gamma, segs, sky (distance for sky pixels) }
// returns a Group; .userData.u holds the live uniforms: exposure, sat, tint, night, lightsOff, shimmer, skyCut, time, hot, hotThr
function plate(id, o = {}) {
  const fov = (o.fov ?? 50) * Math.PI / 180, ty = Math.tan(fov / 2), tx = ty * 1088 / 1920;
  const segsX = o.segs ?? 216, segsY = Math.round(segsX * 1920 / 1088);
  const geo = new THREE.PlaneGeometry(2 * tx, 2 * ty, segsX, segsY);
  const u = {
    map: { value: loadTex(`short/plates/${id}.jpg`) }, dep: { value: loadTex(`short/plates/${id}_d.png`, { srgb: false, mips: false }) },
    skyM: { value: loadTex(`short/plates/${id}_s.png`, { srgb: false }) },
    near: { value: o.near ?? 6 }, far: { value: o.far ?? 80 }, gamma: { value: o.gamma ?? 1 }, skyD: { value: o.sky ?? (o.far ?? 80) * 1.25 },
    exposure: { value: 1 }, sat: { value: 1 }, tint: { value: new THREE.Color(1, 1, 1) }, night: { value: 0 }, lightsOff: { value: 0 },
    shimmer: { value: 0 }, skyCut: { value: 0 }, time: { value: 0 }, hot: { value: o.hot ?? 1.6 }, hotThr: { value: o.hotThr ?? 0.8 },
    burn: { value: 0 }, burnCol: { value: new THREE.Color(1, 0.45, 0.1) }, frost: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: true,
    vertexShader: `uniform sampler2D dep; uniform float near, far, gamma, skyD; varying vec2 vUv; varying float vD;
      float D(vec2 uv){ vec4 s = texture2D(dep, uv); return (s.r * 65280.0 + s.g * 255.0) / 65535.0; }
      void main(){ vUv = uv; float d = D(uv); vD = d;
        float z = mix(mix(near, far, pow(d, gamma)), skyD, smoothstep(0.97, 1.0, d));
        vec3 p = vec3(position.xy, -1.0) * z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform sampler2D map, skyM; uniform float exposure, sat, night, lightsOff, shimmer, skyCut, time, hot, hotThr, burn, frost; uniform vec3 tint, burnCol;
      varying vec2 vUv; varying float vD;
      ${GLSL_NOISE}
      void main(){
        vec2 uv = vUv;
        if (shimmer > 0.0) { float m = smoothstep(0.02, 0.4, vD) * (1.0 - smoothstep(0.85, 1.0, vD));
          uv += (vec2(vn(uv * vec2(40.0, 90.0) + vec2(0.0, -time * 3.0)), vn(uv * vec2(45.0, 80.0) + vec2(time * 2.0, -time * 2.5))) - 0.5) * shimmer * 0.006 * m; }
        vec3 c = texture2D(map, uv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        if (lightsOff > 0.0) {   // windows and street lights go dark block by block
          vec2 cell = floor(uv * vec2(70.0, 124.0)); float r = hsh(cell);
          float lit = smoothstep(0.18, 0.5, l) * smoothstep(0.02, 0.2, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)) + l * 0.3);
          float off = step(r, lightsOff * 1.05);
          c = mix(c, c * 0.05, lit * off * smoothstep(0.0, 0.08, lightsOff));
          c *= mix(1.0, 0.35, lightsOff);
        }
        float sky = texture2D(skyM, vUv).r;
        c *= exposure * tint;
        c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, sat);
        if (night > 0.0) { float g = dot(c, vec3(0.3, 0.5, 0.2)); c = mix(c, vec3(0.25, 0.42, 0.85) * g * 0.35, night); }
        if (frost > 0.0) { float n = fbm(uv * vec2(12.0, 21.0)); float g = dot(c, vec3(0.3, 0.5, 0.2));
          c = mix(c, vec3(0.75, 0.86, 1.0) * (0.35 + g * 0.9) * (0.75 + n * 0.5), frost * (1.0 - sky)); }
        if (burn > 0.0) { c = mix(c, burnCol * (0.4 + l * 1.4), burn * (1.0 - sky * 0.5)); }
        float hl = smoothstep(hotThr, 1.0, l);
        c *= 1.0 + hl * hot;                      // let suns, lava and lamps bloom
        gl_FragColor = vec4(c, 1.0 - sky * skyCut);
      }`,
  });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false;
  const g = new THREE.Group(); g.add(m); g.userData.u = u; g.userData.mesh = m;
  g.userData.at = (x, y, d) => { const z = mix3(u.near.value, u.far.value, Math.pow(d, u.gamma.value)); return v3(x * tx * z, y * ty * z, -z); };  // x, y in -1..1
  return g;
}
const mix3 = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- space

// Earth: day map, night lights on the dark side, ocean glint, a cloud shell and an atmosphere rim. o: { r }
function earth(o = {}) {
  const R = o.r ?? 10, g = new THREE.Group();
  const u = {
    day: { value: loadTex('assets/planet/earth_day.jpg', { wrap: true }) }, night: { value: loadTex('assets/planet/earth_night.jpg', { wrap: true }) },
    clouds: { value: loadTex('assets/planet/earth_clouds.jpg', { srgb: false, wrap: true }) },
    sunDir: { value: v3(1, 0.2, 0.4).normalize() }, cloudShift: { value: 0 }, lights: { value: 1 }, dark: { value: 0 },
    ocean: { value: 1 }, polar: { value: 0 }, sunI: { value: 1.7 }, cloudK: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vW; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D day, night, clouds; uniform vec3 sunDir; uniform float cloudShift, lights, dark, ocean, polar, sunI, cloudK;
      varying vec2 vUv; varying vec3 vN, vW;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
        vec3 c = texture2D(day, vUv).rgb;
        float water = smoothstep(0.02, 0.12, c.b - max(c.r, c.g) * 0.9) ;
        // optional: the oceans drain to the poles (a stopped Earth): sea only above |lat| > polar
        if (polar > 0.0) { float lat = abs(vUv.y - 0.5) * 2.0; float sea = smoothstep(polar - 0.05, polar + 0.05, lat);
          vec3 bed = mix(vec3(0.42, 0.33, 0.24), vec3(0.62, 0.52, 0.38), texture2D(clouds, vUv * 3.0).r);
          c = mix(c, mix(bed, vec3(0.02, 0.07, 0.2), sea), water); c = mix(c, vec3(0.03, 0.09, 0.25), sea * (1.0 - water) * 0.85); water = sea; }
        float cl = pow(texture2D(clouds, vUv + vec2(cloudShift, 0.0)).r, 1.6) * cloudK * 0.8;
        float ndl = dot(n, sunDir), lit = smoothstep(-0.12, 0.25, ndl);
        vec3 col = c * max(ndl, 0.0) * sunI;
        col = mix(col, vec3(1.0) * max(ndl, 0.0) * sunI * 1.05, cl * 0.85);
        vec3 h = normalize(sunDir + v); col += vec3(1.0, 0.92, 0.8) * pow(max(dot(n, h), 0.0), 60.0) * water * ocean * (1.0 - cl) * 1.4 * step(0.0, ndl);
        vec3 nl = texture2D(night, vUv).rgb; nl = pow(nl, vec3(1.6)) * vec3(1.6, 1.25, 0.8) * 3.0;
        col += nl * (1.0 - lit) * lights * (1.0 - cl * 0.7);
        col *= 1.0 - dark;
        float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
        col += vec3(0.3, 0.55, 1.0) * rim * smoothstep(-0.25, 0.4, ndl) * 1.2 * (1.0 - dark);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), mat);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.035, 96, 64), new THREE.ShaderMaterial({
    uniforms: { sunDir: u.sunDir, dark: u.dark }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 sunDir; uniform float dark; varying vec3 vN, vW;
      void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float f = pow(clamp(1.0 + dot(n, v) * 1.0, 0.0, 1.0), 5.0) ;
        float s = smoothstep(-0.3, 0.5, dot(-n, -sunDir) * -1.0);
        gl_FragColor = vec4(vec3(0.35, 0.6, 1.0) * f * 2.2 * s * (1.0 - dark), 1.0); }`,
  }));
  g.add(ball, atmo); EP.noDepth.push(atmo);
  g.userData = { u, ball, R };
  return g;
}

// the Moon: lit by sunDir; `gone` burns it away in a noise dissolve with a glowing edge
function moon(o = {}) {
  const R = o.r ?? 2.7;
  const u = { map: { value: loadTex('assets/planet/moon_2k.jpg', { wrap: true }) }, sunDir: { value: v3(1, 0.2, 0.4).normalize() }, gone: { value: 0 },
    sunI: { value: 2.8 }, earthshine: { value: 0.03 }, glowCol: { value: new THREE.Color(1.0, 0.55, 0.2) }, black: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vP = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir, glowCol; uniform float gone, sunI, earthshine, black; varying vec2 vUv; varying vec3 vN, vP;
      ${GLSL_NOISE}
      void main(){ vec3 c = texture2D(map, vUv).rgb; float ndl = max(dot(normalize(vN), sunDir), 0.0);
        vec3 col = c * (pow(ndl, 0.8) * sunI + earthshine) * (1.0 - black);
        float n = fbm3(normalize(vP) * 3.0); float e = gone * 1.25 - 0.1;
        if (n < e) discard;
        col += glowCol * smoothstep(e + 0.06, e, n) * 9.0 * step(0.001, gone);
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), mat);
  m.userData = { u, R };
  return m;
}

// the Sun: limb-darkened, boiling granulation, HDR so it blooms; a corona billboard behind it. power 0 = switched off
function sun(o = {}) {
  const R = o.r ?? 8, g = new THREE.Group();
  const u = { time: { value: 0 }, power: { value: 1 }, col: { value: new THREE.Color(1.0, 0.62, 0.25) } };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 vN, vP, vW; void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time, power; uniform vec3 col; varying vec3 vN, vP, vW;
      ${GLSL_NOISE}
      void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vW); float mu = max(dot(n, v), 0.0);
        vec3 p = normalize(vP);
        float gran = fbm3(p * 26.0 + vec3(0.0, time * 0.15, time * 0.1)); float spots = smoothstep(0.7, 0.76, fbm3(p * 6.0 + 11.0));
        float limb = 0.35 + 0.65 * pow(mu, 0.45);
        vec3 c = col * (0.75 + gran * 0.5) * limb * (1.0 - spots * 0.5);
        float e = mix(0.0, 7.0, pow(power, 1.5));
        vec3 dead = vec3(0.35, 0.05, 0.01) * smoothstep(0.0, 0.25, power) * (0.5 + gran);
        gl_FragColor = vec4(c * e + dead * (1.0 - power), 1.0); }`,
  }));
  const corona = new THREE.Mesh(new THREE.PlaneGeometry(R * 7, R * 7), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float time, power; uniform vec3 col; varying vec2 vUv; ${GLSL_NOISE}
      void main(){ vec2 d = vUv - 0.5; float r = length(d) * 7.0; float a = atan(d.y, d.x);
        float rays = 0.6 + 0.4 * fbm(vec2(a * 6.0, time * 0.2));
        float f = exp(-(r - 1.0) * 1.6) * rays * step(0.98, r);
        gl_FragColor = vec4(col * f * 2.2 * power, 1.0); }`,
  }));
  EP.noDepth.push(corona);
  g.add(corona, ball); g.userData = { u, R };
  return g;
}

// star field around the camera (follow the camera so stars stay at infinity). o: { n, r, size }
function stars(o = {}) {
  const n = o.n ?? 6000, R = o.r ?? 600, pos = new Float32Array(n * 3), sz = new Float32Array(n), tw = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const z = H1(i, 1) * 2 - 1, a = H1(i, 2) * TAU, s = Math.sqrt(1 - z * z);
    pos.set([Math.cos(a) * s * R, z * R, Math.sin(a) * s * R], i * 3);
    sz[i] = Math.pow(H1(i, 3), 6) * 5 + 0.6; tw[i] = H1(i, 4) * TAU;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); geo.setAttribute('tw', new THREE.BufferAttribute(tw, 1));
  const u = { time: { value: 0 }, k: { value: 1 }, scale: { value: (o.size ?? 1) * RENDER_W / 1080 } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float sz, tw; uniform float time, scale; varying float vB;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = sz * scale * 1.6;
        vB = (0.55 + 0.45 * sin(time * 2.0 + tw * 5.0)) * (0.4 + sz * 0.5); }`,
    fragmentShader: `uniform float k; varying float vB; void main(){ vec2 d = gl_PointCoord - 0.5; float f = exp(-dot(d, d) * 18.0); gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * f * vB * k * 1.4, 1.0); }`,
  }));
  pts.frustumCulled = false; pts.userData.u = u; EP.noDepth.push(pts);
  return pts;
}

// ---------------------------------------------------------------- particles + fog (all motion computed on the GPU from time)

// o: { n, box: [w, h, d] around the group origin, vel: [x, y, z] units/s, jitter, size, col, glow (HDR multiplier), additive,
//      shape: 'soft' | 'streak', flicker }. .userData.u: time, k (0-1 how many), wind, col
function field(o = {}) {
  const n = o.n ?? 1500, seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) seed.set([H1(i, 1), H1(i, 2), H1(i, 3), H1(i, 4)], i * 4);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const b = o.box ?? [40, 30, 40], vel = o.vel ?? [0, -1, 0];
  const u = { time: { value: 0 }, k: { value: 1 }, box: { value: v3(...b) }, vel: { value: v3(...vel) }, jit: { value: o.jitter ?? 0.6 },
    size: { value: (o.size ?? 0.15) * RENDER_W }, col: { value: new THREE.Color(o.col ?? 0xffffff) }, glow: { value: o.glow ?? 1 },
    streak: { value: o.shape === 'streak' ? 1 : 0 }, flicker: { value: o.flicker ?? 0 }, alpha: { value: o.alpha ?? 1 } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: o.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
    vertexShader: `attribute vec4 seed; uniform float time, k, jit, size, flicker; uniform vec3 box, vel; varying float vA, vS;
      void main(){
        vec3 sp = vel * (0.6 + seed.w * 0.8);
        vec3 p = seed.xyz * box + sp * time + vec3(sin(time * 0.7 + seed.w * 40.0), sin(time * 0.5 + seed.x * 30.0), cos(time * 0.6 + seed.y * 20.0)) * jit;
        p = mod(p, box) - box * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = size * (0.5 + seed.y) / max(-mv.z, 0.5);
        vA = step(seed.z, k) * (1.0 - flicker * (0.5 + 0.5 * sin(time * 9.0 + seed.x * 50.0)));
        vS = seed.w; }`,
    fragmentShader: `uniform vec3 col; uniform float glow, streak, alpha; varying float vA, vS;
      void main(){ vec2 d = gl_PointCoord - 0.5; if (streak > 0.5) d.x *= 6.0; float f = exp(-dot(d, d) * 14.0);
        if (vA * f < 0.003) discard; gl_FragColor = vec4(col * glow * (0.7 + vS * 0.6), f * vA * alpha); }`,
  }));
  pts.frustumCulled = false; pts.userData.u = u; EP.noDepth.push(pts);
  return pts;
}

// a drifting sheet of fog / smoke / cloud. o: { w, h, col, alpha, speed, scale, additive }
function fogSheet(o = {}) {
  const u = { time: { value: 0 }, col: { value: new THREE.Color(o.col ?? 0xffffff) }, alpha: { value: o.alpha ?? 0.35 }, speed: { value: o.speed ?? 0.03 },
    scale: { value: o.scale ?? 3 }, seed: { value: o.seed ?? 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 80, o.h ?? 40), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float time, alpha, speed, scale, seed; uniform vec3 col; varying vec2 vUv; ${GLSL_NOISE}
      void main(){ vec2 p = vUv * vec2(scale * 2.0, scale) + vec2(time * speed * 10.0, seed * 7.0);
        float f = fbm(p + fbm(p * 0.7 + time * speed * 4.0)); float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.6, vUv.y);
        gl_FragColor = vec4(col, smoothstep(0.35, 0.85, f) * alpha * edge); }`,
  }));
  m.userData.u = u; EP.noDepth.push(m);
  return m;
}
// advance every animated uniform in a world to time t (call from frame())
function tick(group, t) { group.traverse((o) => { const u = o.userData?.u; if (u?.time) u.time.value = t; }); }

// ---------------------------------------------------------------- cinematic UI (Canvas 2D, 1080x1920)

const UI = { title: 'Bebas Neue', body: 'Inter', hot: '#ffc96b', ink: '#05070c' };

function shadowText(ctx, str, x, y, o = {}) {
  ctx.save();
  ctx.shadowColor = o.shadowCol ?? 'rgba(0,0,0,0.75)'; ctx.shadowBlur = o.blur ?? 28; ctx.shadowOffsetY = o.dy ?? 4;
  ctx.fillStyle = o.fill ?? '#fff'; ctx.fillText(str, x, y);
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.glowR ?? 40; ctx.shadowOffsetY = 0; ctx.fillText(str, x, y); }
  ctx.restore();
}
// big title: letters de-blur and settle with tracking that slowly widens. lines: [{ text, size, fill, font, weight }]
function title(ctx, lines, t, at, until, o = {}) {
  const kin = ease.out(clamp(inv(at, at + (o.inDur ?? 0.6), t))), kout = 1 - ease.in(clamp(inv(until - 0.3, until, t)));
  const k = kin * kout; if (k <= 0.001) return;
  let y = o.y ?? 760;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const [i, L] of lines.entries()) {
    const li = ease.out(clamp(inv(at + i * (o.stagger ?? 0.12), at + i * (o.stagger ?? 0.12) + 0.6, t))) * kout;
    const size = L.size ?? 150, spread = (o.track ?? 0.06) * size * (1 + (t - at) * 0.05);
    ctx.font = `${L.weight ?? 400} ${size}px '${L.font ?? UI.title}'`; ctx.letterSpacing = `${spread.toFixed(1)}px`;
    ctx.globalAlpha = li; ctx.filter = li < 0.99 ? `blur(${((1 - li) * 14).toFixed(1)}px)` : 'none';
    const w = ctx.measureText(L.text).width, sc = Math.min(1, (o.maxW ?? 980) / w);
    ctx.save(); ctx.translate(W / 2, y + (1 - li) * 30); ctx.scale(sc * lerp(1.08, 1, li), sc * lerp(1.08, 1, li));
    shadowText(ctx, L.text, 0, 0, { fill: L.fill ?? '#fff', glow: L.glow, blur: 34 });
    ctx.restore();
    y += size * (L.lh ?? 0.98);
  }
  ctx.restore();
}
// small data chip: thin glass panel, label above value. o: { x, y, w, align, col }
function chip(ctx, label, value, t, at, until, o = {}) {
  const k = ease.out(clamp(inv(at, at + 0.45, t))) * (1 - ease.in(clamp(inv(until - 0.3, until, t))));
  if (k <= 0.001) return;
  const x = o.x ?? W / 2, y = o.y ?? 300, vs = o.size ?? 92;
  ctx.save(); ctx.globalAlpha = k; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(vs * 0.36)}px '${UI.body}'`; ctx.letterSpacing = `${(vs * 0.06).toFixed(1)}px`;
  const lw = ctx.measureText(label).width;
  ctx.font = `400 ${vs}px '${UI.title}'`; ctx.letterSpacing = `${(vs * 0.03).toFixed(1)}px`;
  const vw = ctx.measureText(value).width, w = Math.max(lw, vw) + vs * 0.9, h = vs * 1.9;
  ctx.translate(x, y + (1 - k) * 18);
  ctx.fillStyle = 'rgba(6,10,18,0.42)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = o.col ?? UI.hot; ctx.fillRect(-w / 2 + 26, -h / 2 + 22, 30 * k, 3);
  ctx.font = `600 ${Math.round(vs * 0.36)}px '${UI.body}'`; ctx.letterSpacing = `${(vs * 0.06).toFixed(1)}px`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(label, 0, -h * 0.25);
  ctx.font = `400 ${vs}px '${UI.title}'`; ctx.letterSpacing = `${(vs * 0.03).toFixed(1)}px`;
  shadowText(ctx, value, 0, h * 0.17, { fill: o.valCol ?? '#fff', blur: 12 });
  ctx.restore();
}
// a counting number: v(t) supplies the value; fmt formats it
function counter(ctx, label, t, at, until, v, fmt, o = {}) { chip(ctx, label, fmt(v), t, at, until, o); }
// thin label pinned to a 3D point with a leader line
function pin(ctx, world, str, t, at, until, o = {}) {
  const k = ease.out(clamp(inv(at, at + 0.4, t))) * (1 - ease.in(clamp(inv(until - 0.25, until, t))));
  if (k <= 0.001) return;
  const [x, y, z] = project(world); if (z > 1) return;
  const side = o.side ?? (x < W / 2 ? 1 : -1), lx = x + side * (o.dx ?? 90), ly = y + (o.dy ?? -110);
  ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, lx, k), lerp(y, ly, k)); ctx.lineTo(lerp(x, lx, k) + side * 40 * k, lerp(y, ly, k)); ctx.stroke();
  ctx.fillStyle = o.col ?? UI.hot; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill();
  ctx.font = `400 ${o.size ?? 64}px '${UI.title}'`; ctx.letterSpacing = '4px'; ctx.textBaseline = 'middle'; ctx.textAlign = side > 0 ? 'left' : 'right';
  shadowText(ctx, str, lx + side * 54, ly + 3, { blur: 18 });
  ctx.restore();
}

// captions: clean bold sans, current word warm gold, keywords softly tinted; lifts in each chunk
function epCaption(ctx, t) {
  if (SPEC.captions === false) return;
  const ch = SCN.chunks.find((c) => t >= c.s - 0.04 && t < c.e);
  if (!ch) return;
  const size = SPEC.captionSize || 78, y = SPEC.captionY || 1390, keys = new Set((SPEC.keywords || []).map(normTok));
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').replace(/\.\.\.$/, '').replace(/[.,!?;:]$/, '').toUpperCase());
  ctx.save(); ctx.font = `800 ${size}px '${UI.body}'`; ctx.letterSpacing = '1px'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const ws = toks.map((q) => ctx.measureText(q).width), sp = size * 0.28, tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1);
  const kin = ease.out(clamp(inv(ch.s - 0.04, ch.s + 0.16, t)));
  const k = Math.min(1, 960 / tot);
  // soft dark pool behind the words so they read over bright skies and deserts
  const gr = ctx.createRadialGradient(W / 2, y, 10, W / 2, y, 560); gr.addColorStop(0, `rgba(0,0,0,${0.34 * kin})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(1, 0.24); ctx.translate(-W / 2, -y); ctx.fillStyle = gr; ctx.fillRect(0, y - 600, W, 1200); ctx.restore();
  ctx.translate(W / 2, y + (1 - kin) * 16); ctx.scale(k, k); ctx.globalAlpha = kin;
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], on = t >= w.s - 0.03, now = on && t < (ch.words[i + 1]?.s ?? ch.e);
    const fill = now ? UI.hot : keys.has(normTok(w.w)) ? '#bfe6ff' : on ? '#ffffff' : 'rgba(255,255,255,0.55)';
    ctx.save(); ctx.translate(x + ws[i] / 2, 0); const b = now ? 1 + 0.06 * (1 - prog(t, w.s - 0.03, w.s + 0.14)) : 1; ctx.scale(b, b);
    ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.textAlign = 'center'; ctx.strokeText(q, 0, 0);
    shadowText(ctx, q, 0, 0, { fill, blur: 22, glow: now ? 'rgba(255,170,60,0.55)' : null, glowR: 30 });
    ctx.restore();
    x += ws[i] + sp;
  });
  ctx.restore();
}

// ---------------------------------------------------------------- renderer + post

const POST = {};
const FS_VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
function fsMat(frag, uniforms, extra = {}) {
  return new THREE.ShaderMaterial({ vertexShader: FS_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...extra });
}
function rt(w, h, o = {}) { return new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); }

const SHADERS = {
  copyAcc: `uniform sampler2D tSrc; uniform float w; varying vec2 vUv; void main(){ gl_FragColor = texture2D(tSrc, vUv) * w; }`,
  dof: `#include <packing>
    uniform sampler2D tCol, tDep; uniform vec2 res; uniform float focus, aperture, maxR, near, far; uniform vec3 bgTop, bgBot; uniform float bgGlow;
    varying vec2 vUv;
    float dist(vec2 uv){ float d = unpackRGBAToDepth(texture2D(tDep, uv)); if (d > 0.9999) return far; return -perspectiveDepthToViewZ(d, near, far); }
    float coc(float z){ return clamp(aperture * abs(1.0 - focus / z), 0.0, maxR); }
    vec3 sky(vec2 uv){ vec3 c = mix(bgBot, bgTop, smoothstep(0.0, 1.0, uv.y)); c += bgGlow * bgBot * exp(-pow(length((uv - vec2(0.5, 0.42)) * vec2(1.0, 1.6)) * 2.2, 2.0)); return c; }
    vec3 px(vec2 uv){ vec4 s = texture2D(tCol, uv); return s.rgb + sky(uv) * (1.0 - s.a); }
    void main(){
      float zc = dist(vUv), cc = coc(zc);
      vec3 acc = px(vUv); float wsum = 1.0;
      if (maxR > 0.5) {
        const int N = 56; float ga = 2.39996323;
        for (int i = 1; i < N; i++) {
          float r = maxR * sqrt(float(i) / float(N)); float a = float(i) * ga;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r / res;
          float zs = dist(uv), cs = coc(zs);
          if (zs > zc) cs = min(cs, cc);
          float w = smoothstep(r - 1.5, r + 0.5, cs);
          acc += px(uv) * w; wsum += w;
        }
      }
      gl_FragColor = vec4(acc / wsum, 1.0);
    }`,
  // transitions between two HDR frames. mode 0 dissolve (soft noise), 1 flash (burn through white), 2 dip to black, 3 whip pan
  mixT: `uniform sampler2D tA, tB; uniform float k, mode, dir; varying vec2 vUv;
    float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
    vec3 smear(sampler2D t, vec2 uv, float amt){ vec3 c = vec3(0.0); for (int i = 0; i < 16; i++) { c += texture2D(t, uv + vec2(dir * amt * (float(i) / 15.0 - 0.5), 0.0)).rgb; } return c / 16.0; }
    void main(){
      vec3 a = texture2D(tA, vUv).rgb, b = texture2D(tB, vUv).rgb;
      vec3 c;
      if (mode < 0.5) { float n = vn(vUv * vec2(6.0, 10.0)) * 0.5 + vn(vUv * vec2(18.0, 32.0)) * 0.25 + dot(b, vec3(0.3)) * 0.25;
        float m = smoothstep(n - 0.25, n + 0.25, k * 1.5 - 0.25); c = mix(a, b, m); }
      else if (mode < 1.5) { float w = sin(k * 3.14159); c = mix(a, b, smoothstep(0.35, 0.65, k)) * (1.0 + w * 3.0) + vec3(1.0, 0.85, 0.7) * w * w * 1.5; }
      else if (mode < 2.5) { c = k < 0.5 ? a * (1.0 - smoothstep(0.0, 0.5, k)) : b * smoothstep(0.5, 1.0, k); }
      else { float s = sin(k * 3.14159); vec2 off = vec2(dir * (k < 0.5 ? -k : 1.0 - k) * 0.6, 0.0);
        c = k < 0.5 ? smear(tA, vUv + off, s * 0.5) : smear(tB, vUv + off, s * 0.5); }
      gl_FragColor = vec4(c, 1.0);
    }`,
  rays: `uniform sampler2D tSrc; uniform vec2 lp; uniform float decay, dens; uniform vec3 col; varying vec2 vUv;
    void main(){ vec2 d = (vUv - lp) * dens / 64.0; vec2 uv = vUv; vec3 c = vec3(0.0); float w = 1.0;
      for (int i = 0; i < 64; i++) { uv -= d; c += texture2D(tSrc, clamp(uv, 0.0, 1.0)).rgb * w; w *= decay; }
      gl_FragColor = vec4(c / 24.0 * col, 1.0); }`,
  bright: `uniform sampler2D tSrc; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = max(l - thr, 0.0) / max(l, 1e-4); gl_FragColor = vec4(c * k, 1.0); }`,
  down: `uniform sampler2D tSrc; uniform vec2 texel; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv + texel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(1.0, -1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + texel * vec2(1.0, 1.0)).rgb; gl_FragColor = vec4(c * 0.25, 1.0); }`,
  blur: `uniform sampler2D tSrc; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
      c += (texture2D(tSrc, vUv + dir * 1.3846153846).rgb + texture2D(tSrc, vUv - dir * 1.3846153846).rgb) * 0.3162162162;
      c += (texture2D(tSrc, vUv + dir * 3.2307692308).rgb + texture2D(tSrc, vUv - dir * 3.2307692308).rgb) * 0.0702702703;
      gl_FragColor = vec4(c, 1.0); }`,
  final: `uniform sampler2D tSrc, b1, b2, b3, b4, tRays; uniform float rays, invert, acesK; uniform float bloom, expo, sat, vig, grain, ca, time, flash, fade; uniform vec3 tint, lift, flashCol, halo;
    varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    vec3 soft(vec3 x){ return x / (1.0 + max(x - 0.8, 0.0) * 1.6); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = (vUv - 0.5); float r2 = dot(d, d);
      vec3 c;
      c.r = texture2D(tSrc, vUv - d * ca * r2).r; c.g = texture2D(tSrc, vUv).g; c.b = texture2D(tSrc, vUv + d * ca * r2).b;
      vec3 bl = texture2D(b1, vUv).rgb * 0.5 + texture2D(b2, vUv).rgb * 0.7 + texture2D(b3, vUv).rgb * 0.9 + texture2D(b4, vUv).rgb * 1.1;
      c += bl * bloom * halo + texture2D(tRays, vUv).rgb * rays;
      c *= expo * tint;
      c = mix(clamp(soft(c), 0.0, 1.0), aces(c), acesK);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat);
      c = c + lift * (1.0 - c);
      c *= mix(1.0, 1.0 - vig, smoothstep(0.1, 0.62, r2 * 2.2));
      c = pow(max(c, 0.0), vec3(1.0 / 2.2));
      float gn = h(vUv * 1920.0 + time * 61.0) - 0.5; c += gn * grain * (1.2 - l);
      c = mix(c, vec3(1.0) - c, invert);
      c = mix(c, flashCol, flash);
      c = mix(c, vec3(0.0), fade);
      gl_FragColor = vec4(c, 1.0);
    }`,
};

function buildRenderer() {
  const W2 = RENDER_W, H2 = Math.round((RENDER_W * H) / W);
  const glc = document.createElement('canvas'); glc.width = W2; glc.height = H2;
  const r = new THREE.WebGLRenderer({ canvas: glc, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(W2, H2, false); r.autoClear = false;
  r.outputEncoding = THREE.LinearEncoding;
  EP.r = r;
  EP.scene = new THREE.Scene();
  EP.cam = new THREE.PerspectiveCamera(50, W2 / H2, 0.1, 5000);
  EP.depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  POST.scene = rt(W2, H2, { samples: 4, depthBuffer: true });
  POST.acc = rt(W2, H2);
  POST.depth = new THREE.WebGLRenderTarget(Math.round(W2 / 2), Math.round(H2 / 2), { depthBuffer: true });
  POST.dofA = rt(W2, H2); POST.dofB = rt(W2, H2); POST.mixed = rt(W2, H2);
  POST.rays = rt(W2 / 2, H2 / 2);
  POST.lv = [2, 4, 8, 16].map((d) => [rt(W2 / d, H2 / d), rt(W2 / d, H2 / d)]);
  POST.fsScene = new THREE.Scene(); POST.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  POST.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); POST.quad.frustumCulled = false; POST.fsScene.add(POST.quad);
  POST.m = {
    acc: fsMat(SHADERS.copyAcc, { tSrc: { value: null }, w: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true }),
    dof: fsMat(SHADERS.dof, { tCol: { value: null }, tDep: { value: POST.depth.texture }, res: { value: new THREE.Vector2(W2, H2) }, focus: { value: 50 }, aperture: { value: 0 }, maxR: { value: 0 }, near: { value: 0.1 }, far: { value: 5000 }, bgTop: { value: new THREE.Color() }, bgBot: { value: new THREE.Color() }, bgGlow: { value: 0 } }),
    mixT: fsMat(SHADERS.mixT, { tA: { value: POST.dofA.texture }, tB: { value: POST.dofB.texture }, k: { value: 0 }, mode: { value: 0 }, dir: { value: 1 } }),
    rays: fsMat(SHADERS.rays, { tSrc: { value: null }, lp: { value: new THREE.Vector2(0.5, 0.5) }, decay: { value: 0.96 }, dens: { value: 0.9 }, col: { value: new THREE.Color(1, 1, 1) } }),
    bright: fsMat(SHADERS.bright, { tSrc: { value: null }, thr: { value: 1 } }),
    down: fsMat(SHADERS.down, { tSrc: { value: null }, texel: { value: new THREE.Vector2() } }),
    blur: fsMat(SHADERS.blur, { tSrc: { value: null }, dir: { value: new THREE.Vector2() } }),
    final: fsMat(SHADERS.final, {
      tSrc: { value: null }, b1: { value: POST.lv[0][0].texture }, b2: { value: POST.lv[1][0].texture }, b3: { value: POST.lv[2][0].texture }, b4: { value: POST.lv[3][0].texture },
      tRays: { value: POST.rays.texture }, rays: { value: 0 }, invert: { value: 0 }, acesK: { value: 1 },
      bloom: { value: 0.6 }, expo: { value: 1 }, sat: { value: 1.05 }, vig: { value: 0.4 }, grain: { value: 0.035 }, ca: { value: 0.01 }, time: { value: 0 }, flash: { value: 0 }, fade: { value: 0 },
      tint: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0.01, 0.012, 0.02) }, flashCol: { value: new THREE.Color(1, 1, 1) }, halo: { value: new THREE.Color(1.0, 0.88, 0.75) },
    }),
  };
}

function pass(mat, target) { POST.quad.material = mat; EP.r.setRenderTarget(target); EP.r.render(POST.fsScene, POST.fsCam); }

function world(name, group) { EP.worlds[name] = group; EP.scene.add(group); group.visible = false; return group; }

function applyState(st) {
  for (const [k, g] of Object.entries(EP.worlds)) g.visible = k === st.world || (st.also || []).includes(k);
  const c = st.cam;
  EP.cam.position.copy(c.pos); EP.cam.fov = c.fov || 50; EP.cam.near = st.near ?? 0.1; EP.cam.far = st.far ?? 5000; EP.cam.updateProjectionMatrix();
  EP.cam.up.set(Math.sin(c.roll || 0), Math.cos(c.roll || 0), 0); EP.cam.lookAt(c.look);
}

function stateFor(sc, t) {
  const st = EPKIT.scenes[sc.type].frame(sc, t, t - sc.T.at, inv(sc.T.at, sc.T.end, t));
  if (st.hand !== 0) st.cam = handheld(st.cam, t, st.hand ?? 0.04);
  if (st.shake) st.cam = shake(st.cam, t, st.shake);
  applyState(st);
  return st;
}
function drawScene(sc, t) {
  const st = stateFor(sc, t), r = EP.r;
  r.setRenderTarget(POST.scene); r.setClearColor(0x000000, 0); r.clear(true, true, true);
  r.render(EP.scene, EP.cam);
  return st;
}

// one scene at time t -> HDR frame with sky and depth of field in `target`. Returns its state.
function hdrFrame(sc, t, target) {
  const r = EP.r, mb = SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 3;
  let src = POST.scene.texture, st;
  if (n > 1) {
    const shutter = (mb.shutter ?? 0.5) / FPS;
    r.setRenderTarget(POST.acc); r.setClearColor(0x000000, 0); r.clear(true, false, false);
    for (let k = 0; k < n; k++) {
      drawScene(sc, Math.max(0, Math.min(DURATION - 1e-3, t + ((k + 0.5) / n - 0.5) * shutter)));
      POST.m.acc.uniforms.tSrc.value = POST.scene.texture; POST.m.acc.uniforms.w.value = 1 / n; pass(POST.m.acc, POST.acc);
    }
    src = POST.acc.texture; st = stateFor(sc, t);
  } else st = drawScene(sc, t);
  for (const o of EP.noDepth) o.userData.wasVis = o.visible, o.visible = false;
  EP.scene.overrideMaterial = EP.depthMat;
  r.setRenderTarget(POST.depth); r.setClearColor(0xffffff, 1); r.clear(true, true, true); r.render(EP.scene, EP.cam);
  EP.scene.overrideMaterial = null;
  for (const o of EP.noDepth) o.visible = o.userData.wasVis;
  const D = POST.m.dof.uniforms, focusD = st.focus ? st.focus.distanceTo(EP.cam.position) : st.cam.pos.distanceTo(st.cam.look);
  D.tCol.value = src; D.focus.value = focusD; D.near.value = EP.cam.near; D.far.value = EP.cam.far;
  D.aperture.value = (st.aperture ?? 0) * (RENDER_W / 1080); D.maxR.value = Math.min(24, st.maxR ?? 14) * (RENDER_W / 1080);
  const bg = st.bg || ['#000000', '#000000']; D.bgTop.value.set(bg[0]).convertSRGBToLinear(); D.bgBot.value.set(bg[1]).convertSRGBToLinear(); D.bgGlow.value = st.bgGlow ?? 0;
  pass(POST.m.dof, target);
  st.sc = sc;
  return st;
}

const TRANS = { dissolve: 0, flash: 1, dip: 2, whip: 3 };
function renderFrame(t) {
  const r = EP.r, sc = sceneAt(EP.scenes, t), i = EP.scenes.indexOf(sc);
  // a transition straddles each cut: [cut - xf/2, cut + xf/2]
  let a = null, b = null, k = 0, mode = 0;
  const nx = EP.scenes[i + 1], pv = EP.scenes[i - 1];
  const xf = (s) => (s.trans === 'cut' ? 0 : s.xf ?? SPEC.xf ?? 0.5);
  if (nx && xf(nx) > 0 && t > nx.T.at - xf(nx) / 2) { a = sc; b = nx; k = inv(nx.T.at - xf(nx) / 2, nx.T.at + xf(nx) / 2, t); mode = TRANS[nx.trans ?? 'dissolve']; }
  else if (pv && xf(sc) > 0 && t < sc.T.at + xf(sc) / 2) { a = pv; b = sc; k = inv(sc.T.at - xf(sc) / 2, sc.T.at + xf(sc) / 2, t); mode = TRANS[sc.trans ?? 'dissolve']; }
  let st, src;
  if (a) {
    const sa = hdrFrame(a, t, POST.dofA), sb = hdrFrame(b, t, POST.dofB);
    const M = POST.m.mixT.uniforms; M.k.value = k; M.mode.value = mode; M.dir.value = b.dir ?? 1;
    pass(POST.m.mixT, POST.mixed); src = POST.mixed;
    st = k < 0.5 ? sa : sb;
    // post settings blend across the cut so exposure and colour don't jump
    for (const key of ['exposure', 'bloom', 'sat', 'aces', 'vig', 'bloomThr']) if (sa[key] != null || sb[key] != null) st = { ...st, [key]: lerp(sa[key] ?? DEF[key], sb[key] ?? DEF[key], smooth(k)) };
    st = { ...st, tintMix: [sa.tint ?? 0xffffff, sb.tint ?? 0xffffff, smooth(k)], rays: k < 0.5 ? sa.rays : sb.rays };
  } else { st = hdrFrame(sc, t, POST.dofA); src = POST.dofA; }
  const B = POST.m;
  B.bright.uniforms.tSrc.value = src.texture; B.bright.uniforms.thr.value = st.bloomThr ?? DEF.bloomThr; pass(B.bright, POST.lv[0][1]);
  const RY = st.rays;
  if (RY && RY.k > 0) {
    if (a) stateFor(st.sc, t);  // the rays' light point projects with the owning scene's camera
    const p = RY.at.clone().project(EP.cam), U = B.rays.uniforms;
    U.tSrc.value = POST.lv[0][1].texture; U.lp.value.set((p.x + 1) / 2, (p.y + 1) / 2); U.decay.value = RY.decay ?? 0.965; U.dens.value = RY.dens ?? 0.9; U.col.value.set(RY.col ?? 0xffffff);
    pass(B.rays, POST.rays);
  }
  let prev = POST.lv[0][1];
  POST.lv.forEach(([x, y], j) => {
    if (j > 0) { B.down.uniforms.tSrc.value = prev.texture; B.down.uniforms.texel.value.set(0.5 / prev.width, 0.5 / prev.height); pass(B.down, y); }
    B.blur.uniforms.tSrc.value = y.texture; B.blur.uniforms.dir.value.set(1 / y.width, 0); pass(B.blur, x);
    B.blur.uniforms.tSrc.value = x.texture; B.blur.uniforms.dir.value.set(0, 1 / x.height); pass(B.blur, y);
    B.blur.uniforms.tSrc.value = y.texture; B.blur.uniforms.dir.value.set(1 / y.width, 0); pass(B.blur, x);
    prev = x;
  });
  const F = B.final.uniforms;
  F.tSrc.value = src.texture;
  F.bloom.value = st.bloom ?? DEF.bloom; F.expo.value = st.exposure ?? DEF.exposure; F.sat.value = st.sat ?? DEF.sat; F.vig.value = st.vig ?? DEF.vig;
  F.acesK.value = st.aces ?? DEF.aces; F.grain.value = st.grain ?? 0.035; F.ca.value = st.ca ?? 0.012; F.time.value = t;
  F.flash.value = clamp(st.flash || 0); F.fade.value = clamp(st.fade || 0);
  if (st.tintMix) F.tint.value.set(st.tintMix[0]).lerp(new THREE.Color(st.tintMix[1]), st.tintMix[2]); else F.tint.value.set(st.tint ?? 0xffffff);
  F.lift.value.set(st.lift ?? 0x030406); F.flashCol.value.set(st.flashCol ?? 0xffffff);
  F.rays.value = RY && RY.k > 0 ? RY.k : 0; F.invert.value = clamp(st.invert || 0);
  pass(B.final, null);
  const ctx = EP.ctx;
  ctx.setTransform(EP.stage.width / W, 0, 0, EP.stage.height / H, 0, 0);
  ctx.drawImage(r.domElement, 0, 0, W, H);
  // UI from the scene that owns this moment; the outgoing scene's UI finishes during the first half of a transition
  const uiSc = sceneAt(EP.scenes, t);
  if (EPKIT.hud) EPKIT.hud(ctx, st, t);
  if (EPKIT.scenes[uiSc.type].ui) EPKIT.scenes[uiSc.type].ui(ctx, uiSc, t, st);
  if (a && a !== uiSc && EPKIT.scenes[a.type].ui && k < 0.5) { ctx.save(); ctx.globalAlpha = 1 - k * 2; EPKIT.scenes[a.type].ui(ctx, a, t, st); ctx.restore(); }
  epCaption(ctx, t);
}
const DEF = { exposure: 1, bloom: 0.5, sat: 1.05, aces: 1, vig: 0.4, bloomThr: 1.0 };
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  EP.scenes = sceneList(spec.scenes);
  for (const sc of EP.scenes) {
    const def = EPKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown epic scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    mark(sc.T.at, 0.4);
  }
  if (EPKIT.sfx) EPKIT.sfx(sfx);
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 18);
  SCN.start = EP.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => EP.scenes.flatMap((s) => (EPKIT.scenes[s.type].review ? EPKIT.scenes[s.type].review(s) : [s.T.at + 0.5, (s.T.at + s.T.end) / 2]))
  .map((t) => +Math.min(t, DURATION - 0.05).toFixed(2));

async function boot() {
  EP.stage = document.getElementById('stage');
  EP.stage.width = RENDER_W; EP.stage.height = Math.round((RENDER_W * H) / W);
  EP.ctx = EP.stage.getContext('2d');
  await Promise.all(["400 96px 'Bebas Neue'", "800 40px 'Inter'", "600 40px 'Inter'"].map((f) => document.fonts.load(f)));
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/ep-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  buildRenderer();
  initShort(spec, words);      // scenes resolve their cues and may build their own worlds in prep()
  if (EPKIT.build) EPKIT.build(EP);
  await Promise.all(EP.loads);
  renderFrame(0.5);
  window.DURATION = DURATION; window.EVENTS = EVENTS; window.READY = true;
}
function startLive() {
  const audio = new Audio('short/audio/mix.wav'), btn = document.getElementById('play');
  let playing = false;
  const loop = () => { renderFrame(Math.min(audio.currentTime, DURATION - 1 / FPS)); if (playing) requestAnimationFrame(loop); };
  btn.onclick = () => { btn.style.display = 'none'; audio.currentTime = 0; audio.play().catch(() => {}); playing = true; loop(); };
  audio.onended = () => { playing = false; btn.style.display = 'block'; btn.textContent = '↻ REPLAY'; };
  renderFrame(Number(params.get('t') || 0.9));
}
boot().then(() => { if (!params.has('render')) startLive(); }).catch((e) => { document.body.dataset.error = e.message; console.error(e); });
