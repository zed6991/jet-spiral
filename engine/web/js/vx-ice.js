// "Ice Isn't Slippery Because It Melts" (shorts/ice-slippery): voxel game diorama.
// Worlds: rink   a snowy floating island with a glossy frozen pond; a blocky skater walks on, slips, falls, and at the end glides
//         boot   the old textbook story: a boot pressing on an ice block, a PRESSURE arrow and a meltwater puddle that never forms
//         micro  ice "rebuilt in a computer": a lattice of water molecules (red minus end, cyan plus ends) under a rubber shoe sole
//                with its own charges; when the sole touches and slides, the top layers are tugged out of line into a wobbly film
'use strict';

(() => {
  const RK = v3(0, 0, 0), BT = v3(300, 0, 0), MI = v3(600, 0, 0);
  const T = {}, O = {};
  const PY = 2;                                        // pond surface voxel row (top face at PY + 0.5)
  const NX = 10, NZ = 7, NY = 4, SP = 4.8;             // molecule lattice
  const LTOP = 0;                                      // y of the top molecule layer (micro world)

  // ------------------------------------------------------------ rink
  function buildRink() {
    const w = world('rink', new THREE.Group());
    const isl = voxIsland({ R: 30, top: [0xf3f7ff, 0xe2eaf8], mid: [0x8a6a50, 0x6f5440], deep: [0x7c8496, 0x5d6475], bumps: 0.8, seed: 3 });
    const v = isl.v;
    for (let x = -18; x <= 18; x++) for (let z = -11; z <= 11; z++) {
      if ((x / 18) ** 2 + (z / 11) ** 2 > 1) continue;
      for (let y = PY - 2; y <= PY + 4; y++) v.del(x, y, z);
      for (let y = PY - 6; y < PY; y++) v.set(x, y, z, 0x9fc8e8);
    }
    for (const [x, z, h] of [[-24, -8, 13], [22, -12, 15], [25, 6, 11], [-27, -14, 10], [-6, -22, 14], [10, -21, 12], [0, 21, 9]]) {
      const y0 = isl.topAt(x, z);
      voxTree(v, x, y0, z, h, [0x2e7050, 0xf3f7ff], 0x6b4529);
    }
    w.add(voxMesh(v));
    const p = new Vox();
    for (let x = -18; x <= 18; x++) for (let z = -11; z <= 11; z++) {
      if ((x / 18) ** 2 + (z / 11) ** 2 > 1) continue;
      const streak = Math.abs((x * 0.6 + z) % 7) < 0.6 && hash(x * 3 + z) < 0.7;
      p.set(x, PY, z, streak ? 0xf4fbff : hash(x * 7 + z * 13) < 0.5 ? 0xbfe6ff : 0xb0dcf8);
    }
    w.add(voxMesh(p, { rough: 0.12, jitter: 0.03 }));
    O.skater = voxChar({ shirt: 0xff4d6d, pants: 0x2e3550, hair: 0x3a2618, hat: (h) => { h.box(-4, 7, -4, 3, 9, 3, 0x4db8ff); h.box(-1, 10, -1, 0, 10, 0, 0xffffff); } });
    O.holder = new THREE.Group(); O.holder.add(O.skater.root); w.add(O.holder);
    O.snow = vxParticles(w, 220, 0xffffff, 1.1, 0.35);
    O.stars = vxParticles(w, 6, 0xffd23f, 2.5, 0.8);
    O.spray = vxParticles(w, 50, 0xe8f6ff, 1.4, 0.35);
  }
  // skater: x along the pond, slip k 0-1 (feet out, falls backwards), glide k (surfing pose)
  function skater(t, x, o = {}) {
    const ch = O.skater, slip = o.slip ?? 0, glide = o.glide ?? 0;
    O.holder.position.set(x, PY + 0.5, o.z ?? 0); O.holder.rotation.y = Math.PI / 2;
    const ph = t * 9;
    if (glide > 0) ch.pose({ armL: [0, 0, -1.3 * glide], armR: [0, 0, 1.3 * glide], legL: [-0.3 * glide, 0, 0], legR: [0.35 * glide, 0, 0], hips: [0, Math.sin(t * 2) * 0.15, 0], open: true });
    else if (slip > 0) ch.pose({ legL: [-1.5 * slip, 0, 0], legR: [-1.2 * slip, 0, 0.2], armL: [-2.4 * slip, 0, -0.6], armR: [-2.1 * slip, 0, 0.6], head: [0.4 * slip, 0, 0], open: slip > 0.3 });
    else ch.walk(ph, 0.55);
    const fallK = ease.in(clamp(slip * 1.2));
    ch.root.rotation.x = -fallK * 1.35; ch.root.position.y = fallK * 1.4 + Math.abs(Math.sin(ph)) * 0.15 * (1 - slip) * (1 - glide);
  }
  function rinkAmb(t) {
    fallField(O.snow, t, [-40, 40, -30, 30, 45, -5], 1, { speed: 4, size: 0.35, wind: 0.3 });
  }

  // ------------------------------------------------------------ boot (the old story)
  function buildBoot() {
    const w = world('boot', new THREE.Group()); w.position.copy(BT);
    const v = new Vox();
    v.box(-40, -14, -26, 40, -13, 26, (x, z) => ((Math.floor(x / 5) + Math.floor(z / 5)) % 2 ? 0x2a3550 : 0x253049));
    v.box(-16, -12, -10, 16, 0, 10, (x, y) => (y === 0 ? 0xe8f6ff : hash(x * 5 + y * 3) < 0.15 ? 0xd8f0ff : y % 4 === 0 ? 0x9fd0f0 : 0xb5ddf8));
    w.add(voxMesh(v, { rough: 0.25 }));
    const b = new Vox();
    b.box(-7, 1, -4, 7, 2, 4, 0x2a2a30);                                     // sole
    for (let x = -7; x <= 7; x += 3) b.box(x, 1, -4, x, 1, 4, 0x1a1a20);
    b.box(-7, 3, -4, 7, 6, 4, 0x8a5a36); b.box(-7, 7, -4, -1, 16, 4, 0x8a5a36); b.box(-6, 17, -4, -2, 18, 4, 0x6b4529);
    for (let y = 8; y <= 15; y += 2) b.box(-1, y, -2, -1, y, 2, 0xf3e6c8);
    b.box(-7, 3, -4, -7, 16, 4, 0x7a4c2c);
    O.boot = voxMesh(b, { size: 1 }); w.add(O.boot);
    const a = new Vox();
    a.box(-2, 8, -2, 2, 22, 2, 0xff4d6d, 1.6);
    for (let k = 0; k < 6; k++) a.box(-6 + k, 7 - k, -2, 6 - k, 7 - k, 2, 0xff4d6d, 1.6);
    O.arrow = voxMesh(a); O.arrow.position.set(0, 18, 0); w.add(O.arrow);
    O.puddle = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x3fb0ff, transparent: true, opacity: 0.75, roughness: 0.05, emissive: 0x0a3a6a }));
    O.puddle.position.set(0, 0.6, 0); w.add(O.puddle); VX.noDepth.push(O.puddle);
  }

  // ------------------------------------------------------------ micro: molecule lattice + shoe sole
  function buildMicro() {
    const w = world('micro', new THREE.Group()); w.position.copy(MI);
    const m = new Vox();
    m.sphere(0, 0, 0, 2.1, 0xff4d6d, 0); m.sphere(-3, 2, 0, 1.1, 0x7ff0ff, 1.3); m.sphere(3, 2, 0, 1.1, 0x7ff0ff, 1.3);
    O.mol = voxInstanced(m, NX * NZ * NY, { size: 0.55, jitter: 0.03 }); w.add(O.mol);
    const bonds = new Vox(); for (let x = -NX * 2; x <= NX * 2; x++) for (let z = -NZ * 2; z <= NZ * 2; z++) if ((x + z) % 2 === 0) bonds.set(x, 0, z, 0x1b3a66);
    O.floor = voxMesh(bonds, { size: SP / 2 }); O.floor.position.set(0, -NY * SP - 2, 0); w.add(O.floor);
    const s = new Vox();
    for (let x = -30; x <= 30; x++) for (let z = -18; z <= 18; z++) for (let y = 0; y <= 5; y++) {
      const groove = y === 0 && Math.abs(x) % 6 < 2;
      if (!groove) s.set(x, y, z, y > 3 ? 0x6a5acd : 0x2e2a3a);
    }
    for (let x = -24; x <= 24; x += 4) for (let z = -12; z <= 12; z += 4) if (Math.abs(x) % 6 >= 2) s.set(x, -1, z, ((x + z) / 4) % 2 ? 0xffd23f : 0xc77dff, 2.2);
    O.sole = voxMesh(s, { size: 1 }); w.add(O.sole);
    O.film = new THREE.Mesh(new THREE.BoxGeometry(NX * SP + 4, 1, NZ * SP + 4, 24, 1, 16), new THREE.MeshStandardMaterial({ color: 0x5ec8ff, transparent: true, opacity: 0, roughness: 0.05, emissive: 0x1a6ab0 }));
    O.film.position.set(0, LTOP + 1.5, 0); w.add(O.film); VX.noDepth.push(O.film);
    O.filmBase = O.film.geometry.attributes.position.array.slice();
    O.frost = vxParticles(w, 120, 0xe8f6ff, 1.6, 0.3);
    O.zap = vxParticles(w, 60, 0xffd23f, 3, 0.35);
  }
  const molAt = () => at(MI, (NX - 1 - NX / 2 + 0.5) * SP, LTOP, (NZ - 1 - NZ / 2 + 0.5) * SP);   // front-right top molecule
  const soleY = (t) => lerp(34, LTOP + 3.6, ease.out(rise(t, T.moment - 0.1, T.touch + 0.1)));
  const soleX = (t) => (t > T.touch ? -8 * rise(t, T.touch, T.line + 0.6) - 2.2 * (t - T.touch) : 0);
  const disorder = (t) => rise(t, T.tugs - 0.1, T.wobbly + 0.3);
  function animMicro(t, o = {}) {
    const build = o.build ?? 1, dis = o.dis ?? 0, sx = o.sx ?? 0;
    let i = 0;
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
      const order = (y * NX * NZ + x * NZ + z) / (NX * NY * NZ), sc = clamp((build - order * 0.85) * 6);
      const d = dis * Math.exp(-y * 1.15);
      const px = (x - NX / 2 + 0.5) * SP + d * ((noise1(t * 1.4 + i * 0.37, 1) - 0.5) * 7 + sx * 0.35);
      const py = LTOP - y * SP + d * (noise1(t * 1.2 + i * 0.21, 2) - 0.3) * 3.5;
      const pz = (z - NZ / 2 + 0.5) * SP + d * (noise1(t * 1.3 + i * 0.53, 3) - 0.5) * 6;
      const ry = ((x + z + y) % 2 ? Math.PI : 0) + d * (noise1(t + i, 4) - 0.5) * 7, rz = d * (noise1(t * 1.1 + i, 5) - 0.5) * 5;
      O.mol.userData.put(i++, [px, py, pz], [0, ry, rz], sc * (1 + 0.15 * bump(t, (o.pulse ?? -9) + order * 0.4, (o.pulse ?? -9) + order * 0.4 + 0.35)));
    }
    O.mol.userData.count(NX * NY * NZ);
    const fm = O.film.material, pa = O.film.geometry.attributes.position, b = O.filmBase;
    fm.opacity = 0.8 * clamp(dis * 1.4);
    for (let k = 0; k < pa.count; k++) pa.array[k * 3 + 1] = b[k * 3 + 1] + (b[k * 3 + 1] > 0 ? Math.sin(b[k * 3] * 0.4 + t * 3) * Math.cos(b[k * 3 + 2] * 0.5 + t * 2.3) * 0.9 * dis : 0);
    pa.needsUpdate = true;
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      melts1: q('melts under'), taught: q('taught'), weight: q('Your weight'), squeezes: q('squeezes'), itMelts: q('it melts'), slide: q('you slide'),
      math: q('the math'), heavy: q('heavy enough'), physicists: q('physicists'), computer: q('computer'), molecule: q('molecule by'),
      every: q('Every ice'), plus: q('plus end'), minus: q('minus end'), bottom: q('bottom of'), moment: q('The moment'), touch: q('they touch'),
      tugs: q('tugs'), line: q('out of line'), crumbles: q('crumbles'), wobbly: q('wobbly'), noMelt: q('No melting'), zero: q('absolute zero'),
      doesnt: q("Ice doesn't"), apart: q('falls apart'),
    });
    buildRink(); buildBoot(); buildMicro();
  };

  // ------------------------------------------------------------ looks
  const rinkBase = { world: 'rink', bg: ['#6fa8e8', '#e6f2ff'], hemi: [0xeaf4ff, 0x6a7a9a, 0.85], sun: { dir: v3(0.5, 1, 0.6), color: 0xfff4e6, i: 1.9 }, shadowAt: v3(0, 0, 0), shadowR: 45, exposure: 0.44, bloom: 0.3, bloomThr: 1.3, sat: 1.25 };
  const bootBase = { world: 'boot', bg: ['#141a3a', '#2a3a6a'], bgGlow: 0.4, hemi: [0xdfeaff, 0x30304a, 0.8], sun: { dir: v3(0.4, 1, 0.7), color: 0xffffff, i: 2.0 }, shadowAt: BT, shadowR: 40, exposure: 0.62, bloom: 0.55, bloomThr: 1.0, sat: 1.2 };
  const microBase = { world: 'micro', bg: ['#0a0f2e', '#1a2a5a'], bgGlow: 0.5, hemi: [0xd8e8ff, 0x20203a, 0.9], sun: { dir: v3(0.3, 1, 0.5), color: 0xffffff, i: 1.8 }, shadowAt: MI, shadowR: 50, exposure: 0.7, bloom: 0.6, bloomThr: 0.95, sat: 1.25 };
  const hookCam = (t) => camAt(RK, [-34 + t * 1.2, 34, 62], [-4, 4, 0], 36);

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const slip = rise(t, T.melts1 - 0.35, T.melts1 + 0.15);
      skater(t, lerp(-14, -3, rise(t, 0, T.melts1)), { slip });
      rinkAmb(t);
      burst(O.stars, t, T.melts1 + 0.2, at(RK, -1.5, PY + 2.5, 0), { speed: 6, up: 1.2, grav: 4, life: 1.6, scale: 1.2 });
      burst(O.spray, t, T.melts1 - 0.1, at(RK, -4, PY + 1, 0), { speed: 14, up: 0.7, grav: 25, life: 0.9, scale: 0.8 });
      const cam = camLerp(hookCam(t), camAt(RK, [-20, 18, 38], [-6, 2, 0], 36), ease.inOutSine(rise(t, T.melts1 - 0.2, T.melts1 + 0.5)));
      return { ...rinkBase, cam, focus: at(RK, -2, 3, 0), aperture: 9, shake: t > T.melts1 + 0.1 && t < T.melts1 + 0.4 ? 0.6 : 0 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'IT MELTS?', t, T.melts1 - 0.15, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', size: 120, until: sc.T.end + 0.1 });
      if (t > T.melts1 + 0.25) { const k = pop(t, T.melts1 + 0.25, 0.25); ctx.save(); ctx.translate(W / 2, 560); ctx.rotate(-0.12); ctx.scale(k, k); ctx.fillStyle = UI.ink; ctx.fillRect(-330, -14, 660, 36); ctx.fillStyle = '#ff4d6d'; ctx.fillRect(-320, -10, 640, 22); ctx.restore(); }
    },
    sfx(sc, S) { S('step', 0.15, { gain: -12 }); S('slip', T.melts1 - 0.3, { gain: -6 }); S('thud', T.melts1 + 0.15, { gain: -4 }); S('birdies', T.melts1 + 0.35, { gain: -12 }); S('buzz', T.melts1 + 0.3, { gain: -16 }); },
    review: () => [0.4, T.melts1 + 0.4],
  };

  VXKIT.scenes.myth = {
    frame(sc, t) {
      const press = rise(t, T.weight, T.squeezes + 0.3), melt = rise(t, T.itMelts - 0.1, T.itMelts + 0.5) * fall(t, T.math + 0.2, T.math + 0.8);
      O.boot.position.set(Math.sin(t * 9) * 0.25 * press * (t < T.math ? 1 : 0) + rise(t, T.slide - 0.1, T.slide + 0.4) * fall(t, T.math, T.math + 0.5) * 8, -press * 0.6, 0);
      O.arrow.position.set(0, 26 - press * 6 + Math.sin(t * 6) * 0.6, 0); O.arrow.visible = t > T.weight - 0.2;
      O.arrow.scale.setScalar(1 + press * 0.25);
      O.puddle.scale.set(18 + melt * 10, 0.6 * melt + 0.01, 10 + melt * 6); O.puddle.visible = melt > 0.01;
      const cam = camPath(t, [[0, camAt(BT, [40, 44, 92], [0, 12, 0], 36)], [T.weight, camAt(BT, [30, 30, 74], [0, 10, 0], 36)], [T.math, camAt(BT, [-30, 34, 80], [0, 10, 0], 36), 1.0]]);
      const nope = rise(t, T.math, T.math + 0.3);
      return { ...bootBase, cam: drift(cam, t, 0.5), focus: at(BT, 0, 4, 0), aperture: 9, tint: lerpCol(0xffffff, 0xffd0d8, nope * 0.5).getHex() };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'THE OLD STORY', 'TEXTBOOK', 60, 170, { w: 460, h: 120, size: 52, color: '#7ff0ff' });
      pin3d(ctx, at(BT, 0, 34, 0), 'PRESSURE', t, T.squeezes - 0.1, { side: 1, dx: 110, dy: -60, color: '#ff4d6d', until: T.math + 0.2 });
      pin3d(ctx, at(BT, 10, 1, 8), 'MELTWATER', t, T.itMelts, { side: 1, dx: 60, dy: 120, color: '#4db8ff', until: T.math + 0.4 });
      badge(ctx, 'MATH SAYS NO', t, T.math, { y: 560, bg: '#ff4d6d', edge: '#a3173a', size: 110, until: T.heavy - 0.1 });
      badge(ctx, 'NOT HEAVY ENOUGH', t, T.heavy - 0.05, { y: 560, bg: '#3a3f55', edge: '#16182a', size: 96, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('press', T.squeezes, { gain: -8 }); S('drip', T.itMelts, { gain: -10 }); S('pin', T.itMelts + 0.1); S('swish', T.slide, { gain: -10 }); S('buzz', T.math, { gain: -8 }); S('stamp', T.heavy, { gain: -10 }); },
    review: () => [T.squeezes + 0.2, T.itMelts + 0.4, T.heavy + 0.3],
  };

  VXKIT.scenes.sim = {
    frame(sc, t) {
      animMicro(t, { build: rise(t, sc.T.at, T.molecule + 1.2) });
      O.sole.position.set(0, 60, 0);
      O.frost.userData.count(0); O.zap.userData.count(0);
      const cam = camLerp(camAt(MI, [60, 66, 96], [0, -6, 0], 36), camAt(MI, [40, 32, 66], [0, -4, 0], 36), ease.inOutSine(rise(t, sc.T.at, sc.T.end)));
      return { ...microBase, cam, focus: at(MI, 0, -4, 0), aperture: 8 };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'SIMULATION', '2025', 60, 170, { w: 400, h: 120, size: 60, color: '#4dff8a' });
      badge(ctx, 'MOLECULE BY MOLECULE', t, T.molecule - 0.1, { y: 560, bg: '#8a7dff', edge: '#4b3fb5', size: 80, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('computer', T.computer - 0.1, { gain: -10 }); for (let k = 0; k < 6; k++) S('blip', T.molecule + k * 0.18, { gain: -16 }); },
    review: () => [T.computer + 0.2, T.molecule + 0.8],
  };

  VXKIT.scenes.poles = {
    frame(sc, t) {
      animMicro(t, { pulse: T.plus });
      O.sole.position.set(0, lerp(60, 22, ease.out(rise(t, T.bottom - 0.3, T.bottom + 0.4))), 0);
      O.frost.userData.count(0); O.zap.userData.count(0);
      const m = molAt(), cam = camPath(t, [[0, camAt(m, [9, 8, 22], [-1, 0, 0], 36)], [T.bottom - 0.2, camAt(MI, [34, 26, 62], [0, 6, 0], 36), 0.8]]);
      return { ...microBase, cam, focus: cam.look, aperture: 10 };
    },
    ui(ctx, sc, t) {
      const mp = molAt(), hx = ((NX - 1 + NZ - 1) % 2 ? -1 : 1) * 3 * 0.55;
      pin3d(ctx, at(mp, hx, 2 * 0.55, 0), '+ PLUS', t, T.plus - 0.05, { side: -1, dx: 120, dy: -260, color: '#7ff0ff', until: T.bottom - 0.2 });
      pin3d(ctx, at(mp, 0, 0, 0), '− MINUS', t, T.minus - 0.05, { side: 1, dx: 140, dy: -200, color: '#ff4d6d', until: T.bottom - 0.2 });
      badge(ctx, 'SO DOES YOUR SHOE', t, T.bottom - 0.1, { y: 560, bg: '#ff8a3d', edge: '#a8420d', size: 84, until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('pin', T.plus); S('pin', T.minus); S('descend', T.bottom - 0.3, { gain: -10 }); },
    review: () => [T.plus + 0.3, T.minus + 0.3, T.bottom + 0.5],
  };

  VXKIT.scenes.touch = {
    frame(sc, t) {
      const dis = disorder(t), sx = soleX(t);
      animMicro(t, { dis, sx });
      O.sole.position.set(sx, soleY(t), 0);
      burst(O.zap, t, T.touch, at(v3(0, 0, 0), sx, LTOP + 3, 0), { speed: 22, up: 0.2, grav: 2, life: 0.7, flat: 1, scale: 1 });
      O.frost.userData.count(0);
      const cam = camPath(t, [[0, camAt(MI, [34, 26, 62], [0, 2, 0], 36)], [T.tugs - 0.1, camAt(MI, [28, 14, 50], [-4, 0, 0], 36), 0.6], [T.crumbles, camAt(MI, [12, 34, 50], [-10, 0, 0], 36), 1.2]]);
      return { ...microBase, cam: drift(cam, t, 0.4), focus: at(MI, -4, LTOP, 0), aperture: 10, shake: t > T.touch && t < T.touch + 0.25 ? 0.5 : 0, flash: 0.35 * (1 - prog(t, T.touch, T.touch + 0.15)) * (t > T.touch ? 1 : 0) };
    },
    ui(ctx, sc, t) {
      chip(ctx, 'ICE TEMP', '-10°C', 60, 170, { w: 360, h: 120, size: 60, color: '#7ff0ff' });
      badge(ctx, 'TUG!', t, T.tugs - 0.05, { y: 560, bg: '#ff4d6d', edge: '#a3173a', size: 130, until: T.crumbles - 0.1 });
      badge(ctx, 'WET, WOBBLY FILM', t, T.crumbles, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', size: 92, until: T.noMelt - 0.05 });
      slam(ctx, 'NO MELTING', t, T.noMelt - 0.05, { y: 560, size: 140, color: '#4dff8a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('descend', sc.T.at, { gain: -10 }); S('contact', T.touch, { gain: -4 }); S('scrape', T.tugs - 0.05, { gain: -8 }); S('wobble', T.crumbles, { gain: -6 }); S('stamp', T.noMelt, { gain: -10 }); },
    review: () => [T.touch + 0.1, T.line + 0.2, T.wobbly + 0.3, T.noMelt + 0.3],
  };

  VXKIT.scenes.cold = {
    frame(sc, t) {
      const sx = soleX(t);
      animMicro(t, { dis: 1, sx });
      O.sole.position.set(sx, soleY(t), 0);
      O.zap.userData.count(0);
      fallField(O.frost, t, [-28, 28, -20, 20, 30, -10], rise(t, sc.T.at, T.zero), { speed: 3, size: 0.3 });
      const cam = camLerp(camAt(MI, [12, 34, 50], [-10, 0, 0], 36), camAt(MI, [-24, 30, 58], [-4, 0, 0], 36), ease.inOutSine(rise(t, sc.T.at, sc.T.end)));
      const k = rise(t, sc.T.at, T.zero + 0.3);
      return { ...microBase, cam, focus: at(MI, -4, LTOP, 0), aperture: 9, tint: lerpCol(0xffffff, 0xa8d8ff, k).getHex(), bg: lerpSky(microBase.bg, ['#02040e', '#0a1a3a'], k) };
    },
    ui(ctx, sc, t) {
      const deg = Math.round(lerp(-10, -270, ease.inOut(rise(t, sc.T.at, T.zero + 0.2))));
      chip(ctx, 'ICE TEMP', `${deg}°C`, 60, 170, { w: 400, h: 120, size: 60, color: '#7ff0ff' });
      slam(ctx, 'STILL SLIPPERY', t, T.zero, { y: 560, size: 120, color: '#7ff0ff', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('freeze', sc.T.at, { gain: -8 }); S('riser', T.zero - 0.6, { gain: -12 }); S('stamp', T.zero + 0.05, { gain: -10 }); },
    review: () => [T.zero + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const glide = rise(t, sc.T.at, sc.T.at + 0.4);
      const x = lerp(-14, 12, ease.inOutSine(rise(t, sc.T.at, DURATION)));
      skater(t, x, { glide, z: Math.sin(t * 1.6) * 3 });
      rinkAmb(t); O.stars.userData.count(0);
      for (let i = 0; i < 50; i++) { const lt = ((t * 2.2 + H1(i, 1)) % 1); O.spray.userData.put(i, [x - lt * 6, PY + 0.8 + lt * 1.5, Math.sin(t * 1.6) * 3 + (H1(i, 2) - 0.5) * 2], [0, 0, 0], 0.7 * (1 - lt)); }
      O.spray.userData.count(50);
      const cam = { ...camAt(RK, [x - 22, 18, 42], [x + 2, 4, 0], 36) };
      return { ...rinkBase, cam: camLerp(cam, hookCam(0), ease.inOutSine(rise(t, T.apart + 0.6, DURATION))), focus: at(RK, x, 3, 0), aperture: 9 };
    },
    ui(ctx, sc, t) { badge(ctx, "DOESN'T MELT", t, T.doesnt + 0.1, { y: 560, bg: '#3a3f55', edge: '#16182a', size: 110, until: T.apart - 0.1 }); slam(ctx, 'IT FALLS APART', t, T.apart - 0.05, { y: 560, size: 130, color: '#7ff0ff', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('glideS', sc.T.at + 0.1, { gain: -10 }); S('stamp', T.apart, { gain: -8 }); },
    review: () => [T.doesnt + 0.4, T.apart + 0.4, DURATION - 0.05],
  };
})();
