// "Why Is the Ocean Salty?" (shorts/salty-ocean): voxel game diorama.
// World: land  one big diorama: a mountain at the back, a river winding forward into the ocean at the front.
//   Rain falls and fizzes on the rocks, glowing salt grains ride the river into the sea and settle on the sea floor, the sun
//   lifts vapour out of the ocean (the salt stays), a timelapse runs the cycle for millions of years, then the ocean drains
//   and a white salt layer rises over the whole land, next to a 40-storey tower for scale.
// HUD: SALT meters for river and ocean, a YEARS counter.
'use strict';

(() => {
  const LD = v3(0, 0, 0);
  const T = {}, O = {};
  const X0 = -24, X1 = 24, Z0 = -42, Z1 = 40, SEA_Z = 12, FLOOR = -9;
  const PATH = [[-3, -28], [5, -18], [-6, -8], [3, 2], [0, 12]];

  // ------------------------------------------------------------ terrain
  function riverDist(x, z) {
    let best = 1e9, along = 0, acc = 0;
    for (let i = 0; i < PATH.length - 1; i++) {
      const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      const u = clamp(((x - ax) * dx + (z - az) * dz) / (L * L)), px = ax + dx * u, pz = az + dz * u, d = Math.hypot(x - px, z - pz);
      if (d < best) { best = d; along = acc + u * L; }
      acc += L;
    }
    return { d: best, along, total: acc };
  }
  function pathAt(k) {   // point on the river, k 0-1
    const segs = []; let tot = 0;
    for (let i = 0; i < PATH.length - 1; i++) { const L = Math.hypot(PATH[i + 1][0] - PATH[i][0], PATH[i + 1][1] - PATH[i][1]); segs.push(L); tot += L; }
    let d = k * tot, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const u = d / segs[i], a = PATH[i], b = PATH[i + 1];
    return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  }
  const bedY = (z) => Math.round(lerp(13, 0, clamp((z + 28) / 40)));
  function height(x, z) {
    if (z > SEA_Z + 2) return z > SEA_Z + 5 ? FLOOR : Math.round(lerp(0, FLOOR, (z - SEA_Z - 2) / 3));
    let h = 27 * Math.exp(-((x + 2) ** 2 + (z + 32) ** 2) / 200) + 3 + 2 * Math.sin(x * 0.3) * Math.cos(z * 0.2) + 6 * Math.exp(-((x - 14) ** 2 + (z + 14) ** 2) / 60);
    h = Math.round(h * clamp((SEA_Z + 2 - z) / 10 + 0.15));
    const r = riverDist(x, z);
    if (r.d < 3.2 && z <= SEA_Z + 2) h = Math.min(h, bedY(z) - (r.d < 2 ? 1 : 0));
    return Math.max(h, 0);
  }
  function buildLand() {
    const w = world('land', new THREE.Group());
    const v = new Vox(); O.H = new Map();
    for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
      const h = height(x, z); O.H.set(x + ',' + z, h);
      const sea = z > SEA_Z + 2, r = riverDist(x, z);
      for (let y = FLOOR - 4; y <= h; y++) {
        const dep = h - y, n = hash(x * 3.1 + y * 5.3 + z * 7.7);
        let c;
        if (sea) c = dep < 1 ? (n < 0.5 ? 0xe2cf98 : 0xd6c088) : 0xb8a070;
        else if (dep < 1) c = h > 22 ? 0xf4f7ff : h > 15 ? (n < 0.5 ? 0x8b8f99 : 0x767a85) : r.d < 3.2 ? 0xc8b07a : z > SEA_Z - 3 ? 0xe2cf98 : (n < 0.5 ? 0x6cc24a : 0x5aae3c);
        else c = dep < 4 ? (n < 0.5 ? 0x7a5236 : 0x5f3f2b) : (n < 0.5 ? 0x6f7684 : 0x5a606d);
        if (x === X0 || x === X1 || z === Z0 || z === Z1 || y > h - 3 || y === FLOOR - 4) v.set(x, y, z, c);
      }
    }
    // trees and a little town by the shore, and the 40-storey tower used for scale at the end
    for (const [x, z] of [[-18, -6], [16, -2], [-14, 6], [18, 6], [12, -26], [-18, -20], [-10, -14]]) voxTree(v, x, (O.H.get(x + ',' + z) ?? 0) + 1, z, 9);
    for (const [x, z, c] of [[-14, 10, 0xff6b6b], [-9, 9, 0xffd23f], [10, 9, 0x4db8ff]]) { const y0 = (O.H.get(x + ',' + z) ?? 0) + 1; v.box(x - 2, y0, z - 2, x + 2, y0 + 3, z + 2, 0xf4efe6); v.box(x - 2, y0 + 4, z - 2, x + 2, y0 + 4, z + 2, c); }
    w.add(voxMesh(v));
    const tw = new Vox(); for (let y = 0; y < 40; y++) tw.box(-2, y, -2, 2, y, 2, (x, yy, z) => ((Math.abs(x) === 2 || Math.abs(z) === 2) && y % 2 === 1 && (x + z) % 2 === 0 ? 0xffe9a8 : 0x6a7a9a), 0); tw.box(-1, 40, -1, 1, 42, 1, 0xff4d6d, 1.6);
    O.tower = voxMesh(tw, { size: 0.9 }); O.tower.position.set(21, (O.H.get('21,-30') ?? 0) + 1, -30); O.tower.visible = false; w.add(O.tower);
    // ocean water tiles and river water tiles
    const seaN = (X1 - X0 + 1) * (Z1 - SEA_Z - 1);
    O.sea = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.6, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, roughness: 0.08 }), seaN);
    O.sea.frustumCulled = false; O.sea.receiveShadow = true; w.add(O.sea); O.seaN = seaN;
    for (let i = 0; i < seaN; i++) O.sea.setColorAt(i, new THREE.Color(1, 1, 1));
    O.riverCells = []; for (let x = X0; x <= X1; x++) for (let z = Z0; z <= SEA_Z + 2; z++) { const r = riverDist(x, z); if (r.d < 2.6 && z >= -29) O.riverCells.push([x, z, r.along / r.total]); }
    O.river = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.5, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, roughness: 0.1 }), O.riverCells.length);
    O.river.frustumCulled = false; w.add(O.river);
    for (let i = 0; i < O.riverCells.length; i++) O.river.setColorAt(i, new THREE.Color(1, 1, 1));
    // clouds + sun
    O.clouds = new THREE.Group(); const cv = new Vox(); for (let i = 0; i < 9; i++) cv.sphere(Math.round((H1(i, 1) - 0.5) * 26), Math.round(H1(i, 2) * 3), Math.round((H1(i, 3) - 0.5) * 12), 3 + H1(i, 4) * 3, (x, y) => (y > 1 ? 0xffffff : 0xd8dfee), 0, 0.7);
    O.cloudMesh = voxMesh(cv, { jitter: 0.03 }); O.clouds.add(O.cloudMesh); O.clouds.position.set(-2, 42, -26); w.add(O.clouds);
    const sv = new Vox(); sv.sphere(0, 0, 0, 5, 0xfff0a0, 3.0); O.sun = voxMesh(sv); O.sun.position.set(26, 56, 6); w.add(O.sun);
    // particles
    O.rain = vxParticles(w, 400, 0x9fd0ff, 1, 1);
    O.fizz = vxParticles(w, 80, 0xffffff, 1.4, 0.35);
    O.salt = vxParticles(w, 140, 0xffffff, 2.4, 0.55);
    O.settled = vxParticles(w, 260, 0xffffff, 1.1, 0.7);
    O.vapour = vxParticles(w, 160, 0xcfefff, 1.2, 0.6);
    // the salt blanket (columns over the whole land)
    O.cols = []; for (let x = X0; x <= X1; x += 2) for (let z = Z0; z <= Z1; z += 2) O.cols.push([x, z, Math.max(FLOOR, (O.H.get(x + ',' + z) ?? 0))]);
    O.blanket = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 1, 2), new THREE.MeshStandardMaterial({ color: 0xe4eaf4, roughness: 0.8 }), O.cols.length);
    O.blanket.frustumCulled = false; O.blanket.castShadow = true; O.blanket.receiveShadow = true; w.add(O.blanket);
  }

  // ------------------------------------------------------------ per frame
  const seaLevel = (t) => lerp(0.2, FLOOR + 0.3, rise(t, T.dry - 0.1, T.ocean2 + 0.6));
  const saltTop = (t) => lerp(FLOOR - 1, 31, rise(t, T.bury - 0.3, T.deep + 0.3));
  function animLand(t0, o = {}) {
    const t = t0 * (o.speed ?? 1);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    const L = seaLevel(t0), wBlue = col3(0x2f8fe0), wLight = col3(0x6fc8ff);
    let i = 0;
    for (let x = X0; x <= X1; x++) for (let z = SEA_Z + 2; z <= Z1; z++) {
      if (i >= O.seaN) break;
      const wv = Math.sin(x * 0.5 + t * 1.8) * 0.5 + Math.sin(z * 0.6 - t * 1.4) * 0.5;
      m.makeTranslation(x, L + Math.round(wv) * 0.25, z); O.sea.setMatrixAt(i, m);
      c.copy(wBlue).lerp(wLight, (wv + 1) / 2 * 0.6); O.sea.setColorAt(i++, c);
    }
    O.sea.count = i; O.sea.visible = L > FLOOR + 0.5; O.sea.instanceMatrix.needsUpdate = true; O.sea.instanceColor.needsUpdate = true;
    O.riverCells.forEach(([x, z, a], k) => { const wv = Math.sin(a * 40 - t * 6); m.makeTranslation(x, (O.H.get(x + ',' + z) ?? 0) + 0.55, z); O.river.setMatrixAt(k, m); c.copy(wBlue).lerp(wLight, (wv + 1) / 2 * 0.7); O.river.setColorAt(k, c); });
    O.river.instanceMatrix.needsUpdate = true; O.river.instanceColor.needsUpdate = true; O.river.visible = t0 < T.dry + 0.6;
    // rain + rock fizz
    const rk = o.rain ?? 0;
    fallField(O.rain, t, [-16, 12, -36, -16, 42, 4], rk, { speed: 50, size: 0.15, stretch: 1.6, wobble: 0 });
    O.clouds.visible = rk > 0.01 || (o.cloud ?? false); O.clouds.position.x = -2 + Math.sin(t * 0.3) * 3;
    if (o.fizz) { for (let k = 0; k < 80; k++) { const x = Math.round(lerp(-14, 10, H1(k, 1))), z = Math.round(lerp(-38, -18, H1(k, 2))), h = O.H.get(x + ',' + z) ?? 0, lt = ((t * 2 + H1(k, 3)) % 1); O.fizz.userData.put(k, [x, h + 1 + lt * 2, z], [0, 0, 0], 0.6 * (1 - lt)); } O.fizz.userData.count(Math.round(80 * o.fizz)); }
    else O.fizz.userData.count(0);
    // salt grains riding the river into the sea
    const sk = o.salt ?? 0;
    if (sk > 0) { for (let k = 0; k < 140; k++) { const a = ((t * (0.12 + H1(k, 1) * 0.06) + H1(k, 2)) % 1); let p; if (a < 0.85) { const [x, z] = pathAt(a / 0.85); p = [x + (H1(k, 3) - 0.5) * 2, (O.H.get(Math.round(x) + ',' + Math.round(z)) ?? 0) + 1.2, z]; } else { const u = (a - 0.85) / 0.15; p = [lerp(0, (H1(k, 4) - 0.5) * 40, u), lerp(1, FLOOR + 1, u * u), lerp(14, 14 + H1(k, 5) * 24, u)]; } O.salt.userData.put(k, p, [t * 2 + k, t, 0], 0.9); } O.salt.userData.count(Math.round(140 * sk)); }
    else O.salt.userData.count(0);
    // salt piling up on the sea floor
    const st = o.settled ?? 0;
    for (let k = 0; k < 260; k++) O.settled.userData.put(k, [lerp(X0 + 1, X1 - 1, H1(k, 1)), FLOOR + 1 + Math.floor(H1(k, 3) * 2), lerp(SEA_Z + 6, Z1 - 1, H1(k, 2))], [0, 0, 0], 1);
    O.settled.userData.count(Math.round(260 * st));
    // vapour rising from the sea
    const vk = o.vapour ?? 0;
    riseField(O.vapour, t, [X0, X1, SEA_Z + 4, Z1, 1, 40], vk, { speed: 7, size: 0.8, wobble: 1.5 });
    O.sun.visible = o.sun ?? false;
    // the salt blanket
    const top = saltTop(t0), on = top > FLOOR;
    O.cols.forEach(([x, z, g], k) => { const tp = top + Math.sin(x * 0.4 + z * 0.3) * 0.6 + Math.sin(z * 0.7) * 0.4, hgt = Math.max(0.01, tp - g); m.makeScale(1, hgt, 1); m.setPosition(x, g + hgt / 2 + 0.5, z); O.blanket.setMatrixAt(k, m); });
    O.blanket.count = on ? O.cols.length : 0; O.blanket.instanceMatrix.needsUpdate = true;
    O.tower.visible = !!o.tower;
  }

  VXKIT.build = () => {
    const q = (s) => cue(s);
    Object.assign(T, {
      rivers: q('Rivers'), ocean: q('the ocean?'), plot: q('Plot twist'), are: q('are salty'), tiny: q('tiny bit'), rain: q('Rain is'), acidic: q('acidic'), eats: q('eats'),
      rocks: q('rocks'), picks: q('picks up'), salt: q('salt,'), carries: q('carries'), dump: q('dump'), sea: q('the sea'), sun: q('Then the sun'), heats: q('heats'),
      water: q('Water floats'), vapour: q('vapour'), cant: q("can't leave"), trapped: q('trapped'), rain2: q('Rain, rivers'), over: q('Over and'), hundreds: q('hundreds'),
      years: q('years'), dry: q('Dry out'), ocean2: q('the ocean#3'), bury: q('bury'), every: q('every continent'), hundred: q('a hundred'), deep: q('deep'),
    });
    buildLand();
  };

  // ------------------------------------------------------------ HUD: salt meters + years
  VXKIT.hud = (ctx, st, t) => {
    const h = st.hud; if (!h || h.show <= 0.01) return;
    ctx.save(); ctx.globalAlpha = h.show;
    const meter = (x, label, k, col) => {
      ctx.fillStyle = 'rgba(20,16,50,0.78)'; ctx.beginPath(); ctx.roundRect(x, 170, 300, 120, 30); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.stroke();
      ctx.font = "400 30px 'Archivo Black'"; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 22, 208);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.roundRect(x + 22, 236, 256, 32, 12); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + 22, 236, Math.max(12, 256 * k), 32, 12); ctx.fill();
    };
    meter(50, 'RIVER SALT', h.river ?? 0.03, '#7ff0ff');
    meter(W - 350, 'OCEAN SALT', h.ocean ?? 0.9, '#ffffff');
    if (h.years != null) chip(ctx, 'YEARS', h.years.toLocaleString('en-US'), W / 2 - 260, 320, { w: 520, h: 120, size: 58, color: '#ffd23f' });
    ctx.restore();
  };

  // ------------------------------------------------------------ scenes
  const base = { world: 'land', bg: ['#4f8fff', '#d8ecff'], hemi: [0xe8f2ff, 0x5a6a48, 0.9], sun: { dir: v3(0.5, 1, 0.5), color: 0xfff0dc, i: 2.0 }, shadowAt: v3(0, 0, 0), shadowR: 55, exposure: 0.8, bloom: 0.5, sat: 1.15 };
  const hookCam = (t) => camAt(LD, [44 - t * 0.6, 52, 96], [0, 2, -2]);
  const riverCam = (k, d = [16, 14, 30]) => { const [x, z] = pathAt(k); const y = O.H.get(Math.round(x) + ',' + Math.round(z)) ?? 0; return { pos: v3(x + d[0], y + d[1], z + d[2]), look: v3(x, y, z), fov: 38 }; };

  VXKIT.scenes.hook = {
    frame(sc, t) {
      animLand(t, { salt: 0, settled: 0.6 });
      const cam = camLerp(riverCam(0.8, [18, 18, 34]), hookCam(t), rise(t, T.ocean - 0.6, T.ocean + 0.3));
      return { ...base, cam, focus: t < T.ocean ? v3(0, 3, -8) : v3(0, 0, 0), aperture: 10, hud: { show: rise(t, 0.2, 0.5), river: 0.02, ocean: rise(t, T.ocean - 0.1, T.ocean + 0.3) * 0.95 } };
    },
    ui(ctx, sc, t) { badge(ctx, 'NOT SALTY', t, T.rivers + 0.4, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: T.ocean - 0.1, size: 110 }); slam(ctx, 'SO WHY?', t, T.ocean, { y: 540, size: 160, until: sc.T.end + 0.1 }); },
    sfx(sc, S) { S('riverS', 0, { gain: -14 }); S('pin', T.rivers + 0.4); S('waves', T.ocean - 0.4, { gain: -12 }); S('stamp', T.ocean, { gain: -10 }); },
    review: (sc) => [0.5, T.rivers + 0.6, T.ocean + 0.3],
  };

  VXKIT.scenes.twist = {
    frame(sc, t) {
      animLand(t, { salt: 0.15, settled: 0.6 });
      const cam = riverCam(0.75, [10, 8, 20]);
      return { ...base, cam: drift(cam, t, 0.6), focus: cam.look, aperture: 14, hud: { show: 1, river: lerp(0.02, 0.08, rise(t, T.are, T.tiny + 0.3)), ocean: 0.95 } };
    },
    ui(ctx, sc, t) { slam(ctx, 'PLOT TWIST', t, T.plot - 0.05, { y: 540, size: 140, color: '#ff4d6d', until: T.are }); badge(ctx, 'JUST A TINY BIT', t, T.tiny - 0.1, { y: 540, bg: '#7ff0ff', edge: '#1f9a9a', until: sc.T.end + 0.1, size: 100 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('stamp', T.plot, { gain: -10 }); S('pin', T.tiny); },
    review: (sc) => [T.plot + 0.2, T.tiny + 0.3],
  };

  VXKIT.scenes.rain = {
    frame(sc, t) {
      animLand(t, { rain: rise(t, sc.T.at, sc.T.at + 0.4), fizz: rise(t, T.eats - 0.2, T.eats + 0.2), settled: 0.6 });
      const cam = camLerp(camAt(LD, [28, 40, 22], [-2, 16, -28]), camAt(LD, [16, 28, -4], [-2, 14, -28]), rise(t, sc.T.at, sc.T.end));
      return { ...base, cam, focus: v3(-2, 16, -28), aperture: 10, bg: ['#5a6a8a', '#c8d4e8'], hemi: [0xd0dcf0, 0x4a5a48, 0.85], sun: { dir: v3(0.5, 1, 0.5), color: 0xe0e8f8, i: 1.4 }, hud: { show: 0.0 } };
    },
    ui(ctx, sc, t) { badge(ctx, 'A LITTLE ACIDIC', t, T.acidic - 0.1, { y: 540, bg: '#7dff8a', edge: '#1f9a4a', until: T.eats, size: 100 }); badge(ctx, 'EATS ROCKS', t, T.eats, { y: 540, bg: '#ff7a2f', edge: '#a8420d', until: sc.T.end + 0.1, size: 110 }); },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('rainS', sc.T.at, { gain: -8 }); S('pin', T.acidic); S('fizzS', T.eats, { gain: -8 }); },
    review: (sc) => [T.acidic + 0.2, T.eats + 0.4],
  };

  VXKIT.scenes.salt = {
    frame(sc, t) {
      const k = clamp(inv(sc.T.at, T.sea + 0.3, t));
      animLand(t, { rain: 0.4 * (1 - k), salt: rise(t, sc.T.at, sc.T.at + 0.4), settled: lerp(0.6, 0.75, k) });
      const cam = camLerp(riverCam(0.15, [14, 14, 24]), riverCam(0.95, [18, 18, 30]), ease.inOutSine(k));
      return { ...base, cam, focus: cam.look, aperture: 12, hud: { show: 1, river: 0.08, ocean: 0.95 } };
    },
    ui(ctx, sc, t) {
      const [x, z] = pathAt(clamp(inv(sc.T.at, T.sea, t))); pin3d(ctx, v3(x, (O.H.get(Math.round(x) + ',' + Math.round(z)) ?? 0) + 1.5, z), 'SALT', t, T.salt - 0.2, { side: 1, dx: 60, dy: -160, color: '#ffffff', until: T.dump });
      badge(ctx, 'INTO THE SEA', t, T.dump, { y: 540, bg: '#4db8ff', edge: '#1f6fb5', until: sc.T.end + 0.1, size: 110 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('sparkle', T.picks, { gain: -10 }); S('riverS', T.carries, { gain: -10 }); S('splash', T.sea - 0.1, { gain: -10 }); },
    review: (sc) => [T.salt + 0.2, T.carries + 0.4, T.sea + 0.2],
  };

  VXKIT.scenes.sun = {
    frame(sc, t) {
      animLand(t, { sun: true, vapour: rise(t, T.water - 0.3, T.water + 0.3), settled: 0.8, cloud: t > T.vapour });
      const cam = camLerp(camAt(LD, [30, 20, 70], [0, 12, 20]), camAt(LD, [20, 10, 54], [0, 4, 26]), rise(t, T.cant - 0.3, T.trapped));
      return { ...base, cam, focus: v3(0, 2, 26), aperture: 10, bg: ['#ff9a4a', '#ffe0b0'], sun: { dir: v3(0.6, 0.8, 0.3), color: 0xffd8a0, i: 2.2 }, rays: { at: O.sun.position.clone(), k: 0.6, col: 0xffe0a0 }, hud: { show: 1, river: 0.08, ocean: lerp(0.95, 1, rise(t, T.trapped, T.trapped + 0.5)) } };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'WATER ESCAPES', t, T.water, { y: 540, bg: '#7ff0ff', edge: '#1f9a9a', until: T.cant - 0.05, size: 100 });
      slam(ctx, "SALT CAN'T", t, T.cant, { y: 540, size: 140, color: '#ffffff', until: T.trapped });
      badge(ctx, 'TRAPPED!', t, T.trapped, { y: 540, bg: '#ff4d6d', edge: '#a3173a', until: sc.T.end + 0.1, size: 130 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('heatS', T.heats, { gain: -10 }); S('steam', T.water, { gain: -8 }); S('buzz', T.cant, { gain: -14 }); S('lock', T.trapped, { gain: -8 }); },
    review: (sc) => [T.heats + 0.3, T.vapour + 0.3, T.trapped + 0.3],
  };

  VXKIT.scenes.cycle = {
    frame(sc, t) {
      const ph = (t - sc.T.at) * 3;
      animLand(t, { speed: 4, rain: 0.5 + 0.5 * Math.sin(ph), salt: 1, vapour: 0.6, sun: true, settled: lerp(0.8, 1, rise(t, sc.T.at, sc.T.end)), cloud: true });
      const ang = (t - sc.T.at) * 0.5;
      const cam = { pos: v3(Math.sin(ang) * 90, 60, Math.cos(ang) * 100), look: v3(0, 2, 0), fov: 38 };
      const yrs = Math.round(lerp(0, 300000000, Math.pow(rise(t, T.over, T.years + 0.3), 2)));
      return { ...base, cam, focus: v3(0, 0, 0), aperture: 6, rays: { at: O.sun.position.clone(), k: 0.4, col: 0xffe0a0 }, hud: { show: 1, river: 0.08, ocean: 1, years: yrs } };
    },
    ui(ctx, sc, t) {
      const y = 1560;
      [['RAIN', T.rain2 - 0.05, '#4db8ff'], ['RIVERS', T.rain2 + 0.6, '#7dff8a'], ['SUN', T.rain2 + 1.2, '#ffd23f']].forEach(([s, a, c], i) => { const k = pop(t, a, 0.25); if (k > 0) { ctx.save(); ctx.translate(W / 2 + (i - 1) * 320, y); ctx.scale(k, k); gameText(ctx, s, 0, 0, 84, c, { depth: 6 }); ctx.restore(); } });
    },
    sfx(sc, S) { S('pin', T.rain2); S('pin', T.rain2 + 0.6); S('pin', T.rain2 + 1.2); S('timelapse', T.over - 0.1, { gain: -8 }); S('riser', T.hundreds - 0.2, { gain: -12, dur: 1.2 }); S('stamp', T.years, { gain: -10 }); },
    review: (sc) => [T.rain2 + 1.3, T.years + 0.2],
  };

  VXKIT.scenes.bury = {
    frame(sc, t) {
      animLand(t, { settled: 1 - rise(t, T.bury - 0.2, T.bury), tower: true });
      const cam = camLerp(camAt(LD, [40, 40, 90], [0, 0, 6]), camAt(LD, [60, 110, 110], [0, 26, -8]), rise(t, T.bury - 0.3, T.deep + 0.4));
      return { ...base, cam, focus: v3(0, 10, -4), aperture: 6, hud: { show: fall(t, sc.T.at, sc.T.at + 0.4) }, shake: rise(t, T.bury, T.every) * fall(t, T.deep, T.deep + 0.5) * 0.4 };
    },
    ui(ctx, sc, t) {
      badge(ctx, 'DRY IT OUT', t, T.dry + 0.1, { y: 540, bg: '#ffb020', edge: '#b86e00', until: T.bury - 0.05, size: 110 });
      slam(ctx, '150 METRES', t, T.hundred, { y: 540, size: 140, color: '#ffffff', until: DURATION + 1 });
      pin3d(ctx, O.tower.localToWorld(v3(0, 42, 0)), '40-STOREY TOWER', t, T.every, { side: -1, dx: 60, dy: -100, color: '#ff4d6d', until: DURATION + 1 });
    },
    sfx(sc, S) { S('whoosh', sc.T.at - 0.15); S('drain', T.dry, { gain: -6 }); S('rumbleS', T.bury - 0.2, { gain: -8 }); S('stamp', T.hundred, { gain: -8 }); S('pin', T.every); },
    review: (sc) => [T.dry + 0.5, T.every + 0.2, T.deep + 0.3, DURATION - 0.05],
  };
})();
