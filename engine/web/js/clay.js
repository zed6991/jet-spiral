// "Clay" style: soft 3D toy / claymation look for vertical Shorts. Rounded models with a sheen clay material, glossy
// accents, soft studio light and shadows, spring motion with squash and stretch, clay-blob wipes between scenes, and a
// Canvas 2D layer on top (title, tags pinned to 3D points, stamps, word-by-word captions).
// A film is a kit (js/cy-<kit>.js, short.json "kit"):
//   CYKIT.build(CY)                         build every world once (CY.world(name) -> THREE.Group; one is shown per frame)
//   CYKIT.scenes[type] = { cues: [fields], prep(sc), sfx(sc, S), frame(sc, t, lt, u) -> state, ui(ctx, sc, t, st), review(sc) }
//   CYKIT.wipe = '#hex' (wipe colour), CYKIT.hook = { lines: [...], until: cue } (opening title)
// A frame state: { world, cam: { pos: [x,y,z], look: [x,y,z], fov }, bg: [top, bottom], shake, exposure }.
// frame() must be a pure function of t (frames render out of order, in parallel).
'use strict';

const CY = { r: null, scene: null, cam: null, sun: null, hemi: null, worlds: {}, scenes: [], stage: null, ctx: null, acc: null };
const CYKIT = { scenes: {} };
const params = new URLSearchParams(location.search);
const RENDER_W = parseInt(params.get('w') || '1080', 10);
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const NAVY = '#26306b', SUN = '#ffd45e';

// ---------------------------------------------------------------- motion helpers

// damped spring 0 -> 1 started at t0 (f: Hz, z: damping ratio; z < 1 overshoots)
function spring(t, t0, f = 2.2, z = 0.5) {
  const x = t - t0; if (x <= 0) return 0;
  const w = TAU * f, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * x) * (Math.cos(wd * x) + ((z * w) / wd) * Math.sin(wd * x));
}
// keyed values blended with springs: [[t, v], ...]
function springKeys(t, keys, f = 2.2, z = 0.6) {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * spring(t, keys[i][0], f, z);
  return v;
}
// keyed values with easing; values may be numbers or arrays
function tweenKeys(t, keys, fn = ease.inOut) {
  const L = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : lerp(a, b, k));
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return L(keys[i - 1][1], keys[i][1], fn(inv(keys[i - 1][0], keys[i][0], t)));
  return keys[keys.length - 1][1];
}
const mix = (a, b, k) => a + (b - a) * k;
const popIn = (t, t0, f = 2.6, z = 0.5) => Math.max(0, spring(t, t0, f, z));        // 0 -> 1 with overshoot
const blink = (t, seed = 0) => { const p = (t + hash(seed) * 3) % 3.1; return p < 0.12 ? Math.sin((p / 0.12) * Math.PI) : 0; };
const wobble = (t, t0, f = 9, d = 4) => (t > t0 ? Math.sin((t - t0) * f * TAU) * Math.exp(-(t - t0) * d) : 0);
const orbit = (look, ang, dist, h) => [look[0] + Math.sin(ang) * dist, h, look[2] + Math.cos(ang) * dist];

// ---------------------------------------------------------------- materials + geometry

