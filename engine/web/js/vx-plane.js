// "Why Plane Windows Are Never Square" (shorts/plane-windows): voxel game diorama.
// Worlds: sky    a voxel jet airliner over drifting voxel clouds (front and back halves split for the 1954 break-up)
//         panel  a metal skin panel (instanced cells) with a round and a square window; a live stress heat map, stress
//                lines flowing around the holes, a crack growing from the square corner, the panel ripping open, and
//                the square corners being rounded off
//         cabin  a fuselage cross-section that puffs up like a balloon every flight
'use strict';

(() => {
  const SKYW = v3(0, 0, 0), PAN = v3(300, 0, 0), CAB = v3(600, 0, 0);
  const C = { silver: 0xdfe4ec, silver2: 0xcbd2dd, belly: 0xa9b1be, stripe: 0x2c5fbf, stripe2: 0x1f4a9a, glass: 0x10203a, warm: 0xffd59a, tail: 0xc8323c, engine: 0x8a93a3, dark: 0x2a2f3b };
  const T = {}, O = {};

  // ------------------------------------------------------------ the airliner (voxel size 0.5; nose toward +x)
  function buildPlane() {
    const front = new Vox(), back = new Vox(), SPLIT = 6;
    const put = (x, y, z, c, g = 0) => (x >= SPLIT ? front : back).set(x, y, z, c, g);
    const R0 = 12;
    const radius = (x) => (x > 50 ? R0 * Math.sqrt(Math.max(0, 1 - ((x - 50) / 18) ** 2)) : x < -46 ? lerp(R0, 4, (-46 - x) / 24) : R0);
    const lift = (x) => (x < -46 ? ((-46 - x) / 24) * 7 : 0);
    const isWin = (x, y) => { if (x < -42 || x > 46) return false; const lx = ((x % 7) + 7) % 7; if (lx > 3) return false; if (y < 0 || y > 5) return false; return !((y === 0 || y === 5) && (lx === 0 || lx === 3)); };
    for (let x = -70; x <= 68; x++) {
      const r = radius(x), cy = lift(x); if (r < 0.5) continue;
      const R = Math.ceil(r) + 1;
      for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) {
        const d = Math.hypot(y, z); if (d > r + 0.5 || d < r - 1.6) continue;
        let c = y > -3 ? (hash(x * 3 + y * 7 + z) < 0.5 ? C.silver : C.silver2) : C.belly;
        if (y >= 6 && y <= 7) c = C.stripe; if (y === -2 || y === -3) c = C.stripe2;
        let g = 0;
        if (Math.abs(z) > 8 && isWin(x, y)) { c = C.warm; g = 1.25; }
        if (x > 56 && x < 62 && y >= 3 && y <= 6 && Math.abs(z) > 4) { c = C.glass; g = 0; }
        put(x, y + cy, z, c, g);
      }
    }
    // wings (swept, slight dihedral) + engine pods
    for (let s of [-1, 1]) for (let zz = 10; zz <= 62; zz++) {
      const le = 18 - (zz - 10) * 0.55, chord = lerp(26, 9, (zz - 10) / 52), y = -6 + (zz - 10) * 0.1;
      for (let x = Math.round(le - chord); x <= Math.round(le); x++) for (let k = 0; k < 2; k++) put(x, Math.round(y) + k, s * zz, x > le - 2 ? C.silver2 : zz > 58 ? C.tail : C.silver);
    }
    for (const s of [-1, 1]) for (const zz of [24, 40]) {
      const le = 18 - (zz - 10) * 0.55 + 4;
      for (let x = Math.round(le - 16); x <= Math.round(le); x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) {
        if (y * y + z * z > 10) continue;
        put(x, -10 + y, s * zz + z, x >= le - 1 ? (y * y + z * z < 5 ? C.dark : C.silver2) : C.engine);
      }
    }
    // tail fin + stabilisers
    for (let y = 8; y <= 34; y++) { const x1 = -60 + (y - 8) * -0.5, x0 = x1 - lerp(16, 7, (y - 8) / 26); for (let x = Math.round(x0); x <= Math.round(x1); x++) put(x, y, 0, y > 26 ? C.tail : C.silver); }
    for (const s of [-1, 1]) for (let zz = 3; zz <= 24; zz++) { const x1 = -60 - (zz - 3) * 0.4; for (let x = Math.round(x1 - lerp(11, 5, zz / 24)); x <= Math.round(x1); x++) put(x, 9, s * zz, C.silver2); }
    const o = { size: 0.5, rough: 0.35, metal: 0.25 };
    const g = new THREE.Group(), F = voxMesh(front, o), B = voxMesh(back, o);
    const pf = new THREE.Group(), pb = new THREE.Group(); pf.position.x = SPLIT * 0.5; F.position.x = -SPLIT * 0.5; pf.add(F); pb.position.x = SPLIT * 0.5; B.position.x = -SPLIT * 0.5; pb.add(B);
    g.add(pf, pb);
    return { g, front: pf, back: pb };
  }

  function cloud(seed, w = 20) {
    const v = new Vox();
    for (let i = 0; i < 7; i++) { const x = (H1(i, seed) - 0.5) * w, z = (H1(i, seed + 3) - 0.5) * w * 0.5, r = 3 + H1(i, seed + 5) * 4; v.sphere(Math.round(x), Math.round(r * 0.4), Math.round(z), r, (x2, y) => (y > 2 ? 0xffffff : y > -1 ? 0xf1f4fb : 0xd9e0ee), 0, 0.7); }
    return voxMesh(v, { jitter: 0.03, shadow: false });
  }

  function buildSky() {
    const w = world('sky', new THREE.Group());
    const P = buildPlane(); w.add(P.g); O.plane = P;
    O.clouds = [];
    for (let i = 0; i < 16; i++) { const c = cloud(i * 11, 16 + H1(i, 9) * 18); c.userData = { x0: H1(i, 1), y: -26 + H1(i, 2) * 14 - (i % 3 === 0 ? 10 : 0), z: -60 + H1(i, 3) * 120 - 20, s: 0.7 + H1(i, 4) * 0.8 }; w.add(c); O.clouds.push(c); }
    O.debris = vxParticles(w, 120, C.silver, 0, 0.9); tintParticles(O.debris, [C.silver, C.silver2, C.belly, C.stripe, C.warm]);
    O.sparks = vxParticles(w, 60, 0xffa040, 2.4, 0.5);
    O.smoke = vxParticles(w, 90, 0x3a3d48, 0, 2.2);
    O.wind = vxParticles(w, 40, 0xffffff, 0.9, 0.3);
  }
  const CLOUD_L = 400;
  let cloudSpeed = 60;
  function animSky(t) {
    for (const c of O.clouds) {
      const u = c.userData, x = ((((u.x0 * CLOUD_L - t * cloudSpeed * (0.8 + u.s * 0.2)) % CLOUD_L) + CLOUD_L) % CLOUD_L) - CLOUD_L / 2;
      c.position.set(x, u.y, u.z); c.scale.setScalar(u.s);
    }
    // wind streaks past the fuselage
    for (let i = 0; i < 40; i++) { const per = 0.5, lt = ((t / per + H1(i, 1)) % 1); O.wind.userData.put(i, [lerp(50, -60, lt), lerp(-8, 12, H1(i, 2)), lerp(-14, 14, H1(i, 3))], [0, 0, 0], [6, 0.3, 0.3]); }
    O.wind.userData.count(40);
  }
  function planePose(t, brk) {
    const P = O.plane, bob = Math.sin(t * 1.3) * 0.5;
    P.g.position.set(0, bob, 0); P.g.rotation.set(Math.sin(t * 0.9) * 0.03, 0, Math.sin(t * 0.7) * 0.02);
    const k = Math.max(0, brk);
    P.front.position.set(3 + k * 14 + k * k * 6, -k * k * 22, k * 3); P.front.rotation.set(k * 0.3, 0, -k * 0.55);
    P.back.position.set(3 - k * 8, -k * k * 30, -k * 2); P.back.rotation.set(-k * 0.2, k * 0.2, k * 0.75);
  }

  // ------------------------------------------------------------ the skin panel
  const PW = 22, PH = 20;                       // half extents in cells
  const HOLES = [{ x: -11, y: 2, hw: 5.5, hh: 7.5 }, { x: 11, y: 2, hw: 5.5, hh: 7.5 }];
  function hwAt(h, r, y) {                       // half width of a rounded-rect hole at height y (0 outside)
    const ay = Math.abs(y); if (ay > h.hh) return 0;
    if (ay <= h.hh - r) return h.hw;
    const dy = ay - (h.hh - r); return h.hw - r + Math.sqrt(Math.max(0, r * r - dy * dy));
  }
  function insideHole(h, r, x, y) { const dx = Math.max(Math.abs(x) - (h.hw - r), 0), dy = Math.max(Math.abs(y) - (h.hh - r), 0); return r > 0 ? dx * dx + dy * dy <= r * r : Math.abs(x) <= h.hw && Math.abs(y) <= h.hh; }
  function distHole(h, r, x, y) {                // distance from (x, y) (relative to the hole) to its edge, outside only
    const dx = Math.max(Math.abs(x) - (h.hw - r), 0), dy = Math.max(Math.abs(y) - (h.hh - r), 0); return Math.max(0, Math.hypot(dx, dy) - r);
  }
  function buildPanel() {
    const w = world('panel', new THREE.Group()); w.position.copy(PAN);
    const n = (2 * PW + 1) * (2 * PH + 1);
    O.cells = new THREE.InstancedMesh(new THREE.BoxGeometry(0.96, 0.96, 1.4), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38, metalness: 0.35 }), n);
    O.cells.frustumCulled = false; O.cells.castShadow = true; O.cells.receiveShadow = true; w.add(O.cells);
    O.cellXY = [];
    for (let x = -PW; x <= PW; x++) for (let y = -PH; y <= PH; y++) O.cellXY.push([x, y]);
    for (let i = 0; i < n; i++) O.cells.setColorAt(i, new THREE.Color(1, 1, 1));
    // frame, rivets and a cabin wall behind (so the holes read as windows)
    const v = new Vox();
    for (let x = -PW - 2; x <= PW + 2; x++) for (let y = -PH - 2; y <= PH + 2; y++) if (Math.abs(x) > PW || Math.abs(y) > PH) v.set(x, y, 0, 0x59606e);
    for (let x = -PW; x <= PW; x += 3) { v.set(x, PH - 1, 1, 0x9aa3b2); v.set(x, -PH + 1, 1, 0x9aa3b2); }
    for (let y = -PH; y <= PH; y += 3) { v.set(-PW + 1, y, 1, 0x9aa3b2); v.set(PW - 1, y, 1, 0x9aa3b2); v.set(0, y, 1, 0x9aa3b2); }
    w.add(voxMesh(v, { rough: 0.5, metal: 0.2 }));
    const back = new Vox();
    for (const h of HOLES) back.box(h.x - 8, h.y - 10, -8, h.x + 8, h.y + 10, -8, (x, y) => (Math.abs(y - h.y) < 3 ? 0x7fb6ff : 0x5c8fe0), 0.9);
    O.windowsBack = voxMesh(back); w.add(O.windowsBack);
    // crack path from the square window's top-right corner to the panel's edge
    const sq = HOLES[1]; O.crack = [];
    let cx = sq.x + sq.hw + 0.5, cy = sq.y + sq.hh + 0.5;
    while (cx < PW + 1 && cy < PH + 1) { O.crack.push([Math.round(cx), Math.round(cy)]); cx += 0.55 + H1(O.crack.length, 7) * 0.5; cy += 0.45 + (H1(O.crack.length, 8) - 0.35) * 0.9; }
    O.crackSet = new Map(O.crack.map(([x, y], i) => [x + ',' + y, i]));
    O.flow = vxParticles(w, 280, 0x7ff0ff, 1.6, 0.42);
    O.rip = vxParticles(w, 90, 0xb9c1cc, 0, 0.8); tintParticles(O.rip, [0xb9c1cc, 0xdfe4ec, 0xff8a3d]);
    O.cspark = vxParticles(w, 30, 0xffb050, 2.6, 0.35);
    const lamp = new THREE.PointLight(0xff6a3d, 0, 40, 2); lamp.position.set(sq.x + 7, sq.y + 9, 6); w.add(lamp); O.crackLight = lamp;
  }
  // per frame: o = { stress 0-1 (heat map), load 0-1 (stretch), r: corner radius of the square hole, crack 0-1, rip 0-1, hot: emphasis on corners }
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), P4 = new THREE.Vector3(), S4 = new THREE.Vector3(), CC = new THREE.Color();
  const METAL = col3(0xb8c0cc), METAL2 = col3(0xa3abb8), TRIM = col3(0x6b7280);
  const heat = (s) => { // 0 cool blue -> green -> yellow -> red (HDR when very hot)
    const stops = [[0, 0x1b2f78], [0.3, 0x2a62c8], [0.55, 0x2fc0b0], [0.75, 0xffd23f], [1.0, 0xff3a1e]];
    s = clamp(s, 0, 1.6); let i = 0; while (i < stops.length - 2 && s > stops[i + 1][0]) i++;
    const a = stops[i], b = stops[i + 1]; CC.copy(col3(a[1])).lerp(col3(b[1]), clamp((s - a[0]) / (b[0] - a[0])));
    if (s > 1) CC.multiplyScalar(1 + (s - 1) * 4.5);
    return CC;
  };
  function animPanel(t, o) {
    const r = o.r ?? 0, load = o.load ?? 0, st = o.stress ?? 0, ck = o.crack ?? 0, rp = o.rip ?? 0;
    const nCrack = Math.floor(O.crack.length * ck);
    const stretch = 1 + 0.035 * load;
    for (let i = 0; i < O.cellXY.length; i++) {
      const [x, y] = O.cellXY[i];
      let hidden = false, s = 0.1, edge = false;
      for (let hI = 0; hI < 2; hI++) {
        const h = HOLES[hI], rr = hI === 0 ? h.hw : r, lx = x - h.x, ly = y - h.y;
        if (insideHole(h, rr, lx, ly)) { hidden = true; break; }
        const d = distHole(h, rr, lx, ly); if (d < 0.9) edge = true;
        // concentration: rises toward the edge; sharp corners pile it up (shrinks as the corner radius grows)
        const ring = Math.exp(-d / 2.2) * 0.22;
        const cxp = h.hw - rr, cyp = h.hh - rr, dc = Math.hypot(Math.abs(lx) - cxp, Math.abs(ly) - cyp) - rr;
        const sharp = 1.6 / (1.6 + rr * rr * 0.6), corner = Math.abs(lx) > cxp - 0.5 && Math.abs(ly) > cyp - 0.5 ? Math.exp(-Math.max(0, dc) / 2.4) * 1.5 * sharp : 0;
        s += ring + corner * (o.hot ?? 1);
      }
      const ci = O.crackSet.get(x + ',' + y);
      if (ci != null && ci < nCrack) hidden = true;
      if (hidden) { M4.makeScale(0, 0, 0); O.cells.setMatrixAt(i, M4); continue; }
      // near the crack tip: glowing
      let crackGlow = 0;
      if (nCrack > 0) for (let k = Math.max(0, nCrack - 6); k < nCrack; k++) { const [qx, qy] = O.crack[k]; const dd = Math.hypot(qx - x, qy - y); if (dd < 2.2) crackGlow = Math.max(crackGlow, (1 - dd / 2.2) * (0.5 + (k - nCrack + 6) / 6)); }
      // position with the stretch (pulled up and down from the middle) and the rip (cells above the crack peel away)
      let px = x, py = y * stretch, pz = 0, rx = 0, ry = 0, rz = 0;
      if (rp > 0) {
        const sq = HOLES[1], side = (x - (sq.x + sq.hw)) * 0.75 - (y - (sq.y + sq.hh));   // > 0: right of the crack line
        if (x > sq.x - 2 && side > -0.5 && y > sq.y - 4) {
          const k = rp * (0.8 + H1(i, 3) * 0.4);
          px += k * 10 + k * k * 8; py += k * 6; pz += k * k * 26 + k * 8; rx = -k * 1.2; ry = k * 0.6; rz = -k * 0.4;
        }
      }
      P4.set(px, py, pz); E4.set(rx, ry, rz); Q4.setFromEuler(E4); S4.set(1, stretch, 1); M4.compose(P4, Q4, S4); O.cells.setMatrixAt(i, M4);
      const base = (x + y) % 2 ? METAL : METAL2;
      CC.copy(edge ? TRIM : base);
      if (st > 0) { const hc = heat(s * (0.55 + 0.6 * load)).clone(); CC.lerp(hc, st); if (s > 1) CC.copy(hc).multiplyScalar(st).add(CC.clone().multiplyScalar(0)); }
      if (crackGlow > 0) CC.lerp(col3(0xff5a1e).multiplyScalar(4), clamp(crackGlow));
      O.cells.setColorAt(i, CC);
    }
    O.cells.instanceMatrix.needsUpdate = true; O.cells.instanceColor.needsUpdate = true;
    O.crackLight.intensity = ck > 0 && ck < 1 ? 3 : ck >= 1 && rp < 0.2 ? 2 : 0;
    // stress lines flowing down the panel and around the holes
    const nf = Math.round(280 * (o.flow ?? 0)); let i = 0;
    for (let hI = 0; hI < 2 && nf > 0; hI++) {
      const h = HOLES[hI], rr = hI === 0 ? h.hw : r;
      for (let lane = 0; lane < 14; lane++) {
        const x0 = (lane - 6.5) * 1.35;
        for (let k = 0; k < 10; k++) {
          if (i >= nf) break;
          const y = (((t * 7 + k * 4.2 + lane * 1.7) % 42) + 42) % 42 - 21;
          let x = x0;
          const hy = hwAt(h, rr, y - h.y);
          if (hy > 0 && Math.abs(x0) < hy + 0.7) x = Math.sign(x0 || 1) * (hy + 0.7 + Math.abs(x0) * 0.12);
          O.flow.userData.put(i++, [h.x + x, y * (1 + 0.035 * load), 0.95], [0, 0, 0], [0.5, 1.1, 0.5]);
        }
      }
    }
    O.flow.userData.count(i);
  }

  // ------------------------------------------------------------ cabin cross-section
  function buildCabin() {
    const w = world('cabin', new THREE.Group()); w.position.copy(CAB);
    const v = new Vox(), R = 17;
    for (let x = -R - 2; x <= R + 2; x++) for (let y = -R - 2; y <= R + 2; y++) {
      const d = Math.hypot(x, y); if (d > R + 1.2 || d < R - 1.2) continue;
      for (let z = -4; z <= 4; z++) v.set(x, y, z, z === 4 || z === -4 ? 0x9099a8 : (y > 0 ? C.silver : C.belly));
      if (Math.abs(y - 3) <= 2 && Math.abs(x) > 14) for (let z = -2; z <= 2; z++) v.set(x, y, z, C.warm, 1.2);   // windows
    }
    // floor, seats, bins, passengers
    v.box(-15, -7, -4, 15, -7, 4, 0x4b3f6b); v.box(-14, -12, -4, 14, -8, 4, 0x6c7486);
    for (const sx of [-12, -8, -4, 4, 8, 12]) { v.box(sx - 1, -6, -1, sx + 1, -4, 2, 0x2c5fbf); v.box(sx - 1, -6, -2, sx + 1, 1, -2, 0x2c5fbf); v.sphere(sx, 3, 0, 1.6, [0xf2c29b, 0xc68b5f, 0x8d5a3b][Math.abs(sx) % 3]); v.box(sx - 1, 4, -1, sx + 1, 4, 1, [0x3a2a1a, 0xe0c060, 0x1a1a1a][Math.abs(sx) % 3]); }
    v.box(-15, 9, -3, -10, 11, 3, 0xe9edf3); v.box(10, 9, -3, 15, 11, 3, 0xe9edf3);
    for (let x = -3; x <= 3; x++) v.set(x, 14, 0, 0xfff3d0, 1.6);
    const g = new THREE.Group(); g.add(voxMesh(v)); w.add(g); O.ring = g;
    O.air = vxParticles(w, 120, 0x9fe8ff, 1.5, 0.45);
  }

  // ------------------------------------------------------------ build
  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      never: q('never square'), reason: q('the reason'), cost: q('cost lives'), y1954: q('1954'), first: q('first jet'), breaking: q('breaking apart'), sky: q('in the sky'),
      every: q('Every flight'), pumped: q('pumped'), puffs: q('puffs up'), balloon: q('balloon'), lands: q('Then it lands'), shrinks: q('shrinks'), up: q('Up, down'), down: q('down.'), thousands: q('Thousands'),
      smooth: q('On a smooth'), curve: q('curve'), spreads: q('spreads out'), sharp: q('But a sharp'), traps: q('traps'), spot: q('tiny spot'),
      crack: q('A crack'), grows: q('grows'), rips: q('rips'), open: q('open.'), engineers: q('So engineers'), rounded: q('rounded'), corner: q('every corner'),
      thats: q("And that's why"), never2: q('never square#2'),
    });
    const L = CLOUD_L; cloudSpeed = Math.max(1, Math.round((DURATION * 60) / L)) * L / DURATION;
    buildSky(); buildPanel(); buildCabin();
  };

  // ------------------------------------------------------------ scenes
  const SK = { day: ['#4f8fff', '#cfe6ff'], dusk: ['#2b3a7a', '#ff9e6b'], storm: ['#1d2338', '#7a4a52'], lab: ['#151a3a', '#3b4a8a'], blue: ['#1f5fbf', '#a9d4ff'] };
  const skyBase = { world: 'sky', hemi: [0xdfe8ff, 0x6a6f8a, 0.95], sun: { dir: v3(0.4, 1, 0.6), color: 0xfff0dc, i: 2.0 }, shadowR: 50, exposure: 0.85, bloom: 0.55 };
  const hookCam = (t) => ({ pos: v3(52 - t * 0.6, 12, 52), look: v3(10 - t * 0.3, 0, 0), fov: 38 });
  const wideCam = (t) => ({ pos: v3(70 + Math.sin(t * 0.2) * 4, 46, 96), look: v3(-4, -4, 0), fov: 38 });

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animSky(t); planePose(t, 0);
      O.debris.userData.count(0); O.sparks.userData.count(0); O.smoke.userData.count(0);
      const k = rise(t, T.cost - 0.3, sc.T.end);
      const cam = camLerp(hookCam(t), wideCam(t), ease.inOutSine(k));
      return { ...skyBase, cam, focus: v3(14, 1, 6).lerp(v3(0, 0, 0), k), aperture: lerp(16, 10, k), bg: lerpSky(SK.day, SK.storm, k * 0.8), shadowAt: v3(0, 0, 0), tint: lerpCol(0xffffff, 0xffd0c8, k * 0.6) };
    },
    ui(ctx, sc, t) {
      slam(ctx, 'NEVER SQUARE', t, T.never - 0.05, { y: 540, size: 140, until: T.cost - 0.05 });
      badge(ctx, 'COST LIVES', t, T.cost, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('jet', 0.0, { gain: -14 }); S('whoosh', T.never - 0.15); S('stamp', T.never + 0.05, { gain: -10 }); S('riser', T.reason - 0.3, { gain: -16 }); S('boom', T.cost, { gain: -12 }); },
    review: (sc) => [0.6, T.never + 0.3, T.cost + 0.4],
  };

  VXKIT.scenes.crash = {
    frame(sc, t) {
      animSky(t);
      const b = clamp((t - T.breaking - 0.05) / 1.9), bk = b > 0 ? ease.in(b) * 1.0 : 0;
      planePose(t, bk);
      const splitAt = v3(3, 0, 0);
      burst(O.debris, t, T.breaking + 0.05, splitAt, { speed: 34, grav: 22, up: 0.3, life: 2.4, scale: 1.4 });
      burst(O.sparks, t, T.breaking + 0.05, splitAt, { speed: 46, grav: 10, up: 0.2, life: 1.0, scale: 1.2, seed: 5 });
      // smoke puffs trailing from the break
      const sm = t - T.breaking;
      if (sm > 0) { for (let i = 0; i < 90; i++) { const lt = ((sm * 1.4 + H1(i, 1) * 1.2) % 1.2), age = lt / 1.2; O.smoke.userData.put(i, [3 - lt * 26 + (H1(i, 2) - 0.5) * 6, -sm * sm * 6 + (H1(i, 3) - 0.5) * 6 + lt * 4, (H1(i, 4) - 0.5) * 8], [i, i * 2, 0], 0.4 + age * 1.6); } O.smoke.userData.count(Math.min(90, Math.round(sm * 120))); }
      else O.smoke.userData.count(0);
      const a = { pos: v3(64, 44, 84), look: v3(0, -2, 0), fov: 38 }, c2 = { pos: v3(58, 30, 92), look: v3(4, -12, 0), fov: 40 };
      const cam = camLerp(a, c2, rise(t, T.breaking - 0.2, T.sky + 0.3));
      const hit = t > T.breaking && t < T.breaking + 0.1;
      return { ...skyBase, cam, focus: v3(2, -2, 0), aperture: 12, bg: SK.storm, hemi: [0xffc8b0, 0x40304a, 0.9], sun: { dir: v3(-0.3, 0.6, 0.8), color: 0xffb27a, i: 1.6 }, shadowAt: v3(0, -6, 0), exposure: 0.9, bloom: 0.75, tint: 0xffd8cc, shake: t > T.breaking ? 0.9 * fall(t, T.breaking, T.breaking + 1.2) : 0, invert: hit ? 1 : 0, flash: t > T.breaking + 0.1 && t < T.breaking + 0.18 ? 0.5 : 0, flashCol: 0xffd0a0 };
    },
    ui(ctx, sc, t) {
      slam(ctx, '1954', t, T.y1954 - 0.05, { y: 470, size: 190, color: '#ffffff', until: T.breaking + 0.1 });
      badge(ctx, 'FIRST JET AIRLINER', t, T.first, { y: 650, bg: '#3a3f55', edge: '#16182a', until: T.breaking, size: 74 });
      badge(ctx, 'BROKE APART!', t, T.breaking + 0.12, { y: 560, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 110, rot: 0.05 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.1); S('stamp', T.y1954, { gain: -10 }); S('creak', T.first + 0.2, { gain: -12 }); S('tear', T.breaking, { gain: -6 }); S('boom', T.breaking + 0.05, { gain: -8 }); },
    review: (sc) => [T.y1954 + 0.3, T.breaking + 0.4, T.sky + 0.3],
  };

  VXKIT.scenes.balloon = {
    frame(sc, t) {
      // inflate (pumped/puffs), deflate (shrinks), two quick cycles (Up, down), then fast cycles (Thousands)
      let p = rise(t, T.pumped, T.balloon + 0.2);
      p *= fall(t, T.lands + 0.1, T.shrinks + 0.4);
      p += bump(t, T.up - 0.05, T.up + 0.45) + bump(t, T.down - 0.15, T.down + 0.3);
      const fast = rise(t, T.thousands - 0.1, T.thousands + 0.2);
      if (fast > 0) p = lerp(p, 0.5 + 0.5 * Math.sin((t - T.thousands) * 22), fast);
      const sc2 = 1 + 0.14 * clamp(p);
      O.ring.scale.set(sc2, sc2, 1);
      // air streaming in from the floor vents while pumping
      const pump = rise(t, T.pumped - 0.2, T.pumped + 0.2) * fall(t, T.balloon, T.lands);
      riseField(O.air, t, [-13, 13, -3, 3, -6, 14], pump, { speed: 16, size: 0.7, wobble: 1.4 });
      const cam = camLerp(camAt(CAB, [0, 4, 112], [0, 0, 0]), camAt(CAB, [10, 6, 100], [0, 0, 0], 40), rise(t, sc.T.at, sc.T.end));
      return { world: 'cabin', cam: drift(cam, t, 1), focus: CAB, aperture: 10, bg: SK.blue, hemi: [0xdfe8ff, 0x50597a, 0.95], sun: { dir: v3(0.3, 1, 0.9), color: 0xfff0dc, i: 1.8 }, shadowAt: CAB, shadowR: 40, exposure: 0.88, bloom: 0.6, _p: p };
    },
    ui(ctx, sc, t, st) {
      // pressure arrows around the ring, pushing out
      const p = clamp(st._p ?? 0), n = 10;
      if (p > 0.05) for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.3, c = project(CAB.clone().add(v3(Math.cos(a) * 24 * (1 + 0.15 * p), Math.sin(a) * 24 * (1 + 0.15 * p), 4)));
        ctx.save(); ctx.translate(c[0], c[1]); ctx.rotate(-a); ctx.globalAlpha = p; ctx.scale(0.6 + 0.6 * p, 0.6 + 0.6 * p);
        ctx.fillStyle = UI.ink; ctx.beginPath(); ctx.moveTo(-34, -22); ctx.lineTo(10, -22); ctx.lineTo(10, -40); ctx.lineTo(50, 0); ctx.lineTo(10, 40); ctx.lineTo(10, 22); ctx.lineTo(-34, 22); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7ff0ff'; ctx.beginPath(); ctx.moveTo(-26, -13); ctx.lineTo(16, -13); ctx.lineTo(16, -27); ctx.lineTo(40, 0); ctx.lineTo(16, 27); ctx.lineTo(16, 13); ctx.lineTo(-26, 13); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      badge(ctx, 'PUFFS UP', t, T.puffs, { y: 470, bg: '#4db8ff', edge: '#1f6fb5', until: T.lands, size: 100 });
      badge(ctx, 'SHRINKS', t, T.shrinks - 0.05, { y: 470, bg: '#8a7dff', edge: '#4b3fb5', until: T.up - 0.05, size: 100 });
      // flight counter
      const nF = t < T.up ? 1 : t < T.down ? 2 : t < T.thousands ? 3 : Math.round(lerp(3, 30000, Math.pow(clamp((t - T.thousands) / 1.4), 2)));
      const show = rise(t, T.up - 0.2, T.up + 0.1);
      if (show > 0) { ctx.save(); ctx.globalAlpha = show; chip(ctx, 'FLIGHTS', nF.toLocaleString('en-US'), W / 2 - 200, 400, { w: 400, h: 130, size: 70 }); ctx.restore(); }
    },
    sfx(sc, S) {
      S('whoosh', sc.T.at - 0.15); S('pump', T.pumped - 0.1, { gain: -10 }); S('creak', T.puffs + 0.1, { gain: -10 }); S('pin', T.puffs); S('whooshDown', T.shrinks); S('creak', T.up, { gain: -12 }); S('creak', T.down, { gain: -12 });
      for (let i = 0; i < 6; i++) S('tick', T.thousands + i * 0.2, { gain: -14 });
    },
    review: (sc) => [T.puffs + 0.3, T.shrinks + 0.3, T.thousands + 0.6],
  };

  const panelBase = { world: 'panel', bg: SK.lab, hemi: [0xdfe4ff, 0x30304a, 0.85], sun: { dir: v3(0.35, 0.8, 1), color: 0xffffff, i: 1.9 }, shadowAt: PAN, shadowR: 40, exposure: 0.92, bloom: 0.7 };
  const panelWide = camAt(PAN, [0, 3, 124], [0, 1, 0]);
  const roundCam = camAt(PAN, [-11, 3, 70], [-11, 2, 0]);
  const sqCam = camAt(PAN, [11, 3, 70], [11, 2, 0]);
  const cornerCam = camAt(PAN, [17, 10, 38], [16, 9, 0]);
  const loadAt = (t) => 0.6 + 0.4 * Math.sin(t * 5);

  VXKIT.scenes.panel = {
    frame(sc, t) {
      const st = rise(t, sc.T.at - 0.1, T.curve), hot = lerp(0.25, 1, rise(t, T.sharp, T.traps));
      animPanel(t, { stress: st, load: loadAt(t), r: 0, flow: rise(t, T.curve - 0.2, T.curve + 0.3), hot });
      O.rip.userData.count(0); O.cspark.userData.count(0);
      const cam = camPath(t, [[0, panelWide], [T.curve - 0.2, roundCam], [T.sharp - 0.2, sqCam], [T.traps, cornerCam, 0.6]]);
      const foc = cam.look.clone();
      return { ...panelBase, cam, focus: foc, aperture: 14, shake: t > T.spot ? 0.12 : 0 };
    },
    ui(ctx, sc, t) {
      pin3d(ctx, at(PAN, -11, 10, 1), 'SMOOTH CURVE', t, T.smooth, { until: T.sharp, side: 1, dx: 60, dy: -170, color: '#5dff8a' });
      badge(ctx, 'SPREADS OUT', t, T.spreads, { y: 1560, bg: '#4dff8a', edge: '#1f9a4a', until: T.sharp - 0.05, size: 88 });
      pin3d(ctx, at(PAN, 16.5, 9.5, 1), 'SHARP CORNER', t, T.sharp, { until: sc.T.end + 0.2, side: -1, dx: 80, dy: -220, color: '#ff4d5e' });
      badge(ctx, 'ALL IN ONE SPOT', t, T.spot - 0.1, { y: 1560, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 88 });
    },
    sfx(sc, S) { S('whooshDown', sc.T.at - 0.15); S('hum', T.curve - 0.1, { gain: -16 }); S('pin', T.smooth); S('whoosh', T.sharp - 0.25); S('pin', T.sharp + 0.1); S('creak', T.traps, { gain: -10 }); S('buzz', T.spot, { gain: -16 }); },
    review: (sc) => [T.curve + 0.4, T.sharp + 0.4, T.spot + 0.3],
  };

  VXKIT.scenes.crack = {
    frame(sc, t) {
      const ck = clamp(inv(sc.T.at + 0.05, T.rips + 0.05, t)), rp = clamp((t - T.rips - 0.05) / 1.1);
      animPanel(t, { stress: 1, load: loadAt(t) * (1 - rp), r: 0, crack: ease.inOut(ck), rip: ease.in(rp) * 1.2, flow: 0, hot: 1 });
      const tip = O.crack[Math.max(0, Math.floor(O.crack.length * ck) - 1)];
      riseField(O.cspark, t, [tip[0] - 1, tip[0] + 1, 0.5, 1.5, tip[1] - 1, tip[1] + 3], ck > 0 && rp <= 0 ? 1 : 0, { speed: 8, size: 0.5 });
      burst(O.rip, t, T.rips + 0.05, v3(19, 14, 2), { speed: 30, grav: 18, up: 0.4, life: 2, scale: 1.3 });
      const follow = { pos: at(PAN, tip[0] + 2, tip[1] + 1, 36), look: at(PAN, tip[0], tip[1], 0), fov: 38 };
      let cam = camLerp(cornerCam, follow, rise(t, sc.T.at, T.grows + 0.3));
      cam = camLerp(cam, camAt(PAN, [8, 6, 96], [6, 4, 0], 40), rise(t, T.rips - 0.05, T.rips + 0.35));
      const hit = t > T.rips && t < T.rips + 0.09;
      return { ...panelBase, cam, focus: cam.look, aperture: 14, bg: lerpSky(SK.lab, SK.storm, rise(t, T.rips, T.rips + 0.3)), shake: 0.15 + (t > T.rips ? 1.3 * fall(t, T.rips, T.rips + 0.9) : 0), invert: hit ? 1 : 0, flash: t > T.rips + 0.09 && t < T.rips + 0.16 ? 0.4 : 0, flashCol: 0xffc090 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'CRACK!', t, sc.T.at + 0.1, { y: 520, bg: '#ff7a2f', edge: '#a8420d', until: T.rips, size: 120, rot: 0.05 });
      speedLines(ctx, t, fall(t, T.rips + 0.05, T.rips + 0.6) * (t > T.rips ? 1 : 0));
      slam(ctx, 'RIPPED OPEN', t, T.rips + 0.08, { y: 560, size: 130, color: '#ff4d5e', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('crk', sc.T.at + 0.05, { gain: -8 }); S('creak', T.grows - 0.1, { gain: -8 }); S('riser', T.grows - 0.2, { gain: -12, dur: 0.8 }); S('tear', T.rips, { gain: -4 }); S('boom', T.rips + 0.02, { gain: -8 }); },
    review: (sc) => [sc.T.at + 0.4, T.grows + 0.2, T.rips + 0.3],
  };

  VXKIT.scenes.fix = {
    frame(sc, t) {
      const r = 5.5 * ease.inOut(clamp(inv(T.rounded - 0.1, T.corner + 0.3, t)));
      animPanel(t, { stress: 1, load: loadAt(t), r, flow: 0.8, hot: 1 });
      O.rip.userData.count(0);
      burst(O.cspark, t, T.rounded, v3(11, 2, 2), { speed: 18, grav: 4, life: 0.9, up: 0 });
      const cam = camLerp(camAt(PAN, [14, 4, 62], [11, 2, 0]), camAt(PAN, [4, 4, 108], [0, 2, 0]), rise(t, T.corner, sc.T.end));
      return { ...panelBase, cam, focus: cam.look, aperture: 12, bg: lerpSky(SK.lab, SK.blue, rise(t, T.corner, sc.T.end)), flash: t > T.corner + 0.2 && t < T.corner + 0.28 ? 0.25 : 0 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'ROUND THE CORNERS', t, T.rounded - 0.05, { y: 520, bg: '#4dff8a', edge: '#1f9a4a', until: sc.T.end + 0.1, size: 82 });
      pin3d(ctx, at(PAN, 16, 8, 1), 'STRESS SPREADS', t, T.corner + 0.2, { side: -1, dx: 60, dy: 260, color: '#5dff8a', until: sc.T.end + 0.1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('grind', T.rounded - 0.05, { gain: -12 }); S('ding', T.corner + 0.2, { gain: -8 }); },
    review: (sc) => [T.rounded + 0.3, T.corner + 0.5],
  };

  VXKIT.scenes.end = {
    frame(sc, t) {
      animSky(t); planePose(t, 0);
      O.debris.userData.count(0); O.sparks.userData.count(0); O.smoke.userData.count(0);
      const k = rise(t, sc.T.at, DURATION - 0.05);
      const cam = camLerp(wideCam(t), hookCam(0), ease.inOutSine(k));
      return { ...skyBase, cam, focus: v3(0, 0, 0).lerp(v3(14, 1, 6), k), aperture: lerp(10, 16, k), bg: SK.day, shadowAt: v3(0, 0, 0) };
    },
    ui(ctx, sc, t) { slam(ctx, 'NEVER SQUARE', t, T.never2 - 0.05, { y: 540, size: 140, until: DURATION + 1 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.never2, { gain: -10 }); },
    review: (sc) => [sc.T.at + 0.5, DURATION - 0.05],
  };
})();
