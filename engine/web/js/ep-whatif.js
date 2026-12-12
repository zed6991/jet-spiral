// "What if" kit for the epic style: every shot is data in short.json, so one kit serves the whole series.
//   plate  an AI plate (short.json "plates") in 3D with a camera move, grading ramps, particles, fog, an optional code Moon / stars
//   space  Earth, Moon and Sun from NASA maps: spin and sudden stop, oceans draining to the poles, tilt wobble, tidal bulge,
//          equator and axis guides, orbit, a light / gravity wave, the Sun switching off, drift into the dark
// Times anywhere in a scene are refs: a number = seconds after the scene starts, a string = a narration cue ("phrase+0.2"), "end".
// Ramps are [[ref, value], ...] (smooth between keys). UI: "title", "chips", "counters", "pins" (see drawUI).
'use strict';

const FX = {  // particle presets for plate scenes
  dust: { n: 900, box: [30, 16, 40], vel: [0.25, 0.05, 0], size: 0.05, col: 0xffe2b0, glow: 0.9, jitter: 0.5 },
  embers: { n: 1400, box: [36, 26, 40], vel: [0.4, 1.8, 0], size: 0.07, col: 0xff7a2a, glow: 6, jitter: 0.9, flicker: 0.6 },
  ash: { n: 2000, box: [36, 24, 40], vel: [0.5, -0.9, 0], size: 0.07, col: 0x9a948c, glow: 0.7, additive: false, jitter: 0.8 },
  snow: { n: 2600, box: [34, 24, 40], vel: [0.8, -1.6, 0], size: 0.06, col: 0xf2f6ff, glow: 1.1, additive: false, jitter: 0.7 },
  debris: { n: 1600, box: [40, 20, 30], vel: [22, 0.5, 0], size: 0.09, col: 0x8a7a66, glow: 0.8, additive: false, shape: 'streak', jitter: 0.3 },
  rain: { n: 3000, box: [30, 24, 30], vel: [1.5, -14, 0], size: 0.035, col: 0xcfe0ff, glow: 0.9, shape: 'streak', jitter: 0.1 },
  spawn: { n: 2400, box: [26, 30, 30], vel: [0.1, 1.1, 0], size: 0.06, col: 0xff9fb0, glow: 1.6, jitter: 0.6 },
  motes: { n: 700, box: [20, 14, 26], vel: [0.06, 0.03, 0], size: 0.03, col: 0xffffff, glow: 1.4, jitter: 0.25 },
  bubbles: { n: 900, box: [20, 30, 24], vel: [0, 1.2, 0], size: 0.04, col: 0xbfe8ff, glow: 1.2, jitter: 0.4 },
  smoke: { n: 900, box: [8, 30, 8], vel: [0.2, 2.2, 0], size: 0.5, col: 0x111111, glow: 1, additive: false, jitter: 1.2, alpha: 0.35 },
};

const deg = Math.PI / 180;
let PLATE_N = 0;

// ---------------------------------------------------------------- time refs + ramps

function tref(sc, r) {
  if (r == null) return sc.T.at;
  if (typeof r === 'number') return sc.T.at + r;
  if (r === 'end') return sc.T.end;
  if (r === 'start') return sc.T.at;
  sc._c = sc._c || {};
  if (sc._c[r] == null) sc._c[r] = cue(r);
  return sc._c[r];
}
function ramp(sc, t, keys, def = 0) {
  if (keys == null) return def;
  if (typeof keys === 'number') return keys;
  if (!keys.length) return def;
  const ks = keys.map(([r, v]) => [tref(sc, r), v]);
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], smooth(inv(ks[i - 1][0], ks[i][0], t)));
  return ks[ks.length - 1][1];
}
const camOf = (c) => cam(c.pos, c.look, c.fov ?? 46, (c.roll ?? 0) * deg);
const EASES = { inOut: ease.inOutSine, lin: (x) => x, out: ease.out, in: ease.in };

// ---------------------------------------------------------------- UI from scene data