function clayMat(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.62, metalness: o.metal ?? 0, sheen: o.sheen ?? 0.6,
    sheenColor: new THREE.Color(o.sheenColor ?? 0xffffff), sheenRoughness: 0.6, clearcoat: o.clearcoat ?? 0, clearcoatRoughness: 0.2,
    transparent: !!o.transparent, opacity: o.opacity ?? 1, envMapIntensity: o.env ?? 0.6, emissive: new THREE.Color(o.emissive ?? 0x000000),
    emissiveIntensity: o.glow ?? 1, side: o.side ?? THREE.FrontSide });
}
const glossMat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.08, clearcoat: 1, clearcoatRoughness: 0.04,
  envMapIntensity: o.env ?? 1.2, transparent: !!o.opacity, opacity: o.opacity ?? 1, metalness: o.metal ?? 0 });
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
const SPH = new THREE.SphereGeometry(1, 40, 24);
function ball(r, mat, x = 0, y = 0, z = 0, parent) { const m = mesh(SPH, mat); m.scale.setScalar(r); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
function capsule(r, len, mat, parent) { const m = mesh(new THREE.CapsuleGeometry(r, len, 10, 32), mat); if (parent) parent.add(m); return m; }
// smooth disc with a rounded rim: radius R, height h, rim radius rr
function roundDisc(R, h, rr, seg = 96) {
  const pts = [new THREE.Vector2(0, 0)];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; pts.push(new THREE.Vector2(R - rr + Math.cos(a) * rr, h / 2 + Math.sin(a) * (h / 2))); }
  pts.push(new THREE.Vector2(0, h));
  return new THREE.LatheGeometry(pts, seg);
}
function roundRectShape(w, h, r) {
  const s = new THREE.Shape(); r = Math.min(r, w / 2, h / 2);
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}
// rounded box centred on the origin
function roundBox(w, h, d, r, mat) {
  const b = Math.min(r, d / 2 - 0.001, w / 2 - 0.001, h / 2 - 0.001);
  const g = new THREE.ExtrudeGeometry(roundRectShape(w - 2 * b, h - 2 * b, b * 0.6), { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 6, curveSegments: 16 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return mesh(g, mat);
}
// canvas texture; draw(g, w, h) paints it; returns { tex, cv, redraw(fn) }
function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 8;
  const o = { cv, tex, redraw(fn) { fn(cv.getContext('2d'), w, h); tex.needsUpdate = true; } };
  if (draw) o.redraw(draw);
  return o;
}
// flat panel showing a canvas (screens, boards, signs)
function canvasPanel(w, h, px, draw, o = {}) {
  const ct = canvasTex(px, Math.round((px * h) / w), draw);
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: ct.tex, roughness: o.rough ?? 0.6, transparent: !!o.transparent, emissive: o.glow ? 0xffffff : 0x000000, emissiveMap: o.glow ? ct.tex : null, emissiveIntensity: o.glow ?? 0 }), false);
  m.userData.ct = ct;
  return m;
}
function textCanvas(g, s, x, y, size, color, o = {}) {
  g.font = `${o.weight ?? 400} ${size}px '${o.font ?? 'Archivo Black'}'`; g.textAlign = o.align ?? 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y);
}

// ---------------------------------------------------------------- props

function island(R = 6, o = {}) {
  const g = new THREE.Group();
  const under = mesh(new THREE.SphereGeometry(R, 96, 48, 0, TAU, Math.PI / 2, Math.PI / 2), clayMat(o.side ?? 0xc9a98f, { rough: 0.9 }));
  under.scale.set(1, o.depth ?? 0.42, 1); under.position.y = 0.02; g.add(under);
  const top = mesh(roundDisc(R, 0.5, 0.25), clayMat(o.top ?? 0x9fd9a3, { rough: 0.85, sheen: 1, sheenColor: o.sheen ?? 0xffffff })); top.position.y = -0.22; g.add(top);
  return g;
}
function pine(x, z, s, snow = true) {
  const g = new THREE.Group(); g.position.set(x, 0.2, z); g.scale.setScalar(s);
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 24), clayMat(0x8a5a44)));
  [[0.55, 1.1, 1.0], [1.15, 0.85, 0.85], [1.65, 0.6, 0.7]].forEach(([y, r, h], i) => {
    const c = mesh(new THREE.ConeGeometry(r, h, 48), clayMat(i % 2 ? 0x46b393 : 0x37a083, { sheenColor: 0xbff5e4 })); c.position.y = y + h / 2 - 0.1; g.add(c);
    if (snow) { const sn = ball(r * 0.5, clayMat(0xffffff, { rough: 0.9 }), 0, y + h * 0.62, 0, g); sn.scale.set(r * 0.5, r * 0.17, r * 0.5); }
  });
  return g;
}
function roundTree(x, z, s, col = 0x5cc28a) {
  const g = new THREE.Group(); g.position.set(x, 0.2, z); g.scale.setScalar(s);
  const tr = mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 24), clayMat(0x9a6a4c)); tr.position.y = 0.45; g.add(tr);
  [[0, 1.35, 0, 0.65], [0.35, 1.15, 0.1, 0.45], [-0.32, 1.2, -0.05, 0.45]].forEach(([a, b, c, r]) => ball(r, clayMat(col, { sheenColor: 0xdfffe9 }), a, b, c, g));
  return g;
}
function cloud(x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s);
  const m = clayMat(0xffffff, { rough: 0.95, sheen: 1, sheenColor: 0xdfe9ff });
  [[0, 0, 0, 0.6], [0.6, -0.1, 0, 0.45], [-0.6, -0.12, 0, 0.42], [0.25, 0.3, 0, 0.42]].forEach(([a, b, c, r]) => { const k = ball(r, m, a, b, c, g); k.castShadow = false; });
  return g;
}
function sparkleSet(parent, n, color = 0xfff3b0, size = 0.06) {
  const mat = clayMat(color, { emissive: color, glow: 0.8 });
  return Array.from({ length: n }, () => { const m = ball(size, mat, 0, 0, 0, parent); m.castShadow = false; m.visible = false; return m; });
}
// radial burst of `parts` from c at time t0 (lifetime life)
function burstParts(parts, t, t0, c, o = {}) {
  const life = o.life ?? 0.7;
  parts.forEach((m, i) => {
    const lt = t - t0 - (o.stagger ?? 0) * i; m.visible = lt > 0 && lt < life; if (!m.visible) return;
    const a = (i / parts.length) * TAU + hash(i) * 0.4, sp = (o.speed ?? 2.2) * (0.7 + hash(i + 7) * 0.6), up = o.up ?? 3;
    m.position.set(c[0] + Math.cos(a) * sp * lt, c[1] + up * lt - 5 * lt * lt * (o.grav ?? 1), c[2] + Math.sin(a) * sp * lt * (o.flat ?? 0.7));
    m.scale.setScalar((o.size ?? 0.07) * (1 - lt / life));
  });
}
// expanding ring (shockwave on the floor)
function ringMesh(parent, color = 0xffffff) {
  const m = mesh(new THREE.TorusGeometry(1, 0.03, 12, 96), new THREE.MeshBasicMaterial({ color, transparent: true }), false);
  m.rotation.x = -Math.PI / 2; m.visible = false; parent.add(m); return m;
}
function ringAt(m, t, t0, pos, o = {}) {
  const q = clamp((t - t0) / (o.life ?? 0.7)); m.visible = t > t0 && q < 1; if (!m.visible) return;
  m.position.set(pos[0], pos[1], pos[2]); m.scale.setScalar((o.r0 ?? 0.6) + q * (o.r1 ?? 2.6)); m.material.opacity = 0.9 * (1 - q);
}

