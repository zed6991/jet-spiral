// "What a Black Hole Would Do to You" (shorts/black-hole): voxel game diorama in space.
// Worlds: small  a stellar black hole: black core, glowing instanced accretion disk, star field; an astronaut falling feet
//                first gets stretched (longer, thinner) and then streams in as a spiral noodle of atoms
//         giant  a supermassive black hole: a vast horizon shell; the astronaut floats past the edge relaxed, while a friend's
//                spaceship far away sees them slow down, turn red and freeze
'use strict';

(() => {
  const SM = v3(0, 0, 0), GI = v3(700, 0, 0);
  const T = {}, O = {};

  function astronaut() {
    const a = voxChar({ size: 0.4, shirt: 0xf4f6fa, pants: 0xe8ebf2, skin: 0xf2c29b, hair: 0x5a3a20,
      hat: (h) => { h.box(-5, -1, -5, 4, 9, 4, (x, y, z) => (z >= 4 && y >= 1 && y <= 6 && Math.abs(x + 0.5) < 4 ? null : 0xf4f6fa)); h.box(-4, 1, 4, 3, 6, 4, 0x4dd7ff, 1.1); } });
    const pk = new Vox(); pk.box(-3, 1, -5, 2, 8, -3, 0xc8ccd8); pk.set(-2, 7, -6, 0xff4d6d, 1.5); pk.set(1, 7, -6, 0x4dff8a, 1.5);
    a.body.add(voxMesh(pk, { size: 0.4, center: [-0.5, 0, 0] }));
    a.mats = []; a.root.traverse((m) => { if (m.isMesh && m.material.isMeshStandardMaterial) a.mats.push(m.material); });
    return a;
  }
  function disk(parent, n, rIn, rOut, size) {
    const ps = vxParticles(parent, n, 0xffffff, 1.3, size);
    const pal = [0xffe0a0, 0xffb050, 0xff7a2f, 0xffffff, 0xff9a3c];
    tintParticles(ps, pal);
    ps.userData.r = Array.from({ length: n }, (_, i) => lerp(rIn, rOut, Math.pow(H1(i, 1), 0.7)));
    return ps;
  }
  function spinDisk(ps, t, tilt, speed = 1) {
    const n = ps.userData.n;
    for (let i = 0; i < n; i++) { const r = ps.userData.r[i], a = H1(i, 2) * TAU + t * speed * 30 / Math.pow(r, 1.5), y = (H1(i, 3) - 0.5) * r * 0.04; const x = Math.cos(a) * r, z = Math.sin(a) * r; ps.userData.put(i, [x, y * Math.cos(tilt) - z * Math.sin(tilt), y * Math.sin(tilt) + z * Math.cos(tilt)], [0, a, 0], 0.7 + H1(i, 4) * 0.8); }
    ps.userData.count(n);
  }
  function stars(parent, n, R) {
    const ps = vxParticles(parent, n, 0xffffff, 1.5, 0.6);
    for (let i = 0; i < n; i++) { const a = H1(i, 1) * TAU, e = (H1(i, 2) - 0.5) * Math.PI, r = R * (0.8 + H1(i, 3) * 0.4); ps.userData.put(i, [Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], [0, 0, 0], 0.4 + H1(i, 4) * 1.4); }
    ps.userData.count(n); tintParticles(ps, [0xffffff, 0xcfe0ff, 0xffe8c0, 0xffffff]);
    return ps;
  }
  function buildSmall() {
    const w = world('small', new THREE.Group());
    O.core = new THREE.Mesh(new THREE.SphereGeometry(6, 32, 24), new THREE.MeshBasicMaterial({ color: 0x000000 })); w.add(O.core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.35, 12, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.5, 2.4, 1.4) })); w.add(ring); O.ring = ring;
    O.disk = disk(w, 900, 9, 34, 0.7);
    O.stars = stars(w, 500, 260);
    O.astro = astronaut(); w.add(O.astro.root);
    O.noodle = vxParticles(w, 400, 0xffffff, 1.6, 0.55); tintParticles(O.noodle, [0xf4f6fa, 0xf4f6fa, 0x4dd7ff, 0xf2c29b, 0xffd23f]);
  }
  function buildGiant() {
    const w = world('giant', new THREE.Group()); w.position.copy(GI);
    O.gcore = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })); w.add(O.gcore);
    O.horizon = new THREE.Mesh(new THREE.SphereGeometry(64, 48, 32), new THREE.MeshBasicMaterial({ color: 0x7f5cff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, wireframe: true })); w.add(O.horizon); VX.noDepth.push(O.horizon);
    const gring = new THREE.Mesh(new THREE.TorusGeometry(64, 1.2, 12, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.0, 1.2) })); gring.rotation.x = Math.PI / 2 - 0.25; w.add(gring);
    O.gdisk = disk(w, 1400, 70, 170, 1.6);
    O.gstars = stars(w, 500, 420);
    O.gastro = astronaut(); w.add(O.gastro.root);
    // friend's spaceship
    const sv = new Vox(); sv.box(-8, -2, -3, 6, 2, 3, 0xd8dde6); sv.sphere(7, 0, 0, 3, 0xd8dde6); sv.box(6, 0, -2, 9, 2, 2, 0x4dd7ff, 1.4); sv.box(-10, -1, -2, -8, 1, 2, 0xff7a2f, 2.4);
    for (const s of [-1, 1]) sv.box(-6, -1, s * 4, 0, 0, s * 8, 0xff4d6d);
    O.ship = voxMesh(sv, { size: 0.8, metal: 0.3, rough: 0.4 }); w.add(O.ship);
    O.friend = voxChar({ size: 0.25, shirt: 0xff7fae, pants: 0x2e3550, hair: 0x1a1a1a }); O.ship.add(O.friend.root); O.friend.root.position.set(7.6, -1, 0); O.friend.root.rotation.y = Math.PI / 2;
  }

  // ------------------------------------------------------------ the fall (small hole)
  const distAt = (t) => lerp(56, 16, rise(t, 0, T.longer + 0.5)) - (t > T.thinner ? (t - T.thinner) * 3 : 0);
  function stretchAt(t) { return 1 + 0.6 * rise(t, T.stretch - 0.1, T.stretch + 0.3) + 1.2 * rise(t, T.longer - 0.1, T.longer + 0.4) + 1.6 * rise(t, T.thinner - 0.1, T.thinner + 0.4); }
  function animSmall(t, o = {}) {
    O.ring.rotation.x = Math.PI / 2 - 0.12; spinDisk(O.disk, t, 0.12, 1.4);
    const A = O.astro, noodle = rise(t, T.noodle - 0.2, T.noodle + 0.4);
    const d = Math.max(8, distAt(t)), s = stretchAt(t);
    A.root.visible = noodle < 0.6 && o.astro !== false;
    A.root.position.set(0, d, 0); A.root.rotation.set(Math.sin(t * 0.7) * 0.05, 0.6 + t * 0.15, 0);
    A.root.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    const flail = Math.sin(t * 7) * 0.4;
    A.pose({ armL: [-0.4 + flail, 0, -1.2], armR: [-0.4 - flail, 0, 1.2], legL: [0.2, 0, -0.1], legR: [-0.2, 0, 0.1], open: s > 1.4 });
    // the noodle of atoms: a spiral stream from where the astronaut was into the hole
    if (noodle > 0) {
      const n = 400;
      for (let i = 0; i < n; i++) { const k = i / n, ph = k * 14 + t * 2.4, r = lerp(0.6, 9, k * k); O.noodle.userData.put(i, [Math.cos(ph) * r, lerp(d + 8, 1, k), Math.sin(ph) * r], [0, 0, 0], 0.9 * (1 - k * 0.5)); }
      O.noodle.userData.count(Math.round(n * noodle));
    } else O.noodle.userData.count(0);
  }
  function animGiant(t, o = {}) {
    spinDisk(O.gdisk, t, 0.25, 4);
    const A = O.gastro;
    // float in toward the horizon; seen by the friend, the approach slows to a stop just outside it
    const k = o.k ?? 0, frozen = o.frozen ?? false;
    const r = frozen ? lerp(110, 68, 1 - Math.exp(-k * 3)) : lerp(110, 63, k);
    A.root.position.set(r * Math.cos(0.5), r * Math.sin(0.5) * 0.4, r * Math.sin(0.5));
    A.root.rotation.set(0, -0.5 + Math.PI, 0.4);
    const calm = Math.sin(t * 1.2) * 0.15 * (frozen ? 1 - clamp(k) : 1);
    A.pose({ armL: [-0.5 + calm, 0, -0.6], armR: [-2.6, 0, 0.3], legL: [0.3, 0, 0], legR: [-0.2, 0, 0], open: false });
    const red = o.red ?? 0;
    for (const m of A.mats) m.color.setRGB(1, lerp(1, 0.25, red), lerp(1, 0.2, red));
    O.ship.position.set(150, 30, 170); O.ship.rotation.set(0, -2.4, 0.1);
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      fall: q('Fall into'), stretched: q('stretched'), spaghetti: q('spaghetti.'), feet: q('Feet first'), gravity: q('Gravity gets'), closer: q('closer'),
      feet2: q('your feet'), harder: q('harder'), head: q('your head'), stretch: q('You stretch'), longer: q('Longer'), thinner: q('Thinner'), noodle: q('noodle'),
      scientists: q('Scientists really'), spag: q('spaghettification'), twist: q("here's the twist"), giant: q('giant black'), gentle: q('gentle'), float: q('float'),
      edge: q('the edge,'), nothing: q('feel nothing'), meanwhile: q('Meanwhile'), friend: q('your friend'), slow: q('slow down'), red: q('turn red'), freeze: q('freeze'),
      forever: q('Forever'), like: q('Like spaghetti'), fork: q('fork'),
    });
    buildSmall(); buildGiant();
  };

  // ------------------------------------------------------------ scenes
  const spaceBase = { bg: ['#05030f', '#120a2a'], bgGlow: 0.15, hemi: [0xbfc8ff, 0x1a1030, 0.7], sun: { dir: v3(-0.5, 0.6, 0.9), color: 0xffe8d0, i: 1.6 }, shadowR: 40, exposure: 0.9, bloom: 0.6, bloomThr: 1.0 };
  const hookCam = (t) => camAt(SM, [50 - t * 0.5, 44, 104], [0, 32, 0]);
  const astroCam = (t, d = [10, 5, 18], l = [-10, 0, 0]) => { const p = v3(0, distAt(t), 0); return { pos: p.clone().add(v3(...d)), look: p.clone().add(v3(...l)), fov: 38 }; };
  const smallRays = (k = 0.45) => ({ at: v3(0, 0, 0), k, col: 0xffd8a0, decay: 0.97, dens: 0.9 });

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animSmall(t);
      const cam = camLerp(hookCam(t), astroCam(t, [16, 2, 44], [0, 4, 0]), rise(t, T.stretched - 0.3, T.feet + 0.3));
      return { ...spaceBase, world: 'small', cam, focus: v3(0, distAt(t), 0), aperture: 10, rays: smallRays() };
    },
    ui(ctx, sc, t) { slam(ctx, 'SPAGHETTI', t, T.spaghetti, { y: 540, size: 160, color: '#ffd23f', until: T.feet - 0.05 }); badge(ctx, 'FEET FIRST', t, T.feet, { y: 540, bg: '#ff7a2f', edge: '#a8420d', until: sc.T.end + 0.1, size: 110 }); },
    sfx(sc, S) { S('space', 0, { gain: -12 }); S('rumble', T.stretched - 0.2, { gain: -10 }); S('stretchS', T.stretched, { gain: -8 }); S('stamp', T.spaghetti, { gain: -10 }); S('pin', T.feet); },
    review: (sc) => [0.5, T.spaghetti + 0.2, T.feet + 0.3],
  };

  VXKIT.scenes.pull = {
    frame(sc, t) {
      animSmall(t);
      const cam = camLerp(astroCam(t, [16, 2, 46], [0, 4, 0]), astroCam(t, [12, 0, 40], [0, 4, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...spaceBase, world: 'small', cam, focus: v3(0, distAt(t), 0), aperture: 10, rays: smallRays(0.35) };
    },
    ui(ctx, sc, t) {
      const A = O.astro, feet = A.root.localToWorld(v3(0, 0.5, 0)), head = A.root.localToWorld(v3(0, 7, 0));
      const arrow = (p, len, col, k) => { if (k <= 0.01) return; const a = project(p), b = project(v3(0, 0, 0)); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang); ctx.scale(k, k); ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(len, -22); ctx.lineTo(len, -44); ctx.lineTo(len + 60, 0); ctx.lineTo(len, 44); ctx.lineTo(len, 22); ctx.lineTo(0, 22); ctx.closePath(); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(len + 6, -12); ctx.lineTo(len + 6, -28); ctx.lineTo(len + 44, 0); ctx.lineTo(len + 6, 28); ctx.lineTo(len + 6, 12); ctx.lineTo(8, 12); ctx.closePath(); ctx.fill(); ctx.restore(); };
      arrow(feet, 260, '#ff4d6d', rise(t, T.feet2 - 0.1, T.feet2 + 0.2));
      arrow(head, 60, '#7ff0ff', rise(t, T.head - 0.1, T.head + 0.2));
      badge(ctx, 'STRONGER CLOSER IN', t, T.gravity, { y: 540, bg: '#8a7dff', edge: '#4b3fb5', until: T.feet2 - 0.1, size: 84 });
      badge(ctx, 'FEET: PULLED HARDER', t, T.harder - 0.1, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 80 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.gravity); S('pull', T.feet2, { gain: -8 }); S('pin', T.head); },
    review: (sc) => [T.gravity + 0.3, T.harder + 0.2, T.head + 0.3],
  };

  VXKIT.scenes.stretch = {
    frame(sc, t) {
      animSmall(t);
      let cam = camPath(t, [[0, astroCam(t, [16, 4, 46], [0, 3, 0])], [T.longer - 0.2, astroCam(t, [22, 6, 64], [0, 9, 0])], [T.noodle - 0.4, camAt(SM, [30, 50, 70], [0, 0, 0])]]);
      return { ...spaceBase, world: 'small', cam, focus: v3(0, distAt(t) - 4, 0), aperture: 8, rays: smallRays(0.5), shake: rise(t, T.longer, T.noodle) * 0.3 };
    },
    ui(ctx, sc, t) {
      const y = 540, o = (s, a, b, extra) => slam(ctx, s, t, a, { y, size: 150, until: b, ...extra });
      o('LONGER', T.longer - 0.05, T.thinner - 0.05, { color: '#ffd23f' }); o('THINNER', T.thinner - 0.05, T.noodle - 0.1, { color: '#ff7a2f' });
      badge(ctx, 'NOODLE OF ATOMS', t, T.noodle, { y, bg: '#ffd23f', edge: '#c8901a', until: sc.T.end + 0.1, size: 96 });
    },
    sfx(sc, S) { S('stretchS', T.stretch, { gain: -8 }); S('stretchS', T.longer, { gain: -8 }); S('stretchS', T.thinner, { gain: -6 }); S('swirl', T.noodle - 0.1, { gain: -8 }); },
    review: (sc) => [T.stretch + 0.3, T.longer + 0.3, T.thinner + 0.3, T.noodle + 0.5],
  };

  VXKIT.scenes.word = {
    frame(sc, t) {
      animSmall(t, { astro: false });
      const cam = camAt(SM, [Math.sin(t * 0.3) * 40, 30, 60 + Math.cos(t * 0.3) * 10], [0, 0, 0]);
      return { ...spaceBase, world: 'small', cam, focus: v3(0, 0, 0), aperture: 6, rays: smallRays(0.6) };
    },
    ui(ctx, sc, t) {
      const k = pop(t, T.spag - 0.05, 0.3); if (k <= 0) return;
      const word = 'SPAGHETTIFICATION', sz = 76;
      ctx.save(); ctx.translate(W / 2, 560); ctx.scale(k, k);
      const wd = textWidth(ctx, word, sz), x0 = -wd / 2;
      let x = x0; for (let i = 0; i < word.length; i++) { const ch = word[i], cw = textWidth(ctx, ch, sz); const wob = Math.sin(t * 6 + i * 0.7) * 10; gameText(ctx, ch, x + cw / 2, wob, sz, i % 2 ? '#ffd23f' : '#ffb050', { depth: 5 }); x += cw; }
      ctx.restore();
      badge(ctx, 'REAL SCIENCE WORD', t, T.spag + 0.4, { y: 720, bg: '#8a7dff', edge: '#4b3fb5', until: sc.T.end + 0.1, size: 64 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.spag, { gain: -8 }); S('boing', T.spag + 0.2, { gain: -12 }); },
    review: (sc) => [T.spag + 0.5],
  };

  const giantBase = { ...spaceBase, world: 'giant', shadowAt: GI, exposure: 0.85, bloom: 0.85 };
  VXKIT.scenes.giant = {
    frame(sc, t) {
      const k = rise(t, T.giant, sc.T.end + 0.3);
      animGiant(t, { k });
      const A = O.gastro.root.position.clone().add(GI);
      let cam = camLerp(camAt(GI, [260, 120, 340], [0, 0, 0]), { pos: A.clone().add(v3(26, 10, 36)), look: A.clone(), fov: 38 }, rise(t, T.float - 0.3, T.float + 0.4));
      return { ...giantBase, cam, focus: t > T.float ? A : GI, aperture: 8, rays: { at: GI.clone(), k: 0.4, col: 0xffd8a0 } };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'THE TWIST', t, T.twist - 0.05, { y: 540, size: 150, until: T.giant });
      badge(ctx, 'GIANT BLACK HOLE', t, T.giant, { y: 540, bg: '#8a7dff', edge: '#4b3fb5', until: T.float - 0.1, size: 90 });
      badge(ctx, 'GENTLE STRETCH', t, T.gentle - 0.1, { y: 1560, bg: '#4dff8a', edge: '#1f9a4a', until: T.float, size: 90 });
      badge(ctx, 'FEEL NOTHING', t, T.nothing - 0.1, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('riser', sc.T.at - 0.3, { gain: -14, dur: 0.6 }); S('stamp', T.twist, { gain: -10 }); S('deep', T.giant, { gain: -8 }); S('pin', T.gentle); S('float', T.float, { gain: -10 }); S('pin', T.nothing); },
    review: (sc) => [T.twist + 0.2, T.giant + 0.5, T.float + 0.5, T.nothing + 0.3],
  };

  VXKIT.scenes.friend = {
    frame(sc, t) {
      const k = rise(t, sc.T.at, T.forever + 0.5);
      animGiant(t, { k, frozen: true, red: rise(t, T.red - 0.1, T.red + 0.5) });
      const shipP = O.ship.position.clone().add(GI);
      let cam = camLerp({ pos: shipP.clone().add(v3(30, 14, 40)), look: GI.clone().add(v3(40, 20, 50)), fov: 38 }, { pos: shipP.clone().add(v3(4, 4, -8)), look: O.gastro.root.position.clone().add(GI), fov: 30 }, rise(t, T.friend + 0.3, T.slow));
      const frozen = t > T.freeze;
      return { ...giantBase, cam, focus: O.gastro.root.position.clone().add(GI), aperture: 6, tint: lerpCol(0xffffff, 0xffc0b0, rise(t, T.red, T.freeze)), sat: frozen ? 0.8 : 1.1, rays: { at: GI.clone(), k: 0.35, col: 0xffd8a0 } };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, O.ship.position.clone().add(GI).add(v3(6, 3, 0)), 'YOUR FRIEND', t, T.friend, { side: -1, dx: 60, dy: -150, color: '#ff7fae', until: T.slow });
      badge(ctx, 'SLOWS DOWN...', t, T.slow, { y: 540, bg: '#8a7dff', edge: '#4b3fb5', until: T.red - 0.05, size: 96 });
      badge(ctx, 'TURNS RED', t, T.red, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: T.freeze - 0.05, size: 110 });
      badge(ctx, 'FROZEN', t, T.freeze, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.forever - 0.05, size: 120 });
      slam(ctx, 'FOREVER.', t, T.forever, { y: 540, size: 160, color: '#ffffff', until: sc.T.end + 0.1 });
      // a clock that ticks slower and stops
      const k = pop(t, T.slow - 0.2, 0.3); if (k > 0) { const ang = T.slow + (t - T.slow) * lerp(4, 0, rise(t, T.slow, T.freeze)); ctx.save(); ctx.translate(W / 2, 1520); ctx.scale(k, k); ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.arc(0, 6, 92, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 84, 0, TAU); ctx.fill(); ctx.strokeStyle = UI.ink; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ang * 3) * 64, -Math.cos(ang * 3) * 64); ctx.stroke(); ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ang * 0.3) * 40, -Math.cos(ang * 0.3) * 40); ctx.stroke(); ctx.restore(); }
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('pin', T.friend); S('slowmo', T.slow - 0.1, { gain: -8 }); S('pin', T.red); S('freezeS', T.freeze, { gain: -6 }); S('stamp', T.forever, { gain: -10 }); },
    review: (sc) => [T.friend + 0.3, T.slow + 0.3, T.red + 0.3, T.forever + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animSmall(t, { astro: false });
      // the noodle spiralling around the hole like spaghetti twirled on a fork
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const cam = camLerp(camAt(SM, [10, 60, 40], [0, 0, 0]), hookCam(0), ease.inOutSine(k));
      return { ...spaceBase, world: 'small', cam, focus: v3(0, 0, 0).lerp(v3(0, 28, 0), k), aperture: 8, rays: smallRays(0.5) };
    },
    ui(ctx, sc, t) { slam(ctx, 'ON A FORK', t, T.fork - 0.05, { y: 540, size: 150, color: '#ffd23f', until: DURATION + 1 }); },
    sfx(sc, S) { S('swirl', sc.T.at, { gain: -8 }); S('stamp', T.fork, { gain: -10 }); },
    review: (sc) => [T.fork + 0.2, DURATION - 0.05],
  };
})();