function drawUI(ctx, sc, t) {
  const U = sc.ui || {};
  for (const T0 of [].concat(U.title || [])) title(ctx, T0.lines, t, tref(sc, T0.at), tref(sc, T0.until ?? 'end'), T0);
  for (const c of U.chips || []) chip(ctx, c.label, c.value, t, tref(sc, c.at), tref(sc, c.until ?? 'end'), c);
  for (const c of U.counters || []) {
    const a = tref(sc, c.at), v = lerp(c.from, c.to, ease.out(clamp(inv(a, a + (c.dur ?? 1.5), t))));
    const fmt = (x) => (c.pre ?? '') + (c.clock ? `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}` : c.dec ? x.toFixed(c.dec) : fmtInt(x)) + (c.suf ?? '');
    counter(ctx, c.label, t, a, tref(sc, c.until ?? 'end'), v, fmt, c);
  }
  for (const p of U.pins || []) {
    const w = sc._pinAt ? sc._pinAt(p) : null;
    if (w) pin(ctx, w, p.text, t, tref(sc, p.at), tref(sc, p.until ?? 'end'), p);
  }
}
// common post settings from "grade" + ramps on top
function gradeState(sc, t, st) {
  const G = sc.grade || {}, R = sc.ramps || {};
  Object.assign(st, {
    exposure: ramp(sc, t, R.exposure, G.exposure ?? 1), sat: G.sat ?? 1.05, aces: G.aces ?? (sc.type === 'plate' ? 0.2 : 1),
    bloom: ramp(sc, t, R.bloom, G.bloom ?? 0.45), bloomThr: G.bloomThr ?? 1.0, vig: G.vig ?? 0.42, tint: G.tint ?? 0xffffff, lift: G.lift ?? 0x020305,
    flash: ramp(sc, t, R.flash, 0), fade: ramp(sc, t, R.fade, 0), shake: ramp(sc, t, R.shake, 0), invert: ramp(sc, t, R.invert, 0),
    hand: G.hand ?? 0.05, aperture: G.aperture ?? 0, bg: G.bg,
  });
  if (G.flashCol) st.flashCol = G.flashCol;
  return st;
}

// ---------------------------------------------------------------- plate scenes

function buildPlate(sc) {
  const g = new THREE.Group(); g.position.set(20000 * ++PLATE_N, 0, 0);
  const hasSky = !!(sc.stars || sc.moon);
  const p = plate(sc.plate, { fov: sc.fov ?? 60, near: sc.near ?? 8, far: sc.far ?? 70, gamma: sc.gamma ?? 1, sky: hasSky ? 3000 : undefined, hot: sc.hot, hotThr: sc.hotThr });
  g.add(p); sc._p = p;
  sc._fx = (sc.fx || []).map((f) => {
    const o = { ...FX[f.kind], ...f };
    const pts = field(o); pts.position.set(...(f.pos ?? [0, 0, -(o.box[2] / 2 + (f.near ?? 3))])); g.add(pts);
    return { f, pts };
  });
  sc._fog = (sc.fog || []).map((f) => {
    const m = fogSheet(f); m.position.set(...(f.pos ?? [0, -4, -30])); g.add(m); return { f, m };
  });
  if (sc.stars) { const s = stars({ r: 1500, n: 7000, size: 1.2 }); g.add(s); sc._stars = s; }
  if (sc.moon) {
    const m = moon({ r: sc.moon.r ?? 9 }); const [x, y] = sc.moon.at ?? [0.3, 0.6], d = sc.moon.dist ?? 400;
    const fov = (sc.fov ?? 60) * deg, ty = Math.tan(fov / 2), tx = ty * 1088 / 1920;
    m.position.set(x * tx * d, y * ty * d, -d); g.add(m); sc._moon = m;
  }
  sc._world = `plate${PLATE_N}`; world(sc._world, g); sc._g = g;
  sc._pinAt = (pn) => g.localToWorld(p.userData.at(pn.x, pn.y, pn.d ?? 0.3));
}

// sound cues every scene shares: a swoosh into each transition, a hit under titles marked "hit", then the scene's own list
function sceneSfx(sc, S) {
  if (sc.T.at > 0.2 && sc.trans !== 'cut') S(sc.transSfx ?? (sc.trans === 'flash' ? 'impact' : 'trans'), sc.T.at - 0.35);
  for (const T0 of [].concat(sc.ui?.title || [])) if (T0.hit) S(T0.hit === true ? 'boom' : T0.hit, tref(sc, T0.at));
  for (const [kind, r] of sc.sfx || []) S(kind, tref(sc, r));
}

