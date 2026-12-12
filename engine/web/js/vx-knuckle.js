// "What's Actually Cracking in Your Knuckles?" (shorts/knuckle-crack): voxel game diorama.
// Worlds: hand    a giant voxel hand on a night-time desk island: fingers curl into a fist, knuckles pop one by one;
//                 an x-ray mode shows the bones are fine
//         joint   a cutaway finger joint: two bone ends with cartilage caps inside a see-through capsule of glowing
//                 fluid; the bones pull apart, a gas bubble pops into being (shockwave), then slowly melts back in
//         mri     an MRI scanner with a giant finger through the ring and a monitor showing the scan (a dark void appears)
//         clinic  a doctor (white coat, glasses) cracks only his left hand while the years fly by; an x-ray lightbox
//                 shows both hands fine; a trophy drops
// HUD: PRESSURE gauge in the joint, a RECHARGE cooldown timer, YEARS + CRACKS counters in the clinic.
'use strict';

(() => {
  const HN = v3(0, 0, 0), JT = v3(400, 0, 0), MR = v3(800, 0, 0), CL = v3(1200, 0, 0);
  const T = {}, O = {};
  const C = { skin: 0xe8a87c, skin2: 0xd8966c, nail: 0xffd8cc, bone: 0xf6f0e0, bone2: 0xe6dcc6, cart: 0xd8f0ff, caps: 0xff9ab0, fluid: 0xffe08a, desk: 0x6a4a3a, desk2: 0x5a3e30 };
  let POPS = [];   // times of knuckle pops on the hand

  // ------------------------------------------------------------ the hand (fingers along +x, back of the hand up)
  const HS = 0.65;
  function seg(len, w, hgt, tip) {
    const g = new THREE.Group(), sk = new Vox(), bn = new Vox();
    for (let x = 0; x < len; x++) for (let y = 0; y < hgt; y++) for (let z = 0; z < w; z++) {
      const edge = y === 0 || y === hgt - 1 || z === 0 || z === w - 1 || x === len - 1;
      if (tip && x === len - 1 && (y === 0 || y === hgt - 1) && (z === 0 || z === w - 1)) continue;
      sk.set(x, y, z, tip && x >= len - 2 && y === hgt - 1 && z > 0 && z < w - 1 ? C.nail : hash(x * 3 + y * 5 + z * 7) < 0.5 ? C.skin : C.skin2);
    }
    bn.box(0, 1, 1, len - 1, hgt - 2, w - 2, (x) => (x === 0 || x === len - 1 ? 0xffffff : 0xbff0ff), 1.8);
    const skin = voxMesh(sk, { size: HS, center: [0, (hgt - 1) / 2, (w - 1) / 2], transparent: true, opacity: 1 });
    const bone = voxMesh(bn, { size: HS, center: [0, (hgt - 1) / 2, (w - 1) / 2] });
    g.add(skin, bone); g.userData = { skin, bone, len: len * HS };
    return g;
  }
  function buildHand() {
    const w = world('hand', new THREE.Group());
    const I = voxIsland({ R: 30, depth: 18, bumps: 0.3, top: [0x4a5a8a, 0x3e4e7a], mid: [0x5a4a6a, 0x4a3a5a], seed: 7 });
    const v = I.v, y0 = 1;
    // desk + monitor + lamp + mug
    v.box(-24, y0 + 7, -16, 24, y0 + 8, 12, (x, y, z) => (y === y0 + 8 ? ((x + z) % 4 ? C.desk : C.desk2) : C.desk2));
    for (const [x, z] of [[-22, -14], [22, -14], [-22, 10], [22, 10]]) v.box(x, y0, z, x + 1, y0 + 6, z + 1, 0x3a2a24);
    v.box(-10, y0 + 9, -15, 10, y0 + 22, -14, 0x1b1b24); v.box(-9, y0 + 10, -13, 9, y0 + 21, -13, (x, y) => ((x + y) % 5 === 0 ? 0x5ad0ff : 0x2a6aff), 0.7); v.box(-1, y0 + 9, -13, 1, y0 + 9, -11, 0x1b1b24);
    v.box(16, y0 + 9, -12, 17, y0 + 18, -11, 0x2a2a35); v.box(13, y0 + 18, -13, 18, y0 + 20, -9, 0xffd23f); v.box(14, y0 + 17, -12, 17, y0 + 17, -10, 0xfff6c8, 2.0);
    v.box(-20, y0 + 9, 0, -16, y0 + 13, 4, (x, y, z) => (x > -20 && x < -16 && z > 0 && z < 4 && y > y0 + 9 ? 0x5a3020 : 0xff6a5a)); v.box(-21, y0 + 10, 1, -21, y0 + 12, 3, 0xff6a5a);
    for (let i = 0; i < 20; i++) { const x = Math.round(lerp(-26, 26, H1(i, 3))), z = Math.round(lerp(-24, 24, H1(i, 4))); if (Math.abs(z) > 17 || Math.abs(x) > 25) v.set(x, I.topAt(x, z), z, 0xb0e0ff, 1.5); }
    w.add(voxMesh(v));
    // hand: palm + wrist + four fingers (3 segments) + thumb
    const H = new THREE.Group(); H.position.set(-2, 12, 0); w.add(H); O.hand = H;
    const palm = seg(16, 18, 6, false); palm.position.set(-16 * HS, 0, 0); H.add(palm);
    const wrist = seg(8, 14, 6, false); wrist.position.set(-24.5 * HS, 0, 0); H.add(wrist);
    O.fingers = [-6.8, -2.2, 2.4, 7].map((z) => z * HS).map((z, i) => {
      const L = [[7, 5, 3], [8, 5, 4], [8, 5, 3], [6, 4, 3]][i];
      const root = new THREE.Group(); root.position.set(0, 0, z); H.add(root);
      const a = seg(L[0], 4, 5, false), b = seg(L[1], 4, 5, false), c = seg(L[2], 4, 5, true);
      root.add(a); b.position.x = a.userData.len; a.add(b); c.position.x = b.userData.len; b.add(c);
      return { root, segs: [a, b, c] };
    });
    const th = new THREE.Group(); th.position.set(-8 * HS, -1.2 * HS, 9.2 * HS); th.rotation.y = -0.7; H.add(th);
    const t1 = seg(6, 4, 4, false), t2 = seg(5, 4, 4, true); th.add(t1); t2.position.x = t1.userData.len; t1.add(t2); O.thumb = [t1, t2];
    O.parts = [palm, wrist, ...O.fingers.flatMap((f) => f.segs), t1, t2];
    O.popFx = vxParticles(w, 80, 0xffe066, 2.6, 0.4);
  }
  function animHand(t, o = {}) {
    // curl into a fist, then a squeeze (pops) and relax
    const curl = o.curl ?? 0, xr = o.xray ?? 0;
    O.fingers.forEach((f, i) => { const k = curl * (1 + i * 0.03); f.segs[0].rotation.z = -k * 1.35; f.segs[1].rotation.z = -k * 1.5; f.segs[2].rotation.z = -k * 1.1; });
    O.thumb[0].rotation.z = -curl * 0.6; O.thumb[1].rotation.z = -curl * 0.9;
    const last = POPS.filter((p) => p <= t).pop() ?? -9, j = t - last < 0.18 ? Math.sin(((t - last) / 0.18) * Math.PI) : 0;
    O.hand.position.y = 12 + j * 0.5; O.hand.rotation.set(0, 0.15, j * 0.04);
    for (const p of O.parts) { p.userData.skin.userData.solid.material.opacity = lerp(1, 0.1, xr); p.userData.skin.userData.solid.material.depthWrite = xr < 0.5; p.userData.bone.visible = xr > 0.02; }
    // sparks at the knuckle that popped
    const ip = POPS.indexOf(last), f = O.fingers[ip % 4];
    if (f && t - last < 0.5) { const kp = f.segs[0].localToWorld(v3(0.3, 1.4, 0)); burst(O.popFx, t, last, kp, { speed: 18, grav: 10, life: 0.5, up: 0.8, scale: 0.9 }); } else O.popFx.userData.count(0);
  }
  const knuckleAt = (i) => O.fingers[i % 4].segs[0].localToWorld(v3(0.3, 1.4, 0));

  // ------------------------------------------------------------ the joint (cutaway)
  function boneEnd(dir) {
    const v = new Vox();
    for (let x = 0; x <= 34; x++) for (let y = -7; y <= 7; y++) for (let z = -7; z <= 3; z++) {
      const r = Math.hypot(y, z), head = x < 6 ? 7 - Math.max(0, 3 - x) * 0.4 + (x < 2 ? -((2 - x) ** 2) * 0.6 : 0) : 5.2 + Math.max(0, 1 - (x - 6) / 6) * 1.8;
      if (r > head) continue;
      const cap = x < 2.5 && r < head;
      v.set(dir * x, y, z, cap ? (hash(y * 3 + z) < 0.5 ? C.cart : 0xc8e8ff) : r > head - 1.2 ? (hash(x * 3 + y + z * 5) < 0.5 ? C.bone : C.bone2) : z === 3 ? 0xe8b8a0 : C.bone2);
    }
    const g = new THREE.Group(); g.add(voxMesh(v, { size: 0.9 })); return g;
  }
  function buildJoint() {
    const w = world('joint', new THREE.Group()); w.position.copy(JT);
    O.boneL = boneEnd(-1); O.boneR = boneEnd(1); w.add(O.boneL, O.boneR);
    // capsule: a translucent sleeve around the gap, cut open toward the camera
    const cv = new Vox();
    for (let x = -14; x <= 14; x++) for (let y = -10; y <= 10; y++) for (let z = -10; z <= 2; z++) { const e = (x / 14) ** 2 * 0.5 + (y / 10) ** 2 + (z / 10) ** 2; if (e <= 1 && e >= 0.78) cv.set(x, y, z, hash(x + y * 3 + z * 7) < 0.5 ? C.caps : 0xff8aa4); }
    O.capsule = voxMesh(cv, { size: 0.9, transparent: true, opacity: 0.45, rough: 0.3 }); w.add(O.capsule); VX.noDepth.push(O.capsule);
    // fluid glow + drifting specks, the bubble
    O.fluid = vxParticles(w, 140, C.fluid, 1.2, 0.45);
    const bv = new Vox(); bv.sphere(0, 0, 0, 5, (x, y, z) => (x < -1 && y > 1 && z > 0 ? 0xffffff : 0xbff0ff), 1.6);
    O.bubble = voxMesh(bv, { size: 0.9, transparent: true }); w.add(O.bubble);
    O.shock = vxParticles(w, 60, 0xffffff, 2.5, 0.5);
    O.ruler = []; // nothing
    // dark stage floor + rim lights
    const fv = new Vox(); for (let x = -50; x <= 50; x++) for (let z = -30; z <= 30; z++) fv.set(x, -14, z, (x + z) % 2 ? 0x241f4f : 0x2a2460); w.add(voxMesh(fv));
  }
  const gap = (t) => 1.5 + 4 * rise(t, T.pull - 0.1, T.apart + 0.3) * fall(t, T.again, T.melt + 0.6) + 1.2 * rise(t, T.crack - 0.05, T.crack + 0.05) * fall(t, T.again, T.melt + 0.6);
  const bubbleK = (t) => pop(t, T.pops - 0.05, 0.35) * (1 - 0.85 * rise(t, T.slowly - 0.2, T.inB + 0.4)) * fall(t, T.but - 0.2, T.but + 0.1);
  function animJoint(t) {
    const g = gap(t);
    O.boneL.position.x = -g / 2 * 0.9; O.boneR.position.x = g / 2 * 0.9;
    const b = bubbleK(t), wob = 1 + Math.sin(t * 7) * 0.04;
    O.bubble.visible = b > 0.01; O.bubble.scale.set(b * wob * 0.9, b * 1.1 * (2 - wob), b);
    for (let i = 0; i < 140; i++) { const a = H1(i, 1) * TAU + t * 0.2 * (H1(i, 2) - 0.5), r = 2 + H1(i, 3) * 6, x = (H1(i, 4) - 0.5) * (g * 0.9 + 6); O.fluid.userData.put(i, [x + Math.sin(t + i) * 0.4, Math.sin(a) * r, Math.cos(a) * r * 0.6 - 2], [t + i, i, 0], 0.6 + 0.4 * Math.sin(t * 2 + i)); }
    O.fluid.userData.count(140);
    burst(O.shock, t, T.crack - 0.02, v3(0, 0, 0), { speed: 40, grav: 0, life: 0.5, up: 0, spread: 2, scale: 1.2 });
  }

  // ------------------------------------------------------------ MRI
  function buildMRI() {
    const w = world('mri', new THREE.Group()); w.position.copy(MR);
    const v = new Vox();
    for (let x = -40; x <= 40; x++) for (let z = -26; z <= 26; z++) v.set(x, 0, z, (x + z) % 2 ? 0xdde4ee : 0xcfd8e4);
    for (let x = -40; x <= 40; x++) for (let y = 1; y <= 40; y++) v.set(x, y, -26, y === 14 ? 0x9ab8d8 : 0xe8eef6);
    // the scanner: a thick ring
    for (let a = 0; a < 360; a += 1.5) { const ra = (a * Math.PI) / 180; for (let r = 9; r <= 17; r++) for (let z = -6; z <= 6; z++) { const x = Math.round(Math.cos(ra) * r), y = Math.round(Math.sin(ra) * r) + 19; if (y >= 1) v.set(x, y, z, r <= 9.5 ? 0x5ad0ff : r > 16 ? 0xc8d0dc : z === 6 && r === 13 ? 0x2a6aff : 0xf4f6fa, r <= 9.5 ? 1.4 : 0); } }
    v.box(-8, 1, -8, 8, 4, 8, 0xc8d0dc); v.box(-4, 5, -26, 4, 10, 26, (x, y) => (y === 10 ? 0x9ab8d8 : 0xdde4ee));
    // monitor
    v.box(20, 1, -8, 21, 14, -7, 0x3a3f50); v.box(13, 14, -9, 37, 40, -8, 0x2a2f40);
    w.add(voxMesh(v));
    O.scan = pixelTexture(48, 52);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(22, 24), new THREE.MeshBasicMaterial({ map: O.scan.tx, toneMapped: false })); sm.position.set(25, 27, -7.4); w.add(sm);
    // giant finger through the ring (segments)
    const f = new Vox(); for (let x = -34; x <= 30; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (y * y + z * z <= 10 + (x > 26 ? -((x - 26) ** 2) : 0)) f.set(x, y, z, x > 27 && y === 3 ? C.nail : (Math.abs(x - 2) < 1 || Math.abs(x - 14) < 1) && y > 1 ? C.skin2 : C.skin);
    O.mfinger = voxMesh(f); O.mfinger.position.set(0, 19, 0); O.mfinger.rotation.y = Math.PI / 2; w.add(O.mfinger);
  }
  function drawScan(t) {
    const g = O.scan.g, W2 = 48, H2 = 52;
    g.fillStyle = '#05060a'; g.fillRect(0, 0, W2, H2);
    const gp = 2 + 3 * rise(t, T.filmed - 0.1, T.filmed + 0.4);
    // finger silhouette + two bones meeting at the joint
    g.fillStyle = '#4a4e58'; g.fillRect(12, 2, 24, 48);
    g.fillStyle = '#b8bcc8'; g.fillRect(17, 3, 14, 22 - gp / 2); g.fillRect(17, 27 + gp / 2, 14, 22 - gp / 2);
    g.fillStyle = '#d8dce8'; g.fillRect(16, 23 - gp / 2, 16, 3); g.fillRect(16, 26 + gp / 2, 16, 3);
    // the cavity: a black void that appears
    const k = pop(t, T.mri - 0.3, 0.3);
    if (k > 0.01) { g.fillStyle = '#000000'; g.beginPath(); g.ellipse(24, 26, 6 * k, Math.max(0.5, gp / 2) * k + 1, 0, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(90,208,255,0.9)'; g.fillRect(0, (t * 30) % H2, W2, 1);
    g.fillStyle = '#5ad0ff'; g.font = '6px monospace'; g.fillText('MRI', 2, 7);
    if (k > 0.5 && Math.sin(t * 10) > 0) { g.strokeStyle = '#ff4d6d'; g.lineWidth = 1; g.beginPath(); g.arc(24, 26, 10, 0, TAU); g.stroke(); }
    O.scan.tx.needsUpdate = true;
  }

  // ------------------------------------------------------------ clinic
  function buildClinic() {
    const w = world('clinic', new THREE.Group()); w.position.copy(CL);
    const v = new Vox();
    for (let x = -40; x <= 40; x++) for (let z = -24; z <= 24; z++) v.set(x, 0, z, (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? 0xe8e0d0 : 0xd8d0c0);
    for (let x = -40; x <= 40; x++) for (let y = 1; y <= 44; y++) v.set(x, y, -24, y < 12 ? 0x7aa8a0 : 0xdfe8e4);
    // lightbox with two x-rays (textures added below)
    v.box(-22, 20, -23, 22, 40, -23, 0x2a2f40);
    // desk, certificates, plant
    v.box(10, 1, -8, 30, 9, 4, (x, y) => (y === 9 ? 0x8a5a30 : 0x6b4529)); v.box(-36, 24, -23, -27, 32, -23, 0xfff4d8); v.box(-35, 25, -22, -28, 31, -22, 0xf4e8c8); v.box(-33, 27, -22, -30, 28, -22, 0xc8901a);
    v.box(-34, 1, 10, -30, 5, 14, 0xc06040); v.sphere(-32, 9, 12, 4, 0x3aa045, 0, 1);
    w.add(voxMesh(v));
    O.xr = [0, 1].map((i) => { const p = pixelTexture(40, 52); const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), new THREE.MeshBasicMaterial({ map: p.tx, toneMapped: false })); m.position.set(i ? 10.5 : -10.5, 30, -22.4); w.add(m); return p; });
    O.xr.forEach((p, i) => {
      const g = p.g; g.fillStyle = '#0a1a3a'; g.fillRect(0, 0, 40, 52); g.fillStyle = '#d8e8ff';
      const mx = (x) => (i ? x : 40 - x);   // left hand is mirrored
      g.fillRect(Math.min(mx(12), mx(28)), 34, 16, 14);
      [[10, 4], [16, 2], [22, 3], [28, 6]].forEach(([x, y0]) => { g.fillRect(Math.min(mx(x), mx(x + 3)), y0, 3, 10); g.fillRect(Math.min(mx(x), mx(x + 3)), y0 + 11, 3, 8); g.fillRect(Math.min(mx(x), mx(x + 3)), y0 + 20, 3, 10); });
      g.fillRect(Math.min(mx(30), mx(34)), 26, 4, 10);
      g.fillStyle = '#ffffff'; g.font = '7px monospace'; g.fillText(i ? 'R' : 'L', i ? 33 : 2, 50);
      p.tx.needsUpdate = true;
    });
    O.doc = voxChar({ size: 0.6, shirt: 0xf4f4f4, pants: 0x3a3a5a, hair: 0xd8d8d8, skin: 0xf0c4a4, badgeCol: 0x3d7bd9,
      hat: (h) => { h.box(-4, 3, 4, -1, 4, 4, 0x2a2a35); h.box(0, 3, 4, 3, 4, 4, 0x2a2a35); h.set(-3, 4, 4, 0xbfe6ff); h.set(1, 4, 4, 0xbfe6ff); } });
    O.doc.root.position.set(0, 1, 6); w.add(O.doc.root);
    const tv = new Vox(); tv.box(-3, 0, -3, 3, 1, 3, 0x6b4529); tv.box(-1, 2, -1, 1, 5, 1, 0xe3b54a); for (let y = 6; y <= 11; y++) { const r = y < 8 ? 3 : 4 - (y - 8) * 0.4; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= r * r && !(y > 7 && x * x + z * z < (r - 1.2) ** 2)) tv.set(x, y, z, hash(x + y * 3 + z) < 0.5 ? 0xffd23f : 0xe3b54a, 0.9); }
    tv.box(-6, 9, 0, -4, 10, 0, 0xe3b54a); tv.box(4, 9, 0, 6, 10, 0, 0xe3b54a);
    O.trophy = voxMesh(tv, { size: 0.6, metal: 0.3, rough: 0.4 }); w.add(O.trophy);
    O.confetti = vxParticles(w, 120, 0xffffff, 1.5, 0.5); tintParticles(O.confetti, [0xff4d6d, 0xffd23f, 0x5fe08a, 0x4db8ff, 0xc77dff]);
    O.dpop = vxParticles(w, 40, 0xffe066, 2.4, 0.35);
  }
  const docPops = (t) => { const a = T.one + 0.2, out = []; for (let x = a; x < T.then - 0.2; x += 0.55) out.push(x); return out; };
  function animClinic(t) {
    const D = O.doc, pops = docPops(t), last = pops.filter((p) => p <= t).pop() ?? -9, j = t - last < 0.2 ? Math.sin(((t - last) / 0.2) * Math.PI) : 0;
    const crackOn = t > T.one && t < T.then;
    D.root.rotation.y = 0.15;
    if (crackOn) D.pose({ armL: [-1.4 - j * 0.3, 0.3, -0.3], armR: [-1.2 + j * 0.2, -0.3, 0.3], head: [0.15, 0.2, 0] });
    else if (t > T.prize - 0.1) { const b = Math.sin(t * 8); D.pose({ armL: [-2.8, 0, -0.4 + b * 0.1], armR: [-2.8, 0, 0.4 - b * 0.1], open: true }); D.root.position.y = 1 + Math.abs(b) * 0.6; }
    else D.pose({ armR: [-0.3, 0, 0.5], head: [-0.1, -0.4, 0] });
    if (crackOn && last > 0) { D.root.updateMatrixWorld(true); burst(O.dpop, t, last, D.armL.localToWorld(v3(0, -4.6, 0.5)).sub(CL), { speed: 12, grav: 8, life: 0.4, up: 0.8, scale: 0.8 }); } else O.dpop.userData.count(0);
    const tk = prog(t, T.prize - 0.1, T.prize + 0.35, ease.in);
    O.trophy.visible = t > T.prize - 0.15; O.trophy.position.set(16, lerp(40, 10, tk) + (tk >= 1 ? Math.sin(clamp((t - T.prize - 0.35) / 0.3) * Math.PI) * 1.2 : 0), -2); O.trophy.rotation.y = t * 1.2;
    burst(O.confetti, t, T.prize + 0.3, v3(16, 16, -2), { speed: 30, grav: 14, life: 2.2, up: 1.1, spread: 0.6, scale: 1.2 });
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      crack1: q('crack'), knuckles: q('knuckles'), its: q("It's not"), bones: q('bones'), between: q('Between'), pocket: q('pocket'), fluid: q('fluid'),
      pull: q('pull'), apart: q('apart'), pressure: q('pressure'), drops: q('drops'), gas: q('gas bubble'), pops: q('pops'), life: q('life'), crack: q('crack#2'),
      scientists: q('Scientists'), filmed: q('filmed'), mri: q('MRI'), andYou: q('And you'), again: q('again'), twenty: q('twenty'), minutes: q('minutes'), slowly: q('slowly'), melt: q('melt'), inB: q('back in'),
      but: q('But does'), arth: q('arthritis'), one: q('One doctor'), cracked: q('cracked'), left: q('left hand'), sixty: q('sixty'), years: q('years'),
      then: q('Then he'), checked: q('checked'), no: q('No arthritis'), either: q('either hand'), won: q('He won'), prize: q('prize'), go: q('Go on'), crackThem: q('Crack them'),
    });
    POPS = [T.crack1 + 0.05, T.knuckles - 0.15, T.knuckles + 0.15, T.knuckles + 0.45, T.crackThem, T.crackThem + 0.2, T.crackThem + 0.4, T.crackThem + 0.6];
    buildHand(); buildJoint(); buildMRI(); buildClinic();
  };

  // ------------------------------------------------------------ HUD
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 14, w, h, 28); ctx.fill();
    ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y + 8, w, h, 28); ctx.fill();
    ctx.fillStyle = 'rgba(27,22,64,0.9)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y, w, h + 8, 28); ctx.stroke();
  }
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    if (h.kind === 'pressure') {
      panel(ctx, 50, 160, 420, 150);
      ctx.font = `400 30px '${UI.font}'`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PRESSURE', 260, 192);
      const p = h.p, n = 8;
      for (let i = 0; i < n; i++) { const on = p * n > i + 0.2; ctx.fillStyle = on ? (p < 0.3 ? '#4db8ff' : '#5fe08a') : 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(80 + i * 46, 222, 38, 60, 8); ctx.fill(); }
      if (p < 0.3) { ctx.save(); ctx.globalAlpha *= Math.sin(t * 14) > 0 ? 1 : 0.4; gameText(ctx, '▼ LOW', 600, 236, 52, '#4db8ff', { depth: 3 }); ctx.restore(); }
    } else if (h.kind === 'cool') {
      panel(ctx, W / 2 - 300, 160, 600, 170);
      ctx.font = `400 32px '${UI.font}'`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RECHARGE', W / 2, 196);
      const s = Math.max(0, Math.round(h.left)), mm = String(Math.floor(s / 60)).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
      gameText(ctx, `${mm}:${ss}`, W / 2, 266, 84, s > 0 ? '#ffd23f' : '#5fe08a', { depth: 5 });
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(W / 2 - 260, 312, 520, 10, 5); ctx.fill();
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.roundRect(W / 2 - 260, 312, 520 * (1 - s / 1200), 10, 5); ctx.fill();
    } else if (h.kind === 'doc') {
      chip(ctx, 'YEARS', String(h.years), 50, 170, { w: 300, h: 120, size: 62 });
      chip(ctx, 'LEFT-HAND CRACKS', h.cracks, W - 520, 170, { w: 470, h: 120, size: 54, color: '#ff7fae', labelSize: 26 });
    }
    ctx.restore();
  };

  // ------------------------------------------------------------ scenes
  const handBase = { world: 'hand', bg: ['#1a1840', '#4a3a8a'], bgGlow: 0.6, hemi: [0xdfe0ff, 0x30285a, 0.8], sun: { dir: v3(0.4, 1, 0.7), color: 0xfff0e0, i: 2.0 }, shadowAt: HN, shadowR: 38, exposure: 0.72, bloom: 0.5, bloomThr: 1.2 };
  const hookCam = (t) => camAt(HN, [40 - t * 0.4, 27, 22 + t * 0.4], [-3, 10.5, 0], 36);
  const curlAt = (t) => rise(t, 0, 0.4) * fall(t, T.its - 0.1, T.its + 0.3);
  VXKIT.scenes.hook = {
    frame(sc, t) {
      const xr = rise(t, T.its - 0.1, T.its + 0.2);
      animHand(t, { curl: curlAt(t), xray: xr });
      const last = POPS.filter((p) => p <= t).pop() ?? -9;
      const cam = camLerp(hookCam(t), camAt(HN, [26, 40, 30], [-4, 10.5, 0], 36), rise(t, T.its - 0.2, T.bones));
      return { ...handBase, cam, focus: at(HN, 0, 11, 0), aperture: 5, shake: t - last < 0.15 ? 0.6 : 0, tint: lerpCol(0xffffff, 0x9ac8ff, xr), bloom: 0.5 + xr * 0.4, exposure: lerp(0.72, 0.55, xr), bg: lerpSky(handBase.bg, ['#050a1a', '#0a1a3a'], xr) };
    },
    ui(ctx, sc, t) {
      POPS.slice(0, 4).forEach((p, i) => { const lt = t - p; if (lt < 0 || lt > 0.6) return; const [x, y] = project(knuckleAt(i)); const k = pop(t, p, 0.2) * (1 - prog(t, p + 0.4, p + 0.6)); ctx.save(); ctx.translate(x + (i % 2 ? 70 : -70), y - 120 - lt * 100); ctx.rotate(i % 2 ? 0.12 : -0.12); ctx.scale(k, k); gameText(ctx, i === 3 ? 'CRACK!' : 'POP!', 0, 0, i === 3 ? 96 : 70, '#ffd23f'); ctx.restore(); });
      badge(ctx, 'NOT YOUR BONES', t, T.bones - 0.1, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 100 });
    },
    sfx(sc, S) { POPS.slice(0, 4).forEach((p) => S('pop', p, { gain: -4 })); S('xray', T.its - 0.05, { gain: -10 }); S('pin', T.bones - 0.05); },
    review: (sc) => [0.6, T.knuckles + 0.5, T.bones + 0.3],
  };

  const jointBase = (t) => ({ world: 'joint', bg: ['#14102e', '#3a2a6a'], bgGlow: 0.7, hemi: [0xffeef4, 0x2a2050, 0.85], sun: { dir: v3(0.3, 0.9, 1), color: 0xfff4ea, i: 1.9 }, shadowAt: JT, shadowR: 40, exposure: 0.6, bloom: 0.55, bloomThr: 1.25, hud: { show: rise(t, T.pull, T.pull + 0.3) * fall(t, T.andYou - 0.3, T.andYou), kind: 'pressure', p: lerp(0.85, 0.12, rise(t, T.pressure, T.drops + 0.3)) * (t > T.crack ? 0 : 1) + (t > T.crack ? lerp(0.12, 0.6, rise(t, T.crack, T.crack + 1)) : 0) } });
  VXKIT.scenes.joint = {
    frame(sc, t) {
      animJoint(t);
      const cam = camPath(t, [[0, camAt(JT, [16, 22, 150], [0, 0, 0])], [T.pocket - 0.2, camAt(JT, [8, 10, 100], [0, 0, 0])], [T.pull - 0.2, camAt(JT, [-8, 14, 118], [0, 0, 0])], [T.gas - 0.3, camAt(JT, [4, 6, 80], [0, 0, 0])], [T.crack - 0.1, camAt(JT, [2, 8, 112], [0, 0, 0]), 0.2]], 0.8);
      return { ...jointBase(t), cam: drift(cam, t, 0.5), focus: cam.look, aperture: 6, shake: t > T.crack - 0.02 && t < T.crack + 0.3 ? 1.6 : 0, flash: t > T.crack - 0.02 && t < T.crack + 0.05 ? 0.6 : 0, bloom: t > T.pops ? 0.7 : 0.55 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(JT, 0, -7.5, 0), 'SLIPPERY FLUID', t, T.fluid - 0.1, { side: 1, dx: 100, dy: 260, color: '#ffd23f', until: T.pull });
      // pull arrows on either side
      const k = rise(t, T.pull - 0.1, T.pull + 0.2) * fall(t, T.pressure + 0.2, T.pressure + 0.5);
      if (k > 0.01) for (const sd of [-1, 1]) { const [x, y] = project(at(JT, sd * 22, 0, 0)); ctx.save(); ctx.globalAlpha = k; ctx.translate(x + sd * 30 * Math.sin(t * 8), y); ctx.scale(sd, 1); ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.moveTo(-50, -34); ctx.lineTo(20, -34); ctx.lineTo(20, -64); ctx.lineTo(80, 0); ctx.lineTo(20, 64); ctx.lineTo(20, 34); ctx.lineTo(-50, 34); ctx.closePath(); ctx.fill(); ctx.scale(0.8, 0.72); ctx.fillStyle = '#ff8a3f'; ctx.fill(); ctx.restore(); }
      badge(ctx, 'PULL APART', t, T.pull, { y: 520, bg: '#ff8a3f', edge: '#b5501f', until: T.gas - 0.1, size: 110 });
      pin3d(ctx, at(JT, 0, 4, 2), 'GAS BUBBLE', t, T.pops, { side: 1, dx: 120, dy: -280, color: '#7fdcff', until: T.crack - 0.05 });
      slam(ctx, 'CRACK!', t, T.crack, { y: 520, size: 220, color: '#ffd23f', until: sc.T.end + 0.1 });
      speedLines(ctx, t, fall(t, T.crack, T.crack + 0.45) * (t > T.crack ? 1 : 0), { alpha: 0.5 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.12); S('squish', T.pocket, { gain: -12 }); S('pin', T.fluid - 0.05); S('stretch', T.pull - 0.05, { gain: -8 }); S('down', T.pressure, { gain: -10 }); S('bubble', T.pops - 0.05, { gain: -6 }); S('pop', T.crack - 0.02, { gain: 0 }); S('boom', T.crack, { gain: -10 }); },
    review: (sc) => [T.pocket + 0.3, T.pull + 0.4, T.pops + 0.3, T.crack + 0.15],
  };

  const mriBase = { world: 'mri', bg: ['#cfe0f4', '#f4f8ff'], hemi: [0xffffff, 0x8a9ab0, 0.95], sun: { dir: v3(0.3, 1, 0.6), color: 0xffffff, i: 1.7 }, shadowAt: MR, shadowR: 50, exposure: 0.85, bloom: 0.5 };
  VXKIT.scenes.mri = {
    frame(sc, t) {
      drawScan(t);
      const cam = camPath(t, [[0, camAt(MR, [-30, 34, 92], [4, 20, 0])], [T.mri - 0.6, camAt(MR, [24, 28, 44], [25, 27, -7]), 0.7]]);
      return { ...mriBase, cam: drift(cam, t, 0.4), focus: cam.look, aperture: 5 };
    },
    ui(ctx, sc, t) { badge(ctx, 'FILMED IN AN MRI', t, T.filmed - 0.1, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 96 }); pin3d(ctx, at(MR, 25, 27, -7), 'THE BUBBLE', t, T.mri + 0.1, { side: -1, dx: 120, dy: 330, color: '#ff4d6d', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('mriS', sc.T.at + 0.1, { gain: -10, dur: 2.5 }); S('pin', T.filmed - 0.05); S('beep', T.mri, { gain: -10 }); },
    review: (sc) => [T.filmed + 0.3, T.mri + 0.4],
  };

  VXKIT.scenes.cool = {
    frame(sc, t) {
      animJoint(t);
      const cam = camPath(t, [[0, camAt(JT, [-10, 10, 96], [0, 0, 0])], [T.slowly - 0.3, camAt(JT, [6, 5, 74], [0, 0, 0])]], 1.0);
      const left = lerp(1200, 0, rise(t, T.twenty - 0.1, T.but - 0.15));
      return { ...jointBase(t), cam: drift(cam, t, 0.4), focus: cam.look, aperture: 5, hud: { show: rise(t, sc.T.at, sc.T.at + 0.3), kind: 'cool', left } };
    },
    ui(ctx, sc, t) {
      const lockK = pop(t, T.again - 0.2, 0.3) * fall(t, T.twenty - 0.1, T.twenty + 0.1);
      badge(ctx, 'LOCKED', t, T.again - 0.2, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: T.twenty, size: 120 }); void lockK;
      badge(ctx, '~20 MINUTES', t, T.twenty, { y: 520, bg: '#ffd23f', edge: '#c8901a', until: T.slowly - 0.05, size: 110, color: UI.ink });
      badge(ctx, 'MELTS BACK IN', t, T.melt - 0.1, { y: 520, bg: '#7fdcff', edge: '#2f8ab5', until: sc.T.end + 0.1, size: 100, color: UI.ink });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('buzzer', T.again - 0.15, { gain: -10 }); S('tick', T.twenty, { gain: -12, dur: 3 }); S('fizz', T.slowly, { gain: -10 }); },
    review: (sc) => [T.again, T.twenty + 0.4, T.melt + 0.4],
  };

  const clinicBase = { world: 'clinic', bg: ['#cfe8e0', '#f4fff8'], hemi: [0xffffff, 0x7a9a90, 0.95], sun: { dir: v3(0.4, 1, 0.7), color: 0xfff4e0, i: 1.8 }, shadowAt: CL, shadowR: 45, exposure: 0.82, bloom: 0.5 };
  const docHud = (t) => ({ show: rise(t, T.one, T.one + 0.3) * fall(t, T.won - 0.2, T.won + 0.1), kind: 'doc', years: Math.round(lerp(0, 60, rise(t, T.left, T.years + 0.3))), cracks: Math.round(lerp(0, 36500, Math.pow(rise(t, T.left, T.years + 0.3), 1.6))).toLocaleString('en-US') + (t > T.years + 0.3 ? '+' : '') });
  VXKIT.scenes.doctor = {
    frame(sc, t) {
      animClinic(t);
      const cam = camPath(t, [[0, camAt(CL, [-14, 22, 60], [0, 12, 4])], [T.one - 0.2, camAt(CL, [-8, 14, 34], [0, 9.5, 6])], [T.sixty - 0.2, camAt(CL, [-18, 18, 52], [0, 10, 5])]], 0.8);
      return { ...clinicBase, cam: drift(cam, t, 0.5), focus: at(CL, 0, 10, 6), aperture: 5, hud: docHud(t) };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'ARTHRITIS?', t, T.arth - 0.05, { y: 520, size: 140, color: '#ff4d6d', until: T.one });
      const D = O.doc; D.root.updateMatrixWorld(true);
      pin3d(ctx, D.armL.localToWorld(v3(0, -4.6, 0)), 'LEFT: CRACK', t, T.left - 0.1, { side: 1, dx: 140, dy: 220, color: '#ff7fae', until: sc.T.end + 0.1 });
      pin3d(ctx, D.armR.localToWorld(v3(0, -4.6, 0)), 'RIGHT: NEVER', t, T.left + 0.3, { side: -1, dx: 140, dy: 300, color: '#5fe08a', until: sc.T.end + 0.1 });
      slam(ctx, '60 YEARS', t, T.years - 0.1, { y: 520, size: 150, color: '#ffd23f', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.arth, { gain: -12 }); for (const p of docPops()) S('pop', p, { gain: -10 }); S('flip', T.left, { gain: -12, dur: 1.4 }); S('ding', T.years, { gain: -8 }); },
    review: (sc) => [T.arth + 0.3, T.left + 0.3, T.years + 0.3],
  };

  VXKIT.scenes.checked = {
    frame(sc, t) {
      animClinic(t);
      const cam = camPath(t, [[0, camAt(CL, [0, 29, 96], [0, 28, -22])], [T.won - 0.25, camAt(CL, [-6, 20, 56], [6, 12, 0])]], 0.7);
      return { ...clinicBase, cam: drift(cam, t, 0.4), focus: cam.look, aperture: 5, hud: docHud(t), bloom: t > T.prize ? 0.7 : 0.5 };
    },
    ui(ctx, sc, t) {
      [-10.5, 10.5].forEach((x, i) => { const k = pop(t, T.no + i * 0.25, 0.3) * fall(t, T.won - 0.3, T.won - 0.1); if (k < 0.01) return; const [px, py] = project(at(CL, x + 6, 24, -22)); ctx.save(); ctx.translate(px, py); ctx.scale(k, k); ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.arc(0, 8, 62, 0, TAU); ctx.fill(); ctx.fillStyle = '#5fe08a'; ctx.beginPath(); ctx.arc(0, 0, 58, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(-6, 22); ctx.lineTo(28, -18); ctx.stroke(); ctx.restore(); });
      badge(ctx, 'NO ARTHRITIS', t, T.no - 0.05, { y: 520, bg: '#5fe08a', edge: '#2a9a55', until: T.won - 0.1, size: 110 });
      badge(ctx, 'IG NOBEL PRIZE 2009', t, T.prize, { y: 520, bg: '#ffd23f', edge: '#c8901a', until: sc.T.end + 0.1, size: 88, color: UI.ink });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('xray', T.checked, { gain: -12 }); S('ding', T.no + 0.05, { gain: -8 }); S('ding', T.either, { gain: -8 }); S('clunk', T.prize + 0.3, { gain: -8 }); S('cheer', T.prize + 0.3, { gain: -10, dur: 2 }); },
    review: (sc) => [T.checked + 0.4, T.either + 0.3, T.prize + 0.6],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const c = rise(t, T.go, T.crackThem - 0.05) * fall(t, DURATION - 0.6, DURATION - 0.05);
      animHand(t, { curl: c });
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const last = POPS.filter((p) => p <= t).pop() ?? -9;
      const cam = camLerp(camAt(HN, [50, 36, 50], [-3, 10, 0], 36), hookCam(0), ease.inOutSine(k));
      return { ...handBase, cam, focus: at(HN, 0, 11, 0), aperture: 5, shake: t - last < 0.15 ? 0.6 : 0 };
    },
    ui(ctx, sc, t) {
      POPS.slice(4).forEach((p, i) => { const lt = t - p; if (lt < 0 || lt > 0.6) return; const [x, y] = project(knuckleAt(i)); const k = pop(t, p, 0.2) * (1 - prog(t, p + 0.4, p + 0.6)); ctx.save(); ctx.translate(x + (i % 2 ? 70 : -70), y - 120 - lt * 100); ctx.scale(k, k); gameText(ctx, 'POP!', 0, 0, 76, '#ffd23f'); ctx.restore(); });
      badge(ctx, 'GO ON...', t, T.go - 0.05, { y: 520, bg: '#c77dff', edge: '#7a3fb5', until: DURATION + 1, size: 120 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.go - 0.05); POPS.slice(4).forEach((p) => S('pop', p, { gain: -4 })); },
    review: (sc) => [T.go + 0.3, T.crackThem + 0.3, DURATION - 0.05],
  };
})();
