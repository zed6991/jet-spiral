// "You Did Remember Being a Baby" (shorts/baby-memory): voxel game diorama.
// Worlds: nursery  a cosy room: crib, toy blocks, a mobile; a big-headed blocky baby; glowing memory cubes stream into its head
//         brain    a cutaway voxel brain with the hippocampus (a curled glowing seahorse) that is dim, then switches on
//         scan     an MRI ring: the baby slides in on a bed, a screen flips through pictures, a hologram brain lights up
//         vault    deep inside the mind: a huge locked door with a glowing keyhole; the key tumbles away; behind it (x-ray at the end)
//                  a room holding a first-birthday cake with one candle
'use strict';

(() => {
  const NU = v3(0, 0, 0), BR = v3(300, 0, 0), SC = v3(600, 0, 0), VA = v3(900, 0, 0);
  const T = {}, O = {};
  const MEM = [0xff4d6d, 0x4db8ff, 0xffd23f, 0x7dff8a, 0xc77dff, 0xff8a3d];

  function makeBaby() {
    const b = voxChar({ skin: 0xf6cfae, hair: 0xe0b060, shirt: 0xfff1a8, pants: 0xfff1a8, shoes: 0xf6cfae, belt: null });
    b.head.scale.setScalar(1.45); b.root.scale.setScalar(0.75);
    return b;
  }
  function sit(b, t, o = {}) { b.pose({ legL: [-1.45, 0, -0.15], legR: [-1.45, 0, 0.15], armL: [-0.6 + Math.sin(t * 3) * 0.3 * (o.wave ?? 1), 0, -0.3], armR: [-0.6 - Math.sin(t * 3 + 1) * 0.3 * (o.wave ?? 1), 0, 0.3], head: [0.1, Math.sin(t * 1.3) * 0.25, 0], open: o.open }); b.root.position.y = -3.4 * 0.75; }

  // a brain: ellipsoid with folds; cut = keep only z <= 0 (cross-section faces +z)
  function brainVox(cut) {
    const v = new Vox();
    for (let x = -15; x <= 15; x++) for (let y = -10; y <= 11; y++) for (let z = -11; z <= 11; z++) {
      const e = (x / 15) ** 2 + (y / 10.5) ** 2 + (z / 11) ** 2; if (e > 1) continue;
      if (cut && z > 0) continue;
      if (y < -6 && x < -4) continue;
      const fold = Math.sin(x * 0.9 + Math.sin(y * 0.7) * 2) * Math.cos(z * 0.8 + y * 0.3);
      const inner = cut && z === 0 && e < 0.75;
      v.set(x, y, z, inner ? (e < 0.4 ? 0xf2b8c6 : 0xe89aae) : fold > 0.3 ? 0xff9ab4 : fold < -0.4 ? 0xd8607e : 0xf47a98);
    }
    for (let x = 6; x <= 14; x++) for (let y = -10; y <= -5; y++) for (let z = -6; z <= (cut ? 0 : 6); z++) if (((x - 10) / 5) ** 2 + ((y + 7) / 3.5) ** 2 + (z / 6) ** 2 <= 1) v.set(x, y, z, 0xd86a88);  // cerebellum
    return v;
  }
  function hippoVox(z0) {
    const v = new Vox();
    for (let k = 0; k <= 40; k++) { const a = k / 40; const x = Math.round(lerp(-7, 6, a)), y = Math.round(-2 + Math.sin(a * Math.PI) * 3 - a * 2), r = a > 0.85 ? 0 : 1; v.sphere(x, y, z0, r, 0xffd23f, 2.2); }
    for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI * 1.3; v.set(6 + Math.round(Math.cos(a) * 2), -4 - Math.round(Math.sin(a) * 2), z0, 0xffd23f, 2.2); }  // the curl
    return v;
  }

  function buildNursery() {
    const w = world('nursery', new THREE.Group());
    const v = new Vox();
    v.box(-34, -1, -24, 34, 0, 24, (x, y, z) => ((Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? 0xc8a07a : 0xb88e68));
    v.box(-34, 1, -24, 34, 40, -24, (x, y) => (y > 14 && y < 17 ? 0xfff6e6 : Math.floor(x / 3) % 2 ? 0xbfe4ff : 0xaad8f8));
    v.box(-34, 1, -24, -34, 40, 24, (x, y, z) => (Math.floor(z / 3) % 2 ? 0xffd6e4 : 0xf8c8da));
    v.box(-20, 18, -23, -8, 30, -23, 0xfff6e6); v.box(-19, 19, -23, -9, 29, -23, 0x8fd0ff); v.box(-14, 19, -23, -14, 29, -23, 0xfff6e6);  // window
    // crib: rails around a mattress
    v.box(-10, 4, -8, 10, 5, 8, 0xffffff); v.box(-10, 6, -8, 10, 6, 8, 0xbfe9ff);
    for (let x = -10; x <= 10; x += 2) { v.box(x, 6, -8, x, 14, -8, 0xf4ead8); v.box(x, 6, 8, x, 10, 8, 0xf4ead8); }
    for (let z = -8; z <= 8; z += 2) { v.box(-10, 6, z, -10, 14, z, 0xf4ead8); v.box(10, 6, z, 10, 14, z, 0xf4ead8); }
    v.box(-10, 14, -8, 10, 14, -8, 0xe8d8c0); v.box(-10, 10, 8, 10, 10, 8, 0xe8d8c0); v.box(-10, 14, -8, -10, 14, 8, 0xe8d8c0); v.box(10, 14, -8, 10, 14, 8, 0xe8d8c0);
    for (const [x, z] of [[-10, -8], [10, -8], [-10, 8], [10, 8]]) v.box(x, 1, z, x, 5, z, 0xe8d8c0);
    // toy blocks on the floor
    [[18, 1, 10, 0xff4d6d], [22, 1, 9, 0x4db8ff], [20, 4, 10, 0xffd23f], [-20, 1, 12, 0x7dff8a], [-17, 1, 15, 0xc77dff]].forEach(([x, y, z, c]) => v.box(x, y, z, x + 2, y + 2, z + 2, c));
    w.add(voxMesh(v));
    const mb = new Vox(); mb.box(0, 0, 0, 0, 6, 0, 0xd8d0c0); mb.box(-6, 0, 0, 6, 0, 0, 0xd8d0c0);
    [[-6, 0xff4d6d], [6, 0x4db8ff]].forEach(([x, c]) => { mb.box(x, -3, 0, x, -1, 0, 0xd8d0c0); mb.sphere(x, -5, 0, 1.4, c); });
    O.mobile = voxMesh(mb, { size: 0.6 }); O.mobile.position.set(0, 26, 0); w.add(O.mobile);
    O.baby = makeBaby(); O.baby.root.position.set(0, 0, 0); O.babyG = new THREE.Group(); O.babyG.add(O.baby.root); O.babyG.position.set(0, 6.5, 1); w.add(O.babyG);
    O.mem = vxParticles(w, 60, 0xffffff, 1.8, 0.9); tintParticles(O.mem, MEM);
  }
  function memStream(t, k, target, n = 60) {
    const cnt = Math.round(n * clamp(k));
    for (let i = 0; i < cnt; i++) {
      const lt = ((t * 0.45 + H1(i, 1)) % 1), a = H1(i, 2) * TAU, r = 18 + H1(i, 3) * 10;
      const from = v3(Math.cos(a) * r, 4 + H1(i, 4) * 20, Math.sin(a) * r * 0.7);
      const p = from.lerp(target, ease.in(lt));
      O.mem.userData.put(i, [p.x, p.y + Math.sin(lt * Math.PI) * 6, p.z], [t * 2 + i, t + i, 0], 1.1 * (1 - lt * 0.7));
    }
    O.mem.userData.count(cnt);
  }

  function buildBrain() {
    const w = world('brain', new THREE.Group()); w.position.copy(BR);
    O.brain = voxMesh(brainVox(true), { size: 1 }); w.add(O.brain);
    O.hip = voxMesh(hippoVox(1), { size: 1 }); w.add(O.hip);
    const sw = new Vox(); sw.box(-3, -5, 0, 3, 5, 1, 0x3a3f55); sw.box(-1, -1, 2, 1, 4, 3, 0xff4d6d);
    O.switch = voxMesh(sw, { size: 0.8 }); O.switch.position.set(20, 4, 2); w.add(O.switch);
    O.spark = vxParticles(w, 40, 0xffd23f, 3, 0.4);
  }

  function buildScan() {
    const w = world('scan', new THREE.Group()); w.position.copy(SC);
    const v = new Vox();
    v.box(-40, -12, -26, 40, -11, 26, (x, y, z) => ((Math.floor(x / 5) + Math.floor(z / 5)) % 2 ? 0xdfe6f2 : 0xd2dbea));
    for (let a = 0; a < 140; a++) { const ang = (a / 140) * TAU; for (let r = 10; r <= 15; r++) for (let z = -5; z <= 5; z++) { const y = Math.round(Math.sin(ang) * r); if (y < -10) continue; v.set(Math.round(Math.cos(ang) * r), y, z, r === 10 ? 0x4db8ff : z === 5 || z === -5 ? 0xc8d0de : 0xf4f6fa, r === 10 ? 1.3 : 0); } }
    v.box(-14, -10, 6, 14, -5, 22, 0xeef2f8);
    v.box(-4, -10, -5, 4, -6, 5, 0xc8d0de);
    w.add(voxMesh(v));
    O.bed = new THREE.Group(); const bd = new Vox(); bd.box(-4, 0, -14, 4, 1, 14, 0x8fd0ff); bd.box(-4, 2, -14, 4, 2, 14, 0xffffff); O.bed.add(voxMesh(bd)); w.add(O.bed);
    O.sbaby = makeBaby(); O.sbabyG = new THREE.Group(); O.sbabyG.add(O.sbaby.root); O.sbaby.root.rotation.x = -Math.PI / 2; O.sbaby.root.position.set(0, 3, 4); O.bed.add(O.sbabyG);
    O.screen = pixelTexture(24, 24);   // the picture shown to the baby (drawn on the UI as a card)
    O.holo = new THREE.Group(); O.holo.add(voxMesh(brainVox(false), { size: 0.45, transparent: true, opacity: 0.35 })); O.holoHip = voxMesh(hippoVox(0), { size: 0.45 }); O.holo.add(O.holoHip);
    O.holo.position.set(0, 26, 0); w.add(O.holo);
    O.ring = vxParticles(w, 40, 0x7ff0ff, 2, 0.4);
  }
  const PICS = ['duck', 'ball', 'star'];
  function drawPic(name) {
    const g = O.screen.g; g.fillStyle = '#10142a'; g.fillRect(0, 0, 24, 24);
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (name === 'duck') { px(6, 11, 12, 7, '#ffd23f'); px(13, 6, 6, 6, '#ffd23f'); px(19, 8, 3, 2, '#ff8a1e'); px(15, 7, 1, 1, '#111'); }
    if (name === 'ball') { px(7, 7, 10, 10, '#ff4d6d'); px(7, 11, 10, 2, '#fff'); px(9, 8, 2, 2, '#ffb0c0'); }
    if (name === 'star') { px(11, 4, 2, 16, '#7dff8a'); px(4, 10, 16, 3, '#7dff8a'); px(7, 7, 10, 10, '#7dff8a'); }
    O.screen.tx.needsUpdate = true;
  }

  function buildVault() {
    const w = world('vault', new THREE.Group()); w.position.copy(VA);
    const v = new Vox();
    v.box(-30, -3, -6, 30, -2, 20, (x, y, z) => ((x + z) % 2 ? 0x2a2450 : 0x241f48));
    v.box(-30, -1, -6, -14, 40, -6, (x, y) => (y % 5 === 0 ? 0x1b1640 : 0x302a66)); v.box(14, -1, -6, 30, 40, -6, (x, y) => (y % 5 === 0 ? 0x1b1640 : 0x302a66));
    v.box(-14, 32, -6, 14, 40, -6, (x, y) => (y % 5 === 0 ? 0x1b1640 : 0x302a66));
    w.add(voxMesh(v));
    const d = new Vox();
    d.box(-13, -1, -5, 13, 31, -4, (x, y) => ((Math.abs(x) % 6 === 0 || y % 8 === 0) ? 0x6a5a8a : 0x8a7ab0));
    for (let y = 2; y <= 28; y += 13) d.box(-13, y, -3, 13, y + 1, -3, 0xb0a0d8);
    O.door = voxMesh(d, { transparent: true, opacity: 1 }); w.add(O.door);
    const kh = new Vox(); kh.sphere(0, 15, -2, 1.2, 0xffd23f, 1.3); kh.box(0, 11, -2, 0, 14, -2, 0xffd23f, 1.3);
    O.keyhole = voxMesh(kh); w.add(O.keyhole);
    const room = new Vox();
    room.box(-12, -1, -20, 12, 0, -7, 0x3a2a5a);
    room.box(-5, 1, -15, 5, 5, -9, 0xfff1d8); room.box(-5, 6, -15, 5, 6, -9, 0xff7fae); room.box(-4, 7, -14, 4, 9, -10, 0xfff1d8); room.box(-4, 10, -14, 4, 10, -10, 0xff7fae);
    room.box(0, 11, -12, 0, 14, -12, 0x4db8ff); room.set(0, 15, -12, 0xffb020, 1.6); room.set(0, 16, -12, 0xffe060, 1.6);
    O.room = voxMesh(room); w.add(O.room);
    O.roomLight = new THREE.PointLight(0xffc070, 0, 40); O.roomLight.position.set(0, 14, -10); w.add(O.roomLight);
    const kv = new Vox(); kv.box(0, 0, 0, 8, 1, 0, 0xffd23f); kv.sphere(-2, 0, 0, 2.2, 0xffd23f); kv.del(-2, 0, 0); kv.box(6, -2, 0, 6, -1, 0, 0xffd23f); kv.box(8, -2, 0, 8, -1, 0, 0xffd23f);
    O.key = voxMesh(kv, { size: 0.7 }); w.add(O.key);
    O.vmem = vxParticles(w, 50, 0xffffff, 1.4, 0.7); tintParticles(O.vmem, MEM);
  }
  function vaultAmb(t, k = 0.6) {
    for (let i = 0; i < 50; i++) { const a = H1(i, 1) * TAU + t * 0.15, r = 18 + H1(i, 2) * 14; O.vmem.userData.put(i, [Math.cos(a) * r, 4 + H1(i, 3) * 30 + Math.sin(t + i) * 1.5, -2 + Math.sin(a) * 6 + 8], [t + i, t * 0.7, 0], 0.9 * k); }
    O.vmem.userData.count(50);
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      remember1: q('remember being'), baby: q('a baby'), everything: q('remembering everything'), years: q('For years'), centre: q('memory centre'), hippo: q('the hippocampus'),
      switched: q('switched on'), yale: q('at Yale'), scanner: q('brain scanner'), pictures: q('showed them pictures'), litUp: q('lit up'), recognised: q('recognised'),
      babies: q('Babies about'), year: q('a year old'), real: q('real memories'), where: q('where did'), lead: q('lead scientist'), inThere: q('in there'),
      key: q('lost the key'), birthday: q('first birthday'), inside: q('inside you'), door: q('find the door'),
    });
    buildNursery(); buildBrain(); buildScan(); buildVault();
  };

  // ------------------------------------------------------------ looks
  const nurBase = { world: 'nursery', bg: ['#ffd6e4', '#fff1e0'], hemi: [0xfff4ea, 0x8a6a7a, 0.85], sun: { dir: v3(-0.5, 1, 0.6), color: 0xfff0dd, i: 1.8 }, shadowAt: v3(0, 4, 0), shadowR: 40, exposure: 0.48, bloom: 0.4, bloomThr: 1.15, sat: 1.25 };
  const brBase = { world: 'brain', bg: ['#1a1240', '#3a2470'], bgGlow: 0.5, hemi: [0xffe8f0, 0x40204a, 0.85], sun: { dir: v3(0.3, 1, 0.8), color: 0xffffff, i: 1.3 }, shadowAt: BR, shadowR: 30, exposure: 0.42, bloom: 0.45, bloomThr: 1.25, sat: 1.2 };
  const scBase = { world: 'scan', bg: ['#2a4a8a', '#a8c8f0'], hemi: [0xf0f6ff, 0x5a6a8a, 0.9], sun: { dir: v3(0.4, 1, 0.7), color: 0xffffff, i: 1.8 }, shadowAt: SC, shadowR: 40, exposure: 0.55, bloom: 0.5, bloomThr: 1.0, sat: 1.2 };
  const vaBase = { world: 'vault', bg: ['#05030f', '#1a1240'], bgGlow: 0.3, hemi: [0xc8c0ff, 0x100c20, 0.7], sun: { dir: v3(0.3, 1, 0.9), color: 0xc8c0ff, i: 1.2 }, shadowAt: VA, shadowR: 40, exposure: 0.75, bloom: 0.7, bloomThr: 0.9, sat: 1.2 };
  const hookCam = (t) => camAt(NU, [30, 32, 68], [0, 10, 0], 36);
  const hipK = (t) => lerp(0.12, 1, rise(t, T.litUp - 0.15, T.litUp + 0.3));

  VXKIT.scenes.hook = {
    frame(sc, t) {
      sit(O.baby, t, { open: t > T.everything }); O.mobile.rotation.y = t * 0.6;
      const k = rise(t, T.everything - 0.2, T.everything + 0.5);
      memStream(t, k, at(NU, 0, 6.5 + 7, 1));
      const cam = camLerp(hookCam(t), camAt(NU, [14, 20, 40], [0, 12, 0], 36), ease.inOutSine(rise(t, 0.2, sc.T.end)));
      return { ...nurBase, cam: drift(cam, t, 0.6), focus: at(NU, 0, 12, 1), aperture: 10 };
    },
    ui(ctx, sc, t) {
      badge(ctx, "DON'T REMEMBER?", t, 0.1, { y: 560, bg: '#8a7dff', edge: '#4b3fb5', size: 96, until: T.everything - 0.1 });
      slam(ctx, 'RECORDING', t, T.everything, { y: 560, size: 140, color: '#ff4d6d', until: sc.T.end + 0.1 });
      if (t > T.everything && Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = '#ff2a4a'; ctx.beginPath(); ctx.arc(110, 210, 26, 0, TAU); ctx.fill(); gameText(ctx, 'REC', 210, 212, 56, '#fff', { depth: 3 }); }
    },
    sfx(sc, S) { S('musicbox', 0.05, { gain: -12 }); S('giggle', T.everything - 0.1, { gain: -10 }); S('riser', T.everything - 0.5, { gain: -14 }); S('stamp', T.everything + 0.05, { gain: -12 }); },
    review: () => [0.5, T.everything + 0.5],
  };

  VXKIT.scenes.brain = {
    frame(sc, t) {
      O.hip.userData.glow.material.color.setScalar(0.07 + 0.08 * bump(t, T.hippo, T.hippo + 0.6));
      O.switch.rotation.z = 0.5;
      const cam = camPath(t, [[0, camAt(BR, [0, 14, 104], [0, 0, 0], 36)], [T.hippo - 0.2, camAt(BR, [-6, 6, 66], [-1, -2, 0], 36), 0.8]]);
      return { ...brBase, cam: drift(cam, t, 0.5), focus: at(BR, 0, -2, 0), aperture: 9 };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'FOR YEARS', 'THE THEORY', 60, 170, { w: 440, h: 120, size: 52, color: '#c77dff' });
      pin3d(ctx, at(BR, 0, -1, 1), 'HIPPOCAMPUS', t, T.hippo, { side: 1, dx: 60, dy: 220, color: '#ffd23f' });
      badge(ctx, 'SWITCHED OFF?', t, T.switched - 0.25, { y: 560, bg: '#3a3f55', edge: '#16182a', size: 104, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('pin', T.hippo); S('powerdown', T.switched - 0.2, { gain: -10 }); },
    review: () => [T.centre, T.hippo + 0.4, T.switched + 0.2],
  };

  VXKIT.scenes.scan = {
    frame(sc, t) {
      const slide = ease.inOutSine(rise(t, T.yale, T.scanner + 0.4));
      O.bed.position.set(0, -4, lerp(18, 2, slide)); sit(O.sbaby, t, { wave: 0.3 }); O.sbaby.legL.rotation.x = 0; O.sbaby.legR.rotation.x = 0; O.sbaby.root.position.y = 3;
      const showing = t > T.pictures - 0.1, pi = Math.floor(Math.max(0, t - T.pictures) / 0.55) % 3;
      if (O.picShown !== pi + (showing ? 10 : 0)) { O.picShown = pi + (showing ? 10 : 0); if (showing) drawPic(PICS[pi]); else { O.screen.g.fillStyle = '#10142a'; O.screen.g.fillRect(0, 0, 24, 24); O.screen.tx.needsUpdate = true; } }
      O.holoHip.userData.glow.material.color.setScalar(hipK(t) * (1 + 0.3 * Math.sin(t * 8) * rise(t, T.litUp, T.litUp + 0.2)));
      O.holo.rotation.y = t * 0.5; O.holo.position.y = 24 + Math.sin(t * 1.5) * 0.6;
      for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + t * 2; O.ring.userData.put(i, [Math.cos(a) * 9.5, Math.sin(a) * 9.5, 0], [0, 0, 0], 0.7); }
      O.ring.userData.count(t > T.scanner ? 40 : 0);
      const cam = camPath(t, [[0, camAt(SC, [34, 18, 62], [0, 6, 4], 36)], [T.pictures - 0.2, camAt(SC, [24, 30, 72], [0, 14, 0], 36), 0.8], [T.litUp - 0.3, camAt(SC, [8, 28, 50], [0, 22, 0], 36), 0.6]]);
      return { ...scBase, cam: drift(cam, t, 0.4), focus: cam.look, aperture: 8, flash: 0.4 * (t > T.litUp ? 1 - prog(t, T.litUp, T.litUp + 0.25) : 0) };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'YALE', '2025', 60, 170, { w: 320, h: 120, size: 60, color: '#4db8ff' });
      if (t > T.pictures - 0.1 && t < T.litUp - 0.1) {   // the picture the baby is shown, as a big framed card
        const k = pop(t, T.pictures - 0.1, 0.3), pi = Math.floor(Math.max(0, t - T.pictures) / 0.55) % 3;
        ctx.save(); ctx.translate(W - 250, 400); ctx.rotate(0.05); ctx.scale(k, k);
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-170, -170, 340, 360, 30); ctx.fill();
        ctx.imageSmoothingEnabled = false; ctx.drawImage(O.screen.c, -150, -150, 300, 300); ctx.restore();
        void pi;
      }
      pin3d(ctx, at(SC, 0, 24, 0), 'LIT UP!', t, T.litUp, { side: -1, dx: 160, dy: -60, color: '#ffd23f', until: T.recognised });
      badge(ctx, 'REMEMBERED IT', t, T.recognised, { y: 560, bg: '#4dff8a', edge: '#1f9a4a', size: 100, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('slideIn', T.yale + 0.1, { gain: -10 }); S('scannerHum', T.scanner, { gain: -12 }); for (let k = 0; k < 4; k++) S('blip', T.pictures + k * 0.55, { gain: -12 }); S('power', T.litUp - 0.05, { gain: -6 }); S('ding', T.recognised + 0.1, { gain: -8 }); },
    review: () => [T.scanner, T.pictures + 0.3, T.litUp + 0.3, T.recognised + 0.4],
  };

  VXKIT.scenes.real = {
    frame(sc, t) {
      sit(O.baby, t, { open: true }); O.mobile.rotation.y = t * 0.6;
      memStream(t, 1, at(NU, 0, 6.5 + 7, 1));
      const cam = camLerp(camAt(NU, [-24, 22, 44], [0, 11, 0], 36), camAt(NU, [-14, 20, 40], [0, 12, 0], 36), ease.inOutSine(rise(t, sc.T.at, sc.T.end)));
      return { ...nurBase, cam, focus: at(NU, 0, 12, 1), aperture: 10 };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'AGE', '~1 YEAR', 60, 170, { w: 340, h: 120, size: 56, color: '#ffd23f' });
      slam(ctx, 'REAL MEMORIES', t, T.real - 0.05, { y: 560, size: 130, color: '#4dff8a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('giggle', sc.T.at + 0.3, { gain: -14 }); S('stamp', T.real, { gain: -10 }); },
    review: () => [T.year, T.real + 0.4],
  };

  VXKIT.scenes.vault = {
    frame(sc, t) {
      vaultAmb(t);
      O.door.userData.solid.material.opacity = 1; O.roomLight.intensity = 0;
      const kt = Math.max(0, t - T.key);
      O.key.position.set(3 + kt * 2, 15 - kt * kt * 9, 2 + kt * 3); O.key.rotation.set(kt * 4, kt * 2, kt * 5); O.key.visible = t > T.where - 0.1;
      if (t < T.key) { O.key.position.set(4, 15 + Math.sin(t * 3) * 0.5, 2); O.key.rotation.set(0, Math.sin(t) * 0.3, 0); }
      O.keyhole.scale.setScalar(1 + 0.08 * Math.sin(t * 4));
      const cam = camPath(t, [[0, camAt(VA, [0, 24, 92], [0, 16, 0], 36)], [T.lead - 0.3, camAt(VA, [12, 18, 58], [0, 15, 0], 36), 1.2], [T.key - 0.1, camAt(VA, [16, 10, 40], [4, 8, 0], 36), 0.8]]);
      return { ...vaBase, cam: drift(cam, t, 0.5), focus: at(VA, 0, 15, -4), aperture: 10 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'WHERE DID THEY GO?', t, T.where - 0.1, { y: 560, bg: '#8a7dff', edge: '#4b3fb5', size: 84, until: T.lead - 0.1 });
      badge(ctx, 'STILL IN THERE?', t, T.inThere - 0.3, { y: 560, bg: '#ffb020', edge: '#b86e00', size: 100, until: T.key - 0.1 });
      badge(ctx, 'LOST THE KEY', t, T.key, { y: 560, bg: '#ff4d6d', edge: '#a3173a', size: 104, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('mystery', sc.T.at + 0.1, { gain: -10 }); S('pin', T.inThere - 0.2); S('keyFall', T.key + 0.05, { gain: -6 }); },
    review: () => [T.where + 0.3, T.inThere, T.key + 0.6],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      vaultAmb(t, 0.8); O.key.visible = false;
      const x = rise(t, T.birthday, T.inside + 0.4);
      O.door.userData.solid.material.opacity = lerp(1, 0.22, x); O.roomLight.intensity = 30 * x;
      const cam = camLerp(camAt(VA, [16, 18, 54], [0, 12, -6], 36), camAt(VA, [8, 18, 46], [0, 10, -10], 36), ease.inOutSine(rise(t, sc.T.at, DURATION)));
      return { ...vaBase, cam, focus: at(VA, 0, 10, -12), aperture: 8, bgGlow: 0.3 + x * 0.3 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(VA, 0, 15, -12), 'FIRST BIRTHDAY', t, T.birthday + 0.2, { side: 1, dx: 90, dy: -260, color: '#ff7fae' });
      slam(ctx, "CAN'T FIND THE DOOR", t, T.door - 0.15, { y: 560, size: 104, color: '#ffd23f', until: DURATION + 1 });
    },
    sfx(sc, S) { S('reveal', sc.T.at, { gain: -8 }); S('musicbox', T.birthday, { gain: -12 }); S('knock', T.door - 0.1, { gain: -6 }); },
    review: () => [T.birthday + 0.5, T.inside + 0.4, DURATION - 0.05],
  };
})();