const plateDef = {
  prep(sc) { buildPlate(sc); },
  sfx: sceneSfx,
  frame(sc, t) {
    const xf = (sc.xf ?? SPEC.xf ?? 0.5) / 2, a = sc.T.at - xf, b = sc.T.end + xf;
    const C = sc.cam || {}, from = camOf(C.from || { pos: [0, 0, 0], look: [0, 0, -40] }), to = camOf(C.to || C.from || { pos: [0, -0.4, -3.5], look: [0, -0.6, -40] });
    const k = (EASES[C.ease || 'inOut'])(clamp(inv(a, b, t)));
    let c = camLerp(from, to, k);
    c = { ...c, pos: c.pos.clone().add(sc._g.position), look: c.look.clone().add(sc._g.position) };
    const u = sc._p.userData.u, R = sc.ramps || {}, G = sc.grade || {};
    u.time.value = t;
    u.exposure.value = ramp(sc, t, R.pexp, G.pexp ?? 1); u.sat.value = G.psat ?? 1;
    u.tint.value.set(G.ptint ?? 0xffffff);
    for (const key of ['night', 'lightsOff', 'shimmer', 'skyCut', 'burn', 'frost']) u[key].value = ramp(sc, t, R[key], G[key] ?? 0);
    if (G.burnCol) u.burnCol.value.set(G.burnCol);
    for (const { f, pts } of sc._fx) { pts.userData.u.time.value = t; pts.userData.u.k.value = ramp(sc, t, f.k, 1); }
    for (const { f, m } of sc._fog) { m.userData.u.time.value = t; m.userData.u.alpha.value = ramp(sc, t, f.k, f.alpha ?? 0.35); }
    if (sc._stars) { sc._stars.userData.u.time.value = t; sc._stars.userData.u.k.value = ramp(sc, t, sc.stars.k, 1); }
    if (sc._moon) {
      const mu = sc._moon.userData.u; mu.gone.value = ramp(sc, t, sc.moon.gone, 0);
      mu.sunDir.value.set(...(sc.moon.light ?? [0.2, 0.1, 1])).normalize(); sc._moon.rotation.y = 0.3 + t * 0.01;
    }
    const st = gradeState(sc, t, { world: sc._world, cam: c, near: 0.5, far: 6000 });
    if (sc.rays) {
      const [x, y, d] = sc.rays.at;
      st.rays = { at: sc._g.localToWorld(sc._p.userData.at(x, y, d ?? 1)), k: ramp(sc, t, sc.rays.k, 0.3), col: sc.rays.col ?? 0xffd9a0, decay: sc.rays.decay, dens: sc.rays.dens };
    }
    if (sc.aperture) { st.aperture = sc.aperture; st.focus = sc._g.localToWorld(sc._p.userData.at(0, 0, sc.focusD ?? 0.15)); }
    return st;
  },
  ui(ctx, sc, t) { drawUI(ctx, sc, t); },
  review(sc) { return sc.review ?? [sc.T.at + 0.6, (sc.T.at + sc.T.end) / 2 + 0.3]; },
};

// ---------------------------------------------------------------- the space world (shared)

