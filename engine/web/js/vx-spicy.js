// "Chili Peppers Trick Your Brain Into Feeling Fire" (shorts/spicy-lie): voxel game diorama.
// Worlds: garden  a sunset patio island with a big chili bush: a guy breathes fire (and steam) after a bite; the chili
//                 in his hand has a sly face
//         tongue  a giant tongue landscape (papillae, teeth) dotted with heat-alarm sensors; a glowing ember sets one off;
//                 capsaicin "key" characters hop in, slot into the alarms' keyholes and turn them: every alarm goes off;
//                 water bounces off the keys, a milk wave washes them away
//         birds   a chili bush on a floating island: a bird eats a chili happily (its alarm's keyhole doesn't fit), then
//                 flies off over more islands dropping seeds that sprout into new bushes
// HUD: REAL HEAT (a thermometer that stays at 22 C) vs BRAIN SAYS (a flame meter).
'use strict';

(() => {
  const GD = v3(0, 0, 0), TG = v3(400, 0, 0), BR = v3(800, 0, 0);
  const T = {}, O = {};
  const C = { chili: 0xe8202a, chili2: 0xc41820, stem: 0x3a9a3a, leaf: 0x3daa45, leaf2: 0x2e8a38, tongue: 0xff8a9a, tongue2: 0xf27a8c, pap: 0xffb0bc, tooth: 0xfaf6ee, alarm: 0xe8ecf4, key: 0xff7a1a, key2: 0xffa040 };
  const fireOn = (t) => t < T.lying + 0.2 || (t > T.screams && t < T.water) || t > T.that - 0.1;

  function chiliVox(face) {
    const v = new Vox();
    for (let y = 0; y <= 14; y++) { const r = y < 3 ? 1 + y * 0.5 : 2.8 - (y - 3) * 0.17; const bend = Math.round(Math.sin(y * 0.18) * 1.5); for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if ((x - bend) ** 2 + z * z <= r * r) v.set(x, -y, z, hash(x + y * 3 + z * 5) < 0.5 ? C.chili : C.chili2); }
    v.box(-1, 1, -1, 1, 1, 1, C.stem); v.box(0, 2, 0, 0, 4, 0, C.stem); v.box(1, 4, 0, 2, 4, 0, C.stem);
    if (face) { v.set(-1, -4, 3, 0xffffff); v.set(-1, -5, 3, 0x1b1640); v.box(1, -4, 3, 2, -4, 3, 0x1b1640); v.box(-1, -7, 3, 1, -7, 3, 0x1b1640); v.set(2, -6, 3, 0x1b1640); v.box(-2, -3, 3, -1, -3, 3, 0x1b1640); v.box(1, -3, 3, 2, -2, 3, 0x1b1640); }
    return v;
  }
  function bush(v, x0, y0, z0, s = 1, n = 9, sd = 0) {
    v.box(x0, y0, z0, x0, y0 + Math.round(4 * s), z0, 0x6b4529);
    v.sphere(x0, y0 + Math.round(8 * s), z0, 5.5 * s, (x, y, z) => (hash(x * 3 + y * 5 + z * 7 + sd) < 0.5 ? C.leaf : C.leaf2), 0, 0.85);
    for (let i = 0; i < n; i++) { const a = H1(i, 1 + sd) * TAU, yy = y0 + Math.round(5 * s + H1(i, 2 + sd) * 5 * s), r = 5.6 * s; const x = Math.round(x0 + Math.cos(a) * r), z = Math.round(z0 + Math.sin(a) * r); v.box(x, yy - 2, z, x, yy, z, C.chili); v.set(x, yy - 3, z, C.chili2); }
  }

  // ------------------------------------------------------------ garden
  function guy(red) {
    return voxChar({ size: 0.6, skin: red ? 0xff6a5a : 0xf2c29b, shirt: 0x2e9a8a, pants: 0x3a3a5a, hair: 0x2a1a12, blush: !red });
  }
  function buildGarden() {
    const w = world('garden', new THREE.Group());
    const I = voxIsland({ R: 30, depth: 20, bumps: 0.4, top: [0x8acb4a, 0x76b83c], seed: 21 });
    const v = I.v, y0 = 1;
    for (let x = -8; x <= 12; x++) for (let z = -6; z <= 12; z++) v.set(x, y0 - 1, z, (x + z) % 2 ? 0xd8b080 : 0xc8a070);  // patio tiles
    bush(v, -14, y0, -8, 1.3, 12, 1); bush(v, 18, I.topAt(18, -12), -12, 1, 8, 2); bush(v, -20, I.topAt(-20, 12), 12, 0.9, 7, 3);
    // table with a plate of chilis + a bottle of hot sauce
    v.box(8, y0, 2, 8, y0 + 5, 2, 0x6b4529); v.box(4, y0 + 6, -2, 13, y0 + 6, 6, 0xb07840);
    v.box(6, y0 + 7, 0, 10, y0 + 7, 4, 0xffffff); for (const [x, z] of [[7, 1], [8, 3], [9, 1]]) v.box(x, y0 + 8, z, x + 1, y0 + 8, z, C.chili);
    v.box(11, y0 + 7, 4, 12, y0 + 11, 5, 0xc41820); v.box(11, y0 + 12, 4, 12, y0 + 13, 5, 0xffffff); v.box(11, y0 + 9, 5, 12, y0 + 9, 5, 0xffd23f);
    // string lights
    for (let x = -24; x <= 24; x++) { const y = 26 - Math.round(3 * Math.cos((x / 24) * Math.PI / 2)); v.set(x, y, -16, 0x2a2a35); if (x % 4 === 0) v.set(x, y - 1, -16, [0xffd23f, 0xff7fae, 0x7fdcff, 0xff8a3f][(x / 4 + 8) % 4], 2.0); }
    for (const sx of [-24, 24]) v.box(sx, y0, -16, sx, 26, -16, 0x6b4529);
    w.add(voxMesh(v));
    O.g1 = guy(false); O.g2 = guy(true);
    for (const g of [O.g1, O.g2]) { g.root.position.set(0, y0, 4); w.add(g.root); }
    O.chili = voxMesh(chiliVox(true), { size: 0.38 }); w.add(O.chili);
    O.fire = vxParticles(w, 160, 0xffb030, 2.6, 0.7); tintParticles(O.fire, [0xffd040, 0xff8a20, 0xff5020, 0xffe080]);
    O.steam = vxParticles(w, 40, 0xffffff, 1.1, 0.7);
    O.sweat = vxParticles(w, 16, 0x9fe0ff, 1.3, 0.35);
  }
  function animGarden(t) {
    const on = fireOn(t), red = on || (t > T.screams && t < T.water);
    O.g1.root.visible = !red; O.g2.root.visible = red;
    const g = red ? O.g2 : O.g1;
    const fl = on ? 1 : 0, jig = Math.sin(t * 18) * 0.06 * fl;
    g.root.rotation.set(0, 0.35, 0);
    g.pose({ head: [-0.25 * fl, jig * 2, 0], armR: [-1.1, 0, 0.3], armL: on ? [-0.4 + Math.sin(t * 16) * 0.6, 0, -0.9] : [0, 0, -0.1], open: on, hips: [0, 0, jig] });
    g.root.updateMatrixWorld(true);
    const hand = g.armR.localToWorld(v3(0, -4.6, 0.3));
    O.chili.position.copy(hand).add(v3(0, 2.6, 0)); O.chili.rotation.set(0.2, 0.35, -0.35);
    // fire breath from the mouth, forward along his facing
    const m = g.head.localToWorld(v3(0, 0.8, 2.8)), fwd = g.head.localToWorld(v3(0, 0.2, 10)).sub(m).normalize();
    if (on) {
      for (let i = 0; i < 160; i++) {
        const u = (t * 2.2 + H1(i, 1)) % 1, sp = 14 * u * (0.7 + H1(i, 2) * 0.6), spread = u * 3.2;
        const p = m.clone().addScaledVector(fwd, sp).add(v3((H1(i, 3) - 0.5) * spread, (H1(i, 4) - 0.2) * spread + u * u * 4, (H1(i, 5) - 0.5) * spread));
        O.fire.userData.put(i, [p.x, p.y, p.z], [t * 4 + i, i, 0], (1.6 - u * 1.2) * (0.6 + H1(i, 6) * 0.6));
      }
      O.fire.userData.count(160);
    } else O.fire.userData.count(0);
    // steam puffs from the ears, sweat drops
    for (let i = 0; i < 40; i++) { const u = (t * 1.5 + H1(i, 1)) % 1, side = i % 2 ? 1 : -1; const p = g.head.localToWorld(v3(side * (3 + u * 4), 3 + u * 5, 0)); O.steam.userData.put(i, [p.x, p.y, p.z], [0, 0, 0], 0.4 + u * 1.4); }
    O.steam.userData.count(on ? 40 : 0);
    for (let i = 0; i < 16; i++) { const u = (t * 1.2 + i / 16) % 1, side = i % 2 ? 1 : -1; const p = g.head.localToWorld(v3(side * 2.8, 6 - u * 7, 2.4)); O.sweat.userData.put(i, [p.x, p.y, p.z], [0, 0, 0], 1 - u * 0.5); }
    O.sweat.userData.count(t > T.sweat - 0.1 && t < T.water ? 16 : 0);
  }

  // ------------------------------------------------------------ tongue
  const tH = (x, z) => Math.round(7 * (1 - (x / 46) ** 2) - (z / 30) ** 2 * 5 - 1.6 * Math.exp(-((x / 4) ** 2)));
  const ALARMS = [[0, 10, 1.6], [-22, 2, 1], [20, -2, 1], [-12, -12, 1], [12, -14, 1], [-30, -8, 0.9], [30, 8, 0.9], [-20, 18, 1], [22, 18, 1]];
  function alarm(s) {
    const g = new THREE.Group(), b = new Vox();
    for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const r = Math.hypot(x, z); if (r <= 6.3) b.box(x, 0, z, x, 4, z, (xx, y) => (y === 4 ? (r > 5 ? 0xffd23f : 0xc8ccd8) : y === 1 && r > 5.4 ? 0x9aa3b8 : C.alarm)); }
    b.box(-6, 1, -1, -6, 3, 1, 0x1b1640); b.set(-6, 3, 0, 0x2a2a35); b.del(-6, 2, 0); b.set(-6, 2, 0, 0x000000);   // keyhole on the left side
    for (let a = 0; a < 8; a++) b.set(Math.round(Math.cos(a / 8 * TAU) * 3.5), 5, Math.round(Math.sin(a / 8 * TAU) * 3.5), 0x2a2a35);
    g.add(voxMesh(b, { size: 0.5 * s }));
    const d = new Vox(), dOn = new Vox();
    d.sphere(0, 0, 0, 4.4, (x, y, z) => (x < -1 && y > 1 && z > 0 ? 0xc04050 : 0x8a1a24), 0, 1.15); dOn.sphere(0, 0, 0, 4.4, (x, y, z) => (x < -1 && y > 1 && z > 0 ? 0xffc0c0 : 0xff3030), 2.4, 1.15);
    const off = voxMesh(d, { size: 0.5 * s, rough: 0.2 }); off.position.y = 5.2 * 0.5 * s; g.add(off);
    const onm = voxMesh(dOn, { size: 0.5 * s }); onm.position.y = 5.2 * 0.5 * s; g.add(onm);
    g.userData = { off, on: onm, s };
    return g;
  }
  // a key in profile: round head (with a sneaky face) on the left, shaft + teeth to the right; pivot at the head
  function keyChar(s) {
    const v = new Vox();
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const r = Math.hypot(x, y); if (r <= 4.4 && r >= 1.7) v.box(x, y, -1, x, y, 1, hash(x * 3 + y) < 0.5 ? C.key : C.key2); }
    for (const ex of [-2, 1]) { v.box(ex, 1, 2, ex + 1, 2, 2, 0xffffff); v.set(ex + 1, 1, 2, 0x1b1640); }
    v.box(-3, 3, 2, -1, 3, 2, 0x1b1640); v.box(1, 3, 2, 3, 2, 2, 0x1b1640);   // sneaky brows
    v.box(-2, -2, 2, 2, -2, 2, 0x1b1640); v.set(2, -1, 2, 0x1b1640);           // smirk
    v.box(4, -1, -1, 16, 1, 1, C.key2); v.box(10, -3, -1, 11, -2, 1, C.key); v.box(13, -4, -1, 14, -2, 1, C.key); v.box(16, -2, -1, 16, -2, 1, C.key);
    const g = new THREE.Group(); g.add(voxMesh(v, { size: s })); return g;
  }
  function buildTongue() {
    const w = world('tongue', new THREE.Group()); w.position.copy(TG);
    const v = new Vox();
    for (let x = -46; x <= 46; x++) for (let z = -30; z <= 30; z++) {
      const e = (x / 46) ** 2 + (z / 31) ** 2; if (e > 1) continue;
      const h = tH(x, z), pap = hash(x * 7.3 + z * 3.1) < 0.12 && ALARMS.every(([ax, az, as]) => Math.hypot(x - ax + 4 * as, z - az) > 9 * as);
      for (let y = h - 6; y <= h; y++) v.set(x, y, z, y === h ? (hash(x * 3 + z * 5) < 0.5 ? C.tongue : C.tongue2) : 0xd8606e);
      if (pap) v.set(x, h + 1, z, C.pap);
    }
    // teeth along the back + gums
    for (let i = -9; i <= 9; i++) { const a = (i / 9) * 1.2, x = Math.round(Math.sin(a) * 50), z = Math.round(-Math.cos(a) * 38); v.box(x - 2, -4, z - 2, x + 2, 9 + Math.round(Math.cos(a) * 3), z + 2, (xx, y) => (y < -1 ? 0xd8606e : C.tooth)); }
    w.add(voxMesh(v));
    O.alarms = ALARMS.map(([x, z, s]) => { const a = alarm(s); a.position.set(x, tH(x, z) + 1, z); w.add(a); return a; });
    O.keys = ALARMS.map(([, , s]) => { const k = keyChar(0.3 * s); w.add(k); return k; });
    O.ember = vxParticles(w, 1, 0xff6020, 3.0, 2.4);
    O.alarmRays = vxParticles(w, 36, 0xff4040, 2.5, 0.5);
    O.water = vxParticles(w, 120, 0x4db8ff, 1.3, 0.55);
    O.milk = vxParticles(w, 220, 0xffffff, 1.15, 0.9);
  }
  // alarm i armed from time ta; key i walks in, inserts, clicks
  const keyIn = (i) => T.chili + 0.25 + i * 0.22, keyClick = (i) => (i === 0 ? T.click : T.click + 0.12 + i * 0.05);
  function animTongue(t) {
    // ember demo on the hero alarm
    const eA = T.hot - 0.6, eB = T.chili - 0.2;
    if (t > eA && t < eB) { const y = lerp(30, tH(-6, 12) + 2, prog(t, eA, T.hot, ease.in)); O.ember.userData.put(0, [-6, y, 12], [t, t * 2, 0], 1.6 * (1 - prog(t, eB - 0.3, eB))); O.ember.userData.count(1); } else O.ember.userData.count(0);
    const emberAlarm = t > T.hot && t < eB;
    const milkAt = T.milk + 0.1;
    O.alarms.forEach((a, i) => {
      const on = emberAlarm && i === 0 || (t > keyClick(i) && t < milkAt + 0.4 + i * 0.12);
      const blink = on && Math.sin(t * 22 + i) > -0.3;
      a.userData.on.visible = blink; a.userData.off.visible = !blink;
      a.scale.setScalar(on ? 1 + Math.abs(Math.sin(t * 20 + i)) * 0.06 : 1);
    });
    // keys: hop in from the right, slot in, turn; water slides off; milk carries them away
    O.keys.forEach((k, i) => {
      const [ax, az, s] = ALARMS[i], ay = tH(ax, az) + 1, ks = 0.3 * s;
      const hole = v3(ax - 3 * s, ay + 1.25 * s, az), wait = hole.clone().add(v3(-16 * ks - 0.6, 0, 0));
      const t0 = keyIn(i), arrive = t0 + 0.7, ins = T.key - 0.1 + i * 0.03;
      let p;
      if (t < t0) { k.visible = false; return; }
      k.visible = true;
      if (t < arrive) { const u = (t - t0) / 0.7; p = v3(lerp(wait.x - 30, wait.x, u), wait.y + Math.abs(Math.sin(u * Math.PI * 3)) * 4, wait.z); }
      else p = wait.clone().add(v3(lerp(0, 5 * ks, rise(t, ins, ins + 0.3)), 0, 0));
      const turn = rise(t, keyClick(i) - 0.05, keyClick(i) + 0.1) * Math.PI / 2;
      const wl = t - (milkAt + i * 0.12);
      if (wl > 0) p.add(v3(-wl * 30, wl * 6 + Math.sin(wl * 8) * 1.5, wl * 8));
      k.position.copy(p); k.rotation.set(turn, 0, wl > 0 ? wl * 6 : Math.sin(t * 8 + i) * 0.05 * (t < arrive ? 3 : 1));
      k.scale.setScalar(wl > 1.2 ? Math.max(0.001, 1 - (wl - 1.2) * 2) : 1);
    });
    // alarm light rays around the hero dome
    const hero = O.alarms[0];
    if (hero.userData.on.visible && t > T.click) {
      for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU + t * 3, u = (t * 2 + H1(i, 1)) % 1; const r = 5 + u * 14; O.alarmRays.userData.put(i, [hero.position.x + Math.cos(a) * r, hero.position.y + 5 + Math.sin(t * 5 + i) * 1.5, hero.position.z + Math.sin(a) * r], [0, 0, 0], 1 - u); }
      O.alarmRays.userData.count(36);
    } else O.alarmRays.userData.count(0);
    // water: falls, hits the keys and slides off sideways
    const wA = T.water - 0.2, wB = T.milk - 0.1;
    if (t > wA && t < wB) {
      for (let i = 0; i < 120; i++) {
        const u = (t * 1.6 + H1(i, 1)) % 1, [ax, az] = ALARMS[i % 9], s = ALARMS[i % 9][2], top = tH(ax, az) + 1 + 4 * s;
        const fall = Math.min(u * 2, 1), side = H1(i, 2) < 0.5 ? -1 : 1, slide = Math.max(0, u - 0.5) * 2;
        O.water.userData.put(i, [ax + (H1(i, 3) - 0.5) * 3 + side * slide * 10, lerp(top + 22, top, fall) - slide * slide * 6, az + 4 * s + (H1(i, 4) - 0.5) * 2], [0, 0, 0], 0.9);
      }
      O.water.userData.count(120);
    } else O.water.userData.count(0);
    // milk: a white wave sweeping right to left
    if (t > T.milk - 0.3 && t < T.twist + 0.3) {
      const front = lerp(60, -70, prog(t, T.milk - 0.3, T.twist - 0.1, ease.lin));
      for (let i = 0; i < 220; i++) { const x = front + H1(i, 1) * 26, z = lerp(-28, 30, H1(i, 2)), h = Math.max(0, 1 - (x - front) / 26) * 5; O.milk.userData.put(i, [x, tH(clamp(x, -46, 46), z) + 1 + h * H1(i, 3) + Math.sin(t * 6 + i) * 0.5, z], [t + i, 0, 0], 1.2 + H1(i, 4)); }
      O.milk.userData.count(220);
    } else O.milk.userData.count(0);
  }

  // ------------------------------------------------------------ birds
  const SPOTS = [v3(0, 0, 0), v3(70, -6, -50), v3(140, 4, -110), v3(210, -4, -170)];
  function buildBirds() {
    const w = world('birds', new THREE.Group()); w.position.copy(BR);
    SPOTS.forEach((sp, k) => {
      const I = voxIsland({ R: k ? 16 : 24, depth: 16, bumps: 0.5, top: [0x8acb4a, 0x76b83c], seed: 40 + k });
      if (!k) bush(I.v, 0, I.topAt(0, 0), 0, 1.5, 14, 9);
      const m = voxMesh(I.v); m.position.copy(sp); w.add(m);
      if (k) { const b = new Vox(); bush(b, 0, 0, 0, 1.1, 8, k); const g = new THREE.Group(); g.add(voxMesh(b)); g.position.copy(sp).add(v3(0, I.topAt(0, 0), 0)); w.add(g); (O.sprouts = O.sprouts || []).push(g); }
    });
    // bird: round body, wings, tail, beak, crest
    const b = new Vox();
    b.sphere(0, 0, 0, 3.2, (x, y) => (y < -1 ? 0xffe0a0 : 0x3a8aff), 0, 0.9); b.sphere(0, 3.4, 1.6, 2.2, 0x3a8aff, 0, 1);
    b.box(0, 3, 4, 0, 3, 5, 0xffa020); b.set(0, 2, 4, 0xff8a10);
    for (const sx of [-1, 1]) { b.set(sx, 4, 3, 0xffffff); b.set(sx, 4, 4, 0x15121c); }
    b.box(0, 5, 0, 0, 7, 1, 0x2a6ad8); b.box(0, -1, -4, 0, 1, -6, 0x2a6ad8);
    O.bird = new THREE.Group(); O.bird.add(voxMesh(b, { size: 0.45 })); w.add(O.bird);
    O.wings = [-1, 1].map((sx) => { const wv = new Vox(); wv.box(0, 0, -2, sx * 5, 0, 2, 0x2a6ad8); wv.box(0, 0, -1, sx * 6, 0, 1, 0x3a8aff); const g = new THREE.Group(); g.add(voxMesh(wv, { size: 0.45 })); g.position.set(sx * 1.2, 0.5, 0); O.bird.add(g); return g; });
    O.bchili = voxMesh(chiliVox(false), { size: 0.3 }); w.add(O.bchili);
    O.seeds = vxParticles(w, 40, 0xfff0b0, 0.9, 0.45);
    O.hearts = vxParticles(w, 12, 0xff7fae, 1.8, 0.6);
  }
  const birdPos = (t) => {
    if (t < T.wants) return v3(3.5, 17.5 + Math.abs(Math.sin(t * 3)) * 0.3, 5);
    const u = rise(t, T.wants, T.that - 0.1);
    const path = new THREE.CatmullRomCurve3([v3(3.5, 17.5, 5), v3(30, 30, -10), ...SPOTS.slice(1).map((s) => s.clone().add(v3(0, 26, 0))), SPOTS[3].clone().add(v3(40, 30, -40))]);
    return path.getPoint(u);
  };
  function animBirds(t) {
    const p = birdPos(t), fly = t > T.wants;
    O.bird.position.copy(p);
    const ahead = birdPos(t + 0.05); O.bird.rotation.set(0, fly ? Math.atan2(ahead.x - p.x, ahead.z - p.z) : -0.4, 0);
    const peck = !fly ? Math.max(0, Math.sin(t * 9)) * (t > T.birds && t < T.wants - 0.3 ? 1 : 0) : 0;
    O.bird.children[0].rotation.x = peck * 0.5;
    O.wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (fly ? Math.sin(t * 20) * 0.8 : -0.3); });
    // the chili it eats (shrinks bite by bite)
    const eat = rise(t, T.birds, T.all + 0.4);
    O.bchili.visible = eat < 0.98; O.bchili.position.set(6, 17.2, 6); O.bchili.rotation.set(0, 0, 0.5); O.bchili.scale.set(1, Math.max(0.001, 1 - eat), 1);
    // seeds dropping behind it
    for (let i = 0; i < 40; i++) { const td = T.drop + i * 0.07, lt = t - td; if (lt < 0 || !fly) { O.seeds.userData.put(i, [0, -999, 0]); continue; } const bp = birdPos(td); O.seeds.userData.put(i, [bp.x, bp.y - lt * lt * 25, bp.z], [lt * 5, 0, 0], 1); }
    O.seeds.userData.count(40);
    (O.sprouts || []).forEach((g, k) => { const s = pop(t, T.drop + 0.45 + k * 0.5, 0.5); g.scale.setScalar(Math.max(0.001, s)); });
    for (let i = 0; i < 12; i++) { const u = (t * 0.8 + i / 12) % 1; O.hearts.userData.put(i, [p.x + Math.sin(i * 2 + t) * 3, p.y + 3 + u * 8, p.z + Math.cos(i * 3) * 2], [0, t, 0], Math.sin(u * Math.PI)); }
    O.hearts.userData.count(t > T.feel && t < T.wants ? 12 : 0);
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      spicy: q('Spicy'), hot: q('hot enough'), isntHot: q("isn't hot"), lying: q('lying'), tongue: q('tongue'), alarms: q('alarms'), burn: q('burn'),
      chili: q('Chili peppers'), chem: q('chemical'), caps: q('capsaicin'), fits: q('fits'), key: q('stolen key'), click: q('Click'), brain: q('Your brain'), screams: q('screams'), fire: q('fire!'),
      sweat: q('sweat'), red: q('face goes red'), nothing: q('nothing'), burning: q('burning'), water: q('Water'), slides: q('slides off'), milk: q('Milk'), better: q('better'),
      twist: q('twist'), birds: q('Birds'), feel: q("can't feel"), all: q('at all'), wants: q('pepper wants'), eat: q('eat it'), drop: q('drop its seeds'), far: q('far away'),
      that: q('That fire'), them: q('them'), you: q('meant for you'),
    });
    buildGarden(); buildTongue(); buildBirds();
  };

  // ------------------------------------------------------------ HUD: REAL HEAT vs BRAIN SAYS
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    const panel = (x, y, w, label, k, cols, val, valCol) => {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 14, w, 150, 28); ctx.fill();
      ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y + 8, w, 150, 28); ctx.fill();
      ctx.fillStyle = 'rgba(27,22,64,0.9)'; ctx.beginPath(); ctx.roundRect(x, y, w, 150, 28); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y, w, 158, 28); ctx.stroke();
      ctx.font = `400 30px '${UI.font}'`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + w / 2, y + 30);
      const bx = x + 24, bw = w - 48, by = y + 62, bh = 30;
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 15); ctx.fill();
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(bx, by, Math.max(30, bw * clamp(k)), bh, 15); ctx.fill();
      gameText(ctx, val, x + w / 2, y + 122, 44, valCol, { depth: 3 });
    };
    const shk = h.brain > 0.9 ? (noise1(t * 30, 2) - 0.5) * 8 : 0;
    panel(40, 160, 470, 'REAL HEAT', 0.18, ['#4db8ff', '#7fdcff'], '22°C', '#7fdcff');
    ctx.translate(shk, 0);
    panel(W - 510, 160, 470, 'BRAIN SAYS', h.brain, ['#ffd23f', '#ff2d55'], h.brain > 0.7 ? 'FIRE!!' : h.brain > 0.3 ? 'HOT' : 'CHILL', h.brain > 0.7 ? '#ff4d6d' : '#ffd23f');
    ctx.restore();
  };
  const brainK = (t) => (fireOn(t) || (t > T.click && t < T.milk + 0.8) ? 1 : t > T.hot && t < T.chili - 0.2 ? 0.75 : 0.05);

  // ------------------------------------------------------------ scenes
  const gardenBase = (t) => ({ world: 'garden', bg: ['#ff8a4d', '#ffe2a8'], bgGlow: 0.5, hemi: [0xffe8d0, 0x5a4a38, 0.9], sun: { dir: v3(-0.6, 0.8, 0.6), color: 0xffd8a8, i: 2.1 }, shadowAt: GD, shadowR: 42, exposure: 0.8, bloom: 0.6, sat: 1.15, hud: { show: rise(t, T.isntHot - 0.2, T.isntHot + 0.1), brain: brainK(t) } });
  const hookCam = (t) => camAt(GD, [-16 + t * 0.5, 15, 44], [4, 9.5, 7], 36);
  VXKIT.scenes.hook = {
    frame(sc, t) {
      animGarden(t);
      const cam = camPath(t, [[0, hookCam(t)], [T.lying - 0.2, { pos: O.chili.position.clone().add(v3(-7, 3, 21)), look: O.chili.position.clone().add(v3(-1, -2, 0)), fov: 36 }, 0.4]]);
      return { ...gardenBase(t), cam, focus: cam.look, aperture: 6, shake: fireOn(t) ? 0.25 : 0 };
    },
    ui(ctx, sc, t) { slam(ctx, "NOT HOT", t, T.isntHot, { y: 560, size: 150, color: '#7fdcff', until: T.lying - 0.05 }); badge(ctx, "IT'S LYING!", t, T.lying, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 120, rot: 0.05 }); },
    sfx(sc, S) { S('flame', 0, { gain: -8, dur: T.lying + 0.2 }); S('stamp', T.isntHot, { gain: -12 }); S('sly', T.lying, { gain: -8 }); },
    review: (sc) => [0.4, T.isntHot + 0.4, T.lying + 0.4],
  };

  const tongueBase = (t) => ({ world: 'tongue', bg: ['#2a0818', '#7a1838'], bgGlow: 0.6, hemi: [0xffe0e8, 0x5a2030, 0.85], sun: { dir: v3(0.3, 1, 0.6), color: 0xfff0f0, i: 2.0 }, shadowAt: TG, shadowR: 55, exposure: 0.8, bloom: 0.65, hud: { show: rise(t, T.chili, T.chili + 0.3), brain: brainK(t) } });
  const heroAt = () => O.alarms[0].position.clone().add(TG);
  VXKIT.scenes.alarms = {
    frame(sc, t) {
      animTongue(t);
      const h = heroAt();
      const cam = camPath(t, [[0, camAt(TG, [0, 60, 110], [0, 4, 0])], [T.alarms - 0.3, { pos: h.clone().add(v3(10, 20, 64)), look: h.clone().add(v3(0, 3, 0)), fov: 36 }, 0.9], [T.hot - 0.4, { pos: h.clone().add(v3(-2, 18, 56)), look: h.clone().add(v3(-3, 4, 0)), fov: 36 }]], 1.0);
      return { ...tongueBase(t), cam: drift(cam, t, 0.5), focus: cam.look, aperture: 6, shake: t > T.hot && t < T.chili - 0.2 ? 0.3 : 0 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, heroAt().add(v3(0, 7, 0)), 'HEAT ALARM', t, T.alarms, { side: 1, dx: 120, dy: -260, color: '#ff4d6d', until: T.hot - 0.1 });
      badge(ctx, 'TOO HOT? BEEP!', t, T.hot, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 100 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.12); S('pin', T.alarms); S('sizzle', T.hot - 0.1, { gain: -8 }); S('beep', T.hot + 0.05, { gain: -10 }); },
    review: (sc) => [T.tongue + 0.3, T.alarms + 0.4, T.burn + 0.2],
  };

  VXKIT.scenes.keys = {
    frame(sc, t) {
      animTongue(t);
      const h = heroAt();
      const cam = camPath(t, [[0, camAt(TG, [30, 36, 96], [8, 6, 6])], [T.fits - 0.3, { pos: h.clone().add(v3(-10, 15, 44)), look: h.clone().add(v3(-9, 2.5, 0)), fov: 34 }], [T.click + 0.25, camAt(TG, [0, 54, 100], [0, 4, 0]), 0.5]], 0.8);
      return { ...tongueBase(t), cam, focus: cam.look, aperture: 6, flash: t > T.click && t < T.click + 0.06 ? 0.35 : 0, flashCol: 0xff4040, tint: t > T.click && Math.sin(t * 22) > 0 ? 0xffc8c8 : 0xffffff };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, O.keys[0].position.clone().add(TG).add(v3(0, 1.6, 0)), 'CAPSAICIN', t, T.caps, { side: 1, dx: 100, dy: -240, color: '#ff8a3f', until: T.key - 0.1 });
      badge(ctx, 'STOLEN KEY', t, T.key - 0.15, { y: 560, bg: '#ff8a3f', edge: '#b5501f', until: T.click - 0.05, size: 110 });
      slam(ctx, 'CLICK.', t, T.click, { y: 560, size: 170, color: '#ffd23f', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); for (let i = 0; i < 9; i++) S('hop', keyIn(i) + 0.1, { gain: -16 }); S('sneak', T.caps - 0.1, { gain: -12, dur: 1.5 }); S('keyS', T.key - 0.1, { gain: -6 }); S('clickS', T.click - 0.02, { gain: -2 }); S('siren', T.click + 0.05, { gain: -10, dur: sc.T.end - T.click }); },
    review: (sc) => [T.caps + 0.3, T.key + 0.1, T.click + 0.3],
  };

  VXKIT.scenes.fire = {
    frame(sc, t) {
      animGarden(t);
      const cam = camPath(t, [[0, camAt(GD, [-14, 14, 38], [4, 10, 7], 36)], [T.sweat - 0.2, camAt(GD, [-20, 14, 36], [2, 10, 5], 36)], [T.nothing - 0.2, camAt(GD, [-6, 20, 60], [3, 8, 4], 36)]], 0.7);
      return { ...gardenBase(t), cam, focus: at(GD, 0, 10, 5), aperture: 6, shake: 0.35 + (t > T.fire && t < T.fire + 0.3 ? 1 : 0), flash: t > T.fire - 0.02 && t < T.fire + 0.06 ? 0.5 : 0, flashCol: 0xffa040 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'FIRE!', t, T.fire - 0.05, { y: 560, size: 220, color: '#ff8a3f', until: T.sweat + 0.2 });
      badge(ctx, 'SWEAT + RED FACE', t, T.red - 0.1, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: T.nothing - 0.05, size: 96 });
      badge(ctx, 'NOTHING IS BURNING', t, T.nothing, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 90, rot: 0.04 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('flame', T.fire - 0.08, { gain: -4, dur: sc.T.end - T.fire + 0.2 }); S('boom', T.fire - 0.02, { gain: -10 }); S('steamS', T.sweat, { gain: -12 }); S('pin', T.nothing); },
    review: (sc) => [T.fire + 0.2, T.red + 0.2, T.burning + 0.3],
  };

  VXKIT.scenes.wash = {
    frame(sc, t) {
      animTongue(t);
      const h = heroAt();
      const cam = camPath(t, [[0, { pos: h.clone().add(v3(14, 22, 66)), look: h.clone().add(v3(0, 4, 0)), fov: 36 }], [T.milk - 0.2, camAt(TG, [10, 50, 110], [-6, 4, 4])]], 0.7);
      return { ...tongueBase(t), cam: drift(cam, t, 0.5), focus: cam.look, aperture: 6, tint: t < T.milk + 0.6 && Math.sin(t * 22) > 0 ? 0xffd0d0 : 0xffffff };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'WATER? NOPE', t, T.water, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', until: T.milk - 0.05, size: 110 });
      badge(ctx, 'MILK WASHES IT OFF', t, T.milk, { y: 560, bg: '#ffffff', edge: '#b8c0d8', until: sc.T.end + 0.1, size: 90, color: UI.ink });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('splash', T.water, { gain: -8 }); S('pin', T.slides, { gain: -12 }); S('wave', T.milk - 0.15, { gain: -6 }); },
    review: (sc) => [T.water + 0.4, T.slides + 0.2, T.better + 0.2],
  };

  const birdBase = { world: 'birds', bg: ['#4d9cff', '#cfeeff'], hemi: [0xfff4e0, 0x4a6a48, 0.9], sun: { dir: v3(0.5, 1, 0.5), color: 0xfff0d0, i: 2.0 }, shadowR: 45, exposure: 0.82, bloom: 0.5, sat: 1.15 };
  VXKIT.scenes.birds = {
    frame(sc, t) {
      animBirds(t);
      const bp = O.bird.position.clone().add(BR);
      const cam = t < T.wants - 0.2
        ? camPath(t, [[0, { pos: bp.clone().add(v3(26, 12, 40)), look: bp.clone().add(v3(0, -4, 0)), fov: 36 }], [T.birds - 0.2, { pos: bp.clone().add(v3(12, 5, 28)), look: bp.clone().add(v3(1, -1, 0)), fov: 36 }]], 0.6)
        : camLerp({ pos: bp.clone().add(v3(12, 5, 28)), look: bp.clone().add(v3(1, -1, 0)), fov: 36 }, { pos: bp.clone().add(v3(36, 26, 84)), look: bp.clone().add(v3(8, -20, -24)), fov: 40 }, rise(t, T.wants - 0.2, T.wants + 0.6));
      return { ...birdBase, cam, focus: bp, aperture: 6, shadowAt: bp.clone().add(v3(0, -20, 0)), hud: { show: 0 } };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'THE TWIST', t, T.twist - 0.1, { y: 560, size: 150, color: '#ffd23f', until: T.birds });
      badge(ctx, 'BIRDS FEEL NOTHING', t, T.feel - 0.1, { y: 560, bg: '#5fe08a', edge: '#2a9a55', until: T.wants - 0.05, size: 92 });
      // their alarm has a different lock: the key won't fit
      const k = pop(t, T.feel, 0.3) * (1 - prog(t, T.wants - 0.25, T.wants));
      if (k > 0.01) {
        ctx.save(); ctx.translate(W / 2, 1600); ctx.scale(k, k);
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(-300, -100, 600, 210, 40); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-292, -108, 584, 200, 36); ctx.fill();
        // star keyhole vs the key's straight teeth
        ctx.fillStyle = UI.ink; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 22 : 50; ctx.lineTo(-160 + Math.cos(a) * r, -8 + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
        const jig = Math.sin(t * 30) * 6;
        ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(30 + jig, -8, 34, 0, TAU); ctx.fill(); ctx.fillRect(60 + jig, -18, 110, 20); ctx.fillRect(140 + jig, 2, 14, 22); ctx.fillRect(110 + jig, 2, 14, 16);
        gameText(ctx, '✕', -50, -8, 90, '#ff4d6d', { depth: 4 });
        ctx.restore();
      }
      badge(ctx, 'SEEDS GO FAR', t, T.drop, { y: 560, bg: '#5fe08a', edge: '#2a9a55', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.twist - 0.05, { gain: -14 }); S('chirp', T.birds, { gain: -8 }); S('munch', T.feel, { gain: -10 }); S('buzzer', T.feel + 0.2, { gain: -14 }); S('flap', T.wants, { gain: -10, dur: 1.5 }); for (let k = 0; k < 3; k++) S('popS', T.drop + 0.45 + k * 0.5, { gain: -10 }); },
    review: (sc) => [T.twist + 0.2, T.feel + 0.4, T.wants + 0.5, T.far + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animGarden(t);
      const k = rise(t, T.you - 0.6, DURATION - 0.05);
      const cam = camLerp({ pos: O.chili.position.clone().add(v3(-7, 3, 21)), look: O.chili.position.clone().add(v3(-1, -2, 0)), fov: 36 }, hookCam(0), ease.inOutSine(k));
      return { ...gardenBase(t), cam, focus: cam.look, aperture: 6, shake: k > 0.4 ? 0.25 : 0 };
    },
    ui(ctx, sc, t) { badge(ctx, 'NOT FOR BIRDS...', t, T.them - 0.15, { y: 560, bg: '#4db8ff', edge: '#1f6fb5', until: T.you - 0.05, size: 100 }); slam(ctx, 'FOR YOU.', t, T.you, { y: 560, size: 170, color: '#ff4d6d', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('sly', sc.T.at + 0.1, { gain: -10 }); S('pin', T.them - 0.1); S('flame', T.you, { gain: -6, dur: DURATION - T.you }); S('stamp', T.you, { gain: -10 }); },
    review: (sc) => [T.them + 0.2, T.you + 0.3, DURATION - 0.05],
  };
})();
