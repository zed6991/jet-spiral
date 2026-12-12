// "Wrinkly Fingers Are a Superpower" (shorts/wrinkly-fingers): voxel game diorama.
// Worlds: bath   a bathtub with foam and a rubber duck; a giant voxel hand rising out of the water (smooth / wrinkly / one finger
//                with its nerve cut), with an x-ray mode showing the nerves
//         skin   a fingertip "terrain" (instanced columns) above red blood vessels and yellow nerves: the nerves fire, the vessels
//                squeeze, the tip shrinks and the surface folds into grooves; a tyre rolls beside it; water runs down the channels
//         lab    the wet-marble test: two lanes, smooth vs wrinkly, marbles hopping from bowl to bowl, live counters
'use strict';

(() => {
  const BA = v3(0, 0, 0), SK = v3(400, 0, 0), LB = v3(800, 0, 0);
  const T = {}, O = {};
  const S = 0.9;

  // ------------------------------------------------------------ the hand (fingers up, palm toward +z)
  const FINGERS = [{ x: -6, len: 10 }, { x: -2, len: 13 }, { x: 2, len: 12 }, { x: 6, len: 9 }];
  function makeHand(wrinkly, cutIndex = -1, xray = false) {
    const v = new Vox(), skin = 0xf2c29b, skin2 = 0xe8b08a, pad = 0xf6cdb0;
    v.box(-7, -10, -2, 7, 2, 2, (x, y) => (y < -6 ? 0xffe9d8 : hash(x * 3 + y) < 0.5 ? skin : skin2));
    FINGERS.forEach((f, i) => {
      const x0 = Math.round(f.x) - 1, top = 2 + f.len, wr = wrinkly && i !== cutIndex;
      for (let x = x0; x <= x0 + 2; x++) for (let y = 3; y <= top; y++) for (let z = -2; z <= 1; z++) {
        if (y === top && (x === x0 || x === x0 + 2) && z === 1) continue;
        const tip = y > top - 4;
        if (wr && tip && z === 1 && (y + x) % 2 === 0) continue;   // grooves on the pad
        v.set(x, y, z, tip && z === 1 ? (wr ? 0xe8a888 : pad) : y % 4 === 0 && z === 1 ? skin2 : skin);
      }
      v.box(x0, top - 1, -2, x0 + 2, top, -2, 0xffe4ec);  // nail
    });
    // thumb
    for (let k = 0; k < 7; k++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const tip = k > 4; if (wrinkly && tip && z === 1 && (k + x) % 2) continue; v.set(-8 - Math.round(k * 0.6) + x, -4 + k, z, tip && z === 1 ? (wrinkly ? 0xe8a888 : pad) : skin); }
    const g = new THREE.Group(); const m = voxMesh(v, { size: S, transparent: xray, opacity: xray ? 0.25 : 1 }); g.add(m);
    if (xray) {
      const n = new Vox();
      FINGERS.forEach((f, i) => { const x = Math.round(f.x); for (let y = -12; y <= 2 + f.len - 1; y++) if (!(i === cutIndex && y > -1 && y < 2)) n.set(x, y, 0, 0xffd23f, 2.0); });
      for (let y = -18; y <= -12; y++) n.set(0, y, 0, 0xffd23f, 2.0); n.line([0, -12, 0], [-4, -8, 0], 0xffd23f, 0, 2); n.line([0, -12, 0], [4, -9, 0], 0xffd23f, 0, 2);
      g.add(voxMesh(n, { size: S }));
    }
    return g;
  }

  // ------------------------------------------------------------ worlds
  function buildBath() {
    const w = world('bath', new THREE.Group());
    const v = new Vox();
    v.box(-40, -6, -30, 40, -5, 30, (x, y, z) => ((Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? 0x9ab0c8 : 0x8aa0b8));
    v.box(-40, -4, -30, 40, 40, -29, (x, y) => ((Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? 0x8fd8d0 : 0x7cc8c0));
    // tub: rounded white walls
    for (let x = -22; x <= 22; x++) for (let z = -14; z <= 14; z++) { const e = (x / 22) ** 2 + (z / 14) ** 2; if (e > 1) continue; const wall = e > 0.78; for (let y = -4; y <= (wall ? 8 : -3); y++) v.set(x, y, z, wall ? (y === 8 ? 0xffffff : 0xf4f6fa) : 0xe8ecf2); }
    v.box(18, 8, -2, 20, 14, 0, 0xc0c8d4); v.box(14, 14, -2, 20, 15, 0, 0xc0c8d4);  // tap
    w.add(voxMesh(v));
    O.water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48), new THREE.MeshStandardMaterial({ color: 0x5ec8ff, transparent: true, opacity: 0.55, roughness: 0.05 }));
    O.water.scale.set(19.5, 1, 11.8); O.water.position.set(0, 5.5, 0); w.add(O.water); VX.noDepth.push(O.water);
    const foam = new Vox(); for (let i = 0; i < 60; i++) { const a = H1(i, 1) * TAU, r = 0.65 + H1(i, 2) * 0.3; foam.sphere(Math.round(Math.cos(a) * 19 * r), 6, Math.round(Math.sin(a) * 11 * r), 1.4 + H1(i, 3) * 1.4, 0xffffff, 0, 0.6); }
    w.add(voxMesh(foam, { jitter: 0.02 }));
    const dk = new Vox(); dk.box(-3, 0, -2, 3, 3, 2, 0xffd23f); dk.sphere(2, 5, 0, 2.2, 0xffd23f); dk.box(4, 4, -1, 5, 5, 1, 0xff8a1e); dk.set(3, 6, 2, 0x111111); dk.set(3, 6, -2, 0x111111);
    O.duck = voxMesh(dk, { size: 0.6 }); w.add(O.duck);
    O.hands = { smooth: makeHand(false), wrinkly: makeHand(true), cut: makeHand(true, 1), xrayCut: makeHand(true, 1, true) };
    for (const h of Object.values(O.hands)) { h.position.set(0, 6, 2); w.add(h); }
    O.sparkle = vxParticles(w, 50, 0xffffff, 2.2, 0.4);
    O.drips = vxParticles(w, 30, 0x9fe4ff, 1.4, 0.4);
    O.bub = vxParticles(w, 40, 0xffffff, 1.0, 0.6);
  }
  const SW = 34, SD = 22;
  function buildSkin() {
    const w = world('skin', new THREE.Group()); w.position.copy(SK);
    O.cells = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), SW * SD);
    O.cells.frustumCulled = false; O.cells.castShadow = true; O.cells.receiveShadow = true; w.add(O.cells);
    for (let i = 0; i < SW * SD; i++) O.cells.setColorAt(i, new THREE.Color(1, 1, 1));
    // vessels (red) and nerves (yellow) under the skin
    O.vessels = []; for (let k = 0; k < 3; k++) { const vv = new Vox(); for (let x = -SW / 2; x <= SW / 2; x++) vv.sphere(x, 0, 0, 1.3, 0xd8322a, 0.9, 1); const m = voxMesh(vv, { noAO: true }); const g = new THREE.Group(); g.add(m); g.position.set(0, -4, -7 + k * 7); w.add(g); O.vessels.push(g); }
    const nv = new Vox(); for (let k = 0; k < 2; k++) for (let x = -SW / 2; x <= SW / 2; x++) nv.set(x, -7, -3.5 + k * 7, 0xffd23f, 1.6);
    w.add(voxMesh(nv));
    O.pulse = vxParticles(w, 40, 0xfff4b0, 3, 0.9);
    O.flow = vxParticles(w, 160, 0x7fd8ff, 1.5, 0.45);
    // tyre beside the skin
    const tv = new Vox(); for (let a = 0; a < 96; a++) { const ang = (a / 96) * TAU; for (let r = 7; r <= 11; r++) for (let z = -4; z <= 4; z++) { if (r === 11 && (a + (z > 0 ? 1 : 0)) % 4 < 2 && Math.abs(z) < 4) continue; v3(); tv.set(Math.round(Math.cos(ang) * r), Math.round(Math.sin(ang) * r), z, r < 8 ? 0x9aa3b8 : 0x2a2a30); } }
    O.tyre = voxMesh(tv, { rough: 0.9 }); O.tyreG = new THREE.Group(); O.tyreG.add(O.tyre); O.tyreG.position.set(30, 4, 0); w.add(O.tyreG);
    O.drops = vxParticles(w, 50, 0x9fe4ff, 1.4, 0.5);
  }
  function buildLab() {
    const w = world('lab', new THREE.Group()); w.position.copy(LB);
    const v = new Vox();
    v.box(-30, -2, -18, 30, -1, 18, 0xe9e4f2); v.box(-30, 0, -18, 30, 40, -17, (x, y) => (y % 6 === 0 ? 0xd8d0ea : 0xcfc6e6));
    v.box(-22, 0, -10, 22, 1, 12, 0x6a5acd);
    for (const z of [-4, 6]) for (const x of [-9, 9]) for (let a = 0; a < 20; a++) { const ang = a / 20 * TAU; for (let y = 2; y <= 4; y++) v.set(x + Math.round(Math.cos(ang) * 4), y, z + Math.round(Math.sin(ang) * 3), 0x9ad8ff); v.set(x + Math.round(Math.cos(ang) * 3), 2, z + Math.round(Math.sin(ang) * 2), 0x9ad8ff); }
    w.add(voxMesh(v));
    O.marbles = vxParticles(w, 24, 0xffffff, 1.3, 1.6); tintParticles(O.marbles, [0xff4d6d, 0x4dd7ff, 0xffd23f, 0x7dff8a, 0xc77dff, 0xff8a3d]);
    O.splash = vxParticles(w, 40, 0x9fe4ff, 1.2, 0.4);
  }

  // ------------------------------------------------------------ per frame
  function showHand(which, y = 6, rot = 0) {
    for (const [k, h] of Object.entries(O.hands)) { h.visible = k === which; h.position.set(0, y, 2); h.rotation.set(0, rot, 0); }
  }
  function animBath(t, o = {}) {
    O.duck.position.set(-10 + Math.sin(t * 0.6) * 3, 6.4 + Math.sin(t * 2) * 0.2, 4 + Math.cos(t * 0.5) * 2); O.duck.rotation.y = t * 0.3;
    O.water.position.y = 5.5 + Math.sin(t * 1.5) * 0.08;
    riseField(O.bub, t, [-16, 16, -9, 9, 6, 9], 0.5, { speed: 1.2, size: 0.7 });
    for (let i = 0; i < 30; i++) { const lt = ((t * 1.1 + H1(i, 1)) % 1); const f = FINGERS[i % 4]; O.drips.userData.put(i, [f.x * S * 2 * 0.5 * 2 + (H1(i, 2) - 0.5), (o.y ?? 6) + (2 + f.len) * S - lt * 10, 3], [0, 0, 0], 0.5 * (1 - lt)); }
    O.drips.userData.count(o.drip ? 30 : 0);
  }
  const groove = (t) => rise(t, T.folds - 0.2, T.grooves + 0.3);
  function animSkin(t) {
    const fire = rise(t, T.nerves - 0.2, T.nerves + 0.2), sq = rise(t, T.squeeze, T.vessels + 0.3), shrink = rise(t, T.shrinks - 0.1, T.shrinks + 0.4), g = groove(t);
    const m = new THREE.Matrix4(), c = new THREE.Color(), base = col3(0xe89a7a), dark = col3(0xa85a42), hi = col3(0xf8c0a0);
    let i = 0;
    for (let x = 0; x < SW; x++) for (let z = 0; z < SD; z++) {
      const px = x - SW / 2 + 0.5, pz = z - SD / 2 + 0.5;
      const ridge = Math.sin(px * 1.1 + Math.sin(pz * 0.25) * 2.2);       // fingerprint-like grooves
      const h = 3 - shrink * 0.8 + g * 1.4 * ridge;
      m.makeScale(1, Math.max(0.3, h), 1); m.setPosition(px * (1 - shrink * 0.04), h / 2 - 2, pz * (1 - shrink * 0.04)); O.cells.setMatrixAt(i, m);
      c.copy(base).lerp(ridge > 0 ? hi : dark, g * 0.8); O.cells.setColorAt(i++, c);
    }
    O.cells.instanceMatrix.needsUpdate = true; O.cells.instanceColor.needsUpdate = true;
    for (const vg of O.vessels) vg.scale.set(1, lerp(1, 0.4, sq), lerp(1, 0.4, sq));
    // nerve signals racing along
    for (let k = 0; k < 40; k++) { const lt = ((t * 1.6 + k / 20) % 1); O.pulse.userData.put(k, [lerp(-SW / 2, SW / 2, lt), -7, k % 2 ? 3.5 : -3.5], [0, 0, 0], 1.3); }
    O.pulse.userData.count(fire > 0.1 ? 40 : 0);
    // water running out along the grooves
    const fk = rise(t, T.channel - 0.3, T.channel + 0.3);
    for (let k = 0; k < 160; k++) { const lane = k % 10, lt = ((t * 0.7 + H1(k, 1)) % 1); const pz = lerp(-SD / 2, SD / 2, lt); const px = ((lane - 5) * Math.PI / 1.1) - Math.sin(pz * 0.25) * 2.2 / 1.1 - Math.PI / 2 / 1.1 * 1; O.flow.userData.put(k, [px, 1.2 - shrink * 0.8, pz], [0, 0, 0], 0.8); }
    O.flow.userData.count(fk > 0.05 ? Math.round(160 * fk) : 0);
    O.tyreG.rotation.z = -t * 2; O.tyreG.visible = t > T.like - 0.4;
    riseField(O.drops, t, [26, 34, -4, 4, -6, 0], t > T.like ? 0.6 : 0, { speed: -6, size: 0.6 });
  }
  function animLab(t) {
    const t0 = T.test + 0.3, ratesS = 0.62, ratesW = 0.42;
    const lane = (z, rate, offset) => {
      const n = Math.max(0, Math.floor((t - t0) / rate)), lt = ((t - t0) / rate) % 1;
      const out = [];
      for (let k = 0; k < 12; k++) {
        const moved = k < n, moving = k === n && t > t0;
        let p;
        if (moved) p = [9 + (k % 3) - 1, 3 + Math.floor(k / 3) * 0.9, z + ((k % 2) - 0.5) * 2];
        else if (moving) { const a = smooth(lt); p = [lerp(-9, 9, a), 3 + Math.sin(a * Math.PI) * 9, z]; }
        else p = [-9 + (k % 3) - 1, 3 + Math.floor((11 - k) / 3) * 0.9, z + ((k % 2) - 0.5) * 2];
        out.push(p);
      }
      return { out, n: Math.min(12, n) };
    };
    const a = lane(-4, ratesS), b = lane(6, ratesW);
    [...a.out, ...b.out].forEach((p, i) => O.marbles.userData.put(i, p, [0, 0, 0], 1));
    O.marbles.userData.count(24);
    return { s: a.n, w: b.n };
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      damage: q('water damage'), super: q('superpower'), cut: q('Cut the nerve'), finger: q('finger,'), wont: q("won't wrinkle"), brain: q('your brain'), purpose: q('purpose'),
      after: q('After about'), five: q('five minutes'), nerves: q('your nerves'), squeeze: q('squeeze'), vessels: q('vessels'), tip: q('The tip'), shrinks: q('shrinks'),
      folds: q('folds'), grooves: q('grooves.'), like: q('Like tyre'), treads: q('treads'), scientists: q('Scientists think'), channel: q('channel'), grip: q('grip wet'),
      test: q('In one test'), marbles: q('marbles'), faster: q('faster'), next: q('So next'), pruney: q('pruney'), notDamage: q("that's not damage"), rain: q('rain tyres'),
    });
    buildBath(); buildSkin(); buildLab();
  };

  // ------------------------------------------------------------ scenes
  const bathBase = { world: 'bath', bg: ['#3a8a9a', '#a8e0e8'], hemi: [0xf0fbff, 0x5a7a8a, 0.8], sun: { dir: v3(0.4, 1, 0.7), color: 0xfff6ea, i: 1.9 }, shadowAt: v3(0, 4, 0), shadowR: 40, exposure: 0.52, bloom: 0.4, bloomThr: 1.1, sat: 1.25 };
  const skinBase = { world: 'skin', bg: ['#4a1a3a', '#a04060'], bgGlow: 0.3, hemi: [0xffe8e0, 0x502030, 0.85], sun: { dir: v3(0.4, 1, 0.6), color: 0xfff0e8, i: 1.9 }, shadowAt: SK, shadowR: 40, exposure: 0.62, bloom: 0.45, bloomThr: 1.1, sat: 1.2 };
  const labBase = { world: 'lab', bg: ['#b8a8f0', '#f0eaff'], hemi: [0xffffff, 0x6a5a8a, 0.9], sun: { dir: v3(0.3, 1, 0.8), color: 0xffffff, i: 1.8 }, shadowAt: LB, shadowR: 40, exposure: 0.6, bloom: 0.4, bloomThr: 1.1, sat: 1.25 };
  const hookCam = (t) => camAt(BA, [18 + t * 0.3, 18, 52], [0, 13, 0]);

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const rise1 = rise(t, 0, T.damage), y = lerp(-6, 6, ease.out(rise1));
      showHand('wrinkly', y, Math.sin(t * 0.8) * 0.2); animBath(t, { drip: true, y });
      const sp = t > T.super - 0.1; if (sp) riseField(O.sparkle, t, [-5, 5, 1, 4, y, y + 14], 1, { speed: 4, size: 0.5 }); else O.sparkle.userData.count(0);
      return { ...bathBase, cam: camLerp(hookCam(t), camAt(BA, [10, 16, 40], [0, 15, 0]), rise(t, T.super - 0.3, sc.T.end)), focus: at(BA, 0, 14, 3), aperture: 10 };
    },
    ui(ctx, sc, t) { badge(ctx, 'WATER DAMAGE?', t, T.damage - 0.3, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.super - 0.05, size: 100 }); slam(ctx, 'SUPERPOWER', t, T.super, { y: 540, size: 150, color: '#ffd23f', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('splash', 0.1, { gain: -8 }); S('drip', 1, { gain: -14 }); S('buzz', T.damage - 0.3, { gain: -16 }); S('power', T.super, { gain: -8 }); },
    review: (sc) => [0.4, T.damage, T.super + 0.4],
  };

  VXKIT.scenes.nerve = {
    frame(sc, t) {
      const x = rise(t, sc.T.at, sc.T.at + 0.3) * fall(t, T.wont - 0.2, T.wont + 0.1);
      showHand(x > 0.5 ? 'xrayCut' : t > T.wont - 0.2 ? 'cut' : 'smooth', 6, 0); animBath(t);
      O.sparkle.userData.count(0);
      const cam = camLerp(camAt(BA, [4, 16, 42], [0, 14, 0]), camAt(BA, [2, 17, 36], [-0.5, 16, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...bathBase, cam, focus: at(BA, 0, 14, 3), aperture: 10, tint: x > 0.5 ? 0xb8d8ff : 0xffffff, bg: x > 0.5 ? ['#0a1a3a', '#1a3a6a'] : bathBase.bg };
    },
    ui(ctx, sc, t) {
      // scissors snipping the middle finger's nerve
      const k = pop(t, T.finger - 0.3, 0.3) * fall(t, T.wont - 0.1, T.wont + 0.1);
      if (k > 0) { const [x, y] = project(at(BA, -1.4, 9, 4)); const snip = Math.abs(Math.sin((t - T.finger) * 14)) * 0.5; ctx.save(); ctx.translate(x + 90, y); ctx.scale(k, k); ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.strokeStyle = UI.ink; for (const s of [1, -1]) { ctx.save(); ctx.rotate(s * snip * 0.5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-110, s * 8); ctx.stroke(); ctx.strokeStyle = '#d8dde6'; ctx.lineWidth = 8; ctx.stroke(); ctx.beginPath(); ctx.arc(40, s * 24, 22, 0, TAU); ctx.lineWidth = 12; ctx.strokeStyle = '#ff4d6d'; ctx.stroke(); ctx.restore(); ctx.lineWidth = 16; ctx.strokeStyle = UI.ink; } ctx.restore(); }
      badge(ctx, 'CUT THE NERVE', t, T.cut, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: T.wont - 0.1, size: 100 });
      pin3d(ctx, at(BA, -1.4, 18, 4), 'NO WRINKLES!', t, T.wont, { side: -1, dx: 60, dy: -160, color: '#ff4d6d', until: T.brain });
      badge(ctx, 'ON PURPOSE', t, T.purpose - 0.1, { y: 540, bg: '#8a7dff', edge: '#4b3fb5', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('xray', sc.T.at, { gain: -10 }); S('snip', T.finger, { gain: -6 }); S('pin', T.wont); S('stamp', T.purpose, { gain: -12 }); },
    review: (sc) => [T.finger + 0.1, T.wont + 0.3, T.purpose + 0.2],
  };

  VXKIT.scenes.tip = {
    frame(sc, t) {
      animSkin(t);
      const cam = camPath(t, [[0, camAt(SK, [30, 36, 70], [0, 0, 0])], [T.nerves - 0.2, camAt(SK, [22, 6, 52], [0, -4, 0])], [T.tip - 0.2, camAt(SK, [26, 30, 60], [0, 1, 0])], [T.folds - 0.2, camAt(SK, [14, 22, 44], [0, 1, 0])]]);
      return { ...skinBase, cam: drift(cam, t, 0.6), focus: cam.look, aperture: 10 };
    },
    ui(ctx, sc, t) {
      const m = rise(t, sc.T.at, T.five + 0.4) * 5; chip(ctx, 'IN WATER', `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`, 50, 170, { w: 320, h: 120, size: 60 });
      pin3d(ctx, at(SK, -8, -7, 4), 'NERVES', t, T.nerves, { side: -1, dx: 40, dy: 150, color: '#ffd23f', until: T.tip });
      badge(ctx, 'SQUEEZE!', t, T.squeeze, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: T.tip - 0.05, size: 120 });
      badge(ctx, 'TIP SHRINKS', t, T.shrinks - 0.1, { y: 540, bg: '#ff7fae', edge: '#b0476a', until: T.folds - 0.05, size: 100 });
      badge(ctx, 'GROOVES!', t, T.grooves - 0.2, { y: 540, bg: '#ffd23f', edge: '#c8901a', until: sc.T.end + 0.1, size: 120 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('tick', T.five, { gain: -12 }); S('zap', T.nerves, { gain: -10 }); S('squish', T.squeeze, { gain: -8 }); S('squish', T.shrinks, { gain: -10 }); S('ridges', T.folds, { gain: -8 }); },
    review: (sc) => [T.five, T.squeeze + 0.4, T.shrinks + 0.3, T.grooves + 0.3],
  };

  VXKIT.scenes.tyre = {
    frame(sc, t) {
      animSkin(t);
      const cam = camLerp(camAt(SK, [30, 22, 62], [12, 0, 0]), camAt(SK, [6, 34, 44], [2, 0, 0]), rise(t, T.scientists, T.channel + 0.4));
      return { ...skinBase, cam, focus: cam.look, aperture: 8, bg: ['#1a3a6a', '#4a8ac0'], tint: 0xe8f4ff };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'TYRE TREADS', t, T.like - 0.05, { y: 540, size: 130, until: T.scientists });
      badge(ctx, 'CHANNELS WATER AWAY', t, T.channel, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.grip - 0.05, size: 80 });
      badge(ctx, 'BETTER GRIP', t, T.grip, { y: 540, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('tyreS', T.like, { gain: -8 }); S('stamp', T.like, { gain: -14 }); S('waterRun', T.channel - 0.2, { gain: -8 }); S('pin', T.grip); },
    review: (sc) => [T.treads + 0.2, T.channel + 0.4, T.grip + 0.3],
  };

  VXKIT.scenes.test = {
    frame(sc, t) {
      const r = animLab(t);
      const cam = camLerp(camAt(LB, [0, 54, 46], [0, 2, 1]), camAt(LB, [0, 50, 40], [0, 2, 1]), rise(t, sc.T.at, sc.T.end));
      return { ...labBase, cam, focus: at(LB, 0, 2, 1), aperture: 8, _r: r };
    },
    ui(ctx, sc, t, st) {
      const r = st._r;
      const lab = (str, n, y, col) => { const [x, yy] = project(at(LB, 0, 8, y)); ctx.save(); ctx.translate(W / 2, yy); chip(ctx, str, `${n} / 12`, -230, -60, { w: 460, h: 110, size: 54, color: col }); ctx.restore(); void x; };
      if (t > T.test) { chip(ctx, 'SMOOTH', `${r.s} / 12`, 60, 330, { w: 440, h: 120, size: 56, color: '#7ff0ff' }); chip(ctx, 'WRINKLY', `${r.w} / 12`, W - 500, 330, { w: 440, h: 120, size: 56, color: '#ff7fae' }); }
      badge(ctx, 'WRINKLY WINS!', t, T.faster - 0.1, { y: 1560, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1, size: 100 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); for (let k = 0; k < 8; k++) { S('clink', T.test + 0.3 + k * 0.42 + 0.4, { gain: -14 }); S('clink', T.test + 0.3 + k * 0.62 + 0.55, { gain: -16 }); } S('ding', T.faster, { gain: -8 }); },
    review: (sc) => [T.marbles, T.faster + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      showHand('wrinkly', 6, Math.sin(t * 0.8) * 0.2); animBath(t, { drip: true });
      const k = rise(t, T.rain - 0.2, DURATION - 0.05);
      if (t > T.rain - 0.1) riseField(O.sparkle, t, [-5, 5, 1, 4, 6, 20], 1, { speed: 4, size: 0.5 }); else O.sparkle.userData.count(0);
      const cam = camLerp(camAt(BA, [10, 16, 40], [0, 15, 0]), hookCam(0), ease.inOutSine(k));
      return { ...bathBase, cam, focus: at(BA, 0, 14, 3), aperture: 10 };
    },
    ui(ctx, sc, t) { badge(ctx, 'NOT DAMAGE', t, T.notDamage + 0.1, { y: 540, bg: '#3a3f55', edge: '#16182a', until: T.rain - 0.1, size: 110 }); slam(ctx, 'RAIN TYRES', t, T.rain, { y: 540, size: 150, color: '#4dff8a', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('splash', sc.T.at + 0.1, { gain: -10 }); S('stamp', T.rain, { gain: -10 }); S('power', T.rain + 0.05, { gain: -12 }); },
    review: (sc) => [T.pruney + 0.2, T.rain + 0.3, DURATION - 0.05],
  };
})();