const SP = {};
function buildSpace() {
  const g = new THREE.Group();
  SP.stars = stars({ r: 2500, n: 9000, size: 1.1 }); g.add(SP.stars);
  SP.earthTilt = new THREE.Group(); SP.earth = earth({ r: 10 }); SP.earthTilt.add(SP.earth); g.add(SP.earthTilt);
  // guides: equator ring, spin axis, tidal bulge
  const glowMat = (col) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(3), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  SP.equator = new THREE.Mesh(new THREE.TorusGeometry(10.08, 0.07, 8, 200), glowMat(0xffb347)); SP.equator.rotation.x = Math.PI / 2; SP.earth.add(SP.equator);
  SP.axis = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 30, 8), glowMat(0x9fd8ff)); SP.earth.add(SP.axis);
  SP.bulge = new THREE.Mesh(new THREE.SphereGeometry(10, 96, 64), new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float k; varying vec3 vN, vW; void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), v)), 2.0); gl_FragColor = vec4(vec3(0.2, 0.55, 1.0) * (0.04 + f * 0.5) * k, 1.0); }`,
  })); g.add(SP.bulge); EP.noDepth.push(SP.bulge, SP.equator, SP.axis);
  SP.moon = moon({ r: 2.7 }); g.add(SP.moon);
  SP.sun = sun({ r: 14 }); g.add(SP.sun);
  SP.orbit = new THREE.Mesh(new THREE.TorusGeometry(1, 0.004, 6, 400), glowMat(0x9fb7ff)); SP.orbit.rotation.x = Math.PI / 2; g.add(SP.orbit); EP.noDepth.push(SP.orbit);
  SP.wave = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
    uniforms: { k: { value: 0 }, col: { value: new THREE.Color(1, 0.8, 0.5) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vN, vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float k; uniform vec3 col; varying vec3 vN, vW; void main(){ vec3 v = normalize(cameraPosition - vW); float f = pow(1.0 - abs(dot(normalize(vN), v)), 6.0); gl_FragColor = vec4(col * f * 2.5 * k, 1.0); }`,
  })); g.add(SP.wave); EP.noDepth.push(SP.wave);
  world('space', g); SP.g = g;
}

// Earth's spin angle at t: steady spin, then a stop that bleeds the speed off over stopDur
function spinAngle(sc, t, E) {
  const w = (E.spin ?? 6) * deg, a0 = (E.rot0 ?? 0) * deg, t0 = sc.T.at - 1;
  if (E.stopAt == null) return a0 + w * (t - t0);
  const ts = tref(sc, E.stopAt), D = E.stopDur ?? 0.5;
  if (t < ts) return a0 + w * (t - t0);
  const dt = Math.min(t - ts, D);
  return a0 + w * (ts - t0) + w * (dt - (dt * dt) / (2 * D));
}