// ---------------------------------------------------------------- bean characters

// o: { body, limb, hand, belly, hat: 'beanie'|'hardhat'|'party'|'cap'|null, hatCol, scarf, glasses, tuft, ears: 'cat'|'mouse'|'bear',
//      tail, blush, scale, feet }
function blob(o = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.scale.setScalar(o.scale ?? 1);
  const bm = clayMat(o.body ?? 0xff7a59, { sheenColor: o.sheen ?? 0xffc3b0 }), lm = clayMat(o.limb ?? o.body ?? 0xe85d42);
  const torso = capsule(0.46, 0.5, bm, body); torso.position.y = 0.92;
  if (o.belly) { const b = ball(0.36, clayMat(o.belly), 0, 0.78, 0.2, body); b.scale.set(0.36, 0.34, 0.24); }
  const white = clayMat(0xffffff, { rough: 0.35 }), pupilM = clayMat(0x1a1f3d, { rough: 0.2, clearcoat: 1 });
  const eyes = [], lids = [];
  for (const s of [-1, 1]) {
    const eg = new THREE.Group(); eg.position.set(s * 0.17, 1.28, 0.38); body.add(eg);
    const e = ball(1, white, 0, 0, 0, eg); e.scale.set(0.13, 0.156, 0.09);
    const p = ball(0.065, pupilM, 0, -0.01, 0.075, eg);
    const lid = mesh(new THREE.SphereGeometry(1, 32, 16, 0, TAU, 0, Math.PI / 2), bm); lid.scale.set(0.145, 0.17, 0.105); eg.add(lid);
    eyes.push({ g: eg, p }); lids.push(lid);
  }
  const mouthM = clayMat(0x7a2a2a);
  const smile = mesh(new THREE.TorusGeometry(0.07, 0.022, 12, 32, Math.PI), mouthM); smile.rotation.z = Math.PI; smile.position.set(0, 1.1, 0.45); body.add(smile);
  const oMouth = ball(1, mouthM, 0, 1.08, 0.44, body); oMouth.scale.set(0.06, 0.075, 0.04);
  const frown = mesh(new THREE.TorusGeometry(0.06, 0.02, 12, 32, Math.PI), mouthM); frown.position.set(0, 1.05, 0.45); body.add(frown);
  if (o.blush !== false) for (const s of [-1, 1]) { const c = ball(1, clayMat(0xff9b8a), s * 0.3, 1.14, 0.36, body); c.scale.set(0.07, 0.045, 0.03); c.castShadow = false; }
  const hatCol = o.hatCol ?? 0x3b5bdb;
  if (o.hat === 'beanie') {
    const h = mesh(new THREE.SphereGeometry(0.49, 48, 24, 0, TAU, 0, Math.PI / 2), clayMat(hatCol)); h.position.y = 1.42; h.scale.y = 0.8; body.add(h);
    const band = mesh(new THREE.TorusGeometry(0.47, 0.08, 16, 64), clayMat(o.hatBand ?? 0x5c7cfa)); band.rotation.x = Math.PI / 2; band.position.y = 1.43; body.add(band);
    ball(0.13, clayMat(0xffffff, { rough: 0.95, sheen: 1 }), 0, 1.86, 0, body);
  } else if (o.hat === 'hardhat') {
    const h = mesh(new THREE.SphereGeometry(0.5, 48, 24, 0, TAU, 0, Math.PI / 2), glossMat(hatCol ?? 0xffc531, { rough: 0.3 })); h.position.y = 1.46; h.scale.y = 0.75; body.add(h);
    const brim = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 48), glossMat(hatCol ?? 0xffc531, { rough: 0.3 })); brim.position.y = 1.46; body.add(brim);
  } else if (o.hat === 'party') {
    const h = mesh(new THREE.ConeGeometry(0.28, 0.6, 40), clayMat(hatCol)); h.position.y = 1.72; h.rotation.z = 0.15; body.add(h);
    ball(0.08, clayMat(0xffffff), -0.04, 2.04, 0, body);
  } else if (o.hat === 'cap') {
    const h = mesh(new THREE.SphereGeometry(0.49, 48, 24, 0, TAU, 0, Math.PI / 2), clayMat(hatCol)); h.position.y = 1.4; h.scale.y = 0.7; body.add(h);
    const bill = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 32, 1, false, -Math.PI / 2, Math.PI), clayMat(hatCol)); bill.position.set(0, 1.42, 0.3); bill.scale.set(1, 1, 1.4); body.add(bill);
  }
  if (o.tuft) { const t1 = capsule(0.05, 0.16, clayMat(o.tuft), body); t1.position.set(0, 1.5, 0.05); t1.rotation.z = 0.4; const t2 = capsule(0.05, 0.12, clayMat(o.tuft), body); t2.position.set(0.06, 1.5, 0.08); t2.rotation.z = -0.5; }
  if (o.scarf) { const s = mesh(new THREE.TorusGeometry(0.44, 0.09, 16, 64), clayMat(o.scarf)); s.rotation.x = Math.PI / 2; s.position.y = 0.98; body.add(s); }
  if (o.glasses) { const gm = clayMat(0x1a1f3d, { rough: 0.3 }); for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.12, 0.02, 10, 40), gm); r.position.set(s * 0.17, 1.28, 0.47); body.add(r); } }
  if (o.ears) {
    const em = clayMat(o.earCol ?? o.body ?? 0xff7a59), im = clayMat(0xffb3c1);
    for (const s of [-1, 1]) {
      if (o.ears === 'cat') { const e = mesh(new THREE.ConeGeometry(0.16, 0.32, 32), em); e.position.set(s * 0.26, 1.5, 0); e.rotation.z = -s * 0.35; body.add(e); }
      else { const r = o.ears === 'mouse' ? 0.22 : 0.15; const e = ball(r, em, s * 0.32, 1.48, -0.02, body); e.scale.z = r * 0.45; const i2 = ball(r * 0.65, im, s * 0.32, 1.48, 0.04, body); i2.scale.z = r * 0.2; }
    }
  }
  let tail = null;
  if (o.tail) { tail = new THREE.Group(); tail.position.set(0, 0.6, -0.42); body.add(tail); const tl = capsule(0.07, o.tail, clayMat(o.tailCol ?? o.body ?? 0xff7a59), tail); tl.position.y = o.tail / 2 + 0.05; }
  const arm = (s) => {
    const p = new THREE.Group(); p.position.set(s * 0.46, 1.0, 0); body.add(p);
    const a = capsule(0.085, 0.36, lm, p); a.position.y = -0.24;
    ball(0.11, clayMat(o.hand ?? 0xffd45e), 0, -0.48, 0, p);
    return p;
  };
  const leg = (s) => {
    const p = new THREE.Group(); p.position.set(s * 0.2, 0.42, 0); root.add(p);
    const l = capsule(0.1, 0.18, clayMat(o.legCol ?? 0x26306b), p); l.position.y = -0.14;
    const f = capsule(0.12, 0.16, clayMat(o.feet ?? 0xf4f7ff, { rough: 0.4 }), p); f.rotation.x = Math.PI / 2; f.position.set(0, -0.3, 0.06);
    return p;
  };
  return { root, body, armL: arm(-1), armR: arm(1), legL: leg(-1), legR: leg(1), eyes, lids, smile, oMouth, frown, tail, o };
}
// pose a bean for time t. a: { walk (0..1 stride amount), speed, wave: 'L'|'R', armsUp, point: 'L'|'R', squash, lean, look: [x, y],
//   mood: 'smile'|'o'|'sad', sleepy (0..1), seed, hop, shiver }
function poseBlob(b, t, a = {}) {
  const sp = a.walk ?? 0, ph = t * (a.speed ?? 8.5);
  const sq = (a.squash ?? 0) + Math.sin(ph * 2) * 0.05 * sp;
  b.body.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
  b.body.rotation.z = Math.sin(ph) * 0.1 * sp + (a.tilt ?? 0) + (a.shiver ? Math.sin(t * 70) * 0.03 * a.shiver : 0);
  b.body.rotation.x = (a.lean ?? 0) + 0.12 * sp;
  b.body.position.y = Math.abs(Math.sin(ph)) * 0.05 * sp + (a.hop ?? 0);
  const up = a.armsUp ?? 0, fl = a.flail ? Math.sin(t * 22) * 0.6 * a.flail : 0;
  b.armL.rotation.set(Math.sin(ph) * 0.5 * sp, 0, -0.25 - up * 2.2 + fl);
  b.armR.rotation.set(-Math.sin(ph) * 0.5 * sp, 0, 0.25 + up * 2.2 - fl);
  const wave = Math.sin(t * 14) * 0.35;
  if (a.wave === 'R') b.armR.rotation.z = 2.5 + wave; if (a.wave === 'L') b.armL.rotation.z = -2.5 - wave;
  if (a.point === 'R') b.armR.rotation.set(-1.4, 0, 0.5); if (a.point === 'L') b.armL.rotation.set(-1.4, 0, -0.5);
  if (a.hold) { b.armL.rotation.set(-1.2, 0, 0.35); b.armR.rotation.set(-1.2, 0, -0.35); }
  b.legL.rotation.x = Math.sin(ph) * 0.6 * sp; b.legR.rotation.x = -Math.sin(ph) * 0.6 * sp;
  if (b.tail) b.tail.rotation.x = -0.7 + Math.sin(t * 5) * 0.2;
  const lk = a.look ?? [0, 0];
  b.eyes.forEach((e) => { e.p.position.x = lk[0] * 0.04; e.p.position.y = -0.01 + lk[1] * 0.04; e.g.scale.setScalar(a.mood === 'o' ? 1.18 : 1); });
  const close = Math.max(blink(t, a.seed ?? 0), a.sleepy ?? 0);
  b.lids.forEach((l) => { l.visible = close > 0.02; l.rotation.x = -Math.PI / 2 + close * Math.PI / 2 - 0.05; });
  const m = a.mood ?? 'smile';
  b.smile.visible = m === 'smile'; b.oMouth.visible = m === 'o'; b.frown.visible = m === 'sad';
}

