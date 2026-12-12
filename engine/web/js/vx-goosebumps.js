// "Goosebumps Are a Ghost" (shorts/goosebumps): voxel game diorama.
// Worlds: skin     a patch of arm skin (instanced columns) with tiny hairs that stand up as goosebumps swell around them; a cute
//                  furry ghost of an ancestor floats above (hook) and a ghost fur coat outlines the end
//         section  a skin cutaway: one hair in its follicle, the arrector pili muscle that contracts and pulls the hair upright,
//                  a nerve that fires, the bump that rises on top
//         cat      a ginger voxel cat in the snow: its fur stands up and traps warm air; scared, it puffs to twice its size
//         human    a blocky furry ancestor whose fur falls away (the muscles stay, glowing); a lab mouse whose fur grows thicker
// Fur is instanced strands: furStrands() places one strand per surface point, blending from lying flat to standing on the normal.
'use strict';

(() => {
  const SKW = v3(0, 0, 0), SE = v3(300, 0, 0), CA = v3(600, 0, 0), HU = v3(900, 0, 0);
  const T = {}, O = {};
  const UP = v3(0, 1, 0), Q = new THREE.Quaternion(), E = new THREE.Euler(), D = new THREE.Vector3();

  // ------------------------------------------------------------ fur
  // pts: [{ p: Vector3, n: Vector3 (outward), f: Vector3 (lying direction, tangent) }]
  function furStrands(parent, pts, color, size = 1) {
    const v = new Vox(); v.set(0, 0, 0, color);
    const ps = voxInstanced(v, pts.length, { size: 1, noAO: true }); parent.add(ps);
    ps.userData.pts = pts; ps.userData.size = size; ps.userData.n = pts.length;
    tintParticles(ps, [color, new THREE.Color(color).multiplyScalar(0.8).getHex(), new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.25).getHex()]);
    return ps;
  }
  // stand 0 (flat) - 1 (on end), len world units, drop: per-strand fall progress 0-1 (lost fur)
  function furPose(ps, t, stand, len, o = {}) {
    const pts = ps.userData.pts, w = ps.userData.size * 0.32, n = Math.round(pts.length * clamp(o.k ?? 1));
    for (let i = 0; i < n; i++) {
      const { p, n: nn, f } = pts[i], s = clamp(stand + (H1(i, 7) - 0.5) * 0.2), wob = Math.sin(t * 3 + i) * 0.05;
      D.copy(f).lerp(nn, s).normalize(); D.x += wob; D.normalize();
      Q.setFromUnitVectors(UP, D); E.setFromQuaternion(Q);
      const L = len * (0.75 + H1(i, 3) * 0.5);
      let x = p.x + D.x * L / 2, y = p.y + D.y * L / 2, z = p.z + D.z * L / 2, sc = 1;
      if (o.drop) { const dk = clamp((o.drop - H1(i, 9) * 0.6) / 0.4); if (dk > 0) { y -= dk * dk * 30; x += (H1(i, 4) - 0.5) * dk * 8; z += (H1(i, 5) - 0.5) * dk * 8; sc = 1 - dk; E.x += dk * 6; } }
      ps.userData.put(i, [x, y, z], [E.x, E.y, E.z], [w * sc, L * sc, w * sc]);
    }
    ps.userData.count(n);
  }
  // surface points on an ellipsoid (centre c, radii r), fur lying back along -z (towards the tail)
  function ellipsoidPts(c, r, n, seed = 0, keep = () => true) {
    const out = [];
    for (let i = 0; out.length < n && i < n * 6; i++) {
      const u = H1(i, 11 + seed) * 2 - 1, a = H1(i, 12 + seed) * TAU, s = Math.sqrt(1 - u * u);
      const dir = v3(s * Math.cos(a), u, s * Math.sin(a));
      const p = v3(c.x + dir.x * r.x, c.y + dir.y * r.y, c.z + dir.z * r.z);
      if (!keep(p, dir)) continue;
      const nn = v3(dir.x / r.x, dir.y / r.y, dir.z / r.z).normalize();
      const f = v3(0, -0.3, -1).addScaledVector(nn, -v3(0, -0.3, -1).dot(nn)).normalize();
      out.push({ p, n: nn, f });
    }
    return out;
  }

  // ------------------------------------------------------------ skin patch
  const SW = 40, SD = 26, HS = 5;    // columns; hair every HS cells
  function buildSkin() {
    const w = world('skin', new THREE.Group());
    O.cells = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), SW * SD);
    O.cells.frustumCulled = false; O.cells.castShadow = true; O.cells.receiveShadow = true; w.add(O.cells);
    for (let i = 0; i < SW * SD; i++) O.cells.setColorAt(i, new THREE.Color(1, 1, 1));
    O.hairPts = [];
    for (let x = 2; x < SW; x += HS) for (let z = 2; z < SD; z += HS) { const px = x - SW / 2 + 0.5 + ((z / HS) % 2) * 2, pz = z - SD / 2 + 0.5; O.hairPts.push({ p: v3(px, 1, pz), n: v3(0, 1, 0), f: v3(0.95, 0.3, 0).normalize() }); }
    O.hair = furStrands(w, O.hairPts, 0x5a3a24, 0.8);
    const g = new Vox();
    g.sphere(0, 0, 0, 6, 0xf4f8ff, 0, 1.1); g.box(-6, -8, -6, 6, 0, 6, (x, y, z) => ((x * x + z * z) <= 36 ? 0xf4f8ff : null));
    for (let x = -6; x <= 6; x += 3) g.box(x, -10, -1, x + 1, -8, 1, 0xf4f8ff);
    g.box(-3, 1, 6, -2, 3, 6, 0x1b1640); g.box(2, 1, 6, 3, 3, 6, 0x1b1640); g.box(-1, -2, 6, 1, -1, 6, 0x1b1640);
    O.ghost = voxMesh(g, { size: 0.8, transparent: true, opacity: 0.85 }); w.add(O.ghost);
    O.ghostFur = furStrands(w, ellipsoidPts(v3(0, 0, 0), v3(5, 5.5, 5), 160, 1, (p) => p.y > -1), 0xc8a070, 0.9);
    O.ghostFurG = new THREE.Group(); w.add(O.ghostFurG); O.ghostFurG.add(O.ghostFur);
    O.cold = vxParticles(w, 120, 0xd8f0ff, 1.6, 0.35);
    O.notes = vxParticles(w, 16, 0xffd23f, 2.2, 1.0);
  }
  function animSkin(t, bumpK) {
    const m = new THREE.Matrix4(), c = new THREE.Color(), base = col3(0xf2c29b), dark = col3(0xe0a27c), hi = col3(0xffd8bc);
    let i = 0;
    for (let x = 0; x < SW; x++) for (let z = 0; z < SD; z++) {
      const px = x - SW / 2 + 0.5, pz = z - SD / 2 + 0.5;
      let b = 0;
      for (const hp of O.hairPts) { const d2 = (px - hp.p.x) ** 2 + (pz - hp.p.z) ** 2; if (d2 < 9) b = Math.max(b, Math.exp(-d2 / 2.2)); }
      const h = 2 + 0.15 * Math.sin(px * 0.7 + pz * 0.4) + b * 2.4 * bumpK;
      m.makeScale(1, h, 1); m.setPosition(px, h / 2 - 1.5, pz); O.cells.setMatrixAt(i, m);
      c.copy(base).lerp(b * bumpK > 0.3 ? hi : dark, b * bumpK * 0.6 + (hash(x * 7 + z * 13) - 0.5) * 0.1); O.cells.setColorAt(i++, c);
    }
    O.cells.instanceMatrix.needsUpdate = true; O.cells.instanceColor.needsUpdate = true;
    for (const hp of O.hairPts) { let b = 1; hp.p.y = 0.5 + b * 2.4 * bumpK; }
    furPose(O.hair, t, bumpK * 0.9, 3.4);
  }

  // ------------------------------------------------------------ section (one follicle)
  function buildSection() {
    const w = world('section', new THREE.Group()); w.position.copy(SE);
    const v = new Vox();
    for (let x = -22; x <= 22; x++) for (let z = -8; z <= 0; z++) for (let y = -24; y <= 0; y++) {
      if (Math.hypot(x - 2, y + 9) < 2.2 && z > -3 && z < 3) continue;   // follicle channel
      v.set(x, y, z, y > -3 ? (y === 0 ? 0xffd8bc : 0xf2b896) : y > -16 ? (hash(x * 3 + y * 5 + z) < 0.5 ? 0xf08a9a : 0xe87a8c) : (hash(x + y * 7 + z * 3) < 0.5 ? 0xffe08a : 0xf4d070));
    }
    for (let k = 0; k < 14; k++) v.set(-10 + k * 0.4, -12 - Math.sin(k * 0.6) * 2, 0, 0xc83a4a);
    w.add(voxMesh(v));
    const f = new Vox(); for (let k = 0; k <= 16; k++) f.sphere(Math.round(2 + k * 0.5), Math.round(-14 + k * 0.85), 0, 2.1, 0xb86a6a); f.sphere(2, -16, 0, 3, 0xd8806a);
    O.follicle = voxMesh(f); w.add(O.follicle);
    O.hairG = new THREE.Group(); O.hairG.position.set(2, -14, 0); w.add(O.hairG);
    const h = new Vox(); for (let y = 0; y <= 34; y++) h.box(-1, y, -1, 0, y, 0, y % 5 ? 0x2a1810 : 0x4a2c1c); h.sphere(0, 0, 0, 2, 0x5a3424);
    O.hairS = voxMesh(h, { size: 0.9 }); O.hairG.add(O.hairS);
    O.muscleG = new THREE.Group(); O.muscleG.position.set(-9, -3, 0); w.add(O.muscleG);
    const mu = new Vox(); for (let k = 0; k <= 10; k++) mu.box(k, -Math.round(k * 0.55) - 1, -1, k, -Math.round(k * 0.55), 1, k % 2 ? 0xff3a5a : 0xe02848, 0);
    O.muscle = voxMesh(mu, { size: 1 }); O.muscleG.add(O.muscle);
    const nv = new Vox(); nv.line([-22, -20, 2], [-14, -10, 2], 0xffd23f, 0, 1.8); nv.line([-14, -10, 2], [-9, -4, 2], 0xffd23f, 0, 1.8);
    w.add(voxMesh(nv));
    O.bumpTop = new THREE.Group(); const bt = new Vox(); bt.box(-4, 0, -8, 6, 1, 0, (x, y, z) => (Math.abs(x - 1) + Math.abs(z) * 0.2 < 6 ? 0xffd8bc : null)); O.bumpTop.add(voxMesh(bt)); O.bumpTop.position.set(0, 0, 0); w.add(O.bumpTop);
    O.fire = vxParticles(w, 20, 0xfff4b0, 3, 0.8);
    O.secCold = vxParticles(w, 80, 0xd8f0ff, 1.6, 0.4);
  }
  function animSection(t, k) {
    O.hairG.rotation.z = lerp(-1.05, -0.12, k);                   // lying ~60 deg, then upright
    O.muscle.scale.set(lerp(1, 0.62, k), lerp(1, 1.5, k), 1); O.muscleG.position.set(-9 + 3 * k, -3 - 0.5 * k, 0);
    O.bumpTop.position.y = k * 1.6;
    for (let i = 0; i < 20; i++) { const lt = ((t * 1.5 + i / 20) % 1); O.fire.userData.put(i, [lerp(-22, -9, lt), lerp(-20, -4, lt), 2], [0, 0, 0], 1); }
    O.fire.userData.count(k > 0.05 ? 20 : 0);
    fallField(O.secCold, t, [-24, 24, -10, 10, 40, 1], k, { speed: 6, size: 0.4 });
  }

  // ------------------------------------------------------------ cat
  function buildCat() {
    const w = world('cat', new THREE.Group()); w.position.copy(CA);
    const isl = voxIsland({ R: 28, top: [0xf3f7ff, 0xe2eaf8], mid: [0x8a6a50, 0x6f5440], bumps: 0.6, seed: 9 });
    for (const [x, z, h] of [[-20, -10, 14], [18, -14, 16], [21, 8, 11]]) voxTree(isl.v, x, isl.topAt(x, z), z, h, [0x2e7050, 0xf3f7ff]);
    w.add(voxMesh(isl.v));
    O.catG = new THREE.Group(); O.catG.position.set(0, 2, 0); w.add(O.catG);
    const c = new Vox(), G = 0xf0a050, G2 = 0xd88438;
    c.sphere(0, 6, 0, 5, (x, y, z) => ((z + 40) % 4 < 2 ? G : G2), 0, 1); c.box(-3, 0, -3, 3, 5, 3, null);
    for (const [x, z] of [[-3, 3], [3, 3], [-3, -4], [3, -4]]) c.box(x - 1, 0, z - 1, x, 3, z, G);
    c.sphere(0, 10, 6, 3.6, G); c.box(-3, 13, 5, -2, 15, 6, G); c.box(2, 13, 5, 3, 15, 6, G); c.set(-2, 14, 6, 0xffb0c0); c.set(2, 14, 6, 0xffb0c0);
    c.box(-2, 10, 9, -1, 11, 9, 0x2a2a20); c.box(1, 10, 9, 2, 11, 9, 0x2a2a20); c.set(-1, 11, 9, 0xffffff); c.set(2, 11, 9, 0xffffff); c.set(0, 9, 10, 0xff7f9a);
    O.catBody = voxMesh(c, { size: 0.9 }); O.catG.add(O.catBody);
    O.tail = new THREE.Group(); O.tail.position.set(0, 6 * 0.9, -5 * 0.9); O.catG.add(O.tail);
    const tl = new Vox(); for (let k = 0; k < 9; k++) tl.sphere(0, k, -Math.round(k * 0.3), 1.1, k % 3 ? G : G2); O.tail.add(voxMesh(tl, { size: 0.9 }));
    O.catFur = furStrands(O.catG, ellipsoidPts(v3(0, 6 * 0.9, 0), v3(4.6, 4.4, 4.9), 420, 2, (p) => p.y > 2.6), 0xf0a050, 1.0);
    O.tailFur = furStrands(O.tail, Array.from({ length: 60 }, (_, i) => { const k = (i % 20) / 20 * 8 * 0.9, a = H1(i, 1) * TAU; return { p: v3(Math.cos(a) * 0.9, k, -k * 0.3 + Math.sin(a) * 0.9), n: v3(Math.cos(a), 0, Math.sin(a)), f: v3(0, 1, -0.3).normalize() }; }), 0xf0a050, 1.0);
    O.warm = vxParticles(w, 60, 0xffb060, 1.6, 0.45); O.chill = vxParticles(w, 120, 0xd8f0ff, 1.5, 0.35);
  }
  function animCat(t, stand, len, puff) {
    furPose(O.catFur, t, stand, len); furPose(O.tailFur, t, stand, len);
    O.catBody.scale.setScalar(1 + puff * 0.15); O.catG.position.y = 2 + puff * 1.2; O.catBody.rotation.x = 0;
    O.tail.rotation.x = lerp(-0.8, 0.3, puff) + Math.sin(t * 2) * 0.15 * (1 - puff);
    O.catG.rotation.y = 0.5 + Math.sin(t * 0.7) * 0.15;
  }

  // ------------------------------------------------------------ human + mouse
  function buildHuman() {
    const w = world('human', new THREE.Group()); w.position.copy(HU);
    const v = new Vox();
    v.box(-40, -2, -24, 40, -1, 24, (x, y, z) => ((Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? 0x6a5acd : 0x5f50c0));
    v.box(-40, 0, -24, 40, 40, -24, (x, y) => (y % 6 === 0 ? 0x4a3fa0 : 0x554ab0));
    w.add(voxMesh(v));
    O.man = voxChar({ shirt: 0x4db8ff, pants: 0x2e3550, hair: 0x2a1a10 });
    O.manG = new THREE.Group(); O.manG.add(O.man.root); O.manG.scale.setScalar(1.6); w.add(O.manG);
    const S = O.man.S, pts = [];
    for (let i = 0; i < 520; i++) {     // a shaggy shell around torso, arms and legs (in man-root space)
      const part = i % 5, a = H1(i, 1) * TAU, hgt = H1(i, 2);
      let p, n;
      if (part < 2) { p = v3(Math.cos(a) * 2.6, (8 + hgt * 9) * S, Math.sin(a) * 1.6); n = v3(Math.cos(a), 0.2, Math.sin(a)); }
      else if (part === 2) { const sx = H1(i, 3) < 0.5 ? -1 : 1; p = v3(sx * 5.5 * S + Math.cos(a) * 0.8, (8.5 + 9 - hgt * 7) * S, Math.sin(a) * 0.8); n = v3(Math.cos(a) + sx, 0, Math.sin(a)); }
      else if (part === 3) { const sx = H1(i, 3) < 0.5 ? -1 : 1; p = v3(sx * 2 * S + Math.cos(a) * 0.9, hgt * 7 * S, Math.sin(a) * 1.1); n = v3(Math.cos(a), 0, Math.sin(a)); }
      else { p = v3(Math.cos(a) * 2.2, (17.5 + hgt * 3.5) * S, Math.sin(a) * 2.2); n = v3(Math.cos(a), 0.6, Math.sin(a)); }
      n.normalize(); pts.push({ p, n, f: v3(0, -1, 0).addScaledVector(n, 0.3).normalize() });
    }
    O.manFur = furStrands(O.manG, pts, 0x8a5a30, 0.9);
    const mk = new Vox(); for (const [x, y] of [[-5.5, 14], [5.5, 14], [-1.5, 12], [1.5, 15], [-1.5, 5], [1.5, 4], [-5.5, 11], [5.5, 11]]) mk.set(x * 2, y * 2, 3, 0xff4d6d, 2.4);
    O.marks = voxMesh(mk, { size: 0.5 }); O.manG.add(O.marks);
    O.mouseG = new THREE.Group(); O.mouseG.position.set(140, 0, 0); w.add(O.mouseG);
    const ms = new Vox(); ms.sphere(0, 4, 0, 4, 0xf4f4f8, 0, 0.9); ms.sphere(0, 5, 5, 2.4, 0xf4f4f8); ms.box(-3, 8, 3, -2, 10, 4, 0xffb0c0); ms.box(2, 8, 3, 3, 10, 4, 0xffb0c0);
    ms.set(-1, 6, 7, 0x1b1640); ms.set(1, 6, 7, 0x1b1640); ms.set(0, 5, 8, 0xff7f9a); for (let k = 0; k < 8; k++) ms.set(0, 2 + Math.round(Math.sin(k * 0.5)), -4 - k, 0xffb0c0);
    O.mouse = voxMesh(ms, { size: 0.9 }); O.mouseG.add(O.mouse);
    const cage = new Vox(); cage.box(-16, -1, -12, 16, 0, 12, 0xd8e0f0); for (let x = -16; x <= 16; x += 4) cage.box(x, 1, -12, x, 16, -12, 0xc0c8d8);
    const cg = voxMesh(cage); O.mouseG.add(cg);
    O.mouseFur = furStrands(O.mouseG, ellipsoidPts(v3(0, 4 * 0.9, 0), v3(3.7, 3.3, 3.7), 380, 4, (p) => p.y > 1.6), 0xf4f4f8, 0.8);
    const nv = new Vox(); nv.line([-14, 2, 0], [-3, 4, 0], 0xffd23f, 0, 2.0); O.mnerve = voxMesh(nv, { size: 0.9 }); O.mouseG.add(O.mnerve);
    O.mfire = vxParticles(O.mouseG, 14, 0xfff4b0, 3, 0.6);
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      ghost: q('a ghost'), leftover: q('leftover'), fur1: q('had fur'), cold1: q('Get cold'), muscle: q('tiny muscle'), upright: q('upright'), furry: q('furry animal'),
      puffs: q('puffs the'), traps: q('traps'), warm: q('warm air'), scared: q('Scared'), same: q('Same trick'), cat: q('A cat'), twice: q('twice its'),
      lost: q('lost the fur'), kept: q('kept the'), muscles: q('the muscles'), mice: q('In mice'), nerves: q('same nerves'), thicker: q('thicker'),
      when: q('So when'), song: q('a song'), still: q('still trying'), coat: q('a coat'), dont: q("don't have"),
    });
    buildSkin(); buildSection(); buildCat(); buildHuman();
  };

  // ------------------------------------------------------------ looks
  const skBase = { world: 'skin', bg: ['#2a1a4a', '#7a3a6a'], bgGlow: 0.4, hemi: [0xfff0e8, 0x50304a, 0.85], sun: { dir: v3(0.5, 1, 0.5), color: 0xfff0e0, i: 1.9 }, shadowAt: SKW, shadowR: 40, exposure: 0.44, bloom: 0.35, bloomThr: 1.2, sat: 1.25 };
  const seBase = { world: 'section', bg: ['#1a1240', '#4a2a6a'], bgGlow: 0.4, hemi: [0xffeef0, 0x40203a, 0.9], sun: { dir: v3(0.3, 1, 0.9), color: 0xffffff, i: 1.8 }, shadowAt: SE, shadowR: 40, exposure: 0.55, bloom: 0.5, bloomThr: 1.0, sat: 1.2 };
  const caBase = { world: 'cat', bg: ['#4a7ac8', '#d8e8ff'], hemi: [0xeaf4ff, 0x6a7a9a, 0.85], sun: { dir: v3(0.5, 1, 0.6), color: 0xfff4e6, i: 1.9 }, shadowAt: CA, shadowR: 40, exposure: 0.46, bloom: 0.3, bloomThr: 1.3, sat: 1.25 };
  const huBase = { world: 'human', bg: ['#2a2460', '#6a5acd'], hemi: [0xf0eaff, 0x40306a, 0.9], sun: { dir: v3(0.4, 1, 0.8), color: 0xffffff, i: 1.8 }, shadowAt: HU, shadowR: 40, exposure: 0.55, bloom: 0.5, bloomThr: 1.0, sat: 1.2 };
  const hookCam = (t) => camAt(SKW, [0, 36, 62], [0, 4, 0], 36);

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const bk = rise(t, 0.05, 0.6);
      animSkin(t, bk);
      const gk = rise(t, T.ghost - 0.2, T.ghost + 0.3);
      O.ghost.position.set(Math.sin(t * 1.2) * 2, 12 + Math.sin(t * 2) * 1.2 + (1 - gk) * 10, 0); O.ghost.scale.setScalar(gk * 0.8 + 0.001); O.ghost.rotation.y = Math.sin(t) * 0.3;
      O.ghostFurG.position.copy(O.ghost.position); O.ghostFurG.scale.setScalar(gk * 0.64 + 0.001);
      furPose(O.ghostFur, t, 0.7 + 0.3 * rise(t, T.fur1 - 0.2, T.fur1 + 0.3), 1.6 + 1.6 * rise(t, T.fur1 - 0.2, T.fur1 + 0.3));
      fallField(O.cold, t, [-25, 25, -15, 15, 30, 0], 0.6, { speed: 5, size: 0.35 }); O.notes.userData.count(0);
      const cam = camLerp(hookCam(t), camAt(SKW, [4, 30, 64], [0, 9, 0], 36), ease.inOutSine(rise(t, T.ghost - 0.3, T.leftover)));
      return { ...skBase, cam: drift(cam, t, 0.5), focus: at(SKW, 0, 4, 0), aperture: 10 };
    },
    ui(ctx, sc, t) { badge(ctx, 'GOOSEBUMPS', t, 0.05, { y: 540, bg: '#ff7fae', edge: '#b0476a', size: 120, until: T.ghost - 0.05 }); slam(ctx, 'A GHOST', t, T.ghost, { y: 540, size: 160, color: '#e8f0ff', until: T.leftover }); badge(ctx, 'OF YOUR FURRY ANCESTORS', t, T.leftover, { y: 540, bg: '#8a5a30', edge: '#4a2a10', size: 72, until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('bumps', 0.1, { gain: -8 }); S('ghostS', T.ghost - 0.1, { gain: -6 }); S('fluff', T.fur1, { gain: -10 }); },
    review: () => [0.5, T.ghost + 0.3, T.fur1 + 0.3],
  };

  VXKIT.scenes.section = {
    frame(sc, t) {
      const k = rise(t, T.muscle + 0.2, T.upright + 0.25);
      animSection(t, k);
      const cam = camPath(t, [[0, camAt(SE, [12, 10, 112], [0, -4, 0], 36)], [T.muscle - 0.1, camAt(SE, [-4, 6, 78], [-2, -2, 0], 36), 0.8]]);
      return { ...seBase, cam: drift(cam, t, 0.4), focus: at(SE, -3, -4, 0), aperture: 9, tint: lerpCol(0xffffff, 0xc8e4ff, rise(t, sc.T.at, sc.T.at + 0.5) * 0.6).getHex() };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'SKIN', '-5°C', 60, 170, { w: 320, h: 120, size: 60, color: '#7ff0ff' });
      pin3d(ctx, at(SE, -5, -6, 1.5), 'TINY MUSCLE', t, T.muscle, { side: -1, dx: 80, dy: -260, color: '#ff4d6d' });
      pin3d(ctx, at(SE, 2, 14, 0), 'HAIR', t, T.muscle + 0.2, { side: 1, dx: 100, dy: -80, color: '#ffd23f' });
      badge(ctx, 'PULL!', t, T.upright - 0.3, { y: 540, bg: '#ff4d6d', edge: '#a3173a', size: 130, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('wind', sc.T.at, { gain: -12 }); S('zap', T.muscle + 0.2, { gain: -10 }); S('pull', T.upright - 0.3, { gain: -6 }); S('pin', T.muscle); },
    review: () => [T.muscle + 0.3, T.upright + 0.3],
  };

  VXKIT.scenes.cat = {
    frame(sc, t) {
      const st = rise(t, T.puffs - 0.2, T.puffs + 0.3), puff = rise(t, T.cat, T.twice + 0.2);
      animCat(t, lerp(0.15, 0.85, st) + puff * 0.15, lerp(1.1, 1.8, st) + puff * 2.2, puff);
      const wk = rise(t, T.traps, T.warm + 0.3) * fall(t, T.scared - 0.2, T.scared + 0.2);
      for (let i = 0; i < 60; i++) { const a = H1(i, 1) * TAU, u = H1(i, 2) * 2 - 1, s = Math.sqrt(1 - u * u), r = 5.4 + Math.sin(t * 3 + i) * 0.3; O.warm.userData.put(i, [s * Math.cos(a + t * 0.4) * r, 7.6 + u * r * 0.9, s * Math.sin(a + t * 0.4) * r], [0, 0, 0], 0.8 * wk); }
      O.warm.userData.count(wk > 0.02 ? 60 : 0);
      fallField(O.chill, t, [-30, 30, -20, 20, 40, 0], 1 - puff * 0.5, { speed: 5, size: 0.35, wind: 0.4 });
      const cam = camPath(t, [[0, camAt(CA, [26, 16, 40], [0, 7, 0], 36)], [T.scared - 0.2, camAt(CA, [18, 11, 34], [0, 8, 0], 36), 0.25], [T.cat, camAt(CA, [20, 12, 36], [0, 9, 0], 36), 0.5]]);
      return { ...caBase, cam, focus: at(CA, 0, 8, 0), aperture: 9, shake: t > T.scared && t < T.scared + 0.25 ? 0.5 : 0, flash: t > T.scared ? 0.3 * (1 - prog(t, T.scared, T.scared + 0.15)) : 0 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(CA, 0, 13, 0), 'WARM AIR', t, T.warm, { side: 1, dx: 120, dy: -170, color: '#ff8a3d', until: T.scared - 0.1 });
      slam(ctx, 'SCARED?', t, T.scared - 0.05, { y: 540, size: 150, color: '#ff4d6d', until: T.cat - 0.05 });
      badge(ctx, '2X SIZE!', t, T.twice - 0.05, { y: 540, bg: '#ffd23f', edge: '#c8901a', size: 130, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('wind', sc.T.at, { gain: -14 }); S('fluff', T.puffs, { gain: -8 }); S('warmS', T.warm - 0.1, { gain: -12 }); S('hiss', T.scared, { gain: -6 }); S('fluff', T.cat + 0.1, { gain: -6 }); S('stamp', T.twice, { gain: -10 }); },
    review: () => [T.furry + 0.2, T.warm + 0.3, T.scared + 0.15, T.twice + 0.3],
  };

  VXKIT.scenes.human = {
    frame(sc, t) {
      O.manG.visible = true; O.mouseG.visible = false;
      O.man.pose({ armL: [0, 0, -0.25], armR: [0, 0, 0.25], head: [0, Math.sin(t) * 0.2, 0], open: t > T.lost && t < T.kept });
      const drop = rise(t, T.lost - 0.1, T.kept + 0.2) * 1.6;
      furPose(O.manFur, t, 0.45, 2.2, { drop });
      O.marks.visible = t > T.muscles - 0.15; O.marks.scale.setScalar(1 + 0.3 * bump(t, T.muscles - 0.15, T.muscles + 0.3));
      const cam = camLerp(camAt(HU, [14, 22, 66], [0, 17, 0], 36), camAt(HU, [6, 20, 52], [0, 17, 0], 36), rise(t, sc.T.at, sc.T.end));
      return { ...huBase, cam, focus: at(HU, 0, 16, 0), aperture: 9 };
    },
    ui(ctx, sc, t) { badge(ctx, 'FUR: GONE', t, T.lost + 0.1, { y: 540, bg: '#3a3f55', edge: '#16182a', size: 110, until: T.kept - 0.05 }); badge(ctx, 'MUSCLES: KEPT', t, T.kept, { y: 540, bg: '#ff4d6d', edge: '#a3173a', size: 104, until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('shed', T.lost, { gain: -8 }); S('buzz', T.lost + 0.2, { gain: -16 }); S('pin', T.muscles - 0.1); },
    review: () => [T.lost + 0.4, T.muscles + 0.2],
  };

  VXKIT.scenes.lab = {
    frame(sc, t) {
      O.manG.visible = false; O.mouseG.visible = true;
      const g = rise(t, T.nerves, T.thicker + 0.5);
      O.mouse.rotation.y = 0.6 + Math.sin(t * 2) * 0.1; O.mouse.position.y = Math.abs(Math.sin(t * 5)) * 0.2;
      furPose(O.mouseFur, t, 0.25 + g * 0.2, 0.8 + g * 1.4, { k: 0.45 + g * 0.55 });
      for (let i = 0; i < 14; i++) { const lt = ((t * 1.4 + i / 14) % 1); O.mfire.userData.put(i, [lerp(-14, -3, lt) * 0.9, lerp(2, 4, lt) * 0.9, 0], [0, 0, 0], 1); }
      O.mfire.userData.count(t > T.nerves - 0.1 ? 14 : 0);
      const cam = camLerp(camAt(HU, [140 + 26, 18, 48], [140, 5, 0], 36), camAt(HU, [140 + 18, 14, 38], [140 - 1, 5, 0], 36), rise(t, sc.T.at, sc.T.end));
      return { ...huBase, cam, focus: at(HU, 140, 4, 0), aperture: 9, bg: ['#1a3a6a', '#6ab0e0'], exposure: 0.42 };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'STUDY', 'MICE', 60, 170, { w: 320, h: 120, size: 60, color: '#7dff8a' });
      pin3d(ctx, at(HU, 140 - 8, 3, 0), 'SAME NERVES', t, T.nerves, { side: -1, dx: 60, dy: -230, color: '#ffd23f' });
      badge(ctx, 'THICKER FUR', t, T.thicker - 0.05, { y: 540, bg: '#4dff8a', edge: '#1f9a4a', size: 110, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('squeak', sc.T.at + 0.2, { gain: -10 }); S('zap', T.nerves, { gain: -10 }); S('power', T.thicker - 0.1, { gain: -8 }); },
    review: () => [T.nerves + 0.3, T.thicker + 0.4],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const bk = 0.4 + 0.6 * rise(t, T.song - 0.1, T.still);
      animSkin(t, bk);
      O.ghost.scale.setScalar(0.001); const gk = rise(t, T.coat - 0.2, T.coat + 0.4);
      O.ghostFurG.position.set(0, 9 + Math.sin(t * 2), 0); O.ghostFurG.scale.setScalar(gk * 0.6 + 0.001); furPose(O.ghostFur, t, 1, 2.2);
      fallField(O.cold, t, [-25, 25, -15, 15, 30, 0], fall(t, T.song - 0.3, T.song + 0.2), { speed: 5, size: 0.35 });
      for (let i = 0; i < 16; i++) { const lt = ((t * 0.5 + i / 16) % 1); O.notes.userData.put(i, [-14 + lt * 28, 6 + Math.sin(lt * 9 + i) * 3 + lt * 6, -4 + (i % 4) * 2], [0, t, 0], 1.2 * Math.sin(lt * Math.PI)); }
      O.notes.userData.count(t > T.song - 0.1 ? 16 : 0);
      const cam = camLerp(camAt(SKW, [-10, 30, 60], [0, 5, 0], 36), hookCam(0), ease.inOutSine(rise(t, sc.T.at, DURATION)));
      return { ...skBase, cam, focus: at(SKW, 0, 4, 0), aperture: 10 };
    },
    ui(ctx, sc, t) { badge(ctx, 'COLD?', t, sc.T.at + 0.3, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', size: 120, until: T.song - 0.05 }); badge(ctx, 'GREAT SONG?', t, T.song - 0.05, { y: 540, bg: '#c77dff', edge: '#7a3fb5', size: 110, until: T.coat - 0.1 }); slam(ctx, 'A COAT YOU DON\'T HAVE', t, T.coat - 0.05, { y: 540, size: 96, color: '#ffd23f', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('wind', sc.T.at, { gain: -12 }); S('chord', T.song - 0.1, { gain: -8 }); S('bumps', T.still - 0.2, { gain: -8 }); S('ghostS', T.coat, { gain: -10 }); },
    review: () => [T.song + 0.2, T.coat + 0.4, DURATION - 0.05],
  };
})();
