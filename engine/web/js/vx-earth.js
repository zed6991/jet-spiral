// "If You Jumped Through the Earth" (shorts/earth-tunnel): voxel game diorama.
// Worlds: surf    a grassy island with a big tunnel hole, where the jumper dives in
//         planet  a voxel Earth with a quarter cut away (crust, mantle, glowing outer and inner core); a straight shaft runs
//                 down the exposed corner, and a shallow chord tunnel (London to Paris) runs along the cut face
//         beach   the other side: a sandy island the jumper pops out of
// The fall follows simple harmonic motion: position R cos(theta), speed v_max sin(theta), elapsed minutes 42 theta / pi.
'use strict';

(() => {
  const SF = v3(0, 0, 0), PL = v3(400, 0, 0), BC = v3(800, 0, 0);
  const R = 30;
  const T = {}, O = {};

  // ------------------------------------------------------------ fall phase
  const KEYS = [];
  function theta(t) {
    if (t <= KEYS[0][0]) return 0;
    for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) return lerp(KEYS[i - 1][1], KEYS[i][1], (t - KEYS[i - 1][0]) / (KEYS[i][0] - KEYS[i - 1][0]));
    return KEYS[KEYS.length - 1][1];
  }
  const speedAt = (t) => 7.9 * Math.sin(theta(t));
  const minutesAt = (t) => 42 * theta(t) / Math.PI;
  const fmt = (m) => `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;

  // ------------------------------------------------------------ worlds
  function hole(v, top, r = 5) {     // a stone-rimmed round hole down into the island
    for (let x = -r - 2; x <= r + 2; x++) for (let z = -r - 2; z <= r + 2; z++) {
      const d = Math.hypot(x, z);
      if (d <= r) for (let y = top - 30; y <= top + 2; y++) v.del(x, y, z);
      else if (d <= r + 1.6) { v.set(x, top, z, hash(x * 3 + z) < 0.5 ? 0x8b8f99 : 0x6f7684); v.set(x, top + 1, z, 0x9aa1ad); }
    }
    for (let y = top - 22; y < top; y += 4) for (let a = 0; a < 24; a++) { const ang = (a / 24) * TAU; v.set(Math.round(Math.cos(ang) * (r + 0.6)), y, Math.round(Math.sin(ang) * (r + 0.6)), 0x4dd7ff, 1.6); }
  }
  function buildSurf() {
    const w = world('surf', new THREE.Group());
    const I = voxIsland({ R: 24, depth: 24, bumps: 0.6, seed: 2 });
    const v = I.v, top = 1;
    hole(v, top);
    for (const [x, z] of [[-14, -8], [12, -12], [-10, 12], [15, 8], [2, -18]]) voxTree(v, x, I.topAt(x, z), z, 10 + (x % 3));
    // warning sign
    v.box(9, top, 3, 9, top + 7, 3, 0x6b4529); v.box(6, top + 7, 3, 16, top + 13, 3, 0xffd23f);
    w.add(voxMesh(v));
    const sign = new Vox(); voxText(sign, '42', 3, 6, 0, 0x1b1640); voxText(sign, 'MIN', 0, -2, 0, 0xff4d6d);
    const sg = voxMesh(sign, { size: 0.4 }); sg.position.set(7, top + 11.6, 3.6); w.add(sg);
    O.jumper = voxChar({ size: 0.22, shirt: 0xff5d8f, pants: 0x2e3550, hair: 0x2a1a10 });
    O.jumper.root.add(O.goggles = voxMesh((() => { const g = new Vox(); g.box(-4, 3, 4, 3, 4, 4, 0x4dd7ff, 1.2); return g; })(), { size: 0.22, center: [-0.5, 0, -0.5] }));
    O.goggles.position.y = 9 * 0.22 + 8 * 0.22; w.add(O.jumper.root);
    O.dust = vxParticles(w, 40, 0xd9c7a0, 0, 0.5);
  }
  function buildPlanet() {
    const w = world('planet', new THREE.Group()); w.position.copy(PL);
    const v = new Vox(), cut = (x, y, z) => x > 0 && z > 0;
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, y, z); if (d > R + 0.3 || cut(x, y, z)) continue;
      if (Math.hypot(x, z) < 2.2 && Math.abs(y) < R + 1) continue;   // the straight shaft
      // only voxels near the surface or near a cut face matter (the inside is hidden): skip the rest to keep it light
      const nearCut = (x >= -1 && z > 0) || (z >= -1 && x > 0) || Math.hypot(x, z) < 3.5;
      if (d < R - 1.6 && !nearCut) continue;
      const n = hash(x * 3.1 + y * 5.3 + z * 7.7);
      let c, g = 0;
      if (d > R - 2.5) {   // crust: oceans and continents
        const land = Math.sin(x * 0.21 + 1) * Math.cos(z * 0.17) + Math.sin(y * 0.19 + x * 0.07) > 0.35;
        c = land ? (Math.abs(y) > R * 0.8 ? 0xf3f7ff : n < 0.5 ? 0x5fae4a : 0x4f9a3e) : (n < 0.5 ? 0x2f78d0 : 0x2a6cc0);
        if (d < R - 1.2) c = n < 0.5 ? 0x7a5236 : 0x5f3f2b;
      } else if (d > 17) { c = n < 0.4 ? 0xd2452b : n < 0.75 ? 0xe2602e : 0xb8341f; g = 0; }
      else if (d > 9) { c = n < 0.5 ? 0xffa030 : 0xff8a1e; g = 1.5; }
      else { c = n < 0.5 ? 0xfff2b0 : 0xffe080; g = 2.4; }
      v.set(x, y, z, c, g);
    }
    // chord tunnel along the cut face (z = 0 plane, x > 0): London -> Paris
    const a0 = 0.32, a1 = 0.95;
    O.chordA = v3(Math.sin(a0) * R, Math.cos(a0) * R, 0.5); O.chordB = v3(Math.sin(a1) * R, Math.cos(a1) * R, 0.5);
    for (let i = 0; i <= 80; i++) { const p = O.chordA.clone().lerp(O.chordB, i / 80); for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) v.del(Math.round(p.x), Math.round(p.y) + dy, dz); }
    for (let i = 0; i <= 80; i += 6) { const p = O.chordA.clone().lerp(O.chordB, i / 80); v.set(Math.round(p.x), Math.round(p.y) - 2, -1, 0x7ff6ff, 1.8); }
    // shaft lining rings
    for (let y = -R + 2; y < R - 1; y += 4) for (let a = 0; a < 16; a++) { const ang = (a / 16) * TAU, x = Math.round(Math.cos(ang) * 2.4), z = Math.round(Math.sin(ang) * 2.4); if (!cut(x, y, z)) v.set(x, y, z, 0x7ff6ff, 1.6); }
    O.planet = voxMesh(v, { jitter: 0.06 }); w.add(O.planet);
    O.coreLight = new THREE.PointLight(0xff9a3c, 3, 90, 1.6); O.coreLight.position.set(8, 0, 8); w.add(O.coreLight);
    O.faller = voxChar({ size: 0.22, shirt: 0xff5d8f, pants: 0x2e3550, hair: 0x2a1a10 }); w.add(O.faller.root);
    O.chorder = voxChar({ size: 0.22, shirt: 0x4dd7ff, pants: 0x2e3550, hair: 0xe0c060 }); w.add(O.chorder.root);
    O.trail = vxParticles(w, 60, 0xff8ac0, 2, 0.35);
    O.bullet = (() => { const b = new Vox(); b.box(0, 0, 0, 0, 3, 0, 0xd8a840); b.box(0, 4, 0, 0, 4, 0, 0xc07830); const m = voxMesh(b, { size: 0.35, metal: 0.6, rough: 0.3 }); w.add(m); return m; })();
    O.guide = vxParticles(w, 160, 0xffe14d, 2.2, 0.8); O.guide.userData.count(0);
    O.stars = vxParticles(w, 200, 0xffffff, 1.4, 0.4);
    for (let i = 0; i < 200; i++) { const a = H1(i, 1) * TAU, e = (H1(i, 2) - 0.5) * 2.6, r = 160 + H1(i, 3) * 60; O.stars.userData.put(i, [Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r - 60], [0, 0, 0], 0.5 + H1(i, 4)); }
    O.stars.userData.count(200);
  }
  function buildBeach() {
    const w = world('beach', new THREE.Group()); w.position.copy(BC);
    const I = voxIsland({ R: 24, depth: 22, bumps: 0.3, top: [0xf2d68a, 0xe8c873], mid: [0xd9b56a, 0xc9a35a], seed: 7 });
    const v = I.v; hole(v, 1);
    for (const [x, z] of [[-13, -9], [13, -11], [-12, 10]]) { const y0 = I.topAt(x, z); for (let k = 0; k < 11; k++) v.set(x + Math.round(Math.sin(k * 0.25) * 2), y0 + k, z, 0x8a6a48); for (let a = 0; a < 6; a++) { const ang = a / 6 * TAU; for (let r = 1; r < 6; r++) v.set(x + 2 + Math.round(Math.cos(ang) * r), y0 + 11 - Math.round(r * r * 0.1), z + Math.round(Math.sin(ang) * r), r % 2 ? 0x3fae4a : 0x2e8a3a); } }
    // sea around it
    for (let x = -40; x <= 40; x++) for (let z = -40; z <= 40; z++) if (Math.hypot(x, z) > 23) v.set(x, -2, z, (x + z) % 3 ? 0x3aa0e0 : 0x4ab8f0);
    w.add(voxMesh(v));
    O.popper = voxChar({ size: 0.22, shirt: 0xff5d8f, pants: 0x2e3550, hair: 0x2a1a10 }); w.add(O.popper.root);
    O.sand = vxParticles(w, 50, 0xf2d68a, 0, 0.5);
  }

  // ------------------------------------------------------------ build
  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      jumped: q('jumped'), hole: q('hole'), through: q('through the Earth'), fall: q("you'd fall"), minutes: q('minutes'),
      ignore: q('Ignore'), lava: q('lava'), gravity: q('Gravity pulls'), center: q('center'), speed: q('speed up'), faster: q('Faster'), bullet: q('bullet'),
      rocket: q('You rocket'), middle: q('middle'), eight: q('eight'), flips: q('flips'), now: q('Now it'), slowing: q('slowing'), until: q('until you'), pop: q('pop out'),
      stop: q('and stop'), edge: q('the edge'), grab: q('Grab on'), fallBack: q('fall all'), back: q('back.'), weird: q('weird part'), any: q('Any straight'),
      london: q('London'), paris: q('Paris'), takes: q('takes the same'), minutes2: q('minutes#2'),
    });
    KEYS.push([T.jumped + 0.5, 0], [T.gravity, 0.22], [T.middle + 0.15, Math.PI / 2], [T.stop + 0.1, Math.PI]);
    buildSurf(); buildPlanet(); buildBeach();
  };

  // ------------------------------------------------------------ HUD: TIME and SPEED chips + gravity arrow
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    chip(ctx, 'FALL TIME', fmt(h.min ?? minutesAt(t)), 50, 170, { w: 300, h: 120, size: 58 });
    const sp = h.speed ?? speedAt(t);
    chip(ctx, 'SPEED', `${sp.toFixed(1)} KM/S`, W - 470, 170, { w: 420, h: 120, size: 50, color: sp > 6 ? '#ff7a2f' : '#7ff0ff' });
    ctx.restore();
  };
  function gravArrow(ctx, from, to, k, col = '#ffd23f') {   // a chunky arrow from a 3D point toward another
    if (k <= 0.01) return;
    const a = project(from), b = project(to); if (a[2] > 1) return;
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(ang); ctx.scale(k, k); ctx.translate(90, 0);
    ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.moveTo(-60, -24); ctx.lineTo(20, -24); ctx.lineTo(20, -46); ctx.lineTo(70, 0); ctx.lineTo(20, 46); ctx.lineTo(20, 24); ctx.lineTo(-60, 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-52, -14); ctx.lineTo(28, -14); ctx.lineTo(28, -30); ctx.lineTo(58, 0); ctx.lineTo(28, 30); ctx.lineTo(28, 14); ctx.lineTo(-52, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------ per-frame placement
  function fallerAt(t) { const th = theta(t); return v3(0, R * Math.cos(th) + 1, 0); }
  function poseFaller(ch, t, sp) {
    const flap = Math.sin(t * 18) * 0.5;
    ch.pose({ armL: [-2.6 + flap * 0.3, 0, -0.6 - flap], armR: [-2.6 - flap * 0.3, 0, 0.6 + flap], legL: [0.4, 0, -0.2], legR: [-0.3, 0, 0.2], open: sp > 3, hips: [Math.PI, t * 2, 0] });
  }
  function animPlanet(t, o = {}) {
    const p = fallerAt(t), sp = speedAt(t);
    O.faller.root.position.copy(p).add(v3(0, 1.8, 0)); poseFaller(O.faller, t, sp);
    O.faller.root.visible = o.faller !== false;
    for (let i = 0; i < 60; i++) { const k = i / 60; O.trail.userData.put(i, [Math.sin(i * 2.3) * 0.4, p.y + 2 + k * sp * 2.2 * (theta(t) < Math.PI / 2 ? 1 : -1), Math.cos(i * 1.7) * 0.4], [0, 0, 0], (1 - k) * 0.9); }
    O.trail.userData.count(sp > 0.5 && o.faller !== false ? 60 : 0);
    if (o.chord == null) O.guide.userData.count(0);
    const lavaK = o.lava ?? 1;
    O.planet.userData.glow.material.color.setScalar(lerp(0.15, 1, lavaK)); O.coreLight.intensity = 3 * lavaK;
    // chord runner
    if (o.chord != null) {
      const th = o.chord, cp = O.chordA.clone().lerp(O.chordB, (1 - Math.cos(th)) / 2);
      O.chorder.root.visible = true; O.chorder.root.position.copy(cp).add(v3(0, -0.6, 0)); O.chorder.root.rotation.set(0, Math.PI / 2, -0.55);
      O.chorder.walk(t * 14, 1, { hips: [0, 0, 0] });
    } else O.chorder.root.visible = false;
  }

  // ------------------------------------------------------------ scenes
  const SKY = { day: ['#4f8fff', '#cfe6ff'], space: ['#05060f', '#1a1440'], beach: ['#3fa0ff', '#ffe8b8'] };
  const surfBase = { world: 'surf', bg: SKY.day, hemi: [0xdfe8ff, 0x50597a, 0.95], sun: { dir: v3(0.5, 1, 0.6), color: 0xfff0dc, i: 2.0 }, shadowAt: SF, shadowR: 40, exposure: 0.85, bloom: 0.55 };
  const planetBase = { world: 'planet', bg: SKY.space, bgGlow: 0.2, hemi: [0x9aa8ff, 0x2a1f55, 0.6], sun: { dir: v3(-0.5, 0.6, 0.9), color: 0xfff4e0, i: 2.2 }, shadowAt: PL, shadowR: 45, exposure: 0.95, bloom: 0.8 };
  const hookCam = (t) => camAt(SF, [26 + t * 0.6, 22, 58], [0, 2, 0]);
  const planetWide = camAt(PL, [120, 50, 150], [0, 0, 0]);
  const follow = (t, d = [14, 3, 26]) => { const p = PL.clone().add(fallerAt(t)); return { pos: p.clone().add(v3(...d)), look: p.clone(), fov: 40 }; };

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const J = O.jumper, tj = T.jumped + 0.05, lt = t - tj;
      if (lt < 0) { J.root.position.set(-9, 1.2, 4); J.root.rotation.y = 1.3; J.walk(t * 9, 0.8); }
      else { const k = clamp(lt / 0.6); J.root.position.set(lerp(-9, 0, k), 1.2 + Math.sin(k * Math.PI) * 6 - Math.max(0, lt - 0.6) * Math.max(0, lt - 0.6) * 40, lerp(4, 0, k)); J.root.rotation.set(k * 3, 1.3, 0); J.pose({ armL: [-2.8, 0, -0.3], armR: [-2.8, 0, 0.3], open: true }); }
      burst(O.dust, t, tj, v3(-8, 1.5, 4), { speed: 8, grav: 10, life: 0.8, up: 0.5 });
      const cam = camLerp(hookCam(t), camAt(SF, [8, 34, 20], [0, -6, 0]), rise(t, T.hole, sc.T.end));
      return { ...surfBase, cam, focus: v3(0, 1, 0), aperture: 12 };
    },
    ui(ctx, sc, t) { pin3d(ctx, v3(0, 1, 0), 'THROUGH THE EARTH', t, T.through - 0.1, { side: 1, dx: 40, dy: -230, color: '#7ff0ff', until: sc.T.end + 0.2 }); },
    sfx(sc, S) { S('wind', 0, { gain: -18 }); S('boing', T.jumped + 0.05, { gain: -10 }); S('whooshDown', T.hole + 0.1); S('pin', T.through - 0.1); },
    review: (sc) => [0.3, T.jumped + 0.4, T.through + 0.3],
  };

  VXKIT.scenes.cut = {
    frame(sc, t) {
      animPlanet(t);
      const cam = camLerp(camAt(PL, [40, 60, 70], [0, 20, 0]), planetWide, rise(t, sc.T.at, T.minutes + 0.3));
      return { ...planetBase, cam: drift(cam, t, 1.5), focus: PL, aperture: 8, hud: { show: rise(t, T.minutes - 0.2, T.minutes + 0.1), min: lerp(0, 42, rise(t, T.minutes - 0.1, T.minutes + 0.4)), speed: 0 } };
    },
    ui(ctx, sc, t) { slam(ctx, '42 MINUTES', t, T.minutes - 0.08, { y: 560, size: 140, until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('rumble', sc.T.at, { gain: -12 }); S('stamp', T.minutes - 0.05, { gain: -10 }); },
    review: (sc) => [sc.T.at + 0.3, T.minutes + 0.4],
  };

  VXKIT.scenes.lava = {
    frame(sc, t) {
      const off = rise(t, T.lava + 0.2, T.lava + 0.5);
      animPlanet(t, { lava: 1 - off * 0.85 });
      const cam = camLerp(camAt(PL, [60, 20, 70], [0, 0, 0]), camAt(PL, [70, 30, 96], [0, 4, 0]), rise(t, sc.T.at, sc.T.end));
      return { ...planetBase, cam, focus: PL, aperture: 8, tint: lerpCol(0xffffff, 0xd8e4ff, off), hud: { show: 1 } };
    },
    ui(ctx, sc, t) {
      const off = t > T.lava + 0.3;
      badge(ctx, off ? 'LAVA: OFF' : 'LAVA: ON', t, T.lava - 0.1, { y: 1560, bg: off ? '#3a3f55' : '#ff7a2f', edge: off ? '#16182a' : '#a8420d', until: sc.T.end + 0.1, size: 96 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('lavaS', sc.T.at + 0.1, { gain: -12 }); S('switch', T.lava + 0.3, { gain: -8 }); },
    review: (sc) => [T.lava + 0.1, T.lava + 0.6],
  };

  VXKIT.scenes.fall = {
    frame(sc, t) {
      animPlanet(t, { lava: 0.9 });
      const p = PL.clone().add(fallerAt(t));
      // a bullet the jumper overtakes
      const bk = t - T.faster;
      O.bullet.visible = bk > -0.2 && bk < 1.0;
      O.bullet.position.copy(fallerAt(t)).add(v3(1.4, -3 + bk * 6, 0.5)); O.bullet.rotation.set(Math.PI, 0, 0);
      let cam = camLerp(follow(t, [16, 6, 30]), follow(t, [10, 1, 20]), rise(t, sc.T.at, T.faster));
      cam = camLerp(cam, camAt(PL, [50, 0, 60], [0, 0, 0]), rise(t, T.rocket - 0.2, T.middle + 0.2));
      const fast = rise(t, T.speed, T.faster);
      return { ...planetBase, cam: { ...cam, roll: Math.sin(t * 2) * 0.05 * fast }, focus: p, aperture: 10, shake: fast * 0.25 + (t > T.middle && t < T.middle + 0.5 ? 0.8 : 0), flash: t > T.middle + 0.1 && t < T.middle + 0.16 ? 0.4 : 0, flashCol: 0xffe0a0, hud: { show: 1 } };
    },
    ui(ctx, sc, t) {
      const p = PL.clone().add(fallerAt(t));
      gravArrow(ctx, p, PL, rise(t, T.gravity, T.gravity + 0.3) * fall(t, T.rocket, T.rocket + 0.3));
      speedLines(ctx, t, rise(t, T.speed, T.faster) * 0.8, { alpha: 0.5 });
      badge(ctx, 'FASTER THAN A BULLET', t, T.faster, { y: 1560, bg: '#ff7a2f', edge: '#a8420d', until: T.rocket, size: 76 });
      slam(ctx, '8 KM/S', t, T.eight - 0.05, { y: 560, size: 170, color: '#ff7a2f', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('windLoop', T.speed - 0.3, { gain: -10 }); S('bulletS', T.faster, { gain: -10 }); S('riser', T.rocket - 0.6, { gain: -12, dur: 0.8 }); S('boom', T.middle + 0.1, { gain: -8 }); S('stamp', T.eight, { gain: -12 }); },
    review: (sc) => [T.gravity + 0.4, T.faster + 0.3, T.middle + 0.15, T.eight + 0.4],
  };

  VXKIT.scenes.flip = {
    frame(sc, t) {
      animPlanet(t, { lava: 0.9 }); O.bullet.visible = false;
      const cam = camLerp(follow(t, [18, -4, 30]), follow(t, [14, -2, 24]), rise(t, sc.T.at, sc.T.end));
      return { ...planetBase, cam, focus: PL.clone().add(fallerAt(t)), aperture: 10, hud: { show: 1 } };
    },
    ui(ctx, sc, t) {
      const p = PL.clone().add(fallerAt(t));
      gravArrow(ctx, p, PL, rise(t, T.flips - 0.1, T.flips + 0.2), '#ff4d6d');
      badge(ctx, 'GRAVITY FLIPS', t, T.flips - 0.1, { y: 1560, bg: '#ff4d6d', edge: '#a3173a', until: T.slowing, size: 90 });
      badge(ctx, 'SLOWING DOWN...', t, T.slowing, { y: 1560, bg: '#8a7dff', edge: '#4b3fb5', until: sc.T.end + 0.1, size: 84 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('flipS', T.flips, { gain: -8 }); S('whooshDown', T.slowing); },
    review: (sc) => [T.flips + 0.3, T.slowing + 0.4],
  };

  VXKIT.scenes.pop = {
    frame(sc, t) {
      const P = O.popper, ts = T.stop + 0.1;
      let y;
      if (t < ts) y = lerp(-14, 3.5, 1 - Math.pow(1 - clamp(inv(sc.T.at, ts, t)), 2));
      else if (t < T.fallBack) y = 3.5 + Math.sin((t - ts) * 2) * 0.15;
      else { const lt = t - T.fallBack; y = 3.5 - lt * lt * 30; }
      P.root.position.set(0, y, 0); P.root.rotation.set(0, 0.4, 0);
      if (t < ts) P.pose({ armL: [-2.9, 0, -0.2], armR: [-2.9, 0, 0.2], open: true });
      else if (t < T.grab) P.pose({ armL: [-1.6, 0, -0.8], armR: [-1.6, 0, 0.8], open: true });
      else if (t < T.fallBack) P.pose({ armL: [-2.3, 0, -1.2], armR: [-2.3, 0, 1.2], open: false, legL: [0.3, 0, 0], legR: [-0.3, 0, 0] });
      else P.pose({ armL: [-3, 0, -0.4], armR: [-3, 0, 0.4], open: true });
      burst(O.sand, t, T.pop + 0.1, v3(0, 2, 0), { speed: 12, grav: 16, life: 1, up: 1 });
      let cam = camLerp(camAt(BC, [26, 20, 52], [0, 2, 0]), camAt(BC, [12, 7, 32], [0, 2, 0]), rise(t, T.stop - 0.1, T.edge + 0.2));
      cam = camLerp(cam, camAt(BC, [4, 22, 10], [0, -4, 0]), rise(t, T.fallBack - 0.1, sc.T.end));
      return { world: 'beach', bg: SKY.beach, hemi: [0xffefd8, 0x506080, 0.95], sun: { dir: v3(0.5, 1, 0.6), color: 0xfff0dc, i: 2.0 }, shadowAt: BC, shadowR: 40, exposure: 0.86, bloom: 0.55, cam, focus: at(BC, 0, Math.max(0, y) + 2, 0), aperture: 12, hud: { show: 1, speed: t < ts ? speedAt(t) : 0, min: t < ts ? minutesAt(t) : 42 } };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'STOP.', t, T.stop - 0.02, { y: 560, size: 170, until: T.grab - 0.05 });
      badge(ctx, 'GRAB ON!', t, T.grab, { y: 560, bg: '#4dff8a', edge: '#1f9a4a', until: T.fallBack, size: 120 });
      badge(ctx, 'OR... BACK YOU GO', t, T.fallBack, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 84 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('waves', sc.T.at, { gain: -16 }); S('pop', T.pop + 0.1, { gain: -8 }); S('stamp', T.stop, { gain: -12 }); S('pin', T.grab); S('whooshDown', T.fallBack); },
    review: (sc) => [T.pop + 0.3, T.edge + 0.2, T.grab + 0.3, T.fallBack + 0.4],
  };

  VXKIT.scenes.weird = {
    frame(sc, t) {
      const ch = Math.PI * clamp(inv(T.any, T.minutes2 + 0.2, t));
      animPlanet(t, { chord: ch, faller: false });
      O.bullet.visible = false;
      const cam = camLerp(camAt(PL, [96, 56, 124], [6, 10, 0]), camAt(PL, [80, 46, 108], [8, 12, 0]), rise(t, sc.T.at, sc.T.end));
      for (let i = 0; i < 80; i++) { const k = i / 79, a = O.chordA.clone().lerp(O.chordB, k), b = v3(0, lerp(R, -R, k), 0); O.guide.userData.put(i, [a.x, a.y, 1.2], [0, 0, 0], 0.9); O.guide.userData.put(80 + i, [b.x + 0.3, b.y, 2.6], [0, 0, 0], 0.9); }
      O.guide.userData.count(160 * rise(t, T.any - 0.2, T.any + 0.3) | 0);
      return { ...planetBase, cam, focus: PL, aperture: 6, hud: { show: rise(t, T.any, T.any + 0.3), min: 42 * ch / Math.PI, speed: 2.4 * Math.sin(ch) } };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'WEIRD PART', t, T.weird - 0.1, { y: 560, size: 130, until: T.any });
      pin3d(ctx, PL.clone().add(O.chordA), 'LONDON', t, T.london, { side: -1, dx: 60, dy: -140, color: '#ffd23f' });
      pin3d(ctx, PL.clone().add(O.chordB), 'PARIS', t, T.paris, { side: 1, dx: 60, dy: -140, color: '#ff5d8f' });
      slam(ctx, 'SAME 42 MIN', t, T.takes, { y: 1560, size: 110, color: '#7ff0ff', until: sc.T.end + 2 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('riser', sc.T.at - 0.3, { gain: -14, dur: 0.6 }); S('stamp', T.weird - 0.05, { gain: -12 }); S('pin', T.london); S('pin', T.paris); S('stamp', T.takes, { gain: -10 }); },
    review: (sc) => [T.weird + 0.2, T.paris + 0.3, T.takes + 0.4],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const J = O.jumper; J.root.position.set(-9, 1.2, 4); J.root.rotation.set(0, 1.3, 0); J.walk(t * 9, 0.8); O.dust.userData.count(0);
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const cam = camLerp(camAt(SF, [10, 60, 40], [0, 0, 0]), hookCam(0), ease.inOutSine(k));
      return { ...surfBase, cam, focus: v3(0, 1, 0), aperture: 12 };
    },
    ui(ctx, sc, t) { slam(ctx, '42 MINUTES', t, T.minutes2 - 0.08, { y: 560, size: 140, until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.minutes2 - 0.05, { gain: -10 }); },
    review: (sc) => [T.minutes2 + 0.3, DURATION - 0.05],
  };
})();
