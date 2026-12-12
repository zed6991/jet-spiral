// "Why Brain Freeze Hurts So Much" (shorts/brain-freeze): voxel game diorama.
// Worlds: park  a summer island with a slushie cart; a kid gulps a slushie through a straw and his head ices over
//         head  a giant cutaway head (side profile): slushie washes over the roof of the mouth, which frosts; a nerve
//               above it sparks; a cute brain character panics; the blood vessel behind the eyes swells and pumps;
//               the skull glows red with pressure; the tongue presses up and warms it all back
// HUD: a game PAIN meter while we're inside the head.
'use strict';

(() => {
  const PK = v3(0, 0, 0), HD = v3(400, 0, 0);
  const T = {}, O = {};
  const C = { skin: 0xf2c29b, skin2: 0xe2a882, hair: 0x5a3a20, flesh: 0xc4646c, flesh2: 0xb4565e, cav: 0x4a1424, bone: 0xf4ecd8, bone2: 0xe6dcc4,
    brain: 0xf08aae, brain2: 0xd9668e, palate: 0xf08a9a, tongue: 0xe0505e, tongue2: 0xd04050, nerve: 0xffd23f, blood: 0xe8283c, ice: 0xbfefff, slush: 0x3aa8ff };
  const beat = (t, hz = 1.7) => Math.pow(Math.max(0, Math.sin(t * TAU * hz)), 10);

  // a thin box stretched between two points (the straw)
  function stick(m, a, b) { m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b)); }

  // ------------------------------------------------------------ park
  function buildPark() {
    const w = world('park', new THREE.Group());
    const I = voxIsland({ R: 30, depth: 20, bumps: 0.5, top: [0x7cd04a, 0x68bc3c], seed: 4 });
    const v = I.v, y0 = 1;
    // slushie cart: body, wheels, striped awning on poles, a big cup sign
    const cx = -14, cz = -12;
    v.box(cx - 7, y0 + 2, cz - 3, cx + 7, y0 + 9, cz + 3, (x, y) => (y === y0 + 9 ? 0xffffff : y > y0 + 6 ? 0x3aa8ff : 0x2f86d0));
    v.box(cx - 5, y0 + 4, cz + 4, cx + 5, y0 + 6, cz + 4, (x) => ((x - cx) % 2 ? 0x7fdcff : 0xffffff));
    for (const sx of [-5, 5]) v.box(cx + sx, y0, cz + 3, cx + sx, y0 + 2, cz + 4, 0x2a2a35);
    for (const [px, pz] of [[-7, -3], [7, -3], [-7, 3], [7, 3]]) v.box(cx + px, y0 + 10, cz + pz, cx + px, y0 + 16, cz + pz, 0xd8d8e0);
    for (let x = cx - 8; x <= cx + 8; x++) for (let z = cz - 4; z <= cz + 5; z++) v.set(x, y0 + 17 + (z > cz + 3 ? -1 : 0), z, Math.floor((x - cx + 8) / 2) % 2 ? 0xff4d6d : 0xffffff);
    // giant cup sign on top
    for (let y = 0; y < 8; y++) { const r = 2.2 + y * 0.18; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (x * x + z * z <= r * r) v.set(cx + x, y0 + 19 + y, cz + z, y > 5 ? 0x7fdcff : y % 3 === 0 ? 0xffffff : 0x3aa8ff); }
    v.sphere(cx, y0 + 27, cz, 3.3, 0xffffff, 0, 0.6); v.box(cx + 1, y0 + 28, cz, cx + 2, y0 + 33, cz, 0xff4d6d);
    // trees, flowers, a bench
    for (const [x, z] of [[18, -14], [22, 6], [-24, 10], [6, -24]]) voxTree(v, x, I.topAt(x, z), z, 12, [0x4cbf50, 0x3da142]);
    for (let i = 0; i < 40; i++) { const x = Math.round(lerp(-24, 24, H1(i, 7))), z = Math.round(lerp(-22, 22, H1(i, 8))); if (Math.hypot(x, z - 4) > 7 && Math.hypot(x - cx, z - cz) > 9) v.set(x, I.topAt(x, z), z, [0xffd23f, 0xff7fae, 0xffffff, 0xc77dff][i % 4]); }
    v.box(10, y0 + 2, -4, 18, y0 + 2, -2, 0xb07840); v.box(10, y0 + 3, -4, 18, y0 + 5, -4, 0xa06830); for (const x of [10, 18]) v.box(x, y0, -3, x, y0 + 1, -3, 0x5a4030);
    w.add(voxMesh(v));
    // the kid + his cup + straw
    O.kid = voxChar({ size: 0.6, shirt: 0xff7f3f, pants: 0x3a4a8a, hair: 0x4a2f20, hat: (h) => { h.box(-5, 7, -5, 4, 8, 4, 0x3aa8ff); h.box(-4, 9, -4, 3, 9, 3, 0x3aa8ff); h.box(-4, 7, 4, 3, 7, 7, 0x2f86d0); } });
    O.kid.root.position.set(0, y0, 4); w.add(O.kid.root);
    const cv = new Vox();
    for (let y = 0; y < 10; y++) { const r = 2.0 + y * 0.12; for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (x * x + z * z <= r * r) cv.set(x, y, z, y === 3 || y === 4 ? 0xffffff : y > 7 ? 0x7fdcff : 0x3aa8ff); }
    cv.sphere(0, 10, 0, 2.6, 0xf4f8ff, 0, 0.5);
    O.cup = voxMesh(cv, { size: 0.42, center: [0, 0, 0] }); w.add(O.cup);
    O.straw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1), new THREE.MeshStandardMaterial({ color: 0xff4d6d, roughness: 0.5 })); O.straw.castShadow = true; w.add(O.straw);
    O.sip = vxParticles(w, 24, 0x6fd0ff, 1.6, 0.25);
    // ice helmet when his head freezes
    const iv = new Vox();
    for (let x = -5; x <= 4; x++) for (let y = -1; y <= 9; y++) for (let z = -5; z <= 4; z++) { const edge = x === -5 || x === 4 || y === 9 || z === -5 || z === 4; if (edge && !(z === 4 && y < 6 && y > 0 && x > -4 && x < 3)) iv.set(x, y, z, hash(x * 3 + y * 7 + z * 11) < 0.5 ? 0xd8f6ff : 0xa8e4ff); }
    for (let i = 0; i < 9; i++) { const x = -5 + Math.round(H1(i, 3) * 9), z = H1(i, 4) < 0.5 ? -5 : 4, L = 1 + Math.round(H1(i, 5) * 3); for (let k = 0; k < L; k++) iv.set(x, -2 - k, z, 0xd8f6ff); }
    O.helmet = voxMesh(iv, { size: 0.6, center: [-0.5, 0, -0.5], transparent: true, opacity: 0.45, rough: 0.15 });
    O.kid.head.add(O.helmet); VX.noDepth.push(O.helmet);
    O.shards = vxParticles(w, 70, 0xdff8ff, 1.8, 0.55);
    O.snow = vxParticles(w, 60, 0xffffff, 1.0, 0.3);
  }

  const kidMouth = () => O.kid.head.localToWorld(v3(0, 0.7, 2.7));
  function animPark(t, o = {}) {
    const K = O.kid, fz = o.freeze ?? 0, sip = o.sip ?? 0;
    const jit = fz > 0.05 && fz < 0.98 ? (noise1(t * 30, 2) - 0.5) * 0.25 : 0;
    K.root.position.set(jit, 1, 4); K.root.rotation.set(0, o.rotY ?? 0.25, 0);
    const armR = [lerp(-0.25, -1.25, sip), 0, lerp(0.1, 0.25, sip)];
    if (fz > 0.5) K.pose({ armL: [-2.9, 0, -0.45], armR: [-2.9, 0, 0.45], head: [0.12 + jit * 0.3, 0, jit], open: true });
    else K.pose({ armR, armL: [0.1, 0, -0.12], head: [lerp(0, 0.18, sip), 0, 0], open: false });
    K.root.updateMatrixWorld(true);
    const hand = K.armR.localToWorld(v3(0, -4.4, 0.4));
    const cupHome = v3(2.6, 6.2, 6.6);
    const cp = fz > 0.5 ? cupHome.clone().lerp(v3(3.4, 1.4, 8), prog(t, o.dropAt, o.dropAt + 0.35, ease.in)) : hand;
    O.cup.position.copy(cp).add(v3(0, -1.4, 0)); O.cup.rotation.set(fz > 0.5 ? prog(t, o.dropAt, o.dropAt + 0.35) * 1.4 : 0, 0, 0);
    const top = O.cup.position.clone().add(v3(0, 4.6, 0));
    const mouth = kidMouth();
    if (fz > 0.5) { O.straw.visible = false; O.sip.userData.count(0); }
    else {
      O.straw.visible = true;
      const end = top.clone().lerp(mouth, clamp(sip * 1.1));
      stick(O.straw, top.clone().add(v3(0, -0.5, 0)), end.y > top.y + 0.4 ? end : top.clone().add(v3(0.4, 2.4, 0.2)));
      // slush climbing the straw while he sips
      const k = sip > 0.9 ? 1 : 0;
      for (let i = 0; i < 24; i++) { const u = (t * 2.4 + i / 24) % 1; const p = top.clone().lerp(end, u); O.sip.userData.put(i, [p.x, p.y, p.z], [0, 0, 0], 1); }
      O.sip.userData.count(k ? 24 : 0);
    }
    O.helmet.visible = fz > 0.01; O.helmet.scale.setScalar(lerp(0.6, 1, ease.back(clamp(fz), 2.5)));
    if (o.blastAt != null) burst(O.shards, t, o.blastAt, K.head.localToWorld(v3(0, 2.5, 0)), { speed: 22, grav: 18, life: 1.1, up: 0.5, scale: 0.7, n: 45 }); else O.shards.userData.count(0);
    fallField(O.snow, t, [-14, 14, -6, 14, 22, 0], fz > 0.5 ? 0.8 : 0, { speed: 3, size: 0.35 });
  }

  // ------------------------------------------------------------ head (cutaway, profile facing +x, cut face toward +z)
  const inCran = (x, y) => ((x + 2) / 19) ** 2 + ((y - 30) / 17) ** 2 <= 1;
  const inFace = (x, y) => ((x - 7) / 13) ** 2 + ((y - 15) / 13) ** 2 <= 1;
  const inNose = (x, y) => y >= 16 && y <= 23 && x >= 18 && x <= 19 + Math.min(3, (y - 16) * 0.6) && !(y > 21 && x > 20);
  const inNeck = (x, y) => x >= -9 && x <= 5 && y >= -12 && y <= 5;
  const inHead = (x, y) => inCran(x, y) || inFace(x, y) || inNose(x, y) || inNeck(x, y);
  const VESSEL = [[11, 15, 5], [12.5, 21, 5], [12.5, 28, 5], [9.5, 36, 5], [3, 41.5, 5], [-6, 43.5, 5], [-14, 41, 5]];
  const NERVE = [[17, 15.8, 4.5], [10, 16, 4.5], [3, 16.4, 4.5], [-1, 18, 4.5], [-4, 21, 4.5]];
  function buildHead() {
    const w = world('head', new THREE.Group()); w.position.copy(HD);
    const v = new Vox();
    for (let x = -24; x <= 26; x++) for (let y = -12; y <= 48; y++) {
      if (!inHead(x, y)) continue;
      const edge = !inHead(x + 1, y) || !inHead(x - 1, y) || !inHead(x, y + 1) || !inHead(x, y - 1) || !inHead(x + 1, y + 1) || !inHead(x - 1, y - 1);
      const hair = inCran(x, y) && y > 36 && x < 12 && !inCran(x, y + 3);
      // back wall (flesh) and the outer rim (skin / hair), extruded toward the camera
      const mouthCav = x >= 3 && x <= 19 && y >= 7 && y <= 14;
      v.set(x, y, -6, mouthCav ? C.cav : (hash(x * 3 + y * 5) < 0.5 ? C.flesh : C.flesh2));
      if (edge || hair) for (let z = -6; z <= 6; z++) v.set(x, y, z, hair ? (hash(x + y * 3 + z) < 0.5 ? C.hair : 0x6a4a2c) : (z > 4 ? C.skin2 : C.skin));
    }
    // lips + the gap of the mouth at the front
    for (let z = -6; z <= 6; z++) { for (let y = 10; y <= 11; y++) for (let x = 17; x <= 21; x++) v.del(x, y, z); v.box(19, 12, z, 20, 12, z, 0xd86a72); v.box(19, 9, z, 20, 9, z, 0xd86a72); }
    // skull shell
    for (let x = -20; x <= 16; x++) for (let y = 14; y <= 47; y++) { const e = ((x + 2) / 16.5) ** 2 + ((y - 31) / 14.5) ** 2; if (e <= 1 && e >= 0.8) for (let z = -5; z <= 4; z++) v.set(x, y, z, hash(x * 7 + y) < 0.5 ? C.bone : C.bone2); }
    // eye
    v.sphere(14, 25, 1, 3, (x, y, z) => (x >= 16 ? (Math.hypot(y - 25, z - 1) < 1.2 ? 0x15121c : Math.hypot(y - 25, z - 1) < 2.2 ? 0x3a7bd9 : 0xffffff) : 0xffffff));
    // palate + teeth + jaw floor
    v.box(2, 14, -5, 18, 15, 4, (x, y) => (y === 15 ? 0xe07888 : C.palate));
    v.box(15, 13, -4, 18, 13, 3, 0xffffff); v.box(15, 7, -4, 18, 7, 3, 0xffffff);
    v.box(2, 5, -5, 18, 6, 4, C.flesh2);
    // nerve (glowing yellow) along the roof of the mouth into the base of the brain
    for (let i = 0; i < NERVE.length - 1; i++) v.line(NERVE[i], NERVE[i + 1], C.nerve, 0, 1.1);
    w.add(voxMesh(v));
    // brain (its own mesh so it can squash and shiver) with a face on its cut side
    const bv = new Vox();
    for (let x = -17; x <= 13; x++) for (let y = 18; y <= 44; y++) for (let z = -3; z <= 4; z++) {
      const e = ((x + 2) / 14.5) ** 2 + ((y - 31) / 12.5) ** 2 + (z > 2 ? ((z - 2) / 2.5) ** 2 : 0);
      if (e <= 1) bv.set(x, y, z, Math.sin(x * 0.7 + Math.sin(y * 0.5) * 2) > 0.2 ? C.brain2 : C.brain);
    }
    const bm = voxMesh(bv, { center: [-2, 31, 0] }); O.brain = new THREE.Group(); O.brain.add(bm); O.brain.position.set(-2, 31, 0); w.add(O.brain);
    const face = (fn) => { const f = new Vox(); fn(f); const m = voxMesh(f, { center: [-2, 31, 0], noAO: true }); O.brain.add(m); return m; };
    const eyes = (f, h) => { for (const ex of [-8, 2]) { f.box(ex, 33, 5, ex + 2, 33 + h, 5, 0x1b1640); f.set(ex + 1, 33 + h, 5, 0xffffff); } };
    O.fHappy = face((f) => { eyes(f, 2); f.box(-4, 28, 5, -1, 28, 5, 0x1b1640); f.set(-5, 29, 5, 0x1b1640); f.set(0, 29, 5, 0x1b1640); f.set(-9, 30, 5, 0xff7fa0); f.set(4, 30, 5, 0xff7fa0); });
    O.fWide = face((f) => { for (const ex of [-9, 1]) { f.box(ex, 32, 5, ex + 3, 35, 5, 0xffffff); f.box(ex + 1, 33, 5, ex + 2, 34, 5, 0x1b1640); } f.box(-4, 27, 5, -1, 29, 5, 0x1b1640); });
    O.fYell = face((f) => { for (const ex of [-9, 1]) { f.box(ex, 33, 5, ex + 3, 33, 5, 0x1b1640); f.set(ex + (ex < 0 ? 0 : 3), 35, 5, 0x1b1640); f.set(ex + (ex < 0 ? 1 : 2), 34, 5, 0x1b1640); } f.box(-6, 24, 5, 1, 30, 5, 0x3a1020); f.box(-5, 24, 5, 0, 25, 5, 0xff6b81); f.box(-6, 30, 5, 1, 30, 5, 0xffffff); });
    // blood vessel: instanced blobs along a curve so it can swell smoothly and pump in waves
    O.vCurve = new THREE.CatmullRomCurve3(VESSEL.map((p) => v3(...p)));
    const blob = new Vox(); blob.sphere(0, 0, 0, 2, (x, y, z) => (y > 0 ? 0xff4a5a : C.blood));
    O.vessel = voxInstanced(blob, 64, { size: 0.5 }); w.add(O.vessel);
    O.cells = vxParticles(w, 70, 0xff6a50, 1.5, 0.45);
    O.nCurve = new THREE.CatmullRomCurve3(NERVE.map((p) => v3(...p)));
    O.zaps = vxParticles(w, 40, 0xfff2a0, 3.0, 0.5);
    // tongue (pivot at its root so it can press up)
    const tv = new Vox();
    for (let x = 0; x <= 13; x++) for (let y = -1; y <= 3; y++) for (let z = -3; z <= 3; z++) { const e = ((x - 6.5) / 7) ** 2 + ((y - 1) / 2.6) ** 2 + (z / 3.6) ** 2; if (e <= 1) tv.set(x, y, z, hash(x * 3 + z * 5 + y) < 0.5 ? C.tongue : C.tongue2); }
    O.tongue = new THREE.Group(); O.tongue.add(voxMesh(tv)); O.tongue.position.set(4, 8, 0); w.add(O.tongue);
    // frost on the roof of the mouth: grows from the front teeth backwards (pivot at the front)
    const fv = new Vox(); for (let x = -16; x <= 0; x++) for (let z = -4; z <= 4; z++) { fv.set(x, 0, z, hash(x * 5 + z) < 0.5 ? 0xe8fbff : C.ice, 1.05); if (hash(x * 13 + z * 7) < 0.22) fv.set(x, -1, z, 0xffffff, 1.2); }
    O.frost = new THREE.Group(); O.frost.add(voxMesh(fv)); O.frost.position.set(18, 13.5, 0); w.add(O.frost);
    O.slush = vxParticles(w, 90, C.slush, 1.25, 0.6);
    O.heat = vxParticles(w, 50, 0xffa040, 2.2, 0.45);
    O.sweat = vxParticles(w, 12, 0x9fe0ff, 1.3, 0.6);
  }

  const lvl = () => ({
    ice: (t) => rise(t, T.cold, T.roof + 0.7) * fall(t, T.press + 0.2, T.warm + 0.6),
    swell: (t) => rise(t, T.swells - 0.1, T.fast + 0.2) * fall(t, T.warm, T.up + 0.6),
    pain: (t) => rise(t, T.swells, T.pain + 0.1) * fall(t, T.press, T.up + 0.4),
    squeeze: (t) => rise(t, T.skull, T.pressure) * fall(t, T.press, T.warm + 0.3),
  });
  const L = lvl();
  function animHead(t) {
    const ice = L.ice(t), sw = L.swell(t), sq = L.squeeze(t);
    O.frost.scale.set(Math.max(0.001, ice), 1, 1); O.frost.visible = ice > 0.01;
    // slush splashing in through the lips onto the roof of the mouth
    const sk = rise(t, T.cold - 0.5, T.cold - 0.2) * fall(t, T.scientists, T.scientists + 0.4);
    for (let i = 0; i < 90; i++) { const u = (t * 1.1 + H1(i, 1)) % 1; const x = lerp(23, 4, u), y = lerp(10.5, 13.2, Math.min(1, u * 3)) - Math.max(0, u - 0.6) * 4 * H1(i, 4); O.slush.userData.put(i, [x, y, (H1(i, 2) - 0.5) * 7], [t + i, i, 0], 1.0 - u * 0.4); }
    O.slush.userData.count(sk > 0.05 ? Math.round(90 * sk) : 0);
    // nerve zaps: sparks run from the roof of the mouth toward the brain
    const zk = rise(t, T.nerve - 0.3, T.nerve) * fall(t, T.press, T.press + 0.4) * (1 - 0.6 * fall(t, T.panics - 0.4, T.panics) * (t > T.nerve + 0.6 ? 1 : 0));
    for (let i = 0; i < 40; i++) { const u = (t * (0.9 + H1(i, 3) * 0.6) + H1(i, 1)) % 1; const p = O.nCurve.getPoint(u); O.zaps.userData.put(i, [p.x + (H1(i, 5) - 0.5) * 0.8, p.y + (noise1(t * 20 + i, 1) - 0.5) * 1.2, p.z + 0.6], [0, 0, 0], 0.9); }
    O.zaps.userData.count(zk > 0.05 ? Math.round(40 * zk) : 0);
    // vessel: base radius, swelling, heartbeat waves travelling along it
    const n = 64;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), p = O.vCurve.getPoint(u);
      const wave = Math.pow(Math.max(0, Math.sin((u * 3 - t * 2.2) * TAU)), 6) * sw * 0.35;
      const r = 0.55 + sw * 0.95 + wave + beat(t) * sq * 0.25;
      O.vessel.userData.put(i, [p.x, p.y, p.z], [0, 0, 0], r);
    }
    O.vessel.userData.count(n);
    const ck = rise(t, T.blood, T.blood + 0.3) * (0.35 + 0.65 * sw);
    for (let i = 0; i < 70; i++) { const u = (t * (0.35 + sw * 0.6) + H1(i, 1)) % 1; const p = O.vCurve.getPoint(u); O.cells.userData.put(i, [p.x + (H1(i, 2) - 0.5) * 1.6 * (0.5 + sw), p.y + (H1(i, 3) - 0.5) * 1.6 * (0.5 + sw), p.z + 1.2], [t * 3 + i, i, 0], 0.9 + sw * 0.4); }
    O.cells.userData.count(ck > 0.05 ? 70 : 0);
    // brain: shivers when it panics, squashes with every heartbeat under pressure
    const shiver = t > T.panics && t < T.blood + 0.6 ? (noise1(t * 40, 3) - 0.5) * 0.7 : 0;
    const b = beat(t) * sq;
    O.brain.position.set(-2 + shiver, 31 - b * 0.4, 0); O.brain.scale.set(1 + b * 0.03, 1 - sq * 0.05 - b * 0.05, 1);
    const yell = t > T.yelling - 0.05 && t < T.fix;
    O.fYell.visible = yell; O.fWide.visible = !yell && t > T.panics && t < T.warm + 0.3; O.fHappy.visible = !O.fYell.visible && !O.fWide.visible;
    // tongue presses up against the frost
    const pr = rise(t, T.press - 0.1, T.press + 0.35) * fall(t, T.then - 0.4, T.then + 0.1);
    O.tongue.rotation.z = pr * 0.42; O.tongue.position.y = 8 + pr * 1.6;
    riseField(O.heat, t, [5, 17, -4, 4, 12, 22], rise(t, T.warm - 0.4, T.warm) * fall(t, T.then - 0.6, T.then), { speed: 4, size: 0.5, wobble: 0.8 });
    // the brain sweats when it's squeezed
    for (let i = 0; i < 12; i++) { const u = (t * 0.9 + i / 12) % 1; O.sweat.userData.put(i, [-2 + (i % 2 ? 10 : -14) + H1(i, 2) * 3, 42 - u * 10, 6], [0, 0, 0], 1 - u); }
    O.sweat.userData.count(t > T.skull && t < T.press ? 12 : 0);
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      sip: q('sip'), slushie: q('slushie'), head: q('head'), explodes: q('explodes'), butb: q('But your brain'), freeze: q('freeze'),
      cold: q('The cold'), roof: q('roof'), mouth: q('mouth'), nerve: q('nerve'), scientists: q('Scientists'), panics: q('panics'), thinks: q('thinks'), cold2: q('cold#2'),
      blood: q('So a blood'), vessel: q('vessel'), eyes: q('eyes'), swells: q('swells'), fast: q('fast'), rushing: q('rushing'), warmb: q('warm blood'),
      skull: q('But your skull'), room: q('room'), spare: q('spare'), pressure: q('Pressure'), pain: q('Pain'), yelling: q('yelling'), stop: q('stop drinking'),
      fix: q('The fix'), press: q('Press'), tongue: q('tongue'), roof2: q('roof#2'), warm: q('Warm it'), up: q('back up'), then: q('Then'), another: q('another'), sip2: q('sip#2'),
    });
    buildPark(); buildHead();
  };

  // ------------------------------------------------------------ HUD: PAIN meter
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    const p = clamp(h.pain ?? 0), x = 60, y = 170, w = 560, hh = 112;
    ctx.save(); ctx.globalAlpha = h.show;
    const shk = p > 0.85 ? (noise1(t * 30, 1) - 0.5) * 10 : 0; ctx.translate(shk, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 14, w, hh, 30); ctx.fill();
    ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y + 8, w, hh, 30); ctx.fill();
    ctx.fillStyle = 'rgba(27,22,64,0.9)'; ctx.beginPath(); ctx.roundRect(x, y, w, hh, 30); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y, w, hh + 8, 30); ctx.stroke();
    gameText(ctx, 'PAIN', x + 92, y + hh / 2 + 2, 48, p > 0.85 && Math.sin(t * 20) > 0 ? '#ff4d6d' : '#ffffff', { depth: 3 });
    const n = 10, sx = x + 180, sw = (w - 210) / n;
    for (let i = 0; i < n; i++) {
      const on = p * n > i + 0.15, c = ['#5fe08a', '#5fe08a', '#a8e05f', '#d8e05f', '#ffd23f', '#ffb03f', '#ff8a3f', '#ff6a3f', '#ff4d6d', '#ff2d55'][i];
      ctx.fillStyle = on ? c : 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(sx + i * sw, y + 28, sw - 8, hh - 56, 8); ctx.fill();
      if (on) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(sx + i * sw + 4, y + 32, sw - 16, 10); }
    }
    ctx.restore();
  };

  // ------------------------------------------------------------ scenes
  const parkBase = { world: 'park', bg: ['#3d8bff', '#bfe8ff'], hemi: [0xfff4e0, 0x4a6a48, 0.9], sun: { dir: v3(0.5, 1, 0.55), color: 0xfff0d0, i: 2.1 }, shadowAt: PK, shadowR: 42, exposure: 0.82, bloom: 0.5, sat: 1.15 };
  const hookCam = (t) => camAt(PK, [9 + t * 0.6, 12.5, 24 - t * 0.5], [0.5, 10.5, 4], 36);
  const headBase = (t) => ({ world: 'head', bg: ['#2a1a5e', '#5a3a9e'], bgGlow: 0.5, hemi: [0xffeef4, 0x40305a, 0.85], sun: { dir: v3(0.25, 0.8, 1), color: 0xfff2ea, i: 1.9 }, shadowAt: at(HD, 0, 20, 0), shadowR: 45, exposure: 0.66, bloom: 0.45, bloomThr: 1.1, hud: { show: rise(t, T.blood - 0.2, T.blood + 0.2) * fall(t, T.then - 0.4, T.then), pain: L.pain(t) } });

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const fz = rise(t, T.explodes - 0.05, T.explodes + 0.15);
      animPark(t, { sip: rise(t, 0, 0.25), freeze: fz, blastAt: T.explodes, dropAt: T.explodes + 0.1 });
      const blast = t > T.explodes && t < T.explodes + 0.1;
      const cam = camLerp(hookCam(t), camAt(PK, [9, 12, 21], [0.3, 11, 4], 36), rise(t, T.head - 0.2, T.explodes + 0.1));
      return { ...parkBase, cam, focus: at(PK, 0, 11, 4), aperture: 14, flash: blast ? 0.7 : 0, flashCol: 0xdff8ff, shake: fz * fall(t, T.explodes, T.explodes + 0.8) * 1.2, tint: lerpCol(0xffffff, 0xcfeaff, fz * 0.7), sat: lerp(1.15, 0.85, fz) };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'BRAIN FREEZE!', t, T.explodes, { y: 520, size: 130, color: '#7fdcff', until: sc.T.end + 0.1 });
      speedLines(ctx, t, fall(t, T.explodes, T.explodes + 0.5) * (t > T.explodes ? 1 : 0), { alpha: 0.5, y: 760 });
    },
    sfx(sc, S) { S('slurp', 0.2, { gain: -6 }); S('freezeS', T.explodes - 0.03, { gain: -4 }); S('boom', T.explodes, { gain: -10 }); },
    review: (sc) => [0.5, T.explodes + 0.25, T.butb - 0.1],
  };

  VXKIT.scenes.reveal = {
    frame(sc, t) {
      animHead(t);
      const cam = camPath(t, [
        [0, camAt(HD, [6, 32, 70], [-2, 31, 0])],
        [T.freeze + 0.3, camAt(HD, [26, 22, 138], [3, 18, 0]), 1.0],
        [T.roof - 0.1, camAt(HD, [30, 18, 74], [11, 13, 0])],
        [T.nerve - 0.35, camAt(HD, [22, 22, 92], [5, 17, 0])],
      ], 0.8);
      return { ...headBase(t), cam: drift(cam, t, 0.6), focus: cam.look, aperture: 5 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'NOT FROZEN', t, T.freeze - 0.15, { y: 520, bg: '#5fe08a', edge: '#2a9a55', until: T.cold - 0.05, size: 110 });
      pin3d(ctx, at(HD, 10, 15, 4), 'ROOF OF MOUTH', t, T.roof, { side: -1, dx: 160, dy: -330, color: '#7fdcff', until: T.nerve - 0.1 });
      badge(ctx, 'ICE COLD!', t, T.mouth, { y: 1580, bg: '#4db8ff', edge: '#1f6fb5', until: T.nerve - 0.1, size: 100, rot: 0.05 });
      pin3d(ctx, at(HD, 2, 16.5, 5), 'BIG NERVE', t, T.nerve - 0.05, { side: -1, dx: 120, dy: -300, color: '#ffd23f', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.12); S('pin', T.freeze - 0.1); S('slurp', T.cold - 0.4, { gain: -10 }); S('freezeS', T.roof, { gain: -12 }); S('pin', T.roof + 0.05); S('zap', T.nerve - 0.05, { gain: -8 }); },
    review: (sc) => [T.freeze + 0.2, T.roof + 0.5, T.nerve + 0.4],
  };

  VXKIT.scenes.panic = {
    frame(sc, t) {
      animHead(t);
      const cam = camPath(t, [[0, camAt(HD, [22, 22, 92], [5, 17, 0])], [sc.T.at + 0.05, camAt(HD, [14, 26, 110], [1, 24, 0])], [T.thinks, camAt(HD, [6, 33, 72], [-2, 31, 0])]], 0.9);
      return { ...headBase(t), cam: drift(cam, t, 0.5), focus: cam.look, aperture: 5, shake: t > T.panics && t < T.panics + 0.4 ? 0.4 : 0, tint: lerpCol(0xffffff, 0xd8ecff, rise(t, T.thinks, T.cold2)) };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'PANIC!', t, T.panics - 0.05, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: T.thinks, size: 130, rot: 0.06 });
      badge(ctx, 'BRAIN... COLD?!', t, T.thinks, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 100 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('alarm', T.panics - 0.05, { gain: -12, dur: 1.2 }); S('pin', T.thinks); S('shiver', T.thinks + 0.2, { gain: -10 }); },
    review: (sc) => [T.panics + 0.3, T.cold2 + 0.1],
  };

  VXKIT.scenes.vessel = {
    frame(sc, t) {
      animHead(t);
      const cam = camPath(t, [[0, camAt(HD, [22, 24, 70], [8, 24, 0])], [T.swells - 0.2, camAt(HD, [12, 28, 96], [2, 27, 0])], [T.rushing - 0.1, camAt(HD, [-4, 30, 100], [0, 28, 0])]], 0.8);
      return { ...headBase(t), cam: drift(cam, t, 0.5), focus: cam.look, aperture: 5, shake: rise(t, T.swells, T.fast) * fall(t, T.fast + 0.2, T.fast + 0.6) * 0.6, bloom: 0.75 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(HD, 12.5, 26, 6), 'BLOOD VESSEL', t, T.vessel, { side: -1, dx: 200, dy: -340, color: '#ff4d6d', until: T.swells - 0.05 });
      badge(ctx, 'SWELLS UP!', t, T.swells, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: T.rushing - 0.05, size: 120, rot: -0.05 });
      badge(ctx, 'WARM BLOOD RUSH', t, T.rushing, { y: 520, bg: '#ff8a3f', edge: '#b5501f', until: sc.T.end + 0.1, size: 96 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.vessel); S('inflate', T.swells - 0.05, { gain: -8 }); S('heart', T.fast, { gain: -10 }); S('rush', T.rushing - 0.1, { gain: -10 }); },
    review: (sc) => [T.vessel + 0.3, T.fast + 0.2, T.warmb + 0.2],
  };

  VXKIT.scenes.pressure = {
    frame(sc, t) {
      animHead(t);
      const b = beat(t) * L.squeeze(t);
      const cam = camPath(t, [[0, camAt(HD, [10, 22, 140], [2, 20, 0])], [T.pressure - 0.15, camAt(HD, [4, 31, 96], [-1, 30, 0]), 0.3], [T.yelling - 0.15, camAt(HD, [2, 31, 70], [-2, 30, 0]), 0.4]]);
      return { ...headBase(t), cam, focus: cam.look, aperture: 5, shake: b * 0.6 + (t > T.pain && t < T.pain + 0.3 ? 1.0 : 0), tint: lerpCol(0xffffff, 0xffb8b8, b * 0.8 + rise(t, T.pressure, T.pain) * fall(t, T.yelling, T.fix) * 0.3), bloom: 0.75 + b * 0.4, flash: t > T.pain && t < T.pain + 0.07 ? 0.4 : 0, flashCol: 0xff4d6d, ca: 0.014 + b * 0.03 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'NO ROOM!', t, T.room - 0.05, { y: 520, bg: '#c77dff', edge: '#7a3fb5', until: T.pressure - 0.05, size: 120 });
      // squeeze arrows pressing in on the skull
      const k = rise(t, T.skull + 0.2, T.room) * fall(t, T.fix - 0.3, T.fix), b = beat(t) * L.squeeze(t);
      if (k > 0.01) {
        const [cx, cy] = project(at(HD, -2, 31, 0));
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.3, r = 470 - b * 40 - Math.sin(t * 6) * 10;
          ctx.save(); ctx.globalAlpha = k; ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9); ctx.rotate(a + Math.PI);
          ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.moveTo(-46, -30); ctx.lineTo(10, -30); ctx.lineTo(10, -56); ctx.lineTo(64, 0); ctx.lineTo(10, 56); ctx.lineTo(10, 30); ctx.lineTo(-46, 30); ctx.closePath(); ctx.fill();
          ctx.scale(0.78, 0.7); ctx.fillStyle = '#ff4d6d'; ctx.fill(); ctx.restore();
        }
      }
      slam(ctx, 'PRESSURE', t, T.pressure, { y: 520, size: 140, color: '#c77dff', until: T.pain });
      slam(ctx, 'PAIN!', t, T.pain, { y: 520, size: 200, color: '#ff4d6d', until: T.yelling - 0.05 });
      badge(ctx, 'STOP DRINKING THAT!', t, T.stop - 0.05, { y: 520, bg: '#ffd23f', edge: '#c8901a', until: sc.T.end + 0.1, size: 84, color: UI.ink, rot: 0.05 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); for (let x = T.skull; x < T.fix - 0.2; x += 1 / 1.7) S('heart', x + 0.12, { gain: -12 }); S('squeeze', T.room, { gain: -8 }); S('stamp', T.pressure, { gain: -10 }); S('boom', T.pain, { gain: -6 }); S('alarm', T.yelling, { gain: -14, dur: 1 }); },
    review: (sc) => [T.room + 0.3, T.pressure + 0.15, T.pain + 0.2, T.stop + 0.4],
  };

  VXKIT.scenes.fix = {
    frame(sc, t) {
      animHead(t);
      const cam = camPath(t, [[0, camAt(HD, [30, 16, 76], [10, 12, 0])], [T.warm - 0.2, camAt(HD, [16, 20, 136], [3, 18, 0])]], 0.9);
      return { ...headBase(t), cam: drift(cam, t, 0.6), focus: cam.look, aperture: 5, tint: lerpCol(0xffffff, 0xffe2c0, rise(t, T.warm - 0.3, T.up)) };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'THE FIX?', t, T.fix, { y: 520, size: 140, color: '#5fe08a', until: T.press - 0.05 });
      pin3d(ctx, O.tongue.localToWorld(v3(9, 3, 3)), 'TONGUE UP!', t, T.tongue - 0.1, { side: -1, dx: 160, dy: 280, color: '#ff7fae', until: sc.T.end + 0.1 });
      badge(ctx, 'WARM IT UP', t, T.warm, { y: 520, bg: '#ff8a3f', edge: '#b5501f', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.fix, { gain: -14 }); S('squish', T.press + 0.05, { gain: -8 }); S('pin', T.tongue); S('melt', T.warm, { gain: -8 }); S('riser', T.up - 0.2, { gain: -16, dur: 1 }); },
    review: (sc) => [T.fix + 0.2, T.tongue + 0.3, T.up + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const s = rise(t, T.take - 0.2, T.sip2);
      animPark(t, { sip: s });
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const cam = camLerp(camAt(PK, [16, 15, 34], [0, 9, 4], 36), hookCam(0), ease.inOutSine(k));
      return { ...parkBase, cam, focus: at(PK, 0, 11, 4), aperture: 14 };
    },
    ui(ctx, sc, t) { badge(ctx, 'ONE MORE SIP...', t, T.take - 0.1, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: DURATION + 1, size: 100 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.take - 0.05); S('slurp', T.sip2 - 0.05, { gain: -8 }); },
    review: (sc) => [T.then + 0.4, T.sip2 + 0.1, DURATION - 0.05],
  };
  Object.defineProperty(T, 'take', { get() { return cue('take'); } });
})();