const spaceDef = {
  sfx: sceneSfx,
  frame(sc, t) {
    const E = sc.earth || {}, M = sc.moon, S = sc.sun, R = sc.ramps || {};
    SP.stars.userData.u.time.value = t; SP.stars.userData.u.k.value = ramp(sc, t, sc.starsK, 1);
    // Earth: position (fixed, orbiting, or released into a straight line), tilt and spin
    let ep = v3(...(E.pos ?? [0, 0, 0]));
    const O = sc.orbitMotion;
    if (O) {
      const c = v3(...O.center), r = O.r, w = O.w, a0 = O.a0 ?? 0, tr = O.release != null ? tref(sc, O.release) : 1e9, tt = Math.min(t, tr) - sc.T.at;
      const ang = a0 + w * tt; ep = c.clone().add(v3(Math.cos(ang) * r, 0, -Math.sin(ang) * r));
      if (t > tr) { const vdir = v3(-Math.sin(ang), 0, -Math.cos(ang)).multiplyScalar(w * r); ep.addScaledVector(vdir, t - tr); }
    }
    if (E.vel) ep.addScaledVector(v3(...E.vel), t - sc.T.at);
    SP.earthTilt.position.copy(ep); SP.earthTilt.visible = E.hide !== true;
    const wob = ramp(sc, t, E.wobble, 0) * deg;
    SP.earthTilt.rotation.set(Math.sin(t * 2.1) * wob * 0.6, 0, -(ramp(sc, t, E.tilt, 23.4) * deg + Math.sin(t * 1.3) * wob));
    SP.earth.rotation.y = spinAngle(sc, t, E);
    const eu = SP.earth.userData.u;
    eu.cloudShift.value = t * 0.002; eu.polar.value = ramp(sc, t, E.polar, 0); eu.dark.value = ramp(sc, t, E.dark, 0);
    eu.lights.value = ramp(sc, t, E.lights, 1); eu.sunI.value = ramp(sc, t, E.sunI, 1.7); eu.cloudK.value = E.clouds ?? 1;
    SP.equator.material.opacity = ramp(sc, t, E.equator, 0); SP.axis.material.opacity = ramp(sc, t, E.axis, 0);
    // light direction: from the Sun if it's in the shot, else a fixed key light
    const sunPos = S ? v3(...S.pos) : null;
    const L = sunPos ? sunPos.clone().sub(ep).normalize() : v3(...(sc.light ?? [1, 0.3, 0.2])).normalize();
    eu.sunDir.value.copy(L);
    // tidal bulge: a stretched water shell pointing at the Moon
    const bk = ramp(sc, t, E.bulge, 0);
    SP.bulge.visible = bk > 0.001; SP.bulge.position.copy(ep);
    if (bk > 0.001) {
      const st = ramp(sc, t, E.bulgeStretch, 1.25);
      const dir = M ? v3(...M.pos).sub(ep).normalize() : v3(1, 0, 0);
      SP.bulge.quaternion.setFromUnitVectors(v3(1, 0, 0), dir); SP.bulge.scale.set(st, 1.02, 1.02); SP.bulge.material.uniforms.k.value = bk;
    }
    // Moon
    SP.moon.visible = !!M && ramp(sc, t, M.gone, 0) < 0.999;
    if (M) {
      const mp = v3(...M.pos); if (M.vel) mp.addScaledVector(v3(...M.vel), t - sc.T.at);
      SP.moon.position.copy(mp); SP.moon.scale.setScalar((M.r ?? 2.7) / 2.7); SP.moon.rotation.y = (M.rot ?? 200) * deg + t * 0.02;
      const mu = SP.moon.userData.u; mu.gone.value = ramp(sc, t, M.gone, 0); mu.black.value = ramp(sc, t, M.black, 0);
      mu.sunDir.value.copy(sunPos ? sunPos.clone().sub(mp).normalize() : L);
    }
    // Sun
    SP.sun.visible = !!S;
    if (S) { SP.sun.position.copy(sunPos); SP.sun.scale.setScalar((S.r ?? 14) / 14); SP.sun.userData.u.time.value = t; SP.sun.userData.u.power.value = ramp(sc, t, S.power, 1); }
    // orbit path + light/gravity wave from the Sun
    const ok = sc.orbit ? ramp(sc, t, sc.orbit.k, 0.5) : 0; SP.orbit.visible = ok > 0.001;
    if (ok > 0.001) { SP.orbit.position.set(...sc.orbit.center); SP.orbit.scale.setScalar(sc.orbit.r); SP.orbit.material.opacity = ok; }
    const Wv = sc.wave; SP.wave.visible = !!Wv && t > tref(sc, Wv?.from ?? 0);
    if (Wv && SP.wave.visible) {
      const r = Math.max(0.01, (t - tref(sc, Wv.from)) * Wv.speed); SP.wave.position.set(...Wv.center); SP.wave.scale.setScalar(r);
      SP.wave.material.uniforms.k.value = ramp(sc, t, Wv.k, 1); if (Wv.col) SP.wave.material.uniforms.col.value.set(Wv.col);
    }
    // camera: keyed path, optionally riding along with the Earth
    let c = camPath(t, (sc.cams || [[0, { pos: [0, 0, 40], look: [0, 0, 0] }]]).map(([r, cc, d]) => [tref(sc, r), camOf(cc), d]), sc.camDur ?? 1.2);
    if (sc.follow) c = { ...c, pos: c.pos.clone().add(ep), look: c.look.clone().add(ep) };
    const st = gradeState(sc, t, { world: 'space', cam: c, near: 0.5, far: 6000 });
    if (S && sc.raysK) st.rays = { at: sunPos, k: ramp(sc, t, sc.raysK, 0.3), col: 0xffc690 };
    sc._ep = ep;
    return st;
  },
  prep(sc) { sc._pinAt = (p) => (p.on === 'moon' ? SP.moon.position.clone() : p.on === 'sun' ? SP.sun.position.clone() : (sc._ep || v3(0, 0, 0)).clone().add(v3(...(p.off ?? [0, 0, 0])))); },
  ui(ctx, sc, t) { drawUI(ctx, sc, t); },
  review(sc) { return sc.review ?? [sc.T.at + 0.6, (sc.T.at + sc.T.end) / 2 + 0.3]; },
};

EPKIT.scenes.plate = plateDef;
EPKIT.scenes.space = spaceDef;
EPKIT.build = () => { buildSpace(); };