// ---------------------------------------------------------------- 2D UI

function pin(p) { const q = (Array.isArray(p) ? v3(...p) : p.clone()).project(CY.cam); return [((q.x + 1) / 2) * W, ((1 - q.y) / 2) * H]; }
function tag(ctx, str, x, y, k, bg = '#ffffff', fg = NAVY, size = 50) {
  if (k <= 0.001) return;
  ctx.save(); ctx.font = `400 ${size}px 'Archivo Black'`; const w = ctx.measureText(str).width + size * 1.3, h = size * 1.7;
  x = Math.min(Math.max(x, w / 2 + 20), W - w / 2 - 20);
  ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = clamp(k * 1.5);
  ctx.fillStyle = 'rgba(30,30,80,0.2)'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2 + 9, w, h, h / 2); ctx.fill();
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, size * 0.05); ctx.restore();
}
// tag pinned to a 3D point, popping in at t0 and out at t1
function pinTag(ctx, t, p, str, t0, t1 = 1e9, o = {}) {
  const k = popIn(t, t0, 2.6, 0.5) * (1 - prog(t, t1 - 0.15, t1));
  const [x, y] = pin(p); tag(ctx, str, x + (o.dx ?? 0), y + (o.dy ?? -40), k, o.bg, o.fg, o.size);
}
// big stacked headline, lines spring in one by one; o: { y, size, cols, out }
function headline(ctx, t, lines, t0, t1, o = {}) {
  const out = prog(t, t1 - 0.2, t1, ease.in); if (t < t0 || out >= 1) return;
  const size = o.size ?? 112, y0 = o.y ?? 300;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `400 ${size}px 'Archivo Black'`;
  lines.forEach((s, i) => {
    const a = popIn(t, t0 + i * 0.12, 2.4, 0.55); if (a <= 0) return;
    const w = ctx.measureText(s).width, k = Math.min(1, 980 / w);
    ctx.save(); ctx.translate(540, y0 + i * size * 1.08 - out * 50); ctx.scale(k * (0.6 + 0.4 * a), k * (0.6 + 0.4 * a)); ctx.globalAlpha = clamp(a * 1.4) * (1 - out);
    ctx.fillStyle = 'rgba(25,30,80,0.28)'; ctx.fillText(s, 5, 12);
    ctx.lineWidth = size * 0.16; ctx.lineJoin = 'round'; ctx.strokeStyle = NAVY; ctx.strokeText(s, 0, 0);
    ctx.fillStyle = (o.cols && o.cols[i]) || '#ffffff'; ctx.fillText(s, 0, 0);
    ctx.restore();
  });
  ctx.restore();
}
// rubber stamp that slams in (big, rotated)
function stamp(ctx, t, str, x, y, t0, t1 = 1e9, o = {}) {
  const a = popIn(t, t0, 3.2, 0.45) * (1 - prog(t, t1 - 0.15, t1)); if (a <= 0.001) return;
  const size = o.size ?? 90;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? -0.1); const s = 2.2 - 1.2 * Math.min(1, a); ctx.scale(s, s); ctx.globalAlpha = clamp(a * 2);
  ctx.font = `400 ${size}px 'Archivo Black'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(str).width + size * 0.9, h = size * 1.5;
  ctx.fillStyle = o.bg ?? '#ffffff'; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, size * 0.25); ctx.fill();
  ctx.lineWidth = size * 0.1; ctx.strokeStyle = o.col ?? '#e5484d'; ctx.stroke();
  ctx.fillStyle = o.col ?? '#e5484d'; ctx.fillText(str, 0, size * 0.05);
  ctx.restore();
}
// thought / speech bubble with an icon or text
function bubble(ctx, t, x, y, t0, t1, draw, o = {}) {
  const a = popIn(t, t0, 2.4, 0.55) * (1 - prog(t, t1 - 0.15, t1)); if (a <= 0.001) return;
  const r = o.r ?? 110;
  ctx.save(); ctx.translate(x, y); ctx.scale(a, a);
  ctx.fillStyle = 'rgba(30,30,80,0.18)'; ctx.beginPath(); ctx.arc(6, 12, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  [[-r * 0.55, r * 1.05, r * 0.16], [-r * 0.8, r * 1.4, r * 0.09]].forEach(([a2, b, rr]) => { ctx.beginPath(); ctx.arc(a2 * (o.flip ? -1 : 1), b, rr, 0, TAU); ctx.fill(); });
  draw(ctx, r);
  ctx.restore();
}
// big number / word that counts or pops (for stats)
function bigText(ctx, t, str, x, y, t0, t1 = 1e9, o = {}) {
  const a = popIn(t, t0, 2.6, 0.5) * (1 - prog(t, t1 - 0.15, t1)); if (a <= 0.001) return;
  const size = o.size ?? 150;
  ctx.save(); ctx.translate(x, y); ctx.scale(a, a); ctx.rotate(o.rot ?? 0); ctx.font = `400 ${size}px 'Archivo Black'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(25,30,80,0.28)'; ctx.fillText(str, 6, 14);
  ctx.lineWidth = size * 0.15; ctx.lineJoin = 'round'; ctx.strokeStyle = NAVY; ctx.strokeText(str, 0, 0);
  ctx.fillStyle = o.col ?? SUN; ctx.fillText(str, 0, 0);
  ctx.restore();
}

