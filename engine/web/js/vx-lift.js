// "What If Your Elevator Cable Snaps?" (shorts/elevator-snap): voxel game diorama.
// Worlds: shaft  a cutaway lift shaft: the car (open front, a passenger inside) on two steel guide rails, six hoist
//                cables up to the machine sheave, an overspeed governor wheel with flyweights, safety clamps on the car
//                frame that grab the rails with a shower of sparks
//         expo   New York, 1854, in sepia: Elisha Otis on a raised wooden platform between two ratcheted uprights, an
//                axe man at the rope, a crowd that gasps (slow motion drop) and cheers; close-up of the leaf spring
//                flattening and the pawls biting into the teeth
// HUD: a lift floor display while we're in the shaft, a YEAR chip in 1854.
'use strict';

(() => {
  const SH = v3(0, 0, 0), EX = v3(500, 0, 0);
  const T = {}, O = {};
  const C = { steel: 0xb8c0d0, steel2: 0x8a93a8, dark: 0x3a3f50, conc: 0x9aa0ae, conc2: 0x8a90a0, slab: 0x6a7080, wood: 0xb07840, wood2: 0x9a6634, cab: 0xd9b88a, cab2: 0xc9a476, gold: 0xe3b54a,
    red: 0xff3b3b, floorT: 0x2a2a3a, oak: 0x8a5a30, tile: 0xe8dcc0, tile2: 0xc8b898 };
  function stick(m, a, b) { m.position.copy(a).add(b).multiplyScalar(0.5); m.lookAt(b); m.scale.set(1, 1, Math.max(0.001, a.distanceTo(b))); }
  const rod = (w, col, rough = 0.4, metal = 0.6) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, w, 1), new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: metal })); m.castShadow = true; return m; };

  // ------------------------------------------------------------ shaft
  const RAILX = 11.5, TOP = 150;
  function buildShaft() {
    const w = world('shaft', new THREE.Group());
    const v = new Vox();
    // back wall with floor slabs + painted floor numbers, side walls
    for (let y = -60; y <= TOP; y++) for (let x = -17; x <= 17; x++) {
      const slab = ((y % 20) + 20) % 20 < 2;
      v.set(x, y, -10, slab ? C.slab : hash(x * 3 + y * 7) < 0.5 ? C.conc : C.conc2);
      if (Math.abs(x) >= 16) for (let z = -9; z <= -4; z++) v.set(x, y, z, slab ? C.slab : hash(x + y * 5 + z) < 0.5 ? C.conc2 : C.conc);
    }
    for (let f = -2; f <= 7; f++) { const s = String(f + 3); voxText(v, s, -3 - (s.length - 1) * 3, f * 20 + 13, -9, 0xffd23f, 0.9); }
    // guide rails (T profile)
    for (const sx of [-1, 1]) for (let y = -60; y <= TOP; y++) { v.set(sx * RAILX, y, 0, C.steel); v.set(sx * RAILX, y, -1, C.steel); v.box(sx * (RAILX + 1), y, -2, sx * (RAILX + 1), y, 1, C.steel2); if (y % 6 === 0) v.box(sx * (RAILX + 1), y, -9, sx * (RAILX + 2), y + 1, -3, C.dark); }
    // machine room: sheave housing + motor
    v.box(-14, TOP - 6, -9, 14, TOP - 5, 4, C.dark); v.box(6, TOP - 4, -6, 13, TOP + 2, 2, 0x3d6bb3); v.box(5, TOP - 4, -6, 5, TOP + 1, 2, 0xffd23f);
    w.add(voxMesh(v));
    // sheave (spins) and governor wheel with flyweights
    const sv = new Vox(); for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const r = Math.hypot(x, y); if (r <= 7.2) for (let z = -1; z <= 1; z++) sv.set(x, y, z, r > 6 ? C.dark : r < 1.6 ? 0xffd23f : (Math.atan2(y, x) * 3 / Math.PI) % 1 > 0.5 ? C.steel : C.steel2); }
    O.sheave = voxMesh(sv, { size: 0.9 }); O.sheave.position.set(0, TOP - 12, 0); w.add(O.sheave);
    const gv = new Vox(); for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) { const r = Math.hypot(x, y); if (r <= 5.2) for (let z = 0; z <= 1; z++) gv.set(x, y, z, r > 4.2 ? 0x2a2a35 : r < 1.2 ? 0xffd23f : C.steel); }
    O.gov = new THREE.Group(); O.gov.add(voxMesh(gv, { size: 0.8 })); O.gov.position.set(-RAILX - 2.5, TOP - 16, 2.5); w.add(O.gov);
    O.fly = [0, 1].map(() => { const f = new Vox(); f.box(-1, -1, 0, 1, 1, 1, C.red, 1.0); const m = voxMesh(f, { size: 0.7 }); O.gov.add(m); return m; });
    const lv = new Vox(); lv.box(0, 0, 0, 6, 0, 1, 0xffd23f); lv.box(6, -2, 0, 6, 0, 1, 0xffd23f); O.latch = new THREE.Group(); O.latch.add(voxMesh(lv, { size: 0.6 })); O.latch.position.set(-RAILX + 1.5, TOP - 19, 3); w.add(O.latch);
    O.govRope = [rod(0.35, 0x444455, 0.6, 0.2), rod(0.35, 0x444455, 0.6, 0.2)]; O.govRope.forEach((r) => w.add(r));
    // the car
    O.car = new THREE.Group(); w.add(O.car);
    const cv = new Vox();
    cv.box(-8, 0, -6, 8, 0, 6, (x, z) => ((x + z) % 2 ? 0x3a3a48 : 0x44444f));
    cv.box(-8, 1, -6, 8, 16, -6, (x, y) => (y === 9 ? C.steel : x % 4 === 0 ? C.cab2 : C.cab));
    for (const sx of [-8, 8]) cv.box(sx, 1, -6, sx, 16, 5, (x, y, z) => (y === 9 ? C.steel : C.cab));
    cv.box(-8, 17, -6, 8, 17, 6, C.steel2); cv.box(-5, 16, -3, 5, 16, 3, 0xfff6d8, 1.6);
    cv.box(-7, 7, -5, 7, 7, -5, C.gold);
    cv.box(7, 6, 1, 7, 11, 3, 0x2a2a35); for (let k = 0; k < 4; k++) cv.set(7, 7 + k, 2, k === 1 ? 0xffd23f : 0xf4f4f4, k === 1 ? 1.4 : 0);
    for (const sx of [-8, 8]) cv.box(sx, 0, 6, sx, 17, 6, C.steel);
    // car frame: stiles + crosshead
    for (const sx of [-1, 1]) cv.box(sx * 9.5, -2, -1, sx * 9.5, 19, 0, 0x5a6070);
    cv.box(-10, 19, -1, 10, 20, 0, 0x5a6070); cv.box(-10, -3, -1, 10, -2, 0, 0x5a6070);
    cv.box(-1, 21, -1, 1, 21, 0, 0xffd23f);
    O.carMesh = voxMesh(cv, { center: [0, 0, 0] }); O.car.add(O.carMesh);
    // safety clamps (jaws either side of each rail, at the bottom of the frame)
    O.jaws = [];
    for (const sx of [-1, 1]) for (const side of [-1, 1]) {
      const jv = new Vox(); jv.box(0, 0, 0, 0, 2, 1, (x, y) => (y === 1 ? 0xff7a1a : 0xffb03a), 0); const m = voxMesh(jv); const g = new THREE.Group(); g.add(m);
      g.userData = { sx, side, base: sx * RAILX + side * 2.4 }; g.position.set(g.userData.base, -3, -0.5); O.car.add(g); O.jaws.push(g);
    }
    O.pax = voxChar({ size: 0.55, shirt: 0x3d7bd9, pants: 0x2e3550, hair: 0x2a1a12 });
    O.pax.root.position.set(-1, 1, 0); O.car.add(O.pax.root);
    O.notes = [];
    for (let i = 0; i < 5; i++) { const nv = new Vox(); nv.box(0, 0, 0, 1, 1, 0, 0x1b1640); nv.box(1, 1, 0, 1, 5, 0, 0x1b1640); nv.box(2, 4, 0, 3, 5, 0, 0x1b1640); const m = voxMesh(nv, { size: 0.5 }); O.car.add(m); O.notes.push(m); }
    // hoist cables (six) + the snapped ends
    O.cables = []; for (let i = 0; i < 6; i++) { const c = rod(0.38, 0x2e3240, 0.35, 0.8); w.add(c); O.cables.push(c); }
    O.stubs = []; for (let i = 0; i < 6; i++) { const c = rod(0.38, 0x2e3240, 0.35, 0.8); w.add(c); O.stubs.push(c); }
    O.sparks = vxParticles(w, 120, 0xffc040, 3.0, 0.35);
    O.alarm = vxParticles(w, 1, 0xff3030, 2.5, 1);
  }
  const cableX = (i) => (i - 2.5) * 1.1;
  // car height: speed integrated over time (pure), with a brake that stops it
  function carState(t) {
    if (t < T.inA) {  // hook: cruising down, snap, free fall, safeties catch
      const t0 = T.snapped, te = T.snapped + 0.5;
      if (t < t0) return { y: 70 - 2 * t, v: 2, brake: 0 };
      const y0 = 70 - 2 * t0;
      if (t < te) { const d = t - t0; return { y: y0 - 2 * d - 26 * d * d, v: 2 + 52 * d, brake: 0 }; }
      const d = te - t0, ye = y0 - 2 * d - 26 * d * d, ve = 2 + 52 * d, s = Math.min(t - te, 0.3), dec = ve / 0.3;
      return { y: ye - (ve * s - 0.5 * dec * s * s), v: Math.max(0, ve - dec * s), brake: 1 };
    }
    if (t < T.ifEver) return { y: 60, v: 0, brake: 0 };
    // over-speed: speeds up, governor trips, clamps decelerate to a stop
    let y = 60, v = 1.5, dt = 1 / 200;
    for (let s = T.ifEver; s < t; s += dt) {
      if (s < T.clamps) v = lerp(1.5, 20, rise(s, T.falls - 0.2, T.fast + 0.6)); else v = Math.max(0, v - 30 * dt);
      y -= v * dt;
    }
    return { y, v, brake: t > T.clamps ? 1 : 0 };
  }
  function animShaft(t, o = {}) {
    const cs = carState(t);
    O.car.position.set(0, cs.y, 0);
    const snapped = t >= T.snapped && t < T.inA;
    const P = O.pax;
    const panic = (snapped && t < T.panic + 0.6) || (t > T.falls && t < T.stop);
    const jit = panic ? (noise1(t * 25, 4) - 0.5) * 0.3 : 0;
    if (o.music) { const b = Math.sin(t * TAU * 1.1); P.pose({ head: [0, b * 0.15, b * 0.08], armL: [0, 0, -0.1 - Math.max(0, b) * 0.1], armR: [0, 0, 0.1 + Math.max(0, -b) * 0.1] }); P.root.position.y = 1 + Math.abs(b) * 0.2; }
    else if (panic) P.pose({ armL: [-2.9, 0, -0.5], armR: [-2.9, 0, 0.5], head: [-0.2 + jit, 0, jit], open: true });
    else P.pose({ head: [0, 0.2, 0] });
    P.root.rotation.y = o.music ? 0.2 : 0;
    // cables: intact, or snapped (upper ends whip up, car ends dangle)
    const top = TOP - 12 + 6;
    O.cables.forEach((c, i) => {
      const x = cableX(i), carTop = v3(x * 0.6, cs.y + 21, -0.5);
      if (snapped) {
        const k = clamp((t - T.snapped) / 0.8), endY = lerp(cs.y + 40, top - 6, ease.out(k)) + i;
        stick(c, v3(x, top, -0.5), v3(x + Math.sin(t * 18 + i) * 2 * (1 - k), endY, -0.5 + Math.cos(t * 15 + i) * (1 - k)));
        O.stubs[i].visible = true; stick(O.stubs[i], carTop, carTop.clone().add(v3(Math.sin(t * 9 + i * 2) * 2.5, 6 - Math.abs(Math.sin(t * 6 + i)) * 2, Math.cos(t * 7 + i) * 1.5)));
      } else {
        O.stubs[i].visible = false;
        const vis = o.solo == null || i === o.solo || o.soloK < 1;
        c.visible = vis; stick(c, carTop, v3(x, top, -0.5));
        c.material.emissive = c.material.emissive || new THREE.Color(); c.material.emissive.set(o.glow && o.glow(i) ? 0xffd23f : 0x000000); c.material.emissiveIntensity = o.glow ? o.glow(i) : 0;
        if (o.solo != null && i !== o.solo) c.scale.x = c.scale.y = Math.max(0.001, 1 - o.soloK);
      }
    });
    O.sheave.rotation.z = -carState(Math.max(0, t)).y * 0.2;
    // governor: spins with the car's speed; flyweights swing out when it's too fast; latch trips
    const spd = cs.v, ang = -t * (0.5 + spd * 0.5);
    O.gov.rotation.z = (t > T.inA ? -cs.y * 0.35 : ang);
    const fl = clamp((spd - 4) / 12);
    O.fly.forEach((m, i) => { const a = i * Math.PI; m.position.set(Math.cos(a) * lerp(1.6, 3.4, fl), Math.sin(a) * lerp(1.6, 3.4, fl), 1.4); });
    O.latch.rotation.z = rise(t, T.trips - 0.05, T.trips + 0.1) * (t > T.inA ? -0.7 : 0);
    const gp = O.gov.position;
    stick(O.govRope[0], v3(gp.x - 3.8, gp.y, gp.z), v3(gp.x - 3.8, -60, gp.z)); stick(O.govRope[1], v3(gp.x + 3.8, gp.y, gp.z), v3(gp.x + 3.8, -60, gp.z));
    // clamps squeeze the rails when braking
    O.jaws.forEach((g) => { const k = cs.brake ? 1 : 0; g.position.x = g.userData.base - g.userData.side * 1.2 * k; });
    // sparks off the rails while the brakes slide
    if (cs.brake && cs.v > 0.3) {
      for (let i = 0; i < 120; i++) { const sx = i % 2 ? 1 : -1, u = ((t * 6 + H1(i, 1)) % 1); O.sparks.userData.put(i, [sx * RAILX + sx * (u * 6 * H1(i, 2) - 1), cs.y - 3 + u * 6 - u * u * 14, 1 + u * 8 * H1(i, 3)], [0, 0, 0], 1 - u); }
      O.sparks.userData.count(120);
    } else O.sparks.userData.count(0);
    O.notes.forEach((m, i) => { const u = ((t * 0.35 + i / 5) % 1); m.visible = !!o.music; m.position.set(lerp(-6, 6, H1(i, 1)) + Math.sin(t * 2 + i) * 1.2, 4 + u * 11, 2 + H1(i, 2) * 2); m.scale.setScalar(Math.sin(u * Math.PI) * 1.2 + 0.001); m.rotation.z = Math.sin(t * 3 + i) * 0.3; });
    return cs;
  }

  // ------------------------------------------------------------ 1854 expo
  const UPX = 9;
  function buildExpo() {
    const w = world('expo', new THREE.Group()); w.position.copy(EX);
    const v = new Vox();
    // tiled exhibition floor
    for (let x = -46; x <= 46; x++) for (let z = -34; z <= 34; z++) { v.set(x, 0, z, (Math.floor(x / 3) + Math.floor(z / 3)) % 2 ? C.tile : C.tile2); v.set(x, -1, z, 0x7a6a50); }
    // iron-and-glass arches behind (the Crystal Palace)
    for (let x = -46; x <= 46; x++) for (let y = 1; y <= 64; y++) {
      const a = Math.hypot(x / 46, (y - 1) / 64); if (a > 1) continue;
      const rib = x % 8 === 0 || y % 9 === 0 || a > 0.95;
      v.set(x, y, -32, rib ? 0xeeeeee : (hash(x * 3 + y) < 0.5 ? 0x9fd0e0 : 0x8cc0d4), rib ? 0 : 0.55);
    }
    // the tower: two uprights with ratchet teeth on their inner faces, a top beam with a pulley
    for (const sx of [-1, 1]) {
      v.box(sx * UPX, 1, -1, sx * (UPX + 1), 44, 1, (x, y, z) => (hash(y * 3 + z) < 0.5 ? C.wood : C.wood2));
      for (let y = 2; y <= 42; y++) { const k = y % 3; if (k !== 2) v.set(sx * (UPX - 1), y, 0, C.steel2); if (k === 0) v.set(sx * (UPX - 2), y, 0, C.steel); }
      v.box(sx * UPX, 1, -4, sx * (UPX + 1), 3, 4, C.wood2);
    }
    v.box(-UPX - 2, 45, -2, UPX + 2, 47, 2, C.wood); v.box(-2, 44, -1, 2, 44, 1, C.dark);
    v.box(UPX + 2, 45, -1, 16, 46, 1, C.wood); v.box(15, 1, -2, 18, 4, 2, C.wood2); v.box(16, 5, 0, 17, 6, 0, C.dark);
    // banner + flags
    const bx = -15; v.box(bx - 1, 1, -24, bx - 1, 34, -24, 0x6a4a2a); v.box(bx + 1, 1, -24, bx + 1, 34, -24, 0x6a4a2a);
    for (const [fx, fc] of [[-36, 0xc0392b], [-22, 0x2e5aa8], [24, 0xc0392b], [38, 0x2e5aa8]]) { v.box(fx, 1, -28, fx, 40, -28, 0x6a5a4a); v.box(fx + 1, 34, -28, fx + 7, 39, -28, (x, y) => (y % 2 ? fc : 0xffffff)); }
    w.add(voxMesh(v));
    // platform: deck, side posts, crossbar, leaf spring on top, pawls at each side
    O.plat = new THREE.Group(); w.add(O.plat);
    const pv = new Vox();
    pv.box(-UPX + 3, 0, -5, UPX - 3, 1, 5, (x, y, z) => (z % 3 === 0 ? C.wood2 : C.wood));
    for (const sx of [-1, 1]) pv.box(sx * (UPX - 3), 2, -1, sx * (UPX - 3), 12, 0, C.oak);
    pv.box(-UPX + 3, 12, -1, UPX - 3, 12, 0, C.oak);
    for (const [x, z, c] of [[-4, -3, 0x8a5a30], [-1, -3, 0x9a6a3a], [-4, 0, 0x7a4a24]]) pv.box(x, 2, z, x + 2, 4, z + 2, c);
    O.platMesh = voxMesh(pv); O.plat.add(O.platMesh);
    const spv = new Vox(); for (let x = -5; x <= 5; x++) { const y = Math.round(3 * (1 - (x / 5) ** 2)); spv.box(x, y, -1, x, y, 0, 0x50505a); spv.box(x, y + 1, -1, x, y + 1, 0, 0x70707a); }
    O.spring = new THREE.Group(); O.spring.add(voxMesh(spv)); O.spring.position.set(0, 13, 0); O.plat.add(O.spring);
    O.pawls = [-1, 1].map((sx) => { const p = new Vox(); p.box(0, 0, -1, sx * 3, 1, 0, 0xffd23f); p.set(sx * 3, -1, -1, 0xffb03a); p.set(sx * 3, -1, 0, 0xffb03a); const g = new THREE.Group(); g.add(voxMesh(p)); g.position.set(sx * (UPX - 6), 12, 0); O.plat.add(g); g.userData.sx = sx; return g; });
    O.otis = voxChar({ size: 0.5, shirt: 0x2a2a35, pants: 0x2a2a35, hair: 0x3a2a20, beard: 0x3a2a20, belt: 0x2a2a35, badgeCol: 0xf4f4f4,
      hat: (h) => { h.box(-5, 8, -5, 4, 8, 4, 0x15151c); h.box(-4, 9, -4, 3, 15, 3, 0x15151c); h.box(-4, 9, -4, 3, 9, 3, 0x7a2020); } });
    O.otis.root.position.set(4, 2, -3); O.plat.add(O.otis.root);
    // rope: platform spring -> pulley -> side -> winch
    O.ropeA = rod(0.45, 0xc8a870, 0.9, 0); O.ropeB = rod(0.45, 0xc8a870, 0.9, 0); O.ropeC = rod(0.45, 0xc8a870, 0.9, 0); w.add(O.ropeA, O.ropeB, O.ropeC);
    // axe man
    O.axeMan = voxChar({ size: 0.5, shirt: 0xa83a2a, pants: 0x4a3a2a, hair: 0x5a3a20, hat: (h) => { h.box(-5, 7, -5, 4, 7, 4, 0x6a4a2a); h.box(-4, 8, -4, 3, 9, 3, 0x6a4a2a); } });
    O.axeMan.root.position.set(20.5, 1, 2.5); O.axeMan.root.rotation.y = -Math.PI / 2 - 0.3; w.add(O.axeMan.root);
    const av = new Vox(); av.box(0, -14, 0, 0, 0, 0, 0x8a5a30); av.box(-1, -15, -3, 1, -13, 0, 0xc8ccd8); av.box(0, -15, -4, 0, -13, -4, 0xffffff);
    const axe = voxMesh(av, { size: 0.5 }); axe.position.set(0, -4, 0); axe.rotation.x = -Math.PI / 2; O.axeMan.armR.add(axe);
    // crowd
    O.crowd = [];
    const outfits = [[0x2e3a5a, 0x15151c, 'top'], [0x7a2a3a, 0x2a2a35, 'bonnet'], [0x3a5a3a, 0x3a2a20, 'cap'], [0x5a3a6a, 0x2a2a35, 'bonnet'], [0x6a5a3a, 0x15151c, 'top'], [0x2a4a6a, 0x3a2a20, 'cap']];
    for (let i = 0; i < 16; i++) {
      const [shirt, hatc, kind] = outfits[i % outfits.length];
      const hat = kind === 'top' ? (h) => { h.box(-5, 8, -5, 4, 8, 4, hatc); h.box(-4, 9, -4, 3, 13, 3, hatc); } : kind === 'bonnet' ? (h) => { h.box(-5, 3, -5, 4, 8, 4, 0xf0e0c8); h.box(-5, 8, -5, 4, 9, 2, 0xf0e0c8); h.box(-4, 4, 4, 3, 4, 4, 0xc04060); } : (h) => { h.box(-4, 8, -4, 3, 9, 3, hatc); h.box(-4, 8, 4, 3, 8, 6, hatc); };
      const ch = voxChar({ size: 0.5, shirt, pants: kind === 'bonnet' ? shirt : 0x2e2e3a, hair: [0x3a2a20, 0x8a5a30, 0x1a1a1a][i % 3], hat });
      const row = i < 8 ? 0 : 1, col = i % 8;
      const a = lerp(-1.55, -0.4, (col + row * 0.5) / 7.5), r = 18 + row * 6 + H1(i, 2) * 2;
      ch.root.position.set(Math.sin(a) * r, 1, Math.cos(a) * r - 1);
      ch.root.rotation.y = Math.atan2(-ch.root.position.x, -ch.root.position.z); w.add(ch.root); O.crowd.push(ch);
    }
    O.dust = vxParticles(w, 60, 0xf4e6c0, 0.9, 0.35);
    O.chips = vxParticles(w, 30, 0xffe8a0, 2.2, 0.4);
    O.hats = vxParticles(w, 10, 0x15151c, 0, 0.9);
  }
  const PLAT_TOP = 30;
  function platY(t) {
    const up = lerp(2, PLAT_TOP, rise(t, T.stood - 0.2, T.order + 0.2));
    if (t < T.whack) return up;
    // slow-motion drop of "a few inches" while the narration hangs on it, then a hard stop
    return up - 1.6 * ease.in(clamp((t - T.whack - 0.1) / (T.stopped - T.whack - 0.1))) - (t > T.stopped ? Math.sin(clamp((t - T.stopped) / 0.3) * Math.PI) * -0.25 : 0);
  }
  function animExpo(t, o = {}) {
    const y = platY(t), cut = t > T.whack;
    O.plat.position.set(0, y, 0);
    const caught = t > T.stopped - 0.05;
    const sk = cut ? (caught ? 0.12 : 0.15 + 0.85 * rise(t, T.whack, T.whack + 0.4)) : 1;  // the spring flattens when the rope goes slack
    O.spring.scale.set(1, lerp(0.25, 1, cut ? (caught ? 0 : 1 - rise(t, T.whack, T.whack + 0.6)) : 1), 1);
    void sk;
    const out = cut ? rise(t, T.whack, T.whack + 0.6) : 0;
    O.pawls.forEach((g) => { g.position.x = g.userData.sx * lerp(UPX - 6, UPX - 4.2, out); });
    // Otis: arm up "cut the rope", then a bow
    const O2 = O.otis, bow = rise(t, T.stopped + 0.3, T.stopped + 0.7) * fall(t, T.today - 0.4, T.today);
    O2.root.rotation.y = 0.2;
    if (t > T.cut - 0.2 && t < T.whack + 0.3) O2.pose({ armR: [-2.9, 0, 0.3], head: [-0.15, 0, 0] });
    else O2.pose({ hips: [bow * 0.75, 0, 0], armL: [0, 0, -0.1], armR: [-bow * 0.6, 0, 0.6 * bow + 0.1], head: [-0.1, 0, 0] });
    // axe man swings
    const sw = t < T.whack - 0.35 ? rise(t, T.order, T.order + 0.4) * -2.9 : lerp(-2.9, -0.7, prog(t, T.whack - 0.12, T.whack, ease.in));
    O.axeMan.pose({ armR: [sw, 0, 0.2], armL: [sw * 0.9, 0, -0.2], hips: [t > T.whack - 0.12 && t < T.whack + 0.6 ? 0.25 : 0, 0, 0] });
    // ropes
    const springTop = v3(0, y + 14.2, 0), pul = v3(0, 44, 0), side = v3(16.5, 46, 0), winch = v3(16.5, 6, 0);
    stick(O.ropeA, springTop, pul.clone().add(v3(0, 0.4, 0))); stick(O.ropeB, pul.clone().add(v3(0, 1.6, 0)), side);
    if (!cut) stick(O.ropeC, side, winch);
    else { const k = ease.out(clamp((t - T.whack) / 0.7)); stick(O.ropeC, side, v3(16.5 + Math.sin(t * 20) * 1.5 * (1 - k), lerp(10, 44, k), Math.cos(t * 17) * (1 - k))); }
    burst(O.chips, t, T.whack, v3(16.5, 10, 0.5), { speed: 18, grav: 25, life: 0.9, up: 0.6, scale: 0.8 });
    // crowd: watching, gasp (slow motion), cheer
    O.crowd.forEach((ch, i) => {
      const gasp = cut && !caught, cheer = caught, ph = t * 9 + i * 1.7;
      if (cheer) ch.pose({ armL: [-2.6 + Math.sin(ph) * 0.4, 0, -0.4], armR: [-2.6 - Math.sin(ph) * 0.4, 0, 0.4], open: true, head: [-0.25, 0, 0] });
      else if (gasp) ch.pose({ armL: [-1.8, 0, -0.6], armR: [-1.8, 0, 0.6], open: true, head: [-0.3, 0, 0] });
      else ch.pose({ head: [-0.3 + Math.sin(t + i) * 0.05, 0, 0] });
      ch.root.position.y = 1 + (cheer ? Math.abs(Math.sin(ph * 0.5)) * 1.2 : 0);
    });
    // top hats tossed in the air on the cheer
    burst(O.hats, t, T.stopped + 0.1, v3(-6, 6, 18), { speed: 16, grav: 20, life: 1.6, up: 1.2, spread: 0.5, scale: 1.4 });
    riseField(O.dust, t, [-30, 30, -20, 20, 2, 50], 0.6, { speed: 0.8, size: 0.35, wobble: 3 });
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      cable: q('cable'), snapped: q('snapped'), panic: q('panic'), inA: q('In 1854'), y1854: q('1854'), man: q('a man'), otis: q('Elisha Otis'), stood: q('stood'), platform: q('platform'),
      crowd: q('crowd'), order: q('order'), cut: q('Cut the rope'), whack: q('Whack'), dropped: q('dropped'), inches: q('inches'), stopped: q('stopped'),
      steel: q('Steel teeth'), sprang: q('sprang'), bit: q('bit into'), rails: q('rails'), today: q('Today'), safer: q('safer'), several: q('several'), cables: q('steel cables'),
      each: q('each one'), whole: q('whole car'), itself: q('itself'), ifEver: q('And if it'), falls: q('falls'), fast: q('fast'), spinning: q('spinning wheel'), top: q('up top'),
      trips: q('trips'), brakes: q('brakes'), clamps: q('Clamps'), grab: q('grab'), stop: q('Stop'), so: q('So the scariest'), scariest: q('scariest'), music: q('music'),
    });
    buildShaft(); buildExpo();
  };

  // ------------------------------------------------------------ HUD: lift floor display / year
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    if (h.year) chip(ctx, 'YEAR', h.year, 50, 170, { w: 300, h: 120, size: 62, color: '#ffe0a0' });
    else {
      const fl = Math.max(1, Math.floor((h.y + 40) / 20) + 1), x = 50, y = 170, w = 300, hh = 130, down = h.v > 0.5;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.roundRect(x + 6, y + 14, w, hh, 26); ctx.fill();
      ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y + 8, w, hh, 26); ctx.fill();
      ctx.fillStyle = '#120e24'; ctx.beginPath(); ctx.roundRect(x, y, w, hh, 26); ctx.fill();
      ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.beginPath(); ctx.roundRect(x, y, w, hh + 8, 26); ctx.stroke();
      const hot = h.v > 8 ? (Math.sin(t * 24) > 0 ? '#ff4d6d' : '#ff9a3f') : '#ffb03a';
      ctx.save(); ctx.shadowColor = hot; ctx.shadowBlur = 24; ctx.fillStyle = hot; ctx.font = `400 84px '${UI.font}'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(fl), x + 190, y + hh / 2 + 4);
      if (down) { ctx.beginPath(); const ax = x + 72, ay = y + hh / 2 + 4 + ((t * 3) % 1) * 10 - 5; ctx.moveTo(ax - 26, ay - 16); ctx.lineTo(ax + 26, ay - 16); ctx.lineTo(ax, ay + 20); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  };

  // ------------------------------------------------------------ scenes
  const shaftBase = (cs, t) => ({ world: 'shaft', bg: ['#141a33', '#2a3560'], bgGlow: 0.3, hemi: [0xdfe8ff, 0x303850, 0.8], sun: { dir: v3(0.35, 0.9, 0.8), color: 0xfff2e0, i: 1.9 }, shadowAt: v3(0, cs.y + 8, 0), shadowR: 40, exposure: 0.85, bloom: 0.6, hud: { show: 1, y: cs.y, v: cs.v } });
  const carCam = (cs, p, l, fov = 36) => ({ pos: v3(p[0], cs.y + p[1], p[2]), look: v3(l[0], cs.y + l[1], l[2]), fov });
  const expoBase = { world: 'expo', bg: ['#b89a6a', '#f4e2c0'], bgGlow: 0.4, hemi: [0xfff0d8, 0x6a5a40, 0.85], sun: { dir: v3(-0.4, 1, 0.7), color: 0xffe8c0, i: 2.0 }, shadowAt: at(EX, 0, 0, 4), shadowR: 50, exposure: 0.85, bloom: 0.5, tint: 0xffe4b8, sat: 0.55, hud: { show: 1, year: '1854' } };

  VXKIT.scenes.hook = {
    frame(sc, t) {
      const cs = animShaft(t);
      const ex = rise(t, T.snapped - 0.1, T.snapped + 0.6);
      const cam = camLerp(carCam(cs, [16, 22, 46], [0, 12, 0]), carCam(cs, [10, 26, 62], [0, 14, 0], 40), ex);
      const hit = t > T.snapped + 0.5 && t < T.snapped + 0.8;
      return { ...shaftBase(cs, t), cam, focus: v3(0, cs.y + 10, 0), aperture: 8, shake: (t > T.snapped && t < T.snapped + 0.15 ? 1.5 : 0) + (hit ? 2 : 0), tint: t > T.snapped && t < T.panic + 0.6 && Math.sin(t * 14) > 0 ? 0xffc0c0 : 0xffffff, flash: t > T.snapped && t < T.snapped + 0.06 ? 0.4 : 0 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'SNAP!', t, T.snapped - 0.05, { y: 560, size: 200, color: '#ff4d6d', until: T.panic - 0.05 });
      badge(ctx, "DON'T PANIC", t, T.panic - 0.05, { y: 560, bg: '#5fe08a', edge: '#2a9a55', until: sc.T.end + 0.1, size: 110 });
      speedLines(ctx, t, rise(t, T.snapped, T.snapped + 0.2) * fall(t, T.snapped + 0.5, T.snapped + 0.7), { alpha: 0.5 });
    },
    sfx(sc, S) { S('hum', 0, { gain: -14, dur: T.snapped }); S('snap', T.snapped - 0.05, { gain: -4 }); S('fallS', T.snapped + 0.05, { gain: -10 }); S('screech', T.snapped + 0.45, { gain: -6 }); S('clunk', T.snapped + 0.8, { gain: -6 }); S('pin', T.panic); },
    review: (sc) => [0.6, T.snapped + 0.3, T.panic + 0.4],
  };

  VXKIT.scenes.otis = {
    frame(sc, t) {
      animExpo(t);
      const y = platY(t);
      const cam = camPath(t, [[0, camAt(EX, [26, 36, 100], [0, 22, 0])], [T.otis - 0.2, camAt(EX, [16, y + 12, 32], [3, y + 7, 1])], [T.stood, camAt(EX, [30, 30, 96], [0, 22, 4])], [T.crowd - 0.3, camAt(EX, [-10, 12, 78], [-4, 22, 0])]], 0.9);
      return { ...expoBase, cam: drift(cam, t, 0.6), focus: cam.look, aperture: 7 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, O.otis.head.localToWorld(v3(0, 8, 0)), 'ELISHA OTIS', t, T.otis, { side: -1, dx: 160, dy: -220, color: '#ffd23f', until: T.crowd });
      badge(ctx, 'NEW YORK, 1854', t, T.y1854 - 0.1, { y: 520, bg: '#c8901a', edge: '#7a5210', until: T.otis - 0.1, size: 100 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('crowdS', T.y1854, { gain: -18, dur: 6 }); S('pin', T.otis); S('creak', T.stood, { gain: -12 }); S('pin', T.crowd, { gain: -12 }); S('stamp', T.order, { gain: -14 }); },
    review: (sc) => [T.y1854 + 0.4, T.otis + 0.3, T.crowd + 0.4],
  };

  VXKIT.scenes.cut = {
    frame(sc, t) {
      animExpo(t);
      const y = platY(t), slow = t > T.whack + 0.1 && t < T.stopped;
      const cam = camPath(t, [[0, camAt(EX, [6, y + 6, 30], [2, y + 6, 0])], [T.whack - 0.4, camAt(EX, [34, 16, 34], [16, 12, 0]), 0.3], [T.whack + 0.25, camAt(EX, [8, y + 2, 52], [0, y + 4, 0]), 0.5], [T.stopped - 0.1, camAt(EX, [14, y - 2, 74], [0, y - 4, 6]), 0.25]]);
      return { ...expoBase, cam, focus: cam.look, aperture: 7, sat: slow ? 0.25 : 0.55, shake: (t > T.whack && t < T.whack + 0.15 ? 0.8 : 0) + (t > T.stopped && t < T.stopped + 0.3 ? 1.4 : 0), flash: t > T.stopped && t < T.stopped + 0.05 ? 0.35 : 0, vig: slow ? 0.55 : 0.32 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'CUT THE ROPE!', t, T.cut, { y: 520, size: 120, color: '#ffd23f', until: T.whack - 0.05 });
      slam(ctx, 'WHACK!', t, T.whack, { y: 520, size: 190, color: '#ff4d6d', until: T.dropped + 0.2 });
      if (t > T.dropped && t < T.stopped) { ctx.save(); ctx.globalAlpha = 0.85 * pop(t, T.dropped, 0.3); gameText(ctx, 'SLOW-MO', W / 2, 320, 60, '#ffffff', { depth: 3 }); ctx.restore(); }
      badge(ctx, 'A FEW INCHES', t, T.inches - 0.1, { y: 520, bg: '#c8901a', edge: '#7a5210', until: T.stopped - 0.05, size: 100 });
      slam(ctx, 'STOPPED!', t, T.stopped, { y: 520, size: 160, color: '#5fe08a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('stamp', T.cut, { gain: -14 }); S('axe', T.whack - 0.02, { gain: -4 }); S('gasp', T.whack + 0.2, { gain: -10 }); S('slowmo', T.dropped - 0.1, { gain: -10, dur: 2 }); S('creak', T.inches - 0.2, { gain: -12 }); S('pin', T.inches - 0.1, { gain: -14 }); S('clunk', T.stopped - 0.03, { gain: -4 }); S('cheer', T.stopped + 0.15, { gain: -12, dur: 2.5 }); },
    review: (sc) => [T.cut + 0.3, T.whack + 0.1, T.inches + 0.3, T.stopped + 0.3],
  };

  VXKIT.scenes.teeth = {
    frame(sc, t) {
      animExpo(t);
      const y = platY(t);
      const cam = camPath(t, [[0, camAt(EX, [4, y + 22, 80], [0, y + 12, 0], 32)], [T.sprang - 0.2, camAt(EX, [-5, y + 15, 42], [-6.5, y + 12, 0], 32)]], 0.8);
      return { ...expoBase, cam: drift(cam, t, 0.3), focus: cam.look, aperture: 6, sat: 0.7 };
    },
    ui(ctx, sc, t) {
      const y = platY(t);
      pin3d(ctx, at(EX, 0, y + 15, 0.5), 'SPRING', t, sc.T.at + 0.15, { side: 1, dx: 120, dy: -240, color: '#ffd23f', until: T.bit - 0.1 });
      pin3d(ctx, at(EX, -UPX + 1.5, y + 12.5, 0.5), 'STEEL TEETH', t, T.bit, { side: 1, dx: 220, dy: -330, color: '#7fdcff', until: sc.T.end + 0.1 });
      badge(ctx, 'CHOMP!', t, T.bit, { y: 1580, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 110, rot: 0.05 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.12); S('spring', T.sprang - 0.05, { gain: -8 }); S('clunk', T.bit, { gain: -8 }); S('pin', T.bit + 0.05); },
    review: (sc) => [sc.T.at + 0.5, T.bit + 0.3],
  };

  VXKIT.scenes.cables = {
    frame(sc, t) {
      const glow = (i) => rise(t, T.cables + i * 0.12, T.cables + i * 0.12 + 0.2) * fall(t, T.each - 0.1, T.each + 0.2) * 0.9 + (i === 2 ? rise(t, T.each, T.each + 0.3) * 1.2 : 0);
      const soloK = rise(t, T.each + 0.1, T.whole);
      const cs = animShaft(t, { glow, solo: 2, soloK });
      const cam = camPath(t, [[0, carCam(cs, [24, 24, 70], [0, 12, 0])], [T.several - 0.3, carCam(cs, [10, 34, 52], [0, 26, 0])], [T.each - 0.2, carCam(cs, [18, 26, 84], [0, 20, 0], 40)]], 0.9);
      return { ...shaftBase(cs, t), cam: drift(cam, t, 0.6), focus: cam.look, aperture: 7 };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'EVEN SAFER', t, T.safer - 0.1, { y: 520, size: 130, color: '#5fe08a', until: T.several });
      badge(ctx, 'SEVERAL CABLES', t, T.cables - 0.1, { y: 520, bg: '#4db8ff', edge: '#1f6fb5', until: T.each - 0.1, size: 100 });
      badge(ctx, 'ONE = WHOLE CAR', t, T.whole - 0.15, { y: 520, bg: '#ffd23f', edge: '#c8901a', until: sc.T.end + 0.1, size: 100, color: UI.ink });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('hum', sc.T.at, { gain: -18, dur: 7 }); S('stamp', T.safer, { gain: -14 }); for (let i = 0; i < 6; i++) S('pin', T.cables + i * 0.12, { gain: -14 }); S('ding', T.whole, { gain: -8 }); },
    review: (sc) => [T.safer + 0.3, T.cables + 0.6, T.itself],
  };

  VXKIT.scenes.brake = {
    frame(sc, t) {
      const cs = animShaft(t);
      const gp = O.gov.position;
      const govCam = { pos: gp.clone().add(v3(10, -4, 26)), look: gp.clone().add(v3(1, -2, 0)), fov: 36 };
      const cam = camPath(t, [[0, carCam(cs, [18, 20, 60], [0, 10, 0])], [T.spinning - 0.25, govCam, 0.35], [T.clamps - 0.25, carCam(cs, [26, 2, 34], [8, -1, 0], 40), 0.3], [T.stop - 0.6, carCam(cs, [16, 18, 66], [0, 10, 0]), 0.8]]);
      const sliding = cs.brake && cs.v > 0.3;
      return { ...shaftBase(cs, t), cam, focus: cam.look, aperture: 7, shake: clamp(cs.v / 20) * 0.5 + (sliding ? 0.8 : 0), bloom: sliding ? 0.95 : 0.6 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'TOO FAST!', t, T.fast - 0.1, { y: 520, bg: '#ff4d6d', edge: '#a3173a', until: T.spinning - 0.2, size: 120 });
      pin3d(ctx, O.gov.position.clone(), 'SPEED WHEEL', t, T.spinning, { side: 1, dx: 140, dy: -260, color: '#ffd23f', until: T.clamps - 0.25 });
      badge(ctx, 'TRIP!', t, T.trips, { y: 1580, bg: '#ffd23f', edge: '#c8901a', until: T.clamps - 0.25, size: 120, color: UI.ink });
      badge(ctx, 'CLAMP!', t, T.clamps, { y: 520, bg: '#ff8a3f', edge: '#b5501f', until: T.stop - 0.05, size: 130, rot: 0.05 });
      slam(ctx, 'STOP.', t, T.stop, { y: 520, size: 190, color: '#5fe08a', until: sc.T.end + 0.1 });
      speedLines(ctx, t, clamp((carState(t).v - 8) / 12) * (t < T.spinning - 0.25 || t > T.clamps - 0.25 ? 1 : 0), { alpha: 0.4 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('fallS', T.falls, { gain: -12 }); S('whir', T.spinning - 0.2, { gain: -8 }); S('clunk', T.trips, { gain: -10 }); S('screech', T.clamps - 0.03, { gain: -4 }); S('clunk', T.stop - 0.4, { gain: -8 }); S('stamp', T.stop, { gain: -12 }); },
    review: (sc) => [T.fast + 0.3, T.spinning + 0.4, T.clamps + 0.3, T.stop + 0.3],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      const cs = animShaft(t, { music: true });
      const k = rise(t, T.music - 0.3, DURATION - 0.05);
      const cam = camLerp(carCam(cs, [8, 12, 38], [-1, 9, 0], 38), carCam(cs, [16, 22, 46], [0, 12, 0]), ease.inOutSine(k));
      return { ...shaftBase(cs, t), cam, focus: v3(0, cs.y + 9, 0), aperture: 7, hud: { show: fall(t, sc.T.at + 0.5, sc.T.at + 0.9), y: cs.y, v: 0 } };
    },
    ui(ctx, sc, t) { badge(ctx, 'THE SCARIEST THING...', t, T.scariest - 0.1, { y: 520, bg: '#c77dff', edge: '#7a3fb5', until: T.music - 0.05, size: 84 }); slam(ctx, 'THE MUSIC', t, T.music - 0.1, { y: 520, size: 150, color: '#ff7fae', until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('muzak', sc.T.at + 0.1, { gain: -10, dur: 4 }); S('pin', T.scariest - 0.1, { gain: -12 }); S('ding', T.music + 0.1, { gain: -8 }); },
    review: (sc) => [T.scariest + 0.2, T.music + 0.3, DURATION - 0.05],
  };
})();
