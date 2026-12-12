// "The Shrimp Whose Punch Boils Water" (shorts/mantis-punch): voxel game diorama.
// World: reef  an underwater reef (sand, coral, swaying weed, light shafts from the surface, drifting bubbles) with a
//              rainbow mantis shrimp whose club arm cocks back, latches and fires; targets: a snail, a crab, the screen.
// Strikes: shockwave ring, cavitation bubble that grows then collapses with a flash of light and heat, debris, impact frames.
// The last punch cracks the viewer's screen.
'use strict';

(() => {
  const RF = v3(0, 0, 0);
  const T = {}, O = {};
  const STRIKES = [];
  const S = 0.5;

  // ------------------------------------------------------------ the shrimp
  function makeShrimp() {
    const root = new THREE.Group();
    const v = new Vox();
    // abdomen segments (tail toward -x), thorax, head
    for (let s = 0; s < 6; s++) {
      const x0 = -4 - s * 4, r = 4.2 - s * 0.35;
      for (let x = x0 - 3; x <= x0; x++) for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) for (let z = -Math.ceil(r); z <= Math.ceil(r); z++) {
        if (y * y / (r * r) + z * z / ((r + 0.6) * (r + 0.6)) > 1) continue;
        v.set(x, y, z, x === x0 - 3 ? 0x1e7a4a : y > 1 ? (s % 2 ? 0x3fbf6a : 0x4fd07a) : y < -2 ? 0xffb347 : 0x34a85e);
      }
      v.set(x0 - 1, Math.ceil(r), 0, 0xff5d8f, 1.2);
    }
    for (const sz of [-1, 1]) for (let k = 0; k < 6; k++) v.box(-30 - k, -1 + Math.round(k * 0.3), sz * (1 + k), -29 - k, 0, sz * (2 + k), k % 2 ? 0x4dd7ff : 0xff5d8f, k > 3 ? 1 : 0);  // tail fan
    v.box(-30, -1, -1, -28, 1, 1, 0x3fbf6a);
    v.sphere(1, 0, 0, 4.6, (x, y) => (y > 2 ? 0x2fae5a : y < -2 ? 0xffb347 : 0x3fbf6a), 0, 0.9);
    v.sphere(6, 1, 0, 3.6, (x, y) => (y > 2 ? 0x4fd07a : 0x3fbf6a), 0, 0.9);
    // walking legs
    for (let i = 0; i < 4; i++) for (const sz of [-1, 1]) v.line([-6 - i * 3, -3, sz * 3], [-7 - i * 3, -7, sz * 5], 0xff7a2f);
    // eye stalks with striped rainbow eyes
    for (const sz of [-1, 1]) {
      v.line([7, 3, sz * 1], [8, 8, sz * 2], 0x3fbf6a);
      v.box(7, 8, sz * 2 - 1, 9, 11, sz * 2 + 1, (x, y) => [0xff4d6d, 0xffd23f, 0x4dd7ff, 0xc77dff][(y - 8) % 4], 1.25);
      v.set(10, 9, sz * 2, 0x111111); v.set(10, 10, sz * 2, 0x111111);
    }
    // antennae
    for (const sz of [-1, 1]) v.line([9, 2, sz], [18, 6, sz * 5], 0xffb347);
    root.add(voxMesh(v, { size: S, rough: 0.45 }));
    // the raptorial arm: upper (merus) pivots at the shoulder, the club (dactyl) pivots at its end
    const arm = new THREE.Group(), av = new Vox();
    av.box(0, -9, -1, 2, 0, 1, (x, y) => (y < -6 ? 0xff4d6d : 0xff7a2f)); av.box(-1, -10, -2, 3, -8, 2, 0x4dd7ff, 1.4);
    arm.add(voxMesh(av, { size: S }));
    const club = new THREE.Group(), cv = new Vox();
    cv.box(-1, -8, -2, 2, 0, 2, (x, y) => (y < -5 ? 0xff5d8f : 0xffd23f)); cv.sphere(0, -9, 0, 2.6, (x, y) => (y < -10 ? 0xffffff : 0xff4d6d), 0);
    cv.box(-1, -12, -1, 1, -11, 1, 0xfff4f4, 1.6);
    club.add(voxMesh(cv, { size: S }));
    club.position.set(0.5 * S, -9.5 * S, 0); arm.add(club);
    arm.position.set(8 * S, -2 * S, 0); root.add(arm);
    return { root, arm, club };
  }
  // arm angles: rest (folded), cocked, struck
  const ARM = { rest: [-0.2, 2.6], cock: [-0.9, 2.95], hit: [1.45, 0.25] };
  function armPose(t) {
    // last strike before t
    let s = null; for (const x of STRIKES) if (t >= x.t - x.wind) s = x;
    let a = ARM.rest;
    if (s) {
      const lt = t - s.t;
      if (lt < 0) { const k = smooth(clamp((lt + s.wind) / (s.wind * 0.8))); a = [lerp(ARM.rest[0], ARM.cock[0], k), lerp(ARM.rest[1], ARM.cock[1], k)]; }
      else if (lt < 0.035) { const k = lt / 0.035; a = [lerp(ARM.cock[0], ARM.hit[0], k), lerp(ARM.cock[1], ARM.hit[1], k)]; }
      else { const k = smooth(clamp((lt - 0.15) / 0.5)); a = [lerp(ARM.hit[0], ARM.rest[0], k), lerp(ARM.hit[1], ARM.rest[1], k)]; }
    }
    return { a, s };
  }

  // ------------------------------------------------------------ props
  function makeSnail() {
    const g = new THREE.Group(), v = new Vox();
    v.box(-5, 0, -2, 5, 1, 2, 0xd8b890); v.box(4, 1, -1, 6, 3, 1, 0xd8b890); v.line([6, 3, -1], [7, 6, -1], 0xd8b890); v.line([6, 3, 1], [7, 6, 1], 0xd8b890);
    const shell = new Vox(); shell.sphere(0, 6, 0, 5, (x, y, z) => { const a = Math.atan2(y - 6, x) + Math.hypot(x, y - 6) * 0.6; return Math.sin(a * 2) > 0 ? 0xc0602a : 0xf2c27a; }, 0, 1);
    g.add(voxMesh(v, { size: S })); const sh = voxMesh(shell, { size: S }); g.add(sh);
    return { g, shell: sh };
  }
  function makeCrab() {
    const g = new THREE.Group(), v = new Vox();
    v.sphere(0, 3, 0, 4.5, (x, y) => (y > 4 ? 0xff5a3a : 0xe0442a), 0, 0.6);
    for (const sz of [-1, 1]) { v.line([0, 3, sz * 4], [3, 3, sz * 7], 0xe0442a); v.sphere(4, 3, sz * 8, 2, 0xff6a4a, 0, 0.8); for (let k = 0; k < 3; k++) v.line([-2 + k * 2, 1, sz * 4], [-3 + k * 2, -1, sz * 7], 0xc8381e); }
    for (const sz of [-1, 1]) { v.box(2, 6, sz * 2, 2, 8, sz * 2, 0xe0442a); v.set(2, 9, sz * 2, 0x111111); v.set(3, 9, sz * 2, 0xffffff); }
    g.add(voxMesh(v, { size: S }));
    return { g };
  }
  function buildReef() {
    const w = world('reef', new THREE.Group());
    const v = new Vox();
    for (let x = -50; x <= 50; x++) for (let z = -30; z <= 30; z++) {
      const h = Math.round(1.2 * Math.sin(x * 0.2) * Math.cos(z * 0.25) + Math.sin((x + z) * 0.1));
      for (let y = -4; y <= h; y++) v.set(x, y, z, y === h ? (hash(x * 3 + z * 7) < 0.5 ? 0xc8a868 : 0xb8985a) : 0xa08050);
    }
    // coral: branching, brain and fan corals, rocks
    const coral = (x0, z0, col, seed) => { for (let b = 0; b < 5; b++) { let x = x0, y = 1, z = z0; for (let k = 0; k < 7 + b; k++) { v.set(Math.round(x), y, Math.round(z), col); v.set(Math.round(x), y + 1, Math.round(z), col); x += (H1(b * 9 + k, seed) - 0.5) * 1.6; z += (H1(b * 7 + k, seed + 1) - 0.5) * 1.6; y += 1; } v.set(Math.round(x), y, Math.round(z), 0xffffff, 1.2); } };
    coral(-30, -14, 0xff5d8f, 1); coral(26, -16, 0xc77dff, 2); coral(-20, 18, 0xff8a3d, 3); coral(34, 12, 0xffd23f, 4); coral(-40, 4, 0x4dd7ff, 5); coral(12, -24, 0xff5d8f, 6);
    v.sphere(-14, 2, -20, 5, (x, y, z) => (Math.sin(x * 1.3 + z) > 0 ? 0x8ad06a : 0x6ab04a), 0, 0.7);
    for (const [x, z, r] of [[-34, -22, 6], [40, -20, 7], [-44, 18, 5]]) v.sphere(x, 2, z, r, (x2, y, z2) => (hash(x2 + y * 3 + z2 * 5) < 0.5 ? 0x6f7684 : 0x5a606d), 0, 0.7);
    // a little shrimp burrow
    v.box(-22, 0, -4, -12, 3, 4, (x, y, z) => (Math.abs(z) < 3 && y < 3 && x > -20 ? null : 0x8a8f99));
    w.add(voxMesh(v));
    // seaweed (swaying groups)
    O.weed = [];
    for (let i = 0; i < 14; i++) {
      const wv = new Vox(), h = 10 + Math.round(H1(i, 1) * 12);
      for (let y = 0; y < h; y++) wv.set(Math.round(Math.sin(y * 0.5) * 1), y, 0, y % 3 ? 0x2fae5a : 0x3fc06a);
      const g = new THREE.Group(); g.add(voxMesh(wv, { shadow: false })); g.position.set(lerp(-46, 46, H1(i, 2)), 1, lerp(-28, -9, H1(i, 3))); w.add(g); O.weed.push(g);
    }
    // the light at the surface (for god rays) + floating bits
    const sv = new Vox(); sv.sphere(0, 0, 0, 6, 0xeafcff, 3.0); O.sunBlob = voxMesh(sv); O.sunBlob.position.set(18, 90, -60); w.add(O.sunBlob);
    O.bub = vxParticles(w, 160, 0xd8f6ff, 1.2, 0.5);
    O.motes = vxParticles(w, 120, 0xffffff, 0.8, 0.22);
    // the cast
    O.sh = makeShrimp(); O.sh.root.position.set(-6, 5.5, 0); w.add(O.sh.root);
    O.snail = makeSnail(); O.snail.g.position.set(10, 0.5, 0); O.snail.g.rotation.y = Math.PI; w.add(O.snail.g);
    O.crab = makeCrab(); O.crab.g.position.set(10, 0.5, 0); O.crab.g.rotation.y = Math.PI; w.add(O.crab.g);
    // strike effects
    O.ring = vxParticles(w, 90, 0xeafcff, 1.8, 0.6);
    O.cav = vxParticles(w, 220, 0x9feaff, 1.6, 0.42);
    O.cavCore = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x0a1a2a, transparent: true, opacity: 0.85 })); w.add(O.cavCore); VX.noDepth.push(O.cavCore);
    O.flashBall = (() => { const fv = new Vox(); fv.sphere(0, 0, 0, 3, 0xffffff, 3); return voxMesh(fv, { size: 0.5 }); })(); w.add(O.flashBall);
    O.heat = vxParticles(w, 60, 0xffa030, 3, 0.45); tintParticles(O.heat, [0xffd040, 0xff8020, 0xffffff, 0xff5010]);
    O.shards = vxParticles(w, 80, 0xf2c27a, 0, 0.7);
    O.hitLight = new THREE.PointLight(0xfff0d0, 0, 60, 1.6); w.add(O.hitLight);
  }

  // ------------------------------------------------------------ per frame
  function impactPoint() { return O.sh.root.position.clone().add(v3(15.5, -1.5, 0)); }
  function animReef(t, o = {}) {
    for (let i = 0; i < O.weed.length; i++) O.weed[i].rotation.set(Math.sin(t * 1.2 + i) * 0.12, 0, Math.sin(t * 0.9 + i * 1.7) * 0.18);
    riseField(O.bub, t, [-46, 46, -28, 24, 0, 60], 0.7, { speed: 5, size: 0.6, wobble: 0.8 });
    riseField(O.motes, t, [-46, 46, -28, 24, 0, 50], 1, { speed: 0.8, size: 0.25, wobble: 2 });
    const { a, s } = armPose(t);
    O.sh.arm.rotation.z = a[0]; O.sh.club.rotation.z = a[1];
    O.sh.root.position.y = 5.5 + Math.sin(t * 1.5) * 0.25; O.sh.root.rotation.z = Math.sin(t * 1.1) * 0.03;
    // target on the end of the club
    const who = o.target || 'none';
    O.snail.g.visible = who === 'snail'; O.crab.g.visible = who === 'crab';
    const lt = s ? t - s.t : 9, P = impactPoint();
    // shockwave ring
    if (s && lt >= 0 && lt < 0.6) { const r = 2 + lt * 50, n = 90; for (let i = 0; i < n; i++) { const ang = (i / n) * TAU; O.ring.userData.put(i, [P.x + Math.cos(ang) * r * 0.3, P.y + Math.sin(ang) * r, P.z + Math.cos(ang) * r], [0, 0, 0], 1.2 * (1 - lt / 0.6)); } O.ring.userData.count(n); }
    else O.ring.userData.count(0);
    // cavitation bubble: grows for ~cavGrow, collapses at cavPop
    const grow = s ? (s.cavGrow ?? 0.25) : 0.25, popT = s ? (s.cavPop ?? 0.3) : 0.3;
    let br = 0;
    if (s && lt >= 0 && lt < popT) br = 3.2 * Math.sqrt(clamp(lt / grow)) * (lt > popT * 0.6 ? lerp(1, 0.1, (lt - popT * 0.6) / (popT * 0.4)) : 1);
    O.cavCore.visible = br > 0.15; O.cavCore.scale.setScalar(Math.max(0.01, br * 0.85)); O.cavCore.position.copy(P).add(v3(1.5, 0, 0));
    const nb = br > 0.15 ? 220 : 0;
    for (let i = 0; i < nb; i++) { const u = H1(i, 1) * 2 - 1, ang = H1(i, 2) * TAU, rr = Math.sqrt(1 - u * u); O.cav.userData.put(i, [P.x + 1.5 + rr * Math.cos(ang) * br, P.y + u * br, P.z + rr * Math.sin(ang) * br], [0, 0, 0], 0.8 + Math.sin(t * 40 + i) * 0.2); }
    O.cav.userData.count(nb);
    // collapse: flash of light + heat sparks
    const ct = s ? lt - popT : -9, fl = ct >= 0 && ct < 0.25 ? 1 - ct / 0.25 : 0;
    O.flashBall.visible = fl > 0; O.flashBall.position.copy(P).add(v3(1.5, 0, 0)); O.flashBall.scale.setScalar(0.3 + fl * 1.4);
    O.hitLight.position.copy(P).add(v3(1, 2, 4)); O.hitLight.intensity = (lt >= 0 && lt < 0.12 ? 10 : 0) + fl * 10;
    if (s && ct >= 0 && ct < 1.2) burst(O.heat, t, s.t + popT, P.clone().add(v3(1.5, 0, 0)), { speed: 22, grav: -4, life: 1.1, up: 0, scale: 1.2 }); else O.heat.userData.count(0);
    // debris from a cracked target
    if (s && s.crack && lt >= 0 && lt < 2) { tintParticles(O.shards, s.crack === 'crab' ? [0xff5a3a, 0xe0442a, 0xffffff] : [0xc0602a, 0xf2c27a, 0xffffff]); burst(O.shards, t, s.t + 0.01, P.clone().add(v3(3, 1, 0)), { speed: 26, grav: 10, life: 2, up: 0.5, scale: 1.3 }); }
    else O.shards.userData.count(0);
    if (s && s.crack === 'snail' && lt > 0) O.snail.shell.visible = false; else O.snail.shell.visible = true;
    if (s && s.crack === 'crab' && lt > 0) O.crab.g.visible = false;
    return { s, lt, P, fl };
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      punches: q('punches'), fast: q('so fast'), explodes: q('explodes'), mantis: q('mantis shrimp'), locks: q('locks back'), spring: q('loaded spring'),
      click: q('Click'), release: q('Release'), club: q('The club fires'), eighty: q('eighty'), blink: q('blink'), moves: q('It moves'), rips: q('rips'),
      bubble: q('bubble of'), nothing: q('nothing'), that: q('That bubble'), collapses: q('collapses'), flash: q('flash'), heat: q('heat'), sun: q('sun.'),
      every: q('So every'), twice: q('twice'), fist: q('the fist'), bubble2: q('the bubble.'), snail: q('Snail'), crabs: q('Crabs'), glass: q('aquarium glass'), one: q('One shrimp'),
    });
    const add = (t, o = {}) => STRIKES.push({ t, wind: 0.35, ...o });
    add(T.explodes, { wind: 0.5 });
    add(T.release + 0.05, { wind: T.release - T.locks, cavGrow: 0.2, cavPop: 0.35 });
    add(T.rips, { wind: 0.4, cavGrow: T.nothing + 0.4 - T.rips, cavPop: T.flash + 0.05 - T.rips });
    add(T.fist, { wind: 0.3, crack: 'snail' });
    add(T.snail + 0.1, { wind: 0.3, crack: 'snail' });
    add(T.crabs + 0.05, { wind: 0.3, crack: 'crab' });
    add(T.glass, { wind: 0.4 });
    buildReef();
  };

  // ------------------------------------------------------------ scenes
  const SEA = { deep: ['#1a6fc0', '#04203f'], bright: ['#3fb4ff', '#0a3a6a'], hot: ['#ff9a4a', '#40206a'] };
  const reefBase = (t) => ({ world: 'reef', bg: SEA.deep, bgGlow: 0.15, hemi: [0x9fdcff, 0x2a4060, 0.85], sun: { dir: v3(0.3, 1, 0.4), color: 0xd8f4ff, i: 1.6 }, shadowAt: v3(0, 0, 0), shadowR: 45, exposure: 0.8, bloom: 0.65, tint: 0xc8e8ff, rays: { at: O.sunBlob.position.clone(), k: 0.4, col: 0xbfeeff, decay: 0.975, dens: 0.95 } });
  const hookCam = (t) => camAt(RF, [26 + t * 0.3, 16, 60], [2, 6, 0]);
  const close = (P, d, l = [0, 0, 0], fov = 38) => ({ pos: P.clone().add(v3(d[0] * 1.5, d[1] * 1.3, d[2] * 1.5)), look: P.clone().add(v3(...l)), fov });
  const hitFx = (lt, fl) => ({ invert: lt >= 0.01 && lt < 0.05 ? 1 : 0, flash: (lt >= 0 && lt < 0.01 ? 0.4 : 0) + fl * 0.3, flashCol: 0xfff4d8, shake: lt >= 0 && lt < 0.6 ? 1.4 * (1 - lt / 0.6) : 0 });

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const r = animReef(t);
      const cam = camLerp(hookCam(t), close(r.P, [8, 4, 24], [-4, 1, 0]), rise(t, T.fast, T.explodes - 0.1));
      return { ...reefBase(t), cam, focus: r.P, aperture: 14, ...hitFx(r.lt, r.fl) };
    },
    ui(ctx, sc, t) { speedLines(ctx, t, fall(t, T.explodes, T.explodes + 0.4) * (t > T.explodes ? 1 : 0)); slam(ctx, 'KA-BOOM', t, T.explodes + 0.02, { y: 540, size: 160, color: '#ffd23f', until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('under', 0, { gain: -14 }); S('riser', T.fast - 0.6, { gain: -14, dur: 0.6 }); S('punch', T.explodes, { gain: -4 }); S('boom', T.explodes + 0.02, { gain: -6 }); S('bubbles', T.explodes + 0.1, { gain: -10 }); },
    review: (sc) => [0.5, T.explodes + 0.06, T.explodes + 0.4],
  };

  VXKIT.scenes.intro = {
    frame(sc, t) {
      const r = animReef(t);
      const sh = O.sh.root.position;
      const cam = camLerp(close(sh, [16, 6, 22], [2, 2, 0]), close(sh, [10, 8, 18], [3, 3, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...reefBase(t), cam: drift(cam, t, 0.6), focus: sh.clone().add(v3(3, 3, 0)), aperture: 16 };
    },
    ui(ctx, sc, t) { pin3d(ctx, O.sh.root.position.clone().add(v3(4.5, 5, 0)), 'MANTIS SHRIMP', t, T.mantis, { side: 1, dx: 40, dy: -200, color: '#ff5d8f', until: sc.T.end + 0.2 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.mantis); },
    review: (sc) => [T.mantis + 0.4],
  };

  VXKIT.scenes.spring = {
    frame(sc, t) {
      const r = animReef(t);
      const sh = O.sh.root.position;
      let cam = camLerp(close(sh, [12, -1, 20], [5, -2, 0]), close(sh, [9, -2, 15], [6, -3, 0]), rise(t, sc.T.at, T.click));
      cam = camLerp(cam, close(r.P, [6, 5, 28], [-3, 0, 0], 40), rise(t, T.release - 0.08, T.release + 0.05));
      const tension = rise(t, T.locks, T.click) * (t < T.release + 0.05 ? 1 : 0);
      return { ...reefBase(t), cam, focus: sh.clone().add(v3(5, -2, 0)), aperture: 18, shake: tension * 0.15, ...(r.lt >= 0 ? hitFx(r.lt, r.fl) : {}) };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'LOADED SPRING', t, T.spring - 0.1, { y: 540, bg: '#ffd23f', edge: '#c8901a', until: T.click, size: 96 });
      slam(ctx, 'CLICK.', t, T.click - 0.02, { y: 540, size: 150, color: '#7ff0ff', until: T.release - 0.02 });
      slam(ctx, 'RELEASE!', t, T.release + 0.03, { y: 540, size: 150, color: '#ff4d6d', until: sc.T.end + 0.1 });
      speedLines(ctx, t, fall(t, T.release + 0.05, T.release + 0.45) * (t > T.release + 0.05 ? 1 : 0));
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('creak', T.locks, { gain: -10 }); S('latch', T.click, { gain: -6 }); S('punch', T.release + 0.05, { gain: -4 }); S('boom', T.release + 0.06, { gain: -8 }); },
    review: (sc) => [T.spring, T.click + 0.2, T.release + 0.1],
  };

  VXKIT.scenes.speed = {
    frame(sc, t) {
      const r = animReef(t);
      const cam = camLerp(close(r.P, [-6, 6, 26], [-2, 0, 0]), close(r.P, [4, 8, 34], [-3, 0, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...reefBase(t), cam, focus: r.P, aperture: 14 };
    },
    ui(ctx, sc, t) {
      const k = rise(t, T.eighty - 0.1, T.eighty + 0.3);
      chip(ctx, 'CLUB SPEED', `${Math.round(80 * k)} KM/H`, W / 2 - 230, 400, { w: 460, h: 140, size: 76, color: '#ff7a2f' });
      // a blink that comes too late: eyelids close and open at the top and bottom
      const b = bump(t, T.blink - 0.05, T.blink + 0.35);
      if (b > 0) { ctx.save(); ctx.fillStyle = '#0d0a1e'; ctx.fillRect(0, 0, W, H * 0.5 * b); ctx.fillRect(0, H - H * 0.5 * b, W, H * 0.5 * b); ctx.restore(); }
      badge(ctx, 'FASTER THAN A BLINK', t, T.blink - 0.4, { y: 1560, bg: '#8a7dff', edge: '#4b3fb5', until: sc.T.end + 0.1, size: 80 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('tick', T.eighty, { gain: -12 }); S('stamp', T.eighty + 0.3, { gain: -12 }); S('blinkS', T.blink, { gain: -10 }); },
    review: (sc) => [T.eighty + 0.4, T.blink + 0.12],
  };

  VXKIT.scenes.bubble = {
    frame(sc, t) {
      const r = animReef(t);
      const cam = camLerp(close(r.P, [6, 3, 16], [1, 0, 0]), close(r.P, [3, 2, 11], [1.5, 0, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...reefBase(t), cam, focus: r.P.clone().add(v3(1.5, 0, 0)), aperture: 18, sat: 1.2, ...(r.lt >= 0 && r.lt < 0.2 ? hitFx(r.lt, 0) : {}) };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'RIPS THE WATER', t, T.rips + 0.05, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.bubble - 0.05, size: 96 });
      pin3d(ctx, impactPoint().add(v3(1.5, 2, 0)), 'BUBBLE OF NOTHING', t, T.bubble, { side: -1, dx: 40, dy: -260, color: '#7ff0ff', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('punch', T.rips, { gain: -6 }); S('rip', T.rips + 0.05, { gain: -10 }); S('vacuum', T.bubble - 0.2, { gain: -8 }); },
    review: (sc) => [T.rips + 0.2, T.nothing],
  };

  VXKIT.scenes.collapse = {
    frame(sc, t) {
      const r = animReef(t);
      const cam = camLerp(close(r.P, [3, 2, 11], [1.5, 0, 0]), close(r.P, [8, 6, 24], [1.5, 0, 0]), rise(t, T.flash, T.sun));
      const hot = rise(t, T.heat, T.sun) * fall(t, sc.T.end - 0.3, sc.T.end);
      return { ...reefBase(t), cam, focus: r.P.clone().add(v3(1.5, 0, 0)), aperture: 16, bg: lerpSky(SEA.deep, SEA.hot, hot * 0.6), tint: lerpCol(0xe0f4ff, 0xffe0c8, hot), flash: r.fl * 0.45, flashCol: 0xffffff, shake: r.fl * 1.2, rays: { at: r.P.clone().add(v3(1.5, 0, 0)), k: 0.4 + r.fl * 1.2, col: 0xfff0d0, decay: 0.97, dens: 1.0 } };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'FLASH!', t, T.flash, { y: 540, size: 160, color: '#ffffff', until: T.heat - 0.05 });
      // thermometer to "almost the sun"
      const k = rise(t, T.heat, T.sun + 0.2); if (t < T.heat - 0.1) return;
      ctx.save(); ctx.translate(W / 2, 470); ctx.globalAlpha = rise(t, T.heat - 0.1, T.heat + 0.1);
      ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-440, -60, 880, 120, 60); ctx.fill();
      ctx.fillStyle = '#2a2050'; ctx.beginPath(); ctx.roundRect(-424, -44, 848, 88, 44); ctx.fill();
      const g = ctx.createLinearGradient(-424, 0, 424, 0); g.addColorStop(0, '#4dd7ff'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff4a2a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-424, -44, 848 * k, 88, 44); ctx.fill();
      ctx.restore();
      gameText(ctx, '☀', W / 2 + 470, 470, 90, '#ffd23f', { depth: 4 });
      badge(ctx, 'ALMOST SUN-HOT', t, T.sun - 0.2, { y: 640, bg: '#ff7a2f', edge: '#a8420d', until: sc.T.end + 0.1, size: 92 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('implode', T.flash - 0.1, { gain: -4 }); S('sizzle', T.heat, { gain: -10 }); S('riser', T.heat, { gain: -14, dur: 1.2 }); S('stamp', T.sun, { gain: -10 }); },
    review: (sc) => [T.flash + 0.05, T.heat + 0.5, T.sun + 0.3],
  };

  VXKIT.scenes.twice = {
    frame(sc, t) {
      const r = animReef(t, { target: 'snail' });
      const cam = camLerp(close(r.P, [4, 8, 30], [0, 0, 0]), close(r.P, [8, 6, 26], [1, 0, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...reefBase(t), cam, focus: r.P, aperture: 14, ...(r.lt >= 0 ? hitFx(r.lt, r.fl) : {}) };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'HITS TWICE', t, T.twice - 0.05, { y: 520, size: 140, until: T.fist - 0.1 });
      const n = t >= T.bubble2 - 0.05 ? 2 : t >= T.fist ? 1 : 0;
      if (t > T.fist - 0.2) chip(ctx, 'HITS', `x${n}`, W / 2 - 150, 380, { w: 300, h: 140, size: 90, color: n === 2 ? '#ff4d6d' : '#ffd23f' });
      badge(ctx, '1. FIST', t, T.fist, { y: 1560, x: -250, bg: '#ffd23f', edge: '#c8901a', until: sc.T.end + 0.1, size: 72 });
      badge(ctx, '2. BUBBLE', t, T.bubble2 - 0.05, { y: 1560, x: 230, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 72 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.twice, { gain: -12 }); S('punch', T.fist, { gain: -4 }); S('implode', T.bubble2 - 0.1, { gain: -6 }); },
    review: (sc) => [T.twice + 0.2, T.fist + 0.1, T.bubble2 + 0.1],
  };

  VXKIT.scenes.crack = {
    frame(sc, t) {
      const target = t < T.crabs - 0.4 ? 'snail' : t < T.glass - 0.4 ? 'crab' : 'none';
      const r = animReef(t, { target });
      let cam = camPath(t, [[0, close(r.P, [6, 5, 22], [1, 0, 0])], [T.crabs - 0.4, close(r.P, [-2, 6, 24], [1, 0, 0]), 0.25], [T.glass - 0.45, close(O.sh.root.position, [30, 3, 0.01], [0, 2, 0], 42), 0.35]]);
      return { ...reefBase(t), cam, focus: target === 'none' ? O.sh.root.position.clone().add(v3(8, 0, 0)) : r.P, aperture: 14, ...(r.lt >= 0 ? hitFx(r.lt, r.fl) : {}) };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'CRACK!', t, T.snail + 0.1, { y: 520, bg: '#ff7a2f', edge: '#a8420d', until: T.crabs, size: 120, rot: 0.06 });
      badge(ctx, 'CRACK!!', t, T.crabs + 0.05, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: T.glass - 0.1, size: 130, rot: -0.06 });
      // the screen cracks
      const gk = t - T.glass;
      if (gk > 0) {
        const [cx, cy] = [W * 0.52, H * 0.42];
        ctx.save(); ctx.globalAlpha = Math.min(1, gk * 12); ctx.lineJoin = 'round';
        for (const [lw, col] of [[9, 'rgba(10,20,40,0.55)'], [3.5, 'rgba(255,255,255,0.95)']]) {
          ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath();
          for (let i = 0; i < 14; i++) { let a = (i / 14) * TAU + hash(i) * 0.3, x = cx, y = cy, len = 0; ctx.moveTo(x, y); while (len < 1400) { const st = 60 + hash(i * 7 + len) * 110; a += (hash(i * 3 + len * 0.1) - 0.5) * 0.5; x += Math.cos(a) * st; y += Math.sin(a) * st; len += st; ctx.lineTo(x, y); } }
          for (let rI = 1; rI <= 4; rI++) { const rr = rI * 90 + hash(rI) * 30; for (let i = 0; i < 14; i++) { const a0 = (i / 14) * TAU + hash(i) * 0.3, a1 = ((i + 1) / 14) * TAU + hash(i + 1) * 0.3; ctx.moveTo(cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr); ctx.lineTo(cx + Math.cos(a1) * (rr + hash(i * rI) * 30), cy + Math.sin(a1) * (rr + hash(i * rI) * 30)); } }
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(cx, cy, 34, 0, TAU); ctx.fill();
        ctx.restore();
        slam(ctx, 'EVEN GLASS', t, T.glass + 0.05, { y: 1560, size: 120, color: '#7ff0ff', until: sc.T.end + 0.1 });
      }
    },
    sfx(sc, S) { S('punch', T.snail + 0.1, { gain: -4 }); S('crackS', T.snail + 0.12, { gain: -6 }); S('punch', T.crabs + 0.05, { gain: -4 }); S('crackS', T.crabs + 0.07, { gain: -6 }); S('punch', T.glass, { gain: -3 }); S('glassS', T.glass + 0.02, { gain: -2 }); },
    review: (sc) => [T.snail + 0.3, T.crabs + 0.3, T.glass + 0.2],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const r = animReef(t);
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const cam = camLerp(close(O.sh.root.position, [12, 6, 24], [3, 2, 0]), hookCam(0), ease.inOutSine(k));
      return { ...reefBase(t), cam, focus: O.sh.root.position.clone().add(v3(3, 2, 0)).lerp(r.P, k), aperture: 14 };
    },
    ui(ctx, sc, t) {
      const fade = 1 - rise(t, sc.T.at, sc.T.at + 0.6);
      if (fade > 0) { ctx.save(); ctx.globalAlpha = fade * 0.6; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; ctx.moveTo(W * 0.52, H * 0.42); ctx.lineTo(W * 0.52 + Math.cos(a) * 900, H * 0.42 + Math.sin(a) * 900); } ctx.stroke(); ctx.restore(); }
      slam(ctx, 'ONE PUNCH', t, T.one + 0.3, { y: 540, size: 150, color: '#ff4d6d', until: DURATION + 1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.one + 0.3, { gain: -10 }); },
    review: (sc) => [T.one + 0.6, DURATION - 0.05],
  };
})();