// captions: words spring in as spoken, spoken word in yellow, on a navy pill
function cyCaption(ctx, t) {
  const ch = SCN.chunks.find((c) => t >= c.s - 0.06 && t < c.e + 0.12); if (!ch) return;
  const out = prog(t, ch.e - 0.02, ch.e + 0.12, ease.in), size = Math.min(SPEC.captionSize ?? 90, 92);
  ctx.save(); ctx.font = `400 ${size}px 'Archivo Black'`;
  const toks = ch.words.map((w) => w.w.replace(/["“”]/g, '').toUpperCase()), ws = toks.map((q) => ctx.measureText(q).width), sp = size * 0.28;
  const tot = ws.reduce((a, b) => a + b, 0) + sp * (toks.length - 1), k = Math.min(1, 900 / tot);
  ctx.translate(W / 2, 1585 - out * 24); ctx.scale(k, k); ctx.globalAlpha = 1 - out; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(38,48,107,0.82)'; ctx.beginPath(); ctx.roundRect(-tot / 2 - size * 0.45, -size * 0.75, tot + size * 0.9, size * 1.5, size * 0.75); ctx.fill();
  let x = -tot / 2;
  toks.forEach((q, i) => {
    const w = ch.words[i], a = spring(t, w.s - 0.08, 3.2, 0.62), now = t >= w.s - 0.03 && t < (ch.words[i + 1]?.s ?? ch.e);
    ctx.save(); ctx.globalAlpha *= clamp(a * 1.4); ctx.translate(x + ws[i] / 2, (1 - a) * size * 0.45); ctx.scale(0.9 + 0.1 * a, 0.9 + 0.1 * a);
    ctx.fillStyle = now ? SUN : '#fff'; ctx.fillText(q, -ws[i] / 2, 0); ctx.restore();
    x += ws[i] + sp;
  });
  ctx.restore();
}

// clay-blob wipe: a wobbly disc covers the last WP s of a scene, a growing hole uncovers the next
const WP = 0.16;
function blobPath(ctx, r, t) {
  ctx.moveTo(540 + r, 960);
  for (let i = 1; i <= 64; i++) { const a = (i / 64) * TAU, rr = r * (1 + 0.06 * Math.sin(a * 5 + t * 9) + 0.04 * Math.sin(a * 3 - t * 6)); ctx.lineTo(540 + Math.cos(a) * rr, 960 + Math.sin(a) * rr); }
  ctx.closePath();
}
function drawWipe(ctx, sc, t) {
  const i = CY.scenes.indexOf(sc), nx = CY.scenes[i + 1], R = 1250;
  ctx.save(); ctx.fillStyle = CYKIT.wipe ?? NAVY;
  if (nx && nx.tr !== 'cut' && t > nx.T.at - WP) { const k = ease.in(inv(nx.T.at - WP, nx.T.at, t)); ctx.beginPath(); blobPath(ctx, R * k, t); ctx.fill(); }
  else if (i > 0 && sc.tr !== 'cut' && t < sc.T.at + WP) { const k = ease.out(inv(sc.T.at, sc.T.at + WP, t)); ctx.beginPath(); ctx.rect(0, 0, W, H); blobPath(ctx, R * k + 1, t); ctx.fill('evenodd'); }
  ctx.restore();
}

// ---------------------------------------------------------------- renderer

function world(name) { const g = new THREE.Group(); g.visible = false; CY.scene.add(g); CY.worlds[name] = g; return g; }
CY.world = world;

function buildRenderer() {
  const glc = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  THREE.ColorManagement.legacyMode = false;
  r.setPixelRatio(1); r.setSize(CY.stage.width, CY.stage.height, false); r.setClearColor(0x000000, 0);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  CY.r = r; CY.scene = new THREE.Scene(); CY.cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 200);
  // soft studio environment for reflections
  const env = new THREE.Scene(), eg = new THREE.SphereGeometry(10, 32, 16), ec = [];
  for (let i = 0; i < eg.attributes.position.count; i++) { const y = eg.attributes.position.getY(i) / 10, c = new THREE.Color().lerpColors(new THREE.Color(0xffd9c2), new THREE.Color(0xbfe3ff), y * 0.5 + 0.5); ec.push(c.r, c.g, c.b); }
  eg.setAttribute('color', new THREE.Float32BufferAttribute(ec, 3));
  env.add(new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); panel.position.set(3, 6, 4); panel.lookAt(0, 0, 0); env.add(panel);
  CY.scene.environment = new THREE.PMREMGenerator(r).fromScene(env, 0.04).texture;
  CY.hemi = new THREE.HemisphereLight(0xdcefff, 0xffd8c8, 0.55); CY.scene.add(CY.hemi);
  const sun = new THREE.DirectionalLight(0xfff2e2, 1.6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 6; CY.scene.add(sun); CY.scene.add(sun.target); CY.sun = sun;
  CY.rim = new THREE.DirectionalLight(0xc9e4ff, 0.6); CY.scene.add(CY.rim); CY.scene.add(CY.rim.target);
}

function stateAt(t) {
  const sc = sceneAt(CY.scenes, t), def = CYKIT.scenes[sc.type], lt = t - sc.T.at, u = inv(sc.T.at, sc.T.end, t);
  const st = def.frame(sc, t, lt, u);
  return { sc, def, st };
}
function renderAt(t) {
  const ctx = CY.ctx, { sc, def, st } = stateAt(t);
  for (const [n, g] of Object.entries(CY.worlds)) g.visible = n === st.world;
  const c = st.cam, look = v3(...c.look), sh = st.shake ?? 0;
  CY.cam.fov = c.fov ?? 40; CY.cam.updateProjectionMatrix();
  CY.cam.position.set(c.pos[0] + Math.sin(t * 61) * sh, c.pos[1] + Math.cos(t * 47) * sh, c.pos[2] + Math.sin(t * 53 + 1) * sh * 0.5);
  CY.cam.lookAt(look); if (c.roll) CY.cam.rotateZ(c.roll);
  CY.sun.position.copy(look).add(v3(4, 9, 6)); CY.sun.target.position.copy(look); CY.sun.intensity = st.sun ?? 1.6;
  CY.rim.position.copy(look).add(v3(-6, 4, -6)); CY.rim.target.position.copy(look);
  if (st.hemi) { CY.hemi.color.set(st.hemi[0]); CY.hemi.groundColor.set(st.hemi[1]); } else { CY.hemi.color.set(0xdcefff); CY.hemi.groundColor.set(0xffd8c8); }
  CY.hemi.intensity = st.hemiI ?? 0.55;
  CY.r.toneMappingExposure = st.exposure ?? 0.9;
  ctx.setTransform(CY.stage.width / W, 0, 0, CY.stage.height / H, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const bg = st.bg ?? ['#8fc6f2', '#ffe1d2'], g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (st.bgDraw) st.bgDraw(ctx, t);
  CY.r.render(CY.scene, CY.cam);
  ctx.drawImage(CY.r.domElement, 0, 0, W, H);
  if (def.ui) def.ui(ctx, sc, t, st);
  if (CYKIT.hook && t < CYKIT.hook.T + 0.3) headline(ctx, t, CYKIT.hook.lines, CYKIT.hook.at ?? 0.05, CYKIT.hook.T, { cols: CYKIT.hook.cols, size: CYKIT.hook.size, y: CYKIT.hook.y });
  cyCaption(ctx, t);
  drawWipe(ctx, sc, t);
}
// motion blur: average samples across the shutter (fraction of a frame)
function renderFrame(t) {
  const mb = SPEC && SPEC.motionBlur, n = params.get('mb') === '0' || !mb ? 1 : mb.samples || 4;
  if (n <= 1) return renderAt(t);
  if (!CY.acc) { CY.acc = document.createElement('canvas'); CY.acc.width = CY.stage.width; CY.acc.height = CY.stage.height; }
  const a = CY.acc.getContext('2d'), sh = (mb.shutter ?? 0.5) / FPS;
  for (let k = 0; k < n; k++) { renderAt(Math.max(0, t + ((k + 0.5) / n - 0.5) * sh)); a.globalAlpha = 1 / (k + 1); a.drawImage(CY.stage, 0, 0); }
  CY.ctx.setTransform(1, 0, 0, 1, 0, 0); CY.ctx.globalAlpha = 1; CY.ctx.drawImage(CY.acc, 0, 0);
}
window.renderFrame = renderFrame;

// ---------------------------------------------------------------- boot

function initShort(spec, words) {
  initWords(spec, words);
  CY.scenes = sceneList(spec.scenes);
  CYKIT.build(CY);
  CY.scenes.forEach((sc, i) => {
    const def = CYKIT.scenes[sc.type];
    if (!def) throw new Error(`unknown clay scene type "${sc.type}"`);
    for (const f of def.cues || []) if (sc[f] != null) sc.T[f] = cue(sc[f]);
    if (def.prep) def.prep(sc);
    if (def.sfx) def.sfx(sc, sfx);
    if (i > 0 && sc.tr !== 'cut') sfx('whoosh', sc.T.at - 0.12);
    mark(sc.T.at, 0.4);
  });
  if (CYKIT.hook) CYKIT.hook.T = cue(CYKIT.hook.until);
  if (CYKIT.sfx) CYKIT.sfx(sfx);
  SCN.chunks = captionChunks(spec.captionWords || 3, spec.captionChars || 14);
  SCN.start = CY.scenes[1]?.T.at ?? 0;
  sfx('endhit', END_HIT);
}
window.reviewTimes = () => CY.scenes.flatMap((s) => (CYKIT.scenes[s.type].review ? CYKIT.scenes[s.type].review(s) : [s.T.at + 0.6, (s.T.at + s.T.end) / 2]))
  .map((t) => +Math.min(t, DURATION - 0.05).toFixed(2));

async function boot() {
  CY.stage = document.getElementById('stage');
  CY.stage.width = RENDER_W; CY.stage.height = Math.round((RENDER_W * H) / W);
  CY.ctx = CY.stage.getContext('2d');
  await Promise.all(["400 96px 'Archivo Black'", "800 40px 'Inter'", "400 60px 'Caveat Brush'"].map((f) => document.fonts.load(f, 'AaBb?!')));
  const [spec, words] = await Promise.all([fetch('short/short.json').then((r) => r.json()), fetch('short/audio/words.json').then((r) => r.json())]);
  await new Promise((ok, fail) => {
    const el = document.createElement('script'); el.src = `js/cy-${spec.kit}.js`;
    el.onload = ok; el.onerror = () => fail(new Error(`kit script ${el.src} failed to load`)); document.head.appendChild(el);
  });
  buildRenderer();
  initShort(spec, words);
  renderFrame(0.5);  // compile every shader before the first real frame
  for (const sc of CY.scenes) renderAt(sc.T.at + 0.3);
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
